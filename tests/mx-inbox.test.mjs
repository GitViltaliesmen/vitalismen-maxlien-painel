import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { acceptMxInbound, createMxJournal, MX_QA, mxInbound, mxPhone } from '../src/whatsapp/mxInbox.js';

const mx = '525512340001';
const message = (remoteJid, fields = {}) => ({
    key: { remoteJid, id: 'test-001', fromMe: false, ...fields },
    message: { conversation: 'Hola. Referencia: TKMX-prueba' },
    messageTimestamp: 1796443000
});

test('identifica México e QA, excluindo Equador, o número comercial e LID sem telefone', () => {
    assert.equal(mxPhone('5215512340001@s.whatsapp.net'), mx);
    assert.equal(mxPhone(MX_QA), MX_QA);
    assert.equal(mxInbound(message('593991234567@s.whatsapp.net')), null);
    assert.equal(mxInbound(message('5515991418416@s.whatsapp.net')), null);
    assert.equal(mxInbound(message('123456@lid')), null);
    assert.equal(mxInbound(message('123456@lid', { senderPn: `${mx}@s.whatsapp.net` })).phone, mx);
});

test('rejeita grupos e o próprio envio mesmo quando a chave contém um telefone válido', () => {
    assert.equal(mxInbound(message('123@g.us', { senderPn: mx })), null);
    assert.equal(mxInbound(message(`${mx}@s.whatsapp.net`, { fromMe: true })), null);
});

test('persiste uma entrada por ID, ignora histórico e retém o resultado incerto após reinício', (t) => {
    const folder = mkdtempSync(join(tmpdir(), 'mx-inbox-test-'));
    t.after(() => rmSync(folder, { recursive: true, force: true }));
    const path = join(folder, 'journal.ndjson');
    const event = { type: 'notify', messages: [message(`${mx}@s.whatsapp.net`)] };
    let journal = createMxJournal(path);
    assert.equal(acceptMxInbound(journal, { ...event, type: 'append' }), 0);
    assert.equal(acceptMxInbound(journal, event), 1);
    journal.save({ id: 'out:request-test', status: 'unknown' });
    journal.close();
    journal = createMxJournal(path);
    assert.equal(acceptMxInbound(journal, event), 0);
    assert.equal(journal.all().length, 2);
    assert.equal(journal.get(`in:${mx}:test-001`).body, 'Hola. Referencia: TKMX-prueba');
    assert.equal(journal.get('out:request-test').status, 'unknown');
    journal.close();
});
