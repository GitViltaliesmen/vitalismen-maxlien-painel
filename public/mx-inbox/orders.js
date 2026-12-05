'use strict';

let mxOrders = [];
let mxOrderDemo;
let mxDropiConfigured = false;
const mxBottleQuantity = (quantity) => `${quantity} ${quantity === 1 ? 'frasco' : 'frascos'}`;

function mxOrderText(order) {
    return [
        order.reference || 'SIMULACIÓN MÉXICO',
        `Cliente: ${order.name}`, `Celular: +${order.phone}`,
        order.email && `Correo: ${order.email}`,
        `Dirección: ${order.address}`, `Colonia: ${order.colonia}`,
        `Código postal: ${order.postalCode}`, `Municipio: ${order.city}`, `Estado: ${order.region}`,
        `Turkesterone · ${mxBottleQuantity(order.quantity)} · SKU ${order.sku}`,
        `Producto: ${order.productUrl}`,
        `Pago al recibir: MXN ${order.total}`
    ].filter(Boolean).join('\n');
}

function renderMxOrders() {
    const filter = el('orders-search').value.trim().toLowerCase();
    const visible = mxOrders.filter(({ name, phone, reference }) => `${name} ${phone} ${reference}`.toLowerCase().includes(filter));
    const rows = mxOrderDemo ? [mxOrderDemo, ...visible] : visible;
    el('orders-list').replaceChildren(...rows.map((order) => {
        const card = document.createElement('article');
        card.className = 'mx-order';
        const title = document.createElement('strong');
        title.textContent = `${order.name} · MXN ${order.total}`;
        const info = document.createElement('small');
        info.textContent = `+${order.phone} · ${order.city}, ${order.region} · CP ${order.postalCode} · ${mxBottleQuantity(order.quantity)} · Dropi ${order.productId}`;
        const state = document.createElement('small');
        state.textContent = order.dropiId ? `${order.reference} · Dropi #${order.dropiId}`
            : order.reference && order.state !== 'prepared' ? `${order.reference} · Consulte este envio na Dropi`
                : order.reference || 'Simulação · dados fictícios';
        card.append(title, info, state);
        if (order.reference) {
            const send = document.createElement('button');
            send.type = 'button';
            send.textContent = 'Enviar à Dropi México';
            send.disabled = !mxDropiConfigured || order.state !== 'prepared' || order.quantity !== 1;
            if (!mxDropiConfigured) send.title = 'Aguardando a chave de integração da Dropi México.';
            if (order.quantity !== 1) send.title = 'Envio direto em validação para a oferta de 1 frasco.';
            send.addEventListener('click', async () => {
                send.disabled = true;
                try {
                    const result = await request(`/orders/${encodeURIComponent(order.reference)}/send-dropi`, {});
                    await showMxOrders();
                    el('orders-status').textContent = `Pedido recebido pela Dropi México, nº ${result.id}.`;
                } catch (error) {
                    await showMxOrders();
                    el('orders-status').textContent = error.message;
                }
            });
            const copy = document.createElement('button');
            copy.type = 'button';
            copy.textContent = 'Copiar dados do pedido';
            copy.addEventListener('click', async () => {
                try {
                    await navigator.clipboard.writeText(mxOrderText(order));
                    el('orders-status').textContent = 'Dados copiados para o cadastro na Dropi México.';
                } catch {
                    el('orders-status').textContent = 'Não foi possível acessar a área de transferência.';
                }
            });
            const dropi = document.createElement('a');
            dropi.href = order.productUrl;
            dropi.target = '_blank';
            dropi.rel = 'noopener noreferrer';
            dropi.textContent = 'Abrir produto na Dropi México';
            card.append(send, copy, dropi);
        } else {
            const details = document.createElement('pre');
            details.textContent = mxOrderText(order);
            card.append(details);
        }
        return card;
    }));
    if (!rows.length) el('orders-list').textContent = 'Nenhum pedido mexicano preparado.';
}

async function showMxOrders() {
    if (!el('mx-orders').open) el('mx-orders').showModal();
    el('orders-status').textContent = 'Consultando pedidos do México…';
    try {
        const [orders, dropi] = await Promise.all([request('/orders'), request('/orders/dropi-status')]);
        mxOrders = orders;
        mxDropiConfigured = dropi.configured;
        el('orders-status').textContent = !mxDropiConfigured ? 'Envio direto aguardando a integração da Dropi México.' : '';
        renderMxOrders();
    } catch (error) {
        el('orders-status').textContent = error.message;
    }
}

el('open-orders').addEventListener('click', () => {
    mxOrderDemo = undefined;
    void showMxOrders();
});
el('orders-search').addEventListener('input', renderMxOrders);
el('simulate-mx-order').addEventListener('click', async () => {
    try {
        const result = await request('/orders/simulate', {});
        mxOrderDemo = result.order;
        el('orders-status').textContent = 'Simulação concluída. Nenhum pedido foi criado na Dropi.';
        renderMxOrders();
    } catch (error) {
        el('orders-status').textContent = error.message;
    }
});
for (const id of ['prepare-mx-order', 'prepare-mx-reserve']) {
    el(id).addEventListener('click', async () => {
        const phone = selected;
        if (!phone || el(id).disabled) return;
        el(id).disabled = true;
        try {
            await request(`/orders/${phone}`, { reserve: id === 'prepare-mx-reserve' });
            if (phone === selected) {
                mxOrderDemo = undefined;
                await showMxOrders();
            }
        } catch (error) {
            if (phone === selected) el('dropi-feedback').textContent = error.message;
        } finally {
            el(id).disabled = false;
        }
    });
}
