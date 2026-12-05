import { randomUUID } from 'node:crypto';
import { closeSync, fsyncSync, mkdirSync, readFileSync, openSync, renameSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

export const MX_OWNER = '5515991418416';
export const MX_QA = '5515998038637';

export function mxDeviceOwner(jid) {
    return /^([0-9]+)(?::[0-9]+)?@s\.whatsapp\.net$/.exec(jid || '')?.[1] || '';
}

export function mxConnectionAfterClose(reason, owner) {
    if (reason === 401 || reason === 500) return 'logged_out';
    if (reason === 403 || reason === 411) return 'link_refused';
    if (reason === 440) return 'conflict';
    if ([408, 428, 503, 515].includes(reason) && owner === MX_OWNER) return 'reconnecting';
    return 'disconnected';
}

export function archiveMxDevice(dataDir) {
    const retired = join(dataDir, 'device-retired');
    mkdirSync(retired, { mode: 0o700, recursive: true });
    renameSync(join(dataDir, 'device'), join(retired, randomUUID()));
}

export function mxPhone(value) {
    const digits = /^(\d+)(?::\d+)?(?:@s\.whatsapp\.net)?$/.exec(String(value || ''))?.[1];
    if (digits === MX_QA || /^52\d{10}$/.test(digits || '')) return digits;
    return /^521\d{10}$/.test(digits || '') ? `52${digits.slice(3)}` : '';
}

export function mxInbound(message) {
    const { key, message: content, messageTimestamp } = message;
    if (!key?.id || key.fromMe || !content) return null;
    const address = key.remoteJid || '';
    if (!/@(?:s\.whatsapp\.net|lid)$/.test(address)) return null;
    const phone = mxPhone(address) || mxPhone(key.remoteJidAlt) || mxPhone(key.senderPn);
    if (!phone) return null;
    const text = content.conversation ?? content.extendedTextMessage?.text;
    const media = ['audioMessage', 'imageMessage', 'videoMessage', 'documentMessage', 'stickerMessage'].find((kind) => content[kind]);
    if (typeof text !== 'string' && !media) return null;
    const body = typeof text === 'string' ? text.slice(0, 8000) : 'Mídia recebida. Abra a conversa no WhatsApp para ver o conteúdo.';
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

export function acceptMxInbound(journal, event) {
    if (event?.type !== 'notify') return 0;
    let stored = 0;
    for (const message of event.messages || []) {
        const record = mxInbound(message);
        if (!record || journal.get(record.id)) continue;
        journal.save(record);
        stored += 1;
    }
    return stored;
}
