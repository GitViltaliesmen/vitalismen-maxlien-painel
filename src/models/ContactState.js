import { installVitPowerContactHooksV237 } from '../services/vitPowerMeasurementV213Application.js';
import mongoose from 'mongoose';

const EC_PRODUCT_KEYS = ['vit_power_ec', 'nitrix_ec', 'tex_ultra_ec', 'turkesterone_ec'];

const customerDataResolutionSchema = new mongoose.Schema({
    version: { type: Number, default: 28 },
    country: { type: String, enum: ['', 'EC'], default: '' },
    fields: { type: mongoose.Schema.Types.Mixed, default: {} },
    conflicts: { type: [mongoose.Schema.Types.Mixed], default: [] },
    qualityScore: { type: Number, min: 0, max: 100, default: 0 },
    orderDataReady: { type: Boolean, default: false, index: true },
    blockedReasons: { type: [String], default: [] },
    nextRequiredField: { type: String, default: '' },
    evaluatedAt: Date,
    externalGeoAdapter: { type: mongoose.Schema.Types.Mixed, default: {} }
}, { _id: false, strict: false });

const conversationBucketHistorySchema = new mongoose.Schema({
    from: { type: String, enum: ['', 'attendance', 'engagement', 'orders', 'review'], default: '' },
    to: { type: String, enum: ['attendance', 'engagement', 'orders', 'review'], required: true },
    source: { type: String, default: '' },
    reason: { type: String, default: '' },
    score: { type: Number, min: 0, max: 100, default: 0 },
    by: { type: String, default: '' },
    at: { type: Date, default: Date.now }
}, { _id: false });

const engagementReplyHistorySchema = new mongoose.Schema({
    inboundMessageId: { type: String, default: '' },
    templateKey: { type: String, default: '' },
    providerMessageId: { type: String, default: '' },
    status: { type: String, enum: ['sent', 'failed', 'skipped'], default: 'skipped' },
    reason: { type: String, default: '' },
    at: { type: Date, default: Date.now }
}, { _id: false });

const vitPowerB01StepSchema = new mongoose.Schema({
    kind: String, label: String, asset: String, text: String,
    status: { type: String, enum: ['pending', 'attempted', 'accepted'] },
    attemptedAt: Date, acceptedAt: Date, providerMessageId: String, ledgerKey: String
}, { _id: false });
const vitPowerB01Schema = new mongoose.Schema({
    version: String, status: { type: String, enum: ['pending', 'sending', 'interrupted', 'ambiguous', 'review', 'done'] },
    origin: String, phone: String, chatId: String, sessionId: String, inboundId: String,
    qaPermitId: { type: String, default: undefined, maxlength: 41, match: /^ecqa-v78-[a-f0-9]{32}$/,
        validate: { validator(value) { return value == null || this.phone === '5515998038637'; }, message: 'b01_qa_permit_requires_exact_test_phone' } },
    startedAt: Date, nextAt: Date, cursor: Number, manualStamp: String, customerName: String,
    lockToken: String, lockedUntil: Date, reason: String, steps: [vitPowerB01StepSchema]
}, { _id: false });

const vitPowerBurstV228Schema = new mongoose.Schema({
    version: String, status: String, phone: String, chatId: String, sessionId: String,
    generation: Number, lockedGeneration: Number, pendingIds: [String], seenIds: [String], lockedIds: [String],
    dueAt: Date, lastInboundAt: Date, createdAt: Date, claimedAt: Date, lockToken: String,
    lockedUntil: Date, sentAt: Date, providerMessageId: String, reason: String,
    history: [{ ids: [String], sentAt: Date, providerMessageId: String, _id: false }]
}, { _id: false });

const turkesteroneHybridGreetingSchema = new mongoose.Schema({
    attemptedAt: Date,
    acceptedAt: Date,
    messageId: String,
    reference: String,
    providerMessageId: String,
    status: { type: String, enum: ['reserved', 'history_match', 'accepted', 'unconfirmed', 'interrupted'] },
    completedAt: Date,
    steps: {
        type: Map,
        of: new mongoose.Schema({
            attemptedAt: Date, acceptedAt: Date, providerMessageId: String,
            status: { type: String, enum: ['reserved', 'accepted', 'unconfirmed'] }
        }, { _id: false }),
        default: undefined
    }
}, { _id: false });

const contactStateSchema = new mongoose.Schema({
    vitPowerB01: { type: vitPowerB01Schema, default: undefined },
    vitPowerBurstV228: { type: vitPowerBurstV228Schema, default: undefined },
    turkesteroneHybridGreeting: { type: turkesteroneHybridGreetingSchema, default: undefined },
    chatId: {
        type: String,
        required: true,
        unique: true,
        index: true
    },
    phoneDigits: {
        type: String,
        index: true,
        default: ''
    },
    countryCode: {
        type: String,
        default: 'EC'
    },
    assignedAgent: {
        type: String,
        default: null
    },
    productHistory: {
        type: [{
            productKey: { type: String, default: '' },
            reason: String,
            at: Date
        }],
        default: []
    },
    // Legado V47 e anteriores. Mantido somente para leitura/migracao; novas
    // decisoes de produto sao registradas em `productHistory`.
    agentHistory: {
        type: [{
            agent: String,
            reason: String,
            at: Date
        }],
        default: []
    },
    tags: {
        type: [String],
        default: []
    },
    human: {
        mode: {
            type: String,
            enum: ['auto', 'manual'],
            default: 'auto',
            index: true
        },
        assignedTo: {
            type: String,
            default: '',
            index: true
        },
        assignedName: {
            type: String,
            default: ''
        },
        assignedAt: Date,
        pausedUntil: Date,
        lastManualAt: Date,
        lastManualBy: {
            type: String,
            default: ''
        },
        note: {
            type: String,
            default: ''
        }
    },
    conversationBucket: {
        value: {
            type: String,
            enum: ['attendance', 'engagement', 'orders', 'review'],
            default: 'attendance',
            index: true
        },
        previousValue: {
            type: String,
            enum: ['', 'attendance', 'engagement', 'orders', 'review'],
            default: ''
        },
        source: { type: String, default: 'default' },
        confidence: {
            type: String,
            enum: ['low', 'medium', 'high'],
            default: 'low'
        },
        score: { type: Number, min: 0, max: 100, default: 0 },
        reasons: { type: [String], default: [] },
        classifiedAt: Date,
        manualSelectedAt: Date,
        manualSelectedBy: { type: String, default: '' },
        commercialInterruptedAt: Date,
        riskDetectedAt: Date,
        history: { type: [conversationBucketHistorySchema], default: [] }
    },
    engagementAutomation: {
        approvedAt: Date,
        approvedBy: { type: String, default: '' },
        approvalSource: { type: String, default: '' },
        blockedAt: Date,
        blockedReason: { type: String, default: '' },
        lastEvaluatedAt: Date,
        lastDecision: { type: String, default: '' },
        lastInboundMessageId: { type: String, default: '' },
        replyLockUntil: Date,
        replyLockedAt: Date,
        replyLockedForMessageId: { type: String, default: '' },
        lastReplyAt: Date,
        lastReplyTemplateKey: { type: String, default: '' },
        lastReplyProviderMessageId: { type: String, default: '' },
        lastFailureAt: Date,
        lastFailure: { type: String, default: '' },
        dailyKey: { type: String, default: '' },
        dailyReplyCount: { type: Number, default: 0 },
        passiveInboundCount: { type: Number, min: 0, default: 0 },
        passiveReplyTarget: { type: Number, enum: [2, 3], default: 2 },
        passiveReplyCycle: { type: Number, min: 0, default: 0 },
        passiveLastCountedMessageId: { type: String, default: '' },
        localDecisionCount: { type: Number, default: 0 },
        modelCallCount: { type: Number, default: 0 },
        estimatedCostUsd: { type: Number, default: 0 },
        replyHistory: { type: [engagementReplyHistorySchema], default: [] }
    },
    firstInboundText: {
        type: String,
        default: ''
    },
    firstInboundAt: Date,
    lastInboundText: {
        type: String,
        default: ''
    },
    lastInboundAt: Date,
    lastOutboundAt: Date,
    buyLaterReminder: {
        active: {
            type: Boolean,
            default: false,
            index: true
        },
        desiredOrderDate: {
            type: String,
            default: ''
        },
        productKey: {
            type: String,
            enum: ['', ...EC_PRODUCT_KEYS],
            default: ''
        },
        productName: {
            type: String,
            default: ''
        },
        customerName: {
            type: String,
            default: ''
        },
        scheduledAt: Date,
        windowStartAt: {
            type: Date,
            index: true
        },
        windowEndAt: Date,
        lockUntil: Date,
        lockedAt: Date,
        sentAt: Date,
        failedAt: Date,
        providerMessageId: {
            type: String,
            default: ''
        },
        attemptCount: {
            type: Number,
            default: 0
        },
        lastAttemptAt: Date,
        lastError: {
            type: String,
            default: ''
        },
        awaitingReply: {
            type: Boolean,
            default: false
        },
        cancelledAt: Date
    },
    customerDataResolution: {
        type: customerDataResolutionSchema,
        default: () => ({})
    },
    metadata: {
        type: mongoose.Schema.Types.Mixed,
        default: {}
    }
}, {
    timestamps: true
});

contactStateSchema.index({ assignedAgent: 1, countryCode: 1 });
contactStateSchema.index({ countryCode: 1, phoneDigits: 1, updatedAt: -1 });
contactStateSchema.index({ countryCode: 1, 'metadata.customerDraft.phone': 1 });
contactStateSchema.index({ countryCode: 1, 'metadata.customerDraft.name': 1 });
contactStateSchema.index({ countryCode: 1, 'metadata.profileName': 1 });
contactStateSchema.index({ countryCode: 1, 'metadata.customerDraft.orderId': 1 });
contactStateSchema.index({ 'human.mode': 1, 'human.assignedTo': 1 });
contactStateSchema.index({ 'conversationBucket.value': 1, 'conversationBucket.classifiedAt': -1 });
contactStateSchema.index({ 'customerDataResolution.orderDataReady': 1, updatedAt: -1 });
contactStateSchema.index({
    'buyLaterReminder.active': 1,
    'buyLaterReminder.sentAt': 1,
    'buyLaterReminder.windowStartAt': 1,
    'buyLaterReminder.windowEndAt': 1
});

installVitPowerContactHooksV237(contactStateSchema);

const ContactState = mongoose.model('ContactState', contactStateSchema);

export default ContactState;
