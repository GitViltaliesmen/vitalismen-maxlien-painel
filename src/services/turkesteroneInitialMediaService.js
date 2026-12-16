import ContactState from '../models/ContactState.js';
import { ecRuntimeContextStore } from './postSaleLinkedV270Context.js';
import { SHARED_NICHE_TESTIMONIAL_CAPTION } from './salesMediaCatalog.js';
import { turkesteroneVisitReference } from './turkesteroneEcuadorContractV276.js';
import {
    eligibleTurkesteroneMediaInbound,
    TURKESTERONE_MEDIA_STEPS,
    turkesteroneMediaAssetMatches,
    turkesteroneMediaAssetPath
} from './turkesteroneInitialMediaPolicy.js';

const MEDIA_STATE = 'metadata.turkesteroneInitialMedia';
const captions = {
    proof: SHARED_NICHE_TESTIMONIAL_CAPTION,
    bottle: 'Este es el frasco de Turkesterone Ecuador.'
};

export const sendTurkesteroneInitialMedia = async ({
    contactStateId, reference, phone, sessionId, messageId
} = {}) => {
    const context = ecRuntimeContextStore.getStore();
    const identity = { sessionId, phone, messageId };
    if (!turkesteroneVisitReference(reference) || !eligibleTurkesteroneMediaInbound({ context, ...identity })) {
        return 'unverified_inbound';
    }
    if (!TURKESTERONE_MEDIA_STEPS.every(turkesteroneMediaAssetMatches)) return 'asset_mismatch';
    const claim = await ContactState.updateOne({
        _id: contactStateId,
        'metadata.vslProductKey': 'turkesterone_ec',
        'metadata.vslVisitorId': reference,
        [`${MEDIA_STATE}.startedAt`]: { $exists: false }
    }, {
        $set: {
            [MEDIA_STATE]: { reference, messageId, startedAt: new Date(), status: 'sending' }
        }
    });
    if (claim.modifiedCount !== 1) return 'already_started_or_visit_changed';

    const [{ sendAudio }, { sendImage }] = await Promise.all([
        import('../whatsapp/sendAudio.js'), import('../whatsapp/sendImage.js')
    ]);
    const jid = `${phone}@s.whatsapp.net`;
    for (const step of TURKESTERONE_MEDIA_STEPS) {
        const stepPath = `${MEDIA_STATE}.steps.${step.key}`;
        const filter = { _id: contactStateId, [`${MEDIA_STATE}.messageId`]: messageId };
        await ContactState.updateOne(filter, { $set: { [`${stepPath}.attemptedAt`]: new Date() } });
        const file = turkesteroneMediaAssetPath(step);
        const options = {
            sessionId, recipientDigits: phone, country: 'EC', returnDetails: true,
            sendMode: 'turkesterone_initial_media', outboundContext: `turkesterone_initial_${step.key}`,
            dedupeValue: `turkesterone_initial_${step.key}`
        };
        const receipt = await ecRuntimeContextStore.run({
            ...context, turkesteroneMediaStep: { ...identity, key: step.key }
        }, async () => step.kind === 'audio'
            ? sendAudio(jid, file, true, options)
            : sendImage(jid, file, captions[step.key], options)).catch(() => null);
        if (receipt?.ok !== true || receipt.provider !== 'baileys' || !receipt.providerMessageId) {
            await ContactState.updateOne(filter, {
                $set: {
                    [`${MEDIA_STATE}.status`]: 'needs_review',
                    [`${stepPath}.status`]: 'unconfirmed'
                }
            });
            return 'needs_review';
        }
        await ContactState.updateOne(filter, {
            $set: {
                [`${stepPath}.status`]: 'accepted',
                [`${stepPath}.providerMessageId`]: receipt.providerMessageId,
                [`${stepPath}.acceptedAt`]: new Date()
            }
        });
    }
    await ContactState.updateOne(
        { _id: contactStateId, [`${MEDIA_STATE}.messageId`]: messageId },
        { $set: { [`${MEDIA_STATE}.status`]: 'accepted', [`${MEDIA_STATE}.completedAt`]: new Date() } }
    );
    return 'accepted';
};
