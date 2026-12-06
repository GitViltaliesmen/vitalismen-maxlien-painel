import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { approveMxDropiOrder, listMxDropiOrders, mxDropiOrderMatchesProfile, prepareMxDropiOrder,
    simulateMxDropiOrder } from '../src/whatsapp/mxDropiOrder.js';
import { sendMxDropiOrder } from '../src/whatsapp/mxDropiDispatch.js';
import { runMxFunnelSelection, selectMxFunnelItems } from '../src/whatsapp/mxManualFunnel.js';

const products = JSON.parse(readFileSync(new URL('../public/mx-inbox/dropi-products.json', import.meta.url)));
const customer = { country: 'MX', hasRecord: true, phone: '525500000000', name: 'Cliente Simulado',
    postalCode: '06000', city: 'Cuauhtemoc', region: 'Ciudad de Mexico', colonia: 'Centro (Área 1)',
    address: 'Calle Simulada 100', quantity: '3', payment: 'cod' };
const postalCatalog = { '06000': [{ city: 'Cuauhtémoc', region: 'Ciudad de México', colonia: 'Centro (Área 1)' }] };

test('envio de um frasco registra o ID da Dropi e bloqueia duplicidade e resultado incerto', async () => {
    const reference = 'MX-ficticio';
    let row = { reference, at: 1, mxOrder: prepareMxDropiOrder({ ...customer, quantity: '1' }, postalCatalog, products).order };
    const journal = { all: () => [row], save: (saved) => (row = saved) };
    let posts = 0;
    let interrupted = false;
    const fetcher = async (url, options) => {
        assert.equal(new URL(url).hostname, 'api.dropi.mx');
        assert.equal(options.headers['dropi-integration-key'], 'chave-ficticia');
        if (url.endsWith('/department/all/with-cities')) {
            return Response.json([{ id: 10, name: 'Ciudad de México', cities: [{ id: 31, name: 'Cuauhtémoc' }] }]);
        }
        assert.ok(url.endsWith('/orders/myorders'));
        assert.equal(options.method, 'POST');
        assert.equal(row.dropi.state, 'pending');
        const body = JSON.parse(options.body);
        assert.equal(body.city_id, 31);
        assert.equal(body.additional_info, 'CP 06000');
        assert.equal(body.observations, reference);
        assert.deepEqual(body.products, [{ product_id: 32712, quantity: 1, price: 705.86 }]);
        posts++;
        if (interrupted) throw new Error('conexão interrompida');
        return Response.json({ isSuccess: true, order_id: 42 });
    };
    const matchesProfile = () => true;
    const send = (key = '') => sendMxDropiOrder({ journal, reference, preparedAt: 1, key, matchesProfile, fetcher });
    assert.equal((await send()).status, 503);
    assert.equal((await send('chave-ficticia')).status, 409);
    assert.equal(posts, 0);
    assert.equal(approveMxDropiOrder({ journal, reference, preparedAt: 2, matchesProfile }).status, 409);
    assert.deepEqual(approveMxDropiOrder({ journal, reference, preparedAt: 1, matchesProfile, now: () => 2 }), { approved: true });
    const initial = row;
    const concurrent = await Promise.all([send('chave-ficticia'), send('chave-ficticia')]);
    assert.equal(concurrent.filter(({ id }) => id === 42).length, 1);
    assert.equal(posts, 1);
    assert.deepEqual(await send('chave-ficticia'), { id: 42 });
    row = initial;
    interrupted = true;
    assert.equal((await send('chave-ficticia')).status, 409);
    assert.equal(row.dropi.state, 'uncertain');
    assert.equal((await send('chave-ficticia')).status, 409);
    assert.equal(posts, 2);
});

test('simulação editável valida a mesma oferta e rejeita uma ficha mexicana incompleta', () => {
    const result = simulateMxDropiOrder({ ...customer, phone: '55 0000 0000', name: 'Nombre de Prueba', quantity: '1' }, postalCatalog, products);
    assert.equal(result.order.phone, '525500000000');
    assert.equal(result.order.name, 'Nombre de Prueba');
    assert.equal(result.order.total, '705.86');
    assert.equal(result.order.reference, undefined);
    for (const form of [{ ...customer, address: '' }, { ...customer, postalCode: '00000' }, { ...customer, email: 'inválido' }]) {
        assert.ok(simulateMxDropiOrder(form, postalCatalog, products).error);
    }
});

test('aprovação e envio excluem pedidos que já não correspondem à ficha', async () => {
    const real = { ...customer, quantity: '1', email: '' };
    const row = { id: `mx-order:${real.phone}`, phone: real.phone, reference: 'MX-stale', at: 1,
        mxOrder: prepareMxDropiOrder(real, postalCatalog, products).order };
    const records = new Map([[row.id, row], [`profile:${real.phone}`, { profile: real }]]);
    const journal = { get: (id) => records.get(id), all: () => [...records.values()], save: (entry) => records.set(entry.id, entry) };
    const matchesProfile = (entry) => mxDropiOrderMatchesProfile(entry, journal, postalCatalog, products);
    const approve = () => approveMxDropiOrder({ journal, reference: row.reference, preparedAt: 1, matchesProfile });
    assert.deepEqual(approve(), { approved: true });
    let posts = 0;
    const send = () => sendMxDropiOrder({ journal, reference: row.reference, preparedAt: 1, key: 'ficticia', matchesProfile,
        fetcher: async (_url, options) => {
            if (options.method === 'POST') posts++;
            records.set(`profile:${real.phone}`, { profile: { ...real, address: 'Otra calle 123' } });
            return Response.json([{ name: 'Ciudad de México', cities: [{ id: 31, name: 'Cuauhtémoc' }] }]);
        } });
    assert.equal((await send()).status, 409);
    assert.equal(posts, 0);
    assert.equal(approve().status, 409);
    assert.equal(records.get(row.id).dropi, undefined);
});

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
