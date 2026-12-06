import { setTimeout as delay } from 'node:timers/promises';

export const MX_SEND_GAP_MS = 2_000;

export function createMxSendQueue({ now = Date.now, wait = delay, gapMs = MX_SEND_GAP_MS } = {}) {
    const pending = [];
    let active = false;
    let lastStart = -Infinity;
    let lastPhone;

    async function drain() {
        active = true;
        try {
            while (pending.length) {
                const nextIndex = pending.findIndex((job) => job.phone !== lastPhone);
                const [job] = pending.splice(Math.max(0, nextIndex), 1);
                try {
                    if (!job.canSend()) { job.resolve({ status: 'stopped' }); continue; }
                    const pause = Math.max(0, lastStart + gapMs - now());
                    if (pause) await wait(pause);
                    if (!job.canSend()) { job.resolve({ status: 'stopped' }); continue; }
                    lastStart = now();
                    lastPhone = job.phone;
                    job.resolve(await job.send());
                } catch (error) {
                    job.reject(error);
                }
            }
        } finally {
            active = false;
        }
    }

    return (phone, send, canSend) => new Promise((resolve, reject) => {
        pending.push({ phone, send, canSend, resolve, reject });
        if (!active) void drain();
    });
}
