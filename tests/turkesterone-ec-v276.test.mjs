import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { ECUADOR_PRODUCTS, getEcuadorOffer, detectExplicitEcuadorProductKey, validateExplicitEcuadorProductSelection } from '../src/services/ecuadorProductService.js';
import { AGENT_PROFILES } from '../src/services/agentProfiles.js';
import { buildTurkesteronePriceReplyV276, isTurkesteroneContactV276, isTurkesteroneEcuadorRequestV276, turkesteroneLeadFieldsV276 } from '../src/services/turkesteroneEcuadorContractV276.js';
import { shouldDeferDirectInquiryToAuthoritativeVsl } from '../src/services/ecDirectProductInquiryPolicy.js';
import { turkesteroneVisitKey } from '../src/services/turkesteroneEcuadorContractV276.js';
import { buildTurkesteroneEntryMessage, buildTurkesteroneVslEntryPayload, isTurkesteronePreleadRegistered, openTurkesteroneWhatsAppDraft, TURKESTERONE_EC_VSL_ENTRY_API_URL } from '../public/turkesterona-ec/lead-entry.js';

test('Turkesterone EC tem catálogo e preços promocionais aprovados', () => {
    const product = ECUADOR_PRODUCTS.turkesterone;
    assert.equal(product.key, 'turkesterone_ec');
    assert.equal(product.defaultPriceCatalog, 'promotional');
    assert.deepEqual([1, 2, 3, 6].map((quantity) => getEcuadorOffer({
        productKey: product.key,
        priceCatalog: product.defaultPriceCatalog,
        quantity
    })?.total), [35.99, 70, 80.99, 147.99]);
    assert.equal(product.dropiName, '');
    assert.equal(product.dropiUrl, '');
});

test('roteamento reconhece Turkesterone em nome, chave, texto e rota dedicada', () => {
    assert.equal(detectExplicitEcuadorProductKey({ productKey: 'turkesterone_ec' }), 'turkesterone_ec');
    assert.equal(detectExplicitEcuadorProductKey({ productName: 'Turkesterona Ecuador' }), 'turkesterone_ec');
    assert.equal(isTurkesteroneEcuadorRequestV276('Hola, quiero conocer la oferta de Turkesterona Ecuador'), true);
    assert.equal(isTurkesteroneContactV276({ metadata: { productKey: 'turkesterone_ec' } }), true);
    assert.equal(validateExplicitEcuadorProductSelection({ productKey: 'turkesterone_ec', identifiers: ['Turkesterone Ecuador'] }).ok, true);
    assert.equal(validateExplicitEcuadorProductSelection({ productKey: 'turkesterone_ec', identifiers: ['Tex Ultra'] }).reason, 'conflicting_product_identifiers');
});

test('primeira resposta de preço usa somente a promoção Turkesterone', () => {
    const reply = buildTurkesteronePriceReplyV276();
    for (const amount of ['35.99', '70.00', '80.99', '147.99']) assert.match(reply, new RegExp(amount.replace('.', '\\.')));
    assert.deepEqual(turkesteroneLeadFieldsV276('Nombre: Ana Lopes\nCiudad: Quito\nProvincia: Pichincha\nReferencia: TKEC-abc'), {
        name: 'Ana Lopes', city: 'Quito', province: 'Pichincha', reference: 'TKEC-abc'
    });
    assert.equal(AGENT_PROFILES.turkesterone_ec.manualOnly, true);
    assert.equal(AGENT_PROFILES.turkesterone_ec.productKey, 'turkesterone_ec');
    assert.match(AGENT_PROFILES.turkesterone_ec.greeting.firstTouch, /Valeria Zambrano/);
    assert.doesNotMatch(AGENT_PROFILES.turkesterone_ec.greeting.firstTouch, /Ana López/);
});

test('entrada autoritativa Turkesterone recebe resposta inicial sem abrir funil de outros produtos', () => {
    const state = { metadata: {
        vslProductKey: 'turkesterone_ec',
        vslProductSource: 'canonical_vsl_prelead_claim',
        vslEntryPanelLead: true,
        publicVslLeadEntry: true,
        vslEntryPanelLeadAt: new Date().toISOString()
    } };
    assert.equal(shouldDeferDirectInquiryToAuthoritativeVsl({ state, productKey: 'turkesterone_ec' }), false);
    const texState = { metadata: { ...state.metadata, vslProductKey: 'tex_ultra_ec' } };
    assert.equal(shouldDeferDirectInquiryToAuthoritativeVsl({ state: texState, productKey: 'tex_ultra_ec' }), true);
});

test('cadastro registra prelead EC com texto exato para correlacionar o inbound, sem gerar evento Meta', () => {
    const lead = { name: 'QA Turk', city: 'Quito', province: 'Pichincha', reference: 'TKEC-qa-123' };
    const message = buildTurkesteroneEntryMessage(lead);
    const payload = buildTurkesteroneVslEntryPayload({
        ...lead,
        sourceUrl: 'https://plusmen.shop/turkesterona-ec/?utm_source=facebook',
        referrer: 'https://www.facebook.com/',
        search: '?utm_source=facebook&utm_campaign=campanha+qa&fbclid=clid-qa',
        userAgent: 'QA browser'
    });
    assert.equal(payload.productKey, 'turkesterone_ec');
    assert.equal(payload.country, 'EC');
    assert.equal(payload.clicked, true);
    assert.equal(payload.intent, 'whatsapp_click');
    assert.equal(payload.skipMeta, true);
    assert.equal(payload.message, message);
    assert.equal(payload.vslEntryMessage, message);
    assert.equal(payload.visitorId, lead.reference);
    assert.equal(payload.utm_source, 'facebook');
    assert.equal(payload.utm_campaign, 'campanha qa');
    assert.equal(payload.fbclid, 'clid-qa');
    assert.equal(TURKESTERONE_EC_VSL_ENTRY_API_URL, '/api/whatsapp/vsl-entry');
    assert.equal(new URL(payload.event_source_url).origin, 'https://plusmen.shop');
    assert.equal(isTurkesteronePreleadRegistered({ httpOk: true, result: { accepted: true, productKey: 'turkesterone_ec', panelLead: { prelead: true } } }), true);
    assert.equal(isTurkesteronePreleadRegistered({ httpOk: true, result: { accepted: true, ignored: true, productKey: 'turkesterone_ec', panelLead: { prelead: true } } }), false);
    assert.equal(isTurkesteronePreleadRegistered({ httpOk: true, result: { accepted: true, productKey: 'tex_ultra_ec', panelLead: { prelead: true } } }), false);
});

test('duas visitas sem diferenciação por dispositivo têm chaves distintas e reenvio mantém a mesma chave', () => {
    const shared = { name: 'QA', city: 'Quito', province: 'Pichincha', userAgent: 'Mesmo navegador' };
    const first = buildTurkesteroneVslEntryPayload({ ...shared, reference: 'TKEC-00000000-0000-4000-8000-000000000001' });
    const second = buildTurkesteroneVslEntryPayload({ ...shared, reference: 'TKEC-00000000-0000-4000-8000-000000000002' });
    assert.notEqual(turkesteroneVisitKey(first.visitorId), turkesteroneVisitKey(second.visitorId));
    assert.equal(turkesteroneVisitKey(first.visitorId), turkesteroneVisitKey(first.reference));
    assert.equal(turkesteroneVisitKey('TX243-00000000-0000-4000-8000-000000000001'), '');
});


test('página nova mantém a CTA no tempo aprovado e envia os dados ao número oficial', () => {
    const html = fs.readFileSync(path.resolve('public/turkesterona-ec/index.html'), 'utf8');
    assert.match(html, /player\.onTime\(2220,/);
    assert.match(html, /player\.addEventListener\('video:ended', showForm/);
    assert.match(html, /playerSection\.remove\(\)/);
    assert.doesNotMatch(html, /<input[^>]+\brequired\b/);
    assert.match(html, /name="name"[\s\S]*name="city"[\s\S]*name="province"/);
    assert.match(html, /wa\.me\/553171862958/);
    assert.match(html, /productKey|Turkesterone Ecuador/);
    assert.match(html, /lead-entry\.js/);
    assert.match(html, /6b11b336ddd68e68476bef23/);
    assert.match(html, /cdn\.converteai\.net\/f42d75cd-946f-49c8-b0c8-bc4a98fa88fe\/6b11b283ab45799bc395c12b\/main\.m3u8/);
    assert.match(html, /i\._plt=i\._plt\|\|\(n&&n\.timeOrigin/);
    assert.match(html, /fetch\(TURKESTERONE_EC_VSL_ENTRY_API_URL/);
    assert.match(html, /isTurkesteronePreleadRegistered/);
    assert.match(html, /const registration = persistEntry\(payload\);[\s\S]*openTurkesteroneWhatsAppDraft\(\{ url, windowApi: window \}\)/);
    assert.match(html, /toque <strong>Enviar<\/strong>/i);
    assert.doesNotMatch(html, /plusmen\.shop\/tex/);
    const scripts = [...html.matchAll(/<script(?![^>]*\bsrc=)(?![^>]*\btype="module")[^>]*>([\s\S]*?)<\/script>/gi)].map((m) => m[1].trim()).filter(Boolean);
    for (const script of scripts) assert.doesNotThrow(() => new Function(script));
    const moduleScript = html.match(/<script\s+type="module">([\s\S]*?)<\/script>/i)?.[1] || '';
    assert.match(moduleScript, /import \{ buildTurkesteroneEntryMessage, buildTurkesteroneVslEntryPayload, isTurkesteronePreleadRegistered, openTurkesteroneWhatsAppDraft, TURKESTERONE_EC_VSL_ENTRY_API_URL \} from '\.\/lead-entry\.js\?v=20261204-form2'/);
    assert.doesNotThrow(() => new Function(moduleScript.replace(/^\s*import[^;]+;\s*/m, '')));
});

test('o checkout captura player:ready antes de o módulo de cadastro terminar de carregar', () => {
    const html = fs.readFileSync(path.resolve('public/turkesterona-ec/index.html'), 'utf8');
    const handlers = new Map();
    const form = { hidden: true };
    const cta = { hidden: true };
    const popupButton = { addEventListener() {} };
    let scheduled;
    const player = {
        addEventListener(event, listener) { handlers.set(event, listener); },
        onTime(seconds, listener) { scheduled = { seconds, listener }; }
    };
    const elements = {
        '#vid-6b11b336ddd68e68476bef23': player,
        '#vsl': { remove() {} },
        '#lead-title': { focus() {} },
        '#lead-form': form,
        '#lead-cta': cta,
        '#show-lead-form': popupButton
    };
    const synchronousCheckout = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)]
        .find(([, script]) => script.includes("addEventListener('player:ready'"));
    assert.ok(synchronousCheckout, 'o evento deve ser ouvido antes de carregar o player');
    assert.ok(synchronousCheckout.index < html.indexOf('document.head.appendChild(s)'));
    vm.runInNewContext(synchronousCheckout[1], { document: { querySelector: (selector) => elements[selector] } });
    handlers.get('player:ready')();
    assert.equal(scheduled.seconds, 2220);
    assert.equal(cta.hidden, true);
    scheduled.listener();
    assert.equal(cta.hidden, false);
    handlers.get('video:ended')();
    assert.equal(form.hidden, false);
    assert.equal(cta.hidden, true);
    assert.match(html, /<button type="submit" disabled>/);
});

test('helper abre WhatsApp e usa a própria aba quando o popup é bloqueado', () => {
    const url = 'https://wa.me/553171862958?text=QA';
    const navigated = [];
    let openedUrl = '';
    const newTabMode = openTurkesteroneWhatsAppDraft({
        url,
        windowApi: {
            open: () => ({ location: { replace: (value) => { openedUrl = value; } } }),
            location: { assign: (value) => navigated.push(value) }
        }
    });
    assert.equal(newTabMode, 'new_tab');
    assert.equal(openedUrl, url);
    assert.deepEqual(navigated, []);

    const blockedPopupMode = openTurkesteroneWhatsAppDraft({
        url,
        windowApi: {
            open: () => null,
            location: { assign: (value) => navigated.push(value) }
        }
    });
    assert.equal(blockedPopupMode, 'same_tab');
    assert.deepEqual(navigated, [url]);
});

test('falha no pré-lead não condiciona a abertura do WhatsApp', () => {
    const html = fs.readFileSync(path.resolve('public/turkesterona-ec/index.html'), 'utf8');
    const submit = html.match(/form\.addEventListener\('submit',[\s\S]*?async function persistEntry/)?.[0] || '';
    assert.equal(isTurkesteronePreleadRegistered({ httpOk: false, result: {} }), false);
    assert.match(submit, /const registration = persistEntry\(payload\);\s*openTurkesteroneWhatsAppDraft\(\{ url, windowApi: window \}\)/);
    assert.doesNotMatch(submit, /await registration|if\s*\(!registered\)/);
});

test('painel mostra o produto sem substituir materiais de produtos existentes', () => {
    const panel = fs.readFileSync(path.resolve('public/qr.html'), 'utf8');
    assert.match(panel, /option value="turkesterone_ec">Turkesterone Ecuador/);
    assert.match(panel, /data-customer-product-key="turkesterone_ec"/);
    assert.match(panel, /EC_TURKESTERONE/);
    assert.match(panel, /turkesterone\.png/);
});
