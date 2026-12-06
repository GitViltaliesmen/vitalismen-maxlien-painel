import { randomUUID } from 'node:crypto';
import { closeSync, fsyncSync, mkdirSync, readFileSync, openSync, renameSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

export const MX_OWNER = '5515991418416';
export const MX_QA = '5515998038637';
export const MX_QA_LEGACY = '551598038637';
const mxCheckoutReference = /^TKMX-[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export function registerMxVslLead(journal, input, now = Date.now()) {
    const { reference, phone, name = '', city = '', region = '' } = input || {};
    if (typeof reference !== 'string' || !mxCheckoutReference.test(reference)
        || typeof phone !== 'string' || !/^52\d{10}$/.test(phone)
        || ![name, city, region].every((value) => typeof value === 'string' && value.length <= 100 && !/[\r\n]/.test(value))) return 'invalid';
    const id = `vsl:${reference.toUpperCase()}`;
    const existing = journal.get(id);
    if (existing) return existing.phone === phone ? 'saved' : 'conflict';
    journal.save({ id, phone, reference, name: name.trim(), city: city.trim(), region: region.trim(), at: now, vslLead: true });
    return 'saved';
}

export function mxDeviceOwner(jid) {
    return /^([0-9]+)(?::[0-9]+)?@s\.whatsapp\.net$/.exec(jid || '')?.[1] || '';
}

const badSessionRetryIntervalMs = 15 * 60 * 1000;

export function mxConnectionAfterClose(reason, owner, elapsedSinceBadSessionRetryMs = Infinity) {
    if (reason === 401) return 'logged_out';
    if (reason === 403 || reason === 411) return 'link_refused';
    if (reason === 440) return 'conflict';
    if (owner !== MX_OWNER) return 'disconnected';
    // Baileys also uses 500 when the stream does not identify a reason.
    if (reason === 500 && elapsedSinceBadSessionRetryMs >= badSessionRetryIntervalMs) return 'reconnecting';
    if ([408, 428, 503, 515].includes(reason)) return 'reconnecting';
    return 'disconnected';
}

export function archiveMxDevice(dataDir) {
    const retired = join(dataDir, 'device-retired');
    mkdirSync(retired, { mode: 0o700, recursive: true });
    renameSync(join(dataDir, 'device'), join(retired, randomUUID()));
}

export function mxPhone(value) {
    const digits = /^\+?(\d+)(?::\d+)?(?:@s\.whatsapp\.net)?$/.exec(String(value || ''))?.[1];
    if (digits === MX_QA || digits === MX_QA_LEGACY) return MX_QA;
    if (/^52\d{10}$/.test(digits || '')) return digits;
    return /^521\d{10}$/.test(digits || '') ? `52${digits.slice(3)}` : '';
}

function mxLid(value) {
    const user = /^(\d+)(?::\d+)?@lid$/.exec(value || '')?.[1];
    return user ? `${user}@lid` : '';
}

export function mxInbound(message, phoneForLid = () => '', normalizeContent = (content) => content) {
    const { key, message: content, messageTimestamp } = message;
    if (!key?.id || key.fromMe || !content) return null;
    const address = key.remoteJid || '';
    if (!/@(?:s\.whatsapp\.net|lid)$/.test(address)) return null;
    const lid = mxLid(address);
    const providerPhone = [key.remoteJidAlt, key.senderPn, key.participantPn, key.participantAlt, key.participant]
        .find((value) => /^\+?\d+(?::\d+)?(?:@s\.whatsapp\.net)?$/.test(value || ''));
    const inner = normalizeContent(content) || {};
    const text = inner.conversation ?? inner.extendedTextMessage?.text;
    const media = ['audioMessage', 'imageMessage', 'videoMessage', 'documentMessage', 'stickerMessage'].find((kind) => inner[kind]);
    if (typeof text !== 'string' && !media) return null;
    const body = typeof text === 'string' ? text.slice(0, 8000) : 'Mídia recebida. Abra a conversa no WhatsApp para ver o conteúdo.';
    const phone = lid ? (providerPhone ? mxPhone(providerPhone) : phoneForLid(lid)) : mxPhone(address);
    if (!phone) return null;
    return {
        id: `in:${phone}:${key.id}`,
        address, phone, direction: 'in', body,
        name: typeof message.pushName === 'string' ? message.pushName.slice(0, 100) : '',
        at: Number(messageTimestamp) * 1000 || Date.now()
    };
}

export function createMxJournal(path) {
    const records = new Map();
    const fd = openSync(path, 'a+', 0o600);
    try {
        const data = readFileSync(fd, 'utf8');
        if (data && !data.endsWith('\n')) throw new Error('Registro incompleto. Verifique o jornal antes de iniciar.');
        for (const line of data.split('\n').filter(Boolean)) {
            const record = JSON.parse(line);
            records.set(record.id, record);
        }
    } catch (error) {
        closeSync(fd);
        throw error;
    }
    return {
        get: (id) => records.get(id),
        all: () => [...records.values()],
        save(record) {
            writeFileSync(fd, `${JSON.stringify(record)}\n`, 'utf8');
            fsyncSync(fd);
            records.set(record.id, record);
            return record;
        },
        close: () => closeSync(fd)
    };
}

export function createMxInboundCapture(journal, { normalizeContent, now = Date.now, onNewMessage, onUnresolvedCheckout } = {}) {
    const phones = new Map();
    const pending = new Map();
    const maxAge = 24 * 60 * 60 * 1000;
    const form = /^Referencia: TKMX-[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}\s*$/im;
    const lookup = (lid) => phones.get(lid) || '';
    const checkoutPhone = (body) => {
        if (!body.startsWith('Hola, quiero conocer la oferta de Turkesterone México.')) return '';
        const reference = /^Referencia: (TKMX-[0-9a-f-]+)[ \t]*$/im.exec(body)?.[1];
        if (!reference || !mxCheckoutReference.test(reference)) return '';
        const lead = journal.get(`vsl:${reference.toUpperCase()}`);
        if (!lead?.vslLead || now() - lead.at > maxAge) return '';
        return lead.phone;
    };

    function capture(message, type) {
        const age = now() - Number(message?.messageTimestamp) * 1000;
        if (type === 'append' && (!Number.isFinite(age) || age > maxAge || age < -60_000)) return 'ignored';
        const record = mxInbound(message, lookup, normalizeContent);
        if (record) {
            if (type === 'append' && record.phone !== MX_QA && !form.test(record.body)) return 'ignored';
            if (journal.get(record.id)) return 'duplicate';
            const received = journal.save({ ...record, receivedAt: now() });
            if (type === 'notify' || (age >= -5000 && age <= 10000 && form.test(record.body))) onNewMessage?.(received);
            return record.phone === MX_QA ? 'qa' : 'stored';
        }
        const lid = mxLid(message?.key?.remoteJid);
        if (!lid || lookup(lid) || message.key.fromMe || !message.key.id || !message.message) return 'filtered';
        if (pending.size >= 200) pending.delete(pending.keys().next().value);
        pending.set(`${lid}:${message.key.id}`, { lid, message, type, expires: now() + 15 * 60_000 });
        if (onUnresolvedCheckout) {
            const content = (normalizeContent || ((value) => value))(message.message) || {};
            const text = content.conversation ?? content.extendedTextMessage?.text;
            const hint = typeof text === 'string' ? checkoutPhone(text) : '';
            if (hint) onUnresolvedCheckout(hint, lid);
        }
        return 'awaitingPhone';
    }

    return {
        ingest(event) {
            if (!['notify', 'append'].includes(event?.type)) return {};
            const stats = {};
            for (const message of event.messages || []) {
                const result = capture(message, event.type);
                stats[result] = (stats[result] || 0) + 1;
            }
            return stats;
        },
        learn(lid, jid) {
            const key = mxLid(/^\d+$/.test(lid || '') ? `${lid}@lid` : lid);
            const phone = mxPhone(jid);
            if (!key || !phone) return 0;
            const previous = lookup(key);
            if (previous && previous !== phone) return 0;
            if (phones.size >= 1000 && !previous) phones.delete(phones.keys().next().value);
            phones.set(key, phone);
            let restored = 0;
            for (const [id, item] of pending) {
                if (item.expires < now()) pending.delete(id);
                else if (item.lid === key) {
                    pending.delete(id);
                    if (['stored', 'qa'].includes(capture(item.message, item.type))) restored += 1;
                }
            }
            return restored;
        }
    };
}

export function listMxChats(journal) {
    const records = journal.all();
    const chats = new Map([[MX_QA, { phone: MX_QA, name: 'Teste autorizado · 8637', inboundAt: 0, replyAt: 0, unreadCount: 0, qa: true }]]);
    for (const record of records) {
        if (!record.direction && !record.manualEntry && !record.vslLead) continue;
        const chat = chats.get(record.phone) || { phone: record.phone, name: '', inboundAt: 0, replyAt: 0, unreadCount: 0 };
        if (record.vslLead && record.at >= (chat.vslAt || 0)) {
            chat.vslAt = record.at;
            if (!chat.inboundAt && record.name) chat.name = record.name;
        }
        if (record.manualEntry) {
            chat.manualEntry = true;
            chat.createdAt = record.at;
        }
        if (record.direction === 'in' && record.at >= chat.inboundAt) {
            if (!chat.qa) chat.name = record.name || chat.name;
            chat.inboundAt = record.at;
        }
        if (record.direction === 'out' && record.status === 'accepted' && !record.id.startsWith('welcome:')) {
            chat.replyAt = Math.max(chat.replyAt, record.at);
        }
        chats.set(record.phone, chat);
    }
    for (const record of records) {
        if (record.direction !== 'in') continue;
        const chat = chats.get(record.phone);
        const through = journal.get(`read:${record.phone}`)?.messageId;
        if (through === record.id) chat.unreadCount = 0;
        else if (through || record.at > chat.replyAt) chat.unreadCount += 1;
    }
    for (const chat of chats.values()) {
        const saved = journal.get(`profile:${chat.phone}`)?.profile;
        chat.status = saved?.status || 'novo';
        if (!chat.qa && saved?.name) chat.name = saved.name;
    }
    return [...chats.values()].sort((a, b) => Number(Boolean(b.qa)) - Number(Boolean(a.qa))
        || Number(b.unreadCount > 0) - Number(a.unreadCount > 0)
        || Math.max(b.inboundAt, b.replyAt, b.createdAt || 0, b.vslAt || 0) - Math.max(a.inboundAt, a.replyAt, a.createdAt || 0, a.vslAt || 0));
}

export function markMxChatRead(journal, phone, messageId) {
    const known = journal.get(messageId);
    if (known?.phone !== phone || known.direction !== 'in') return null;
    const id = `read:${phone}`;
    const saved = journal.get(id)?.messageId;
    const received = journal.all().filter((item) => item.phone === phone && item.direction === 'in');
    const index = received.findIndex((item) => item.id === messageId);
    const previous = received.findIndex((item) => item.id === saved);
    if (index > previous) journal.save({ id, phone, messageId });
    return { unreadCount: received.length - 1 - Math.max(previous, index) };
}
