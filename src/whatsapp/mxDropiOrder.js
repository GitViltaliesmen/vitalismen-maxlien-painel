import { isDeepStrictEqual } from 'node:util';
import { MX_OFFERS, mxCustomerChanges, mxCustomerProfile } from './mxCustomerWorkflow.js';

const normalize = (value) => String(value || '').trim().toLowerCase().normalize('NFD').replace(/\p{M}/gu, '').replace(/\s+/g, ' ');

export function prepareMxDropiOrder(customer, postalCatalog, products, reserve = false) {
    if (!customer?.hasRecord || customer.country !== 'MX' || !/^52\d{10}$/.test(customer.phone)) return { error: 'Selecione um cliente do México.' };
    const { name, postalCode, colonia, city, region, address, email, quantity, payment } = customer;
    const hasName = String(name || '').trim().split(/\s+/).filter(Boolean).length >= 2;
    if (!hasName || !Object.hasOwn(MX_OFFERS, quantity) || String(address || '').trim().length < 6) {
        return { error: 'Salve nome completo, endereço e quantidade na ficha.' };
    }
    if (payment !== 'cod') return { error: 'Selecione contraentrega na ficha. A saída de pedidos por cartão depende de pagamento verificado.' };
    const matches = /^\d{5}$/.test(postalCode || '') ? postalCatalog[postalCode] || [] : [];
    const location = matches.find((item) => ['colonia', 'city', 'region'].every((field) => normalize(item[field]) === normalize(customer[field])));
    if (!location) return { error: 'Confira código postal, colônia, município e estado no catálogo mexicano.' };
    const product = reserve ? products.reserve : products.preferred;
    return {
        order: {
            country: 'MX', currency: 'MXN', payment: 'cod', name: name.trim(), phone: customer.phone,
            email, quantity: Number(quantity), total: MX_OFFERS[quantity], address: address.trim(), postalCode,
            colonia: location.colonia, city: location.city, region: location.region, productId: product.id,
            sku: product.sku, productUrl: product.url, reserve
        }
    };
}

export function listMxDropiOrders(journal) {
    return journal.all().filter((row) => row.mxOrder?.country === 'MX' && /^52\d{10}$/.test(row.phone))
        .map((row) => ({ ...row.mxOrder, reference: row.reference, state: row.dropi?.state || 'prepared',
            preparedAt: row.at, approved: Boolean(row.approvedAt), dropiId: row.dropi?.id }))
        .reverse();
}

export function simulateMxDropiOrder(input, postalCatalog, products, reserve = false) {
    let customer = input;
    if (customer === undefined) {
        const location = postalCatalog['64000']?.find(({ city, region }) => city === 'Monterrey' && region === 'Nuevo León');
        customer = { ...location, name: 'Cliente Simulado', phone: '528100000000', postalCode: '64000',
            address: 'Calle de Simulación 100', quantity: '1', payment: 'cod' };
    }
    const written = typeof customer?.phone === 'string' ? customer.phone.trim() : '';
    const digits = /^\+?[\d ()-]+$/.test(written) ? written.replace(/\D/g, '') : '';
    const phone = digits.length === 10 ? `52${digits}` : digits;
    const profile = mxCustomerChanges({ ...customer, status: 'novo', automation: 'manual' });
    if (!profile) return { error: 'Confira o CEP, o e-mail, a quantidade e a forma de pagamento.' };
    return prepareMxDropiOrder({ ...profile, phone, country: 'MX', hasRecord: true }, postalCatalog, products, reserve);
}

export function findMxDropiOrder(journal, reference) {
    return journal.all().find((row) => row.reference === reference && row.mxOrder?.country === 'MX');
}

export function mxDropiOrderMatchesProfile(row, journal, postalCatalog, products) {
    const profile = mxCustomerProfile(journal, row.phone);
    const { order } = prepareMxDropiOrder(profile, postalCatalog, products, row.mxOrder.reserve);
    return isDeepStrictEqual(order, row.mxOrder);
}

export function approveMxDropiOrder({ journal, reference, preparedAt, matchesProfile, now = Date.now }) {
    const row = findMxDropiOrder(journal, reference);
    if (!row) return { status: 404, error: 'Pedido mexicano não localizado.' };
    if (row.dropi) return { status: 409, error: 'Este pedido já teve uma tentativa de envio.' };
    if (!Number.isSafeInteger(preparedAt) || row.at !== preparedAt || !matchesProfile(row)) {
        return { status: 409, error: 'O pedido ou a ficha mudou. Confira e prepare o pedido novamente antes de aprovar.' };
    }
    if (!row.approvedAt) journal.save({ ...row, approvedAt: now() });
    return { approved: true };
}
