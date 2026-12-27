import assert from 'node:assert/strict';
import test from 'node:test';
import ContactState from '../src/models/ContactState.js';
import { buildTurkesteroneEntryMessage } from '../public/turkesterona-ec/lead-entry.js';

test('entrada Turkesterone registra os dados, envia uma oferta e ignora a repetição', async (t) => {
    const outbound = [];
    t.mock.module('../src/whatsapp/sendText.js', {
        namedExports: {
            async sendText(chatId, body, _, options) { outbound.push({ chatId, body, options }); return true; }
        }
    });
    const { maybeHandleEcuadorDirectProductInquiry } = await import('../src/services/ecDirectProductInquiryService.js');
    const updates = [];
    t.mock.method(ContactState, 'updateOne', async (filter, update) => {
        updates.push(update);
        return { modifiedCount: 1 };
    });
    const reference = 'TKEC-00000000-0000-4000-8000-000000000001';
    const params = {
        chatId: '5515998038637@s.whatsapp.net',
        phoneDigits: '5515998038637',
        contactStateId: 'qa-turkesterone',
        sourceMessageId: 'qa-inbound-turkesterone',
        text: buildTurkesteroneEntryMessage({ name: 'QA Turk', city: 'Quito', province: 'Pichincha', reference }),
        contactState: { metadata: { testOnly: true, vslProductKey: 'turkesterone_ec', vslVisitorId: reference } }
    };
    const first = await maybeHandleEcuadorDirectProductInquiry(params);
    assert.equal(first.productKey, 'turkesterone_ec');
    assert.equal(first.textSent, true);
    assert.equal(outbound.length, 1);
    assert.match(outbound[0].body, /^Hola, QA\. Te saluda Ana López, del equipo de la Dra\. María Fernandes\./);
    assert.equal(outbound[0].options.sendMode, 'turkesterone_qa_first_reply');
    assert.equal(outbound[0].options.turkesteroneQaInboundMessageId, params.sourceMessageId);
    assert.match(outbound[0].body, /USD 35\.99[\s\S]*USD 70\.00[\s\S]*USD 80\.99[\s\S]*USD 147\.99/);
    const context = updates.find((update) => update.$set?.['metadata.customerDraft']);
    const draft = context.$set['metadata.customerDraft'];
    assert.deepEqual([draft.name, draft.city, draft.province, draft.sourceReference], ['QA Turk', 'Quito', 'Pichincha', reference]);
    assert.equal(context.$set['human.mode'], 'manual');
    const sentAtPath = `metadata.ecDirectProductInquiry.responses.turkesterone_ec.${first.responseKind}.sentAt`;
    const delivery = updates.find((update) => update.$set?.[sentAtPath]);
    assert.ok(delivery?.$set[sentAtPath]);
    const replay = await maybeHandleEcuadorDirectProductInquiry({ ...params, contactState: { metadata: {
        ecDirectProductInquiry: { responses: { turkesterone_ec: { [first.responseKind]: { sentAt: delivery.$set[sentAtPath] } } } }
    } } });
    assert.equal(replay.skipped, 'persistent_sent');
    assert.equal(outbound.length, 1);
});
