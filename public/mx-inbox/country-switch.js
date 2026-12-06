'use strict';

const countrySelector = document.querySelector('#countryFilter');
if (countrySelector) {
    countrySelector.value = 'EC';
    countrySelector.addEventListener('change', (event) => {
        if (countrySelector.value !== 'MX') return;
        event.stopImmediatePropagation();
        window.location.assign('/mx-inbox/');
    }, { capture: true });
    window.addEventListener('pageshow', () => { countrySelector.value = 'EC'; });
}

if (new URLSearchParams(window.location.search).get('retorno') === 'mx') {
    const dashboard = document.getElementById('dashboard');
    if (dashboard) {
        let checkedToken;
        const returnToMexico = async () => {
            if (dashboard.classList.contains('hidden')) return;
            const token = localStorage.getItem('vitalismen_admin_token');
            if (!token || token === checkedToken) return;
            checkedToken = token;
            try {
                const response = await fetch('/api/auth/me', {
                    headers: { Authorization: `Bearer ${token}` },
                    cache: 'no-store', signal: AbortSignal.timeout(6000)
                });
                if (!response.ok) return;
                const { user } = await response.json();
                if (user?.role === 'admin' && token === localStorage.getItem('vitalismen_admin_token')) {
                    window.location.replace('/mx-inbox/');
                }
            } catch {
                // Preserve the shared login if the account cannot be verified.
            }
        };
        new MutationObserver(returnToMexico).observe(dashboard, { attributes: true, attributeFilter: ['class'] });
        void returnToMexico();
    }
}
