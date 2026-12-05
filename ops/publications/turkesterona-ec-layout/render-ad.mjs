import { readFile } from 'node:fs/promises';

const htmlPath = process.argv[2];
if (process.argv.length !== 3) throw new Error('Informe o caminho do HTML aprovado.');

const source = await readFile(htmlPath, 'utf8');
const preview = await readFile(new URL('./ad-preview-head.html', import.meta.url), 'utf8');

function insertBefore(html, marker, insertion) {
    if (html.split(marker).length !== 2) throw new Error(`Marcador do HTML aprovado ausente ou duplicado: ${marker}`);
    return html.replace(marker, insertion + marker);
}

const measurementHead = `  <script type="module" src="./checkout-measurement.js?v=2"></script>
  <style>
    #checkout-measurement-option { display: flex; gap: 8px; align-items: flex-start; }
    #checkout-measurement-option input { flex: 0 0 16px; width: 16px; min-height: 16px; margin: 2px 0 0; }
  </style>
`;
const consent = `      <label id="checkout-measurement-option" class="privacy">
        <input type="checkbox" id="checkout-measurement-consent" autocomplete="off">
        <span>Acepto que Meta mida el inicio de mi consulta para evaluar los anuncios. Opcional.</span>
      </label>
`;
const notifyCheckout = `        form.dispatchEvent(new CustomEvent('turkesterone:checkout-start', { detail: reference }));
`;
let html = insertBefore(source, '</head>', preview + measurementHead);
html = insertBefore(html, '      <button type="submit" disabled>', consent);
html = insertBefore(html, '        const registration = persistEntry(payload);', notifyCheckout);
const navigation = 'openTurkesteroneWhatsAppDraft({ url, windowApi: window });';
if (html.split(navigation).length !== 2) throw new Error('Navegação do checkout ausente ou duplicada.');
html = html.replace(navigation, `openTurkesteroneWhatsAppDraft({ url, windowApi: {
          open: (...args) => window.open(...args),
          location: { assign(target) {
            const navigate = () => window.location.assign(target);
            if (form.dispatchEvent(new CustomEvent('turkesterone:checkout-same-tab', {
              cancelable: true, detail: navigate
            }))) navigate();
          } }
        } });`);
process.stdout.write(html);
