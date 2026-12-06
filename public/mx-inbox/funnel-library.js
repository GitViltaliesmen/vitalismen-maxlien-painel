'use strict';

let libraryCatalog;
let libraryKind = 'all';
let librarySelection = [];
let libraryBusy = false;
let libraryRunning = false;
const libraryKinds = { text: 'Texto', media: 'Mídia', audio: 'Áudio', block: 'Bloco' };

function libraryAction(label, action) {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = label;
    button.addEventListener('click', action);
    return button;
}

function renderLibrarySelection() {
    el('library-selection').replaceChildren(...librarySelection.map((item) => {
        const row = document.createElement('li');
        row.textContent = item.label;
        const remove = libraryAction('Remover', () => {
            librarySelection = librarySelection.filter(({ key }) => key !== item.key);
            renderLibrary();
        });
        remove.setAttribute('aria-label', `Remover ${item.label}`);
        row.append(remove);
        return row;
    }));
    el('library-send').disabled = libraryBusy || libraryRunning || !librarySelection.length || connection !== 'connected'
        || (qaOnly && selected !== qaPhone);
}

function renderLibrary() {
    if (!libraryCatalog) return;
    const reference = el('funnel-source').value === 'EC';
    const block = { key: 'opening', kind: 'block', label: 'Abertura completa · Turkesterone', detail: 'Saudação, prova social, frasco e preços' };
    const items = reference ? libraryCatalog.references : [block, ...libraryCatalog.items];
    const normalize = (value) => value.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '');
    const query = normalize(el('funnel-search').value.trim());
    const visible = items.filter(({ kind, label }) => (libraryKind === 'all' || kind === libraryKind) && normalize(label).includes(query));
    el('library-batch').hidden = reference;
    el('library-count').textContent = reference ? `${visible.length} itens · consulta do Equador` : `${visible.length} itens disponíveis`;
    el('library-list').replaceChildren(...visible.map((item) => {
        const row = document.createElement('li');
        row.className = 'library-item';
        const title = document.createElement('strong');
        title.textContent = item.label;
        const detail = document.createElement('small');
        const seconds = Math.round(item.duration || 0);
        const duration = seconds ? ` · ${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}` : '';
        detail.textContent = `${libraryKinds[item.kind]}${duration}${item.detail ? ` · ${item.detail}` : ''}`;
        row.append(title, detail);
        if (reference) return row;
        const actions = document.createElement('div');
        actions.className = 'library-item-actions';
        if (item.kind === 'block') {
            actions.append(libraryAction('Ver sequência', () => el('preview-opening').click()));
            const send = libraryAction('Enviar abertura', () => el('send-opening').click());
            send.disabled = el('opening-block').hidden || el('send-opening').disabled;
            actions.append(send);
        } else {
            actions.append(libraryAction(item.kind === 'text' ? 'Preparar texto' : 'Anexar', () => {
                if (item.kind === 'text') {
                    setAttachment();
                    el('text').value = profileData?.[item.key] || item.text || '';
                } else setAttachment(item);
                el(item.kind === 'text' ? 'text' : 'send').focus();
            }));
            if (item.playable) actions.append(libraryAction('Ouvir', () => void playLibraryAudio(item)));
            const chosen = librarySelection.some(({ key }) => key === item.key);
            const add = libraryAction(chosen ? 'No bloco' : 'Adicionar ao bloco', () => {
                librarySelection.push(item);
                renderLibrary();
            });
            add.disabled = chosen;
            actions.append(add);
        }
        row.append(actions);
        return row;
    }));
    renderLibrarySelection();
}

async function playLibraryAudio(item) {
    const phone = selected;
    try {
        const { src } = await request(`/funnel-audio/${encodeURIComponent(item.key)}`);
        if (phone !== selected || el('funnel-library').hidden) return;
        if (!src?.startsWith('data:audio/ogg;base64,')) throw new Error('Áudio indisponível.');
        const player = el('library-player');
        player.src = src;
        player.hidden = false;
        await player.play().catch(() => {});
    } catch (error) {
        if (phone === selected) el('library-progress').textContent = error.message;
    }
}

window.closeMxFunnel = () => {
    el('library-player').pause();
    el('library-player').hidden = true;
    el('funnel-library').hidden = true;
    el('profile-view').hidden = false;
    el('open-full-funnel').setAttribute('aria-expanded', 'false');
};

window.resetMxFunnel = () => {
    window.closeMxFunnel();
    librarySelection = [];
    libraryRunning = false;
    el('library-progress').textContent = '';
};

el('close-full-funnel').addEventListener('click', () => {
    window.closeMxFunnel();
    el('open-full-funnel').focus();
});
el('open-full-funnel').addEventListener('click', async () => {
    if (!el('funnel-library').hidden) return window.closeMxFunnel();
    el('quick-actions').open = false;
    setProfileOpen(true);
    el('profile-view').hidden = true;
    el('funnel-library').hidden = false;
    el('open-full-funnel').setAttribute('aria-expanded', 'true');
    el('customer-panel').scrollTop = 0;
    el('funnel-library-title').focus();
    if (window.matchMedia('(max-width: 760px)').matches) el('funnel-library').scrollIntoView({ block: 'start' });
    try {
        if (!libraryCatalog) {
            libraryCatalog = await request('/funnel-library');
            el('library-delay').value = libraryCatalog.defaultSeconds;
        }
        renderLibrary();
        void checkLibraryBatch();
    } catch (error) {
        el('library-count').textContent = error.message;
    }
});

el('funnel-search').addEventListener('input', renderLibrary);
el('funnel-source').addEventListener('change', renderLibrary);
for (const button of document.querySelectorAll('[data-library-kind]')) {
    button.addEventListener('click', () => {
        libraryKind = button.dataset.libraryKind;
        for (const filter of document.querySelectorAll('[data-library-kind]')) filter.setAttribute('aria-pressed', filter === button);
        renderLibrary();
    });
}

function showLibraryBatch(batch) {
    libraryRunning = batch?.state === 'running';
    if (batch) {
        const state = { running: 'Em andamento', complete: 'Concluído', interrupted: 'Interrompido', stopped: 'Parado' }[batch.state];
        el('library-progress').textContent = `${state} · ${batch.accepted} de ${batch.total} aceitos pelo dispositivo`;
    }
    renderLibrarySelection();
}

async function checkLibraryBatch() {
    const phone = selected;
    if (!phone || el('funnel-library').hidden) return;
    try {
        const batch = await request(`/chats/${phone}/funnel-batch`);
        if (phone === selected) showLibraryBatch(batch);
    } catch {
        // The next refresh can read the last recorded progress.
    }
}

el('library-send').addEventListener('click', async () => {
    const phone = selected;
    if (el('library-send').disabled || !el('library-delay').reportValidity()) return;
    libraryBusy = true;
    renderLibrarySelection();
    try {
        const result = await request(`/chats/${phone}/funnel-batch`, {
            keys: librarySelection.map(({ key }) => key), seconds: el('library-delay').valueAsNumber
        });
        if (phone === selected) {
            librarySelection = [];
            showLibraryBatch(result);
            renderLibrary();
        }
    } catch (error) {
        if (phone === selected) el('library-progress').textContent = error.message;
    } finally {
        libraryBusy = false;
        renderLibrarySelection();
    }
});

setInterval(() => { if (!document.hidden) void checkLibraryBatch(); }, 3000);
