import { createHmac, randomUUID } from 'node:crypto';
import { existsSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const origin = 'https://app.dropi.mx';
const authOrigin = 'https://api-v2.dropi.mx/bff/auth/core';
const timeout = 9000;
const clean = (value) => String(value || '').trim().normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
const account = (value) => String(value || '').trim().toLowerCase();
const statePath = (directory) => join(directory, 'dropi-mx-browser.json');
const authPage = ({ pathname }) => /^\/auth\//.test(pathname);
const cy = (parent, key) => parent.locator(`[data-cy="${key}"]`);

const feedback = {
    auth: 'A sessão da Dropi México precisa de login válido.',
    otp: 'A Dropi México solicitou verificação. Confira a configuração do autenticador.',
    emailOtp: 'A Dropi México solicitou um código por e-mail para autorizar este dispositivo.',
    destination: 'A Dropi não encontrou o estado ou município informado.',
    phone: 'Confira o telefone mexicano antes de enviar.',
    price: 'O formulário da Dropi não manteve o valor aprovado. Confira o total antes de enviar.',
    shipping: 'A Dropi não apresentou uma transportadora disponível para o endereço.',
    form: 'Não foi possível conferir o formulário da Dropi México. Nenhum envio foi iniciado.'
};

function fail(stage) {
    throw new Error(feedback[stage]);
}

function credential(directory, name) {
    try { return readFileSync(join(directory, name), 'utf8').replace(/\r?\n$/, ''); }
    catch { return ''; }
}

export function mxDropiTotp(secret, now = Date.now()) {
    const base32 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
    const value = secret.toUpperCase().replace(/[\s=-]/g, '');
    if (!/^[A-Z2-7]{16,}$/.test(value)) fail('otp');
    const bits = [...value].map((char) => base32.indexOf(char).toString(2).padStart(5, '0')).join('');
    const key = Buffer.from(bits.match(/.{8}/g).map((byte) => Number.parseInt(byte, 2)));
    const counter = Buffer.alloc(8);
    counter.writeBigUInt64BE(BigInt(Math.floor(now / 30000)));
    const mac = createHmac('sha1', key).update(counter).digest();
    return String((mac.readUInt32BE(mac.at(-1) & 15) & 0x7fffffff) % 1000000).padStart(6, '0');
}

function saveSession(context, file) {
    const temporary = `${file}.${randomUUID()}.tmp`;
    return context.storageState().then((state) => {
        const filtered = {
            cookies: state.cookies.filter(({ domain }) => ['app.dropi.mx', 'dropi.mx', '.dropi.mx'].includes(domain)),
            origins: state.origins.filter((item) => item.origin === origin)
        };
        writeFileSync(temporary, JSON.stringify(filtered), { mode: 0o600, flag: 'wx' });
        renameSync(temporary, file);
    });
}

export function validateMxDropiLogin(result, email, now = Date.now()) {
    if (result?.is_successful !== true) return null;
    const login = result.data;
    const identity = login?.objects;
    if (!account(email) || !identity?.id || ![identity.email, identity.username].some((value) => account(value) === account(email))) return null;
    try {
        const parts = login.token.split('.');
        if (parts.length !== 3) return null;
        const claims = JSON.parse(Buffer.from(parts[1], 'base64url'));
        if (claims.token_type !== 'DROPI' || claims.aud !== 'DROPI' || !(Number(claims.exp) * 1000 > now)) return null;
        return { ...login, isSuccess: true };
    } catch { return null; }
}

async function completeMxDropiLogin(page, before, credentials) {
    if (!before?.ok() || new URL(page.url()).origin !== origin) fail('auth');
    const details = await before.json();
    if (details.is_successful !== true) fail('auth');
    if (details.data?.login_otp) fail('emailOtp');
    const request = before.request();
    const payload = request.postDataJSON();
    if (account(payload?.email) !== account(credentials.email) || payload?.password !== credentials.password) fail('auth');
    const captcha = await request.headerValue('x-captcha-token');
    const result = await page.evaluate(async ({ endpoint, body, captchaHeader }) => {
        const response = await fetch(endpoint, { method: 'POST', redirect: 'error',
            headers: { Accept: 'application/json', 'Content-Type': 'application/json', ...(captchaHeader && { 'x-captcha-token': captchaHeader }) },
            body: JSON.stringify(body), signal: AbortSignal.timeout(7000) });
        return response.ok ? response.json() : null;
    }, { endpoint: `${authOrigin}/login`, body: { ...payload, otp: credentials.totpSecret ? mxDropiTotp(credentials.totpSecret) : null }, captchaHeader: captcha });
    const session = validateMxDropiLogin(result, credentials.email);
    if (!session) fail('auth');
    await page.evaluate((value) => {
        const set = (key, data) => localStorage.setItem(key, JSON.stringify(data));
        set('DROPI_token', value.token);
        set('DROPI_LoginResult', value);
        set('DROPI_configurations', value.configurations || []);
        set('DROPI_plans', value.plans || []);
        set('DROPI_distribution_companies', value.distribution_companies || []);
        set('email_verified', Boolean(value.objects.email_account_verified));
    }, session);
}

async function mxBrowserLogin(page, credentials) {
    if (!authPage(new URL(page.url()))) return;
    if (new URL(page.url()).origin !== origin || !credentials.email || !credentials.password) fail('auth');
    await page.locator('input[type=email], input[name=email], input[formcontrolname=email]').first().fill(credentials.email);
    await page.locator('input[type=password]').fill(credentials.password);
    const preflight = page.waitForResponse((response) => response.url() === `${authOrigin}/beforeLoginUnknownDevice`
        && response.request().method() === 'POST', { timeout }).catch(() => null);
    await page.getByRole('button', { name: /^(Ingresar|Entrar|Iniciar sesi[oó]n|Login|Sign in|Log in)$/i }).first().click();
    const otp = page.locator('input[autocomplete=one-time-code], input[name=code], input[formcontrolname=code], input[inputmode=numeric]').filter({ visible: true });
    const signedIn = () => page.waitForURL((url) => url.origin === origin && url.pathname.startsWith('/dashboard/'), { timeout });
    await Promise.any([signedIn(), otp.first().waitFor({ timeout })]).catch(() => undefined);
    if (!authPage(new URL(page.url()))) return;
    if (!await otp.count()) return completeMxDropiLogin(page, await preflight, credentials);
    if (!credentials.totpSecret) fail('otp');
    const code = mxDropiTotp(credentials.totpSecret);
    if (await otp.count() === 6) {
        await otp.first().pressSequentially(code);
    } else {
        await otp.first().fill(code);
    }
    const verify = page.getByRole('button', { name: /^(Verificar|Validar|Confirmar|Continuar)$/i }).filter({ visible: true });
    if (await verify.count() === 1 && await verify.isEnabled()) await verify.click();
    await signedIn().catch(() => fail('otp'));
}

async function selectDestination(page, form, placeholder, name) {
    const input = form.getByPlaceholder(placeholder, { exact: true });
    await input.fill(name);
    const option = page.getByRole('option', { name, exact: true });
    await option.first().waitFor({ timeout }).catch(() => fail('destination'));
    if (await option.count() !== 1) fail('destination');
    await option.click();
    if (clean(await input.inputValue()) !== clean(name)) fail('destination');
}

function parseCarrierPrice(text) {
    const amount = text.match(/\$\s*([\d.,]+)\s*$/)?.[1];
    return amount && /^[\d]+(?:[.,]\d{1,2})?$/.test(amount) ? Number(amount.replace(',', '.')) : Infinity;
}

export async function prepareMxDropiBrowserForm(page, order, fallbackTotal) {
    const action = page.getByRole('button', { name: 'Enviar al cliente', exact: true }).first();
    await action.click();
    const form = page.locator('.dropi-dialog').filter({ has: page.getByRole('heading', { name: 'Crear Orden', exact: true }) });
    await form.waitFor({ timeout });
    const [firstName, ...lastName] = order.name.split(/\s+/);
    await cy(form, 'client-name').fill(firstName);
    await cy(form, 'client-last-name').fill(lastName.join(' '));
    if ((await cy(form, 'order-create-client-phone-country-field').innerText()).trim() !== '52') fail('phone');
    const phone = cy(form, 'order-create-client-phone-number-field');
    await phone.fill(order.phone.slice(2));
    if ((await phone.inputValue()).replace(/\D/g, '') !== order.phone.slice(2)) fail('phone');
    await cy(form, 'client-address').fill(order.address);
    await cy(form, 'client-postal-code').fill(order.postalCode);
    await cy(form, 'client-colonia').fill(order.colonia);
    if (order.email) await cy(form, 'client-email').fill(order.email);
    await selectDestination(page, form, 'Estado', order.region);
    await selectDestination(page, form, 'Municipalidad o delegación', order.city);
    const price = cy(form, `order-create-products-row-price-${order.productId}`).locator('input');
    const fillCharge = async (amount) => {
        await price.selectText();
        await price.pressSequentially(String(amount));
        await price.press('Tab');
        return Number(await price.getAttribute('aria-valuenow')) === amount;
    };
    let charge = Number(order.total);
    if (!await fillCharge(charge)) {
        if (!fallbackTotal || !await fillCharge(fallbackTotal)) fail('price');
        charge = fallbackTotal;
    }
    const quantity = cy(form, `order-create-products-row-quantity-${order.productId}`).locator('input');
    if (Number(await quantity.getAttribute('aria-valuenow')) !== order.quantity) fail('form');
    const cod = form.getByText('Contra Entrega', { exact: true });
    await cod.click();
    const cards = form.locator('.card-logistic:not(.disabled)').filter({ hasText: /\$\s*\d/ });
    await cards.first().waitFor({ timeout }).catch(() => fail('shipping'));
    const options = await cards.allTextContents();
    const prices = options.map(parseCarrierPrice);
    const rate = Math.min(...prices);
    if (!Number.isFinite(rate) || rate >= charge) fail('shipping');
    const carrier = cards.nth(prices.indexOf(rate));
    await carrier.click();
    if (!await carrier.evaluate((element) => element.classList.contains('active'))) fail('shipping');
    const total = (await cy(form, 'order-create-summary-collect').innerText()).replace(/[^\d.,]/g, '');
    if (Number(total.replace(',', '.')) !== charge) fail('price');
    const button = cy(form, 'order-create-footer-create-field');
    if (!await button.isEnabled()) fail('form');
    return { button, charge };
}

function isOrderResponse(response) {
    const url = new URL(response.url());
    return ['https://api.dropi.mx', 'https://api-v2.dropi.mx', origin].includes(url.origin)
        && response.request().method() === 'POST'
        && /\/(orders|myorders)(\/|$)/i.test(url.pathname)
        && !/\/(quote|calculate|transport|history|search|list)\b/i.test(url.pathname);
}

export function mxDropiBrowserReceipt(body) {
    if (!body || body.isSuccess === false || body.success === false || body.error) return null;
    const values = [body.order_id, body.orderId, body.order?.id, body.objects?.order_id, body.objects?.order?.id];
    const ids = [...new Set(values.map(Number).filter((value) => Number.isSafeInteger(value) && value > 0))];
    return ids.length === 1 ? ids[0] : null;
}

export function createMxDropiBrowser({ directory, credentialDirectory, executablePath, products }) {
    if (!executablePath || !existsSync(executablePath)) return null;
    const file = statePath(directory);
    const credentials = {
        email: credential(credentialDirectory, 'dropi-mx-email'),
        password: credential(credentialDirectory, 'dropi-mx-password'),
        totpSecret: credential(credentialDirectory, 'dropi-mx-totp')
    };
    if (!(credentials.email && credentials.password) && !existsSync(file)) return null;
    let active = false;
    const run = async (order, beforeSubmit, fallbackTotal) => {
        if (active) return { status: 409, error: 'A Dropi México já está processando outro pedido.' };
        const product = order ? Object.values(products).find(({ id, url }) => id === order.productId && url === order.productUrl)
            : products.preferred;
        if (!product || new URL(product.url).origin !== origin) return { status: 422, error: feedback.form };
        if (order && (order.country !== 'MX' || order.payment !== 'cod' || !/^52\d{10}$/.test(order.phone) || order.quantity !== 1)) {
            return { status: 422, error: feedback.form };
        }
        active = true;
        let browser;
        const deadline = setTimeout(() => { void browser?.close().catch(() => undefined); }, 39000);
        try {
            const { chromium } = await import('playwright-core');
            browser = await chromium.launch({ executablePath, headless: true, timeout });
            const context = await browser.newContext({ ...(existsSync(file) ? { storageState: file } : {}), locale: 'es-MX', timezoneId: 'America/Mexico_City' });
            const page = await context.newPage();
            page.setDefaultTimeout(timeout);
            await page.route('**/*', (route) => {
                const request = route.request();
                if (request.isNavigationRequest() && new URL(request.url()).origin !== origin) return route.abort();
                return route.continue();
            });
            await page.goto(product.url, { waitUntil: 'domcontentloaded', timeout });
            const productButton = page.getByRole('button', { name: 'Enviar al cliente', exact: true }).first();
            await Promise.any([
                page.waitForURL(authPage, { timeout }),
                productButton.waitFor({ timeout })
            ]);
            if (authPage(new URL(page.url()))) {
                await mxBrowserLogin(page, credentials);
                await page.goto(product.url, { waitUntil: 'domcontentloaded', timeout });
            }
            if (new URL(page.url()).origin !== origin) fail('auth');
            await productButton.waitFor({ timeout });
            await saveSession(context, file);
            if (!order) return { connected: true };
            const { button, charge } = await prepareMxDropiBrowserForm(page, order, fallbackTotal);
            const rejected = beforeSubmit(charge);
            if (rejected) return rejected;
            const receipt = page.waitForResponse(isOrderResponse, { timeout }).catch(() => null);
            await button.click({ timeout });
            const response = await receipt;
            const id = response?.ok() && mxDropiBrowserReceipt(await response.json());
            return id ? { id } : {};
        } catch (error) {
            return { status: 502, error: Object.values(feedback).includes(error.message) ? error.message : feedback.form };
        } finally {
            clearTimeout(deadline);
            await browser?.close().catch(() => undefined);
            active = false;
        }
    };
    run.verify = () => run(null);
    run.hasSession = () => existsSync(file);
    return run;
}
