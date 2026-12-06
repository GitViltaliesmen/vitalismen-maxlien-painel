import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { chromium } from 'playwright';

test('exibe as provas aceitas e atualiza a entrega individual com o recibo mexicano', async () => {
    const browser = await chromium.launch();
    try {
        const page = await browser.newPage();
        const phone = '528155550180';
        const privateProofFiles = ['social_02.jpeg', 'social_03.jpeg', 'social_04.jpeg'];
        const messages = ['proof.jpeg', ...privateProofFiles, 'social_03.jpeg'].map((media, index) => ({
            id: `historical-${index}`, media, direction: 'out', at: 1,
            body: `Testemunho ${index + 1}`, status: index === 4 ? 'unknown' : 'accepted'
        }));
        await page.addInitScript(() => localStorage.setItem('vitalismen_admin_token', 'preview-fixture'));
        const fetched = [];
        await page.route('https://mx-preview.test/**', async (route) => {
            const { pathname } = new URL(route.request().url());
            if (pathname === '/mx-inbox/') {
                return route.fulfill({
                    path: 'public/mx-inbox/index.html',
                    headers: { 'Content-Security-Policy': "default-src 'self'; img-src 'self' data:" }
                });
            }
            if (['/mx-inbox/inbox.css', '/mx-inbox/inbox.js'].includes(pathname)) return route.fulfill({ path: `public${pathname}` });
            if (pathname.endsWith('/assets/proof.jpeg')) return route.fulfill({ path: 'public/media/sales/shared/social_01.jpeg' });
            if (pathname.endsWith('/status')) return route.fulfill({ json: { connection: 'connected', privateProofFiles } });
            if (pathname.endsWith('/chats')) return route.fulfill({ json: [{ phone, name: 'Cliente simulado', unreadCount: 0 }] });
            if (pathname.endsWith('/profile')) return route.fulfill({ json: { customer: { phone, hasRecord: true } } });
            if (pathname.endsWith(`/chats/${phone}`)) return route.fulfill({ json: messages });
            const image = pathname.split('/').at(-1);
            if (pathname.startsWith('/api/mx-inbox/proof-images/') && privateProofFiles.includes(image)) {
                assert.equal(route.request().headers().authorization, 'Bearer preview-fixture');
                fetched.push(image);
                const jpg = readFileSync(`public/media/sales/shared/${image}`);
                return route.fulfill({ json: { src: `data:image/jpeg;base64,${jpg.toString('base64')}` } });
            }
            return route.fulfill({ status: 404 });
        });
        await page.goto('https://mx-preview.test/mx-inbox/');
        await page.getByRole('button', { name: /Cliente simulado/ }).click();
        await page.waitForFunction(() => {
            const images = [...document.querySelectorAll('#conversation img')];
            return images.length === 4 && images.every((image) => image.naturalWidth > 0);
        });
        assert.deepEqual(fetched.sort(), [...privateProofFiles].sort());
        assert.equal(await page.getByAltText('Testemunho 5').count(), 0);
        assert.equal(await page.getByText(/entrega não confirmada/).count(), 4);
        messages[0].deliveryState = 'delivered';
        await page.getByRole('button', { name: 'Atualizar' }).click();
        await page.getByText(/ · Entregue$/).waitFor();
        assert.equal(await page.getByText(/entrega não confirmada/).count(), 3);
    } finally {
        await browser.close();
    }
});
