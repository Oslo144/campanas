const RUTAS = { '': home, c: detalle, acceso, restablecer, verificar, mis, fav, org, admin, notif, perfil };
const PRIVADAS = ['mis', 'fav', 'org', 'admin', 'notif', 'perfil'];
async function render() {
  const [h, id, id2] = location.hash.slice(2).split('/');
  nav();
  if (PRIVADAS.includes(h) && !me) { location.hash = '#/acceso'; return }
  if (h === 'org' && !esOrg() || h === 'admin' && !(me && me.rol === 'admin')) { location.hash = '#/'; return }
  document.title = 'Red de Esperanza · Campañas solidarias';
  try { await (RUTAS[h] || home)(id, id2) } catch (e) { $('#app').innerHTML = `<div class="panel pad err-pg"><h2><i class="bi bi-exclamation-triangle"></i> No pudimos abrir esta página</h2><p>${esc(e.message)}</p><a class="btn" href="#/"><i class="bi bi-arrow-left"></i> Volver a las campañas</a></div>` }
  if (h !== '' || id) scrollTo(0, 0);
}
addEventListener('hashchange', render);

