/* Red de Esperanza · front-end (SPA con rutas por #/) */
const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const LS = { get: k => { try { return localStorage.getItem(k) } catch { return null } }, set: (k, v) => { try { localStorage.setItem(k, v) } catch { } }, del: k => { try { localStorage.removeItem(k) } catch { } } };
let me = null, tk = LS.get('tk') || '', unread = 0, CATS = [], C = null, cur = null, lastRec = 0, MC = [], eid = null, vistoMeta = {};
try { me = JSON.parse(LS.get('me') || 'null') } catch { }
const fil = { categoria: '', estado: '', q: '', orden: 'recientes' };

const toast = (t, err, ico) => { const e = $('#toast'); e.textContent = t; if (ico) { const i = document.createElement('i'); i.className = 'bi bi-' + ico; e.prepend(i) } e.className = 'on' + (err ? ' err' : ''); clearTimeout(e.t); e.t = setTimeout(() => e.className = '', 4200) };
const urlSitio = () => { const b = String((window.CONFIG && CONFIG.SITE_URL) || '').trim(); return b ? b.replace(/#.*$/, '').replace(/\/?$/, '/') : location.origin + location.pathname };
const urlCampana = id => urlSitio() + '#/c/' + id;
const bs = n => 'Bs ' + Number(n || 0).toLocaleString('es-BO', { maximumFractionDigits: 2 });
const fd = d => d ? new Date(d).toLocaleString('es-BO', { dateStyle: 'medium', timeStyle: 'short' }) : '';
const fday = d => d ? new Date(d).toLocaleDateString('es-BO', { dateStyle: 'medium' }) : '';
const plazo = c => !c.fechaLimite ? 'Sin fecha límite' : c.vencida ? 'Plazo vencido' : c.diasRestantes === 0 ? 'Termina hoy' : c.diasRestantes + (c.diasRestantes === 1 ? ' día' : ' días');
const inic = n => esc((n || '?').trim().split(/\s+/).slice(0, 2).map(x => x[0]).join('').toUpperCase());
const avatar = (u, cls = '') => u && u.fotoUrl ? `<img class="av ${cls}" src="${u.fotoUrl}" alt="">` : `<span class="av ${cls}" aria-hidden="true">${inic(u && u.nombre)}</span>`;
const FACT = {}; // imágenes (facturas/comprobantes) que se abren en pestaña nueva
const ESTADO_ICO = e => `<i class="bi bi-${({ activa: 'activity', cumplida: 'trophy-fill', pendiente: 'hourglass-split', finalizada: 'flag-fill', cerrada: 'lock-fill', rechazada: 'x-circle-fill', suspendida: 'pause-circle-fill' })[e] || 'circle'}"></i> `;
const ESTADO_TAG = e => e === 'activa' ? 'g' : e === 'cumplida' ? 'ok' : e === 'pendiente' ? 'p' : e === 'finalizada' ? '' : 'x';
const esOrg = () => me && ['organizador', 'admin'].includes(me.rol);
const colorCat = n => (CATS.find(c => c.nombre === n) || {}).color || '#2d84b5';
const cap = s => s ? s[0].toUpperCase() + s.slice(1) : '';
const CATN = { educacion: 'Educación' }, cn = n => CATN[n] || cap(n);
const empty = t => `<div class="empty">${t}</div>`;

function countUp(el, to, fmt = bs, from = 0) { if (!el) return; const t0 = performance.now(); (function s(t) { const p = Math.min(1, (t - t0) / 900); el.textContent = fmt(from + (to - from) * (1 - Math.pow(1 - p, 3))); if (p < 1) requestAnimationFrame(s) })(t0) }
const img = f => new Promise(res => {
  if (!f) return res('');
  const r = new FileReader(); r.onerror = () => res('');
  r.onload = () => { const i = new Image(); i.onerror = () => res(''); i.onload = () => { const s = Math.min(1, 1100 / Math.max(i.width, i.height)), c = document.createElement('canvas'); c.width = i.width * s; c.height = i.height * s; c.getContext('2d').drawImage(i, 0, 0, c.width, c.height); res(c.toDataURL('image/jpeg', .8)) }; i.src = r.result };
  r.readAsDataURL(f);
});
function confetti() {
  const c = $('#cf'), x = c.getContext('2d'); c.width = innerWidth; c.height = innerHeight;
  const col = ['#2a6f78', '#2d84b5', '#e9b35b', '#ee8b3f', '#f6c3a1', '#ffffff'], p = Array.from({ length: 190 }, () => ({ x: Math.random() * c.width, y: -Math.random() * c.height / 2, v: 2 + Math.random() * 4, s: 6 + Math.random() * 7, a: Math.random() * 6, h: col[Math.random() * col.length | 0] }));
  let f = 0; (function t() { x.clearRect(0, 0, c.width, c.height); p.forEach(q => { q.y += q.v; q.a += .1; q.x += Math.sin(q.a); x.fillStyle = q.h; x.fillRect(q.x, q.y, q.s, q.s * .6) }); if (++f < 300) requestAnimationFrame(t); else x.clearRect(0, 0, c.width, c.height) })();
}

// botón que se bloquea mientras trabaja
async function work(btn, fn) { if (btn) btn.disabled = true; try { return await fn() } catch (e) { toast(e.message, true) } finally { if (btn) btn.disabled = false } }

// ventana emergente con campos: devuelve los valores o null si se cancela
function ask({ titulo, texto = '', campos = [], ok = 'Aceptar', peligro = false }) {
  return new Promise(res => {
    const d = document.createElement('dialog');
    const f = c => `<label for="dq_${c.n}">${esc(c.label)}</label>` + (c.tipo === 'select'
      ? `<select id="dq_${c.n}">${c.opts.map(o => `<option>${esc(o)}</option>`).join('')}</select>`
      : c.tipo === 'textarea' ? `<textarea id="dq_${c.n}" placeholder="${esc(c.ph || '')}"></textarea>`
        : `<input id="dq_${c.n}" type="${c.tipo || 'text'}" placeholder="${esc(c.ph || '')}">`);
    d.innerHTML = `<form method="dialog"><h3>${esc(titulo)}</h3>${texto ? `<p class="m">${esc(texto)}</p>` : ''}${campos.map(f).join('')}<div class="row" style="margin-top:20px;justify-content:flex-end"><button type="button" class="btn ghost" data-x><i class="bi bi-x-lg"></i> Cancelar</button><button class="btn ${peligro ? 'bad' : 'or'}" value="ok">${esc(ok)}</button></div></form>`;
    document.body.appendChild(d); let hecho = false;
    const fin = v => { if (hecho) return; hecho = true; d.close(); d.remove(); res(v) };
    d.querySelector('[data-x]').onclick = () => fin(null);
    d.addEventListener('cancel', e => { e.preventDefault(); fin(null) });
    d.querySelector('form').onsubmit = e => { e.preventDefault(); const v = {}; for (const c of campos) { v[c.n] = d.querySelector('#dq_' + c.n).value.trim(); if (c.req && !v[c.n]) { toast('Completa: ' + c.label, true); return } } fin(v) };
    d.showModal(); const p = d.querySelector('input,select,textarea'); if (p) p.focus();
  });
}

