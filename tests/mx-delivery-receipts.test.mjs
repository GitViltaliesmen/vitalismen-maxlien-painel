import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { createMxJournal } from '../src/whatsapp/mxInbox.js';
import { persistMxDeliveryReceipt } from '../src/whatsapp/mxDeliveryReceipts.js';

test('recibo MX usa o identificador e o destinatário do envio, inclusive após recarga', (t) => {
    const path = mkdtempSync(join(tmpdir(), 'mx-receipt-'));
    const file = join(path, 'messages.ndjson');
    let journal = createMxJournal(file);
    t.after(() => { journal.close(); rmSync(path, { recursive: true, force: true }); });
    const key = { id: 'test-message', remoteJid: '123456789012345@lid', fromMe: true };
    const row = { id: 'out:local', phone: '528100000000', address: key.remoteJid,
        providerId: key.id, direction: 'out', status: 'unknown' };
    journal.save(row);
    assert.equal(persistMxDeliveryReceipt(journal, { key, update: { status: 1 } }), null);
    assert.equal(persistMxDeliveryReceipt(journal, { key, update: { status: 2 } }).deliveryState, 'server');
    assert.equal(persistMxDeliveryReceipt(journal, { key, update: { status: 0 } }).deliveryState, 'failed');
    assert.equal(persistMxDeliveryReceipt(journal, { key, update: { status: 2 } }), null);
    assert.equal(persistMxDeliveryReceipt(journal, { key: { ...key, remoteJid: '123456789012346@lid' }, update: { status: 4 } }), null);
    assert.equal(persistMxDeliveryReceipt(journal, { key: { ...key, fromMe: false }, update: { status: 4 } }), null);
    assert.equal(persistMxDeliveryReceipt(journal, { key, receipt: { receiptTimestamp: 20 } }).deliveryState, 'delivered');
    assert.equal(persistMxDeliveryReceipt(journal, { key, update: { status: 0 } }), null);
    assert.equal(persistMxDeliveryReceipt(journal, { key, receipt: { readTimestamp: 21 } }).deliveryState, 'read');
    journal.close();
    journal = createMxJournal(file);
    assert.equal(journal.get(row.id).deliveryState, 'read');
    assert.equal(journal.all().length, 1);
});
