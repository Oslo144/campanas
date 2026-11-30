function cerrarLocal() { LS.del('tk'); LS.del('me'); me = null; tk = ''; unread = 0 }
function sesion(d) { tk = d.token; me = d.user; LS.set('tk', tk); LS.set('me', JSON.stringify(me)) }
async function salir() { try { await api('/logout', 'POST') } catch { } cerrarLocal(); location.hash = '#/'; nav() }
const ICO_BELL = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M18 8a6 6 0 1 0-12 0c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.7 21a2 2 0 0 1-3.4 0"/></svg>';
function nav() {
  const h = location.hash.slice(2).split('/')[0];
  const L = (r, t, extra = '') => `<a href="#/${r}" class="${h === r ? 'on' : ''}" ${h === r ? 'aria-current="page"' : ''}>${t}${extra}</a>`;
  $('#menu').innerHTML = L('', '<i class="bi bi-megaphone"></i> Campañas') + (me ? L('mis', '<i class="bi bi-wallet2"></i> Mis aportes') + L('fav', '<i class="bi bi-heart"></i> Favoritas') : '') + (esOrg() ? L('org', '<i class="bi bi-folder2-open"></i> Mis campañas') : '') + (me && me.rol === 'admin' ? L('admin', '<i class="bi bi-shield-check"></i> Administración') : '');
  $('#acct').innerHTML = me
    ? `<a class="btn ico-btn" href="#/notif" aria-label="Avisos">${ICO_BELL}<span id="bc" class="badge"></span></a>
       <a class="me" href="#/perfil" aria-label="Mi perfil">${avatar(me)}<span>${esc(me.nombre)}<small>${esc(me.rol)}</small></span></a>
       <button class="btn ghost sm" id="bye"><i class="bi bi-box-arrow-right"></i> Salir</button>`
    : `<a class="btn ghost sm" href="#/acceso"><i class="bi bi-box-arrow-in-right"></i> Ingresar</a><a class="btn or sm" href="#/acceso/registro"><i class="bi bi-person-plus"></i> Crear cuenta</a>`;
  if (me) { $('#bye').onclick = salir; badge(true) }
}
async function badge(first) {
  if (!me) return;
  try { const n = await api('/notificaciones'), c = n.filter(x => !x.leida).length; if (c > unread && !first && n[0]) toast(n[0].texto, false, 'bell-fill'); unread = c; const b = $('#bc'); if (b) b.textContent = c > 99 ? '99+' : c || '' } catch { }
}

