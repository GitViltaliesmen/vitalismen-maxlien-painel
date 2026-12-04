import fs from 'node:fs';
import { getEcuadorOffer } from './ecuadorProductService.js';

export const TURKESTERONE_META_DATASET_ID = '3807976662674915';
export const TURKESTERONE_META_PURCHASE_ROUTE = 'ec_turkesterone_purchase';
const tokenFile = '/opt/vitalismen-automacao/shared/secrets/meta-turkesterone-purchase.token';

const readProtectedToken = () => {
    let fd;
    try {
        fd = fs.openSync(tokenFile, fs.constants.O_RDONLY | fs.constants.O_NOFOLLOW);
        const file = fs.fstatSync(fd);
        if (!file.isFile() || file.uid !== 0 || (file.mode & 0o077) !== 0 || file.size > 1024) return '';
        const token = fs.readFileSync(fd, 'utf8').trim();
        return /^[A-Za-z0-9_.-]{40,1000}$/.test(token) ? token : '';
    } catch {
        return '';
    } finally {
        if (fd !== undefined) fs.closeSync(fd);
    }
};

export const isTurkesteroneMetaOrder = (order = {}) => order.tracking?.productKey === 'turkesterone_ec';

export const turkesteroneMetaPurchaseConfiguration = (env = process.env) => {
    const activeAt = Date.parse(env.META_TURKESTERONE_PURCHASE_ACTIVE_AT || '');
    if (!Number.isFinite(activeAt)) return { accessToken: '', activeAt, enabled: false };
    const accessToken = String(env.META_ACCESS_TOKEN_EC_TURKESTERONE || '').trim()
        || (env === process.env ? readProtectedToken() : '');
    return { accessToken, activeAt, enabled: Boolean(accessToken) };
};

export const turkesteroneMetaPurchaseEligible = (order, env = process.env) => {
    if (order.country !== 'EC' || !isTurkesteroneMetaOrder(order) || !order.confirmedAt) return false;
    const { activeAt, enabled } = turkesteroneMetaPurchaseConfiguration(env);
    const occurredAt = new Date(order.confirmedAt).getTime();
    if (!enabled || !Number.isFinite(occurredAt) || occurredAt < activeAt) return false;
    const offer = getEcuadorOffer({
        productKey: 'turkesterone_ec', priceCatalog: 'promotional', quantity: order.package?.quantity
    });
    return Boolean(offer && Math.abs(Number(order.total) - offer.total) < 0.005);
};

export const turkesteroneMetaPurchaseDestination = (order, env = process.env) => {
    const { accessToken } = turkesteroneMetaPurchaseConfiguration(env);
    const enabled = turkesteroneMetaPurchaseEligible(order, env);
    return {
        pixelId: enabled ? TURKESTERONE_META_DATASET_ID : null,
        accessToken: enabled ? accessToken : null,
        route: TURKESTERONE_META_PURCHASE_ROUTE
    };
};
