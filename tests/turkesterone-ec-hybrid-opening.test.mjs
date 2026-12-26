import assert from 'node:assert/strict';
import test from 'node:test';
import ContactState from '../src/models/ContactState.js';
import Message from '../src/models/Message.js';
import { buildTurkesteroneGreeting } from '../src/services/turkesteroneEcuadorContractV276.js';
import { ecRuntimeContextStore } from '../src/services/postSaleLinkedV270Context.js';
import { eligibleTurkesteroneMediaInbound as verifyInbound } from '../src/services/turkesteroneInitialMediaPolicy.js';
import { buildTurkesteroneHybridEntry, TURKESTERONE_HYBRID_PATH } from '../public/turkesterona-ec/hybrid-entry.mjs';
import { turkesteroneHybridHandoff } from '../src/services/gira21x/turkesterone-ec-inbound.mjs';

test('a saudação aprovada só sai uma vez após a consulta verificada do híbrido', async t => {
    t.mock.module('../src/services/turkesteroneInitialMediaPolicy.js', { namedExports: {
        eligibleTurkesteroneMediaInbound: args => verifyInbound({ ...args, authorized: true })
    } });
    const sends = [];
    let receipt = { ok: true, provider: 'baileys', providerMessageId: 'QA-GREETING' };
    t.mock.module('../src/whatsapp/sendText.js', { namedExports: { async sendText(...args) {
        sends.push(args);
        return receipt;
    } } });
    const previousSettings = { transport: process.env.EC_WHATSAPP_TRANSPORT, autoReply: process.env.WHATSAPP_AUTO_REPLY_ENABLED };
    process.env.EC_WHATSAPP_TRANSPORT = 'baileys_text';
    process.env.WHATSAPP_AUTO_REPLY_ENABLED = 'true';
    t.after(() => {
        for (const [key, value] of Object.entries({ EC_WHATSAPP_TRANSPORT: previousSettings.transport, WHATSAPP_AUTO_REPLY_ENABLED: previousSettings.autoReply })) {
            if (value === undefined) delete process.env[key];
            else process.env[key] = value;
        }
    });
    const changes = [];
    const reservations = new Set();
    t.mock.method(ContactState, 'updateOne', async (filter, update) => {
        changes.push({ filter, update });
        if (filter['turkesteroneHybridGreeting.attemptedAt']) {
            if (reservations.has(filter._id)) return { modifiedCount: 0 };
            reservations.add(filter._id);
        }
        return { modifiedCount: 1 };
    });
    let history;
    t.mock.method(Message, 'findOne', () => ({ select: () => ({ lean: async () => history }) }));
    const { sendTurkesteroneHybridGreeting } = await import('../src/services/gira21x/turkesterone-ec-opening.mjs');
    const phone = '5515998038637';
    const sessionId = '5531971862958';
    const messageId = 'qa-inbound-hybrid';
    const reference = 'TKEC-00000000-0000-4000-8000-000000000003';
    const entry = buildTurkesteroneHybridEntry({ reference });
    const draft = new URL(entry.url);
    assert.equal(draft.pathname, '/553171862958');
    assert.equal(draft.searchParams.get('text'), entry.payload.message);
    const context = { writeContext: true, method: 'SOCKET', path: '/internal/whatsapp/baileys-inbound',
        baileysInbound: { verified: true, senderPhoneDigits: phone, sessionId, messageId } };
    const inbound = { text: draft.searchParams.get('text'), country: 'BR', provider: 'baileys', phone,
        sessionId, messageId, received: context.baileysInbound };
    const claim = { ok: true, claimed: true, visitorId: reference, visitId: 'simulated-lead',
        confidence: 'turkesterone_reference_exact_message', productKey: 'turkesterone_ec',
        path: entry.payload.path, sourceUrl: entry.payload.event_source_url };
    assert.equal(claim.path, TURKESTERONE_HYBRID_PATH);
    const handoff = turkesteroneHybridHandoff({ ...inbound, claim });
    assert.equal(handoff.status, 'ready_for_attendance');
    assert.equal(handoff.reference, reference);
    const input = { state: { _id: 'qa-contact' }, handoff, phone, chatId: `${phone}@s.whatsapp.net`, sessionId, messageId };
    const receive = (options, proof = context) => ecRuntimeContextStore.run(proof, () => sendTurkesteroneHybridGreeting(options));

    assert.equal(await sendTurkesteroneHybridGreeting(input), 'not_eligible');
    assert.equal(await receive({ ...input, handoff: turkesteroneHybridHandoff(inbound) }), 'not_eligible');
    assert.equal(await receive({ ...input, phone: '5515999999999' }), 'not_eligible');
    const customerPhone = '593991234567';
    const customerInput = { ...input, phone: customerPhone, handoff: { ...handoff, testOnly: false },
        state: { _id: 'customer-manual', human: { mode: 'manual' } } };
    const customerProof = { ...context, baileysInbound: { ...context.baileysInbound, senderPhoneDigits: customerPhone } };
    assert.equal(await receive(customerInput, customerProof), 'operator_hold');
    assert.equal(sends.length, 0);
    const concurrent = await Promise.all([receive(input), receive(input)]);
    assert.deepEqual(concurrent.sort(), ['accepted', 'already_reserved']);
    assert.equal(sends.length, 1);
    assert.equal(sends[0][0], input.chatId);
    assert.equal(sends[0][1], 'Hola. Te saluda Ana López, del equipo de la Dra. Valéria Zambrano. Estoy aquí para ayudarte.');
    assert.match(buildTurkesteroneGreeting(), /Dra\. María Fernandes/);
    assert.equal(sends[0][3].turkesteroneQaInboundMessageId, messageId);
    assert.ok(changes.some(change => change.update.$set['turkesteroneHybridGreeting.providerMessageId'] === 'QA-GREETING'));
    assert.equal(changes.some(change => change.update.$set['turkesteroneHybridGreeting.status'] === 'delivered'), false);

    receipt = { ok: false, ambiguous: true, provider: 'baileys', providerMessageId: 'QA-UNCERTAIN' };
    const uncertain = { ...input, state: { _id: 'qa-other' } };
    assert.equal(await receive(uncertain), 'unconfirmed');
    assert.equal(await receive(uncertain), 'already_reserved');
    assert.equal(sends.length, 2);
    assert.ok(changes.some(change => change.update.$set['turkesteroneHybridGreeting.providerMessageId'] === 'QA-UNCERTAIN'));
    history = { _id: 'historical-id' };
    assert.equal(await receive({ ...input, state: { _id: 'qa-history' } }), 'history_match');
    assert.equal(sends.length, 2);
});
