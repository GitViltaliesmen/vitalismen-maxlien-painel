import assert from 'node:assert/strict';
import { test } from 'node:test';
import { chromium } from 'playwright';

test('abre a simulação editável e separa revisão, aprovação e envio', async () => {
    const browser = await chromium.launch();
    try {
        const page = await browser.newPage();
        const order = {
            name: 'Pedido Fictício', phone: '528100000000', city: 'Monterrey', region: 'Nuevo León',
            colonia: 'La Finca', postalCode: '64000', address: 'Calle de Prueba 100',
            quantity: 1, total: 705.86, productId: 32712, sku: '32712', productUrl: 'https://app.dropi.mx/',
            reference: 'MX-teste', state: 'prepared', preparedAt: 123, approved: false
        };
        let simulations = 0;
        let sends = 0;
        await page.addInitScript(() => localStorage.setItem('vitalismen_admin_token', 'preview-fixture'));
        await page.route('https://mx-preview.test/**', async (route) => {
            const { pathname } = new URL(route.request().url());
            if (pathname === '/mx-inbox/') return route.fulfill({ path: 'public/mx-inbox/index.html' });
            if (/^\/mx-inbox\/[^/]+\.(css|js)$/.test(pathname)) return route.fulfill({ path: `public${pathname}` });
            if (pathname.endsWith('/orders/dropi-status')) return route.fulfill({ json: { configured: false } });
            if (pathname.endsWith('/orders')) return route.fulfill({ json: [order] });
            if (pathname.endsWith('/orders/simulate')) {
                const { customer } = route.request().postDataJSON();
                assert.equal(customer.name, 'Cliente Editado');
                assert.equal(customer.postalCode, '64000');
                simulations += 1;
                return route.fulfill({ json: { order: { ...order, reference: undefined, name: customer.name } } });
            }
            if (pathname.endsWith('/approve')) {
                assert.deepEqual(route.request().postDataJSON(), { preparedAt: 123 });
                order.approved = true;
                return route.fulfill({ json: { approved: true } });
            }
            if (pathname.endsWith('/send-dropi')) sends += 1;
            if (pathname.endsWith('/status')) return route.fulfill({ json: { connection: 'connected' } });
            if (pathname.endsWith('/chats')) return route.fulfill({ json: [] });
            return route.fulfill({ status: 404 });
        });
        await page.goto('https://mx-preview.test/mx-inbox/');
        await page.getByRole('button', { name: 'Pedidos México' }).click();
        const send = page.getByRole('button', { name: 'Enviar à Dropi México' });
        await send.waitFor();
        assert.equal(await send.isDisabled(), true);
        await page.getByRole('button', { name: 'Simular pedido Dropi' }).click();
        const form = page.getByRole('form', { name: 'Dados da simulação' });
        await form.getByLabel('Nome completo').fill('Cliente Editado');
        await form.getByRole('button', { name: 'Validar pedido simulado' }).click();
        const simulated = page.locator('.mx-order').filter({ hasText: 'Cliente Editado' });
        await simulated.waitFor();
        assert.equal(await simulated.getByRole('button').count(), 0);
        assert.equal(simulations, 1);
        await page.getByText('Conferir dados do pedido', { exact: true }).click();
        assert.equal(await page.locator('details').filter({ hasText: 'Calle de Prueba 100' }).isVisible(), true);
        await page.getByRole('button', { name: 'Aprovar pedido' }).click();
        await page.getByText('MX-teste · Aprovado', { exact: true }).waitFor();
        assert.equal(await send.isDisabled(), true);
        assert.equal(sends, 0);
    } finally {
        await browser.close();
    }
});
