import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { listMxDropiOrders, prepareMxDropiOrder } from '../src/whatsapp/mxDropiOrder.js';
import { runMxFunnelSelection, selectMxFunnelItems } from '../src/whatsapp/mxManualFunnel.js';

const products = JSON.parse(readFileSync(new URL('../public/mx-inbox/dropi-products.json', import.meta.url)));
const customer = { country: 'MX', hasRecord: true, phone: '525500000000', name: 'Cliente Simulado',
    postalCode: '06000', city: 'Cuauhtemoc', region: 'Ciudad de Mexico', colonia: 'Centro (Área 1)',
    address: 'Calle Simulada 100', quantity: '3', payment: 'cod' };
const postalCatalog = { '06000': [{ city: 'Cuauhtémoc', region: 'Ciudad de México', colonia: 'Centro (Área 1)' }] };

test('Dropi México prepara o SKU prioritário em MXN e só troca por escolha explícita', () => {
    const primary = prepareMxDropiOrder(customer, postalCatalog, products).order;
    assert.equal(primary.productId, 32712);
    assert.equal(primary.currency, 'MXN');
    assert.equal(primary.total, '1,588.43');
    assert.equal(primary.city, 'Cuauhtémoc');
    assert.equal(prepareMxDropiOrder(customer, postalCatalog, products, true).order.productId, 53306);
    for (const invalid of [
        { phone: '593950000000' }, { phone: '5515998038637' }, { country: 'EC' },
        { city: 'Quito' }, { colonia: 'Sin coincidencia' }, { payment: 'card' }, { quantity: '2' }
    ]) {
        assert.equal(prepareMxDropiOrder({ ...customer, ...invalid }, postalCatalog, products).order, undefined);
    }
    const rows = [
        { phone: primary.phone, mxOrder: primary, reference: 'MX-fixture' },
        { phone: '593950000000', mxOrder: { ...primary, country: 'EC' } },
        { phone: '5515998038637', mxOrder: primary }
    ];
    assert.deepEqual(listMxDropiOrders({ all: () => rows }).map(({ reference }) => reference), ['MX-fixture']);
});

test('o bloco manual respeita o intervalo escolhido e interrompe os itens pendentes', async () => {
    const catalog = [{ key: 'welcome' }, { key: 'proof' }, { key: 'offer' }];
    assert.equal(selectMxFunnelItems({ keys: ['ec-guide'], seconds: 15 }, catalog), null);
    assert.equal(selectMxFunnelItems({ keys: ['proof', 'proof'], seconds: 15 }, catalog), null);
    assert.equal(selectMxFunnelItems({ keys: ['proof'], seconds: 0 }, catalog), null);
    const selection = selectMxFunnelItems({ keys: ['offer', 'proof', 'welcome'], seconds: 21 }, catalog);
    const controller = new AbortController();
    const sent = [];
    const delays = [];
    let saved;
    await runMxFunnelSelection({
        ...selection, batch: { id: 'batch', phone: customer.phone, total: 3, state: 'running' },
        journal: { save: (row) => { saved = row; } }, signal: controller.signal, canSend: () => true,
        wait: async (ms) => { delays.push(ms); if (delays.length === 3) controller.abort(); },
        send: async (id, step) => { sent.push(step.key); return { status: 'accepted' }; }
    });
    assert.deepEqual(sent, ['offer', 'proof']);
    assert.deepEqual(delays, [0, 21000, 21000]);
    assert.equal(saved.state, 'interrupted');
    assert.equal(saved.accepted, 2);
});
