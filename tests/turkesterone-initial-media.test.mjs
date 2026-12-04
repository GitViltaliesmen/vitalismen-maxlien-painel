import assert from 'node:assert/strict';
import test from 'node:test';
import ContactState from '../src/models/ContactState.js';
import { ecRuntimeContextStore } from '../src/services/postSaleLinkedV270Context.js';
import { getSalesMedia, SHARED_NICHE_TESTIMONIAL_CAPTION } from '../src/services/salesMediaCatalog.js';
import {
    TURKESTERONE_MEDIA_STEPS,
    turkesteroneInitialMediaAllowed,
    turkesteroneMediaAssetPath
} from '../src/services/turkesteroneInitialMediaPolicy.js';
import { sendTurkesteroneInitialMedia } from '../src/services/turkesteroneInitialMediaService.js';

test('mídia inicial exige visita vinculada, dispositivo e arquivo exatos e recibo por etapa', async (t) => {
    const phone = '593999998637';
    const jid = `${phone}@s.whatsapp.net`;
    const reference = 'TKEC-00000000-0000-4000-8000-000000000001';
    const request = { contactStateId: 'lead-ec', phone, reference, sessionId: 'session-ec', messageId: 'inbound-1' };
    const verified = {
        method: 'SOCKET',
        path: '/internal/whatsapp/baileys-inbound',
        writeContext: true,
        baileysInbound: { verified: true, senderPhoneDigits: phone, sessionId: request.sessionId, messageId: request.messageId }
    };
    const old = globalThis.__VITALISMEN_EC_BAILEYS_INGRESS_V265;
    globalThis.__VITALISMEN_EC_BAILEYS_INGRESS_V265 = { isCurrent: () => true };
    t.after(() => {
        if (old) globalThis.__VITALISMEN_EC_BAILEYS_INGRESS_V265 = old;
        else delete globalThis.__VITALISMEN_EC_BAILEYS_INGRESS_V265;
    });

    const sends = [];
    const writes = [];
    const started = new Set();
    let leaveProofUnconfirmed = false;
    t.mock.method(ContactState, 'updateOne', async (filter, update) => {
        writes.push(update.$set);
        if (filter['metadata.turkesteroneInitialMedia.startedAt']) {
            assert.equal(filter['metadata.vslVisitorId'], reference);
            assert.equal(filter['metadata.vslProductKey'], 'turkesterone_ec');
            if (started.has(filter._id)) return { modifiedCount: 0 };
            started.add(filter._id);
        }
        return { modifiedCount: 1 };
    });
    const transport = (kind, destination, filePath, caption, options) => {
        const authorization = { kind, jid: destination, filePath, options };
        assert.equal(turkesteroneInitialMediaAllowed(authorization), true);
        assert.equal(turkesteroneInitialMediaAllowed({ ...authorization, jid: '593999998638@s.whatsapp.net' }), false);
        assert.equal(turkesteroneInitialMediaAllowed({ ...authorization, filePath: filePath + '.other' }), false);
        assert.equal(turkesteroneInitialMediaAllowed({ ...authorization, options: { ...options, sessionId: 'other' } }), false);
        assert.equal(turkesteroneInitialMediaAllowed({ ...authorization, authorized: false }), false);
        assert.equal(turkesteroneInitialMediaAllowed({ ...authorization, context: verified }), false);
        sends.push({ kind, filePath, caption });
        return { ok: true, provider: 'baileys', providerMessageId: leaveProofUnconfirmed && kind === 'image' ? '' : `media-${sends.length}` };
    };
    t.mock.module('../src/whatsapp/sendAudio.js', {
        namedExports: { sendAudio: async (to, filePath, isPtt, options) => transport('audio', to, filePath, null, options) }
    });
    t.mock.module('../src/whatsapp/sendImage.js', {
        namedExports: { sendImage: async (to, filePath, caption, options) => transport('image', to, filePath, caption, options) }
    });
    assert.equal(await sendTurkesteroneInitialMedia(request), 'unverified_inbound');
    assert.equal(await ecRuntimeContextStore.run(verified, () => sendTurkesteroneInitialMedia({ ...request, phone: '593999998638' })), 'unverified_inbound');
    assert.equal(await ecRuntimeContextStore.run(verified, () => sendTurkesteroneInitialMedia(request)), 'accepted');
    assert.equal(await ecRuntimeContextStore.run(verified, () => sendTurkesteroneInitialMedia(request)), 'already_started_or_visit_changed');
    assert.deepEqual(sends.map(({ kind }) => kind), ['audio', 'image', 'image']);
    assert.deepEqual(sends.map(({ filePath }) => filePath), TURKESTERONE_MEDIA_STEPS.map(turkesteroneMediaAssetPath));
    assert.equal(sends[1].caption, SHARED_NICHE_TESTIMONIAL_CAPTION);
    assert.match(sends[2].caption, /frasco de Turkesterone Ecuador/);
    assert.equal(writes.filter((row) => Object.keys(row).some((key) => key.endsWith('.providerMessageId'))).length, 3);

    leaveProofUnconfirmed = true;
    const second = { ...request, contactStateId: 'lead-ec-2' };
    assert.equal(await ecRuntimeContextStore.run(verified, () => sendTurkesteroneInitialMedia(second)), 'needs_review');
    assert.equal(await ecRuntimeContextStore.run(verified, () => sendTurkesteroneInitialMedia(second)), 'already_started_or_visit_changed');
    assert.equal(sends.length, 5);
});

test('catálogo identifica provas compartilhadas sem atribuir resultado a uma oferta', () => {
    for (let index = 1; index <= 4; index++) {
        assert.equal(getSalesMedia(`social_0${index}`)?.caption, SHARED_NICHE_TESTIMONIAL_CAPTION);
    }
});
