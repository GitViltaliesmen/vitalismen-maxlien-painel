export const TURKESTERONE_DROPI_PRODUCT_IDS = Object.freeze([111484, 121970, 110133]);
export const TURKESTERONE_DROPI_NOT_READY = 'turkesterone_dropi_product_not_ready';

const isPositiveInteger = (value) => Number.isSafeInteger(value) && value > 0;

export const resolveTurkesteroneDropiWarehouses = (env = process.env) => {
    if (env.DROPPI_EC_TURKESTERONE_PRODUCT_ENABLED !== 'true') return null;
    try {
        const profiles = JSON.parse(env.DROPPI_EC_TURKESTERONE_WAREHOUSES || '{}');
        const ordered = TURKESTERONE_DROPI_PRODUCT_IDS.map((productId) => {
            const profile = profiles?.[productId];
            if (!isPositiveInteger(profile?.warehouseId) || !isPositiveInteger(profile?.originCityId)
                || typeof profile.warehouseName !== 'string' || !profile.warehouseName.trim()) return null;
            return {
                productId,
                warehouseId: profile.warehouseId,
                originCityId: profile.originCityId,
                warehouseName: profile.warehouseName.trim()
            };
        });
        return ordered.every(Boolean) ? ordered : null;
    } catch {
        return null;
    }
};

export const selectTurkesteroneDropiSupply = ({ products, warehouses, quantity }) => {
    if (![1, 2, 3, 6].includes(quantity)) return { reason: 'TURKESTERONE_KIT_INVALID' };
    for (const warehouseProfile of warehouses) {
        const candidates = products.filter((item) => Number(item?.id) === warehouseProfile.productId);
        if (candidates.length !== 1) return { reason: 'TURKESTERONE_CATALOG_ENTRY_UNVERIFIED' };
        const [catalogProduct] = candidates;
        if (String(catalogProduct.type || '').toUpperCase() !== 'SIMPLE'
            || catalogProduct.variations?.length > 0) return { reason: 'TURKESTERONE_CATALOG_VARIATION_UNVERIFIED' };
        const inventories = (Array.isArray(catalogProduct.warehouse_product) ? catalogProduct.warehouse_product : [])
            .filter((item) => Number(item?.warehouse_id) === warehouseProfile.warehouseId);
        const stock = inventories[0]?.stock;
        if (inventories.length !== 1 || (typeof stock !== 'number' && !/^\d+$/.test(stock ?? ''))
            || !Number.isSafeInteger(Number(stock)) || Number(stock) < 0) {
            return { reason: 'TURKESTERONE_WAREHOUSE_STOCK_UNVERIFIED' };
        }
        if (Number(stock) >= quantity) return { catalogProduct, warehouseProfile, warehouseInventory: inventories[0] };
    }
    return { reason: 'AUTHORITATIVE_WAREHOUSE_STOCK_NOT_AVAILABLE' };
};

export function canReauthorizeTurkesteroneDropi(order, shipment, env = process.env) {
    const recovery = shipment?.raw?.fulfillmentRecoveryV254;
    const lastPayload = shipment?.raw?.latestDroppiPayload;
    return order?.country === 'EC' && order.status === 'confirmed' && order.tracking?.productKey === 'turkesterone_ec'
        && order.dropiDispatchV252?.status === 'review' && order.dropiDispatchV252.reason === TURKESTERONE_DROPI_NOT_READY
        && !order.dropiOrderId && !order.trackingNumber && shipment?.orderId === order.orderId
        && shipment.review?.reviewReason === 'dropi_preflight_failed' && recovery?.state === 'awaiting_data'
        && recovery.lifecycle == null && lastPayload?.status === 'created' && !lastPayload.dropiOrderId && !lastPayload.trackingNumber
        && !shipment.raw?.manualDropiOrderId && !shipment.raw?.droppiOrder && !shipment.logistics?.trackingNumber
        && !shipment.automation?.submittedToDroppiAt && !(+new Date(shipment.automation?.submitLockedUntil || 0) > Date.now())
        && Boolean(resolveTurkesteroneDropiWarehouses(env));
}
