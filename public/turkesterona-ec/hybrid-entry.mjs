import {
    buildTurkesteroneEntryMessage,
    buildTurkesteroneVslEntryPayload
} from './lead-entry.js';

export const TURKESTERONE_HYBRID_PATH = '/turkesterona-ec/hibrido/';
export const TURKESTERONE_HYBRID_GREETING = 'Hola, quiero conocer la oferta de Turkesterone Híbrido en Ecuador.';
const legacyOfferMarker = 'Oferta: Turkesterone Híbrido';

export function buildTurkesteroneHybridEntry({ reference }) {
    const sourceUrl = 'https://plusmen.shop' + TURKESTERONE_HYBRID_PATH;
    const message = `${TURKESTERONE_HYBRID_GREETING}\nReferencia: ${reference}`;
    const url = new URL('https://wa.me/553171862958');
    url.searchParams.set('text', message);
    return {
        url: url.href,
        payload: {
            ...buildTurkesteroneVslEntryPayload({ reference, sourceUrl }),
            path: TURKESTERONE_HYBRID_PATH,
            message,
            vslEntryMessage: message
        }
    };
}

export function turkesteroneHybridEntryReference(message) {
    const lines = String(message || '').trim().split(/\r?\n/);
    const current = lines.length === 2 && lines[0] === TURKESTERONE_HYBRID_GREETING;
    const legacy = lines.length === 3 && lines[0] === buildTurkesteroneEntryMessage({}) && lines[1] === legacyOfferMarker;
    if (!current && !legacy) return '';
    return /^Referencia: (TKEC-[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12})$/.exec(lines.at(-1))?.[1] || '';
}
