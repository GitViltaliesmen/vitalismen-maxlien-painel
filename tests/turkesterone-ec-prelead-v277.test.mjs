import test from 'node:test';
import assert from 'node:assert/strict';
import { claimMetaAttributionForInboundWhatsapp } from '../src/services/metaAttributionBridgeService.js';
import { resolvePostSaleProductV147R5 } from '../src/services/postSaleProductResolutionV147R5Service.js';
import { turkesteroneVisitKey } from '../src/services/turkesteroneEcuadorContractV276.js';
import { buildTurkesteroneEntryMessage, buildTurkesteroneVslEntryPayload } from '../public/turkesterona-ec/lead-entry.js';
import VslVisit from '../src/models/VslVisit.js';
import SellerRotationCounter from '../src/models/SellerRotationCounter.js';
import whatsappRoutes from '../src/routes/whatsapp.js';

test('o SKU vazio da Turkesterona não muda a identidade de pedidos anteriores nem vira evidência', () => {
    for (const [productName, key] of [
        ['Tex Ultra Ecuador', 'tex_ultra_ec'],
        ['Vit Power Ecuador', 'vit_power_ec'],
        ['Nitrix Oxide Ecuador', 'nitrix_ec']
    ]) {
        const shipment = { country: 'EC', productName, raw: { productKey: '', productName: '' } };
        assert.equal(resolvePostSaleProductV147R5({ shipment }).productKey, key);
    }
    assert.equal(resolvePostSaleProductV147R5({ shipment: { country: 'EC', productName: ' ' } }).classification, 'NO_PRODUCT_EVIDENCE');
});

test('POST real de pré-lead separa duas visitas, preserva o primeiro POST repetido e só admite telefone pelo inbound', async (t) => {
    const handler = whatsappRoutes.stack.find((item) => item.route?.path === '/vsl-entry').route.stack.at(-1).handle;
    const visits = new Map();
    t.mock.method(VslVisit, 'findOne', async ({ visitorKey }) => visits.get(visitorKey) ?? null);
    t.mock.method(VslVisit, 'findOneAndUpdate', ({ visitorKey }, update) => {
        assert.deepEqual(Object.keys(update), ['$setOnInsert']);
        if (!visits.has(visitorKey)) visits.set(visitorKey, { _id: visitorKey, ...update.$setOnInsert });
        return { lean: async () => visits.get(visitorKey) };
    });
    const rotation = t.mock.method(SellerRotationCounter, 'findOneAndUpdate', () => {
        throw new Error('Turkesterone não pode escrever na rotação');
    });
    const invoke = async (body) => {
        let code = 200;
        let result;
        await handler({ body, ip: '203.0.113.12', headers: {}, get: () => 'QA browser' }, {
            status(value) { code = value; return this; },
            json(value) { result = value; return value; }
        });
        return { code, result };
    };
    const common = { name: 'QA Turk', city: 'Quito', province: 'Pichincha' };
    const first = buildTurkesteroneVslEntryPayload({ ...common, reference: 'TKEC-00000000-0000-4000-8000-000000000001' });
    const second = buildTurkesteroneVslEntryPayload({ ...common, reference: 'TKEC-00000000-0000-4000-8000-000000000002' });
    const saved = await invoke({ ...first, skipMeta: false, customerPhone: '593999000001' });
    assert.equal(saved.code, 200);
    assert.equal(saved.result.panelLead.prelead, true);
    assert.deepEqual(Object.values(saved.result.meta), [null, null, null, null]);
    assert.equal(visits.get(saved.result.visitId).customerPhone, '');
    assert.notEqual((await invoke(second)).result.visitId, saved.result.visitId);
    assert.equal((await invoke({ ...first, customerName: 'Outro nome' })).result.visitId, saved.result.visitId);
    assert.equal(visits.get(saved.result.visitId).customerName, common.name);
    assert.equal(visits.get(saved.result.visitId).clickCount, 1);
    assert.equal((await invoke({ ...first, visitorId: second.visitorId })).code, 400);
    assert.equal(rotation.mock.callCount(), 0);
    assert.equal(visits.size, 2);
});

test('associa apenas a visita Turkesterone com referência e texto exatos, mesmo após dois minutos', async () => {
    const reference = 'TKEC-00000000-0000-4000-8000-000000000001';
    const phone = '5515998038637';
    const inboundAt = new Date('2026-12-04T11:50:00Z');
    const message = buildTurkesteroneEntryMessage({ name: 'QA', city: 'Quito', province: 'Pichincha', reference });
    const visit = {
        _id: 'prelead-qa',
        country: 'EC',
        visitorId: reference,
        visitorKey: turkesteroneVisitKey(reference),
        productKey: 'turkesterone_ec',
        vslEntryMessage: message,
        lastClickAt: new Date('2026-12-04T11:35:00Z')
    };
    let submitted = 0;
    const VisitModel = {
        find(query) {
            assert.equal(query.country, 'EC');
            assert.equal(query.productKey, visit.productKey);
            assert.equal(query.visitorId, reference);
            assert.equal(query.visitorKey, visit.visitorKey);
            assert.ok(query.lastClickAt.$gte <= visit.lastClickAt);
            return { sort: () => ({ lean: async () => [visit] }) };
        },
        findOneAndUpdate(filter, { $set }) {
            assert.equal(filter._id, visit._id);
            assert.deepEqual(filter.$or.at(-1), { customerPhone: phone });
            assert.equal($set.attributionClaimSource, 'turkesterone_reference_exact_message');
            submitted += 1;
            return { lean: async () => ({ ...visit, ...$set }) };
        }
    };
    const params = { phone, message, inboundAt, VisitModel, CorrelationModel: { create: async () => {} } };
    const claim = await claimMetaAttributionForInboundWhatsapp(params);
    assert.equal(claim.claimed, true);
    assert.equal(claim.visitorId, reference);
    const differentMessage = await claimMetaAttributionForInboundWhatsapp({ ...params, message: message.replace('Quito', 'Cuenca') });
    assert.equal(differentMessage.reason, 'no_unique_exact_visit');
    visit.customerPhone = '59315998038637';
    assert.equal((await claimMetaAttributionForInboundWhatsapp(params)).reason, 'visit_claimed_by_other_phone');
    assert.equal(submitted, 1);
});
