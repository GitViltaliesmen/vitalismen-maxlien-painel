const DIRECT_VSL_ATTRIBUTION_WINDOW_MS = 72 * 60 * 60 * 1000;
const cleanLower = (value = '') => String(value || '').trim().toLowerCase();
const validDateMs = (value) => {
    const timestamp = new Date(value || '').getTime();
    return Number.isFinite(timestamp) ? timestamp : 0;
};

export const shouldDeferDirectInquiryToAuthoritativeVsl = ({ state = {}, productKey = '', nowMs = Date.now() } = {}) => {
    if (productKey === 'turkesterone_ec') return false;
    const metadata = state?.metadata || {};
    if (String(metadata.vslProductKey || '') !== productKey) return false;
    if (metadata.vslEntryPanelLead !== true && metadata.publicVslLeadEntry !== true) return false;
    const source = cleanLower(metadata.vslProductSource || metadata.productSource || '');
    if (['zapi_explicit_product_text', 'zapi_direct_product_text', 'client_direct_product_request'].includes(source)) return false;
    const attributionAt = validDateMs(
        metadata.vslEntryPanelLeadAt
        || metadata.metaAttributionBridge?.claimedAt
        || metadata.vslInboundAt
    );
    return Boolean(attributionAt && nowMs - attributionAt <= DIRECT_VSL_ATTRIBUTION_WINDOW_MS);
};
