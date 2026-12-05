import assert from 'node:assert/strict';
import { test } from 'node:test';
import { buildMxOffer, buildMxWelcome, deliverMxWelcome, MX_PROOF_KEYS, mxCustomerChanges, mxCustomerProfile, mxOpeningReply, nextMxProof, readMxCheckout, registerMxManualCustomer, runMxWelcome } from '../src/whatsapp/mxCustomerWorkflow.js';
import { listMxChats, MX_QA } from '../src/whatsapp/mxInbox.js';

const phone = MX_QA;
const form = 'Hola, quiero conocer la oferta de Turkesterone México.\nNombre: Ana Pérez\nCidade: Quito\nCiudad o municipio: Puebla\nEstado: Puebla\nReferencia: TKMX-b9321234-1736-4ab0-8548-ac5791933d03';
const media = [...MX_PROOF_KEYS, 'bottle'].map((key) => ({ key, file: `${key}.jpeg` }));
const virtualWait = async () => {};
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
    assert.match(buildMxWelcome(changes.name, Date.parse('2026-12-05T08:00:00Z')), /^Buenos días, Ana\..*Ana Lopes/);
    assert.match(buildMxWelcome(changes.name, Date.parse('2026-12-05T19:00:00Z')), /^Buenas tardes, Ana\./);
    assert.match(buildMxWelcome(changes.name, Date.parse('2026-12-06T02:00:00Z')), /^Buenas noches, Ana\./);
    assert.doesNotMatch(buildMxWelcome(changes.name), /MXN/);
    assert.match(buildMxOffer(), /MXN 705\.86.*MXN 1,588\.43.*MXN 2,902\.48.*¿Cuántos frascos deseas\?/s);
});

test('o robô exige entrada nova, autorização e modo auto e para diante de tentativa incerta', async () => {
    const journal = journalFactory();
    const at = Date.now();
    const record = { id: 'in1', phone, direction: 'in', body: form, at };
    journal.save(record);
    const sent = [];
    const info = { journal, record, media, wait: virtualWait, canSend: () => true,
        send: async (id, step) => {
            sent.push(step.key);
            const row = { id, status: step.key === 'proof' ? 'unknown' : 'accepted' };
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
    assert.deepEqual(sent, ['greeting', 'proof']);
});

test('uma conversa nova recebe a sequência aprovada uma única vez', async () => {
    const journal = journalFactory();
    journal.save({ id: `profile:${phone}`, profile: { automation: 'auto' } });
    const sent = [];
    const run = { journal, record: { phone, body: form, at: Date.now() }, wait: virtualWait, canSend: () => true,
        media, send: async (id, step) => {
            const row = { id, status: 'accepted' };
            sent.push(step.key);
            journal.save(row);
            return row;
        }
    };
    await runMxWelcome(run);
    await runMxWelcome(run);
    assert.deepEqual(sent, ['greeting', 'proof', 'bottle', 'offer']);
});

test('a abertura gira entre os quatro testemunhos e preserva contatos da abertura anterior', async () => {
    const journal = journalFactory();
    const at = Date.parse('2026-12-05T19:00:00Z');
    const proofs = [];
    const clients = ['528155550180', '528155550181', '528155550182', '528155550183', '528155550184'];
    const run = (phone) => deliverMxWelcome({ journal, record: { phone, at }, media, wait: virtualWait, canSend: () => true,
        send: async (id, step) => {
            if (MX_PROOF_KEYS.includes(step.key)) proofs.push(step.key);
            const row = { id, phone, direction: 'out', media: step.file, status: 'accepted' };
            journal.save(row);
            return row;
        }
    });
    for (const client of clients) await run(client);
    await run(clients[0]);
    assert.deepEqual(proofs, ['proof', 'proof2', 'proof3', 'proof4', 'proof']);
    assert.equal(nextMxProof(journal, clients[0], media).key, 'proof2');
    journal.save({ id: 'manual-proof2', phone: clients[0], direction: 'out', media: 'proof2.jpeg', status: 'unknown' });
    assert.equal(nextMxProof(journal, clients[0], media).key, 'proof3');
    journal.save({ id: `welcome:${MX_QA}:welcome`, status: 'accepted' });
    assert.deepEqual(await run(MX_QA), { legacy: true });
    assert.equal(proofs.length, 5);
});

test('envia a saudação sem atraso e espaça os demais itens em 15 segundos', async () => {
    const journal = journalFactory();
    const record = { id: 'in-timed', phone, body: form, at: Date.now() };
    const cadence = [];
    let elapsed = 0;
    const result = await runMxWelcome({ journal, record, media, authorized: () => true, canSend: () => true,
        wait: async (ms) => { elapsed += ms; },
        send: async (id, step) => {
            cadence.push([step.key, elapsed]);
            const row = { id, status: 'accepted' };
            journal.save(row);
            return row;
        }
    });
    assert.deepEqual(cadence, [['greeting', 0], ['proof', 15000], ['bottle', 30000], ['offer', 45000]]);
    assert.equal(result.state, 'complete');
});

test('a prova de aprovação usa um registro separado e só executa uma vez no QA', async () => {
    const journal = journalFactory();
    const historical = { id: `welcome:${phone}:welcome`, phone, status: 'accepted' };
    journal.save(historical);
    const outputs = [];
    const opening = {
        journal, record: { id: 'qa-synthetic', phone, body: form, at: Date.now() }, media,
        authorized: () => true, canSend: () => true, wait: virtualWait,
        send: async (id, step) => {
            outputs.push(step.key);
            assert.match(id, /:qa-cadence-v10:/);
            return { status: 'accepted' };
        }
    };
    assert.deepEqual(await runMxWelcome(opening), { legacy: true });
    const qaResult = await runMxWelcome({ ...opening, qaSimulation: true });
    assert.equal(qaResult.state, 'complete');
    assert.equal(qaResult.accepted, 4);
    assert.deepEqual(await runMxWelcome({ ...opening, qaSimulation: true }), qaResult);
    assert.deepEqual(outputs, ['greeting', 'proof', 'bottle', 'offer']);
    assert.deepEqual(journal.get(historical.id), historical);
    assert.equal(journal.get(`opening:${phone}`), undefined);
});

test('uma pergunta durante a abertura cancela as mídias restantes sem retomar depois', async () => {
    const journal = journalFactory();
    const controller = new AbortController();
    const record = { id: 'in-interrupted', phone, body: form, at: Date.now() };
    const sent = [];
    const opening = { journal, record, media, signal: controller.signal, canSend: () => true,
        wait: async (ms) => {
            if (ms > 0) {
                controller.abort();
                throw new Error('Simulated interruption');
            }
        },
        send: async (id, step) => {
            sent.push(step.key);
            const row = { id, status: 'accepted' };
            journal.save(row);
            return row;
        }
    };
    const result = await deliverMxWelcome(opening);
    assert.deepEqual(result, { accepted: 1, total: 4, state: 'interrupted' });
    assert.equal((await deliverMxWelcome({ ...opening, signal: undefined, wait: virtualWait })).state, 'interrupted');
    assert.deepEqual(sent, ['greeting']);
    assert.match(mxOpeningReply('¿Cuánto cuesta?'), /MXN 705\.86/);
    assert.match(mxOpeningReply('Quiero tres frascos'), /MXN 1,588\.43/);
    assert.match(mxOpeningReply('¿Cuánto tarda?'), /persona de nuestro equipo/);
    assert.equal(mxOpeningReply('No me contactes más'), '');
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
