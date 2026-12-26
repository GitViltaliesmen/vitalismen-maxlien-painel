import ContactState from '../../models/ContactState.js';
import Message from '../../models/Message.js';
import { operatorNoAutoResendState } from '../operatorNoAutoResendService.js';
import { eligibleTurkesteroneMediaInbound } from '../turkesteroneInitialMediaPolicy.js';
import { buildTurkesteroneGreeting } from '../turkesteroneEcuadorContractV276.js';
import { ecBaileysTextMode } from '../../whatsapp/ecTransportMode.js';
import { sendText } from '../../whatsapp/sendText.js';

const opening = 'turkesteroneHybridGreeting';
const dedupeKey = 'turkesterone_hybrid_ec:greeting';

export async function sendTurkesteroneHybridGreeting({ state, handoff, chatId, phone, sessionId, messageId }) {
    if (handoff?.status !== 'ready_for_attendance' || handoff.messageId !== messageId
        || !state?._id || !chatId || process.env.WHATSAPP_AUTO_REPLY_ENABLED !== 'true' || !ecBaileysTextMode()
        || !eligibleTurkesteroneMediaInbound({ phone, sessionId, messageId })) return 'not_eligible';
    if (!handoff.testOnly && (operatorNoAutoResendState(state) || state.human?.mode === 'manual')) return 'operator_hold';

    const text = buildTurkesteroneGreeting().replace('Dra. María Fernandes', 'Dra. Valéria Zambrano');
    const filter = {
        _id: state._id,
        'metadata.turkesteroneHybridLead.status': 'ready_for_attendance',
        'metadata.turkesteroneHybridLead.reference': handoff.reference,
        'metadata.turkesteroneHybridLead.messageId': messageId,
        [`${opening}.attemptedAt`]: { $exists: false }
    };
    if (!handoff.testOnly) {
        filter['metadata.operatorNoAutoResend'] = { $ne: true };
        filter.tags = { $ne: 'manual:no_auto_resend' };
        filter['human.mode'] = { $ne: 'manual' };
    }
    const claimed = await ContactState.updateOne(filter, { $set: {
        [opening]: { attemptedAt: new Date(), messageId, reference: handoff.reference, status: 'reserved' }
    } });
    if (claimed.modifiedCount !== 1) return 'already_reserved';

    const mark = (status, fields = {}) => ContactState.updateOne({ _id: state._id, [`${opening}.messageId`]: messageId }, {
        $set: { [`${opening}.status`]: status, ...fields }
    });
    const prior = await Message.findOne({ sessionId, peerPhone: phone, isFromMe: true, provider: 'baileys', body: text })
        .select('_id providerMessageId').lean();
    if (prior) {
        await mark('history_match', { [`${opening}.providerMessageId`]: prior.providerMessageId || prior._id });
        return 'history_match';
    }

    const receipt = await sendText(chatId, text, null, {
        sessionId, recipientDigits: phone, country: 'EC', returnDetails: true, humanize: false,
        sendMode: handoff.testOnly ? 'turkesterone_qa_first_reply' : 'turkesterone_hybrid_greeting',
        ...(handoff.testOnly ? { turkesteroneQaInboundMessageId: messageId } : {}),
        outboundContext: dedupeKey, antiSpamKey: dedupeKey, dedupeValue: dedupeKey
    }).catch(() => null);
    if (receipt?.ok === true && receipt.provider === 'baileys' && receipt.providerMessageId) {
        await mark('accepted', { [`${opening}.acceptedAt`]: new Date(), [`${opening}.providerMessageId`]: receipt.providerMessageId });
        return 'accepted';
    }
    await mark('unconfirmed', receipt?.provider === 'baileys' && receipt.providerMessageId
        ? { [`${opening}.providerMessageId`]: receipt.providerMessageId } : {});
    return 'unconfirmed';
}
