import assert from 'node:assert/strict';
import { test } from 'node:test';
import { chromium } from 'playwright';

test('avisa sobre a queda e gera o QR somente pela ação em Conexões', async () => {
    const browser = await chromium.launch();
    try {
        const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
        const qr = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMB/SHUXJ0AAAAASUVORK5CYII=';
        let state = 'connected';
        const actions = [];
        const scripts = ['inbox.js', 'inbox.css', 'funnel-library.js', 'orders.js'];
        await page.addInitScript(() => localStorage.setItem('vitalismen_admin_token', 'preview-fixture'));
        await page.route('https://mx-preview.test/**', async (route) => {
            const { pathname } = new URL(route.request().url());
            if (pathname === '/mx-inbox/') return route.fulfill({ path: 'public/mx-inbox/index.html' });
            if (scripts.some((file) => pathname === `/mx-inbox/${file}`)) return route.fulfill({ path: `public${pathname}` });
            if (pathname === '/api/mx-inbox/status') {
                if (state === 'unavailable') return route.fulfill({ status: 503, json: {} });
                return route.fulfill({ json: { connection: state, qr: state === 'pairing' ? qr : '' } });
            }
            if (pathname === '/api/mx-inbox/chats') return route.fulfill({ json: [] });
            if (route.request().method() === 'POST') {
                actions.push(pathname);
                state = 'pairing';
                return route.fulfill({ status: 202 });
            }
            return route.fulfill({ status: 404 });
        });

        await page.goto('https://mx-preview.test/mx-inbox/');
        const status = page.locator('#status');
        const connections = page.getByRole('button', { name: 'Conexões', exact: true });
        const shortcut = page.getByRole('button', { name: 'Abrir Conexões' });
        const refresh = page.getByRole('button', { name: 'Atualizar' });
        const image = page.getByAltText('QR de vínculo exclusivo do WhatsApp México');
        await status.getByText('WhatsApp México conectado, final 8416.').waitFor();
        assert.equal(await shortcut.isVisible(), false);

        state = 'reconnecting';
        await refresh.click();
        await status.getByText('Restabelecendo a sessão do final 8416…').waitFor();
        assert.equal(await shortcut.isVisible(), false);

        state = 'logged_out';
        await page.locator('[data-tone="offline"]').getByText(/WhatsApp México desconectado/).waitFor({ timeout: 7500 });
        assert.deepEqual(actions, []);
        await shortcut.click();
        assert.equal(await connections.getAttribute('aria-expanded'), 'true');
        assert.equal(await image.isVisible(), false);
        await page.getByRole('button', { name: 'Gerar novo QR para o final 8416' }).click();
        await image.waitFor();
        assert.deepEqual(actions, ['/api/mx-inbox/relink']);
        assert.equal(await image.getAttribute('src'), qr);

        await connections.click();
        assert.equal(await image.isVisible(), false);
        await refresh.click();
        await status.getByText(/QR disponível/).waitFor();
        assert.equal(await connections.getAttribute('aria-expanded'), 'false');
        await shortcut.click();
        await image.waitFor();

        state = 'connected';
        await refresh.click();
        await status.getByText('WhatsApp México conectado, final 8416.').waitFor();
        assert.equal(await shortcut.isVisible(), false);
        assert.equal(await image.getAttribute('src'), null);

        state = 'unavailable';
        await refresh.click();
        await status.getByText(/Não foi possível confirmar/).waitFor();
        assert.equal(await shortcut.isVisible(), false);
        assert.deepEqual(actions, ['/api/mx-inbox/relink']);
    } finally {
        await browser.close();
    }
});

test('atualiza cada país na própria aba e volta ao México após renovar o login', async () => {
    const browser = await chromium.launch();
    const origin = 'https://mx-preview.test';
    const ecPath = `${origin}/qr.html`;
    const mxPath = `${origin}/mx-inbox/`;
    const ecFixture = `<!doctype html><title>Equador</title>
        <select id="countryFilter"><option value="EC">Equador</option><option value="MX">México</option></select>
        <section id="dashboard" class="hidden"></section>
        <button id="test-login">Entrar</button>
        <script src="/mx-inbox/country-switch.js" defer></script>
        <script>
        // The shared panel persists its successful login before showing the dashboard.
        document.getElementById('test-login').onclick = () => {
            localStorage.setItem('vitalismen_admin_token', 'renovado-admin');
            document.getElementById('dashboard').classList.remove('hidden');
        };
        </script>`;
    try {
        const context = await browser.newContext();
        const authChecks = [];
        let allowMexico = false;
        await context.route(`${origin}/**`, async (route) => {
            const { pathname } = new URL(route.request().url());
            if (pathname === '/qr.html') return route.fulfill({ contentType: 'text/html', body: ecFixture });
            if (pathname === '/mx-inbox/') return route.fulfill({ path: 'public/mx-inbox/index.html' });
            if (/^\/mx-inbox\/(country-switch\.js|inbox\.js|inbox\.css|funnel-library\.js|orders\.js)$/.test(pathname)) {
                return route.fulfill({ path: `public${pathname}` });
            }
            if (pathname === '/api/auth/me') {
                authChecks.push(pathname);
                assert.equal(route.request().headers().authorization, 'Bearer renovado-admin');
                allowMexico = true;
                return route.fulfill({ json: { user: { role: 'admin' } } });
            }
            if (pathname === '/api/mx-inbox/status') {
                if (!allowMexico) return route.fulfill({ status: 401, json: { error: 'Sessão expirada.' } });
                return route.fulfill({ json: { connection: 'connected' } });
            }
            if (pathname === '/api/mx-inbox/chats') return route.fulfill({ json: [] });
            return route.fulfill({ status: 404 });
        });

        const ec = await context.newPage();
        const mx = await context.newPage();
        await ec.goto(ecPath);
        await mx.goto(mxPath);
        const login = mx.getByRole('link', { name: 'Entrar para voltar ao México' });
        await login.waitFor();
        await mx.reload();
        await login.waitFor();
        assert.equal(mx.url(), mxPath);
        assert.equal(await mx.locator('#countryFilter').inputValue(), 'MX');
        assert.deepEqual(authChecks, []);

        await login.click();
        await mx.waitForURL(`${ecPath}?retorno=mx`);
        await mx.getByRole('button', { name: 'Entrar', exact: true }).click();
        await mx.waitForURL(mxPath);
        await mx.locator('#status').getByText('WhatsApp México conectado, final 8416.').waitFor();
        await mx.getByRole('button', { name: 'Atualizar', exact: true }).click();
        await mx.reload();
        await mx.locator('#status').getByText('WhatsApp México conectado, final 8416.').waitFor();
        assert.equal(mx.url(), mxPath);
        assert.equal(await mx.locator('#countryFilter').inputValue(), 'MX');

        await ec.reload();
        assert.equal(ec.url(), ecPath);
        assert.equal(await ec.locator('#countryFilter').inputValue(), 'EC');
        assert.deepEqual(authChecks, ['/api/auth/me']);
    } finally {
        await browser.close();
    }
});
