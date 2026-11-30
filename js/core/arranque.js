/* Tiempo real local + arranque. Se carga al final. */
let tm;
// cada cambio en la base (de esta pestaña o de otra) refresca la vista activa
addEventListener('db-change', () => {
  clearTimeout(tm);
  tm = setTimeout(() => {
    const h = location.hash.slice(2).split('/')[0];
    if (document.querySelector('dialog[open]')) return;
    if (h === 'c') refreshDetail().catch(() => { }); else if (h === '') cargarLista().catch(() => { }); else if (h === 'notif') notif();
    badge(false);
  }, 60);
});
addEventListener('meta', e => { try { if (+e.detail.campanaId === +cur && location.hash.startsWith('#/c/')) { vistoMeta[cur] = 1; confetti(); toast('Meta alcanzada. ¡Gracias a todas las personas que aportaron!', false, 'trophy-fill') } } catch { } });
addEventListener('unhandledrejection', e => { e.preventDefault(); toast((e.reason && e.reason.message) || 'Algo salió mal', true) });

// clics globales: descargas e imágenes guardadas
document.addEventListener('click', e => {
  const d = e.target.closest('[data-dl]'); if (d) { e.preventDefault(); const [t, id, f] = d.dataset.dl.split(':'); descargar(t, id, f); return }
  const x = e.target.closest('[data-fx]'); if (x) { e.preventDefault(); abrirImg(FACT[x.dataset.fx]); return }
  if (e.target.closest('#reset')) { e.preventDefault(); if (NUBE) { toast('Con Supabase los datos se administran en la nube (SQL Editor / Table Editor)'); return } if (confirm('Se borrarán los datos actuales y se restauran los de demostración. ¿Continuar?')) { try { localStorage.removeItem(DB_KEY); LS.del('tk'); LS.del('me') } catch { } location.hash = '#/'; location.reload() } }
});

// arranque
(async () => {
  if (NUBE) { try { await nubeIniciar() } catch (e) { DB = dbVacio(); toast('No se pudo conectar con Supabase: ' + (e.message || e), true) } }
  else { dbLoad(); setTimeout(() => toast('Modo local: pega tu clave anon en js/config.js para usar Supabase'), 800) }
  const est = $('#nube-estado'); if (est) est.innerHTML = !NUBE ? '<i class="bi bi-hdd-fill"></i> Modo local (falta la clave en js/config.js)' : DB.campanas.length ? `<i class="bi bi-cloud-check-fill"></i> Supabase conectado · ${DB.campanas.length} campañas` : '<i class="bi bi-cloud-check-fill"></i> Supabase conectado · aún no hay campañas';
  const u = yo(); if (!NUBE || (u && u.rol === 'admin')) vencerCampanas();
  if (tk) { try { const r = await api('/yo'); me = r.user; LS.set('me', JSON.stringify(me)) } catch { } }
  render();
})();


// efectos visuales: sombra del encabezado y aparición al hacer scroll
addEventListener('scroll', () => { const t = $('#top'); if (t) t.classList.toggle('sc', scrollY > 8) }, { passive: true });
if ('IntersectionObserver' in window) {
  const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target) } }), { threshold: .08 });
  const ver = () => document.querySelectorAll('.rv:not(.in)').forEach(el => io.observe(el));
  new MutationObserver(ver).observe(document.getElementById('app'), { childList: true, subtree: true }); ver();
} else document.querySelectorAll('.rv').forEach(el => el.classList.add('in'));
