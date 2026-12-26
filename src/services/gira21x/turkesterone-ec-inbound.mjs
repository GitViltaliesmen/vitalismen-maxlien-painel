import { TURKESTERONE_HYBRID_PATH, turkesteroneHybridEntryReference } from '../../../public/turkesterona-ec/hybrid-entry.mjs';
import { EC_PRIMARY_QA_PHONE } from '../../whatsapp/ecPrimaryChannelBinding.js';

const offerUrl = 'https://plusmen.shop' + TURKESTERONE_HYBRID_PATH;

export function turkesteroneHybridHandoff({ text, country, provider, phone, messageId, sessionId, received, recovered, claim }) {
    const reference = turkesteroneHybridEntryReference(text);
    const testOnly = phone === EC_PRIMARY_QA_PHONE;
    const eligibleSender = testOnly || (country === 'EC' && /^593\d{9}$/.test(phone || ''));
    if (!reference || !eligibleSender || provider !== 'baileys' || recovered
        || received?.verified !== true || !messageId || !sessionId
        || received.messageId !== messageId || received.sessionId !== sessionId || received.senderPhoneDigits !== phone) {
        return null;
    }

    const verifiedOrigin = claim?.ok === true && claim.claimed === true
        && claim.confidence === 'turkesterone_reference_exact_message'
        && claim.productKey === 'turkesterone_ec' && claim.visitorId === reference
        && claim.path === TURKESTERONE_HYBRID_PATH && claim.sourceUrl === offerUrl && Boolean(claim.visitId);
    return {
        reference,
        messageId,
        status: verifiedOrigin ? 'ready_for_attendance' : 'origin_unconfirmed',
        ...(testOnly ? { testOnly: true } : {}),
        ...(verifiedOrigin ? { visitId: claim.visitId, path: TURKESTERONE_HYBRID_PATH } : {})
    };
}
