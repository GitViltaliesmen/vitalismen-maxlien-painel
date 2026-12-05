import { findMxDropiOrder } from './mxDropiOrder.js';

const api = 'https://api.dropi.mx/integrations';
const normalize = (value) => String(value || '').normalize('NFD').replace(/\p{M}/gu, '').trim().toLowerCase();

export async function sendMxDropiOrder({ journal, reference, preparedAt, key, matchesProfile, fetcher = fetch }) {
    const find = () => findMxDropiOrder(journal, reference);
    const row = find();
    if (!row) return { status: 404, error: 'Pedido mexicano não localizado.' };
    if (row.dropi?.state === 'accepted') return { id: row.dropi.id };
    const blocked = { status: 409, error: 'Consulte a referência na Dropi antes de repetir este envio.' };
    if (row.dropi) return blocked;
    if (!key) return { status: 503, error: 'A chave de integração da Dropi México ainda não foi configurada.' };
    if (!row.approvedAt) return { status: 409, error: 'Confira e aprove o pedido antes de enviar.' };
    const changed = { status: 409, error: 'A ficha mudou. Prepare e aprove o pedido novamente antes de enviar.' };
    if (!Number.isSafeInteger(preparedAt) || row.at !== preparedAt || !matchesProfile(row)) return changed;
    const order = row.mxOrder;
    if (order.quantity !== 1) return { status: 422, error: 'A validação do envio direto está limitada à oferta de 1 frasco.' };
    const request = (path, options = {}) => fetcher(`${api}${path}`, {
        ...options, redirect: 'error', signal: AbortSignal.timeout(8000),
        headers: { 'dropi-integration-key': key, accept: 'application/json', 'content-type': 'application/json' }
    });

    let cities;
    try {
        const lookup = await request('/department/all/with-cities');
        if (!lookup.ok) return { status: 502, error: 'A Dropi México recusou a consulta de cidades. Confira a integração.' };
        const response = await lookup.json();
        const departments = Array.isArray(response) ? response : response.objects;
        cities = departments.filter(({ name }) => normalize(name) === normalize(order.region))
            .flatMap((department) => department.cities).filter(({ name }) => normalize(name) === normalize(order.city));
    } catch {
        return { status: 502, error: 'O catálogo de cidades da Dropi México está indisponível.' };
    }
    const cityId = Number(cities[0]?.id);
    if (cities.length !== 1 || !Number.isSafeInteger(cityId) || cityId < 1) {
        return { status: 422, error: 'Município e estado precisam corresponder a uma única cidade na Dropi México.' };
    }

    const current = find();
    if (current !== row || current.dropi) return blocked;
    if (!matchesProfile(current)) return changed;
    const attempt = journal.save({ ...row, dropi: { state: 'pending' } });
    try {
        const response = await request('/orders/myorders', { method: 'POST', body: JSON.stringify({
            client_name: order.name, client_phone: order.phone.slice(2), client_address: order.address,
            city_id: cityId, neighborhood: order.colonia, additional_info: `CP ${order.postalCode}`,
            products: [{ product_id: order.productId, quantity: 1, price: Number(order.total) }],
            payment_method: 'CONTRAENTREGA', observations: reference
        }) });
        const result = await response.json();
        if (response.ok && result.isSuccess === true && Number.isSafeInteger(result.order_id) && result.order_id > 0) {
            journal.save({ ...attempt, dropi: { state: 'accepted', id: result.order_id } });
            return { id: result.order_id };
        }
    } catch {
        // A resposta pode ter se perdido depois de a Dropi receber o pedido.
    }
    journal.save({ ...attempt, dropi: { state: 'uncertain' } });
    return blocked;
}
