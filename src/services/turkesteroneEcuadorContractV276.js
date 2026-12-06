import { getEcuadorOffer } from './ecuadorProductService.js';

export const TURKESTERONE_EC_KEY_V276 = 'turkesterone_ec';
export const TURKESTERONE_PRELEAD_WINDOW_MS = 24 * 60 * 60 * 1000;

export const turkesteroneVisitReference = (value = '') => {
    const reference = String(value || '').trim();
    return /^TKEC-[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/.test(reference)
        ? reference
        : '';
};

export const turkesteroneVisitKey = (reference = '') => {
    const validReference = turkesteroneVisitReference(reference);
    return validReference ? `EC:turkesterone:${validReference}` : '';
};

export const isTurkesteroneEcuadorRequestV276 = (text = '') => String(text || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .match(/(?:^|[^a-z0-9])(turkesterone|turkesterona)(?:$|[^a-z0-9])/) !== null
    || String(text || '').toLowerCase().includes(TURKESTERONE_EC_KEY_V276);

export const isTurkesteroneContactV276 = (contactState = {}) => {
    const metadata = contactState?.metadata || {};
    const draft = metadata.customerDraft || {};
    return [metadata.productKey, metadata.productName, metadata.vslProductKey, metadata.vslProductName,
        metadata.vslPath, metadata.vslSourceUrl, draft.productKey, draft.productName, draft.source]
        .some(isTurkesteroneEcuadorRequestV276);
};

export const turkesteroneLeadFieldsV276 = (text = '') => {
    const valueFor = (label) => {
        const match = String(text || '').match(new RegExp(`(?:^|\\n)[ \\t]*${label}[ \\t]*:[ \\t]*([^\\r\\n]*)`, 'i'));
        return String(match?.[1] || '').trim().slice(0, 120);
    };
    return {
        name: valueFor('Nombre'),
        city: valueFor('Ciudad'),
        province: valueFor('Provincia'),
        reference: valueFor('Referencia')
    };
};

export const verifiedTurkesteroneEntryReference = ({ text, country, provider, senderPhone, recovered } = {}) => {
    if (country !== 'EC' || provider !== 'baileys' || !/^593\d{9}$/.test(senderPhone) || recovered) return '';
    if (!/^Hola, quiero conocer la oferta de Turkesterone Ecuador\.[ \t]*\r?\n/i.test(String(text || '').trim())) return '';
    return turkesteroneVisitReference(turkesteroneLeadFieldsV276(text).reference);
};

export const buildTurkesteroneGreeting = (name = '') => {
    const firstName = String(name || '').trim().split(/\s+/, 1)[0];
    const safeName = /^[\p{L}\p{M}][\p{L}\p{M}'’-]{1,39}$/u.test(firstName) ? firstName : '';
    const hello = safeName ? `Hola, ${safeName}.` : 'Hola.';
    return `${hello} Te saluda Ana López, del equipo de la Dra. María Fernandes. Estoy aquí para ayudarte.`;
};

export const buildTurkesteronePriceReplyV276 = ({ productName = 'Turkesterone Ecuador' } = {}) => {
    const offers = [1, 2, 3, 6].map((quantity) => getEcuadorOffer({
        productKey: TURKESTERONE_EC_KEY_V276,
        priceCatalog: 'promotional',
        quantity
    })).filter(Boolean);
    if (offers.length !== 4) return '';
    return [
        `La oferta de ${productName} está disponible para Ecuador. La entrega se coordina por Servientrega y el pago contra entrega.`,
        '',
        'Precios promocionales:',
        ...offers.map((offer) => `• ${offer.quantity} ${offer.quantity === 1 ? 'frasco' : 'frascos'}: USD ${offer.total.toFixed(2)}`),
        '',
        '¿Cuántos frascos desea?'
    ].join('\n');
};
