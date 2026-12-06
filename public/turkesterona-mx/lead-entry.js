'use strict';

const playerScriptUrl = 'https://scripts.converteai.net/f42d75cd-946f-49c8-b0c8-bc4a98fa88fe/players/6b11b741e9f9000bd87b4d01/v4/player.js';
const businessPhone = '5515991418416';
const offerAtSeconds = 36 * 60;
const playerSection = document.querySelector('#vsl');
const form = document.querySelector('#lead-form');
const showOffer = document.querySelector('#show-lead-form');
const measure = document.querySelector('#ad-measurement');
const measureButton = document.querySelector('#allow-measurement');
const fbclid = new URLSearchParams(location.search).get('fbclid');
const landedAt = Date.now();
let openedAt;
let reference;

const showForm = () => {
  if (!form.hidden) return;
  playerSection.remove();
  showOffer.hidden = true;
  form.hidden = false;
  openedAt = Date.now();
  if (measure && /^[A-Za-z0-9_-]{10,512}$/.test(fbclid || '')) measure.hidden = false;
  document.querySelector('#lead-title').focus();
};

showOffer.addEventListener('click', showForm);

measureButton?.addEventListener('click', async () => {
  measureButton.disabled = true;
  try {
    reference ||= `TKMX-${crypto.randomUUID()}`;
    const response = await fetch('./measurement', { method: 'POST', keepalive: true,
      headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ reference, openedAt, landedAt, fbclid, consent: true }) });
    if (!response.ok) throw new Error('No se pudo registrar');
    measureButton.textContent = 'Medición permitida';
  } catch {
    measureButton.disabled = false;
    measureButton.textContent = 'Reintentar medición';
  }
});

const phoneField = form.elements.namedItem('phone');
phoneField.addEventListener('input', () => phoneField.setCustomValidity(''));
const submit = form.querySelector('button[type=submit]');

form.addEventListener('submit', async (event) => {
  event.preventDefault();
  if (submit.disabled) return;
  const data = new FormData(form);
  const digits = phoneField.value.replace(/\D/g, '');
  const phone = digits.length === 10 ? `52${digits}` : digits.replace(/^521(?=\d{10}$)/, '52');
  if (!/^[+\d ()-]+$/.test(phoneField.value.trim()) || !/^52\d{10}$/.test(phone)) {
    phoneField.setCustomValidity('Escribe un celular mexicano de 10 dígitos.');
    phoneField.reportValidity();
    return;
  }
  reference ||= `TKMX-${crypto.randomUUID()}`;
  const name = String(data.get('name') || '').trim();
  const city = String(data.get('city') || '').trim();
  const region = String(data.get('state') || '').trim();
  const details = [['Nombre', name], ['Ciudad o municipio', city], ['Estado', region]]
    .filter(([, value]) => value)
    .map(([label, value]) => `${label}: ${value}`);
  const message = ['Hola, quiero conocer la oferta de Turkesterone México.', ...details, `Referencia: ${reference}`].join('\n');
  const url = `https://wa.me/${businessPhone}?text=${encodeURIComponent(message)}`;
  document.querySelector('#wa-reopen').href = url;
  document.querySelector('#entry-status').hidden = false;
  const feedback = document.querySelector('#entry-feedback');
  feedback.textContent = 'Guardando tu solicitud…';
  submit.disabled = true;
  try {
    const saved = await fetch('./lead-entry', { method: 'POST', keepalive: true,
      signal: AbortSignal.timeout(4500), headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ reference, phone, name, city, region }) });
    if (saved.status !== 202) throw new Error('Solicitud sin recibo');
    feedback.textContent = 'Solicitud guardada. Envía el mensaje en WhatsApp para iniciar el chat.';
  } catch {
    feedback.textContent = 'Puedes completar tu solicitud enviando el mensaje en WhatsApp.';
  } finally {
    submit.disabled = false;
  }
  window.location.assign(url);
});

const phone = matchMedia('(pointer: coarse) and (hover: none)').matches && Math.min(screen.width, screen.height) <= 600;
if (phone) {
  const template = document.querySelector('#vsl-player');
  if (template) {
    document.querySelector('#offer-info').hidden = true;
    playerSection.append(template.content.cloneNode(true));
    playerSection.hidden = false;
    document.head.append(document.querySelector('#vsl-resources').content.cloneNode(true));
  }
  const player = playerSection.querySelector('vturb-smartplayer');
  player.addEventListener('video:ended', showForm, { once: true });
  player.addEventListener('ended', showForm, { once: true, capture: true });
  player.addEventListener('player:ready', () => {
    player.onTime?.(offerAtSeconds, () => { if (form.hidden) showOffer.hidden = false; }, { once: true });
  }, { once: true });

  const script = document.createElement('script');
  script.src = playerScriptUrl;
  script.async = true;
  script.addEventListener('error', () => { if (form.hidden) showOffer.hidden = false; }, { once: true });
  document.head.appendChild(script);
} else {
  playerSection.remove();
  showOffer.hidden = false;
}
