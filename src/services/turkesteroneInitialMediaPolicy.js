import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { ecRuntimeContextStore } from './postSaleLinkedV270Context.js';
import { TURKESTERONE_HYBRID_MEDIA } from './gira21x/turkesterone-ec-opening-assets.mjs';

export const TURKESTERONE_MEDIA_STEPS = Object.freeze([
    Object.freeze({
        key: 'intro', kind: 'audio', file: 'media/templates/EC/CONHECER_NECESSIDADES_CLIENTES.ogg',
        sha256: '6fa23dcc51bd537f50d290a242274e463b29915217567cc56d2401b0b71b74b4'
    }),
    Object.freeze({
        key: 'proof', kind: 'image', file: 'media/sales/shared/social_01.jpeg',
        sha256: '8c5ad2f65fcdba74c65492505f1b6718e960674c17c0ac826314a8ffc8ffa0d8'
    }),
    Object.freeze({
        key: 'bottle', kind: 'image', file: 'media/sales/ec/turkesterone.png',
        sha256: 'e0446b5ff5618268090015271ff80e3ae71bafb1b9da1928c1b25810ba8721d0'
    })
]);

export const turkesteroneMediaAssetPath = (step) => step.file.startsWith('/opt/')
    ? step.file
    : path.resolve('public', step.file);

export const turkesteroneMediaAssetMatches = (step) => {
    try {
        return createHash('sha256').update(readFileSync(turkesteroneMediaAssetPath(step))).digest('hex') === step.sha256;
    } catch {
        return false;
    }
};

// The waveform describes the entire approved OGG. Its file hash binds the
// metadata to the exact recording for automatic and manual voice notes.
export const turkesteroneHybridVoiceNoteMetadata = (filePath) => {
    const step = TURKESTERONE_HYBRID_MEDIA.find(({ file, voiceNote }) => file === filePath && voiceNote);
    if (!step || !turkesteroneMediaAssetMatches(step)) return null;

    return {
        seconds: step.voiceNote.seconds,
        waveform: Buffer.from(step.voiceNote.waveformBase64, 'base64')
    };
};

export const eligibleTurkesteroneMediaInbound = ({
    context = ecRuntimeContextStore.getStore(), sessionId, phone, messageId,
    authorized = globalThis.__VITALISMEN_EC_BAILEYS_INGRESS_V265?.isCurrent?.() === true
} = {}) => {
    const inbound = context?.baileysInbound;
    return authorized === true && context?.writeContext === true
        && context.method === 'SOCKET' && context.path === '/internal/whatsapp/baileys-inbound'
        && inbound?.verified === true && Boolean(messageId && sessionId)
        && inbound.messageId === messageId && inbound.sessionId === sessionId
        && inbound.senderPhoneDigits === phone && /^(?:593\d{9}|5515998038637)$/.test(phone || '');
};

export const turkesteroneInitialMediaAllowed = ({
    options = {}, kind, jid, filePath, context = ecRuntimeContextStore.getStore(), authorized
} = {}) => {
    const authorization = context?.turkesteroneMediaStep;
    if (!authorization || options.sendMode !== 'turkesterone_initial_media' || options.country !== 'EC') return false;
    const steps = authorization.offer === 'gira21x_hybrid_ec' ? TURKESTERONE_HYBRID_MEDIA : TURKESTERONE_MEDIA_STEPS;
    const step = steps.find(({ key }) => key === authorization.key);
    return Boolean(step && step.kind === kind
        && jid === `${authorization.phone}@s.whatsapp.net`
        && options.recipientDigits === authorization.phone
        && options.sessionId === authorization.sessionId
        && filePath === turkesteroneMediaAssetPath(step)
        && eligibleTurkesteroneMediaInbound({ context, ...authorization, authorized })
        && turkesteroneMediaAssetMatches(step));
};
