'use strict';

const el = (id) => document.getElementById(id);
const base = '/api/mx-inbox';
const qaPhone = '5515998038637';
const statusLabels = {
    unlinked: 'Aguardando vínculo do WhatsApp México, final 8416.',
    connecting: 'Preparando o vínculo do WhatsApp México…',
    pairing: 'QR disponível para conectar o WhatsApp México, final 8416.',
    pairing_confirmed: 'QR lido. Confirmando a conexão do final 8416…',
    reconnecting: 'Restabelecendo a sessão do final 8416…',
    resetting: 'Preparando um novo QR para o final 8416…',
    connected: 'WhatsApp México conectado, final 8416.',
    disconnected: 'WhatsApp México desconectado, final 8416.',
    logged_out: 'WhatsApp México desconectado. O vínculo do final 8416 foi encerrado.',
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
let availableMedia = [];
let privateProofFiles = new Set();
const privateProofPreviews = new Map();
let attachment;
let sendingOpening = false;
let postalTimer;
let postalMatches = [];
let postalApplied = new Map();
let postalLookup = 0;
const postalField = el('profile').elements.namedItem('postalCode');
const readCursors = new Map();
const attachmentFiles = new Set(['intro.ogg', 'proof.jpeg', 'bottle.png']);
const needsRelink = () => ['logged_out', 'unexpected_number'].includes(connection);
const offlineStates = new Set(['unlinked', 'disconnected', 'logged_out', 'link_refused', 'conflict', 'unexpected_number']);

el('countryFilter').addEventListener('change', (event) => {
    if (event.currentTarget.value === 'EC') window.location.assign('/qr.html');
});
window.addEventListener('pageshow', () => { el('countryFilter').value = 'MX'; });
function setConnectionsOpen(open) {
    connectionsOpen = open;
    el('connections').setAttribute('aria-expanded', String(connectionsOpen));
    el('connection').hidden = !connectionsOpen;
}
el('connections').addEventListener('click', () => setConnectionsOpen(!connectionsOpen));
el('open-connections').addEventListener('click', () => {
    setConnectionsOpen(true);
    el('connection-title').focus();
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
        el('feedback').textContent = result.created ? 'Cliente cadastrado na fila México.' : 'Ficha existente aberta.';
    } catch (error) {
        el('new-customer-feedback').textContent = error.message;
    } finally {
        button.disabled = false;
    }
});
el('search').addEventListener('input', renderChats);
el('toggle-profile').addEventListener('click', () => {
    if (!el('funnel-library').hidden) {
        window.closeMxFunnel?.();
        return;
    }
    setProfileOpen(el('customer-panel').hidden);
});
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
        cache: 'no-store',
        signal: path === '/status' ? AbortSignal.timeout(6000) : undefined
    });
    if (response.status === 202 && ['/connect', '/relink'].includes(path)) return null;
    const result = await response.json().catch(() => ({}));
    if (!response.ok) throw Object.assign(new Error(result.error || 'O atendimento do México está indisponível.'), { status: response.status });
    return result;
}

function renderPrivateProof(message) {
    const image = document.createElement('img');
    image.alt = message.body;
    image.hidden = true;
    if (!privateProofPreviews.has(message.media)) {
        const load = request(`/proof-images/${encodeURIComponent(message.media)}`).then(({ src }) => {
            if (typeof src !== 'string' || !src.startsWith('data:image/jpeg;base64,')) throw new Error('Imagem inválida.');
            return src;
        }).catch((error) => {
            privateProofPreviews.delete(message.media);
            throw error;
        });
        privateProofPreviews.set(message.media, load);
    }
    void privateProofPreviews.get(message.media).then((src) => {
        image.src = src;
        image.hidden = false;
    }).catch(() => {
        const note = document.createElement('small');
        note.textContent = 'Imagem do testemunho indisponível no painel.';
        image.replaceWith(note);
    });
    return image;
}

function renderMessages(messages, phone) {
    if (selected !== phone) return;
    selectedMessages = messages;
    const signature = JSON.stringify(messages.map(({ id, status, deliveryState }) => [id, status, deliveryState]));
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
        } else if (message.status === 'accepted' && privateProofFiles.has(message.media)) {
            bubble.append(renderPrivateProof(message));
        }
        const timestamp = document.createElement('small');
        const date = new Date(message.at).toLocaleString('pt-BR');
        const delivery = mxDeliveryLabel(message);
        const status = delivery ? ` · ${delivery}` : '';
        const simulation = message.id.includes(':qa-cadence-v10:') ? ' · Simulação QA' : '';
        timestamp.textContent = `${date}${status}${simulation}`;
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

function mxDeliveryLabel(message) {
    const described = { server: 'Aceita pelo WhatsApp · aguarda entrega', delivered: 'Entregue',
        read: 'Lida', failed: 'Falhou no WhatsApp' }[message.deliveryState];
    if (described) return described;
    if (message.status === 'accepted') return 'Aceita pelo dispositivo · entrega não confirmada';
    if (message.status === 'unknown') return 'Resultado não confirmado. Confira no WhatsApp.';
    return '';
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
    window.resetMxFunnel?.();
    selected = phone;
    profilePhone = '';
    profileData = undefined;
    lastMessageSignature = '';
    selectedMessages = [];
    el('chat-title').textContent = name;
    el('contact-avatar').textContent = initials;
    el('conversation').replaceChildren();
    for (const id of ['reply', 'profile', 'chat-controls', 'dropi-panel']) el(id).hidden = true;
    if (el('prelead-reply')) el('prelead-reply').hidden = true;
    el('dropi-panel').open = false;
    el('dropi-use-reserve').open = false;
    el('quick-actions').open = false;
    el('opening-block').hidden = true;
    el('opening-empty').hidden = false;
    el('opening-empty').textContent = 'Carregando ficha…';
    setProfileOpen(true);
    el('profile-empty').hidden = false;
    el('text').value = '';
    setAttachment();
    clearPostalResults();
    postalApplied.clear();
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
            : chat.vslAt && !chat.inboundAt ? ' · VSL, aguardando WhatsApp'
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
    const source = customer.reference || customer.sourceReference;
    el('profile-origin').hidden = !source && !customer.manualEntry;
    const origin = customer.awaitingWhatsApp ? 'VSL, aguardando WhatsApp' : customer.reference ? 'Origem registrada' : 'Referência do cadastro';
    el('profile-origin').textContent = source ? `${origin} · ${source}` : 'Cadastro manual';
    el('automation').hidden = phone !== qaPhone || !customer.hasInbound;
    el('automation').textContent = customer.automation === 'auto' ? 'Assumir atendimento' : 'Liberar auto QA';
    const canOpen = phone === qaPhone ? Boolean(customer.reference) : customer.hasInbound || customer.manualEntry;
    el('opening-block').hidden = !canOpen;
    el('opening-empty').hidden = canOpen;
    el('opening-empty').textContent = 'Aguardando uma conversa elegível.';
    el('send-opening').textContent = phone === qaPhone ? 'Simulação 8637' : 'Enviar abertura completa';
    el('reply').hidden = !customer.hasRecord;
    if (el('prelead-reply')) el('prelead-reply').hidden = !customer.awaitingWhatsApp;
    updateComposer();
    clearPostalResults();
    postalApplied.clear();
}

function clearPostalResults() {
    clearTimeout(postalTimer);
    postalLookup += 1;
    postalMatches = [];
    el('postal-options').hidden = true;
    el('postal-matches').replaceChildren();
    el('postal-status').textContent = '';
}

function fillPostal({ colonia, city, region }) {
    const fields = el('profile').elements;
    for (const [key, value] of Object.entries({ colonia, city, region })) {
        if (!value) continue;
        fields.namedItem(key).value = value;
        postalApplied.set(key, value);
    }
}

postalField.addEventListener('input', () => {
    for (const [key, value] of postalApplied) {
        const input = el('profile').elements.namedItem(key);
        if (input.value === value) input.value = '';
    }
    postalApplied.clear();
    clearPostalResults();
    const code = postalField.value;
    const phone = selected;
    if (!/^\d{5}$/.test(code)) return;
    el('postal-status').textContent = 'Consultando código postal…';
    const lookup = postalLookup;
    const current = () => selected === phone && postalField.value === code && lookup === postalLookup;
    postalTimer = setTimeout(async () => {
        try {
            const matches = await request(`/postal-codes/${code}`);
            if (!current()) return;
            if (!matches.length) {
                el('postal-status').textContent = 'Código postal no encontrado. Confirma el código o captura la dirección.';
                return;
            }
            if (matches.length === 1) {
                fillPostal(matches[0]);
                el('postal-status').textContent = 'Código postal encontrado. Confirma la calle y el número.';
                return;
            }
            postalMatches = matches;
            const [first] = matches;
            const common = Object.fromEntries(['city', 'region'].map((field) => [
                field, matches.every((match) => match[field] === first[field]) ? first[field] : ''
            ]));
            fillPostal(common);
            const picker = el('postal-matches');
            picker.add(new Option('Selecciona la colonia', ''));
            matches.forEach((match, i) => picker.add(new Option(`${match.colonia} · ${match.city}`, String(i))));
            el('postal-options').hidden = false;
            el('postal-status').textContent = 'Selecciona la colonia y confirma la calle y el número.';
        } catch (error) {
            if (current()) el('postal-status').textContent = error.message;
        }
    }, 250);
});

el('postal-matches').addEventListener('change', (event) => {
    const match = postalMatches[event.currentTarget.value];
    if (match) fillPostal(match);
});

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
for (const template of ['welcome', 'offer', 'usage']) {
    el(template).addEventListener('click', () => {
        el('quick-actions').open = false;
        const draft = profileData?.[template] || '';
        if (!el('reply').hidden) {
            setAttachment();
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
function updateComposer() {
    const enabled = connection === 'connected' && (!qaOnly || selected === qaPhone);
    el('send').disabled = sending || !enabled;
    el('send-opening').disabled = sendingOpening || !enabled;
    el('text').placeholder = enabled ? 'Digite a resposta ao cliente'
        : connection !== 'connected' ? 'WhatsApp desconectado. Você pode rascunhar a resposta.' : 'Envio disponível somente para QA.';
}

function setAttachment(item) {
    attachment = item;
    el('attachment').hidden = !item;
    el('attachment-label').textContent = item?.label || '';
    el('text').disabled = Boolean(item);
    el('text').required = !item;
}

el('remove-attachment').addEventListener('click', () => setAttachment());
el('prelead-greeting')?.addEventListener('click', () => {
    const input = el('text');
    if (input.disabled) return;
    if (!input.value.trim()) input.value = 'Hola, soy Ana Lopes de Plusmen. Vi tu solicitud y estoy aquí para ayudarte. ¿Tienes alguna pregunta?';
    input.focus();
});
el('media').addEventListener('click', () => {
    el('quick-actions').open = false;
    el('template-title').textContent = 'Mídias do funil Turkesterone';
    el('template-preview').hidden = true;
    el('template-media').hidden = false;
    el('template-media').replaceChildren(...availableMedia.map((item) => {
        const button = document.createElement('button');
        button.type = 'button';
        button.textContent = item.label;
        button.addEventListener('click', () => {
            setAttachment(item);
            el('template-dialog').close();
        });
        return button;
    }));
    el('template-dialog').showModal();
});
for (const action of ['preview-opening', 'next-proof']) {
    el(action).addEventListener('click', async () => {
        const phone = selected;
        el('quick-actions').open = false;
        try {
            const { steps, nextProof } = await request(`/chats/${phone}/opening`);
            if (phone !== selected) return;
            if (action === 'next-proof') {
                const item = availableMedia.find(({ key }) => key === nextProof);
                if (!item) throw new Error('Testemunho indisponível.');
                setAttachment(item);
                return;
            }
            if (!steps.length) throw new Error('A sequência está indisponível.');
            el('template-title').textContent = 'Abertura Turkesterone';
            el('template-preview').value = steps.map((step) => step.label || step.text).join('\n\n');
            el('template-preview').hidden = false;
            el('template-media').hidden = true;
            el('template-dialog').showModal();
        } catch (error) {
            if (phone === selected) el('feedback').textContent = error.message;
        }
    });
}
el('send-opening').addEventListener('click', async () => {
    const phone = selected;
    if (!phone || el('send-opening').disabled) return;
    sendingOpening = true;
    updateComposer();
    el('quick-actions').open = false;
    try {
        const endpoint = phone === qaPhone ? 'qa-welcome' : 'opening';
        const result = await request(`/chats/${phone}/${endpoint}`, {});
        if (selected === phone) {
            const messages = {
                running: 'Abertura iniciada. Os itens aparecem na conversa conforme saem.',
                complete: 'A abertura desta conversa já foi registrada.',
                interrupted: 'A abertura foi interrompida. Continue pelo atendimento.',
                stopped: 'A abertura parou antes de terminar. Confira as mensagens na conversa.',
                legacy: 'Esta conversa já recebeu uma tentativa de abertura. Nenhum item foi reenviado.'
            };
            el('feedback').textContent = messages[result.state] || 'Confira a situação da abertura na conversa.';
        }
    } catch (error) {
        if (selected === phone) el('feedback').textContent = error.message;
    } finally {
        sendingOpening = false;
        updateComposer();
        void refresh();
    }
});

function showConnectionStatus(message, tone, showShortcut = false) {
    const label = el('status');
    if (label.textContent !== message) label.textContent = message;
    label.parentElement.dataset.tone = tone;
    el('open-connections').hidden = !showShortcut;
}

function showConnectionQr(source) {
    const image = el('qr');
    image.hidden = el('qr-instructions').hidden = !source;
    if (!source) image.removeAttribute('src');
    else if (image.getAttribute('src') !== source) image.src = source;
}

async function refresh() {
    if (loading) return;
    const initialSelection = selected;
    loading = true;
    let statusLoaded = false;
    try {
        const status = await request('/status');
        statusLoaded = true;
        connection = status.connection;
        qaOnly = status.qaOnly;
        availableMedia = status.media || [];
        privateProofFiles = new Set(status.privateProofFiles || []);
        if (Number.isFinite(status.welcomeGapSeconds)) {
            for (const time of document.querySelectorAll('[data-opening-delay]')) {
                const label = `~${Number(time.dataset.openingDelay) * status.welcomeGapSeconds} s`;
                if (time.textContent !== label) time.textContent = label;
            }
        }
        const offline = offlineStates.has(connection);
        const label = statusLabels[connection] || 'Status do WhatsApp México indisponível.';
        showConnectionStatus(connection === 'connected' && qaOnly ? `${label} Respostas pelo painel liberadas para QA.` : label,
            offline ? 'offline' : connection === 'connected' ? 'online' : 'waiting', offline || Boolean(status.qr));
        el('connect').hidden = !needsRelink() && !['unlinked', 'disconnected'].includes(connection);
        el('connect').textContent = needsRelink() ? 'Gerar novo QR para o final 8416' : 'Conectar WhatsApp final 8416';
        showConnectionQr(status.qr);
        el('login').hidden = true;
        if (selected) updateComposer();
        chats = await request('/chats');
        renderChats();
        el('inbox').hidden = false;
        const phone = selected;
        if (phone) {
            const messages = await request(`/chats/${phone}`);
            renderMessages(messages, phone);
            if (selected === phone) {
                const received = messages.some((item) => item.direction === 'in');
                if (profilePhone !== phone || (received && !profileData?.customer.hasInbound)) {
                    showProfile(await request(`/chats/${phone}/profile`), phone);
                }
                updateComposer();
                void markDisplayedRead();
            }
        }
    } catch (error) {
        const needsLogin = error.status === 401;
        const forbidden = error.status === 403;
        if (!statusLoaded || needsLogin || forbidden) {
            connection = '';
            const message = needsLogin || forbidden ? error.message : 'Não foi possível confirmar o WhatsApp México. Tentando novamente.';
            showConnectionStatus(message, 'waiting');
            if (needsLogin && el('login').hidden) setConnectionsOpen(true);
            el('login').hidden = !needsLogin;
            showConnectionQr('');
            el('connect').hidden = true;
        }
        el('inbox').hidden = true;
    } finally {
        loading = false;
        if (selected !== initialSelection && selected !== profilePhone) void refresh();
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
    if (sending || !selected || el('send').disabled) return;
    const phone = selected;
    sending = true;
    el('send').disabled = true;
    try {
        const content = attachment ? { mediaKey: attachment.key } : { text: el('text').value };
        const result = await request(`/chats/${phone}`, { ...content, requestId: crypto.randomUUID() });
        if (selected === phone) {
            el('feedback').textContent = mxDeliveryLabel(result);
            if (attachment) setAttachment();
            else el('text').value = '';
        }
    } catch (error) {
        if (selected === phone) el('feedback').textContent = error.status ? error.message : 'Confirme no WhatsApp se a mensagem saiu antes de tentar novamente.';
    } finally {
        sending = false;
        updateComposer();
        void refresh();
    }
});

void refresh();
setInterval(() => { if (!document.hidden) void refresh(); }, 5000);
