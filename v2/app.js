/* Grada V2 · app.js — la página del generador.
   Tres formas de dar los datos (chat, audio, rellenar) que acaban en UNA ficha: S.datos.
   Todo pasa en el navegador. Habla con el motor solo a través de window.Motor. */
(function () {
  'use strict';
  const $ = id => document.getElementById(id);
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const ico = n => `<svg class="i"><use href="#i-${n}"/></svg>`;
  const hora = () => new Date().toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' });
  const ESCRITORIO = () => matchMedia('(min-width:1000px)').matches;
  const ORDEN_M = ['final', 'dia', 'once', 'gol', 'descanso', 'cambio', 'mvp', 'stats', 'clasif', 'orig'];
  const NOM_M = { final: 'Final', dia: 'Día de partido', once: 'Once', gol: 'Gol', descanso: 'Descanso', cambio: 'Cambio', mvp: 'MVP', stats: 'Estadísticas', clasif: 'Clasificación', orig: 'Otras piezas' };
  const NOM_F = { story: 'Historia · 9:16', post: 'Publicación · 4:5' };

  const S = {
    piezas: [], porId: new Map(), estilos: [], pieza: null, formato: 'story', momento: 'final',
    datos: {}, raw: {}, cs: [], modo: 'chat', vista: 'crear', izq: 'estilos',
    club: null, filtro: 'final', otroEstilo: false, creando: null, cardViva: null,
  };

  // ---------- avisos ----------
  let tt;
  function toast(t, ms = 2600) { const e = $('toast'); e.textContent = t; e.classList.add('on'); clearTimeout(tt); tt = setTimeout(() => e.classList.remove('on'), ms); }

  // ---------- hoja deslizable ----------
  let alCerrar = null;
  function abreHoja(html, opt = {}) {
    $('hojaIn').innerHTML = html; $('hoja').classList.add('on'); $('velo').classList.add('on');
    $('hojaX').classList.toggle('oculto', !!opt.sinCerrar); alCerrar = opt.alCerrar || null;
    $('hoja').dataset.fija = opt.sinCerrar ? '1' : '';
    return $('hojaIn');
  }
  function cierraHoja() {
    if ($('hoja').dataset.fija) return;
    $('hoja').classList.remove('on'); $('velo').classList.remove('on');
    $('hojaIn').querySelectorAll('video').forEach(v => v.pause());
    const f = alCerrar; alCerrar = null; if (f) f();
  }
  const sueltaHoja = () => { $('hoja').dataset.fija = ''; cierraHoja(); };
  $('velo').onclick = cierraHoja; $('hojaX').onclick = cierraHoja;
  addEventListener('keydown', e => { if (e.key === 'Escape') cierraHoja(); });
  // arrastrar la hoja hacia abajo para cerrarla (móvil)
  (() => { let y0 = null; const h = $('hoja');
    h.addEventListener('touchstart', e => { if (e.target.closest('.agarre') || $('hojaIn').scrollTop <= 0) y0 = e.touches[0].clientY; }, { passive: true });
    h.addEventListener('touchmove', e => { if (y0 == null || h.dataset.fija) return; const d = e.touches[0].clientY - y0; if (d > 0) h.style.transform = `translateY(${d}px)`; }, { passive: true });
    h.addEventListener('touchend', e => { if (y0 == null) return; const d = (e.changedTouches[0].clientY - y0); h.style.transform = ''; y0 = null; if (d > 110) cierraHoja(); });
  })();

  // ---------- navegación ----------
  function ir(v) {
    if (ESCRITORIO()) { if (v === 'crear') return; S.izq = v; }
    S.vista = v;
    document.querySelectorAll('.vista').forEach(s => s.classList.toggle('on', s.id === 'v-' + v || (ESCRITORIO() && s.id === 'v-crear')));
    document.querySelectorAll('[data-ir]').forEach(b => { if (b.closest('.barra,.cab nav')) b.setAttribute('aria-current', b.dataset.ir === v); });
    if (v === 'estilos') { pintaRejilla(); requestAnimationFrame(() => { const s = document.querySelector('.tarjeta.sel'); if (s) s.scrollIntoView({ block: 'center' }); }); }
    if (v === 'mis') pintaMis();
    if (v === 'club') pintaClub();
    if (v !== 'estilos') $('usar').classList.remove('on');
    if (v === 'crear' && S.modo === 'form') previaPronto();
    reparteVideos();
  }
  document.addEventListener('click', e => { const b = e.target.closest('[data-ir]'); if (b) ir(b.dataset.ir); });

  // ---------- piezas ----------
  function piezaDe(estilo, momento, formato) {
    const l = S.piezas.filter(p => p.estilo === estilo);
    return l.find(p => p.momento === momento && p.formato === formato) || l.find(p => p.momento === momento) || null;
  }
  function momentosDe(estilo, formato) { return ORDEN_M.filter(m => S.piezas.some(p => p.estilo === estilo && p.momento === m && p.formato === formato)); }
  const nomEstilo = p => p.nombreEstilo || 'Estilo ' + String(p.numero).padStart(2, '0');

  async function ponPieza(p, porque) {
    if (!p) return;
    const cambia = !S.pieza || S.pieza.estilo !== p.estilo;
    S.pieza = p; S.momento = p.momento; S.formato = p.formato;
    if (cambia) S.raw = {};
    if (S.filtro !== p.momento) { S.filtro = p.momento; if (S.vista === 'estilos' || (ESCRITORIO() && S.izq === 'estilos')) pintaRejilla(); } // los textos propios de una plantilla no pasan a otra
    pintaElegido();
    if (!(await cargaCampos())) return;
    guardaUltimo();
    if (S.modo === 'form') { pintaMomentosF(); pintaCampos(); previaPronto(); }
    if (S.cardViva) pintaFicha(S.cardViva);
    if (porque) toast(porque);
  }
  async function cambiaMomento(m) {
    let p = piezaDe(S.pieza.estilo, m, S.formato);
    if (!p) {
      p = S.piezas.find(x => x.momento === m && x.formato === S.formato);
      if (p) toast(`${nomEstilo(S.pieza)} no tiene «${NOM_M[m]}»: uso el ${nomEstilo(p)}`);
    }
    if (p) await ponPieza(p);
  }

  function pintaElegido() {
    const p = S.pieza;
    $('elImg').src = p.mini; $('elMini').classList.toggle('post', p.formato === 'post');
    $('elNom').textContent = nomEstilo(p);
    $('elMom').textContent = NOM_M[p.momento];
    $('segF').querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b.dataset.f === p.formato));
    document.querySelectorAll('.segF2 button').forEach(b => b.setAttribute('aria-pressed', b.dataset.f === p.formato));
    $('previa').classList.toggle('post', p.formato === 'post');
    $('pvTit').textContent = NOM_M[p.momento];
  }
  function cambiaFormato(f) {
    const p = piezaDe(S.pieza.estilo, S.momento, f);
    if (p && p.formato === f) ponPieza(p); else toast('Este estilo no tiene ese formato');
    if (S.vista === 'estilos' || ESCRITORIO()) pintaRejilla();
  }
  $('segF').onclick = e => { const b = e.target.closest('button'); if (b) cambiaFormato(b.dataset.f); };

  // ---------- ficha (datos) ----------
  // S.datos = la ficha con nombres sencillos (club, rival, gf, gc, goles…). S.raw = textos propios de una plantilla.
  // S.cs = campos de la pieza elegida (del motor), cada uno con c.s = qué dato de la ficha es.
  const SEM = {
    club: ['Tu club', 'texto'], corto: ['Nombre corto', 'texto'], escudo: ['Tu escudo', 'escudo'], c1: ['Color', 'color'], c2: ['Color oscuro', 'color'],
    rival: ['Rival', 'texto'], escudoRival: ['Escudo del rival', 'escudo'], gf: ['Goles de tu club', 'numero'], gc: ['Goles del rival', 'numero'],
    goles: ['Goles', 'goles'], goleador: ['Quién marca', 'texto'], golDorsal: ['Dorsal', 'numero'], minuto: ['Minuto', 'numero'],
    mvp: ['MVP', 'texto'], mvpDorsal: ['Dorsal del MVP', 'numero'], entra: ['Entra', 'texto'], entraD: ['Dorsal del que entra', 'numero'],
    sale: ['Sale', 'texto'], saleD: ['Dorsal del que sale', 'numero'], fecha: ['Fecha', 'fecha'], hora: ['Hora', 'hora'], campo: ['Campo', 'texto'],
    comp: ['Competición', 'texto'], jornada: ['Jornada', 'numero'], once: ['Once', 'once'], mister: ['Entrenador', 'texto'], categoria: ['Categoría', 'texto'],
    siglas: ['Siglas', 'texto'], redes: ['Redes', 'texto'], campo_corto: ['Campo (corto)', 'texto'], patrocinador: ['Patrocinador', 'texto'], c3: ['Color de las cajas', 'color'],
  };
  const ORDEN_FICHA = ['goles', 'goleador', 'minuto', 'mvp', 'entra', 'sale', 'fecha', 'hora', 'campo', 'comp', 'jornada', 'once', 'mister', 'categoria'];
  const NECESARIOS = { final: ['rival', 'gf', 'gc'], descanso: ['rival', 'gf', 'gc'], stats: ['rival'], gol: ['goleador'], dia: ['rival', 'fecha', 'hora'], mvp: ['mvp'], cambio: ['entra', 'sale'], once: ['once'] };
  const BLANCO = ''; // fila de lista vacía a propósito (el motor la quita)
  const PREF = /^(cf|cd|ud|sd|ad|ce|ue|fc|rcd|sad|cp|ca|ac|cfi|efb|ef|club|c\.f\.|c\.d\.|u\.d\.)$/i;
  const corto = n => { if (!n) return n; const ws = String(n).trim().split(/\s+/); const r = ws.filter(w => !PREF.test(w)); return (r.length ? r : ws).join(' '); };
  const vacio = v => v == null || String(v).trim() === '' || (Array.isArray(v) && !v.length);
  const usa = k => S.cs.some(c => c.s && c.s.k === k);

  async function cargaCampos() {
    const p = S.pieza;
    try { S.cs = await Motor.campos(p); } catch (e) { S.cs = []; toast('No se pudieron leer los datos de esta plantilla'); }
    if (S.pieza !== p) return false;
    return true;
  }
  const CLAVES_CLUB = ['siglas', 'redes', 'campo', 'mister', 'patrocinador'];
  function aplicaClub() {
    const c = S.club; if (!c) return;
    if (c.nombre) { S.datos.club = c.nombre; S.datos.corto = c.corto || corto(c.nombre); }
    if (c.escudo) S.datos.escudo = c.escudo;
    if (c.c1) S.datos.c1 = c.c1; if (c.c2) S.datos.c2 = c.c2; if (c.c3) S.datos.c3 = c.c3;
    // el campo del club solo cuando jugamos en casa y el partido no dice otro
    for (const k of CLAVES_CLUB) if (c[k] && vacio(S.datos[k]) && !(k === 'campo' && S.datos.lado === 'fuera')) S.datos[k] = c[k];
  }
  // Lo que sale de entiende.js -> la ficha (solo lo que se ha entendido)
  function fichaDesde(r) {
    const d = {};
    let us = r.nosotros, otro = null;
    if (!us && r.local && r.visitante) us = 'local';
    if (us) {
      otro = us === 'local' ? 'visitante' : 'local';
      if (r[otro]) d.rival = r[otro];
      const gus = us === 'local' ? r.gl : r.gv, gel = us === 'local' ? r.gv : r.gl;
      if (gus != null) d.gf = gus; if (gel != null) d.gc = gel;
      if (!r.casaSupuesta) d.lado = us === 'local' ? 'casa' : 'fuera';
      if (!S.club && r[us]) d.club = r[us];
    }
    if (r.goleadores.length) {
      const l = [];
      r.goleadores.forEach(g => {
        g.minutos.forEach(m => l.push({ min: m, nombre: g.nombre }));
        const resto = g.goles - g.minutos.length;
        if (resto > 0) l.push({ min: null, nombre: g.nombre + (resto > 1 ? ' (' + resto + ')' : '') });
      });
      l.sort((a, b) => (a.min == null ? 999 : a.min) - (b.min == null ? 999 : b.min));
      d.goles = l; d.goleador = r.goleadores[0].nombre;
    } else if (d.gf != null) d.goles = [];
    if (r.minuto != null) d.minuto = r.minuto;
    for (const [k, v] of [['mvp', 'mvp'], ['fecha', 'fecha'], ['hora', 'hora'], ['campo', 'campo'], ['competicion', 'comp'], ['jornada', 'jornada']]) if (r[k] != null) d[v] = r[k];
    if (r.once.length) d.once = r.once.map(x => ({ dorsal: x.dorsal, nombre: x.nombre }));
    if (r.cambio) { if (r.cambio.entra) d.entra = r.cambio.entra; if (r.cambio.sale) d.sale = r.cambio.sale; }
    return d;
  }
  const NOMB = { club: 'el nombre de tu club', rival: 'el rival', gf: 'tus goles', gc: 'los goles del rival', goleador: 'quién marca', fecha: 'la fecha', hora: 'la hora', mvp: 'el MVP', entra: 'quién entra', sale: 'quién sale', once: 'los jugadores' };
  function faltan() {
    const l = [];
    if ((usa('club') || usa('corto')) && vacio(S.datos.club)) l.push('club');
    for (const k of NECESARIOS[S.pieza.momento] || []) if (usa(k) && vacio(S.datos[k])) l.push(k);
    return l;
  }
  function minTxt(v, c) {
    if (vacio(v)) return undefined;
    if (c.tipo === 'numero') return +v;
    const ej = String(c.ej || '');
    if ((c.s && c.s.corto) || /'/.test(ej)) return v + "'";
    if (/^minuto/i.test(ej)) return 'Minuto ' + v;
    return String(v);
  }
  // valor que se manda al motor para un campo (undefined = que use el ejemplo)
  function valorMotor(c) {
    const s = c.s, d = S.datos;
    if (!s) return S.raw[c.id];
    if (s.k === 'corto') return d.corto || (d.club && corto(d.club));
    if (s.k === 'rival') return s.corto ? (d.rival && corto(d.rival)) : d.rival;
    if (s.k === 'minuto') return minTxt(d.minuto, c);
    if (s.k === 'goles' || s.k === 'once') {
      const l = d[s.k]; if (!Array.isArray(l)) return undefined;
      const x = l[s.i]; if (!x) return BLANCO;
      const v = x[s.p]; if (vacio(v)) return BLANCO;
      if (s.p === 'min') return c.tipo === 'numero' ? +v : v + "'";
      return c.tipo === 'numero' ? +v : v;
    }
    const v = d[s.k];
    if (vacio(v)) return undefined;
    return c.tipo === 'numero' ? +v : v;
  }
  function datosMotor() {
    const out = {};
    for (const c of S.cs) { const v = valorMotor(c); if (v != null && (v !== '' || (c.s && (c.s.k === 'goles' || c.s.k === 'once')))) out[c.id] = v; }
    out.enCasa = S.datos.lado !== 'fuera';
    return out;
  }
  // lo que se enseña en el formulario (sin los huecos vacíos a propósito)
  function valorUI(c) {
    const s = c.s, d = S.datos;
    if (!s) return S.raw[c.id];
    if (s.k === 'goles' || s.k === 'once') { const x = (d[s.k] || [])[s.i]; return x ? x[s.p] : null; }
    if (s.k === 'corto') return d.corto || (d.club ? corto(d.club) : null);
    return d[s.k];
  }
  function ponUI(c, v) {
    const s = c.s, d = S.datos;
    const num = c.tipo === 'numero' || (s && ['gf', 'gc', 'jornada', 'minuto', 'golDorsal', 'mvpDorsal', 'entraD', 'saleD'].includes(s.k)) || (s && s.p === 'min') || (s && s.p === 'dorsal');
    if (num) { v = String(v).replace(/\D/g, ''); v = v === '' ? null : +v; } else if (v === '') v = null;
    if (!s) { if (v == null) delete S.raw[c.id]; else S.raw[c.id] = v; return; }
    if (s.k === 'goles' || s.k === 'once') {
      const l = Array.isArray(d[s.k]) ? d[s.k] : (d[s.k] = []);
      while (l.length <= s.i) l.push(s.k === 'goles' ? { min: null, nombre: null } : { dorsal: null, nombre: null });
      l[s.i][s.p] = v;
      while (l.length && vacio(l[l.length - 1][s.k === 'goles' ? 'nombre' : 'nombre']) && vacio(l[l.length - 1][s.k === 'goles' ? 'min' : 'dorsal'])) l.pop();
      return;
    }
    d[s.k] = v;
  }

  function cambiaLado() {
    S.datos.lado = S.datos.lado === 'fuera' ? 'casa' : 'fuera';
    if (S.datos.lado === 'fuera' && S.club && S.datos.campo === S.club.campo) delete S.datos.campo;
    aplicaClub(); guardaUltimo(); if (S.modo === 'form') { pintaCampos(); previaPronto(); }
  }
  // ---------- guardar lo último (para no perder nada) ----------
  let tg;
  function guardaUltimo() {
    clearTimeout(tg);
    tg = setTimeout(() => {
      const d = Object.assign({}, S.datos);
      if (S.club && d.escudo === S.club.escudo) delete d.escudo;
      const u = { pieza: S.pieza.id, modo: S.modo, datos: d, raw: S.raw };
      if (!Almacen.guardaUltimo(u)) { delete d.escudoRival; Almacen.guardaUltimo(u); }
    }, 400);
  }

  // =================================================================
  // CHAT
  // =================================================================
  const msgs = $('msgs');
  function baja() { requestAnimationFrame(() => { msgs.scrollTop = msgs.scrollHeight; }); }
  function arriba(m) { requestAnimationFrame(() => requestAnimationFrame(() => { msgs.scrollTop = Math.max(0, m.offsetTop - 8); })); }
  function burbuja(html, quien = 'ella', clase = '') {
    const m = document.createElement('div');
    m.className = 'm ' + quien + (clase ? ' ' + clase : '');
    m.innerHTML = html + `<s>${hora()}</s>`;
    msgs.appendChild(m); baja(); return m;
  }
  function escribe(ms = 550) {
    const m = burbuja('<span class="escribiendo" aria-label="Escribiendo"><i></i><i></i><i></i></span>');
    m.querySelector('s').remove();
    return new Promise(ok => setTimeout(() => { m.remove(); ok(); }, ms));
  }
  const EJEMPLOS = [
    ['Resultado', 'Hola, buenas, hemos ganado 3-1 al Ribera, Marín 2 y Ruiz, MVP Marín'],
    ['Día de partido', 'El sábado jugamos a las 12 en el Municipal contra el UD Peñas'],
    ['Once', 'Once de hoy: 1 Pérez, 2 Gil, 4 Soler, 5 Vidal, 8 Ruiz, 10 Marín, 9 Leo'],
  ];
  function saludo() {
    const quien = S.club && S.club.nombre ? ` ${esc(S.club.nombre)}` : '';
    burbuja(`<p><b>¡Hola${quien}!</b> Cuéntame el partido como se lo contarías a un amigo. Escribe o pulsa el micro y habla.</p><p>Yo saco los datos y te hago el vídeo aquí mismo.</p>`);
    const e = document.createElement('div'); e.className = 'ejemplos';
    e.innerHTML = EJEMPLOS.map(([t, x]) => `<button type="button" data-ej="${esc(x)}"><b>Prueba · ${t}</b>${esc(x)}</button>`).join('');
    e.onclick = ev => { const b = ev.target.closest('button'); if (b) { e.remove(); enviar(b.dataset.ej); } };
    msgs.appendChild(e); baja();
  }

  const txt = $('txt');
  function crece() { txt.style.height = 'auto'; txt.style.height = Math.min(120, txt.scrollHeight) + 'px'; }
  txt.addEventListener('input', crece);
  txt.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); $('entrada').requestSubmit(); } });
  txt.addEventListener('focus', () => { if (!ESCRITORIO()) document.body.classList.add('teclado'); setTimeout(baja, 300); });
  txt.addEventListener('blur', () => setTimeout(() => { if (document.activeElement !== txt) document.body.classList.remove('teclado'); }, 100));
  if (window.visualViewport) visualViewport.addEventListener('resize', baja);
  $('entrada').onsubmit = e => { e.preventDefault(); const t = txt.value.trim(); if (!t) { txt.focus(); return; } txt.value = ''; crece(); enviar(t); };

  async function enviar(t, opt = {}) {
    msgs.querySelectorAll('.ejemplos').forEach(x => x.remove());
    burbuja((opt.audio ? `<span style="display:inline-flex;vertical-align:-4px;margin-right:4px;opacity:.8">${ico('mic')}</span>` : '') + esc(t), 'yo');
    if (!S.club || !S.club.nombre) { S.pendiente = t; await escribe(); preguntaClub(); return; }
    await escribe(); procesa(t);
  }

  function preguntaClub() {
    const m = burbuja(`<p>Antes, una cosa: <b>¿cómo se llama tu club?</b> Así sé quiénes sois «nosotros». Solo te lo pregunto una vez.</p>
      <form class="pc" style="display:flex;gap:6px;margin-top:6px"><input name="n" maxlength="24" placeholder="Ej.: CF Pradera" aria-label="Nombre de tu club" style="flex:1;min-height:42px;border-radius:10px;border:0;background:#2a3942;color:#e9edef;padding:0 12px;font-size:16px"><button class="btn pri peq" type="submit">Guardar</button></form>
      <button type="button" class="ahora" style="color:#8696a0;font-size:13px;margin-top:8px;text-decoration:underline">Ahora no</button>`, 'ella', 'ancha');
    const f = m.querySelector('form');
    setTimeout(() => f.n.focus(), 50);
    f.onsubmit = e => {
      e.preventDefault(); const n = f.n.value.trim(); if (!n) { f.n.focus(); return; }
      S.club = Object.assign({}, S.club || {}, { nombre: n, corto: corto(n) }); Almacen.guardaClub(S.club); pintaChip(); aplicaClub();
      f.querySelectorAll('input,button').forEach(x => x.disabled = true); m.querySelector('.ahora').remove();
      const t = S.pendiente; S.pendiente = null; procesa(t);
    };
    m.querySelector('.ahora').onclick = () => { m.querySelector('.ahora').remove(); f.remove(); const t = S.pendiente; S.pendiente = null; procesa(t); };
  }

  async function procesa(t) {
    const club = S.club && S.club.nombre || '';
    const r = Entiende.frase(t, { club });
    const d = fichaDesde(r);
    // respuesta a "me falta X": si no se entiende nada, la frase ES ese dato
    const espera = S.esperando; S.esperando = null;
    if (espera && espera.length === 1 && !Object.keys(d).length && ['rival', 'club', 'mvp', 'goleador', 'entra', 'sale', 'campo'].includes(espera[0])) {
      const v = Entiende.capital(t.replace(/^\s*(?:contra|ante|vs\.?|al|el|la|es|era|fue)\s+(?:el\s+|la\s+)?/i, '').replace(/[.!?]+$/, '').trim());
      if (v && v.split(/\s+/).length <= 4) { S.datos[espera[0]] = v; if (espera[0] === 'club') S.datos.corto = corto(v); guardaUltimo(); tarjeta(); return; }
    }
    if (!r.momento && !Object.keys(d).length) {
      burbuja(`<p>Uy, eso no lo he pillado. Prueba a contarlo así:</p><p><i>«Ganamos 2-1 al Ribera, goles de Marín y Ruiz, MVP Marín»</i></p><p>O si prefieres, <button type="button" data-modo-ir="form" style="color:var(--o);font-weight:700">rellénalo a mano</button>.</p>`);
      return;
    }
    // un partido nuevo empieza limpio; una corrección ("el mvp fue Ruiz") solo cambia lo que dice
    const soloDetalle = !d.rival && d.gf == null && !d.fecha && !d.hora && !d.once && !d.entra && !d.sale;
    if (S.cardViva && (soloDetalle || espera || !r.momento)) {
      // corrección: solo cambia lo que dice, sin tocar el resto ni el momento
      if (d.goles && !d.goles.length) delete d.goles;
      Object.assign(S.datos, d);
    } else {
      S.datos = {}; S.raw = {}; aplicaClub();
      Object.assign(S.datos, d);
      if (r.momento && r.momento !== S.momento) await cambiaMomento(r.momento);
    }
    guardaUltimo();
    tarjeta();
  }

  // Tarjeta "He entendido esto": cada dato se toca para cambiarlo
  function tarjeta() {
    if (S.cardViva) S.cardViva.classList.add('vieja');
    msgs.querySelectorAll('.m.vieja .acc').forEach(a => a.remove());
    const m = burbuja('<p>He entendido esto. <b>Toca cualquier dato para cambiarlo.</b></p><div class="ficha"></div>', 'ella', 'ancha');
    S.cardViva = m; pintaFicha(m); arriba(m);
  }
  const fechaBonita = iso => { const d = new Date(iso + 'T12:00:00'); return isNaN(d) ? iso : d.toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'long' }); };
  function valorTxt(k, v) {
    if (vacio(v)) return '';
    if (k === 'goles') return v.map(g => (g.min != null ? g.min + "' " : '') + (g.nombre || '')).join(' · ');
    if (k === 'once') { const l = v.map(x => (x.dorsal != null ? x.dorsal + ' ' : '') + x.nombre); return l.length > 4 ? l.slice(0, 4).join(' · ') + ` y ${l.length - 4} más` : l.join(' · '); }
    if (k === 'minuto') return v + "'";
    if (k === 'jornada') return 'Jornada ' + v;
    if (k === 'fecha') return fechaBonita(v);
    return String(v);
  }
  function pintaFicha(m) {
    const f = m.querySelector('.ficha'); if (!f) return;
    const p = S.pieza, d = S.datos, nec = new Set(faltan());
    let h = `<div class="ficha-top"><img src="${esc(p.mini)}" alt=""><div><b>${esc(nomEstilo(p))} · ${esc(NOM_M[p.momento])}</b><span>${NOM_F[p.formato]}</span></div></div>`;
    if (!usa('rival') && (usa('club') || usa('corto'))) h += `<button type="button" class="dato ${nec.has('club') ? 'falta' : ''}" data-k="club"><span>Tu club</span><b>${vacio(d.club) ? 'toca para ponerlo' : esc(d.club)}</b>${ico('edit')}</button>`;
    if (usa('rival')) {
      const eq = (k, n) => `<button type="button" class="eq ${nec.has(k) ? 'falta' : ''}" data-k="${k}">${vacio(d[k]) ? n + '<br><small>falta</small>' : esc(d[k])}</button>`;
      const g = k => `<span class="${nec.has(k) ? 'falta' : ''}">${vacio(d[k]) ? '?' : esc(d[k])}</span>`;
      const mid = usa('gf') ? `<button type="button" class="gs" data-k="gf">${g('gf')}<em>-</em>${g('gc')}</button>` : `<span class="gs" style="font-size:20px;color:#8696a0">VS</span>`;
      const fuera = d.lado === 'fuera';
      const mid2 = usa('gf') ? `<button type="button" class="gs" data-k="gf">${g(fuera ? 'gc' : 'gf')}<em>-</em>${g(fuera ? 'gf' : 'gc')}</button>` : mid;
      h += `<div class="marcador">${fuera ? eq('rival', 'Rival') + mid2 + eq('club', 'Tu club') : eq('club', 'Tu club') + mid2 + eq('rival', 'Rival')}</div>`;
    }
    const ejDe = k => { const c = S.cs.find(c => c.s && c.s.k === k && c.s.i == null); return c ? c.ej : null; };
    if (usa('rival')) h += `<button type="button" class="dato" data-lado="1"><span>Dónde</span><b>${d.lado === 'fuera' ? 'Fuera de casa' : 'En casa'}</b>${ico('cambia')}</button>`;
    for (const k of ORDEN_FICHA) {
      if (!usa(k)) continue;
      const v = valorTxt(k, d[k]);
      let b;
      if (v) b = esc(v);
      else if (nec.has(k)) b = 'toca para ponerlo';
      else if (Array.isArray(d[k])) b = '<em>No salen (no los has dicho)</em>';
      else b = '<em>No sale</em><i class="ej">añadir</i>';
      h += `<button type="button" class="dato ${!v && nec.has(k) ? 'falta' : ''}" data-k="${k}"><span>${esc(SEM[k][0])}</span><b>${b}</b>${ico('edit')}</button>`;
    }
    if (usa('escudo') || usa('escudoRival')) {
      const t = (k, n) => usa(k) ? `<button type="button" class="dato" data-k="${k}"><span>${n}</span><b style="display:flex;align-items:center;gap:8px">${d[k] ? `<i style="width:30px;height:30px;border-radius:8px;background:${esc(d.c1 || '#12a150')} url('${d[k]}') center/70% no-repeat;flex:none"></i>Puesto` : '<em style="white-space:nowrap">No sale</em><i class="ej">Subir</i>'}</b>${ico('edit')}</button>` : '';
      h += t('escudo', 'Tu escudo') + t('escudoRival', 'Escudo rival');
    }
    const otros = S.cs.filter(c => !c.s && c.clase === 'dato' && c.tipo !== 'color' && c.tipo !== 'escudo' && vacio(S.raw[c.id]));
    const dis = S.cs.filter(c => c.clase === 'diseno' && c.tipo !== 'color');
    if (otros.length || dis.length) {
      const ns = [...new Set(otros.map(c => c.t.replace(/\s*\d+.*$/, '').replace(/\s*\(.*\)$/, '').toLowerCase()))].slice(0, 3).join(', ');
      h += `<div class="nota"><span>${otros.length ? `Puedes añadir ${otros.length} dato${otros.length > 1 ? 's' : ''} más (${esc(ns)}…); si no, no salen.` : ''}${dis.length ? ` ${otros.length ? 'Y' : 'Lleva'} ${dis.length} texto${dis.length > 1 ? 's' : ''} del diseño que puedes cambiar.` : ''}</span><button type="button" data-modo-ir="form">Rellenar</button></div>`;
    }
    if (!m.classList.contains('vieja')) h += `<div class="acc"><button type="button" class="btn pri" data-crear="chat">Crear vídeo</button><button type="button" class="btn" data-ir="estilos">Otro estilo</button></div>`;
    f.innerHTML = h;
  }
  msgs.addEventListener('click', e => {
    const fm = e.target.closest('[data-modo-ir]'); if (fm) { ponModo(fm.dataset.modoIr); return; }
    const card = e.target.closest('.m');
    if (!card || card !== S.cardViva) { if (e.target.closest('.ficha')) toast('Esa ficha es antigua: cambia la última'); return; }
    const k = e.target.closest('[data-k]'); if (k) { editaCampo(k.dataset.k); return; }
    const mas = e.target.closest('[data-mas]'); if (mas) { editaCampo(mas.dataset.mas); return; }
    if (e.target.closest('[data-lado]')) { cambiaLado(); pintaFicha(card); }
  });

  // Listas escritas una por línea: "34' Marín" / "1 Pérez"
  const lineasGoles = t => t.split(/\n|·|,/).map(x => x.trim()).filter(Boolean).map(x => { let m = /^(\d{1,3})\s*'?\s*(.*)$/.exec(x) || /^(.*?)\s*\(?(\d{1,3})\s*'\)?$/.exec(x); if (m && /^\d/.test(m[1])) return { min: +m[1], nombre: m[2] || null }; if (m) return { min: +m[2], nombre: m[1] }; return { min: null, nombre: x }; });
  const lineasOnce = t => t.split(/\n|·|,/).map(x => x.trim()).filter(Boolean).map(x => { const m = /^(\d{1,2})\s*[.)\-:]?\s*(.+)$/.exec(x); return m ? { dorsal: +m[1], nombre: m[2] } : { dorsal: null, nombre: x }; });

  // Editar un dato desde la tarjeta: hoja con un solo campo
  function editaCampo(k) {
    const [t, tipo] = SEM[k] || [k, 'texto'];
    const d = S.datos;
    let cuerpo;
    if (k === 'gf' || k === 'gc') {
      cuerpo = `<div class="campos">${['gf', 'gc'].map(x => `<div class="campo medio"><label for="e_${x}">${esc(x === 'gf' ? (d.club || 'Tu club') : (d.rival || 'Rival'))}</label><div class="num-w"><button type="button" data-m="${x}" aria-label="Menos">−</button><input id="e_${x}" inputmode="numeric" maxlength="2" value="${esc(d[x] ?? '')}"><button type="button" data-p="${x}" aria-label="Más">+</button></div></div>`).join('')}</div>`;
    } else if (tipo === 'goles') cuerpo = `<div class="campo"><label for="e_v">Un gol por línea: minuto y quién</label><textarea id="e_v" rows="6" placeholder="34' Marín">${esc((d.goles || []).map(g => (g.min != null ? g.min + "' " : '') + (g.nombre || '')).join('\n'))}</textarea></div>`;
    else if (tipo === 'once') cuerpo = `<div class="campo"><label for="e_v">Un jugador por línea: dorsal y nombre</label><textarea id="e_v" rows="9" placeholder="1 Pérez">${esc((d.once || []).map(x => (x.dorsal != null ? x.dorsal + ' ' : '') + x.nombre).join('\n'))}</textarea></div>`;
    else if (tipo === 'escudo') cuerpo = `<label class="subir"><input type="file" accept="image/*" id="e_f"><i class="esc" style="${d[k] ? `background-image:url('${d[k]}')` : ''}">${d[k] ? '' : ico('subir')}</i><span><b>Subir ${esc(t.toLowerCase())}</b>Foto, captura o PNG: lo pasamos a una tinta</span></label><div class="ops oculto" id="e_ops"></div>`;
    else cuerpo = `<div class="campo"><label for="e_v">${esc(t)}</label><input id="e_v" ${tipo === 'hora' ? 'type="time"' : tipo === 'fecha' ? 'type="date"' : tipo === 'numero' ? 'inputmode="numeric"' : ''} maxlength="40" value="${esc(d[k] ?? '')}"></div>`;
    const h = abreHoja(`<h2 id="hojaTit">${k === 'gf' || k === 'gc' ? 'Marcador' : esc(t)}</h2><p class="sub">Cámbialo y pulsa Guardar.</p><form id="eF">${cuerpo}<div class="pila"><button class="btn pri grande" type="submit">Guardar</button></div></form>`);
    const f = h.querySelector('#eF');
    let escNuevo = null;
    h.querySelectorAll('[data-m],[data-p]').forEach(b => b.onclick = () => { const i = $('e_' + (b.dataset.m || b.dataset.p)); i.value = Math.max(0, Math.min(99, (+i.value || 0) + (b.dataset.m ? -1 : 1))); });
    const fi = h.querySelector('#e_f');
    if (fi) { $('e_ops').style.setProperty('--c1', d.c1 || '#12a150'); fi.onchange = () => fi.files[0] && eligeEscudo(fi.files[0], $('e_ops'), u => { escNuevo = u; }); }
    setTimeout(() => { const i = f.querySelector('input:not([type=file]),textarea'); if (i && !matchMedia('(pointer:coarse)').matches) i.focus(); }, 280);
    f.onsubmit = e => {
      e.preventDefault();
      if (k === 'gf' || k === 'gc') for (const x of ['gf', 'gc']) { const n = $('e_' + x).value.replace(/\D/g, ''); d[x] = n === '' ? null : +n; }
      else if (tipo === 'goles') d.goles = lineasGoles($('e_v').value);
      else if (tipo === 'once') d.once = lineasOnce($('e_v').value);
      else if (tipo === 'escudo') { if (escNuevo) d[k] = escNuevo; }
      else { const n = $('e_v').value.trim(); d[k] = n === '' ? null : (tipo === 'numero' ? +n.replace(/\D/g, '') : n); if (k === 'club') d.corto = corto(n); }
      if (k === 'goleador' && d.goleador && Array.isArray(d.goles) && !d.goles.length) d.goles = [{ min: d.minuto ?? null, nombre: d.goleador }];
      guardaUltimo(); cierraHoja(); if (S.cardViva) pintaFicha(S.cardViva);
      if (S.modo === 'form') { pintaCampos(); previaPronto(); }
    };
  }

  // ---------- dictar por voz ----------
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  let rec = null, oyendo = false;
  $('mic').onclick = () => {
    if (oyendo && rec) { rec.stop(); return; }
    if (!SR) {
      burbuja('<p>Aquí no puedo escuchar audios directamente. <b>Toca el micro del teclado</b> de tu móvil y habla: se escribe solo y me lo mandas.</p>');
      txt.focus(); return;
    }
    let dicho = '';
    try { rec = new SR(); } catch (e) { toast('No se pudo abrir el micro. Escríbelo si prefieres.'); return; }
    rec.lang = 'es-ES'; rec.interimResults = true; rec.continuous = false; rec.maxAlternatives = 1;
    rec.onresult = e => { let t = ''; for (let i = 0; i < e.results.length; i++) t += e.results[i][0].transcript; dicho = t; $('ondaTxt').textContent = t || 'Te escucho…'; };
    rec.onerror = e => {
      if (e.error === 'not-allowed' || e.error === 'service-not-allowed') burbuja('<p>No tengo permiso para usar el micrófono. Puedes escribirlo o usar el micro del teclado.</p>');
      else if (e.error === 'no-speech') toast('No te he oído. Toca el micro y prueba otra vez.');
      else if (e.error !== 'aborted') toast('No se pudo escuchar. Escríbelo si prefieres.');
    };
    rec.onend = () => { oyendo = false; $('entrada').classList.remove('oye'); $('mic').setAttribute('aria-label', 'Dictar por voz'); if (dicho.trim()) enviar(dicho.trim(), { audio: true }); };
    try { rec.start(); } catch (e) { toast('No se pudo abrir el micro.'); return; }
    oyendo = true; $('entrada').classList.add('oye'); $('ondaTxt').textContent = 'Te escucho… toca para terminar'; $('mic').setAttribute('aria-label', 'Terminar de dictar');
  };

  // =================================================================
  // RELLENAR A MANO (solo los campos que usa la pieza elegida)
  // =================================================================
  function ponModo(m) {
    S.modo = m;
    document.querySelectorAll('[data-modo]').forEach(b => b.setAttribute('aria-pressed', b.dataset.modo === m));
    $('chat').classList.toggle('oculto', m !== 'chat'); $('form').classList.toggle('oculto', m !== 'form');
    if (m === 'form') { pintaMomentosF(); pintaCampos(); previaPronto(); }
    else baja();
    guardaUltimo();
  }
  document.querySelector('.modos').onclick = e => { const b = e.target.closest('[data-modo]'); if (b) ponModo(b.dataset.modo); };

  function pintaMomentosF() {
    const ms = momentosDe(S.pieza.estilo, S.formato);
    $('momF').innerHTML = ms.map(m => `<button type="button" class="chip" data-m="${m}" aria-pressed="${m === S.momento}">${NOM_M[m]}</button>`).join('');
    const on = $('momF').querySelector('[aria-pressed=true]'); if (on) on.scrollIntoView({ block: 'nearest', inline: 'center' });
  }
  $('momF').onclick = e => { const b = e.target.closest('[data-m]'); if (b) cambiaMomento(b.dataset.m); };

  const PALETA = [['#12a150', '#003016', 'Verde'], ['#1e3a8a', '#0b1533', 'Azul marino'], ['#ff4d2e', '#111014', 'Negro y naranja'], ['#c8322a', '#3a0d0a', 'Rojo'], ['#e8e8e8', '#151515', 'Blanco y negro'], ['#f4a6c0', '#5a2a3c', 'Rosa pastel'], ['#f3d36b', '#4a3b0b', 'Amarillo pastel']];
  const GRUPOS = ['Partido', 'Tu club', 'Colores'];
  const DISENO = 'Textos del diseño (opcional)';
  function pintaCampos() {
    const d = S.datos;
    const visibles = S.cs.filter(c => c.clase !== 'derivado');
    const grupos = [...new Set(visibles.filter(c => c.clase !== 'diseno').map(c => c.grupo))].sort((a, b) => (GRUPOS.indexOf(a) + 9) % 9 - (GRUPOS.indexOf(b) + 9) % 9);
    let h = '';
    if (!S.club || !S.club.nombre) h += `<div class="campo" style="background:rgba(255,77,46,.08);border:1px solid rgba(255,77,46,.3);border-radius:12px;padding:10px 12px;font-size:13.5px;color:var(--soft)">Lo que dejes vacío no sale. <button type="button" data-ir="club" style="color:var(--o);font-weight:700">Pon tu club una vez</button> y sale en todos tus vídeos.</div>`;
    const medio = c => c.tipo === 'numero' || c.tipo === 'fecha' || /hora/i.test(c.t) || (c.s && ['gf', 'gc', 'minuto', 'hora', 'fecha', 'jornada'].includes(c.s.k));
    S.cs.forEach((c, i) => { c._i = i; });
    const PRIO = ['club', 'corto', 'rival', 'gf', 'gc', 'goles', 'goleador', 'golDorsal', 'minuto', 'mvp', 'mvpDorsal', 'entra', 'entraD', 'sale', 'saleD', 'fecha', 'hora', 'campo', 'comp', 'jornada', 'once', 'mister'];
    const pr = c => c.s ? PRIO.indexOf(c.s.k) * 1000 + (c.s.i || 0) * 10 + (c.s.p === 'min' || c.s.p === 'dorsal' ? 0 : 1) : 99000 + c._i;
    const vistos = new Set();
    if (visibles.some(c => c.clase === 'diseno')) grupos.push(DISENO);
    for (const g of grupos) {
      const cs = (g === DISENO ? visibles.filter(c => c.clase === 'diseno') : visibles.filter(c => c.grupo === g && c.clase !== 'diseno')).sort((a, b) => pr(a) - pr(b));
      if (!cs.length) continue;
      h += `<div class="campo" style="margin-top:6px"><label style="font:400 17px Anton;text-transform:uppercase;color:var(--ink);letter-spacing:.02em">${esc(g)}</label>${g === DISENO ? '<span style="font-size:13px;color:var(--mute)">Palabras del diseño. Si no las cambias, se quedan como se ven.</span>' : ''}</div>`;
      if (g === 'Partido' && usa('rival')) h += `<div class="campo"><label>Dónde jugáis</label><div class="seg" role="group" style="align-self:flex-start"><button type="button" data-lado-f="casa" aria-pressed="${S.datos.lado !== 'fuera'}">En casa</button><button type="button" data-lado-f="fuera" aria-pressed="${S.datos.lado === 'fuera'}">Fuera</button></div></div>`;
      const escs = cs.filter(c => c.tipo === 'escudo'), cols = cs.filter(c => c.tipo === 'color');
      for (const c of cs.filter(c => c.tipo !== 'escudo' && c.tipo !== 'color')) {
        // el mismo dato en dos sitios de la pieza (p. ej. "Rival (1)" y "Rival (2)"): se pide una vez
        const clave = c.s && c.s.i == null ? c.s.k : null;
        if (clave && vistos.has(clave)) continue;
        if (clave) vistos.add(clave);
        const etq = clave && S.cs.filter(x => x.s && x.s.k === clave && x.s.i == null).length > 1 ? SEM[clave][0] : c.t;
        const v = valorUI(c), ph = c.tipo === 'fecha' ? '' : String(c.ej ?? '');
        const lab = `<label for="f_${c._i}">${esc(etq)}</label>`;
        let inp;
        const sk = c.s ? `data-sk="${c.s.k}${c.s.i != null ? '.' + c.s.i + '.' + c.s.p : ''}"` : '';
        if (c.tipo === 'numero') inp = `<div class="num-w"><button type="button" data-m="${c._i}" aria-label="Menos">−</button><input id="f_${c._i}" data-i="${c._i}" ${sk} inputmode="numeric" maxlength="3" value="${esc(v ?? '')}" placeholder="${esc(ph)}"><button type="button" data-p="${c._i}" aria-label="Más">+</button></div>`;
        else inp = `<input id="f_${c._i}" data-i="${c._i}" ${sk} ${c.tipo === 'fecha' ? 'type="date"' : ''} maxlength="${c.max || 60}" value="${esc(v ?? (c.tipo === 'fecha' ? '' : ''))}" placeholder="${esc(ph)}" autocomplete="off">`;
        h += `<div class="campo ${medio(c) ? 'medio' : ''}" data-c="${c.s ? c.s.k : c.id}">${lab}${inp}<span class="err">Falta este dato</span></div>`;
      }
      if (escs.length) h += `<div class="escudos">${escs.map(c => { const v = valorUI(c); return `<label class="subir"><input type="file" accept="image/*" data-img="${c._i}" aria-label="${esc(c.t)}"><i class="esc" style="${v ? `background-image:url('${esc(v)}')` : ''}">${v ? '' : ico('subir')}</i><span><b>${esc(c.t)}</b>${valorUI(c) ? 'Toca para cambiarlo' : 'Sin escudo · toca para subir'}</span></label>`; }).join('')}</div><div class="ops oculto" data-ops="${esc(g)}"></div>`;
      if (cols.length) h += `<div class="colores">${cols.map(c => `<span class="color" title="${esc(c.t)}"><input type="color" data-i="${c._i}" ${c.s ? `data-sk="${c.s.k}"` : ''} value="${esc(valorUI(c) || c.ej || '#12a150')}" aria-label="${esc(c.t)}"></span>`).join('')}${cols.some(c => c.s && c.s.k === 'c1') ? `<div class="paleta">${PALETA.map(([a, b, n]) => `<button type="button" style="--a:${a};--b:${b}" data-pal="${a},${b}" aria-label="${n}" title="${n}"></button>`).join('')}</div>` : ''}</div>`;
    }
    $('campos').innerHTML = h;
    document.documentElement.style.setProperty('--c1', d.c1 || '#12a150');
  }
  $('campos').addEventListener('input', e => {
    const i = e.target.closest('[data-i]'); if (!i || i.type === 'file') return;
    const c = S.cs[+i.dataset.i]; if (!c) return;
    if (c.tipo === 'numero') i.value = i.value.replace(/\D/g, '');
    ponUI(c, i.value);
    if (c.s && c.s.k === 'club') S.datos.corto = corto(i.value);
    if (c.s && c.s.k === 'c1') document.documentElement.style.setProperty('--c1', i.value);
    // otros campos con el mismo dato (p. ej. "Rival" y "Rival corto") se actualizan solos
    if (i.dataset.sk) document.querySelectorAll(`#campos [data-sk="${i.dataset.sk}"]`).forEach(x => { if (x !== i) { const v = valorUI(S.cs[+x.dataset.i]); x.value = v ?? ''; } });
    i.closest('.campo') && i.closest('.campo').classList.remove('mal');
    guardaUltimo(); previaPronto();
    if (S.cardViva) pintaFicha(S.cardViva);
  });
  $('campos').addEventListener('click', e => {
    const b = e.target.closest('[data-m],[data-p]');
    if (b) { const k = b.dataset.m || b.dataset.p, i = $('f_' + k); i.value = Math.max(0, Math.min(120, (+i.value || +i.placeholder || 0) + (b.dataset.m ? -1 : 1))); i.dispatchEvent(new Event('input', { bubbles: true })); return; }
    const lf = e.target.closest('[data-lado-f]');
    if (lf) { if ((S.datos.lado === 'fuera') !== (lf.dataset.ladoF === 'fuera')) cambiaLado(); if (S.cardViva) pintaFicha(S.cardViva); return; }
    const pb = e.target.closest('[data-pal]');
    if (pb) { const [a, z] = pb.dataset.pal.split(','); S.datos.c1 = a; S.datos.c2 = z; pintaCampos(); previaPronto(); guardaUltimo(); }
  });
  $('campos').addEventListener('change', async e => {
    const i = e.target.closest('input[type=file][data-img]'); if (!i || !i.files[0]) return;
    const c = S.cs[+i.dataset.img], ops = $('campos').querySelector(`[data-ops="${CSS.escape(c.grupo)}"]`);
    ops.style.setProperty('--c1', S.datos.c1 || '#12a150');
    await eligeEscudo(i.files[0], ops, url => { ponUI(c, url); guardaUltimo(); const ic = i.parentElement.querySelector('.esc'); ic.style.backgroundImage = `url('${url}')`; ic.innerHTML = ''; previaPronto(); });
    i.value = '';
  });

  // Escudo: lo pasamos a una tinta en el navegador y damos 5 opciones
  const NOM_ESC = { auto: 'Dibujo', invertido: 'Al revés', claro: 'Lo blanco', negativo: 'Sin lo negro', silueta: 'Silueta' };
  async function eligeEscudo(file, ops, alElegir) {
    ops.classList.remove('oculto'); ops.innerHTML = '<span style="grid-column:1/-1;font-size:13px;color:var(--soft)">Pasando el escudo a una tinta…</span>';
    try {
      const r = await Motor.escudo(file);
      const o = r.opciones || r;
      const ks = Object.keys(NOM_ESC).filter(k => o[k]);
      ops.innerHTML = ks.map(k => `<div><button type="button" data-op="${k}" style="background-image:url('${o[k]}')" aria-label="${NOM_ESC[k]}"></button><small>${NOM_ESC[k]}${k === r.recomendada ? ' ★' : ''}</small></div>`).join('');
      ops.onclick = ev => { const b = ev.target.closest('[data-op]'); if (!b) return; ops.querySelectorAll('button').forEach(x => x.classList.toggle('on', x === b)); alElegir(o[b.dataset.op]); };
      const rec = ops.querySelector(`[data-op="${r.recomendada}"]`) || ops.querySelector('[data-op]'); if (rec) rec.click();
    } catch (err) {
      ops.innerHTML = '<span style="grid-column:1/-1;font-size:13.5px;color:#ffb3a5">No se pudo leer el escudo. Sube otra imagen (mejor PNG o una captura nítida).</span>';
    }
  }

  // Vista previa viva con TUS datos (la pieza real, animada)
  let tp, montando = false, otraVez = false, ventana = null;
  function previaPronto() { clearTimeout(tp); tp = setTimeout(previa, 600); }
  async function previa() {
    if (S.modo !== 'form' || (!ESCRITORIO() && S.vista !== 'crear') || !S.cs.length) return;
    if (montando) { otraVez = true; return; }
    montando = true; $('previa').classList.add('carga');
    const p = S.pieza, fr = $('fr');
    fr.style.width = p.w + 'px'; fr.style.height = p.h + 'px'; escala();
    try {
      const nada = !S.club && !Object.keys(S.datos).some(k => !['c1', 'c2', 'lado'].includes(k)) && !Object.keys(S.raw).length;
      ventana = await Motor.montar(fr, p, datosMotor(), nada); escala();
      if (ventana && ventana.__grada) ventana.__grada.tl.play(0);
      $('pvSub').textContent = 'Cambia los datos y la vista se actualiza sola.';
    } catch (e) { $('pvSub').textContent = 'No se pudo enseñar la vista previa, pero puedes crear el vídeo igual.'; }
    montando = false; $('previa').classList.remove('carga');
    if (otraVez) { otraVez = false; previa(); }
  }
  function escala() { if (!S.pieza) return; $('fr').style.transform = `scale(${$('previa').clientWidth / S.pieza.w})`; }
  addEventListener('resize', () => { if (S.pieza) escala(); });
  $('verAni').onclick = () => { if (ventana && ventana.__grada) ventana.__grada.tl.play(0); else previa(); };

  $('crearF').onclick = () => crear('form');

  // =================================================================
  // CREAR EL VÍDEO (progreso, resultado, errores)
  // =================================================================
  const FASES = [['preparar', 'Letras', 0, 0.1], ['fotogramas', 'Escenas', 0.1, 0.9], ['sonido', 'Sonido', 0.9, 0.96], ['guardar', 'Listo', 0.96, 1]];
  const TXT_FASE = { preparar: 'Preparando las letras y los escudos', fotogramas: 'Montando las escenas', sonido: 'Añadiendo el sonido', guardar: 'Terminando el vídeo' };
  function faseDe(n) {
    n = String(n || '').toLowerCase();
    if (FASES.some(f => f[0] === n)) return n;
    if (/son|audio|music/.test(n)) return 'sonido';
    if (/guard|final|mux|termin|listo/.test(n)) return 'guardar';
    if (/foto|frame|escena|captur|codif|render|video|vídeo/.test(n)) return 'fotogramas';
    return 'preparar';
  }
  function htmlProgreso(p) {
    return `<div class="prog ${p.formato}"><img src="${esc(p.mini)}" alt=""><div class="cont"><div class="num"><span class="pc">0</span><small>%</small></div><div class="barra-p"><i></i></div><div class="fase">Empezando…</div><div class="eta">Calculando el tiempo…</div><div class="fases">${FASES.map(f => `<b data-f="${f[0]}">${f[1]}</b>`).join('')}</div></div></div><p class="aviso">No cierres esta pestaña mientras se crea. Se hace en tu ${matchMedia('(pointer:coarse)').matches ? 'móvil' : 'ordenador'}: no se envía nada.</p>`;
  }

  async function crear(origen, opt = {}) {
    if (S.creando) { toast('Ya estoy creando uno. Espera un momento.'); return; }
    // en el chat falta = no se crea; en "Rellenar" lo vacío no sale
    const f = origen === 'chat' ? faltan() : [];
    if (f.length) return avisaFaltan(f, origen);
    const p = S.pieza, datos = datosMotor();
    S.otroEstilo = false;
    // dónde se ve el progreso: en el chat o en la hoja
    let caja, burb = null;
    if (origen === 'chat') {
      msgs.querySelectorAll('.m .acc [data-crear]').forEach(b => b.disabled = true);
      burb = burbuja(`<p><b>¡Vamos!</b> Creando tu vídeo con el ${esc(nomEstilo(p))}.</p>` + htmlProgreso(p), 'ella', 'ancha');
      caja = burb;
    } else {
      caja = abreHoja(`<h2 id="hojaTit">Creando tu vídeo</h2><p class="sub">${esc(nomEstilo(p))} · ${esc(NOM_M[p.momento])} · ${NOM_F[p.formato]}</p>` + htmlProgreso(p), { sinCerrar: true });
    }
    const pc = caja.querySelector('.pc'), bar = caja.querySelector('.barra-p i'), fase = caja.querySelector('.fase'), eta = caja.querySelector('.eta');
    const t0 = performance.now();
    let total = 0, tEsc = null;
    S.creando = { p, pct: 0 };
    $('puntoMis').classList.remove('oculto'); $('puntoMis').textContent = '0%';
    let lock = null; try { lock = await navigator.wakeLock.request('screen'); } catch (e) { /* no pasa nada */ }
    Almacen.marcaCreando({ pieza: p.id, t: Date.now(), calidad: opt.calidad || null });
    const avisoSalir = e => { e.preventDefault(); e.returnValue = ''; };
    addEventListener('beforeunload', avisoSalir);
    const pinta = (fn, fr, txtF) => {
      const fz = faseDe(fn), F = FASES.find(x => x[0] === fz);
      const v = Math.max(total, F[2] + (F[3] - F[2]) * Math.max(0, Math.min(1, +fr || 0)));
      total = v;
      const n = Math.min(99, Math.floor(v * 100));
      pc.textContent = n; bar.style.width = (v * 100).toFixed(1) + '%';
      fase.textContent = (TXT_FASE[fz] || String(fn)) + (fz === 'fotogramas' && /^\d+\/\d+$/.test(txtF || '') ? ' · ' + txtF : '');
      caja.querySelectorAll('.fases b').forEach(b => { const i = FASES.findIndex(x => x[0] === b.dataset.f), j = FASES.indexOf(F); b.className = i < j ? 'hecha' : i === j ? 'ahora' : ''; });
      if (fz === 'fotogramas' && tEsc == null) tEsc = performance.now();
      const pasado = (performance.now() - t0) / 1000;
      if (v > 0.12 && pasado > 1.2) { const falta = Math.max(1, Math.round(pasado / v * (1 - v))); eta.textContent = falta > 50 ? `Faltan unos ${Math.round(falta / 60) || 1} min` : `Faltan unos ${falta} s`; }
      S.creando.pct = n; $('puntoMis').textContent = n + '%';
      const g = document.querySelector('.vid.fantasma .ph'); if (g) g.textContent = n + '%';
    };
    try {
      const r = await Motor.crearVideo({ pieza: p, datos, alProgreso: pinta, calidad: opt.calidad });
      const blob = r && r.blob;
      if (!blob || !blob.size) throw new Error('El vídeo ha salido vacío');
      pinta('guardar', 1); pc.textContent = '100'; bar.style.width = '100%';
      const seg = ((performance.now() - t0) / 1000).toFixed(0);
      const id = 'v' + Date.now();
      const item = { id, fecha: Date.now(), pieza: p.id, estilo: p.estilo, numero: p.numero, nombre: nomEstilo(p), momento: p.momento, formato: p.formato, datos: Object.assign({}, S.datos), raw: Object.assign({}, S.raw), blob, seg: +seg };
      fiesta();
      if (origen === 'chat') { burb.remove(); resultadoChat(item); }
      else { sueltaHoja(); resultadoHoja(item); }
      poster(blob).then(img => { item.poster = img; return Almacen.guardaVideo(item); }).then(ok => { if (ok === false) toast('No he podido guardarlo en «Mis vídeos». Descárgalo para no perderlo.', 4000); if (S.vista === 'mis' || S.izq === 'mis') pintaMis(); });
    } catch (e) {
      const er = amable(e);
      if (origen === 'chat') { burb.remove(); errorChat(er, origen, opt); }
      else { sueltaHoja(); errorHoja(er, origen, opt); }
    } finally {
      S.creando = null; $('puntoMis').classList.add('oculto');
      Almacen.marcaCreando(null); removeEventListener('beforeunload', avisoSalir);
      if (lock) lock.release().catch(() => {});
      msgs.querySelectorAll('.m .acc [data-crear]').forEach(b => b.disabled = false);
      if (S.vista === 'mis' || S.izq === 'mis') pintaMis();
    }
  }
  document.addEventListener('click', e => { const b = e.target.closest('[data-crear]'); if (b) crear(b.dataset.crear); });

  function avisaFaltan(f, origen) {
    const lista = f.map(k => NOMB[k] || (SEM[k] ? SEM[k][0].toLowerCase() : k)).join(', ').replace(/, ([^,]*)$/, ' y $1');
    if (origen === 'chat') {
      S.esperando = f;
      burbuja(`<p>Me falta <b>${esc(lista)}</b> para crear el vídeo. Tócalo en la ficha o dímelo por aquí.</p>`);
      if (S.cardViva) f.forEach(k => { const x = S.cardViva.querySelector(`[data-k="${k}"]`) || (k === 'gc' && S.cardViva.querySelector('[data-k="gf"]')); if (x) { x.classList.remove('marca'); void x.offsetWidth; x.classList.add('marca'); } });
    } else {
      f.forEach(k => document.querySelectorAll(`.campo[data-c="${k}"]`).forEach(x => x.classList.add('mal')));
      const pri = document.querySelector('.campo.mal'); if (pri) { pri.scrollIntoView({ block: 'center', behavior: 'smooth' }); const i = pri.querySelector('input,textarea'); if (i) setTimeout(() => i.focus(), 350); }
      toast('Falta ' + lista);
    }
  }

  function amable(e) {
    const m = String(e && e.message || e).toLowerCase(), c = e && e.codigo;
    if (c === 'navegador' || /webcodecs|videoencoder|h\.264|no puede (crear|codificar)|not supported|no soporta/.test(m))
      return { tipo: 'navegador', tit: 'Este navegador no puede crear el vídeo', txt: 'Prueba con Chrome o con Safari actualizado. Tus datos se quedan guardados aquí.' };
    if (c === 'memoria' || /memor|cort|crash|allocation|quota|out of/.test(m))
      return { tipo: 'memoria', tit: 'Se cortó a medias', txt: 'El móvil se ha quedado sin memoria. Prueba en calidad más baja: en Instagram se ve igual de bien.' };
    return { tipo: 'otro', tit: 'No hemos podido crear el vídeo', txt: 'Vuelve a intentarlo. Tus datos siguen aquí, no se ha perdido nada.' };
  }
  function botonesError(er) {
    if (er.tipo === 'navegador') return `<button type="button" class="btn pri grande" data-err="copiar">Copiar el enlace</button><button type="button" class="btn grande" data-err="cerrar">Vale</button>`;
    if (er.tipo === 'memoria') return `<button type="button" class="btn pri grande" data-err="baja">Probar en calidad más baja</button><button type="button" class="btn grande" data-err="otra">Reintentar igual</button>`;
    return `<button type="button" class="btn pri grande" data-err="otra">Reintentar</button><button type="button" class="btn grande" data-err="cerrar">Cerrar</button>`;
  }
  function manejaError(cont, origen, opt, alHacer) {
    cont.addEventListener('click', e => {
      const b = e.target.closest('[data-err]'); if (!b) return;
      const a = b.dataset.err; alHacer && alHacer();
      if (a === 'copiar') { (navigator.clipboard ? navigator.clipboard.writeText(location.href) : Promise.reject()).then(() => toast('Enlace copiado'), () => toast(location.href, 5000)); }
      if (a === 'baja') crear(origen, Object.assign({}, opt, { calidad: 'baja' }));
      if (a === 'otra') crear(origen, opt);
    });
  }
  function errorChat(er, origen, opt) {
    const m = burbuja(`<div class="err-ico" style="width:42px;height:42px;margin:2px 0 6px">${ico('alerta')}</div><p><b>${esc(er.tit)}.</b> ${esc(er.txt)}</p><div class="pila" style="margin-top:8px">${botonesError(er).replace(/ grande/g, '')}</div>`, 'ella', 'ancha');
    manejaError(m, origen, opt, () => m.querySelectorAll('[data-err]').forEach(x => x.disabled = true));
  }
  function errorHoja(er, origen, opt) {
    const h = abreHoja(`<div class="err-ico">${ico('alerta')}</div><h2 id="hojaTit">${esc(er.tit)}</h2><p class="sub">${esc(er.txt)}</p><div class="pila">${botonesError(er)}</div>`);
    manejaError(h, origen, opt, cierraHoja);
  }

  // Resultado
  const nombreArchivo = it => `grada-${it.momento}-${new Date(it.fecha).toISOString().slice(0, 10)}.mp4`;
  function htmlResultado(it, url) {
    return `<div class="res"><video src="${url}" autoplay muted loop playsinline controls></video><div class="acc">
      <button type="button" class="btn pri" data-r="bajar">${ico('down')}Descargar</button>
      <button type="button" class="btn" data-r="compartir">${ico('share')}Compartir</button>
      <button type="button" class="btn" data-r="otro">${ico('otra')}Otro estilo</button>
      <button type="button" class="btn" data-r="datos">${ico('edit')}Cambiar datos</button></div></div>`;
  }
  function accionesResultado(cont, it, url) {
    cont.addEventListener('click', e => {
      const b = e.target.closest('[data-r]'); if (!b) return;
      const a = b.dataset.r;
      if (a === 'bajar') descargar(it.blob, nombreArchivo(it), url);
      if (a === 'compartir') compartir(it.blob, nombreArchivo(it), url);
      if (a === 'otro') { cierraHoja(); otroEstilo(); }
      if (a === 'datos') { cierraHoja(); if (S.modo === 'chat' && cont.closest('.msgs')) { if (S.cardViva) S.cardViva.scrollIntoView({ block: 'center', behavior: 'smooth' }); else ponModo('form'); } else { ir('crear'); ponModo('form'); } }
    });
  }
  function resultadoChat(it) {
    const url = URL.createObjectURL(it.blob);
    const m = burbuja(`<p><b>¡Listo!</b> Ya puedes subirlo. Tardó ${it.seg} s.</p>` + htmlResultado(it, url), 'ella', 'ancha');
    accionesResultado(m, it, url);
    setTimeout(() => { burbuja('<p>¿Otro? Cuéntame el siguiente partido, o pulsa «Otro estilo» y lo hago con los mismos datos.</p>'); arriba(m); }, 900);
    arriba(m);
  }
  function resultadoHoja(it) {
    const url = URL.createObjectURL(it.blob);
    const h = abreHoja(`<h2 id="hojaTit">¡Listo!</h2><p class="sub">Ya puedes subirlo. ${esc(it.nombre)} · ${esc(NOM_M[it.momento])} · tardó ${it.seg} s.</p>` + htmlResultado(it, url));
    accionesResultado(h, it, url);
  }
  function descargar(blob, nombre, url) {
    const a = document.createElement('a'); a.href = url || URL.createObjectURL(blob); a.download = nombre; document.body.appendChild(a); a.click(); a.remove();
    toast('Descargando el vídeo');
  }
  async function compartir(blob, nombre, url) {
    const file = new File([blob], nombre, { type: 'video/mp4' });
    if (navigator.canShare && navigator.canShare({ files: [file] })) {
      try { await navigator.share({ files: [file], title: 'Vídeo del partido' }); }
      catch (e) { if (e.name !== 'AbortError') { descargar(blob, nombre, url); } }
    } else { descargar(blob, nombre, url); toast('Este navegador no deja compartir archivos: lo he descargado', 3600); }
  }
  function otroEstilo() {
    S.otroEstilo = true; S.filtro = S.momento;
    ir('estilos');
    toast('Elige otro estilo: lo creo con los mismos datos', 3200);
  }
  // Foto pequeña del vídeo para "Mis vídeos"
  function poster(blob) {
    return new Promise(ok => {
      const v = document.createElement('video'), url = URL.createObjectURL(blob);
      v.muted = true; v.playsInline = true; v.preload = 'auto'; v.src = url;
      const fin = r => { URL.revokeObjectURL(url); ok(r); };
      v.onloadedmetadata = () => { v.currentTime = Math.max(0, (v.duration || 1) * 0.8); };
      v.onseeked = () => { try { const c = document.createElement('canvas'); c.width = 270; c.height = Math.round(270 * v.videoHeight / v.videoWidth); c.getContext('2d').drawImage(v, 0, 0, c.width, c.height); fin(c.toDataURL('image/jpeg', 0.72)); } catch (e) { fin(null); } };
      v.onerror = () => fin(null); setTimeout(() => fin(null), 6000);
    });
  }
  // pequeña celebración al terminar
  function fiesta() {
    if (matchMedia('(prefers-reduced-motion:reduce)').matches) return;
    const c = $('fiesta'), g = c.getContext('2d'); c.width = innerWidth; c.height = innerHeight;
    const ps = Array.from({ length: 70 }, () => ({ x: innerWidth / 2, y: innerHeight * 0.55, vx: (Math.random() - 0.5) * 12, vy: -Math.random() * 13 - 4, r: Math.random() * 360, c: ['#ff4d2e', '#f3f1ec', '#ff8a5c', '#25d366'][Math.random() * 4 | 0] }));
    let t = 0; (function paso() { g.clearRect(0, 0, c.width, c.height); ps.forEach(p => { p.x += p.vx; p.y += p.vy; p.vy += 0.45; p.r += 9; g.save(); g.translate(p.x, p.y); g.rotate(p.r * Math.PI / 180); g.fillStyle = p.c; g.fillRect(-4, -2, 8, 4); g.restore(); }); if (++t < 70) requestAnimationFrame(paso); else g.clearRect(0, 0, c.width, c.height); })();
  }

  // =================================================================
  // ESTILOS (rejilla con vídeo solo en la tarjeta visible)
  // =================================================================
  function pintaFiltros() {
    const cuenta = m => S.estilos.filter(e => S.piezas.some(p => p.estilo === e && p.momento === m && p.formato === S.formato)).length;
    $('estFil').innerHTML = `<div class="seg segF2" role="group" aria-label="Formato"><button type="button" data-f="story" aria-pressed="${S.formato === 'story'}">Historia</button><button type="button" data-f="post" aria-pressed="${S.formato === 'post'}">Post</button></div>` +
      ORDEN_M.map(m => { const n = cuenta(m); return n ? `<button type="button" class="chip" data-fil="${m}" aria-pressed="${m === S.filtro}">${NOM_M[m]} <span style="opacity:.6">${n}</span></button>` : ''; }).join('');
  }
  $('estFil').onclick = e => {
    const f = e.target.closest('[data-f]'); if (f) { cambiaFormato(f.dataset.f); return; }
    const b = e.target.closest('[data-fil]'); if (b) { S.filtro = b.dataset.fil; pintaRejilla(); $('estScroll').scrollTop = 0; }
  };
  function pintaRejilla() {
    if (!S.pieza) return;
    pintaFiltros();
    const l = S.estilos.map(e => S.piezas.find(p => p.estilo === e && p.momento === S.filtro && p.formato === S.formato)).filter(Boolean);
    $('rejilla').classList.toggle('post', S.formato === 'post');
    $('rejilla').innerHTML = l.map(p => `<button type="button" class="tarjeta ${p.estilo === S.pieza.estilo ? 'sel' : ''}" data-id="${esc(p.id)}" aria-label="${esc(nomEstilo(p))}, ${esc(NOM_M[p.momento])}">
      <img loading="lazy" decoding="async" src="${esc(p.mini)}" alt="" onerror="if(!this.dataset.r){this.dataset.r=1;setTimeout(()=>{this.src=this.src},1500)}">${p.video ? `<video muted loop playsinline preload="none" data-src="${esc(p.video)}" aria-hidden="true"></video><span class="vivo"></span>` : ''}
      ${p.estilo === S.pieza.estilo ? '<span class="tag">Elegido</span>' : ''}<div class="pie-t"><b>${esc(nomEstilo(p))}</b></div></button>`).join('');
    $('estSub').textContent = `${l.length} estilos para «${NOM_M[S.filtro]}». Todos se adaptan a tu escudo y tus colores.`;
    observaVideos();
  }
  $('rejilla').addEventListener('click', e => {
    const t = e.target.closest('.tarjeta'); if (!t) return;
    const p = S.porId.get(t.dataset.id); if (!p) return;
    document.querySelectorAll('.tarjeta.sel').forEach(x => { x.classList.remove('sel'); const g = x.querySelector('.tag'); if (g) g.remove(); });
    t.classList.add('sel'); t.insertAdjacentHTML('beforeend', '<span class="tag">Elegido</span>');
    ponPieza(p);
    reparteVideos(t);
    if (ESCRITORIO()) {
      if (S.otroEstilo) { crear(S.modo); return; }
      toast(nomEstilo(p) + ' elegido');
    } else {
      $('usar').textContent = S.otroEstilo ? `Crear con el ${nomEstilo(p)}` : `Usar el ${nomEstilo(p)}`;
      $('usar').classList.add('on');
    }
  });
  $('usar').onclick = () => { $('usar').classList.remove('on'); ir('crear'); if (S.otroEstilo) crear(S.modo); };

  const MAXV = () => ESCRITORIO() ? 4 : 2;
  const visiblesV = new Set(); let encima = null, rt;
  const io = new IntersectionObserver(es => { es.forEach(e => { if (e.isIntersecting) visiblesV.add(e.target); else { visiblesV.delete(e.target); e.target.pause(); } }); pideReparto(); }, { threshold: 0.6 });
  function observaVideos() { visiblesV.clear(); io.disconnect(); document.querySelectorAll('.tarjeta video').forEach(v => io.observe(v)); }
  function pideReparto() { clearTimeout(rt); rt = setTimeout(reparteVideos, 250); }
  function reparteVideos(forzar) {
    const activa = S.vista === 'estilos' || (ESCRITORIO() && S.izq === 'estilos');
    if (!activa) { document.querySelectorAll('.tarjeta video').forEach(v => v.pause()); return; }
    const cx = innerWidth / 2, cy = innerHeight / 2;
    const d = v => { const r = v.getBoundingClientRect(); return Math.hypot(r.x + r.width / 2 - cx, r.y + r.height / 2 - cy); };
    let l = [...visiblesV].sort((a, b) => d(a) - d(b));
    const pri = [encima, forzar && forzar.querySelector && forzar.querySelector('video'), document.querySelector('.tarjeta.sel video')].filter(v => v && visiblesV.has(v));
    l = [...new Set(pri.concat(l))];
    l.forEach((v, i) => {
      if (i < MAXV()) {
        if (!v.src) { v.addEventListener('loadeddata', () => v.classList.add('on'), { once: true }); v.preload = 'auto'; v.src = v.dataset.src; }
        v.play().catch(() => {});
      } else v.pause();
    });
  }
  $('estScroll').addEventListener('scroll', pideReparto, { passive: true });
  $('rejilla').addEventListener('mouseover', e => { const t = e.target.closest('.tarjeta'); const v = t && t.querySelector('video'); if (v && v !== encima) { encima = v; reparteVideos(); } });
  $('rejilla').addEventListener('mouseleave', () => { encima = null; pideReparto(); });
  document.addEventListener('visibilitychange', () => { if (document.hidden) document.querySelectorAll('video').forEach(v => v.pause()); else reparteVideos(); });

  // =================================================================
  // MIS VÍDEOS
  // =================================================================
  const fechaCorta = t => { const d = new Date(t), h = new Date(); const mismo = d.toDateString() === h.toDateString(); return (mismo ? 'Hoy' : d.toLocaleDateString('es-ES', { day: 'numeric', month: 'short' })) + ' · ' + d.toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' }); };
  let MIS = [];
  async function pintaMis() {
    $('maxV').textContent = Almacen.MAX_VIDEOS;
    MIS = await Almacen.videos();
    let h = '';
    if (S.creando) h += `<div class="vid fantasma"><div class="ph">${S.creando.pct}%</div><div><b>Creando…</b>${esc(nomEstilo(S.creando.p))} · ${esc(NOM_M[S.creando.p.momento])}</div></div>`;
    h += MIS.map(v => `<button type="button" class="vid ${v.formato === 'post' ? 'post' : ''}" data-v="${v.id}">${v.poster ? `<img src="${v.poster}" alt="">` : `<img alt="" style="background:#000">`}<div><b>${esc(NOM_M[v.momento] || '')}${v.datos && v.datos.rival ? ' · ' + (v.datos.gf != null && v.datos.gc != null ? esc(v.datos.gf) + '-' + esc(v.datos.gc) + ' ' : 'vs ') + esc(corto(v.datos.rival)) : ''}</b>${esc(v.nombre || '')} · ${fechaCorta(v.fecha)}</div></button>`).join('');
    $('mis').innerHTML = h || `<div class="vacio" style="grid-column:1/-1">Aún no has creado ningún vídeo.<br>Los que crees aparecerán aquí.<br><button type="button" class="btn pri" data-ir="crear" id="misCrear">Crear mi primer vídeo</button></div>`;
    if (ESCRITORIO() && $('misCrear')) $('misCrear').onclick = () => { txt.focus(); };
  }
  $('mis').addEventListener('click', e => {
    const b = e.target.closest('[data-v]'); if (!b) return;
    const it = MIS.find(x => x.id === b.dataset.v); if (!it) return;
    const url = URL.createObjectURL(it.blob);
    const h = abreHoja(`<h2 id="hojaTit">${esc(NOM_M[it.momento])}</h2><p class="sub">${esc(it.nombre)} · ${fechaCorta(it.fecha)}</p><div class="res"><video src="${url}" autoplay muted loop playsinline controls></video><div class="acc">
      <button type="button" class="btn pri" data-a="bajar">${ico('down')}Descargar</button><button type="button" class="btn" data-a="compartir">${ico('share')}Compartir</button>
      <button type="button" class="btn" data-a="usar">${ico('otra')}Usar estos datos</button><button type="button" class="btn" data-a="borrar">${ico('borra')}Borrar</button></div></div>`, { alCerrar: () => URL.revokeObjectURL(url) });
    h.onclick = async ev => {
      const a = ev.target.closest('[data-a]'); if (!a) return;
      if (a.dataset.a === 'bajar') descargar(it.blob, nombreArchivo(it), url);
      if (a.dataset.a === 'compartir') compartir(it.blob, nombreArchivo(it), url);
      if (a.dataset.a === 'usar') {
        const p = S.porId.get(it.pieza); if (p) await ponPieza(p);
        S.datos = Object.assign({}, it.datos); S.raw = Object.assign({}, it.raw || {}); aplicaClub();
        cierraHoja(); ir('crear'); ponModo('form'); toast('Datos cargados. Cambia lo que quieras.');
      }
      if (a.dataset.a === 'borrar') {
        if (a.dataset.seguro) { await Almacen.borraVideo(it.id); cierraHoja(); pintaMis(); toast('Vídeo borrado'); }
        else { a.dataset.seguro = '1'; a.innerHTML = ico('borra') + '¿Seguro? Toca otra vez'; a.style.color = 'var(--o)'; }
      }
    };
  });

  // =================================================================
  // TU CLUB
  // =================================================================
  let escTmp = undefined;
  function pintaChip() {
    const c = S.club;
    $('chipNom').textContent = c && c.nombre ? c.nombre : 'Tu club';
    const e = $('chipEsc');
    e.style.setProperty('--c1', (c && c.c1) || '#12a150');
    e.style.backgroundImage = c && c.escudo ? `url('${c.escudo}')` : '';
    e.textContent = c && c.escudo ? '' : (c && c.nombre ? Entiende.nucleo(c.nombre).charAt(0).toUpperCase() : '+');
  }
  function pintaClub() {
    const c = S.club || {};
    $('cNom').value = c.nombre || ''; $('cCorto').value = c.corto && c.corto !== corto(c.nombre) ? c.corto : ''; $('cCorto').placeholder = c.nombre ? corto(c.nombre) : 'Por ejemplo: Pradera'; $('cC1').value = c.c1 || '#12a150'; $('cC2').value = c.c2 || '#003016'; $('cC3').value = c.c3 || '#16294d';
    for (const [id, k] of [['cSiglas', 'siglas'], ['cRedes', 'redes'], ['cCampo', 'campo'], ['cMister', 'mister'], ['cPatro', 'patrocinador']]) $(id).value = c[k] || '';
    escTmp = undefined; $('cOps').classList.add('oculto');
    pintaEscClub(c.escudo);
    $('paleta').innerHTML = PALETA.map(([a, b, n]) => `<button type="button" style="--a:${a};--b:${b}" data-pal="${a},${b}" aria-label="${n}" title="${n}"></button>`).join('');
  }
  function pintaEscClub(u) {
    const v = $('cEscV'); v.style.setProperty('--c1', $('cC1').value);
    v.style.backgroundImage = u ? `url('${u}')` : ''; v.innerHTML = u ? '' : ico('subir');
    $('cEscT').textContent = u ? 'Cambiar escudo' : 'Subir escudo';
  }
  $('paleta').onclick = e => { const b = e.target.closest('[data-pal]'); if (!b) return; const [a, z] = b.dataset.pal.split(','); $('cC1').value = a; $('cC2').value = z; pintaEscClub(escTmp !== undefined ? escTmp : S.club && S.club.escudo); document.querySelectorAll('#cOps button').forEach(x => x.style.setProperty('--c1', a)); };
  $('cC1').oninput = () => { pintaEscClub(escTmp !== undefined ? escTmp : S.club && S.club.escudo); document.querySelectorAll('#cOps button').forEach(x => x.style.setProperty('--c1', $('cC1').value)); };
  $('cEsc').onchange = async e => {
    const f = e.target.files[0]; if (!f) return;
    $('cOps').style.setProperty('--c1', $('cC1').value);
    await eligeEscudo(f, $('cOps'), url => { escTmp = url; pintaEscClub(url); });
    e.target.value = '';
  };
  $('cGuarda').onclick = () => {
    const nombre = $('cNom').value.trim();
    if (!nombre) { $('cNom').closest('.campo').classList.add('mal'); $('cNom').focus(); toast('Pon el nombre de tu club'); return; }
    $('cNom').closest('.campo').classList.remove('mal');
    const viejo = S.club || {};
    const red = $('cRedes').value.trim();
    S.club = { nombre, corto: $('cCorto').value.trim() || corto(nombre), siglas: $('cSiglas').value.trim(), redes: red && !red.startsWith('@') ? '@' + red : red,
      campo: $('cCampo').value.trim(), mister: $('cMister').value.trim(), patrocinador: $('cPatro').value.trim(), c3: $('cC3').value, c1: $('cC1').value, c2: $('cC2').value, escudo: escTmp !== undefined ? escTmp : viejo.escudo || null };
    if (!Almacen.guardaClub(S.club)) { S.club.escudo = null; Almacen.guardaClub(S.club); toast('Guardado, pero el escudo no cabía en este dispositivo', 3600); }
    else toast('Guardado. Lo usaremos en todos tus vídeos.');
    for (const k of CLAVES_CLUB) if (viejo[k] && S.datos[k] === viejo[k]) delete S.datos[k];
    aplicaClub(); pintaChip(); guardaUltimo();
    if (S.cardViva) pintaFicha(S.cardViva);
    if (S.modo === 'form') { pintaCampos(); previaPronto(); }
    if (!ESCRITORIO()) ir('crear');
  };
  $('cBorra').onclick = () => {
    const h = abreHoja(`<h2 id="hojaTit">¿Borrar tus datos?</h2><p class="sub">Se borran tu club, tu escudo y tus vídeos guardados en este dispositivo. No se puede deshacer.</p><div class="pila"><button type="button" class="btn pri grande" id="bSi">Sí, borrar todo</button><button type="button" class="btn grande" id="bNo">No</button></div>`);
    h.querySelector('#bNo').onclick = cierraHoja;
    h.querySelector('#bSi').onclick = async () => {
      for (const v of await Almacen.videos()) await Almacen.borraVideo(v.id);
      Almacen.guardaClub(null); Almacen.guardaUltimo(null); S.club = null;
      cierraHoja(); location.reload();
    };
  };

  // =================================================================
  // ARRANQUE
  // =================================================================
  async function arranca() {
    try { await Motor.listo; }
    catch (e) {
      abreHoja(`<div class="err-ico">${ico('alerta')}</div><h2 id="hojaTit">No se pudo cargar el generador</h2><p class="sub">Revisa tu conexión y vuelve a abrir la página.</p><div class="pila"><button type="button" class="btn pri grande" onclick="location.reload()">Volver a cargar</button></div>`, { sinCerrar: true });
      return;
    }
    S.piezas = Motor.piezas();
    S.piezas.forEach(p => S.porId.set(p.id, p));
    S.estilos = [...new Set(S.piezas.map(p => p.estilo))];
    S.club = Almacen.club();
    const u = Almacen.ultimo();
    let p = u && S.porId.get(u.pieza);
    if (u && u.datos) { S.datos = u.datos; }
    if (!p) p = S.piezas.find(x => x.momento === 'final' && x.formato === 'story') || S.piezas[0];
    if (!p) { abreHoja(`<h2 id="hojaTit">No hay estilos</h2><p class="sub">Vuelve a cargar la página en un rato.</p>`, { sinCerrar: true }); return; }
    S.filtro = p.momento;
    await ponPieza(p);
    if (u && u.raw && u.pieza === p.id) S.raw = u.raw;
    aplicaClub();
    pintaChip();
    ponModo(u && u.modo === 'form' ? 'form' : 'chat');
    saludo();
    if (ESCRITORIO()) ir('estilos'); else ir('crear');
    // ¿la última vez se cortó a medias?
    const c = Almacen.creando();
    if (c && Date.now() - c.t < 3600e3) {
      Almacen.marcaCreando(null);
      errorHoja({ tipo: 'memoria', tit: 'La última vez se cortó a medias', txt: 'El navegador cerró la página mientras se creaba el vídeo (suele ser falta de memoria). Tus datos siguen aquí. Prueba en calidad más baja.' }, S.modo, {});
    }
    // ayuda para pruebas automáticas
    window.__grada = { S, crear, enviar, ir, ponModo, otroEstilo };
  }
  addEventListener('resize', () => { if (!S.pieza) return; const e = ESCRITORIO(); if (e && S.vista === 'crear') ir(S.izq || 'estilos'); });
  arranca();
})();
