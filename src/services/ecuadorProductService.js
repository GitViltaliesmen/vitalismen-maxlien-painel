const normalizeText = (value = '') => String(value || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();

const hasNitrixSignal = (value = '') => {
    const text = normalizeText(value);
    return /\b(nitrix|n_i_trix|n\s*i\s*trix|nitric|oxido\s+nitric|nitrico|oxide)\b/.test(text);
};

const hasVitPowerSignal = (value = '') => {
    const text = normalizeText(value);
    return /\b(vit[\s_-]*power|vit[\s_-]*powers|vitpower|vitpowers)\b/.test(text);
};

const hasTexUltraSignal = (value = '') => {
    const text = normalizeText(value);
    return /\b(tex[\s_-]*ultra|texultra)\b/.test(text);
};

const hasTurkesteroneSignal = (value = '') => /\b(turkesterone|turkesterona|turkest(?:erone|erona))\b/.test(normalizeText(value));

const extractEcuadorProductSignalTexts = (values = []) => values
    .flatMap((value) => {
        if (!value || typeof value !== 'object') return [value];
        return [
            value.productName,
            value.product,
            value.productKey,
            value.contentName,
            value.contentIds,
            value.package?.label,
            value.notes,
            value.entryReason,
            value.tracking?.productKey,
            value.tracking?.productName,
            value.tracking?.contentName,
            value.tracking?.contentIds,
            value.tracking?.sourceUrl,
            value.tracking?.utm_campaign,
            value.tracking?.utm_content,
            value.tracking?.utm_source
        ];
    })
    .filter(Boolean)
    .map((value) => (Array.isArray(value) ? value.join(' ') : String(value)));

export const ECUADOR_PRODUCTS = {
    vitPower: {
        key: 'vit_power_ec',
        name: 'Vit Power',
        displayName: 'Vit Power Ecuador',
        country: 'EC',
        enabled: true,
        tag: 'VIT_POWER_EC',
        media: '/media/sales/ec/vit_power.jpeg',
        vslOrigins: Object.freeze(['/m/', '/m']),
        contentName: 'Vit Power Ecuador',
        contentIds: ['vit_power_ec'],
        dropiName: 'VIT POWERS 1000ML COMUNIDAD',
        dropiUrl: 'https://app.dropi.ec/dashboard/product-details/103743/vit-powerss-1000-ml-x1-comunidad',
        dropiAliases: [
            'VIT POWERS 1000ML COMUNIDAD',
            'VIT POWERS 1000 ML X1 COMUNIDAD',
            'VIT POWERS 1000 ML X1 / COMUNIDAD',
            'VIT POWERSS 1000 ML X1 COMUNIDAD',
            'VIT POWERSS 1000 ML X1 / COMUNIDAD'
        ]
    },
    nitrix: {
        key: 'nitrix_ec',
        name: 'Nitrix Oxide Ecuador',
        displayName: 'Nitrix Oxide Ecuador',
        country: 'EC',
        enabled: true,
        tag: 'NITRIX_EC',
        media: '/media/sales/ec/nitrix_bottle.png',
        vslOrigins: Object.freeze([]),
        contentName: 'Nitrix Oxide Ecuador WhatsApp',
        contentIds: ['nitrix_oxide_ec'],
        dropiName: 'NITRIX',
        dropiAliases: [
            'NITRIX',
            'NITRIX OXIDE',
            'NITRIX OXIDO NITRICO',
            'OXIDO NITRICO',
            'NITRIC OXIDE'
        ]
    },
    texUltra: {
        key: 'tex_ultra_ec',
        name: 'Tex Ultra Ecuador',
        displayName: 'Tex Ultra Ecuador',
        country: 'EC',
        enabled: true,
        tag: 'TEX_ULTRA_EC',
        media: '/media/sales/ec/tex_ultra.png',
        vslOrigins: Object.freeze(['/protocolo-g', '/n/', '/n']),
        contentName: 'Tex Ultra Ecuador WhatsApp',
        contentIds: ['tex_ultra_ec'],
        defaultPriceCatalog: 'promotional',
        dropiName: 'TEXULTRA 120 CAP ENERGIA',
        dropiUrl: 'https://app.dropi.ec/dashboard/product-details/110681/texultra-120-cap-energia',
        dropiAliases: [
            'TEXULTRA 120 CAP ENERGIA',
            'TEX ULTRA 120 CAP ENERGIA',
            'TEX ULTRA'
        ]
    },
    turkesterone: {
        key: 'turkesterone_ec',
        name: 'Turkesterone Ecuador',
        displayName: 'Turkesterone Ecuador',
        country: 'EC',
        enabled: true,
        tag: 'TURKESTERONE_EC',
        media: '/media/sales/ec/turkesterone.png',
        vslOrigins: Object.freeze(['/turkesterona-ec/', '/turkesterona-ec']),
        contentName: 'Turkesterone Ecuador',
        contentIds: ['turkesterone_ec'],
        defaultPriceCatalog: 'promotional',
        dropiName: '',
        dropiUrl: '',
        dropiAliases: []
    }
};

// Estado sentinela: dado ausente nunca pode escolher silenciosamente um produto real.
// A chave vazia impede que esta entrada passe pelos guards de Meta/Dropi.
export const ECUADOR_UNKNOWN_PRODUCT = Object.freeze({
    key: '',
    name: 'Produto EC nao configurado',
    contentName: '',
    contentIds: Object.freeze([]),
    dropiName: '',
    dropiUrl: '',
    dropiAliases: Object.freeze([])
});

export const ECUADOR_PRICE_CATALOGS = Object.freeze({
    normal: Object.freeze({
        1: 39.99,
        2: 70.00,
        3: 95.99,
        6: 167.99
    }),
    promotional: Object.freeze({
        1: 35.99,
        2: 70.00,
        3: 80.99,
        6: 147.99
    })
});

export const getEcuadorProductInfoByKey = (productKey = '') => (
    Object.values(ECUADOR_PRODUCTS).find((product) => product.key === String(productKey || '').trim()) || null
);

export const ECUADOR_PRODUCT_KEYS = Object.freeze(
    Object.values(ECUADOR_PRODUCTS).map((product) => product.key)
);

export const isEcuadorProductKey = (value = '') => (
    ECUADOR_PRODUCT_KEYS.includes(String(value || '').trim().toLowerCase())
);

const normalizeVslOrigin = (value = '') => {
    const raw = String(value || '').trim().toLowerCase();
    if (!raw) return '';
    try {
        const parsed = new URL(raw, 'https://ec.maxlien.shop');
        return parsed.pathname.replace(/\/+$/, '') || '/';
    } catch {
        return raw.split(/[?#]/, 1)[0].replace(/\/+$/, '') || '/';
    }
};

export const ecuadorProductForVslOrigin = (...values) => {
    const normalizedOrigins = values.map(normalizeVslOrigin).filter(Boolean);
    for (const product of Object.values(ECUADOR_PRODUCTS)) {
        const knownOrigins = (product.vslOrigins || []).map(normalizeVslOrigin);
        if (normalizedOrigins.some((origin) => knownOrigins.includes(origin))) return product;
    }
    return null;
};

export const normalizeEcuadorPriceCatalog = (value = '') => {
    const normalized = normalizeText(value).replace(/[^a-z0-9]+/g, '_');
    if (['promotional', 'promocional', 'promo', 'recovery', 'recuperacao'].includes(normalized)) {
        return 'promotional';
    }
    if (['normal', 'original', 'regular'].includes(normalized)) return 'normal';
    return '';
};

export const getEcuadorOffer = ({
    productKey = '',
    priceCatalog = 'normal',
    quantity = 0
} = {}) => {
    const product = getEcuadorProductInfoByKey(productKey);
    const catalogKey = normalizeEcuadorPriceCatalog(priceCatalog);
    const normalizedQuantity = Number.parseInt(String(quantity || ''), 10);
    const total = ECUADOR_PRICE_CATALOGS[catalogKey]?.[normalizedQuantity];
    if (!product || !Number.isFinite(total)) return null;
    return Object.freeze({
        productKey: product.key,
        productName: product.name,
        priceCatalog: catalogKey,
        quantity: normalizedQuantity,
        total,
        unitPrice: total / normalizedQuantity
    });
};

export const findEcuadorOfferByTotal = ({
    productKey = '',
    quantity = 0,
    total = 0
} = {}) => {
    const numericTotal = Number(total || 0);
    return ['normal', 'promotional']
        .map((priceCatalog) => getEcuadorOffer({ productKey, priceCatalog, quantity }))
        .find((offer) => offer && Math.abs(offer.total - numericTotal) < 0.005) || null;
};

export const listEcuadorDropiProducts = () => Object.values(ECUADOR_PRODUCTS).map((product) => ({
    key: product.key,
    name: product.name,
    dropiName: product.dropiName,
    dropiUrl: product.dropiUrl || '',
    prices: ECUADOR_PRICE_CATALOGS
}));

export const detectExplicitEcuadorProductKey = (...values) => {
    const signalTexts = extractEcuadorProductSignalTexts(values);
    const haystack = signalTexts.join(' | ');
    const markerKey = haystack.match(/\[DROPI_PRODUCT\]\s*key=([^;\s|]+)/i)?.[1] || '';
    const markerProduct = getEcuadorProductInfoByKey(markerKey);
    if (markerProduct) return markerProduct.key;
    const structuredKeys = values.flatMap((value) => {
        if (!value || typeof value !== 'object') return [];
        return [value.productKey, value.tracking?.productKey].filter(Boolean);
    });
    for (const structuredKey of structuredKeys) {
        const structuredProduct = getEcuadorProductInfoByKey(structuredKey);
        if (structuredProduct) return structuredProduct.key;
    }
    const hasExplicitNitrixKey = signalTexts.some((value) => normalizeText(value).includes('nitrix_ec') || normalizeText(value).includes('nitrix_oxide_ec'));
    const hasExplicitVitPowerKey = signalTexts.some((value) => normalizeText(value).includes('vit_power_ec'));
    const hasExplicitTexUltraKey = signalTexts.some((value) => normalizeText(value).includes('tex_ultra_ec'));
    const hasExplicitTurkesteroneKey = signalTexts.some((value) => normalizeText(value).includes('turkesterone_ec'));

    if (hasExplicitTurkesteroneKey || hasTurkesteroneSignal(haystack)) return ECUADOR_PRODUCTS.turkesterone.key;
    if (hasExplicitTexUltraKey || hasTexUltraSignal(haystack)) return ECUADOR_PRODUCTS.texUltra.key;
    if (hasExplicitNitrixKey) return ECUADOR_PRODUCTS.nitrix.key;
    if (hasExplicitVitPowerKey || hasVitPowerSignal(haystack)) return ECUADOR_PRODUCTS.vitPower.key;
    if (hasNitrixSignal(haystack)) return ECUADOR_PRODUCTS.nitrix.key;
    return '';
};

export const validateExplicitEcuadorProductSelection = ({
    productKey = '',
    identifiers = []
} = {}) => {
    const requestedKey = String(productKey || '').trim();
    const requestedProduct = requestedKey ? getEcuadorProductInfoByKey(requestedKey) : null;
    if (requestedKey && !requestedProduct) {
        return {
            ok: false,
            reason: 'invalid_product_key',
            product: ECUADOR_UNKNOWN_PRODUCT,
            detectedKeys: []
        };
    }

    const detectedKeys = new Set();
    if (requestedProduct) detectedKeys.add(requestedProduct.key);
    for (const identifier of identifiers) {
        const text = normalizeText(identifier);
        if (!text) continue;
        if (text.includes('tex_ultra_ec') || hasTexUltraSignal(text)) {
            detectedKeys.add(ECUADOR_PRODUCTS.texUltra.key);
        }
        if (text.includes('nitrix_ec') || text.includes('nitrix_oxide_ec') || hasNitrixSignal(text)) {
            detectedKeys.add(ECUADOR_PRODUCTS.nitrix.key);
        }
        if (text.includes('vit_power_ec') || hasVitPowerSignal(text)) {
            detectedKeys.add(ECUADOR_PRODUCTS.vitPower.key);
        }
        if (text.includes('turkesterone_ec') || hasTurkesteroneSignal(text)) {
            detectedKeys.add(ECUADOR_PRODUCTS.turkesterone.key);
        }
    }

    const keys = [...detectedKeys];
    if (!keys.length) {
        return {
            ok: false,
            reason: 'missing_explicit_product',
            product: ECUADOR_UNKNOWN_PRODUCT,
            detectedKeys: []
        };
    }
    if (keys.length > 1) {
        return {
            ok: false,
            reason: 'conflicting_product_identifiers',
            product: ECUADOR_UNKNOWN_PRODUCT,
            detectedKeys: keys
        };
    }
    return {
        ok: true,
        reason: '',
        product: getEcuadorProductInfoByKey(keys[0]) || ECUADOR_UNKNOWN_PRODUCT,
        detectedKeys: keys
    };
};

export const resolveEcuadorProductInfo = (...values) => {
    const productKey = detectExplicitEcuadorProductKey(...values);
    if (!productKey) return ECUADOR_UNKNOWN_PRODUCT;
    return getEcuadorProductInfoByKey(productKey) || ECUADOR_UNKNOWN_PRODUCT;
};

export const selectEcuadorPanelProductInfo = ({
    customerDraft = {},
    order = null,
    vslProductKey = '',
    latestTexts = [],
    metadata = {}
} = {}) => {
    // A ficha e' a fonte estruturada que recebe tanto a origem da VSL quanto
    // uma escolha manual posterior do atendente. Texto livre so entra como
    // fallback para nao trocar o produto por uma mencao casual na conversa.
    const structuredCandidates = [
        detectExplicitEcuadorProductKey(customerDraft || {}),
        detectExplicitEcuadorProductKey(order || {}),
        getEcuadorProductInfoByKey(vslProductKey)?.key || ''
    ];
    const structuredProductKey = structuredCandidates.find(Boolean);
    if (structuredProductKey) return getEcuadorProductInfoByKey(structuredProductKey);

    const latestTextProductKey = detectExplicitEcuadorProductKey(...latestTexts);
    if (latestTextProductKey) return getEcuadorProductInfoByKey(latestTextProductKey);

    return resolveEcuadorProductInfo(customerDraft || {}, metadata || {});
};

export const ecuadorPackageLabel = (productInfo, quantity) => {
    const product = productInfo?.name || ECUADOR_UNKNOWN_PRODUCT.name;
    const qty = Number(quantity || 0) || 0;
    if (!qty) return `${product} sem quantidade`;
    return `${product} ${qty} frasco${qty > 1 ? 's' : ''}`;
};

export const ecuadorProductMetadata = (productInfo) => {
    const explicitProduct = getEcuadorProductInfoByKey(productInfo?.key);
    return explicitProduct ? {
        productKey: explicitProduct.key,
        productName: explicitProduct.name,
        contentName: explicitProduct.contentName,
        contentIds: explicitProduct.contentIds
    } : {
        productKey: '',
        productName: '',
        contentName: '',
        contentIds: []
    };
};
