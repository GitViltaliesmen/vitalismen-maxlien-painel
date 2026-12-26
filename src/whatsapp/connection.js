import fs from 'fs';
import path from 'path';
import { linkedSocketDestination, loadWhatsAppProvider } from './linkedBaileysProvider.js';
import pino from 'pino';
import { Boom } from '@hapi/boom';
import QRCode from 'qrcode';
import qrcodeTerminal from 'qrcode-terminal';
import { setupDispatcher } from './dispatcher.js';
import { resolveCountryAudio } from '../services/audioTemplateService.js';
import {
    callAutoReplyEnabled,
    finalizeCallAutoReply,
    recordCallAutoReplyMessage,
    reserveCallAutoReply
} from '../services/callAutoReplySafetyService.js';
import { evaluateCanaryV75Recipient } from '../services/canaryIsolationV75Service.js';
import { ecBaileysTextMode } from './ecTransportMode.js';
import { applyLinkedDeliveryReceipt } from './linkedDeliveryReceipts.js';
import { loadLinkedRetryMessage, pruneLinkedRetryMessages, saveLinkedRetryMessage } from './linkedRetryMessageStore.js';

const DEFAULT_SESSION_ID = process.env.WHATSAPP_DEFAULT_SESSION_ID || 'default';
const AUTH_BASE_DIR = process.env.WHATSAPP_AUTH_BASE_DIR
    ? path.resolve(process.env.WHATSAPP_AUTH_BASE_DIR)
    : path.join(process.cwd(), 'auth_info_baileys');
if (ecBaileysTextMode() && process.env.NODE_ENV === 'production'
    && (!process.env.WHATSAPP_AUTH_BASE_DIR
        || !AUTH_BASE_DIR.startsWith('/opt/vitalismen-automacao/shared/runtime/whatsapp-auth/'))) {
    throw new Error('ec_whatsapp_auth_storage_not_durable');
}
const autoRejectCalls = String(process.env.WHATSAPP_AUTO_REJECT_CALLS || '') === 'true';
const callAutoReplyAudioName = process.env.WHATSAPP_CALL_AUTO_REPLY_AUDIO || 'CLIENTES_QUE_LIGAM';
const callSecondReplyText = process.env.WHATSAPP_CALL_SECOND_REPLY
    || 'Señor, por favor envíeme un mensaje por audio o texto.';
const autoRecoverConflict = String(process.env.WHATSAPP_AUTO_RECOVER_CONFLICT || 'true').toLowerCase() !== 'false';

const sessions = new Map();

const digitsOnly = (value) => String(value || '').replace(/\D/g, '');

const parsePausedSessionIds = () => String(process.env.WHATSAPP_PAUSED_SESSION_IDS || '')
    .split(',')
    .map((item) => digitsOnly(item))
    .filter(Boolean);

const isPausedSessionId = (sessionId) => {
    const id = digitsOnly(sessionId);
    if (!id) return false;
    return parsePausedSessionIds().some((paused) => paused === id || paused.endsWith(id) || id.endsWith(paused));
};

const parseConfiguredSessionIds = () => {
    const raw = String(process.env.WHATSAPP_SESSION_IDS || '').trim();
    const ids = raw
        ? raw.split(',').map((item) => item.trim()).filter(Boolean)
        : [];

    if (!ids.includes(DEFAULT_SESSION_ID)) {
        ids.unshift(DEFAULT_SESSION_ID);
    }

    return [...new Set(ids)].filter((sessionId) => !isPausedSessionId(sessionId));
};

const sanitizeSessionId = (sessionId) => String(sessionId || DEFAULT_SESSION_ID)
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_-]/g, '_')
    || DEFAULT_SESSION_ID;

const jidUserDigits = (jid = '') => String(jid || '')
    .split('@')[0]
    .split(':')[0]
    .replace(/\D/g, '');

const migrateLegacyAuthStorage = () => {
    if (!fs.existsSync(AUTH_BASE_DIR)) return;

    const entries = fs.readdirSync(AUTH_BASE_DIR, { withFileTypes: true });
    const legacyFiles = entries.filter((entry) => entry.isFile() && entry.name.endsWith('.json'));
    if (legacyFiles.length === 0) return;

    const defaultDir = path.join(AUTH_BASE_DIR, sanitizeSessionId(DEFAULT_SESSION_ID));
    fs.mkdirSync(defaultDir, { recursive: true });

    for (const file of legacyFiles) {
        const fromPath = path.join(AUTH_BASE_DIR, file.name);
        const toPath = path.join(defaultDir, file.name);
        if (fs.existsSync(toPath)) continue;
        fs.renameSync(fromPath, toPath);
    }
};

const discoverSessionIdsFromAuthDir = () => {
    migrateLegacyAuthStorage();
    if (!fs.existsSync(AUTH_BASE_DIR)) return [];
    return fs.readdirSync(AUTH_BASE_DIR, { withFileTypes: true })
        .filter((entry) => entry.isDirectory())
        .map((entry) => sanitizeSessionId(entry.name))
        .filter(Boolean);
};

const ensureAuthDir = (sessionId) => {
    migrateLegacyAuthStorage();
    const dir = path.join(AUTH_BASE_DIR, sanitizeSessionId(sessionId));
    fs.mkdirSync(dir, { recursive: true, mode: 0o700 });
    if (process.platform !== 'win32') fs.chmodSync(dir, 0o700);
    return dir;
};

const createSessionState = (sessionId) => ({
    sessionId,
    sock: null,
    status: 'disconnected',
    isReady: false,
    currentSocketId: null,
    startInFlight: false,
    reconnectTimer: null,
    qrCode: null,
    qrCodeRaw: null,
    lastDisconnectReason: null,
    ownPhoneDigits: '',
    readyCallbacks: []
});

const getOrCreateSession = (sessionId = DEFAULT_SESSION_ID) => {
    const normalizedId = sanitizeSessionId(sessionId);
    if (!sessions.has(normalizedId)) {
        sessions.set(normalizedId, createSessionState(normalizedId));
    }
    return sessions.get(normalizedId);
};

const getConfiguredOrKnownSessionIds = () => {
    const known = Array.from(sessions.keys());
    return [...new Set([...parseConfiguredSessionIds(), ...discoverSessionIdsFromAuthDir(), ...known])]
        .filter((sessionId) => !isPausedSessionId(sessionId));
};

const resolveSessionForOutbound = (sessionId = null) => {
    // Historical contacts retain the symbolic Z-API session. Keep their
    // records intact and map only the live transport lookup after cutover.
    if (ecBaileysTextMode() && sessionId === 'zapi') {
        return getOrCreateSession(DEFAULT_SESSION_ID);
    }
    if (sessionId) {
        return getOrCreateSession(sessionId);
    }

    const preferred = getOrCreateSession(DEFAULT_SESSION_ID);
    if (preferred.isReady && preferred.sock) return preferred;

    const firstReady = Array.from(sessions.values()).find((item) => item.isReady && item.sock);
    return firstReady || preferred;
};

const flushReadyCallbacks = (session) => {
    const callbacks = session.readyCallbacks.splice(0, session.readyCallbacks.length);
    callbacks.forEach((callback) => callback(session.sock));
};

export const getSocketId = (sessionId = null) => resolveSessionForOutbound(sessionId).currentSocketId;
export const getOwnPhoneDigits = (sessionId = null) => resolveSessionForOutbound(sessionId).ownPhoneDigits || '';
export const getSock = (sessionId = null) => resolveSessionForOutbound(sessionId).sock;

export const getStatus = (sessionId = DEFAULT_SESSION_ID) => {
    const session = getOrCreateSession(sessionId);
    return {
        sessionId: session.sessionId,
        isReady: session.isReady,
        status: session.status,
        qrCode: session.qrCode,
        qrCodeRaw: session.qrCodeRaw,
        socketId: session.currentSocketId,
        lastDisconnectReason: session.lastDisconnectReason,
        ownPhoneDigits: session.ownPhoneDigits
    };
};

export const getAllStatuses = () => getConfiguredOrKnownSessionIds().map((sessionId) => getStatus(sessionId));

export const onWhatsAppReady = (callback, sessionId = DEFAULT_SESSION_ID) => {
    const session = getOrCreateSession(sessionId);
    if (session.isReady) callback(session.sock);
    else session.readyCallbacks.push(callback);
};

export const waitForWhatsAppReady = (timeoutMs = 15000, sessionId = null) => {
    const session = resolveSessionForOutbound(sessionId);
    if (session.isReady && session.sock) return Promise.resolve(session.sock);

    return new Promise((resolve, reject) => {
        const timer = setTimeout(() => {
            reject(new Error(`WhatsApp readiness timeout after ${timeoutMs}ms for session ${session.sessionId}`));
        }, timeoutMs);

        onWhatsAppReady((sock) => {
            clearTimeout(timer);
            resolve(sock);
        }, session.sessionId);
    });
};

export const startWhatsApp = async (sessionId = DEFAULT_SESSION_ID) => {
    const session = getOrCreateSession(sessionId);
    if (isPausedSessionId(session.sessionId)) {
        session.status = 'paused';
        session.isReady = false;
        session.qrCode = null;
        session.qrCodeRaw = null;
        console.log(`[BOOT] startWhatsApp pausado por WHATSAPP_PAUSED_SESSION_IDS | session=${session.sessionId}`);
        return null;
    }

    if (session.startInFlight) {
        console.log(`[BOOT] startWhatsApp ignorado porque ja existe inicializacao em andamento | session=${session.sessionId}`);
        return session.sock;
    }

    session.startInFlight = true;
    try {
        console.log(`\n[BOOT] Iniciando Motor WhatsApp... session=${session.sessionId}`);
        console.log(`[PROCESS-PID] ${process.pid}`);
        console.log(`[LOG_PROCESS_SINGLETON_OK] ✅ Garantido rodando em único processo`);
        console.log(`[RUNNER] node (via terminal oficial)`);

        const authDir = ensureAuthDir(session.sessionId);
        await pruneLinkedRetryMessages(authDir).catch((error) =>
            console.warn(`[WHATSAPP-RETRY] limpeza do cache falhou | session=${session.sessionId}: ${error.message}`));
        const { makeWASocket, useMultiFileAuthState, DisconnectReason, fetchLatestBaileysVersion, fetchLatestWaWebVersion } = await loadWhatsAppProvider();
        const { state, saveCreds } = await useMultiFileAuthState(authDir);
        const webVersion = await fetchLatestWaWebVersion({ timeout: 5000 });
        const { version, isLatest } = webVersion.isLatest ? webVersion : await fetchLatestBaileysVersion({ timeout: 5000 });

        console.log(`[BAILEYS-CORE] 🔌 Instantiating v${version.join('.')} (Latest: ${isLatest}) | session=${session.sessionId}`);

        if (session.sock) {
            session.sock.ev.removeAllListeners();
            session.sock = null;
        }

        session.qrCode = null;
        session.qrCodeRaw = null;
        session.lastDisconnectReason = null;
        session.currentSocketId = `SOCK_${Math.random().toString(36).substr(2, 6).toUpperCase()}`;

        console.log(`[LOG_SOCKET_CREATED] [socketId=${session.currentSocketId}] 🌀 Novo socket Baileys instanciado | session=${session.sessionId}`);

        session.sock = makeWASocket({
            version,
            auth: state,
            printQRInTerminal: false,
            logger: pino({ level: 'error' }),
            getMessage: (key) => loadLinkedRetryMessage(authDir, key).catch(() => undefined),
            browser: ['Enterprise Funnel Bot', `Session ${session.sessionId}`, '1.0.0']
        });

        const originalSendMessage = session.sock.sendMessage.bind(session.sock);
        session.sock.sendMessage = async (jid, content, options) => {
            const destination = ecBaileysTextMode() ? linkedSocketDestination(jid) : jid;
            const quote = options?.quoted;
            const sendOptions = quote?.key?.remoteJid === jid && destination !== jid
                ? { ...options, quoted: { ...quote, key: { ...quote.key, remoteJid: destination } } }
                : options;
            const response = await originalSendMessage(destination, content, sendOptions);
            if (response?.key?.fromMe && response?.key?.id && response?.message) {
                await saveLinkedRetryMessage(authDir, response).catch((error) =>
                    console.error(`[WHATSAPP-RETRY] armazenamento falhou | session=${session.sessionId}: ${error.message}`));
            }
            return response;
        };

        session.sock.ev.on('creds.update', saveCreds);

        // Provider acknowledgement is not proof of delivery or reading.
        // Persist only real receipts for outbound messages with the same provider ID.
        const receiptSocket = session.sock;
        const persistReceipts = (entries, field) => {
            for (const entry of entries || []) {
                const event = { key: entry.key, [field]: entry[field],
                    socket: receiptSocket, sessionId: session.sessionId };
                applyLinkedDeliveryReceipt(event).then((result) => {
                    // The send record may be committed just after the socket emits its ack.
                    if (result.reason === 'message_missing_or_not_newer') {
                        setTimeout(() => applyLinkedDeliveryReceipt(event).catch((error) =>
                            console.error(`[WHATSAPP-RECEIPT] nova tentativa falhou | session=${session.sessionId}: ${error.message}`)), 3000);
                    }
                }).catch((error) => console.error(`[WHATSAPP-RECEIPT] persistencia falhou | session=${session.sessionId}: ${error.message}`));
            }
        };
        session.sock.ev.on('messages.update', (entries) => persistReceipts(entries, 'update'));
        session.sock.ev.on('message-receipt.update', (entries) => persistReceipts(entries, 'receipt'));

        session.sock.ev.on('call', async (calls) => {
            for (const call of calls || []) {
                if (call.status !== 'offer') continue;

                try {
                    const canaryDecision = evaluateCanaryV75Recipient(call.from, {
                        surface: 'baileys_call_inbound'
                    });
                    if (!canaryDecision.allowed) {
                        console.log(`[CALL] chamada ignorada pela microlayer V75 | reason=${canaryDecision.reason} | session=${session.sessionId}`);
                        continue;
                    }
                    console.log(`[CALL] [socketId=${session.currentSocketId}] llamada entrante de ${call.from} | session=${session.sessionId}`);
                    if (autoRejectCalls) {
                        await session.sock.rejectCall(call.id, call.from);
                    } else {
                        console.log(`[CALL] [socketId=${session.currentSocketId}] rejeicao automatica desativada | session=${session.sessionId}`);
                    }
                    if (!callAutoReplyEnabled()) {
                        console.log(`[CALL] [socketId=${session.currentSocketId}] resposta automatica de chamada desativada | session=${session.sessionId}`);
                        continue;
                    }
                    const reservation = await reserveCallAutoReply({
                        phone: call.from,
                        provider: 'baileys',
                        callId: call.id
                    });
                    if (!reservation.acquired || reservation.action === 'none') {
                        if (reservation.acquired) await finalizeCallAutoReply(reservation, { sent: false });
                        console.log(`[CALL] [socketId=${session.currentSocketId}] chamada sem novo envio | reason=${reservation.reason || 'busy'} | session=${session.sessionId}`);
                        continue;
                    }

                    if (reservation.action === 'audio') {
                        const audioPath = await resolveCountryAudio({ country: 'EC', baseName: callAutoReplyAudioName });
                        if (audioPath) {
                            const response = await session.sock.sendMessage(call.from, {
                                audio: { url: audioPath },
                                mimetype: 'audio/ogg; codecs=opus',
                                ptt: true
                            });
                            await recordCallAutoReplyMessage({
                                phone: call.from,
                                chatId: call.from,
                                sessionId: session.sessionId,
                                provider: 'baileys',
                                providerCallId: call.id,
                                providerMessageId: response?.key?.id || '',
                                action: 'audio',
                                body: `[CALL_AUTO_REPLY_AUDIO] ${callAutoReplyAudioName}`,
                                type: 'audio',
                                mediaUrl: audioPath
                            });
                            await finalizeCallAutoReply(reservation, {
                                sent: true,
                                providerMessageId: response?.key?.id || ''
                            });
                            console.log(`[CALL] [socketId=${session.currentSocketId}] primeiro audio unico enviado | audio=${callAutoReplyAudioName} | session=${session.sessionId}`);
                        } else {
                            await finalizeCallAutoReply(reservation, { sent: false, error: 'call_audio_not_found' });
                            console.warn(`[CALL] audio aprovado nao localizado; nenhum texto substituto enviado | audio=${callAutoReplyAudioName} | session=${session.sessionId}`);
                        }
                    } else if (reservation.action === 'text') {
                        const response = await session.sock.sendMessage(call.from, { text: callSecondReplyText });
                        await recordCallAutoReplyMessage({
                            phone: call.from,
                            chatId: call.from,
                            sessionId: session.sessionId,
                            provider: 'baileys',
                            providerCallId: call.id,
                            providerMessageId: response?.key?.id || '',
                            action: 'text',
                            body: `[CALL_AUTO_REPLY_SECOND_TEXT] ${callSecondReplyText}`,
                            type: 'chat'
                        });
                        await finalizeCallAutoReply(reservation, {
                            sent: true,
                            providerMessageId: response?.key?.id || ''
                        });
                        console.log(`[CALL] [socketId=${session.currentSocketId}] unico texto de insistencia enviado | session=${session.sessionId}`);
                    }
                } catch (error) {
                    console.error(`[CALL] [socketId=${session.currentSocketId}] fallo al manejar llamada de ${call.from} | session=${session.sessionId}:`, error);
                }
            }
        });

        session.sock.ev.on('connection.update', (update) => {
            const { connection, lastDisconnect, qr } = update;

            console.log(`[LOG_CONN_STATE_TRANSITION] [socketId=${session.currentSocketId}] 📡 State: connection=${connection || 'keep-alive'} | isReady=${session.isReady} | session=${session.sessionId}`);

            if (qr) {
                session.status = 'scanning';
                session.qrCodeRaw = qr;
                QRCode.toDataURL(qr)
                    .then((dataUrl) => {
                        session.qrCode = dataUrl;
                    })
                    .catch((error) => {
                        session.qrCode = null;
                        console.error(`[QR] Falha ao gerar data URL do QR | session=${session.sessionId}:`, error);
                    });

                console.log(`[LOG_QR_RENDERED] 🖼️ Desenhando QR Code novo no terminal | session=${session.sessionId}`);
                console.log('\n==================================================');
                console.log(`>>> ESCANEIE O QR CODE ABAIXO NO SEU WHATSAPP [${session.sessionId}] <<<`);
                console.log('==================================================');
                qrcodeTerminal.generate(qr, { small: true });
            }

            if (connection === 'close') {
                session.isReady = false;
                session.ownPhoneDigits = '';

                const reason = new Boom(lastDisconnect?.error)?.output?.statusCode;
                session.lastDisconnectReason = reason || lastDisconnect?.error?.message || null;
                const isConflict = reason === 440 || lastDisconnect?.error?.message?.includes('conflict');
                const isLoggedOut = reason === DisconnectReason.loggedOut;
                session.status = isConflict ? 'conflict' : (isLoggedOut ? 'logged_out' : 'disconnected');
                session.qrCode = null;
                session.qrCodeRaw = null;

                console.log(`[SOCKET-DISCONNECTED] Conexão fechada. Motivo/Status: ${reason} | session=${session.sessionId}`);

                if (isConflict) {
                    console.log(`[CONFLICT] ⚠️ Sessão usurpada por outro dispositivo/aba! | session=${session.sessionId}`);
                    if (autoRecoverConflict) {
                        const reconnectDelayMs = 8000;
                        console.log(`[CONFLICT] 🔄 Recuperacao automatica em ${Math.floor(reconnectDelayMs / 1000)}s | session=${session.sessionId}`);
                        if (!session.reconnectTimer) {
                            session.reconnectTimer = setTimeout(() => {
                                session.reconnectTimer = null;
                                if (session.isReady && session.status === 'connected' && session.sock) {
                                    console.log(`[CONFLICT] Recuperacao ignorada: sessao ja conectada | session=${session.sessionId}`);
                                    return;
                                }
                                startWhatsApp(session.sessionId).catch((error) => {
                                    console.error(`[CONFLICT] Falha ao recuperar sessao | session=${session.sessionId}:`, error);
                                });
                            }, reconnectDelayMs);
                        }
                    } else {
                        console.log('[CONFLICT] 🛑 Reconexao automatica pausada. Resolva os aparelhos conectados e, se preciso, re-pareie a sessao.');
                    }
                }

                const shouldReconnect = reason !== DisconnectReason.loggedOut && !isConflict;
                if (shouldReconnect) {
                    const reconnectDelayMs = 5000;
                    console.log(`[LOG_CONN_UPDATE] 🔄 RECONNECTING (status: ${reason}) - Conflict: ${isConflict} | session=${session.sessionId}`);
                    console.log(`[RECONNECTING] Tentativa de reconexão automática em andamento em ${Math.floor(reconnectDelayMs / 1000)}s...`);
                    if (!session.reconnectTimer) {
                        session.reconnectTimer = setTimeout(() => {
                            session.reconnectTimer = null;
                            startWhatsApp(session.sessionId).catch((error) => {
                                console.error(`[RECONNECTING] Falha ao reiniciar WhatsApp | session=${session.sessionId}:`, error);
                            });
                        }, reconnectDelayMs);
                    }
                } else {
                    console.log(`[LOG_CONN_UPDATE] ❌ DISCONNECTED (LOGOUT) | session=${session.sessionId}`);
                    console.log(`[SOCKET-DISCONNECTED] Desconectado por Logout Humano. Delete a pasta auth_info_baileys/${session.sessionId} para parear novamente.`);
                }
            } else if (connection === 'open') {
                session.isReady = true;
                session.status = 'connected';
                session.qrCode = null;
                session.qrCodeRaw = null;
                session.lastDisconnectReason = null;
                session.ownPhoneDigits = jidUserDigits(session.sock?.user?.id || '');
                if (session.reconnectTimer) {
                    clearTimeout(session.reconnectTimer);
                    session.reconnectTimer = null;
                }

                console.log(`[LOG_SOCKET_READY] ✅ CONNECTED AND READY [socketId=${session.currentSocketId}] | session=${session.sessionId}`);
                console.log(`\n[SOCKET-CONNECTED] ✅ CONEXÃO BAILEYS ESTABELECIDA E AUTENTICADA! PID: ${process.pid} | session=${session.sessionId}`);

                flushReadyCallbacks(session);

                setTimeout(() => {
                    if (session.status === 'connected') {
                        console.log(`[LOG_SOCKET_CONNECTED_STABLE] ⏳ Sessão estável há 2 minutos | session=${session.sessionId}`);
                        console.log(`[LOG_NO_CONFLICT_WINDOW_OK] ✅ Nenhum conflito detectado neste processo | session=${session.sessionId}`);
                    }
                }, 120000);
            }
        });

        console.log(`[LOG_LISTENERS_BOUND] [socketId=${session.currentSocketId}] 🎧 Dispatcher atrelado a este socket vivo | session=${session.sessionId}`);
        setupDispatcher(session.sock, session.currentSocketId, session.sessionId);
        return session.sock;
    } finally {
        session.startInFlight = false;
    }
};

export const startConfiguredWhatsAppSessions = async () => {
    const sessionIds = parseConfiguredSessionIds();
    await Promise.all(sessionIds.map((sessionId) => startWhatsApp(sessionId).catch((error) => {
        console.error(`❌ Catastrophic failure booting WhatsApp Engine | session=${sessionId}:`, error);
        return null;
    })));
};

export const registerWhatsAppSession = (sessionId) => {
    const session = getOrCreateSession(sessionId);
    return session.sessionId;
};

export const disconnectWhatsApp = async (sessionId = DEFAULT_SESSION_ID, { logout = true } = {}) => {
    const session = getOrCreateSession(sessionId);
    if (session.reconnectTimer) {
        clearTimeout(session.reconnectTimer);
        session.reconnectTimer = null;
    }

    const sock = session.sock;
    session.startInFlight = false;
    session.isReady = false;
    session.qrCode = null;
    session.qrCodeRaw = null;
    session.ownPhoneDigits = '';

    if (sock) {
        try {
            if (logout && typeof sock.logout === 'function') {
                await sock.logout();
            } else if (typeof sock.end === 'function') {
                sock.end(undefined);
            }
        } catch (error) {
            console.warn(`[DISCONNECT] Falha ao encerrar WhatsApp | session=${session.sessionId}: ${error.message}`);
        }
        try {
            sock.ev?.removeAllListeners?.();
        } catch {
            // ignore listener cleanup failure
        }
    }

    session.sock = null;
    session.currentSocketId = null;
    session.status = logout ? 'logged_out' : 'disconnected';
    session.lastDisconnectReason = logout ? 'manual_logout' : 'manual_disconnect';
    console.log(`[DISCONNECT] Sessao WhatsApp desconectada manualmente | session=${session.sessionId} | logout=${logout}`);
    return getStatus(session.sessionId);
};
