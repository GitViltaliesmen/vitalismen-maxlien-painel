import assert from 'node:assert/strict';
import test from 'node:test';
import { resolveTurkesteroneDropiWarehouses, selectTurkesteroneDropiSupply } from '../src/services/turkesteroneDropiSupplyService.js';

const configured = {
    111484: { warehouseId: 101, originCityId: 1, warehouseName: 'QA Principal' },
    121970: { warehouseId: 102, originCityId: 1, warehouseName: 'QA Reserva 1' },
    110133: { warehouseId: 103, originCityId: 1, warehouseName: 'QA Reserva 2' }
};
const env = {
    DROPPI_EC_TURKESTERONE_PRODUCT_ENABLED: 'true',
    DROPPI_EC_TURKESTERONE_WAREHOUSES: JSON.stringify(configured)
};
const warehouses = resolveTurkesteroneDropiWarehouses(env);
const catalog = (stockByPriority) => warehouses.map(({ productId, warehouseId }, index) => ({
    id: productId,
    name: 'Turkesterone',
    type: 'SIMPLE',
    warehouse_product: [{ warehouse_id: warehouseId, stock: stockByPriority[index] }]
}));
const select = (stocks, quantity = 6) => selectTurkesteroneDropiSupply({ products: catalog(stocks), warehouses, quantity });

test('perfis completos liberam somente os tres IDs na ordem aprovada', () => {
    assert.equal(resolveTurkesteroneDropiWarehouses({}), null);
    assert.equal(resolveTurkesteroneDropiWarehouses({ ...env, DROPPI_EC_TURKESTERONE_WAREHOUSES: '{}' }), null);
    assert.deepEqual(warehouses.map((profile) => profile.productId), [111484, 121970, 110133]);
});

test('estoque suficiente no principal tem prioridade para todos os kits', () => {
    for (const quantity of [1, 2, 3, 6]) {
        assert.equal(select([quantity, 999, 999], quantity).catalogProduct.id, 111484);
    }
});

test('saldo menor que o kit direciona o kit inteiro ao proximo fornecedor', () => {
    for (const stock of [0, 1, 2, 3, 4, 5]) {
        assert.equal(select([stock, '6', 999]).catalogProduct.id, 121970);
    }
    assert.equal(select([4, 5, 6]).catalogProduct.id, 110133);
    assert.equal(select([4, 5, 1]).reason, 'AUTHORITATIVE_WAREHOUSE_STOCK_NOT_AVAILABLE');
});

test('estoque ausente ou invalido fica pendente sem avancar para a reserva', () => {
    for (const stock of [undefined, null, '', -1, 5.5, Infinity]) {
        assert.equal(select([stock, 6, 6]).reason, 'TURKESTERONE_WAREHOUSE_STOCK_UNVERIFIED');
    }
    const products = catalog([6, 6, 6]);
    assert.equal(selectTurkesteroneDropiSupply({ products: products.slice(1), warehouses, quantity: 6 }).reason,
        'TURKESTERONE_CATALOG_ENTRY_UNVERIFIED');
    products[0].warehouse_product[0].warehouse_id = 999;
    assert.equal(selectTurkesteroneDropiSupply({ products, warehouses, quantity: 6 }).reason,
        'TURKESTERONE_WAREHOUSE_STOCK_UNVERIFIED');
});
