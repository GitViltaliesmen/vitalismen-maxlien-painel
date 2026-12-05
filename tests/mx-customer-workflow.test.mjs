import assert from 'node:assert/strict';
import { test } from 'node:test';
import { buildMxWelcome, mxCustomerChanges, mxCustomerProfile, readMxCheckout, registerMxManualCustomer, runMxWelcome } from '../src/whatsapp/mxCustomerWorkflow.js';
import { listMxChats, MX_QA } from '../src/whatsapp/mxInbox.js';

const phone = MX_QA;
const form = 'Hola, quiero conocer la oferta de Turkesterone México.\nNombre: Ana Pérez\nCidade: Quito\nCiudad o municipio: Puebla\nEstado: Puebla\nReferencia: TKMX-b9321234-1736-4ab0-8548-ac5791933d03';
const journalFactory = () => {
    const records = new Map();
    return { get: (id) => records.get(id), all: () => [...records.values()], save: (row) => records.set(row.id, row) };
};

test('importa dados do TKMX, preserva o zero do código postal e mantém a ficha separada', () => {
    const journal = journalFactory();
    journal.save({ id: 'in1', phone, body: form, direction: 'in' });
    assert.equal(readMxCheckout(form).city, 'Puebla');
    assert.equal(readMxCheckout(form.replace('TKMX-', 'TKEC-')), null);
    const changes = mxCustomerChanges({ ...mxCustomerProfile(journal, phone), postalCode: '06000', quantity: '3', payment: 'cod' });
    journal.save({ id: `profile:${phone}`, phone, profile: changes });
    assert.equal(mxCustomerProfile(journal, phone).postalCode, '06000');
    assert.equal(mxCustomerChanges({ ...changes, postalCode: '6000' }), null);
    assert.equal(mxCustomerChanges({ ...changes, quantity: '2' }), null);
    assert.equal(mxCustomerProfile(journal, '525500001092').postalCode, '');
    assert.match(buildMxWelcome(changes.name), /Hola, Ana\..*\n\nEstos son los precios/s);
    assert.match(buildMxWelcome(changes.name), /MXN 1,588.43/);
});

test('o robô exige entrada nova, autorização e modo auto e para diante de tentativa incerta', async () => {
    const journal = journalFactory();
    const at = Date.now();
    const record = { id: 'in1', phone, direction: 'in', body: form, at };
    journal.save(record);
    const sent = [];
    const info = { journal, record, media: [{ key: 'intro' }, { key: 'proof' }, { key: 'bottle' }], canSend: () => true,
        send: async (id, step) => {
            sent.push(step.key);
            const row = { id, status: step.key === 'intro' ? 'unknown' : 'accepted' };
            journal.save(row);
            return row;
        }
    };
    await runMxWelcome(info);
    journal.save({ id: `profile:${phone}`, profile: { automation: 'auto' } });
    await runMxWelcome({ ...info, canSend: () => false });
    await runMxWelcome({ ...info, record: { ...record, at: at - 3600_000 } });
    assert.deepEqual(sent, []);
    await runMxWelcome(info);
    await runMxWelcome(info);
    assert.deepEqual(sent, ['welcome', 'intro']);
});

test('uma conversa nova recebe a sequência aprovada uma única vez', async () => {
    const journal = journalFactory();
    journal.save({ id: `profile:${phone}`, profile: { automation: 'auto' } });
    const sent = [];
    const run = { journal, record: { phone, body: form, at: Date.now() }, canSend: () => true,
        media: [{ key: 'intro' }, { key: 'proof' }, { key: 'bottle' }], send: async (id, step) => {
            const row = { id, status: 'accepted' };
            sent.push(step.key);
            journal.save(row);
            return row;
        }
    };
    await runMxWelcome(run);
    await runMxWelcome(run);
    assert.deepEqual(sent, ['welcome', 'intro', 'proof', 'bottle']);
});

test('adiciona um cliente MX sem fabricar conversa e preserva a referência EC', () => {
    const journal = journalFactory();
    const sourceReference = 'TKEC-b9321234-1736-4ab0-8548-ac5791933d03';
    const input = { phone: '+52 (81) 5555-0180', name: 'Cliente QA simulado', city: 'Monterrey', region: 'Nuevo León', sourceReference };
    const added = registerMxManualCustomer(journal, input);
    assert.deepEqual(added, { phone: '528155550180', created: true });
    assert.deepEqual(registerMxManualCustomer(journal, { ...input, phone: '8155550180', name: 'Duplicado' }), { phone: added.phone, created: false });
    assert.equal(registerMxManualCustomer(journal, { ...input, phone: '+55 15 99803-8637' }), null);
    assert.equal(journal.all().some((item) => item.direction === 'in' || item.direction === 'out'), false);
    const profile = mxCustomerProfile(journal, added.phone);
    assert.equal(profile.sourceReference, sourceReference);
    assert.equal(profile.reference, '');
    assert.equal(profile.name, input.name);
    assert.equal(profile.hasInbound, false);
    assert.equal(profile.hasRecord, true);
    assert.equal(profile.automation, 'manual');
    assert.equal(listMxChats(journal)[0].phone, MX_QA);
    assert.equal(listMxChats(journal)[1].phone, added.phone);
});
