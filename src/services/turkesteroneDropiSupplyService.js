export const TURKESTERONE_DROPI_PRODUCT_IDS = Object.freeze([111484, 121970, 110133]);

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
