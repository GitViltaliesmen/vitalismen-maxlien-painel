import assert from 'node:assert/strict';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { archiveMxDevice, createMxInboundCapture, createMxJournal, listMxChats, MX_OWNER, MX_QA, mxConnectionAfterClose, mxDeviceOwner, mxInbound, mxPhone } from '../src/whatsapp/mxInbox.js';

const mx = '525512340001';
const message = (remoteJid, fields = {}) => ({
    key: { remoteJid, id: 'test-001', fromMe: false, ...fields },
    message: { conversation: 'Hola. Referencia: TKMX-prueba' },
    messageTimestamp: 1796443000
});

test('retoma o vínculo após o QR quando a identidade é 8416, sem depender de registered', () => {
    const owner = mxDeviceOwner(`${MX_OWNER}:25@s.whatsapp.net`);
    assert.equal(owner, MX_OWNER);
    assert.equal(mxConnectionAfterClose(515, owner), 'reconnecting');
    assert.equal(mxConnectionAfterClose(515, '5531971862958'), 'disconnected');
    assert.equal(mxConnectionAfterClose(401, owner), 'logged_out');
    assert.equal(mxConnectionAfterClose(440, owner), 'conflict');
    assert.equal(mxConnectionAfterClose(403, owner), 'link_refused');
});

test('arquiva apenas o estado do aparelho MX e mantém o histórico', (t) => {
    const folder = mkdtempSync(join(tmpdir(), 'mx-relink-test-'));
    t.after(() => rmSync(folder, { recursive: true, force: true }));
    const device = join(folder, 'device');
    mkdirSync(device);
    writeFileSync(join(device, 'creds.json'), 'credencial fictícia');
    writeFileSync(join(folder, 'messages.ndjson'), 'histórico fictício');
    archiveMxDevice(folder);
    const [archive] = readdirSync(join(folder, 'device-retired'));
    assert.equal(existsSync(device), false);
    assert.equal(readFileSync(join(folder, 'device-retired', archive, 'creds.json'), 'utf8'), 'credencial fictícia');
    assert.equal(readFileSync(join(folder, 'messages.ndjson'), 'utf8'), 'histórico fictício');
});

test('identifica México e QA, excluindo Equador, o número comercial e LID sem telefone', () => {
    assert.equal(mxPhone('5215512340001@s.whatsapp.net'), mx);
    assert.equal(mxPhone(MX_QA), MX_QA);
    assert.equal(mxPhone('551598038637@s.whatsapp.net'), MX_QA);
    assert.equal(mxPhone('5515998038638'), '');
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
    let capture = createMxInboundCapture(journal, { now: () => 1796443005000 });
    assert.deepEqual(capture.ingest({ ...event, type: 'append' }), { ignored: 1 });
    assert.deepEqual(capture.ingest(event), { stored: 1 });
    journal.save({ id: 'out:request-test', status: 'unknown' });
    journal.close();
    journal = createMxJournal(path);
    capture = createMxInboundCapture(journal);
    assert.deepEqual(capture.ingest(event), { duplicate: 1 });
    assert.equal(journal.all().length, 2);
    assert.equal(journal.get(`in:${mx}:test-001`).body, 'Hola. Referencia: TKMX-prueba');
    assert.equal(journal.get('out:request-test').status, 'unknown');
    journal.close();
});

test('sincroniza o QA com LID verificado, sem duplicidade, e fixa o teste no topo', (t) => {
    const folder = mkdtempSync(join(tmpdir(), 'mx-qa-inbound-'));
    t.after(() => rmSync(folder, { recursive: true, force: true }));
    const journal = createMxJournal(join(folder, 'messages.ndjson'));
    t.after(() => journal.close());
    const capture = createMxInboundCapture(journal, { now: () => 1796443005000 });
    const incoming = message('123456789012345:2@lid');
    const sync = { type: 'append', messages: [incoming] };
    assert.equal(listMxChats(journal)[0].inboundAt, 0);
    assert.deepEqual(capture.ingest(sync), { awaitingPhone: 1 });
    assert.equal(capture.learn('123456789012345@lid', '5515998038638@s.whatsapp.net'), 0);
    assert.equal(journal.all().length, 0);
    assert.equal(capture.learn('123456789012345@lid', `${MX_QA}@s.whatsapp.net`), 1);
    assert.deepEqual(capture.ingest(sync), { duplicate: 1 });
    capture.ingest({ type: 'notify', messages: [message(`${mx}@s.whatsapp.net`)] });
    assert.equal(listMxChats(journal)[0].phone, MX_QA);
    assert.equal(listMxChats(journal)[0].inboundAt, 1796443000000);
    assert.equal(listMxChats(journal)[1].phone, mx);
});

test('sincroniza formulário MX recente com referência válida e ignora histórico antigo', (t) => {
    const folder = mkdtempSync(join(tmpdir(), 'mx-form-inbound-'));
    t.after(() => rmSync(folder, { recursive: true, force: true }));
    const journal = createMxJournal(join(folder, 'messages.ndjson'));
    t.after(() => journal.close());
    const stamp = 1796443000;
    const capture = createMxInboundCapture(journal, { now: () => (stamp + 5) * 1000 });
    const entry = message(`${mx}@s.whatsapp.net`);
    entry.message = { extendedTextMessage: { text: 'Hola\nReferencia: TKMX-e4a18262-2025-440a-b11c-0b3449766db5' } };
    assert.deepEqual(capture.ingest({ type: 'append', messages: [{ ...entry, messageTimestamp: stamp - 90000 }, entry] }), { ignored: 1, stored: 1 });
    assert.equal(journal.all().length, 1);
});
