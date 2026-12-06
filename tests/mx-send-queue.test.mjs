import assert from 'node:assert/strict';
import test from 'node:test';
import { createMxSendQueue, MX_SEND_GAP_MS } from '../src/whatsapp/mxSendQueue.js';

function simulatedTransport() {
    let time = 0;
    let active = 0;
    const attempts = [];
    const queue = createMxSendQueue({
        now: () => time,
        wait: async (pause) => { time += pause; }
    });
    const send = (phone, step, canSend = () => true) => queue(phone, async () => {
        assert.equal(active++, 0);
        attempts.push([phone, step, time]);
        await Promise.resolve();
        active--;
        return { status: 'accepted' };
    }, canSend);
    return { attempts, send };
}

test('first greeting starts immediately and ten conversations take distinct turns', async () => {
    const { attempts, send } = simulatedTransport();
    const requests = [send('phone-0', 'greeting')];
    assert.deepEqual(attempts, [['phone-0', 'greeting', 0]]);
    for (let phone = 1; phone < 10; phone++) requests.push(send(`phone-${phone}`, 'greeting'));
    await Promise.all(requests);
    assert.deepEqual(attempts.map(([phone, , time], index) => [phone, time - index * MX_SEND_GAP_MS]),
        Array.from({ length: 10 }, (_, index) => [`phone-${index}`, 0]));
});

test('alternates when the previous recipient has another step and drops interrupted steps', async () => {
    const { attempts, send } = simulatedTransport();
    const controller = new AbortController();
    const first = send('A', 'greeting');
    const interrupted = send('A', 'proof', () => !controller.signal.aborted);
    const second = send('B', 'greeting');
    controller.abort();
    const third = send('A', 'manual');
    assert.deepEqual((await Promise.all([first, interrupted, second, third])).map((item) => item.status),
        ['accepted', 'stopped', 'accepted', 'accepted']);
    assert.deepEqual(attempts.map(([phone, step]) => [phone, step]),
        [['A', 'greeting'], ['B', 'greeting'], ['A', 'manual']]);
});
