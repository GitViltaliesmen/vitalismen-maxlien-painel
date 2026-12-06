import { mxPhone } from './mxInbox.js';
import { linkedDirectAddress } from './linkedRetryMessageStore.js';

const deliveryRank = { failed: 1, server: 2, delivered: 3, read: 4 };

export function persistMxDeliveryReceipt(journal, { key, update, receipt }, now = Date.now()) {
    if (key?.fromMe !== true || !key.id) return null;
    const address = linkedDirectAddress(key.remoteJid);
    if (!address) return null;
    const record = journal.all().findLast((item) => item.direction === 'out' && item.providerId === key.id
        && (linkedDirectAddress(item.address) === address || mxPhone(address) === item.phone));
    if (!record) return null;
    const state = Number(receipt?.readTimestamp) > 0 ? 'read'
        : Number(receipt?.receiptTimestamp) > 0 ? 'delivered'
        : ({ 0: 'failed', 2: 'server', 3: 'delivered', 4: 'read', 5: 'read' })[update?.status];
    if (!state || (deliveryRank[record.deliveryState] || 0) >= deliveryRank[state]
        && !(state === 'failed' && record.deliveryState === 'server')) return null;
    if (state === 'server' && record.deliveryState === 'failed') return null;
    return journal.save({ ...record, deliveryState: state, deliveryCheckedAt: now });
}
