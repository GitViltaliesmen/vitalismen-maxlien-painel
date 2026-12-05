const datasetId = '3807976662674915';
const consent = document.querySelector('#checkout-measurement-consent');
const form = document.querySelector('#lead-form');
let pixel;
let sent = false;
let sdkLoading;

function getPixel() {
    if (pixel) return window.fbq === pixel ? pixel : undefined;
    if (window.fbq || window._fbq) return undefined;

    pixel = function (...args) {
        if (pixel.callMethod) pixel.callMethod(...args);
        else pixel.queue.push(args);
    };
    pixel.queue = [];
    pixel.push = pixel;
    pixel.loaded = true;
    pixel.version = '2.0';
    window.fbq = window._fbq = pixel;
    pixel('set', 'autoConfig', false, datasetId);
    pixel('consent', 'grant');
    pixel('init', datasetId);

    const sdk = document.createElement('script');
    sdk.async = true;
    sdk.src = 'https://connect.facebook.net/en_US/fbevents.js';
    sdkLoading = new Promise(resolve => {
        const settled = () => {
            sdkLoading = undefined;
            resolve();
        };
        sdk.addEventListener('load', settled, { once: true });
        sdk.addEventListener('error', settled, { once: true });
    });
    document.head.append(sdk);
    return pixel;
}

if (consent && form) {
    form.addEventListener('turkesterone:checkout-same-tab', event => {
        if (!consent.checked || !sent || !sdkLoading || typeof event.detail !== 'function') return;
        // A navegação imediata descartaria a fila do SDK enquanto ele carrega.
        event.preventDefault();
        let timeout;
        const deadline = new Promise(resolve => { timeout = window.setTimeout(resolve, 650); });
        void Promise.race([sdkLoading, deadline]).then(() => {
            window.clearTimeout(timeout);
            event.detail();
        });
    });
    consent.addEventListener('change', () => {
        if (consent.checked) {
            const existing = pixel;
            const active = getPixel();
            if (active && existing) active('consent', 'grant');
        } else if (pixel && window.fbq === pixel) {
            pixel('consent', 'revoke');
        }
    });
    form.addEventListener('turkesterone:checkout-start', ({ detail }) => {
        if (!consent.checked || sent || typeof detail !== 'string' ||
            !/^TKEC-[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(detail)) return;
        try {
            const active = getPixel();
            if (!active) return;
            active('trackSingle', datasetId, 'InitiateCheckout', {}, { eventID: detail });
            sent = true;
        } catch {
            // The WhatsApp handoff and prelead continue if the SDK fails.
        }
    });
}
