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
let chats = [];
let profilePhone = '';
let profileData;
let saving = false;
let lastMessageSignature = '';
let connectionsOpen = false;
let dropiCatalogLoaded = false;
let selectedMessages = [];
let reading = false;
const readCursors = new Map();
const attachmentFiles = new Set(['intro.ogg', 'proof.jpeg', 'bottle.png']);
const needsRelink = () => ['logged_out', 'unexpected_number'].includes(connection);

el('countryFilter').addEventListener('change', () => { window.location.assign('/qr.html'); });
window.addEventListener('pageshow', () => { el('countryFilter').value = 'MX'; });
el('connections').addEventListener('click', () => {
    connectionsOpen = !connectionsOpen;
    el('connections').setAttribute('aria-expanded', String(connectionsOpen));
    el('connection').hidden = !connectionsOpen;
});
el('refresh').addEventListener('click', () => void refresh());
el('add-customer').addEventListener('click', () => {
    el('new-customer-form').reset();
    el('new-customer-feedback').textContent = '';
    el('new-customer').showModal();
});
el('cancel-customer').addEventListener('click', () => el('new-customer').close());
el('new-customer-form').addEventListener('submit', async (event) => {
    event.preventDefault();
    const button = el('save-new-customer');
    if (button.disabled) return;
    button.disabled = true;
    el('new-customer-feedback').textContent = '';
    try {
        const form = Object.fromEntries(new FormData(event.currentTarget));
        const result = await request('/customers', form);
        el('new-customer').close();
        el('search').value = '';
        openChat(result.phone, form.name);
        setProfileOpen(true);
        el('feedback').textContent = result.created ? 'Cliente cadastrado na fila México.' : 'Ficha existente aberta.';
    } catch (error) {
        el('new-customer-feedback').textContent = error.message;
    } finally {
        button.disabled = false;
    }
});
el('search').addEventListener('input', renderChats);
el('toggle-profile').addEventListener('click', () => setProfileOpen(el('customer-panel').hidden));
window.addEventListener('focus', () => void markDisplayedRead());
document.addEventListener('visibilitychange', () => { if (!document.hidden) void refresh(); });
window.addEventListener('scroll', () => void markDisplayedRead(), { passive: true, capture: true });
window.addEventListener('resize', () => void markDisplayedRead());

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
    selectedMessages = messages;
    const signature = JSON.stringify(messages.map(({ id, status }) => [id, status]));
    if (lastSelected === phone && signature === lastMessageSignature) return;
    const target = el('conversation');
    const scrollToEnd = lastSelected !== phone || target.scrollHeight - target.scrollTop - target.clientHeight < 48;
    lastSelected = phone;
    lastMessageSignature = signature;
    const items = messages.map((message) => {
        const bubble = document.createElement('div');
        bubble.className = message.direction === 'out' ? 'bubble out' : 'bubble';
        bubble.textContent = message.body;
        if (attachmentFiles.has(message.media) && message.status === 'accepted') {
            const audio = message.media === 'intro.ogg';
            const media = document.createElement(audio ? 'audio' : 'img');
            media.src = `./assets/${message.media}`;
            if (audio) { media.controls = true; media.preload = 'none'; }
            else media.alt = message.body;
            bubble.append(media);
        }
        const timestamp = document.createElement('small');
        const date = new Date(message.at).toLocaleString('pt-BR');
        const status = message.status === 'accepted' ? ' · Aceita pelo dispositivo' : message.status === 'unknown' ? ' · Resultado não confirmado. Confira no WhatsApp.' : '';
        timestamp.textContent = `${date}${status}`;
        bubble.append(timestamp);
        return bubble;
    });
    target.replaceChildren(...items);
    if (!items.length) {
        const empty = document.createElement('p');
        empty.className = 'empty';
        empty.textContent = 'Aguardando mensagem neste WhatsApp.';
        target.append(empty);
    }
    if (scrollToEnd) target.scrollTop = target.scrollHeight;
}

function setProfileOpen(open) {
    el('customer-panel').hidden = !open;
    el('inbox').classList.toggle('has-customer-panel', open);
    el('toggle-profile').setAttribute('aria-expanded', String(open));
}

async function markDisplayedRead() {
    if (reading || !selected || document.hidden || !document.hasFocus()) return;
    const phone = selected;
    const received = selectedMessages.findLast((item) => item.direction === 'in');
    if (!received || readCursors.get(phone) === received.id) return;
    const conversation = el('conversation');
    const bounds = conversation.getBoundingClientRect();
    const tail = conversation.lastElementChild?.getBoundingClientRect();
    if (!tail || !bounds.height || tail.bottom <= Math.max(bounds.top, 0)
        || tail.bottom > Math.min(bounds.bottom, window.innerHeight) + 4) return;
    reading = true;
    try {
        const { unreadCount } = await request(`/chats/${phone}/read`, { messageId: received.id });
        readCursors.set(phone, received.id);
        const chat = chats.find((item) => item.phone === phone);
        if (chat) { chat.unreadCount = unreadCount; renderChats(); }
    } catch {
        // The next refresh can safely retry the same read cursor.
    } finally {
        reading = false;
    }
}

function openChat(phone, name, initials = name.slice(0, 2).toUpperCase()) {
    selected = phone;
    profilePhone = '';
    profileData = undefined;
    lastMessageSignature = '';
    selectedMessages = [];
    el('chat-title').textContent = name;
    el('contact-avatar').textContent = initials;
    el('conversation').replaceChildren();
    for (const id of ['reply', 'profile', 'chat-controls', 'dropi-panel']) el(id).hidden = true;
    el('dropi-panel').open = false;
    el('dropi-use-reserve').open = false;
    el('quick-actions').open = false;
    el('profile-empty').hidden = false;
    el('text').value = '';
    el('feedback').textContent = '';
    el('profile-feedback').textContent = '';
    renderChats();
    void refresh();
}

function renderChats() {
    const filter = el('search').value.trim().toLowerCase();
    el('chat-count').textContent = `${chats.length} ${chats.length === 1 ? 'conversa' : 'conversas'}`;
    const visible = chats.filter((chat) => !filter || `${chat.name} ${chat.phone}`.toLowerCase().includes(filter));
    el('chats').replaceChildren(...visible.map((chat) => {
        const name = chat.name || `+${chat.phone}`;
        const button = document.createElement('button');
        button.type = 'button';
        button.setAttribute('aria-current', String(selected === chat.phone));
        button.classList.toggle('unread', chat.unreadCount > 0);
        const avatar = document.createElement('span');
        avatar.className = 'avatar';
        avatar.setAttribute('aria-hidden', 'true');
        avatar.textContent = chat.qa ? 'QA' : name.slice(0, 2).toUpperCase();
        const summary = document.createElement('span');
        summary.className = 'chat-summary';
        const title = document.createElement('strong');
        title.textContent = name;
        const label = document.createElement('small');
        const detail = chat.qa && !chat.inboundAt ? ' · Aguardando primeiro teste'
            : chat.manualEntry && !chat.inboundAt ? ' · Cadastro manual' : '';
        label.textContent = `+${chat.phone}${detail}`;
        summary.append(title, label);
        button.append(avatar, summary);
        if (chat.unreadCount > 0) {
            const count = document.createElement('span');
            count.className = 'unread-count';
            count.textContent = String(chat.unreadCount);
            count.setAttribute('aria-label', `${chat.unreadCount} ${chat.unreadCount === 1 ? 'mensagem não lida' : 'mensagens não lidas'}`);
            button.append(count);
        }
        button.addEventListener('click', () => {
            if (selected !== chat.phone) openChat(chat.phone, name, avatar.textContent);
        });
        return button;
    }));
}

function showProfile(result, phone) {
    if (selected !== phone) return;
    const { customer } = result;
    profileData = result;
    profilePhone = phone;
    for (const key of ['name', 'email', 'postalCode', 'colonia', 'address', 'city', 'region', 'quantity', 'status', 'payment']) {
        el('profile').elements.namedItem(key).value = customer[key] || '';
    }
    el('profile-phone').value = `+${customer.phone}`;
    el('profile-phone-title').textContent = phone === qaPhone ? 'Número de teste autorizado' : 'Número de celular (+52)';
    el('profile').hidden = !customer.hasRecord;
    el('dropi-panel').hidden = !customer.hasRecord;
    el('profile-empty').hidden = customer.hasRecord;
    el('chat-controls').hidden = !customer.hasRecord;
    el('profile-origin').hidden = !customer.sourceReference && !customer.manualEntry;
    el('profile-origin').textContent = customer.sourceReference ? `Origen registrado · ${customer.sourceReference}` : 'Cadastro manual';
    el('automation').hidden = phone !== qaPhone || !customer.hasInbound;
    el('automation').textContent = customer.automation === 'auto' ? 'Assumir atendimento' : 'Liberar auto QA';
}

async function loadDropiCatalog() {
    if (dropiCatalogLoaded) return;
    try {
        const response = await fetch('./dropi-products.json', { cache: 'no-store' });
        if (!response.ok) throw new Error('Catálogo da Dropi indisponível.');
        const catalog = await response.json();
        for (const key of ['preferred', 'reserve']) {
            const product = catalog[key];
            el(`dropi-${key}`).href = product.url;
            el(`dropi-${key}`).title = product.name;
        }
        el('dropi-feedback').textContent = '';
        dropiCatalogLoaded = true;
    } catch (error) {
        el('dropi-feedback').textContent = error.message;
    }
}

el('dropi-panel').addEventListener('toggle', () => {
    if (el('dropi-panel').open) void loadDropiCatalog();
});

async function saveProfile(automation) {
    if (saving || !selected || !profileData) return;
    const phone = selected;
    saving = true;
    const submit = el('profile').querySelector('button[type=submit]');
    submit.disabled = true;
    el('automation').disabled = true;
    try {
        const values = Object.fromEntries(new FormData(el('profile')));
        const result = await request(`/chats/${phone}/profile`, { ...values, automation });
        if (selected !== phone) return;
        showProfile(result, phone);
        el('profile-feedback').textContent = automation === 'auto' ? 'Ficha salva. Robô armado para nova entrada do checkout de QA.' : 'Ficha salva. Atendimento manual.';
        void refresh();
    } catch (error) {
        if (selected === phone) el('profile-feedback').textContent = error.message;
    } finally {
        saving = false;
        submit.disabled = false;
        el('automation').disabled = false;
    }
}

el('profile').addEventListener('submit', (event) => {
    event.preventDefault();
    void saveProfile(profileData?.customer.automation || 'manual');
});
el('automation').addEventListener('click', () => {
    if (el('profile').reportValidity()) void saveProfile(profileData?.customer.automation === 'auto' ? 'manual' : 'auto');
});
for (const template of ['welcome', 'usage']) {
    el(template).addEventListener('click', () => {
        el('quick-actions').open = false;
        const draft = profileData?.[template] || '';
        if (!el('reply').hidden) {
            el('text').value = draft;
            el('text').focus();
        } else {
            el('template-title').textContent = el(template).textContent;
            el('template-preview').value = draft;
            el('template-preview').hidden = false;
            el('template-media').hidden = true;
            el('template-dialog').showModal();
        }
    });
}
el('media').addEventListener('click', () => {
    el('quick-actions').open = false;
    el('template-title').textContent = 'Mídias do funil Turkesterone';
    el('template-preview').hidden = true;
    el('template-media').hidden = false;
    el('template-dialog').showModal();
});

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
        el('connection').hidden = !connectionsOpen && connection === 'connected';
        chats = await request('/chats');
        renderChats();
        el('inbox').hidden = false;
        const phone = selected;
        if (phone) {
            const messages = await request(`/chats/${phone}`);
            renderMessages(messages, phone);
            if (selected === phone) {
                const received = messages.some((item) => item.direction === 'in');
                el('reply').hidden = !received || connection !== 'connected' || (qaOnly && phone !== qaPhone);
                if (profilePhone !== phone || (received && !profileData?.customer.hasInbound)) {
                    showProfile(await request(`/chats/${phone}/profile`), phone);
                }
                void markDisplayedRead();
            }
        }
    } catch (error) {
        el('status').textContent = error.message;
        el('login').hidden = ![401, 403].includes(error.status);
        el('connection').hidden = el('login').hidden;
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
