const WAVE = '<svg class="wave" viewBox="0 0 100 400" preserveAspectRatio="none" aria-hidden="true"><path d="M0 0H38C70 50 8 110 42 180S72 300 40 400H0Z" fill="currentColor"/><path d="M52 0C84 50 22 110 56 180S86 300 54 400" fill="none" stroke="#e9b35b" stroke-width="3" opacity=".9"/></svg>';
function tarjeta(c) {
  const col = esc(c.color || '#2d84b5'), pc = Math.floor(c.porcentaje);
  return `<a class="c rv" href="#/c/${c.id}"><article class="card"><div class="media">${c.fotoUrl ? `<img class="f" loading="lazy" src="${c.fotoUrl}" alt="">` : '<div class="f"></div>'}
  <span class="tag cat" style="--cc:${col}">${esc(cn(c.categoria))}</span>${c.estado === 'cumplida' ? '<span class="tag ok done"><i class="bi bi-check-lg"></i> Meta cumplida</span>' : ''}<span class="pct">${pc}<small>%</small></span></div>
  <div class="pad"><h3>${esc(c.titulo)}</h3><p class="org"><span class="av" aria-hidden="true">${inic(c.organizador)}</span>${esc(c.organizador)}</p>
  <div class="amt"><div class="prog" role="progressbar" aria-valuenow="${c.porcentaje}" aria-valuemin="0" aria-valuemax="100"><i style="width:${c.porcentaje}%"></i></div>
  <div class="nums"><b>${bs(c.recaudado)}</b><span class="m">meta ${bs(c.metaMonto)}</span></div>
  <div class="foot"><span>${c.totalAportes} aportes</span><span>${plazo(c)}</span></div></div></div></article></a>`;
}
let tq, seqL = 0;
async function home() {
  if (!$('#lst')) {
    $('#app').innerHTML = `<section class="hero" aria-labelledby="ht">
      <div class="hero-t"><p class="kick">¡Únete a la campaña!</p><h1 id="ht">Juntos <em>cambiamos</em> vidas</h1><p class="sub">Apoya a quienes más lo necesitan. Cada aporte confirmado sube la meta en vivo.</p>
        <div class="row"><button class="btn light lg" id="h1"><i class="bi bi-heart-pulse"></i> Quiero ayudar</button><button class="btn or lg" id="h2"><i class="bi bi-heart-fill"></i> Donar ahora</button></div><div class="trust"><span>Campañas verificadas</span><span>Rendición de gastos</span><span>Certificado de donación</span></div></div>
      <div class="hero-img">${WAVE}<div class="hero-live"><span class="dot"></span>Aportes en vivo</div></div>
      <div class="hero-stats"><div><b id="s1">Bs 0</b><span>recaudado</span></div><div><b id="s2">0</b><span>campañas activas</span></div><div><b id="s3">0</b><span>donantes</span></div><div><b id="s4">0</b><span>metas cumplidas</span></div></div></section>
    <div class="sec-h rv"><span class="eyebrow">Así de simple</span><h2><i class="bi bi-signpost-split"></i> Ayudar en cuatro pasos</h2><p>Transparencia de principio a fin: sabes a dónde va cada boliviano.</p></div>
    <div class="steps"><div class="step rv"><i class="bi bi-search"></i><h3>Elige una causa</h3><p>Explora campañas verificadas por la administración.</p></div><div class="step rv"><i class="bi bi-qr-code-scan"></i><h3>Aporta por QR</h3><p>Transfiere y sube tu comprobante en segundos.</p></div><div class="step rv"><i class="bi bi-check-circle"></i><h3>Se confirma</h3><p>El organizador valida y la meta sube en vivo.</p></div><div class="step rv"><i class="bi bi-award"></i><h3>Recibe tu certificado</h3><p>Sigue los avances y las facturas del gasto.</p></div></div>
    <div class="sec-h rv" style="margin-top:0"><span class="eyebrow">Campañas</span><h2><i class="bi bi-stars"></i> Causas que te necesitan hoy</h2></div>
    <div class="cols" id="lista"><div>
      <div class="tools"><div><label class="sr" for="fq">Buscar</label><input id="fq" type="search" placeholder="Buscar por título, descripción o categoría" value="${esc(fil.q)}"></div>
        <div><label class="sr" for="fe">Estado</label><select id="fe"><option value="">Activas y cumplidas</option><option value="activa">Solo activas</option><option value="cumplida">Metas cumplidas</option></select></div>
        <div><label class="sr" for="fo">Orden</label><select id="fo"><option value="recientes">Más recientes</option><option value="casi_meta">Cerca de la meta</option><option value="proximas">Por terminar</option></select></div></div>
      <div class="chips" id="chips"></div><div class="res" id="res" aria-live="polite"></div><div class="grid" id="lst"></div></div>
      <aside><div class="panel pad"><h3><span class="dot"></span>Actividad en vivo</h3><div class="feed" id="act"></div></div></aside></div>
    <section class="cta rv"><div><h2><i class="bi bi-lightbulb"></i> ¿Tienes una causa que merece ayuda?</h2><p>Crea tu campaña, comparte tu historia y rinde cuentas con facturas. Nosotros la verificamos.</p></div><a class="btn light lg" href="#/acceso/registro"><i class="bi bi-plus-circle"></i> Crear mi campaña</a></section>`;
    $('#fe').value = fil.estado; $('#fo').value = fil.orden;
    $('#fq').oninput = e => { fil.q = e.target.value; clearTimeout(tq); tq = setTimeout(cargarLista, 300) };
    $('#fe').onchange = e => { fil.estado = e.target.value; cargarLista() };
    $('#fo').onchange = e => { fil.orden = e.target.value; cargarLista() };
    $('#h1').onclick = () => $('#lista').scrollIntoView({ behavior: 'smooth' });
    $('#h2').onclick = () => { fil.orden = 'casi_meta'; $('#fo').value = 'casi_meta'; cargarLista(); $('#lista').scrollIntoView({ behavior: 'smooth' }) };
    $('#lst').innerHTML = '<div class="sk"></div><div class="sk"></div><div class="sk"></div>';
  }
  await cargarLista();
}
async function cargarLista() {
  const p = new URLSearchParams({ categoria: fil.categoria, estado: fil.estado, orden: fil.orden, q: fil.q.trim() });
  const mi = ++seqL, H = await api('/home?' + p); if (!$('#lst') || mi !== seqL) return; CATS = H.cats;
  const s = H.stats, n = x => Math.round(x) + '';
  [['#s1', s.recaudado, bs], ['#s2', s.activas, n], ['#s3', s.donantes, n], ['#s4', s.cumplidas, n]].forEach(([i, v, fm]) => { const e = $(i); if (+e.dataset.v !== +v) { countUp(e, +v, fm, +(e.dataset.v || 0)); e.dataset.v = v } });
  const cnt = H.conteo || {}, totAll = Object.values(cnt).reduce((x, y) => x + y, 0);
  $('#chips').innerHTML = [{ nombre: '' }, ...H.cats].map(c => { const n = c.nombre ? (cnt[c.nombre] || 0) : totAll, on = fil.categoria === c.nombre; return `<button class="chip ${on ? 'on' : ''} ${!n && !on ? 'zero' : ''}" data-c="${esc(c.nombre)}" aria-pressed="${on}" ${!n && !on ? 'disabled' : ''}>${c.nombre ? esc(cn(c.nombre)) : 'Todas'} <small>${n}</small></button>` }).join('');
  $('#chips').querySelectorAll('.chip').forEach(b => b.onclick = () => { fil.categoria = b.dataset.c; cargarLista() });
  const hay = fil.categoria || fil.estado || fil.q.trim() || fil.orden !== 'recientes';
  $('#res').innerHTML = `<span><b>${H.total}</b> ${H.total === 1 ? 'campaña' : 'campañas'}${fil.q.trim() ? ` para “${esc(fil.q.trim())}”` : ''}${fil.categoria ? ` en ${esc(cn(fil.categoria))}` : ''}</span>${hay ? '<button type="button" class="btn ghost sm" id="limpiar"><i class="bi bi-x-circle"></i> Limpiar filtros</button>' : ''}`;
  if ($('#limpiar')) $('#limpiar').onclick = () => { Object.assign(fil, { categoria: '', estado: '', q: '', orden: 'recientes' }); $('#fq').value = ''; $('#fe').value = ''; $('#fo').value = 'recientes'; cargarLista() };
  $('#act').innerHTML = H.actividad.map(a => `<div class="it"><b>${esc(a.nombre)}</b> aportó ${bs(a.monto)}<br><a href="#/c/${a.campana}">${esc(a.titulo)}</a></div>`).join('') || '<p class="m">Los aportes confirmados aparecerán aquí.</p>';
  $('#lst').innerHTML = H.list.map(tarjeta).join('') || `<div style="grid-column:1/-1">${empty('No hay campañas con ese filtro. Prueba con otra categoría o borra la búsqueda.')}</div>`;
}

