import { createHash, randomUUID } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import express from 'express';
import pino from 'pino';
import QRCode from 'qrcode';
import { Browsers, fetchLatestBaileysVersion, fetchLatestWaWebVersion, makeWASocket, normalizeMessageContent, useMultiFileAuthState } from '@whiskeysockets/baileys';
import { archiveMxDevice, createMxInboundCapture, createMxJournal, listMxChats, markMxChatRead, MX_OWNER, MX_QA, MX_QA_LEGACY, mxConnectionAfterClose, mxDeviceOwner, mxPhone, registerMxVslLead } from './mxInbox.js';
import { buildMxOffer, buildMxWelcome, deliverMxWelcome, isFreshMxCheckout, MX_HOW_TO_USE, MX_PROOF_KEYS, MX_WELCOME_GAP_MS, mxCustomerChanges, mxCustomerProfile, mxOpeningId, mxOpeningReply, mxWelcomePlan, nextMxProof, readMxCheckout, registerMxManualCustomer, runMxWelcome } from './mxCustomerWorkflow.js';
import { MX_LIBRARY_TEXTS, runMxFunnelSelection, selectMxFunnelItems } from './mxManualFunnel.js';
import { approveMxDropiOrder, listMxDropiOrders, mxDropiOrderMatchesProfile, prepareMxDropiOrder, simulateMxDropiOrder } from './mxDropiOrder.js';
import { mxDropiApprovedBrowserFallback, sendMxDropiOrder } from './mxDropiDispatch.js';
import { createMxDropiBrowser } from './mxDropiBrowser.js';
import { confirmMxMetaSale, createMxMetaSender, recordMxMetaCheckout } from './mxMetaConversions.js';
import { linkedDirectAddress, loadLinkedRetryMessage, pruneLinkedRetryMessages, saveLinkedRetryMessage } from './linkedRetryMessageStore.js';
import { persistMxDeliveryReceipt } from './mxDeliveryReceipts.js';
import { createMxSendQueue } from './mxSendQueue.js';

const dataDir = process.env.MX_INBOX_STATE_DIR;
if (!dataDir) throw new Error('MX_INBOX_STATE_DIR ausente');
const authDir = join(dataDir, 'device');
const blockFile = join(authDir, 'pairing-blocked');
mkdirSync(authDir, { recursive: true, mode: 0o700 });
const journal = createMxJournal(join(dataDir, 'messages.ndjson'));
const metaJournal = createMxJournal(join(dataDir, 'meta-events.ndjson'));
const inbound = createMxInboundCapture(journal, { normalizeContent: normalizeMessageContent, onNewMessage: onMxMessage,
    onUnresolvedCheckout: resolveCheckoutIdentity });
let auth = await useMultiFileAuthState(authDir);
const qaOnly = process.env.MX_ALLOW_CUSTOMER_REPLIES !== 'true';
const autoCheckout = !qaOnly && process.env.MX_AUTO_CHECKOUT_WELCOME === 'true';
const app = express();
app.disable('x-powered-by');
let socket;
let connection = existsSync(blockFile) ? readFileSync(blockFile, 'utf8') : 'unlinked';
let qr = '';
let retry;
let retryCount = 0;
let lastBadSessionRetryAt = -Infinity;
let savedCredentials = Promise.resolve();
const blockedStates = new Set(['logged_out', 'link_refused', 'conflict', 'unexpected_number']);
const postalCatalog = JSON.parse(readFileSync(new URL('./postal-catalog.json', import.meta.url), 'utf8'));
const ecFunnelReference = JSON.parse(readFileSync(new URL('./mxFunnelEcReference.json', import.meta.url), 'utf8'));
const dropiProducts = JSON.parse(readFileSync(new URL('./dropi-products.json', import.meta.url), 'utf8'));
const dropiCredential = process.env.CREDENTIALS_DIRECTORY && join(process.env.CREDENTIALS_DIRECTORY, 'dropi-mx-key');
const dropiKey = dropiCredential && existsSync(dropiCredential) ? readFileSync(dropiCredential, 'utf8').trim() : '';
const dropiBrowser = createMxDropiBrowser({ directory: dataDir, credentialDirectory: process.env.CREDENTIALS_DIRECTORY,
    executablePath: process.env.MX_DROPI_BROWSER_EXECUTABLE, products: dropiProducts });
const authorizedDropiBrowserReference = process.env.MX_DROPI_APPROVED_INTEGER_REFERENCE;
const metaCredential = process.env.CREDENTIALS_DIRECTORY && join(process.env.CREDENTIALS_DIRECTORY, 'meta-capi-mx-token');
const metaToken = metaCredential && existsSync(metaCredential) ? readFileSync(metaCredential, 'utf8').trim() : '';
const deliverMeta = createMxMetaSender({ journal: metaJournal, token: metaToken });
setInterval(() => void deliverMeta().catch(() => console.error('MX: falha na fila Meta')), 20000).unref();
const mediaDurations = { intro: 58.181, proofAudio: 29.522, proofVideo: 97.952 };
const proofCaption = 'Le compartimos un testimonio general de clientes de este sector. El producto utilizado no está identificado en este relato.';
const assets = [
    { key: 'intro', file: 'intro.ogg', sha: '6fa23dcc51bd537f50d290a242274e463b29915217567cc56d2401b0b71b74b4', text: 'Audio de presentación' },
    { key: 'proof', file: 'proof.jpeg', sha: '8c5ad2f65fcdba74c65492505f1b6718e960674c17c0ac826314a8ffc8ffa0d8', text: proofCaption, label: 'Testemunho geral 1' },
    { key: 'bottle', file: 'bottle.png', sha: 'e0446b5ff5618268090015271ff80e3ae71bafb1b9da1928c1b25810ba8721d0', text: 'Este es el frasco de Turkesterone México.', label: 'Foto do frasco' },
    { key: 'proof2', file: 'social_02.jpeg', sha: '1b3bde5a4b964388d481173a33e521d3585c39d210d3243e240afa3d3076c198', text: proofCaption, label: 'Testemunho geral 2' },
    { key: 'proof3', file: 'social_03.jpeg', sha: '536415c729c071ad44fe5940875725c494b082fbbce35be635d061f078293fd8', text: proofCaption, label: 'Testemunho geral 3' },
    { key: 'proof4', file: 'social_04.jpeg', sha: '0abf8c63a178137cbb880d6301bd37922e6fa64a301aba7cf20a367b60ceb788', text: proofCaption, label: 'Testemunho geral 4' },
    { key: 'proofAudio', file: 'DEPOIMENTO_AUDIO_PRODUTO.ogg', sha: '1c274f0272f0012533d0fe52ee81bff041fed1634051d5ae2c85ddb66e432885', text: 'Audio de testimonio general', label: 'Áudio de testemunho geral' },
    { key: 'proofVideo', file: 'prova_social_video_boquet.mp4', sha: '5e880dfefeb1694112f18eb84ee9e2f349b0c22a76a046e70cb8061986ac2fce', text: proofCaption, label: 'Vídeo de testemunho geral' }
];
const media = assets.flatMap((asset) => {
    try {
        const bytes = readFileSync(new URL(`./assets/${asset.file}`, import.meta.url));
        if (createHash('sha256').update(bytes).digest('hex') !== asset.sha) return [];
        let payload = { image: bytes, caption: asset.text };
        if (asset.file.endsWith('.ogg')) payload = { audio: bytes, mimetype: 'audio/ogg; codecs=opus', ptt: true };
        if (asset.file.endsWith('.mp4')) payload = { video: bytes, caption: asset.text, viewOnce: true };
        return [{ ...asset, payload }];
    } catch { return []; }
});
const privateProofs = new Map(media
    .filter(({ key, payload }) => key !== 'proof' && MX_PROOF_KEYS.includes(key) && Buffer.isBuffer(payload.image))
    .map(({ file, payload }) => [file, payload.image]));
const welcomeReady = [...MX_PROOF_KEYS, 'bottle'].every((key) => media.some((asset) => asset.key === key));
const available = (client) => Boolean(client && client === socket && connection === 'connected');
const lastInbound = (phone) => journal.all().findLast((item) => item.phone === phone && item.direction === 'in');
const openingRuns = new Map();
const enqueueSend = createMxSendQueue();
const checkoutLookups = new Set();

function resolveCheckoutIdentity(phone, lid) {
    const client = socket;
    if (!available(client) || checkoutLookups.has(lid) || checkoutLookups.size >= 10) return;
    checkoutLookups.add(lid);
    void client.onWhatsApp(phone, `521${phone.slice(2)}`).then((peers) => {
        if (!available(client)) return;
        const peer = peers?.find(({ exists, jid, lid: peerLid }) => exists && mxPhone(jid) === phone
            && (peerLid === lid || `${peerLid}@lid` === lid));
        if (peer) inbound.learn(lid, peer.jid);
    }).catch(() => console.info('MX: consulta da identidade do checkout indisponível'))
        .finally(() => checkoutLookups.delete(lid));
}

async function lookupManualAddress(client, phone) {
    const peers = await client.onWhatsApp(phone, `521${phone.slice(2)}`);
    const peer = peers?.find(({ exists, jid }) => exists && mxDeviceOwner(jid) && mxPhone(jid) === phone);
    if (!peer) return '';
    const lid = /^\d+$/.test(peer.lid || '') ? `${peer.lid}@lid` : peer.lid;
    const address = linkedDirectAddress(lid);
    return address.endsWith('@lid') ? address : peer.jid;
}

function profileResponse(phone) {
    const customer = mxCustomerProfile(journal, phone);
    return { customer, welcome: buildMxWelcome(customer.name, lastInbound(phone)?.at), offer: buildMxOffer(), usage: MX_HOW_TO_USE };
}

async function sendRecorded(client, address, phone, id, step) {
    const existing = journal.get(id);
    if (existing) return existing;
    const providerId = randomUUID().replaceAll('-', '').toUpperCase();
    const pending = journal.save({ id, phone, address, providerId, body: step.text, ...(step.file ? { media: step.file } : {}),
        direction: 'out', at: Date.now(), status: 'unknown' });
    try {
        const sent = await client.sendMessage(address, step.payload || { text: step.text }, { messageId: providerId });
        if (sent?.key?.id === providerId) {
            await saveLinkedRetryMessage(authDir, sent).catch(() => console.error('MX: não foi possível guardar o conteúdo do envio'));
            const current = journal.get(id);
            return journal.save({ ...current, status: 'accepted', acceptedAt: Date.now() });
        }
    } catch {
        // Preserve the uncertain attempt because the provider may have accepted it.
    }
    return journal.get(id) || pending;
}

const sendInTurn = (client, address, phone, id, step, signal) => enqueueSend(phone,
    () => sendRecorded(client, address, phone, id, step), () => available(client) && !signal?.aborted);

function startOpening(record, automatic, qaSimulation = false) {
    const { phone } = record;
    if (qaSimulation && phone !== MX_QA) return false;
    const openingId = mxOpeningId(phone, qaSimulation);
    if (openingRuns.has(phone) || journal.get(openingId) || (!qaSimulation && journal.get(`welcome:${phone}:welcome`))) return false;
    const client = socket;
    const controller = new AbortController();
    const run = { controller, client, triggerId: record.id, openingId, startedAt: Date.now() };
    const inputs = { journal, record, media, signal: controller.signal, qaSimulation,
        canSend: () => available(client) && welcomeReady,
        send: (id, step) => sendInTurn(client, record.address, phone, id, step, controller.signal) };
    const authorized = () => phone === MX_QA ? qaSimulation || mxCustomerProfile(journal, phone).automation === 'auto'
        : autoCheckout && !journal.get(`profile:${phone}`)?.manualEntry;
    if (automatic && !authorized()) return false;
    openingRuns.set(phone, run);
    const task = automatic ? runMxWelcome({ ...inputs, authorized }) : deliverMxWelcome(inputs);
    void task.catch(() => console.error('MX: falha na abertura do atendimento'))
        .finally(() => { if (openingRuns.get(phone) === run) openingRuns.delete(phone); });
    return true;
}

function onMxMessage(record) {
    const { phone } = record;
    const run = openingRuns.get(phone);
    if (run) {
        if (run.triggerId !== record.id && !run.controller.signal.aborted && journal.get(run.openingId)?.state === 'running') {
            run.controller.abort();
            const reply = run.manualBatch ? '' : mxOpeningReply(record.body);
            if (reply && available(run.client)) {
                const id = `welcome:${phone}:answer:${run.triggerId}`;
                void sendInTurn(run.client, record.address, phone, id, { text: reply })
                    .catch(() => console.error('MX: falha ao registrar resposta à interrupção'));
            }
        }
        return;
    }
    if (!isFreshMxCheckout(record)) return;
    if (phone !== MX_QA && (!autoCheckout || journal.all().some((item) => item.phone === phone && item.direction === 'out'))) return;
    startOpening(record, true);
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
        await pruneLinkedRetryMessages(authDir).catch(() => console.info('MX: cache de transporte não pôde ser limpo'));
        const webVersion = await fetchLatestWaWebVersion({ timeout: 5000 });
        const { version } = webVersion.isLatest ? webVersion : await fetchLatestBaileysVersion({ timeout: 5000 });
        client = makeWASocket({
            version, auth: auth.state, printQRInTerminal: false, syncFullHistory: false,
            getMessage: (key) => loadLinkedRetryMessage(authDir, key).catch(() => undefined),
            logger: pino({ level: 'silent' }), browser: Browsers.ubuntu('Chrome')
        });
    } catch {
        setConnection('disconnected');
        return;
    }
    socket = client;
    const receiveReceipts = (entries) => {
        if (!available(client)) return;
        for (const entry of entries || []) {
            const record = persistMxDeliveryReceipt(journal, entry);
            const run = record && openingRuns.get(record.phone);
            if (run && record.deliveryState === 'failed' && record.at >= run.startedAt) run.controller.abort();
        }
    };
    client.ev.on('messages.update', receiveReceipts);
    client.ev.on('message-receipt.update', receiveReceipts);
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
            const failure = update.lastDisconnect?.error;
            const reason = failure?.output?.statusCode;
            const now = performance.now();
            const next = mxConnectionAfterClose(reason, pairedOwner(), now - lastBadSessionRetryAt);
            const canReconnect = next === 'reconnecting' && retryCount < 3;
            if (reason === 500) {
                const source = /^Stream Errored\b/.test(failure?.message || '') ? 'stream' : 'connection';
                console.info('MX session error 500', source, canReconnect ? 'retry_scheduled' : 'retry_stopped');
            }
            setConnection(next === 'reconnecting' && !canReconnect ? 'disconnected' : next, reason);
            if (canReconnect) {
                retryCount += 1;
                if (reason === 500) lastBadSessionRetryAt = now;
                const delay = reason === 500 ? 10_000 : 3000 * retryCount;
                retry = setTimeout(() => void connect(), delay);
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

let leadMinute = 0;
let leadRequests = 0;
app.post('/api/mx-inbox/lead-entry', express.json({ limit: '2kb' }), (req, res) => {
    res.set('Cache-Control', 'no-store');
    if (req.get('origin') !== 'https://plusmen.shop') return res.status(403).end();
    const minute = Math.floor(Date.now() / 60000);
    if (minute !== leadMinute) { leadMinute = minute; leadRequests = 0; }
    if (leadRequests >= 60) return res.status(429).end();
    leadRequests += 1;
    const result = registerMxVslLead(journal, req.body);
    return res.status({ saved: 202, conflict: 409, invalid: 422 }[result]).end();
});

let measurementMinute = 0;
let measurementRequests = 0;
app.post('/api/mx-inbox/checkout-measurement', express.json({ limit: '2kb' }), (req, res) => {
    res.set('Cache-Control', 'no-store');
    if (req.get('origin') !== 'https://plusmen.shop') return res.status(403).end();
    const minute = Math.floor(Date.now() / 60000);
    if (minute !== measurementMinute) { measurementMinute = minute; measurementRequests = 0; }
    if (measurementRequests >= 180) return res.status(429).end();
    measurementRequests += 1;
    const record = recordMxMetaCheckout(metaJournal, req.body);
    if (!record) return res.status(422).end();
    res.status(202).end();
    void deliverMeta().catch(() => console.error('MX: falha na fila Meta'));
});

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
    res.json({ connection, qaOnly, autoCheckout, qr: pairing && qr === pairing ? image : '',
        media: media.map(({ key, label, text }) => ({ key, label: label || text })),
        privateProofFiles: [...privateProofs.keys()], welcomeGapSeconds: MX_WELCOME_GAP_MS / 1000 });
});
app.get('/api/mx-inbox/proof-images/:file', (req, res) => {
    const image = privateProofs.get(req.params.file);
    if (!image) return res.status(404).json({ error: 'Prova social indisponível.' });
    res.json({ src: `data:image/jpeg;base64,${image.toString('base64')}` });
});
app.get('/api/mx-inbox/funnel-library', (req, res) => {
    const files = media.map(({ key, label, text, file, payload }) => ({
        key, label: label || text, file, kind: payload.audio ? 'audio' : 'media',
        duration: mediaDurations[key], playable: Boolean(payload.audio)
    }));
    res.json({ items: [...MX_LIBRARY_TEXTS, ...files], references: ecFunnelReference, defaultSeconds: MX_WELCOME_GAP_MS / 1000 });
});
app.get('/api/mx-inbox/funnel-audio/:key', (req, res) => {
    const audio = media.find(({ key }) => key === req.params.key)?.payload?.audio;
    if (!Buffer.isBuffer(audio)) return res.status(404).json({ error: 'Áudio indisponível.' });
    res.json({ src: `data:audio/ogg;base64,${audio.toString('base64')}` });
});
app.get('/api/mx-inbox/postal-codes/:code', (req, res) => {
    const { code } = req.params;
    if (!/^\d{5}$/.test(code)) return res.status(400).json({ error: 'Informe cinco dígitos.' });
    res.json(postalCatalog[code] || []);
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
    if (!result) return res.status(400).json({ error: 'Informe um nome, um celular mexicano válido e, se houver, uma referência TKMX ou TKEC válida.' });
    res.status(result.created ? 201 : 200).json(result);
});
app.get('/api/mx-inbox/orders', (req, res) => res.json(listMxDropiOrders(journal).map((order) => {
    const sale = metaJournal.get(`mx-meta:Purchase:${order.reference}`);
    return { ...order,
        browserFallbackTotal: mxDropiApprovedBrowserFallback(order, order.reference, authorizedDropiBrowserReference),
        metaSale: sale && { state: sale.state, value: sale.value }
    };
})));
app.get('/api/mx-inbox/orders/dropi-status', (req, res) => res.json({
    configured: Boolean(dropiBrowser?.hasSession() || dropiKey), browserAvailable: Boolean(dropiBrowser)
}));
app.post('/api/mx-inbox/orders/dropi-connect', async (req, res) => {
    if (!dropiBrowser) return res.status(503).json({ error: 'Configure o login mexicano no servidor primeiro.' });
    const result = await dropiBrowser.verify();
    res.status(result.status || 200).json(result);
});
const matchesMxOrderProfile = (row) => mxDropiOrderMatchesProfile(row, journal, postalCatalog, dropiProducts);
app.post('/api/mx-inbox/orders/:reference/confirm-sale', (req, res) => {
    const result = confirmMxMetaSale({ orders: journal, events: metaJournal, reference: req.params.reference,
        preparedAt: req.body?.preparedAt, value: req.body?.value, matchesProfile: matchesMxOrderProfile,
        getFallback: (order, reference) => mxDropiApprovedBrowserFallback(order, reference, authorizedDropiBrowserReference) });
    res.status(result.status || 200).json(result);
    if (result.state === 'queued') void deliverMeta().catch(() => console.error('MX: falha na fila Meta'));
});
app.post('/api/mx-inbox/orders/:reference/approve', (req, res) => {
    const result = approveMxDropiOrder({ journal, reference: req.params.reference, preparedAt: req.body?.preparedAt,
        matchesProfile: matchesMxOrderProfile });
    res.status(result.status || 200).json(result);
});
app.post('/api/mx-inbox/orders/:reference/send-dropi', async (req, res) => {
    const result = await sendMxDropiOrder({ journal, reference: req.params.reference, preparedAt: req.body?.preparedAt,
        key: dropiKey, browser: dropiBrowser?.hasSession() ? dropiBrowser : null,
        readConfirmedValue: () => metaJournal.get(`mx-meta:Purchase:${req.params.reference}`)?.value,
        authorizedReference: authorizedDropiBrowserReference, matchesProfile: matchesMxOrderProfile });
    res.status(result.status || 200).json(result);
});
app.post('/api/mx-inbox/orders/simulate', (req, res) => {
    const { order, error } = simulateMxDropiOrder(req.body?.customer, postalCatalog, dropiProducts, req.body?.reserve === true);
    if (error) return res.status(422).json({ error });
    res.json({ order, state: 'simulated' });
});
app.post('/api/mx-inbox/orders/:phone', (req, res) => {
    const phone = mxPhone(req.params.phone);
    const { order, error } = prepareMxDropiOrder(phone && mxCustomerProfile(journal, phone), postalCatalog, dropiProducts, req.body?.reserve === true);
    if (error) return res.status(422).json({ error });
    const id = `mx-order:${phone}`;
    const prior = journal.get(id);
    const confirmed = prior && metaJournal.get(`mx-meta:Purchase:${prior.reference}`);
    if (confirmed && (prior.mxOrder.total !== order.total
        || prior.mxOrder.productId !== order.productId || prior.mxOrder.quantity !== order.quantity)) {
        return res.status(409).json({ error: 'Este pedido já tem venda confirmada com outro produto, quantidade ou valor.' });
    }
    if (prior?.dropi && prior.dropi.state !== 'accepted') {
        return res.status(409).json({ error: 'Confira o último envio deste pedido na Dropi antes de preparar outro.' });
    }
    if (prior?.dropi?.state === 'accepted') {
        return res.status(409).json({ error: 'Já existe um pedido enviado para este cliente. Confira a referência na fila.' });
    }
    const reference = prior?.reference || `MX-${randomUUID()}`;
    journal.save({ id, phone, reference, mxOrder: order, at: Date.now() });
    res.json({ ...order, reference, state: 'prepared' });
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
    res.json(profileResponse(phone));
});
app.post('/api/mx-inbox/chats/:phone/profile', (req, res) => {
    const phone = mxPhone(req.params.phone);
    const current = phone ? mxCustomerProfile(journal, phone) : null;
    if (!current?.hasRecord) return res.status(404).json({ error: 'Ficha não localizada.' });
    const profile = mxCustomerChanges(req.body);
    if (!profile) return res.status(400).json({ error: 'Confira o código postal (cinco dígitos), o e-mail e os campos da ficha.' });
    if (profile.automation === 'auto' && (phone !== MX_QA || !current.hasInbound || !welcomeReady)) {
        return res.status(403).json({ error: 'O robô de abertura está liberado apenas no QA com as mídias verificadas.' });
    }
    const prior = journal.get(`profile:${phone}`);
    journal.save({ ...prior, id: `profile:${phone}`, phone, profile, at: prior?.at || Date.now() });
    res.json(profileResponse(phone));
});
app.get('/api/mx-inbox/chats/:phone/opening', (req, res) => {
    const phone = mxPhone(req.params.phone);
    if (!phone || !mxCustomerProfile(journal, phone).hasRecord) return res.status(404).json({ error: 'Ficha não localizada.' });
    const record = lastInbound(phone) || { phone, at: Date.now() };
    const steps = mxWelcomePlan({ journal, record, media }).map(({ key, text, label }) => ({ key, label, text }));
    res.json({ steps, nextProof: nextMxProof(journal, phone, media)?.key || '' });
});
async function sendOpening(req, res, qaRequest = false) {
    const phone = mxPhone(req.params.phone);
    if (!phone || ((qaRequest || qaOnly) && phone !== MX_QA)) {
        return res.status(403).json({ error: 'Envio pelo painel disponível somente para QA nesta etapa.' });
    }
    let record = qaRequest ? journal.all().findLast((item) => item.phone === MX_QA && item.direction === 'in' && readMxCheckout(item.body))
        : lastInbound(phone);
    if (!record && (qaRequest || !mxCustomerProfile(journal, phone).manualEntry)) {
        return res.status(409).json({ error: 'A abertura requer uma conversa recebida ou um cliente mexicano cadastrado.' });
    }
    const client = socket;
    if (!available(client) || !welcomeReady) return res.status(503).json({ error: 'WhatsApp ou mídias de abertura indisponíveis.' });
    if (openingRuns.has(phone)) return res.json({ state: 'running' });
    const previous = journal.get(mxOpeningId(phone, qaRequest));
    if (previous || (!qaRequest && journal.get(`welcome:${phone}:welcome`))) {
        return res.json({ state: previous?.state === 'running' ? 'stopped' : previous?.state || 'legacy' });
    }
    if (!record) {
        let address;
        try {
            address = await lookupManualAddress(client, phone);
        } catch {
            return res.status(503).json({ error: 'A consulta do destinatário no WhatsApp está indisponível.' });
        }
        if (!available(client)) return res.status(503).json({ error: 'Conecte o WhatsApp mexicano.' });
        record = lastInbound(phone);
        if (!record && !address) return res.status(422).json({ error: 'O WhatsApp não confirmou esse número mexicano.' });
        record ||= { id: `manual-opening:${randomUUID()}`, phone, address, at: Date.now() };
    }
    let started;
    if (qaRequest) {
        const sampled = {
            ...record, id: `qa-cadence-v10:${randomUUID()}`, at: Date.now(),
            body: record.body.replace(readMxCheckout(record.body).reference, `TKMX-${randomUUID()}`)
        };
        started = startOpening(sampled, true, true);
    } else started = startOpening(record, false);
    if (!started) return res.json({ state: openingRuns.has(phone) ? 'running' : 'legacy' });
    res.status(202).json({ state: 'running' });
}
app.post('/api/mx-inbox/chats/:phone/qa-welcome', (req, res) => sendOpening(req, res, true));
app.post('/api/mx-inbox/chats/:phone/opening', (req, res) => sendOpening(req, res));
app.get('/api/mx-inbox/chats/:phone/funnel-batch', (req, res) => {
    const phone = mxPhone(req.params.phone);
    const batch = phone && journal.all().findLast((row) => row.phone === phone && row.manualBatch);
    if (!batch) return res.json(null);
    const state = batch.state === 'running' && openingRuns.get(phone)?.openingId !== batch.id ? 'stopped' : batch.state;
    res.json({ accepted: batch.accepted, total: batch.total, state });
});
app.post('/api/mx-inbox/chats/:phone/funnel-batch', async (req, res) => {
    const phone = mxPhone(req.params.phone);
    if (!phone || (qaOnly && phone !== MX_QA)) return res.status(403).json({ error: 'Envio indisponível para este telefone.' });
    const profile = profileResponse(phone);
    if (!profile.customer.hasRecord) return res.status(404).json({ error: 'Ficha não localizada.' });
    const texts = MX_LIBRARY_TEXTS.map((item) => ({ ...item, text: profile[item.key] || item.text }));
    const selection = selectMxFunnelItems(req.body, [...texts, ...media]);
    if (!selection) return res.status(400).json({ error: 'Escolha itens diferentes da biblioteca e um intervalo de 5 a 90 segundos.' });
    const client = socket;
    if (!available(client)) return res.status(503).json({ error: 'Conecte o WhatsApp mexicano.' });
    const inbound = lastInbound(phone);
    let address = inbound?.address;
    if (!address) {
        if (!profile.customer.manualEntry) return res.status(409).json({ error: 'Conversa ainda sem entrada verificada.' });
        try {
            address = await lookupManualAddress(client, phone);
        } catch {
            return res.status(503).json({ error: 'A consulta do destinatário no WhatsApp está indisponível.' });
        }
        if (!address) return res.status(422).json({ error: 'O WhatsApp não confirmou esse número mexicano.' });
    }
    if (!available(client)) return res.status(503).json({ error: 'Conecte o WhatsApp mexicano.' });
    const latest = lastInbound(phone);
    if (latest?.id !== inbound?.id) return res.status(409).json({ error: 'Entrou uma nova mensagem. Confira a conversa antes de enviar o bloco.' });
    const signature = createHash('sha256').update(JSON.stringify([latest?.id || '', req.body.keys])).digest('hex');
    const id = `funnel-batch:${phone}:${signature}`;
    if (journal.get(id)) return res.status(409).json({ error: 'Esse bloco já foi iniciado para a conversa atual.' });
    if (openingRuns.has(phone)) return res.status(409).json({ error: 'Já há uma sequência em andamento nesta conversa.' });
    const controller = new AbortController();
    const batch = { id, phone, state: 'running', accepted: 0, total: selection.steps.length, manualBatch: true, at: Date.now() };
    const run = { controller, client, triggerId: latest?.id, openingId: id, manualBatch: true, startedAt: batch.at };
    journal.save(batch);
    openingRuns.set(phone, run);
    void runMxFunnelSelection({ journal, batch, ...selection, signal: controller.signal, canSend: () => available(client),
        send: (outId, step) => sendInTurn(client, address, phone, outId, step, controller.signal) })
        .catch(() => console.error('MX: falha no bloco manual'))
        .finally(() => { if (openingRuns.get(phone) === run) openingRuns.delete(phone); });
    res.status(202).json({ accepted: 0, total: batch.total, state: 'running' });
});
app.post('/api/mx-inbox/chats/:phone', async (req, res) => {
    const phone = mxPhone(req.params.phone);
    if (!phone || (qaOnly && phone !== MX_QA)) return res.status(403).json({ error: 'Envio pelo painel disponível somente para QA nesta etapa.' });
    const inbound = lastInbound(phone);
    if (!inbound) {
        const customer = mxCustomerProfile(journal, phone);
        if (!customer.manualEntry && !customer.awaitingWhatsApp) return res.status(404).json({ error: 'Ficha não localizada.' });
    }
    const body = typeof req.body?.text === 'string' ? req.body.text.trim() : '';
    const mediaKey = req.body?.mediaKey;
    const attachment = media.find(({ key }) => key === mediaKey);
    const requestId = String(req.body?.requestId || '');
    if ((mediaKey && !attachment) || (attachment ? Boolean(body) : !body)
        || body.length > 4000 || !/^[0-9a-f-]{36}$/.test(requestId)) {
        return res.status(400).json({ error: 'Mensagem ou identificador inválido.' });
    }
    const id = `out:${phone}:${requestId}`;
    const existing = journal.get(id);
    if (existing) return res.json(existing);
    const client = socket;
    if (!available(client)) return res.status(503).json({ error: 'Conecte o WhatsApp mexicano.' });
    let address = inbound?.address;
    if (!address) {
        try {
            address = await lookupManualAddress(client, phone);
        } catch {
            return res.status(503).json({ error: 'A consulta do destinatário no WhatsApp está indisponível.' });
        }
        if (!address) return res.status(422).json({ error: 'O WhatsApp não confirmou esse número mexicano.' });
    }
    if (!available(client)) return res.status(503).json({ error: 'Conecte o WhatsApp mexicano.' });
    openingRuns.get(phone)?.controller.abort();
    const outcome = await sendInTurn(client, address, phone, id, attachment || { text: body });
    if (outcome.status === 'stopped') {
        return res.status(503).json({ error: 'O WhatsApp México desconectou antes do envio. A mensagem ficou no campo de resposta.' });
    }
    res.status(outcome.status === 'accepted' ? 200 : 202).json(outcome);
});

app.listen(5068, '127.0.0.1');
if (connection === 'unlinked' && pairedOwner() === MX_OWNER) void connect();
else if (connection === 'unlinked' && pairedOwner()) setConnection('unexpected_number');
