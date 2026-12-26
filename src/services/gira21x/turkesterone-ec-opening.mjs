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
import { sendText } from '../../whatsapp/sendText.js';
import { TURKESTERONE_HYBRID_KIT_MESSAGE, TURKESTERONE_HYBRID_MEDIA } from './turkesterone-ec-opening-assets.mjs';

const opening = 'turkesteroneHybridGreeting';
const [intro, kits, delivery] = TURKESTERONE_HYBRID_MEDIA;
const greetingText = buildTurkesteroneGreeting().replace('Dra. María Fernandes', 'Dra. Valéria Zambrano');
const steps = [
    { key: 'greeting', kind: 'text', text: greetingText },
    intro,
    kits,
    { key: 'prices', kind: 'text', text: TURKESTERONE_HYBRID_KIT_MESSAGE },
    delivery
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
            { body: { $in: [greetingText, TURKESTERONE_HYBRID_KIT_MESSAGE] } },
            { mediaUrl: { $in: TURKESTERONE_HYBRID_MEDIA.flatMap(({ file }) => [file, '/media/uploads/' + basename(file)]) } }
        ]
    })
        .select('_id providerMessageId').lean();
    if (prior) {
        await mark('history_match', { [`${opening}.providerMessageId`]: prior.providerMessageId || prior._id });
        return 'history_match';
    }

    const [{ sendAudio }, { sendImage }] = await Promise.all([
        import('../../whatsapp/sendAudio.js'), import('../../whatsapp/sendImage.js')
    ]);
    const mediaJid = `${phone}@s.whatsapp.net`;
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
        const options = {
            sessionId, recipientDigits: phone, country: 'EC', returnDetails: true, humanize: false,
            outboundContext: dedupeKey, antiSpamKey: dedupeKey, dedupeValue: dedupeKey
        };
        const receipt = await Promise.resolve().then(() => {
            if (step.kind === 'text') {
                return sendText(chatId, step.text, null, {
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
        const providerMessageId = receipt?.provider === 'baileys' ? receipt.providerMessageId : '';
        const accepted = receipt?.ok === true && Boolean(providerMessageId);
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
