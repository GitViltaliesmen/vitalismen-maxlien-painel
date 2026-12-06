import assert from 'node:assert/strict';
import { join } from 'node:path';
import { test } from 'node:test';
import { chromium } from 'playwright';

test('permite escrever e enviar manualmente a primeira mensagem para um pré-cadastro', async () => {
    const browser = await chromium.launch();
    try {
        const panel = process.env.VITALISMEN_MX_TEST_DIR || 'public/mx-inbox';
        const page = await browser.newPage();
        const phone = '528155550180';
        const messages = [];
        await page.addInitScript(() => localStorage.setItem('vitalismen_admin_token', 'test'));
        await page.route('**/*', async (route) => {
            const { hostname, pathname } = new URL(route.request().url());
            if (hostname !== 'mx-prelead.test') return route.abort();
            if (pathname === '/mx-inbox/') return route.fulfill({ path: join(panel, 'index.html') });
            if (pathname.endsWith('/inbox.js')) return route.fulfill({ path: join(panel, 'inbox.js') });
            if (pathname.endsWith('/inbox.css')) return route.fulfill({ path: join(panel, 'inbox.css') });
            if (pathname.endsWith('/status')) return route.fulfill({ json: { connection: 'connected', qaOnly: false } });
            if (pathname.endsWith('/chats')) return route.fulfill({ json: [{ phone, name: 'Contato simulado', vslAt: 1 }] });
            if (pathname.endsWith('/profile')) return route.fulfill({ json: { customer: { phone, hasRecord: true, awaitingWhatsApp: true } } });
            if (pathname.endsWith(`/chats/${phone}`)) {
                if (route.request().method() === 'GET') return route.fulfill({ json: messages });
                const { text } = route.request().postDataJSON();
                const row = { id: 'simulated-send', direction: 'out', status: 'accepted', body: text, at: Date.now() };
                messages.push(row);
                return route.fulfill({ json: row });
            }
            return route.fulfill({ status: 404 });
        });
        await page.goto('https://mx-prelead.test/mx-inbox/');
        await page.getByRole('button', { name: /Contato simulado/ }).click();
        const field = page.getByRole('textbox', { name: 'Resposta' });
        await field.waitFor();
        await page.getByRole('button', { name: 'Preencher saudação' }).click();
        assert.match(await field.inputValue(), /^Hola, soy Ana Lopes de Plusmen/);
        assert.equal(messages.length, 0);
        await field.fill('Hola, soy Ana Lopes. ¿Cómo puedo ayudarte?');
        await page.getByRole('button', { name: 'Preencher saudação' }).click();
        assert.match(await field.inputValue(), /^Hola, soy Ana Lopes\. /);
        await page.getByRole('button', { name: 'Enviar', exact: true }).click();
        await page.locator('#conversation').getByText('Hola, soy Ana Lopes. ¿Cómo puedo ayudarte?').waitFor();
        assert.equal(messages.length, 1);
    } finally {
        await browser.close();
    }
});
