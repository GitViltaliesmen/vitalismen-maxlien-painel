'use strict';

let mxOrders = [];
let mxOrderDemo;
let mxDropiConfigured = false;
const mxBottleQuantity = (quantity) => `${quantity} ${quantity === 1 ? 'frasco' : 'frascos'}`;
const mxSaleLabels = {
    queued: 'Venda confirmada · Meta na fila', accepted: 'Venda confirmada · Meta recebeu',
    unattributed: 'Venda confirmada · sem clique de anúncio autorizado', rejected: 'Venda confirmada · Meta recusou o evento'
};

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
                : order.reference ? `${order.reference} · ${order.approved ? 'Aprovado' : 'Aguardando aprovação'}`
                    : 'Simulação · dados fictícios';
        card.append(title, info, state);
        if (order.metaSale) {
            const sale = document.createElement('small');
            sale.textContent = `${mxSaleLabels[order.metaSale.state]} · MXN ${order.metaSale.value.toFixed(2)}`;
            card.append(sale);
        }
        const details = document.createElement('pre');
        details.textContent = mxOrderText(order);
        if (order.reference) {
            const review = document.createElement('details');
            const reviewSummary = document.createElement('summary');
            reviewSummary.textContent = 'Conferir dados do pedido';
            review.append(reviewSummary, details);
            if (order.browserFallbackTotal) {
                const note = document.createElement('small');
                note.textContent = `Se a Dropi exigir peso inteiro, cobrança aprovada para este pedido: MXN ${order.browserFallbackTotal}.`;
                review.append(note);
            }
            if (order.state === 'prepared') {
                const edit = document.createElement('button');
                edit.type = 'button';
                edit.textContent = 'Editar ficha do cliente';
                edit.addEventListener('click', () => {
                    el('mx-orders').close();
                    if (selected === order.phone) setProfileOpen(true);
                    else openChat(order.phone, order.name);
                });
                review.append(edit);
                if (!order.approved) {
                    const approve = document.createElement('button');
                    approve.type = 'button';
                    approve.className = 'primary';
                    approve.textContent = 'Aprovar pedido';
                    approve.addEventListener('click', async () => {
                        approve.disabled = true;
                        try {
                            await request(`/orders/${encodeURIComponent(order.reference)}/approve`, { preparedAt: order.preparedAt });
                            await showMxOrders();
                            el('orders-status').textContent = mxDropiConfigured ? 'Pedido aprovado. Você pode enviar à Dropi México.'
                                : 'Pedido aprovado. O envio ainda aguarda a sessão da Dropi México.';
                        } catch (error) {
                            el('orders-status').textContent = error.message;
                            approve.disabled = false;
                        }
                    });
                    review.append(approve);
                }
            }
            if (order.approved && !order.metaSale) {
                const confirmForm = document.createElement('form');
                const label = document.createElement('label');
                label.textContent = 'Valor confirmado com o cliente ';
                const amounts = document.createElement('select');
                const options = [Number(String(order.total).replaceAll(',', '')), order.browserFallbackTotal].filter(Number.isFinite);
                amounts.append(...options.map((value) => new Option(`MXN ${value.toFixed(2)}`, String(value))));
                label.append(amounts);
                const confirm = document.createElement('button');
                confirm.type = 'submit';
                confirm.textContent = 'Confirmar venda real';
                confirmForm.append(label, confirm);
                confirmForm.addEventListener('submit', async (event) => {
                    event.preventDefault();
                    confirm.disabled = true;
                    try {
                        const result = await request(`/orders/${encodeURIComponent(order.reference)}/confirm-sale`,
                            { preparedAt: order.preparedAt, value: Number(amounts.value) });
                        await showMxOrders();
                        el('orders-status').textContent = mxSaleLabels[result.state];
                    } catch (error) {
                        el('orders-status').textContent = error.message;
                        confirm.disabled = false;
                    }
                });
                review.append(confirmForm);
            }
            card.append(review);
            const send = document.createElement('button');
            send.type = 'button';
            send.textContent = 'Enviar à Dropi México';
            send.disabled = !mxDropiConfigured || !order.approved || order.state !== 'prepared' || order.quantity !== 1;
            if (!mxDropiConfigured) send.title = 'Aguardando a sessão de envio da Dropi México.';
            else if (!order.approved) send.title = 'Confira e aprove o pedido antes de enviar.';
            else if (order.quantity !== 1) send.title = 'Envio direto em validação para a oferta de 1 frasco.';
            send.addEventListener('click', async () => {
                send.disabled = true;
                try {
                    const result = await request(`/orders/${encodeURIComponent(order.reference)}/send-dropi`, { preparedAt: order.preparedAt });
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
        } else card.append(details);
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
        el('connect-mx-dropi').hidden = !dropi.browserAvailable;
        el('orders-status').textContent = !mxDropiConfigured ? 'Envio direto aguardando a sessão da Dropi México.' : '';
        renderMxOrders();
    } catch (error) {
        el('orders-status').textContent = error.message;
    }
}

el('connect-mx-dropi').addEventListener('click', async (event) => {
    const button = event.currentTarget;
    button.disabled = true;
    el('orders-status').textContent = 'Verificando a sessão da Dropi México…';
    try {
        await request('/orders/dropi-connect', {});
        await showMxOrders();
        el('orders-status').textContent = 'Sessão Dropi México verificada.';
    } catch (error) {
        el('orders-status').textContent = error.message;
    } finally {
        button.disabled = false;
    }
});

el('open-orders').addEventListener('click', () => {
    mxOrderDemo = undefined;
    el('mx-order-simulation').hidden = true;
    void showMxOrders();
});
el('orders-search').addEventListener('input', renderMxOrders);
el('simulate-mx-order').addEventListener('click', () => {
    const form = el('mx-order-simulation');
    form.hidden = false;
    form.elements.namedItem('name').focus();
});
el('mx-order-simulation').addEventListener('submit', async (event) => {
    event.preventDefault();
    const form = event.currentTarget;
    const submit = form.querySelector('button[type="submit"]');
    submit.disabled = true;
    mxOrderDemo = undefined;
    renderMxOrders();
    try {
        const customer = Object.fromEntries(new FormData(form));
        const result = await request('/orders/simulate', { customer });
        mxOrderDemo = result.order;
        el('orders-status').textContent = 'Simulação concluída. Nenhum pedido foi criado na Dropi.';
        renderMxOrders();
    } catch (error) {
        el('orders-status').textContent = error.message;
    } finally {
        submit.disabled = false;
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
                el('mx-order-simulation').hidden = true;
                await showMxOrders();
            }
        } catch (error) {
            if (phone === selected) el('dropi-feedback').textContent = error.message;
        } finally {
            el(id).disabled = false;
        }
    });
}
