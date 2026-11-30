async function detalle(id) {
  cur = id; lastRec = 0;
  $('#app').innerHTML = '<div class="sk" style="height:460px"></div>';
  const d = await api(`/campanas/${id}/todo`); if (!d || !d.c) throw new Error('No se pudo cargar la campaña. Recarga la página (Ctrl+F5)'); C = d.c; document.title = C.titulo + ' · Red de Esperanza';
  $('#app').innerHTML = `<div class="det"><div>
    <div id="aviso"></div>
    <article class="panel">${C.fotoUrl ? `<img class="cover" src="${C.fotoUrl}" alt="">` : ''}<div class="pad">
      <span class="tag" style="background:${esc(colorCat(C.categoria))}22;color:${esc(colorCat(C.categoria))}">${esc(cn(C.categoria))}</span> <span class="tag" id="st"></span> ${C.verificada ? '<span class="tag ok"><i class="bi bi-patch-check-fill"></i> Verificada</span>' : ''}
      <h1 style="margin-top:10px">${esc(C.titulo)}</h1><p class="m">Organiza ${esc(C.organizador)}</p><p style="white-space:pre-line">${esc(C.descripcion)}</p>
      <div class="fund"><div class="ring"><svg width="128" height="128" viewBox="0 0 128 128" aria-hidden="true"><defs><linearGradient id="gr" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#2a6f78"/><stop offset=".55" stop-color="#2d84b5"/><stop offset="1" stop-color="#e9b35b"/></linearGradient></defs><circle class="bg" cx="64" cy="64" r="54"/><circle class="fg" id="rg" cx="64" cy="64" r="54"/></svg><b id="pc">0%</b></div>
        <div><div class="big" id="rec">Bs 0</div><span class="m">recaudado de ${bs(C.metaMonto)}</span><div class="mini"><div><b id="ta"></b><span class="m">aportes</span></div><div><b id="dl"></b><span class="m">plazo</span></div><div><b id="fv"></b><span class="m">guardaron</span></div></div></div></div>
      <div class="save-row"><button class="btn ghost" id="bfav"></button><button class="btn ghost" id="bwa"><i class="bi bi-whatsapp"></i> Compartir por WhatsApp</button><button class="btn ghost" id="baf" data-dl="afiche:${id}:png" style="display:none"><i class="bi bi-download"></i> Descargar afiche</button>${me && !d.esDueno ? '<button class="btn ghost bad" id="brp"><i class="bi bi-flag"></i> Reportar</button>' : ''}</div>
    </div></article>
    <section class="panel pad"><h3><i class="bi bi-bar-chart-steps"></i> Avances</h3><div id="av"></div></section>
    <section class="panel pad"><h3><i class="bi bi-cash-coin"></i> Transparencia: en qué se usó el dinero</h3><div id="tr"></div></section>
    <section class="panel pad"><h3><i class="bi bi-chat-dots"></i> Comentarios</h3>${me ? '<label class="sr" for="ct">Comentario</label><textarea id="ct" maxlength="400" placeholder="Escribe un mensaje de ánimo"></textarea><button class="btn" id="bcm" style="margin:8px 0 10px"><i class="bi bi-chat-dots"></i> Publicar comentario</button>' : '<p class="m">Ingresa para comentar.</p>'}<div id="cm"></div></section></div>
    <aside class="sticky"><section class="panel pad" id="apbox"></section><section class="panel pad"><h3><i class="bi bi-people"></i> Donantes recientes</h3><div id="dn"></div></section><section class="panel pad"><h3><i class="bi bi-trophy"></i> Ranking de donantes</h3><div id="rk"></div></section></aside></div>`;
  $('#bwa').onclick = () => open('https://wa.me/?text=' + encodeURIComponent(`Ayuda a "${C.titulo}": ${urlCampana(C.id)}`), '_blank', 'noopener');
  if (me) $('#bcm').onclick = e => work(e.target, async () => { await api(`/campanas/${cur}/comentarios`, 'POST', { texto: $('#ct').value }); $('#ct').value = ''; toast('Comentario publicado') });
  if ($('#brp')) $('#brp').onclick = reportar;
  paint(d, true);
}
async function refreshDetail() { if ($('#rg')) paint(await api(`/campanas/${cur}/todo`)) }
function paint(d, primera) {
  const c = d.c, estadoAntes = C && C.estado; C = c; d.gastos.forEach(g => FACT[g.id] = g.facturaUrl);
  requestAnimationFrame(() => $('#rg').style.strokeDashoffset = 339.3 * (1 - c.porcentaje / 100));
  countUp($('#rec'), c.recaudado, bs, lastRec); lastRec = c.recaudado;
  $('#pc').textContent = Math.floor(c.porcentaje) + '%'; $('#ta').textContent = c.totalAportes; $('#dl').textContent = plazo(c); $('#fv').textContent = d.favoritos.total;
  $('#st').innerHTML = ESTADO_ICO(c.estado) + cap(c.estado); $('#st').className = 'tag ' + ESTADO_TAG(c.estado);
  $('#baf').style.display = ['activa', 'cumplida'].includes(c.estado) ? '' : 'none';
  const bf = $('#bfav'); bf.innerHTML = d.favoritos.mia ? '<i class="bi bi-heart-fill"></i> Guardada' : '<i class="bi bi-heart"></i> Guardar'; bf.onclick = () => me ? work(bf, async () => { await api(`/campanas/${cur}/favorito`, d.favoritos.mia ? 'DELETE' : 'POST'); toast(d.favoritos.mia ? 'Quitada de favoritas' : 'Guardada: te avisaremos de cada avance') }) : (location.hash = '#/acceso');
  $('#aviso').innerHTML = d.esDueno && c.estado === 'rechazada' ? `<div class="alert bad"><b>Esta campaña fue rechazada.</b><br>${esc(d.observaciones || '')}<br><a href="#/org">Corrígela en tu panel</a> y vuelve a enviarla.</div>`
    : c.estado === 'pendiente' ? '<div class="alert"><b>En verificación.</b> Solo tú y la administración ven esta campaña hasta que se apruebe.</div>'
      : c.estado === 'suspendida' ? '<div class="alert bad"><b>Campaña suspendida</b> por la administración.</div>' : '';
  if (primera || !$('#am') || estadoAntes !== c.estado) $('#apbox').innerHTML = formAporte(c);
  if (primera || estadoAntes !== c.estado) bindAporte();
  $('#dn').innerHTML = d.aportes.map(x => `<div class="it"><b>${esc(x.nombre)}</b> · ${bs(x.monto)}<br><span class="m">${esc(x.mensaje || '')}</span></div>`).join('') || '<p class="m">Todavía no hay aportes confirmados. Sé la primera persona en aportar.</p>';
  $('#rk').innerHTML = d.ranking.map((x, i) => `<div class="it">${(i < 3 ? `<i class="bi bi-trophy-fill rk-m" style="color:${['#d4a017', '#9aa5a8', '#b87333'][i]}"></i>` : (i + 1) + '.')} ${esc(x.nombre)} · <b>${bs(x.total)}</b></div>`).join('') + (d.anonimos ? `<p class="m" style="margin-top:8px">y ${d.anonimos} aporte(s) anónimos</p>` : '') || '<p class="m">Sin ranking todavía.</p>';
  $('#av').innerHTML = d.avances.map(v => {
    const gs = d.gastos.filter(g => g.avanceId === v.id), r = v.reacciones;
    return `<div class="avance"><span class="m">${fd(v.fecha)}</span><p style="margin:2px 0 0;white-space:pre-line">${esc(v.texto)}</p>${v.fotoUrl ? `<img class="ph" loading="lazy" src="${v.fotoUrl}" alt="Foto del avance">` : ''}
      ${gs.length ? `<div class="gastos">${gs.map(g => `<div><span>${esc(g.concepto)}${g.facturaUrl ? ` · <a href="#" data-fx="${g.id}">ver factura</a>` : ''}</span><b>${bs(g.monto)}</b></div>`).join('')}</div>` : ''}
      <div class="react"><button data-r="corazon" data-a="${v.id}" class="${r.corazon.mio ? 'on' : ''}" aria-pressed="${r.corazon.mio}"><i class="bi bi-heart-fill"></i> ${r.corazon.n}</button><button data-r="aplauso" data-a="${v.id}" class="${r.aplauso.mio ? 'on' : ''}" aria-pressed="${r.aplauso.mio}"><i class="bi bi-hand-thumbs-up-fill"></i> ${r.aplauso.n}</button></div></div>`;
  }).join('') || '<p class="m">El organizador todavía no publicó avances.</p>';
  $('#av').querySelectorAll('.react button').forEach(b => b.onclick = () => me ? work(b, async () => { await api(`/avances/${b.dataset.a}/reaccion`, 'POST', { tipo: b.dataset.r }) }) : (location.hash = '#/acceso'));
  const pg = c.recaudado > 0 ? Math.min(100, d.gastado / c.recaudado * 100) : 0;
  $('#tr').innerHTML = `<div class="trans"><div><span class="m">Ingresó</span><b>${bs(c.recaudado)}</b></div><div><span class="m">Utilizado</span><b>${bs(d.gastado)}</b></div><div><span class="m">Disponible</span><b>${bs(d.saldo)}</b></div></div><div class="split" title="${pg.toFixed(0)}% utilizado"><i style="width:${pg}%"></i></div>`
    + (d.gastos.length ? `<div class="scroll"><table><tr><th>Fecha</th><th>Concepto</th><th>Monto</th><th>Factura</th></tr>${d.gastos.map(g => `<tr><td>${fday(g.fecha)}</td><td>${esc(g.concepto)}</td><td>${bs(g.monto)}</td><td>${g.facturaUrl ? `<a href="#" data-fx="${g.id}"><i class="bi bi-eye"></i> Ver</a>` : '—'}</td></tr>`).join('')}</table></div>` : '<p class="m">Aún no se registraron gastos. Cada avance debe mostrar su factura o recibo.</p>');
  $('#cm').innerHTML = d.comentarios.map(x => `<div class="it cmt"><div class="who"><b>${esc(x.nombre)}</b><span class="ins">${(x.insignias || []).map(i => `<i class="bi ${i.icono}" title="${esc(i.nombre)}"></i>`).join('')}</span><span class="m">${fd(x.fecha)}</span>${me && (me.rol === 'admin' || x.usuarioId === me.id) ? `<a href="#" class="m" data-d="${x.id}">borrar</a>` : ''}</div>${esc(x.texto)}</div>`).join('') || '<p class="m">Sé la primera persona en dejar un mensaje de ánimo.</p>';
  $('#cm').querySelectorAll('[data-d]').forEach(a => a.onclick = e => { e.preventDefault(); work(null, () => api('/comentarios/' + a.dataset.d, 'DELETE')) });
  if (c.estado === 'cumplida' && !vistoMeta[cur] && !primera) { vistoMeta[cur] = 1; confetti(); toast('Meta alcanzada. ¡Gracias a todas las personas que aportaron!', false, 'trophy-fill') } else if (c.estado === 'cumplida') vistoMeta[cur] = 1;
}
function formAporte(c) {
  if (c.estado !== 'activa' || c.vencida) return `<h3><i class="bi bi-cash-stack"></i> Aportes</h3><p>Esta campaña está <b>${c.vencida && c.estado === 'activa' ? 'con plazo vencido' : esc(c.estado)}</b> y ya no recibe aportes.</p>`;
  if (!me) return '<h3><i class="bi bi-heart-fill"></i> Aportar a esta campaña</h3><p class="m">Ingresa o crea tu cuenta para enviar un aporte.</p><a class="btn or" href="#/acceso"><i class="bi bi-box-arrow-in-right"></i> Ingresar</a>';
  return `<h3><i class="bi bi-heart-fill"></i> Aportar a esta campaña</h3><p class="m">Transfiere o escanea el QR y sube tu comprobante. Tu aporte suma a la meta cuando el organizador lo confirme.</p>
  <p style="background:var(--teal-xl);padding:10px 14px;border-radius:12px"><b>${esc(c.banco || '')}</b> · ${esc(c.numeroCuenta || '')}<br><span class="m">Titular: ${esc(c.titular || '')}</span></p>
  ${c.qrUrl ? `<img src="${c.qrUrl}" style="max-width:190px;border-radius:12px;border:1px solid var(--line);padding:6px;background:#fff;display:block;margin:6px auto" alt="Código QR de pago">` : ''}
  <label for="am"><i class="bi bi-cash-coin"></i> Monto (Bs)</label><input id="am" type="number" min="1" step="0.01" inputmode="decimal">
  <label for="no"><i class="bi bi-hash"></i> N.º de operación</label><input id="no" placeholder="Lo ves en tu comprobante">
  <label for="ms"><i class="bi bi-chat-left-heart"></i> Mensaje de apoyo (opcional)</label><textarea id="ms" maxlength="300"></textarea>
  <label class="chk"><input type="checkbox" id="an">Aportar como anónimo</label>
  <label for="cp"><i class="bi bi-receipt"></i> Foto del comprobante</label><input type="file" id="cp" accept="image/*">
  <button class="btn or" id="bap" style="width:100%;margin-top:14px"><i class="bi bi-send"></i> Enviar aporte</button>`;
}
function bindAporte() { const b = $('#bap'); if (b) b.onclick = () => work(b, enviarAporte) }
async function enviarAporte() {
  const f = $('#cp').files[0]; if (!f) throw new Error('Sube la foto de tu comprobante');
  await api(`/campanas/${cur}/aportes`, 'POST', { monto: $('#am').value, nroOperacion: $('#no').value, mensaje: $('#ms').value, anonimo: $('#an').checked, comprobanteUrl: await img(f) });
  $('#apbox').innerHTML = formAporte(C); bindAporte(); toast('Aporte enviado. Queda pendiente hasta que el organizador lo revise.');
}
async function reportar() {
  const v = await ask({ titulo: 'Reportar esta campaña', texto: 'La administración revisará tu reporte.', ok: 'Enviar reporte', campos: [{ n: 'm', label: 'Motivo', tipo: 'select', opts: ['fraude', 'informacion_falsa', 'contenido_indebido', 'otro'] }, { n: 'd', label: 'Cuéntanos qué ocurre', tipo: 'textarea' }] });
  if (v) work(null, async () => { const r = await api(`/campanas/${cur}/reportar`, 'POST', { motivo: v.m, detalle: v.d }); toast(r.mensaje) });
}

