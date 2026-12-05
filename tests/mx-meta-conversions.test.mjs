import assert from 'node:assert/strict';
import { test } from 'node:test';
import { confirmMxMetaSale, createMxMetaSender, recordMxMetaCheckout, mxVslUrl } from '../src/whatsapp/mxMetaConversions.js';

const now = Date.parse('2026-12-05T20:00:00Z');
const reference = 'TKMX-8eac386a-54dd-4db1-be73-c8cfbb6bbfdb';
function journal() {
    const rows = new Map();
    return { all: () => [...rows.values()], get: (id) => rows.get(id), save(row) { rows.set(row.id,row); return row; } };
}

test('checkout consentido e venda confirmada usam o dataset MX com deduplicação e sem dados do atendimento', async () => {
    const events = journal(), orders = journal();
    const checkout = { reference, fbclid: 'click-ficticio-1234', landedAt: now - 3000, openedAt: now - 2000 };
    assert.equal(recordMxMetaCheckout(events, checkout, now), null);
    const entry = recordMxMetaCheckout(events, { ...checkout, consent: true }, now);
    assert.equal(recordMxMetaCheckout(events, { ...checkout, consent: true }, now), entry);
    const order = { id: 'fixture-order', approvedAt: now - 30, at: now - 50, reference: 'MX-fixture',
        mxOrder: { country: 'MX', phone: '528100000000', name: 'Cliente Ficticio', payment: 'cod', address: 'Calle Confirmada 10', total: '705.86' } };
    orders.save(order);
    orders.save({ id: 'in-fixture', phone: order.mxOrder.phone, direction: 'in', at: now - 1000,
        body: `Hola, quiero conocer la oferta de Turkesterone México.\nNombre: Cliente Ficticio\nReferencia: ${reference}` });
    const confirm = (value = 705.86) => confirmMxMetaSale({ events, orders, reference: order.reference, preparedAt: order.at,
        value, matchesProfile: () => true, getFallback: () => undefined, now });
    assert.deepEqual(confirm(), { state: 'queued', value: 705.86 });
    assert.deepEqual(confirm(), { state: 'queued', value: 705.86 });
    assert.equal(confirm(705).status, 422);
    const deliveries = [];
    const send = createMxMetaSender({ journal: events, token: 'mock', clock: () => now, fetcher: async (url, options) => {
        assert.equal(url, 'https://graph.facebook.com/v24.0/1929068504748230/events');
        const wire = JSON.parse(options.body);
        assert.equal(wire.test_event_code, undefined);
        deliveries.push(wire.data[0]);
        return Response.json({ events_received: 1, fbtrace_id: 'trace_TEST' });
    } });
    await Promise.all([send(), send()]);
    await send();
    assert.equal(deliveries.length, 2);
    const [start, purchase] = deliveries;
    assert.equal(start.event_source_url, mxVslUrl);
    assert.equal(start.event_time, (now - 2000) / 1000);
    assert.equal(purchase.action_source, 'chat');
    assert.deepEqual(purchase.custom_data, { currency: 'MXN', value: 705.86 });
    assert.deepEqual(Object.keys(purchase.user_data), ['fbc']);
    assert.equal(deliveries.some(event => JSON.stringify(event).includes('Cliente Ficticio')), false);
    assert.deepEqual(confirm(), { state: 'accepted', value: 705.86 });
});

test('ficha simulada e venda sem origem de anúncio não produzem evento externo', () => {
    const events = journal(), orders = journal();
    const row = { id: 'order', reference: 'MX-fixture', at: now - 50, approvedAt: now - 30,
        mxOrder: { country: 'MX', phone: '528100000000', payment: 'cod', address: 'Calle de Simulación 100', total: '705.86' } };
    const confirm = () => confirmMxMetaSale({ events, orders, reference: row.reference, preparedAt: row.at, value: 705.86,
        matchesProfile: () => true, getFallback: () => undefined, now });
    orders.save(row);
    assert.equal(confirm().status, 422);
    orders.save({ ...row, mxOrder: { ...row.mxOrder, address: 'Calle Confirmada 10' } });
    assert.equal(confirm().state, 'unattributed');
    assert.equal(events.all()[0].fbc, undefined);
});
