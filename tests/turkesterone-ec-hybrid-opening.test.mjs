import assert from 'node:assert/strict';
import test from 'node:test';
import ContactState from '../src/models/ContactState.js';
import Message from '../src/models/Message.js';
import { buildTurkesteroneGreeting } from '../src/services/turkesteroneEcuadorContractV276.js';
import { ecRuntimeContextStore } from '../src/services/postSaleLinkedV270Context.js';
import { eligibleTurkesteroneMediaInbound as verifyInbound } from '../src/services/turkesteroneInitialMediaPolicy.js';
import { buildTurkesteroneHybridEntry, TURKESTERONE_HYBRID_PATH } from '../public/turkesterona-ec/hybrid-entry.mjs';
import { turkesteroneHybridHandoff } from '../src/services/gira21x/turkesterone-ec-inbound.mjs';
import { TURKESTERONE_HYBRID_KIT_MESSAGE, TURKESTERONE_HYBRID_MEDIA } from '../src/services/gira21x/turkesterone-ec-opening-assets.mjs';

test('o bloco aprovado só sai uma vez após a consulta verificada do híbrido', async t => {
    let assetsIntact = true;
    t.mock.module('../src/services/turkesteroneInitialMediaPolicy.js', { namedExports: {
        eligibleTurkesteroneMediaInbound: args => verifyInbound({ ...args, authorized: true }),
        turkesteroneMediaAssetMatches: () => assetsIntact,
        turkesteroneMediaAssetPath: step => step.file
    } });
    const sends = [];
    let receipt = { ok: true, provider: 'baileys', providerMessageId: 'QA-GREETING' };
    const ownerPhoneDigits = '553171862958';
    const reportAccepted = async (options, result) => {
        if (result?.ok) {
            await options.onProviderAccepted({
                providerMessageId: result.providerMessageId, sessionId: options.sessionId, ownerPhoneDigits
            });
        }
        return result;
    };
    t.mock.module('../src/whatsapp/sendText.js', { namedExports: { async sendText(...args) {
        sends.push({ kind: 'text', args });
        const result = args[3].outboundContext.endsWith(':prices')
            ? { ...receipt, providerMessageId: 'QA-PRICES' }
            : receipt;
        return reportAccepted(args[3], result);
    } } });
    let mediaFailure = false;
    for (const [kind, name] of [['audio', 'sendAudio'], ['image', 'sendImage']]) {
        t.mock.module(`../src/whatsapp/${name}.js`, { namedExports: { [name]: async (...args) => {
            sends.push({ kind, args, mediaStep: ecRuntimeContextStore.getStore()?.turkesteroneMediaStep });
            const result = mediaFailure ? null : { ok: true, provider: 'baileys', providerMessageId: `QA-${sends.length}` };
            return reportAccepted(args[3], result);
        } } });
    }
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
    let interruptedStep = '';
    t.mock.method(ContactState, 'updateOne', async (filter, update) => {
        changes.push({ filter, update });
        if (filter['turkesteroneHybridGreeting.attemptedAt']) {
            if (reservations.has(filter._id)) return { modifiedCount: 0 };
            reservations.add(filter._id);
        }
        if (interruptedStep && filter[`turkesteroneHybridGreeting.steps.${interruptedStep}.attemptedAt`]) return { modifiedCount: 0 };
        return { modifiedCount: 1 };
    });
    const outboundRecords = [];
    let mirrorFailure = false;
    t.mock.method(Message, 'updateOne', async (filter, update, options) => {
        if (mirrorFailure) throw new Error('database unavailable');
        outboundRecords.push({ filter, saved: update.$setOnInsert, options });
        return { upsertedCount: 1 };
    });
    let history;
    t.mock.method(Message, 'findOne', query => ({
        select: () => ({ lean: async () => history && query.$or.some(condition =>
            Object.entries(condition).some(([field, filter]) => filter.$in.includes(history[field]))) ? history : null })
    }));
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
    const lastInboundAt = new Date();
    const input = { state: { _id: 'qa-contact', lastInboundAt }, handoff, phone, chatId: '116410860744829@lid', sessionId, messageId };
    const receive = (options, proof = context) => ecRuntimeContextStore.run(proof, () => sendTurkesteroneHybridGreeting(options));

    assert.equal(await sendTurkesteroneHybridGreeting(input), 'not_eligible');
    assert.equal(await receive({ ...input, handoff: turkesteroneHybridHandoff(inbound) }), 'not_eligible');
    assert.equal(await receive({ ...input, phone: '5515999999999' }), 'not_eligible');
    const customerPhone = '593991234567';
    const customerInput = { ...input, phone: customerPhone, handoff: { ...handoff, testOnly: false },
        state: { _id: 'customer-manual', lastInboundAt, human: { mode: 'manual' } } };
    const customerProof = { ...context, baileysInbound: { ...context.baileysInbound, senderPhoneDigits: customerPhone } };
    assert.equal(await receive(customerInput, customerProof), 'operator_hold');
    assetsIntact = false;
    assert.equal(await receive(input), 'asset_mismatch');
    assetsIntact = true;
    assert.equal(sends.length, 0);
    const concurrent = await Promise.all([receive(input), receive(input)]);
    assert.deepEqual(concurrent.sort(), ['accepted', 'already_reserved']);
    assert.deepEqual(sends.map(({ kind }) => kind), ['text', 'audio', 'audio', 'image', 'text']);
    assert.ok(sends.every(({ args }) => args[0] === `${phone}@s.whatsapp.net`));
    assert.deepEqual(outboundRecords.map(({ saved }) => saved.type), ['chat', 'ptt', 'ptt', 'image', 'chat']);
    assert.deepEqual(outboundRecords.map(({ saved }) => saved.providerMessageId),
        ['QA-GREETING', 'QA-2', 'QA-3', 'QA-4', 'QA-PRICES']);
    assert.ok(outboundRecords.every(({ filter, saved, options }) =>
        filter.peerPhone === phone && filter.sessionId === sessionId && filter.isFromMe
        && saved.ownerPhoneDigits === ownerPhoneDigits && saved.chatId === input.chatId
        && saved.ack === 1 && saved.deliveryStatus === 'sent' && !saved.deliveredAt && options.upsert));
    assert.ok(outboundRecords.filter(({ saved }) => saved.hasMedia)
        .every(({ saved }) => saved.mediaUrl.startsWith('/media/uploads/')));
    const originalGreeting = 'Hola. Te saluda Ana López, del equipo de la Dra. Valéria Zambrano. Estoy aquí para ayudarte.';
    assert.equal(sends[0].args[1], originalGreeting + '\n\n'
        + 'Tu kit híbrido incluye dos cosas. Los frascos de Turkesterone te llegan por la transportadora y el programa digital GIRAP21X lo abres en tu celular.');
    assert.equal(sends[4].args[1], TURKESTERONE_HYBRID_KIT_MESSAGE);
    assert.match(sends[4].args[1], /10% de descuento adicional/);
    assert.doesNotMatch(sends[4].args[1], /2 frascos|44,99|98,99|170,99/);
    const mediaSends = sends.filter(({ mediaStep }) => mediaStep);
    assert.deepEqual(mediaSends.map(({ mediaStep }) => mediaStep.key), ['intro', 'delivery', 'kits']);
    assert.deepEqual(mediaSends.map(({ args }) => args[1]), ['intro', 'delivery', 'kits']
        .map(key => TURKESTERONE_HYBRID_MEDIA.find(step => step.key === key).file));
    assert.ok(mediaSends.filter(({ kind }) => kind === 'audio').every(({ args }) => args[2] === true));
    assert.match(buildTurkesteroneGreeting(), /Dra\. María Fernandes/);
    assert.equal(sends[0].args[3].turkesteroneQaInboundMessageId, messageId);
    assert.ok(changes.some(change => change.update.$set['turkesteroneHybridGreeting.providerMessageId'] === 'QA-GREETING'));
    assert.ok(changes.some(change => change.update.$set['turkesteroneHybridGreeting.steps.delivery.providerMessageId'] === 'QA-3'));
    assert.ok(changes.filter(change => change.filter['turkesteroneHybridGreeting.steps.intro.attemptedAt'])
        .every(change => change.filter.lastInboundAt === lastInboundAt));
    assert.equal(changes.some(change => change.update.$set['turkesteroneHybridGreeting.status'] === 'delivered'), false);

    receipt = { ok: false, ambiguous: true, provider: 'baileys', providerMessageId: 'QA-UNCERTAIN' };
    const uncertain = { ...input, state: { _id: 'qa-other', lastInboundAt } };
    assert.equal(await receive(uncertain), 'unconfirmed');
    assert.equal(await receive(uncertain), 'already_reserved');
    assert.equal(sends.length, 6);
    assert.ok(changes.some(change => change.update.$set['turkesteroneHybridGreeting.providerMessageId'] === 'QA-UNCERTAIN'));

    receipt = { ok: true, provider: 'baileys', providerMessageId: 'QA-GREETING' };
    mediaFailure = true;
    const partial = { ...input, state: { _id: 'qa-partial', lastInboundAt } };
    assert.equal(await receive(partial), 'unconfirmed');
    assert.equal(await receive(partial), 'already_reserved');
    assert.deepEqual(sends.slice(6).map(({ kind }) => kind), ['text', 'audio']);

    mediaFailure = false;
    interruptedStep = 'intro';
    const interrupted = { ...input, state: { _id: 'qa-interrupted', lastInboundAt } };
    assert.equal(await receive(interrupted), 'interrupted');
    assert.equal(await receive(interrupted), 'already_reserved');
    assert.equal(sends.length, 9);

    mirrorFailure = true;
    receipt = { ok: true, provider: 'baileys', providerMessageId: 'QA-ACCEPTED-MIRROR-FAILED' };
    const missingRecord = { ...input, state: { _id: 'qa-mirror-failed', lastInboundAt } };
    assert.equal(await receive(missingRecord), 'unconfirmed');
    assert.equal(await receive(missingRecord), 'already_reserved');
    assert.equal(sends.length, 10);
    assert.ok(changes.some(change => change.update.$set['turkesteroneHybridGreeting.providerMessageId'] === receipt.providerMessageId));

    history = { _id: 'historical-greeting', body: originalGreeting };
    assert.equal(await receive({ ...input, state: { _id: 'qa-history-greeting', lastInboundAt } }), 'history_match');
    history = { _id: 'historical-image', mediaUrl: '/media/uploads/gira21x-hibrido-ec-kits-4aab2d27a73b.png' };
    assert.equal(await receive({ ...input, state: { _id: 'qa-history-image', lastInboundAt } }), 'history_match');
    assert.equal(sends.length, 10);
});
