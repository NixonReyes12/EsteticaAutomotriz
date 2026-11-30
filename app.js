'use strict';

/* ============ CONFIGURACIÓN: editá solo esta sección ============ */
const CONFIG = {
  whatsapp: '62961009',      // 8 dígitos, sin +506 ni guiones. Ej: '88881234'
  mapsLink: 'https://maps.app.goo.gl/TXnj2D9fkR1eWNJF8',     // Link de Google Maps o Waze
  negocio: 'Estética Automotriz Coronado'
};

/* ============ DATOS ============ */
// lav = recargo fijo en lavados (₡) | det = recargo porcentual en detallado
const VEHICLES = [
  { id: 'sedan',  name: 'Sedán / Hatchback',  note: 'Precio base',          lav: 0,    det: 0 },
  { id: 'suv',    name: 'SUV / Crossover',    note: '+₡2.000 lavados · +15% detallado', lav: 2000, det: 0.15 },
  { id: 'pickup', name: 'Pickup / 4x4 Grande', note: '+₡3.000 lavados · +20% detallado', lav: 3000, det: 0.20 }
];

const SERVICES = [
  { id: 'express',  type: 'lav', name: 'Lavado Express',  base: 10000, desc: 'Ducha de espuma pH neutro, aspirado y llantas.' },
  { id: 'brillo',   type: 'lav', name: 'Lavado Protección & Brillo', base: 15000, badge: 'MÁS ELEGIDO', desc: 'Incluye cera/sellador protector contra lluvia y acondicionador interior.' },
  { id: 'hidro',    type: 'lav', name: 'Lavado Hidrosellado Clima Húmedo', base: 30000, desc: 'Repelencia extrema al agua en pintura y vidrios + descontaminación.' },
  { id: 'premium',  type: 'det', name: 'Detailing Premium', base: 70000, desc: 'Lavado pH neutro, descontaminación y protección profunda.' },
  { id: 'delux',    type: 'det', name: 'Detailing Delux',   base: 100000, desc: 'Restauración estética completa interior y exterior.' }
];

// from: precio "desde" | quote: cotización personalizada (no suma al total)
const EXTRAS = [
  { id: 'motor',     name: 'Lavado de Motor', price: 8000 },
  { id: 'chasis',    name: 'Lavado de Chasis', price: 15000 },
  { id: 'grafitado', name: 'Lavado de Chasis y Grafitado', price: 40000 },
  { id: 'focos',     name: 'Pulido de Focos Principales con protección UV', price: 35000 },
  { id: 'vidrios',   name: 'Pulido de Vidrios / Eliminación de gota seca', price: 50000 },
  { id: 'asientos',  name: 'Limpieza de Tapicería: Solo Asientos', price: 35000 },
  { id: 'tapiceria', name: 'Limpieza de Tapicería Completa (5 asientos)', price: 70000 },
  { id: 'carroceria',name: 'Pulido de Carrocería', price: 80000, from: true },
  { id: 'aros',      name: 'Pulido de Aros', price: 90000 },
  { id: 'pintaros',  name: 'Pintura de Aros', price: 120000 },
  { id: 'ceramico',  name: 'Recubrimiento Cerámico', quote: true }
];

/* ============ ESTADO ============ */
const state = { vehicle: VEHICLES[0].id, service: null, extras: new Set() };

/* ============ UTILIDADES ============ */
const $ = (s, c = document) => c.querySelector(s);
const $$ = (s, c = document) => [...c.querySelectorAll(s)];
const fmt = n => '₡' + Math.round(n).toLocaleString('es-CR').replace(/,/g, '.').replace(/\u00a0/g, '.');
const money = n => '₡' + String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
const roundTo500 = n => Math.round(n / 500) * 500;
const getVehicle = () => VEHICLES.find(v => v.id === state.vehicle);
const getService = () => SERVICES.find(s => s.id === state.service);

function servicePrice(s, v) {
  return s.type === 'lav' ? s.base + v.lav : roundTo500(s.base * (1 + v.det));
}

let toastTimer;
function toast(msg) {
  const t = $('#toast');
  t.textContent = msg;
  t.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove('show'), 3500);
}

const waReady = () => /^\d{8}$/.test(CONFIG.whatsapp);
const waBase = () => `https://wa.me/506${CONFIG.whatsapp}`;

/* ============ RENDER ============ */
function renderVehicles() {
  $('#vehicles').innerHTML = VEHICLES.map(v => `
    <button type="button" class="opt vehicle" role="radio" aria-checked="${v.id === state.vehicle}" data-id="${v.id}">
      <h4>${v.name}</h4><p>${v.note}</p>
    </button>`).join('');
}

function renderServices() {
  const v = getVehicle();
  $('#services').innerHTML = SERVICES.map(s => `
    <button type="button" class="opt" role="radio" aria-checked="${s.id === state.service}" data-id="${s.id}">
      ${s.badge ? `<span class="badge">${s.badge}</span>` : ''}
      <div><h4>${s.name}</h4><p>${s.desc}</p></div>
      <div class="price">${money(servicePrice(s, v))}</div>
    </button>`).join('');
}

function renderExtras() {
  $('#extras').innerHTML = EXTRAS.map(e => {
    const price = e.quote ? 'Cotización personalizada' : (e.from ? `Desde ${money(e.price)}` : money(e.price));
    return `
    <label class="opt check ${state.extras.has(e.id) ? 'on' : ''}">
      <input type="checkbox" value="${e.id}" ${state.extras.has(e.id) ? 'checked' : ''}>
      <span class="box" aria-hidden="true"></span>
      <span class="txt"><h4>${e.name}</h4></span>
      <span class="price">${price}</span>
    </label>`;
  }).join('');
}

function calc() {
  const v = getVehicle(), s = getService();
  let total = 0, hasFrom = false, hasQuote = false;
  if (s) total += servicePrice(s, v);
  const chosen = EXTRAS.filter(e => state.extras.has(e.id));
  chosen.forEach(e => {
    if (e.quote) { hasQuote = true; return; }
    total += e.price;
    if (e.from) hasFrom = true;
  });
  return { v, s, chosen, total, hasFrom, hasQuote };
}

function renderSummary() {
  const { v, s, chosen, total, hasFrom, hasQuote } = calc();
  $('#sumVehicle').textContent = v.name;
  $('#sumService').textContent = s ? `${s.name} · ${money(servicePrice(s, v))}` : 'Elegí un servicio';
  $('#sumExtras').innerHTML = chosen.length
    ? chosen.map(e => `<li><span>${e.name}</span><span>${e.quote ? 'A cotizar' : (e.from ? 'Desde ' : '') + money(e.price)}</span></li>`).join('')
    : '<li class="muted">Sin extras</li>';
  const label = (hasFrom ? 'Desde ' : '') + money(total);
  $('#sumTotal').textContent = label;
  $('#barTotal').textContent = label;
  const notes = [];
  if (hasFrom) notes.push('El pulido de carrocería parte desde el precio indicado.');
  if (hasQuote) notes.push('El recubrimiento cerámico se cotiza aparte y no está incluido en el total.');
  $('#totalNote').textContent = notes.join(' ');
}

/* ============ WHATSAPP ============ */
function buildMessage() {
  const { v, s, chosen, total, hasFrom, hasQuote } = calc();
  const name = $('#cName').value.trim();
  const day = $('#cDay').value;
  const L = [];
  L.push(`Hola ${CONFIG.negocio}, quiero agendar una cita. 🚗`);
  if (name) L.push(`Nombre: ${name}`);
  L.push('', `Vehículo: ${v.name}`, `Servicio: ${s.name} (${money(servicePrice(s, v))})`);
  if (chosen.length) {
    L.push('Extras:');
    chosen.forEach(e => L.push(`  • ${e.name}${e.quote ? ' (a cotizar)' : ' - ' + (e.from ? 'desde ' : '') + money(e.price)}`));
  } else L.push('Extras: ninguno');
  L.push('', `Total estimado: ${hasFrom ? 'desde ' : ''}${money(total)}${hasQuote ? ' + cerámico a cotizar' : ''}`);
  L.push(`Día preferido: ${day}`, '', '¿Tienen espacio disponible? ¡Gracias!');
  return L.join('\n');
}

function sendWhatsApp() {
  if (!state.service) {
    toast('Elegí un servicio principal para continuar.');
    $('#services').scrollIntoView({ behavior: 'smooth', block: 'center' });
    return;
  }
  if (!waReady()) { toast('Falta configurar el número de WhatsApp en app.js (CONFIG.whatsapp).'); return; }
  window.open(`${waBase()}?text=${encodeURIComponent(buildMessage())}`, '_blank', 'noopener');
}

function setupLinks() {
  const generic = 'Hola, quiero consultar por un servicio de lavado o detallado. 🚗';
  $$('[data-wa]').forEach(a => {
    a.addEventListener('click', e => {
      if (!waReady()) { e.preventDefault(); toast('Falta configurar el número de WhatsApp en app.js (CONFIG.whatsapp).'); return; }
      a.href = `${waBase()}?text=${encodeURIComponent(generic)}`;
    });
  });
  $$('[data-maps]').forEach(a => {
    a.addEventListener('click', e => {
      if (!/^https?:\/\//.test(CONFIG.mapsLink)) { e.preventDefault(); toast('Falta pegar el link de Google Maps en app.js (CONFIG.mapsLink).'); return; }
      a.href = CONFIG.mapsLink;
    });
  });
}

/* ============ EVENTOS ============ */
function bind() {
  $('#vehicles').addEventListener('click', e => {
    const b = e.target.closest('.opt'); if (!b) return;
    state.vehicle = b.dataset.id;
    renderVehicles(); renderServices(); renderSummary();
  });
  $('#services').addEventListener('click', e => {
    const b = e.target.closest('.opt'); if (!b) return;
    state.service = b.dataset.id;
    renderServices(); renderSummary();
  });
  $('#extras').addEventListener('change', e => {
    const i = e.target; if (i.type !== 'checkbox') return;
    i.checked ? state.extras.add(i.value) : state.extras.delete(i.value);
    i.closest('.opt').classList.toggle('on', i.checked);
    renderSummary();
  });
  $('#btnWa').addEventListener('click', sendWhatsApp);

  // Scroll suave (respeta enlaces internos)
  $$('[data-scroll]').forEach(a => a.addEventListener('click', e => {
    const t = $(a.getAttribute('href'));
    if (t) { e.preventDefault(); t.scrollIntoView({ behavior: 'smooth' }); }
  }));

  // Acordeón: uno abierto a la vez
  $$('.faq-q').forEach(btn => btn.addEventListener('click', () => {
    const open = btn.getAttribute('aria-expanded') === 'true';
    $$('.faq-q').forEach(b => { b.setAttribute('aria-expanded', 'false'); b.nextElementSibling.style.maxHeight = null; });
    if (!open) {
      btn.setAttribute('aria-expanded', 'true');
      btn.nextElementSibling.style.maxHeight = btn.nextElementSibling.scrollHeight + 'px';
    }
  }));

  // Oculta la barra móvil cuando el resumen ya está a la vista
  const bar = $('#mobileBar');
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(([en]) => bar.classList.toggle('hide', en.isIntersecting), { threshold: 0.25 })
      .observe($('#resumen'));
  }
}

/* ============ INICIO ============ */
document.addEventListener('DOMContentLoaded', () => {
  renderVehicles(); renderServices(); renderExtras(); renderSummary();
  bind(); setupLinks();
  $('#year').textContent = new Date().getFullYear();
});
