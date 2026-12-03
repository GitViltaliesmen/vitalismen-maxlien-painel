import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { ECUADOR_PRODUCTS, getEcuadorOffer, detectExplicitEcuadorProductKey, validateExplicitEcuadorProductSelection } from '../src/services/ecuadorProductService.js';
import { AGENT_PROFILES } from '../src/services/agentProfiles.js';
import { buildTurkesteronePriceReplyV276, isTurkesteroneContactV276, isTurkesteroneEcuadorRequestV276, turkesteroneLeadFieldsV276 } from '../src/services/turkesteroneEcuadorContractV276.js';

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
});

test('página nova mantém a CTA no tempo aprovado e envia os dados ao número oficial', () => {
    const html = fs.readFileSync(path.resolve('public/turkesterona-ec/index.html'), 'utf8');
    assert.match(html, /player\.onTime\(2220, reveal/);
    assert.match(html, /name="name"[\s\S]*name="city"[\s\S]*name="province"/);
    assert.match(html, /wa\.me\/553171862958/);
    assert.match(html, /Referencia: \$\{reference\}/);
    assert.match(html, /productKey|Turkesterone Ecuador/);
    assert.match(html, /6b11b336ddd68e68476bef23/);
    assert.doesNotMatch(html, /plusmen\.shop\/tex/);
    const scripts = [...html.matchAll(/<script(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script>/gi)].map((m) => m[1].trim()).filter(Boolean);
    for (const script of scripts) assert.doesNotThrow(() => new Function(script));
});

test('painel mostra o produto sem substituir materiais de produtos existentes', () => {
    const panel = fs.readFileSync(path.resolve('public/qr.html'), 'utf8');
    assert.match(panel, /option value="turkesterone_ec">Turkesterone Ecuador/);
    assert.match(panel, /data-customer-product-key="turkesterone_ec"/);
    assert.match(panel, /EC_TURKESTERONE/);
    assert.match(panel, /turkesterone\.png/);
});
