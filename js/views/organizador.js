const FORM_C = () => `<form id="fc"><div class="fgrid"><div style="grid-column:1/-1"><label for="t"><i class="bi bi-type"></i> Título</label><input id="t" maxlength="120" required></div></div>
  <label for="d"><i class="bi bi-card-text"></i> Descripción</label><textarea id="d" required></textarea>
  <div class="fgrid"><div><label for="ca"><i class="bi bi-tag"></i> Categoría</label><select id="ca">${CATS.map(c => `<option value="${esc(c.nombre)}">${esc(cn(c.nombre))}</option>`).join('')}</select></div><div><label for="mt"><i class="bi bi-bullseye"></i> Meta (Bs)</label><input id="mt" type="number" min="1" required></div><div><label for="fl"><i class="bi bi-calendar-event"></i> Fecha límite</label><input id="fl" type="date"></div></div>
  <div class="fgrid"><div><label for="bn"><i class="bi bi-bank"></i> Banco</label><input id="bn" required></div><div><label for="nc"><i class="bi bi-credit-card"></i> N.º de cuenta</label><input id="nc" required></div><div><label for="ti"><i class="bi bi-person-vcard"></i> Titular</label><input id="ti" required></div></div>
  <div class="fgrid"><div><label for="fi"><i class="bi bi-image"></i> Imagen de la campaña</label><input type="file" id="fi" accept="image/*"></div><div><label for="fq2"><i class="bi bi-qr-code"></i> QR bancario</label><input type="file" id="fq2" accept="image/*"></div></div>
  <div class="row" style="margin-top:16px"><button class="btn or" id="cbtn"><i class="bi bi-plus-circle"></i> Crear campaña</button><button type="button" class="btn ghost" id="ccan"><i class="bi bi-x-lg"></i> Cancelar</button></div><p class="m" style="margin-top:10px">Las campañas nuevas quedan pendientes hasta que la administración las verifique.</p></form>`;
async function org() {
  const [cs, pe, mot] = await Promise.all([api('/organizador/campanas'), api('/organizador/pendientes'), CATS.length ? 0 : api('/home?limite=1')]);
  if (mot) CATS = mot.cats; MC = cs; eid = null; pe.forEach(x => FACT['p' + x.id] = x.comprobanteUrl);
  $('#app').innerHTML = `<div class="head"><h1><i class="bi bi-folder2-open"></i> Mis campañas</h1></div>
  <div class="stats"><div class="stat"><b>${cs.length}</b><span><i class="bi bi-megaphone"></i> campañas</span></div><div class="stat"><b>${pe.length}</b><span><i class="bi bi-receipt"></i> comprobantes por revisar</span></div><div class="stat"><b>${bs(cs.reduce((s, c) => s + c.recaudado, 0))}</b><span><i class="bi bi-cash-coin"></i> recaudado</span></div></div>
  <details class="panel" id="nuevo"><summary id="ftit">Nueva campaña</summary><div class="pad">${FORM_C()}</div></details>
  <h2><i class="bi bi-receipt"></i> Comprobantes por revisar</h2>${pe.map(x => `<div class="panel pad new"><b>${esc(x.campana)}</b> · ${esc(x.donante)}${x.anonimo ? ' (pidió ser anónimo)' : ''} · <b>${bs(x.monto)}</b><br><span class="m">Operación ${esc(x.nroOperacion)} · ${fd(x.fecha)}</span>${x.mensaje ? `<br><span class="m">“${esc(x.mensaje)}”</span>` : ''}<br>
    <a href="#" data-fx="p${x.id}"><img loading="lazy" src="${x.comprobanteUrl}" style="max-height:180px;margin:10px 0;border-radius:12px;border:1px solid var(--line)" alt="Comprobante"></a><div class="row"><button class="btn sm" data-ok="${x.id}"><i class="bi bi-check-lg"></i> Confirmar</button><button class="btn sm ghost bad" data-no="${x.id}"><i class="bi bi-x-lg"></i> Rechazar</button></div></div>`).join('') || '<p class="m" style="margin-bottom:24px">No hay comprobantes pendientes.</p>'}
  <h2><i class="bi bi-megaphone"></i> Campañas</h2>${cs.map((c, i) => `<div class="panel pad"><div class="row" style="justify-content:space-between"><div><b style="font-size:18px">${esc(c.titulo)}</b> <span class="tag ${ESTADO_TAG(c.estado)}">${ESTADO_ICO(c.estado)}${cap(c.estado)}</span><br><span class="m">${esc(cn(c.categoria))} · ${bs(c.recaudado)} de ${bs(c.metaMonto)}</span></div></div>
    ${c.estado === 'rechazada' && c.observaciones ? `<div class="alert bad" style="margin:10px 0 0"><b>Observaciones:</b> ${esc(c.observaciones)}</div>` : ''}<div class="prog"><i style="width:${c.porcentaje}%"></i></div>
    <div class="row"><a class="btn ghost sm" href="#/c/${c.id}"><i class="bi bi-eye"></i> Ver</a><button class="btn ghost sm" data-ed="${i}"><i class="bi bi-pencil-square"></i> Editar</button><button class="btn ghost sm bad" data-del="${c.id}"><i class="bi bi-trash"></i> Eliminar</button>${['activa', 'cumplida', 'finalizada', 'cerrada'].includes(c.estado) ? `<button class="btn ghost sm" data-dl="rend:${c.id}:pdf"><i class="bi bi-file-earmark-pdf"></i> Rendición PDF</button><button class="btn ghost sm" data-dl="rend:${c.id}:csv"><i class="bi bi-file-earmark-excel"></i> Rendición Excel</button>` : ''}</div>
    ${!['pendiente', 'rechazada', 'suspendida'].includes(c.estado) ? `<details class="mini2" data-av="${c.id}"><summary>Publicar avance y registrar gastos</summary><div class="avbody"></div></details>` : ''}</div>`).join('') || empty('Aún no creaste campañas. Abre “Nueva campaña” para empezar.')}`;
  $('#ccan').onclick = () => { eid = null; org() };
  $('#fc').onsubmit = e => { e.preventDefault(); work($('#cbtn'), guardarCampana) };
  document.querySelectorAll('[data-ok]').forEach(b => b.onclick = () => work(b, async () => { await api(`/aportes/${b.dataset.ok}/confirmar`, 'PATCH'); toast('Aporte confirmado'); org() }));
  document.querySelectorAll('[data-no]').forEach(b => b.onclick = rechazarAporte);
  document.querySelectorAll('[data-ed]').forEach(b => b.onclick = () => editar(+b.dataset.ed));
  document.querySelectorAll('[data-del]').forEach(b => b.onclick = async () => { if (await ask({ titulo: 'Eliminar campaña', texto: 'Se borrará la campaña y todos sus datos. No se puede deshacer.', ok: 'Eliminar', peligro: true })) work(b, async () => { await api('/campanas/' + b.dataset.del, 'DELETE'); toast('Campaña eliminada'); org() }) });
  document.querySelectorAll('details[data-av]').forEach(d => d.addEventListener('toggle', () => { if (d.open && !d.dataset.ok) { d.dataset.ok = 1; formAvance(d) } }));
}
async function rechazarAporte(e) {
  const mots = await api('/motivos-rechazo'), v = await ask({ titulo: 'Rechazar aporte', texto: 'La persona recibirá el motivo en sus avisos.', ok: 'Rechazar', peligro: true, campos: [{ n: 'm', label: 'Motivo', tipo: 'select', opts: mots }, { n: 'd', label: 'Detalle (opcional)', tipo: 'text' }] });
  if (v) work(e.target, async () => { await api(`/aportes/${e.target.dataset.no}/rechazar`, 'PATCH', { motivo: (v.m + (v.d ? ': ' + v.d : '')).slice(0, 200) }); toast('Aporte rechazado'); org() });
}
function editar(i) {
  const c = MC[i]; eid = c.id; const d = $('#nuevo'); d.open = true; $('#ftit').textContent = 'Editando: ' + c.titulo; $('#cbtn').innerHTML = '<i class="bi bi-floppy"></i> Guardar cambios';
  Object.entries({ t: c.titulo, d: c.descripcion, ca: c.categoria, mt: c.metaMonto, fl: c.fechaLimite, bn: c.banco, nc: c.numeroCuenta, ti: c.titular }).forEach(([k2, v]) => $('#' + k2).value = v || '');
  d.scrollIntoView({ behavior: 'smooth' });
}
async function guardarCampana() {
  const b = { titulo: $('#t').value, descripcion: $('#d').value, categoria: $('#ca').value, metaMonto: $('#mt').value, fechaLimite: $('#fl').value, banco: $('#bn').value, numeroCuenta: $('#nc').value, titular: $('#ti').value };
  const f = await img($('#fi').files[0]), q = await img($('#fq2').files[0]); if (f) b.fotoUrl = f; if (q) b.qrUrl = q;
  if (eid) { await api('/campanas/' + eid, 'PUT', b); toast('Campaña actualizada') } else { await api('/campanas', 'POST', b); toast('Campaña creada. Espera la verificación de la administración.') }
  org();
}
async function formAvance(d) {
  const id = d.dataset.av, s = await api(`/campanas/${id}/saldo`), box = d.querySelector('.avbody');
  const fila = () => `<div class="gasto-f"><div><label>Concepto</label><input class="gc" placeholder="¿En qué se usó?"></div><div><label>Monto (Bs)</label><input class="gm" type="number" min="0.01" step="0.01"></div><div><label>Factura o recibo</label><input class="gf" type="file" accept="image/*"></div><button type="button" class="btn ghost sm bad gx" aria-label="Quitar gasto"><i class="bi bi-x-lg"></i></button></div>`;
  box.innerHTML = `<p class="m">Saldo disponible: <b>${bs(s.saldo)}</b>. Todo avance debe registrar al menos un gasto con su factura.</p><label>Texto del avance</label><textarea class="at"></textarea><label>Foto del avance (opcional)</label><input type="file" class="af" accept="image/*"><div class="gl" style="margin-top:8px">${fila()}</div><div class="row" style="margin-top:8px"><button type="button" class="btn ghost sm ga"><i class="bi bi-plus-lg"></i> Agregar otro gasto</button><button type="button" class="btn or gp"><i class="bi bi-megaphone"></i> Publicar avance</button></div>`;
  const gl = box.querySelector('.gl'), bind = () => gl.querySelectorAll('.gx').forEach(x => x.onclick = () => gl.children.length > 1 && x.parentElement.remove());
  bind(); box.querySelector('.ga').onclick = () => { gl.insertAdjacentHTML('beforeend', fila()); bind() };
  box.querySelector('.gp').onclick = e => work(e.target, async () => {
    const gastos = []; for (const g of gl.children) gastos.push({ concepto: g.querySelector('.gc').value, monto: g.querySelector('.gm').value, facturaUrl: await img(g.querySelector('.gf').files[0]) });
    const b = { texto: box.querySelector('.at').value, gastos }, f = await img(box.querySelector('.af').files[0]); if (f) b.fotoUrl = f;
    await api(`/campanas/${id}/avances`, 'POST', b); toast('Avance publicado'); org();
  });
}

