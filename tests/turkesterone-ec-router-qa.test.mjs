import assert from 'node:assert/strict';
import test from 'node:test';
import ContactState from '../src/models/ContactState.js';
import Message from '../src/models/Message.js';
import Order from '../src/models/Order.js';
import { buildTurkesteroneEntryMessage } from '../public/turkesterona-ec/lead-entry.js';
import { operatorNoAutoResendForTarget } from '../src/services/operatorNoAutoResendService.js';
import { ecRuntimeContextStore } from '../src/services/postSaleLinkedV270Context.js';
import { buildTurkesteroneGreeting, turkesteroneLeadFieldsV276 } from '../src/services/turkesteroneEcuadorContractV276.js';

const query = (value) => ({
    sort() { return this; },
    limit() { return this; },
    select() { return this; },
    lean: async () => value,
    then: (resolve, reject) => Promise.resolve(value).then(resolve, reject)
});

test('roteador preserva os dados da Turkesterona após limpar a memória inicial do QA 8637', async (t) => {
    const phone = '5515998038637';
    const chatId = `${phone}@s.whatsapp.net`;
    const reference = 'TKEC-00000000-0000-4000-8000-000000000001';
    const name = 'QA Turkesterona';
    const city = 'Quito';
    const province = 'Pichincha';
    const body = buildTurkesteroneEntryMessage({ name, city, province, reference });
    const state = {
        _id: 'qa-8637',
        chatId,
        phoneDigits: phone,
        countryCode: 'EC',
        human: { mode: 'manual', lastManualBy: 'operador' },
        metadata: {
            testOnly: true,
            fullFunnelTestEnabled: false,
            productKey: 'tex_ultra_ec',
            productRouteLock: {
                active: true,
                productKey: 'tex_ultra_ec',
                source: 'panel_customer_product_selection'
            }
        },
        tags: [],
        async save() { return this; },
        markModified() {}
    };
    const inbound = [];
    const dispatched = [];
    let linkedContext;
    let permittedRecipient = chatId;

    t.mock.method(ContactState, 'findOne', () => query(state));
    t.mock.method(ContactState, 'find', () => query([state]));
    t.mock.method(ContactState, 'updateOne', async () => ({ modifiedCount: 1 }));
    t.mock.method(Message, 'findOne', () => query(null));
    t.mock.method(Message, 'updateOne', async (_, update) => {
        inbound.push(update.$setOnInsert);
        return { modifiedCount: 1 };
    });
    t.mock.method(Order, 'findOne', () => query(null));
    t.mock.module('../src/services/texUltraMeasurementV243Service.js', {
        namedExports: {
            observeTexMeasurementV243: async () => null,
            texMeasurementReferenceV243: () => null
        }
    });
    t.mock.module('../src/services/texUltraLinkedRuntimeV242Service.js', {
        namedExports: { handleTexLinkConfirmationV242: async () => ({ handled: false }) }
    });
    t.mock.module('../src/services/vitPowerBurstRuntimeV228Service.js', {
        namedExports: { handleVitPowerBurstInboundV228: async () => ({ handled: false }) }
    });
    t.mock.module('../src/services/ecBotCoreRuntimeIntegrationV78Service.js', {
        namedExports: { currentEcBotCoreRuntimeContextV78: () => linkedContext }
    });
    t.mock.module('../src/services/gira21x/cohort.mjs', { namedExports: { routeGiraInbound: async () => null } });
    t.mock.module('../src/services/adminPanelStatusService.js', {
        namedExports: { syncContactDraftToOnlineAdminPanel: () => ({ ok: true }) }
    });
    t.mock.module('../src/services/canaryIsolationV75Service.js', {
        namedExports: { evaluateCanaryV75Recipient: (recipient) => ({ allowed: recipient === permittedRecipient }) }
    });
    t.mock.module('../src/services/agents/vitPowerAgent.js', {
        namedExports: {
            vitPowerAgent: {
                async handleIncomingMessage(payload) {
                    dispatched.push({ payload, draft: state.metadata.customerDraft });
                }
            }
        }
    });
    t.mock.module('../src/services/metaAttributionBridgeService.js', {
        namedExports: {
            async claimMetaAttributionForInboundWhatsapp({ phone: sender, message }) {
                if (sender !== phone) return { ok: false, reason: 'no_exact_visit' };
                assert.equal(message, body);
                return {
                    ok: true,
                    claimed: true,
                    confidence: 'turkesterone_reference_exact_message',
                    productKey: 'turkesterone_ec',
                    productName: 'Turkesterone Ecuador',
                    visitId: 'qa-visit',
                    visitorId: reference,
                    customerName: name,
                    customerCity: city,
                    customerProvince: province,
                    path: '/turkesterona-ec/'
                };
            }
        }
    });

    process.env.WHATSAPP_AUTO_REPLY_ENABLED = 'true';
    process.env.WHATSAPP_EC_ONLY_INBOUND = 'true';
    process.env.WHATSAPP_INBOUND_TEST_ONLY_RECIPIENTS = phone;
    const { routeIncomingMessage } = await import('../src/services/agentRouter.js');
    await routeIncomingMessage({ from: chatId, senderPn: chatId, id: 'qa-form', body, sessionId: '5531971862958' });

    assert.equal(inbound.length, 1);
    assert.equal(inbound[0].peerPhone, phone);
    assert.equal(inbound[0].body, body);
    assert.equal(dispatched.length, 1);
    assert.equal(dispatched[0].payload.agent, 'tex_ultra_ec');
    assert.equal(dispatched[0].payload.body, body);
    assert.equal(state.metadata.vslProductKey, 'turkesterone_ec');
    assert.equal(state.metadata.vslVisitorId, reference);
    const draft = dispatched[0].draft;
    assert.deepEqual([draft?.name, draft?.city, draft?.province], [name, city, province]);

    await t.test('formulário ao vivo sem pré-cadastro reconhece o produto sem inventar atribuição', async () => {
        const sessionId = '5531971862958';
        const ecPhone = '593999999999';
        permittedRecipient = `${ecPhone}@s.whatsapp.net`;
        Object.assign(state, {
            _id: 'ec-simulado',
            phoneDigits: ecPhone,
            chatId: '120001@lid',
            human: { mode: 'auto' },
            metadata: {},
            firstInboundText: '',
            conversationBucket: { value: 'review', source: 'product_router', reasons: ['unknown_product_requires_review'] },
            tags: ['PRODUCT_REVIEW_REQUIRED']
        });
        t.mock.method(ContactState, 'findById', () => query(state));
        process.env.WHATSAPP_INBOUND_TEST_ONLY_RECIPIENTS = '';
        process.env.EC_WHATSAPP_TRANSPORT = 'baileys_text';
        linkedContext = { baileysInbound: { verified: true, sessionId, messageId: 'ec-form', senderPhoneDigits: ecPhone } };
        await routeIncomingMessage({ from: state.chatId, senderPn: permittedRecipient, id: 'ec-form', body,
            sessionId, provider: 'baileys' });
        assert.equal(dispatched.length, 2);
        assert.equal(dispatched[1].payload.agent, 'turkesterone_ec');
        assert.equal(dispatched[1].payload.agentDecisionReason, 'verified_turkesterone_whatsapp_form');
        assert.equal(state.metadata.vslVisitId, undefined);
        assert.equal(state.metadata.metaAttributionBridge, undefined);
        assert.equal(state.conversationBucket.value, 'attendance');
        assert.equal(state.tags.includes('PRODUCT_REVIEW_REQUIRED'), false);
    });
});

test('saudação de QA só libera a mensagem da entrada pelo dispositivo verificado', async (t) => {
    t.mock.method(ContactState, 'findOne', () => query({ _id: 'protected-contact' }));
    const phone = '5515998038637';
    const options = {
        jid: `${phone}@s.whatsapp.net`, recipientDigits: phone,
        sendMode: 'turkesterone_qa_first_reply', turkesteroneQaInboundMessageId: 'qa-new-inbound'
    };
    const proof = {
        method: 'SOCKET', path: '/internal/whatsapp/baileys-inbound', writeContext: true,
        baileysInbound: { verified: true, senderPhoneDigits: phone, messageId: 'qa-new-inbound' }
    };
    assert.equal(await operatorNoAutoResendForTarget(options), true);
    await ecRuntimeContextStore.run(proof, async () => {
        assert.equal(await operatorNoAutoResendForTarget(options), false);
        assert.equal(await operatorNoAutoResendForTarget({ ...options, turkesteroneQaInboundMessageId: 'stale' }), true);
        assert.equal(await operatorNoAutoResendForTarget({ ...options, recipientDigits: '593999999999' }), true);
        assert.equal(await operatorNoAutoResendForTarget({ ...options, sendMode: 'ec_direct_product_inquiry' }), true);
    });
});

test('campos opcionais vazios preservam a referência e a saudação sem nome', () => {
    const reference = 'TKEC-00000000-0000-4000-8000-000000000001';
    assert.deepEqual(turkesteroneLeadFieldsV276(buildTurkesteroneEntryMessage({ reference })), {
        name: '', city: '', province: '', reference
    });
    assert.deepEqual(turkesteroneLeadFieldsV276(`Nombre: \r\nCiudad: Quito\r\nProvincia: \r\nReferencia: ${reference}`), {
        name: '', city: 'Quito', province: '', reference
    });
    assert.match(buildTurkesteroneGreeting(''), /^Hola\. Te saluda Ana López/);
});
