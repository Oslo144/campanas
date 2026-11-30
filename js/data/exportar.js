/* Descargas generadas en el navegador: certificados, afiches y rendición de cuentas */
const xe = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const slugN = t => String(t || 'campana').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40) || 'campana';
const bajar = (nombre, contenido, tipo) => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([contenido], { type: tipo })); a.download = nombre; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove() }, 1500) };
function imprimir(titulo, html) { const w = open('', '_blank'); if (!w) { toast('Permite las ventanas emergentes para generar el PDF', true); return } w.document.write(`<!doctype html><meta charset="utf-8"><title>${xe(titulo)}</title><style>body{font:14px/1.5 Arial,sans-serif;margin:28px;color:#183b41}table{border-collapse:collapse;width:100%;margin:8px 0 18px}th,td{border-bottom:1px solid #ccc;padding:5px 8px;text-align:left}th{background:#eef5f5}h1{font-size:22px}h2{font-size:16px;margin:18px 0 4px}svg{max-width:100%;height:auto}@page{margin:14mm}</style>${html}<script>onload=()=>setTimeout(()=>print(),300)<\/script>`); w.document.close() }
function lineas(t, n) { const L = []; let l = ''; String(t).split(' ').forEach(p => { if ((l + ' ' + p).trim().length > n && l) { L.push(l); l = p } else l = (l + ' ' + p).trim() }); if (l) L.push(l); return L }
const fmtBs = n => 'Bs ' + Number(n || 0).toLocaleString('es-BO', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

function svgCertificado(a) {
  const u = urlSitio() + '#/verificar/' + a.codigoCertificado;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1100" height="780" viewBox="0 0 1100 780" font-family="Arial,sans-serif"><rect width="1100" height="780" fill="#fffaf0"/><rect x="24" y="24" width="1052" height="732" fill="none" stroke="#2a6f78" stroke-width="6"/><rect x="42" y="42" width="1016" height="696" fill="none" stroke="#e9b35b" stroke-width="2"/>
<text x="550" y="140" text-anchor="middle" font-size="22" font-weight="700" fill="#2a6f78" letter-spacing="4">RED DE ESPERANZA · AYUDA SOLIDARIA</text><text x="550" y="230" text-anchor="middle" font-size="58" font-weight="800" fill="#183b41">Certificado de Donación</text>
<text x="550" y="310" text-anchor="middle" font-size="22" fill="#5b7479">Se otorga con gratitud a</text><text x="550" y="380" text-anchor="middle" font-size="46" font-weight="800" fill="#ee8b3f">${xe(a.donante)}</text>
<text x="550" y="445" text-anchor="middle" font-size="22" fill="#5b7479">por su aporte de ${fmtBs(a.monto)} a la campaña</text>${lineas(a.campana, 48).map((l, i) => `<text x="550" y="${505 + i * 38}" text-anchor="middle" font-size="32" font-weight="800" fill="#183b41">${xe(l)}</text>`).join('')}
<text x="550" y="640" text-anchor="middle" font-size="18" fill="#5b7479">Fecha de confirmación: ${xe(fday(a.revisadoEn || a.fecha))}</text><text x="550" y="680" text-anchor="middle" font-size="22" font-weight="800" fill="#2a6f78">Código: ${xe(a.codigoCertificado)}</text><text x="550" y="710" text-anchor="middle" font-size="14" fill="#5b7479">Verifica en: ${xe(u)}</text></svg>`;
}
function svgAfiche(c) {
  const L = lineas(c.titulo, 24); if (L.length > 3) { L.length = 3; L[2] = L[2].replace(/[ .,;:]*$/, '') + '…' }
  const pct = Math.floor(c.porcentaje), cumplida = c.estado === 'cumplida' || pct >= 100, url = urlCampana(c.id).replace(/^https?:\/\//, '');
  const cat = String(c.categoria || '').toUpperCase(), pw = Math.min(520, 56 + cat.length * 15), col = c.color || '#2a6f78';
  const yO = 770 + (L.length - 1) * 68 + 54, circ = 2 * Math.PI * 62, y0 = 990, anchoBarra = Math.max(14, 888 * Math.min(100, c.porcentaje) / 100);
  const plazo = cumplida ? 'Meta cumplida' : c.diasRestantes == null ? 'Sin fecha límite' : c.diasRestantes === 1 ? 'Queda 1 día' : `Quedan ${c.diasRestantes} días`;
  const corazon = 'M0 14 C-20 -2,-22 -20,-8 -22 C-2 -23,0 -18,0 -14 C0 -18,2 -23,8 -22 C22 -20,20 -2,0 14Z';
  const foto = c.fotoUrl ? `<image href="${xe(c.fotoUrl)}" x="60" y="170" width="960" height="520" preserveAspectRatio="xMidYMid slice" clip-path="url(#k)"/>`
    : `<rect x="60" y="170" width="960" height="520" rx="36" fill="url(#gph)"/><path transform="translate(540 440) scale(7)" d="${corazon}" fill="#fff" opacity=".2"/>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="1350" viewBox="0 0 1080 1350" font-family="Arial,Helvetica,sans-serif">
<defs>
<linearGradient id="gb" x1="0" y1="0" x2=".4" y2="1"><stop offset="0" stop-color="#0a343c"/><stop offset=".6" stop-color="#2a6f78"/><stop offset="1" stop-color="#1b5a64"/></linearGradient>
<linearGradient id="gp" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#e9b35b"/><stop offset="1" stop-color="#ee8b3f"/></linearGradient>
<linearGradient id="go" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#06262c" stop-opacity="0"/><stop offset="1" stop-color="#06262c" stop-opacity=".7"/></linearGradient>
<linearGradient id="gph" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${xe(col)}"/><stop offset="1" stop-color="#0b3b44"/></linearGradient>
<clipPath id="k"><rect x="60" y="170" width="960" height="520" rx="36"/></clipPath>
<filter id="sh" x="-10%" y="-10%" width="120%" height="130%"><feDropShadow dx="0" dy="14" stdDeviation="16" flood-color="#000" flood-opacity=".35"/></filter>
</defs>
<rect width="1080" height="1350" fill="url(#gb)"/><circle cx="1010" cy="40" r="270" fill="#e9b35b" opacity=".1"/><circle cx="20" cy="1260" r="320" fill="#fff" opacity=".05"/>
<circle cx="100" cy="100" r="36" fill="#e9b35b"/><path transform="translate(100 104) scale(1.15)" d="${corazon}" fill="#0b3b44"/>
<text x="152" y="98" font-family="Georgia,'Times New Roman',serif" font-size="38" font-weight="700" fill="#fff">Red de Esperanza</text><text x="152" y="128" font-size="15" font-weight="700" fill="#e9b35b" letter-spacing="3">AYUDA SOLIDARIA GLOBAL</text>
<text x="1020" y="108" text-anchor="end" font-family="Georgia,'Times New Roman',serif" font-style="italic" font-size="24" fill="#cfe6e5">Juntos cambiamos vidas</text>
<g filter="url(#sh)"><rect x="60" y="170" width="960" height="520" rx="36" fill="#e2f0f0"/></g>${foto}<rect x="60" y="490" width="960" height="200" fill="url(#go)" clip-path="url(#k)"/>
<rect x="92" y="202" width="${pw}" height="48" rx="24" fill="#e9b35b"/><text x="${92 + pw / 2}" y="234" text-anchor="middle" font-size="22" font-weight="800" fill="#0b3b44" letter-spacing="2">${xe(cat)}</text>
${cumplida ? '<rect x="760" y="202" width="228" height="48" rx="24" fill="#2e9e6b"/><text x="874" y="234" text-anchor="middle" font-size="21" font-weight="800" fill="#fff" letter-spacing="1.5">META CUMPLIDA</text>' : ''}
${L.map((l, i) => `<text x="60" y="${770 + i * 68}" font-family="Georgia,'Times New Roman',serif" font-size="60" font-weight="700" fill="#fff">${xe(l)}</text>`).join('')}
${c.organizador ? `<text x="60" y="${yO}" font-size="26" fill="#cfe6e5">Organiza <tspan font-weight="700" fill="#e9b35b">${xe(String(c.organizador).slice(0, 40))}</tspan></text>` : ''}
<rect x="60" y="${y0}" width="960" height="236" rx="32" fill="#fff"/>
<text x="96" y="${y0 + 52}" font-size="18" font-weight="800" fill="#7a9296" letter-spacing="3">RECAUDADO</text><text x="96" y="${y0 + 112}" font-size="56" font-weight="800" fill="#0f4c5c">${xe(fmtBs(c.recaudado))}</text><text x="96" y="${y0 + 150}" font-size="24" fill="#5b7479">de ${xe(fmtBs(c.metaMonto))}</text>
<circle cx="880" cy="${y0 + 88}" r="62" fill="none" stroke="#e8f0f0" stroke-width="16"/><circle cx="880" cy="${y0 + 88}" r="62" fill="none" stroke="url(#gp)" stroke-width="16" stroke-linecap="round" stroke-dasharray="${(circ * Math.min(100, c.porcentaje) / 100).toFixed(1)} ${circ.toFixed(1)}" transform="rotate(-90 880 ${y0 + 88})"/>
<text x="880" y="${y0 + 100}" text-anchor="middle" font-size="34" font-weight="800" fill="#0f4c5c">${pct}%</text>
<rect x="96" y="${y0 + 176}" width="888" height="14" rx="7" fill="#e8f0f0"/><rect x="96" y="${y0 + 176}" width="${anchoBarra}" height="14" rx="7" fill="url(#gp)"/>
<text x="96" y="${y0 + 220}" font-size="22" fill="#5b7479"><tspan font-weight="800" fill="#0f4c5c">${c.totalAportes || 0}</tspan> aportes</text><text x="984" y="${y0 + 220}" text-anchor="end" font-size="22" font-weight="800" fill="#0f4c5c">${xe(plazo)}</text>
<rect x="60" y="1250" width="300" height="60" rx="30" fill="#e9b35b"/><text x="210" y="1290" text-anchor="middle" font-size="28" font-weight="800" fill="#0b3b44">Dona ahora</text>
<text x="392" y="1287" font-size="21" fill="#cfe6e5">${xe(url.length > 58 ? url.slice(0, 57) + '…' : url)}</text></svg>`;
}
// convierte el SVG en PNG (se comparte mejor por WhatsApp y redes)
const aPng = (svg, w, h) => new Promise((ok, no) => { const img = new Image(); img.onload = () => { const cv = document.createElement('canvas'); cv.width = w; cv.height = h; cv.getContext('2d').drawImage(img, 0, 0, w, h); cv.toBlob(b => b ? ok(b) : no(new Error('png')), 'image/png') }; img.onerror = () => no(new Error('svg')); img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg) });
function datosRendicion(id) {
  const c = CP(id), cab = cmp(c), ing = DB.aportes.filter(a => a.campanaId === c.id && a.estado === 'confirmado').sort((a, b) => (a.revisadoEn || a.fecha).localeCompare(b.revisadoEn || b.fecha)), egr = DB.gastos.filter(g => g.campanaId === c.id).sort((a, b) => a.fecha.localeCompare(b.fecha));
  const tI = r2(ing.reduce((s, x) => s + x.monto, 0)), tE = r2(egr.reduce((s, x) => s + x.monto, 0)); return { cab, ing, egr, tI, tE, saldo: r2(tI - tE) };
}
// convierte una imagen (ruta del proyecto o URL) a data: para incrustarla en el SVG descargado
const aDataUrl = async u => { const b = await (await fetch(u)).blob(); return await new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = no; r.readAsDataURL(b) }) };
function descargar(tipo, id, fmt) {
  const u = yo(); if (!u) { toast('Inicia sesión para descargar', true); return }
  if (tipo === 'cert') {
    const a = DB.aportes.find(x => x.id === +id); if (!a || a.estado !== 'confirmado' || (a.usuarioId !== u.id && u.rol !== 'admin')) { toast('Certificado no disponible', true); return }
    const svg = svgCertificado({ ...a, donante: U(a.usuarioId).nombre, campana: CP(a.campanaId).titulo });
    fmt === 'svg' ? bajar(`certificado-${a.codigoCertificado}.svg`, svg, 'image/svg+xml') : imprimir('Certificado ' + a.codigoCertificado, svg);
  } else if (tipo === 'afiche') { const c = CP(id); if (!c || !['activa', 'cumplida'].includes(c.estado)) { toast('Solo hay afiches de campañas activas o cumplidas', true); return } (async () => { const k = cmp(c); if (k.fotoUrl && !/^data:/.test(k.fotoUrl)) { try { k.fotoUrl = await aDataUrl(k.fotoUrl) } catch { k.fotoUrl = '' } } const svg = svgAfiche(k), nom = `afiche-${slugN(c.titulo)}`; if (fmt === 'svg') { bajar(nom + '.svg', svg, 'image/svg+xml'); return } try { bajar(nom + '.png', await aPng(svg, 1080, 1350), 'image/png') } catch { bajar(nom + '.svg', svg, 'image/svg+xml') } })() }
  else if (tipo === 'rend') {
    const c = CP(id); if (!c || (u.rol !== 'admin' && c.organizadorId !== u.id)) { toast('No es tu campaña', true); return } const { cab, ing, egr, tI, tE, saldo } = datosRendicion(id);
    if (fmt === 'csv') {
      const f = [['RENDICIÓN DE CUENTAS'], ['Campaña', cab.titulo], ['Organizador', cab.organizador], ['Estado', cab.estado], ['Meta (Bs)', cab.metaMonto], ['Generado', hoyISO()], [], ['INGRESOS (aportes confirmados)'], ['Fecha', 'Donante', 'Monto (Bs)', 'Mensaje'], ...ing.map(x => [fday(x.revisadoEn || x.fecha), x.anonimo ? 'Anónimo' : U(x.usuarioId).nombre, x.monto, x.mensaje]), ['TOTAL INGRESOS', '', tI], [], ['EGRESOS (gastos)'], ['Fecha', 'Concepto', 'Monto (Bs)', 'Avance asociado'], ...egr.map(x => [fday(x.fecha), x.concepto, x.monto, (DB.avances.find(v => v.id === x.avanceId) || {}).texto?.slice(0, 60) || '']), ['TOTAL EGRESOS', '', tE], [], ['SALDO DISPONIBLE (Bs)', '', saldo]];
      bajar(`rendicion-${slugN(cab.titulo)}.csv`, '\ufeff' + f.map(r => r.map(v => /[",\n;]/.test(v ?? '') ? '"' + String(v).replace(/"/g, '""') + '"' : (v ?? '')).join(',')).join('\r\n'), 'text/csv;charset=utf-8');
    } else imprimir('Rendición de cuentas', `<h1>Rendición de cuentas</h1><b>${xe(cab.titulo)}</b><br>Organizador: ${xe(cab.organizador)} · Estado: ${xe(cab.estado)} · Generado: ${hoyISO()}<br>Meta ${fmtBs(cab.metaMonto)} · Ingresos ${fmtBs(tI)} · Egresos ${fmtBs(tE)} · <b>Saldo ${fmtBs(saldo)}</b><h2>Ingresos (${ing.length})</h2><table><tr><th>Fecha</th><th>Donante</th><th>Monto</th></tr>${ing.map(x => `<tr><td>${xe(fday(x.revisadoEn || x.fecha))}</td><td>${xe(x.anonimo ? 'Anónimo' : U(x.usuarioId).nombre)}</td><td>${fmtBs(x.monto)}</td></tr>`).join('')}</table><h2>Egresos (${egr.length})</h2><table><tr><th>Fecha</th><th>Concepto</th><th>Monto</th></tr>${egr.map(x => `<tr><td>${xe(fday(x.fecha))}</td><td>${xe(x.concepto)}</td><td>${fmtBs(x.monto)}</td></tr>`).join('')}</table>`);
  }
}
// abre una imagen guardada (data:) en pestaña nueva: los navegadores bloquean enlaces directos a data:
function abrirImg(url) { if (!url) return; try { const [h, b] = url.split(','), m = /:(.*?);/.exec(h)[1], bin = atob(b), a = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) a[i] = bin.charCodeAt(i); open(URL.createObjectURL(new Blob([a], { type: m })), '_blank') } catch { open(url, '_blank') } }
