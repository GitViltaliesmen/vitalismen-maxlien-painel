export const TURKESTERONE_EC_PRODUCT_KEY = 'turkesterone_ec';
// Plusmen proxies this exact path to the EC bot. Same-origin avoids a browser
// CORS preflight becoming a hard dependency for a customer's WhatsApp message.
export const TURKESTERONE_EC_VSL_ENTRY_API_URL = '/api/whatsapp/vsl-entry';

export const buildTurkesteroneEntryMessage = ({ name = '', city = '', province = '', reference = '' } = {}) => {
  const details = [
    ['Nombre', name],
    ['Ciudad', city],
    ['Provincia', province],
    ['Referencia', reference]
  ].map(([label, value]) => [label, String(value).trim()])
    .filter(([, value]) => value)
    .map(([label, value]) => `${label}: ${value}`);
  return ['Hola, quiero conocer la oferta de Turkesterone Ecuador.', ...details].join('\n');
};

export const buildTurkesteroneVslEntryPayload = ({
  name = '', city = '', province = '', reference = '', sourceUrl = '', referrer = '',
  search = '', userAgent = ''
} = {}) => {
  const params = new URLSearchParams(search);
  const tracking = Object.fromEntries(
    ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term', 'fbclid'].map((key) => [key, params.get(key) || ''])
  );
  return {
    country: 'EC',
    productKey: TURKESTERONE_EC_PRODUCT_KEY,
    productName: 'Turkesterone Ecuador',
    page: 'turkesterona-ec',
    path: '/turkesterona-ec/',
    funnel: 'TURKESTERONE_EC',
    intent: 'whatsapp_click',
    clicked: true,
    formVisible: true,
    skipMeta: true,
    customerName: String(name).trim(),
    city: String(city).trim(),
    province: String(province).trim(),
    reference: String(reference).trim(),
    visitorId: String(reference).trim(),
    message: buildTurkesteroneEntryMessage({ name, city, province, reference }),
    vslEntryMessage: buildTurkesteroneEntryMessage({ name, city, province, reference }),
    event_source_url: String(sourceUrl),
    referrer: String(referrer),
    client_user_agent: String(userAgent),
    ...tracking
  };
};

export const isTurkesteronePreleadRegistered = ({ httpOk = false, result = {} } = {}) => httpOk
  && result.accepted === true
  && result.ignored !== true
  && result.productKey === TURKESTERONE_EC_PRODUCT_KEY
  && (result.panelLead?.prelead === true || result.panelLead?.alreadyClaimed === true);

export const openTurkesteroneWhatsAppDraft = ({ url = '', windowApi = globalThis.window } = {}) => {
  if (!url || !windowApi) return 'unavailable';

  let tab = null;
  try {
    tab = windowApi.open('about:blank', '_blank');
  } catch {
    tab = null;
  }

  if (tab) {
    try {
      tab.opener = null;
      tab.location.replace(url);
      return 'new_tab';
    } catch {
      try { tab.close?.(); } catch {}
    }
  }

  windowApi.location.assign(url);
  return 'same_tab';
};
