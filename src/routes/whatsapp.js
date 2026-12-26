import { runPersistedB01V216 } from '../services/ecBotCoreRuntimeIntegrationV78Service.js';
import { handleVitPowerB01InboundV216, getVitPowerB01V216, interruptVitPowerB01V216 } from '../services/vitPowerB01RuntimeV216Service.js';
import { hasManualHumanRequest, executeManualHumanRequest } from '../services/manualHumanRuntime.js';
import { sendCanonicalPanelPostSaleV147R6 } from '../services/postSaleManualPanelV147R6Service.js';
import express from 'express';
import path from 'path';
import fs from 'fs';
import crypto from 'crypto';
import axios from 'axios';
import { listAudioTemplates, resolveCountryAudio } from '../services/audioTemplateService.js';
import { authMiddleware, adminOnly } from '../middleware/auth.js';
import Order from '../models/Order.js';
import Shipment from '../models/Shipment.js';
import Message from '../models/Message.js';
import ContactState from '../models/ContactState.js';
import VslVisit from '../models/VslVisit.js';
import { turkesteroneLeadFieldsV276, turkesteroneVisitKey } from '../services/turkesteroneEcuadorContractV276.js';
import AutomationRun from '../models/AutomationRun.js';
import GoogleContactSync from '../models/GoogleContactSync.js';
import { getSalesMedia } from '../services/salesMediaCatalog.js';
import { disconnectWhatsApp, getAllStatuses, getOwnPhoneDigits, getSock, getStatus, registerWhatsAppSession, startWhatsApp } from '../whatsapp/connection.js';
import { sendText } from '../whatsapp/sendText.js';
import { sendAudio } from '../whatsapp/sendAudio.js';
import { sendImage } from '../whatsapp/sendImage.js';
import { sendVideo } from '../whatsapp/sendVideo.js';
import { sendDocument } from '../whatsapp/sendDocument.js';
import { canSendOutbound } from '../whatsapp/outboundGuard.js';
import { getSenderPoolStatus } from '../whatsapp/sessionRouter.js';
import { ecTransportMode } from '../whatsapp/ecTransportMode.js';
import { sendZapiDocument } from '../services/zapiClient.js';
import { shouldUseZapiForOutbound, zapiPhoneForOutbound } from '../whatsapp/zapiOutboundRouting.js';
import { toWhatsAppChatId } from '../utils/phone.js';
import {
    listReengagementCandidates,
    sendReengagementToChat
} from '../services/reengagementService.js';
import {
    persistConfirmedOrderToOnlineAdminPanelV158,
    recordOnlineAdminPurchaseLock,
    syncContactDraftToOnlineAdminPanel
} from '../services/adminPanelStatusService.js';
import { processBacklogRecovery } from '../services/backlogRecoveryService.js';
import { reconcileAdminPanelAtendimento } from '../services/adminPanelLeadReconciliationService.js';
import { nextSellerForNewLead, sellerIsActive, sellerRotationPreview } from '../services/sellerRotationService.js';
import { sendBrowserMetaEvent } from '../services/metaConversionsService.js';
import {
    hasProtocoloGContractSignal,
    protocoloGStructuredTracking,
    sanitizeProtocoloGAttribution,
    validateVilaliemenProtocoloGContract,
    validateVilaliemenProtocoloGStageContract
} from '../services/metaProtocoloGAttributionService.js';
import {
    ECUADOR_PRODUCTS,
    detectExplicitEcuadorProductKey,
    ecuadorPackageLabel,
    ecuadorProductMetadata,
    resolveEcuadorProductInfo,
    selectEcuadorPanelProductInfo
} from '../services/ecuadorProductService.js';
import {
    applyCurrentProductToState,
    currentProductRouteForState,
    operatorProductRouteLock,
    vslProductAssignmentPolicy
} from '../services/vslProductAssignmentService.js';
import {
    applyInboundCustomerNameEvidence,
    applyVerifiedCustomerName,
    resolveIdentityConflict
} from '../services/customerNameResolutionService.js';
import { panelAuditTransition } from '../services/panelAuditIdempotencyService.js';
import { startNitrixFastStateFromVslEntry } from '../services/nitrixFastStateService.js';
import {
    isOperationalChatStatusKey,
    resolveOperationalChatStatus
} from '../services/operationalChatStatusService.js';
import { publicGoogleContactSync } from '../services/googleContactsService.js';
import { readEcuadorCustomerImage } from '../services/customerImageDataReaderService.js';
import { panelHandledThroughSeconds, panelLastReadMarkerSeconds, panelReadIdentityQuery } from '../services/panelReadStateService.js';
import {
    nextBuyLaterReminderState,
    normalizeBuyLaterDesiredDate
} from '../services/adminBuyLaterFollowupService.js';
import {
    assertCustomerOrderDataReady,
    CUSTOMER_DATA_STATUS,
    resolveCustomerDataDraft
} from '../services/customerDataResolutionService.js';
import {
    materializePanelAgencyAddress,
    protectPanelCustomerPhone
} from '../services/panelCustomerFormPersistenceService.js';
import {
    inboundMediaStorageRoot,
    loadStoredInboundMedia
} from '../services/inboundMediaStorageService.js';
import {
    auditEcConversationContact,
    conversationBucketPanelView,
    EC_CONVERSATION_BUCKETS,
    findEcContactState,
    setEcConversationBucketManually
} from '../services/ecConversationBucketService.js';
import { ecEngagementReplyPolicy } from '../services/ecEngagementReplyService.js';
import {
    deliveredRepurchaseRegistrationDecision,
    operationalOrderLineage,
    panelOrderLifecycle
} from '../services/ecDeliveredRepurchaseService.js';
import { projectPanelCustomerReadModel } from '../services/panelCustomerReadModelService.js';
import { searchPanelCustomersGlobally } from '../services/panelGlobalCustomerSearchService.js';
import {
    isStrictReadOnlyObservationEnabled,
    isVslStagePersistenceEnabled,
    strictReadOnlyAcceptedPayload
} from '../services/strictReadOnlyObservationService.js';
import { evaluateCanaryV75Recipient } from '../services/canaryIsolationV75Service.js';
import { assertEcPanelManualSendV115 } from '../services/ecPanelRuntimeRecoveryV115Service.js';
import { ecPanelStatusAuthenticatedActionV177 } from '../services/ecBotCoreRuntimeIntegrationV78Service.js';
import { manualTerminalStatusV203, ecPhoneV203, manualHistoricalMetadataV203, manualShipmentTerminalReviewV203 } from '../services/ecHistoricalOrderStatusV203Service.js';
import { readEcLegacyHistoryV203 } from '../services/ecHistoricalLegacyV203Service.js';
import {
    ecPanelStatusV177StatusPlan,
    isEcPanelStatusV177StrictLocalRequest
} from '../services/ecPanelStatusOperationsV177Service.js';
import { customerStateSavedOrderSyncFailureV123 } from '../services/ecPanelCustomerStatusPersistenceV123Service.js';
import { customerStateResponseV125 } from '../services/ecPanelStatusStateLayerV125Service.js';
import { manualUploadsDirV129, remoteMediaCacheDirV129, relocatedRemoteCacheFileV129, manualUploadPathFromUrlV129, manualUploadUrlFromPathV129 } from '../services/manualMediaStorageV129Service.js';
import {
    PANEL_FUNNEL_MEDIA_UPLOAD_V153_MAX_BYTES,
    persistPanelFunnelMediaUploadV153
} from '../services/panelFunnelMediaUploadV153Service.js';
import {
    freshCommercialCycleDraftV146,
    freshCycleOrderIdV146,
    isRepurchaseOrderV146,
    isTerminalOrderV146,
    sameCustomerPhoneV146
} from '../services/ecCommercialCycleV146Service.js';
import {
    compareConversationRecencyV146,
    lastRelevantConversationActivityAtV146
} from '../services/panelConversationRecencyV146Service.js';
import { initiateCheckoutBusinessActionV146 } from '../services/metaInitiateCheckoutV146Service.js';
import { reconcilePendingZapiDeliveryV155 } from '../services/zapiDeliveryCallbackReconciliationV155Service.js';
import {
    listPendingVslPreleadPanelChats,
    projectVslPreleadPanelChat
} from '../services/vslPreleadPanelService.js';
import { turkesteroneEcHybridPanelOffer } from '../services/gira21x/turkesterone-ec-catalog.mjs';

const router = express.Router();
const debugRoutesEnabled = String(process.env.ENABLE_WHATSAPP_DEBUG_ROUTES || '') === '1';

const resolveChatId = (phone, country) => (
    String(phone || '').includes('@') ? String(phone) : toWhatsAppChatId(phone, country)
);

const digitsOnly = (value) => String(value || '').replace(/\D/g, '');

const isAllowedRemoteMediaUrl = (value = '') => {
    try {
        const parsed = new URL(String(value || ''));
        if (parsed.protocol !== 'https:') return false;
        const host = parsed.hostname.toLowerCase();
        return host === 'f004.backblazeb2.com'
            || host.endsWith('.backblazeb2.com')
            || host.endsWith('.z-api.io')
            || host.endsWith('.z-api.net')
            || host === 'ec.maxlien.shop'
            || host === 'maxlien.shop';
    } catch {
        return false;
    }
};

const remoteMediaCacheDir = remoteMediaCacheDirV129;

const contentTypeFromMediaPath = (filePath = '') => {
    const ext = path.extname(String(filePath || '')).slice(1).toLowerCase();
    return {
        mp3: 'audio/mpeg',
        mpeg: 'audio/mpeg',
        ogg: 'audio/ogg',
        opus: 'audio/ogg',
        webm: 'audio/webm',
        m4a: 'audio/mp4',
        aac: 'audio/aac',
        wav: 'audio/wav',
        jpg: 'image/jpeg',
        jpeg: 'image/jpeg',
        png: 'image/png',
        webp: 'image/webp',
        gif: 'image/gif',
        mp4: 'video/mp4',
        mov: 'video/quicktime',
        pdf: 'application/pdf'
    }[ext] || 'application/octet-stream';
};

const mediaExtFromUrlOrType = (url = '', contentType = '') => {
    try {
        const ext = path.extname(new URL(url).pathname).slice(1).toLowerCase();
        if (/^[a-z0-9]{2,8}$/.test(ext)) return ext;
    } catch {}
    const cleanType = String(contentType || '').split(';')[0].trim().toLowerCase();
    return {
        'audio/mpeg': 'mp3',
        'audio/mp3': 'mp3',
        'audio/ogg': 'ogg',
        'audio/opus': 'ogg',
        'audio/webm': 'webm',
        'audio/mp4': 'm4a',
        'audio/aac': 'aac',
        'audio/wav': 'wav',
        'image/jpeg': 'jpg',
        'image/png': 'png',
        'image/webp': 'webp',
        'image/gif': 'gif',
        'video/mp4': 'mp4',
        'video/quicktime': 'mov',
        'application/pdf': 'pdf'
    }[cleanType] || 'bin';
};

const remoteMediaCachePaths = (url = '', contentType = '') => {
    const key = crypto.createHash('sha256').update(String(url || '')).digest('hex');
    const ext = mediaExtFromUrlOrType(url, contentType);
    const dir = remoteMediaCacheDir();
    return {
        dir,
        metaPath: path.join(dir, `${key}.json`),
        filePath: path.join(dir, `${key}.${ext}`)
    };
};

const serveLocalMediaFile = (req, res, filePath, contentType = '') => {
    const stat = fs.statSync(filePath);
    const total = stat.size;
    const range = String(req.headers.range || '');
    res.setHeader('Content-Type', contentType || contentTypeFromMediaPath(filePath));
    res.setHeader('Cache-Control', 'private, max-age=86400');
    res.setHeader('Accept-Ranges', 'bytes');
    if (range) {
        const match = range.match(/bytes=(\d*)-(\d*)/);
        const start = match?.[1] ? Number.parseInt(match[1], 10) : 0;
        const end = match?.[2] ? Number.parseInt(match[2], 10) : total - 1;
        const safeStart = Math.max(0, Math.min(start, total - 1));
        const safeEnd = Math.max(safeStart, Math.min(end, total - 1));
        res.status(206);
        res.setHeader('Content-Range', `bytes ${safeStart}-${safeEnd}/${total}`);
        res.setHeader('Content-Length', String(safeEnd - safeStart + 1));
        fs.createReadStream(filePath, { start: safeStart, end: safeEnd }).pipe(res);
        return;
    }
    res.setHeader('Content-Length', String(total));
    fs.createReadStream(filePath).pipe(res);
};

const legacyMediaPathAliases = new Map([
    ['/media/templates/EC/Inicio_01.ogg', '/media/templates/EC/01_B_Buenos_dias.ogg'],
    ['/media/templates/EC/Inicio_01.mp3', '/media/templates/EC/01_B_Buenos_dias.mp3'],
    ['/media/templates/EC/INICIO_01.ogg', '/media/templates/EC/01_B_Buenos_dias.ogg'],
    ['/media/templates/EC/INICIO_01.mp3', '/media/templates/EC/01_B_Buenos_dias.mp3'],
    ['/media/templates/EC/Inicio_02.ogg', '/media/templates/EC/01_C_Buenos_tardes.ogg'],
    ['/media/templates/EC/Inicio_02.mp3', '/media/templates/EC/01_C_Buenos_tardes.mp3'],
    ['/media/templates/EC/INICIO_02.ogg', '/media/templates/EC/01_C_Buenos_tardes.ogg'],
    ['/media/templates/EC/INICIO_02.mp3', '/media/templates/EC/01_C_Buenos_tardes.mp3']
]);

const normalizeLegacyMediaPath = (value = '') => {
    const cleanValue = String(value || '').trim();
    if (!cleanValue) return cleanValue;
    if (legacyMediaPathAliases.has(cleanValue)) return legacyMediaPathAliases.get(cleanValue);
    const lower = cleanValue.toLowerCase();
    for (const [legacy, replacement] of legacyMediaPathAliases.entries()) {
        if (legacy.toLowerCase() === lower) return replacement;
    }
    return cleanValue;
};

const publicMediaBaseUrl = () => String(
    process.env.PUBLIC_MEDIA_BASE_URL
    || process.env.PUBLIC_BASE_URL
    || process.env.APP_PUBLIC_URL
    || 'https://ec.maxlien.shop'
).trim().replace(/\/+$/, '');

const publicMediaUrlForLocalPath = (filePath = '') => {
    const uploadUrl = manualUploadUrlFromPathV129(filePath);
    if (uploadUrl) return `${publicMediaBaseUrl()}${uploadUrl}`;
    const mediaRoot = path.resolve(process.cwd(), 'public', 'media');
    const resolved = path.resolve(String(filePath || ''));
    if (!resolved.startsWith(`${mediaRoot}${path.sep}`)) return '';
    const relative = resolved.slice(mediaRoot.length + 1).split(path.sep).map(encodeURIComponent).join('/');
    return `${publicMediaBaseUrl()}/media/${relative}`;
};

const CUSTOMER_IMAGE_MAX_BYTES = 10 * 1024 * 1024;
const CUSTOMER_IMAGE_CONTENT_TYPES = new Set([
    'image/jpeg',
    'image/png',
    'image/webp',
    'image/gif'
]);

const customerImageContentType = (value = '', fallbackPath = '') => {
    const declared = String(value || '').split(';')[0].trim().toLowerCase();
    if (CUSTOMER_IMAGE_CONTENT_TYPES.has(declared)) return declared;
    const inferred = contentTypeFromMediaPath(fallbackPath);
    return CUSTOMER_IMAGE_CONTENT_TYPES.has(inferred) ? inferred : '';
};

const localCustomerImagePath = (mediaUrl = '') => {
    const value = String(mediaUrl || '').split(/[?#]/)[0].trim();
    const uploadPath = manualUploadPathFromUrlV129(value);
    if (uploadPath && fs.existsSync(uploadPath)) return uploadPath;
    const mediaRoot = path.resolve(process.cwd(), 'public', 'media');
    let candidate = '';
    if (path.isAbsolute(value)) {
        candidate = path.resolve(value);
    } else if (value.startsWith('/media/')) {
        let decoded = '';
        try {
            decoded = decodeURIComponent(value.slice('/media/'.length));
        } catch {
            return '';
        }
        candidate = path.resolve(mediaRoot, decoded);
    }
    if (!candidate || !candidate.startsWith(`${mediaRoot}${path.sep}`)) return '';
    return candidate;
};

const customerImageDataUrlFromMedia = async (mediaUrl = '') => {
    const localPath = localCustomerImagePath(mediaUrl);
    let bytes = null;
    let contentType = '';
    if (localPath) {
        const stat = await fs.promises.stat(localPath);
        if (!stat.isFile() || stat.size <= 0 || stat.size > CUSTOMER_IMAGE_MAX_BYTES) {
            throw new Error('customer_image_invalid_size');
        }
        contentType = customerImageContentType('', localPath);
        bytes = await fs.promises.readFile(localPath);
    } else {
        if (!isAllowedRemoteMediaUrl(mediaUrl)) throw new Error('customer_image_url_not_allowed');
        const response = await axios.get(mediaUrl, {
            responseType: 'arraybuffer',
            timeout: 20000,
            maxRedirects: 2,
            maxContentLength: CUSTOMER_IMAGE_MAX_BYTES,
            maxBodyLength: CUSTOMER_IMAGE_MAX_BYTES,
            validateStatus: (status) => status >= 200 && status < 300
        });
        const finalUrl = String(response.request?.res?.responseUrl || mediaUrl);
        if (!isAllowedRemoteMediaUrl(finalUrl)) throw new Error('customer_image_redirect_not_allowed');
        contentType = customerImageContentType(response.headers?.['content-type'], finalUrl);
        bytes = Buffer.from(response.data || []);
    }
    if (!contentType) throw new Error('customer_image_unsupported_type');
    if (!bytes?.length || bytes.length > CUSTOMER_IMAGE_MAX_BYTES) throw new Error('customer_image_invalid_size');
    return `data:${contentType};base64,${bytes.toString('base64')}`;
};

const customerImageDataUrlFromStoredMessage = async (message = {}) => {
    const mime = customerImageContentType(message.storedMime, message.storedMediaPath);
    if (!mime) throw new Error('customer_image_type_not_allowed');
    const stored = await loadStoredInboundMedia({
        filePath: message.storedMediaPath,
        maxBytes: CUSTOMER_IMAGE_MAX_BYTES
    });
    const buffer = await fs.promises.readFile(stored.filePath);
    if (!buffer.length) throw new Error('customer_image_empty');
    return `data:${mime};base64,${buffer.toString('base64')}`;
};

const TECHNICAL_ZAPI_ALERT_REGEX = /^ALERTA: o WhatsApp conectado/i;

const visiblePanelMessageQuery = () => ({
    provider: { $ne: 'zapi_chat_watchdog' },
    body: { $not: TECHNICAL_ZAPI_ALERT_REGEX }
});

const withVisiblePanelMessages = (query = {}) => ({
    $and: [
        query,
        visiblePanelMessageQuery()
    ]
});

const isVisiblePanelMessage = (message = {}) => (
    String(message.provider || '') !== 'zapi_chat_watchdog'
    && !TECHNICAL_ZAPI_ALERT_REGEX.test(String(message.body || ''))
);

const normalizePanelCountry = () => 'EC';

const countryPrefixFromDigits = (value) => {
    const digits = digitsOnly(value);
    if (digits.startsWith('593')) return 'EC';
    if (digits.startsWith('55')) return 'BR';
    return '';
};

const inferCountryFromPhoneDigits = (value, fallback = 'EC') => {
    const inferred = countryPrefixFromDigits(value);
    return ['EC', 'BR'].includes(inferred) ? inferred : fallback;
};

const parseDigitsList = (value) => String(value || '')
    .split(',')
    .map((item) => digitsOnly(item))
    .filter(Boolean);

const isSamePhone = (left, right) => {
    const a = digitsOnly(left);
    const b = digitsOnly(right);
    if (!a || !b) return false;
    return a === b || a.endsWith(b) || b.endsWith(a);
};

const operationalPanelPhones = () => [
    process.env.WHATSAPP_DEFAULT_SESSION_ID,
    process.env.WHATSAPP_SESSION_IDS,
    process.env.WHATSAPP_INBOUND_TEST_ONLY_RECIPIENTS,
    process.env.WHATSAPP_PANEL_OPERATIONAL_NUMBERS
].flatMap(parseDigitsList);

const brazilPanelTestPhones = () => [
    process.env.WHATSAPP_TEST_ALLOWED_RECIPIENTS,
    process.env.WHATSAPP_AUTOMATION_ALLOWED_RECIPIENTS,
    process.env.WHATSAPP_AUTO_REPLY_ALLOWED_RECIPIENTS,
    process.env.WHATSAPP_INBOUND_TEST_ONLY_RECIPIENTS,
    process.env.WHATSAPP_PANEL_OPERATIONAL_NUMBERS,
    process.env.WHATSAPP_PRIORITY_TEST_PHONES
].flatMap(parseDigitsList);

const isOperationalPanelPhone = (...identifiers) => {
    const allowed = operationalPanelPhones();
    if (!allowed.length) return false;
    return identifiers
        .map((item) => digitsOnly(item))
        .filter(Boolean)
        .some((candidate) => allowed.some((item) => isSamePhone(candidate, item)));
};

const matchBrazilPanelTestPhone = (...identifiers) => {
    const allowed = brazilPanelTestPhones();
    const candidates = identifiers
        .map((item) => digitsOnly(item))
        .filter(Boolean);
    for (const candidate of candidates) {
        const match = allowed.find((item) => item.startsWith('55') && isSamePhone(candidate, item));
        if (match) return match;
    }
    return '';
};

const isBrazilPanelTestPhone = (...identifiers) => Boolean(matchBrazilPanelTestPhone(...identifiers));

const PUBLIC_VSL_TEST_PHONE_OVERRIDES = {
    8637: '5515998038637'
};

const publicVslTestPhoneOverrideDigits = (body = {}) => {
    const code = cleanText(body.testPhoneOverride || body.test_phone_override);
    const allowed = PUBLIC_VSL_TEST_PHONE_OVERRIDES[code];
    if (!allowed || body.testEntry !== true || body.testLead !== true || body.skipMeta !== true) return '';
    const raw = digitsOnly(
        body.customerPhone
        || body.customer_phone
        || body.phone
        || body.phoneDigits
        || body.phone_digits
    );
    return isSamePhone(raw, allowed) ? allowed : '';
};

const zapiOperationalPanelPhone = () => digitsOnly(
    process.env.ZAPI_OPERATIONAL_PHONE
    || process.env.ZAPI_CONNECTED_PHONE
    || process.env.ZAPI_OPERATION_PHONE
    || ''
);

const shouldForceZapiForManualTestSend = (phone = '', sendMode = '') => (
    ecTransportMode() !== 'baileys_text' && sendMode === 'manual_panel' && (
        isBrazilPanelTestPhone(phone)
        || digitsOnly(phone).startsWith('593')
    )
);

const scopedPanelPhones = (country = 'EC') => {
    const phones = operationalPanelPhones();
    if (String(country || '').toUpperCase() === 'EC') {
        phones.push(...brazilPanelTestPhones());
    }
    return [...new Set(phones.filter(Boolean))];
};

const isAllowedPanelPhoneForCountry = (phone = '', country = 'EC') => {
    const digits = normalizeClientPhoneDigits(phone, country);
    if (matchBrazilPanelTestPhone(phone, digits)) return true;
    if (digits.startsWith('55')) return isBrazilPanelTestPhone(digits);
    if (isOperationalPanelPhone(digits)) return true;
    const normalizedCountry = normalizePanelCountry(country);
    if (normalizedCountry === 'EC') return /^5939\d{8}$/.test(digits);
    return false;
};

const inferPanelCountryFromPhone = (phone = '', fallback = 'EC') => {
    const value = digitsOnly(phone);
    if (value.startsWith('593')) return 'EC';
    if (value.startsWith('55')) return 'BR';
    if (/^9\d{8}$/.test(value)) return 'EC';
    return normalizePanelCountry(fallback || 'EC');
};

const normalizeClientPhoneDigits = (phone = '', country = 'EC') => {
    const digits = digitsOnly(phone);
    const normalizedCountry = normalizePanelCountry(country);
    if (normalizedCountry === 'EC') {
        if (digits.startsWith('593')) return digits;
        if (digits.startsWith('09') && digits.length === 10) return `593${digits.slice(1)}`;
        if (digits.startsWith('9') && digits.length === 9) return `593${digits}`;
    }
    return digits;
};

const panelChatIdentityDigits = (chat = {}) => [
    chat.phone,
    chat.id,
    chat.chatId,
    chat.remoteJid
].map((value) => digitsOnly(value)).find(Boolean) || '';

const panelChatDedupeKey = (chat = {}) => {
    const digits = panelChatIdentityDigits(chat);
    if (digits) return `phone:${digits.slice(-12)}`;
    const id = String(chat.id || chat.chatId || chat.remoteJid || '').trim().toLowerCase();
    return id ? `id:${id}` : '';
};

const panelChatTimestampMs = (chat = {}) => {
    const raw = chat.lastMessage?.timestamp || chat.lastMessageAt || chat.entryAt || chat.updatedAt || chat.createdAt || 0;
    const numeric = Number(raw);
    if (Number.isFinite(numeric) && numeric > 0) return numeric < 100000000000 ? numeric * 1000 : numeric;
    const parsed = Date.parse(raw);
    return Number.isFinite(parsed) ? parsed : 0;
};

const panelChatScore = (chat = {}) => [
    chat.name,
    chat.phone,
    chat.country,
    chat.city,
    chat.province,
    chat.address,
    chat.reference,
    chat.quantity,
    chat.total,
    chat.orderId,
    chat.orderStatus,
    chat.profilePictureUrl,
    chat.lastMessage?.body,
    chat.human?.mode
].filter(Boolean).length + (Array.isArray(chat.tags) ? chat.tags.filter(Boolean).length : 0);

const bestPanelChatName = (first = '', second = '') => {
    const values = [first, second].map((value) => String(value || '').trim()).filter(Boolean);
    const named = values.find((value) => !/^\+?\d[\d\s().-]{6,}$/.test(value));
    return named || values[0] || '';
};

const uniquePanelValues = (items = []) => [...new Set((items || []).filter(Boolean))];

const mergePanelDuplicateChat = (current = {}, incoming = {}) => {
    const currentScore = panelChatScore(current);
    const incomingScore = panelChatScore(incoming);
    const currentTime = panelChatTimestampMs(current);
    const incomingTime = panelChatTimestampMs(incoming);
    const primary = incomingScore > currentScore || (incomingScore === currentScore && incomingTime > currentTime)
        ? incoming
        : current;
    const secondary = primary === incoming ? current : incoming;
    const manualHuman = incoming.human?.mode === 'manual'
        ? incoming.human
        : (current.human?.mode === 'manual' ? current.human : null);
    const latestMessage = incomingTime >= currentTime
        ? (incoming.lastMessage || current.lastMessage)
        : (current.lastMessage || incoming.lastMessage);

    return {
        ...secondary,
        ...primary,
        id: primary.id || secondary.id,
        phone: primary.phone || secondary.phone,
        name: bestPanelChatName(primary.name, secondary.name),
        country: primary.country || secondary.country,
        city: primary.city || secondary.city,
        province: primary.province || secondary.province,
        address: primary.address || secondary.address,
        reference: primary.reference || secondary.reference,
        quantity: primary.quantity || secondary.quantity,
        total: primary.total || secondary.total,
        productKey: primary.productKey || secondary.productKey,
        productName: primary.productName || secondary.productName,
        productMedia: primary.productMedia || secondary.productMedia,
        orderId: primary.orderId || secondary.orderId,
        orderStatus: primary.orderStatus || secondary.orderStatus,
        profilePictureUrl: primary.profilePictureUrl || secondary.profilePictureUrl,
        lastMessage: latestMessage,
        unreadCount: Math.max(0, Number(current.unreadCount || 0), Number(incoming.unreadCount || 0)),
        unansweredCount: Math.max(0, Number(current.unansweredCount || 0), Number(incoming.unansweredCount || 0)),
        tags: uniquePanelValues([...(current.tags || []), ...(incoming.tags || [])]),
        labels: uniquePanelValues([...(current.labels || []), ...(incoming.labels || [])]),
        human: manualHuman || primary.human || secondary.human,
        customerDraft: {
            ...(secondary.customerDraft || {}),
            ...(primary.customerDraft || {})
        },
        shipment: primary.shipment || secondary.shipment,
        shipmentNoticeStage: primary.shipmentNoticeStage || secondary.shipmentNoticeStage,
        shipmentNoticeStages: primary.shipmentNoticeStages || secondary.shipmentNoticeStages
    };
};

const dedupePanelChats = (chats = []) => {
    const byKey = new Map();
    const deduped = [];
    (Array.isArray(chats) ? chats : []).forEach((chat) => {
        const key = panelChatDedupeKey(chat);
        if (!key) {
            deduped.push(chat);
            return;
        }
        const existing = byKey.get(key);
        if (!existing) {
            byKey.set(key, { index: deduped.length, chat });
            deduped.push(chat);
            return;
        }
        const merged = mergePanelDuplicateChat(existing.chat, chat);
        byKey.set(key, { ...existing, chat: merged });
        deduped[existing.index] = merged;
    });
    return deduped.filter(Boolean);
};

const isBrazilTestOnly = ({ phone = '', country = '' } = {}) => {
    const normalizedCountry = String(country || '').trim().toUpperCase();
    const phoneDigits = digitsOnly(phone);
    if (normalizedCountry !== 'BR' && !phoneDigits.startsWith('55')) return false;
    return isBrazilPanelTestPhone(phoneDigits);
};

const isOperationalOrTestPanelContact = ({ phone = '', country = '', state = null } = {}) => {
    const tags = Array.isArray(state?.tags) ? state.tags.map((tag) => String(tag || '').toUpperCase()) : [];
    const phoneDigits = digitsOnly(phone);
    const stateDigits = digitsOnly(state?.phoneDigits || state?.chatId || state?.metadata?.lastSenderPn || state?.metadata?.customerDraft?.phone);
    const brazilLike = String(country || '').trim().toUpperCase() === 'BR'
        || phoneDigits.startsWith('55')
        || stateDigits.startsWith('55');
    return Boolean(
        isBrazilTestOnly({ phone, country })
        || (!brazilLike && isOperationalPanelPhone(phone, state?.phoneDigits, state?.chatId, state?.metadata?.lastSenderPn, state?.metadata?.customerDraft?.phone))
        || state?.metadata?.operationalPanelPhone
        || state?.metadata?.outboundTestOnly
        || state?.metadata?.testOnly
        || tags.some((tag) => ['NUMERO_OPERACIONAL', 'TESTE_ENVIO', 'BR_OPERACIONAL', 'NAO_CLIENTE'].includes(tag))
    );
};

const markPanelContactAsTestOnly = (state, { phone = '', note = '', user = null, mode = 'manual' } = {}) => {
    const tags = Array.isArray(state.tags) ? state.tags : [];
    state.countryCode = 'BR';
    state.human = {
        ...(state.human || {}),
        mode: mode === 'auto' ? 'auto' : 'manual',
        assignedTo: user?._id?.toString?.() || state.human?.assignedTo || '',
        assignedName: user?.name || user?.email || state.human?.assignedName || 'Teste painel',
        assignedAt: new Date(),
        pausedUntil: mode === 'auto' ? null : longManualHoldUntil(),
        lastManualAt: new Date(),
        lastManualBy: user?.name || user?.email || 'painel',
        note: String(note || 'Numero de atendente/teste. Nao sincronizar como cliente real.').trim()
    };
    state.tags = [...new Set([...tags, 'TESTE_ENVIO', 'NUMERO_OPERACIONAL', 'NAO_CLIENTE'])];
    state.metadata = {
        ...(state.metadata || {}),
        operationalPanelPhone: true,
        outboundTestOnly: true,
        testOnly: true,
        panelTestOnlyAt: new Date(),
        panelTestOnlyReason: 'operator_or_brazil_phone',
        customerDraft: {
            ...(state.metadata?.customerDraft || {}),
            phone: String(phone || state.phoneDigits || '').trim(),
            country: 'BR',
            status: 'teste',
            updatedAt: new Date().toISOString()
        }
    };
    return state;
};

const MANUAL_ACTION_TAGS = {
    atendimento_iniciado: 'Atendimento iniciado',
    humano_no_comando: 'Humano no comando',
    bot_liberado: 'Bot liberado',
    repetidas_limpas: 'Mensagens repetidas limpas',
    dados_pedidos: 'Dados pedidos',
    dados_recebidos: 'Dados recebidos',
    audio_enviado: 'Audio enviado',
    prova_enviada: 'Prova enviada',
    preco_enviado: 'Preco enviado',
    aguardando_cliente: 'Aguardando cliente',
    pedido_confirmado: 'Pedido confirmado',
    enviado_dropi: 'Enviado Dropi',
    guia_enviada: 'Guia enviada',
    resolvido: 'Resolvido',
    revisar: 'Revisar'
};

const MANUAL_CLOSE_COMMANDS = new Set([
    '#fechado',
    '/fechado',
    '#pedido_confirmado',
    '/pedido_confirmado',
    '#venda_concluida',
    '/venda_concluida'
]);

const MANUAL_ATTENDING_COMMANDS = new Set([
    '#atendendo',
    '/atendendo',
    '#atendimento',
    '/atendimento',
    '#humano',
    '/humano'
]);

const WARMUP_PANEL_COMMANDS = {
    '#aquece#': {
        action: 'aquecimento_liberado',
        label: 'Aquecimento liberado',
        detail: 'Contato liberado para lista de aquecimento manual/seguro.',
        addTags: ['warmup:allowed'],
        removeTags: ['warmup:blocked', 'warmup:risk', 'warmup:manual_only'],
        warmup: { allowed: true, vip: false, risk: false, manualOnly: false, blocked: false, category: 'allowed' },
        bucket: EC_CONVERSATION_BUCKETS.ENGAGEMENT,
        message: 'Contato marcado para aquecimento seguro.'
    },
    '#aquecevip#': {
        action: 'aquecimento_vip',
        label: 'Aquecimento VIP',
        detail: 'Contato conhecido/seguro marcado como prioridade de aquecimento.',
        addTags: ['warmup:allowed', 'warmup:vip'],
        removeTags: ['warmup:blocked', 'warmup:risk', 'warmup:manual_only'],
        warmup: { allowed: true, vip: true, risk: false, manualOnly: false, blocked: false, category: 'vip' },
        bucket: EC_CONVERSATION_BUCKETS.ENGAGEMENT,
        message: 'Contato marcado como aquecimento VIP.'
    },
    '#naoaquece#': {
        action: 'aquecimento_removido',
        label: 'Aquecimento removido',
        detail: 'Contato removido da lista de aquecimento.',
        addTags: ['warmup:blocked'],
        removeTags: ['warmup:allowed', 'warmup:vip', 'warmup:risk', 'warmup:manual_only'],
        warmup: { allowed: false, vip: false, risk: false, manualOnly: false, blocked: true, category: 'blocked' },
        bucket: EC_CONVERSATION_BUCKETS.ATTENDANCE,
        message: 'Contato removido do aquecimento.'
    },
    '#risco#': {
        action: 'aquecimento_risco_manual',
        label: 'Risco: manual somente',
        detail: 'Contato com midia/link/conteudo sensivel. Nao usar em aquecimento automatico.',
        addTags: ['warmup:risk', 'warmup:manual_only'],
        removeTags: ['warmup:allowed', 'warmup:vip', 'warmup:blocked'],
        warmup: { allowed: false, vip: false, risk: true, manualOnly: true, blocked: false, category: 'risk' },
        bucket: EC_CONVERSATION_BUCKETS.REVIEW,
        message: 'Contato marcado como risco/manual somente.'
    }
};

const PANEL_ACTION_COMMANDS = {
    '#bot_liberado#': {
        action: 'bot_liberado',
        message: 'Bot liberado para este cliente.'
    },
    '#dados_pedidos#': {
        action: 'dados_pedidos',
        message: 'Marcado: dados pedidos.'
    },
    '#dados_recebidos#': {
        action: 'dados_recebidos',
        message: 'Marcado: dados recebidos.'
    },
    '#audio_enviado#': {
        action: 'audio_enviado',
        message: 'Marcado: audio enviado.'
    },
    '#prova_enviada#': {
        action: 'prova_enviada',
        message: 'Marcado: prova enviada.'
    },
    '#preco_enviado#': {
        action: 'preco_enviado',
        message: 'Marcado: preco enviado.'
    },
    '#aguardando_cliente#': {
        action: 'aguardando_cliente',
        message: 'Marcado: aguardando cliente.'
    },
    '#enviado_dropi#': {
        action: 'enviado_dropi',
        message: 'Marcado: enviado Dropi.'
    },
    '#guia_enviada#': {
        action: 'guia_enviada',
        message: 'Marcado: guia enviada.'
    },
    '#resolvido#': {
        action: 'resolvido',
        message: 'Marcado: resolvido.'
    },
    '#revisar#': {
        action: 'revisar',
        message: 'Marcado: revisar.'
    }
};

const normalizeManualAction = (value = '') => String(value || '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_]+/g, '_');

const normalizeOperatorCommand = (value = '') => String(value || '')
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\s+/g, '_');

const isManualCloseCommand = (value = '') => MANUAL_CLOSE_COMMANDS.has(normalizeOperatorCommand(value));
const isManualAttendingCommand = (value = '') => MANUAL_ATTENDING_COMMANDS.has(normalizeOperatorCommand(value));

const normalizeWarmupCommand = (value = '') => String(value || '')
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\s+/g, '');

const panelCommandCandidates = (value = '') => {
    const normalized = normalizeWarmupCommand(value);
    if (!normalized) return [];
    const withoutTrailingHash = normalized.replace(/#+$/, '');
    const plain = normalized.replace(/^[/#]+/, '').replace(/#+$/, '');
    return [...new Set([
        normalized,
        withoutTrailingHash,
        plain ? `#${plain}` : '',
        plain ? `#${plain}#` : '',
        plain ? `/${plain}` : ''
    ].filter(Boolean))];
};

const panelCommandConfig = (commands, value = '') => {
    for (const candidate of panelCommandCandidates(value)) {
        if (commands[candidate]) return commands[candidate];
    }
    return null;
};

const warmupPanelCommandConfig = (value = '') => {
    return panelCommandConfig(WARMUP_PANEL_COMMANDS, value);
};

const warmupPanelCommandFromText = (value = '') => {
    const normalized = normalizeWarmupCommand(value);
    if (!normalized) return '';
    if (warmupPanelCommandConfig(normalized)) return normalized;
    const commands = Object.keys(WARMUP_PANEL_COMMANDS)
        .sort((left, right) => right.replace(/[#/]/g, '').length - left.replace(/[#/]/g, '').length);
    for (const command of commands) {
        if (normalized.includes(command)) return command;
        const plain = command.replace(/[#/]/g, '');
        if (plain && normalized.includes(plain)) return command;
    }
    return '';
};

const panelActionCommandConfig = (value = '') => {
    return panelCommandConfig(PANEL_ACTION_COMMANDS, value);
};

const LONG_MANUAL_HOLD_DAYS = 3650;
const longManualHoldUntil = () => new Date(Date.now() + LONG_MANUAL_HOLD_DAYS * 24 * 60 * 60 * 1000);
const longManualHoldDetail = () => `pausa por ${LONG_MANUAL_HOLD_DAYS} dias`;

const registerPanelAction = async ({
    state,
    action,
    label,
    by = '',
    detail = '',
    chatId = '',
    phone = '',
    before,
    after,
    entity = 'contact_state'
} = {}) => {
    if (!state) return null;
    const normalizedAction = normalizeManualAction(action || 'acao_manual');
    const hasTransition = before !== undefined || after !== undefined;
    const transition = hasTransition ? panelAuditTransition({
        entity,
        entityId: state._id?.toString?.() || state.chatId || state.phoneDigits || phone,
        action: normalizedAction,
        before: before ?? null,
        after: after ?? null
    }) : null;
    if (transition && !transition.changed) return null;
    const finalLabel = label || MANUAL_ACTION_TAGS[normalizedAction] || normalizedAction.replace(/_/g, ' ');
    const at = new Date();
    const operator = by || 'painel';
    const entry = {
        action: normalizedAction,
        label: finalLabel,
        at,
        by: operator,
        detail: String(detail || '').trim()
    };
    const tags = Array.isArray(state.tags) ? state.tags : [];
    state.tags = [...new Set([...tags, `manual:${normalizedAction}`])];
    state.metadata = {
        ...(state.metadata || {}),
        lastManualAction: entry,
        manualActions: [
            ...(((state.metadata || {}).manualActions || []).slice(-49)),
            entry
        ]
    };
    const resolvedChatId = state.chatId || chatId || (digitsOnly(phone || state.phoneDigits) ? `${digitsOnly(phone || state.phoneDigits)}@c.us` : '');
    if (resolvedChatId) {
        await Message.create({
            _id: transition?.messageId || `panel_action_${Date.now()}_${crypto.randomBytes(4).toString('hex')}`,
            chatId: resolvedChatId,
            peerPhone: state.phoneDigits || digitsOnly(phone),
            from: 'system',
            to: resolvedChatId,
            body: `[PAINEL] ${finalLabel}${entry.detail ? ` - ${entry.detail}` : ''}`,
            type: 'system',
            isFromMe: true,
            isBot: false,
            timestamp: Math.floor(at.getTime() / 1000),
            ...(transition ? {
                provider: 'panel_audit',
                providerMessageId: transition.transitionHash,
                providerPayload: {
                    entity,
                    action: normalizedAction,
                    beforeHash: transition.beforeHash,
                    afterHash: transition.afterHash,
                    transitionHash: transition.transitionHash
                }
            } : {})
        }).catch((error) => {
            if (error.code !== 11000) console.warn('[PAINEL] falha ao registrar acao:', error.message);
        });
    }
    return entry;
};

const findOrCreateContactStateForPanel = async ({ chatId = '', phone = '', country = 'EC' } = {}) => {
    const digits = digitsOnly(phone);
    const effectiveCountry = inferPanelCountryFromPhone(digits, country);
    const stateOr = [];
    if (chatId) stateOr.push({ chatId });
    if (digits) {
        stateOr.push({ phoneDigits: digits });
        stateOr.push({ phoneDigits: { $regex: `${digits}$` } });
        if (digits.length >= 9) stateOr.push({ phoneDigits: { $regex: `${digits.slice(-9)}$` } });
    }
    const existing = stateOr.length
        ? await ContactState.findOne({ $or: stateOr }).sort({ updatedAt: -1 })
        : null;
    if (existing) return existing;
    return new ContactState({
        chatId: chatId || (digits ? `${digits}@c.us` : `manual_${Date.now()}`),
        phoneDigits: digits,
        countryCode: effectiveCountry
    });
};

const getPanelSessionScope = (requestedSessionId = '') => {
    const requested = String(requestedSessionId || '').trim();
    const statuses = getAllStatuses();
    const connected = statuses.filter((status) => status?.isReady || status?.status === 'connected');
    const configured = [
        requested,
        process.env.WHATSAPP_DEFAULT_SESSION_ID,
        ...(String(process.env.WHATSAPP_SESSION_IDS || '').split(','))
    ].map((item) => String(item || '').trim()).filter(Boolean);
    const sessionIds = [...new Set([
        ...configured,
        ...connected.map((status) => status.sessionId).filter(Boolean),
        ...connected.map((status) => status.ownPhoneDigits).filter(Boolean)
    ])];
    return { statuses, sessionIds };
};

const isValidPanelChatId = (chatId = '') => {
    const value = String(chatId || '');
    return Boolean(value && value !== 'status@broadcast' && !value.includes('@g.us'));
};

const isLikelyWhatsAppGroupIdentifier = (value = '') => {
    const raw = String(value || '').trim();
    const numeric = digitsOnly(raw);
    return raw.includes('@g.us') || /^120363\d{6,}$/.test(numeric);
};

const realPhoneFromState = (state = {}) => {
    const sender = digitsOnly(state.metadata?.lastSenderPn);
    if (sender.length >= 9) return sender;
    const phone = digitsOnly(state.phoneDigits);
    const chatDigits = digitsOnly(state.chatId);
    if (phone.length >= 9 && !(String(state.chatId || '').endsWith('@lid') && phone === chatDigits)) return phone;
    if (chatDigits.length >= 9 && !String(state.chatId || '').endsWith('@lid')) return chatDigits;
    const draftPhone = digitsOnly(state.metadata?.customerDraft?.phone);
    if (draftPhone.length >= 9) return draftPhone;
    return '';
};

const dateValueMs = (value) => {
    const time = value ? new Date(value).getTime() : 0;
    return Number.isFinite(time) ? time : 0;
};

const latestDateValue = (...values) => {
    const latest = values
        .map((value) => {
            const ms = dateValueMs(value);
            return ms ? new Date(ms) : null;
        })
        .filter(Boolean)
        .sort((a, b) => b.getTime() - a.getTime())[0];
    return latest || null;
};

const earliestDateValue = (...values) => {
    const earliest = values
        .map((value) => {
            const ms = dateValueMs(value);
            return ms ? new Date(ms) : null;
        })
        .filter(Boolean)
        .sort((a, b) => a.getTime() - b.getTime())[0];
    return earliest || null;
};

const stableContactEntryAt = (state = {}) => (
    state.firstInboundAt
    || state.metadata?.customerDraft?.entryAt
    || state.metadata?.customerDraft?.createdAt
    || state.createdAt
    || state.metadata?.firstSeenAt
    || state.updatedAt
    || null
);

const stableOrderEntryAt = (order = {}) => (
    order
        ? (order.entryAt || order.createdAt || order.draftCreatedAt || null)
        : null
);

const PANEL_TERMINAL_SHIPMENT_STATUSES = new Set([
    'ENTREGADO',
    'DEVUELTO',
    'CANCELADO',
    'CANCELADO_SERVIENTREGA',
    'CANCELADO SERVIENTREGA'
]);

const isPanelActiveShipment = (shipment = {}) => {
    const status = String(shipment.logistics?.status || '').trim().toUpperCase();
    if (!status || PANEL_TERMINAL_SHIPMENT_STATUSES.has(status)) return false;
    return Boolean(
        shipment.logistics?.trackingNumber
        || shipment.logistics?.invoiceUrl
        || shipment.logistics?.invoicePath
        || shipment.logistics?.guidePrintUrl
    );
};

const stableChatEntryMs = (chat = {}) => {
    const entryMs = dateValueMs(chat.entryAt);
    const messageMs = Number(chat.lastMessage?.timestamp || 0) * 1000;
    return Math.max(entryMs || 0, Number.isFinite(messageMs) ? messageMs : 0);
};

const CONNECTION_OPERATOR_SLOTS = [];

const connectionOperatorSlots = () => {
    const configured = String(process.env.WHATSAPP_CONNECTION_OPERATORS || '').trim();
    if (!configured) return CONNECTION_OPERATOR_SLOTS;
    const parsed = configured.split(/[;\n]+/)
        .map((item) => {
            const [sessionId, code, ...nameParts] = item.split(':').map((part) => part.trim());
            const digits = digitsOnly(sessionId);
            const name = nameParts.join(':').trim();
            return digits && name ? { sessionId: digits, code: code || digits.slice(-4), name } : null;
        })
        .filter(Boolean);
    return parsed.length ? parsed : CONNECTION_OPERATOR_SLOTS;
};

const sessionMatches = (left = '', right = '') => {
    const a = digitsOnly(left);
    const b = digitsOnly(right);
    if (!a || !b) return false;
    return a === b || a.endsWith(b) || b.endsWith(a);
};

const connectionStageLabel = (contact = {}) => {
    const draft = contact.metadata?.customerDraft || {};
    const tags = Array.isArray(contact.tags) ? contact.tags : [];
    const raw = String(draft.status || contact.metadata?.funnelStage || contact.metadata?.lastFunnelStage || '').trim().toLowerCase();
    if (/delivered|entregue|retirada/.test(raw) || tags.some((tag) => /guia|dropi|enviado/i.test(String(tag)))) return 'GUIA';
    if (/confirmed|confirmado|processing|pedido/.test(raw)) return 'CONFIRMADO';
    if (/dados|address|agency|customer_name|delivery/.test(raw)) return 'DADOS';
    if (/offer|oferta|price|preco|precio/.test(raw)) return 'OFERTA';
    if (/proof|prova/.test(raw)) return 'PROVA';
    if (/qualifica/.test(raw)) return 'QUALIFICACAO';
    if (contact.human?.mode === 'manual') return 'HUMANO';
    return raw ? raw.replace(/[_-]+/g, ' ').toUpperCase().slice(0, 18) : 'NOVO';
};

const contactDisplayName = (contact = {}) => {
    const draft = contact.metadata?.customerDraft || {};
    return String(draft.name || contact.metadata?.notifyName || contact.phoneDigits || realPhoneFromState(contact) || 'Cliente').trim();
};

const contactActivityAt = (contact = {}, latestMessage = null) => {
    const values = [
        contact.lastInboundAt,
        contact.lastOutboundAt,
        latestMessage?.createdAt,
        latestMessage?.timestamp ? new Date(Number(latestMessage.timestamp) * 1000) : null,
        contact.createdAt
    ].filter(Boolean).map((value) => new Date(value)).filter((date) => !Number.isNaN(date.getTime()));
    return values.sort((a, b) => b.getTime() - a.getTime())[0] || null;
};

const contactIsWaiting = (contact = {}) => {
    const inbound = contact.lastInboundAt ? new Date(contact.lastInboundAt) : null;
    const outbound = contact.lastOutboundAt ? new Date(contact.lastOutboundAt) : null;
    if (!inbound || Number.isNaN(inbound.getTime())) return false;
    if (!outbound || Number.isNaN(outbound.getTime())) return true;
    return inbound.getTime() > outbound.getTime();
};

const buildConnectionWorkload = async ({ country = 'EC' } = {}) => {
    const slots = connectionOperatorSlots();
    const now = new Date();
    const startOfDay = new Date(now);
    startOfDay.setHours(0, 0, 0, 0);
    const waitingMs = Number.parseInt(process.env.CONNECTION_WAITING_MINUTES || '8', 10) * 60 * 1000;
    const staleMs = Number.parseInt(process.env.CONNECTION_STALE_MINUTES || '30', 10) * 60 * 1000;

    const dayMessages = await Message.find(withVisiblePanelMessages({
        createdAt: { $gte: startOfDay },
        chatId: { $exists: true, $nin: ['', 'status@broadcast'], $not: /@g\.us$/ }
    }), {
        chatId: 1,
        peerPhone: 1,
        sessionId: 1,
        ownerPhoneDigits: 1,
        isFromMe: 1,
        body: 1,
        timestamp: 1,
        createdAt: 1,
        notifyName: 1
    }).sort({ createdAt: -1 }).limit(1500).lean().catch(() => []);

    const latestMessageByTail = new Map();
    for (const message of dayMessages) {
        const tail = digitsOnly(message.peerPhone || message.chatId).slice(-9);
        if (!tail || latestMessageByTail.has(tail)) continue;
        latestMessageByTail.set(tail, message);
    }

    const contacts = await ContactState.find({
        $and: [
            { chatId: { $exists: true, $nin: ['', 'status@broadcast'], $not: /@g\.us$/ } },
            { countryCode: normalizePanelCountry(country || 'EC') },
            {
                $or: [
                    { createdAt: { $gte: startOfDay } },
                    { firstInboundAt: { $gte: startOfDay } },
                    { lastInboundAt: { $gte: startOfDay } },
                    { lastOutboundAt: { $gte: startOfDay } }
                ]
            }
        ]
    }, {
        chatId: 1,
        phoneDigits: 1,
        countryCode: 1,
        human: 1,
        tags: 1,
        metadata: 1,
        firstInboundAt: 1,
        lastInboundAt: 1,
        lastOutboundAt: 1,
        createdAt: 1,
        updatedAt: 1
    }).sort({ updatedAt: -1 }).limit(800).lean().catch(() => []);

    const bySession = new Map(slots.map((slot) => [slot.sessionId, {
        sessionId: slot.sessionId,
        attendant: slot.name,
        code: slot.code,
        activeCustomers: 0,
        newToday: 0,
        waitingResponse: 0,
        stale: 0,
        alert: 'idle',
        customers: []
    }]));

    const sessionForContact = (contact, latestMessage) => {
        const candidates = [
            contact.metadata?.senderWallet?.assignedSessionId,
            latestMessage?.ownerPhoneDigits,
            latestMessage?.sessionId,
            contact.metadata?.lastSessionId
        ].filter(Boolean);
        for (const candidate of candidates) {
            const slot = slots.find((item) => sessionMatches(candidate, item.sessionId));
            if (slot) return slot.sessionId;
        }
        return '';
    };

    for (const contact of contacts) {
        const phone = realPhoneFromState(contact);
        if (!phone || isOperationalOrTestPanelContact({ phone, country, state: contact })) continue;
        const tail = digitsOnly(phone).slice(-9);
        const latestMessage = latestMessageByTail.get(tail) || null;
        const sessionId = sessionForContact(contact, latestMessage);
        if (!sessionId || !bySession.has(sessionId)) continue;
        const bucket = bySession.get(sessionId);
        const activeAt = contactActivityAt(contact, latestMessage);
        const firstAt = contact.firstInboundAt || contact.createdAt ? new Date(contact.firstInboundAt || contact.createdAt) : null;
        const waiting = contactIsWaiting(contact);
        const waitingAge = waiting && contact.lastInboundAt ? now.getTime() - new Date(contact.lastInboundAt).getTime() : 0;
        const isStale = waiting && waitingAge >= staleMs;
        bucket.activeCustomers += 1;
        if (firstAt && !Number.isNaN(firstAt.getTime()) && firstAt >= startOfDay) bucket.newToday += 1;
        if (waiting && waitingAge >= waitingMs) bucket.waitingResponse += 1;
        if (isStale) bucket.stale += 1;
        bucket.customers.push({
            name: contactDisplayName(contact).slice(0, 42),
            phoneTail: tail.slice(-4),
            stage: connectionStageLabel(contact),
            lastInteractionAt: activeAt ? activeAt.toISOString() : '',
            status: isStale ? 'PARADO' : waiting ? 'AGUARDANDO' : 'ATIVO'
        });
    }

    return {
        generatedAt: now.toISOString(),
        country: normalizePanelCountry(country || 'EC'),
        sessions: [...bySession.values()].map((item) => {
            const alert = item.stale > 0
                ? 'stale'
                : item.waitingResponse > 0
                    ? 'waiting'
                    : item.newToday > 0
                        ? 'new'
                        : item.activeCustomers > 0
                            ? 'active'
                            : 'idle';
            return {
                ...item,
                alert,
                customers: item.customers
                    .sort((a, b) => new Date(b.lastInteractionAt || 0) - new Date(a.lastInteractionAt || 0))
                    .slice(0, 10)
            };
        })
    };
};

const phoneTailCandidates = (value = '') => {
    const digits = digitsOnly(value);
    return [...new Set([
        digits,
        digits.length >= 8 ? digits.slice(-8) : '',
        digits.length >= 9 ? digits.slice(-9) : '',
        digits.length >= 10 ? digits.slice(-10) : '',
        digits.length >= 11 ? digits.slice(-11) : ''
    ].filter((item) => item && item.length >= 7))];
};

const resolveMessageLookupForPhone = async (phone, { fastMode = true } = {}) => {
    const chatId = String(phone || '').includes('@') ? String(phone) : `${phone}@c.us`;
    const digits = digitsOnly(phone);
    const isLidChat = chatId.endsWith('@lid');
    const tails = phoneTailCandidates(digits);

    const stateQuery = fastMode && !String(phone || '').includes('@') && digits
        ? {
            $or: [
                { phoneDigits: digits },
                { chatId: `${digits}@c.us` },
                { chatId: `${digits}@s.whatsapp.net` }
            ]
        }
        : String(phone || '').includes('@')
        ? { chatId }
        : {
            $or: [
                ...(digits ? [{ phoneDigits: digits }, { chatId: { $regex: digits } }] : []),
                ...tails.map((tail) => ({ phoneDigits: { $regex: `${tail}$` } })),
                ...tails.map((tail) => ({ 'metadata.lastSenderPn': { $regex: tail } })),
                ...tails.map((tail) => ({ 'metadata.customerDraft.phone': { $regex: tail } }))
            ]
        };
    const states = await ContactState.find(stateQuery).sort({ updatedAt: -1 }).limit(20).lean().catch(() => []);
    const linkedChatIds = [...new Set([
        chatId,
        ...states.map((state) => state.chatId).filter(Boolean)
    ].filter(isValidPanelChatId))];

    const lastLinkedMessage = await Message.findOne(withVisiblePanelMessages({
        $or: linkedChatIds.flatMap((id) => ([{ chatId: id }, { from: id }, { to: id }])),
        peerPhone: { $exists: true, $ne: '' }
    })).sort({ timestamp: -1 }).lean().catch(() => null);
    const state = states[0] || null;
    const realDigits = isLidChat
        ? (state?.phoneDigits || lastLinkedMessage?.peerPhone || '')
        : digits;

    const realPhones = [...new Set([
        realDigits,
        digits,
        ...states.map(realPhoneFromState),
        ...states.map((item) => digitsOnly(item.metadata?.customerDraft?.phone)),
        digitsOnly(lastLinkedMessage?.peerPhone)
    ].filter((item) => item && item.length >= 8))];

    const or = linkedChatIds.flatMap((id) => ([
        { chatId: id },
        { from: id },
        { to: id }
    ]));
    realPhones.forEach((item) => or.push({ peerPhone: item }));
    if (!fastMode) {
        phoneTailCandidates(realPhones[0] || digits).forEach((tail) => {
            or.push({ peerPhone: { $regex: `${tail}$` } });
        });
    }

    return { or, states, linkedChatIds, realPhones };
};

const normalizeBotDuplicateKey = (message = {}) => {
    const body = String(message.body || '')
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .toLowerCase()
        .replace(/\s+/g, ' ')
        .trim();
    const mediaUrl = String(message.mediaUrl || '').trim();
    if (!body && !mediaUrl) return '';
    return [
        String(message.type || 'chat').toLowerCase(),
        body,
        mediaUrl
    ].join('|');
};

const isBotMessageForDeduplication = (message = {}) => (
    message.isBot === true
    || String(message.from || '') === 'bot'
);

const duplicateBotMessageIds = (messages = [], { windowMinutes = 1440 } = {}) => {
    const windowMs = Math.max(1, Number(windowMinutes) || 1440) * 60 * 1000;
    const seen = new Map();
    const duplicates = [];
    for (const message of messages) {
        if (!isBotMessageForDeduplication(message)) continue;
        const key = normalizeBotDuplicateKey(message);
        if (!key) continue;
        const at = message.timestamp
            ? Number(message.timestamp) * 1000
            : new Date(message.createdAt || message.updatedAt || Date.now()).getTime();
        const previous = seen.get(key);
        if (previous && Math.abs(at - previous.at) <= windowMs) {
            duplicates.push({
                _id: message._id,
                body: message.body || '',
                type: message.type || 'chat',
                timestamp: message.timestamp || null,
                keptId: previous._id
            });
            continue;
        }
        seen.set(key, { _id: message._id, at });
    }
    return duplicates;
};

const canDeletePanelMessage = (message = {}) => (
    message.isFromMe === true
    || message.isBot === true
    || ['bot', 'system'].includes(String(message.from || '').toLowerCase())
);

const quotedBodyFromRecord = (message = null) => String(message?.body || message?.type || '').slice(0, 4000) || 'Mensagem';

const buildQuotedMessageFromRecord = (message = null) => {
    if (!message?._id || !message?.chatId) return null;
    const body = quotedBodyFromRecord(message);
    return {
        key: {
            remoteJid: message.chatId,
            id: message._id,
            fromMe: Boolean(message.isFromMe)
        },
        message: {
            conversation: body
        }
    };
};

const isLocalRequest = (req) => {
    const host = String(req.hostname || req.headers.host || '').split(':')[0];
    const ip = String(req.ip || req.socket?.remoteAddress || '');
    return ['localhost', '127.0.0.1', '::1'].includes(host)
        || ip === '127.0.0.1'
        || ip === '::1'
        || ip === '::ffff:127.0.0.1';
};

const cleanText = (value) => String(value || '').trim();

const requestIp = (req) => cleanText(
    req.get?.('cf-connecting-ip')
    || req.get?.('x-real-ip')
    || String(req.headers?.['x-forwarded-for'] || '').split(',')[0]
    || req.ip
    || req.socket?.remoteAddress
);

const shortHash = (value = '') => crypto.createHash('sha256')
    .update(String(value || ''))
    .digest('hex')
    .slice(0, 24);

const vslVisitorKey = ({ country = 'EC', body = {}, req }) => {
    const normalizedCountry = normalizePanelCountry(country);
    const ipHash = shortHash(requestIp(req));
    const userAgent = cleanText(body.client_user_agent || body.clientUserAgent || req.get?.('user-agent'));
    const visitorId = cleanText(body.external_id || body.externalId || body.visitorId || body.visitor_id);
    const sessionId = cleanText(body.sessionId || body.session_id);
    const v148SalesContext = Number(body.measurement_version) === 148 && body.rendered_branch === 'SALES' && visitorId && sessionId;
    const base = (v148SalesContext ? `${visitorId}:${sessionId}` : '') || visitorId || sessionId || `${ipHash}:${shortHash(userAgent)}`;
    if (body.testEntry && body.forceNewLead) {
        return `${normalizedCountry}:test:${Date.now()}:${shortHash(base || Math.random())}`;
    }
    return `${normalizedCountry}:${shortHash(base || `${Date.now()}:${Math.random()}`)}`;
};

const compactTrackingValues = (values = {}) => Object.fromEntries(
    Object.entries(values).filter(([, value]) => (
        value !== undefined
        && value !== null
        && (typeof value !== 'string' || value.trim() !== '')
    ))
);

const vslPageViewEventId = ({ visitorKey, body = {} }) => cleanText(
    body.pageViewEventId
    || body.page_view_event_id
    || body.event_id_page_view
    || `PageView:${visitorKey}`
).slice(0, 220);

const vslViewContentEventId = ({ visitorKey, body = {} }) => cleanText(
    body.viewContentEventId
    || body.view_content_event_id
    || body.event_id_view_content
    || `ViewContent:${visitorKey}`
).slice(0, 220);

const vslInitiateCheckoutEventId = ({ visitorKey, body = {} }) => cleanText(
    body.initiateCheckoutEventId
    || body.initiate_checkout_event_id
    || body.event_id_initiate_checkout
    || `InitiateCheckout:${visitorKey}`
).slice(0, 220);

const vslLeadEventId = ({ visitorKey = '', body = {} }) => cleanText(
    body.leadEventId
    || body.lead_event_id
    || body.eventId
    || body.event_id
    || `Lead:${visitorKey}`
).slice(0, 220);

const metaEventResponseSnapshot = (result = {}, fallbackEventId = '') => ({
    ok: Boolean(result.ok),
    status: result.status || null,
    data: result.data || null,
    error: result.error || null,
    eventId: result.eventId || fallbackEventId || ''
});

const EC_PRODUCT_KEYS = {
    nitrix: 'nitrix_ec',
    vitPower: 'vit_power_ec',
    texUltra: 'tex_ultra_ec',
    turkesterone: 'turkesterone_ec'
};

const EC_PRODUCT_NAMES = {
    nitrix_ec: 'Nitrix Oxide Ecuador',
    vit_power_ec: 'Vit Power Ecuador',
    tex_ultra_ec: 'Tex Ultra Ecuador',
    turkesterone_ec: 'Turkesterone Ecuador'
};

const panelHumanAgentId = (state = {}) => {
    const assigned = String(state?.human?.assignedTo || state?.assignedAgent || '').trim();
    return Object.values(EC_PRODUCT_KEYS).includes(assigned) ? null : (assigned || null);
};

const sourceUrlPathname = (value = '') => {
    const normalized = String(value || '').trim();
    if (!normalized) return '';
    try {
        if (normalized.startsWith('/')) return new URL(normalized, 'https://vsl.invalid').pathname || '';
        if (!/^[a-z][a-z0-9+.-]*:\/\//i.test(normalized) && /^[^/\s]+\.[^/\s]+\//.test(normalized)) {
            return new URL(`https://${normalized}`).pathname || '';
        }
        return new URL(normalized).pathname || '';
    } catch {
        return '';
    }
};

const isExactVslRoute = (value = '', route = '') => {
    const pathname = String(value || '').trim().toLowerCase().split(/[?#]/, 1)[0].replace(/\/+$/, '') || '/';
    const expected = String(route || '').trim().toLowerCase().replace(/\/+$/, '');
    return Boolean(expected) && (pathname === expected || pathname.startsWith(`${expected}/`));
};

export const publicEcVslProductFromBody = (body = {}) => {
    const page = cleanText(body.page).toLowerCase();
    const bodyPath = cleanText(body.path);
    const sourceUrl = cleanText(body.event_source_url || body.eventSourceUrl || body.sourceUrl);
    const sourcePath = sourceUrlPathname(sourceUrl);
    const rawProductKey = cleanText(body.productKey || body.product_key || body.product || body.offerKey || body.offer_key)
        .toLowerCase()
        .replace(/[^a-z0-9_/-]/g, '');

    const turkesteroneSignal = rawProductKey === EC_PRODUCT_KEYS.turkesterone
        || rawProductKey.includes('turkesterone')
        || rawProductKey.includes('turkesterona')
        || page.includes('turkesterone')
        || page.includes('turkesterona')
        || isExactVslRoute(bodyPath, '/turkesterona-ec')
        || isExactVslRoute(sourcePath, '/turkesterona-ec');
    if (turkesteroneSignal) {
        return {
            productKey: EC_PRODUCT_KEYS.turkesterone,
            productName: EC_PRODUCT_NAMES.turkesterone_ec,
            agentKey: EC_PRODUCT_KEYS.turkesterone,
            tag: 'TURKESTERONE_EC',
            source: 'ec_turkesterone_vsl'
        };
    }

    const protocoloGSignal = page.includes('protocolo-g')
        || bodyPath === '/protocolo-g'
        || bodyPath.startsWith('/protocolo-g/')
        || sourcePath === '/protocolo-g'
        || sourcePath.startsWith('/protocolo-g/');
    if (protocoloGSignal) {
        return {
            productKey: EC_PRODUCT_KEYS.texUltra,
            productName: EC_PRODUCT_NAMES.tex_ultra_ec,
            agentKey: EC_PRODUCT_KEYS.texUltra,
            tag: 'TEX_ULTRA_EC',
            source: 'ec_protocolo_g_tex_ultra_vsl'
        };
    }

    const texUltraNRoute = isExactVslRoute(bodyPath, '/n') || isExactVslRoute(sourcePath, '/n');
    const texUltraSignal = rawProductKey === EC_PRODUCT_KEYS.texUltra
        || rawProductKey.includes('texultra')
        || rawProductKey.includes('tex_ultra')
        || page.includes('tex_ultra')
        || page.includes('texultra');
    if (texUltraNRoute || texUltraSignal) {
        return {
            productKey: EC_PRODUCT_KEYS.texUltra,
            productName: EC_PRODUCT_NAMES.tex_ultra_ec,
            agentKey: EC_PRODUCT_KEYS.texUltra,
            tag: 'TEX_ULTRA_EC',
            source: 'ec_tex_ultra_vsl'
        };
    }

    const nitrixSignal = rawProductKey.includes('nitrix')
        || rawProductKey === 'nx_ec'
        || rawProductKey === EC_PRODUCT_KEYS.nitrix
        || page.includes('nx_')
        || page.includes('nitrix');
    if (nitrixSignal) {
        return {
            productKey: EC_PRODUCT_KEYS.nitrix,
            productName: EC_PRODUCT_NAMES.nitrix_ec,
            agentKey: EC_PRODUCT_KEYS.nitrix,
            tag: 'NITRIX_EC',
            source: 'ec_nitrix_vsl'
        };
    }

    const vitPowerSignal = rawProductKey === EC_PRODUCT_KEYS.vitPower
        || rawProductKey.includes('vitpower')
        || rawProductKey.includes('vit_power')
        || bodyPath.startsWith('/m')
        || sourcePath.startsWith('/m');
    if (vitPowerSignal) {
        return {
            productKey: EC_PRODUCT_KEYS.vitPower,
            productName: EC_PRODUCT_NAMES.vit_power_ec,
            agentKey: EC_PRODUCT_KEYS.vitPower,
            tag: 'VIT_POWER_EC',
            source: 'ec_vit_power_vsl'
        };
    }

    return {
        productKey: '',
        productName: '',
        agentKey: '',
        tag: 'PRODUCT_REVIEW_REQUIRED',
        source: 'unknown_vsl_product_requires_review'
    };
};

const vslCustomerPhoneFromBody = (body = {}, country = 'EC') => {
    const overridePhone = publicVslTestPhoneOverrideDigits(body);
    if (overridePhone) return overridePhone;
    const raw = cleanText(
        body.customerPhone
        || body.customer_phone
        || body.phone
        || body.phoneDigits
        || body.phone_digits
    );
    const normalized = normalizeClientPhoneDigits(raw, country);
    return isAllowedPanelPhoneForCountry(normalized, country) ? normalized : '';
};

const vslCanaryV75AcceptedPayload = (body = {}, country = 'EC', surface = 'vsl_inbound') => {
    const decision = evaluateCanaryV75Recipient(vslCustomerPhoneFromBody(body, country), { surface });
    return decision.allowed
        ? null
        : {
            ok: true,
            accepted: true,
            skipped: true,
            reason: decision.reason,
            canary: 'V75'
        };
};

const upsertVslPanelPreviewMessage = async ({ state, phoneDigits = '', body = '', now = new Date(), visit = null } = {}) => {
    const chatId = state?.chatId || (phoneDigits ? `${phoneDigits}@c.us` : '');
    const messageBody = cleanText(body || 'Entrada pela VSL do Equador').slice(0, 1200);
    if (!chatId || !phoneDigits || !messageBody) return { ok: false, skipped: true, reason: 'missing_chat_phone_or_message' };
    const messageId = `vsl_entry_${visit?._id?.toString?.() || shortHash(chatId)}_${shortHash(messageBody).slice(0, 10)}`;
    await Message.updateOne(
        { _id: messageId },
        {
            $setOnInsert: {
                _id: messageId,
                chatId,
                peerPhone: phoneDigits,
                from: chatId,
                to: 'vsl_ec',
                body: messageBody,
                type: 'chat',
                hasMedia: false,
                timestamp: Math.floor(now.getTime() / 1000),
                sessionId: 'vsl_ec',
                ownerPhoneDigits: '',
                isFromMe: false,
                isBot: false,
                notifyName: state?.metadata?.customerDraft?.name || 'Entrada VSL',
                deliveryStatus: 'received',
                provider: 'vsl_entry',
                providerStatus: 'received',
                providerPayload: {
                    vslVisitId: visit?._id?.toString?.() || '',
                    source: 'public_vsl_click'
                }
            }
        },
        { upsert: true }
    ).catch((error) => {
        if (error.code !== 11000) console.warn('[VSL-PANEL] falha ao registrar preview:', error.message);
    });
    return { ok: true, messageId };
};

const registerVslClickInPanel = async ({ visit, body = {}, country = 'EC', assignedSeller = '', clicked = false } = {}) => {
    if (!clicked) return { ok: false, skipped: true, reason: 'not_clicked' };

    const effectiveCountry = normalizePanelCountry(country || 'EC');
    const phoneDigits = vslCustomerPhoneFromBody(body, effectiveCountry);
    if (!phoneDigits) return { ok: false, skipped: true, reason: 'customer_phone_missing_or_invalid' };
    const canaryDecision = evaluateCanaryV75Recipient(phoneDigits, { surface: 'vsl_panel_registration' });
    if (!canaryDecision.allowed) {
        return { ok: false, skipped: true, reason: canaryDecision.reason };
    }

    const now = new Date();
    const product = publicEcVslProductFromBody(body);
    const customerName = cleanText(body.customerName || body.customer_name || body.name).slice(0, 180);
    const entryMessage = cleanText(body.message || body.entryMessage || body.funnel_entry_message).slice(0, 700);
    const vslTestId = cleanText(body.vslTestId || body.vsl_test_id).slice(0, 120);
    const vslVariant = cleanText(body.vslVariant || body.vsl_variant).toLowerCase().slice(0, 40);
    const vslEntryMessage = cleanText(body.vslEntryMessage || body.vsl_entry_message).slice(0, 700);
    const visitorId = cleanText(body.external_id || body.externalId || body.visitorId || body.visitor_id);
    const sessionId = cleanText(body.sessionId || body.session_id);
    const sanitizedAttribution = sanitizeProtocoloGAttribution(body);
    const incomingTracking = hasProtocoloGContractSignal(body)
        ? protocoloGStructuredTracking(body)
        : compactTrackingValues({
            utm_source: sanitizedAttribution.utm_source,
            utm_medium: sanitizedAttribution.utm_medium,
            utm_campaign: sanitizedAttribution.utm_campaign,
            utm_content: sanitizedAttribution.utm_content,
            utm_term: sanitizedAttribution.utm_term,
            fbclid: sanitizedAttribution.fbclid,
            fbc: sanitizedAttribution.fbc,
            fbp: sanitizedAttribution.fbp,
            external_id: sanitizedAttribution.external_id || sanitizedAttribution.visitorId,
            campaign_id: sanitizedAttribution.campaign_id,
            adset_id: sanitizedAttribution.adset_id,
            ad_id: sanitizedAttribution.ad_id,
            placement: sanitizedAttribution.placement,
            funnel: cleanText(body.funnel),
            country: effectiveCountry,
            productKey: product.productKey,
            productName: product.productName,
            sourceUrl: cleanText(body.event_source_url || body.eventSourceUrl || body.sourceUrl),
            userAgent: cleanText(body.client_user_agent || body.clientUserAgent)
        });
    const sellerDigits = digitsOnly(assignedSeller);
    const state = await findOrCreateContactStateForPanel({ phone: phoneDigits, country: effectiveCountry });
    const existingDraft = state.metadata?.customerDraft || {};
    const existingHuman = state.human || {};
    const existingManualActor = String(existingHuman.lastManualBy || '').trim();
    const knownVslProduct = Boolean(product.productKey);
    const isNitrixVsl = effectiveCountry === 'EC' && product.agentKey === EC_PRODUCT_KEYS.nitrix;
    const isTexUltraVsl = effectiveCountry === 'EC' && product.agentKey === EC_PRODUCT_KEYS.texUltra;
    const productAssignment = vslProductAssignmentPolicy({
        state,
        incomingProductKey: product.productKey
    });
    const existingNitrixFlow = state.metadata?.perAgentMemory?.nitrix_ec?.fastState || null;
    const hasRunningNitrixFlow = isNitrixVsl && ['running', 'waiting_bottle_confirmation'].includes(existingNitrixFlow?.status);
    // O clique da VSL e' apenas um registro no painel: para Nitrix ele nao
    // pode transformar uma entrada nova em atendimento manual. Ao mesmo
    // tempo, um atendente real continua sendo soberano em cliques repetidos.
    const preserveNitrixHumanTakeover = isNitrixVsl
        && existingHuman.mode === 'manual'
        && existingManualActor
        && !['vsl_ec', 'nitrix_vsl_entry_auto', 'nitrix_vsl_entry_ready', 'nitrix_fast_state', 'nitrix_route_guard'].includes(existingManualActor);

    state.phoneDigits = phoneDigits;
    state.countryCode = effectiveCountry;
    if (knownVslProduct && !productAssignment.preserveOperatorSelection) {
        applyCurrentProductToState({
            state,
            productKey: product.productKey,
            productName: product.productName,
            source: product.source,
            at: now
        });
    }
    // O clique na VSL registra origem e painel; ele nao e' uma nova mensagem
    // WhatsApp. Depois que o Fast State iniciou, nao pode atualizar
    // lastInboundAt nem cancelar a cadencia como se o cliente tivesse escrito.
    if (!hasRunningNitrixFlow) {
        state.firstInboundAt = state.firstInboundAt || now;
        state.lastInboundAt = now;
        state.firstInboundText = state.firstInboundText || entryMessage || 'Entrada pela VSL do Equador';
        state.lastInboundText = entryMessage || state.lastInboundText || 'Entrada pela VSL do Equador';
    }
    if (isNitrixVsl && !preserveNitrixHumanTakeover) {
        state.human = {
            ...existingHuman,
            mode: 'auto',
            pausedUntil: null,
            assignedTo: existingHuman.assignedTo || '',
            assignedName: existingHuman.assignedName || 'Atendimento Nitrix EC',
            assignedAt: existingHuman.assignedAt || now,
            lastManualAt: existingHuman.lastManualAt || now,
            lastManualBy: 'nitrix_vsl_entry_ready',
            note: 'Entrada VSL Nitrix registrada no painel e liberada para o Fast State; atendimento humano pode assumir a qualquer momento.'
        };
    } else if (!isNitrixVsl && !productAssignment.preserveOperatorSelection) {
        state.human = {
            ...existingHuman,
            mode: 'manual',
            assignedTo: existingHuman.assignedTo || '',
            assignedName: existingHuman.assignedName || 'Atendimento EC',
            assignedAt: existingHuman.assignedAt || now,
            lastManualAt: now,
            lastManualBy: 'vsl_ec',
            note: existingHuman.note || 'Cliente entrou pela VSL EC e abriu WhatsApp. Atender pelo painel.'
        };
    }
    state.tags = [...new Set([
        ...(Array.isArray(state.tags) ? state.tags : []),
        'VSL_EC',
        product.tag,
        'WHATSAPP_CLICK',
        'AGUARDANDO_ATENDIMENTO',
        ...(isNitrixVsl && !preserveNitrixHumanTakeover ? ['NITRIX_FAST_STATE_READY'] : [])
    ])];
    if (!knownVslProduct) {
        state.conversationBucket = {
            ...(state.conversationBucket || {}),
            value: 'review',
            source: 'vsl_entry',
            confidence: 'high',
            reasons: ['unknown_vsl_product_requires_review'],
            classifiedAt: now
        };
    }
    const historicalVslAttribution = state.metadata?.vslProductKey ? {
        vslProductKey: state.metadata.vslProductKey,
        vslProductName: state.metadata.vslProductName || '',
        vslProductSource: state.metadata.vslProductSource || ''
    } : {
        vslProductKey: product.productKey,
        vslProductName: product.productName,
        vslProductSource: product.source
    };
    state.metadata = {
        ...(state.metadata || {}),
        vslEntryPanelLead: true,
        vslEntryPanelLeadAt: now.toISOString(),
        vslVisitId: visit?._id?.toString?.() || '',
        vslVisitorId: visitorId,
        vslSessionId: sessionId,
        vslPage: cleanText(body.page),
        vslPath: cleanText(body.path),
        vslTestId: vslTestId || state.metadata?.vslTestId || '',
        vslVariant: vslVariant || state.metadata?.vslVariant || '',
        vslFunnel: cleanText(body.funnel) || state.metadata?.vslFunnel || '',
        vslEntryMessage: vslEntryMessage || entryMessage || state.metadata?.vslEntryMessage || '',
        vslSourceUrl: cleanText(body.event_source_url || body.eventSourceUrl || body.sourceUrl),
        vslReferrer: cleanText(body.referrer),
        ...historicalVslAttribution,
        ...(customerName ? { submittedName: state.metadata?.submittedName || customerName } : {}),
        ...(isNitrixVsl && !preserveNitrixHumanTakeover ? {
            nitrixVslEntryReadyAt: now.toISOString(),
            nitrixVslEntryHumanHoldPreserved: false
        } : {}),
        ...(isNitrixVsl && preserveNitrixHumanTakeover ? {
            nitrixVslEntryHumanHoldPreserved: true
        } : {}),
        ...(knownVslProduct && !productAssignment.preserveOperatorSelection ? {
            productKey: product.productKey,
            productName: product.productName,
            productSource: product.source,
            productRouteLock: state.metadata?.productRouteLock?.active === true
                && state.metadata?.productRouteLock?.productKey === product.productKey
                ? state.metadata.productRouteLock
                : {
                    active: true,
                    productKey: product.productKey,
                    productName: product.productName,
                    lockedAt: now.toISOString(),
                    source: product.source,
                    reason: 'authoritative_vsl_product_attribution'
                }
        } : {
            productRouteLock: productAssignment.operatorLock
        }),
        assignedSeller: sellerDigits,
        lastSessionId: sellerDigits || state.metadata?.lastSessionId || '',
        customerDraft: {
            ...existingDraft,
            name: existingDraft.name || customerName || '',
            phone: `+${phoneDigits}`,
            country: effectiveCountry,
            status: existingDraft.status || 'novo',
            entryAt: existingDraft.entryAt || now.toISOString(),
            source: 'vsl_ec_mobile',
            ...(knownVslProduct && !productAssignment.preserveOperatorSelection ? {
                productKey: product.productKey,
                productName: product.productName,
                productMedia: product.productKey === EC_PRODUCT_KEYS.nitrix
                    ? '/media/sales/ec/nitrix_bottle.png'
                    : product.productKey === EC_PRODUCT_KEYS.vitPower
                        ? '/media/sales/ec/vit_power.jpeg'
                        : product.productKey === EC_PRODUCT_KEYS.turkesterone ? ECUADOR_PRODUCTS.turkesterone.media : '',
                priceCatalog: isTexUltraVsl || product.productKey === EC_PRODUCT_KEYS.turkesterone
                    ? 'promotional'
                    : (existingDraft.priceCatalog || '')
            } : {}),
            message: entryMessage || existingDraft.message || '',
            vslTestId: vslTestId || existingDraft.vslTestId || '',
            vslVariant: vslVariant || existingDraft.vslVariant || '',
            vslEntryMessage: vslEntryMessage || entryMessage || existingDraft.vslEntryMessage || '',
            assignedSeller: sellerDigits || existingDraft.assignedSeller || '',
            updatedAt: now.toISOString()
        },
        tracking: {
            ...(hasProtocoloGContractSignal(body) ? {} : (state.metadata?.tracking || {})),
            ...incomingTracking,
            vsl_test_id: vslTestId,
            vsl_variant: vslVariant
        }
    };
    applyInboundCustomerNameEvidence({
        state,
        submittedName: customerName,
        at: now,
        sourceMessageId: visit?._id?.toString?.() || ''
    });
    await state.save();
    await upsertVslPanelPreviewMessage({
        state,
        phoneDigits,
        body: entryMessage || vslEntryMessage || 'Entrada pela VSL do Equador',
        now,
        visit
    });
    const fastState = isNitrixVsl && !preserveNitrixHumanTakeover
        ? await startNitrixFastStateFromVslEntry({
            contactStateId: state._id?.toString?.() || '',
            sessionId: sessionId || sellerDigits || null
        })
        : { handled: false, reason: isNitrixVsl ? 'human_takeover_preserved' : 'not_nitrix' };
    return {
        ok: true,
        contactStateId: state._id?.toString?.() || '',
        productKey: product.productKey,
        productName: product.productName,
        fastState: {
            handled: Boolean(fastState.handled),
            started: Boolean(fastState.started),
            reason: fastState.reason || ''
        }
    };
};

const sendVslPageViewForVisit = async ({ visit, body, req, country, visitorKey }) => {
    if (!visit || visit.metaPageViewSentAt) {
        return { alreadySent: Boolean(visit?.metaPageViewSentAt), eventId: visit?.metaPageViewEventId || '' };
    }

    const tracking = visit.tracking || {};
    const eventId = vslPageViewEventId({ visitorKey, body });
    const result = await sendBrowserMetaEvent({
        country,
        eventName: 'PageView',
        event_id: eventId,
        event_source_url: visit.sourceUrl || body.event_source_url || body.eventSourceUrl || body.sourceUrl,
        client_user_agent: visit.userAgent || body.client_user_agent || body.clientUserAgent,
        fbc: tracking.fbc || body.fbc,
        fbp: tracking.fbp || body.fbp,
        external_id: tracking.external_id || visit.visitorId || body.external_id || body.externalId,
        meta_destination: body.meta_destination ?? body.metaDestination
    }, req);

    const metaUpdate = {
        metaPageViewEventId: result.eventId || eventId,
        metaPageViewResponse: result.response || metaEventResponseSnapshot(result, eventId)
    };
    if (result.ok) metaUpdate.metaPageViewSentAt = new Date();
    await VslVisit.updateOne({ visitorKey }, { $set: metaUpdate });
    return { ...result, eventId: result.eventId || eventId };
};

const sendVslViewContentForVisit = async ({ visit, body, req, country, visitorKey }) => {
    if (!visit || visit.metaViewContentSentAt) {
        return { alreadySent: Boolean(visit?.metaViewContentSentAt), eventId: visit?.metaViewContentEventId || '' };
    }

    const tracking = visit.tracking || {};
    const eventId = vslViewContentEventId({ visitorKey, body });
    const result = await sendBrowserMetaEvent({
        country,
        eventName: 'ViewContent',
        event_id: eventId,
        event_source_url: visit.sourceUrl || body.event_source_url || body.eventSourceUrl || body.sourceUrl,
        client_user_agent: visit.userAgent || body.client_user_agent || body.clientUserAgent,
        fbc: tracking.fbc || body.fbc,
        fbp: tracking.fbp || body.fbp,
        external_id: tracking.external_id || visit.visitorId || body.external_id || body.externalId,
        content_name: body.content_name || body.contentName || 'Vit Power Ecuador',
        content_ids: body.content_ids || body.contentIds || ['vit_power_ec'],
        content_type: body.content_type || body.contentType || 'product',
        meta_destination: body.meta_destination ?? body.metaDestination
    }, req);

    const metaUpdate = {
        metaViewContentEventId: result.eventId || eventId,
        metaViewContentResponse: result.response || metaEventResponseSnapshot(result, eventId)
    };
    if (result.ok) metaUpdate.metaViewContentSentAt = new Date();
    await VslVisit.updateOne({ visitorKey }, { $set: metaUpdate });
    return { ...result, eventId: result.eventId || eventId };
};

const sendVslInitiateCheckoutForVisit = async ({ visit, body, req, country, visitorKey }) => {
    if (!visit || visit.metaInitiateCheckoutSentAt) {
        return { alreadySent: Boolean(visit?.metaInitiateCheckoutSentAt), eventId: visit?.metaInitiateCheckoutEventId || '' };
    }

    const tracking = visit.tracking || {};
    const eventId = vslInitiateCheckoutEventId({ visitorKey, body });
    const now = new Date();
    const claimed = await VslVisit.findOneAndUpdate(
        {
            visitorKey,
            $and: [
                { $or: [
                    { metaInitiateCheckoutSentAt: { $exists: false } },
                    { metaInitiateCheckoutSentAt: null }
                ] },
                { $or: [
                    { metaInitiateCheckoutLockUntil: { $exists: false } },
                    { metaInitiateCheckoutLockUntil: { $lte: now } }
                ] }
            ]
        },
        { $set: {
            metaInitiateCheckoutOccurredAt: visit.metaInitiateCheckoutOccurredAt || now,
            metaInitiateCheckoutEventId: eventId,
            metaInitiateCheckoutLockUntil: new Date(now.getTime() + 60_000)
        } },
        { new: true }
    ).lean();
    if (!claimed) {
        const current = await VslVisit.findOne({ visitorKey }).lean().catch(() => null);
        return {
            alreadySent: Boolean(current?.metaInitiateCheckoutSentAt),
            locked: !current?.metaInitiateCheckoutSentAt,
            eventId: current?.metaInitiateCheckoutEventId || eventId
        };
    }
    const value = Number(body.value || body.product_value || body.total || 0);
    const result = await sendBrowserMetaEvent({
        country,
        eventName: 'InitiateCheckout',
        event_id: eventId,
        event_source_url: visit.sourceUrl || body.event_source_url || body.eventSourceUrl || body.sourceUrl,
        client_user_agent: visit.userAgent || body.client_user_agent || body.clientUserAgent,
        fbc: tracking.fbc || body.fbc,
        fbp: tracking.fbp || body.fbp,
        external_id: tracking.external_id || visit.visitorId || body.external_id || body.externalId,
        content_name: body.content_name || body.contentName || 'Vit Power Ecuador',
        content_ids: body.content_ids || body.contentIds || ['vit_power_ec'],
        content_type: body.content_type || body.contentType || 'product',
        value: Number.isFinite(value) && value > 0 ? value : undefined,
        currency: body.currency || 'USD',
        meta_destination: body.meta_destination ?? body.metaDestination
    }, req);

    const metaUpdate = {
        metaInitiateCheckoutEventId: result.eventId || eventId,
        metaInitiateCheckoutResponse: result.response || metaEventResponseSnapshot(result, eventId)
    };
    if (result.ok) metaUpdate.metaInitiateCheckoutSentAt = now;
    if (result.ok && Number(result?.response?.events_received || 0) > 0) {
        metaUpdate.metaInitiateCheckoutAcceptedAt = now;
    }
    await VslVisit.updateOne(
        { visitorKey, metaInitiateCheckoutEventId: eventId },
        { $set: metaUpdate, $unset: { metaInitiateCheckoutLockUntil: '' } }
    );
    return { ...result, eventId: result.eventId || eventId };
};

const sendVslLeadForVisit = async ({ visit, body, req, country, visitorKey }) => {
    if (!visit || visit.metaLeadSentAt) {
        return { alreadySent: Boolean(visit?.metaLeadSentAt), eventId: visit?.metaLeadEventId || '' };
    }

    const eventId = vslLeadEventId({ visitorKey, body });
    if (!eventId) return null;

    const tracking = visit.tracking || {};
    const result = await sendBrowserMetaEvent({
        country,
        eventName: 'Lead',
        event_id: eventId,
        event_source_url: visit.sourceUrl || body.event_source_url || body.eventSourceUrl || body.sourceUrl,
        client_user_agent: visit.userAgent || body.client_user_agent || body.clientUserAgent,
        fbc: tracking.fbc || body.fbc,
        fbp: tracking.fbp || body.fbp,
        external_id: tracking.external_id || visit.visitorId || body.external_id || body.externalId,
        content_name: body.content_name || body.contentName || publicEcVslProductFromBody(body).productName,
        content_ids: body.content_ids || body.contentIds || [publicEcVslProductFromBody(body).productKey],
        content_type: body.content_type || body.contentType || 'product',
        funnel_entry_message: visit.lastEntryMessage || body.message || body.funnel_entry_message,
        customer_name: visit.customerName || body.customerName || body.customer_name,
        meta_destination: body.meta_destination ?? body.metaDestination
    }, req);

    const metaUpdate = {
        metaLeadEventId: result.eventId || eventId,
        metaLeadResponse: result.response || metaEventResponseSnapshot(result, eventId)
    };
    if (result.ok) metaUpdate.metaLeadSentAt = new Date();
    await VslVisit.updateOne({ visitorKey }, { $set: metaUpdate });
    return { ...result, eventId: result.eventId || eventId };
};

const publicMediaUrlFromPath = (filePath = '') => {
    const value = String(filePath || '').trim();
    if (!value) return '';
    if (/^https?:\/\//i.test(value) || value.startsWith('/media/')) return value;
    const publicDir = path.join(process.cwd(), 'public');
    const resolved = path.resolve(value);
    if (!resolved.startsWith(publicDir)) return '';
    return `/${path.relative(publicDir, resolved).split(path.sep).join('/')}`;
};

const audioPreviewUrlFor = (mediaUrl = '') => {
    const value = String(mediaUrl || '');
    if (!value.toLowerCase().endsWith('.ogg')) return '';
    const mp3Path = path.join(process.cwd(), 'public', value.replace(/^\//, '').replace(/\.ogg$/i, '.mp3'));
    return fs.existsSync(mp3Path) ? value.replace(/\.ogg$/i, '.mp3') : '';
};

const mediaAttachment = ({ type, label, mediaUrl, previewUrl = '' }) => {
    if (!mediaUrl) return null;
    return {
        type,
        label: String(label || '').trim(),
        mediaUrl,
        mediaPreviewUrl: previewUrl || audioPreviewUrlFor(mediaUrl)
    };
};

const resolveMessageMediaAttachments = async (message = {}) => {
    const attachments = [];
    const push = (attachment) => {
        if (!attachment?.mediaUrl) return;
        if (attachments.some((item) => item.mediaUrl === attachment.mediaUrl)) return;
        attachments.push(attachment);
    };

    if (message.mediaUrl) {
        push(mediaAttachment({
            type: message.type || 'media',
            label: message.body || message.type || 'midia',
            mediaUrl: message.mediaUrl,
            previewUrl: message.mediaPreviewUrl || ''
        }));
    }

    const body = String(message.body || '');
    const explicitMediaMatches = [...body.matchAll(/\b(audio|áudio|image|imagem|video|vídeo)\s*:\s*(\/media\/[^\s]+)/gi)];
    for (const match of explicitMediaMatches) {
        const rawType = String(match[1] || '').toLowerCase();
        const mediaUrl = String(match[2] || '').trim();
        const type = rawType.includes('audio') || rawType.includes('áudio')
            ? 'audio'
            : rawType.includes('video') || rawType.includes('vídeo')
                ? 'video'
                : 'image';
        push(mediaAttachment({ type, label: type, mediaUrl }));
    }

    const audioMatches = [...body.matchAll(/\[AUDIO\]\s*([A-Za-z0-9_ÁÉÍÓÚáéíóúÑñ-]+)/gi)];
    for (const match of audioMatches) {
        const baseName = match[1];
        const audioPath = await resolveCountryAudio({ country: 'EC', baseName }).catch(() => null);
        const mediaUrl = publicMediaUrlFromPath(audioPath);
        push(mediaAttachment({ type: 'audio', label: baseName, mediaUrl }));
    }

    const imageMatches = [...body.matchAll(/\[(?:IMAGEM|IMAGE|VIDEO)\]\s*([A-Za-z0-9_-]+)/gi)];
    for (const match of imageMatches) {
        const key = match[1];
        const media = getSalesMedia(key);
        const mediaUrl = publicMediaUrlFromPath(media?.path);
        push(mediaAttachment({ type: media?.type || 'image', label: key, mediaUrl }));
    }

    return attachments;
};

const panelSafeProviderPayload = (payload) => {
    if (!payload || typeof payload !== 'object' || Array.isArray(payload)) return null;
    const safe = {};
    for (const key of ['messageId', 'message_id', 'id', 'zaapId', 'status', 'ack', 'type']) {
        const value = payload[key];
        if (['string', 'number', 'boolean'].includes(typeof value)) safe[key] = value;
    }
    return Object.keys(safe).length ? safe : null;
};

const enrichMessagesWithMedia = async (messages = []) => Promise.all((messages || []).map(async (message) => {
    const item = typeof message.toObject === 'function' ? message.toObject() : { ...message };
    item.providerPayload = panelSafeProviderPayload(item.providerPayload);
    const mediaAttachments = await resolveMessageMediaAttachments(item);
    if (mediaAttachments.length && !item.mediaUrl) {
        item.mediaUrl = mediaAttachments[0].mediaUrl;
        item.mediaPreviewUrl = mediaAttachments[0].mediaPreviewUrl || '';
        item.type = item.type === 'chat' ? mediaAttachments[0].type : item.type;
        item.hasMedia = true;
    }
    if (mediaAttachments.length) item.mediaAttachments = mediaAttachments;
    return item;
}));

const profilePictureJidCandidates = ({ primaryId = '', linkedIds = [], phoneDigits = '' } = {}) => {
    const candidates = new Set();
    [primaryId, ...linkedIds].filter(Boolean).forEach((id) => {
        const value = String(id || '');
        candidates.add(value);
        if (value.endsWith('@c.us')) candidates.add(value.replace('@c.us', '@s.whatsapp.net'));
    });
    const digits = digitsOnly(phoneDigits);
    if (digits.length >= 9) {
        candidates.add(`${digits}@s.whatsapp.net`);
        candidates.add(`${digits}@c.us`);
    }
    return [...candidates].filter((jid) => jid && jid !== 'status@broadcast' && !jid.includes('@g.us'));
};

export const resolveProfilePictureUrl = async ({ sock, contactState, primaryId, linkedIds, phoneDigits, persistCache = true }) => {
    const cachedUrl = String(contactState?.metadata?.profilePictureUrl || '');
    const fetchedAt = contactState?.metadata?.profilePictureFetchedAt
        ? new Date(contactState.metadata.profilePictureFetchedAt).getTime()
        : 0;
    const cacheFresh = fetchedAt && Date.now() - fetchedAt < 24 * 60 * 60 * 1000;
    if (cachedUrl && cacheFresh) return cachedUrl;
    if (!sock?.profilePictureUrl) return cachedUrl;

    const candidates = profilePictureJidCandidates({ primaryId, linkedIds, phoneDigits });
    for (const jid of candidates) {
        try {
            const url = await sock.profilePictureUrl(jid, 'image');
            if (url) {
                if (persistCache && contactState?._id) {
                    await ContactState.updateOne(
                        { _id: contactState._id },
                        {
                            $set: {
                                'metadata.profilePictureUrl': url,
                                'metadata.profilePictureFetchedAt': new Date()
                            }
                        }
                    ).catch(() => null);
                }
                return url;
            }
        } catch (_error) {
            // Foto indisponivel, privada ou JID alternativo. Tentamos o proximo candidato.
        }
    }

    if (persistCache && contactState?._id) {
        await ContactState.updateOne(
            { _id: contactState._id },
            { $set: { 'metadata.profilePictureFetchedAt': new Date() } }
        ).catch(() => null);
    }
    return cachedUrl;
};

const syncCustomerDraftFromState = (state, { action = 'contact_draft_sync' } = {}) => {
    const draft = state?.metadata?.customerDraft || {};
    const draftPhone = draft.phone || state?.phoneDigits || '';
    const draftCountry = draft.country || state?.countryCode || 'EC';
    if (isOperationalOrTestPanelContact({ phone: draftPhone, country: draftCountry, state })) {
        return { ok: false, skipped: true, reason: 'operator_or_test_contact' };
    }
    if (!isAllowedPanelPhoneForCountry(draftPhone, draftCountry)) {
        return { ok: false, skipped: true, reason: 'invalid_client_phone' };
    }
    const result = syncContactDraftToOnlineAdminPanel(draft, {
        country: draftCountry,
        note: state?.human?.note || '',
        action,
        adminStatus: state?.human?.mode === 'manual' && !statusVisualClosed(draft.status)
            ? 'atendendo'
            : ''
    });
    if (!result?.ok && !result?.skipped) {
        console.warn('Painel Unificado contact sync failed:', result);
    }
    return result;
};

const statusVisualClosed = (status = '') => {
    const value = String(status || '').trim().toLowerCase().replace(/-/g, '_');
    return [
        'confirmed',
        'processing',
        'pedido_enviado',
        'shipped',
        'delivered',
        'comprar_depois',
        'confirmado',
        'enviado',
        'entregue',
        'recompra',
        'cancelado',
        'devolvido'
    ].includes(value);
};

const PANEL_STATUS_ALIASES = {
    '': 'novo',
    draft: 'novo',
    pending: 'novo',
    manual: 'atendendo',
    in_service: 'atendendo',
    buy_later: 'comprar_depois',
    confirmed: 'confirmado',
    processing: 'pedido_enviado',
    shipped: 'pedido_enviado',
    enviado: 'pedido_enviado',
    delivered: 'entregue',
    cancelled: 'cancelado',
    canceled: 'cancelado',
    returned: 'devolvido'
};

const PANEL_STATUSES = new Set(['novo', 'atendendo', 'comprar_depois', 'confirmado', 'pedido_enviado', 'entregue', 'recompra', 'cancelado', 'devolvido']);

const normalizePanelStatus = (status = '') => {
    const value = String(status || '').trim().toLowerCase().replace(/-/g, '_');
    const normalized = PANEL_STATUS_ALIASES[value] || value;
    return PANEL_STATUSES.has(normalized) ? normalized : 'novo';
};

const applyBuyLaterReminderFromDraft = ({ state, draft = {}, status = '', now = new Date() } = {}) => {
    const normalizedStatus = normalizePanelStatus(status || draft.status);
    const desiredOrderDate = normalizedStatus === 'comprar_depois'
        ? normalizeBuyLaterDesiredDate(draft.buyLaterFollowupAt || draft.buy_later_followup_at || '')
        : '';
    if (normalizedStatus === 'comprar_depois' && !desiredOrderDate) {
        throw new Error('buy_later_date_required');
    }
    const product = resolveEcuadorProductInfo(
        draft,
        state?.metadata?.customerDraft || {},
        state?.metadata || {}
    );
    const reminder = nextBuyLaterReminderState({
        previous: state?.buyLaterReminder,
        status: normalizedStatus,
        desiredOrderDate,
        productKey: product.key,
        productName: product.name,
        customerName: draft.name || state?.metadata?.customerDraft?.name || '',
        now
    });
    state.buyLaterReminder = reminder;
    state.metadata = {
        ...(state.metadata || {}),
        buyLaterFollowup: {
            ...((state.metadata || {}).buyLaterFollowup || {}),
            awaitingReply: reminder.awaitingReply === true,
            desiredOrderDate: reminder.desiredOrderDate || '',
            productKey: reminder.productKey || '',
            productName: reminder.productName || '',
            scheduledAt: reminder.scheduledAt || null,
            cancelledAt: reminder.cancelledAt || null
        }
    };
    return reminder;
};

const orderStatusFromPanelStatus = (status = '') => ({
    confirmado: 'confirmed',
    pedido_enviado: 'processing',
    entregue: 'delivered',
    recompra: 'delivered',
    cancelado: 'cancelled',
    devolvido: 'returned'
})[normalizePanelStatus(status)] || '';

const VALID_PANEL_PACKAGE_QUANTITIES = new Set([1, 2, 3, 6]);

const normalizePanelPackageQuantity = (quantity) => {
    const parsed = Number.parseInt(String(quantity ?? '').trim(), 10);
    return VALID_PANEL_PACKAGE_QUANTITIES.has(parsed) ? parsed : 0;
};

const isValidPanelPackageQuantity = (quantity) => normalizePanelPackageQuantity(quantity) > 0;

const PANEL_CUSTOMER_DATA_FIELDS = new Set(['name', 'city', 'province', 'address', 'reference', 'deliveryMode', 'agency']);

const panelCorrectionFields = (confirmation = {}) => (
    [...new Set(Array.isArray(confirmation?.correctedByHumanFields) ? confirmation.correctedByHumanFields : [])]
        .filter((field) => PANEL_CUSTOMER_DATA_FIELDS.has(field))
);

export const resolvePanelCustomerData = ({ state = null, draft = {}, confirmation = {}, sourceMessageId = '' } = {}) => {
    const result = resolveCustomerDataDraft({
        draft,
        previousResolution: state?.customerDataResolution?.toObject?.() || state?.customerDataResolution || null,
        conversationPhone: state?.phoneDigits || state?.chatId || draft.phone || '',
        source: 'structured_form',
        sourceMessageId,
        correctedByHumanFields: panelCorrectionFields(confirmation)
    });
    return {
        ...result,
        draft: materializePanelAgencyAddress(result)
    };
};

const shouldCreateOperationalOrderFromDraft = (draft = {}, internalOrTest = false) => {
    if (internalOrTest) return false;
    if (normalizePanelStatus(draft.status) !== 'confirmado') return false;
    if (String(draft.country || '').toUpperCase() !== 'EC') return false;
    const phoneDigits = digitsOnly(draft.phone);
    if (!phoneDigits.startsWith('593')) return false;
    if (!isValidPanelPackageQuantity(draft.quantity)) return false;
    const total = Number.parseFloat(String(draft.total || '0').replace(',', '.')) || 0;
    if (total <= 0) return false;
    if (draft.dataQuality?.version === 28 && draft.dataQuality?.orderDataReady !== true) return false;
    return ['name', 'phone', 'city', 'province', 'address', 'quantity', 'total']
        .every((field) => String(draft[field] || '').trim());
};

const ecuadorProductInfoForKey = (productKey = '') => (
    resolveEcuadorProductInfo({ productKey })
);

const ecuadorProductMediaForInfo = (productInfo = {}) => (
    productInfo?.media
    || (productInfo?.key === ECUADOR_PRODUCTS.vitPower.key
        ? '/media/sales/ec/vit_power.jpeg'
        : productInfo?.key === ECUADOR_PRODUCTS.nitrix.key
            ? '/media/sales/ec/nitrix_bottle.png'
            : '')
);

export const panelProductContextForChat = async ({
    contactState = null,
    order = null,
    customerDraft = {},
    lastMessage = null,
    phoneDigits = '',
    persistChanges = true
} = {}) => {
    const stateCountry = String(contactState?.countryCode || customerDraft.country || order?.country || '').toUpperCase();
    const isEcuador = order?.country === 'EC'
        || stateCountry === 'EC'
        || countryPrefixFromDigits(phoneDigits || customerDraft.phone || order?.customer?.phone) === 'EC';
    if (!isEcuador) {
        return {
            productKey: '',
            productName: '',
            productMedia: '',
            customerDraft
        };
    }

    const latestTextProductKey = detectExplicitEcuadorProductKey(
        lastMessage?.body || '',
        contactState?.lastInboundText || '',
        contactState?.metadata?.lastIncomingText || ''
    );
    const draftProductKey = detectExplicitEcuadorProductKey(
        customerDraft || {}
    );
    const productInfo = selectEcuadorPanelProductInfo({
        customerDraft,
        order,
        vslProductKey: contactState?.metadata?.vslProductKey || '',
        latestTexts: [
            lastMessage?.body || '',
            contactState?.lastInboundText || '',
            contactState?.metadata?.lastIncomingText || ''
        ],
        metadata: contactState?.metadata || {}
    });
    const productMedia = ecuadorProductMediaForInfo(productInfo);
    const currentOrderId = String(customerDraft.orderId || '').trim();
    const activeOrderId = String(order?.orderId || '').trim();
    const freshCommercialCycle = customerDraft.newCommercialCycle === true
        || normalizePanelStatus(customerDraft.status) === 'recompra'
        || isRepurchaseOrderV146(order, customerDraft.previousOrderId);
    const sourceOrderId = activeOrderId && currentOrderId && currentOrderId !== activeOrderId
        ? currentOrderId
        : String(customerDraft.sourceOrderId || '').trim();
    const panelDraft = {
        ...customerDraft,
        ...(!freshCommercialCycle && order?.customer?.name ? { name: order.customer.name } : {}),
        phone: (freshCommercialCycle ? customerDraft.phone : order?.customer?.phone) || customerDraft.phone || (phoneDigits ? `+${phoneDigits}` : ''),
        country: 'EC',
        ...(!freshCommercialCycle && order?.customer?.city ? { city: order.customer.city } : {}),
        ...(!freshCommercialCycle && order?.customer?.province ? { province: order.customer.province } : {}),
        ...(!freshCommercialCycle && order?.customer?.address ? { address: order.customer.address } : {}),
        ...(!freshCommercialCycle && order?.customer?.reference ? { reference: order.customer.reference } : {}),
        ...(!freshCommercialCycle && order?.status ? { status: normalizePanelStatus(order.status) } : {}),
        quantity: freshCommercialCycle ? (customerDraft.quantity ?? '') : (order?.package?.quantity ?? customerDraft.quantity ?? ''),
        total: freshCommercialCycle ? (customerDraft.total ?? '') : (order?.total ?? customerDraft.total ?? ''),
        ...(activeOrderId ? { orderId: activeOrderId } : {}),
        ...(sourceOrderId ? { sourceOrderId } : {}),
        product: productInfo.name,
        productKey: productInfo.key,
        productName: productInfo.name,
        productMedia
    };

    const shouldPersist = Boolean(productInfo.key && contactState?._id && (
        activeOrderId
        || latestTextProductKey
        || draftProductKey
        || contactState?.metadata?.vslProductKey
    ));
    if (shouldPersist) {
        const currentDraft = contactState?.metadata?.customerDraft || {};
        const productMismatch = String(contactState?.metadata?.productKey || '') !== productInfo.key
            || String(contactState?.metadata?.productName || '') !== productInfo.name
            || String(currentDraft.productKey || '') !== productInfo.key
            || String(currentDraft.productName || '') !== productInfo.name
            || String(currentDraft.product || '') !== productInfo.name
            || String(currentDraft.productMedia || '') !== productMedia;
        const orderMismatch = Boolean(activeOrderId) && (
            String(currentDraft.orderId || '') !== activeOrderId
            || (sourceOrderId && String(currentDraft.sourceOrderId || '') !== sourceOrderId)
        );
        const statusMismatch = !freshCommercialCycle && Boolean(order?.status)
            && normalizePanelStatus(currentDraft.status) !== normalizePanelStatus(panelDraft.status);
        if (productMismatch || orderMismatch || statusMismatch) {
            const updatedDraft = {
                ...panelDraft,
                updatedAt: new Date().toISOString()
            };
            if (persistChanges) {
                await ContactState.updateOne(
                    { _id: contactState._id },
                    {
                        $set: {
                            'metadata.productKey': productInfo.key,
                            'metadata.productName': productInfo.name,
                            'metadata.productMedia': productMedia,
                            'metadata.customerDraft': updatedDraft
                        }
                    }
                ).catch((error) => console.warn('[PANEL_PRODUCT_SYNC] falha ao alinhar ficha:', error.message));
            }
            return {
                productKey: productInfo.key,
                productName: productInfo.name,
                productMedia,
                customerDraft: updatedDraft
            };
        }
    }

    return {
        productKey: productInfo.key,
        productName: productInfo.name,
        productMedia,
        customerDraft: panelDraft
    };
};

const inferProductInfoForDraft = async ({ draft = {}, state = null } = {}) => {
    // A escolha estruturada feita pelo operador na ficha atual e autoritativa.
    // Historico de conversa so pode servir de fallback quando a ficha nao
    // informa produto algum.
    const explicitDraftProductKey = detectExplicitEcuadorProductKey(draft);
    if (explicitDraftProductKey) {
        return resolveEcuadorProductInfo({ productKey: explicitDraftProductKey });
    }

    const directProduct = resolveEcuadorProductInfo(
        draft,
        state?.metadata?.customerDraft || {},
        state?.metadata?.lastIncomingText,
        state?.lastMessage,
        Array.isArray(state?.tags) ? state.tags.join(' ') : ''
    );
    if (directProduct.key === 'nitrix_ec') return directProduct;

    const tail = digitsOnly(draft.phone || state?.phoneDigits || state?.chatId).slice(-9);
    if (!tail) return directProduct;
    const nitrixRegex = /(nitrix|n_i_trix|nitric|oxido\s+nitric|óxido\s+nítric|nitrico)/i;
    const recentNitrixMessage = await Message.findOne({
        body: nitrixRegex,
        createdAt: { $gte: new Date(Date.now() - 14 * 24 * 60 * 60 * 1000) },
        $or: [
            { chatId: { $regex: tail } },
            { phone: { $regex: tail } },
            { from: { $regex: tail } }
        ]
    }).sort({ createdAt: -1 }).lean().catch(() => null);

    return recentNitrixMessage
        ? resolveEcuadorProductInfo(recentNitrixMessage.body)
        : directProduct;
};

const attributionTrackingFromContactState = (state = null) => {
    const metadata = state?.metadata || {};
    const tracking = metadata.tracking || {};
    const externalId = String(tracking.external_id || tracking.ext_id || metadata.vslVisitorId || '').trim();
    return compactTrackingValues({
        country: tracking.country || state?.countryCode || '',
        product: tracking.product || '',
        productKey: tracking.productKey || metadata.vslProductKey || '',
        productName: tracking.productName || metadata.vslProductName || '',
        funnel: tracking.funnel || metadata.vslFunnel || '',
        fbclid: tracking.fbclid,
        fbc: tracking.fbc,
        fbp: tracking.fbp,
        ext_id: externalId,
        external_id: externalId,
        utm_source: tracking.utm_source,
        utm_medium: tracking.utm_medium,
        utm_campaign: tracking.utm_campaign,
        utm_content: tracking.utm_content,
        utm_term: tracking.utm_term,
        campaign_id: tracking.campaign_id,
        adset_id: tracking.adset_id,
        ad_id: tracking.ad_id,
        placement: tracking.placement,
        sourceUrl: tracking.sourceUrl || metadata.vslSourceUrl || '',
        userAgent: tracking.userAgent,
        clientContextSource: tracking.clientContextSource,
        attributionSource: metadata.metaAttributionBridge?.source,
        attributionMatchedAt: metadata.metaAttributionBridge?.claimedAt,
        attributionConfidence: metadata.metaAttributionBridge?.confidence,
        attributionCorrelationStatus: metadata.metaAttributionBridge ? 'CLAIMED' : '',
        attributionCorrelationReason: metadata.metaAttributionBridge?.source
    });
};

const ensurePanelFreshCommercialCycleV146 = async ({ draft = {}, state = null, req = null } = {}) => {
    const requestedStatus = normalizePanelStatus(draft.status);
    const stateDraft = state?.metadata?.customerDraft || {};
    const stateCurrentOrderId = String(stateDraft.currentNegotiationOrderId || '').trim();
    const submittedOrderId = String(draft.orderId || '').trim();
    const currentCandidateIds = [...new Set([stateCurrentOrderId, submittedOrderId].filter(Boolean))];
    const currentCandidates = currentCandidateIds.length
        ? await Order.find({ country: 'EC', orderId: { $in: currentCandidateIds } })
        : [];
    const activeRepurchase = currentCandidates.find((order) => (
        !isTerminalOrderV146(order)
        && (isRepurchaseOrderV146(order) || String(order?.entryReason || '') === 'new_purchase_after_terminal')
        && sameCustomerPhoneV146(order.customer?.phone, draft.phone || state?.phoneDigits)
    ));
    if (activeRepurchase) {
        return {
            draft: {
                ...draft,
                orderId: activeRepurchase.orderId,
                currentNegotiationOrderId: activeRepurchase.orderId,
                previousOrderId: activeRepurchase.previousOrderId,
                sourceOrderId: activeRepurchase.previousOrderId,
                historicalOrderId: activeRepurchase.previousOrderId,
                newCommercialCycle: true,
                entryReason: activeRepurchase.entryReason
            },
            created: false,
            reused: true,
            previousOrder: null,
            order: activeRepurchase
        };
    }

    if (!['recompra', 'confirmado', 'confirmed'].includes(requestedStatus)) {
        return { draft, created: false, reused: false, previousOrder: null, order: null };
    }

    const historicalIds = [...new Set([
        draft.previousOrderId,
        draft.historicalOrderId,
        draft.sourceOrderId,
        submittedOrderId,
        stateDraft.previousOrderId,
        stateDraft.historicalOrderId,
        stateDraft.sourceOrderId,
        stateDraft.orderId
    ].map((value) => String(value || '').trim()).filter(Boolean))];
    if (!historicalIds.length) return { draft, created: false, reused: false, previousOrder: null, order: null };

    const previousOrders = await Order.find({ country: 'EC', orderId: { $in: historicalIds } });
    let previousOrder = null;
    let previousShipment = null;
    for (const candidate of previousOrders) {
        const shipment = await Shipment.findOne({ country: 'EC', orderId: candidate.orderId })
            .sort({ 'logistics.lastStatusAt': -1, updatedAt: -1, createdAt: -1 });
        if (panelOrderLifecycle({ order: candidate, shipment }).historical) {
            previousOrder = candidate;
            previousShipment = shipment;
            break;
        }
    }
    if (!previousOrder) return { draft, created: false, reused: false, previousOrder: null, order: null };
    if (!sameCustomerPhoneV146(previousOrder.customer?.phone, draft.phone || state?.phoneDigits)) {
        const error = new Error('repurchase_customer_mismatch');
        error.code = 'repurchase_customer_mismatch';
        error.status = 409;
        throw error;
    }

    let order = await Order.findOne({
        country: 'EC',
        previousOrderId: previousOrder.orderId,
        entryReason: { $in: ['repeat_purchase_after_delivered', 'new_purchase_after_terminal'] },
        status: { $in: ['draft', 'pending', 'confirmed', 'processing', 'shipped'] },
        'customer.phone': { $regex: `${digitsOnly(draft.phone || state?.phoneDigits).slice(-9)}$` }
    }).sort({ updatedAt: -1, createdAt: -1 });
    const reused = Boolean(order);
    const lifecycle = panelOrderLifecycle({ order: previousOrder, shipment: previousShipment });
    if (!order) {
        order = new Order({
            orderId: lifecycle.delivered
                ? deliveredRepurchaseRegistrationDecision({
                    authenticated: Boolean(req?.user),
                    currentOrder: previousOrder,
                    currentShipment: previousShipment,
                    activeRepurchase: null,
                    newCustomerPhone: draft.phone
                }).orderId
                : freshCycleOrderIdV146({ previousOrderId: previousOrder.orderId }),
            country: 'EC',
            customer: {
                name: String(draft.name || previousOrder.customer?.name || '').trim(),
                phone: String(draft.phone || previousOrder.customer?.phone || '').trim(),
                city: String(draft.city || previousOrder.customer?.city || '').trim(),
                province: String(draft.province || previousOrder.customer?.province || '').trim(),
                address: '',
                reference: ''
            },
            delivery: { mode: '', agencyId: '', agencyName: '' },
            package: { id: 0, label: '', quantity: 0 },
            total: 0,
            currency: 'USD',
            source: 'manual',
            status: 'draft',
            previousOrderId: previousOrder.orderId,
            previousDeliveredAt: lifecycle.previousDeliveredAt,
            entryReason: lifecycle.delivered ? 'repeat_purchase_after_delivered' : 'new_purchase_after_terminal',
            notes: `Novo ciclo comercial V146. Historico preservado: ${previousOrder.orderId}.`,
            tracking: {
                ...attributionTrackingFromContactState(state),
                ...(draft.productKey ? {
                    productKey: draft.productKey,
                    productName: draft.productName || draft.product || '',
                    product: draft.productName || draft.product || '',
                    productSelectionSource: 'panel_new_commercial_cycle'
                } : {})
            },
            draftCreatedAt: new Date()
        });
        await order.save();
    }

    const normalizedDraft = freshCommercialCycleDraftV146({
        draft,
        previousOrder,
        newOrderId: order.orderId,
        status: 'recompra',
        entryReason: order.entryReason
    });
    return {
        draft: normalizedDraft,
        created: !reused,
        reused,
        previousOrder,
        order,
        redirectedFromTerminalConfirmation: ['confirmado', 'confirmed'].includes(requestedStatus)
    };
};

const ensureOperationalOrderForConfirmedDraft = async ({ draft = {}, req = null, state = null } = {}) => {
    if (!shouldCreateOperationalOrderFromDraft(draft, false)) {
        return { ok: false, skipped: true, reason: 'not_confirmed_ec_draft' };
    }
    const customerDataResolution = state?.customerDataResolution?.toObject?.() || state?.customerDataResolution || {};
    assertCustomerOrderDataReady(customerDataResolution);
    const sourceOrderId = String(draft.orderId || draft.currentNegotiationOrderId || draft.previousOrderId || '').trim();
    const sourceIsAdminOrder = /^[A-Z]{2}-ADMIN-\d+$/i.test(sourceOrderId);
    const phoneDigits = digitsOnly(draft.phone);
    const quantity = normalizePanelPackageQuantity(draft.quantity);
    if (!quantity) return { ok: false, skipped: true, reason: 'missing_valid_quantity' };
    const total = Number.parseFloat(String(draft.total || '0').replace(',', '.')) || 0;
    if (total <= 0) return { ok: false, skipped: true, reason: 'missing_positive_total' };
    const productInfo = await inferProductInfoForDraft({ draft, state });
    if (!productInfo.key) {
        return { ok: false, skipped: true, reason: 'missing_explicit_ec_product' };
    }

    const query = sourceIsAdminOrder
        ? { previousOrderId: sourceOrderId }
        : sourceOrderId
            ? { orderId: sourceOrderId }
            : {
                country: 'EC',
                status: 'confirmed',
                'customer.phone': { $regex: `${phoneDigits.slice(-9)}$` }
            };
    let order = await Order.findOne(query);
    let repurchaseDecision = null;
    if (order) {
        const currentShipment = await Shipment.findOne({
            country: 'EC',
            orderId: order.orderId
        }).sort({ 'logistics.lastStatusAt': -1, updatedAt: -1, createdAt: -1 });
        const lifecycle = panelOrderLifecycle({ order, shipment: currentShipment });
        if (lifecycle.delivered) {
            const activeRepurchase = await Order.findOne({
                country: 'EC',
                previousOrderId: order.orderId,
                entryReason: 'repeat_purchase_after_delivered',
                status: { $in: ['draft', 'pending', 'confirmed', 'processing', 'shipped'] },
                'customer.phone': { $regex: `${phoneDigits.slice(-9)}$` }
            }).sort({ updatedAt: -1, createdAt: -1 });
            repurchaseDecision = deliveredRepurchaseRegistrationDecision({
                authenticated: Boolean(req?.user),
                currentOrder: order,
                currentShipment,
                activeRepurchase,
                newCustomerPhone: draft.phone
            });
            if (!repurchaseDecision.allowed) {
                const error = new Error(repurchaseDecision.reason || 'delivered_repurchase_not_allowed');
                error.code = repurchaseDecision.reason || 'delivered_repurchase_not_allowed';
                error.status = repurchaseDecision.statusCode || 409;
                throw error;
            }
            order = repurchaseDecision.reused
                ? activeRepurchase
                : new Order({
                    orderId: repurchaseDecision.orderId,
                    previousOrderId: repurchaseDecision.previousOrderId,
                    previousDeliveredAt: repurchaseDecision.previousDeliveredAt,
                    entryReason: repurchaseDecision.entryReason
                });
        }
    }
    const existingOrderStatus = String(order?.status || '').trim().toLowerCase();
    const preserveExistingOrderStatus = [
        'processing',
        'shipped',
        'delivered',
        'cancelled',
        'canceled',
        'returned'
    ].includes(existingOrderStatus);
    const orderLineage = operationalOrderLineage({
        existingOrder: order,
        sourceOrderId,
        sourceIsAdminOrder
    });
    const capturedAttribution = attributionTrackingFromContactState(state);
    const existingTracking = order?.tracking?.toObject?.() || order?.tracking || {};
    const baseData = {
        country: 'EC',
        customer: {
            name: String(draft.name || '').trim(),
            phone: phoneDigits ? `+${phoneDigits}` : String(draft.phone || '').trim(),
            city: String(draft.city || '').trim(),
            province: String(draft.province || '').trim(),
            address: String(draft.address || '').trim(),
            reference: String(draft.reference || '').trim()
        },
        delivery: {
            mode: String(draft.deliveryMode || '').trim(),
            agencyId: String(draft.agencyId || '').trim(),
            agencyName: String(draft.agencyName || '').trim()
        },
        customerDataResolution,
        package: {
            id: quantity,
            label: ecuadorPackageLabel(productInfo, quantity),
            quantity
        },
        total,
        currency: 'USD',
        source: 'manual',
        status: preserveExistingOrderStatus ? order.status : 'confirmed',
        notes: orderLineage.preserveExistingNotes
            ? (String(order?.notes || '').trim() || (
                repurchaseDecision?.repurchase
                    ? `Nova recompra confirmada na ficha/painel WhatsApp. Produto: ${productInfo.name}. Pedido anterior: ${orderLineage.previousOrderId}.`
                    : ''
            ))
            : sourceIsAdminOrder
                ? `Criado a partir da ficha/painel WhatsApp para envio Dropi. Produto: ${productInfo.name}. Origem: ${sourceOrderId}`
                : `Criado a partir da ficha/painel WhatsApp para envio Dropi. Produto: ${productInfo.name}.`,
        previousOrderId: orderLineage.previousOrderId,
        previousDeliveredAt: order?.previousDeliveredAt || repurchaseDecision?.previousDeliveredAt || null,
        entryReason: orderLineage.entryReason,
        tracking: {
            ...capturedAttribution,
            ...compactTrackingValues(existingTracking),
            productSelectionSource: 'manual_customer_draft',
            ...ecuadorProductMetadata(productInfo)
        }
    };
    if (order) {
        Object.assign(order, baseData);
    } else {
        order = new Order(baseData);
    }
    if (!order.confirmedAt) order.confirmedAt = new Date();
    await order.save();

    const purchase = order.tracking?.metaPurchaseSentAt
        ? {
            ok: true,
            skipped: true,
            alreadySent: true,
            reason: 'already_sent_by_authorized_dropi_flow',
            eventId: order.tracking?.metaPurchaseEventId || order.orderId,
            response: order.tracking?.metaPurchaseResponse || null,
            sentAt: order.tracking?.metaPurchaseSentAt
        }
        : {
            ok: false,
            skipped: true,
            reason: 'awaiting_fresh_human_dropi_success_v144'
        };
    const adminPurchaseLock = {
        ok: false,
        skipped: true,
        reason: order.tracking?.metaPurchaseSentAt
            ? 'already_recorded_by_authorized_dropi_flow'
            : 'purchase_not_eligible_before_human_dropi_success'
    };
    return {
        ok: true,
        orderId: order.orderId,
        productKey: productInfo.key,
        productName: productInfo.name,
        sourceOrderId,
        createdFromAdminOrder: sourceIsAdminOrder,
        repurchase: repurchaseDecision?.repurchase === true,
        repurchaseReused: repurchaseDecision?.reused === true,
        previousOrderId: order.previousOrderId || '',
        previousDeliveredAt: order.previousDeliveredAt || null,
        purchase: {
            ok: purchase.ok === true,
            alreadySent: purchase.alreadySent === true,
            skipped: purchase.skipped === true,
            reason: purchase.reason || '',
            eventId: purchase.eventId || order.tracking?.metaPurchaseEventId || '',
            response: purchase.response || order.tracking?.metaPurchaseResponse || null,
            error: purchase.error || '',
            sentAt: purchase.sentAt || order.tracking?.metaPurchaseSentAt || null
        },
        adminPurchaseLock
    };
};

const scopedContactQuery = ({ country = 'EC', sessionId = '' } = {}) => {
    const { sessionIds } = getPanelSessionScope(sessionId);
    const panelPhones = scopedPanelPhones(country);
    const and = [{
        chatId: { $exists: true, $nin: ['', 'status@broadcast'], $not: /@g\.us$/ }
    }];
    if (country && country !== 'all') {
        and.push({
            $or: [
                { countryCode: country },
                { 'metadata.operationalPanelPhone': true },
                { 'metadata.manuallyCreatedAt': { $exists: true } },
                { 'metadata.customerDraft.phone': { $exists: true, $ne: '' } },
                { tags: /^warmup:/ },
                ...(panelPhones.length ? [{ phoneDigits: { $in: panelPhones } }] : [])
            ]
        });
    }
    if (sessionIds.length) {
        and.push({
            $or: [
                { 'metadata.lastSessionId': { $in: sessionIds } },
                { 'metadata.operationalPanelPhone': true },
                { 'metadata.manuallyCreatedAt': { $exists: true } },
                { 'metadata.customerDraft.phone': { $exists: true, $ne: '' } },
                { tags: /^warmup:/ },
                ...(panelPhones.length ? [{ phoneDigits: { $in: panelPhones } }] : [])
            ]
        });
    }
    return and.length === 1 ? and[0] : { $and: and };
};

const sendWhatsAppMessage = async (phone, content, options = {}) => {
    const chatId = resolveChatId(phone, options.country);
    if (!chatId) return false;
    const sendMode = options.sendMode === 'manual_panel' ? 'manual_panel' : '';
    const allowAudioDedupeBypass = options.allowAudioDedupeBypass === true;

    if (options.isMedia) {
        if (typeof content !== 'string' || !fs.existsSync(content)) return false;
        const ext = content.split('.').pop()?.toLowerCase() || '';
        const isAudioFile = ['ogg', 'opus', 'mp3', 'wav', 'm4a', 'aac', 'webm'].includes(ext);
        if (isAudioFile) {
            return sendAudio(chatId, content, options.isPtt !== false, {
                sessionId: options.sessionId,
                sendMode,
                manualPanelMediaAuthorized: options.manualPanelMediaAuthorized === true,
                allowAudioDedupeBypass,
                ...(options.canonicalPostSale ? { dedupeValue: options.dedupeValue, outboundContext: 'shipment_status', allowExistingDropiOrder: true } : {}),
                country: options.country,
                recipientDigits: digitsOnly(phone),
                returnDetails: options.returnDetails === true
            });
        }

        const mediaType = ['jpg', 'jpeg', 'png', 'gif', 'webp', 'heic', 'heif'].includes(ext)
            ? 'image'
            : ['mp4', 'mov', 'avi', 'mkv', 'webm'].includes(ext)
                ? 'video'
                : 'document';

        if (mediaType === 'image') {
            return sendImage(chatId, content, '', {
                sessionId: options.sessionId,
                sendMode,
                manualPanelMediaAuthorized: options.manualPanelMediaAuthorized === true,
                country: options.country,
                recipientDigits: digitsOnly(phone),
                returnDetails: options.returnDetails === true
            });
        }
        if (mediaType === 'video') {
            return sendVideo(chatId, content, '', {
                sessionId: options.sessionId,
                sendMode,
                manualPanelMediaAuthorized: options.manualPanelMediaAuthorized === true,
                country: options.country,
                recipientDigits: digitsOnly(phone),
                publicMediaUrl: publicMediaUrlForLocalPath(content),
                viewOnce: options.viewOnce === true,
                returnDetails: options.returnDetails === true
            });
        }

        if (options.manualPanelMediaAuthorized === true && ecTransportMode() === 'baileys_text') {
            return sendDocument(chatId, content, path.basename(content), '', {
                sessionId: options.sessionId,
                sendMode,
                manualPanelMediaAuthorized: true,
                country: options.country,
                recipientDigits: digitsOnly(phone),
                allowExistingDropiOrder: true,
                returnDetails: options.returnDetails === true
            });
        }

        if (shouldUseZapiForOutbound({ targetJid: chatId, recipientDigits: digitsOnly(phone), options: { ...options, sendMode } })) {
            try {
                const response = await sendZapiDocument({
                    phone: zapiPhoneForOutbound({ targetJid: chatId, recipientDigits: digitsOnly(phone) }),
                    filePath: content,
                    fileName: path.basename(content),
                    delayMessage: null
                });
                const details = {
                    ok: true,
                    provider: 'zapi',
                    providerMessageId: response?.messageId || response?.id || '',
                    providerZaapId: response?.zaapId || '',
                    providerStatus: 'queued',
                    providerPayload: response
                };
                return options.returnDetails === true ? details : true;
            } catch (error) {
                const detail = error?.response?.data || error.message || 'zapi_document_send_failed';
                console.error(`[OUTBOUND-ZAPI-ERROR] Falha ao enviar documento pela Z-API para ${chatId}:`, detail);
                return options.returnDetails === true
                    ? {
                        ok: false,
                        provider: 'zapi',
                        providerStatus: 'failed',
                        error: typeof detail === 'string' ? detail : JSON.stringify(detail),
                        providerPayload: detail
                    }
                    : false;
            }
        }

        const sock = getSock(options.sessionId);
        if (!sock) return false;
        const guard = canSendOutbound({
            jid: chatId,
            text: content,
            sessionId: options.sessionId,
            ownDigits: getOwnPhoneDigits(options.sessionId),
            kind: 'media'
        });
        if (!guard.allowed) {
            console.log(`[LOG_SEND_BLOCKED] media bloqueada -> ${chatId} | reason=${guard.reason}`);
            return false;
        }
        await sock.sendMessage(chatId, { document: { url: content }, fileName: path.basename(content) });
        return true;
    }

    return sendText(chatId, content, options.quotedMsg || null, {
        sessionId: options.sessionId,
        sendMode,
        country: options.country,
        provider: options.provider,
        bypassDedupe: options.bypassDedupe === true,
        force: options.force === true,
        allowTextDedupeBypass: options.allowTextDedupeBypass === true,
        allowHistoryDedupeBypass: options.allowHistoryDedupeBypass === true,
        allowExistingDropiOrder: options.allowExistingDropiOrder === true,
        antiSpamKey: options.antiSpamKey,
        ...(options.canonicalPostSale ? { dedupeValue: options.dedupeValue } : {}),
        outboundContext: options.outboundContext,
        returnDetails: options.returnDetails === true
    });
};

const buildLeadRecoveryTemplates = () => ([
    {
        id: 'social_bonus_1',
        label: 'Prueba social + bono',
        text: 'Hola 😊 Le escribo porque varios clientes que estaban con la misma duda ya recibieron su pedido y hoy estan felices con el resultado. Si quiere, le separo su tratamiento con un bono sorpresa para ayudarle a empezar.'
    },
    {
        id: 'social_bonus_2',
        label: 'Abastecer sistema',
        text: 'Hola 😊 Estoy cerrando el abastecimiento del sistema de hoy y todavia alcanzo a incluirle un bono sorpresa. Si quiere, le envio nuevamente la condicion para que no se quede por fuera.'
    },
    {
        id: 'social_delivery',
        label: 'Prueba social de entrega',
        text: 'Hola 😊 Le comparto que seguimos entregando pedidos normalmente y varios clientes ya retiraron o recibieron su tratamiento sin problema. Si quiere, todavia le aparto el suyo con un bono especial.'
    },
    {
        id: 'social_reactivation',
        label: 'Reactivacion suave',
        text: 'Hola 😊 Paso por aqui porque no quiero que deje esto para despues. Si todavia quiere resolverlo, puedo ayudarle hoy con una condicion especial y un bono sorpresa para facilitar su compra.'
    }
]);

const findOrCreateContactState = async (rawPhoneOrChatId) => {
    const raw = String(rawPhoneOrChatId || '');
    const chatId = raw.includes('@') ? raw : `${raw.replace(/\D/g, '')}@c.us`;
    const digits = raw.replace(/\D/g, '');
    const state = await ContactState.findOne({
        $or: [
            { chatId },
            ...(digits ? [
                { phoneDigits: digits },
                { phoneDigits: { $regex: `${digits}$` } }
            ] : [])
        ]
    });
    if (state) return state;
    return new ContactState({
        chatId,
        phoneDigits: digits,
        countryCode: 'EC'
    });
};

const recordManualOutboundMessage = async ({
    phone,
    body,
    type = 'chat',
    mediaUrl = '',
    user,
    sessionId = '',
    quotedMessage = null,
    deliveryStatus = 'sent',
    sendError = '',
    provider = '',
    providerMessageId = '',
    providerZaapId = '',
    providerStatus = '',
    providerPayload = null,
    clientGeneratedId = ''
}) => {
    const chatId = resolveChatId(phone);
    const digits = String(phone || '').replace(/\D/g, '');
    if (!chatId) return null;

    const manualRecord = {
        _id: `manual_${Date.now()}_${crypto.randomBytes(4).toString('hex')}`,
        chatId,
        peerPhone: digits,
        from: 'bot',
        to: chatId,
        body,
        type,
        mediaUrl,
        timestamp: Math.floor(Date.now() / 1000),
        isFromMe: true,
        isBot: false,
        senderRole: type === 'system' ? 'system' : 'human',
        attendantId: user?._id?.toString?.() || 'ana_lopez',
        clientGeneratedId: String(clientGeneratedId || '').trim(),
        sessionId: sessionId || '',
        ownerPhoneDigits: digitsOnly(sessionId),
        notifyName: user?.name || user?.email || '',
        quotedMessageId: quotedMessage?._id || '',
        quotedBody: quotedMessage ? quotedBodyFromRecord(quotedMessage).slice(0, 500) : '',
        quotedFromMe: quotedMessage ? Boolean(quotedMessage.isFromMe) : undefined,
        deliveryStatus,
        sendError: String(sendError || '').slice(0, 240),
        provider,
        providerMessageId,
        providerZaapId,
        providerStatus,
        providerPayload
    };

    const providerIdentity = [
        providerMessageId ? { providerMessageId } : null,
        providerZaapId ? { providerZaapId } : null
    ].filter(Boolean);
    const reconcilePendingDelivery = async (messageRecord) => {
        if (!messageRecord) return messageRecord;
        const result = await reconcilePendingZapiDeliveryV155(messageRecord);
        return result.message || messageRecord;
    };
    if (providerIdentity.length) {
        const existing = await Message.findOne({
            $and: [
                { $or: providerIdentity },
                { $or: [{ peerPhone: digits }, { chatId }, { to: chatId }] }
            ]
        }).catch(() => null);
        if (existing) {
            const statusRank = (value = '') => ({
                failed: -1,
                unconfirmed: 0,
                pending: 1,
                pending_confirmation: 2,
                sent: 3,
                delivered: 4,
                read: 5,
                played: 5
            }[String(value || '').toLowerCase()] ?? 0);
            const nextDeliveryStatus = statusRank(deliveryStatus) > statusRank(existing.deliveryStatus)
                ? deliveryStatus
                : existing.deliveryStatus;
            existing.set({
                body: String(body || existing.body || ''),
                type: type || existing.type,
                mediaUrl: mediaUrl || existing.mediaUrl || '',
                hasMedia: Boolean(mediaUrl || existing.hasMedia || type !== 'chat'),
                isBot: false,
                senderRole: type === 'system' ? 'system' : 'human',
                attendantId: user?._id?.toString?.() || existing.attendantId || 'ana_lopez',
                clientGeneratedId: String(clientGeneratedId || existing.clientGeneratedId || '').trim(),
                notifyName: user?.name || user?.email || existing.notifyName || '',
                quotedMessageId: quotedMessage?._id || existing.quotedMessageId || '',
                quotedBody: quotedMessage ? quotedBodyFromRecord(quotedMessage).slice(0, 500) : existing.quotedBody || '',
                quotedFromMe: quotedMessage ? Boolean(quotedMessage.isFromMe) : existing.quotedFromMe,
                deliveryStatus: nextDeliveryStatus,
                sendError: statusRank(nextDeliveryStatus) >= 2 ? '' : String(sendError || existing.sendError || '').slice(0, 240),
                provider: provider || existing.provider || '',
                providerMessageId: providerMessageId || existing.providerMessageId || '',
                providerZaapId: providerZaapId || existing.providerZaapId || '',
                providerStatus: providerStatus || existing.providerStatus || '',
                providerPayload: providerPayload || existing.providerPayload || null
            });
            const saved = await existing.save().catch(() => existing);
            return reconcilePendingDelivery(saved);
        }
    }

    const created = await Message.create(manualRecord).catch(() => null);
    return reconcilePendingDelivery(created);
};

const applyManualSendHold = (state, { phone = '', user = null } = {}) => {
    if (isOperationalOrTestPanelContact({ phone, country: state.countryCode, state })) {
        return markPanelContactAsTestOnly(state, {
            phone,
            note: state.human?.note || 'Envio manual para numero interno/teste; nao entra como cliente real.',
            user,
            mode: 'manual'
        });
    }
    state.human = {
        ...(state.human || {}),
        mode: 'manual',
        assignedTo: user?._id?.toString?.() || state.human?.assignedTo || '',
        assignedName: user?.name || user?.email || state.human?.assignedName || '',
        pausedUntil: longManualHoldUntil(),
        lastManualAt: new Date(),
        lastManualBy: user?.name || user?.email || 'painel',
        note: 'Atendimento manual rapido pelo painel; bot pausado ate liberar auto.'
    };
    return state;
};

const applyManualCloseCommand = async ({ phone, message, user, sessionId = '' }) => {
    const state = await findOrCreateContactState(phone);
    const tags = Array.isArray(state.tags) ? state.tags : [];
    const draft = state.metadata?.customerDraft || {};
    state.tags = [...new Set([...tags, 'manual:pedido_confirmado', 'manual:resolvido'])];
    state.human = {
        ...(state.human || {}),
        mode: 'manual',
        assignedTo: user?._id?.toString?.() || state.human?.assignedTo || '',
        assignedName: user?.name || user?.email || state.human?.assignedName || 'Atendimento humano',
        pausedUntil: longManualHoldUntil(),
        lastManualAt: new Date(),
        lastManualBy: user?.name || user?.email || 'painel',
        note: 'Venda marcada como fechada pelo operador; automacao pausada para nao retomar o funil.'
    };
    state.metadata = {
        ...(state.metadata || {}),
        customerDraft: {
            ...draft,
            phone: draft.phone || digitsOnly(phone),
            country: draft.country || state.countryCode || 'EC',
            status: 'confirmed'
        },
        lastKnownFunnelStage: 'order_closed',
        automationHoldReason: 'manual_close_command',
        automationHoldAt: new Date(),
        lastManualAction: {
            action: 'pedido_confirmado',
            label: MANUAL_ACTION_TAGS.pedido_confirmado,
            at: new Date(),
            by: user?.name || user?.email || ''
        },
        manualCloseCommand: {
            command: String(message || '').trim(),
            at: new Date(),
            by: user?.name || user?.email || '',
            sessionId
        },
        perAgentMemory: {
            ...((state.metadata || {}).perAgentMemory || {}),
            vit_power_ec: {
                ...(((state.metadata || {}).perAgentMemory || {}).vit_power_ec || {}),
                lastFunnelStage: 'order_closed',
                orderClosedThankYouSentAt: new Date(),
                humanHandoffAt: new Date(),
                humanHandoffReason: 'manual_close_command'
            }
        }
    };
    await state.save();
    syncCustomerDraftFromState(state, { action: 'manual_close_command' });
    await recordManualOutboundMessage({ phone, body: String(message || '').trim(), type: 'system', user, sessionId });
    return state;
};

const applyManualAttendingCommand = async ({ phone, message, user, sessionId = '' }) => {
    const state = await findOrCreateContactState(phone);
    const tags = Array.isArray(state.tags) ? state.tags : [];
    const draft = state.metadata?.customerDraft || {};
    state.tags = [...new Set([...tags, 'manual:atendimento_iniciado', 'manual:humano_no_comando'])];
    state.human = {
        ...(state.human || {}),
        mode: 'manual',
        assignedTo: user?._id?.toString?.() || state.human?.assignedTo || '',
        assignedName: user?.name || user?.email || state.human?.assignedName || 'Atendimento humano',
        assignedAt: new Date(),
        pausedUntil: longManualHoldUntil(),
        lastManualAt: new Date(),
        lastManualBy: user?.name || user?.email || 'painel',
        note: 'Atendimento humano marcado por comando #ATENDENDO; bot nao retoma ate liberar auto.'
    };
    state.metadata = {
        ...(state.metadata || {}),
        customerDraft: {
            ...draft,
            phone: draft.phone || state.phoneDigits || digitsOnly(phone),
            country: draft.country || state.countryCode || 'EC',
            status: statusVisualClosed(draft.status) ? draft.status : 'atendendo',
            updatedAt: new Date().toISOString()
        },
        lastHumanActionAt: new Date(),
        lastHumanAction: 'manual_attending_command',
        manualAttendingCommand: {
            command: String(message || '').trim(),
            at: new Date(),
            by: user?.name || user?.email || '',
            sessionId
        }
    };
    await state.save();
    const unifiedSync = syncCustomerDraftFromState(state, { action: 'manual_attending_command' });
    await recordManualOutboundMessage({ phone, body: String(message || '').trim(), type: 'system', user, sessionId });
    return { state, unifiedSync };
};

const applyWarmupPanelCommand = async ({ phone, message, user, sessionId = '', country = 'EC' }) => {
    const config = warmupPanelCommandConfig(message);
    if (!config) return null;
    const effectiveCountry = inferPanelCountryFromPhone(phone, country);
    let state = await findOrCreateContactStateForPanel({
        phone,
        country: effectiveCountry
    });
    const manualBucket = await setEcConversationBucketManually({
        state,
        bucket: config.bucket,
        by: user?.name || user?.email || 'painel',
        source: 'panel_command'
    });
    state = manualBucket.state;
    const now = new Date();
    const tagSet = new Set(Array.isArray(state.tags) ? state.tags : []);
    for (const tag of config.removeTags || []) tagSet.delete(tag);
    for (const tag of config.addTags || []) tagSet.add(tag);
    state.tags = [...tagSet];
    state.phoneDigits = state.phoneDigits || digitsOnly(phone);
    state.countryCode = effectiveCountry;
    state.metadata = {
        ...(state.metadata || {}),
        warmup: {
            ...((state.metadata || {}).warmup || {}),
            ...config.warmup,
            command: String(message || '').trim(),
            updatedAt: now,
            updatedBy: user?.name || user?.email || 'painel',
            source: 'panel_command',
            sessionId
        }
    };
    await registerPanelAction({
        state,
        action: config.action,
        label: config.label,
        by: user?.name || user?.email || '',
        detail: config.detail,
        phone
    });
    await state.save();
    return {
        state,
        command: String(message || '').trim(),
        label: config.label,
        message: config.message
    };
};

const applyPanelActionCommand = async ({ phone, message, user, country = 'EC' }) => {
    const config = panelActionCommandConfig(message);
    if (!config || !MANUAL_ACTION_TAGS[config.action]) return null;
    const state = await findOrCreateContactStateForPanel({
        phone,
        country: normalizePanelCountry(country || 'EC')
    });
    if (config.action === 'bot_liberado') {
        state.human = {
            ...(state.human || {}),
            mode: 'auto',
            pausedUntil: null,
            lastManualAt: new Date(),
            lastManualBy: user?.name || user?.email || 'painel'
        };
        state.metadata = {
            ...(state.metadata || {}),
            lastHumanActionAt: new Date(),
            lastHumanAction: 'release_command'
        };
    }
    await registerPanelAction({
        state,
        action: config.action,
        label: MANUAL_ACTION_TAGS[config.action],
        by: user?.name || user?.email || '',
        detail: 'codigo interno do painel',
        phone
    });
    await state.save();
    return {
        state,
        command: String(message || '').trim(),
        label: MANUAL_ACTION_TAGS[config.action],
        message: config.message
    };
};

// GET /api/whatsapp/status - painel autenticado; pode conter QR bruto da sessao.
router.get('/status', authMiddleware, (req, res) => {
    const sessionId = req.query.sessionId ? String(req.query.sessionId) : null;
    if (sessionId) {
        return res.json(getStatus(sessionId));
    }
    return res.json({
        transportMode: ecTransportMode(),
        defaultSessionId: process.env.WHATSAPP_DEFAULT_SESSION_ID || 'default',
        sessions: getAllStatuses()
    });
});

router.get('/vsl-seller-rotation', (req, res) => {
    const country = normalizePanelCountry(req.query.country || 'EC');
    return res.json({ ok: true, ...sellerRotationPreview({ country }) });
});

router.post('/vsl-stage', async (req, res) => {
    try {
        if (!isVslStagePersistenceEnabled()) {
            return res.status(202).json(strictReadOnlyAcceptedPayload({ surface: 'vsl_stage' }));
        }
        const body = req.body || {};
        const canaryPayload = vslCanaryV75AcceptedPayload(body, 'EC', 'vsl_stage');
        if (canaryPayload) return res.status(202).json(canaryPayload);
        const contract = validateVilaliemenProtocoloGStageContract(body);
        if (!contract.ok) {
            return res.status(400).json({
                ok: false,
                error: 'invalid_protocolo_g_stage_contract',
                reasons: contract.errors
            });
        }

        const now = new Date();
        const country = 'EC';
        const visitorKey = vslVisitorKey({ country, body, req });
        const existing = await VslVisit.findOne({ visitorKey });
        const incomingTracking = protocoloGStructuredTracking(body, contract);
        const tracking = { ...(existing?.tracking || {}), ...incomingTracking };
        const update = {
            $set: {
                visitorId: contract.externalId,
                externalId: contract.externalId,
                country,
                page: 'protocolo-g',
                path: '/protocolo-g',
                sourceUrl: contract.sourceUrl,
                referrer: cleanText(body.referrer),
                userAgent: cleanText(body.client_user_agent || body.clientUserAgent),
                productKey: 'tex_ultra_ec',
                productName: 'Tex Ultra Ecuador',
                productSource: 'vilaliemen_protocolo_g_stage',
                funnel: 'PROTOCOLO_G',
                campaignId: incomingTracking.campaign_id || existing?.campaignId || '',
                adsetId: incomingTracking.adset_id || existing?.adsetId || '',
                adId: incomingTracking.ad_id || existing?.adId || '',
                placement: incomingTracking.placement || existing?.placement || '',
                attributionCapturedAt: incomingTracking.attributionCapturedAt || existing?.attributionCapturedAt || null,
                vslVariant: 'protocolo_g',
                tracking: {
                    ...tracking,
                    vsl_variant: 'protocolo_g'
                },
                lastProtocoloGStage: contract.stage,
                lastProtocoloGStageAt: now,
                lastSeenAt: now
            },
            $setOnInsert: {
                visitorKey,
                firstSeenAt: now,
                visits: 1
            },
            $min: {
                [`protocoloGStages.${contract.stageField}`]: now
            }
        };

        const visit = await VslVisit.findOneAndUpdate(
            { visitorKey },
            update,
            { upsert: true, new: true, setDefaultsOnInsert: true }
        ).lean();

        return res.status(202).json({
            ok: true,
            accepted: true,
            stage: contract.stage,
            visitId: visit?._id?.toString?.() || ''
        });
    } catch (error) {
        console.error('[VSL_STAGE] falha ao registrar etapa do Protocolo G:', error);
        return res.status(500).json({ ok: false, error: 'vsl_stage_failed' });
    }
});

router.post('/vsl-entry', async (req, res) => {
    try {
        if (isStrictReadOnlyObservationEnabled() || !isVslStagePersistenceEnabled()) {
            return res.status(202).json(strictReadOnlyAcceptedPayload({ surface: 'vsl_entry' }));
        }
        const body = req.body || {};
        const country = normalizePanelCountry(body.country || 'EC');
        const canaryPayload = vslCanaryV75AcceptedPayload(body, country, 'vsl_entry');
        if (canaryPayload) return res.status(202).json(canaryPayload);
        const protocoloGSignal = hasProtocoloGContractSignal(body);
        const protocoloGContract = protocoloGSignal
            ? validateVilaliemenProtocoloGContract(body)
            : null;
        if (protocoloGContract && !protocoloGContract.ok) {
            return res.status(400).json({
                ok: false,
                error: 'invalid_protocolo_g_contract',
                reasons: protocoloGContract.errors
            });
        }
        const product = publicEcVslProductFromBody(body);
        const isTurkesterone = product.productKey === EC_PRODUCT_KEYS.turkesterone;
        const vslEntryMessage = cleanText(body.vslEntryMessage || body.vsl_entry_message).slice(0, 700);
        const turkesteroneReference = isTurkesterone ? turkesteroneLeadFieldsV276(vslEntryMessage).reference : '';
        const turkesteroneKey = turkesteroneVisitKey(turkesteroneReference);
        if (isTurkesterone && (country !== 'EC' || body.clicked !== true || !turkesteroneKey || body.visitorId !== turkesteroneReference)) {
            return res.status(400).json({ ok: false, error: 'invalid_turkesterone_visit_reference' });
        }
        const now = new Date();
        const visitorKey = turkesteroneKey || vslVisitorKey({ country, body, req });
        const ipHash = shortHash(requestIp(req));
        const visitorId = turkesteroneReference || cleanText(
            protocoloGContract?.externalId
            || body.external_id
            || body.externalId
            || body.visitorId
            || body.visitor_id
        );
        const vslTestId = cleanText(body.vslTestId || body.vsl_test_id).slice(0, 120);
        const vslVariant = cleanText(body.vslVariant || body.vsl_variant).toLowerCase().slice(0, 40);
        const intent = cleanText(body.intent || body.action).toLowerCase();
        const initiateCheckoutAction = initiateCheckoutBusinessActionV146(body);
        const skipMeta = body.skipMeta === true
            || body.skip_meta === true
            || body.testLead === true
            || body.testEntry === true
            || isTurkesterone;
        const clicked = body.clicked === false
            ? false
            : (body.clicked === true || ['whatsapp_click', 'whatsapp_open', 'lead_click'].includes(intent) || body.clicked !== false);
        const formVisible = body.formVisible === true || ['form_visible', 'cta_visible', 'checkout_visible'].includes(intent);
        const existing = await VslVisit.findOne({ visitorKey });
        const sanitizedAttribution = sanitizeProtocoloGAttribution(body);
        const incomingTracking = protocoloGContract
            ? protocoloGStructuredTracking(body, protocoloGContract)
            : compactTrackingValues({
                utm_source: sanitizedAttribution.utm_source,
                utm_medium: sanitizedAttribution.utm_medium,
                utm_campaign: sanitizedAttribution.utm_campaign,
                utm_content: sanitizedAttribution.utm_content,
                utm_term: sanitizedAttribution.utm_term,
                fbclid: sanitizedAttribution.fbclid,
                fbc: sanitizedAttribution.fbc,
                fbp: sanitizedAttribution.fbp,
                external_id: sanitizedAttribution.external_id || sanitizedAttribution.visitorId,
                campaign_id: sanitizedAttribution.campaign_id,
                adset_id: sanitizedAttribution.adset_id,
                ad_id: sanitizedAttribution.ad_id,
                placement: sanitizedAttribution.placement,
                country,
                productKey: product.productKey,
                productName: product.productName,
                funnel: cleanText(body.funnel),
                sourceUrl: cleanText(body.event_source_url || body.eventSourceUrl || body.sourceUrl),
                userAgent: cleanText(body.client_user_agent || body.clientUserAgent)
            });
        const v148Claimed = Number(incomingTracking.measurementVersion) === 148 && existing?.attributionClaimedAt;
        const incomingCustomerPhone = isTurkesterone ? '' : vslCustomerPhoneFromBody(body, country);
        const customerPhoneForPersistence = Number(incomingTracking.measurementVersion) === 148
            ? ''
            : incomingCustomerPhone;
        const trackingForPersistence = v148Claimed ? existing.tracking : protocoloGContract
            ? incomingTracking
            : { ...(existing?.tracking || {}), ...incomingTracking };
        let assignment = null;
        let assignedSeller = digitsOnly(existing?.assignedSeller || '');
        const protocoloGTelemetryOnly = isTurkesterone || Boolean(
            protocoloGContract
            && !vslCustomerPhoneFromBody(body, country)
        );

        if (!protocoloGTelemetryOnly && (!assignedSeller || !sellerIsActive({ seller: assignedSeller, country }) || (body.testEntry && body.forceNewLead))) {
            assignment = await nextSellerForNewLead({ country, source: 'public_lead' });
            assignedSeller = digitsOnly(assignment.seller || '');
        }

        const shouldRecordClick = clicked && ((!protocoloGContract && !isTurkesterone) || !existing?.lastClickAt);

        const update = {
            $set: {
                visitorId,
                externalId: visitorId || existing?.externalId || '',
                sessionId: cleanText(body.sessionId || body.session_id),
                country,
                page: cleanText(body.page),
                path: cleanText(body.path),
                sourceUrl: cleanText(body.event_source_url || body.eventSourceUrl || body.sourceUrl),
                referrer: cleanText(body.referrer),
                userAgent: protocoloGContract
                    ? cleanText(body.client_user_agent || body.clientUserAgent)
                    : cleanText(body.client_user_agent || body.clientUserAgent || req.get?.('user-agent')),
                ipHash,
                device: cleanText(body.device),
                customerName: cleanText(body.customerName || body.customer_name || body.name).slice(0, 180),
                ...(customerPhoneForPersistence ? { customerPhone: customerPhoneForPersistence } : {}),
                productKey: product.productKey,
                productName: product.productName,
                productSource: product.source,
                funnel: cleanText(body.funnel) || existing?.funnel || '',
                campaignId: protocoloGContract
                    ? incomingTracking.campaign_id || ''
                    : incomingTracking.campaign_id || existing?.campaignId || '',
                adsetId: protocoloGContract
                    ? incomingTracking.adset_id || ''
                    : incomingTracking.adset_id || existing?.adsetId || '',
                adId: protocoloGContract
                    ? incomingTracking.ad_id || ''
                    : incomingTracking.ad_id || existing?.adId || '',
                placement: protocoloGContract
                    ? incomingTracking.placement || ''
                    : incomingTracking.placement || existing?.placement || '',
                attributionCapturedAt: protocoloGContract
                    ? incomingTracking.attributionCapturedAt || null
                    : incomingTracking.attributionCapturedAt || existing?.attributionCapturedAt || null,
                vslTestId: vslTestId || existing?.vslTestId || '',
                vslVariant: vslVariant || existing?.vslVariant || '',
                vslEntryMessage: vslEntryMessage || existing?.vslEntryMessage || '',
                tracking: {
                    ...trackingForPersistence,
                    vsl_test_id: vslTestId,
                    vsl_variant: vslVariant
                },
                assignedSeller,
                assignedSellerAt: existing?.assignedSellerAt || now,
                assignmentReason: assignment?.reason || existing?.assignmentReason || 'existing_assignment',
                lastSeenAt: now
            },
            $setOnInsert: {
                visitorKey,
                firstSeenAt: now,
                ...(!customerPhoneForPersistence ? { customerPhone: '' } : {})
            },
            $inc: {
                visits: existing && !protocoloGContract ? 1 : 0,
                clickCount: shouldRecordClick ? 1 : 0,
                formVisibleCount: formVisible ? 1 : 0
            }
        };
        if (shouldRecordClick) {
            update.$set.lastClickAt = now;
            update.$set.lastEntryMessage = cleanText(body.message || body.entryMessage || body.funnel_entry_message).slice(0, 500);
            update.$set.lastWhatsappMessage = cleanText(body.message || body.entryMessage || body.funnel_entry_message).slice(0, 1200);
        }
        if (formVisible) {
            update.$set.lastFormVisibleAt = now;
            update.$set.lastFormVisibleReason = cleanText(body.reason || intent).slice(0, 120);
        }

        // Preserve the first payload and its full reference when a browser retries.
        const visitUpdate = isTurkesterone ? { $setOnInsert: {
            ...update.$set,
            ...update.$setOnInsert,
            visits: 1,
            clickCount: clicked ? 1 : 0,
            formVisibleCount: formVisible ? 1 : 0
        } } : update;
        const visit = await VslVisit.findOneAndUpdate(
            { visitorKey },
            visitUpdate,
            { upsert: true, new: true, setDefaultsOnInsert: true }
        ).lean();

        const pageView = skipMeta || clicked
            ? null
            : await sendVslPageViewForVisit({ visit, body, req, country, visitorKey });
        const viewContent = skipMeta || clicked
            ? null
            : await sendVslViewContentForVisit({ visit, body, req, country, visitorKey });
        const initiateCheckout = !skipMeta && initiateCheckoutAction.occurred
            ? await sendVslInitiateCheckoutForVisit({ visit, body, req, country, visitorKey })
            : null;
        const lead = !skipMeta && clicked
            ? await sendVslLeadForVisit({ visit, body, req, country, visitorKey })
            : null;
        const persistedCustomerPhone = digitsOnly(visit?.customerPhone);
        const panelLead = clicked
            ? incomingCustomerPhone
                ? await registerVslClickInPanel({ visit, body, country, assignedSeller, clicked })
                : persistedCustomerPhone
                    ? {
                        ok: true,
                        prelead: false,
                        alreadyClaimed: true,
                        reason: 'already_claimed'
                    }
                : {
                    ok: true,
                    prelead: true,
                    reason: 'awaiting_whatsapp_phone',
                    chat: projectVslPreleadPanelChat(visit)
                }
            : null;

        return res.json({
            ok: true,
            accepted: true,
            ignored: false,
            assignedSeller,
            seller: assignedSeller,
            productKey: product.productKey,
            productName: product.productName,
            panelLead,
            reusedAssignment: Boolean(existing?.assignedSeller && !assignment),
            seller_rotation: assignment,
            visitId: visit?._id?.toString?.() || '',
            sequence: assignment?.sequence || sellerRotationPreview({ country }).sequence,
            meta: {
                pageView: pageView ? {
                    ok: Boolean(pageView.ok || pageView.alreadySent),
                    alreadySent: Boolean(pageView.alreadySent),
                    eventId: pageView.eventId || null,
                    error: pageView.ok || pageView.alreadySent ? null : (pageView.error || 'META PageView send failed')
                } : null,
                viewContent: viewContent ? {
                    ok: Boolean(viewContent.ok || viewContent.alreadySent),
                    alreadySent: Boolean(viewContent.alreadySent),
                    eventId: viewContent.eventId || null,
                    error: viewContent.ok || viewContent.alreadySent ? null : (viewContent.error || 'META ViewContent send failed')
                } : null,
                initiateCheckout: initiateCheckout ? {
                    ok: Boolean(initiateCheckout.ok || initiateCheckout.alreadySent),
                    alreadySent: Boolean(initiateCheckout.alreadySent),
                    eventId: initiateCheckout.eventId || null,
                    error: initiateCheckout.ok || initiateCheckout.alreadySent ? null : (initiateCheckout.error || 'META InitiateCheckout send failed')
                } : null,
                lead: lead ? {
                    ok: Boolean(lead.ok || lead.alreadySent),
                    alreadySent: Boolean(lead.alreadySent),
                    eventId: lead.eventId || null,
                    error: lead.ok || lead.alreadySent ? null : (lead.error || 'META Lead send failed')
                } : null
            }
        });
    } catch (error) {
        console.error('[VSL_ENTRY] falha ao registrar entrada:', error);
        return res.status(500).json({ ok: false, error: 'vsl_entry_failed' });
    }
});

router.post('/internal/recover-backlog', async (req, res) => {
    if (!isLocalRequest(req)) {
        return res.status(403).json({ error: 'local_only' });
    }

    try {
        const since = req.body?.since ? new Date(req.body.since) : new Date(Date.now() - 12 * 60 * 60 * 1000);
        const limit = Math.min(50, Math.max(1, Number.parseInt(String(req.body?.limit || '20'), 10) || 20));
        const delayMs = Math.min(60000, Math.max(0, Number.parseInt(String(req.body?.delayMs || '8000'), 10) || 8000));
        const dryRun = Boolean(req.body?.dryRun);
        const result = await processBacklogRecovery({ since, limit, delayMs, dryRun });
        return res.json({ ...result, since, selected: result.items?.length || 0 });
    } catch (error) {
        console.error('[RECOVERY] falha ao recuperar backlog:', error);
        return res.status(500).json({ error: error.message });
    }
});

router.post('/internal/reconcile-atendimento', async (req, res) => {
    if (!isLocalRequest(req)) {
        return res.status(403).json({ error: 'local_only' });
    }

    try {
        const fromId = Math.max(1, Number.parseInt(String(req.body?.fromId || process.env.ADMIN_PANEL_ATENDIMENTO_FROM_ID || '1725'), 10) || 1725);
        const createMissing = req.body?.createMissing !== false;
        const result = await reconcileAdminPanelAtendimento({ fromId, createMissing });
        return res.json(result);
    } catch (error) {
        console.error('[ADMIN_ATENDIMENTO] falha ao reconciliar atendimento:', error);
        return res.status(500).json({ error: error.message });
    }
});

router.post('/internal/admin-status-sync', async (req, res) => {
    if (!isEcPanelStatusV177StrictLocalRequest(req)) {
        return res.status(403).json({ error: 'local_only' });
    }

    try {
        const body = req.body || {};
        const status = normalizePanelStatus(body.status);
        if (!ecPanelStatusV177StatusPlan(status).allowed) {
            return res.status(400).json({ ok: false, error: 'invalid_status' });
        }
        const oldStatus = normalizePanelStatus(body.old_status);
        const country = normalizePanelCountry(body.country || 'EC');
        const phone = cleanText(body.phone_e164 || body.phone);
        const phoneDigits = normalizeClientPhoneDigits(phone, country);
        if (!phoneDigits || phoneDigits.length < 8) {
            return res.status(400).json({ ok: false, error: 'phone_required' });
        }

        const state = await findOrCreateContactStateForPanel({ phone: phoneDigits, country });
        const draft = state.metadata?.customerDraft || {};
        const lockedName = state.metadata?.manualNameLock?.active === true
            ? state.metadata.manualNameLock.name
            : '';
        const buyLaterFollowupAt = status === 'comprar_depois'
            ? normalizeBuyLaterDesiredDate(body.buy_later_followup_at || draft.buyLaterFollowupAt || '')
            : '';
        if (status === 'comprar_depois' && !buyLaterFollowupAt) {
            return res.status(400).json({ ok: false, error: 'buy_later_date_required' });
        }
        const targetPhone = phone.startsWith('+') ? phone : `+${phoneDigits}`;
        const targetLeadId = body.id || body.lead_id || '';
        const beforeStatus = {
            name: draft.name || '',
            phone: draft.phone || '',
            country: draft.country || state.countryCode || '',
            status: normalizePanelStatus(draft.status),
            buyLaterFollowupAt: draft.buyLaterFollowupAt || '',
            leadId: state.metadata?.adminPanelStatus?.leadId || ''
        };
        const afterStatus = {
            name: lockedName || cleanText(body.name) || draft.name || '',
            phone: targetPhone,
            country,
            status,
            buyLaterFollowupAt,
            leadId: targetLeadId
        };
        const statusTransition = panelAuditTransition({
            entityId: state._id?.toString?.() || state.chatId || phoneDigits,
            action: 'status_painel_unificado',
            before: beforeStatus,
            after: afterStatus
        });
        if (statusTransition.changed) {
            state.phoneDigits = state.phoneDigits || phoneDigits;
            state.countryCode = country;
            state.metadata = {
                ...(state.metadata || {}),
                customerDraft: {
                    ...draft,
                    ...afterStatus,
                    updatedAt: new Date().toISOString()
                },
                adminPanelStatus: {
                    leadId: targetLeadId,
                    oldStatus,
                    status,
                    country,
                    syncedAt: new Date().toISOString()
                }
            };
            try {
                applyBuyLaterReminderFromDraft({
                    state,
                    draft: state.metadata.customerDraft,
                    status
                });
            } catch (error) {
                return res.status(400).json({ ok: false, error: error.message });
            }
            await state.save();
            await registerPanelAction({
                state,
                action: 'status_painel_unificado',
                label: 'Status alterado no Painel Unificado',
                detail: `${beforeStatus.status || 'sem_status'} -> ${status}`,
                phone: phoneDigits,
                before: beforeStatus,
                after: afterStatus
            });
        }

        return res.json({
            ok: true,
            status,
            contactStateId: state._id?.toString?.() || '',
            orderUpdated: false,
            orderSyncSkipped: 'v177_authenticated_human_required',
            stateChanged: statusTransition.changed,
            auditRecorded: statusTransition.changed
        });
    } catch (error) {
        console.error('[ADMIN_STATUS_SYNC] falha ao espelhar status:', error);
        return res.status(500).json({ ok: false, error: error.message });
    }
});

// Protect all WhatsApp routes (except status)
router.use(authMiddleware);

router.post(
    '/funnel-media-upload-binary',
    adminOnly,
    express.raw({ type: 'application/octet-stream', limit: PANEL_FUNNEL_MEDIA_UPLOAD_V153_MAX_BYTES }),
    (req, res) => {
        try {
            const result = persistPanelFunnelMediaUploadV153({
                bytes: req.body,
                fileName: req.get('X-File-Name') || '',
                label: req.get('X-File-Label') || '',
                mime: req.get('X-File-Mime') || ''
            });
            return res.status(201).json(result);
        } catch (error) {
            return res.status(Number(error?.statusCode || 500)).json({
                ok: false,
                error: error?.message || 'funnel_media_upload_failed'
            });
        }
    }
);

const latestByPhoneTail = (records = [], phoneSelector = () => '') => {
    const map = new Map();
    records.forEach((record) => {
        phoneTailCandidates(phoneSelector(record)).forEach((tail) => {
            if (!map.has(tail)) map.set(tail, record);
        });
    });
    return map;
};

const recordForPhoneTail = (map, phone = '') => phoneTailCandidates(phone)
    .sort((left, right) => right.length - left.length)
    .map((tail) => map.get(tail))
    .find(Boolean) || null;

router.get('/chat-labels', async (req, res) => {
    try {
        const country = normalizePanelCountry(req.query.country || 'EC');
        if (country !== 'EC') return res.json({ labels: [], generatedAt: new Date().toISOString() });
        const states = await ContactState.find({
            $or: [
                { countryCode: 'EC' },
                { phoneDigits: /^593/ },
                { 'metadata.customerDraft.phone': /^\+?593/ }
            ]
        }).sort({ updatedAt: -1 }).limit(700).lean();
        const phones = [...new Set(states
            .map((state) => realPhoneFromState(state) || digitsOnly(state.metadata?.customerDraft?.phone))
            .filter((phone) => phone.startsWith('593') && phone.length >= 11))];
        if (!phones.length) return res.json({ labels: [], generatedAt: new Date().toISOString() });
        const tails = [...new Set(phones.flatMap(phoneTailCandidates))];
        const phoneConditions = tails.map((tail) => ({ 'customer.phone': { $regex: `${tail}$` } }));
        const shipmentConditions = tails.map((tail) => ({ 'client.phone': { $regex: `${tail}$` } }));
        const [orders, shipments, contactSyncs] = await Promise.all([
            Order.find({ country: 'EC', $or: phoneConditions })
                .sort({ updatedAt: -1, entryAt: -1, createdAt: -1 }).limit(1000).lean(),
            Shipment.find({ country: 'EC', $or: shipmentConditions })
                .sort({ 'logistics.lastStatusAt': -1, updatedAt: -1, createdAt: -1 }).limit(1000).lean(),
            GoogleContactSync.find({ phoneDigits: { $in: phones } }).lean().catch(() => [])
        ]);
        const orderMap = latestByPhoneTail(orders, (order) => order.customer?.phone);
        const shipmentMap = latestByPhoneTail(shipments, (shipment) => shipment.client?.phone);
        const syncMap = new Map(contactSyncs.map((sync) => [sync.phoneDigits, sync]));
        const seen = new Set();
        const labels = [];
        for (const state of states) {
            const phone = realPhoneFromState(state) || digitsOnly(state.metadata?.customerDraft?.phone);
            if (!phone.startsWith('593') || seen.has(phone)) continue;
            seen.add(phone);
            const order = recordForPhoneTail(orderMap, phone);
            const phoneShipment = recordForPhoneTail(shipmentMap, phone);
            const shipment = order?.orderId
                ? (shipments.find((candidate) => candidate.orderId === order.orderId) || phoneShipment)
                : phoneShipment;
            const operationalStatus = resolveOperationalChatStatus({ contactState: state, order, shipment });
            labels.push({
                phone,
                name: order?.customer?.name
                    || state.metadata?.customerDraft?.name
                    || state.metadata?.profileName
                    || phone,
                operationalStatus,
                googleContactSync: publicGoogleContactSync(syncMap.get(phone) || null),
                updatedAt: operationalStatus.updatedAt || state.updatedAt || state.createdAt
            });
        }
        return res.json({ labels, generatedAt: new Date().toISOString() });
    } catch (error) {
        console.error('[WHATSAPP_LABELS] falha ao listar etiquetas:', error);
        return res.status(500).json({ error: 'Falha ao carregar etiquetas operacionais.' });
    }
});

router.patch('/chat-labels/:phone', async (req, res) => {
    try {
        const phoneDigits = digitsOnly(req.params.phone);
        if (!phoneDigits.startsWith('593') || phoneDigits.length < 11) {
            return res.status(400).json({ error: 'Etiqueta permitida somente para cliente real EC.' });
        }
        const overrideStatus = req.body?.overrideStatus === null
            ? ''
            : String(req.body?.overrideStatus || '').trim().toLowerCase();
        if (overrideStatus && !isOperationalChatStatusKey(overrideStatus)) {
            return res.status(400).json({ error: 'Status operacional invalido.' });
        }
        const state = await findOrCreateContactState(phoneDigits);
        const before = state.metadata?.whatsappLabelOverride?.key || '';
        const metadata = { ...(state.metadata || {}) };
        if (overrideStatus) {
            metadata.whatsappLabelOverride = {
                key: overrideStatus,
                updatedAt: new Date().toISOString(),
                updatedBy: req.user?.email || req.user?.name || 'operador'
            };
        } else {
            delete metadata.whatsappLabelOverride;
        }
        state.metadata = metadata;
        state.markModified('metadata');
        await state.save();
        const operationalStatus = resolveOperationalChatStatus({ contactState: state });
        await AutomationRun.create({
            kind: 'whatsapp_label_override',
            requestedBy: req.user?.email || req.user?.name || 'operador',
            payload: { phoneDigits, before, after: overrideStatus || 'automatico' }
        });
        return res.json({ success: true, operationalStatus });
    } catch (error) {
        console.error('[WHATSAPP_LABELS] falha ao alterar etiqueta:', error);
        return res.status(500).json({ error: 'Falha ao salvar ajuste da etiqueta.' });
    }
});

router.get('/sessions', adminOnly, (req, res) => {
    res.json({
        transportMode: ecTransportMode(),
        defaultSessionId: process.env.WHATSAPP_DEFAULT_SESSION_ID || 'default',
        sessions: getAllStatuses()
    });
});

router.get('/connection-workload', adminOnly, async (req, res) => {
    try {
        const country = normalizePanelCountry(req.query.country || 'EC');
        const workload = await buildConnectionWorkload({ country });
        return res.json({ ok: true, ...workload });
    } catch (error) {
        console.error('[CONNECTION_WORKLOAD] falha ao calcular camada operacional:', error);
        return res.status(500).json({ error: error.message });
    }
});

router.get('/sender-pool', adminOnly, (_req, res) => {
    res.json(getSenderPoolStatus());
});

router.get('/dashboard-metrics', async (req, res) => {
    try {
        const country = normalizePanelCountry(req.query.country);
        const now = new Date();
        const startOfDay = new Date(now);
        startOfDay.setHours(0, 0, 0, 0);
        const startOfWeek = new Date(now);
        startOfWeek.setDate(now.getDate() - 6);
        startOfWeek.setHours(0, 0, 0, 0);
        const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
        const closedStatuses = ['confirmed', 'processing', 'shipped', 'delivered'];

        const contactQuery = scopedContactQuery({ country, sessionId: req.query.sessionId });
        const orderQuery = { country };
        const [contacts, orders] = await Promise.all([
            ContactState.find(contactQuery, {
                createdAt: 1,
                updatedAt: 1,
                firstInboundAt: 1,
                lastInboundAt: 1,
                lastOutboundAt: 1,
                human: 1,
                chatId: 1,
                phoneDigits: 1,
                conversationBucket: 1,
                metadata: 1
            }).lean(),
            Order.find({
                ...orderQuery,
                $or: [
                    { createdAt: { $gte: startOfMonth } },
                    { updatedAt: { $gte: startOfMonth } },
                    { status: { $in: closedStatuses } }
                ]
            }, { createdAt: 1, updatedAt: 1, status: 1, total: 1 }).lean()
        ]);

        const contactDate = (contact, kind) => {
            if (kind === 'entered') return new Date(contact.firstInboundAt || contact.createdAt || 0);
            return new Date(contact.lastInboundAt || contact.lastOutboundAt || contact.updatedAt || contact.createdAt || 0);
        };
        const inPeriod = (date, start) => date instanceof Date && !Number.isNaN(date.getTime()) && date >= start;
        const realContacts = contacts.filter((contact) => realPhoneFromState(contact)
            && digitsOnly(realPhoneFromState(contact)) !== '5515998038637');
        const commercialContacts = realContacts.filter((contact) => (
            conversationBucketPanelView(contact).value !== EC_CONVERSATION_BUCKETS.ENGAGEMENT
        ));
        const contactCounts = (start) => ({
            entered: commercialContacts.filter((contact) => inPeriod(contactDate(contact, 'entered'), start)).length,
            active: commercialContacts.filter((contact) => inPeriod(contactDate(contact, 'active'), start)).length
        });
        const orderCounts = (start) => {
            const periodOrders = orders.filter((order) => (
                closedStatuses.includes(String(order.status || '').toLowerCase())
                && inPeriod(new Date(order.updatedAt || order.createdAt || 0), start)
            ));
            return {
                closed: periodOrders.length,
                revenue: periodOrders.reduce((sum, order) => sum + (Number(order.total) || 0), 0)
            };
        };
        const vslCounts = async (start) => {
            const [visitors, clicks, leads] = await Promise.all([
                VslVisit.countDocuments({
                    country,
                    $or: [
                        { firstSeenAt: { $gte: start } },
                        { createdAt: { $gte: start } }
                    ]
                }),
                VslVisit.countDocuments({ country, lastClickAt: { $gte: start } }),
                VslVisit.countDocuments({ country, metaLeadSentAt: { $gte: start } })
            ]);
            return {
                vslVisitors: visitors,
                vslClicks: clicks,
                vslLeads: leads
            };
        };
        const [todayVsl, weekVsl, monthVsl] = await Promise.all([
            vslCounts(startOfDay),
            vslCounts(startOfWeek),
            vslCounts(startOfMonth)
        ]);
        const periodCounts = (start, vsl) => {
            const contactsInPeriod = contactCounts(start);
            return {
                ...contactsInPeriod,
                ...orderCounts(start),
                ...vsl,
                totalEntries: Math.max(contactsInPeriod.entered, vsl.vslClicks || 0, vsl.vslLeads || 0)
            };
        };
        res.json({
            country,
            generatedAt: now.toISOString(),
            totalClients: realContacts.length,
            manualNow: realContacts.filter((contact) => contact.human?.mode === 'manual').length,
            commercialTotalClients: commercialContacts.length,
            commercialManualNow: commercialContacts.filter((contact) => contact.human?.mode === 'manual').length,
            today: periodCounts(startOfDay, todayVsl),
            week: periodCounts(startOfWeek, weekVsl),
            month: periodCounts(startOfMonth, monthVsl)
        });
    } catch (error) {
        console.error('Dashboard metrics error:', error);
        res.status(500).json({ error: 'Failed to fetch dashboard metrics' });
    }
});

router.post('/chats/action', ecPanelStatusAuthenticatedActionV177, async (req, res) => {
    try {
        const action = normalizeManualAction(req.body?.action);
        if (!MANUAL_ACTION_TAGS[action]) {
            return res.status(400).json({ error: 'Acao invalida' });
        }
        const chatId = String(req.body?.chatId || '').trim();
        const phone = String(req.body?.phone || '').trim();
        const country = normalizePanelCountry(req.body?.country || 'EC');
        const state = await findOrCreateContactStateForPanel({ chatId, phone, country });
        await registerPanelAction({
            state,
            action,
            label: MANUAL_ACTION_TAGS[action],
            by: req.user?.name || req.user?.email || '',
            chatId,
            phone
        });
        await state.save();
        res.json({
            success: true,
            tags: state.tags,
            action: state.metadata.lastManualAction
        });
    } catch (error) {
        console.error('Chat action tag error:', error);
        res.status(500).json({ error: error.message || 'Failed to update chat action' });
    }
});

router.post('/chats/bucket', ecPanelStatusAuthenticatedActionV177, async (req, res) => {
    try {
        const bucket = String(req.body?.bucket || '').trim().toLowerCase();
        if (!Object.values(EC_CONVERSATION_BUCKETS).includes(bucket)) {
            return res.status(400).json({ error: 'Fila operacional invalida' });
        }
        const chatId = String(req.body?.chatId || '').trim();
        const phone = String(req.body?.phone || '').trim();
        const country = normalizePanelCountry(req.body?.country || 'EC');
        const state = await findOrCreateContactStateForPanel({ chatId, phone, country });
        const result = await setEcConversationBucketManually({
            state,
            bucket,
            by: req.user?.name || req.user?.email || '',
            source: 'panel_bucket_selection'
        });
        await registerPanelAction({
            state: result.state,
            action: `fila_${bucket}`,
            label: `Fila ${bucket}`,
            by: req.user?.name || req.user?.email || '',
            detail: `Conversa movida manualmente para ${bucket}.`,
            chatId,
            phone
        });
        await result.state.save();
        return res.json({
            success: true,
            conversationBucket: conversationBucketPanelView(result.state),
            classification: {
                bucket: result.classification.bucket,
                score: result.classification.score,
                confidence: result.classification.confidence,
                reasons: result.classification.reasons,
                hardExclusions: result.classification.hardExclusions
            }
        });
    } catch (error) {
        if (error?.code === 'ENGAGEMENT_BLOCKED' || error?.code === 'ORDERS_BUCKET_REQUIRES_OBLIGATION') {
            return res.status(409).json({
                error: error.message,
                code: error.code,
                classification: error.classification ? {
                    bucket: error.classification.bucket,
                    score: error.classification.score,
                    confidence: error.classification.confidence,
                    reasons: error.classification.reasons,
                    hardExclusions: error.classification.hardExclusions
                } : null
            });
        }
        console.error('Chat bucket update error:', error);
        return res.status(500).json({ error: error.message || 'Failed to update conversation bucket' });
    }
});

router.get('/engagement/audit', async (req, res) => {
    try {
        const state = await findEcContactState({
            phone: String(req.query.phone || ''),
            chatId: String(req.query.chatId || '')
        });
        if (!state) return res.status(404).json({ error: 'Contato nao encontrado' });
        const classification = await auditEcConversationContact(state);
        return res.json({
            contact: {
                phone: state.phoneDigits || '',
                chatId: state.chatId || '',
                name: state.metadata?.customerDraft?.name || state.metadata?.profileName || '',
                currentBucket: conversationBucketPanelView(state)
            },
            classification,
            policy: ecEngagementReplyPolicy()
        });
    } catch (error) {
        console.error('Engagement read-only audit error:', error);
        return res.status(500).json({ error: error.message || 'Failed to audit engagement contact' });
    }
});

router.post('/sessions/:sessionId/start', adminOnly, async (req, res) => {
    try {
        const sessionId = registerWhatsAppSession(req.params.sessionId);
        await startWhatsApp(sessionId);
        res.json({ success: true, session: getStatus(sessionId) });
    } catch (error) {
        console.error('Start WhatsApp session error:', error);
        res.status(500).json({ error: error.message || 'Failed to start session' });
    }
});

router.post('/sessions/:sessionId/disconnect', adminOnly, async (req, res) => {
    try {
        const sessionId = registerWhatsAppSession(req.params.sessionId);
        const logout = String(req.body?.logout ?? 'true').toLowerCase() !== 'false';
        const session = await disconnectWhatsApp(sessionId, { logout });
        res.json({ success: true, session });
    } catch (error) {
        console.error('Disconnect WhatsApp session error:', error);
        res.status(500).json({ error: error.message || 'Failed to disconnect session' });
    }
});

// GET /api/whatsapp/chats/search
// Consulta historica separada do lote rapido. A rota e estritamente read-only:
// nao cria ContactState, pedido, Shipment ou qualquer espelho administrativo.
router.get('/chats/search', async (req, res) => {
    try {
        const result = await searchPanelCustomersGlobally({
            query: req.query.q || '',
            limit: req.query.limit || 8
        });
        res.set('Cache-Control', 'no-store');
        return res.json(result);
    } catch (error) {
        console.error('Global customer search error:', error);
        return res.status(500).json({
            error: 'Failed to search historical customers',
            code: 'PANEL_GLOBAL_SEARCH_FAILED'
        });
    }
});

// GET /api/whatsapp/chats
router.get('/chats', async (req, res) => {
    try {
        const onlyLinked = String(req.query.onlyLinked || '').toLowerCase() === 'true' || String(req.query.onlyLinked || '') === '1';
        const fastMode = String(req.query.fast || '').toLowerCase() === 'true' || String(req.query.fast || '') === '1';
        const countryFilter = normalizePanelCountry(req.query.country);
        const pictureSock = fastMode ? null : getSock(req.query.sessionId);
        const pendingVslPreleads = countryFilter === 'EC' && !onlyLinked
            ? await listPendingVslPreleadPanelChats({ country: 'EC', limit: fastMode ? 80 : 120 }).catch(() => [])
            : [];

        const buildPhoneKeys = ({ digits, country }) => {
            const d = String(digits || '').replace(/\D/g, '');
            const keys = new Set();
            const inferredCountry = inferCountryFromPhoneDigits(d, country);
            const last10 = d.length >= 10 ? d.slice(-10) : '';
            const last9 = d.length >= 9 ? d.slice(-9) : '';
            if (last10) keys.add(last10);
            if (!last10 && last9) keys.add(last9);
            if (inferredCountry === 'EC' && last10) keys.add(`593${last10}`);
            if (d.length >= 10 && d.length <= 15) keys.add(d);
            return Array.from(keys);
        };

        const fuzzyDigitsPattern = (digits) => {
            const d = String(digits || '').replace(/\D/g, '');
            if (!d) return null;
            return d.split('').join('\\D*');
        };

        const usableChatId = (value) => {
            const id = String(value || '');
            if (!id || id === 'bot' || !isValidPanelChatId(id)) return null;
            return id;
        };

        const conversations = new Map();
        const addConversationId = (message, rawId) => {
            const id = usableChatId(rawId);
            if (!id) return;
            const idDigits = digitsOnly(id);
            const rawPeerPhone = digitsOnly(message.peerPhone);
            const peerPhone = id.endsWith('@lid') && rawPeerPhone === idDigits ? '' : rawPeerPhone;
            const key = peerPhone || id;
            if (!conversations.has(key)) {
                conversations.set(key, {
                    key,
                    phone: peerPhone,
                    ids: new Set(),
                    primaryId: id,
                    timestamp: message.timestamp || 0
                });
            }

            const conversation = conversations.get(key);
            conversation.ids.add(id);
            if (peerPhone && !conversation.phone) conversation.phone = peerPhone;
            if ((message.timestamp || 0) >= (conversation.timestamp || 0)) {
                conversation.primaryId = id;
                conversation.timestamp = message.timestamp || 0;
            }
        };

        const recentStateQuery = scopedContactQuery({ country: countryFilter, sessionId: req.query.sessionId });
        let recentStates = await ContactState.find(
            recentStateQuery,
            {
                chatId: 1,
                phoneDigits: 1,
                countryCode: 1,
                assignedAgent: 1,
                tags: 1,
                human: 1,
                conversationBucket: 1,
                engagementAutomation: 1,
                firstInboundAt: 1,
                lastInboundAt: 1,
                lastOutboundAt: 1,
                createdAt: 1,
                updatedAt: 1,
                metadata: 1
            }
        )
            .sort({ updatedAt: -1 })
            .limit(fastMode ? 180 : 500)
            .lean()
            .catch(() => []);

        if (countryFilter === 'EC') {
            const classifiedQueueStates = await ContactState.find(
                {
                    countryCode: 'EC',
                    $or: [
                        { 'conversationBucket.value': { $in: [EC_CONVERSATION_BUCKETS.ENGAGEMENT, EC_CONVERSATION_BUCKETS.REVIEW, EC_CONVERSATION_BUCKETS.ORDERS] } },
                        { tags: { $in: ['warmup:allowed', 'warmup:risk', 'conversation:engagement', 'conversation:review', 'conversation:orders'] } }
                    ]
                },
                {
                    chatId: 1,
                    phoneDigits: 1,
                    countryCode: 1,
                    assignedAgent: 1,
                    tags: 1,
                    human: 1,
                    conversationBucket: 1,
                    engagementAutomation: 1,
                    firstInboundAt: 1,
                    lastInboundAt: 1,
                    lastOutboundAt: 1,
                    createdAt: 1,
                    updatedAt: 1,
                    metadata: 1
                }
            )
                .sort({ 'conversationBucket.classifiedAt': -1, updatedAt: -1 })
                .limit(350)
                .lean()
                .catch(() => []);
            const mergedStates = new Map();
            [...classifiedQueueStates, ...recentStates].forEach((state) => {
                const phone = realPhoneFromState(state) || digitsOnly(state.phoneDigits);
                const key = state.chatId || phone;
                if (!key || mergedStates.has(key)) return;
                mergedStates.set(key, state);
            });
            recentStates = [...mergedStates.values()];
        }

        const pinnedPanelPhones = countryFilter ? scopedPanelPhones(countryFilter) : [];
        if (countryFilter === 'EC' && pinnedPanelPhones.length) {
            const pinnedPanelStates = await ContactState.find(
                {
                    chatId: { $exists: true, $nin: ['', 'status@broadcast'], $not: /@g\.us$/ },
                    $or: [
                        { phoneDigits: { $in: pinnedPanelPhones } },
                        { 'metadata.lastSenderPn': { $in: pinnedPanelPhones } },
                        { 'metadata.customerDraft.phone': { $in: pinnedPanelPhones } },
                        { 'metadata.operationalPanelPhone': true },
                        { 'metadata.testOnly': true },
                        { tags: { $in: ['NUMERO_OPERACIONAL', 'TESTE_ENVIO', 'BR_OPERACIONAL', 'NAO_CLIENTE'] } }
                    ]
                },
                {
                    chatId: 1,
                    phoneDigits: 1,
                    countryCode: 1,
                    assignedAgent: 1,
                    tags: 1,
                    human: 1,
                    conversationBucket: 1,
                    engagementAutomation: 1,
                    firstInboundAt: 1,
                    lastInboundAt: 1,
                    lastOutboundAt: 1,
                    createdAt: 1,
                    updatedAt: 1,
                    metadata: 1
                }
            )
                .sort({ updatedAt: -1 })
                .limit(80)
                .lean()
                .catch(() => []);
            const byChatOrPhone = new Map();
            [...pinnedPanelStates, ...recentStates].forEach((state) => {
                const phone = realPhoneFromState(state) || digitsOnly(state.phoneDigits);
                const key = state.chatId || phone;
                if (!key || byChatOrPhone.has(key)) return;
                byChatOrPhone.set(key, state);
            });
            recentStates = [...byChatOrPhone.values()];
        }

        recentStates.forEach((state) => {
            const realPhone = realPhoneFromState(state);
            if (!realPhone) return;
            addConversationId({
                peerPhone: realPhone,
                timestamp: state.updatedAt ? Math.floor(new Date(state.updatedAt).getTime() / 1000) : 0
            }, state.chatId);
        });

        const byPrimaryId = new Map();
        for (const [key, conversation] of Array.from(conversations.entries())) {
            const primaryId = conversation.primaryId;
            if (!primaryId) continue;
            const existing = byPrimaryId.get(primaryId);
            if (!existing) {
                byPrimaryId.set(primaryId, { key, conversation });
                continue;
            }

            conversation.ids.forEach((id) => existing.conversation.ids.add(id));
            if (!existing.conversation.phone && conversation.phone) existing.conversation.phone = conversation.phone;
            if ((conversation.timestamp || 0) > (existing.conversation.timestamp || 0)) {
                existing.conversation.timestamp = conversation.timestamp || 0;
            }
            conversations.delete(key);
        }

        for (const [key, conversation] of Array.from(conversations.entries())) {
            if (conversation.phone) continue;
            if (fastMode) {
                conversations.delete(key);
                continue;
            }
            const lidIds = Array.from(conversation.ids).filter((id) => String(id).endsWith('@lid'));
            if (!lidIds.length) continue;

            const stateByLid = await ContactState.findOne({ chatId: { $in: lidIds } }).lean().catch(() => null);
            const messageWithPhone = await Message.findOne(withVisiblePanelMessages({
                $or: lidIds.flatMap((id) => ([{ chatId: id }, { from: id }, { to: id }])),
                peerPhone: { $exists: true, $ne: '' }
            })).sort({ timestamp: -1 }).lean().catch(() => null);
            const resolvedPhone = realPhoneFromState(stateByLid || {}) || digitsOnly(messageWithPhone?.peerPhone);
            if (!resolvedPhone) continue;

            const target = conversations.get(resolvedPhone);
            conversations.delete(key);
            if (target) {
                conversation.ids.forEach((id) => target.ids.add(id));
                if ((conversation.timestamp || 0) > (target.timestamp || 0)) {
                    target.primaryId = conversation.primaryId;
                    target.timestamp = conversation.timestamp || 0;
                }
            } else {
                conversation.key = resolvedPhone;
                conversation.phone = resolvedPhone;
                conversations.set(resolvedPhone, conversation);
            }
        }

        const allChats = Array.from(conversations.values())
            .filter((conversation) => usableChatId(conversation.primaryId) && !String(conversation.primaryId).includes('@g.us') && conversation.phone)
            .map((conversation) => ({
                conversationKey: conversation.key,
                linkedIds: Array.from(conversation.ids),
                phoneHint: conversation.phone,
                id: {
                    _serialized: conversation.primaryId,
                    user: conversation.phone || String(conversation.primaryId).replace(/\D/g, '') || conversation.primaryId
                },
                name: null,
                lastMessage: null,
                isGroup: String(conversation.primaryId).includes('@g.us')
            }));

        if (fastMode) {
            const statesByPhone = new Map();
            const statesByChatId = new Map();
            const readMarkerByPhone = new Map();
            const readMarkerByChatId = new Map();
            recentStates.forEach((state) => {
                const phone = realPhoneFromState(state);
                if (phone && !statesByPhone.has(phone)) statesByPhone.set(phone, state);
                if (state.chatId && !statesByChatId.has(state.chatId)) statesByChatId.set(state.chatId, state);
                const readMarker = panelLastReadMarkerSeconds([state]);
                if (phone) readMarkerByPhone.set(phone, Math.max(readMarkerByPhone.get(phone) || 0, readMarker));
                if (state.chatId) readMarkerByChatId.set(state.chatId, Math.max(readMarkerByChatId.get(state.chatId) || 0, readMarker));
            });

            const recentMessages = await Message.find(withVisiblePanelMessages({
                chatId: { $exists: true, $nin: ['', 'status@broadcast'], $not: /@g\.us$/ }
            }), {
                body: 1,
                timestamp: 1,
                isFromMe: 1,
                type: 1,
                chatId: 1,
                from: 1,
                to: 1,
                peerPhone: 1,
                notifyName: 1
            })
                .sort({ timestamp: -1, createdAt: -1 })
                .limit(700)
                .lean()
                .catch(() => []);

            const lastMessageByKey = new Map();
            const unreadCountByKey = new Map();
            const inboundMessageTimesByKey = new Map();
            const lastOutboundAtByKey = new Map();
            const fastContactStateForChat = (chat) => {
                const phone = digitsOnly(chat.phoneHint || chat.id?.user);
                return statesByPhone.get(phone) || statesByChatId.get(chat.id?._serialized) || null;
            };
            const fastReadMarkerForChat = (chat) => {
                const phone = digitsOnly(chat.phoneHint || chat.id?.user);
                return Math.max(
                    readMarkerByPhone.get(phone) || 0,
                    readMarkerByChatId.get(chat.id?._serialized) || 0,
                    ...(Array.isArray(chat.linkedIds) ? chat.linkedIds.map((id) => readMarkerByChatId.get(id) || 0) : [])
                );
            };
            const messageBelongsToFastChat = (message, chat) => {
                const peerPhone = digitsOnly(message.peerPhone);
                const ids = [message.chatId, message.from, message.to].filter(Boolean);
                const chatPhone = digitsOnly(chat.phoneHint || chat.id?.user);
                return (peerPhone && chatPhone && peerPhone === chatPhone)
                    || ids.some((id) => chat.linkedIds.includes(id));
            };
            recentMessages.forEach((message) => {
                for (const chat of allChats) {
                    if (!messageBelongsToFastChat(message, chat)) continue;
                    if (!lastMessageByKey.has(chat.conversationKey)) {
                        lastMessageByKey.set(chat.conversationKey, message);
                    }
                    const messageAt = Number(message.timestamp || 0);
                    if (message.isFromMe) {
                        lastOutboundAtByKey.set(
                            chat.conversationKey,
                            Math.max(lastOutboundAtByKey.get(chat.conversationKey) || 0, messageAt)
                        );
                        continue;
                    }
                    if (messageAt > 0) {
                        const inboundTimes = inboundMessageTimesByKey.get(chat.conversationKey) || [];
                        inboundTimes.push(messageAt);
                        inboundMessageTimesByKey.set(chat.conversationKey, inboundTimes);
                    }
                    const panelLastReadAt = fastReadMarkerForChat(chat);
                    if (Number(message.timestamp || 0) > panelLastReadAt) {
                        unreadCountByKey.set(
                            chat.conversationKey,
                            (unreadCountByKey.get(chat.conversationKey) || 0) + 1
                        );
                    }
                }
            });
            const unansweredCountByKey = new Map();
            inboundMessageTimesByKey.forEach((inboundTimes, conversationKey) => {
                const lastOutboundAt = lastOutboundAtByKey.get(conversationKey) || 0;
                const chat = allChats.find((item) => item.conversationKey === conversationKey);
                const handledThrough = panelHandledThroughSeconds({
                    states: chat ? [fastContactStateForChat(chat)] : [],
                    readThrough: chat ? fastReadMarkerForChat(chat) : 0,
                    lastOutboundAt
                });
                const unansweredCount = inboundTimes.filter((timestamp) => timestamp > handledThrough).length;
                if (unansweredCount > 0) unansweredCountByKey.set(conversationKey, unansweredCount);
            });

            const ecPhoneTails = [...new Set(allChats
                .map((chat) => digitsOnly(chat.phoneHint || chat.id?.user))
                .filter((phone) => countryPrefixFromDigits(phone) === 'EC')
                .flatMap(phoneTailCandidates))];
            const operationalOrders = ecPhoneTails.length
                ? await Order.find({
                    country: 'EC',
                    $or: ecPhoneTails.map((tail) => ({ 'customer.phone': { $regex: `${tail}$` } }))
                })
                    .sort({ entryAt: -1, createdAt: -1 })
                    .limit(300)
                    .lean()
                    .catch(() => [])
                : [];
            const activeShipments = ecPhoneTails.length
                ? await Shipment.find({
                    country: 'EC',
                    $or: ecPhoneTails.map((tail) => ({ 'client.phone': { $regex: `${tail}$` } }))
                })
                    .sort({ 'logistics.lastStatusAt': -1, updatedAt: -1, createdAt: -1 })
                    .limit(300)
                    .lean()
                    .catch(() => [])
                : [];
            const activePanelShipments = activeShipments.filter(isPanelActiveShipment);
            const shipmentByOrderId = new Map();
            activeShipments.forEach((shipment) => {
                const orderId = String(shipment?.orderId || '').trim();
                if (orderId && !shipmentByOrderId.has(orderId)) shipmentByOrderId.set(orderId, shipment);
            });
            const shipmentOrderIds = [...new Set(activeShipments.map((shipment) => shipment.orderId).filter(Boolean))];
            const shipmentOrders = shipmentOrderIds.length
                ? await Order.find({ country: 'EC', orderId: { $in: shipmentOrderIds } }).lean().catch(() => [])
                : [];
            const orderById = new Map(
                [...operationalOrders, ...shipmentOrders]
                    .filter((order) => order?.orderId)
                    .map((order) => [order.orderId, order])
            );
            const shipmentBackedOrderByPhoneTail = new Map();
            activePanelShipments.forEach((shipment) => {
                const order = orderById.get(shipment.orderId);
                if (!order || ['cancelled', 'returned'].includes(String(order.status || '').toLowerCase())) return;
                phoneTailCandidates(shipment.client?.phone || order.customer?.phone).forEach((tail) => {
                    if (!shipmentBackedOrderByPhoneTail.has(tail)) shipmentBackedOrderByPhoneTail.set(tail, order);
                });
            });
            const orderByPhoneTail = new Map();
            operationalOrders.forEach((order) => {
                phoneTailCandidates(order.customer?.phone).forEach((tail) => {
                    if (!orderByPhoneTail.has(tail)) orderByPhoneTail.set(tail, order);
                });
            });
            const orderForFastPhone = (phone = '') => {
                const candidates = phoneTailCandidates(phone).sort((a, b) => b.length - a.length);
                return candidates.map((tail) => shipmentBackedOrderByPhoneTail.get(tail)).find(Boolean)
                    || candidates.map((tail) => orderByPhoneTail.get(tail)).find(Boolean)
                    || null;
            };
            const relatedOrdersByPhoneTail = new Map();
            [...operationalOrders, ...shipmentOrders].forEach((order) => {
                phoneTailCandidates(order?.customer?.phone).forEach((tail) => {
                    const list = relatedOrdersByPhoneTail.get(tail) || [];
                    if (!list.some((item) => item?.orderId === order?.orderId)) list.push(order);
                    relatedOrdersByPhoneTail.set(tail, list);
                });
            });
            const relatedShipmentsByPhoneTail = new Map();
            activeShipments.forEach((shipment) => {
                phoneTailCandidates(shipment?.client?.phone).forEach((tail) => {
                    const list = relatedShipmentsByPhoneTail.get(tail) || [];
                    if (!list.some((item) => item?.orderId === shipment?.orderId)) list.push(shipment);
                    relatedShipmentsByPhoneTail.set(tail, list);
                });
            });
            const relatedEntitiesForFastPhone = (phone = '') => {
                const tails = phoneTailCandidates(phone).sort((a, b) => b.length - a.length);
                const orders = [];
                const shipments = [];
                tails.forEach((tail) => {
                    (relatedOrdersByPhoneTail.get(tail) || []).forEach((order) => {
                        if (!orders.some((item) => item?.orderId === order?.orderId)) orders.push(order);
                    });
                    (relatedShipmentsByPhoneTail.get(tail) || []).forEach((shipment) => {
                        if (!shipments.some((item) => item?.orderId === shipment?.orderId)) shipments.push(shipment);
                    });
                });
                return { orders, shipments };
            };

            const fastChats = (await Promise.all(allChats.map(async (c) => {
                const phoneDigits = digitsOnly(c.phoneHint || c.id.user);
                const contactState = fastContactStateForChat(c);
                const customerDraft = contactState?.metadata?.customerDraft || {};
                const lastMessage = lastMessageByKey.get(c.conversationKey) || null;
                const relatedEntities = countryPrefixFromDigits(phoneDigits) === 'EC'
                    ? relatedEntitiesForFastPhone(phoneDigits)
                    : { orders: [], shipments: [] };
                const fallbackOrder = countryPrefixFromDigits(phoneDigits) === 'EC' ? orderForFastPhone(phoneDigits) : null;
                if (fallbackOrder && !relatedEntities.orders.some((item) => item?.orderId === fallbackOrder.orderId)) {
                    relatedEntities.orders.push(fallbackOrder);
                }
                const readModel = projectPanelCustomerReadModel({
                    contactState,
                    orders: relatedEntities.orders,
                    shipments: relatedEntities.shipments,
                    lastMessage,
                    fallbackName: c.name || c.id.user,
                    fallbackPhone: c.phoneHint || c.id.user,
                    includeCustomerDataResolution: false
                });
                const order = readModel.order;
                const selectedShipment = readModel.shipment;
                const orderLifecycle = panelOrderLifecycle({
                    order,
                    shipment: selectedShipment
                });
                const contactEntryAt = stableContactEntryAt(contactState);
                const orderEntryAt = stableOrderEntryAt(order);
                const fallbackActivityAt = lastMessage?.timestamp ? new Date(lastMessage.timestamp * 1000) : null;
                const entryAt = earliestDateValue(orderEntryAt, contactEntryAt)
                    || orderEntryAt
                    || contactEntryAt
                    || fallbackActivityAt;
                const lastRelevantConversationActivityAt = lastRelevantConversationActivityAtV146({
                    lastMessage,
                    contactState
                });
                const productContext = await panelProductContextForChat({
                    contactState,
                    order,
                    customerDraft: readModel.customerDraft || customerDraft,
                    lastMessage,
                    phoneDigits,
                    persistChanges: false
                });
                const panelDraft = {
                    ...(readModel.customerDraft || customerDraft),
                    ...(productContext.customerDraft || {})
                };
                return {
                    id: c.id._serialized,
                    name: readModel.displayName,
                    contactName: readModel.conversationName,
                    officialOrderName: readModel.officialOrderName,
                    identityDiffers: readModel.identityDiffers,
                    phone: readModel.phone || panelDraft.phone || c.phoneHint || c.id.user,
                    entryAt,
                    firstInboundAt: contactState?.firstInboundAt || null,
                    lastInboundAt: contactState?.lastInboundAt || null,
                    lastOutboundAt: contactState?.lastOutboundAt || null,
                    lastActivityAt: lastRelevantConversationActivityAt,
                    createdAt: contactState?.createdAt || null,
                    updatedAt: contactState?.updatedAt || null,
                    manuallyCreatedAt: contactState?.metadata?.manuallyCreatedAt || null,
                    panelLastReadAt: contactState?.metadata?.panelLastReadAt || null,
                    profilePictureUrl: String(contactState?.metadata?.profilePictureUrl || ''),
                    unreadCount: unreadCountByKey.get(c.conversationKey) || 0,
                    unansweredCount: unansweredCountByKey.get(c.conversationKey) || 0,
                    lastMessage: lastMessage ? {
                        body: lastMessage.body,
                        timestamp: lastMessage.timestamp,
                        isFromMe: lastMessage.isFromMe,
                        type: lastMessage.type
                    } : null,
                    isGroup: c.isGroup,
                    country: contactState?.countryCode || null,
                    city: panelDraft.city || null,
                    province: panelDraft.province || null,
                    address: panelDraft.address || null,
                    reference: panelDraft.reference || null,
                    deliveryMode: panelDraft.deliveryMode || null,
                    agencyId: panelDraft.agencyId || null,
                    agencyName: panelDraft.agencyName || null,
                    flowDataOk: panelDraft.flowDataOk || {},
                    orderId: panelDraft.orderId || readModel.selectedOrderId || null,
                    orderStatus: readModel.orderStatus,
                    operationalStatus: readModel.operationalStatus,
                    logistics: readModel.logistics,
                    orderCandidateCount: readModel.orderCandidateCount,
                    selectionReason: readModel.selectionReason,
                    historicalOrderId: readModel.historicalOrderId || orderLifecycle.historicalOrderId || null,
                    previousDeliveredAt: orderLifecycle.previousDeliveredAt || null,
                    quantity: readModel.freshCommercialCycle ? (panelDraft.quantity ?? null) : (order?.package?.quantity ?? panelDraft.quantity ?? null),
                    packageLabel: order?.package?.label || null,
                    total: readModel.freshCommercialCycle ? (panelDraft.total ?? null) : (order?.total ?? panelDraft.total ?? null),
                    currency: order?.currency || null,
                    notes: contactState?.human?.note || '',
                    assignedAgent: panelHumanAgentId(contactState),
                    productKey: productContext.productKey || null,
                    productName: productContext.productName || null,
                    productMedia: productContext.productMedia || null,
                    vslProductKey: contactState?.metadata?.vslProductKey || null,
                    vslProductName: contactState?.metadata?.vslProductName || null,
                    vslPath: contactState?.metadata?.vslPath || null,
                    turkesteroneHybridLead: turkesteroneEcHybridPanelOffer(contactState?.metadata?.turkesteroneHybridLead),
                    identityConflict: contactState?.metadata?.identityConflict || null,
                    customerDraft: {
                        ...panelDraft,
                        dataResolution: readModel.customerDataResolution || null
                    },
                    tags: contactState?.tags || [],
                    human: contactState?.human || { mode: 'auto' },
                    conversationBucket: conversationBucketPanelView(contactState || {}, {
                        hasOperationalOrder: orderLifecycle.hasOperationalOrder
                    }),
                    zapiCapturedContact: contactState?.metadata?.zapiCapturedContact === true
                };
            })))
                .filter((c) => !c.isGroup && digitsOnly(c.phone).length >= 9)
                .filter((c) => !isLikelyWhatsAppGroupIdentifier(c.id) && !isLikelyWhatsAppGroupIdentifier(c.phone))
                .filter((c) => !countryFilter || isAllowedPanelPhoneForCountry(c.phone, countryFilter))
                .sort((a, b) => compareConversationRecencyV146(a, b) || stableChatEntryMs(b) - stableChatEntryMs(a));

            res.json(onlyLinked ? [] : dedupePanelChats([...pendingVslPreleads, ...fastChats]));
            return;
        }

        // Enrich chats with Order data
        const enrichedChats = await Promise.all(allChats.map(async (c) => {
            let phone = c.phoneHint || c.id.user; // default
            const isLid = c.id._serialized.endsWith('@lid');
            const linkedIds = Array.isArray(c.linkedIds) && c.linkedIds.length ? c.linkedIds : [c.id._serialized];
            const linkedConditions = linkedIds.flatMap((id) => ([
                { chatId: id },
                { from: id },
                { to: id }
            ]));
            const lastMessageForChat = await Message.findOne(withVisiblePanelMessages({
                $or: linkedConditions
            })).sort({ timestamp: -1 }).lean().catch(() => null);

            // If it's an LID, use the phone captured by the dispatcher instead of the opaque WhatsApp id.
            if (isLid) {
                const candidates = new Set();
                if (c.phoneHint) candidates.add(c.phoneHint);
                if (lastMessageForChat?.peerPhone) candidates.add(lastMessageForChat.peerPhone);
                const stateByLid = fastMode ? null : await ContactState.findOne({ chatId: { $in: linkedIds } }).lean().catch(() => null);
                if (stateByLid?.phoneDigits) candidates.add(stateByLid.phoneDigits);

                const found = Array.from(candidates)
                    .map((value) => String(value || '').replace(/\D/g, ''))
                    .find((value) => value.length >= 9);

                if (found) {
                    phone = found;
                }
            }

            const phoneDigits = String(phone || '').replace(/\D/g, '');
            const phoneCountryPrefix = countryPrefixFromDigits(phoneDigits);
            const keys = buildPhoneKeys({ digits: phoneDigits, country: countryFilter });

            const baseQuery = {};
            if (countryFilter) baseQuery.country = countryFilter;

            let order = null;
            const canMatchEcuadorOrder = phoneCountryPrefix !== 'BR';
            let shipmentCandidates = [];
            if (!fastMode && canMatchEcuadorOrder && keys.length) {
                const sortedKeys = [...keys].sort((a, b) => b.length - a.length);
                const orConditions = sortedKeys
                    .map((k) => fuzzyDigitsPattern(k))
                    .filter(Boolean)
                    .map((pattern) => ({ 'customer.phone': { $regex: `${pattern}\\D*$`, $options: 'i' } }));

                if (orConditions.length > 0) {
                    order = await Order.findOne({
                        ...baseQuery,
                        $or: orConditions
                    }).sort({ entryAt: -1, createdAt: -1 });
                }
            }
            if (!fastMode && canMatchEcuadorOrder && !order && keys.length) {
                const sortedKeys = [...keys].sort((a, b) => b.length - a.length);
                const orConditions = sortedKeys
                    .map((k) => fuzzyDigitsPattern(k))
                    .filter(Boolean)
                    .map((pattern) => ({ 'customer.phone': { $regex: pattern, $options: 'i' } }));

                if (orConditions.length > 0) {
                    order = await Order.findOne({
                        ...baseQuery,
                        $or: orConditions
                    }).sort({ entryAt: -1, createdAt: -1 });
                }
            }
            if (!fastMode && canMatchEcuadorOrder && keys.length) {
                const sortedKeys = [...keys].sort((a, b) => b.length - a.length);
                const shipmentConditions = sortedKeys
                    .map((k) => fuzzyDigitsPattern(k))
                    .filter(Boolean)
                    .map((pattern) => ({ 'client.phone': { $regex: `${pattern}\\D*$`, $options: 'i' } }));
                shipmentCandidates = shipmentConditions.length
                    ? await Shipment.find({
                        country: 'EC',
                        $or: shipmentConditions
                    })
                        .sort({ 'logistics.lastStatusAt': -1, updatedAt: -1, createdAt: -1 })
                        .limit(8)
                        .lean()
                        .catch(() => [])
                    : [];
                const activeShipment = shipmentCandidates.find(isPanelActiveShipment);
                if (activeShipment?.orderId && activeShipment.orderId !== order?.orderId) {
                    const shipmentOrder = await Order.findOne({
                        ...baseQuery,
                        orderId: activeShipment.orderId
                    }).lean().catch(() => null);
                    if (shipmentOrder && !['cancelled', 'returned'].includes(String(shipmentOrder.status || '').toLowerCase())) {
                        order = shipmentOrder;
                    }
                }
            }

            // If we matched an order, force the phone to match the order for consistency
            if (order && order.customer && order.customer.phone) {
                // Format it nicely or just use digits?
                // phone = order.customer.phone; 
            }

            const stateOr = linkedIds.map((id) => ({ chatId: id }));
            const identityQuery = panelReadIdentityQuery({ chatId: c.id._serialized, phone: phoneDigits });
            stateOr.push(...(identityQuery.$or || []));
            const contactStates = await ContactState.find({ $or: stateOr }).sort({ updatedAt: -1 }).limit(20).lean().catch(() => []);
            const contactState = contactStates[0] || null;
            const customerDraft = contactState?.metadata?.customerDraft || {};
            const panelLastReadAt = panelLastReadMarkerSeconds(contactStates);

            let panelOrderCandidates = order ? [order.toObject?.() || order] : [];
            if (!fastMode && canMatchEcuadorOrder && keys.length) {
                const orderConditions = [...keys]
                    .sort((a, b) => b.length - a.length)
                    .map((key) => fuzzyDigitsPattern(key))
                    .filter(Boolean)
                    .map((pattern) => ({ 'customer.phone': { $regex: `${pattern}\\D*$`, $options: 'i' } }));
                if (orderConditions.length) {
                    panelOrderCandidates = await Order.find({
                        ...baseQuery,
                        $or: orderConditions
                    }).sort({ updatedAt: -1, entryAt: -1, createdAt: -1 }).limit(12).lean().catch(() => panelOrderCandidates);
                }
            }
            const missingShipmentOrderIds = shipmentCandidates
                .map((shipment) => String(shipment?.orderId || '').trim())
                .filter((orderId) => orderId && !panelOrderCandidates.some((candidate) => candidate?.orderId === orderId));
            if (missingShipmentOrderIds.length) {
                const shipmentOrders = await Order.find({
                    country: 'EC',
                    orderId: { $in: missingShipmentOrderIds }
                }).lean().catch(() => []);
                panelOrderCandidates.push(...shipmentOrders);
            }

            const lastMessage = lastMessageForChat || await Message.findOne(withVisiblePanelMessages({
                $or: [
                    ...linkedConditions,
                    ...(phoneDigits ? [{ peerPhone: phoneDigits }] : [])
                ]
            })).sort({ timestamp: -1 }).lean().catch(() => null);
            const readModel = projectPanelCustomerReadModel({
                contactState,
                orders: panelOrderCandidates,
                shipments: shipmentCandidates,
                lastMessage,
                fallbackName: c.name || c.id.user,
                fallbackPhone: phone
            });
            order = readModel.order || order;
            const unreadCount = await Message.countDocuments(withVisiblePanelMessages({
                $or: [
                    ...linkedConditions,
                    ...(phoneDigits ? [{ peerPhone: phoneDigits }] : [])
                ],
                isFromMe: false,
                timestamp: { $gt: panelLastReadAt || 0 }
            })).catch(() => 0);
            const lastOutboundMessage = await Message.findOne(withVisiblePanelMessages({
                $or: [
                    ...linkedConditions,
                    ...(phoneDigits ? [{ peerPhone: phoneDigits }] : [])
                ],
                isFromMe: true
            })).sort({ timestamp: -1, createdAt: -1 }).lean().catch(() => null);
            const lastOutboundAt = Number(lastOutboundMessage?.timestamp || 0);
            const handledThrough = panelHandledThroughSeconds({ states: contactStates, lastOutboundAt });
            const unansweredCount = await Message.countDocuments(withVisiblePanelMessages({
                $or: [
                    ...linkedConditions,
                    ...(phoneDigits ? [{ peerPhone: phoneDigits }] : [])
                ],
                isFromMe: false,
                timestamp: { $gt: handledThrough }
            })).catch(() => 0);
            const profilePictureUrl = fastMode
                ? String(contactState?.metadata?.profilePictureUrl || '')
                : await resolveProfilePictureUrl({
                    sock: pictureSock,
                    contactState,
                    primaryId: c.id._serialized,
                    linkedIds,
                    phoneDigits,
                    persistCache: false
                });
            const productContext = await panelProductContextForChat({
                contactState,
                order,
                customerDraft,
                lastMessage,
                phoneDigits,
                persistChanges: false
            });
            const panelDraft = {
                ...(readModel.customerDraft || customerDraft),
                ...(productContext.customerDraft || {})
            };
            const orderLifecycle = panelOrderLifecycle({
                order,
                shipment: readModel.shipment
            });
            const contactEntryAt = stableContactEntryAt(contactState);
            const orderEntryAt = stableOrderEntryAt(order);
            const fallbackActivityAt = lastMessage?.timestamp ? new Date(lastMessage.timestamp * 1000) : null;
            const entryAt = earliestDateValue(orderEntryAt, contactEntryAt)
                || orderEntryAt
                || contactEntryAt
                || fallbackActivityAt;
            const lastRelevantConversationActivityAt = lastRelevantConversationActivityAtV146({
                lastMessage,
                contactState
            });

            return {
                id: c.id._serialized,
                name: readModel.displayName,
                contactName: readModel.conversationName,
                officialOrderName: readModel.officialOrderName,
                identityDiffers: readModel.identityDiffers,
                phone: readModel.phone || panelDraft.phone || phone,
                entryAt,
                firstInboundAt: contactState?.firstInboundAt || null,
                lastInboundAt: contactState?.lastInboundAt || null,
                lastOutboundAt: contactState?.lastOutboundAt || null,
                lastActivityAt: lastRelevantConversationActivityAt,
                createdAt: contactState?.createdAt || null,
                updatedAt: contactState?.updatedAt || null,
                manuallyCreatedAt: contactState?.metadata?.manuallyCreatedAt || null,
                panelLastReadAt: contactState?.metadata?.panelLastReadAt || null,
                profilePictureUrl,
                unreadCount,
                unansweredCount,
                lastMessage: lastMessage ? {
                    body: lastMessage.body,
                    timestamp: lastMessage.timestamp,
                    isFromMe: lastMessage.isFromMe,
                    type: lastMessage.type
                } : null,
                isGroup: c.isGroup,
                // Enriched Fields
                country: order ? order.country : contactState?.countryCode || null,
                city: panelDraft.city || null,
                province: panelDraft.province || null,
                address: panelDraft.address || null,
                reference: panelDraft.reference || null,
                deliveryMode: panelDraft.deliveryMode || null,
                agencyId: panelDraft.agencyId || null,
                agencyName: panelDraft.agencyName || null,
                flowDataOk: panelDraft.flowDataOk || {},
                orderId: panelDraft.orderId || readModel.selectedOrderId || null,
                orderStatus: readModel.orderStatus,
                operationalStatus: readModel.operationalStatus,
                logistics: readModel.logistics,
                orderCandidateCount: readModel.orderCandidateCount,
                selectionReason: readModel.selectionReason,
                historicalOrderId: readModel.historicalOrderId || orderLifecycle.historicalOrderId || null,
                previousDeliveredAt: orderLifecycle.previousDeliveredAt || null,
                quantity: readModel.freshCommercialCycle ? (panelDraft.quantity ?? null) : (order?.package?.quantity ?? panelDraft.quantity ?? null),
                packageLabel: order?.package?.label || null,
                total: readModel.freshCommercialCycle ? (panelDraft.total ?? null) : (order?.total ?? panelDraft.total ?? null),
                currency: order?.currency || null,
                notes: order?.notes || contactState?.human?.note || '',
                assignedAgent: panelHumanAgentId(contactState),
                productKey: productContext.productKey || null,
                productName: productContext.productName || null,
                productMedia: productContext.productMedia || null,
                vslProductKey: contactState?.metadata?.vslProductKey || null,
                vslProductName: contactState?.metadata?.vslProductName || null,
                vslPath: contactState?.metadata?.vslPath || null,
                turkesteroneHybridLead: turkesteroneEcHybridPanelOffer(contactState?.metadata?.turkesteroneHybridLead),
                identityConflict: contactState?.metadata?.identityConflict || null,
                customerDraft: {
                    ...panelDraft,
                    dataResolution: readModel.customerDataResolution || null
                },
                tags: contactState?.tags || [],
                human: contactState?.human || { mode: 'auto' },
                conversationBucket: conversationBucketPanelView(contactState || {}, {
                    hasOperationalOrder: orderLifecycle.hasOperationalOrder
                }),
                zapiCapturedContact: contactState?.metadata?.zapiCapturedContact === true
            };
        }));

        const filtered = (onlyLinked ? enrichedChats.filter((c) => !!c.orderId) : enrichedChats)
            .filter((c) => !c.isGroup && digitsOnly(c.phone).length >= 9)
            .filter((c) => !isLikelyWhatsAppGroupIdentifier(c.id) && !isLikelyWhatsAppGroupIdentifier(c.phone))
            .filter((c) => !countryFilter || isAllowedPanelPhoneForCountry(c.phone, countryFilter));

        filtered.sort((a, b) => compareConversationRecencyV146(a, b) || stableChatEntryMs(b) - stableChatEntryMs(a));

        res.json(dedupePanelChats([...pendingVslPreleads, ...filtered]));
    } catch (error) {
        console.error('Get chats error:', error);
        res.status(500).json({ error: 'Failed to fetch chats' });
    }
});

router.get('/media-proxy', async (req, res) => {
    const url = String(req.query.url || '');
    try {
        if (!isAllowedRemoteMediaUrl(url)) {
            return res.status(400).json({ error: 'remote_media_url_not_allowed' });
        }

        const cachedMetaPaths = remoteMediaCachePaths(url);
        if (fs.existsSync(cachedMetaPaths.metaPath)) {
            try {
                const meta = JSON.parse(fs.readFileSync(cachedMetaPaths.metaPath, 'utf8'));
                const cachedFile = relocatedRemoteCacheFileV129(meta);
                if (cachedFile) {
                    return serveLocalMediaFile(req, res, cachedFile, meta.contentType);
                }
            } catch {}
        }

        const upstreamHeaders = {
            'User-Agent': 'VitalismenPanel/1.0'
        };
        if (req.headers.range) upstreamHeaders.Range = req.headers.range;

        const response = await axios.get(url, {
            responseType: 'stream',
            timeout: Number(process.env.REMOTE_MEDIA_PROXY_TIMEOUT_MS || 30000),
            maxRedirects: 3,
            headers: upstreamHeaders,
            validateStatus: (status) => status >= 200 && status < 300
        });

        const contentType = response.headers['content-type'] || 'application/octet-stream';
        const contentLength = response.headers['content-length'];
        const contentRange = response.headers['content-range'];
        res.status(response.status || 200);
        res.setHeader('Content-Type', contentType);
        res.setHeader('Cache-Control', 'private, max-age=300');
        res.setHeader('Accept-Ranges', response.headers['accept-ranges'] || 'bytes');
        if (contentLength) res.setHeader('Content-Length', contentLength);
        if (contentRange) res.setHeader('Content-Range', contentRange);

        const canCacheFullBody = !req.headers.range && Number(response.status) === 200;
        let cacheWriteStream = null;
        let cacheFilePath = '';
        if (canCacheFullBody) {
            const cachePaths = remoteMediaCachePaths(url, contentType);
            fs.mkdirSync(cachePaths.dir, { recursive: true });
            cacheFilePath = cachePaths.filePath;
            cacheWriteStream = fs.createWriteStream(cacheFilePath);
            response.data.on('data', (chunk) => cacheWriteStream.write(chunk));
            response.data.on('end', () => {
                cacheWriteStream.end();
                fs.writeFileSync(cachePaths.metaPath, JSON.stringify({
                    url,
                    filePath: cacheFilePath,
                    contentType,
                    cachedAt: new Date().toISOString()
                }));
            });
            response.data.on('error', () => {
                cacheWriteStream.destroy();
                fs.rm(cacheFilePath, { force: true }, () => {});
            });
        }

        response.data.pipe(res);
    } catch (error) {
        console.error('[MEDIA_PROXY] falha ao carregar midia remota:', error?.response?.status || error.message);
        res.status(error?.response?.status || 502).json({ error: 'remote_media_proxy_failed' });
    }
});

router.get('/media/:messageId', async (req, res) => {
    try {
        const messageId = String(req.params.messageId || '').trim();
        if (!messageId) return res.status(400).json({ error: 'media_message_id_required' });
        const message = await Message.findById(messageId)
            .select('+storedMediaPath')
            .lean();
        if (!message || !message.hasMedia) return res.status(404).json({ error: 'media_not_found' });
        if (message.mediaStorageStatus !== 'READY') {
            return res.status(409).json({
                error: 'media_not_ready',
                storageStatus: message.mediaStorageStatus || 'FAILED',
                reason: message.mediaDownloadError || 'media_not_ready'
            });
        }
        const stored = await loadStoredInboundMedia({
            filePath: message.storedMediaPath,
            storageRoot: inboundMediaStorageRoot()
        });
        res.setHeader('Content-Disposition', 'inline');
        res.setHeader('X-Content-Type-Options', 'nosniff');
        return serveLocalMediaFile(req, res, stored.filePath, message.storedMime || 'application/octet-stream');
    } catch (error) {
        const code = String(error?.code || 'stored_media_unavailable');
        const status = Number(error?.statusCode) || (code === 'stored_file_missing' ? 404 : 500);
        console.error('[INBOUND_MEDIA] falha ao servir arquivo persistido:', code);
        return res.status(status).json({ error: 'stored_media_unavailable', reason: code });
    }
});

// GET /api/whatsapp/messages/:phone
router.get('/messages/:phone', async (req, res) => {
    try {
        const { phone } = req.params;
        const sync = String(req.query.sync || '').toLowerCase() === 'true' || String(req.query.sync || '') === '1';
        const fastMode = String(req.query.fast || '').toLowerCase() === 'true' || String(req.query.fast || '') === '1';
        const limit = Math.min(Math.max(Number.parseInt(req.query.limit || (fastMode ? '80' : '150'), 10) || 150, 20), 300);
        const chatId = phone.includes('@') ? phone : `${phone}@c.us`;
        const digits = phone.replace(/\D/g, '');
        const isLidChat = chatId.endsWith('@lid');
        const tails = phoneTailCandidates(digits);

        const stateQuery = fastMode && !phone.includes('@') && digits
            ? {
                $or: [
                    { phoneDigits: digits },
                    { chatId: `${digits}@c.us` },
                    { chatId: `${digits}@s.whatsapp.net` }
                ]
            }
            : phone.includes('@')
            ? { chatId }
            : {
                $or: [
                    ...(digits ? [{ phoneDigits: digits }, { chatId: { $regex: digits } }] : []),
                    ...tails.map((tail) => ({ phoneDigits: { $regex: `${tail}$` } })),
                    ...tails.map((tail) => ({ 'metadata.lastSenderPn': { $regex: tail } })),
                    ...tails.map((tail) => ({ 'metadata.customerDraft.phone': { $regex: tail } }))
                ]
            };
        const states = await ContactState.find(stateQuery).sort({ updatedAt: -1 }).limit(20).lean().catch(() => []);
        const linkedChatIds = [...new Set([
            chatId,
            ...states.map((state) => state.chatId).filter(Boolean)
        ].filter(isValidPanelChatId))];

        const lastLinkedMessage = await Message.findOne(withVisiblePanelMessages({
            $or: linkedChatIds.flatMap((id) => ([{ chatId: id }, { from: id }, { to: id }])),
            peerPhone: { $exists: true, $ne: '' }
        })).sort({ timestamp: -1 }).lean().catch(() => null);
        const state = states[0] || null;
        const realDigits = isLidChat
            ? (state?.phoneDigits || lastLinkedMessage?.peerPhone || '')
            : digits;

        const realPhones = [...new Set([
            realDigits,
            digits,
            ...states.map(realPhoneFromState),
            ...states.map((item) => digitsOnly(item.metadata?.customerDraft?.phone)),
            digitsOnly(lastLinkedMessage?.peerPhone)
        ].filter((item) => item && item.length >= 8))];

        const or = linkedChatIds.flatMap((id) => ([
            { chatId: id },
            { from: id },
            { to: id }
        ]));
        realPhones.forEach((item) => or.push({ peerPhone: item }));
        if (!fastMode) {
            phoneTailCandidates(realPhones[0] || digits).forEach((tail) => {
                or.push({ peerPhone: { $regex: `${tail}$` } });
            });
        }

        const messages = (await Message.find(withVisiblePanelMessages({ $or: or }))
            .sort({ timestamp: -1, createdAt: -1 })
            .limit(limit)
            .lean())
            .reverse();

        if (sync || messages.length < 5) {
            try {
                // No direct history sync is available on the Baileys runtime today.
            } catch {
                // ignore
            }
        }

        res.set('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
        res.set('Pragma', 'no-cache');
        res.set('Expires', '0');
        res.json(await enrichMessagesWithMedia(messages));
    } catch (error) {
        console.error('Get messages error:', error);
        res.status(500).json({ error: 'Failed to fetch messages' });
    }
});

router.post('/messages/:phone/read-customer-image', adminOnly, async (req, res) => {
    try {
        const { phone } = req.params;
        const messageId = String(req.body?.messageId || '').trim();
        if (!messageId) return res.status(400).json({ error: 'messageId required' });
        const { or } = await resolveMessageLookupForPhone(phone, { fastMode: true });
        if (!or.length) return res.status(404).json({ error: 'Conversa nao encontrada' });
        const message = await Message.findOne(withVisiblePanelMessages({
            _id: messageId,
            $or: or
        })).select('+storedMediaPath').lean();
        if (!message) return res.status(404).json({ error: 'Imagem nao encontrada neste atendimento' });
        if (message.isFromMe) return res.status(403).json({ error: 'Somente imagens recebidas do cliente podem ser lidas.' });
        const mediaUrl = String(message.mediaUrl || '').trim();
        if (!mediaUrl) return res.status(400).json({ error: 'A imagem ainda nao possui arquivo disponivel.' });
        const imageDataUrl = message.mediaStorageStatus === 'READY' && message.storedMediaPath
            ? await customerImageDataUrlFromStoredMessage(message)
            : await customerImageDataUrlFromMedia(mediaUrl);
        const data = await readEcuadorCustomerImage({ imageDataUrl });
        res.json({ success: true, data });
    } catch (error) {
        const reason = String(error?.message || 'customer_image_reader_failed');
        console.error('[CUSTOMER_IMAGE_READER] falha controlada:', error?.status || reason);
        if (reason === 'customer_image_reader_not_configured') {
            return res.status(503).json({ error: 'Leitor de imagem ainda nao configurado no servidor.' });
        }
        if (reason.startsWith('customer_image_')) {
            return res.status(400).json({ error: 'Nao foi possivel usar esta imagem. Envie PNG, JPG ou WEBP com ate 10 MB.' });
        }
        return res.status(502).json({ error: 'Nao foi possivel ler a imagem agora. Tente novamente.' });
    }
});

router.post('/messages/:phone/deduplicate-bot', async (req, res) => {
    try {
        const { phone } = req.params;
        const dryRun = req.body?.dryRun === true || String(req.query.dryRun || '') === '1';
        const limit = Math.min(Math.max(Number.parseInt(String(req.body?.limit || req.query.limit || '300'), 10) || 300, 20), 600);
        const windowMinutes = Math.min(
            Math.max(Number.parseInt(String(req.body?.windowMinutes || req.query.windowMinutes || '1440'), 10) || 1440, 1),
            30 * 24 * 60
        );
        const { or, states } = await resolveMessageLookupForPhone(phone, { fastMode: true });
        if (!or.length) {
            return res.json({
                success: true,
                dryRun,
                scanned: 0,
                duplicates: 0,
                deleted: 0,
                removed: []
            });
        }

        const messages = (await Message.find({ $or: or })
            .sort({ timestamp: 1, createdAt: 1 })
            .limit(limit)
            .lean());
        const duplicates = duplicateBotMessageIds(messages, { windowMinutes });
        const ids = [...new Set(duplicates.map((item) => item._id).filter(Boolean))];
        let deleted = 0;
        if (!dryRun && ids.length) {
            const result = await Message.deleteMany({
                _id: { $in: ids },
                $or: [
                    { isBot: true },
                    { from: 'bot' }
                ]
            });
            deleted = result.deletedCount || 0;
            const state = states?.[0]?._id
                ? await ContactState.findById(states[0]._id).catch(() => null)
                : null;
            if (state) {
                await registerPanelAction({
                    state,
                    action: 'repetidas_limpas',
                    label: MANUAL_ACTION_TAGS.repetidas_limpas,
                    by: req.user?.name || req.user?.email || '',
                    detail: `${deleted} removida(s)`
                });
                await state.save();
            }
        }

        res.json({
            success: true,
            dryRun,
            scanned: messages.length,
            duplicates: ids.length,
            deleted,
            windowMinutes,
            removed: duplicates.slice(0, 30)
        });
    } catch (error) {
        console.error('Deduplicate bot messages error:', error);
        res.status(500).json({ error: 'Failed to deduplicate bot messages' });
    }
});

router.post('/messages/:phone/delete', async (req, res) => {
    try {
        const { phone } = req.params;
        const messageId = String(req.body?.messageId || '').trim();
        if (!messageId) return res.status(400).json({ error: 'messageId required' });
        const { or, states } = await resolveMessageLookupForPhone(phone, { fastMode: true });
        if (!or.length) return res.status(404).json({ error: 'Conversa nao encontrada' });
        const message = await Message.findOne({ _id: messageId, $or: or }).lean();
        if (!message) return res.status(404).json({ error: 'Mensagem nao encontrada neste atendimento' });
        if (!canDeletePanelMessage(message)) {
            return res.status(403).json({ error: 'Por seguranca, so apago mensagens do bot/atendente/sistema no painel.' });
        }
        const result = await Message.deleteOne({ _id: messageId });
        const state = states?.[0]?._id
            ? await ContactState.findById(states[0]._id).catch(() => null)
            : null;
        if (state) {
            await registerPanelAction({
                state,
                action: 'repetidas_limpas',
                label: 'Mensagem apagada no painel',
                by: req.user?.name || req.user?.email || '',
                detail: String(message.body || message.type || '').slice(0, 120)
            });
            await state.save();
        }
        res.json({ success: true, deleted: result.deletedCount || 0 });
    } catch (error) {
        console.error('Delete panel message error:', error);
        res.status(500).json({ error: 'Failed to delete panel message' });
    }
});

router.post('/chats/read', async (req, res) => {
    try {
        const { chatId = '', phone = '' } = req.body || {};
        const rawChatId = String(chatId || '');
        const digits = digitsOnly(phone || chatId);
        const query = panelReadIdentityQuery({ chatId: rawChatId, phone: digits });
        if (!query.$or.length) {
            return res.status(400).json({ error: 'Chat ou telefone obrigatorio' });
        }

        const matchingStates = await ContactState.find(query).sort({ updatedAt: -1 }).limit(20).lean().catch(() => []);
        const stateIds = matchingStates.map((state) => state?._id).filter(Boolean);
        if (stateIds.length) query.$or.push({ _id: { $in: stateIds } });
        const linkedChatIds = [...new Set([
            rawChatId,
            ...matchingStates.map((state) => state?.chatId)
        ].filter(isValidPanelChatId))];
        const realPhones = [...new Set([
            digits,
            ...matchingStates.map(realPhoneFromState),
            ...matchingStates.map((state) => digitsOnly(state?.metadata?.customerDraft?.phone))
        ].filter((value) => value && value.length >= 9))];
        const messageIdentity = [
            ...linkedChatIds.flatMap((id) => [{ chatId: id }, { from: id }, { to: id }]),
            ...realPhones.flatMap((value) => [
                { peerPhone: value },
                { peerPhone: { $regex: `${value.slice(-9)}$` } }
            ])
        ];
        const latestInbound = messageIdentity.length
            ? await Message.findOne(withVisiblePanelMessages({
                $or: messageIdentity,
                isFromMe: false
            })).sort({ timestamp: -1, createdAt: -1 }).select({ timestamp: 1 }).lean().catch(() => null)
            : null;
        const latestInboundTimestamp = Math.max(0, Number(latestInbound?.timestamp || 0));

        const result = await ContactState.updateMany(query, {
            $set: {
                'metadata.panelLastReadAt': new Date(),
                'metadata.panelLastReadMessageTimestamp': latestInboundTimestamp
            }
        });
        res.json({
            success: true,
            matched: result.matchedCount || 0,
            modified: result.modifiedCount || 0,
            readThroughTimestamp: latestInboundTimestamp
        });
    } catch (error) {
        console.error('Mark chat read error:', error);
        res.status(500).json({ error: 'Failed to mark chat as read' });
    }
});

router.get('/customer-profile/:phone', async (req, res) => {
    try {
        const raw = String(req.params.phone || '');
        const digits = digitsOnly(raw);
        const tails = phoneTailCandidates(digits);
        const stateQuery = raw.includes('@')
            ? { chatId: raw }
            : {
                $or: [
                    ...(digits ? [{ phoneDigits: digits }, { chatId: { $regex: digits } }] : []),
                    ...tails.map((tail) => ({ phoneDigits: { $regex: `${tail}$` } })),
                    ...tails.map((tail) => ({ 'metadata.lastSenderPn': { $regex: tail } }))
                ]
            };

        const states = await ContactState.find(stateQuery).sort({ updatedAt: -1 }).limit(20).lean();
        const realPhones = [...new Set([
            digits,
            ...states.map(realPhoneFromState),
            ...states.map((state) => digitsOnly(state.metadata?.customerDraft?.phone))
        ].filter((item) => item && item.length >= 8))];
        const chatIds = [...new Set(states.map((state) => state.chatId).filter(Boolean))];
        const messageOr = [
            ...chatIds.flatMap((chatId) => ([{ chatId }, { from: chatId }, { to: chatId }])),
            ...realPhones.map((phone) => ({ peerPhone: phone })),
            ...phoneTailCandidates(realPhones[0] || digits).map((tail) => ({ peerPhone: { $regex: `${tail}$` } }))
        ];

        const messages = messageOr.length
            ? await Message.find(withVisiblePanelMessages({ $or: messageOr })).sort({ timestamp: -1 }).limit(80).lean()
            : [];
        const allOwnerPhones = [...new Set(messages.map((message) => digitsOnly(message.ownerPhoneDigits || message.sessionId)).filter(Boolean))];
        const inboundCount = messages.filter((message) => !message.isFromMe).length;
        const outboundCount = messages.filter((message) => message.isFromMe).length;
        const lastInbound = messages.find((message) => !message.isFromMe) || null;
        const lastOutbound = messages.find((message) => message.isFromMe) || null;
        const latestState = states[0] || null;
        const customerDraft = latestState?.metadata?.customerDraft || {};
        const primaryPhone = realPhones.find((phone) => phone.startsWith('55') || phone.startsWith('593')) || realPhones[0] || digits || '';

        const canMatchOrders = countryPrefixFromDigits(primaryPhone) !== 'BR';
        const orderTails = canMatchOrders ? [...new Set(realPhones.flatMap(phoneTailCandidates))] : [];
        const orderOr = orderTails.map((tail) => ({ 'customer.phone': { $regex: tail } }));
        const orders = orderOr.length
            ? await Order.find({ $or: orderOr }).sort({ updatedAt: -1, createdAt: -1 }).limit(10).lean()
            : [];
        const shipmentCandidates = orderTails.length
            ? await Shipment.find({
                country: 'EC',
                $or: orderTails.map((tail) => ({ 'client.phone': { $regex: `${tail}$` } }))
            })
                .sort({ 'logistics.lastStatusAt': -1, updatedAt: -1, createdAt: -1 })
                .limit(10)
                .lean()
                .catch(() => [])
            : [];
        const missingOrderIds = shipmentCandidates
            .map((shipment) => String(shipment?.orderId || '').trim())
            .filter((orderId) => orderId && !orders.some((order) => order?.orderId === orderId));
        if (missingOrderIds.length) {
            const missingOrders = await Order.find({ country: 'EC', orderId: { $in: missingOrderIds } }).lean().catch(() => []);
            orders.push(...missingOrders);
        }
        const readModel = projectPanelCustomerReadModel({
            contactState: latestState,
            orders,
            shipments: shipmentCandidates,
            lastMessage: messages[0] || null,
            fallbackName: latestState?.metadata?.profileName || '',
            fallbackPhone: primaryPhone
        });
        const activeOrder = readModel.order;
        const statusShipment = readModel.shipment;
        const operationalStatus = readModel.operationalStatus;
        const googleContactSync = primaryPhone
            ? await GoogleContactSync.findOne({ phoneDigits: primaryPhone }).lean().catch(() => null)
            : null;
        const allChannels = [...new Set([
            ...chatIds,
            ...realPhones,
            ...allOwnerPhones.map((phone) => `atendido por ${phone}`)
        ].filter(Boolean))];

        const events = [
            ...messages.slice(0, 12).map((message) => ({
                at: message.timestamp ? new Date(message.timestamp * 1000) : message.createdAt,
                type: message.isFromMe ? 'saida' : 'entrada',
                label: message.isFromMe
                    ? `Mensagem enviada${message.ownerPhoneDigits ? ` por ${message.ownerPhoneDigits}` : ''}`
                    : 'Mensagem recebida',
                detail: String(message.body || message.type || '').slice(0, 120)
            })),
            ...orders.slice(0, 5).map((order) => ({
                at: order.updatedAt || order.createdAt,
                type: 'pedido',
                label: `${order.orderId || 'Pedido'} · ${order.status || 'sem status'}`,
                detail: [
                    order.customer?.name,
                    order.package?.quantity ? `${order.package.quantity} frasco(s)` : '',
                    order.total ? `${order.total} ${order.currency || 'USD'}` : ''
                ].filter(Boolean).join(' · ')
            }))
        ].sort((a, b) => new Date(b.at || 0).getTime() - new Date(a.at || 0).getTime()).slice(0, 12);

        res.json({
            primaryPhone,
            displayName: readModel.displayName || primaryPhone || raw,
            contactName: readModel.conversationName,
            officialOrderName: readModel.officialOrderName,
            identityDiffers: readModel.identityDiffers,
            countryCode: latestState?.countryCode || countryPrefixFromDigits(primaryPhone) || activeOrder?.country || '',
            channels: allChannels,
            stats: {
                inboundCount,
                outboundCount,
                orderCount: orders.length,
                lastInboundAt: lastInbound?.timestamp ? new Date(lastInbound.timestamp * 1000) : null,
                lastOutboundAt: lastOutbound?.timestamp ? new Date(lastOutbound.timestamp * 1000) : null
            },
            activeOrder: activeOrder ? {
                orderId: activeOrder.orderId,
                status: activeOrder.status,
                quantity: activeOrder.package?.quantity || null,
                total: activeOrder.total ?? null,
                currency: activeOrder.currency || 'USD',
                dropiOrderId: activeOrder.dropiOrderId || '',
                shippingStatus: activeOrder.shippingStatus || '',
                customer: activeOrder.customer || {}
            } : null,
            operationalStatus,
            shipment: readModel.logistics,
            googleContactSync: publicGoogleContactSync(googleContactSync),
            continuity: {
                canContinueAcrossNumbers: true,
                lastSessionId: latestState?.metadata?.lastSessionId || '',
                currentOwnerPhoneDigits: latestState?.metadata?.senderWallet?.assignedSessionId || '',
                failoverFromSessionId: latestState?.metadata?.senderWallet?.failoverFromSessionId || '',
                lastFailoverAt: latestState?.metadata?.senderWallet?.lastFailoverAt || null,
                walletHistory: Array.isArray(latestState?.metadata?.senderWallet?.history)
                    ? latestState.metadata.senderWallet.history
                    : [],
                sessionHistory: Array.isArray(latestState?.metadata?.sessionContinuity?.history)
                    ? latestState.metadata.sessionContinuity.history
                    : []
            },
            events
        });
    } catch (error) {
        console.error('Customer profile error:', error);
        res.status(500).json({ error: 'Failed to fetch customer profile' });
    }
});

router.get('/contact-state/:phone', async (req, res) => {
    try {
        const raw = String(req.params.phone || '');
        const digits = raw.replace(/\D/g, '');

        const query = raw.includes('@')
            ? { chatId: raw }
            : {
                $or: [
                    { phoneDigits: digits },
                    { phoneDigits: { $regex: `${digits}$` } },
                    { chatId: { $regex: digits } }
                ]
            };

        const state = await ContactState.findOne(query).sort({ updatedAt: -1 }).lean();
        if (!state) {
            return res.status(404).json({ error: 'Contact state not found' });
        }

        res.json(state);
    } catch (error) {
        console.error('Get contact state error:', error);
        res.status(500).json({ error: 'Failed to fetch contact state' });
    }
});

router.post('/contacts', async (req, res) => {
    try {
        const {
            name = '',
            phone = '',
            note = '',
            country = 'EC',
            mode = 'manual'
        } = req.body || {};
        const digits = digitsOnly(phone);
        if (digits.length < 8) {
            return res.status(400).json({ error: 'Telefone invalido' });
        }
        const matchedBrazilTestPhone = matchBrazilPanelTestPhone(digits);
        const inferredCountry = inferPanelCountryFromPhone(digits, country);
        const effectiveCountry = inferredCountry === 'BR' || matchedBrazilTestPhone
            ? 'BR'
            : inferredCountry;
        const internalOrTest = effectiveCountry === 'BR' || matchedBrazilTestPhone
            ? isBrazilTestOnly({ phone: digits, country: effectiveCountry })
            : isOperationalPanelPhone(digits);
        const normalizedDigits = matchedBrazilTestPhone || (internalOrTest ? digits : normalizeClientPhoneDigits(digits, effectiveCountry));
        if (!internalOrTest && !isAllowedPanelPhoneForCountry(normalizedDigits, effectiveCountry)) {
            return res.status(400).json({ error: 'Cliente precisa ser Ecuador +593. Para teste BR, use somente os numeros liberados com DDD 15 ou 31.' });
        }

        const state = await findOrCreateContactState(normalizedDigits);
        const alreadyExisted = !state.isNew;
        state.phoneDigits = normalizedDigits;
        state.countryCode = internalOrTest ? 'BR' : effectiveCountry;
        if (internalOrTest) {
            markPanelContactAsTestOnly(state, {
                phone: normalizedDigits,
                note: note || 'Contato criado no painel como teste/interno; nao entra como cliente real.',
                user: req.user,
                mode
            });
            await state.save();
            return res.json({
                success: true,
                state,
                duplicate: alreadyExisted,
                unifiedSync: { ok: false, skipped: true, reason: 'operator_or_test_contact' },
                message: alreadyExisted
                    ? 'Cliente ja cadastrado como teste/interno; nao duplicou no painel unificado.'
                    : 'Numero de atendente/teste adicionado sem criar cliente real.'
            });
        }
        state.human = {
            ...(state.human || {}),
            mode: mode === 'auto' ? 'auto' : 'manual',
            assignedTo: req.user?._id?.toString?.() || state.human?.assignedTo || '',
            assignedName: req.user?.name || req.user?.email || state.human?.assignedName || 'Atendimento',
            assignedAt: new Date(),
            pausedUntil: mode === 'auto' ? null : longManualHoldUntil(),
            lastManualAt: new Date(),
            lastManualBy: req.user?.name || req.user?.email || 'painel',
            note: String(note || state.human?.note || '').trim()
        };
        state.metadata = {
            ...(state.metadata || {}),
            manuallyCreatedAt: state.metadata?.manuallyCreatedAt || new Date().toISOString(),
            manuallyCreatedBy: req.user?.name || req.user?.email || 'painel',
            customerDraft: {
                ...(state.metadata?.customerDraft || {}),
                name: String(name || '').trim(),
                country: effectiveCountry,
                phone: normalizedDigits ? `+${normalizedDigits}` : String(phone || '').trim(),
                updatedAt: new Date().toISOString()
            }
        };
        await state.save();
        const warmupCommand = warmupPanelCommandFromText(note);
        let finalState = state;
        if (warmupCommand) {
            const warmupResult = await applyWarmupPanelCommand({
                phone: normalizedDigits,
                message: warmupCommand,
                user: req.user,
                sessionId: 'panel_contact_create',
                country: effectiveCountry
            });
            if (warmupResult?.state) finalState = warmupResult.state;
        }
        const unifiedSync = syncCustomerDraftFromState(finalState, { action: 'contact_created_from_whatsapp_panel' });
        res.json({
            success: true,
            state: finalState,
            duplicate: alreadyExisted || unifiedSync?.mode === 'updated',
            unifiedSync,
            message: warmupCommand
                ? 'Cliente adicionado e codigo interno aplicado.'
                : alreadyExisted || unifiedSync?.mode === 'updated'
                    ? 'Cliente ja cadastrado; ficha atualizada sem duplicar.'
                    : 'Cliente novo adicionado.'
        });
    } catch (error) {
        console.error('Create WhatsApp contact error:', error);
        res.status(500).json({ error: 'Failed to create contact' });
    }
});

router.post('/contact-state/:phone/claim', async (req, res) => {
    try {
        const state = await findOrCreateContactState(req.params.phone);
        const claimPhone = state.phoneDigits || digitsOnly(req.params.phone);
        const internalOrTest = isOperationalOrTestPanelContact({
            phone: claimPhone,
            country: state.countryCode,
            state
        });
        if (internalOrTest) {
            markPanelContactAsTestOnly(state, {
                phone: claimPhone,
                note: state.human?.note || 'Atendente/teste assumido no painel; nao entra como cliente real.',
                user: req.user,
                mode: 'manual'
            });
            await state.save();
            return res.json({
                success: true,
                state,
                unifiedSync: { ok: false, skipped: true, reason: 'operator_or_test_contact' },
                message: 'Numero interno/teste assumido sem criar cliente real.'
            });
        }
        state.human = {
            ...(state.human || {}),
            mode: 'manual',
            assignedTo: req.user._id.toString(),
            assignedName: req.user.name || req.user.email,
            assignedAt: new Date(),
            pausedUntil: longManualHoldUntil(),
            lastManualAt: new Date(),
            lastManualBy: req.user.name || req.user.email,
            note: req.body?.note || state.human?.note || ''
        };
        state.metadata = {
            ...(state.metadata || {}),
            lastHumanActionAt: new Date(),
            lastHumanAction: 'claim',
            customerDraft: {
                ...(state.metadata?.customerDraft || {}),
                phone: state.metadata?.customerDraft?.phone || state.phoneDigits || digitsOnly(req.params.phone),
                country: state.metadata?.customerDraft?.country || state.countryCode || 'EC',
                status: statusVisualClosed(state.metadata?.customerDraft?.status) ? state.metadata.customerDraft.status : 'atendendo',
                updatedAt: new Date().toISOString()
            }
        };
        const tags = Array.isArray(state.tags) ? state.tags : [];
        if (!tags.some((tag) => String(tag || '').startsWith('manual:'))) {
            state.tags = [...new Set([...tags, 'manual:atendimento_iniciado'])];
        }
        await registerPanelAction({
            state,
            action: 'humano_no_comando',
            label: MANUAL_ACTION_TAGS.humano_no_comando,
            by: req.user?.name || req.user?.email || '',
            detail: longManualHoldDetail(),
            phone: claimPhone
        });
        await state.save();
        const unifiedSync = syncCustomerDraftFromState(state, { action: 'whatsapp_claim_atendendo' });
        res.json({ success: true, state, unifiedSync });
    } catch (error) {
        console.error('Claim contact error:', error);
        res.status(500).json({ error: 'Failed to claim contact' });
    }
});

router.post('/contact-state/:phone/release', async (req, res) => {
    try {
        const state = await findOrCreateContactState(req.params.phone);
        state.human = {
            ...(state.human || {}),
            mode: 'auto',
            pausedUntil: null,
            lastManualAt: new Date(),
            lastManualBy: req.user.name || req.user.email
        };
        state.metadata = {
            ...(state.metadata || {}),
            lastHumanActionAt: new Date(),
            lastHumanAction: 'release'
        };
        await registerPanelAction({
            state,
            action: 'bot_liberado',
            label: MANUAL_ACTION_TAGS.bot_liberado,
            by: req.user?.name || req.user?.email || '',
            detail: 'automacao retomada'
        });
        await state.save();
        res.json({ success: true, state });
    } catch (error) {
        console.error('Release contact error:', error);
        res.status(500).json({ error: 'Failed to release contact' });
    }
});

router.post('/contact-state/:phone/resolve-customer-data', async (req, res) => {
    try {
        const state = await findOrCreateContactState(req.params.phone);
        const draft = req.body?.customerDraft && typeof req.body.customerDraft === 'object'
            ? req.body.customerDraft
            : {};
        const result = resolvePanelCustomerData({
            state,
            draft,
            confirmation: req.body?.customerDataConfirmation || {},
            sourceMessageId: `panel-preview:${req.user?._id || req.user?.email || 'operator'}`
        });
        return res.json({ success: true, customerDraft: result.draft, customerDataResolution: result.resolution });
    } catch (error) {
        console.error('Resolve customer data preview error:', error);
        return res.status(500).json({ error: 'Failed to resolve customer data' });
    }
});

router.patch('/contact-state/:phone', ecPanelStatusAuthenticatedActionV177, async (req, res) => {
    try {
        const state = await findOrCreateContactState(req.params.phone);
        const previousHistoricalDraftV203 = { ...(state.metadata?.customerDraft || {}) };
        let manualHistoricalPersistenceV203 = null;
        const { note, mode, assignedName, country, customerDraft, customerDataConfirmation } = req.body || {};
        const requestedTerminalV203 = manualTerminalStatusV203(customerDraft?.status);
        if (requestedTerminalV203 && customerDraft && typeof customerDraft === 'object') {
            customerDraft.status = requestedTerminalV203 === 'delivered' ? 'entregue' : 'devolvido';
        }
        const productBeforeSave = currentProductRouteForState(state).productKey;
        let productAfterSave = productBeforeSave;
        let operationalOrderSync = { ok: false, skipped: true, reason: 'no_customer_draft' };
        let deferredOperationalOrderDraft = null;
        let customerDataBlockedResponse = null;
        let freshCycleTransition = null;
        state.human = {
            ...(state.human || {}),
            ...(mode === 'auto' || mode === 'manual' ? { mode } : {}),
            ...(mode === 'manual' ? { pausedUntil: longManualHoldUntil() } : {}),
            ...(mode === 'auto' ? { pausedUntil: null } : {}),
            ...(typeof note === 'string' ? { note } : {}),
            ...(typeof assignedName === 'string' ? { assignedName } : {}),
            lastManualAt: new Date(),
            lastManualBy: req.user.name || req.user.email
        };
        if (customerDraft && typeof customerDraft === 'object') {
            const protectedPhone = protectPanelCustomerPhone({
                inputPhone: customerDraft.phone,
                state,
                requestPhone: req.params.phone
            });
            if (protectedPhone.mismatch) {
                return res.status(409).json({
                    error: 'customer_phone_identity_mismatch',
                    message: 'O telefone identifica esta conversa do WhatsApp e não pode ser trocado nesta ficha. Abra ou adicione o contato correto; os demais campos foram preservados.',
                    customerPhone: protectedPhone.phone
                });
            }
            const draftPhoneDigits = String(protectedPhone.phone || '').replace(/\D/g, '');
            const matchedBrazilTestPhone = matchBrazilPanelTestPhone(draftPhoneDigits || state.phoneDigits || req.params.phone);
            const inferredCountry = inferPanelCountryFromPhone(draftPhoneDigits || state.phoneDigits || req.params.phone, customerDraft.country || country || state.countryCode || 'EC');
            const effectiveCountry = inferredCountry === 'BR' || matchedBrazilTestPhone
                ? 'BR'
                : inferredCountry;
            const internalOrTest = matchedBrazilTestPhone || effectiveCountry === 'BR'
                ? isBrazilTestOnly({ phone: draftPhoneDigits || state.phoneDigits || req.params.phone, country: effectiveCountry })
                : isOperationalOrTestPanelContact({
                    phone: draftPhoneDigits || state.phoneDigits || req.params.phone,
                    country: effectiveCountry,
                    state
                });
            const normalizedDraftPhoneDigits = internalOrTest
                ? (matchedBrazilTestPhone || draftPhoneDigits || digitsOnly(req.params.phone))
                : normalizeClientPhoneDigits(draftPhoneDigits, effectiveCountry);
            if (!internalOrTest && normalizedDraftPhoneDigits && !isAllowedPanelPhoneForCountry(normalizedDraftPhoneDigits, effectiveCountry)) {
                return res.status(400).json({ error: 'Cliente precisa ser Ecuador +593. Para teste BR, use somente os numeros liberados com DDD 15 ou 31.' });
            }
            let cleanDraft = {
                name: String(customerDraft.name || '').trim(),
                phone: normalizedDraftPhoneDigits && !internalOrTest
                    ? `+${normalizedDraftPhoneDigits}`
                    : String(customerDraft.phone || '').trim(),
                city: String(customerDraft.city || '').trim(),
                province: String(customerDraft.province || '').trim(),
                address: String(customerDraft.address || '').trim(),
                reference: String(customerDraft.reference || '').trim(),
                deliveryMode: String(customerDraft.deliveryMode || '').trim(),
                agencyId: String(customerDraft.agencyId || '').trim(),
                agencyName: String(customerDraft.agencyName || '').trim(),
                status: normalizePanelStatus(customerDraft.status),
                quantity: String(customerDraft.quantity ?? '').trim(),
                total: String(customerDraft.total || '').trim(),
                orderId: String(customerDraft.orderId || state.metadata?.customerDraft?.orderId || '').trim(),
                sourceOrderId: String(customerDraft.sourceOrderId || state.metadata?.customerDraft?.sourceOrderId || '').trim(),
                previousOrderId: String(customerDraft.previousOrderId || state.metadata?.customerDraft?.previousOrderId || '').trim(),
                currentNegotiationOrderId: String(customerDraft.currentNegotiationOrderId || state.metadata?.customerDraft?.currentNegotiationOrderId || '').trim(),
                product: String(customerDraft.product || customerDraft.productName || state.metadata?.customerDraft?.product || '').trim(),
                productKey: String(customerDraft.productKey || state.metadata?.customerDraft?.productKey || '').trim(),
                productName: String(customerDraft.productName || customerDraft.product || state.metadata?.customerDraft?.productName || '').trim(),
                productMedia: String(customerDraft.productMedia || state.metadata?.customerDraft?.productMedia || '').trim(),
                buyLaterFollowupAt: normalizePanelStatus(customerDraft.status) === 'comprar_depois'
                    ? normalizeBuyLaterDesiredDate(customerDraft.buyLaterFollowupAt || customerDraft.buy_later_followup_at || '')
                    : '',
                country: internalOrTest ? 'BR' : effectiveCountry,
                updatedAt: new Date().toISOString()
            };
            if (cleanDraft.status === 'comprar_depois' && !cleanDraft.buyLaterFollowupAt) {
                return res.status(400).json({ error: 'Informe a data desejada do pedido para usar Comprar depois.' });
            }
            if (!internalOrTest && cleanDraft.country === 'EC') {
                freshCycleTransition = await ensurePanelFreshCommercialCycleV146({
                    draft: cleanDraft,
                    state,
                    req
                });
                cleanDraft = freshCycleTransition.draft;
                if (freshCycleTransition.order?.orderId) {
                    operationalOrderSync = {
                        ok: true,
                        skipped: true,
                        reason: freshCycleTransition.created
                            ? 'fresh_commercial_cycle_created_no_dropi_no_shipment_no_purchase'
                            : 'fresh_commercial_cycle_reused',
                        orderId: freshCycleTransition.order.orderId,
                        previousOrderId: freshCycleTransition.order.previousOrderId || '',
                        repurchase: true,
                        created: freshCycleTransition.created
                    };
                }
                const result = resolvePanelCustomerData({
                    state,
                    draft: cleanDraft,
                    confirmation: customerDataConfirmation || {},
                    sourceMessageId: `panel-save:${req.user?._id || req.user?.email || 'operator'}`
                });
                cleanDraft = result.draft;
                if (freshCycleTransition.created) {
                    cleanDraft = {
                        ...cleanDraft,
                        address: '',
                        reference: '',
                        deliveryMode: '',
                        agencyId: '',
                        agencyName: '',
                        quantity: '',
                        total: '',
                        orderId: freshCycleTransition.order.orderId,
                        currentNegotiationOrderId: freshCycleTransition.order.orderId,
                        previousOrderId: freshCycleTransition.previousOrder.orderId,
                        historicalOrderId: freshCycleTransition.previousOrder.orderId,
                        sourceOrderId: freshCycleTransition.previousOrder.orderId,
                        status: 'recompra',
                        newCommercialCycle: true,
                        entryReason: freshCycleTransition.order.entryReason,
                        orderScopedFieldsResetAt: new Date().toISOString()
                    };
                }
                state.customerDataResolution = result.resolution;
                state.markModified('customerDataResolution');
                if (normalizePanelStatus(cleanDraft.status) === 'confirmado' && result.resolution.orderDataReady !== true) {
                    customerDataBlockedResponse = {
                        error: 'customer_data_not_ready',
                        message: 'Pedido bloqueado: revise os dados destacados antes de confirmar.',
                        customerDataResolution: result.resolution,
                        customerDraft: cleanDraft
                    };
                }
            }
            if (!internalOrTest && normalizePanelStatus(cleanDraft.status) === 'confirmado'
                && (customerDataBlockedResponse || !isValidPanelPackageQuantity(cleanDraft.quantity) || !(Number(cleanDraft.total) > 0))) {
                cleanDraft.status = 'atendendo';
                customerDataBlockedResponse = customerDataBlockedResponse || { error: 'confirmed_order_incomplete',
                    message: 'Ficha salva em Atendendo. Complete quantidade e valor antes de confirmar o pedido.', customerDraft: cleanDraft };
            }
            const dataFields = state.customerDataResolution?.fields || {};
            const nameReady = internalOrTest ? Boolean(String(cleanDraft.name || '').trim()) : ['VERIFIED', 'HIGH_CONFIDENCE'].includes(dataFields.name?.validation_status);
            const cityReady = internalOrTest ? Boolean(String(cleanDraft.city || '').trim()) : ['VERIFIED', 'CANONICAL'].includes(dataFields.city?.validation_status);
            const provinceReady = internalOrTest ? Boolean(String(cleanDraft.province || '').trim()) : ['VERIFIED', 'CANONICAL', 'AUTO_FROM_CITY'].includes(dataFields.province?.validation_status);
            const flowDataOk = {
                ...(nameReady ? { nome_completo: { ok: true, value: cleanDraft.name, label: 'Nome OK' } } : {}),
                ...(cityReady ? { ciudad: { ok: true, value: cleanDraft.city, label: 'Cidade OK' } } : {}),
                ...((internalOrTest ? String(cleanDraft.address || '').trim() : dataFields.address?.canonical_value) ? { endereco: { ok: true, value: cleanDraft.address, label: 'Endereco registrado' } } : {}),
                ...(dataFields.agency?.validation_status === CUSTOMER_DATA_STATUS.VERIFIED ? { agencia: { ok: true, value: cleanDraft.agencyName, label: 'Agencia autorizada' } } : {}),
                ...(provinceReady ? { provincia: { ok: true, value: cleanDraft.province, label: 'Provincia OK' } } : {}),
                ...(isValidPanelPackageQuantity(cleanDraft.quantity) ? { quantidade: { ok: true, value: cleanDraft.quantity, label: 'Quantidade OK' } } : {}),
                ...(String(cleanDraft.status || '').trim() ? { venda_finalizada: { ok: ['confirmado', 'confirmed', 'pedido_enviado', 'entregue', 'recompra', 'finalizado'].includes(normalizePanelStatus(cleanDraft.status)), value: cleanDraft.status, label: 'Venda finalizada' } } : {})
            };
            cleanDraft.flowDataOk = flowDataOk;
            if (cleanDraft.country === 'EC') {
                const resolvedDraftProduct = resolveEcuadorProductInfo(cleanDraft, state.metadata?.customerDraft || {}, state.metadata || {});
                const allowedDraftProductKeys = new Set([
                    ECUADOR_PRODUCTS.nitrix.key,
                    ECUADOR_PRODUCTS.vitPower.key,
                    ECUADOR_PRODUCTS.texUltra.key,
                    ECUADOR_PRODUCTS.turkesterone.key
                ]);
                const allowedDraftProductKey = allowedDraftProductKeys.has(cleanDraft.productKey)
                    ? cleanDraft.productKey
                    : resolvedDraftProduct.key;
                if (allowedDraftProductKey) {
                    const draftProductInfo = ecuadorProductInfoForKey(allowedDraftProductKey);
                    cleanDraft.productKey = draftProductInfo.key;
                    cleanDraft.productName = cleanDraft.productName || draftProductInfo.name;
                    cleanDraft.product = cleanDraft.product || draftProductInfo.name;
                    cleanDraft.productMedia = cleanDraft.productMedia || ecuadorProductMediaForInfo(draftProductInfo);
                }
            }
            if (normalizedDraftPhoneDigits.length >= 9) {
                state.phoneDigits = normalizedDraftPhoneDigits;
            }
            state.countryCode = cleanDraft.country;
            if (cleanDraft.productKey) {
                const selectedAt = new Date();
                const selectedBy = req.user.name || req.user.email || '';
                cleanDraft.negotiationProductKey = cleanDraft.productKey;
                applyCurrentProductToState({
                    state,
                    productKey: cleanDraft.productKey,
                    productName: cleanDraft.productName,
                    productMedia: cleanDraft.productMedia,
                    source: 'panel_customer_product_selection',
                    at: selectedAt
                });
                state.metadata = {
                    ...(state.metadata || {}),
                    productKey: cleanDraft.productKey,
                    productName: cleanDraft.productName || state.metadata?.productName || '',
                    productMedia: cleanDraft.productMedia || state.metadata?.productMedia || '',
                    productRouteLock: operatorProductRouteLock({
                        productKey: cleanDraft.productKey,
                        productName: cleanDraft.productName || state.metadata?.productName || '',
                        selectedBy,
                        selectedAt
                    })
                };
                productAfterSave = cleanDraft.productKey;
            }
            if ((customerDataConfirmation?.correctedByHumanFields || []).includes('name')) {
                applyVerifiedCustomerName({
                    state,
                    name: cleanDraft.name,
                    by: req.user.name || req.user.email || '',
                    at: new Date()
                });
            }
            const productMemoryKey = productAfterSave || currentProductRouteForState(state).productKey;
            const agentMemory = productMemoryKey
                ? ((state.metadata || {}).perAgentMemory || {})[productMemoryKey] || {}
                : {};
            const pendingOrder = agentMemory.pendingCheckoutOrder || null;
            if (pendingOrder && typeof pendingOrder === 'object') {
                const previousCity = String(pendingOrder.city || '').trim();
                const previousProvince = String(pendingOrder.province || '').trim();
                const correctedCity = cleanDraft.city || previousCity;
                const correctedProvince = cleanDraft.province || previousProvince;
                const locationChanged = Boolean(
                    (cleanDraft.city && cleanDraft.city !== previousCity)
                    || (cleanDraft.province && cleanDraft.province !== previousProvince)
                );
                const agencyAddress = cleanDraft.address || pendingOrder.agencyAddress || pendingOrder.address || '';
                const looksLikeAgency = /servientrega|agencia|oficina|retiro/i.test(agencyAddress);
                const mergedPendingOrder = {
                    ...(freshCycleTransition?.created ? {} : pendingOrder),
                    ...(cleanDraft.name ? { name: cleanDraft.name } : {}),
                    ...(correctedCity ? { city: correctedCity } : {}),
                    ...(correctedProvince ? { province: correctedProvince } : {}),
                    ...(cleanDraft.address ? { address: cleanDraft.address } : {}),
                    ...(cleanDraft.reference ? { reference: cleanDraft.reference } : {}),
                    ...(isValidPanelPackageQuantity(cleanDraft.quantity) ? { quantity: normalizePanelPackageQuantity(cleanDraft.quantity) } : {}),
                    ...(cleanDraft.total ? { total: Number(cleanDraft.total) || cleanDraft.total } : {}),
                    ...(cleanDraft.product ? { product: cleanDraft.product } : {}),
                    ...(freshCycleTransition?.created ? {
                        address: '',
                        reference: '',
                        deliveryMode: '',
                        agencyAddress: '',
                        agencyId: '',
                        agencyName: '',
                        agency: '',
                        quantity: '',
                        total: '',
                        agencyOptions: [],
                        agencyOptionsPage: 0,
                        agencyValidated: false,
                        previousOrderId: cleanDraft.previousOrderId || '',
                        source: 'repeat_purchase_after_delivered',
                        stage: 'awaiting_quantity_data'
                    } : {}),
                    ...(looksLikeAgency ? {
                        deliveryMode: 'agency',
                        deliveryType: 'SERVIENTREGA',
                        agencyAddress,
                        agencyName: pendingOrder.agencyName || cleanDraft.address,
                        agency: pendingOrder.agency || cleanDraft.address
                    } : {}),
                    ...(['home', 'agency'].includes(String(customerDraft.deliveryMode || '').trim())
                        ? { deliveryMode: String(customerDraft.deliveryMode).trim() }
                        : {})
                };
                if (locationChanged) {
                    mergedPendingOrder.agencyOptions = [];
                    mergedPendingOrder.agencyOptionsPage = 0;
                    mergedPendingOrder.agencyValidated = false;
                    mergedPendingOrder.hasCorrection = true;
                    mergedPendingOrder.correctionSource = 'panel_customer_draft';
                }
                state.metadata = {
                    ...(state.metadata || {}),
                    customerDraft: cleanDraft,
                    perAgentMemory: {
                        ...((state.metadata || {}).perAgentMemory || {}),
                        ...(productMemoryKey ? { [productMemoryKey]: {
                            ...agentMemory,
                            pendingCheckoutOrder: mergedPendingOrder,
                            lastPanelResumeDraftAt: new Date()
                        } } : {})
                    }
                };
            } else {
                state.metadata = {
                    ...(state.metadata || {}),
                    customerDraft: cleanDraft
                };
            }
            try {
                applyBuyLaterReminderFromDraft({ state, draft: cleanDraft, status: cleanDraft.status });
            } catch (error) {
                return res.status(400).json({ error: error.message });
            }
            if (internalOrTest) {
                markPanelContactAsTestOnly(state, {
                    phone: normalizedDraftPhoneDigits,
                    note: note || state.human?.note || 'Ficha salva como teste/interno; nao entra como cliente real.',
                    user: req.user,
                    mode: state.human?.mode || 'manual'
                });
                operationalOrderSync = { ok: false, skipped: true, reason: 'test_contact_no_dropi_or_meta' };
            } else if (customerDataBlockedResponse) {
                operationalOrderSync = { ok: false, skipped: true, reason: 'customer_data_not_ready' };
            } else if (!customerDataBlockedResponse && shouldCreateOperationalOrderFromDraft(cleanDraft, internalOrTest)) {
                deferredOperationalOrderDraft = cleanDraft;
                operationalOrderSync = {
                    ok: false,
                    skipped: true,
                    reason: 'deferred_until_customer_state_saved'
                };
            }
        }
        const terminalStatusV203 = manualTerminalStatusV203(customerDraft?.status);
        if (terminalStatusV203 && state.countryCode === 'EC') {
            const peer = ecPhoneV203(state.phoneDigits);
            if (!peer || peer !== ecPhoneV203(req.params.phone) || req.user?.role !== 'admin') {
                return res.status(409).json({ success: false, error: 'manual_historical_customer_scope_invalid' });
            }
            const targetId = state.metadata?.customerDraft?.currentNegotiationOrderId || state.metadata?.customerDraft?.orderId || '';
            const targetOrder = targetId ? await Order.findOne({ country: 'EC', orderId: targetId }) : null;
            if (targetOrder && ecPhoneV203(targetOrder.customer?.phone) !== peer) {
                return res.status(409).json({ success: false, error: 'manual_historical_order_customer_mismatch' });
            }
            const audit = {
                version: 203, source: 'authenticated_operator', recordedAt: new Date().toISOString(),
                actorId: String(req.user._id || req.user.id), actor: req.user.email || req.user.name,
                phone: peer, orderId: targetOrder?.orderId || '', previousStatus: targetOrder?.status || previousHistoricalDraftV203.status,
                status: terminalStatusV203, reason: String(note || 'Atualizacao manual pelo painel; data efetiva nao informada.').slice(0, 3000)
            };
            if (targetOrder) {
                targetOrder.status = terminalStatusV203;
                targetOrder.manualHistoricalStatusV203 = audit;
                targetOrder.notes = `${targetOrder.notes || ''}\n[MANUAL_HISTORICAL_STATUS_V203] ${JSON.stringify(audit)}`.trim();
                await targetOrder.save();
                const checked = await Order.findOne({ orderId: targetOrder.orderId, country: 'EC' }).lean();
                if (checked?.status !== terminalStatusV203) throw new Error('manual_historical_order_read_after_write_failed');
            }
            const shipment = targetOrder ? await Shipment.findOne({ country: 'EC', orderId: targetOrder.orderId }).lean() : null;
            const pause = manualShipmentTerminalReviewV203({ order: targetOrder, shipment, audit });
            if (pause) {
                await Shipment.updateOne(pause.filter, pause.update);
                if (!await Shipment.findOne({ ...pause.filter, 'review.manualOnly': true, 'review.reviewStatus': 'manual_terminal_recorded_v203' }).lean()) throw new Error('manual_historical_shipment_pause_not_persisted');
            }
            state.metadata = manualHistoricalMetadataV203(state.metadata || {}, audit);
            state.markModified('metadata');
            manualHistoricalPersistenceV203 = { orderId: targetOrder?.orderId || '', orderVerified: Boolean(targetOrder), ledgerOnly: !targetOrder, shipmentNotificationsPaused: Boolean(pause), status: terminalStatusV203 };
        }
        await state.save();
        if (deferredOperationalOrderDraft) {
            try {
                const cleanDraft = deferredOperationalOrderDraft;
                operationalOrderSync = await ensureOperationalOrderForConfirmedDraft({
                    draft: cleanDraft,
                    req,
                    state
                });
                if (operationalOrderSync?.orderId) {
                    state.metadata = {
                        ...(state.metadata || {}),
                        customerDraft: {
                            ...((state.metadata || {}).customerDraft || {}),
                            orderId: operationalOrderSync.orderId,
                            product: operationalOrderSync.productName || cleanDraft.product || '',
                            productKey: operationalOrderSync.productKey || '',
                            sourceOrderId: cleanDraft.sourceOrderId || cleanDraft.orderId || '',
                            previousOrderId: operationalOrderSync.previousOrderId || cleanDraft.previousOrderId || '',
                            currentNegotiationOrderId: cleanDraft.currentNegotiationOrderId || operationalOrderSync.orderId
                        }
                    };
                    if (operationalOrderSync.repurchase) {
                        state.metadata.customerDraft.currentNegotiationOrderId = operationalOrderSync.orderId;
                    }
                    await state.save();
                }
            } catch (error) {
                operationalOrderSync = customerStateSavedOrderSyncFailureV123(error);
                console.warn(`[EC-PANEL-STATUS-V123] ficha/status salvos; sincronizacao opcional do pedido nao concluida: ${operationalOrderSync.reason}`);
            }
        }
        await registerPanelAction({
            state,
            action: 'produto_negociacao_alterado',
            label: 'Produto da negociação alterado',
            by: req.user?.name || req.user?.email || '',
            detail: `${productBeforeSave || 'nao_definido'} -> ${productAfterSave || 'nao_definido'}`,
            before: { productKey: productBeforeSave || '' },
            after: { productKey: productAfterSave || '' }
        });
        const unifiedSync = customerDraft && typeof customerDraft === 'object'
            ? syncCustomerDraftFromState(state, { action: 'contact_saved_from_whatsapp_panel' })
            : { ok: false, skipped: true, reason: 'no_customer_draft' };
        if (manualHistoricalPersistenceV203) {
            const evidence = readEcLegacyHistoryV203(state.phoneDigits);
            const expected = terminalStatusV203 === 'delivered' ? 'entregue' : 'devolvido';
            const leadId = Number(unifiedSync?.lead_id || unifiedSync?.leadId || unifiedSync?.id || 0);
            const persisted = evidence.available && leadId > 0 && evidence.leads.some(row => Number(row.id) === leadId && row.status === expected);
            if (unifiedSync?.ok !== true || !persisted) return res.status(409).json({ success: false,
                error: 'manual_historical_ledger_read_after_write_failed', manualHistoricalPersistenceV203, falseSuccessPrevented: true });
            manualHistoricalPersistenceV203.ledgerVerified = true;
        }
        let confirmedPersistence = null;
        if (deferredOperationalOrderDraft) {
            const correlationId = `panel-confirm-${Date.now()}-${crypto.randomBytes(4).toString('hex')}`;
            const operator = req.user?.email || req.user?.name || 'panel';
            const leadId = String(unifiedSync?.lead_id || unifiedSync?.leadId || unifiedSync?.id || '').replace(/\D/g, '');
            const adminOrderId = leadId ? `EC-ADMIN-${leadId}` : '';
            const failConfirmedPersistence = (status, code, message, detail = {}) => {
                console.error('[PANEL_CONFIRM_V158]', JSON.stringify({
                    event: 'panel_confirm_failure',
                    correlationId,
                    leadId,
                    orderId: operationalOrderSync?.orderId || '',
                    operator,
                    requestedState: 'confirmado',
                    code,
                    ...detail,
                    timestamp: new Date().toISOString()
                }));
                return res.status(status).json({
                    success: false,
                    error: code,
                    message,
                    correlationId,
                    confirmedPersistence: {
                        persistenceVerified: false,
                        readAfterWriteVerified: false,
                        falseSuccessPrevented: true,
                        ...detail
                    }
                });
            };

            if (!unifiedSync?.ok || !leadId) {
                return failConfirmedPersistence(
                    409,
                    'panel_confirm_lead_persistence_failed',
                    'A ficha foi preservada, mas o pedido nao foi confirmado. Atualize o painel e tente novamente.',
                    {
                        matchedCount: Number(unifiedSync?.matchedCount || 0),
                        modifiedCount: Number(unifiedSync?.modifiedCount || 0),
                        finalPersistedState: unifiedSync?.finalStatus || unifiedSync?.status || ''
                    }
                );
            }

            if (!operationalOrderSync?.ok) {
                const persistedDraft = state.metadata?.customerDraft || deferredOperationalOrderDraft;
                const hasOrderIdentity = [
                    persistedDraft.orderId,
                    persistedDraft.currentNegotiationOrderId,
                    persistedDraft.previousOrderId,
                    persistedDraft.sourceOrderId
                ].some((value) => String(value || '').trim());
                const retryDraft = {
                    ...persistedDraft,
                    ...(!hasOrderIdentity ? {
                        orderId: adminOrderId,
                        sourceOrderId: adminOrderId,
                        previousOrderId: adminOrderId
                    } : {})
                };
                try {
                    operationalOrderSync = await ensureOperationalOrderForConfirmedDraft({
                        draft: retryDraft,
                        req,
                        state
                    });
                } catch (error) {
                    operationalOrderSync = customerStateSavedOrderSyncFailureV123(error);
                }
            }

            if (!operationalOrderSync?.ok || !operationalOrderSync?.orderId) {
                return failConfirmedPersistence(
                    409,
                    operationalOrderSync?.errorCode || 'panel_confirm_order_persistence_failed',
                    'A ficha foi preservada, mas o pedido operacional nao foi confirmado. Nenhum envio externo foi feito.',
                    {
                        matchedCount: 0,
                        modifiedCount: 0,
                        finalPersistedState: operationalOrderSync?.reason || 'order_missing'
                    }
                );
            }

            const persistedOrder = await Order.findOne({
                country: 'EC',
                orderId: operationalOrderSync.orderId
            });
            if (!persistedOrder || persistedOrder.status !== 'confirmed' || !persistedOrder.confirmedAt) {
                return failConfirmedPersistence(
                    409,
                    'panel_confirm_order_read_after_write_failed',
                    'O pedido nao permaneceu no estado confirmado. Nenhum sucesso foi declarado.',
                    {
                        matchedCount: persistedOrder ? 1 : 0,
                        modifiedCount: 0,
                        finalPersistedState: persistedOrder?.status || 'missing'
                    }
                );
            }

            const panelPersistence = persistConfirmedOrderToOnlineAdminPanelV158(persistedOrder, {
                action: 'panel_confirmed_human_v158',
                leadId,
                requestedBy: operator,
                correlationId
            });
            if (!panelPersistence.ok) {
                return failConfirmedPersistence(
                    panelPersistence.reason === 'lead_not_found' ? 404 : 409,
                    panelPersistence.reason || 'panel_confirm_sqlite_read_after_write_failed',
                    'O pedido foi preservado, mas a lista Confirmados nao confirmou a persistencia. Atualize e tente novamente.',
                    {
                        matchedCount: Number(panelPersistence.matchedCount || 0),
                        modifiedCount: Number(panelPersistence.modifiedCount || 0),
                        finalPersistedState: panelPersistence.finalStatus || ''
                    }
                );
            }

            state.metadata = {
                ...(state.metadata || {}),
                customerDraft: {
                    ...((state.metadata || {}).customerDraft || {}),
                    orderId: persistedOrder.orderId,
                    sourceOrderId: adminOrderId,
                    previousOrderId: persistedOrder.previousOrderId || adminOrderId,
                    currentNegotiationOrderId: persistedOrder.orderId,
                    status: 'confirmado',
                    updatedAt: new Date().toISOString()
                }
            };
            state.markModified('metadata');
            await state.save();
            const reloadedOrder = await Order.findOne({
                country: 'EC',
                orderId: persistedOrder.orderId,
                status: 'confirmed',
                confirmedAt: { $ne: null }
            }).lean();
            if (!reloadedOrder) {
                return failConfirmedPersistence(
                    409,
                    'panel_confirm_final_read_after_write_failed',
                    'A leitura final nao comprovou o pedido confirmado. Nenhum sucesso foi declarado.',
                    {
                        matchedCount: 0,
                        modifiedCount: Number(panelPersistence.modifiedCount || 0),
                        finalPersistedState: 'missing'
                    }
                );
            }
            confirmedPersistence = {
                persistenceVerified: true,
                readAfterWriteVerified: true,
                visibleInConfirmedQuery: true,
                falseSuccessPrevented: true,
                correlationId,
                leadId,
                orderId: persistedOrder.orderId,
                previousState: panelPersistence.previousStatus || '',
                requestedState: 'confirmado',
                finalPersistedState: panelPersistence.finalStatus,
                matchedCount: Number(panelPersistence.matchedCount || 0),
                modifiedCount: Number(panelPersistence.modifiedCount || 0)
            };
            console.info('[PANEL_CONFIRM_V158]', JSON.stringify({
                event: 'panel_confirm_success',
                ...confirmedPersistence,
                operator,
                timestamp: new Date().toISOString()
            }));
        }
        if (
            operationalOrderSync?.orderId
            && operationalOrderSync?.purchase?.eventId
            && !operationalOrderSync?.adminPurchaseLock?.ok
        ) {
            const syncedLeadId = unifiedSync?.lead_id || unifiedSync?.leadId || unifiedSync?.id || '';
            const syncedOrder = await Order.findOne({ orderId: operationalOrderSync.orderId });
            operationalOrderSync.adminPurchaseLock = recordOnlineAdminPurchaseLock({
                order: syncedOrder,
                purchase: operationalOrderSync.purchase,
                sourceOrderId: syncedLeadId ? `EC-ADMIN-${syncedLeadId}` : operationalOrderSync.sourceOrderId,
                country: 'EC'
            });
            if (!operationalOrderSync.adminPurchaseLock?.ok && !operationalOrderSync.adminPurchaseLock?.skipped) {
                console.warn('[META] falha ao gravar lock Purchase apos sync do painel:', operationalOrderSync.adminPurchaseLock);
            }
        }
        res.json({ ...customerStateResponseV125({
            state,
            unifiedSync,
            operationalOrderSync,
            customerDataBlockedResponse,
            confirmedPersistence
        }), ...(manualHistoricalPersistenceV203 ? { manualHistoricalPersistenceV203 } : {}) });
    } catch (error) {
        console.error('Update contact state error:', error);
        res.status(error.status || 500).json({
            error: error.code || 'Failed to update contact state',
            message: error.status === 422 ? error.message : undefined,
            customerDataResolution: error.status === 422 ? error.resolution : undefined
        });
    }
});

router.post('/contact-state/:phone/identity-conflict', ecPanelStatusAuthenticatedActionV177, async (req, res) => {
    try {
        const state = await findOrCreateContactState(req.params.phone);
        const resolution = String(req.body?.resolution || '').trim().toUpperCase();
        if (!['KEEP_CURRENT', 'USE_RECEIVED'].includes(resolution)) {
            return res.status(400).json({ error: 'invalid_identity_resolution' });
        }
        const before = state.metadata?.identityConflict || null;
        if (!resolveIdentityConflict({
            state,
            resolution,
            by: req.user?.name || req.user?.email || '',
            at: new Date()
        })) {
            return res.status(409).json({ error: 'identity_conflict_not_pending' });
        }
        await state.save();
        await registerPanelAction({
            state,
            action: 'conflito_identidade_resolvido',
            label: 'Conflito de nome resolvido',
            by: req.user?.name || req.user?.email || '',
            detail: resolution,
            before,
            after: state.metadata?.identityConflict || null
        });
        return res.json({ success: true, state });
    } catch (error) {
        console.error('Resolve identity conflict error:', error);
        return res.status(500).json({ error: 'failed_to_resolve_identity_conflict' });
    }
});

// GET /api/whatsapp/templates
router.get('/templates', async (req, res) => {
    try {
        const country = normalizePanelCountry(req.query.country);
        const templates = await listAudioTemplates(country);
        res.json({ templates });
    } catch (error) {
        console.error('Get templates error:', error);
        res.status(500).json({ error: 'Failed to fetch templates' });
    }
});

router.get('/reengagement/preview', adminOnly, async (req, res) => {
    try {
        const hours = Number.parseInt(String(req.query.hours || '48'), 10);
        const limit = Number.parseInt(String(req.query.limit || '50'), 10);
        const country = normalizePanelCountry(req.query.country || 'EC');
        const candidates = await listReengagementCandidates({ hours, limit, country });
        res.json({ candidates });
    } catch (error) {
        console.error('Reengagement preview error:', error);
        res.status(500).json({ error: 'Failed to build reengagement preview' });
    }
});

router.post('/reengagement/send', adminOnly, async (req, res) => {
    try {
        const { chatId, phone = '', text, sessionId = null } = req.body || {};
        if (!chatId || !text) {
            return res.status(400).json({ error: 'chatId and text are required' });
        }

        const result = await sendReengagementToChat({ chatId, phone, text, sessionId });
        res.json(result);
    } catch (error) {
        console.error('Reengagement send error:', error);
        res.status(500).json({ error: error.message || 'Failed to send reengagement' });
    }
});

router.get('/reengagement/templates', adminOnly, async (_req, res) => {
    res.json({ templates: buildLeadRecoveryTemplates() });
});

// Shared B01 progress for automatic entry and authenticated manual initiation.
const b01ActorV216 = req => Boolean(/^Bearer [^\s]+$/.test(req.headers?.authorization || '') && /^[a-f0-9]{24}$/i.test(String(req.user?._id || '')) && req.user?.isActive === true && ['admin', 'operator'].includes(req.user?.role));
const b01PublicV216 = job => job ? ({ version: job.version, status: job.status, reason: job.reason || '',
    nextAt: job.nextAt, cursor: job.cursor, greetingAccepted: job.steps?.[0]?.status === 'accepted',
    sent: (job.steps || []).slice(1).filter(s => s.status === 'accepted').length, total: 4,
    steps: (job.steps || []).map(s => ({ label: s.label, status: s.status, providerMessageId: s.providerMessageId || '' })) }) : null;
router.get('/b01-v216', authMiddleware, async (req, res) => {
    if (!b01ActorV216(req)) return res.status(401).json({ error: 'Sessao autenticada de operador obrigatoria' });
    try {
        const phone = digitsOnly(req.query.phone);
        if (!/^(?:593[2-79]\d{8}|5515998038637)$/.test(phone)) return res.status(400).json({ error: 'Telefone fora do escopo EC' });
        const state = await ContactState.findOne({ phoneDigits: phone }).select('_id').lean();
        return res.json({ success: true, job: state ? b01PublicV216(await getVitPowerB01V216(state._id)) : null });
    } catch { return res.status(500).json({ error: 'Falha ao consultar progresso B01' }); }
});
router.post('/b01-v216', authMiddleware, async (req, res) => {
    if (!b01ActorV216(req)) return res.status(401).json({ error: 'Sessao autenticada de operador obrigatoria' });
    try {
        const phone = digitsOnly(req.body.phone);
        if (!/^(?:593[2-79]\d{8}|5515998038637)$/.test(phone)) return res.status(400).json({ error: 'Telefone fora do escopo EC' });
        const state = await ContactState.findOne({ phoneDigits: phone });
        if (!state) return res.status(404).json({ error: 'Contato nao encontrado' });
        const existing = await getVitPowerB01V216(state._id);
        if (existing) return res.json({ success: true, job: b01PublicV216(existing) });
        const msg = await Message.findOne({ peerPhone: phone, sessionId: 'zapi', provider: 'zapi', isFromMe: false }).sort({ createdAt: -1, timestamp: -1 }).lean();
        if (!msg) return res.status(409).json({ error: 'B01 exige entrada WhatsApp comprovada' });
        const result = await runPersistedB01V216({ contactId: state._id, manualActor: req.user }, async () => {
        applyManualSendHold(state, { phone, user: req.user });
        await state.save();
        return handleVitPowerB01InboundV216({ contactId: state._id, phone,
            chatId: msg.chatId, sessionId: 'zapi', inboundId: String(msg._id), text: msg.body,
            productKey: 'vit_power_ec', origin: 'manual' });
        });
        return res.status(result.handled ? 200 : 409).json({ success: result.handled, job: b01PublicV216(result.job), error: result.handled ? undefined : result.reason });
    } catch { return res.status(500).json({ error: 'B01 nao iniciado; consultar progresso antes de tentar novamente' }); }
});

// POST /api/whatsapp/send
router.post('/send', authMiddleware, async (req, res) => {
    if (req.body?.funnelBlockStep?.block === 'B01' && req.body?.funnelBlockStep?.total === 4) return res.status(409).json({ error: 'Atualize o painel: B01 usa progresso protegido no servidor.' });
    if (hasManualHumanRequest(req)) {
        await interruptVitPowerB01V216(req.body?.phone || req.body?.to || '');
        return executeManualHumanRequest(req, res);
    }
    try {
        const {
            phone,
            message,
            isMedia,
            sessionId,
            fileName = '',
            quotedMessageId = '',
            country = '',
            clientGeneratedId = ''
        } = req.body;
        const sendMode = req.body?.sendMode === 'manual_panel' ? 'manual_panel' : '';
        assertEcPanelManualSendV115({ sendMode });
        const manualMediaCountry = country === 'BR' && isBrazilPanelTestPhone(phone) ? 'EC' : country;
        const manualPanelMediaAuthorized = sendMode === 'manual_panel' && Boolean(req.user) && manualMediaCountry === 'EC';
        let storedMessageRecordId = '';
        const allowAudioDedupeBypass = sendMode === 'manual_panel'
            || req.body?.allowAudioDedupeBypass === true;
        const forceZapiManualTest = shouldForceZapiForManualTestSend(phone, sendMode);
        const effectiveSessionId = forceZapiManualTest ? 'zapi' : sessionId;
        if (req.body?.funnelBlockStep?.block === 'B01' && req.body?.funnelBlockStep?.total === 4) {
            return res.status(409).json({ error: 'Atualize o painel: B01 usa progresso protegido no servidor.' });
        }
        if (phone && sendMode === 'manual_panel') await interruptVitPowerB01V216(phone);
        if (!phone || !message) {
            return res.status(400).json({ error: 'Phone and message required' });
        }

        if (!isMedia && sendMode === 'manual_panel' && warmupPanelCommandConfig(message)) {
            const result = await applyWarmupPanelCommand({
                phone,
                message,
                user: req.user,
                sessionId,
                country: country || 'EC'
            });
            return res.json({
                success: true,
                handled: 'warmup_panel_command',
                sent: false,
                message: result?.message || 'Codigo aplicado ao contato.',
                state: result?.state,
                command: result?.command,
                label: result?.label
            });
        }

        if (!isMedia && isManualCloseCommand(message)) {
            const state = await applyManualCloseCommand({
                phone,
                message,
                user: req.user,
                sessionId
            });
            return res.json({
                success: true,
                handled: 'manual_close_command',
                sent: false,
                message: 'Venda marcada como fechada e automacao pausada para este cliente.',
                state
            });
        }

        if (!isMedia && isManualAttendingCommand(message)) {
            const { state, unifiedSync } = await applyManualAttendingCommand({
                phone,
                message,
                user: req.user,
                sessionId
            });
            return res.json({
                success: true,
                handled: 'manual_attending_command',
                sent: false,
                message: 'Atendimento humano marcado. Bot pausado ate liberar auto.',
                state,
                unifiedSync
            });
        }

        if (!isMedia && sendMode === 'manual_panel' && panelActionCommandConfig(message)) {
            const result = await applyPanelActionCommand({
                phone,
                message,
                user: req.user,
                country: country || 'EC'
            });
            return res.json({
                success: true,
                handled: 'panel_action_command',
                sent: false,
                message: result?.message || 'Acao marcada no painel.',
                state: result?.state,
                command: result?.command,
                label: result?.label
            });
        }

        const canonicalPostSale = await sendCanonicalPanelPostSaleV147R6({
            request: req.body, operator: req.user?._id?.toString?.() || 'ana_lopez',
            authenticatedManualAttendant: sendMode === 'manual_panel',
            sendFn: async ({ event, shipment, beforeSend }) => {
                let payload = message;
                if (isMedia) {
                    if (event.component === 'GUIDE_PDF') {
                        const { prepareA07InvoiceV147R6R2 } = await import('../services/shipmentMessageService.js');
                        payload = await prepareA07InvoiceV147R6R2(shipment);
                    } else if (String(message).startsWith('data:audio/')) {
                        const directory = manualUploadsDirV129();
                        fs.mkdirSync(directory, { recursive: true });
                        const extension = String(message).startsWith('data:audio/mpeg;') ? '.mp3' : '.ogg';
                        payload = path.join(directory, Date.now() + '_' + crypto.randomBytes(6).toString('hex') + extension);
                        fs.writeFileSync(payload, Buffer.from(String(message).split(';base64,')[1], 'base64'));
                    } else payload = path.join(process.cwd(), 'public', normalizeLegacyMediaPath(message)
                        .replace(/^https:\/\/ec\.maxlien\.shop(?=\/media\/)/, '')
                        .replace(/^\/opt\/vitalismen-automacao\/releases\/[^/]+\/public(?=\/media\/)/, ''));
                }
                if (beforeSend && !await beforeSend()) return { ok: false, providerAttempted: false, reason: 'stale_a07_component' };
                return sendWhatsAppMessage(phone, payload, { isMedia: Boolean(isMedia), sessionId: effectiveSessionId,
                    sendMode, country, manualPanelMediaAuthorized, allowExistingDropiOrder: true, returnDetails: true,
                    canonicalPostSale: true, outboundContext: 'shipment_status',
                    dedupeValue: event.dedupeKey, allowAudioDedupeBypass: true,
                    bypassDedupe: !isMedia, allowTextDedupeBypass: !isMedia, allowHistoryDedupeBypass: !isMedia });
            },
            recordFn: async ({ result, event }) => {
                const state = await findOrCreateContactState(phone);
                applyManualSendHold(state, { phone, user: req.user });
                await state.save();
                return recordManualOutboundMessage({ phone, body: isMedia ? '' : message,
                    type: event.component === 'GUIDE_PDF' ? 'document' : isMedia ? 'audio' : 'chat', mediaUrl: isMedia && !String(message).startsWith('data:') ? message : '',
                    user: req.user, sessionId: result.provider === 'zapi' ? (zapiOperationalPanelPhone() || effectiveSessionId) : effectiveSessionId,
                    deliveryStatus: 'provider_accepted', provider: result.provider || '', providerMessageId: result.providerMessageId,
                    providerZaapId: result.providerZaapId || '', providerStatus: result.providerStatus || '',
                    providerPayload: result.providerPayload || null, clientGeneratedId });
            }
        });
        if (canonicalPostSale.handled) return res.status(canonicalPostSale.success ? 200 : 409).json(canonicalPostSale);

        if (isMedia) {
            if (typeof message !== 'string') {
                return res.status(400).json({ error: 'For media, message must be a string' });
            }

            if (message.startsWith('data:')) {
                const match = message.match(/^data:([^;]+);base64,(.+)$/);
                if (!match) {
                    return res.status(400).json({ error: 'Invalid data URL (expected base64)' });
                }

                const rawMime = match[1];
                const originalFileName = String(fileName || '').trim();
                const extFromName = path.extname(originalFileName).slice(1).toLowerCase();
                const mimeFromExt = (ext) => {
                    const map = {
                        jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png',
                        webp: 'image/webp', gif: 'image/gif', heic: 'image/heic',
                        heif: 'image/heif', mp3: 'audio/mpeg', mpeg: 'audio/mpeg',
                        ogg: 'audio/ogg', opus: 'audio/ogg', m4a: 'audio/mp4',
                        aac: 'audio/aac', wav: 'audio/wav', webm: 'video/webm',
                        mp4: 'video/mp4', mov: 'video/quicktime'
                    };
                    return map[ext] || '';
                };
                const mime = rawMime === 'application/octet-stream' || rawMime === 'application/bin'
                    ? (mimeFromExt(extFromName) || rawMime)
                    : rawMime;
                const b64 = match[2];
                const buf = Buffer.from(b64, 'base64');
                if (!buf?.length) {
                    return res.status(400).json({ error: 'Empty media payload' });
                }

                const uploadsDir = manualUploadsDirV129();
                if (!fs.existsSync(uploadsDir)) fs.mkdirSync(uploadsDir, { recursive: true });

                const extFromMime = (m, fallbackName = '') => {
                    const map = {
                        'image/jpeg': 'jpg', 'image/jpg': 'jpg', 'image/png': 'png',
                        'image/webp': 'webp', 'image/gif': 'gif', 'image/heic': 'heic',
                        'image/heif': 'heif', 'audio/mpeg': 'mp3',
                        'audio/mp3': 'mp3', 'audio/ogg': 'ogg', 'audio/webm': 'webm',
                        'audio/mp4': 'm4a', 'audio/aac': 'aac', 'audio/x-m4a': 'm4a',
                        'video/mp4': 'mp4', 'video/quicktime': 'mov', 'video/webm': 'webm',
                        'video/x-msvideo': 'avi', 'video/x-matroska': 'mkv'
                    };
                    const ext = path.extname(String(fallbackName || '')).slice(1).toLowerCase();
                    return map[m] || ext || (m.split('/')[1] || 'bin').split(';')[0];
                };

                const ext = extFromMime(mime, originalFileName);
                const filename = `${Date.now()}_${crypto.randomBytes(6).toString('hex')}.${ext}`;
                const filePath = path.join(uploadsDir, filename);
                fs.writeFileSync(filePath, buf);

                const mediaKind = mime.startsWith('audio/')
                    ? 'audio'
                    : mime.startsWith('image/')
                        ? 'image'
                        : mime.startsWith('video/')
                            ? 'video'
                            : 'media';
                const sendResult = await sendWhatsAppMessage(phone, filePath, {
                    isMedia: true,
                    sessionId: effectiveSessionId,
                    isPtt: mediaKind !== 'audio',
                    sendMode,
                    manualPanelMediaAuthorized,
                    allowAudioDedupeBypass,
                    allowExistingDropiOrder: sendMode === 'manual_panel',
                    country: manualMediaCountry,
                    returnDetails: true
                });
                const sent = typeof sendResult === 'object' ? sendResult.ok !== false : Boolean(sendResult);
                const mediaDeliveryStatus = sent && sendResult?.provider === 'zapi' ? 'provider_accepted'
                    : sent ? 'sent' : sendResult?.ambiguous === true ? 'unconfirmed' : 'request_failed';
                const state = await findOrCreateContactState(phone);
                applyManualSendHold(state, { phone, user: req.user });
                await state.save();
                const messageRecord = await recordManualOutboundMessage({
                    phone,
                    body: '',
                    type: mediaKind,
                    mediaUrl: `/media/uploads/${filename}`,
                    user: req.user,
                    sessionId: sendResult?.provider === 'zapi'
                        ? (zapiOperationalPanelPhone() || effectiveSessionId)
                        : effectiveSessionId,
                    deliveryStatus: mediaDeliveryStatus,
                    sendError: sent ? '' : sendResult?.ambiguous === true
                        ? 'Resultado incerto: confira no celular antes de tentar novamente.'
                        : sendResult?.error || 'WhatsApp nao retornou confirmacao da midia; conferir no aparelho.',
                    provider: sendResult?.provider || '',
                    providerMessageId: sendResult?.providerMessageId || '',
                    providerZaapId: sendResult?.providerZaapId || '',
                    providerStatus: sendResult?.providerStatus || '',
                    providerPayload: sendResult?.providerPayload || null,
                    clientGeneratedId
                });
                return res.json({
                    success: sent,
                    storedMediaUrl: `/media/uploads/${filename}`,
                    provider: sendResult?.provider || '',
                    providerMessageId: sendResult?.providerMessageId || '',
                    providerZaapId: sendResult?.providerZaapId || '',
                    messageRecordId: messageRecord?._id || '',
                    deliveryStatus: mediaDeliveryStatus
                });
            }

            const normalizedMediaMessage = normalizeLegacyMediaPath(message);
            if (!normalizedMediaMessage.startsWith('/media/')) {
                return res.status(400).json({ error: 'For media, message must be a /media/... path or a data:... base64 URL' });
            }

            const baseDir = path.join(process.cwd(), 'public', 'media');
            const relative = normalizedMediaMessage.replace(/^\/media\//, '');
            const uploadPath = manualUploadPathFromUrlV129(normalizedMediaMessage);
            const resolved = uploadPath && fs.existsSync(uploadPath) ? uploadPath : path.normalize(path.join(baseDir, relative));
            if (resolved !== uploadPath && !resolved.startsWith(baseDir)) {
                return res.status(400).json({ error: 'Invalid media path' });
            }
            const ext = path.extname(resolved).slice(1).toLowerCase();
            const mediaKind = ['ogg', 'opus', 'mp3', 'wav', 'm4a', 'aac', 'webm'].includes(ext)
                ? 'audio'
                : ['jpg', 'jpeg', 'png', 'gif', 'webp', 'heic', 'heif'].includes(ext)
                    ? 'image'
                    : ['mp4', 'mov', 'avi', 'mkv'].includes(ext)
                        ? 'video'
                        : 'media';
            const sendResult = await sendWhatsAppMessage(phone, resolved, {
                isMedia: true,
                sessionId: effectiveSessionId,
                sendMode,
                manualPanelMediaAuthorized,
                allowAudioDedupeBypass,
                allowExistingDropiOrder: sendMode === 'manual_panel',
                country: manualMediaCountry,
                returnDetails: true
            });
            const sent = typeof sendResult === 'object' ? sendResult.ok !== false : Boolean(sendResult);
            const mediaDeliveryStatus = sent && sendResult?.provider === 'zapi' ? 'provider_accepted'
                : sent ? 'sent' : sendResult?.ambiguous === true ? 'unconfirmed' : 'request_failed';
            const state = await findOrCreateContactState(phone);
            applyManualSendHold(state, { phone, user: req.user });
            await state.save();
            const messageRecord = await recordManualOutboundMessage({
                phone,
                body: '',
                type: mediaKind,
                mediaUrl: normalizedMediaMessage,
                user: req.user,
                sessionId: sendResult?.provider === 'zapi'
                    ? (zapiOperationalPanelPhone() || effectiveSessionId)
                    : effectiveSessionId,
                deliveryStatus: mediaDeliveryStatus,
                sendError: sent ? '' : sendResult?.ambiguous === true
                    ? 'Resultado incerto: confira no celular antes de tentar novamente.'
                    : sendResult?.error || 'WhatsApp nao retornou confirmacao da midia; conferir no aparelho.',
                provider: sendResult?.provider || '',
                providerMessageId: sendResult?.providerMessageId || '',
                providerZaapId: sendResult?.providerZaapId || '',
                providerStatus: sendResult?.providerStatus || '',
                providerPayload: sendResult?.providerPayload || null,
                clientGeneratedId
            });
            return res.json({
                success: sent,
                provider: sendResult?.provider || '',
                providerMessageId: sendResult?.providerMessageId || '',
                providerZaapId: sendResult?.providerZaapId || '',
                messageRecordId: messageRecord?._id || '',
                deliveryStatus: mediaDeliveryStatus
            });
        }

        const quotedMessage = quotedMessageId
            ? await Message.findById(String(quotedMessageId)).lean().catch(() => null)
            : null;
        const quotedMsg = buildQuotedMessageFromRecord(quotedMessage);
        const sendResult = await sendWhatsAppMessage(phone, message, {
            sessionId: effectiveSessionId,
            quotedMsg,
            sendMode,
            allowAudioDedupeBypass,
            country,
            bypassDedupe: forceZapiManualTest || sendMode === 'manual_panel',
            allowTextDedupeBypass: forceZapiManualTest || sendMode === 'manual_panel',
            allowHistoryDedupeBypass: forceZapiManualTest || sendMode === 'manual_panel',
            allowExistingDropiOrder: sendMode === 'manual_panel',
            force: forceZapiManualTest,
            provider: forceZapiManualTest ? 'zapi' : '',
            outboundContext: sendMode === 'manual_panel' ? 'manual_panel_text' : '',
            returnDetails: true
        });
        const sent = typeof sendResult === 'object' ? sendResult?.ok === true : Boolean(sendResult);
        const reconcileRequired = !sent && sendMode === 'manual_panel' && sendResult?.ambiguous === true;
        if (sent) {
            const state = await findOrCreateContactState(phone);
            applyManualSendHold(state, { phone, user: req.user });
            await state.save();
            const messageRecord = await recordManualOutboundMessage({
                phone,
                body: message,
                type: 'chat',
                user: req.user,
                sessionId: sendResult?.provider === 'zapi'
                    ? (zapiOperationalPanelPhone() || effectiveSessionId)
                    : effectiveSessionId,
                quotedMessage,
                deliveryStatus: sendResult?.provider === 'zapi' ? 'provider_accepted' : 'sent',
                provider: sendResult?.provider || '',
                providerMessageId: sendResult?.providerMessageId || '',
                providerZaapId: sendResult?.providerZaapId || '',
                providerStatus: sendResult?.providerStatus || '',
                providerPayload: sendResult?.providerPayload || null,
                clientGeneratedId
            });
            storedMessageRecordId = messageRecord?._id || '';
        } else {
            const messageRecord = await recordManualOutboundMessage({
                phone,
                body: message,
                type: 'chat',
                user: req.user,
                sessionId: sendResult?.provider === 'zapi'
                    ? (zapiOperationalPanelPhone() || effectiveSessionId)
                    : effectiveSessionId,
                quotedMessage,
                deliveryStatus: reconcileRequired ? 'unconfirmed' : 'request_failed',
                sendError: sendResult?.error || 'O WhatsApp não confirmou o envio.',
                provider: sendResult?.provider || '',
                providerMessageId: sendResult?.providerMessageId || '',
                providerZaapId: sendResult?.providerZaapId || '',
                providerStatus: sendResult?.providerStatus || '',
                providerPayload: sendResult?.providerPayload || null,
                clientGeneratedId
            });
            storedMessageRecordId = messageRecord?._id || '';
        }
        res.json({
            success: sent,
            provider: sendResult?.provider || '',
            providerMessageId: sendResult?.providerMessageId || '',
            providerZaapId: sendResult?.providerZaapId || '',
            messageRecordId: storedMessageRecordId,
            reconcileRequired,
            deliveryStatus: sent && sendResult?.provider === 'zapi' ? 'provider_accepted'
                : sent ? 'sent' : reconcileRequired ? 'unconfirmed' : 'request_failed'
        });
    } catch (error) {
        console.error('Send message error:', error);
        res.status(Number(error.statusCode) || 500).json({ error: error.message || 'Failed to send message' });
    }
});

// DEBUG: Test specific chat retrieval
router.get('/debug-chat/:phone', adminOnly, async (req, res) => {
    try {
        if (!debugRoutesEnabled) {
            return res.status(404).json({ error: 'Not found' });
        }

        const { phone } = req.params;
        const chatId = phone.includes('@') ? phone : `${phone}@c.us`;
        res.json({
            result: 'UNSUPPORTED_ON_BAILEYS_RUNTIME',
            chatId,
            message: 'Debug chat inspection from the legacy client was removed during consolidation.'
        });
    } catch (e) {
        console.error(e);
        res.status(500).json({ error: e.message });
    }
});

// DEBUG: Fix LIDs
router.get('/fix-lids', adminOnly, async (req, res) => {
    try {
        if (!debugRoutesEnabled) {
            return res.status(404).json({ error: 'Not found' });
        }

        const lids = await Message.distinct('chatId', { chatId: { $regex: /@lid$/ } });
        console.log(`Found ${lids.length} LIDs to fix`);
        const results = [];
        for (const lid of lids) {
            let real = null;

            // Manual mapping for the user's known case
            if (lid === '9681342844995@lid') {
                real = '553184539234@c.us';
            }

            if (real) {
                const newChatId = real.includes('@') ? real : `${real}@c.us`;
                const newPeerPhone = newChatId.replace(/\D/g, '');

                // Update everything
                const updateRes = await Message.updateMany(
                    { chatId: lid },
                    { $set: { chatId: newChatId, peerPhone: newPeerPhone } }
                );

                await Message.updateMany({ from: lid }, { $set: { from: newChatId } });
                await Message.updateMany({ to: lid }, { $set: { to: newChatId } });

                results.push({ lid, real: newChatId, updated: updateRes.modifiedCount });
            } else {
                results.push({ lid, error: 'Could not resolve to c.us' });
            }
        }

        res.json({ count: lids.length, results });
    } catch (e) {
        console.error(e);
        res.status(500).json({ error: e.message });
    }
});

export default router;
