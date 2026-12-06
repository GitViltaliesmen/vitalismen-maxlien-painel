import Message from '../models/Message.js';
import { ecRuntimeContextStore } from '../services/postSaleLinkedV270Context.js';
import { ecBaileysTextMode } from './ecTransportMode.js';
import { ecChannelOwnerDecision } from './ecPrimaryChannelBinding.js';

const digits = value => String(value || '').replace(/\D/g, '');

// Receipt callbacks are outside HTTP/inbound request scopes. Verify the live
// socket before granting context to this one fixed messages.updateMany call.
export const verifiedLinkedReceiptContext = ({ socket, sessionId, providerMessageId }, {
    getSock, getStatus, transportReady, successorCurrent, ownerDecision = ecChannelOwnerDecision
}) => {
    if (!transportReady || !successorCurrent || !socket || !sessionId || !providerMessageId) return null;
    const status = getStatus(sessionId);
    if (getSock(sessionId) !== socket || status?.isReady !== true || status?.status !== 'connected') return null;
    const ownerPhoneDigits = digits(status.ownPhoneDigits);
    const owner = ownerDecision({ sessionId, ownerPhoneDigits });
    if (!ownerPhoneDigits || owner?.allowed !== true || owner.reason !== 'active_channel') return null;
    return Object.freeze({ profile: 'EC_BOT_CORE_OPERATIONAL', method: 'SOCKET',
        path: '/internal/whatsapp/linked-delivery-receipt', writeContext: true,
        linkedReceipt: Object.freeze({ sessionId, providerMessageId, ownerPhoneDigits,
            generation: owner.generation }) });
};

// The panel uses 1=accepted, 2=delivered, 3=read. Baileys uses
// 2=server ack, 3=delivery ack, 4/5=read/played. Never store its raw value.
const statusFromBaileys = (status) => ({
    0: { ack: 0, deliveryStatus: 'failed', providerStatus: 'send_failed' },
    2: { ack: 1, deliveryStatus: 'sent', providerStatus: 'server_ack' },
    3: { ack: 2, deliveryStatus: 'delivered', providerStatus: 'delivery_ack' },
    4: { ack: 3, deliveryStatus: 'read', providerStatus: 'read' },
    5: { ack: 3, deliveryStatus: 'read', providerStatus: 'played' }
})[Number.isInteger(status) ? status : -1] || null;

const receiptDate = (value) => {
    const seconds = Number(value);
    return Number.isFinite(seconds) && seconds > 0
        ? new Date(seconds * 1000)
        : new Date();
};

export const applyLinkedDeliveryReceipt = async ({ key, update, receipt, socket, sessionId } = {}, model = Message) => {
    const providerMessageId = String(key?.id || '').trim();
    if (!key?.fromMe || !providerMessageId || providerMessageId.length > 160) return { applied: false, reason: 'not_outbound_message' };
    if (String(key.remoteJid || '').endsWith('@g.us') || String(key.remoteJid || '') === 'status@broadcast') {
        return { applied: false, reason: 'not_customer_chat' };
    }
    const hasRead = Number(receipt?.readTimestamp || 0) > 0;
    const hasDelivery = Number(receipt?.receiptTimestamp || 0) > 0;
    const status = hasRead
        ? statusFromBaileys(4)
        : hasDelivery
            ? statusFromBaileys(3)
            : statusFromBaileys(update?.status);
    if (!status) return { applied: false, reason: 'no_delivery_evidence' };

    let context = null;
    if (model === Message) {
        const { getSock, getStatus } = await import('./connection.js');
        context = verifiedLinkedReceiptContext({ socket, sessionId, providerMessageId }, {
            getSock, getStatus, transportReady: ecBaileysTextMode(),
            successorCurrent: globalThis.__VITALISMEN_EC_BAILEYS_INGRESS_V265?.isCurrent?.() === true
        });
        if (!context) return { applied: false, reason: 'receipt_socket_not_verified' };
    }

    const filter = {
        provider: 'baileys', providerMessageId, isFromMe: true,
        $or: [{ ack: { $exists: false } }, { ack: { $lt: status.ack || 2 } }]
    };
    if (status.ack === 1) filter.providerStatus = { $ne: 'send_failed' };
    if (context) filter.sessionId = context.linkedReceipt.sessionId;
    const at = receiptDate(hasRead ? receipt.readTimestamp : hasDelivery ? receipt.receiptTimestamp : null);
    const fields = {
        ack: status.ack,
        deliveryStatus: status.deliveryStatus,
        providerStatus: status.providerStatus,
        sendError: status.ack === 0 ? 'O WhatsApp informou falha para este envio.' : ''
    };
    if (status.ack >= 2) fields.deliveredAt = at;
    if (status.ack >= 3) fields.readAt = at;
    // No insert/upsert, order change, send, replay, or historical state inference.
    // Disable timestamp middleware so only receipt-owned fields are modified.
    // Await the lazy Mongoose Query here, while the verified scope is active.
    const persist = async () => await model.updateMany(filter, { $set: fields }, { timestamps: false, upsert: false });
    const result = context ? await ecRuntimeContextStore.run(context, persist) : await persist();
    return { applied: Boolean(result.modifiedCount), reason: result.modifiedCount ? 'receipt_persisted' : 'message_missing_or_not_newer' };
};
