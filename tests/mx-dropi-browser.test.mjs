import assert from 'node:assert/strict';
import { test } from 'node:test';
import { chromium } from 'playwright';
import { mxDropiBrowserReceipt, mxDropiTotp, prepareMxDropiBrowserForm, validateMxDropiLogin } from '../src/whatsapp/mxDropiBrowser.js';
import { mxDropiApprovedBrowserFallback, sendMxDropiOrder } from '../src/whatsapp/mxDropiDispatch.js';

const order = { country: 'MX', payment: 'cod', name: 'Cliente Fictício', phone: '528100000000', address: 'Calle de Prueba 100',
    postalCode: '64000', colonia: 'La Finca', city: 'Monterrey', region: 'Nuevo León', productId: 32712, quantity: 1, total: '705.86' };

test('só prepara o formulário para confirmar se valor, quantidade e frete forem conferidos', async () => {
    const browser = await chromium.launch();
    try {
        const page = await browser.newPage();
        await page.setContent(`
          <button onclick="document.querySelector('.dropi-dialog').hidden=false">Enviar al cliente</button>
          <section class="dropi-dialog" hidden>
            <h3>Crear Orden</h3>
            <input data-cy="client-name"><input data-cy="client-last-name">
            <button data-cy="order-create-client-phone-country-field">52</button>
            <input data-cy="order-create-client-phone-number-field"><input data-cy="client-address">
            <input data-cy="client-postal-code"><input data-cy="client-colonia">
            <input placeholder="Estado" oninput="document.querySelector('#state').hidden=false">
            <button id="state" role="option" hidden onclick="this.hidden=true">Nuevo León</button>
            <input placeholder="Municipalidad o delegación" oninput="document.querySelector('#city').hidden=false">
            <button id="city" role="option" hidden onclick="this.hidden=true">Monterrey</button>
            <div data-cy="order-create-products-row-price-32712"><input aria-valuenow="250" onblur="if(this.value)this.setAttribute('aria-valuenow',this.value)"></div>
            <div data-cy="order-create-products-row-quantity-32712"><input aria-valuenow="1"></div>
            <button>Contra Entrega</button>
            <button class="card-logistic" onclick="this.classList.add('active')">Coordi $ 249</button>
            <button class="card-logistic" onclick="this.classList.add('active')">Quality-post $ 189</button>
            <div data-cy="order-create-summary-collect">$ 705.86</div>
            <button data-cy="order-create-footer-create-field" onclick="document.body.dataset.sent='true'">Enviar al cliente</button>
          </section>`);
        const { button: confirm } = await prepareMxDropiBrowserForm(page, order);
        assert.equal(await confirm.isEnabled(), true);
        assert.equal(await page.locator('.card-logistic.active').innerText(), 'Quality-post $ 189');
        assert.equal(await page.locator('[data-cy="client-postal-code"]').inputValue(), '64000');
        assert.equal(await page.locator('body').getAttribute('data-sent'), null);

        await page.locator('[data-cy="order-create-products-row-price-32712"] input').evaluate((input) => {
            input.onblur = () => input.setAttribute('aria-valuenow', input.value.replace(/\D/g, ''));
        });
        await assert.rejects(prepareMxDropiBrowserForm(page, order), /não manteve o valor aprovado/);
        await page.locator('[data-cy="order-create-summary-collect"]').evaluate((element) => { element.textContent = '$ 705'; });
        assert.equal((await prepareMxDropiBrowserForm(page, order, 705)).charge, 705);
        assert.equal(await page.locator('body').getAttribute('data-sent'), null);
    } finally {
        await browser.close();
    }
});

test('autenticador usa TOTP padrão e recibo exige um ID de pedido inequívoco', () => {
    assert.equal(mxDropiTotp('GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ', 59000), '287082');
    assert.equal(mxDropiBrowserReceipt({ isSuccess: true, order_id: 42 }), 42);
    assert.equal(mxDropiBrowserReceipt({ order_id: 42, order: { id: 43 } }), null);
    assert.equal(mxDropiBrowserReceipt({ order_id: 42, isSuccess: false }), null);
    assert.equal(mxDropiBrowserReceipt({ id: 32712 }), null);
});

test('sessão só aceita autenticação concluída e na conta mexicana configurada', () => {
    const now = 1000000;
    const email = 'conta-de-teste@example.test';
    const token = (claims) => `fixture.${Buffer.from(JSON.stringify(claims)).toString('base64url')}.fixture`;
    const claims = { exp: 2000, aud: 'DROPI', token_type: 'DROPI' };
    const result = { is_successful: true, data: { token: token(claims), objects: { id: 1, email } } };
    assert.equal(validateMxDropiLogin(result, email, now)?.token, result.data.token);
    assert.equal(validateMxDropiLogin(result, 'outra@example.test', now), null);
    assert.equal(validateMxDropiLogin(result, email, 3000000), null);
    assert.equal(validateMxDropiLogin({ ...result, data: { ...result.data, token: token({ ...claims, token_type: '2FA' }) } }, email, now), null);
});

test('pedido pelo navegador só é registrado após o clique e não repete tentativa sem recibo', async () => {
    const reference = 'MX-browser-fixture';
    const initial = { reference, at: 1, approvedAt: 2, mxOrder: order };
    let row = initial;
    const journal = { all: () => [row], save: (entry) => (row = entry) };
    let prepares = 0;
    let clicks = 0;
    const send = (browser) => sendMxDropiOrder({ journal, reference, preparedAt: 1, matchesProfile: () => true, browser });
    const preparationFailure = await send(async () => { prepares += 1; return { status: 422, error: 'Preço divergente' }; });
    assert.equal(preparationFailure.status, 422);
    assert.equal(row.dropi, undefined);
    const missingReceipt = async (_order, beforeSubmit) => {
        const rejected = beforeSubmit();
        if (rejected) return rejected;
        clicks += 1;
        assert.equal(row.dropi.state, 'pending');
        return {};
    };
    assert.equal((await send(missingReceipt)).status, 409);
    assert.equal(row.dropi.state, 'uncertain');
    assert.equal((await send(missingReceipt)).status, 409);
    assert.equal(clicks, 1);
    row = { ...initial, mxOrder: { ...order, address: 'Calle de Simulación 100' } };
    assert.equal((await send(missingReceipt)).status, 422);
    assert.equal(clicks, 1);
    assert.equal(prepares, 1);
});

test('autoriza o peso inteiro somente para a referência e o SKU aprovados', () => {
    assert.equal(mxDropiApprovedBrowserFallback(order, 'MX-alvo', 'MX-alvo'), 705);
    assert.equal(mxDropiApprovedBrowserFallback(order, 'MX-outro', 'MX-alvo'), undefined);
    assert.equal(mxDropiApprovedBrowserFallback({ ...order, productId: 53306 }, 'MX-alvo', 'MX-alvo'), undefined);
});
