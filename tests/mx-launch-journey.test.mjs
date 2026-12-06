import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, rmSync, rmdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { chromium, devices } from 'playwright';
import { createMxInboundCapture, createMxJournal, listMxChats, registerMxVslLead } from '../src/whatsapp/mxInbox.js';
import { MX_PROOF_KEYS, mxCustomerChanges, mxCustomerProfile, runMxWelcome } from '../src/whatsapp/mxCustomerWorkflow.js';
import { approveMxDropiOrder, mxDropiOrderMatchesProfile, prepareMxDropiOrder } from '../src/whatsapp/mxDropiOrder.js';
import { confirmMxMetaSale, createMxMetaSender, recordMxMetaCheckout, mxVslUrl } from '../src/whatsapp/mxMetaConversions.js';
import { sendMxDropiOrder } from '../src/whatsapp/mxDropiDispatch.js';

const mobile = devices['iPhone 13'];
const target = `${mxVslUrl}?fbclid=simulated-click-audit-123`;
const playerId = '#vid-6b11b741e9f9000bd87b4d01';
const products = JSON.parse(readFileSync(new URL('../public/mx-inbox/dropi-products.json', import.meta.url), 'utf8'));
const postal = { '64000': [{ colonia: 'La Finca', city: 'Monterrey', region: 'Nuevo León' }] };

test('VSL mexicana, mensagem, atendimento, pedido e conversões compartilham a mesma visita', async (t) => {
    const files = ['index.html', 'lead-entry.js'];
    const [html, script] = await Promise.all(files.map(async (file) => {
        if (process.env.MX_AUDIT_PUBLIC !== '1') {
            return readFileSync(new URL(`../public/turkesterona-mx/${file}`, import.meta.url), 'utf8');
        }
        const response = await fetch(file === 'index.html' ? mxVslUrl : `${mxVslUrl}${file}`, { headers: { 'user-agent': mobile.userAgent } });
        assert.equal(response.status, 200);
        return response.text();
    }));
    const path = mkdtempSync(join(tmpdir(), 'vitalismen-mx-journey-'));
    const messagesFile = join(path, 'messages.ndjson');
    const eventsFile = join(path, 'meta-events.ndjson');
    let orders;
    let events;
    t.after(() => {
        orders?.close();
        events?.close();
        rmSync(messagesFile, { force: true });
        rmSync(eventsFile, { force: true });
        rmdirSync(path);
    });
    orders = createMxJournal(messagesFile);
    events = createMxJournal(eventsFile);
    const browser = await chromium.launch();
    try {
        const context = await browser.newContext(mobile);
        await context.addInitScript(() => customElements.define('vturb-smartplayer', class extends HTMLElement {
            onTime(target, callback) { this.reach = (seconds) => { if (seconds >= target) callback(); }; }
        }));
        let checkout;
        let handoff;
        let finishHandoff;
        const handedOff = new Promise((resolve) => { finishHandoff = resolve; });
        const phone = '528100000000';
        await context.route('**/*', async (route) => {
            const url = route.request().url();
            if (url === target) return route.fulfill({ contentType: 'text/html', body: html });
            if (new URL(url).pathname === new URL('lead-entry.js', mxVslUrl).pathname) {
                return route.fulfill({ contentType: 'text/javascript', body: script });
            }
            if (url === `${mxVslUrl}measurement`) {
                checkout = recordMxMetaCheckout(events, route.request().postDataJSON());
                return route.fulfill({ status: 202 });
            }
            if (url === `${mxVslUrl}lead-entry`) {
                assert.equal(registerMxVslLead(orders, route.request().postDataJSON()), 'saved');
                return route.fulfill({ status: 202 });
            }
            if (url.startsWith('https://wa.me/')) {
                handoff = new URL(url);
                finishHandoff();
                return route.fulfill({ status: 204 });
            }
            if (url.startsWith('https://scripts.converteai.net/') && url.endsWith('/v4/player.js')) {
                return route.fulfill({ contentType: 'text/javascript', body: '' });
            }
            return route.abort();
        });
        const page = await context.newPage();
        await page.goto(target);
        assert.equal(await page.locator('#offer-info').isVisible(), false);
        const player = page.locator(playerId);
        const cta = page.locator('#show-lead-form');
        await player.evaluate((element) => element.dispatchEvent(new Event('player:ready')));
        await player.evaluate((element) => element.reach(2159));
        assert.equal(await cta.isVisible(), false);
        await player.evaluate((element) => element.reach(2160));
        await cta.click();
        assert.equal(events.all().length, 0);
        const form = page.locator('#lead-form');
        await form.locator('[name=name]').fill('Luz de Prueba');
        await form.locator('[name=phone]').fill('81 0000 0000');
        await form.locator('[name=city]').fill('Monterrey');
        await form.locator('[name=state]').fill('Nuevo León');
        await page.locator('#allow-measurement').click();
        await page.getByRole('button', { name: 'Medición permitida' }).waitFor();
        await form.locator('button[type=submit]').click();
        await handedOff;
        assert.equal(handoff.pathname, '/5515991418416');
        const body = handoff.searchParams.get('text');
        assert.ok(body.endsWith(checkout.id.replace('mx-meta:InitiateCheckout:', '')));

        assert.equal(listMxChats(orders).find((chat) => chat.phone === phone).unreadCount, 0);
        assert.equal(mxCustomerProfile(orders, phone).awaitingWhatsApp, true);
        const arrival = Date.now();
        let inbound;
        const capture = createMxInboundCapture(orders, { onNewMessage: (record) => { inbound = record; } });
        const received = { type: 'notify', messages: [{ key: { remoteJid: `${phone}@s.whatsapp.net`, fromMe: false, id: 'QA-JOURNEY-1' },
            messageTimestamp: Math.floor(arrival / 1000), message: { conversation: body } }] };
        assert.deepEqual(capture.ingest(received), { stored: 1 });
        assert.deepEqual(capture.ingest(received), { duplicate: 1 });
        assert.equal(mxCustomerProfile(orders, phone).awaitingWhatsApp, false);
        assert.equal(listMxChats(orders).find((chat) => chat.phone === phone).unreadCount, 1);
        const media = [...MX_PROOF_KEYS, 'bottle'].map((key) => ({ key, file: `${key}.jpeg` }));
        const deliveries = [];
        let elapsed = 0;
        const opening = { journal: orders, record: inbound, media, authorized: () => true, canSend: () => true, now: () => arrival,
            wait: async (ms) => { elapsed += ms; }, send: async (id, step) => {
                deliveries.push({ key: step.key, text: step.text, at: elapsed });
                return orders.save({ id, phone, status: 'accepted', direction: 'out', at: arrival + elapsed });
            } };
        await runMxWelcome(opening);
        await runMxWelcome(opening);
        assert.deepEqual(deliveries.map(({ key, at }) => [key, at]), [['greeting', 0], ['proof', 15000], ['bottle', 30000], ['offer', 45000]]);
        assert.match(deliveries[0].text, /Luz.*Ana Lopes/);
        assert.match(deliveries[3].text, /705\.86/);
        orders.close();
        orders = undefined;
        orders = createMxJournal(messagesFile);
        const profile = mxCustomerProfile(orders, phone);
        assert.equal(profile.name, 'Luz de Prueba');
        assert.equal(profile.city, 'Monterrey');
        const changes = mxCustomerChanges({ ...profile, postalCode: '64000', colonia: 'La Finca',
            address: 'Vialidad Ficticia 321', quantity: '1', payment: 'cod', status: 'concluido' });
        assert.ok(changes);
        orders.save({ id: `profile:${phone}`, phone, profile: changes });
        const { order } = prepareMxDropiOrder(mxCustomerProfile(orders, phone), postal, products);
        assert.equal(order.productId, 32712);
        const reference = 'MX-journey-local';
        orders.save({ id: `mx-order:${phone}`, reference, phone, at: arrival, mxOrder: order });
        const matchesProfile = (row) => mxDropiOrderMatchesProfile(row, orders, postal, products);
        assert.deepEqual(approveMxDropiOrder({ journal: orders, reference, preparedAt: arrival, matchesProfile }), { approved: true });
        assert.deepEqual(confirmMxMetaSale({ orders, events, reference, preparedAt: arrival, value: 705.86,
            matchesProfile, getFallback: () => undefined }), { state: 'queued', value: 705.86 });
        const meta = [];
        const sender = createMxMetaSender({ journal: events, token: 'isolated-qa', fetcher: async (url, options) => {
            assert.match(url, /\/1929068504748230\/events$/);
            meta.push(JSON.parse(options.body).data[0]);
            return Response.json({ events_received: 1 });
        } });
        await sender();
        await sender();
        assert.deepEqual(meta.map((event) => event.event_name), ['InitiateCheckout', 'Purchase']);
        assert.equal(meta[0].user_data.fbc, meta[1].user_data.fbc);
        assert.deepEqual(meta[1].custom_data, { value: 705.86, currency: 'MXN' });
        let logistics = 0;
        const ship = () => sendMxDropiOrder({ journal: orders, reference, preparedAt: arrival, matchesProfile,
            readConfirmedValue: () => 705.86, browser: async (sent, beforeSubmit) => {
                assert.equal(sent.productId, 32712);
                assert.equal(beforeSubmit(705.86), undefined);
                logistics += 1;
                return { id: 314159 };
            } });
        assert.deepEqual(await ship(), { id: 314159 });
        assert.deepEqual(await ship(), { id: 314159 });
        assert.equal(logistics, 1);
    } finally {
        await browser.close();
    }
});
