'use strict';

const el = (id) => document.getElementById(id);
const base = '/api/mx-inbox';
const qaPhone = '5515998038637';
const statusLabels = {
    unlinked: 'Aguardando vínculo do WhatsApp México, final 8416.',
    connecting: 'Preparando o vínculo do WhatsApp México…',
    pairing: 'No WhatsApp Business final 8416, abra Aparelhos conectados e leia este QR.',
    pairing_confirmed: 'QR lido. Confirmando a conexão do final 8416…',
    reconnecting: 'Restabelecendo a sessão do final 8416…',
    resetting: 'Preparando um novo QR para o final 8416…',
    connected: 'WhatsApp México conectado, final 8416.',
    disconnected: 'WhatsApp México desconectado.',
    logged_out: 'Vínculo encerrado. Gere um novo QR para conectar o final 8416.',
    link_refused: 'O WhatsApp recusou a conexão. Confira o estado da conta final 8416 no celular.',
    conflict: 'Conflito na sessão mexicana. Confira os aparelhos conectados no celular final 8416.',
    unexpected_number: 'O número vinculado é diferente do final 8416. O atendimento foi bloqueado.'
};
let selected = '';
let lastSelected = '';
let connection = '';
let qaOnly = true;
let loading = false;
let sending = false;
const needsRelink = () => ['logged_out', 'unexpected_number'].includes(connection);

el('countryFilter').addEventListener('change', () => { window.location.assign('/qr.html'); });
window.addEventListener('pageshow', () => { el('countryFilter').value = 'MX'; });

async function request(path, body) {
    const token = localStorage.getItem('vitalismen_admin_token') || '';
    if (!token) throw Object.assign(new Error('Entre no painel para acessar o atendimento do México.'), { status: 401 });
    const response = await fetch(`${base}${path}`, {
        method: body ? 'POST' : 'GET',
        headers: { Authorization: `Bearer ${token}`, ...(body ? { 'Content-Type': 'application/json' } : {}) },
        body: body ? JSON.stringify(body) : undefined,
        cache: 'no-store'
    });
    if (response.status === 202 && ['/connect', '/relink'].includes(path)) return null;
    const result = await response.json().catch(() => ({}));
    if (!response.ok) throw Object.assign(new Error(result.error || 'O atendimento do México está indisponível.'), { status: response.status });
    return result;
}

function renderMessages(messages, phone) {
    if (selected !== phone) return;
    const target = el('conversation');
    const scrollToEnd = lastSelected !== phone || target.scrollHeight - target.scrollTop - target.clientHeight < 48;
    lastSelected = phone;
    const items = messages.map((message) => {
        const bubble = document.createElement('div');
        bubble.className = message.direction === 'out' ? 'bubble out' : 'bubble';
        bubble.textContent = message.body;
        const timestamp = document.createElement('small');
        const date = new Date(message.at).toLocaleString('pt-BR');
        const status = message.status === 'accepted' ? ' · Aceita pelo dispositivo' : message.status === 'unknown' ? ' · Resultado não confirmado. Confira no WhatsApp.' : '';
        timestamp.textContent = `${date}${status}`;
        bubble.append(timestamp);
        return bubble;
    });
    target.replaceChildren(...items);
    if (scrollToEnd) target.scrollTop = target.scrollHeight;
}

async function refresh() {
    if (loading) return;
    loading = true;
    try {
        const status = await request('/status');
        connection = status.connection;
        qaOnly = status.qaOnly;
        el('status').textContent = `${statusLabels[connection] || 'Status indisponível.'}${connection === 'connected' && qaOnly ? ' Respostas pelo painel liberadas para QA.' : ''}`;
        el('connect').hidden = !needsRelink() && !['unlinked', 'disconnected'].includes(connection);
        el('connect').textContent = needsRelink() ? 'Gerar novo QR para o final 8416' : 'Conectar WhatsApp final 8416';
        el('qr').hidden = !status.qr;
        if (status.qr) el('qr').src = status.qr;
        else el('qr').removeAttribute('src');
        el('login').hidden = true;
        const chats = await request('/chats');
        const buttons = chats.map((chat) => {
            const button = document.createElement('button');
            button.type = 'button';
            button.setAttribute('aria-current', String(selected === chat.phone));
            button.textContent = chat.name || `+${chat.phone}`;
            const label = document.createElement('small');
            const detail = chat.inboundAt > chat.replyAt ? ' · Aguardando resposta registrada no painel'
                : chat.qa && !chat.inboundAt ? ' · Aguardando primeira mensagem de teste' : '';
            label.textContent = `+${chat.phone}${detail}`;
            button.append(label);
            button.addEventListener('click', () => {
                selected = chat.phone;
                el('chat-title').textContent = button.firstChild.textContent;
                el('conversation').replaceChildren();
                el('reply').hidden = true;
                el('text').value = '';
                el('feedback').textContent = '';
                void refresh();
            });
            return button;
        });
        el('chats').replaceChildren(...buttons);
        if (!buttons.length) el('chats').textContent = 'As novas entradas aparecem aqui após conectar o WhatsApp.';
        el('inbox').hidden = false;
        const phone = selected;
        if (phone) {
            const messages = await request(`/chats/${phone}`);
            renderMessages(messages, phone);
            if (selected === phone) {
                const received = messages.some((item) => item.direction === 'in');
                el('reply').hidden = !received || connection !== 'connected' || (qaOnly && phone !== qaPhone);
            }
        }
    } catch (error) {
        el('status').textContent = error.message;
        el('login').hidden = ![401, 403].includes(error.status);
        el('inbox').hidden = true;
        el('qr').hidden = true;
        el('qr').removeAttribute('src');
        el('connect').hidden = true;
    } finally {
        loading = false;
    }
}

el('connect').addEventListener('click', async () => {
    el('connect').disabled = true;
    el('connection-feedback').textContent = '';
    try { await request(needsRelink() ? '/relink' : '/connect', {}); }
    catch (error) { el('connection-feedback').textContent = error.message; }
    finally { el('connect').disabled = false; }
    void refresh();
});

el('reply').addEventListener('submit', async (event) => {
    event.preventDefault();
    if (sending || !selected) return;
    const phone = selected;
    sending = true;
    el('send').disabled = true;
    try {
        const result = await request(`/chats/${phone}`, { text: el('text').value, requestId: crypto.randomUUID() });
        if (selected === phone) {
            el('feedback').textContent = result.status === 'accepted' ? 'Resposta aceita pelo dispositivo.' : 'Resultado incerto. Verifique no WhatsApp antes de tentar novamente.';
            el('text').value = '';
        }
    } catch (error) {
        el('feedback').textContent = error.status ? error.message : 'Confirme no WhatsApp se a mensagem saiu antes de tentar novamente.';
    } finally {
        sending = false;
        el('send').disabled = false;
        void refresh();
    }
});

void refresh();
setInterval(() => { if (!document.hidden) void refresh(); }, 5000);
