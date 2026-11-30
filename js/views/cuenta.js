function acceso(modo) {
  let reg = modo === 'registro';
  $('#app').innerHTML = `<div class="auth"><div class="panel"><div class="pad"><div class="seg" role="tablist"><button id="tl"><i class="bi bi-box-arrow-in-right"></i> Ingresar</button><button id="tr2"><i class="bi bi-person-plus"></i> Crear cuenta</button></div>
    <div id="af"></div></div></div></div>`;
  const pintar = () => {
    $('#tl').className = reg ? '' : 'on'; $('#tr2').className = reg ? 'on' : '';
    $('#af').innerHTML = `<form id="fa">${reg ? '<label for="nm"><i class="bi bi-person"></i> Nombre</label><input id="nm" autocomplete="name" required>' : ''}
      <label for="em"><i class="bi bi-envelope"></i> Correo</label><input id="em" type="email" autocomplete="email" required>
      <label for="pw"><i class="bi bi-lock"></i> Contraseña</label><input id="pw" type="password" autocomplete="${reg ? 'new-password' : 'current-password'}" minlength="6" placeholder="Mínimo 6 caracteres" required>
      ${reg ? `<label for="rl"><i class="bi bi-hand-index-thumb"></i> ¿Cómo quieres ayudar?</label><select id="rl"><option value="donante">Quiero donar</option><option value="organizador">Quiero crear campañas</option></select><label for="ft"><i class="bi bi-camera"></i> Foto de perfil (opcional)</label><input type="file" id="ft" accept="image/*">` : ''}
      <button class="btn or" style="width:100%;margin-top:18px">${reg ? '<i class="bi bi-person-plus"></i> Crear cuenta' : '<i class="bi bi-box-arrow-in-right"></i> Ingresar'}</button>
      ${reg ? '' : '<div class="demo"><span class="m">Cuentas de prueba (toca para rellenar):</span><div class="row"><button type="button" class="btn ghost sm" data-demo="admin@demo.bo" data-pw="Admin12345"><i class="bi bi-shield-lock"></i> Administrador</button><button type="button" class="btn ghost sm" data-demo="organizador@demo.bo" data-pw="Demo12345"><i class="bi bi-megaphone"></i> Organizador</button><button type="button" class="btn ghost sm" data-demo="donante@demo.bo" data-pw="Demo12345"><i class="bi bi-heart"></i> Donante</button></div></div>'}
      ${reg ? '' : '<p style="text-align:center;margin:14px 0 0"><a href="#" id="olv">Olvidé mi contraseña</a></p>'}</form>`;
    $('#fa').onsubmit = e => { e.preventDefault(); work($('#fa button'), async () => { const b = { email: $('#em').value, password: $('#pw').value }; if (reg) Object.assign(b, { nombre: $('#nm').value, rol: $('#rl').value, fotoUrl: await img($('#ft').files[0]) }); sesion(await api(reg ? '/registro' : '/login', 'POST', b)); toast('¡Bienvenida/o, ' + me.nombre + '!'); location.hash = '#/' }) };
    document.querySelectorAll('[data-demo]').forEach(b => b.onclick = () => { $('#em').value = b.dataset.demo; $('#pw').value = b.dataset.pw });
    if ($('#olv')) $('#olv').onclick = async e => { e.preventDefault(); const v = await ask({ titulo: 'Recupera tu contraseña', texto: 'Te enviaremos un enlace válido por 1 hora.', ok: 'Enviar enlace', campos: [{ n: 'e', label: 'Correo', tipo: 'email', req: 1 }] }); if (v) work(null, async () => { const r = await api('/recuperar', 'POST', { email: v.e }); toast(r.mensaje); if (r.token) location.hash = '#/restablecer/' + r.token }) };
  };
  $('#tl').onclick = () => { reg = false; pintar() }; $('#tr2').onclick = () => { reg = true; pintar() }; pintar();
}
function restablecer(token) {
  $('#app').innerHTML = `<div class="auth"><div class="panel pad"><h2><i class="bi bi-key"></i> Crea tu nueva contraseña</h2><form id="fr"><label for="p1"><i class="bi bi-lock"></i> Nueva contraseña</label><input id="p1" type="password" minlength="6" autocomplete="new-password" required><button class="btn or" style="width:100%;margin-top:16px"><i class="bi bi-key"></i> Guardar contraseña</button></form></div></div>`;
  $('#fr').onsubmit = e => { e.preventDefault(); work($('#fr button'), async () => { await api('/recuperar/restablecer', 'POST', { token, password: $('#p1').value }); toast('Contraseña actualizada. Ya puedes ingresar.'); location.hash = '#/acceso' }) };
}
async function verificar(codigo) {
  $('#app').innerHTML = `<div class="auth"><div class="panel pad"><h2><i class="bi bi-patch-check"></i> Verificar certificado</h2><p class="m">Escribe el código que aparece en el certificado de donación.</p><form id="fv2" class="row"><div class="grow"><label class="sr" for="cd">Código</label><input id="cd" placeholder="CS-XXXXXXXXXX" value="${esc(codigo || '')}"></div><button class="btn or"><i class="bi bi-patch-check"></i> Verificar</button></form><div id="vr" style="margin-top:16px"></div></div></div>`;
  const ver = async () => { const c = $('#cd').value.trim(); if (!c) return; try { const r = await api('/certificados/' + encodeURIComponent(c)); $('#vr').innerHTML = `<div class="alert" style="background:var(--ok-l);border-color:#b4dfc8;color:#1f6a47"><b>Certificado válido</b><br>${esc(r.donante)} aportó ${bs(r.monto)} a <a href="#/c/${r.campanaId}">${esc(r.campana)}</a> el ${fday(r.fecha)}.</div>` } catch (e) { $('#vr').innerHTML = `<div class="alert bad">${esc(e.message)}</div>` } };
  $('#fv2').onsubmit = e => { e.preventDefault(); ver() }; if (codigo) ver();
}


// ---------- donante ----------
async function mis() {
  const a = await api('/mis-aportes'), ok = a.filter(x => x.estado === 'confirmado');
  $('#app').innerHTML = `<div class="head"><div><h1><i class="bi bi-wallet2"></i> Mis aportes</h1><p class="m">Total confirmado: <b>${bs(ok.reduce((s, x) => s + x.monto, 0))}</b> en ${ok.length} aportes</p></div></div>` + (a.length ? `<div class="panel scroll"><table><tr><th>Campaña</th><th>Monto</th><th>Estado</th><th>Fecha</th><th>Certificado</th></tr>${a.map(x => `<tr><td><a href="#/c/${x.campanaId}">${esc(x.campana)}</a><br><span class="m">Operación ${esc(x.nroOperacion)}</span></td><td>${bs(x.monto)}${x.anonimo ? '<br><span class="m">anónimo</span>' : ''}</td>
    <td><span class="tag ${x.estado === 'pendiente' ? 'p' : x.estado === 'rechazado' ? 'x' : 'ok'}">${cap(x.estado)}</span>${x.motivoRechazo ? `<br><span class="m">${esc(x.motivoRechazo)}</span>` : ''}</td><td>${fd(x.fecha)}</td>
    <td>${x.tieneCertificado ? `<div class="cert"><button class="btn ghost sm" data-dl="cert:${x.id}:pdf"><i class="bi bi-file-earmark-pdf"></i> PDF</button><button class="btn ghost sm" data-dl="cert:${x.id}:svg"><i class="bi bi-image"></i> Imagen</button></div>` : '<span class="m">—</span>'}</td></tr>`).join('')}</table></div>` : empty('Todavía no hiciste aportes. <br><br><a class="btn or" href="#/"><i class="bi bi-search"></i> Ver campañas</a>'));
}
async function fav() {
  const l = await api('/favoritos'); $('#app').innerHTML = `<div class="head"><div><h1><i class="bi bi-heart"></i> Campañas favoritas</h1><p class="m">Recibes un aviso cada vez que publican un avance.</p></div></div>` + (l.length ? `<div class="grid">${l.map(tarjeta).join('')}</div>` : empty('Aún no guardaste campañas. Toca “<i class="bi bi-heart"></i> Guardar” dentro de una campaña.<br><br><a class="btn or" href="#/"><i class="bi bi-search"></i> Explorar campañas</a>'));
}
async function notif() {
  const n = await api('/notificaciones');
  $('#app').innerHTML = `<div class="head"><h1><i class="bi bi-bell"></i> Avisos</h1></div>` + (n.map(x => `<a class="c" href="#/c/${x.campanaId}"><div class="panel pad ${x.leida ? '' : 'new'}" style="margin-bottom:12px">${esc(x.texto)}<br><span class="m">${fd(x.fecha)}</span></div></a>`).join('') || empty('Todavía no tienes avisos. Te llegarán cuando se confirme un aporte, haya un avance o se cumpla una meta.'));
  await api('/notificaciones/leer', 'POST'); unread = 0; const b = $('#bc'); if (b) b.textContent = '';
}
async function perfil() {
  const [p, cat] = await Promise.all([api('/perfil'), api('/insignias')]); const u = p.user, ganadas = new Set(p.insignias.map(i => i.codigo));
  $('#app').innerHTML = `<div class="head"><h1><i class="bi bi-person-circle"></i> Mi perfil</h1></div><div class="cols"><section class="panel pad"><div class="row" style="margin-bottom:10px">${avatar(u, 'lg')}<div><h2 style="margin:0">${esc(u.nombre)}</h2><span class="m">${esc(u.email)} · ${esc(u.rol)}</span></div></div>
    <form id="fp"><label for="pn"><i class="bi bi-person"></i> Nombre</label><input id="pn" value="${esc(u.nombre)}" required><label for="pb"><i class="bi bi-chat-quote"></i> Sobre ti</label><textarea id="pb" maxlength="300" placeholder="Cuenta por qué ayudas">${esc(u.bio)}</textarea><label for="pf"><i class="bi bi-camera"></i> Cambiar foto</label><input type="file" id="pf" accept="image/*"><button class="btn or" style="margin-top:16px"><i class="bi bi-floppy"></i> Guardar cambios</button></form></section>
    <aside class="panel pad"><h3><i class="bi bi-award"></i> Mis insignias</h3><div class="insg" style="grid-template-columns:1fr">${cat.map(i => `<div class="${ganadas.has(i.codigo) ? '' : 'off'}"><i class="bi ${i.icono}"></i><p style="margin:0"><b>${esc(i.nombre)}</b><span>${esc(i.descripcion)}</span></p></div>`).join('')}</div></aside></div>`;
  $('#fp').onsubmit = e => { e.preventDefault(); work($('#fp button'), async () => { const b = { nombre: $('#pn').value, bio: $('#pb').value }, f = await img($('#pf').files[0]); if (f) b.fotoUrl = f; sesion(await api('/perfil', 'PUT', b)); toast('Perfil actualizado'); render() }) };
}

