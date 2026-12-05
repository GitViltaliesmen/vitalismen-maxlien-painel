import { readMxCheckout } from './mxCustomerWorkflow.js';
import { findMxDropiOrder } from './mxDropiOrder.js';

export const mxVslUrl = 'https://plusmen.shop/turkesterona-mx/';
const dataset = '1929068504748230';
const day = 24 * 60 * 60 * 1000;
const clickId = /^[A-Za-z0-9_-]{10,512}$/;
const visitId = /^TKMX-[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i;
const queueId = (eventName, reference) => `mx-meta:${eventName}:${reference}`;
const allowedFakeAddress = /^calle (?:de )?(?:simulaci[oó]n|simulada|de prueba)\b/i;

export function recordMxMetaCheckout(journal, input, now = Date.now()) {
    const { reference, fbclid, openedAt, landedAt, consent } = input || {};
    if (consent !== true || typeof reference !== 'string' || !visitId.test(reference)
        || typeof fbclid !== 'string' || !clickId.test(fbclid) || !Number.isSafeInteger(openedAt)
        || !Number.isSafeInteger(landedAt) || landedAt > openedAt || openedAt > now + 60000 || landedAt < now - day) return null;
    const id = queueId('InitiateCheckout', reference);
    const previous = journal.get(id);
    if (previous) return previous;
    return journal.save({ id, eventName: 'InitiateCheckout', at: Math.min(now, openedAt),
        fbc: `fb.1.${Math.min(now, landedAt)}.${fbclid}`, state: 'queued', nextAttemptAt: now });
}

export function confirmMxMetaSale({ orders, events, reference, preparedAt, value, matchesProfile, getFallback, now = Date.now() }) {
    const row = findMxDropiOrder(orders, reference);
    if (!row || !row.approvedAt) return { status: 409, error: 'Confira e aprove a ficha antes de confirmar uma venda.' };
    const order = row.mxOrder;
    if (!/^52\d{10}$/.test(order.phone) || order.payment !== 'cod' || allowedFakeAddress.test(order.address)) {
        return { status: 422, error: 'A confirmação exige cliente mexicano, endereço real e venda contra entrega.' };
    }
    if (typeof value !== 'number' || !Number.isFinite(value) || (value !== Number(String(order.total).replaceAll(',', ''))
        && value !== getFallback(order, reference))) return { status: 422, error: 'Escolha o valor que o cliente confirmou.' };
    if (!Number.isSafeInteger(preparedAt) || row.at !== preparedAt || !matchesProfile(row)) {
        return { status: 409, error: 'A ficha mudou. Prepare e aprove o pedido atualizado antes de confirmar a venda.' };
    }
    if (row.dropi?.charge && row.dropi.charge !== value) {
        return { status: 409, error: 'O total confirmado precisa corresponder ao total registrado na Dropi.' };
    }
    const id = queueId('Purchase', reference);
    const previous = events.get(id);
    if (previous) {
        if (previous.value !== value) return { status: 409, error: 'A venda já está confirmada com outro valor.' };
        return { state: previous.state, value: previous.value };
    }
    const inbound = orders.all().findLast((item) => item.direction === 'in' && item.phone === order.phone && readMxCheckout(item.body));
    const visit = inbound && readMxCheckout(inbound.body);
    const initial = visit && events.get(queueId('InitiateCheckout', visit.reference));
    const matched = initial?.fbc && initial.at <= inbound.at + 60000 && initial.at > now - 7 * day
        && !orders.all().some((item) => item.direction === 'in' && item.phone !== order.phone
            && readMxCheckout(item.body)?.reference === visit.reference);
    const event = events.save({ id, eventName: 'Purchase', at: now, value,
        ...(matched ? { fbc: initial.fbc, state: 'queued', nextAttemptAt: now } : { state: 'unattributed' }) });
    return { state: event.state, value: event.value };
}

export function buildMxMetaEvent(item) {
    const isPurchase = item.eventName === 'Purchase';
    return {
        event_name: item.eventName, event_time: Math.floor(item.at / 1000), event_id: item.id,
        action_source: isPurchase ? 'chat' : 'website',
        ...(isPurchase ? { custom_data: { currency: 'MXN', value: item.value } } : { event_source_url: mxVslUrl }),
        user_data: { fbc: item.fbc }
    };
}

export function createMxMetaSender({ journal, token, fetcher = fetch, clock = Date.now }) {
    let running = false;
    return async () => {
        if (running || !token) return;
        running = true;
        try {
            const now = clock();
            const due = journal.all().filter((item) => item.state === 'queued' && item.nextAttemptAt <= now).slice(0, 15);
            for (const item of due) {
                const attempts = (item.attempts || 0) + 1;
                if (now - item.at >= 7 * day || attempts > 6) {
                    journal.save({ ...item, state: 'rejected', code: 'expired' });
                    continue;
                }
                let accepted = false, retry = true, code, trace;
                try {
                    const response = await fetcher(`https://graph.facebook.com/v24.0/${dataset}/events`, {
                        method: 'POST', redirect: 'error', signal: AbortSignal.timeout(6500),
                        headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
                        body: JSON.stringify({ data: [buildMxMetaEvent(item)] })
                    });
                    const result = await response.json().catch(() => ({}));
                    accepted = response.ok && result.events_received === 1;
                    retry = response.status >= 500 || response.status === 429 || result.error?.is_transient === true;
                    code = result.error?.code || response.status;
                    if (/^[A-Za-z0-9_-]{5,100}$/.test(result.fbtrace_id || '')) trace = result.fbtrace_id;
                } catch { code = 'network'; }
                journal.save({ ...item, attempts, trace, code, state: accepted ? 'accepted' : retry ? 'queued' : 'rejected',
                    nextAttemptAt: now + Math.min(60, 2 ** attempts) * 60000 });
            }
        } finally { running = false; }
    };
}
