import { randomUUID } from 'node:crypto';
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import express from 'express';
import pino from 'pino';
import QRCode from 'qrcode';
import { DisconnectReason, fetchLatestBaileysVersion, makeWASocket, useMultiFileAuthState } from '@whiskeysockets/baileys';
import { acceptMxInbound, createMxJournal, MX_OWNER, MX_QA, mxPhone } from './mxInbox.js';

const dataDir = process.env.MX_INBOX_STATE_DIR;
if (!dataDir) throw new Error('MX_INBOX_STATE_DIR ausente');
const authDir = join(dataDir, 'device');
mkdirSync(authDir, { recursive: true, mode: 0o700 });
const journal = createMxJournal(join(dataDir, 'messages.ndjson'));
const auth = await useMultiFileAuthState(authDir);
const qaOnly = process.env.MX_ALLOW_CUSTOMER_REPLIES !== 'true';
const app = express();
app.disable('x-powered-by');
let socket;
let connection = 'unlinked';
let qr = '';
let retry;

async function connect() {
    if (socket || connection === 'connecting' || connection === 'unexpected_number') return;
    clearTimeout(retry);
    connection = 'connecting';
    let client;
    try {
        const { version } = await fetchLatestBaileysVersion();
        client = makeWASocket({
            version, auth: auth.state, printQRInTerminal: false, syncFullHistory: false,
            logger: pino({ level: 'silent' }), browser: ['Vitalismen México', 'Chrome', '1.0.0']
        });
    } catch {
        connection = 'disconnected';
        return;
    }
    socket = client;
    client.ev.on('creds.update', () => auth.saveCreds().catch(() => {
        if (socket === client) client.end(new Error('Falha ao persistir a sessão MX'));
    }));
    client.ev.on('connection.update', (update) => {
        if (socket !== client) return;
        if (update.qr) {
            qr = update.qr;
            connection = 'pairing';
        }
        if (update.connection === 'open') {
            qr = '';
            const owner = /^([0-9]+)(?::[0-9]+)?@s\.whatsapp\.net$/.exec(client.user?.id || '')?.[1];
            if (owner !== MX_OWNER) {
                socket = undefined;
                connection = 'unexpected_number';
                client.end();
                return;
            }
            connection = 'connected';
        }
        if (update.connection === 'close') {
            qr = '';
            socket = undefined;
            const reason = update.lastDisconnect?.error?.output?.statusCode;
            connection = reason === DisconnectReason.loggedOut ? 'logged_out' : 'disconnected';
            const canReconnect = auth.state.creds.registered && [
                DisconnectReason.restartRequired, DisconnectReason.connectionLost,
                DisconnectReason.connectionClosed, DisconnectReason.timedOut, DisconnectReason.unavailableService
            ].includes(reason);
            if (canReconnect) retry = setTimeout(() => void connect(), 6000);
        }
    });
    client.ev.on('messages.upsert', (event) => {
        if (socket === client && connection === 'connected') acceptMxInbound(journal, event);
    });
}

app.use('/api/mx-inbox', async (req, res, next) => {
    res.set('Cache-Control', 'no-store');
    const authorization = req.get('authorization') || '';
    if (!/^Bearer [\w.-]{10,4096}$/.test(authorization)) return res.status(401).json({ error: 'Entre no painel Vitalismen.' });
    try {
        const verified = await fetch('http://127.0.0.1:3001/api/auth/users', {
            headers: { authorization }, redirect: 'error', signal: AbortSignal.timeout(4000)
        });
        await verified.body?.cancel();
        if (verified.status !== 200) return res.status(verified.status === 403 ? 403 : 401).json({ error: 'Acesso de administrador necessário.' });
        next();
    } catch {
        res.status(503).json({ error: 'Autenticação do painel temporariamente indisponível.' });
    }
});
app.use('/api/mx-inbox', express.json({ limit: '10kb' }));
app.get('/api/mx-inbox/status', async (req, res) => {
    const pairing = qr;
    const image = pairing ? await QRCode.toDataURL(pairing).catch(() => '') : '';
    res.json({ connection, qaOnly, qr: pairing && qr === pairing ? image : '' });
});
app.post('/api/mx-inbox/connect', (req, res) => {
    if (connection === 'logged_out' || connection === 'unexpected_number') {
        return res.status(409).json({ error: 'A sessão precisa de revisão antes de um novo vínculo.' });
    }
    void connect();
    res.status(202).end();
});
app.get('/api/mx-inbox/chats', (req, res) => {
    const chats = new Map();
    for (const record of journal.all()) {
        const chat = chats.get(record.phone) || { phone: record.phone, name: '', inboundAt: 0, replyAt: 0 };
        if (record.direction === 'in' && record.at >= chat.inboundAt) {
            chat.name = record.name || chat.name;
            chat.inboundAt = record.at;
        }
        if (record.status === 'accepted') chat.replyAt = Math.max(chat.replyAt, record.at);
        chats.set(record.phone, chat);
    }
    res.json([...chats.values()].sort((a, b) => b.inboundAt - a.inboundAt).slice(0, 250));
});
app.get('/api/mx-inbox/chats/:phone', (req, res) => {
    const phone = mxPhone(req.params.phone);
    if (!phone) return res.status(404).end();
    res.json(journal.all().filter((item) => item.phone === phone).slice(-200));
});
app.post('/api/mx-inbox/chats/:phone', async (req, res) => {
    const phone = mxPhone(req.params.phone);
    if (!phone || (qaOnly && phone !== MX_QA)) return res.status(403).json({ error: 'Envio pelo painel disponível somente para QA nesta etapa.' });
    const inbound = journal.all().filter((item) => item.phone === phone && item.direction === 'in').at(-1);
    if (!inbound) return res.status(404).json({ error: 'Conversa sem entrada verificada.' });
    const body = typeof req.body?.text === 'string' ? req.body.text.trim() : '';
    const requestId = String(req.body?.requestId || '');
    if (body.length < 1 || body.length > 4000 || !/^[0-9a-f-]{36}$/.test(requestId)) {
        return res.status(400).json({ error: 'Mensagem ou identificador inválido.' });
    }
    const id = `out:${phone}:${requestId}`;
    const existing = journal.get(id);
    if (existing) return res.json(existing);
    if (connection !== 'connected' || !socket) return res.status(503).json({ error: 'Conecte o WhatsApp mexicano.' });
    const pending = journal.save({ id, phone, body, direction: 'out', at: Date.now(), status: 'unknown' });
    try {
        const sent = await socket.sendMessage(inbound.address, { text: body }, { messageId: randomUUID().replaceAll('-', '').toUpperCase() });
        if (sent?.key?.id) return res.json(journal.save({ ...pending, status: 'accepted', providerId: sent.key.id }));
    } catch {
        // The device can accept the message before a connection error reaches the caller.
    }
    res.status(202).json(pending);
});

app.listen(5068, '127.0.0.1');
if (auth.state.creds.registered) void connect();
