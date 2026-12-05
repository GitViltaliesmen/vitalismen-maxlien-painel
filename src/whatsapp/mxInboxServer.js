import { createHash, randomUUID } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import express from 'express';
import pino from 'pino';
import QRCode from 'qrcode';
import { Browsers, fetchLatestBaileysVersion, makeWASocket, normalizeMessageContent, useMultiFileAuthState } from '@whiskeysockets/baileys';
import { archiveMxDevice, createMxInboundCapture, createMxJournal, listMxChats, markMxChatRead, MX_OWNER, MX_QA, MX_QA_LEGACY, mxConnectionAfterClose, mxDeviceOwner, mxPhone } from './mxInbox.js';
import { buildMxWelcome, MX_HOW_TO_USE, mxCustomerChanges, mxCustomerProfile, registerMxManualCustomer, runMxWelcome } from './mxCustomerWorkflow.js';

const dataDir = process.env.MX_INBOX_STATE_DIR;
if (!dataDir) throw new Error('MX_INBOX_STATE_DIR ausente');
const authDir = join(dataDir, 'device');
const blockFile = join(authDir, 'pairing-blocked');
mkdirSync(authDir, { recursive: true, mode: 0o700 });
const journal = createMxJournal(join(dataDir, 'messages.ndjson'));
const inbound = createMxInboundCapture(journal, { normalizeContent: normalizeMessageContent, onNewMessage: onMxMessage });
let auth = await useMultiFileAuthState(authDir);
const qaOnly = process.env.MX_ALLOW_CUSTOMER_REPLIES !== 'true';
const app = express();
app.disable('x-powered-by');
let socket;
let connection = existsSync(blockFile) ? readFileSync(blockFile, 'utf8') : 'unlinked';
let qr = '';
let retry;
let retryCount = 0;
let savedCredentials = Promise.resolve();
const blockedStates = new Set(['logged_out', 'link_refused', 'conflict', 'unexpected_number']);
const assets = [
    { key: 'intro', file: 'intro.ogg', sha: '6fa23dcc51bd537f50d290a242274e463b29915217567cc56d2401b0b71b74b4', text: 'Audio de presentación' },
    { key: 'proof', file: 'proof.jpeg', sha: '8c5ad2f65fcdba74c65492505f1b6718e960674c17c0ac826314a8ffc8ffa0d8', text: 'Le compartimos un testimonio general de clientes de este sector. El producto utilizado no está identificado en este relato.' },
    { key: 'bottle', file: 'bottle.png', sha: 'e0446b5ff5618268090015271ff80e3ae71bafb1b9da1928c1b25810ba8721d0', text: 'Este es el frasco de Turkesterone México.' }
];
const media = assets.flatMap((asset) => {
    try {
        const bytes = readFileSync(new URL(`./assets/${asset.file}`, import.meta.url));
        if (createHash('sha256').update(bytes).digest('hex') !== asset.sha) return [];
        const payload = asset.key === 'intro' ? { audio: bytes, mimetype: 'audio/ogg; codecs=opus', ptt: true } : { image: bytes, caption: asset.text };
        return [{ ...asset, payload }];
    } catch { return []; }
});

async function sendRecorded(client, address, phone, id, step) {
    const existing = journal.get(id);
    if (existing) return existing;
    const pending = journal.save({ id, phone, body: step.text, ...(step.file ? { media: step.file } : {}),
        direction: 'out', at: Date.now(), status: 'unknown' });
    try {
        const sent = await client.sendMessage(address, step.payload || { text: step.text }, { messageId: randomUUID().replaceAll('-', '').toUpperCase() });
        if (sent?.key?.id) return journal.save({ ...pending, status: 'accepted', providerId: sent.key.id });
    } catch {
        // Preserve the uncertain attempt because the provider may have accepted it.
    }
    return pending;
}

function onMxMessage(record) {
    const client = socket;
    const canSend = () => Boolean(client && socket === client && connection === 'connected'
        && record.phone === MX_QA && media.length === assets.length);
    void runMxWelcome({ journal, record, canSend, media,
        send: (id, step) => sendRecorded(client, record.address, record.phone, id, step)
    }).catch(() => console.error('MX: falha no atendimento automático de QA'));
}

function setConnection(state, reason) {
    connection = state;
    if (blockedStates.has(state)) writeFileSync(blockFile, state, { mode: 0o600 });
    console.info('MX connection', state, Number.isInteger(reason) ? reason : '');
}

const pairedOwner = () => mxDeviceOwner(auth.state.creds.me?.id);

async function connect() {
    if (socket || connection === 'connecting' || blockedStates.has(connection)) return;
    clearTimeout(retry);
    setConnection('connecting');
    let client;
    try {
        await savedCredentials.catch(() => {});
        const { version } = await fetchLatestBaileysVersion();
        client = makeWASocket({
            version, auth: auth.state, printQRInTerminal: false, syncFullHistory: false,
            logger: pino({ level: 'silent' }), browser: Browsers.ubuntu('Chrome')
        });
    } catch {
        setConnection('disconnected');
        return;
    }
    socket = client;
    const sessionAuth = auth;
    client.ev.on('creds.update', () => {
        if (socket !== client) return;
        savedCredentials = savedCredentials.catch(() => {}).then(sessionAuth.saveCreds);
        savedCredentials.catch(() => {
            if (socket === client) client.end(new Error('Falha ao persistir a sessão MX'));
        });
    });
    client.ev.on('connection.update', (update) => {
        if (socket !== client) return;
        if (update.qr) {
            qr = update.qr;
            connection = 'pairing';
        }
        if (update.isNewLogin) {
            qr = '';
            if (pairedOwner() && pairedOwner() !== MX_OWNER) {
                socket = undefined;
                setConnection('unexpected_number');
                client.end();
                return;
            }
            setConnection('pairing_confirmed');
        }
        if (update.connection === 'open') {
            qr = '';
            const owner = mxDeviceOwner(client.user?.id);
            if (owner !== MX_OWNER) {
                socket = undefined;
                setConnection('unexpected_number');
                client.end();
                return;
            }
            retryCount = 0;
            setConnection('connected');
            void client.onWhatsApp(MX_QA, MX_QA_LEGACY).then((peers) => {
                if (socket !== client || connection !== 'connected') return;
                let found = false;
                let restored = 0;
                for (const peer of peers || []) {
                    if (!peer.exists || !peer.lid || mxPhone(peer.jid) !== MX_QA) continue;
                    found = true;
                    restored += inbound.learn(peer.lid, peer.jid);
                }
                console.info('MX QA phone lookup', found ? 'resolved' : 'without_lid', 'restored', restored);
            }).catch(() => console.info('MX QA phone lookup unavailable'));
        }
        if (update.connection === 'close') {
            qr = '';
            socket = undefined;
            const reason = update.lastDisconnect?.error?.output?.statusCode;
            const next = mxConnectionAfterClose(reason, pairedOwner());
            const canReconnect = next === 'reconnecting' && retryCount < 3;
            setConnection(next === 'reconnecting' && !canReconnect ? 'disconnected' : next, reason);
            if (canReconnect) {
                retryCount += 1;
                retry = setTimeout(() => void connect(), 3000 * retryCount);
            }
        }
    });
    const learnContacts = (contacts) => {
        if (socket !== client || connection !== 'connected') return;
        for (const contact of contacts || []) {
            const restored = inbound.learn(contact.lid || contact.id, contact.jid || contact.id);
            if (restored) console.info('MX inbound restored from contact identity', restored);
        }
    };
    client.ev.on('contacts.upsert', learnContacts);
    client.ev.on('contacts.update', learnContacts);
    client.ev.on('chats.phoneNumberShare', ({ lid, jid }) => learnContacts([{ lid, jid }]));
    client.ev.on('messages.upsert', (event) => {
        if (socket !== client || connection !== 'connected') return;
        const counts = inbound.ingest(event);
        if (Object.keys(counts).length) console.info('MX inbound', event.type, JSON.stringify(counts));
    });
    client.ev.on('messaging-history.set', ({ contacts, messages }) => {
        if (socket !== client || connection !== 'connected') return;
        learnContacts(contacts);
        const counts = inbound.ingest({ type: 'append', messages });
        if (Object.keys(counts).length) console.info('MX inbound history', JSON.stringify(counts));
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
    if (blockedStates.has(connection)) {
        return res.status(409).json({ error: 'A sessão precisa de revisão antes de um novo vínculo.' });
    }
    retryCount = 0;
    void connect();
    res.status(202).end();
});
app.post('/api/mx-inbox/relink', async (req, res) => {
    if (socket || !['logged_out', 'unexpected_number'].includes(connection)) {
        return res.status(409).json({ error: 'Um novo QR só pode ser iniciado após o encerramento do vínculo.' });
    }
    setConnection('resetting');
    try {
        await savedCredentials.catch(() => {});
        archiveMxDevice(dataDir);
        mkdirSync(authDir, { mode: 0o700 });
        auth = await useMultiFileAuthState(authDir);
        retryCount = 0;
        setConnection('unlinked');
        void connect();
        res.status(202).end();
    } catch {
        connection = 'logged_out';
        console.error('MX: falha ao preparar novo vínculo');
        res.status(503).json({ error: 'Não foi possível preparar o novo vínculo.' });
    }
});
app.get('/api/mx-inbox/chats', (req, res) => {
    res.json(listMxChats(journal));
});
app.post('/api/mx-inbox/customers', (req, res) => {
    const result = registerMxManualCustomer(journal, req.body);
    if (!result) return res.status(400).json({ error: 'Informe um nome, um celular mexicano válido e, se houver, uma referência TKEC válida.' });
    res.status(result.created ? 201 : 200).json(result);
});
app.get('/api/mx-inbox/chats/:phone', (req, res) => {
    const phone = mxPhone(req.params.phone);
    if (!phone) return res.status(404).end();
    res.json(journal.all().filter((item) => item.phone === phone && item.direction).slice(-200));
});
app.post('/api/mx-inbox/chats/:phone/read', (req, res) => {
    const phone = mxPhone(req.params.phone);
    const messageId = req.body?.messageId;
    if (!phone || typeof messageId !== 'string' || messageId.length > 200) return res.status(400).json({ error: 'Mensagem inválida.' });
    const result = markMxChatRead(journal, phone, messageId);
    if (!result) return res.status(404).json({ error: 'Mensagem de entrada não encontrada.' });
    res.json(result);
});
app.get('/api/mx-inbox/chats/:phone/profile', (req, res) => {
    const phone = mxPhone(req.params.phone);
    if (!phone) return res.status(404).end();
    const customer = mxCustomerProfile(journal, phone);
    res.json({ customer, welcome: buildMxWelcome(customer.name), usage: MX_HOW_TO_USE });
});
app.post('/api/mx-inbox/chats/:phone/profile', (req, res) => {
    const phone = mxPhone(req.params.phone);
    const current = phone ? mxCustomerProfile(journal, phone) : null;
    if (!current?.hasRecord) return res.status(404).json({ error: 'Ficha não localizada.' });
    const profile = mxCustomerChanges(req.body);
    if (!profile) return res.status(400).json({ error: 'Confira o código postal (cinco dígitos), o e-mail e os campos da ficha.' });
    if (profile.automation === 'auto' && (phone !== MX_QA || !current.hasInbound || media.length !== assets.length)) {
        return res.status(403).json({ error: 'O robô de abertura está liberado apenas no QA com as mídias verificadas.' });
    }
    const prior = journal.get(`profile:${phone}`);
    journal.save({ ...prior, id: `profile:${phone}`, phone, profile, at: prior?.at || Date.now() });
    res.json({ customer: mxCustomerProfile(journal, phone), welcome: buildMxWelcome(profile.name), usage: MX_HOW_TO_USE });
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
    const outcome = await sendRecorded(socket, inbound.address, phone, id, { text: body });
    res.status(outcome.status === 'accepted' ? 200 : 202).json(outcome);
});

app.listen(5068, '127.0.0.1');
if (connection === 'unlinked' && pairedOwner() === MX_OWNER) void connect();
else if (connection === 'unlinked' && pairedOwner()) setConnection('unexpected_number');
