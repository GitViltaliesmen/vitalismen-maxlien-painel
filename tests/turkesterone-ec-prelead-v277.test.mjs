import test from 'node:test';
import assert from 'node:assert/strict';
import { claimMetaAttributionForInboundWhatsapp } from '../src/services/metaAttributionBridgeService.js';
import { turkesteroneVisitKey } from '../src/services/turkesteroneEcuadorContractV276.js';
import { buildTurkesteroneEntryMessage } from '../public/turkesterona-ec/lead-entry.js';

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
