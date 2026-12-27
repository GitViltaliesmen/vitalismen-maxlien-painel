import ContactState from '../../models/ContactState.js';
import Message from '../../models/Message.js';
import { basename } from 'node:path';
import { operatorNoAutoResendState } from '../operatorNoAutoResendService.js';
import {
    eligibleTurkesteroneMediaInbound,
    turkesteroneMediaAssetMatches,
    turkesteroneMediaAssetPath
} from '../turkesteroneInitialMediaPolicy.js';
import { buildTurkesteroneGreeting } from '../turkesteroneEcuadorContractV276.js';
import { ecRuntimeContextStore } from '../postSaleLinkedV270Context.js';
import { ecBaileysTextMode } from '../../whatsapp/ecTransportMode.js';
import {
    TURKESTERONE_HYBRID_GREETING_DETAILS,
    TURKESTERONE_HYBRID_KIT_MESSAGE,
    TURKESTERONE_HYBRID_MEDIA,
    TURKESTERONE_HYBRID_PREVIOUS_KIT_FILE,
    TURKESTERONE_HYBRID_PREVIOUS_KIT_MESSAGE
} from './turkesterone-ec-opening-assets.mjs';

const opening = 'turkesteroneHybridGreeting';
const [intro, kits, delivery] = TURKESTERONE_HYBRID_MEDIA;
const previousGreeting = buildTurkesteroneGreeting().replace('Dra. María Fernandes', 'Dra. Valéria Zambrano');
const greetingText = previousGreeting + '\n\n' + TURKESTERONE_HYBRID_GREETING_DETAILS;
const openingTextHistory = [previousGreeting, greetingText, TURKESTERONE_HYBRID_PREVIOUS_KIT_MESSAGE, TURKESTERONE_HYBRID_KIT_MESSAGE];
const openingMediaHistory = [...TURKESTERONE_HYBRID_MEDIA.map(({ file }) => file), TURKESTERONE_HYBRID_PREVIOUS_KIT_FILE]
    .flatMap(file => [file, '/media/uploads/' + basename(file)]);
const steps = [
    { key: 'greeting', kind: 'text', text: greetingText },
    intro,
    delivery,
    kits,
    { key: 'prices', kind: 'text', text: TURKESTERONE_HYBRID_KIT_MESSAGE }
];

export async function sendTurkesteroneHybridGreeting({ state, handoff, chatId, phone, sessionId, messageId }) {
    const context = ecRuntimeContextStore.getStore();
    if (handoff?.status !== 'ready_for_attendance' || handoff.messageId !== messageId
        || !state?._id || !state.lastInboundAt || !chatId
        || process.env.WHATSAPP_AUTO_REPLY_ENABLED !== 'true' || !ecBaileysTextMode()
        || !eligibleTurkesteroneMediaInbound({ context, phone, sessionId, messageId })) return 'not_eligible';
    if (!handoff.testOnly && (operatorNoAutoResendState(state) || state.human?.mode === 'manual')) return 'operator_hold';
    if (!TURKESTERONE_HYBRID_MEDIA.every(turkesteroneMediaAssetMatches)) return 'asset_mismatch';

    const currentInbound = {
        _id: state._id,
        lastInboundAt: state.lastInboundAt,
        'metadata.turkesteroneHybridLead.status': 'ready_for_attendance',
        'metadata.turkesteroneHybridLead.reference': handoff.reference,
        'metadata.turkesteroneHybridLead.messageId': messageId
    };
    if (!handoff.testOnly) {
        currentInbound['metadata.operatorNoAutoResend'] = { $ne: true };
        currentInbound.tags = { $ne: 'manual:no_auto_resend' };
        currentInbound['human.mode'] = { $ne: 'manual' };
    }
    const claimed = await ContactState.updateOne({ ...currentInbound, [`${opening}.attemptedAt`]: { $exists: false } }, { $set: {
        [opening]: { attemptedAt: new Date(), messageId, reference: handoff.reference, status: 'reserved' }
    } });
    if (claimed.modifiedCount !== 1) return 'already_reserved';

    const mark = (status, fields = {}) => ContactState.updateOne({ _id: state._id, [`${opening}.messageId`]: messageId }, {
        $set: { [`${opening}.status`]: status, ...fields }
    });
    const prior = await Message.findOne({
        sessionId, peerPhone: phone, isFromMe: true, provider: 'baileys',
        $or: [
            { body: { $in: openingTextHistory } },
            { mediaUrl: { $in: openingMediaHistory } }
        ]
    })
        .select('_id providerMessageId').lean();
    if (prior) {
        await mark('history_match', { [`${opening}.providerMessageId`]: prior.providerMessageId || prior._id });
        return 'history_match';
    }

    const [{ sendText }, { sendAudio }, { sendImage }] = await Promise.all([
        import('../../whatsapp/sendText.js'), import('../../whatsapp/sendAudio.js'), import('../../whatsapp/sendImage.js')
    ]);
    const mediaJid = `${phone}@s.whatsapp.net`;
    const textJid = handoff.testOnly ? mediaJid : chatId;
    for (const step of steps) {
        const stepPath = `${opening}.steps.${step.key}`;
        const reservation = await ContactState.updateOne({
            ...currentInbound, [`${opening}.messageId`]: messageId, [`${stepPath}.attemptedAt`]: { $exists: false }
        }, { $set: { [stepPath]: { attemptedAt: new Date(), status: 'reserved' } } });
        if (reservation.modifiedCount !== 1) {
            await mark('interrupted');
            return 'interrupted';
        }
        const dedupeKey = `turkesterone_hybrid_ec:${step.key}`;
        const destination = step.kind === 'text' ? textJid : mediaJid;
        const mediaUrl = step.file ? '/media/uploads/' + basename(step.file) : '';
        let socketReceiptId = '';
        const options = {
            async onProviderAccepted({ providerMessageId, sessionId: resolvedSession, ownerPhoneDigits }) {
                socketReceiptId = providerMessageId;
                if (resolvedSession !== sessionId || !ownerPhoneDigits) {
                    throw new Error('hybrid_outbound_session_mismatch');
                }
                await Message.updateOne({
                    _id: providerMessageId, peerPhone: phone, sessionId, isFromMe: true
                }, { $setOnInsert: {
                    chatId, from: 'bot', to: destination, body: step.text || '',
                    type: step.kind === 'text' ? 'chat' : step.kind === 'audio' ? 'ptt' : 'image',
                    hasMedia: Boolean(mediaUrl), ...(mediaUrl ? { mediaUrl } : {}),
                    timestamp: Math.floor(Date.now() / 1000), ownerPhoneDigits,
                    isBot: true, senderRole: 'bot', provider: 'baileys', providerMessageId,
                    ack: 1, deliveryStatus: 'sent', providerStatus: 'provider_accepted'
                } }, { upsert: true });
            },
            sessionId, recipientDigits: phone, country: 'EC', returnDetails: true, humanize: false,
            outboundContext: dedupeKey, antiSpamKey: dedupeKey, dedupeValue: dedupeKey
        };
        const receipt = await Promise.resolve().then(() => {
            if (step.kind === 'text') {
                return sendText(destination, step.text, null, {
                    ...options,
                    sendMode: handoff.testOnly ? 'turkesterone_qa_first_reply' : 'turkesterone_hybrid_greeting',
                    ...(handoff.testOnly ? { turkesteroneQaInboundMessageId: messageId } : {})
                });
            }
            const file = turkesteroneMediaAssetPath(step);
            return ecRuntimeContextStore.run({
                ...context, turkesteroneMediaStep: { offer: 'gira21x_hybrid_ec', phone, sessionId, messageId, key: step.key }
            }, () => {
                const mediaOptions = { ...options, sendMode: 'turkesterone_initial_media' };
                return step.kind === 'audio'
                    ? sendAudio(mediaJid, file, true, mediaOptions)
                    : sendImage(mediaJid, file, '', mediaOptions);
            });
        }).catch(() => null);
        const providerMessageId = socketReceiptId || (receipt?.provider === 'baileys' ? receipt.providerMessageId : '');
        const accepted = receipt?.ok === true && Boolean(socketReceiptId)
            && receipt.providerMessageId === socketReceiptId;
        const fields = {
            [`${stepPath}.status`]: accepted ? 'accepted' : 'unconfirmed',
            ...(providerMessageId ? { [`${stepPath}.providerMessageId`]: providerMessageId } : {}),
            ...(accepted ? { [`${stepPath}.acceptedAt`]: new Date() } : {})
        };
        if (step.key === 'greeting' && providerMessageId) fields[`${opening}.providerMessageId`] = providerMessageId;
        if (step.key === 'greeting' && accepted) fields[`${opening}.acceptedAt`] = new Date();
        await mark(accepted ? 'reserved' : 'unconfirmed', fields);
        if (!accepted) return 'unconfirmed';
    }
    await mark('accepted', { [`${opening}.completedAt`]: new Date() });
    return 'accepted';
}
