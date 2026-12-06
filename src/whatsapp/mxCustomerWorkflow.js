import { setTimeout as delay } from 'node:timers/promises';

export const MX_OFFERS = Object.freeze({ 1: '705.86', 3: '1,588.43', 6: '2,902.48' });
export const MX_PROOF_KEYS = Object.freeze(['proof', 'proof2', 'proof3', 'proof4']);
export const MX_WELCOME_GAP_MS = 15_000;
export const MX_HOW_TO_USE = '📄 Modo de uso — Turkesterone\n\n📦 Sigue la porción y las indicaciones de la etiqueta del frasco que recibiste. No excedas la cantidad indicada.\n\n📲 Si la etiqueta no se lee bien o tienes alguna duda, envíame una foto de la parte posterior del frasco. Si tomas medicamentos o tienes dudas sobre si puedes usarlo, consúltalo con un profesional de salud.';

const field = (text, label) => text.split(/\r?\n/).find((line) => line.startsWith(`${label}:`))?.slice(label.length + 1).trim() || '';
const mexicoHour = new Intl.DateTimeFormat('es-MX', { timeZone: 'America/Mexico_City', hour: 'numeric', hourCycle: 'h23' });

export function readMxCheckout(text = '') {
    if (!text.startsWith('Hola, quiero conocer la oferta de Turkesterone México.')) return null;
    const reference = field(text, 'Referencia');
    if (!/^TKMX-[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(reference)) return null;
    return { name: field(text, 'Nombre').slice(0, 160), city: field(text, 'Ciudad o municipio').slice(0, 80), region: field(text, 'Estado').slice(0, 80), reference };
}

export function isFreshMxCheckout(record, now = Date.now()) {
    const age = now - record.at;
    return Number.isFinite(age) && age >= -5_000 && age <= 10_000 && Boolean(readMxCheckout(record.body));
}

export function buildMxWelcome(name = '', at = Date.now()) {
    const first = name.trim().split(/\s+/, 1)[0];
    const hour = Number(mexicoHour.formatToParts(at).find(({ type }) => type === 'hour').value);
    const salute = hour < 12 ? 'Buenos días' : hour < 19 ? 'Buenas tardes' : 'Buenas noches';
    const hello = /^[\p{L}\p{M}][\p{L}\p{M}'’-]{0,39}$/u.test(first || '') ? `${salute}, ${first}.` : `${salute}.`;
    return `${hello} ¿Cómo estás? Soy Ana Lopes, del equipo de la Dra. María Fernandes. Estoy aquí para responder tus dudas y ayudarte a elegir la opción que más te convenga. Cuenta conmigo.`;
}

export function buildMxOffer() {
    const prices = Object.entries(MX_OFFERS).map(([qty, price]) => `• ${qty} ${qty === '1' ? 'frasco' : 'frascos'}: MXN ${price}`);
    return ['Estos son los precios de Turkesterone México:', '', ...prices, '', '¿Cuántos frascos deseas?'].join('\n');
}

export function mxOpeningReply(message) {
    const text = message.trim().toLowerCase().normalize('NFD').replace(/\p{M}/gu, '');
    if (/\b(?:no me interesa|no estoy interesad[oa]|no me (?:contactes|escribas)|deja de (?:escribirme|contactarme)|darme de baja|cancelar)\b/.test(text)) return '';
    const amount = /^(?:(?:quiero|deseo)\s+)?(1|3|6|un|uno|tres|seis)(?:\s+frascos?)?[.!]?$/.exec(text)?.[1];
    const quantity = ({ un: 1, uno: 1, tres: 3, seis: 6 })[amount] || Number(amount);
    if (Object.hasOwn(MX_OFFERS, quantity)) {
        const unit = quantity === 1 ? 'frasco' : 'frascos';
        return `La presentación de ${quantity} ${unit} cuesta MXN ${MX_OFFERS[quantity]}. Si deseas seguir, ¿me compartes tu código postal de cinco dígitos?`;
    }
    if (/\b(?:precio|precios|cuanto cuesta|cuanto sale|cuanto vale|cual es el costo)\b/.test(text)) return buildMxOffer();
    if (/\b(?:envio|entrega|entregan|envian|cobertura|a domicilio)\b/.test(text)) {
        return '¿Me compartes tu código postal de cinco dígitos para revisar las opciones de entrega?';
    }
    return 'Gracias por tu mensaje. Una persona de nuestro equipo te ayudará con esta consulta.';
}

export function nextMxProof(journal, phone, media) {
    const proofs = MX_PROOF_KEYS.map((key) => media.find((item) => item.key === key));
    const last = journal.all().findLast((row) => row.phone === phone && row.direction === 'out'
        && proofs.some((proof) => proof && proof.file === row.media));
    const position = proofs.findIndex((proof) => proof && proof.file === last?.media);
    if (position < 0) {
        const assigned = journal.all().filter((row) => row.openingProof && !row.qaSimulation).length;
        return proofs[assigned % proofs.length];
    }
    return proofs[(position + 1) % proofs.length];
}

export function mxWelcomePlan({ journal, record, media }) {
    const { phone, at } = record;
    const assignment = journal.get(`opening:${phone}`);
    const proof = assignment ? media.find(({ key }) => key === assignment.openingProof) : nextMxProof(journal, phone, media);
    const bottle = media.find(({ key }) => key === 'bottle');
    if (!proof || !bottle) return [];
    return [
        { key: 'greeting', text: buildMxWelcome(mxCustomerProfile(journal, phone).name, assignment?.at ?? at) },
        proof,
        bottle,
        { key: 'offer', text: buildMxOffer() }
    ];
}

export function mxCustomerProfile(journal, phone) {
    const records = journal.all().filter((item) => item.phone === phone);
    const rows = records.filter((item) => item.direction === 'in');
    const vslLead = records.findLast((item) => item.vslLead);
    const saved = journal.get(`profile:${phone}`);
    const checkout = rows.map((item) => readMxCheckout(item.body)).findLast(Boolean);
    return {
        country: 'MX', phone, hasInbound: rows.length > 0, hasRecord: Boolean(saved || rows.length || vslLead),
        name: checkout?.name || rows.at(-1)?.name || vslLead?.name || '', city: checkout?.city || vslLead?.city || '',
        region: checkout?.region || vslLead?.region || '',
        email: '', postalCode: '', address: '', colonia: '', payment: '', quantity: '', status: 'novo', automation: 'manual',
        ...saved?.profile,
        reference: checkout?.reference || '', sourceReference: saved?.sourceReference || vslLead?.reference || '',
        awaitingWhatsApp: Boolean(vslLead && !rows.length),
        manualEntry: Boolean(saved?.manualEntry)
    };
}

export function registerMxManualCustomer(journal, input = {}) {
    const written = String(input?.phone || '').trim();
    if (!/^\+?[\d ()-]+$/.test(written)) return null;
    const digits = written.replace(/\D/g, '');
    const phone = digits.length === 10 ? `52${digits}` : digits;
    if (!/^52\d{10}$/.test(phone)) return null;
    const name = typeof input?.name === 'string' ? input.name.trim() : '';
    if (!name || name.length > 160) return null;
    const sourceReference = String(input?.sourceReference || '').trim();
    if (sourceReference && !/^(?:TKEC|TKMX)-[A-F0-9]{8}-[A-F0-9]{4}-4[A-F0-9]{3}-[89AB][A-F0-9]{3}-[A-F0-9]{12}$/i.test(sourceReference)) return null;
    const current = mxCustomerProfile(journal, phone);
    if (current.hasRecord) {
        const saved = journal.get(`profile:${phone}`);
        if (sourceReference && saved?.manualEntry && !saved.sourceReference) journal.save({ ...saved, sourceReference });
        return { phone, created: false };
    }
    const profile = mxCustomerChanges({ name, city: input.city, region: input.region, status: 'novo', automation: 'manual' });
    journal.save({ id: `profile:${phone}`, phone, profile, manualEntry: true, sourceReference, at: Date.now() });
    return { phone, created: true };
}

export function mxCustomerChanges(input = {}) {
    const text = (key, max) => typeof input[key] === 'string' ? input[key].trim().slice(0, max) : '';
    const postalCode = text('postalCode', 30);
    const email = text('email', 254);
    const payment = text('payment', 20);
    const quantity = text('quantity', 6);
    const status = text('status', 20);
    const automation = text('automation', 20);
    if ((postalCode && !/^\d{5}$/.test(postalCode)) || (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))
        || !['', 'card', 'cod'].includes(payment) || (quantity && !Object.hasOwn(MX_OFFERS, quantity))
        || !['novo', 'atendimento', 'pendente', 'concluido'].includes(status) || !['manual', 'auto'].includes(automation)) return null;
    return { name: text('name', 160), email, postalCode, colonia: text('colonia', 100), address: text('address', 240),
        city: text('city', 80), region: text('region', 80), payment, quantity, status, automation };
}

export async function runMxWelcome({ authorized, now = Date.now, ...opening }) {
    const { journal, record, canSend } = opening;
    const permitted = authorized || (() => mxCustomerProfile(journal, record.phone).automation === 'auto');
    if (!isFreshMxCheckout(record, now()) || !canSend() || !permitted()) return;
    return deliverMxWelcome({ ...opening, canSend: () => canSend() && permitted() });
}

export function mxOpeningId(phone, qaSimulation = false) {
    return qaSimulation ? `opening:qa-cadence-v10:${phone}` : `opening:${phone}`;
}

export async function deliverMxWelcome({ journal, record, send, canSend, media, signal, qaSimulation = false,
    wait = (ms, abort) => delay(ms, undefined, { signal: abort }) }) {
    const { phone } = record;
    // The previous version already introduced this contact, even if its outcome was uncertain.
    const openingId = mxOpeningId(phone, qaSimulation);
    const prior = journal.get(openingId);
    if (prior || (!qaSimulation && journal.get(`welcome:${phone}:welcome`))) {
        return prior?.state ? { state: prior.state, accepted: prior.accepted || 0, total: 4 } : { legacy: true };
    }
    const steps = mxWelcomePlan({ journal, record, media });
    if (!steps.length || !canSend() || signal?.aborted) return { accepted: 0, total: 4 };
    const opening = { id: openingId, phone, at: record.at, triggerId: record.id, openingProof: steps[1].key, qaSimulation };
    journal.save({ ...opening, state: 'running' });
    let accepted = 0;
    let state = 'stopped';
    try {
        for (const step of steps) {
            await wait(accepted ? MX_WELCOME_GAP_MS : 0, signal);
            if (signal?.aborted || !canSend()) break;
            const cadence = qaSimulation ? 'qa-cadence-v10' : 'v10';
            const id = `welcome:${phone}:${cadence}:${step.key}`;
            const outcome = await send(id, step);
            if (outcome.status !== 'accepted') break;
            accepted += 1;
        }
    } catch (error) {
        if (!signal?.aborted) throw error;
    } finally {
        if (accepted === steps.length) state = 'complete';
        else if (signal?.aborted) state = 'interrupted';
        journal.save({ ...opening, accepted, state });
    }
    return { accepted, total: steps.length, state };
}
