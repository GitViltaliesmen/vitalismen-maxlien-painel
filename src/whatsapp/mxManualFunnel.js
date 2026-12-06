import { setTimeout as delay } from 'node:timers/promises';

export const MX_LIBRARY_TEXTS = Object.freeze([
    { key: 'welcome', kind: 'text', label: 'Boas-vindas personalizadas' },
    { key: 'offer', kind: 'text', label: 'Preços de Turkesterone · MXN' },
    { key: 'usage', kind: 'text', label: 'Modo de uso · Turkesterone' },
    { key: 'delivery', kind: 'text', label: 'Pedir dados de entrega', text: 'Para revisar tu entrega, ¿me compartes tu nombre completo, código postal de cinco dígitos y dirección con calle, número y colonia?' },
    { key: 'review', kind: 'text', label: 'Confirmar dados com o cliente', text: '¿Me confirmas que la cantidad y la dirección que indicaste son correctas? Así puedo continuar con la preparación de tu pedido.' }
]);

export function selectMxFunnelItems(input, catalog) {
    const keys = input?.keys;
    const seconds = input?.seconds;
    if (!Array.isArray(keys) || keys.length < 1 || keys.length > catalog.length
        || new Set(keys).size !== keys.length || !Number.isInteger(seconds) || seconds < 5 || seconds > 90) return null;
    const steps = keys.map((key) => catalog.find((item) => item.key === key));
    return steps.every(Boolean) ? { steps, intervalMs: seconds * 1000 } : null;
}

export async function runMxFunnelSelection({ journal, batch, steps, intervalMs, signal, canSend, send,
    wait = (ms, abort) => delay(ms, undefined, { signal: abort }) }) {
    let accepted = 0;
    let state = 'stopped';
    try {
        for (const step of steps) {
            await wait(accepted ? intervalMs : 0, signal);
            if (signal.aborted || !canSend()) break;
            const id = `welcome:${batch.phone}:manual:${batch.id}:${step.key}`;
            if ((await send(id, step)).status !== 'accepted') break;
            accepted += 1;
            journal.save({ ...batch, accepted });
        }
    } catch (error) {
        if (!signal.aborted) throw error;
    } finally {
        if (accepted === steps.length) state = 'complete';
        else if (signal.aborted) state = 'interrupted';
        journal.save({ ...batch, accepted, state });
    }
}
