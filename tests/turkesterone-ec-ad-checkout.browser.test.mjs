import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { chromium, devices } from 'playwright';

const fixture = new URL('../public/turkesterona-ec/', import.meta.url);
const renderer = new URL('../ops/publications/turkesterona-ec-layout/render-ad.mjs', import.meta.url);
const pageUrl = 'https://plusmen.test/turkesterona-ec/anuncio/';
const html = process.env.EC_AD_PUBLIC_HTML
    ? await readFile(process.env.EC_AD_PUBLIC_HTML, 'utf8')
    : execFileSync(process.execPath, [fileURLToPath(renderer), fileURLToPath(new URL('index.html', fixture))], { encoding: 'utf8' });
const mxHtml = await readFile(process.env.MX_PUBLIC_HTML || new URL('../public/turkesterona-mx/index.html', import.meta.url), 'utf8');
const mxEntry = await readFile(new URL('../public/turkesterona-mx/lead-entry.js', import.meta.url), 'utf8');
const [entryScript, measurementScript] = await Promise.all(
    ['lead-entry.js', 'checkout-measurement.js'].map(name => readFile(new URL(name, fixture), 'utf8'))
);

async function openCheckout(browser, { blockPixel = false, popupBlocked = false, holdSdk = null } = {}) {
    const page = await browser.newPage(devices['iPhone 13']);
    const deliveries = { sdk: 0, prelead: [] };
    await page.addInitScript(blocked => {
        window.open = () => blocked ? null : ({ location: { replace(url) { window.whatsAppDraft = url; } } });
    }, popupBlocked);
    await page.route('**/*', async route => {
        const url = new URL(route.request().url());
        if (url.href === pageUrl) return route.fulfill({ contentType: 'text/html', body: html });
        if (url.pathname.endsWith('/lead-entry.js')) return route.fulfill({ contentType: 'application/javascript', body: entryScript });
        if (url.pathname.endsWith('/checkout-measurement.js')) return route.fulfill({ contentType: 'application/javascript', body: measurementScript });
        if (url.hostname === 'connect.facebook.net') {
            deliveries.sdk += 1;
            if (blockPixel) return route.abort('blockedbyclient');
            if (holdSdk) await holdSdk;
            return route.fulfill({ contentType: 'application/javascript', body: `
                window.pixelFixtureLoaded = true;
                if (window.fbq.queue.some(([command]) => command === 'trackSingle')) {
                    fetch('/qa-pixel-dispatch', { keepalive: true }).catch(() => {});
                }
            ` });
        }
        if (url.pathname === '/qa-pixel-dispatch') return route.fulfill({ body: '' });
        if (url.hostname === 'wa.me') return route.fulfill({ body: 'WhatsApp fixture' });
        if (url.pathname === '/api/whatsapp/vsl-entry') {
            deliveries.prelead.push(route.request().postDataJSON());
            return route.fulfill({ json: { accepted: true, productKey: 'turkesterone_ec', panelLead: { prelead: true } } });
        }
        if (url.pathname.endsWith('/player.js')) {
            return route.fulfill({ contentType: 'application/javascript', body: `
                const player = document.querySelector('vturb-smartplayer');
                player.onTime = (seconds, callback) => {
                    window.advancePlayer = at => { if (at >= seconds) callback(); };
                };
                player.dispatchEvent(new Event('player:ready'));
            ` });
        }
        return route.abort();
    });
    await page.goto(pageUrl);
    assert.equal(await page.locator('#offer-info').isVisible(), false);
    await page.waitForFunction(() => typeof window.advancePlayer === 'function');
    await page.evaluate(() => window.advancePlayer(2219));
    assert.equal(await page.getByRole('button', { name: 'Consultar la oferta' }).isVisible(), false);
    await page.evaluate(() => window.advancePlayer(2220));
    await page.getByRole('button', { name: 'Consultar la oferta' }).click();
    return { page, deliveries };
}

async function submit(page) {
    await page.getByRole('button', { name: 'Continuar por WhatsApp' }).click();
    await page.getByText('Sus datos quedaron registrados.', { exact: false }).waitFor();
    const draft = new URL(await page.evaluate(() => window.whatsAppDraft));
    assert.equal(draft.origin, 'https://wa.me');
    assert.equal(draft.pathname, '/553171862958');
    return draft.searchParams.get('text');
}

test('o anúncio envia um InitiateCheckout consentido, com a referência do pré-lead e sem os campos do formulário', async () => {
    const browser = await chromium.launch();
    try {
        const { page, deliveries } = await openCheckout(browser);
        assert.equal(deliveries.sdk, 0);
        await page.locator('[name="name"]').fill('Nombre de prueba');
        await page.locator('#checkout-measurement-consent').check();
        await page.waitForFunction(() => window.pixelFixtureLoaded);
        const draft = await submit(page);
        await page.locator('#lead-form').evaluate(form => form.dispatchEvent(new CustomEvent('turkesterone:checkout-start', {
            detail: 'TKEC-98000000-0000-4000-8000-000000000001'
        })));
        const commands = await page.evaluate(() => window.fbq.queue);
        const [{ reference, skipMeta }] = deliveries.prelead;
        assert.ok(draft.includes(reference));
        assert.equal(skipMeta, true);
        assert.equal(deliveries.sdk, 1);
        assert.equal(commands.some(([command]) => command === 'track'), false);
        assert.deepEqual(commands.filter(([command]) => command === 'trackSingle'), [
            ['trackSingle', '3807976662674915', 'InitiateCheckout', {}, { eventID: reference }]
        ]);
    } finally {
        await browser.close();
    }
});

test('computador e tablet mostram a mesma oferta local com acesso ao WhatsApp e sem carregar VTurb', async () => {
    const browser = await chromium.launch();
    try {
        for (const profile of [{ viewport: { width: 1440, height: 900 } }, devices['iPad Mini']]) {
            const page = await browser.newPage(profile);
            const playerRequests = [];
            await page.route('**/*', route => {
                const { pathname, hostname } = new URL(route.request().url());
                if (hostname.endsWith('.converteai.net')) playerRequests.push(pathname);
                if (pathname === '/turkesterona-ec/anuncio/') return route.fulfill({ contentType: 'text/html', body: html });
                if (pathname === '/turkesterona-mx/') return route.fulfill({ contentType: 'text/html', body: mxHtml });
                if (pathname.endsWith('/lead-entry.js')) return route.fulfill({ contentType: 'application/javascript', body: pathname.includes('turkesterona-mx') ? mxEntry : entryScript });
                if (pathname.endsWith('/checkout-measurement.js')) return route.fulfill({ contentType: 'application/javascript', body: measurementScript });
                return route.abort();
            });
            for (const [url, country] of [[pageUrl, 'Ecuador'], ['https://plusmen.test/turkesterona-mx/', 'México']]) {
                await page.goto(url);
                await page.locator('#offer-info').getByRole('heading', { name: `Turkesterone ${country}` }).waitFor();
                assert.equal(await page.locator('vturb-smartplayer').count(), 0);
                await page.getByRole('button', { name: 'Consultar la oferta' }).click();
                await page.getByRole('button', { name: 'Continuar por WhatsApp' }).waitFor();
            }
            assert.deepEqual(playerRequests, []);
            await page.close();
        }
    } finally {
        await browser.close();
    }
});

test('um bloqueador do Pixel não atrasa o cadastro nem a abertura do WhatsApp', async () => {
    const browser = await chromium.launch();
    try {
        const { page, deliveries } = await openCheckout(browser, { blockPixel: true });
        await page.locator('#checkout-measurement-consent').check();
        const draft = await submit(page);
        assert.ok(draft.includes(deliveries.prelead[0].reference));
        assert.equal(deliveries.sdk, 1);
    } finally {
        await browser.close();
    }
});

test('sem consentimento ou após revogação, cadastrar e continuar para WhatsApp não dispara checkout', async () => {
    const browser = await chromium.launch();
    try {
        for (const revoke of [false, true]) {
            const { page, deliveries } = await openCheckout(browser);
            if (revoke) {
                await page.locator('#checkout-measurement-consent').check();
                await page.waitForFunction(() => window.pixelFixtureLoaded);
                await page.locator('#checkout-measurement-consent').uncheck();
            }
            await submit(page);
            const commands = await page.evaluate(() => window.fbq?.queue || []);
            assert.equal(commands.some(([command]) => command === 'trackSingle'), false);
            assert.equal(deliveries.sdk, revoke ? 1 : 0);
            await page.close();
        }
    } finally {
        await browser.close();
    }
});

test('com popup bloqueado, a mesma aba espera o SDK consentido sem perder o destino', async () => {
    const browser = await chromium.launch();
    let releaseSdk;
    const holdSdk = new Promise(resolve => { releaseSdk = resolve; });
    try {
        const { page } = await openCheckout(browser, { popupBlocked: true, holdSdk });
        await page.locator('#checkout-measurement-consent').check();
        const seen = [];
        page.on('request', request => {
            const url = request.url();
            if (url.includes('/qa-pixel-dispatch')) seen.push('pixel');
            if (url.startsWith('https://wa.me/')) seen.push('whatsapp');
        });
        await page.getByRole('button', { name: 'Continuar por WhatsApp' }).click();
        assert.equal(page.url(), pageUrl);
        assert.deepEqual(seen, []);
        releaseSdk();
        await page.waitForURL(url => url.hostname === 'wa.me');
        assert.deepEqual(seen, ['pixel', 'whatsapp']);
    } finally {
        releaseSdk();
        await browser.close();
    }
});

test('a mesma aba abre o WhatsApp mesmo quando o SDK consentido nunca responde', async () => {
    const browser = await chromium.launch();
    let releaseSdk;
    const holdSdk = new Promise(resolve => { releaseSdk = resolve; });
    try {
        const { page } = await openCheckout(browser, { popupBlocked: true, holdSdk });
        await page.locator('#checkout-measurement-consent').check();
        await page.getByRole('button', { name: 'Continuar por WhatsApp' }).click();
        await page.waitForURL(url => url.hostname === 'wa.me', { timeout: 2500 });
    } finally {
        releaseSdk();
        await browser.close();
    }
});
