import { giraDropiOffer } from '../services/gira21x/dropi-offer.mjs';
import express from 'express';
import { markDropiRecoveryV254, recoverDropiBeforeCreateV254, clearDropiFailureV254, recordExactDropiReceiptV254 } from '../services/dropiRecoveryV254Service.js';
import { ensureDropiSessionV254, findExactDropiReceiptV254 } from '../services/dropiSessionV254Service.js';
import { sqliteConfirmationTickV254, readConfirmationClaimV254 } from '../services/sqliteConfirmationBridgeV254Service.js';
import { integrationPolicyV254, withIntegrationScopeV254 } from '../services/orderIntegrationScopeV254Service.js';
import { preparePurchaseIntentV254, queuedPurchaseResponseV254, purchaseLedgerIdV254, purchaseProblemsV254 } from '../services/metaPurchaseDeliveryV254Service.js';
import { purchaseTickV254, purchaseStatusV254 } from '../services/orderIntegrationWorkerV254Service.js';
import MetaPurchaseDeliveryV254 from '../models/MetaPurchaseDeliveryV254.js';
import { automaticDropiPolicyV252, isAutomaticDropiContextV252, processConfirmedDropiDispatchV252, historicalDropiRecoveryGrantV252 } from '../services/confirmedDropiDispatchV252Service.js';
import crypto from 'crypto';
import { spawnSync } from 'child_process';
import { authMiddleware, adminOnly } from '../middleware/auth.js';
import { runPostSaleLinkedV270 } from '../services/postSaleLinkedV270Service.js';
import Shipment from '../models/Shipment.js';
import ContactState from '../models/ContactState.js';
import { historicalExternalPostSaleEvidenceV140 } from '../services/ecDropiStatusPostSaleV139Service.js';
import { ecManualDropiHumanActionV138, ecPanelStatusAuthenticatedActionV177 } from '../services/ecBotCoreRuntimeIntegrationV78Service.js';
import { assertEcDropiOrderReadyV138, ecDropiOrderReadinessV138, ecDropiCurrentDraftDeliveryV138, enrichEcDropiReadinessFlagsV138 } from '../services/ecDropiHumanAuthorizationV138Service.js';
import { resolveEcAdminDropiDraftBridgeV128, enrichEcAdminDropiDraftFlagsV128 } from '../services/ecAdminDropiDraftBridgeV128Service.js';
import AutomationRun from '../models/AutomationRun.js';
import {
    buildDroppiEcuadorOrderPayload,
    upsertDroppiEcuadorShipment,
    validateEcuadorDropiCustomerName,
    validateEcuadorDropiPhone
} from '../services/droppiEcuadorService.js';
import {
    notifyReadyForPickup,
    notifyPickupBonus,
    notifyProductUsage,
    notifyPickupProofRequest,
    notifyShipmentGuideGenerated,
    notifyTreatmentRefillReminder,
    processPickupProofSweep,
    notifyShipmentReturned,
} from '../services/shipmentMessageService.js';
import Order from '../models/Order.js';
import { assertCustomerHistoryForDropiV203 } from '../services/customerPurchaseEligibilityService.js';
import { sendPurchaseEventForOrder } from '../services/metaConversionsService.js';
import { importDroppiEcuadorText } from '../services/droppiEcuadorImportService.js';
import {
    prepareDroppiEcuadorSubmission,
    prepareDroppiEcuadorOrderForManualSubmit,
    submitDroppiEcuadorOrder,
    searchDroppiEcuadorOrdersFromPanel,
    syncActiveDroppiEcuadorOrdersFromPanel,
    syncDroppiEcuadorInvoiceForShipment,
    syncDroppiEcuadorFromPanel
} from '../services/droppiEcuadorBrowserService.js';
import {
    saveCarrierTrackingResult,
    trackCarrierGuide
} from '../services/carrierTrackingService.js';
import {
    markOnlineAdminPedidoEnviado,
    persistConfirmedOrderToOnlineAdminPanelV158,
    recordOnlineAdminPurchaseLock,
    syncOrderToOnlineAdminPanel,
    updateOnlineAdminLeadProductSelection
} from '../services/adminPanelStatusService.js';
import {
    countCarrierStatusSweepCandidates,
    countShipmentDispatchCandidates,
    getShipmentDispatchState,
    processCarrierStatusSweep,
    processShipmentStatusDispatch,
    setShipmentDispatchPaused
} from '../services/shipmentStatusDispatcherService.js';
import {
    buildGuidePrintReport,
    processGuidePrintDispatch
} from '../services/guidePrintDispatcherService.js';
import { findServientregaEcuadorAgencies } from '../services/servientregaEcuadorAgencyService.js';
import { getOrderDuplicateGuard } from '../services/orderDuplicateGuardService.js';
import {
    dropiManualReviewMessageV157,
    dropiManualReviewReasonForResultV157
} from '../services/dropiSubmitFailurePolicyV157Service.js';
import {
    ECUADOR_PRODUCTS,
    detectExplicitEcuadorProductKey,
    ecuadorPackageLabel,
    ecuadorProductMetadata,
    findEcuadorOfferByTotal,
    getEcuadorOffer,
    getEcuadorProductInfoByKey,
    listEcuadorDropiProducts,
    resolveEcuadorProductInfo,
    validateExplicitEcuadorProductSelection
} from '../services/ecuadorProductService.js';
import { canReauthorizeTurkesteroneDropi, resolveTurkesteroneDropiWarehouses } from '../services/turkesteroneDropiSupplyService.js';
import {
    logisticsCommunicationPolicy,
    publicLogisticsStateV29
} from '../services/logisticsCommunicationV29.js';
import { listDropiSyncCycles } from '../services/dropiSyncObservabilityService.js';
import { assertCustomerOrderDataReady } from '../services/customerDataResolutionService.js';
import {
    deliveredRepurchaseRegistrationDecision,
    panelOrderLifecycle
} from '../services/ecDeliveredRepurchaseService.js';

const router = express.Router();

router.post('/internal/post-sale-v270/cycle', async (req, res) => {
    if (req.postSaleV270Authorized !== true) return res.status(403).json({ error: 'v270_authority_required' });
    try {
        const report = await runPostSaleLinkedV270({ dryRun: req.body.mode === 'dry-run' });
        return res.json({ ok: true, report });
    } catch (error) {
        console.error('[POST-SALE-V270] cycle blocked:', error.message);
        return res.status(503).json({ ok: false, code: 'POST_SALE_V270_CYCLE_BLOCKED', reason: error.message });
    }
});

router.use(authMiddleware);
router.use(ecManualDropiHumanActionV138);

const activeDropiSubmitJobs = new Set();
let dropiSubmitQueue = Promise.resolve();

const getAdminLeadIdFromOrderId = (orderId) => {
    const match = String(orderId || '').match(/^EC-ADMIN-(\d+)$/i);
    return match ? Number.parseInt(match[1], 10) : null;
};

const parseMoney = (value, fallback = 0) => {
    const parsed = Number(String(value ?? '').replace(',', '.'));
    return Number.isFinite(parsed) ? parsed : fallback;
};

const VALID_PACKAGE_QUANTITIES = new Set([1, 2, 3, 6]);

const normalizePackageQuantity = (value) => {
    const parsed = Number.parseInt(String(value ?? '').trim(), 10);
    return VALID_PACKAGE_QUANTITIES.has(parsed) ? parsed : 0;
};

const packageLabel = (quantity, productInfo = null) => {
    const qty = normalizePackageQuantity(quantity);
    if (!qty) return 'sem quantidade';
    return productInfo ? ecuadorPackageLabel(productInfo, qty) : (qty === 1 ? '1 frasco' : `${qty} frascos`);
};

const getAdminLeadSnapshot = ({ orderId } = {}) => {
    const leadId = getAdminLeadIdFromOrderId(orderId);
    if (!leadId) return null;

    const python = `
import sqlite3, json
db_path = "/opt/maxlien-mvp/leads_ec.sqlite3"
lead_id = int(${JSON.stringify(leadId)})
con = sqlite3.connect("file:" + db_path + "?mode=ro", uri=True)
con.row_factory = sqlite3.Row
cur = con.cursor()
row = cur.execute("SELECT * FROM leads WHERE id=?", (lead_id,)).fetchone()
print(json.dumps(dict(row) if row else None, ensure_ascii=False))
con.close()
`;

    const result = spawnSync('python3', ['-'], {
        input: python,
        encoding: 'utf8',
        maxBuffer: 1024 * 1024
    });
    if (result.status !== 0) return null;
    try {
        return JSON.parse(result.stdout || 'null');
    } catch (_error) {
        return null;
    }
};

const getAdminLeadOperationalFlags = ({ ids = [] } = {}) => {
    const leadIds = Array.from(new Set((ids || [])
        .map((id) => Number.parseInt(String(id || '').trim(), 10))
        .filter((id) => Number.isFinite(id) && id > 0)))
        .slice(0, 3000);
    if (!leadIds.length) return {};

    const python = `
import sqlite3, json, re
db_path = "/opt/maxlien-mvp/leads_ec.sqlite3"
ids = ${JSON.stringify(leadIds)}
con = sqlite3.connect("file:" + db_path + "?mode=ro", uri=True)
con.row_factory = sqlite3.Row
cur = con.cursor()
cols = {row[1] for row in cur.execute("PRAGMA table_info(leads)").fetchall()}
wanted = [column for column in ["id", "phone", "status", "notes", "product_qty", "product_value", "name", "city", "province", "address", "country"] if column in cols]
flags = {}
if wanted:
    placeholders = ",".join(["?"] * len(ids))
    rows = cur.execute("SELECT " + ",".join(wanted) + " FROM leads WHERE id IN (" + placeholders + ")", ids).fetchall()
    marker_pattern = re.compile(
        r"\\[DROPI_PRODUCT\\]\\s*key=([^;\\r\\n]+);\\s*name=([^;\\r\\n]+);\\s*priceCatalog=([^;\\r\\n]+);\\s*quantity=(\\d+);\\s*total=([0-9.,]+)",
        re.IGNORECASE,
    )
    allowed_products = {"tex_ultra_ec", "nitrix_ec", "vit_power_ec"}
    allowed_catalogs = {"normal", "promotional"}
    for row in rows:
        data = dict(row)
        lead_id = str(data.get("id"))
        status = str(data.get("status") or "").strip().lower().replace("-", "_")
        notes = str(data.get("notes") or "")
        flag = {"status": status}
        phone_digits = re.sub(r"\D", "", str(data.get("phone") or ""))
        if len(phone_digits) >= 9:
            flag["_phoneTail"] = phone_digits[-9:]
        marker = marker_pattern.search(notes)
        if marker:
            product_key = marker.group(1).strip().lower()
            product_name = marker.group(2).strip()
            price_catalog = marker.group(3).strip().lower()
            quantity = int(marker.group(4))
            total = float(marker.group(5).replace(",", "."))
            if product_key in allowed_products and price_catalog in allowed_catalogs and quantity in (1, 2, 3, 6) and total > 0:
                product_selection = {
                    "productKey": product_key,
                    "productName": product_name,
                    "priceCatalog": price_catalog,
                    "quantity": quantity,
                    "total": total,
                }
                flag.update(product_selection)
                flag["productSelection"] = product_selection
        if status == "confirmado":
            flag["_draftBridgeLead"] = data
        flags[lead_id] = flag

lock_table_exists = cur.execute(
    "SELECT 1 FROM sqlite_master WHERE type='table' AND name='purchase_capi_lock'"
).fetchone()
if lock_table_exists:
    lock_cols = {row[1] for row in cur.execute("PRAGMA table_info(purchase_capi_lock)").fetchall()}
    required_lock_cols = {"lead_id", "status", "event_id", "response_payload", "error", "created_at", "updated_at"}
    if required_lock_cols.issubset(lock_cols):
        placeholders = ",".join(["?"] * len(ids))
        locks = cur.execute(
            "SELECT lead_id,status,event_id,response_payload,error,created_at,updated_at "
            "FROM purchase_capi_lock WHERE lead_id IN (" + placeholders + ")",
            ids,
        ).fetchall()
        for lock in locks:
            data = dict(lock)
            lead_id = str(data.get("lead_id"))
            flag = flags.setdefault(lead_id, {})
            response = {}
            try:
                response = json.loads(data.get("response_payload") or "{}")
            except Exception:
                response = {}
            if not isinstance(response, dict):
                response = {}
            lock_status = str(data.get("status") or "").strip().lower()
            lock_error = str(data.get("error") or "").strip()
            if lock_error and not response.get("error"):
                response["error"] = lock_error
            flag["metaPurchaseEventId"] = str(data.get("event_id") or "")
            flag["metaPurchaseResponse"] = response
            if lock_status == "sent":
                flag["metaPurchaseSentAt"] = data.get("updated_at") or data.get("created_at") or ""
print(json.dumps({"flags": flags}, ensure_ascii=False))
con.close()
`;

    const result = spawnSync('python3', ['-'], {
        input: python,
        encoding: 'utf8',
        maxBuffer: 2 * 1024 * 1024
    });
    if (result.status !== 0) {
        throw new Error(result.stderr || result.stdout || 'admin_lead_flags_failed');
    }
    const parsed = JSON.parse(result.stdout || '{"flags":{}}');
    return parsed.flags || {};
};

const createOperationalOrderFromAdminLead = async (requestedOrderId, lead) => {
    const leadId = getAdminLeadIdFromOrderId(requestedOrderId);
    if (!leadId || !lead) return null;
    const phone = String(lead.phone || '').trim();
    const phoneDigits = phone.replace(/\D/g, '');
    const status = String(lead.status || '').trim().toLowerCase();
    if (!phoneDigits || status !== 'confirmado') return null;

    const quantity = normalizePackageQuantity(lead.product_qty);
    const total = parseMoney(lead.product_value, 0);
    if (!quantity || total <= 0) return null;
    const createdAt = lead.created_at ? new Date(lead.created_at) : null;
    const draftBridge = resolveEcAdminDropiDraftBridgeV128({
        lead,
        state: await findContactStateForAdminLead(lead),
        orderId: requestedOrderId
    });
    const productInfo = draftBridge?.product
        || resolveEcuadorProductInfo(lead.notes, lead.event_source_url, lead.utm_campaign, lead.utm_content);
    if(integrationPolicyV254()&&!draftBridge?.product&&!detectExplicitEcuadorProductKey(lead.notes,lead.event_source_url,lead.utm_campaign,lead.utm_content))throw Object.assign(Error('Produto do pedido precisa de confirmacao explicita.'),{status:409,code:'confirmation_product_unproven'});
    const order = new Order({
        ...(draftBridge?.orderFields || {}),
        orderId: requestedOrderId,
        ...(integrationPolicyV254() && lead._integrationIntakeKeyV254 ? { integrationIntakeKeyV254: lead._integrationIntakeKeyV254, confirmedAt:new Date(lead._integrationOccurredAtV254) } : {}),
        country: 'EC',
        customer: {
            name: String(lead.name || '').trim(),
            phone,
            address: String(lead.address || '').trim(),
            city: String(lead.city || '').trim(),
            province: String(lead.province || '').trim()
        },
        package: {
            id: quantity,
            label: packageLabel(quantity, productInfo),
            quantity
        },
        total,
        currency: 'USD',
        status: 'confirmed',
        source: 'manual',
        entryAt: createdAt && !Number.isNaN(createdAt.getTime()) ? createdAt : new Date(),
        entryReason: 'admin_confirmed_dropi_bridge',
        notes: [
            'Criado automaticamente do painel admin para envio Dropi.',
            `Produto: ${productInfo.name}`,
            ...(draftBridge ? [draftBridge.marker] : []),
            `Lead admin EC #${leadId}`,
            `Status original: ${lead.status || ''}`
        ].join(' | ')
    });
    if(integrationPolicyV254()&&productInfo?.key)order.tracking={...(order.tracking?.toObject?.()||order.tracking||{}),productKey:productInfo.key};
    const commercialIntake=integrationPolicyV254()&&lead._integrationIntakeKeyV254&&!purchaseProblemsV254(order).length;
    if(!draftBridge){
        try{Object.assign(order,ecDropiCurrentDraftDeliveryV138(order,await findContactStateForAdminLead(lead)));}
        catch(error){
            if(!commercialIntake||error.code!=='dropi_current_customer_data_required')throw error;
            order.customerDataResolution={orderDataReady:false,blockedReasons:['saved_delivery_data_required_v254']};
        }
    }
    if(!commercialIntake||order.customerDataResolution?.orderDataReady===true)assertEcDropiOrderReadyV138(order);
    await order.save();
    return order;
};

const findCurrentOrderForAdminLead = async (requestedOrderId) => {
    const lead = getAdminLeadSnapshot({ orderId: requestedOrderId });
    const leadPhone = String(lead?.phone || '').replace(/\D/g, '');
    if (!leadPhone) return null;

    if (integrationPolicyV254()) {
        const hints = [...String(lead?.notes || '').matchAll(/Pedido automacao:\s*(EC-[A-Z0-9-]+)/gi)].map(x => x[1]);
        const id = hints.at(-1) || requestedOrderId;
        const canonical = await Order.findOne({ country: 'EC', orderId: id });
        return canonical && String(canonical.customer?.phone || '').replace(/\D/g, '') === leadPhone ? canonical : null;
    }
    const candidates = await Order.find({
        country: 'EC',
        status: { $in: ['draft', 'pending', 'confirmed', 'processing', 'shipped'] }
    }).sort({ updatedAt: -1 }).limit(300);

    const tail = leadPhone.slice(-9);
    const match = candidates.find((order) => {
        const orderPhone = String(order.customer?.phone || '').replace(/\D/g, '');
        return orderPhone && (
            orderPhone === leadPhone
            || orderPhone.endsWith(tail)
            || leadPhone.endsWith(orderPhone.slice(-9))
        );
    });

    if (!match) return null;
    match._mappedFromAdminLead = {
        requestedOrderId,
        leadId: lead.id,
        leadName: lead.name || '',
        leadPhone: lead.phone || ''
    };
    return match;
};

const findExistingOrderForDropiRequest = async (requestedOrderId) => {
    const order = await Order.findOne({ orderId: requestedOrderId });
    if (order) return order;
    return findCurrentOrderForAdminLead(requestedOrderId);
};

const findOrderForDropiRequest = async (requestedOrderId) => {
    const existingOrder = await findExistingOrderForDropiRequest(requestedOrderId);
    if (existingOrder) return existingOrder;
    const lead = getAdminLeadSnapshot({ orderId: requestedOrderId });
    return createOperationalOrderFromAdminLead(requestedOrderId, lead);
};

const activeRepurchaseStatuses = ['draft', 'pending', 'confirmed', 'processing', 'shipped'];

const findContactStateForAdminLead = async (lead = {}) => {
    const phoneDigits = String(lead.phone || '').replace(/\D/g, '');
    const tail = phoneDigits.slice(-9);
    if (!tail) return null;
    return ContactState.findOne({
        $or: [
            { phoneDigits: { $regex: `${tail}$` } },
            { chatId: { $regex: tail } },
            { 'metadata.customerDraft.phone': { $regex: `${tail}$` } }
        ]
    }).sort({ updatedAt: -1 });
};

const deliveredOrderForAdminLead = async (lead = {}) => {
    const phoneDigits = String(lead.phone || '').replace(/\D/g, '');
    const tail = phoneDigits.slice(-9);
    if (!tail) return { order: null, shipment: null };
    const deliveredExternal = async () => {
        const external = await Shipment.find({ country: 'EC', 'client.phone': { $regex: tail + '$' },
            'logistics.status': 'ENTREGADO', 'outcomes.delivered': true,
            'raw.historicalExternalReconciliation.source': 'HISTORICAL_EXTERNAL_RECONCILIATION'
        }).sort({ 'automation.deliveredConfirmedAt': -1, updatedAt: -1 }).limit(5);
        const shipment = external.find(item => historicalExternalPostSaleEvidenceV140(item)
            && String(item.client?.phone || '').replace(/\D/g, '') === phoneDigits
            && Number.isFinite(new Date(item.automation?.deliveredConfirmedAt || '').getTime()));
        if (!shipment) return { order: null, shipment: null };
        // Immutable prior-sale view only. Do not create an old Order, invent a
        // commercial snapshot, replay Purchase or reuse this ID for the new sale.
        return { shipment, order: { orderId: shipment.orderId, country: 'EC', status: 'delivered',
            customer: { phone: shipment.client.phone }, tracking: {},
            deliveredAt: shipment.automation.deliveredConfirmedAt,
            shippingStatus: 'ENTREGADO' } };
    };
    const orders = await Order.find({
        country: 'EC',
        'customer.phone': { $regex: `${tail}$` }
    }).sort({ updatedAt: -1, createdAt: -1 }).limit(100);
    if (!orders.length) return deliveredExternal();
    const shipments = await Shipment.find({
        country: 'EC',
        orderId: { $in: orders.map((order) => order.orderId).filter(Boolean) }
    }).sort({ 'logistics.lastStatusAt': -1, updatedAt: -1, createdAt: -1 });
    const shipmentByOrderId = new Map();
    for (const shipment of shipments) {
        if (!shipmentByOrderId.has(shipment.orderId)) shipmentByOrderId.set(shipment.orderId, shipment);
    }
    const order = orders.find((candidate) => panelOrderLifecycle({
        order: candidate,
        shipment: shipmentByOrderId.get(candidate.orderId) || null
    }).delivered) || null;
    if (!order) return deliveredExternal();
    return {
        order,
        shipment: shipmentByOrderId.get(order.orderId) || null
    };
};

const stagedOrderDataFromAdminLead = ({ lead = {}, state = null, previousOrder = null } = {}) => {
    const draft = state?.metadata?.customerDraft?.toObject?.()
        || state?.metadata?.customerDraft
        || {};
    const customerDataResolution = state?.customerDataResolution?.toObject?.()
        || state?.customerDataResolution
        || {};
    assertCustomerOrderDataReady(customerDataResolution);
    const quantity = normalizePackageQuantity(lead.product_qty || draft.quantity);
    const total = parseMoney(lead.product_value || draft.total, 0);
    if (!quantity || total <= 0) {
        const error = new Error('Quantidade e valor positivos sao obrigatorios para registrar a recompra.');
        error.status = 422;
        error.code = 'repurchase_quantity_total_required';
        throw error;
    }
    const productInfo = resolveEcuadorProductInfo(
        draft,
        previousOrder,
        lead.notes,
        lead.event_source_url,
        lead.utm_campaign,
        lead.utm_content
    );
    if (!productInfo?.key) {
        const error = new Error('Produto EC explicito obrigatorio para registrar a recompra.');
        error.status = 422;
        error.code = 'repurchase_explicit_product_required';
        throw error;
    }
    const phone = String(draft.phone || lead.phone || '').trim();
    const phoneDigits = phone.replace(/\D/g, '');
    const customer = {
        name: String(draft.name || lead.name || '').trim(),
        phone: phoneDigits ? `+${phoneDigits}` : phone,
        address: String(draft.address || lead.address || '').trim(),
        reference: String(draft.reference || '').trim(),
        city: String(draft.city || lead.city || '').trim(),
        province: String(draft.province || lead.province || '').trim()
    };
    const delivery = {
        mode: String(draft.deliveryMode || '').trim(),
        agencyId: String(draft.agencyId || '').trim(),
        agencyName: String(draft.agencyName || '').trim()
    };
    const missing = [
        ['nome', customer.name],
        ['telefone', customer.phone],
        ['endereco', customer.address],
        ['cidade', customer.city],
        ['provincia', customer.province]
    ].filter(([, value]) => !value).map(([field]) => field);
    if (missing.length) {
        const error = new Error(`Complete antes de registrar a recompra: ${missing.join(', ')}`);
        error.status = 422;
        error.code = 'repurchase_customer_data_required';
        throw error;
    }
    return {
        draft,
        customerDataResolution,
        quantity,
        total,
        productInfo,
        customer,
        delivery,
        tracking: {
            ...((state?.metadata?.tracking?.toObject?.() || state?.metadata?.tracking) || {}),
            productSelectionSource: 'manual_customer_draft',
            ...ecuadorProductMetadata(productInfo)
        }
    };
};

const ensurePurchaseForStagedOrder = async ({ order, req, sourceOrderId }) => {
    if (integrationPolicyV254()) return queuedPurchaseResponseV254(order);
    if (order.tracking?.metaPurchaseSentAt) {
        return {
            ok: true,
            skipped: true,
            alreadySent: true,
            eventId: order.tracking?.metaPurchaseEventId || order.orderId,
            response: order.tracking?.metaPurchaseResponse || null,
            sentAt: order.tracking?.metaPurchaseSentAt
        };
    }
    const purchase = await sendPurchaseEventForOrder(order);
    order.tracking = order.tracking || {};
    order.tracking.metaPurchaseEventId = purchase.eventId || order.orderId;
    if (purchase.ok) {
        order.tracking.metaPurchaseSentAt = new Date();
        order.tracking.metaPurchaseResponse = purchase.response;
    } else {
        order.tracking.metaPurchaseResponse = {
            ok: false,
            status: purchase.status,
            data: purchase.data,
            error: purchase.error
        };
    }
    await order.save();
    if (order.tracking?.metaPurchaseSentAt) {
        recordOnlineAdminPurchaseLock({
            order,
            purchase,
            sourceOrderId,
            country: 'EC'
        });
    }
    return purchase;
};

export const ensurePurchaseAfterHumanDropiSuccessV141 = async ({
    order,
    shipment,
    dropiResult,
    freshDropiSubmission = false,
    sourceOrderId = '',
    purchaseSender = sendPurchaseEventForOrder,
    purchaseLock = recordOnlineAdminPurchaseLock,
    persistOrder = async (target) => target.save()
} = {}) => {
    if (integrationPolicyV254()) return queuedPurchaseResponseV254(order);
    const dropiSucceeded = dropiResult?.ok === true || dropiResult?.success === true;
    if (!dropiSucceeded) return { ok: false, skipped: true, reason: 'dropi_not_successful' };
    if (freshDropiSubmission !== true) {
        return { ok: false, skipped: true, reason: 'historical_or_existing_dropi_submission' };
    }
    if (!shipment?.automation?.dropiSubmitAuthorizedAt) {
        return { ok: false, skipped: true, reason: 'human_dropi_authorization_missing' };
    }
    if (!order) return { ok: false, skipped: true, reason: 'order_missing' };
    if (order.tracking?.metaPurchaseSentAt) {
        return {
            ok: true,
            skipped: true,
            alreadySent: true,
            eventId: order.tracking?.metaPurchaseEventId || order.orderId
        };
    }
    try {
        const purchase = await purchaseSender(order);
        order.tracking = order.tracking || {};
        order.tracking.metaPurchaseEventId = purchase.eventId || order.orderId;
        const metaAccepted = purchase.ok === true
            && Number(purchase.response?.events_received || 0) > 0;
        if (metaAccepted) {
            order.tracking.metaPurchaseSentAt = new Date();
            order.tracking.metaPurchaseResponse = purchase.response;
        } else {
            order.tracking.metaPurchaseResponse = {
                ok: false,
                status: purchase.status,
                data: purchase.data,
                response: purchase.response,
                error: purchase.error || 'meta_purchase_not_accepted'
            };
        }
        await persistOrder(order);
        if (order.tracking.metaPurchaseSentAt) {
            purchaseLock({
                order,
                purchase,
                sourceOrderId: sourceOrderId || order.orderId,
                country: 'EC'
            });
        }
        return {
            ok: metaAccepted,
            skipped: false,
            eventId: order.tracking.metaPurchaseEventId,
            metaAccepted,
            error: metaAccepted ? '' : String(purchase.error || 'meta_purchase_not_accepted')
        };
    } catch (error) {
        return { ok: false, skipped: false, reason: 'meta_purchase_pipeline_failed', error: error.message };
    }
};

const stageConfirmedAdminLeadOrder = async ({ leadId, forceRepurchase = false, note = '', req }) => {
    const adminOrderId = `EC-ADMIN-${leadId}`;
    const correlationId = `panel-confirm-${Date.now()}-${crypto.randomBytes(4).toString('hex')}`;
    const requestedBy = req?.user?.email || req?.user?.name || 'panel';
    const lead = getAdminLeadSnapshot({ orderId: adminOrderId });
    if (!lead) {
        const error = new Error('Lead EC nao encontrado.');
        error.status = 404;
        error.code = 'admin_lead_not_found';
        throw error;
    }
    if (String(lead.country || 'EC').trim().toUpperCase() !== 'EC') {
        const error = new Error('Registro de recompra liberado somente para Equador.');
        error.status = 400;
        error.code = 'repurchase_ec_only';
        throw error;
    }

    if (integrationPolicyV254() && /^v254:lead:\d+:\d+$/.test(req?.integrationIntakeV254?.key || '')) {
        if (lead.status !== 'confirmado') throw Object.assign(new Error('A confirmacao deste lead foi substituida.'), { status:409, code:'confirmation_superseded' });
        lead._integrationIntakeKeyV254 = req.integrationIntakeV254.key;
        lead._integrationOccurredAtV254=req.integrationIntakeV254.occurredAt;
    }
    const state = await findContactStateForAdminLead(lead);
    const historical = await deliveredOrderForAdminLead(lead);
    const mustCreateRepurchase = Boolean(
        forceRepurchase
        || ['entregue', 'recompra'].includes(String(lead.status || '').trim().toLowerCase())
        || historical.order
    );
    if (!mustCreateRepurchase) {
        let order = await findCurrentOrderForAdminLead(adminOrderId);
        if (!order) order = await createOperationalOrderFromAdminLead(adminOrderId, { ...lead, status: 'confirmado' });
        if (!order) {
            const error = new Error('Lead precisa estar completo antes de entrar em Pedidos Confirmados.');
            error.status = 422;
            error.code = 'confirmed_order_data_required';
            throw error;
        }
        if (!['draft', 'pending', 'confirmed'].includes(String(order.status || '').trim().toLowerCase())) {
            const error = new Error(`O pedido operacional ${order.orderId} ja avancou para ${order.status} e nao pode ser rebaixado para confirmado.`);
            error.status = 409;
            error.code = 'confirmed_order_already_advanced';
            throw error;
        }
        order.status = 'confirmed';
        if (!order.confirmedAt) order.confirmedAt = new Date();
        await order.save();
        const confirmedPersistence = persistConfirmedOrderToOnlineAdminPanelV158(order, {
            action: 'admin_lead_stage_confirmed_v158',
            leadId,
            requestedBy,
            correlationId
        });
        if (!confirmedPersistence.ok) {
            const error = new Error('O pedido foi preservado, mas a lista Confirmados nao comprovou a persistencia. Nenhum sucesso foi declarado.');
            error.status = confirmedPersistence.reason === 'lead_not_found' ? 404 : 409;
            error.code = confirmedPersistence.reason || 'confirmed_panel_persistence_failed';
            error.confirmedPersistence = confirmedPersistence;
            throw error;
        }
        let contactStateVerified = !state;
        if (state) {
            const currentDraft = state.metadata?.customerDraft?.toObject?.()
                || state.metadata?.customerDraft
                || {};
            state.metadata = {
                ...(state.metadata || {}),
                customerDraft: {
                    ...currentDraft,
                    orderId: order.orderId,
                    sourceOrderId: adminOrderId,
                    previousOrderId: order.previousOrderId || '',
                    currentNegotiationOrderId: order.orderId,
                    status: 'confirmado',
                    updatedAt: new Date().toISOString()
                }
            };
            state.markModified('metadata');
            await state.save();
            const finalState = await ContactState.findById(state._id).select('metadata.customerDraft').lean();
            contactStateVerified = Boolean(
                finalState?.metadata?.customerDraft?.orderId === order.orderId
                && finalState?.metadata?.customerDraft?.status === 'confirmado'
            );
            if (!contactStateVerified) {
                const error = new Error('A leitura final da ficha nao comprovou o pedido confirmado. Nenhum sucesso foi declarado.');
                error.status = 409;
                error.code = 'confirmed_contact_state_read_after_write_failed';
                error.confirmedPersistence = confirmedPersistence;
                throw error;
            }
        }
        return {
            order,
            repurchase: false,
            reused: Boolean(order._mappedFromAdminLead),
            previousOrderId: '',
            confirmedPersistence,
            contactStateVerified
        };
    }
    if (!historical.order) {
        const error = new Error('Pedido anterior entregue nao encontrado para registrar a recompra.');
        error.status = 409;
        error.code = 'previous_order_not_delivered';
        throw error;
    }

    const prepared = stagedOrderDataFromAdminLead({
        lead,
        state,
        previousOrder: historical.order
    });
    const phoneTail = prepared.customer.phone.replace(/\D/g, '').slice(-9);
    const activeRepurchase = await Order.findOne({
        country: 'EC',
        previousOrderId: historical.order.orderId,
        entryReason: 'repeat_purchase_after_delivered',
        status: { $in: activeRepurchaseStatuses },
        'customer.phone': { $regex: `${phoneTail}$` }
    }).sort({ updatedAt: -1, createdAt: -1 });
    const decision = deliveredRepurchaseRegistrationDecision({
        authenticated: Boolean(req?.user),
        currentOrder: historical.order,
        currentShipment: historical.shipment,
        activeRepurchase,
        newCustomerPhone: prepared.customer.phone
    });
    if (!decision.allowed) {
        const error = new Error(decision.reason || 'repurchase_registration_not_allowed');
        error.status = decision.statusCode || 409;
        error.code = decision.reason || 'repurchase_registration_not_allowed';
        throw error;
    }

    const order = decision.reused
        ? activeRepurchase
        : new Order({ orderId: decision.orderId, ...(lead._integrationIntakeKeyV254 ? { integrationIntakeKeyV254: lead._integrationIntakeKeyV254, confirmedAt:new Date(lead._integrationOccurredAtV254) } : {}) });
    const canRefresh = !decision.reused || ['draft', 'pending', 'confirmed'].includes(String(order.status || ''));
    if (canRefresh) {
        order.country = 'EC';
        order.customer = prepared.customer;
        order.delivery = prepared.delivery;
        order.customerDataResolution = prepared.customerDataResolution;
        order.package = {
            id: prepared.quantity,
            label: ecuadorPackageLabel(prepared.productInfo, prepared.quantity),
            quantity: prepared.quantity
        };
        order.total = prepared.total;
        order.currency = 'USD';
        order.status = 'confirmed';
        order.source = 'manual';
        order.entryReason = decision.entryReason;
        order.previousOrderId = decision.previousOrderId;
        order.previousDeliveredAt = decision.previousDeliveredAt;
        order.purchaseIntent = {
            ...(order.purchaseIntent?.toObject?.() || order.purchaseIntent || {}),
            readiness: 'ready_now',
            requestedQuantity: prepared.quantity,
            requestedPackageLabel: ecuadorPackageLabel(prepared.productInfo, prepared.quantity),
            readyConfirmedAt: order.purchaseIntent?.readyConfirmedAt || new Date()
        };
        order.notes = order.notes || appendAuditNote(
            '',
            `Recompra registrada a partir do lead EC ${leadId}; pedido anterior ${decision.previousOrderId}.${note ? ` ${note}` : ''}`
        );
        order.tracking = {
            ...(order.tracking?.toObject?.() || order.tracking || {}),
            ...prepared.tracking
        };
        await order.save();
    }
    if (state) {
        state.metadata = {
            ...(state.metadata || {}),
            customerDraft: {
                ...(prepared.draft || {}),
                orderId: order.orderId,
                sourceOrderId: prepared.draft.sourceOrderId || historical.order.orderId,
                previousOrderId: decision.previousOrderId,
                currentNegotiationOrderId: order.orderId,
                status: 'confirmado',
                product: prepared.productInfo.name,
                productName: prepared.productInfo.name,
                productKey: prepared.productInfo.key,
                updatedAt: new Date().toISOString()
            }
        };
        state.markModified('metadata');
        await state.save();
    }
    const confirmedPersistence = persistConfirmedOrderToOnlineAdminPanelV158(order, {
        action: 'admin_lead_stage_repurchase_confirmed_v158',
        leadId,
        requestedBy,
        correlationId
    });
    if (!confirmedPersistence.ok) {
        const error = new Error('A recompra foi preservada no Mongo, mas a lista Confirmados nao comprovou a persistencia. Nenhum sucesso foi declarado.');
        error.status = confirmedPersistence.reason === 'lead_not_found' ? 404 : 409;
        error.code = confirmedPersistence.reason || 'confirmed_panel_persistence_failed';
        error.confirmedPersistence = confirmedPersistence;
        throw error;
    }
    let contactStateVerified = !state;
    if (state) {
        const finalState = await ContactState.findById(state._id).select('metadata.customerDraft').lean();
        contactStateVerified = Boolean(
            finalState?.metadata?.customerDraft?.orderId === order.orderId
            && finalState?.metadata?.customerDraft?.status === 'confirmado'
        );
        if (!contactStateVerified) {
            const error = new Error('A leitura final da ficha da recompra nao comprovou o pedido confirmado. Nenhum sucesso foi declarado.');
            error.status = 409;
            error.code = 'confirmed_contact_state_read_after_write_failed';
            error.confirmedPersistence = confirmedPersistence;
            throw error;
        }
    }
    const purchase = order.tracking?.metaPurchaseSentAt
        ? {
            ok: true,
            skipped: true,
            alreadySent: true,
            eventId: order.tracking.metaPurchaseEventId || order.orderId
        }
        : { ok: false, skipped: true, reason: 'awaiting_dropi' };
    return {
        order,
        purchase,
        repurchase: true,
        reused: decision.reused,
        previousOrderId: decision.previousOrderId,
        confirmedPersistence,
        contactStateVerified
    };
};

const appendAuditNote = (current = '', note = '') => {
    const prefix = current ? `${String(current).trim()}\n` : '';
    return `${prefix}[${new Date().toISOString()}] ${note}`.trim();
};

const dropiProductSelectionMarker = ({ product, offer }) => (
    `[DROPI_PRODUCT] key=${product.key}; name=${product.name}; priceCatalog=${offer.priceCatalog}; quantity=${offer.quantity}; total=${offer.total.toFixed(2)}`
);

const replaceDropiProductSelectionMarker = (current = '', marker = '') => {
    const withoutPrevious = String(current || '')
        .split(/\r?\n/)
        .filter((line) => !line.trim().startsWith('[DROPI_PRODUCT]'))
        .join('\n')
        .trim();
    return [withoutPrevious, marker].filter(Boolean).join('\n');
};

const dropiProductEnabled = (product = {}) => {
    if (product.key === ECUADOR_PRODUCTS.turkesterone.key) return Boolean(resolveTurkesteroneDropiWarehouses());
    if (product.key === ECUADOR_PRODUCTS.vitPower.key) return true;
    if (product.key === ECUADOR_PRODUCTS.nitrix.key) {
        return String(process.env.DROPPI_EC_NITRIX_PRODUCT_ENABLED || '').toLowerCase() === 'true'
            && Boolean(String(process.env.DROPPI_EC_NITRIX_PRODUCT_URL || '').trim())
            && Boolean(String(process.env.DROPPI_EC_NITRIX_PRODUCT_NAME || '').trim());
    }
    if (product.key === ECUADOR_PRODUCTS.texUltra.key) {
        return String(process.env.DROPPI_EC_TEX_ULTRA_PRODUCT_ENABLED || '').toLowerCase() === 'true'
            && Boolean(String(process.env.DROPPI_EC_TEX_ULTRA_PRODUCT_URL || product.dropiUrl || '').trim())
            && Boolean(String(process.env.DROPPI_EC_TEX_ULTRA_PRODUCT_NAME || product.dropiName || '').trim());
    }
    return false;
};

const markAdminLeadCancelled = ({ orderId, user = null, reason = 'fake_order_deleted' } = {}) => {
    const leadId = getAdminLeadIdFromOrderId(orderId);
    if (!leadId) return { ok: false, skipped: true, reason: 'not_admin_lead' };

    const python = `
import sqlite3, json, datetime
db_path = "/opt/maxlien-mvp/leads_ec.sqlite3"
lead_id = int(${JSON.stringify(leadId)})
reason = ${JSON.stringify(reason)}
user = ${JSON.stringify(user?.email || user?.name || 'panel')}
stamp = datetime.datetime.now(datetime.timezone.utc).strftime("%Y-%m-%d %H:%M:%S UTC")
con = sqlite3.connect(db_path)
cur = con.cursor()
row = cur.execute("SELECT status, notes FROM leads WHERE id=?", (lead_id,)).fetchone()
if not row:
    print(json.dumps({"ok": False, "reason": "lead_not_found", "leadId": lead_id}))
else:
    old_status, notes = row
    marker = f"[{stamp}] Pedido fake removido do painel novo por {user}; nao enviar para Dropi. Motivo: {reason}"
    new_notes = ((notes or "") + "\\n" + marker).strip()
    cur.execute("UPDATE leads SET status=?, notes=?, updated_at=? WHERE id=?", ("cancelado", new_notes, stamp, lead_id))
    cur.execute("INSERT INTO lead_status_history (lead_id, old_status, new_status, created_at) VALUES (?, ?, ?, ?)", (lead_id, old_status, "cancelado", stamp))
    cur.execute("INSERT INTO lead_history (lead_id, action, old_value, new_value, created_at) VALUES (?, ?, ?, ?, ?)", (lead_id, "fake_order_deleted", old_status or "", "cancelado", stamp))
    con.commit()
    print(json.dumps({"ok": True, "leadId": lead_id, "oldStatus": old_status, "newStatus": "cancelado"}))
con.close()
`;

    const result = spawnSync('python3', ['-'], {
        input: python,
        encoding: 'utf8',
        maxBuffer: 1024 * 1024
    });
    if (result.status !== 0) {
        return {
            ok: false,
            reason: 'admin_lead_cancel_failed',
            error: result.stderr || result.stdout || `exit_${result.status}`
        };
    }
    try {
        return JSON.parse(result.stdout || '{}');
    } catch (error) {
        return { ok: false, reason: 'admin_lead_cancel_invalid_json', error: error.message };
    }
};

const markManualSendRequired = async (shipment, { reason = 'dropi_rejected', error = '', user = null, result = null } = {}) => {
    if (integrationPolicyV254()) { const target=await Order.findOne({country:'EC',orderId:shipment.orderId}).select('integration').lean();
        if(target&&!target.integration)return markDropiRecoveryV254(shipment, { result: result || {}, reason, error }); }
    shipment.review.manualOnly = true;
    shipment.review.reviewReason = reason;
    shipment.review.reviewStatus = 'manual_send_required';
    shipment.automation.browserCheckpoint = 'manual_send_required';
    shipment.automation.browserLastError = error || shipment.automation.browserLastError || reason;
    shipment.events.push({
        kind: 'manual_send_required',
        at: new Date(),
        payload: {
            reason,
            error,
            requestedBy: user?.email || user?.name || ''
        }
    });
    shipment.events = shipment.events.slice(-60);
    await shipment.save();
    return shipment;
};

const markDropiPaymentRequired = async (shipment, { reason = 'dropi_payment_required', error = '', user = null } = {}) => {
    shipment.review.manualOnly = false;
    shipment.review.reviewReason = reason;
    shipment.review.reviewStatus = 'dropi_payment_required';
    shipment.automation.browserCheckpoint = 'dropi_payment_required';
    shipment.automation.browserLastError = error || shipment.automation.browserLastError || reason;
    shipment.events.push({
        kind: 'dropi_payment_required',
        at: new Date(),
        payload: {
            reason,
            error,
            requestedBy: user?.email || user?.name || ''
        }
    });
    shipment.events = shipment.events.slice(-60);
    await shipment.save();
    return shipment;
};

const parseDispatchActions = (value) => {
    const raw = Array.isArray(value) ? value : String(value || process.env.SHIPMENT_STATUS_DISPATCH_ACTIONS || 'guide,in_transit,ready_for_pickup,returned,delivered_bonus').split(',');
    return raw
        .map((item) => String(item || '').trim())
        .filter(Boolean);
};

const positiveInt = (value, fallback, max = 30) => {
    const parsed = Number.parseInt(String(value || ''), 10);
    if (!Number.isFinite(parsed) || parsed <= 0) return fallback;
    return Math.min(parsed, max);
};

const digitsOnly = (value) => String(value || '').replace(/\D/g, '');

const normalizeManualShipmentStatus = (value) => {
    const raw = String(value || '').trim().toUpperCase().replace(/[\s-]+/g, '_');
    if (['READY_FOR_PICKUP', 'LISTO_PARA_RETIRO', 'DISPONIBLE_PARA_RETIRO'].includes(raw)) return 'READY_FOR_PICKUP';
    if (['EN_RUTA', 'RUTA', 'TRANSITO', 'IN_TRANSIT', 'AGENCIA', 'RETIRADA', 'RETIRO', 'INGRESANDO_EN_AGENCIA'].includes(raw)) return 'EN_RUTA';
    if (['EN_REPARTO', 'REPARTO'].includes(raw)) return 'EN_REPARTO';
    if (['DEVUELTO', 'RETURNED'].includes(raw)) return 'DEVUELTO';
    if (['ENTREGADO', 'DELIVERED'].includes(raw)) return 'ENTREGADO';
    return 'GUIA_GENERADA';
};

const normalizeManualPhone = (phone, country = 'EC') => {
    const digits = digitsOnly(phone);
    if (!digits) return '';
    if (String(country || '').toUpperCase() === 'EC' && digits.length === 9) return `593${digits}`;
    if (String(country || '').toUpperCase() === 'EC' && digits.length === 10 && digits.startsWith('0')) return `593${digits.slice(1)}`;
    return digits;
};

const normalizeManualBoolean = (value) => {
    if (typeof value === 'boolean') return value;
    return ['1', 'true', 'yes', 'sim', 'si'].includes(String(value || '').trim().toLowerCase());
};

const findRecentOrderByPhone = async ({ phone, country = 'EC' } = {}) => {
    const digits = normalizeManualPhone(phone, country);
    const tail = digits.slice(-9);
    if (!tail) return null;
    return Order.findOne({
        country: 'EC',
        status: { $in: ['pending', 'confirmed', 'processing', 'shipped'] },
        'customer.phone': { $regex: `${tail}$` }
    }).sort({ updatedAt: -1 });
};

const retroactiveSyncQuery = ({ days = 10 } = {}) => {
    const cutoff = new Date(Date.now() - positiveInt(days, 10, 90) * 24 * 60 * 60 * 1000);
    return {
        country: 'EC',
        provider: 'droppi',
        'client.phone': { $exists: true, $ne: '' },
        updatedAt: { $gte: cutoff },
        $or: [
            { 'logistics.status': { $in: ['CREATED', 'created', 'PENDIENTE', 'GUIA_GENERADA', 'READY_FOR_PICKUP', 'EN_RUTA', 'EN_REPARTO', 'EN_DESPACHO', 'EN_BODEGA_TRANSPORTADORA'] } },
            { 'logistics.trackingNumber': { $exists: true, $ne: '' } },
            { 'automation.submittedToDroppiAt': { $exists: true, $ne: null } },
            { 'raw.manualDropiOrderId': { $exists: true, $ne: '' } },
            { 'raw.latestDroppiPayload.dropiOrderId': { $exists: true, $ne: '' } }
        ]
    };
};

const describeDropiSubmitFailure = (value, fallback = 'Dropi rejeitou o envio. Pedido marcado para envio manual.') => {
    const text = String(value || '');
    if (/DROPI_DUPLICATE_CHECK_FAILED|anti-duplicidade|ORDER_LOOKUP_NOT_CONFIRMED/i.test(text)) {
        return 'A consulta anti-duplicidade da Dropi nao foi confirmada. Nenhum pedido foi criado; tente novamente depois da pesquisa segura.';
    }
    if (/two-factor|2fa|autenticaci[oó]n de dos factores|dois fatores/i.test(text)) {
        return 'Dropi pediu autenticacao de dois fatores. Atualize a sessao Dropi antes de tentar enviar novamente.';
    }
    if (/missing DROPI_EC_EMAIL|missing DROPI_EC_PASSWORD|credenciais|credentials/i.test(text)) {
        return 'Credenciais Dropi ausentes ou nao carregadas no servidor. Corrija o login Dropi antes de enviar.';
    }
    if (/department option not selected|city option not selected|city field did not unlock|city was not accepted|ciudad|Departamento|Ciudad/i.test(text)) {
        return 'Dropi nao aceitou provincia/cidade deste pedido. Confira cidade/provincia antes de reenviar.';
    }
    if (/shipping quote did not run|shipping quote returned without carrier options|shipping quote destination mismatch|cotiza/i.test(text)) {
        return 'Dropi nao carregou a cotacao de envio para esta cidade. A automacao tentou atualizar cidade/cotacao; confira no envio manual ou tente novamente.';
    }
    if (/servientrega not returned in shipping quote/i.test(text)) {
        return 'Dropi cotou este destino, mas Servientrega nao apareceu na cotacao da automacao. Confira no envio manual antes de trocar transportadora.';
    }
    if (/servientrega required|Servientrega|shipping quote|transportadora|carrier/i.test(text)) {
        return 'Dropi nao liberou Servientrega para esse destino agora. Pedido ficou para envio manual/revisao sem trocar transportadora.';
    }
    if (/duplicad|duplicate|ya existe/i.test(text)) {
        return 'Possivel pedido duplicado na Dropi. Confira antes de reenviar.';
    }
    if (/XServer|DISPLAY|headed browser|navegador visual/i.test(text)) {
        return 'Preparar Dropi exige navegador visual e nao funciona no VPS. Use Enviar para Dropi ou envio manual.';
    }
    return fallback;
};

const markManualSent = async (shipment, { note = '', user = null } = {}) => {
    shipment.review.manualOnly = false;
    shipment.review.reviewStatus = 'manual_sent';
    shipment.review.reviewReason = '';
    shipment.automation.submittedToDroppiAt = shipment.automation.submittedToDroppiAt || new Date();
    shipment.automation.browserCheckpoint = 'manual_sent';
    shipment.automation.browserLastError = '';
    if (!shipment.logistics.status || shipment.logistics.status === 'created') {
        shipment.logistics.status = 'PENDIENTE';
    }
    shipment.events.push({
        kind: 'droppi_order_manual_sent',
        at: new Date(),
        payload: {
            note,
            markedBy: user?.email || user?.name || ''
        }
    });
    shipment.events = shipment.events.slice(-60);
    await shipment.save();

    await Order.updateOne(
        { orderId: shipment.orderId },
        { $set: { status: 'processing' } }
    ).catch(() => null);

    let adminStatusResult;
    try {
        adminStatusResult = await Promise.resolve(markOnlineAdminPedidoEnviado({
            orderId: shipment.orderId,
            country: shipment.country || 'EC'
        }));
    } catch (error) {
        adminStatusResult = { ok: false, error: error.message || 'admin_status_update_failed' };
    }
    if (adminStatusResult?.ok) {
        shipment.events.push({
            kind: 'online_admin_status_updated',
            at: new Date(),
            payload: adminStatusResult
        });
        shipment.events = shipment.events.slice(-60);
        await shipment.save();
    } else if (!adminStatusResult?.skipped) {
        console.warn('Online admin status update failed for manual sent:', adminStatusResult);
    }

    return shipment;
};

const ensureShipmentForOrder = async (order, country) => {
    let shipment = await Shipment.findOne({ orderId: order.orderId });
    if (shipment) return shipment;
    const productInfo = resolveEcuadorProductInfo(order);
    return upsertDroppiEcuadorShipment({
        orderId: order.orderId,
        productName: productInfo.name,
        clientName: order.customer?.name || '',
        phone: order.customer?.phone || '',
        address: order.customer?.address || '',
        city: order.customer?.city || '',
        province: order.customer?.province || '',
        reference: order.customer?.reference || '',
        status: 'created'
    });
};

const getSubmittedDropiOrderId = (order, shipment) => String(
    order?.dropiOrderId
    || shipment?.raw?.droppiOrder?.id
    || shipment?.raw?.droppiOrder?.order_id
    || shipment?.raw?.droppiOrder?.orderId
    || (integrationPolicyV254() && shipment?.raw?.latestDroppiPayload?.status === 'submitted' ? shipment.raw.latestDroppiPayload.dropiOrderId : '')
    || ''
).trim();

const alreadySubmittedResponse = (order, shipment) => {
    const dropiOrderId = getSubmittedDropiOrderId(order, shipment);
    const trackingNumber = String(order?.trackingNumber || shipment?.logistics?.trackingNumber || '').trim();
    if (!dropiOrderId && !trackingNumber && !shipment?.automation?.submittedToDroppiAt) return null;
    return {
        ok: true,
        alreadySubmitted: true,
        dropiOrderId,
        trackingNumber,
        shipment,
        message: dropiOrderId
            ? `PEDIDO JA FOI ENVIADO - Dropi ${dropiOrderId}.`
            : 'PEDIDO JA FOI ENVIADO para Dropi.'
    };
};

const buildDropiSubmitStatus = ({ order, shipment, orderId }) => {
    const targetOrderId = order?.orderId || shipment?.orderId || orderId;
    const alreadySubmitted = alreadySubmittedResponse(order, shipment);
    if (alreadySubmitted) {
        return {
            ...alreadySubmitted,
            status: 'submitted',
            processing: false,
            orderStatus: order?.status || '',
            reviewStatus: shipment?.review?.reviewStatus || '',
            checkpoint: shipment?.automation?.browserCheckpoint || '',
            lastError: integrationPolicyV254() ? '' : shipment?.automation?.browserLastError || ''
        };
    }

    const reviewStatus = shipment?.review?.reviewStatus || '';
    const checkpoint = shipment?.automation?.browserCheckpoint || '';
    const lastError = shipment?.automation?.browserLastError || '';
    const active = targetOrderId ? activeDropiSubmitJobs.has(targetOrderId) : false;
    const running = active
        || reviewStatus === 'dropi_submit_running'
        || checkpoint === 'dropi_submit_queued'
        || checkpoint === 'dropi_submit_locked_waiting';

    if (running) {
        return {
            ok: true,
            success: true,
            status: 'processing',
            processing: true,
            submitQueued: true,
            shipment,
            orderStatus: order?.status || '',
            reviewStatus,
            checkpoint,
            lastError,
            message: 'Envio Dropi ainda esta processando.'
        };
    }

    if (reviewStatus === 'dropi_payment_required' || checkpoint === 'dropi_payment_required') {
        return {
            ok: false,
            success: false,
            status: 'payment_required',
            paymentRequired: true,
            shipment,
            orderStatus: order?.status || '',
            reviewStatus,
            checkpoint,
            lastError,
            message: 'Dropi chegou ate o envio, mas bloqueou por saldo/credito insuficiente.'
        };
    }

    if(integrationPolicyV254()&&order?.dropiDispatchV252?.version===254&&order.dropiDispatchV252.reason==='awaiting_customer_data_v254')return {ok:false,status:'awaiting_data',processing:false,manualSendRequired:false,orderId:targetOrderId,reason:'saved_delivery_data_required',message:'Compra confirmada; complete os dados de entrega na ficha para envio automatico.'};
    if (canReauthorizeTurkesteroneDropi(order, shipment)) {
        return { ok: false, success: false, status: 'authorization_required', authorizationRequired: true,
            orderId: targetOrderId, message: 'Fornecedor de Turkesterone habilitado. Autorize o pedido antes do envio.' };
    }
    if (integrationPolicyV254() && shipment?.raw?.fulfillmentRecoveryV254) {
        const r = shipment.raw.fulfillmentRecoveryV254;
        return { ok:false, success:false, status:r.state, processing:['awaiting_session','retry_wait','dispatch_claimed','verifying_confirmation'].includes(r.state), manualSendRequired:false, recoveryState:r.state,
            shipment, orderStatus:order?.status || '', reviewStatus, checkpoint, lastError, message:r.label || lastError };
    }
    if (shipment?.review?.manualOnly || reviewStatus === 'manual_send_required') {
        return {
            ok: false,
            success: false,
            status: 'manual_required',
            manualSendRequired: true,
            shipment,
            orderStatus: order?.status || '',
            reviewStatus,
            checkpoint,
            lastError,
            reason: shipment?.review?.reviewReason || 'manual_send_required',
            error: lastError,
            message: describeDropiSubmitFailure(lastError || shipment?.review?.reviewReason)
        };
    }

    if (!isAuthorizedForDropiSubmit(shipment)) {
        return {
            ok: false,
            success: false,
            status: 'authorization_required',
            authorizationRequired: true,
            shipment,
            orderStatus: order?.status || '',
            reviewStatus,
            checkpoint,
            lastError,
            message: 'Pedido ainda nao foi autorizado para envio na Dropi.'
        };
    }

    return {
        ok: true,
        success: true,
        status: 'authorized',
        processing: false,
        shipment,
        orderStatus: order?.status || '',
        reviewStatus,
        checkpoint,
        lastError,
        message: 'Pedido autorizado e aguardando envio.'
    };
};

const buildManualDropiCopyText = ({ order, prepared }) => {
    const payload = prepared?.payload || {};
    return [
        `Pedido: ${order.orderId}`,
        `Cliente: ${[payload.firstName, payload.lastName].filter(Boolean).join(' ') || order.customer?.name || ''}`,
        `Telefone: ${payload.phone || order.customer?.phone || ''}`,
        `Provincia: ${payload.department || order.customer?.province || ''}`,
        `Cidade: ${payload.city || order.customer?.city || ''}`,
        `Endereco: ${payload.address || order.customer?.address || ''}`,
        `Referencia: ${order.customer?.reference || ''}`,
        `Produto: ${payload.productName || 'Vit Power'}`,
        `Quantidade: ${payload.quantity || order.package?.quantity || ''}`,
        `Valor: ${payload.price || order.total || ''}`,
        payload.agencyPickup ? 'Entrega: Retiro em agencia/Servientrega' : 'Entrega: Domicilio'
    ].filter(Boolean).join('\n');
};

const normalizeBatchLimit = (value, fallback = 3, max = 10) => {
    const parsed = Number.parseInt(value || fallback, 10);
    if (!Number.isFinite(parsed) || parsed <= 0) return fallback;
    return Math.min(parsed, max);
};

const looksLikeEcuadorOrder = (order, shipment) => {
    const phoneDigits = String(order?.customer?.phone || shipment?.client?.phone || '').replace(/\D/g, '');
    const province = String(order?.customer?.province || shipment?.client?.province || '').trim().toUpperCase();
    const city = String(order?.customer?.city || shipment?.client?.city || '').trim().toUpperCase();
    if (!validateEcuadorDropiPhone(phoneDigits).ok) return false;
    if (phoneDigits.startsWith('55')) return false;
    if (/^(SP|RJ|MG|PR|SC|RS|BA|GO|PE|CE)$/i.test(province)) return false;
    if (/SOROCABA|SAO PAULO|SÃO PAULO|CAMPINAS|RIO DE JANEIRO/i.test(city)) return false;
    return true;
};

const dropiDestinationBlockedResponse = (res, order, shipment) => {
    const phoneDigits = String(order?.customer?.phone || shipment?.client?.phone || '').replace(/\D/g, '');
    const phoneValidation = validateEcuadorDropiPhone(phoneDigits);
    const isBrazil = phoneValidation.reason === 'brazil_phone_not_allowed_for_dropi' || phoneDigits.startsWith('55');
    return res.status(409).json({
        success: false,
        error: isBrazil ? 'brazil_test_only' : phoneValidation.reason || 'destination_or_phone_not_ecuador',
        message: isBrazil
            ? 'Numero brasileiro liberado somente para teste de atendimento. Nao enviar pedido nem Dropi.'
            : 'Pedido bloqueado: telefone precisa ser celular valido do Equador para enviar na Dropi.',
        phoneValidation,
        shipment
    });
};

const dropiCustomerNameBlockedResponse = (res, order, shipment) => {
    const nameValidation = validateEcuadorDropiCustomerName(order?.customer?.name || '');
    return res.status(409).json({
        success: false,
        customerNameRequired: true,
        error: 'dropi_customer_full_name_required',
        reason: nameValidation.reason,
        message: 'Pedido bloqueado: informe o nome e o sobrenome reais do cliente. Usuario, apelido tecnico, nome com numeros ou somente um nome nao pode ser enviado para a Dropi.',
        nameValidation: {
            ok: false,
            reason: nameValidation.reason
        },
        shipment
    });
};

const hasValidEcuadorDropiCustomerName = (order) => (
    validateEcuadorDropiCustomerName(order?.customer?.name || '').ok
);

const isAuthorizedForDropiSubmit = (shipment) => Boolean(shipment?.automation?.dropiSubmitAuthorizedAt);

const duplicateGuardResponse = (res, guard) => res.status(409).json({
    success: false,
    duplicateBlocked: true,
    error: guard.reason || 'active_duplicate_order',
    message: guard.message || 'Pedido duplicado bloqueado',
    duplicateOrderId: guard.duplicateOrderId || '',
    duplicateStatus: guard.duplicateStatus || '',
    duplicateDropiOrderId: guard.duplicateDropiOrderId || '',
    duplicateTrackingNumber: guard.duplicateTrackingNumber || '',
    duplicateSubmittedAt: guard.duplicateSubmittedAt || null,
    latestOrderId: guard.latestOrderId || '',
    requiresManualAuthorization: Boolean(guard.requiresManualAuthorization)
});

const getDropiDuplicateGuardForOrder = async (order, shipment) => {
    if (order?._adminLeadVirtual) {
        return { allowed: true, reason: 'admin_lead_manual_submission' };
    }
    const currentOrderId = String(order?.orderId || shipment?.orderId || '');
    if (/^EC-REENVIO-\d+-/i.test(currentOrderId)) {
        return { allowed: true, reason: 'authorized_replacement_order' };
    }
    return getOrderDuplicateGuard({
        phone: order.customer?.phone || shipment.client?.phone,
        country: order.country || 'EC',
        currentOrderId: order.orderId,
        trackingNumber: order.trackingNumber || shipment.logistics?.trackingNumber || '',
        dropiOrderId: order.dropiOrderId || getSubmittedDropiOrderId(order, shipment)
    });
};

const markDropiSubmitQueued = async (shipment, { user = null, reason = 'dropi_submit_queued' } = {}) => {
    shipment.review.manualOnly = false;
    shipment.review.reviewReason = '';
    shipment.review.reviewStatus = 'dropi_submit_running';
    shipment.automation.browserCheckpoint = reason;
    shipment.automation.browserLastError = '';
    shipment.events.push({
        kind: reason,
        at: new Date(),
        payload: {
            requestedBy: user?.email || user?.name || ''
        }
    });
    shipment.events = shipment.events.slice(-60);
    await shipment.save();
    return shipment;
};

const handleDropiSubmitResult = async ({ order, shipment, result, user = null }) => {
    if (result?.ok === false) {
        if (result.duplicateBlocked) {
            return {
                ...result,
                manualSendRequired: false,
                shipment,
                message: result.message || result.error || 'Pedido duplicado bloqueado'
            };
        }
        const updatedShipment = await Shipment.findOne({ orderId: order.orderId }) || shipment;
        if (result.reason === 'locked') {
            updatedShipment.review.manualOnly = false;
            updatedShipment.review.reviewReason = '';
            updatedShipment.review.reviewStatus = 'dropi_submit_running';
            updatedShipment.automation.browserCheckpoint = 'dropi_submit_locked_waiting';
            updatedShipment.automation.browserLastError = '';
            updatedShipment.events.push({
                kind: 'dropi_submit_locked_waiting',
                at: new Date(),
                payload: {
                    requestedBy: user?.email || user?.name || '',
                    reason: 'locked'
                }
            });
            updatedShipment.events = updatedShipment.events.slice(-60);
            await updatedShipment.save();
            return {
                ...result,
                processing: true,
                submitQueued: true,
                shipment: updatedShipment,
                message: 'Envio Dropi ja esta em processamento. Atualize em instantes.'
            };
        }
        if (result.paymentRequired || result.reason === 'dropi_payment_required') {
            const paymentShipment = await markDropiPaymentRequired(updatedShipment, {
                reason: 'dropi_payment_required',
                error: result.error || result.reason || 'payment_required',
                user
            });
            return {
                ...result,
                paymentRequired: true,
                manualSendRequired: false,
                shipment: paymentShipment,
                message: 'Dropi chegou ate o envio, mas bloqueou por saldo/credito insuficiente.'
            };
        }
        const manualShipment = await markManualSendRequired(updatedShipment, {
            reason: dropiManualReviewReasonForResultV157(result),
            error: dropiManualReviewMessageV157(result),
            result,
            user
        });
        return {
            ...result,
            manualSendRequired: !integrationPolicyV254(),
            processing: Boolean(integrationPolicyV254()),
            recoveryState: manualShipment.raw?.fulfillmentRecoveryV254?.state || '',
            shipment: manualShipment,
            message: describeDropiSubmitFailure(result.error || result.reason)
        };
    }
    if (integrationPolicyV254() && !order.integration) { const current = await Shipment.findOne({ orderId:order.orderId }); if (current) await clearDropiFailureV254(current); }
    if (isAutomaticDropiContextV252()) return result;
    const purchase = await ensurePurchaseAfterHumanDropiSuccessV141({
        order,
        shipment,
        dropiResult: result,
        freshDropiSubmission: true,
        sourceOrderId: order.orderId
    });
    return { ...result, purchase };
};

const enqueueDropiSubmitJob = async ({ order, shipment, user = null, awaitResultV252 = false }) => {
    const orderId = order.orderId;
    if (activeDropiSubmitJobs.has(orderId)) {
        return {
            ok: true,
            success: true,
            submitQueued: true,
            processing: true,
            shipment,
            message: 'Envio Dropi ja esta em processamento. Atualize em instantes.'
        };
    }

    activeDropiSubmitJobs.add(orderId);
    const queuedShipment = await markDropiSubmitQueued(shipment, { user });

    dropiSubmitQueue = dropiSubmitQueue
        .catch((error) => {
            console.error('Dropi EC submit queue previous job error:', error);
        })
        .then(async () => {
            try {
                const latestShipment = await Shipment.findOne({ orderId }) || queuedShipment;
                const latestAlreadySubmitted = alreadySubmittedResponse(order, latestShipment);
                if (latestAlreadySubmitted) return latestAlreadySubmitted;
                const session = integrationPolicyV254() && !order.integration ? await ensureDropiSessionV254() : { ok: true };
                const result = session.ok ? await submitDroppiEcuadorOrder({ order, shipment: latestShipment }) : { ok:false, reason:'session_wait', errorCode:'AUTH_FAILED', preflightNoCreateV254:true, error:session.error, lifecycle:{operation:'preflight',requestDispatched:false} };
                const handled = await handleDropiSubmitResult({ order, shipment: latestShipment, result, user });
                if (handled?.ok === false && !handled?.processing) {
                    console.warn('Dropi EC async submit finished with issue:', {
                        orderId,
                        reason: handled.reason,
                        error: handled.error
                    });
                }
                return handled;
            } catch (error) {
                console.error('Dropi EC async submit error:', error);
                try {
                    const latestShipment = await Shipment.findOne({ orderId }) || queuedShipment;
                    await markManualSendRequired(latestShipment, {
                        reason: 'dropi_submit_error',
                        error: error.message || 'Failed to submit Droppi order',
                        user
                    });
                } catch (markError) {
                    console.error('Mark async manual send required EC error:', markError);
                }
                return null;
            } finally {
                activeDropiSubmitJobs.delete(orderId);
            }
        });

    if (awaitResultV252) return dropiSubmitQueue;
    return {
        ok: true,
        success: true,
        submitQueued: true,
        processing: true,
        shipment: queuedShipment,
        message: 'Envio iniciado na Dropi. O painel vai atualizar em instantes.'
    };
};

// V252 uses the existing serialized provider queue. No new cron or legacy worker.
let confirmedDropiTickV252Busy = false;
const confirmedDropiTickV252 = async () => {
    if (confirmedDropiTickV252Busy || !automaticDropiPolicyV252()) return;
    confirmedDropiTickV252Busy = true;
    try {
        await processConfirmedDropiDispatchV252({ orderModel: Order, shipmentModel: Shipment,
            readiness: ecDropiOrderReadinessV138, history: assertCustomerHistoryForDropiV203,
            dispatch: async order => {
                const shipment = await ensureShipmentForOrder(order, 'EC');
                const duplicate = await getDropiDuplicateGuardForOrder(order, shipment);
                if (duplicate?.allowed !== true) return { ok: false, reason: 'duplicate_guard', duplicateBlocked: true };
                if (shipment.review?.manualOnly === true) return { ok: false, reason: 'existing_manual_review' };
                shipment.automation.dropiSubmitAuthorizedAt = new Date();
                shipment.automation.dropiSubmitAuthorizedBy = 'system:confirmed-order-v252';
                shipment.automation.dropiSubmitAuthorizationNote = 'Confirmação válida posterior à ativação V252; autorização operacional do titular.';
                await shipment.save();
                return enqueueDropiSubmitJob({ order, shipment, awaitResultV252: true });
            }
        });
    } catch (error) { console.error('[V252] confirmed Dropi queue:', error.code || error.message); }
    finally { confirmedDropiTickV252Busy = false; }
};
let dropiReconcileBusyV254=false;
const dropiReconcileTickV254=async()=>{
    if(dropiReconcileBusyV254||!integrationPolicyV254())return;dropiReconcileBusyV254=true;
    try{
        const shipment=await Shipment.findOne({country:'EC','automation.submittedToDroppiAt':null,'raw.fulfillmentRecoveryV254.state':{$in:['verifying_confirmation','dispatch_claimed']},'raw.fulfillmentRecoveryV254.nextAttemptAt':{$lte:new Date().toISOString()}}).sort({'raw.fulfillmentRecoveryV254.nextAttemptAt':1});
        if(!shipment)return;const order=await Order.findOne({country:'EC',orderId:shipment.orderId,status:'confirmed'});if(!order)return;
        await withIntegrationScopeV254({kind:'dropi_reconcile',orderId:order.orderId,orderObjectId:String(order._id),shipmentId:String(shipment._id),phone:String(order.customer.phone).replace(/\D/g,'')},async()=>{
            const row=await findExactDropiReceiptV254(order,shipment);
            if(row){await recordExactDropiReceiptV254({order,shipment,row,Orders:Order});const saved=await Order.findById(order._id);syncOrderToOnlineAdminPanel(saved,{status:'processing',action:'dropi_verified_receipt_v254'});}
            else await Shipment.updateOne({_id:shipment._id},{$set:{'raw.fulfillmentRecoveryV254.nextAttemptAt':new Date(Date.now()+120000).toISOString()}});
        });
    }catch(error){console.error('[V254] Dropi receipt reconciliation:',error.code||error.message);}
    finally{dropiReconcileBusyV254=false;}
};
let dropiRecoveryBusyV254 = false;
const dropiRecoveryTickV254 = async () => {
    if (dropiRecoveryBusyV254 || !integrationPolicyV254()) return;
    dropiRecoveryBusyV254 = true;
    try { await recoverDropiBeforeCreateV254({ Orders:Order, Shipments:Shipment, readiness:ecDropiOrderReadinessV138, history:assertCustomerHistoryForDropiV203,
        dispatch:(order,shipment)=>enqueueDropiSubmitJob({order,shipment,awaitResultV252:true}) }); }
    catch(error){ console.error('[V254] Dropi recovery:',error.code||error.message); }
    finally{dropiRecoveryBusyV254=false;}
};
if (globalThis.__VITALISMEN_EC_ORDER_INTEGRATION_V254) {
    const metaTimerV254 = setInterval(purchaseTickV254, 15_000); metaTimerV254.unref();
    const intakeTimerV254=setInterval(sqliteConfirmationTickV254,15000); intakeTimerV254.unref();
    const recoveryTimerV254=setInterval(dropiRecoveryTickV254,30000); recoveryTimerV254.unref();
    const reconcileTimerV254=setInterval(dropiReconcileTickV254,30000);reconcileTimerV254.unref();
}
if (automaticDropiPolicyV252()) {
    const timerV252 = setInterval(confirmedDropiTickV252, 30_000);
    timerV252.unref();
}

const getPendingDropiEcOrders = async (limit = 3) => {
    const candidates = [];
    const shipments = await Shipment.find({
        country: 'EC',
        'automation.dropiSubmitAuthorizedAt': { $exists: true, $ne: null },
        $or: [
            { 'automation.submittedToDroppiAt': { $exists: false } },
            { 'automation.submittedToDroppiAt': null }
        ],
        'review.manualOnly': { $ne: true },
        'review.reviewStatus': { $ne: 'dropi_payment_required' }
    }).sort({
        'automation.dropiSubmitAuthorizedAt': 1,
        updatedAt: 1,
        createdAt: 1
    }).limit(Math.max(limit * 5, limit));

    for (const shipment of shipments) {
        const order = await Order.findOne({
            orderId: shipment.orderId,
            country: 'EC',
            status: 'confirmed'
        });
        if (!order) continue;
        if (alreadySubmittedResponse(order, shipment)) continue;
        if (!looksLikeEcuadorOrder(order, shipment)) continue;
        if (!hasValidEcuadorDropiCustomerName(order)) continue;
        candidates.push({ order, shipment });
        if (candidates.length >= limit) break;
    }
    return candidates;
};

router.get('/', adminOnly, async (req, res) => {
    try {
        const { country, status, search } = req.query;
        const query = {};
        if (country) query.country = country;
        if (status) query['logistics.status'] = status;
        if (search) {
            query.$or = [
                { orderId: { $regex: search, $options: 'i' } },
                { 'client.name': { $regex: search, $options: 'i' } },
                { 'client.phone': { $regex: search, $options: 'i' } },
                { 'logistics.trackingNumber': { $regex: search, $options: 'i' } }
            ];
        }

        const shipments = await Shipment.find(query).sort({ updatedAt: -1 }).limit(200);
        res.json({ shipments });
    } catch (error) {
        console.error('Get shipments error:', error);
        res.status(500).json({ error: 'Failed to fetch shipments' });
    }
});

router.get('/manual-queue', adminOnly, async (_req, res) => {
    try {
        const shipments = await Shipment.find({
            $or: [
                { 'review.manualOnly': true },
                { 'logistics.status': 'NOVEDAD' },
                { 'logistics.status': 'DEVUELTO' },
                { 'logistics.trackingNumber': '' }
            ]
        }).sort({ updatedAt: -1 }).limit(200);

        res.json({ shipments });
    } catch (error) {
        console.error('Manual queue error:', error);
        res.status(500).json({ error: 'Failed to fetch manual queue' });
    }
});

router.get('/dispatch/status', adminOnly, async (_req, res) => {
    res.json(getShipmentDispatchState());
});

router.get('/carrier/ec/sweep/status', adminOnly, async (_req, res) => {
    const state = getShipmentDispatchState();
    const candidates = await countCarrierStatusSweepCandidates().catch(() => 0);
    res.json({
        success: true,
        candidates,
        carrierSweep: state.carrierSweep || null
    });
});

router.post('/carrier/ec/sweep/run', adminOnly, async (req, res) => {
    try {
        const {
            limit = process.env.SHIPMENT_CARRIER_STATUS_SWEEP_BATCH_LIMIT || 6,
            dryRun = false,
            force = false
        } = req.body || {};
        const result = await processCarrierStatusSweep({
            limit,
            dryRun: Boolean(dryRun),
            force: Boolean(force)
        });
        await AutomationRun.create({
            kind: 'carrier_status_sweep_run',
            status: 'completed',
            requestedBy: req.user?.email || req.user?.name || '',
            payload: {
                dryRun: Boolean(dryRun),
                force: Boolean(force),
                limit,
                processed: result.processed || 0,
                refreshed: result.refreshed || 0,
                statusChanged: result.statusChanged || 0,
                failed: result.failed || 0
            }
        }).catch(() => null);
        res.json({
            success: true,
            ...result
        });
    } catch (error) {
        console.error('Carrier status sweep error:', error);
        res.status(500).json({ error: error.message || 'Failed to run carrier status sweep' });
    }
});

router.post('/dispatch/pause', adminOnly, async (req, res) => {
    const { reason = 'manual_pause' } = req.body || {};
    res.json(setShipmentDispatchPaused(true, reason));
});

router.post('/dispatch/resume', adminOnly, async (req, res) => {
    const { reason = 'manual_resume' } = req.body || {};
    res.json(setShipmentDispatchPaused(false, reason));
});

router.post('/dispatch/run', adminOnly, async (req, res) => {
    try {
        const {
            limit = process.env.SHIPMENT_STATUS_DISPATCH_BATCH_LIMIT || 5,
            dryRun = false,
            force = false,
            actions = []
        } = req.body || {};
        const result = await processShipmentStatusDispatch({
            limit,
            dryRun: Boolean(dryRun),
            force: Boolean(force),
            actions
        });
        await AutomationRun.create({
            kind: 'shipment_dispatch_run',
            status: 'completed',
            requestedBy: req.user?.email || req.user?.name || '',
            payload: {
                dryRun: Boolean(dryRun),
                force: Boolean(force),
                actions,
                limit,
                processed: result.processed || 0,
                sent: result.sent || 0,
                skipped: result.skipped || 0
            }
        }).catch(() => null);
        res.json({
            success: true,
            ...result
        });
    } catch (error) {
        console.error('Shipment dispatch run error:', error);
        res.status(500).json({ error: error.message || 'Failed to run shipment dispatch' });
    }
});

router.post('/dropi-active-sync/report', adminOnly, async (req, res) => {
    try {
        const {
            maxRows = process.env.DROPPI_EC_ACTIVE_SYNC_MAX_ROWS || 1000,
            actions = [],
            writeReport = true
        } = req.body || {};
        const selectedActions = parseDispatchActions(actions);
        const result = await syncActiveDroppiEcuadorOrdersFromPanel({
            maxRows: positiveInt(maxRows, 1000, 1000),
            dryRun: true,
            reportOnly: true,
            actions: selectedActions,
            writeReport: writeReport !== false
        });
        res.json({
            success: true,
            ...result
        });
    } catch (error) {
        console.error('Dropi active sync report error:', error);
        res.status(500).json({ error: error.message || 'Failed to generate Dropi active sync report' });
    }
});

router.get('/droppi/ec/sync-cycles', adminOnly, async (req, res) => {
    try {
        const cycles = await listDropiSyncCycles({ limit: positiveInt(req.query.limit, 10, 50) });
        res.set('Cache-Control', 'no-store');
        res.json({ success: true, count: cycles.length, cycles });
    } catch (error) {
        console.error('Dropi sync cycle history error:', error);
        res.status(500).json({ error: error.message || 'Failed to load Dropi sync cycles' });
    }
});

router.post('/guide-print/report', adminOnly, async (req, res) => {
    try {
        const {
            limit = 50,
            generate = false
        } = req.body || {};
        const result = await buildGuidePrintReport({
            limit: positiveInt(limit, 50, 100),
            generate: Boolean(generate)
        });
        await AutomationRun.create({
            kind: 'shipment_guide_print_report',
            status: 'completed',
            requestedBy: req.user?.email || req.user?.name || '',
            payload: {
                generate: Boolean(generate),
                limit: positiveInt(limit, 50, 100),
                count: result.count || 0
            }
        }).catch(() => null);
        res.json({
            success: true,
            ...result
        });
    } catch (error) {
        console.error('Guide print report error:', error);
        res.status(500).json({ error: error.message || 'Failed to generate guide print report' });
    }
});

router.post('/guide-print/dispatch', adminOnly, async (req, res) => {
    try {
        const {
            dryRun = true,
            limit = 1
        } = req.body || {};
        const result = await processGuidePrintDispatch({
            dryRun: dryRun !== false,
            limit: positiveInt(limit, 1, 1)
        });
        await AutomationRun.create({
            kind: 'shipment_guide_print_dispatch',
            status: 'completed',
            requestedBy: req.user?.email || req.user?.name || '',
            payload: {
                dryRun: dryRun !== false,
                limit: 1,
                processed: result.processed || 0,
                sent: result.sent || 0,
                skipped: result.skipped || 0,
                failed: result.failed || 0
            }
        }).catch(() => null);
        res.json({
            success: true,
            ...result
        });
    } catch (error) {
        console.error('Guide print dispatch error:', error);
        res.status(500).json({ error: error.message || 'Failed to dispatch guide print' });
    }
});

router.get('/dispatch/history', adminOnly, async (req, res) => {
    try {
        const limit = positiveInt(req.query?.limit, 25, 100);
        const eventKinds = [
            'droppi_panel_sync_completed',
            'droppi_panel_sync_failed',
            'guia_notified',
            'in_transit_notified',
            'ready_for_pickup_notified',
            'returned_notified',
            'shipment_dispatch_attempt',
            'pickup_bonus_notified'
        ];
        const shipments = await Shipment.find({
            country: 'EC',
            events: { $elemMatch: { kind: { $in: eventKinds } } }
        })
            .sort({ updatedAt: -1 })
            .limit(80)
            .lean();
        const runs = await AutomationRun.find({
            kind: { $in: ['shipment_dispatch_run', 'shipment_dispatch_retroactive'] }
        })
            .sort({ createdAt: -1 })
            .limit(limit)
            .lean()
            .catch(() => []);

        const shipmentHistory = shipments
            .flatMap((shipment) => (shipment.events || [])
                .filter((event) => eventKinds.includes(event.kind))
                .map((event) => ({
                    orderId: shipment.orderId,
                    phoneTail: String(shipment.client?.phone || '').replace(/\D/g, '').slice(-4),
                    clientName: shipment.client?.name || '',
                    status: shipment.logistics?.status || '',
                    trackingNumber: shipment.logistics?.trackingNumber || '',
                    kind: event.kind,
                    at: event.at,
                    payload: event.payload || {}
                })))
            .sort((a, b) => new Date(b.at).getTime() - new Date(a.at).getTime())
            .slice(0, limit);

        const runHistory = runs.map((run) => ({
            orderId: 'PAINEL',
            phoneTail: '',
            clientName: run.requestedBy || '',
            status: run.status || '',
            trackingNumber: '',
            kind: run.kind,
            at: run.createdAt,
            payload: run.payload || {}
        }));

        const history = [...runHistory, ...shipmentHistory]
            .sort((a, b) => new Date(b.at).getTime() - new Date(a.at).getTime())
            .slice(0, limit);

        res.json({ success: true, history });
    } catch (error) {
        console.error('Shipment dispatch history error:', error);
        res.status(500).json({ error: error.message || 'Failed to load shipment dispatch history' });
    }
});

router.post('/dispatch/retroactive', adminOnly, async (req, res) => {
    try {
        const {
            days = 10,
            syncLimit = 10,
            dispatchLimit = process.env.SHIPMENT_STATUS_DISPATCH_BATCH_LIMIT || 3,
            dryRun = true,
            skipSync = false,
            actions = []
        } = req.body || {};
        const selectedActions = parseDispatchActions(actions);
        const shipments = skipSync ? [] : await Shipment.find(retroactiveSyncQuery({ days }))
            .sort({ updatedAt: -1, createdAt: -1 })
            .limit(positiveInt(syncLimit, 10, 50));

        const synced = [];
        for (const shipment of shipments) {
            const before = {
                orderId: shipment.orderId,
                status: shipment.logistics?.status || '',
                trackingNumber: shipment.logistics?.trackingNumber || '',
                phoneTail: String(shipment.client?.phone || '').replace(/\D/g, '').slice(-4)
            };
            const result = await syncDroppiEcuadorFromPanel({ shipment });
            const refreshed = await Shipment.findById(shipment._id).lean();
            synced.push({
                ...before,
                ok: Boolean(result?.ok),
                reason: result?.reason || '',
                afterStatus: refreshed?.logistics?.status || '',
                afterTrackingNumber: refreshed?.logistics?.trackingNumber || ''
            });
        }

        const pendingBeforeDispatch = await countShipmentDispatchCandidates({ actions: selectedActions });
        const dispatch = await processShipmentStatusDispatch({
            limit: positiveInt(dispatchLimit, 3, 30),
            dryRun: Boolean(dryRun),
            force: true,
            actions: selectedActions
        });
        const pendingAfterDispatch = await countShipmentDispatchCandidates({ actions: selectedActions });
        await AutomationRun.create({
            kind: 'shipment_dispatch_retroactive',
            status: 'completed',
            requestedBy: req.user?.email || req.user?.name || '',
            payload: {
                mode: dryRun ? 'dry-run' : 'send',
                days: positiveInt(days, 10, 90),
                syncLimit: positiveInt(syncLimit, 10, 50),
                dispatchLimit: positiveInt(dispatchLimit, 3, 30),
                actions: selectedActions,
                syncedCount: synced.length,
                syncFailed: synced.filter((item) => !item.ok).length,
                pendingBeforeDispatch,
                processed: dispatch.processed || 0,
                sent: dispatch.sent || 0,
                skipped: dispatch.skipped || 0,
                pendingAfterDispatch
            }
        }).catch(() => null);

        res.json({
            success: true,
            mode: dryRun ? 'dry-run' : 'send',
            days: positiveInt(days, 10, 90),
            syncLimit: positiveInt(syncLimit, 10, 50),
            dispatchLimit: positiveInt(dispatchLimit, 3, 30),
            actions: selectedActions,
            syncedCount: synced.length,
            synced,
            pendingBeforeDispatch,
            dispatch,
            pendingAfterDispatch
        });
    } catch (error) {
        console.error('Shipment retroactive dispatch error:', error);
        res.status(500).json({ error: error.message || 'Failed to run retroactive shipment dispatch' });
    }
});

router.get('/servientrega/ec/agencies', adminOnly, async (req, res) => {
    try {
        const { city = '', province = '', q = '', limit = 5, strictCity = '' } = req.query || {};
        const agencies = findServientregaEcuadorAgencies({
            city,
            province,
            query: q,
            limit: Math.min(Number.parseInt(limit, 10) || 5, 10),
            strictCityScope: String(strictCity || '') === '1'
        });
        res.json({
            success: true,
            count: agencies.length,
            agencies
        });
    } catch (error) {
        console.error('Servientrega EC agencies lookup error:', error);
        res.status(500).json({ error: error.message || 'Failed to search agencies' });
    }
});

router.post('/droppi/ec/sync', adminOnly, async (req, res) => {
    try {
        const shipment = await upsertDroppiEcuadorShipment(req.body || {});
        res.json({ success: true, shipment });
    } catch (error) {
        console.error('Droppi EC sync error:', error);
        res.status(500).json({ error: error.message || 'Failed to sync shipment' });
    }
});

router.post('/droppi/ec/import-text', adminOnly, async (req, res) => {
    try {
        const { text = '', sessionId = '', autoNotify = true } = req.body || {};
        if (!String(text || '').trim()) {
            return res.status(400).json({ error: 'text is required' });
        }

        const result = await importDroppiEcuadorText({
            text,
            sessionId,
            autoNotify: autoNotify !== false
        });

        res.json({
            success: true,
            imported: result.imported,
            notified: result.notified,
            shipments: result.shipments
        });
    } catch (error) {
        console.error('Droppi EC import-text error:', error);
        res.status(500).json({ error: error.message || 'Failed to import Droppi text' });
    }
});

router.post('/droppi/ec/search-panel', adminOnly, async (req, res) => {
    try {
        const {
            q = '',
            term = '',
            terms = [],
            phone = '',
            tail = '',
            trackingNumber = '',
            limit = 20
        } = req.body || {};
        const searchTerms = [
            q,
            term,
            phone,
            tail,
            trackingNumber,
            ...(Array.isArray(terms) ? terms : String(terms || '').split(','))
        ]
            .map((value) => String(value || '').trim())
            .filter(Boolean);

        const result = await searchDroppiEcuadorOrdersFromPanel({
            terms: searchTerms,
            limit: positiveInt(limit, 20, 100)
        });

        res.json({
            success: Boolean(result.ok),
            ...result
        });
    } catch (error) {
        console.error('Droppi EC search-panel error:', error);
        res.status(500).json({ error: error.message || 'Failed to search Dropi panel' });
    }
});

router.post('/carrier/ec/track', adminOnly, async (req, res) => {
    try {
        const {
            orderId = '',
            trackingNumber = '',
            carrier = '',
            persist = false,
            updateStatus = false
        } = req.body || {};
        const searchTracking = String(trackingNumber || '').trim();
        const query = orderId
            ? { orderId: String(orderId).trim() }
            : (searchTracking ? { 'logistics.trackingNumber': searchTracking } : null);
        const shipment = query ? await Shipment.findOne({ country: 'EC', ...query }) : null;
        const effectiveTracking = searchTracking || shipment?.logistics?.trackingNumber || '';
        if (!effectiveTracking) {
            return res.status(400).json({
                success: false,
                error: 'missing_tracking_number',
                message: 'Informe trackingNumber ou orderId com guia salva.'
            });
        }
        const effectiveCarrier = carrier
            || shipment?.logistics?.distributionCompany
            || shipment?.logistics?.chosenCarrier
            || 'servientrega';
        const result = await trackCarrierGuide({
            trackingNumber: effectiveTracking,
            carrier: effectiveCarrier
        });
        let savedShipment = null;
        if (persist && shipment?._id) {
            savedShipment = await saveCarrierTrackingResult({
                shipmentId: shipment._id,
                result,
                updateStatus: updateStatus === true
            });
        }
        res.json({
            success: Boolean(result.ok),
            dryRun: !persist,
            persisted: Boolean(savedShipment),
            updateStatus: Boolean(updateStatus === true && savedShipment),
            shipment: savedShipment,
            result
        });
    } catch (error) {
        console.error('Carrier EC tracking error:', error);
        res.status(500).json({ error: error.message || 'Failed to track carrier guide' });
    }
});

router.post('/droppi/ec/orders/:orderId/invoice/sync', adminOnly, async (req, res) => {
    try {
        const shipment = await Shipment.findOne({
            country: 'EC',
            provider: 'droppi',
            orderId: req.params.orderId
        });
        if (!shipment) return res.status(404).json({ error: 'Shipment not found' });

        const result = await syncDroppiEcuadorInvoiceForShipment({
            shipment,
            download: req.body?.download !== false
        });

        const updatedShipment = await Shipment.findById(shipment._id).lean();
        res.json({
            success: Boolean(result.ok),
            ...result,
            shipment: updatedShipment
        });
    } catch (error) {
        console.error('Droppi EC invoice sync error:', error);
        res.status(500).json({ error: error.message || 'Failed to sync Dropi invoice' });
    }
});

router.get('/droppi/ec/products', adminOnly, (_req, res) => {
    const products = listEcuadorDropiProducts().map((item) => ({
        ...item,
        dropiEnabled: dropiProductEnabled(getEcuadorProductInfoByKey(item.key))
    }));
    res.json({
        success: true,
        products,
        authorizationRequired: true,
        directAutomaticSend: false
    });
});

router.get('/droppi/ec/admin-leads/flags', adminOnly, async (req, res) => {
    try {
        const ids = String(req.query.ids || '')
            .split(',')
            .map((id) => id.trim())
            .filter(Boolean);
        const rawFlags = getAdminLeadOperationalFlags({ ids });
        const draftPhones = [...new Set(Object.values(rawFlags)
            .map((flag) => digitsOnly(flag._draftBridgeLead?.phone)).filter(Boolean))];
        const draftStates = draftPhones.length ? await ContactState.find({ $or: [
            { phoneDigits: { $in: draftPhones } },
            { chatId: { $in: draftPhones.map((phone) => `${phone}@c.us`) } }
        ] }, { phoneDigits: 1, chatId: 1, metadata: 1, customerDataResolution: 1 })
            .sort({ updatedAt: -1 }).lean() : [];
        const flags = enrichEcDropiReadinessFlagsV138({
            rawFlags, flags: enrichEcAdminDropiDraftFlagsV128(rawFlags, draftStates), states: draftStates
        });
        const engagementStates = await ContactState.find({
            'conversationBucket.value': 'engagement'
        }, {
            phoneDigits: 1,
            chatId: 1
        }).lean();
        const engagementPhoneTails = new Set(engagementStates
            .map((state) => digitsOnly(state.phoneDigits || state.chatId).slice(-9))
            .filter((tail) => tail.length === 9));
        Object.values(flags).forEach((flag) => {
            const phoneTail = String(flag?._phoneTail || '');
            if (phoneTail && engagementPhoneTails.has(phoneTail)) {
                flag.conversationBucket = 'engagement';
                flag.hideFromBuyerPanel = true;
            }
            delete flag._phoneTail;
        });
        res.json({ success: true, flags });
    } catch (error) {
        console.error('Admin lead EC flags error:', error);
        res.status(500).json({ error: error.message || 'Failed to read admin lead flags' });
    }
});

router.post('/droppi/ec/admin-leads/:leadId/stage-confirmed', adminOnly, ecPanelStatusAuthenticatedActionV177, async (req, res) => {
    try {
        const leadId = Number.parseInt(String(req.params.leadId || ''), 10);
        if (!leadId) {
            return res.status(400).json({
                success: false,
                error: 'admin_lead_invalid',
                message: 'Lead EC invalido para registrar o pedido.'
            });
        }
        const intakeKey=String(req.get('X-Vitalismen-Intake-Key')||'');
        if(integrationPolicyV254()&&intakeKey){
            const parts=intakeKey.split(':');
            if(!/^v254:lead:\d+:\d+$/.test(intakeKey)||Number(parts[2])!==leadId)return res.status(403).json({error:'durable_confirmation_claim_invalid'});
            const claim=readConfirmationClaimV254({id:Number(parts[3]),leadId,token:String(req.get('X-Vitalismen-Intake-Token')||'')});
            if(!claim)return res.status(403).json({error:'durable_confirmation_claim_invalid'});
            req.integrationIntakeV254=Object.freeze({key:intakeKey,occurredAt:claim.occurred_at});req.body.forceRepurchase=claim.old_status==='recompra';
            const existing = await Order.findOne({ country: 'EC', integrationIntakeKeyV254: intakeKey });
            if (existing) return res.json({ success: true, alreadyRegistered: true, orderId: existing.orderId, currentState: existing.status });
        }
        const staged = await stageConfirmedAdminLeadOrder({
            leadId,
            forceRepurchase: req.body?.forceRepurchase === true,
            note: String(req.body?.note || '').trim(),
            req
        });
        return res.json({
            success: true,
            orderId: staged.order.orderId,
            repurchase: staged.repurchase,
            reused: staged.reused,
            previousOrderId: staged.previousOrderId,
            persistenceVerified: staged.confirmedPersistence?.persistenceVerified === true,
            readAfterWriteVerified: staged.confirmedPersistence?.readAfterWriteVerified === true,
            visibleInConfirmedQuery: staged.confirmedPersistence?.visibleInConfirmedQuery === true,
            contactStateVerified: staged.contactStateVerified === true,
            matchedCount: Number(staged.confirmedPersistence?.matchedCount || 0),
            modifiedCount: Number(staged.confirmedPersistence?.modifiedCount || 0),
            previousState: staged.confirmedPersistence?.previousStatus || '',
            requestedState: staged.confirmedPersistence?.requestedStatus || 'confirmado',
            finalPersistedState: staged.confirmedPersistence?.finalStatus || '',
            correlationId: staged.confirmedPersistence?.correlationId || '',
            authorizationRequired: true,
            dropiAuthorized: false,
            dropiSubmitted: false,
            purchase: staged.purchase ? {
                ok: staged.purchase.ok === true,
                alreadySent: staged.purchase.alreadySent === true,
                eventId: staged.purchase.eventId || staged.order.tracking?.metaPurchaseEventId || '',
                status: staged.purchase.reason || ''
            } : null,
            message: staged.repurchase
                ? `Recompra registrada no novo pedido ${staged.order.orderId}. Confira e autorize antes de enviar para Dropi.`
                : `Pedido ${staged.order.orderId} colocado em Pedidos Confirmados.`
        });
    } catch (error) {
        console.error('Stage confirmed admin lead EC error:', error);
        return res.status(error.status || 500).json({
            success: false,
            error: error.code || 'stage_confirmed_admin_lead_failed',
            message: error.message || 'Falha ao registrar pedido confirmado.',
            persistenceVerified: false,
            readAfterWriteVerified: false,
            falseSuccessPrevented: true,
            ...(error.confirmedPersistence ? {
                matchedCount: Number(error.confirmedPersistence.matchedCount || 0),
                modifiedCount: Number(error.confirmedPersistence.modifiedCount || 0),
                finalPersistedState: error.confirmedPersistence.finalStatus || '',
                correlationId: error.confirmedPersistence.correlationId || ''
            } : {})
        });
    }
});

router.post('/droppi/ec/admin-leads/:leadId/configure-order', adminOnly, async (req, res) => {
    try {
        const leadId = Number.parseInt(String(req.params.leadId || ''), 10);
        const product = getEcuadorProductInfoByKey(req.body?.productKey);
        const requestedPriceCatalog = String(req.body?.priceCatalog || '').trim().toLowerCase();
        const offer = getEcuadorOffer({
            productKey: product?.key,
            priceCatalog: requestedPriceCatalog,
            quantity: req.body?.quantity
        });
        if (!leadId || !product || !['normal', 'promotional'].includes(requestedPriceCatalog) || !offer) {
            return res.status(400).json({
                success: false,
                error: 'Selecione produto, tabela e quantidade validos.',
                allowedProducts: Object.values(ECUADOR_PRODUCTS).map((item) => item.key)
            });
        }

        const adminOrderId = `EC-ADMIN-${leadId}`;
        const requestedOrderId = String(req.body?.orderId || adminOrderId).trim();
        let lead = getAdminLeadSnapshot({ orderId: adminOrderId });
        if (!lead) return res.status(404).json({ success: false, error: 'Lead EC nao encontrado.' });
        const leadStatus = String(lead.status || '').trim().toLowerCase();
        if (['pedido_enviado', 'enviado', 'entregue', 'devolvido', 'cancelado', 'finalizado'].includes(leadStatus)) {
            return res.status(409).json({
                success: false,
                error: 'Este pedido ja foi enviado ou esta bloqueado para alteracao de produto/preco.',
                status: leadStatus
            });
        }

        let order = await Order.findOne({ orderId: requestedOrderId });
        if (!order && requestedOrderId !== adminOrderId) {
            order = await Order.findOne({ orderId: adminOrderId });
        }
        if (order) {
            const leadPhone = String(lead.phone || '').replace(/\D/g, '').slice(-9);
            const orderPhone = String(order.customer?.phone || '').replace(/\D/g, '').slice(-9);
            if (!leadPhone || !orderPhone || leadPhone !== orderPhone) {
                return res.status(409).json({
                    success: false,
                    error: 'O pedido operacional nao pertence ao telefone deste lead.'
                });
            }
            if (!['draft', 'pending', 'confirmed'].includes(String(order.status || ''))) {
                return res.status(409).json({
                    success: false,
                    error: 'Produto/preco so pode ser alterado antes do envio para Dropi.',
                    status: order.status
                });
            }
            const existingShipment = await Shipment.findOne({ orderId: order.orderId });
            const submitted = alreadySubmittedResponse(order, existingShipment);
            if (submitted) {
                return res.status(409).json({
                    success: false,
                    error: submitted.message,
                    alreadySubmitted: true,
                    dropiOrderId: submitted.dropiOrderId
                });
            }
        }

        const marker = dropiProductSelectionMarker({ product, offer });
        const leadUpdate = updateOnlineAdminLeadProductSelection({
            leadId,
            country: 'EC',
            productKey: product.key,
            productName: product.name,
            priceCatalog: offer.priceCatalog,
            quantity: offer.quantity,
            total: offer.total,
            requestedBy: req.user?.email || req.user?.name || ''
        });
        if (!leadUpdate?.ok) {
            return res.status(409).json({
                success: false,
                error: 'Nao foi possivel atualizar produto/preco no lead.',
                detail: leadUpdate
            });
        }

        lead = {
            ...lead,
            product_qty: offer.quantity,
            product_value: offer.total,
            notes: leadUpdate.notes || replaceDropiProductSelectionMarker(lead.notes, marker)
        };
        if (!order) {
            order = await createOperationalOrderFromAdminLead(adminOrderId, lead);
        }
        if (!order) {
            return res.status(409).json({
                success: false,
                error: 'O lead precisa estar confirmado e completo antes de preparar o pedido Dropi.'
            });
        }

        order.package = {
            ...(order.package || {}),
            id: offer.quantity,
            quantity: offer.quantity,
            label: ecuadorPackageLabel(product, offer.quantity)
        };
        order.total = offer.total;
        order.notes = replaceDropiProductSelectionMarker(order.notes, marker);
        order.tracking = {
            ...(order.tracking?.toObject?.() || order.tracking || {}),
            ...ecuadorProductMetadata(product)
        };
        Object.assign(order, ecDropiCurrentDraftDeliveryV138(order, await findContactStateForAdminLead(lead)));
        assertEcDropiOrderReadyV138(order);
        await order.save();

        let shipment = await Shipment.findOne({ orderId: order.orderId });
        if (shipment) {
            shipment.productName = product.name;
            shipment.raw = {
                ...(shipment.raw || {}),
                productSelection: {
                    ...offer,
                    configuredAt: new Date().toISOString(),
                    configuredBy: req.user?.email || req.user?.name || ''
                }
            };
            shipment.automation.dropiSubmitAuthorizedAt = null;
            shipment.automation.dropiSubmitAuthorizedBy = '';
            shipment.automation.dropiSubmitAuthorizationNote = '';
            const productReviewStatuses = new Set([
                '',
                'pending_review',
                'wrong_product_nitrix_manual_review',
                'dropi_product_price_selection_required',
                'dropi_product_target_not_enabled',
                'awaiting_dropi_authorization',
                'dropi_submit_authorized',
                'dropi_submit_authorization_revoked'
            ]);
            if (productReviewStatuses.has(String(shipment.review.reviewStatus || ''))) {
                shipment.review.manualOnly = false;
                shipment.review.reviewReason = '';
                shipment.review.reviewStatus = 'awaiting_dropi_authorization';
            }
            shipment.events.push({
                kind: 'dropi_product_price_configured',
                at: new Date(),
                payload: {
                    ...offer,
                    configuredBy: req.user?.email || req.user?.name || ''
                }
            });
            shipment.events = shipment.events.slice(-60);
            await shipment.save();
        }

        const payload = buildDroppiEcuadorOrderPayload({ order });
        res.json({
            success: true,
            orderId: order.orderId,
            product,
            offer,
            payload,
            dropiEnabled: dropiProductEnabled(product),
            authorizationRequired: true,
            message: `${product.name} ${offer.quantity} unidade(s) por USD ${offer.total.toFixed(2)} configurado. Autorize antes do envio real.`
        });
    } catch (error) {
        console.error('Configure Dropi EC product/price error:', error);
        res.status(error.status || 500).json({ error: error.message || 'Failed to configure Dropi EC product/price', code: error.code || '' });
    }
});

router.get('/droppi/ec/orders/:orderId/meta-status', adminOnly, async (req, res) => {
    const order = await findExistingOrderForDropiRequest(req.params.orderId);
    if (!order||order.country!=='EC'||order.integration) return res.status(404).json({ success: false, error: 'canonical_order_not_found' });
    return res.json({ success: true, orderId: order.orderId, purchase: await purchaseStatusV254(order) });
});
router.post('/droppi/ec/orders/:orderId/meta-retry', adminOnly, async (req, res) => {
    if (!integrationPolicyV254() || !req.user?._id || req.user._id === 'local-no-password' || req.user.role !== 'admin' || req.user.isActive === false) return res.status(403).json({ error: 'authenticated_admin_required' });
    const order = await findExistingOrderForDropiRequest(req.params.orderId);
    if (!order||order.country!=='EC'||order.integration) return res.status(404).json({ error: 'canonical_order_not_found' });
    const id = purchaseLedgerIdV254(order.orderId), row = await MetaPurchaseDeliveryV254.findById(id).lean();
    if (!row) return res.status(409).json({ error: 'purchase_not_registered' });
    if (row.state === 'accepted') return res.json({ success: true, alreadyAccepted: true });
    if(purchaseProblemsV254(order).length)return res.status(409).json({error:'purchase_no_longer_eligible'});
    if (!['blocked','retry_wait'].includes(row.state)) return res.status(409).json({ error: 'purchase_requires_receipt_review', state: row.state });
    await withIntegrationScopeV254({ kind: 'purchase', orderId: order.orderId, orderObjectId: String(order._id), ledgerId: id }, async () => {
        await MetaPurchaseDeliveryV254.updateOne({ _id: id, state: row.state }, { $set: { state: 'pending', nextAttemptAt: new Date(), leaseUntil: null },
            $push: { history: { at: new Date(), state: 'pending', actor: String(req.user._id), action: 'explicit_meta_recovery' } } });
        await Order.updateOne({ _id: order._id }, { $set: { 'purchaseDeliveryV254.state': 'pending' } });
    });
    return res.json({ success: true, queued: true, orderId: order.orderId, providerOrderCreation: false });
});

router.post('/droppi/ec/orders/:orderId/submit', adminOnly, async (req, res) => {
    try {
        const order = await findOrderForDropiRequest(req.params.orderId);
        if (!order) return res.status(404).json({ error: 'Order not found' });

        const existingShipment = await Shipment.findOne({ orderId: order.orderId });
        const previouslySubmitted = alreadySubmittedResponse(order, existingShipment);
        if (previouslySubmitted) {
            const purchase = await ensurePurchaseAfterHumanDropiSuccessV141({
                order,
                shipment: existingShipment,
                dropiResult: previouslySubmitted,
                sourceOrderId: order.orderId
            });
            return res.json({ ...previouslySubmitted, purchase });
        }
        assertEcDropiOrderReadyV138(order);
        const shipment = await ensureShipmentForOrder(order, 'EC');
        if (!looksLikeEcuadorOrder(order, shipment)) return dropiDestinationBlockedResponse(res, order, shipment);

        const alreadySubmitted = alreadySubmittedResponse(order, shipment);
        if (alreadySubmitted) {
            const purchase = await ensurePurchaseAfterHumanDropiSuccessV141({
                order,
                shipment,
                dropiResult: alreadySubmitted,
                sourceOrderId: order.orderId
            });
            return res.json({ ...alreadySubmitted, purchase });
        }
        if (!hasValidEcuadorDropiCustomerName(order)) return dropiCustomerNameBlockedResponse(res, order, shipment);
        const duplicateGuard = await getDropiDuplicateGuardForOrder(order, shipment);
        if (!duplicateGuard.allowed) return duplicateGuardResponse(res, duplicateGuard);
        if (!isAuthorizedForDropiSubmit(shipment)) {
            return res.status(409).json({
                success: false,
                authorizationRequired: true,
                shipment,
                error: 'Pedido precisa ser autorizado antes do envio para Dropi.',
                message: 'Pedido ainda nao foi autorizado para envio na Dropi. Confira os dados e autorize antes de enviar.'
            });
        }

        const queued = await enqueueDropiSubmitJob({ order, shipment, user: req.user });
        res.json(queued);
    } catch (error) {
        console.error('Droppi EC submit error:', error);
        if (error.code === 'dropi_order_not_ready') return res.status(error.status).json({
            success: false, code: error.code, error: error.message, reasons: error.reasons
        });
        try {
            const shipment = await Shipment.findOne({ orderId: req.params.orderId });
            if (shipment) {
                const manualShipment = await markManualSendRequired(shipment, {
                    reason: 'dropi_submit_error',
                    error: error.message || 'Failed to submit Droppi order',
                    user: req.user
                });
                return res.json({
                    ok: false,
                    reason: 'dropi_submit_error',
                    error: error.message || 'Failed to submit Droppi order',
                    manualSendRequired: true,
                    shipment: manualShipment,
                    message: describeDropiSubmitFailure(error.message)
                });
            }
        } catch (markError) {
            console.error('Mark manual send required EC error:', markError);
        }
        res.status(500).json({ error: error.message || 'Failed to submit Droppi order' });
    }
});

router.get('/droppi/ec/orders/:orderId/submit-status', adminOnly, async (req, res) => {
    try {
        const order = await findExistingOrderForDropiRequest(req.params.orderId);
        const shipment = await Shipment.findOne({ orderId: order?.orderId || req.params.orderId });
        if (!order && !shipment) {
            const lead = getAdminLeadSnapshot({ orderId: req.params.orderId });
            const readyAdminLead = Boolean(
                getAdminLeadIdFromOrderId(req.params.orderId)
                && lead
                && String(lead.status || '').trim().toLowerCase() === 'confirmado'
                && String(lead.phone || '').replace(/\D/g, '')
                && normalizePackageQuantity(lead.product_qty)
                && parseMoney(lead.product_value, 0) > 0
            );
            if (!readyAdminLead) return res.status(404).json({ error: 'Order not found' });
            return res.json({
                ...buildDropiSubmitStatus({ order: null, shipment: null, orderId: req.params.orderId }),
                adminLeadReady: true
            });
        }
        const response = buildDropiSubmitStatus({ order, shipment, orderId: req.params.orderId });
        if (order?.integration?.origin === 'GIRA21X') response.giraReadiness = ecDropiOrderReadinessV138(order);
        res.json(response);
    } catch (error) {
        console.error('Droppi EC submit status error:', error);
        res.status(500).json({ error: error.message || 'Failed to read Dropi submit status' });
    }
});

router.get('/droppi/ec/orders/:orderId/manual-link', adminOnly, async (req, res) => {
    try {
        const order = await findOrderForDropiRequest(req.params.orderId);
        if (!order) return res.status(404).json({ error: 'Order not found' });
        if (order.country !== 'EC') return res.status(400).json({ error: 'Only EC orders are supported here' });

        const shipment = await ensureShipmentForOrder(order, 'EC');
        if (!looksLikeEcuadorOrder(order, shipment)) return dropiDestinationBlockedResponse(res, order, shipment);
        const alreadySubmitted = alreadySubmittedResponse(order, shipment);
        if (alreadySubmitted) return res.json(alreadySubmitted);
        if (!hasValidEcuadorDropiCustomerName(order)) return dropiCustomerNameBlockedResponse(res, order, shipment);
        const duplicateGuard = await getDropiDuplicateGuardForOrder(order, shipment);
        if (!duplicateGuard.allowed) return duplicateGuardResponse(res, duplicateGuard);

        const prepared = await prepareDroppiEcuadorSubmission(order);
        shipment.review.manualOnly = true;
        shipment.review.reviewStatus = 'manual_dropi_ready';
        shipment.review.reviewReason = 'normal_submit_fallback_manual_dropi';
        shipment.automation.browserCheckpoint = 'manual_dropi_link_ready';
        shipment.automation.browserLastError = '';
        shipment.events.push({
            kind: 'manual_dropi_link_ready',
            at: new Date(),
            payload: {
                productUrl: prepared.productUrl,
                reason: req.query?.reason || ''
            }
        });
        shipment.events = shipment.events.slice(-60);
        await shipment.save();

        res.json({
            ok: true,
            manualFallback: true,
            dropiUrl: prepared.productUrl,
            payload: prepared.payload,
            copyText: buildManualDropiCopyText({ order, prepared }),
            shipment,
            message: 'Abra a Dropi, confira/crie o pedido manualmente e depois marque Manual enviado.'
        });
    } catch (error) {
        console.error('Droppi EC manual link error:', error);
        res.status(500).json({ error: error.message || 'Failed to prepare manual Dropi link' });
    }
});

router.post('/droppi/ec/orders/:orderId/authorize-submit', adminOnly, async (req, res) => {
    try {
        if (req.body?.reconcileExistingV252 === true) {
            const grant = historicalDropiRecoveryGrantV252(req.params.orderId);
            if (!grant) return res.status(409).json({ success: false, error: 'verified_existing_sale_grant_required' });
            const payload = grant.payload;
            let existing = await Shipment.findOne({ orderId: payload.orderId, country: 'EC' });
            if (grant.kind === 'VERIFIED_NATIVE_ORDER_DROPI_LINK_V252') {
                const native = await Order.findOne({ _id: grant.nativeOrderObjectId, orderId: payload.orderId, country: 'EC' });
                const state = await ContactState.findOne({ _id: payload.customerId, countryCode: 'EC',
                    phoneDigits: String(payload.phone).replace(/\D/g, '') });
                const previousId = String(existing?.raw?.manualDropiOrderId || existing?.raw?.latestDroppiPayload?.dropiOrderId || '');
                if (!native || !state || String(native.customer?.phone || '').replace(/\D/g, '') !== state.phoneDigits)
                    return res.status(409).json({ success: false, error: 'native_link_identity_mismatch' });
                if (String(native.dropiOrderId || '') === payload.dropiOrderId && previousId === payload.dropiOrderId
                    && existing?.raw?.latestDroppiPayload?.status === 'submitted')
                    return res.json({ success: true, reconciled: true, alreadyBound: true, orderId: native.orderId,
                        dropiOrderId: payload.dropiOrderId, newOrders: 0, newRemoteOrders: 0 });
                if (!['confirmed','processing'].includes(native.status)
                    || Number(native.updatedAt) !== Date.parse(grant.expectedOrderUpdatedAt)
                    || Number(state.updatedAt) !== Date.parse(grant.expectedContactUpdatedAt)
                    || state.metadata?.customerDraft?.orderId !== native.orderId
                    || detectExplicitEcuadorProductKey(native) !== grant.nativeProductKey
                    || Number(native.package?.quantity) !== Number(grant.nativeQuantity) || Number(native.total) !== Number(grant.nativeTotal))
                    return res.status(409).json({ success: false, error: 'native_link_snapshot_changed' });
                const ready = ecDropiOrderReadinessV138({ ...native.toObject(), status: 'confirmed' });
                if (!ready.ready) return res.status(422).json({ success: false, error: 'native_link_order_not_ready' });
                if ((native.dropiOrderId && String(native.dropiOrderId) !== payload.dropiOrderId)
                    || (previousId && previousId !== payload.dropiOrderId)
                    || (existing?.logistics?.trackingNumber && existing.logistics.trackingNumber !== payload.trackingNumber))
                    return res.status(409).json({ success: false, error: 'native_link_existing_receipt_conflict' });
                if (Number(new Date(existing?.automation?.submitLockedUntil || 0)) > Date.now()
                    || (native.dropiDispatchV252?.status === 'claimed'
                        && Number(new Date(native.dropiDispatchV252.startedAt)) > Date.now() - 15 * 60000))
                    return res.status(409).json({ success: false, error: 'native_link_submission_in_progress' });
                const resetPreflight = existing?.review?.manualOnly === true
                    && ['dropi_preflight_failed','dropi_submit_error'].includes(existing.review.reviewReason);
                if (existing?.review?.manualOnly === true && !resetPreflight)
                    return res.status(409).json({ success: false, error: 'native_link_explicit_manual_review_preserved' });
                const ids = [payload.dropiOrderId, Number(payload.dropiOrderId)];
                const duplicate = await Shipment.findOne({ country: 'EC', orderId: { $ne: native.orderId }, $or: [
                    { 'raw.manualDropiOrderId': { $in: ids } }, { 'raw.latestDroppiPayload.dropiOrderId': { $in: ids } },
                    ...(payload.trackingNumber ? [{ 'logistics.trackingNumber': payload.trackingNumber }] : [])
                ] });
                const duplicateOrder = await Order.findOne({ country: 'EC', _id: { $ne: native._id }, dropiOrderId: { $in: ids } });
                if (duplicate || duplicateOrder) return res.status(409).json({ success: false, error: 'native_link_remote_id_already_bound' });
                const set = { status: 'processing', dropiOrderId: payload.dropiOrderId, shippingStatus: payload.status,
                    ...(payload.trackingNumber ? { trackingNumber: payload.trackingNumber } : {}) };
                if (native.dropiDispatchV252?.requestedAt) Object.assign(set, { 'dropiDispatchV252.status': 'submitted',
                    'dropiDispatchV252.completedAt': new Date(), 'dropiDispatchV252.reason': 'verified_existing_remote_order' });
                const linked = await Order.findOneAndUpdate({ _id: native._id, country: 'EC', updatedAt: native.updatedAt }, { $set: set }, { new: true });
                if (!linked) return res.status(409).json({ success: false, error: 'native_link_order_changed_during_reconciliation' });
                const shipment = await upsertDroppiEcuadorShipment({ ...payload, quantity: native.package.quantity,
                    productName: native.tracking?.productName || native.package.label, clientName: native.customer.name,
                    address: native.customer.address, city: native.customer.city, province: native.customer.province,
                    reference: native.customer.reference || '', agencyPickup: native.delivery?.mode === 'agency' });
                shipment.automation.submittedToDroppiAt = new Date(grant.remoteCreatedAt);
                shipment.raw.latestDroppiPayload = { ...shipment.raw.latestDroppiPayload, status: 'submitted',
                    dropiStatus: payload.dropiRawStatus, dropiOrderId: payload.dropiOrderId, submittedAt: shipment.automation.submittedToDroppiAt };
                shipment.raw.nativeDropiLinkV252 = { source: 'VERIFIED_NATIVE_DROPI_LINK_V252', observedAt: grant.observedAt,
                    nativeOrderId: native.orderId, dropiOrderId: payload.dropiOrderId, commercialSnapshotPreserved: true };
                if (resetPreflight) { shipment.review.manualOnly = false; shipment.review.reviewReason = '';
                    shipment.review.reviewStatus = 'submitted'; }
                shipment.events.push({ kind: 'native_order_dropi_link_verified_v252', at: new Date(),
                    payload: { dropiOrderId: payload.dropiOrderId, newRemoteOrders: 0, priorFailureResolved: resetPreflight } });
                shipment.events = shipment.events.slice(-60); shipment.markModified('raw'); await shipment.save();
                // Atomic dotted writes preserve concurrent inbound memory and a newer repurchase draft.
                await ContactState.updateOne({ _id: state._id, countryCode: 'EC', phoneDigits: state.phoneDigits,
                    updatedAt: state.updatedAt, 'metadata.customerDraft.orderId': native.orderId }, { $set: {
                    'metadata.dropi.status': 'submitted_verified', 'metadata.dropi.dropiOrderId': payload.dropiOrderId,
                    'metadata.dropi.orderId': native.orderId, 'metadata.customerDraft.status': 'pedido_enviado'
                }, $addToSet: { tags: 'FEITO_DROPI' } });
                return res.json({ success: true, reconciled: true, nativeOrderPreserved: true, orderId: native.orderId,
                    dropiOrderId: payload.dropiOrderId, newOrders: 0, newRemoteOrders: 0, metaReplay: false });
            }

            if (existing) {
                const same = String(existing.raw?.manualDropiOrderId) === payload.dropiOrderId
                    && existing.logistics?.trackingNumber === payload.trackingNumber
                    && String(existing.client?.phone || '').replace(/\D/g, '') === String(payload.phone).replace(/\D/g, '');
                return res.status(same ? 200 : 409).json({ success: same, reconciled: same, alreadyBound: same,
                    orderId: payload.orderId, dropiOrderId: payload.dropiOrderId, newRemoteOrders: 0, newOrders: 0 });
            }
            const state = await ContactState.findOne({ _id: payload.customerId, countryCode: 'EC',
                phoneDigits: String(payload.phone).replace(/\D/g, '') });
            if (!state || Number(state.updatedAt) !== Date.parse(grant.expectedContactUpdatedAt))
                return res.status(409).json({ success: false, error: 'existing_sale_contact_changed' });
            const tail = String(payload.phone).replace(/\D/g, '').slice(-9);
            const collision = await Shipment.findOne({ country: 'EC', $or: [
                { 'client.phone': { $regex: tail + '$' } }, { 'logistics.trackingNumber': payload.trackingNumber },
                { 'raw.manualDropiOrderId': { $in: [payload.dropiOrderId, Number(payload.dropiOrderId)] } }
            ] });
            const oldOrder = await Order.findOne({ country: 'EC', $or: [
                { 'customer.phone': { $regex: tail + '$' } }, { trackingNumber: payload.trackingNumber },
                { dropiOrderId: { $in: [payload.dropiOrderId, Number(payload.dropiOrderId)] } }
            ] });
            if (collision || oldOrder) return res.status(409).json({ success: false, error: 'existing_sale_binding_conflict' });
            const shipment = await upsertDroppiEcuadorShipment(payload);
            shipment.automation.submittedToDroppiAt = new Date(grant.remoteCreatedAt);
            shipment.raw.latestDroppiPayload = { ...shipment.raw.latestDroppiPayload, status: 'submitted',
                dropiStatus: payload.dropiRawStatus, dropiOrderId: payload.dropiOrderId,
                submittedAt: shipment.automation.submittedToDroppiAt };
            shipment.markModified('raw');
            await shipment.save();
            return res.json({ success: true, reconciled: true, orderId: shipment.orderId,
                dropiOrderId: payload.dropiOrderId, trackingNumber: payload.trackingNumber,
                newRemoteOrders: 0, newOrders: 0, metaReplay: false });
        }

        const order = await findOrderForDropiRequest(req.params.orderId);
        if (!order) return res.status(404).json({ error: 'Order not found' });
        if (order.country !== 'EC') return res.status(400).json({ error: 'Only EC orders can be authorized here' });

        const existingShipment = await Shipment.findOne({ orderId: order.orderId });
        const previouslySubmitted = alreadySubmittedResponse(order, existingShipment);
        if (previouslySubmitted) return res.json(previouslySubmitted);
        await assertCustomerHistoryForDropiV203(order);
        assertEcDropiOrderReadyV138(order);
        const shipment = await ensureShipmentForOrder(order, 'EC');
        const alreadySubmitted = alreadySubmittedResponse(order, shipment);
        if (alreadySubmitted) return res.json(alreadySubmitted);
        if (!hasValidEcuadorDropiCustomerName(order)) return dropiCustomerNameBlockedResponse(res, order, shipment);
        const explicitProductKey = detectExplicitEcuadorProductKey(order, shipment?.productName, shipment?.notes);
        const selectedOffer = giraDropiOffer(order) || findEcuadorOfferByTotal({
            productKey: explicitProductKey,
            quantity: order.package?.quantity || order.package?.id,
            total: order.total
        });
        if (!explicitProductKey || !selectedOffer) {
            return res.status(409).json({
                success: false,
                productSelectionRequired: true,
                error: 'Selecione produto e uma opcao oficial de preco antes de autorizar a Dropi.',
                message: 'Abra Produto e preco Dropi no menu do lead antes de autorizar.'
            });
        }
        const selectedProduct = getEcuadorProductInfoByKey(explicitProductKey);
        if (!dropiProductEnabled(selectedProduct)) {
            return res.status(409).json({
                success: false,
                productSelectionRequired: false,
                productTargetRequired: true,
                reason: 'dropi_product_target_not_enabled',
                error: `${selectedProduct?.name || 'Produto'} ainda nao foi validado no catalogo Dropi EC.`
            });
        }
        const productOnlyReviewStatuses = new Set([
            '',
            'pending_review',
            'wrong_product_nitrix_manual_review',
            'dropi_product_price_selection_required',
            'dropi_product_target_not_enabled',
            'awaiting_dropi_authorization',
            'dropi_submit_authorized',
            'dropi_submit_authorization_revoked'
        ]);
        const recoveringTurkesteronePreflight = canReauthorizeTurkesteroneDropi(order, shipment);
        if (shipment.review?.manualOnly && !recoveringTurkesteronePreflight && !productOnlyReviewStatuses.has(String(shipment.review.reviewStatus || ''))) {
            return res.status(409).json({
                success: false,
                manualSendRequired: true,
                reason: shipment.review.reviewReason || shipment.review.reviewStatus || 'manual_review_required',
                error: 'Este pedido possui uma revisao manual de rota/agencia que precisa ser resolvida antes da autorizacao Dropi.'
            });
        }
        const duplicateGuard = await getDropiDuplicateGuardForOrder(order, shipment);
        if (!duplicateGuard.allowed) return duplicateGuardResponse(res, duplicateGuard);
        if (!looksLikeEcuadorOrder(order, shipment)) {
            shipment.review.manualOnly = true;
            shipment.review.reviewReason = 'destination_or_phone_not_ecuador';
            shipment.review.reviewStatus = 'invalid_ec_destination_review';
            shipment.events.push({
                kind: 'dropi_submit_authorization_rejected',
                at: new Date(),
                payload: {
                    reason: 'destination_or_phone_not_ecuador',
                    requestedBy: req.user?.email || req.user?.id || ''
                }
            });
            shipment.events = shipment.events.slice(-60);
            await shipment.save();
            return res.status(400).json({
                success: false,
                error: 'Pedido bloqueado: destino/telefone nao parece Equador.',
                shipment
            });
        }

        shipment.automation.dropiSubmitAuthorizedAt = new Date();
        shipment.automation.dropiSubmitAuthorizedBy = req.user?.email || String(req.user?._id || '');
        shipment.automation.dropiSubmitAuthorizationNote = duplicateGuard.requiresManualAuthorization
            ? [req.body?.note || '', duplicateGuard.message || 'Recompra liberada manualmente'].filter(Boolean).join(' | ')
            : req.body?.note || '';
        shipment.review.manualOnly = false;
        if (recoveringTurkesteronePreflight) {
            shipment.raw.turkesteroneDropiPreflightBeforeAuthorization = shipment.raw.fulfillmentRecoveryV254;
            delete shipment.raw.fulfillmentRecoveryV254;
            shipment.markModified('raw');
            shipment.review.reviewReason = '';
            shipment.review.reviewStatus = 'dropi_submit_authorized';
            shipment.automation.browserCheckpoint = '';
            shipment.automation.browserLastError = '';
        }
        if (
            !shipment.review.reviewStatus
            || shipment.review.reviewStatus === 'pending_review'
            || shipment.review.reviewStatus === 'awaiting_dropi_authorization'
            || shipment.review.reviewStatus === 'dropi_submit_authorization_revoked'
        ) {
            shipment.review.reviewStatus = 'dropi_submit_authorized';
        }
        shipment.events.push({
            kind: 'dropi_submit_authorized',
            at: new Date(),
            payload: {
                authorizedBy: shipment.automation.dropiSubmitAuthorizedBy,
                note: shipment.automation.dropiSubmitAuthorizationNote,
                duplicateGuard
            }
        });
        shipment.events = shipment.events.slice(-60);
        await shipment.save();

        res.json({
            success: true,
            shipment,
            mappedFromOrderId: order._mappedFromAdminLead?.requestedOrderId || '',
            mappedToOrderId: order._mappedFromAdminLead ? order.orderId : ''
        });
    } catch (error) {
        console.error('Authorize Dropi EC submit error:', error);
        res.status(error.status || 500).json({ error: error.message || 'Failed to authorize Dropi EC submit', code: error.code || '' });
    }
});

router.post('/droppi/ec/orders/:orderId/revoke-submit-authorization', adminOnly, async (req, res) => {
    try {
        const shipment = await Shipment.findOne({ orderId: req.params.orderId });
        if (!shipment) return res.status(404).json({ error: 'Shipment not found' });

        shipment.automation.dropiSubmitAuthorizedAt = null;
        shipment.automation.dropiSubmitAuthorizedBy = '';
        shipment.automation.dropiSubmitAuthorizationNote = '';
        if (shipment.review.reviewStatus === 'dropi_submit_authorized') {
            shipment.review.reviewStatus = 'dropi_submit_authorization_revoked';
        }
        shipment.events.push({
            kind: 'dropi_submit_authorization_revoked',
            at: new Date(),
            payload: {
                revokedBy: req.user?.email || String(req.user?._id || ''),
                reason: req.body?.reason || ''
            }
        });
        shipment.events = shipment.events.slice(-60);
        await shipment.save();

        res.json({ success: true, shipment });
    } catch (error) {
        console.error('Revoke Dropi EC submit authorization error:', error);
        res.status(500).json({ error: error.message || 'Failed to revoke Dropi EC submit authorization' });
    }
});

router.post('/droppi/ec/dispatch/run', adminOnly, async (req, res) => {
    try {
        const {
            limit = process.env.DROPPI_EC_SUBMIT_BATCH_LIMIT || 3,
            dryRun = true
        } = req.body || {};
        const effectiveLimit = normalizeBatchLimit(limit, 3, 10);
        const candidates = await getPendingDropiEcOrders(effectiveLimit);

        if (dryRun !== false) {
            return res.json({
                success: true,
                dryRun: true,
                processed: candidates.length,
                candidates: candidates.map(({ order, shipment }) => ({
                    orderId: order.orderId,
                    phoneTail: String(order.customer?.phone || shipment.client?.phone || '').replace(/\D/g, '').slice(-4),
                    name: order.customer?.name || shipment.client?.name || '',
                    city: order.customer?.city || shipment.client?.city || '',
                    province: order.customer?.province || shipment.client?.province || '',
                    package: order.package,
                    total: order.total,
                    authorizedAt: shipment.automation?.dropiSubmitAuthorizedAt || null,
                    authorizedBy: shipment.automation?.dropiSubmitAuthorizedBy || '',
                    reviewStatus: shipment.review?.reviewStatus || ''
                }))
            });
        }

        const results = [];
        for (const { order, shipment } of candidates) {
            const result = await submitDroppiEcuadorOrder({ order, shipment });
            if (result?.duplicateBlocked) {
                results.push({
                    orderId: order.orderId,
                    ok: false,
                    duplicateBlocked: true,
                    reason: result.reason || 'dropi_duplicate_blocked',
                    duplicateOrderId: result.guard?.duplicateOrderId || '',
                    duplicateDropiOrderId: result.guard?.duplicateDropiOrderId || '',
                    duplicateTrackingNumber: result.guard?.duplicateTrackingNumber || '',
                    message: result.message || result.error || 'Pedido duplicado bloqueado'
                });
                continue;
            }
            if (result?.ok === false) {
                const updatedShipment = await Shipment.findOne({ orderId: order.orderId }) || shipment;
                if (result.paymentRequired || result.reason === 'dropi_payment_required') {
                    const paymentShipment = await markDropiPaymentRequired(updatedShipment, {
                        reason: 'dropi_payment_required',
                        error: result.error || result.reason || 'payment_required',
                        user: req.user
                    });
                    results.push({
                        orderId: order.orderId,
                        ok: false,
                        paymentRequired: true,
                        reason: result.reason || 'dropi_payment_required',
                        shipmentStatus: paymentShipment.logistics?.status || ''
                    });
                    continue;
                }
                const manualShipment = await markManualSendRequired(updatedShipment, {
                    reason: dropiManualReviewReasonForResultV157(result),
                    error: dropiManualReviewMessageV157(result),
                    user: req.user
                });
                results.push({
                    orderId: order.orderId,
                    ok: false,
                    manualSendRequired: true,
                    reason: result.reason || 'submit_failed',
                    shipmentStatus: manualShipment.logistics?.status || ''
                });
                continue;
            }
            const purchase = await ensurePurchaseAfterHumanDropiSuccessV141({
                order,
                shipment,
                dropiResult: result,
                freshDropiSubmission: true,
                sourceOrderId: order.orderId
            });
            results.push({
                orderId: order.orderId,
                ok: true,
                dropiOrderId: result?.dropiOrderId
                    || result?.result?.dropiOrderId
                    || result?.result?.verifiedDropiOrderId
                    || result?.result?.dropiResponse?.objects?.id
                    || '',
                trackingNumber: result?.trackingNumber
                    || result?.result?.trackingNumber
                    || result?.result?.verifiedTrackingNumber
                    || '',
                carrier: result?.result?.chosenCarrier || '',
                purchase,
                message: 'submitted'
            });
        }

        res.json({
            success: true,
            dryRun: false,
            processed: candidates.length,
            sent: results.filter((item) => item.ok).length,
            failed: results.filter((item) => !item.ok).length,
            results
        });
    } catch (error) {
        console.error('Droppi EC dispatch run error:', error);
        res.status(500).json({ error: error.message || 'Failed to run Dropi EC dispatch' });
    }
});

router.post('/droppi/ec/orders/:orderId/prepare-manual', adminOnly, async (req, res) => {
    try {
        const order = await findOrderForDropiRequest(req.params.orderId);
        if (!order) return res.status(404).json({ error: 'Order not found' });

        const shipment = await ensureShipmentForOrder(order, 'EC');
        if (!looksLikeEcuadorOrder(order, shipment)) return dropiDestinationBlockedResponse(res, order, shipment);

        const alreadySubmitted = alreadySubmittedResponse(order, shipment);
        if (alreadySubmitted) return res.json(alreadySubmitted);
        const duplicateGuard = await getDropiDuplicateGuardForOrder(order, shipment);
        if (!duplicateGuard.allowed) return duplicateGuardResponse(res, duplicateGuard);

        const result = await prepareDroppiEcuadorOrderForManualSubmit({ order, shipment });
        if (result?.ok === false) {
            const updatedShipment = await Shipment.findOne({ orderId: order.orderId }) || shipment;
            const manualShipment = await markManualSendRequired(updatedShipment, {
                reason: 'dropi_prepare_manual_failed',
                error: result.error || result.reason || 'prepare_manual_failed',
                user: req.user
            });
            return res.json({
                ...result,
                manualSendRequired: true,
                shipment: manualShipment,
                message: 'Nao consegui preparar a Dropi. Pedido ficou marcado para revisao/manual.'
            });
        }

        res.json(result);
    } catch (error) {
        console.error('Droppi EC prepare manual error:', error);
        try {
            const shipment = await Shipment.findOne({ orderId: req.params.orderId });
            if (shipment) {
                const manualShipment = await markManualSendRequired(shipment, {
                    reason: 'dropi_prepare_manual_error',
                    error: error.message || 'Failed to prepare Droppi order',
                    user: req.user
                });
                return res.json({
                    ok: false,
                    reason: 'dropi_prepare_manual_error',
                    error: error.message || 'Failed to prepare Droppi order',
                    manualSendRequired: true,
                    shipment: manualShipment,
                    message: 'Nao consegui preparar a Dropi. Pedido ficou marcado para revisao/manual.'
                });
            }
        } catch (markError) {
            console.error('Mark manual prepare required EC error:', markError);
        }
        res.status(500).json({ error: error.message || 'Failed to prepare Droppi order' });
    }
});

router.post('/manual-guide', adminOnly, async (req, res) => {
    try {
        const {
            orderId = '',
            name = '',
            phone = '',
            country = 'EC',
            city = '',
            province = '',
            address = '',
            reference = '',
            quantity = 1,
            total = 0,
            trackingNumber = '',
            status = 'GUIA_GENERADA',
            agencyPickup = false,
            notifyNow = true,
            forceNotify = true,
            pickupReadyVerified = false,
            note = ''
        } = req.body || {};

        const effectiveCountry = String(country || 'EC').toUpperCase();
        if (effectiveCountry !== 'EC') {
            return res.status(400).json({
                error: 'manual_guide_ec_only',
                message: 'Guia manual por enquanto esta liberada somente para Equador.'
            });
        }

        const manualGuideProductSelection = validateExplicitEcuadorProductSelection({
            productKey: req.body?.productKey,
            identifiers: [req.body?.productName, req.body?.product]
        });
        if (!manualGuideProductSelection.ok) {
            return res.status(400).json({
                success: false,
                error: 'manual_guide_explicit_ec_product_required',
                reason: manualGuideProductSelection.reason,
                message: 'Selecione um produto EC valido e sem conflito antes de criar ou avisar a guia.'
            });
        }
        const manualGuideProduct = manualGuideProductSelection.product;
        if (!dropiProductEnabled(manualGuideProduct)) {
            return res.status(409).json({
                success: false,
                error: 'manual_guide_ec_product_not_configured',
                reason: 'dropi_product_target_not_enabled',
                message: `${manualGuideProduct.name} ainda nao esta configurado no catalogo Dropi EC.`
            });
        }

        let cleanPhone = normalizeManualPhone(phone, effectiveCountry);
        const cleanTracking = String(trackingNumber || '').replace(/\s+/g, '').trim();
        if (!cleanTracking) {
            return res.status(400).json({
                error: 'missing_tracking',
                message: 'Informe a guia/rastreio para enviar manualmente.'
            });
        }

        const normalizedStatus = normalizeManualShipmentStatus(status);
        const manualPickupReadyVerified = normalizeManualBoolean(pickupReadyVerified);
        if (normalizedStatus === 'READY_FOR_PICKUP' && !manualPickupReadyVerified) {
            return res.status(409).json({
                success: false,
                error: 'pickup_ready_verification_required',
                message: 'PEDIDO AINDA NÃO ESTÁ LIBERADO PARA RETIRADA'
            });
        }
        const manualAgencyPickup = normalizeManualBoolean(agencyPickup)
            || normalizedStatus === 'READY_FOR_PICKUP'
            || /servientrega|agencia|retiro|concesion/i.test(String(address || ''));
        const qty = Math.max(1, Number.parseInt(String(quantity || '1'), 10) || 1);
        const amount = Number.parseFloat(String(total || '0')) || 0;
        const operatorNote = String(note || '').trim() || 'Guia manual criada pelo painel WhatsApp.';
        const trackingDuplicateGuard = await getOrderDuplicateGuard({
            phone: cleanPhone,
            country: effectiveCountry,
            currentOrderId: String(orderId || '').trim(),
            trackingNumber: cleanTracking
        });
        if (!trackingDuplicateGuard.allowed) {
            return duplicateGuardResponse(res, trackingDuplicateGuard);
        }

        let order = orderId ? await Order.findOne({ orderId: String(orderId).trim() }) : null;
        if (!order) {
            order = await Order.findOne({
                country: 'EC',
                trackingNumber: cleanTracking
            }).sort({ updatedAt: -1 });
        }
        if (!order) {
            const existingShipment = await Shipment.findOne({
                country: 'EC',
                'logistics.trackingNumber': cleanTracking
            }).sort({ updatedAt: -1 });
            if (existingShipment?.orderId) {
                order = await Order.findOne({ orderId: existingShipment.orderId });
            }
        }
        if (!order) {
            order = await findRecentOrderByPhone({ phone: cleanPhone, country: 'EC' });
        }

        const orderPhone = normalizeManualPhone(order?.customer?.phone || '', 'EC');
        if (orderPhone && !validateEcuadorDropiPhone(cleanPhone).ok) {
            cleanPhone = orderPhone;
        }

        const phoneValidation = validateEcuadorDropiPhone(cleanPhone);
        if (!phoneValidation.ok) {
            return res.status(400).json({
                error: phoneValidation.reason || 'invalid_ecuador_phone',
                message: 'Informe um WhatsApp celular valido do Equador, ou os 4 ultimos digitos de um cliente ativo.',
                phoneValidation
            });
        }

        if (!order) {
            order = new Order({
                country: 'EC',
                customer: {
                    name: String(name || '').trim() || `Cliente ${cleanPhone.slice(-4)}`,
                    phone: cleanPhone,
                    address: String(address || '').trim(),
                    reference: String(reference || '').trim(),
                    city: String(city || '').trim(),
                    province: String(province || '').trim()
                },
                package: {
                    id: qty,
                    label: ecuadorPackageLabel(manualGuideProduct, qty),
                    quantity: qty
                },
                total: amount,
                currency: 'USD',
                status: normalizedStatus === 'ENTREGADO'
                    ? 'delivered'
                    : normalizedStatus === 'DEVUELTO'
                        ? 'returned'
                        : 'shipped',
                source: 'manual',
                notes: operatorNote,
                tracking: ecuadorProductMetadata(manualGuideProduct),
                trackingNumber: cleanTracking,
                shippingStatus: normalizedStatus
            });
            await order.save();
        } else {
            order.customer = {
                ...(order.customer || {}),
                name: String(name || '').trim() || order.customer?.name || '',
                phone: cleanPhone || order.customer?.phone || '',
                address: String(address || '').trim() || order.customer?.address || '',
                reference: String(reference || '').trim() || order.customer?.reference || '',
                city: String(city || '').trim() || order.customer?.city || '',
                province: String(province || '').trim() || order.customer?.province || ''
            };
            order.package = {
                ...(order.package || {}),
                id: order.package?.id || qty,
                label: order.package?.label || ecuadorPackageLabel(manualGuideProduct, qty),
                quantity: order.package?.quantity || qty
            };
            order.tracking = {
                ...(order.tracking?.toObject?.() || order.tracking || {}),
                ...ecuadorProductMetadata(manualGuideProduct)
            };
            if (amount) order.total = amount;
            order.trackingNumber = cleanTracking;
            order.shippingStatus = normalizedStatus;
            order.status = normalizedStatus === 'ENTREGADO'
                ? 'delivered'
                : normalizedStatus === 'DEVUELTO'
                    ? 'returned'
                    : 'shipped';
            order.notes = [order.notes || '', operatorNote].filter(Boolean).join('\n').trim();
            await order.save();
        }

        let shipment = await upsertDroppiEcuadorShipment({
            orderId: order.orderId,
            productName: manualGuideProduct.name,
            clientName: String(name || '').trim() || order.customer?.name || '',
            phone: cleanPhone,
            address: String(address || '').trim() || order.customer?.address || '',
            city: String(city || '').trim() || order.customer?.city || '',
            province: String(province || '').trim() || order.customer?.province || '',
            reference: String(reference || '').trim() || order.customer?.reference || '',
            quantity: qty,
            status: normalizedStatus,
            trackingNumber: cleanTracking,
            distributionCompany: 'SERVIENTREGA',
            chosenCarrier: 'SERVIENTREGA',
            preferredCarrier: 'SERVIENTREGA',
            agencyPickup: manualAgencyPickup,
            notes: operatorNote,
            reviewStatus: 'manual_guide_registered',
            reviewReason: 'manual_guide_missing_from_panel',
            detail: operatorNote
        });

        shipment.events.push({
            kind: 'manual_guide_registered_from_whatsapp_panel',
            at: new Date(),
            payload: {
                trackingNumber: cleanTracking,
                status: normalizedStatus,
                notifyNow: notifyNow !== false,
                forceNotify: forceNotify !== false,
                requestedBy: req.user?.email || req.user?.name || ''
            }
        });
        shipment.events = shipment.events.slice(-60);
        shipment.logistics.pickupReadyVerified = normalizedStatus === 'READY_FOR_PICKUP' && manualPickupReadyVerified;
        shipment.logistics.pickupReadyVerifiedAt = shipment.logistics.pickupReadyVerified ? new Date() : null;
        shipment.logistics.pickupReadyVerifiedSource = shipment.logistics.pickupReadyVerified
            ? `manual_panel:${req.user?.email || req.user?.name || 'operator'}`
            : '';
        if (forceNotify !== false) {
            shipment.automation.guiaNotifiedAt = null;
            shipment.automation.readyForPickupNotifiedAt = null;
            shipment.automation.lastReminderAt = null;
            shipment.automation.lastReminderKind = '';
        }
        await shipment.save();

        let notifyResult = null;
        if (notifyNow !== false) {
            if (normalizedStatus === 'READY_FOR_PICKUP') {
                notifyResult = {
                    success: await notifyReadyForPickup(shipment, { force: forceNotify !== false }),
                    kind: 'ready_for_pickup'
                };
            } else {
                notifyResult = await notifyShipmentGuideGenerated(shipment, { force: forceNotify !== false });
            }
            shipment = await Shipment.findOne({ orderId: order.orderId }) || shipment;
        }

        syncOrderToOnlineAdminPanel(order, {
            status: order.status,
            action: 'manual_guide_created_from_whatsapp_panel'
        });

        res.json({
            success: true,
            order,
            shipment,
            notifyResult,
            message: notifyNow !== false
                ? 'Guia manual criada e aviso enviado/processado.'
                : 'Guia manual criada.'
        });
    } catch (error) {
        console.error('Manual guide error:', error);
        res.status(500).json({ error: error.message || 'Failed to create manual guide' });
    }
});

router.post('/pickup-proof/sweep', adminOnly, async (req, res) => {
    try {
        const limit = Math.max(1, Math.min(Number.parseInt(String(req.body?.limit || '50'), 10) || 50, 200));
        const dryRun = req.body?.dryRun !== false;
        const result = await processPickupProofSweep({ limit, dryRun });
        res.json({ success: true, ...result });
    } catch (error) {
        console.error('Pickup proof sweep error:', error);
        res.status(500).json({ error: 'Failed to sweep pickup proofs' });
    }
});

router.post('/:orderId/panel-sync', adminOnly, async (req, res) => {
    try {
        const shipment = await Shipment.findOne({ orderId: req.params.orderId });
        if (!shipment) return res.status(404).json({ error: 'Shipment not found' });
        if (shipment.country !== 'EC') {
            return res.status(400).json({ error: 'Only EC shipments are supported here' });
        }
        const result = await syncDroppiEcuadorFromPanel({ shipment });
        res.json(result);
    } catch (error) {
        console.error('Droppi panel sync error:', error);
        res.status(500).json({ error: error.message || 'Failed to sync panel' });
    }
});

router.post('/:orderId/notify-guide', adminOnly, async (req, res) => {
    try {
        const shipment = await Shipment.findOne({ orderId: req.params.orderId });
        if (!shipment) return res.status(404).json({ error: 'Shipment not found' });
        const result = await notifyShipmentGuideGenerated(shipment, { force: req.body?.force === true });
        res.json(result);
    } catch (error) {
        console.error('Notify guide error:', error);
        res.status(500).json({ error: 'Failed to notify guide' });
    }
});

router.post('/:orderId/notify-pickup', adminOnly, async (req, res) => {
    try {
        const shipment = await Shipment.findOne({ orderId: req.params.orderId });
        if (!shipment) return res.status(404).json({ error: 'Shipment not found' });
        const policy = logisticsCommunicationPolicy(shipment);
        if (!policy.allowPickupLanguage) {
            return res.status(409).json({
                success: false,
                error: 'pickup_ready_verification_required',
                message: 'PEDIDO AINDA NÃO ESTÁ LIBERADO PARA RETIRADA',
                shipment: publicLogisticsStateV29(shipment)
            });
        }
        const success = await notifyReadyForPickup(shipment, { force: req.body?.force === true });
        res.json({ success });
    } catch (error) {
        console.error('Notify pickup error:', error);
        res.status(500).json({ error: 'Failed to notify pickup' });
    }
});

router.post('/:orderId/notify-returned', adminOnly, async (req, res) => {
    try {
        const shipment = await Shipment.findOne({ orderId: req.params.orderId });
        if (!shipment) return res.status(404).json({ error: 'Shipment not found' });
        const success = await notifyShipmentReturned(shipment);
        res.json({ success });
    } catch (error) {
        console.error('Notify returned error:', error);
        res.status(500).json({ error: 'Failed to notify returned' });
    }
});

router.post('/:orderId/request-pickup-proof', adminOnly, async (req, res) => {
    try {
        const shipment = await Shipment.findOne({ orderId: req.params.orderId });
        if (!shipment) return res.status(404).json({ error: 'Shipment not found' });
        const success = await notifyPickupProofRequest(shipment);
        res.json({ success });
    } catch (error) {
        console.error('Request pickup proof error:', error);
        res.status(500).json({ error: 'Failed to request pickup proof' });
    }
});

router.post('/:orderId/confirm-pickup', adminOnly, async (req, res) => {
    try {
        const shipment = await Shipment.findOne({ orderId: req.params.orderId });
        if (!shipment) return res.status(404).json({ error: 'Shipment not found' });

        const {
            productPhotoUrl = '',
            agencyReceiptPhotoUrl = '',
            pickedUpAt = new Date().toISOString()
        } = req.body || {};

        const pickedAt = new Date(pickedUpAt);
        shipment.proof.productPhotoUrl = productPhotoUrl;
        shipment.proof.agencyReceiptPhotoUrl = agencyReceiptPhotoUrl;
        shipment.proof.pickupProofReceivedAt = new Date();
        shipment.events.push({
            kind: 'pickup_proof_recorded_awaiting_servientrega_delivered',
            at: new Date(),
            payload: {
                productPhotoUrl,
                agencyReceiptPhotoUrl,
                pickedUpAt: pickedAt,
                completionDeferred: true,
                completionGate: 'servientrega_canonical_delivered'
            }
        });
        shipment.events = shipment.events.slice(-60);
        await shipment.save();

        res.json({
            success: true,
            thankYouSent: false,
            bonusSent: false,
            usageSent: false,
            completionDeferred: true,
            completionGate: 'servientrega_canonical_delivered',
            shipment
        });
    } catch (error) {
        console.error('Confirm pickup error:', error);
        res.status(500).json({ error: 'Failed to confirm pickup' });
    }
});

router.post('/:orderId/notify-bonus', adminOnly, async (req, res) => {
    try {
        const shipment = await Shipment.findOne({ orderId: req.params.orderId });
        if (!shipment) return res.status(404).json({ error: 'Shipment not found' });
        const bonusSent = await notifyPickupBonus(shipment);
        const refreshed = await Shipment.findById(shipment._id);
        const usageSent = refreshed ? await notifyProductUsage(refreshed) : false;
        res.json({ success: Boolean(bonusSent || usageSent), bonusSent, usageSent });
    } catch (error) {
        console.error('Notify bonus error:', error);
        res.status(500).json({ error: 'Failed to notify bonus' });
    }
});

router.post('/:orderId/manual-review', adminOnly, async (req, res) => {
    try {
        const shipment = await Shipment.findOne({ orderId: req.params.orderId });
        if (!shipment) return res.status(404).json({ error: 'Shipment not found' });

        const {
            manualOnly = true,
            reviewReason = '',
            reviewStatus = 'pending_review',
            refusalReason = ''
        } = req.body || {};

        shipment.review.manualOnly = Boolean(manualOnly);
        shipment.review.reviewReason = reviewReason || shipment.review.reviewReason;
        shipment.review.reviewStatus = reviewStatus || shipment.review.reviewStatus;
        if (refusalReason) shipment.outcomes.refusalReason = refusalReason;
        shipment.events.push({
            kind: 'manual_review_updated',
            at: new Date(),
            payload: {
                manualOnly: shipment.review.manualOnly,
                reviewReason: shipment.review.reviewReason,
                reviewStatus: shipment.review.reviewStatus,
                refusalReason: shipment.outcomes.refusalReason
            }
        });
        shipment.events = shipment.events.slice(-60);
        await shipment.save();

        res.json({ success: true, shipment });
    } catch (error) {
        console.error('Manual review error:', error);
        res.status(500).json({ error: 'Failed to update manual review' });
    }
});

router.post('/:orderId/manual-send-required', adminOnly, async (req, res) => {
    try {
        const order = await Order.findOne({ orderId: req.params.orderId });
        const shipment = order
            ? await ensureShipmentForOrder(order, 'EC')
            : await Shipment.findOne({ orderId: req.params.orderId });
        if (!shipment) return res.status(404).json({ error: 'Shipment not found' });

        const updated = await markManualSendRequired(shipment, {
            reason: req.body?.reason || 'manual_send_requested',
            error: req.body?.error || '',
            user: req.user
        });
        res.json({ success: true, shipment: updated });
    } catch (error) {
        console.error('Manual send required error:', error);
        res.status(500).json({ error: 'Failed to request manual send' });
    }
});

router.post('/:orderId/requeue-dropi-submit', adminOnly, async (req, res) => {
    try {
        const order = await Order.findOne({ orderId: req.params.orderId });
        const shipment = order
            ? await ensureShipmentForOrder(order, 'EC')
            : await Shipment.findOne({ orderId: req.params.orderId });
        if (!shipment) return res.status(404).json({ error: 'Shipment not found' });
        if (shipment.country !== 'EC') return res.status(400).json({ error: 'Only EC shipments are supported here' });
        if (!looksLikeEcuadorOrder(order, shipment)) return dropiDestinationBlockedResponse(res, order, shipment);

        const alreadySubmitted = alreadySubmittedResponse(order, shipment);
        if (alreadySubmitted) return res.status(409).json({
            ...alreadySubmitted,
            error: alreadySubmitted.message
        });
        if (shipment.logistics?.trackingNumber) {
            return res.status(409).json({
                success: false,
                error: 'Pedido ja tem guia. Nao pode voltar para envio Dropi.',
                shipment
            });
        }

        shipment.review.manualOnly = false;
        shipment.review.reviewReason = '';
        shipment.review.reviewStatus = 'dropi_submit_authorized';
        shipment.automation.browserCheckpoint = '';
        shipment.automation.browserLastError = '';
        shipment.automation.dropiSubmitAuthorizedAt = new Date();
        shipment.automation.dropiSubmitAuthorizedBy = req.user?.email || String(req.user?._id || '');
        shipment.automation.dropiSubmitAuthorizationNote = req.body?.note || 'Recolocado no painel para Enviar para Dropi.';
        shipment.events.push({
            kind: 'dropi_requeued_to_normal_send',
            at: new Date(),
            payload: {
                reason: req.body?.reason || 'operator_requeue',
                targetStage: 'send_to_dropi',
                requestedBy: req.user?.email || req.user?.name || ''
            }
        });
        shipment.events = shipment.events.slice(-60);
        await shipment.save();

        res.json({
            success: true,
            shipment,
            message: 'Pedido voltou para a etapa 2 Enviar para Dropi.'
        });
    } catch (error) {
        console.error('Requeue Dropi submit error:', error);
        res.status(500).json({ error: error.message || 'Failed to requeue Dropi submit' });
    }
});

router.post('/:orderId/mark-manual-sent', adminOnly, async (req, res) => {
    try {
        const order = await Order.findOne({ orderId: req.params.orderId });
        const shipment = order
            ? await ensureShipmentForOrder(order, 'EC')
            : await Shipment.findOne({ orderId: req.params.orderId });
        if (!shipment) return res.status(404).json({ error: 'Shipment not found' });
        if (!looksLikeEcuadorOrder(order, shipment)) return dropiDestinationBlockedResponse(res, order, shipment);
        if (!isAuthorizedForDropiSubmit(shipment)) {
            return res.status(409).json({
                success: false,
                authorizationRequired: true,
                shipment,
                error: 'Pedido precisa ser autorizado antes de marcar envio manual.',
                message: 'Todo pedido precisa de autorizacao antes de qualquer envio, inclusive envio manual.'
            });
        }

        const updated = await markManualSent(shipment, {
            note: req.body?.note || '',
            user: req.user
        });
        res.json({ success: true, shipment: updated });
    } catch (error) {
        console.error('Mark manual sent error:', error);
        res.status(500).json({ error: 'Failed to mark manual sent' });
    }
});

router.post('/:orderId/delete-fake', adminOnly, async (req, res) => {
    try {
        const { reason = 'fake_order_deleted' } = req.body || {};
        const order = await Order.findOne({ orderId: req.params.orderId });
        const shipment = await Shipment.findOne({ orderId: req.params.orderId });
        if (!order && !shipment) return res.status(404).json({ error: 'Order not found' });

        const hasDropiId = Boolean(order?.dropiOrderId || shipment?.raw?.droppiOrder?.id || shipment?.raw?.droppiOrder?.order_id);
        const wasSubmitted = Boolean(shipment?.automation?.submittedToDroppiAt);
        const hasTracking = Boolean(shipment?.logistics?.trackingNumber || order?.trackingNumber);
        if (hasDropiId || wasSubmitted || hasTracking) {
            return res.status(409).json({
                success: false,
                error: 'Pedido ja tem envio/guia Dropi. Cancele manualmente na Dropi antes de remover daqui.',
                hasDropiId,
                wasSubmitted,
                hasTracking
            });
        }

        const adminCancelResult = markAdminLeadCancelled({
            orderId: req.params.orderId,
            user: req.user,
            reason
        });

        if (shipment) {
            shipment.events.push({
                kind: 'fake_order_deleted',
                at: new Date(),
                payload: {
                    reason,
                    deletedBy: req.user?.email || req.user?.name || '',
                    adminCancelResult
                }
            });
            shipment.events = shipment.events.slice(-60);
            await shipment.save();
        }

        if (shipment) {
            shipment.review = {
                ...(shipment.review || {}),
                reviewStatus: 'fake_order_deleted',
                reviewReason: reason,
                manualOnly: true
            };
            shipment.notes = appendAuditNote(
                shipment.notes,
                `Pedido fake arquivado sem apagar historico. Usuario: ${req.user?.email || req.user?.name || 'admin'}.`
            );
            await shipment.save();
        }

        if (order) {
            const previousStatus = order.status;
            order.status = 'cancelled';
            order.notes = appendAuditNote(
                order.notes,
                `Pedido fake arquivado sem apagar historico. Status anterior: ${previousStatus || 'sem_status'}. Usuario: ${req.user?.email || req.user?.name || 'admin'}.`
            );
            await order.save();
        }

        res.json({
            success: true,
            deleted: false,
            archived: true,
            orderId: req.params.orderId,
            adminCancelResult
        });
    } catch (error) {
        console.error('Delete fake order error:', error);
        res.status(500).json({ error: error.message || 'Failed to delete fake order' });
    }
});

router.post('/:orderId/notify-refill', adminOnly, async (req, res) => {
    try {
        const shipment = await Shipment.findOne({ orderId: req.params.orderId });
        if (!shipment) return res.status(404).json({ error: 'Shipment not found' });
        const success = await notifyTreatmentRefillReminder(shipment);
        res.json({ success });
    } catch (error) {
        console.error('Notify refill error:', error);
        res.status(500).json({ error: 'Failed to notify refill' });
    }
});

export default router;
