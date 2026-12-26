import ContactState from '../models/ContactState.js';
import { ecRuntimeContextStore } from './postSaleLinkedV270Context.js';
import { eligibleTurkesteroneMediaInbound } from './turkesteroneInitialMediaPolicy.js';

const digitsOnly = (value) => String(value || '').replace(/\D/g, '');

export const operatorNoAutoResendState = (state = {}) => (
    state?.metadata?.operatorNoAutoResend === true
    || (Array.isArray(state?.tags) && state.tags.includes('manual:no_auto_resend'))
);

export const operatorNoAutoResendForTarget = async ({ jid = '', recipientDigits = '', sendMode = '', turkesteroneQaInboundMessageId = '' } = {}) => {
    if (sendMode === 'manual_panel') return false;
    const phone = digitsOnly(recipientDigits || jid);
    if (!phone) return false;
    const context = ecRuntimeContextStore.getStore();
    const inbound = context?.baileysInbound;
    if (sendMode === 'turkesterone_initial_media' && phone === '5515998038637'
        && digitsOnly(jid) === phone && context?.turkesteroneMediaStep?.phone === phone
        && eligibleTurkesteroneMediaInbound({ ...context.turkesteroneMediaStep, context })) return false;
    if (sendMode === 'turkesterone_qa_first_reply'
        && phone === '5515998038637'
        && digitsOnly(jid) === phone
        && context?.writeContext === true
        && context.method === 'SOCKET'
        && context.path === '/internal/whatsapp/baileys-inbound'
        && inbound?.verified === true
        && inbound.senderPhoneDigits === phone
        && turkesteroneQaInboundMessageId
        && inbound.messageId === turkesteroneQaInboundMessageId) return false;
    const tail = phone.slice(-9);
    const state = await ContactState.findOne({
        $and: [
            {
                $or: [
                    { phoneDigits: phone },
                    { phoneDigits: { $regex: `${tail}$` } },
                    { chatId: { $regex: tail } }
                ]
            },
            {
                $or: [
                    { 'metadata.operatorNoAutoResend': true },
                    { tags: 'manual:no_auto_resend' }
                ]
            }
        ]
    }).select('_id').lean();
    return Boolean(state);
};
