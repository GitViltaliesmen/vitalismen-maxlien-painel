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
    #offer-info { padding: 24px; border: 1px solid #bcd8c7; border-radius: 14px; background: #edf5ef; color: #123723; text-align: center; line-height: 1.5; }
    #offer-info img { display: block; width: min(100%, 190px); height: auto; margin: 0 auto 20px; border-radius: 12px; }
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
const resources = /  <link rel="preconnect" href="https:\/\/scripts\.converteai\.net"[\s\S]*?(?=  <style>)/;
if (!resources.test(html)) throw new Error('Recursos do player ausentes.');
html = html.replace(resources, '  <template id="vsl-resources">\n$&  </template>\n');
html = insertBefore(html, '    <section id="vsl"', `    <section id="offer-info" aria-labelledby="offer-title">
      <img src="/media/sales/ec/turkesterone.png" alt="Frasco de Turkesterone" width="190" height="190" loading="lazy">
      <h1 id="offer-title">Turkesterone Ecuador</h1>
      <p>Consulte precios, disponibilidad y opciones de entrega con nuestro equipo por WhatsApp.</p>
    </section>
`);
html = html.replace('<section id="vsl" class=', '<section id="vsl" hidden class=');
html = insertBefore(html, '      <vturb-smartplayer', '      <template id="vsl-player">\n');
html = insertBefore(html, '    </section>\n\n    <div class="lead-cta"', '      </template>\n');
html = html.replace(/^      const player = document\.querySelector\('#vid-[a-f0-9]+'\);\r?\n/m, '');
html = insertBefore(html, '      player.addEventListener(\'video:ended\'', `      const phone = matchMedia('(pointer: coarse) and (hover: none)').matches && Math.min(screen.width, screen.height) <= 600;
      if (!phone) {
        cta.hidden = false;
        return;
      }
      document.querySelector('#offer-info').hidden = true;
      playerSection.append(document.querySelector('#vsl-player').content.cloneNode(true));
      playerSection.hidden = false;
      document.head.append(document.querySelector('#vsl-resources').content.cloneNode(true));
      const player = playerSection.querySelector('vturb-smartplayer');
`);
const loader = /  <script type="text\/javascript">\s*var s=document\.createElement\('script'\);([\s\S]+?)  <\/script>/;
if (!loader.test(html)) throw new Error('Inicialização do player ausente.');
html = html.replace(loader, `  <script>
    if (document.querySelector('vturb-smartplayer')) {
      const s = document.createElement('script');$1    }
  </script>`);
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
