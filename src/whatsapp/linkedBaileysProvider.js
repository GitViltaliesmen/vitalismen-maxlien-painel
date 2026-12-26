import { ecBaileysTextMode } from './ecTransportMode.js';

export function loadWhatsAppProvider() {
    return ecBaileysTextMode()
        ? import('@whiskeysockets/baileys-ec')
        : import('@whiskeysockets/baileys');
}

const phoneJidPattern = /^(\d{10,15})(?::\d{1,5})?@(?:s\.whatsapp\.net|c\.us)$/;
const lidJidPattern = /^\d{5,24}(?::\d{1,5})?@lid$/;

export function linkedSocketDestination(jid) {
    const digits = phoneJidPattern.exec(String(jid || ''))?.[1];
    return digits ? digits + '@s.whatsapp.net' : jid;
}

export async function linkedInboundPhone(key, lookupPhone) {
    const remote = String(key?.remoteJid || '');
    const phone = phoneJidPattern.exec(remote)?.[1];
    if (phone) return phone;
    if (!lidJidPattern.test(remote)) return '';

    const alternate = phoneJidPattern.exec(String(key.remoteJidAlt || ''))?.[1];
    const legacy = phoneJidPattern.exec(String(key.senderPn || ''))?.[1]
        || (/^\d{10,15}$/.test(key.senderPn || '') ? key.senderPn : '');
    if (alternate && legacy && alternate !== legacy) throw new Error('linked_inbound_sender_conflict');
    if (alternate || legacy) return alternate || legacy;

    if (typeof lookupPhone !== 'function') return '';
    const mapped = await Promise.resolve().then(() => lookupPhone(remote)).catch(() => null);
    return phoneJidPattern.exec(String(mapped || ''))?.[1] || '';
}

export async function processLinkedNotifyMessages(messages, processMessage, handleError) {
    for (const message of messages) {
        try {
            await processMessage(message);
        } catch (error) {
            handleError(error);
        }
    }
}
