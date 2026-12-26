import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { runInNewContext } from 'node:vm';
import {
    linkedInboundPhone, linkedSocketDestination, loadWhatsAppProvider, processLinkedNotifyMessages
} from '../src/whatsapp/linkedBaileysProvider.js';

test('o transporte vinculado carrega a biblioteca e a criptografia fixadas para EC', async () => {
    const require = createRequire(import.meta.url);
    const requireFromEC = createRequire(require.resolve('@whiskeysockets/baileys-ec'));
    const requireFromLegacy = createRequire(require.resolve('@whiskeysockets/baileys'));
    const lock = JSON.parse(readFileSync(new URL('../package-lock.json', import.meta.url), 'utf8'));
    assert.equal(lock.packages['node_modules/@whiskeysockets/baileys-ec'].version, '7.2.3');
    assert.match(requireFromEC.resolve('libsignal'), /baileys-ec[\\/]node_modules[\\/]libsignal[\\/]/);
    assert.match(requireFromLegacy.resolve('libsignal'), /baileys[\\/]node_modules[\\/]libsignal[\\/]/);

    const previous = process.env.EC_WHATSAPP_TRANSPORT;
    process.env.EC_WHATSAPP_TRANSPORT = 'baileys_text';
    try {
        const library = await loadWhatsAppProvider();
        for (const name of ['makeWASocket', 'useMultiFileAuthState', 'fetchLatestWaWebVersion', 'downloadMediaMessage']) {
            assert.equal(typeof library[name], 'function', name);
        }
        const bytes = library.proto.Message.encode({ conversation: 'QA' }).finish();
        assert.equal(library.proto.Message.decode(bytes).conversation, 'QA');
    } finally {
        if (previous === undefined) delete process.env.EC_WHATSAPP_TRANSPORT;
        else process.env.EC_WHATSAPP_TRANSPORT = previous;
    }
});

test('normaliza telefone direto e preserva LID do provedor', async () => {
    const lid = '12345678901234@lid';
    const pn = '593980000001@s.whatsapp.net';
    assert.equal(linkedSocketDestination('593980000001@c.us'), pn);
    assert.equal(linkedSocketDestination(lid), lid);
    assert.equal(await linkedInboundPhone({ remoteJid: pn }), '593980000001');
    assert.equal(await linkedInboundPhone({ remoteJid: lid, remoteJidAlt: pn }), '593980000001');
    assert.equal(await linkedInboundPhone({ remoteJid: lid, senderPn: pn }), '593980000001');
    assert.equal(await linkedInboundPhone({ remoteJid: lid }, async (received) => {
        assert.equal(received, lid);
        return pn;
    }), '593980000001');
    assert.equal(await linkedInboundPhone({ remoteJid: lid, remoteJidAlt: '12345678901234@lid' }), '');
    assert.equal(await linkedInboundPhone({ remoteJid: '123456@g.us', remoteJidAlt: pn }), '');
    await assert.rejects(linkedInboundPhone({ remoteJid: lid, remoteJidAlt: pn,
        senderPn: '593980000009@s.whatsapp.net' }), /sender_conflict/);
});

test('uma falha no lote do provedor não impede o processamento das outras entradas', async () => {
    const attempts = [];
    const errors = [];
    await processLinkedNotifyMessages(Array.from({ length: 10 }, (_, index) => index + 1), async (id) => {
        attempts.push(id);
        if (id === 2) throw new Error('QA');
    }, (error) => errors.push(error.message));
    assert.deepEqual(attempts, [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
    assert.deepEqual(errors, ['QA']);
});

test('o carregador de texto realiza uma tentativa e separa rejeição, resultado incerto e ID aceito', async () => {
    const file = readFileSync(new URL('../src/whatsapp/sendText.js', import.meta.url), 'utf8');
    const start = file.indexOf('export const sendText =');
    assert.ok(start > -1);
    const events = [];
    const lid = '12345678901234@lid';
    let result;
    const fn = runInNewContext(file.slice(start).replace('export const', 'const') + '\nsendText', {
        console: { log() {}, warn() {}, error() {} },
        giraOutboundAllowed: async () => true, assertTransportPersistenceAllowed() {},
        normalizeOutboundJid: async (jid) => ({ jid, recipientDigits: '593980000001' }),
        resolveOutboundSessionForJid: async () => ({ sessionId: 'EC' }),
        getOwnPhoneDigits: () => '553171862958', getSocketId: () => 'socket-fixture',
        humanizeWhatsAppText: (message) => message, sanitizeClientVisibleText: (message) => message,
        operatorNoAutoResendForTarget: async () => false, normalizeAntiSpamTextKey: (message) => message,
        canSendOutbound: () => ({ allowed: true }), checkDropiOrderBeforeOutbound: async () => ({ allowed: true }),
        hasRecentHistoryRepeat: async () => ({ blocked: false }), reserveOutboundOnce: async () => ({ allowed: true, key: 'qa' }),
        postSaleTransactionalOutbound: () => false, shouldUseZapiForOutbound: () => false, ecBaileysTextMode: () => true,
        getSock: () => ({ async sendMessage(jid) {
            assert.equal(jid, lid);
            events.push('attempt');
            if (result instanceof Error) throw result;
            return result;
        } }),
        withHumanizedOutboundQueue: async (_, callback) => callback(),
        applyHumanPacing: async () => ({ waitedMs: 0 }), applyAfterSendPacing: async () => 0,
        withTimeout: async (promise) => promise, SEND_TEXT_TIMEOUT_MS: 1500, recordOutboundSend() {},
        markOutboundDedupeFailed: async () => { events.push('failed'); },
        markOutboundDedupeAmbiguous: async () => { events.push('uncertain'); },
        markOutboundDedupeSent: async () => { events.push('accepted'); }
    });
    const invoke = () => fn(lid, 'QA', null, { returnDetails: true, sendMode: 'manual_panel' });
    result = Object.assign(new Error('bad-request'), { data: 400 });
    assert.equal((await invoke()).ambiguous, false);
    result = new Error('timeout after dispatch');
    assert.equal((await invoke()).ambiguous, true);
    result = { key: { id: 'qa-provider-id' } };
    assert.equal((await invoke()).providerMessageId, 'qa-provider-id');
    assert.deepEqual(events, ['attempt', 'failed', 'attempt', 'uncertain', 'attempt', 'accepted']);
});
