import { MX_OFFERS } from './mxCustomerWorkflow.js';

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
        .map((row) => ({ ...row.mxOrder, reference: row.reference, state: row.dropi?.state || 'prepared', dropiId: row.dropi?.id }))
        .reverse();
}
