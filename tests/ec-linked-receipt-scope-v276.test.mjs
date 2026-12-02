import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import { AsyncLocalStorage } from 'node:async_hooks';

// Execute the production receipt module with a live-socket fixture and a
// guarded persistence sink. No HTTP request context or external transport.
function fixture({ current = true, owner = true, stale = false, ready = true } = {}) {
    const store = new AsyncLocalStorage();
    const socket = {}, writes = [];
    const connection = { getSock: () => stale ? {} : socket,
        getStatus: () => ({ isReady: ready, status: ready ? 'connected' : 'disconnected', ownPhoneDigits: '553171862958' }) };
    // Mongoose returns a lazy Query: the database guard runs when its thenable
    // executes, not when updateMany constructs the query.
    const Message = { updateMany(filter, update, options) {
        return { then(resolve, reject) { try {
        const scope = store.getStore();
        if (!scope?.writeContext) throw Error('ec_bot_core_mongo_write_blocked:messages.updateMany');
        assert.equal(scope.path, '/internal/whatsapp/linked-delivery-receipt');
        assert.equal(scope.linkedReceipt.providerMessageId, filter.providerMessageId);
        assert.equal(scope.linkedReceipt.sessionId, filter.sessionId);
        assert.equal(filter.provider, 'baileys'); assert.equal(filter.isFromMe, true);
        assert.equal(options.upsert, false); assert.equal(options.timestamps, false);
        assert.deepEqual(Object.keys(update), ['$set']);
        writes.push({ filter, update }); resolve({ modifiedCount: 1 });
        } catch (error) { reject(error); } } };
    } };
    const context = vm.createContext({ Message, ecRuntimeContextStore: store,
        ecBaileysTextMode: () => true, connection,
        ecChannelOwnerDecision: () => ({ allowed: owner, reason: owner ? 'active_channel' : 'unapproved_account', generation: 1 }),
        __VITALISMEN_EC_BAILEYS_INGRESS_V265: { isCurrent: () => current } });
    const code = fs.readFileSync('src/whatsapp/linkedDeliveryReceipts.js', 'utf8')
        .replace(/^import .*;\r?$/gm, '')
        .replace(/export const /g, 'const ')
        .replace("await import('./connection.js')", 'connection');
    vm.runInContext(code + '\nglobalThis.applyReceipt = applyLinkedDeliveryReceipt;', context);
    const key = { fromMe: true, id: 'same-provider-message', remoteJid: '593991234567@s.whatsapp.net' };
    return { store, writes, event: { key, socket, sessionId: '5531971862958', update: { status: 3 } }, apply: context.applyReceipt };
}

test('lazy Mongoose receipt query executes inside its verified context without leaking it', async () => {
    const f = fixture();
    assert.equal(f.store.getStore(), undefined);
    assert.equal((await f.apply(f.event)).applied, true);
    assert.equal(f.writes.length, 1);
    assert.equal(f.writes[0].update.$set.ack, 2);
    assert.equal(f.writes[0].update.$set.deliveryStatus, 'delivered');
    assert.equal(f.store.getStore(), undefined);
});

for (const [label, options] of Object.entries({ staleSocket: { stale: true }, unapprovedOwner: { owner: false }, unsealedRuntime: { current: false }, disconnectedSocket: { ready: false } })) {
    test('receipt does not write when ' + label, async () => {
        const f = fixture(options);
        assert.equal((await f.apply(f.event)).reason, 'receipt_socket_not_verified');
        assert.equal(f.writes.length, 0);
    });
}

test('inbound, missing proof and group events cannot obtain receipt write authority', async () => {
    for (const key of [{ fromMe: false, id: 'id', remoteJid: '593991234567@s.whatsapp.net' },
        { fromMe: true, id: 'id', remoteJid: '123@g.us' }, { fromMe: true, remoteJid: '593991234567@s.whatsapp.net' }]) {
        const f = fixture(); await f.apply({ ...f.event, key }); assert.equal(f.writes.length, 0);
    }
    const f = fixture();
    assert.equal((await f.apply({ ...f.event, update: { status: 1 } })).reason, 'no_delivery_evidence');
    assert.equal(f.writes.length, 0);
});

test('read receipt changes receipt fields only; never creates or sends a message', async () => {
    const f = fixture();
    await f.apply({ ...f.event, update: undefined, receipt: { readTimestamp: 1796160000 } });
    const fields = f.writes[0].update.$set;
    assert.equal(fields.ack, 3); assert.equal(fields.deliveryStatus, 'read');
    assert.deepEqual(Object.keys(fields).sort(), ['ack', 'deliveredAt', 'deliveryStatus', 'providerStatus', 'readAt', 'sendError']);
    assert.equal(f.writes[0].filter.providerMessageId, f.event.key.id);
});
