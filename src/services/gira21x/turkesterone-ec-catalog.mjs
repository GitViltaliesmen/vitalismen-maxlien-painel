export const TURKESTERONE_EC_HYBRID_SKU = 'SKU_TURKESTERONE_EC';
export const TURKESTERONE_EC_HYBRID_PRODUCT = Object.freeze({
    key: 'turkesterone_ec',
    name: 'Turkesterone'
});

const kits = Object.freeze({
    OFFER_INICIO_X1_HYB: Object.freeze({ quantity: 1, codMinor: 4999, cardMinor: 4499 }),
    OFFER_EVOLUCION_X2_HYB: Object.freeze({ quantity: 2, codMinor: 7999, cardMinor: 7199 }),
    OFFER_DOMINIO_X3_HYB: Object.freeze({ quantity: 3, codMinor: 10999, cardMinor: 9899 }),
    OFFER_COMPLETO_X6_HYB: Object.freeze({ quantity: 6, codMinor: 18999, cardMinor: 17099 })
});

const stripeProductId = 'prod_VsRKzezYAXWnCe';
const stripePrices = Object.freeze({
    OFFER_INICIO_X1_HYB: 'price_1UqgSBR85KEvVEbCUg1sElUq',
    OFFER_EVOLUCION_X2_HYB: 'price_1UqgUbR85KEvVEbCcCQwwe50',
    OFFER_DOMINIO_X3_HYB: 'price_1UqgVAR85KEvVEbC7Kyl5Ph4',
    OFFER_COMPLETO_X6_HYB: 'price_1UqgVZR85KEvVEbCwzg7Iccu'
});

export function turkesteroneEcHybridKit(offerId) {
    return Object.hasOwn(kits, offerId) ? kits[offerId] : null;
}

export function turkesteroneEcStripePrice(offerId, sku) {
    const kit = turkesteroneEcHybridKit(offerId);
    if (sku !== TURKESTERONE_EC_HYBRID_SKU || !kit) return null;
    return {
        offerId,
        productId: stripeProductId,
        priceId: stripePrices[offerId],
        amountMinor: kit.cardMinor,
        physicalQuantity: kit.quantity,
        currency: 'usd',
        billing: 'one_time',
        country: 'EC'
    };
}

export function turkesteroneEcHybridPanelFields(lead) {
    if (!lead?.reference || !['ready_for_attendance', 'origin_unconfirmed'].includes(lead.status)) return {};
    return { turkesteroneHybridLead: { reference: lead.reference, status: lead.status, kits: Object.values(kits) } };
}
