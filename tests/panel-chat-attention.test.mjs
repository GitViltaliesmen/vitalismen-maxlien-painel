import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { chromium } from 'playwright';

test('A caixa EC ordena entradas e registra leitura sem confundir com atendimento', async () => {
    const panelPath = process.env.VITALISMEN_TEST_PANEL_HTML || 'public/qr.html';
    const html = readFileSync(panelPath, 'utf8');
    const now = Math.floor(Date.now() / 1000) - 20;
    const date = (seconds) => new Date(seconds * 1000).toISOString();
    const privateMessage = 'Somente no painel central';
    const conversation = (suffix, bucket, inbound, outbound = 0) => {
        const phone = `593999990${suffix}`;
        return {
            id: `${phone}@c.us`, phone, name: `Contato ${suffix}`, country: 'EC',
            entryAt: date(inbound), firstInboundAt: date(inbound), lastInboundAt: date(inbound),
            lastOutboundAt: outbound ? date(outbound) : null,
            unreadCount: outbound ? 0 : 1, unansweredCount: outbound ? 0 : 1,
            conversationBucket: { value: bucket },
            lastMessage: { timestamp: outbound || inbound, isFromMe: Boolean(outbound), body: privateMessage }
        };
    };
    const review = {
        ...conversation('001', 'review', now - 40),
        name: '', productKey: '', tags: ['PRODUCT_REVIEW_REQUIRED', 'conversation:review', 'manual:revisar']
    };
    const order = conversation('002', 'orders', now - 70);
    order.unreadCount = 2;
    const replied = {
        ...conversation('003', 'review', now - 100, now - 5),
        name: 'Operador Painel', human: { mode: 'manual', assignedName: 'Operador Painel' },
        tags: ['VSL_EC'], vslProductKey: 'turkesterone_ec', productKey: 'tex_ultra_ec'
    };
    const warmup = conversation('004', 'engagement', now - 10);
    const broadcast = { ...conversation('005', 'review', now - 9), id: 'status@broadcast' };
    const group = { ...conversation('006', 'review', now - 8), id: '001@g.us', isGroup: true };
    const unresolved = { ...conversation('007', 'review', now - 7), id: '12345678@lid', phone: '' };
    const qa = { ...conversation('008', 'attendance', now - 6), id: '5515998038637@c.us', phone: '5515998038637' };
    const returned = {
        ...conversation('009', 'orders', now - 9000),
        orderStatus: 'devolvido', lastMessage: null, unreadCount: 0,
        operationalStatus: { key: 'devolvido', source: 'order', updatedAt: date(now - 6000) }
    };
    const conversations = [warmup, replied, order, group, review, broadcast, unresolved, qa, returned];
    const readRequests = [];
    let delayRead;
    let rejectRead = false;
    const browser = await chromium.launch({ headless: true });
    const page = await browser.newPage({ viewport: { width: 1480, height: 960 } });
    let operator = 'operator-test';
    await page.addInitScript(() => localStorage.setItem('vitalismen_admin_token', 'simulated-session'));
    const json = (route, value) => route.fulfill({ json: value });
    await page.route('**/*', async (route) => {
        const url = new URL(route.request().url());
        if (url.hostname !== 'panel.test') return route.abort();
        if (url.pathname === '/qr.html') return route.fulfill({ contentType: 'text/html', body: html });
        if (url.pathname.startsWith('/panel-intelligence/')) {
            return route.fulfill({ path: `public${url.pathname}`, contentType: 'application/javascript' });
        }
        if (url.pathname === '/api/auth/me') {
            return json(route, { user: { id: operator, name: 'Operador Painel', role: 'operator' } });
        }
        if (url.pathname === '/api/whatsapp/chats') return json(route, conversations);
        if (url.pathname === '/api/whatsapp/chats/read') {
            const { chatId } = route.request().postDataJSON();
            const chat = conversations.find((item) => item.id === chatId);
            const readThroughTimestamp = Date.parse(chat?.lastInboundAt) / 1000;
            readRequests.push(chatId);
            const readGate = delayRead;
            if (readGate) await readGate;
            if (rejectRead) return json(route, { success: true, matched: 0 });
            if (chat && Date.parse(chat.lastInboundAt) / 1000 <= readThroughTimestamp) chat.unreadCount = 0;
            return json(route, { success: true, matched: chat ? 1 : 0, readThroughTimestamp });
        }
        if (url.pathname.startsWith('/api/whatsapp/messages/')) {
            return json(route, url.pathname.includes(review.phone)
                ? [{ id: 'simulated-inbound', ...review.lastMessage, type: 'chat' }] : []);
        }
        if (url.pathname === '/api/orders') return json(route, { orders: [] });
        return json(route, {});
    });

    const row = (chat) => page.locator(`#chatList [data-chat-id="${chat.id}"]`);
    const listed = () => page.locator('#chatList [data-chat-id]').evaluateAll((rows) => rows.map((item) => item.dataset.chatId));
    const primary = (filter) => page.locator(`[data-chat-filter="${filter}"]`);
    const groupFilters = page.locator('#chatFilters summary');
    const unreadTotal = page.locator('#chatUnreadTabCount');
    const pickExtraFilter = async (filter) => {
        await groupFilters.click();
        await primary(filter).click();
    };
    try {
        await page.goto('http://panel.test/qr.html', { waitUntil: 'domcontentloaded' });
        await row(review).waitFor();
        assert.deepEqual(await listed(), [review.id, order.id, replied.id, returned.id]);
        assert.equal(await row(replied).locator('.chat-title .truncate').textContent(), replied.phone);
        assert.equal(await row(replied).locator('.source-badge').textContent(), 'VSL · Turkesterona');
        assert.equal(await row(review).locator('.chat-title .truncate').textContent(), review.phone);
        assert.equal(await row(review).locator('.chat-phone-attention').textContent(), 'Sem resposta');
        assert.equal(await row(review).locator('.chat-labels').count(), 0);
        assert.equal(await page.locator('[data-operational-bucket="review"], #conversationBucketSelect option[value="review"], #chatActionSelect option[value="revisar"], [data-command-code="#REVISAR"]').count(), 0);
        assert.equal(await page.locator('#chatNewTabCount').textContent(), '2');
        assert.equal(await row(returned).locator('.chat-phone-attention').count(), 0);
        assert.equal(await page.locator('#chatPendingTabCount').textContent(), '0');
        assert.equal(await page.locator('.chat-preview .meta').count(), 0);
        assert.equal((await page.locator('#chatList').textContent()).includes(privateMessage), false);
        assert.deepEqual(await page.locator('.message-filter-tabs button').evaluateAll((buttons) =>
            buttons.filter((button) => !button.hidden).map((button) => button.dataset.chatFilter)), ['all', 'unread']);
        assert.equal(await row(order).locator('.chat-unread-count').textContent(), '2');
        assert.equal(await unreadTotal.textContent(), '2');

        await primary('unread').click();
        assert.deepEqual(await listed(), [review.id, order.id]);
        let confirmRead;
        delayRead = new Promise((resolve) => { confirmRead = resolve; });
        try {
            await row(review).click();
            await page.locator('#conversation').getByText(privateMessage).waitFor();
            assert.deepEqual(await listed(), [order.id]);
            assert.equal(await unreadTotal.textContent(), '1');
            await page.evaluate(() => loadChats());
            assert.deepEqual(await listed(), [order.id]);
            assert.equal(review.unreadCount, 1);
        } finally {
            confirmRead();
            delayRead = undefined;
        }
        await page.waitForFunction(() => document.getElementById('chatUnreadTabCount').textContent === '1');
        await primary('all').click();
        assert.deepEqual(await listed(), [order.id, review.id, replied.id, returned.id]);

        await groupFilters.click();
        await page.locator('[data-operational-bucket="attendance"]').click();
        assert.deepEqual(await listed(), [review.id, replied.id]);
        assert.equal(await primary('all').getAttribute('aria-pressed'), 'false');
        assert.match(await groupFilters.textContent(), /ATENDIMENTO/);
        assert.equal(await page.locator('#conversationBucketSelect').inputValue(), 'attendance');
        assert.match(await page.locator('#activeMeta').textContent(), /fila ATENDIMENTO/);
        await primary('all').click();
        assert.deepEqual(await listed(), [order.id, review.id, replied.id, returned.id]);

        review.unreadCount = 0;
        review.unansweredCount = 0;
        await row(review).click();
        await page.locator('#conversation').getByText(privateMessage).waitFor();
        await page.evaluate(() => loadChats());
        assert.equal(await row(review).locator('.chat-phone-attention').textContent(), 'Sem resposta');
        await pickExtraFilter('new');
        assert.deepEqual(await listed(), [review.id, order.id]);
        const toggle = page.locator('#manualPendingToggleBtn');
        await toggle.click();
        assert.deepEqual(await listed(), [review.id, order.id]);
        assert.equal(await toggle.getAttribute('aria-pressed'), 'true');
        await pickExtraFilter('pending');
        assert.deepEqual(await listed(), [review.id]);

        review.lastOutboundAt = date(now);
        await page.evaluate(() => loadChats());
        assert.deepEqual(await listed(), [review.id]);
        await pickExtraFilter('new');
        await row(review).waitFor({ state: 'hidden' });
        assert.deepEqual(await listed(), [order.id]);

        operator = 'operator-other';
        await page.reload({ waitUntil: 'domcontentloaded' });
        await row(review).waitFor();
        assert.equal(await page.locator('#chatPendingTabCount').textContent(), '0');
        operator = 'operator-test';
        await page.reload({ waitUntil: 'domcontentloaded' });
        await row(review).waitFor();
        await pickExtraFilter('pending');
        assert.deepEqual(await listed(), [review.id]);
        assert.equal(await row(review).locator('.chat-phone-attention').textContent(), 'Pendente');
        await row(review).click();
        assert.equal(await toggle.getAttribute('aria-pressed'), 'true');
        await toggle.click();
        assert.deepEqual(await listed(), []);
        assert.equal(await page.locator('#chatPendingTabCount').textContent(), '0');

        returned.lastInboundAt = date(now - 6);
        returned.lastMessage = { isFromMe: false, timestamp: now - 6, type: 'chat' };
        returned.unreadCount = 1;
        await page.evaluate(() => loadChats());
        await pickExtraFilter('new');
        assert.deepEqual(await listed(), [returned.id, order.id]);
        const markRead = page.getByRole('button', { name: '✓ Marcar como lidas' });
        assert.equal(await markRead.isVisible(), true);
        const confirmation = new Promise((resolve) => page.once('dialog', (dialog) => {
            resolve(dialog.message());
            return dialog.accept();
        }));
        await markRead.click();
        assert.match(await confirmation, /sem resposta continuam em Novos/);
        await markRead.waitFor();
        await page.waitForFunction(() => document.getElementById('chatUnreadTabCount').textContent === '0');
        assert.deepEqual(await listed(), [returned.id, order.id]);
        assert.equal(await page.locator('#chatNewTabCount').textContent(), '2');
        assert.equal(readRequests.includes(warmup.id), false);
        assert.equal(readRequests.includes(qa.id), false);
        await primary('unread').click();
        assert.deepEqual(await listed(), []);

        returned.lastInboundAt = date(now - 2);
        returned.lastMessage.timestamp = now - 2;
        returned.unreadCount = 1;
        await page.evaluate(() => loadChats());
        assert.deepEqual(await listed(), [returned.id]);
        assert.equal(await unreadTotal.textContent(), '1');
        await primary('all').click();
        assert.deepEqual(await listed(), [returned.id, review.id, order.id, replied.id]);

        await primary('unread').click();
        rejectRead = true;
        const rejected = page.waitForResponse((response) => response.url().endsWith('/api/whatsapp/chats/read'));
        await row(returned).click();
        await rejected;
        await row(returned).waitFor();
        assert.equal(await unreadTotal.textContent(), '1');
        rejectRead = false;
        const accepted = page.waitForResponse((response) => response.url().endsWith('/api/whatsapp/chats/read'));
        await row(returned).click();
        await accepted;
        assert.deepEqual(await listed(), []);
        assert.equal(await unreadTotal.textContent(), '0');

        await page.reload({ waitUntil: 'domcontentloaded' });
        await row(returned).waitFor();
        await primary('unread').click();
        assert.deepEqual(await listed(), []);
    } finally {
        await browser.close();
    }
});
