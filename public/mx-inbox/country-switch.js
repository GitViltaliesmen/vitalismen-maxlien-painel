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
