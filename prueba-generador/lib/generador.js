/* Grada · MOTOR del generador de vídeos (todo en el navegador, sin servidor).
 *
 * Carga antes: lib/mp4-muxer.js y lib/escudo.js. Usa lib/gsap.min.js y lib/coreografia.js (los pide él).
 * Todas las rutas son relativas a la carpeta de este motor (prueba-generador/); se puede cambiar con Grada.base.
 *
 * API
 *  Grada.piezas() → Promise<manifiesto>
 *      {estilos:[{id, n:"Estilo 01", mini}], momentos:[[clave, nombre]], piezas:[{id, d (estilo), m (momento),
 *       f (formato: post|story), w, h, mini (miniatura webp), video (muestra mp4)}]}
 *  Grada.campos(id) → Promise<[{id, etiqueta, tipo:'texto'|'numero'|'fecha'|'color'|'escudo', ejemplo, grupo, max,
 *      clase:'dato'|'derivado'|'diseno', deriva?}]>
 *      Solo los campos que usa esa pieza, con su valor de ejemplo (enséñalo como placeholder, no como valor).
 *      clase 'dato': si no lo pone el usuario, no sale. 'derivado': se rehace solo con los datos del club
 *      (deriva = plantilla tipo «SOMOS {corto}»). 'diseno': palabra del diseño («¡GOL!»); se puede cambiar.
 *      Si un 'derivado' necesita un dato común que la pieza no usa directamente (club, corto, campo, mister), ese dato
 *      se añade al principio de la lista (191 piezas), para que el formulario lo pida.
 *      Campos comunes con nombre fijo: club, corto, siglas, redes (@…), campo, campo_corto, mister, patrocinador,
 *      escudo, colores.vivo / colores.oscuro / colores.caja. Si das club y no corto, corto = club sin siglas.
 *      enCasa no es un campo de la lista: se pasa siempre en datos (true por defecto).
 *  Grada.escudo(file|url) → Promise<{opciones:{auto,invertido,claro,negativo,silueta}, recomendada}>
 *      Pasa un escudo (a color, con fondo o captura de Instagram) a una tinta. Cada opción es un dataURL PNG que se
 *      puede usar como valor de un campo 'escudo'.
 *  Grada.montar(iframe, id, datos, {alProgreso, alMontar(w), antesDeAnimar(w), conEjemplo}) → Promise<window>   Monta la pieza con esos datos y la deja lista
 *      para animar (window.__grada = {tl, dur, eventos}). Para verla: (await Grada.montar(...)).__grada.tl.play(0)
 *  Grada.crearVideo({pieza, datos, iframe?, movil?, conEjemplo?, alProgreso:(fase, fraccion, texto)=>{}})
 *      → Promise<{blob, url, segundos, mb, ancho, alto, audio, codec, msFoto}>
 *      Fases (en este orden): 'preparando', 'letras', 'imagenes', 'fotos' (fraccion = foto/N, texto "x/N"),
 *      'sonido', 'guardando', 'listo'.
 *  Grada.movil  → true si se hará a 720 de ancho (iPhone/Android o ?movil=1).
 *  datos = {idCampo: valor, enCasa: true|false}. Lo que falte NO sale del club de ejemplo (ver valores()): los
 *      textos «dato» quedan vacíos (y se limpian separadores y filas vacías), los «derivado» se rehacen con club/corto
 *      del usuario, las palabras del diseño se quedan y los escudos que falten no se pintan. Para dejar vacía una fila
 *      de una lista (goleador, jugador): pon '' en sus campos. enCasa:false = jugamos fuera (el rival va primero).
 *      Opción {conEjemplo:true} en montar/crearVideo: lo que falte sale del ejemplo (para enseñar la pieza tal cual).
 *
 *  FOTO (13/12/2026). Si la pieza tiene fotos de persona, Grada.campos añade al final {id:'foto', tipo:'foto',
 *      clase:'dato', ejemplo (url), fotoTipo:'jugador'|'equipo', n (huecos)}. En datos:
 *      foto: dataURL/url de la foto del usuario · fotoModo: 'recorte'|'cuadro'|'ninguna' · fotoTipo: 'jugador'|'equipo'
 *      fotoRecorte: PNG ya recortado (si no, el motor recorta solo) · escudo: si no hay foto y queda hueco grande,
 *      el escudo del club va en su sitio. Sin foto: con conEjemplo sale la del ejemplo; si no, «Sin foto» (se
 *      esconden la foto, sus marcos y sombras). w.__fotos / crearVideo().fotos = {modo, huecos, principal, aviso?}.
 *      Plantillas SIN hueco de foto: si datos.foto/fotoRecorte llega, la foto se añade en un sitio libre del diseño
 *      (por detrás del contenido, cara sin nada encima en el final de la animación; recortada pegada abajo). Si no hay
 *      sitio, no se pone (w.__fotos = {modo:'ninguna', extra:true, sinHueco:true}). Lista en fotos_extra.json.
 *  Grada.minisFoto() → {extra:[ids que admiten foto añadida], sinHueco:[ids], minis:{id:{sf|cf: miniatura}}}
 *  Grada.foto() → Promise<GradaFoto> (lib/fotos.js, se carga solo al usarla: recortar, cuadro, comprimir).
 *  Grada.esPersona(nombre) / Grada.fotosDe(pieza): qué imágenes de la pieza son fotos de persona.
 */
(function () {
  'use strict';
  const G = {};
  const raizScript = document.currentScript ? new URL('..', document.currentScript.src).href : new URL('.', location.href).href;
  G.base = raizScript;
  const FPS = 30;
  G.movil = /movil/.test(location.search) || /iPhone|iPad|iPod|Android/i.test(navigator.userAgent) || (navigator.maxTouchPoints > 1 && /Macintosh/.test(navigator.userAgent));
  const U = (p) => new URL(p, G.base).href;
  // GitHub Pages a veces contesta 503 un momento si hay mucha gente: se reintenta con espera
  const traer = async (u, n = 4) => { let e; for (let i = 0; i < n; i++) { try { const r = await fetch(u); if (r.ok) return r; e = new Error(u + ' (' + r.status + ')'); } catch (x) { e = x; } await new Promise((ok) => setTimeout(ok, 400 * (i + 1) * (i + 1))); } throw e; };
  const json = async (p) => { const r = await traer(U(p)); if (!r.ok) throw new Error('No se pudo cargar ' + p + ' (' + r.status + ')'); return r.json(); };
  const texto = async (p) => { const r = await traer(U(p)); if (!r.ok) throw new Error('No se pudo cargar ' + p); return r.text(); };

  // ── manifiesto y piezas ──
  let MANI = null; const PZ = {};
  G.piezas = async () => (MANI = MANI || await json('piezas.json'));
  // miniaturas «con foto» / «sin foto» y plantillas que admiten foto añadida (lo hace _build/minis_foto.mjs)
  let MF = null;
  G.minisFoto = async () => (MF = MF || await json('fotos_extra.json').catch(() => ({ extra: [], sinHueco: [], minis: {} })));
  G.pieza = async (id) => (PZ[id] = PZ[id] || await json('p/' + id + '.json'));
  // si un campo «derivado» sale de un dato común (p. ej. «{club}») que la pieza no pide, ese dato se añade a la lista:
  // así el formulario lo pregunta y la fila no se queda vacía
  const ETQ = { club: 'Nombre del club', corto: 'Nombre corto', siglas: 'Siglas', redes: 'Redes (@…)', campo: 'Campo', campo_corto: 'Campo (corto)', mister: 'Entrenador' };
  G.campos = async (id) => {
    const pz = await G.pieza(id), cs = pz.campos.map((c) => Object.assign({}, c)), hay = new Set(cs.map((c) => c.id));
    for (const c of pz.campos) for (const m of String(c.deriva || '').matchAll(/\{([\w.]+)\}/g)) {
      const k = m[1]; if (hay.has(k)) continue; hay.add(k);
      cs.unshift({ id: k, etiqueta: ETQ[k] || k, tipo: 'texto', clase: 'dato', ejemplo: (pz.ejemplo && pz.ejemplo[k]) || (c.deriva === '{' + k + '}' ? c.ejemplo : ''), grupo: c.grupo });
    }
    // colores del diseño que siguen al club (SIGUE): si la pieza no pedía ese color del club, se pide
    for (const h of pz.huecos) {
      const k = h.t === 'c' && SIGUE[h.f]; if (!k || hay.has(k)) continue;
      hay.add(k); cs.push({ id: k, etiqueta: k === 'colores.vivo' ? 'Color principal' : k === 'colores.caja' ? 'Segundo color' : 'Color oscuro', tipo: 'color', clase: 'diseno', grupo: 'Tu club', ejemplo: pz.ejemplo[h.f] });
    }
    // foto de persona (jugador o equipo): un campo más, al final
    const fs = G.fotosDe(pz);
    if (fs.length) cs.push({ id: 'foto', etiqueta: 'Foto', tipo: 'foto', clase: 'dato', grupo: 'Foto', ejemplo: U('r/' + fs[0].nombre), fotoTipo: fs[0].grupo ? 'equipo' : 'jugador', n: fs.length });
    // sin hueco de foto: si el diseño tiene sitio libre (lista de fotos_extra.json), la foto se añade en ese sitio
    else if ((await G.minisFoto()).extra.includes(pz.id || id)) cs.push({ id: 'foto', etiqueta: 'Foto', tipo: 'foto', clase: 'dato', grupo: 'Foto', ejemplo: U('r/fotos_cut_ia_fin_grito.png.webp'), fotoTipo: 'jugador', n: 1, extra: true });
    return cs;
  };
  // fotos de personas que lleva la plantilla (recortes cut_/kits_, fotos ia_/comp_ con fondo, y sus versiones en papel,
  // ilustradas o en color selectivo). Los fondos de estadio, grada, pabellón, papel o corcho NO cuentan (son diseño).
  const PERSONA = /^fotos_(?:cut_|kits_[a-z0-9]+_cut_|ia_|comp_|tex_cut_|tex_m_tiro|tex_[a-z0-9_]+_papel_\d)/;
  const GRUPO = /grupo|quinteto|trio|_dos[._]|duelo|banquillo/;
  G.esPersona = (nombre) => PERSONA.test(nombre || '');
  G.fotosDe = (pz) => {
    const n = new Map();
    for (const h of [pz.html, pz.fuera && pz.fuera.html]) for (const m of String(h || '').matchAll(/r\/(fotos_[^"')\s&]+)/g)) if (PERSONA.test(m[1])) n.set(m[1], (n.get(m[1]) || 0) + 1);
    return [...n].sort((a, b) => b[1] - a[1]).map(([nombre, veces]) => ({ nombre, veces, grupo: GRUPO.test(nombre) }));
  };

  // ── escudos a una tinta ──
  G.escudo = async (f) => {
    const url = typeof f === 'string' ? f : URL.createObjectURL(f);
    try { return await GradaEscudo.convertir(url); } finally { if (typeof f !== 'string') URL.revokeObjectURL(url); }
  };

  // ── rellenar huecos (lo mismo que _build/huecos.py) ──
  const caso = (s, c) => c === 'U' ? s.toLocaleUpperCase('es') : c === 'L' ? s.toLocaleLowerCase('es') : c === 'T' ? s.slice(0, 1).toLocaleUpperCase('es') + s.slice(1).toLocaleLowerCase('es') : s;
  const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  function lineas(pal, n) {
    if (n <= 1 || pal.length < 2) return [pal.join(' ')];
    if (n === 2) {
      let mejor = 1, dif = Infinity;
      for (let i = 1; i < pal.length; i++) { const d = Math.abs(pal.slice(0, i).join(' ').length - pal.slice(i).join(' ').length); if (d < dif) { dif = d; mejor = i; } }
      return [pal.slice(0, mejor).join(' '), pal.slice(mejor).join(' ')];
    }
    const total = pal.join(' ').length, out = []; let cur = [];
    for (const w of pal) { cur.push(w); if (out.length < n - 1 && cur.join(' ').length >= total / n) { out.push(cur.join(' ')); cur = []; } }
    if (cur.length) out.push(cur.join(' '));
    return out;
  }
  function elige(pal, a, b, n) {
    const m = pal.length;
    if (a === 0 && b === n - 1) return pal;
    if (b === n - 1) return pal.slice(Math.max(m > 1 ? 1 : 0, m - (b - a + 1)));
    if (a === 0) return pal.slice(0, Math.max(1, Math.min(b + 1, m > 1 ? m - 1 : 1)));
    const r = pal.slice(a, b + 1); return r.length ? r : pal.slice(-1);
  }
  function textoHueco(h, valor) {
    valor = String(valor).trim();
    let pal = valor.split(/\s+/); if (!pal[0]) pal = [''];
    const pre = h.p.filter((x) => x[0] < 0), pals = h.p.filter((x) => x[0] >= 0);
    let out = '';
    pre.forEach((x, i) => { out += (i ? x[2] : '') + esc(caso(valor.slice(0, 1), x[1])); });
    if (!pals.length) return out;
    const idx = pals.map((x) => x[0]);
    const sel = elige(pal, Math.min(...idx), Math.max(...idx), h.n).map((w) => esc(caso(w, pals[0][1])));
    const seps = pals.slice(1).map((x) => x[2]);
    const br = seps.filter((s) => /<br/i.test(s));
    let cuerpo;
    if (br.length) {
      const partes = lineas(sel, br.length + 1);
      cuerpo = partes[0]; br.forEach((s, i) => { cuerpo += s + (partes[i + 1] || ''); });
    } else if (sel.length === pals.length) cuerpo = sel[0] + seps.map((s, i) => s + sel[i + 1]).join('');
    else cuerpo = sel.join(seps[0] || ' ');
    return out + (pre.length ? pals[0][2] : '') + cuerpo;
  }
  const DIAS = ['LUNES', 'MARTES', 'MIÉRCOLES', 'JUEVES', 'VIERNES', 'SÁBADO', 'DOMINGO'];
  const MESES = ['ENERO', 'FEBRERO', 'MARZO', 'ABRIL', 'MAYO', 'JUNIO', 'JULIO', 'AGOSTO', 'SEPTIEMBRE', 'OCTUBRE', 'NOVIEMBRE', 'DICIEMBRE'];
  const DIAS_EN = ['MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY', 'SUNDAY'];
  const MESES_EN = ['JANUARY', 'FEBRUARY', 'MARCH', 'APRIL', 'MAY', 'JUNE', 'JULY', 'AUGUST', 'SEPTEMBER', 'OCTOBER', 'NOVEMBER', 'DECEMBER'];
  const LISTAS = { dl: DIAS, d3: ['LUN', 'MAR', 'MIÉ', 'JUE', 'VIE', 'SÁB', 'DOM'], d3s: ['LUN', 'MAR', 'MIE', 'JUE', 'VIE', 'SAB', 'DOM'], de: DIAS_EN, de3: DIAS_EN.map((d) => d.slice(0, 3)), ml: MESES, m3: MESES.map((m) => m.slice(0, 3)), me: MESES_EN, me3: MESES_EN.map((m) => m.slice(0, 3)) };
  const p2 = (n) => String(n).padStart(2, '0');
  function compFecha(d, k) {
    const wd = (d.getUTCDay() + 6) % 7;
    switch (k) {
      case 'd': return String(d.getUTCDate()); case 'dd': return p2(d.getUTCDate());
      case 'm': return String(d.getUTCMonth() + 1); case 'mm': return p2(d.getUTCMonth() + 1);
      case 'yyyy': return String(d.getUTCFullYear()); case 'yy': return p2(d.getUTCFullYear() % 100);
      case 'dl': case 'd3': case 'd3s': case 'de': case 'de3': return LISTAS[k][wd];
      default: return LISTAS[k][d.getUTCMonth()];
    }
  }
  function fmtNum(v, m) {
    if (v == null || String(v).trim() === '') return '';
    const x = Number(String(v).replace(',', '.'));
    if (!isFinite(x)) return esc(String(v));
    if (m === 'z2') return p2(Math.round(x));
    // diferencia de goles: con signo (s «-», S «−», D «–»)
    if (m === 's' || m === 'S' || m === 'D') { const n = Math.round(x); return n > 0 ? '+' + n : n < 0 ? ({ s: '-', S: '\u2212', D: '\u2013' })[m] + (-n) : '0'; }
    if (m === 'f1') return x.toFixed(1);
    if (m === 'f1c') return x.toFixed(1).replace('.', ',');
    return String(Number.isInteger(x) ? x : x);
  }
  // Valor de cada campo: el que da el usuario; si no lo da →
  //  · campos «derivado» (p. ej. lema «SOMOS {corto}», marca de agua): se rehacen con los datos del usuario
  //  · campos «diseno» (palabras del diseño: «¡GOL!», «Notas de la»): la del diseño
  //  · colores: los del ejemplo · escudos: ninguno (transparente) · todo lo demás («dato»): vacío
  //  Con {conEjemplo:true} lo que falte sale del club de ejemplo (para enseñar la pieza tal cual).
  const VACIO = '\u2063';   
  const LLENO = '\u2064';   // marca de hueco con valor (solo en texto visible): se quita al montar
  const CTX = '\u2062';     // va detrás de LLENO si el valor es solo contexto (rival, club): no «salva» una tarjeta sin datos
  const ES_CTX = /(^|\.)(rival|rival_corto|club|corto|siglas)$/;
   // marca de hueco vacío: se limpia al montar (separadores sueltos, filas vacías)
  const TRANSPARENTE = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=';
  const dado = (datos, f) => datos && datos[f] != null && datos[f] !== undefined;
  function valores(pz, datos, conEjemplo) {
    const C = new Map(pz.campos.map((c) => [c.id, c]));
    const club = dado(datos, 'club') ? String(datos.club).trim() : null, corto = dado(datos, 'corto') ? String(datos.corto).trim() : null;
    const pal = (club || '').split(/\s+/);
    const base = {
      club: club != null ? club : (corto != null ? corto : null),
      corto: corto != null ? corto : (club != null ? (pal.length > 1 && pal[0].length <= 4 ? pal.slice(1).join(' ') : club) : null),
      siglas: dado(datos, 'siglas') ? datos.siglas : (club != null ? (pal.length > 1 && pal[0].length <= 4 ? pal[0] : '') : null),
    };
    for (const k of ['campo', 'mister', 'patrocinador']) base[k] = dado(datos, k) ? datos[k] : null;
    base.campo_corto = dado(datos, 'campo_corto') ? datos.campo_corto : base.campo;
    { const cw = String(base.campo_corto || '').split(/\s+/).filter(Boolean);
      base['campo_corto.0'] = dado(datos, 'campo_corto.0') ? datos['campo_corto.0'] : (cw.length ? cw.slice(0, Math.max(1, cw.length - 1)).join(' ') : null);
      base['campo_corto.1'] = dado(datos, 'campo_corto.1') ? datos['campo_corto.1'] : (cw.length > 1 ? cw[cw.length - 1] : (cw.length ? '' : null)); }
    return (f) => {
      if (dado(datos, f)) return datos[f];
      // oscuro / caja que el usuario no da: si en el ejemplo eran del mismo tono que el vivo, siguen a su vivo
      if (/^colores\.(oscuro|caja)$/.test(f) && dado(datos, 'colores.vivo') && /^#[0-9a-f]{6}$/i.test(pz.ejemplo['colores.vivo'] || '')) {
        const a = hsl(pz.ejemplo['colores.vivo']), b = hsl(pz.ejemplo[f]), dh = ((b[0] - a[0]) % 360 + 540) % 360 - 180;
        if (a[1] > 0.2 && b[1] > 0.2 && Math.abs(dh) <= 25) return tono({ k: [dh, b[1] / a[1], b[2] - a[2]], m: 'hex' }, datos['colores.vivo'], null);
      }
      if (conEjemplo) return pz.ejemplo[f];
      if (f in base && base[f] != null) return base[f];
      const c = C.get(f) || {};
      if (c.tipo === 'color' || c.clase === 'diseno') return pz.ejemplo[f];
      if (c.tipo === 'escudo') return TRANSPARENTE;
      if (c.clase === 'derivado') {
        let falta = false;
        const v = c.deriva.replace(/\{(\w+)\}/g, (_, k) => { const x = dado(datos, k) ? datos[k] : base[k]; if (x == null || x === '') { falta = true; return ''; } return x; });
        const limpio = v.replace(/\s+/g, ' ').replace(/([·•|,/–—-])(\s*[·•|,/–—-])+/g, '$1').replace(/^[\s·•|,/–—-]+|[\s·•|,/–—-]+$/g, '').trim();
        return /[\p{L}\p{N}]/u.test(limpio) ? limpio : '';
      }
      return '';
    };
  }
  function hsl(v) {
    const n = parseInt(String(v).slice(1), 16), r = (n >> 16) / 255, g = ((n >> 8) & 255) / 255, b = (n & 255) / 255;
    const mx = Math.max(r, g, b), mn = Math.min(r, g, b); let H = 0, S = 0; const L = (mx + mn) / 2;
    if (mx !== mn) { const dd = mx - mn; S = L > 0.5 ? dd / (2 - mx - mn) : dd / (mx + mn); H = mx === r ? (g - b) / dd + (g < b ? 6 : 0) : mx === g ? (b - r) / dd + 2 : (r - g) / dd + 4; H *= 60; }
    return [H, S, L];
  }
  // tono derivado del color del club (h.k = [giro de tono, factor de saturación, cambio de luz] respecto al ejemplo)
  function tono(h, v, ej) {
    if (!v || (ej && v.toLowerCase() === String(ej).toLowerCase())) return h.x;
    const n = parseInt(v.slice(1), 16), r = (n >> 16) / 255, g = ((n >> 8) & 255) / 255, b = (n & 255) / 255;
    const mx = Math.max(r, g, b), mn = Math.min(r, g, b); let H = 0, S = 0; const L = (mx + mn) / 2;
    if (mx !== mn) { const dd = mx - mn; S = L > 0.5 ? dd / (2 - mx - mn) : dd / (mx + mn); H = mx === r ? (g - b) / dd + (g < b ? 6 : 0) : mx === g ? (b - r) / dd + 2 : (r - g) / dd + 4; H *= 60; }
    const cl = (x) => Math.min(1, Math.max(0, x));
    const H2 = ((H + h.k[0]) % 360 + 360) % 360, S2 = cl(S * h.k[1]), L2 = cl(L + h.k[2]);
    const q = L2 < 0.5 ? L2 * (1 + S2) : L2 + S2 - L2 * S2, p = 2 * L2 - q;
    const c = (t) => { t = (t % 1 + 1) % 1; return t < 1 / 6 ? p + (q - p) * 6 * t : t < 1 / 2 ? q : t < 2 / 3 ? p + (q - p) * (2 / 3 - t) * 6 : p; };
    const rgb = [c(H2 / 360 + 1 / 3), c(H2 / 360), c(H2 / 360 - 1 / 3)].map((x) => Math.round(x * 255));
    return h.m === 'rgb' ? rgb.join(', ') : '#' + rgb.map((x) => x.toString(16).padStart(2, '0')).join('');
  }

  // ── COLOR DEL CLUB EN OKLCH (13/12/2026) ──
  // Cada color del diseño conserva su LUZ (L) y su intensidad relativa (C) y solo toma el TONO (H) del club.
  // El naranja vivo sobre fondo oscuro pasa a un azul igual de vivo (no al azul marino tal cual); los fondos oscuros
  // siguen oscuros y los brillos suaves. Blancos, negros y grises del diseño no cambian. Con los colores del ejemplo
  // sale exactamente el original. Campos del club: colores.vivo (principal), colores.oscuro, colores.caja (segundo).
  const CLUB_F = /^colores\.(vivo|oscuro|caja)$/;
  // colores propios de un diseño que en realidad son el color del club del ejemplo (el verde claro de «Grada», el morado
  // de fondo de «Victoria»…): si el usuario no los da, siguen a ese color del club con la misma regla
  const SIGUE = { 'descanso_azul.claro': 'colores.vivo', 'jugador_jornada.panel': 'colores.vivo', 'temporada.color_casa': 'colores.vivo',
    color_medio: 'colores.oscuro', 'colores.seda1': 'colores.oscuro', 'colores.seda2': 'colores.oscuro', 'sets_montana.fondo': 'colores.oscuro', 'pitido_final.panel': 'colores.oscuro',
    // 15/12/2026 (plantillas pastel con el club de prueba salían rosa chicle): el rosa de «Pastel», «Bienvenida», «Campeones»,
    // «Triunfo», «Rasgado», «Líquido» y «Podio» es el principal del ejemplo; el amarillo pálido de «Líquido»/«Podio», el 2.º
    'colores.az': 'colores.vivo', 'temporada_rota.oscuro': 'colores.vivo', 'colores.acento': 'colores.vivo', 'colores.forma2': 'colores.vivo',
    'colores.forma': 'colores.caja' };
  // diseños pastel: el color del club va con más intensidad (un rojo pastel se lee como rosa, no como el rojo del club)
  const PASTEL = /^(az_descanso|az_bienvenido|az_campeones|az_victoria|formas_liquidas|temporada_rota|clasif_podio)$/;
  // diseños cuyo color «vivo» es el FONDO grande (Grada, Póster, Collage, Papel, Cromo): con dos colores vivos y el «Oscuro»
  // blanco, el 2.º color (amarillo) no pasa a ese fondo; el principal manda y el 2.º va en los acentos (segundoColor)
  const SIN_ACENTO = /^(descanso_azul|mes_story|valoraciones|jugador_partido|fichaje_cromo)$/;
  const campoClub = (f, datos) => CLUB_F.test(f) ? f : (SIGUE[f] && !dado(datos, f) ? SIGUE[f] : null);
  // caja del rival sin dato (15/12/2026, Adri, «Neón» y «Diagonal» del club de prueba): ni el verde del ejemplo ni un amarillo
  // oliva. Va el 2.º color vivo del club TAL CUAL (su luz real); si el club no tiene 2.º color vivo, un gris oscuro
  // neutro (el del monograma). Si el escudo o el texto blanco de dentro no se lee, segundoColor() lo pone oscuro.
  const RIVAL_F = /^(final|cambio_sub|cambios3)\.color_rival$/;
  const RIVAL_GRIS = '#5b5a62';
  const colorRival = (CC) => { const s = segundoVivo(CC); return s ? CC.U.caja.toLowerCase() : RIVAL_GRIS; };
  const ACROMA = 0.03;   // por debajo, el color es blanco / negro / gris
  const aRGB = (s) => { s = String(s).trim(); if (s[0] !== '#') return s.split(',').map(Number); if (s.length === 4) s = '#' + s[1] + s[1] + s[2] + s[2] + s[3] + s[3]; const n = parseInt(s.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255]; };
  const lin = (c) => (c /= 255) <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
  const gam = (c) => c <= 0.0031308 ? 12.92 * c : 1.055 * Math.pow(c, 1 / 2.4) - 0.055;
  function okDe(s) {
    const [r, g, b] = aRGB(s).map(lin);
    const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b), m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b), q = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
    const A = 1.9779984951 * l - 2.4285922050 * m + 0.4505937099 * q, B = 0.0259040371 * l + 0.7827717662 * m - 0.8086757660 * q;
    return [0.2104542553 * l + 0.7936177850 * m - 0.0040720468 * q, Math.hypot(A, B), (Math.atan2(B, A) * 180 / Math.PI + 360) % 360];
  }
  function okA(L, C, H) {
    const A = C * Math.cos(H * Math.PI / 180), B = C * Math.sin(H * Math.PI / 180);
    const l = Math.pow(L + 0.3963377774 * A + 0.2158037573 * B, 3), m = Math.pow(L - 0.1055613458 * A - 0.0638541728 * B, 3), q = Math.pow(L - 0.0894841775 * A - 1.2914855480 * B, 3);
    return [4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * q, -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * q, -0.0041960863 * l - 0.7034186147 * m + 1.7076147010 * q];
  }
  const cabe = (v) => v.every((x) => x >= -1e-4 && x <= 1 + 1e-4);
  // la C más alta que cabe en sRGB con esa luz y ese tono
  function maxC(L, H) { let a = 0, b = 0.4; for (let i = 0; i < 16; i++) { const c = (a + b) / 2; if (cabe(okA(L, c, H))) a = c; else b = c; } return a; }
  const difH = (a, b) => ((a - b) % 360 + 540) % 360 - 180;
  // escribe el color con el mismo formato que el original (hex o «r, g, b»)
  function okTexto(L, C, H, comoE) {
    const rgb = okA(Math.min(1, Math.max(0, L)), C, H).map((x) => Math.round(Math.min(1, Math.max(0, gam(Math.min(1, Math.max(0, x))))) * 255));
    if (String(comoE).trim()[0] !== '#') return rgb.join(/,\s/.test(comoE) ? ', ' : ',');
    return '#' + rgb.map((x) => x.toString(16).padStart(2, '0')).join('');
  }
  // colores del club que pide el usuario (lo que no da, sale del ejemplo) y si alguno cambia
  function coloresClub(pz, datos) {
    const U = {}, EJ = {}, dio = {}; let cambia = false;
    for (const k of ['vivo', 'oscuro', 'caja']) {
      const f = 'colores.' + k, ej = pz.ejemplo && pz.ejemplo[f], v = datos && datos[f];
      EJ[k] = /^#[0-9a-f]{6}$/i.test(ej || '') ? ej : null;
      dio[k] = /^#[0-9a-f]{6}$/i.test(v || '') && (!EJ[k] || v.toLowerCase() !== EJ[k].toLowerCase());
      U[k] = dio[k] ? v : EJ[k];
      if (dio[k]) cambia = true;
    }
    // Papeles (15/12/2026, caso real de Adri: rojo + amarillo + «Oscuro» blanco en «Foco» salía granate y sin amarillo).
    // Si el «Oscuro» del club no vale para el fondo oscuro del diseño (es claro) y el club tiene DOS colores vivos, el más
    // oscuro de los dos hace de fondo con SU luz (rojo de verdad, no granate) y el otro va en los acentos (el amarillo).
    // En los diseños cuyo principal del ejemplo es blanco (Foco, Dorado…) el principal del club no tenía dónde verse:
    // su blanco se queda (la franja, las tarjetas); con fondo oscuro que no vale, el vivo hace de fondo, y si no, el
    // principal va en los tonos claros del fondo (degradado).
    const okv = (x) => x ? okDe(x) : null, viva = (o) => !!o && o[1] >= 0.06 && o[1] / Math.max(1e-6, maxC(o[0], o[2])) > 0.4;
    const uV = okv(U.vivo), uC = dio.caja ? okv(U.caja) : null, uO = okv(U.oscuro), eO = okv(EJ.oscuro), eV = okv(EJ.vivo);
    // (solo en diseños de fondo oscuro, pz.luz = luz media del fondo del ejemplo: en los claros el «oscuro» es tinta de letra)
    const oscNoVa = !!(dio.oscuro && eO && uO && eO[1] >= ACROMA && eO[0] < 0.5 && uO[0] - eO[0] >= 0.25 && !(typeof pz.luz === 'number' && pz.luz > 0.35));
    const blancoVivo = !!(eV && eV[1] < ACROMA && eV[0] > 0.9);
    let fondo = null, acento = null;
    const vivos = [uV, uC].filter(viva);
    if (oscNoVa && (vivos.length === 2 || blancoVivo)) {
      const ord = vivos.slice().sort((a, b) => a[0] - b[0]);
      if (ord.length && ord[0][0] <= 0.72) { fondo = ord[0]; acento = SIN_ACENTO.test(pz.d || '') ? null : ord[1] || null; }
    }
    if (blancoVivo && !acento && !fondo && viva(uV)) acento = uV;
    return { U, EJ, dio, cambia, fondo, acento, blancoVivo, pastel: PASTEL.test(pz.d || '') };
  }
  // 2.º color vivo del club (el «Segundo» de V2, colores.caja) si es de otro TONO que el principal (≥ 35°) y los dos son
  // vivos: rojo + amarillo, azul + rojo… Con blanco, negro o gris de segundo, o un principal sin color (negro + amarillo:
  // ahí el amarillo ya hace de principal), null. Devuelve el color en OKLCH.
  function segundoVivo(CC) {
    if (!CC.cambia || !CC.dio.caja) return null;
    const viva = (o) => !!o && o[1] >= 0.06 && o[1] / Math.max(1e-6, maxC(o[0], o[2])) > 0.4;
    const s = okDe(CC.U.caja), p = CC.U.vivo ? okDe(CC.U.vivo) : null;
    return viva(s) && viva(p) && Math.abs(difH(s[2], p[2])) >= 35 ? s : null;
  }
  // giro de tono permitido: ±15°, y los rojos no giran hacia el magenta ni los amarillos hacia el verde (más de 5°)
  const giroTono = (h, g) => { g = Math.max(-15, Math.min(15, g)); if (h >= 10 && h <= 45) g = Math.max(g, -5); if (h >= 80 && h <= 115) g = Math.min(g, 5); return g; };
  // luz mínima para que un tono se reconozca (OKLCH): por debajo el rojo es granate, el amarillo oliva, el naranja marrón
  const luzTono = (H) => H < 20 ? 0.55 : H < 45 ? 0.5 : H < 70 ? 0.62 : H < 115 ? 0.8 : H < 170 ? 0.5 : H < 230 ? 0.6 : H < 330 ? 0.4 : 0.55;
  // E: color del diseño (hueco o tono derivado, tal como está en el original); f: campo del club del que depende
  // (CC.mapa guarda color nuevo → color del ejemplo: así contrasteClub sabe cuánto contraste tenía cada texto)
  const claveRGB = (s) => aRGB(s).map((x) => Math.round(x)).join(',');
  function colorClub(E, f, CC) {
    const o = colorClub0(E, f, CC);
    // si dos colores del ejemplo acaban en el mismo color nuevo, no se sabe cuál era: '?' (se exige el mínimo de WCAG)
    if (CC.mapa && o !== E) { const k = claveRGB(o), v = claveRGB(E); CC.mapa.set(k, CC.mapa.has(k) && CC.mapa.get(k) !== v ? '?' : v); }
    return o;
  }
  function colorClub0(E, f, CC) {
    if (!CC.cambia) return E;
    const k = f.slice(8), e = okDe(E);
    const ok = (x) => x ? okDe(x) : null, vivoC = (x) => x && x[1] >= ACROMA;
    const ejF = ok(CC.EJ[k]) || e, ejV = ok(CC.EJ.vivo), uF = ok(CC.U[k]), uV = ok(CC.U.vivo);
    if (e[1] < ACROMA) return E;                                   // blanco, negro o gris del diseño: se queda
    // tonos más claros del fondo oscuro (el brillo del degradado, la luz del centro) en diseños de acento blanco (Foco):
    // ahí el principal del diseño es blanco y el otro color vivo del club no tendría dónde verse; llevan ese color
    // con su luz (el amarillo junto al rojo, como una senyera); en los diseños de principal blanco, el principal
    // (solo si los dos tonos casan en un degradado: rojo→amarillo sí; azul→amarillo pasaría por gris y no)
    const base = CC.fondo || uF;
    if (k === 'oscuro' && CC.acento && CC.blancoVivo && e[0] > ejF[0] + 0.08 && !(base && base[1] >= 0.06 && Math.abs(difH(CC.acento[2], base[2])) > 90)) {
      const a = CC.acento, L = Math.max(a[0], luzTono(a[2]));
      return okTexto(L, Math.min(a[1], maxC(L, a[2])), a[2], E);
    }
    // fondo oscuro con un «Oscuro» del club que no vale: el color vivo más oscuro del club con su luz (y lo que sale de él,
    // como la rejilla o el degradado, se mueve la misma luz)
    if (k === 'oscuro' && CC.fondo) {
      // hasta 0,55 de luz: el color se reconoce y la letra blanca del diseño se sigue leyendo encima
      const u = CC.fondo, Lt = Math.min(0.55, Math.max(0.42, u[0]));
      const H = (u[2] + (vivoC(ejF) ? giroTono(u[2], difH(e[2], ejF[2])) : 0) + 360) % 360;
      let L = Math.min(0.92, Math.max(0.05, e[0] + Lt - ejF[0]));
      if (H >= 10 && H <= 45 && L > 0.62) L = 0.62 + (L - 0.62) * 0.3;   // los rojos aclarados se van a rosa
      const rel = Math.min(1, u[1] / Math.max(1e-6, maxC(u[0], u[2])));
      return okTexto(L, rel * maxC(L, H), H, E);
    }
    // diseño de un solo tono: este color iba con el tono del principal
    const mono = k !== 'vivo' && vivoC(ejF) && vivoC(ejV) && Math.abs(difH(ejF[2], ejV[2])) <= 30;
    let fuente = null;   // [color del usuario en OKLCH, color del ejemplo con el que se compara el tono]
    // toma el tono del principal del club; el giro de tono se mide contra el color base de ESTE campo en el ejemplo
    // (la rejilla celeste derivada del marino sigue siendo «el marino aclarado», ahora en el tono del club)
    const sigueVivo = () => { if (vivoC(uV)) return [uV, ejF]; for (const o of ['caja', 'oscuro']) { const u = ok(CC.dio[o] && CC.U[o]); if (vivoC(u)) return [u, ejF]; } return null; };
    if (k === 'vivo') {
      // pastel con dos colores (rosa + amarillo pálido del ejemplo): lo que era del tono del «vivo» del ejemplo (el amarillo
      // pálido) va con el 2.º color del club; el rosa (colores.az…), con el principal
      const s2 = CC.pastel && CC.EJ.vivo && Math.abs(difH(e[2], ejF[2])) <= 30 ? segundoVivo(CC) : null;
      if (s2) fuente = [s2, ejF];
      else if (CC.acento && CC.fondo) {
        // el otro color vivo va en los acentos; sus tonos oscuros, si ese color no aguanta oscurecerse (un amarillo
        // oscuro es oliva), salen del color de fondo
        fuente = e[0] < ejF[0] - 0.06 && e[0] < luzTono(CC.acento[2]) - 0.1 ? [CC.fondo, ejF] : [CC.acento, ejF];
      }
      else if (vivoC(uF)) fuente = [uF, ejF];
      else for (const o of ['caja', 'oscuro']) { const u = ok(CC.dio[o] && CC.U[o]); if (vivoC(u)) { fuente = [u, ejF]; break; } }   // club blanco/negro + otro color
    } else if (!CC.dio[k]) {
      if (!mono || !CC.dio.vivo) return E;                         // el usuario no lo da y no depende del principal
      fuente = sigueVivo();
    } else {
      // ¿el color del club encaja con el papel de este color en el diseño? (un negro o un marino para un fondo oscuro)
      const encaja = Math.abs(uF[0] - ejF[0]) < 0.25;
      if (vivoC(uF)) fuente = mono && !encaja ? (sigueVivo() || [uF, ejF]) : [uF, ejF];
      else fuente = encaja ? null : sigueVivo();                   // blanco donde el diseño pone un oscuro: tono del principal
    }
    // un 2.º color claro (amarillo) donde el diseño pone un tono OSCURO sale oliva: esos tonos oscuros, del principal
    // (15/12/2026, «Cromo» y el «FINAL» de «Diagonal» del club de prueba salían verde oliva)
    if (k === 'caja' && fuente && fuente[0] !== uV && fuente[0][1] >= 0.06 && fuente[0][2] >= 70 && fuente[0][2] <= 115 && e[0] < luzTono(fuente[0][2]) - 0.2) {
      const p = CC.fondo || (vivoC(uV) && Math.abs(difH(uV[2], fuente[0][2])) > 30 ? uV : null);
      if (p) fuente = [p, ejF];
    }
    if (!fuente) {
      // neutro (club blanco y negro). Los colores vivos se reparten en tres: los claros (≥ 0,72: amarillo, naranja claro)
      // pasan a casi blanco, los oscuros (< 0,4) a casi negro y los de luz media (verde, naranja, rojo) a un gris medio
      // (0,5): se ve sobre negro y sobre blanco y aguanta letra blanca o negra encima (probado: rayas de «Pizarra» sobre
      // oscuro, fondo verde de «Eco» con letra blanca, título verde de «Clásico» sobre blanco). Los colores suaves (fondos,
      // sombras, rejillas pálidas) conservan su luz. (pz.luz, luz media del fondo del ejemplo, queda en CC.luz.)
      const rel = e[1] / Math.max(1e-6, maxC(e[0], e[2]));
      const L = rel > 0.4 && e[1] > 0.1 ? (e[0] >= 0.72 ? Math.max(e[0], 0.96) : e[0] < 0.4 ? Math.min(e[0], 0.18) : 0.5) : e[0];
      return okTexto(L, 0, 0, E);
    }
    const [u, ref] = fuente;
    // el giro de tono del diseño (el «rojo de casa» junto al naranja) como mucho ±15°: con más, un rojo de club se iba a
    // magenta y un amarillo a verde (15/12/2026, Temporada con club rojo: «FINAL» y etiquetas moradas)
    const H = (u[2] + (vivoC(ref) ? giroTono(u[2], difH(e[2], ref[2])) : 0) + 360) % 360;
    let rel = Math.min(1, e[1] / Math.max(1e-6, maxC(e[0], e[2])));
    // el 2.º color del club en el sitio del principal del diseño: con su propia viveza (un amarillo apagado es mostaza)
    if (CC.fondo && u === CC.acento && Math.abs(e[0] - ejF[0]) < 0.06) rel = Math.max(rel, Math.min(1, u[1] / Math.max(1e-6, maxC(u[0], u[2]))));
    // que el tono se siga reconociendo: un rojo con mucha luz se ve rosa y un amarillo con poca, mostaza
    let L = e[0];
    if (L > 0.5 && rel > 0.4) {
      if (H >= 10 && H <= 45 && L > 0.65) L = Math.max(0.65, L - 0.14);
      else if (H >= 80 && H <= 115 && L < 0.8) L = Math.min(0.8, L + 0.14);
    }
    // el principal (acento) del club tiene que reconocerse: si el diseño lo pone oscuro, sube hasta la luz de su tono
    // (sin pasar de la suya). Solo el campo del principal, con colores vivos del diseño y no en sus tonos oscuros (fondos)
    if (k === 'vivo' && rel > 0.4 && u[1] >= 0.06 && e[0] >= ejF[0] - 0.1) L = Math.max(L, Math.min(u[0], luzTono(H)));
    // pastel: el color del club con intensidad y sin pasarse de luz (el rojo, rojo; no rosa chicle)
    if (CC.pastel && u[1] >= 0.06) { rel = Math.max(rel, 0.85); L = Math.min(L, Math.max(u[0], luzTono(H)) + 0.05); }
    return okTexto(L, rel * maxC(L, H), H, E);
  }
  G._colorClub = (E, f, pz, datos) => colorClub(E, f, coloresClub(pz, datos));
  // colores fijos del diseño mezclados con uno del club (color-mix con #ff2a6a…): giran igual que su pareja
  function mezclasClub(html, huecos, CC) {
    if (!CC.cambia) return html;
    const club = (i) => { const h = huecos[+i]; return h && h.t === 'c' ? campoClub(h.f, CC.datos) : null; };
    return html
      .replace(/(color-mix\(in [\w-]+,\s*\ue000(\d+)\ue001[^,()]*,\s*)(#[0-9a-f]{6}|#[0-9a-f]{3})(?![0-9a-z])/gi, (m, a, i, hx) => club(i) ? a + colorClub(hx, club(i), CC) : m)
      .replace(/(color-mix\(in [\w-]+,\s*)(#[0-9a-f]{6}|#[0-9a-f]{3})(?![0-9a-z])([^,()]*,\s*\ue000(\d+)\ue001)/gi, (m, a, hx, b, i) => club(i) ? a + colorClub(hx, club(i), CC) + b : m);
  }
  function rellena(pz, datos, conEjemplo, mapa) {
    const val = valores(pz, datos, conEjemplo);
    const v2 = datos && datos.enCasa === false && pz.fuera ? pz.fuera : pz;
    const CC = coloresClub(pz, datos); CC.mapa = mapa; CC.luz = typeof pz.luz === 'number' ? pz.luz : null; CC.datos = datos;
    const html = mezclasClub(v2.html, v2.huecos, CC);
    const enTexto = (off, all) => {
      if (all.lastIndexOf('<', off) > all.lastIndexOf('>', off)) return false;   // dentro de una etiqueta (atributo)
      for (const t of ['style', 'script']) if (all.lastIndexOf('<' + t, off) > all.lastIndexOf('</' + t, off)) return false;
      return true;
    };
    return html.replace(/\ue000(\d+)\ue001/g, (_, i, off, all) => {
      const h = v2.huecos[+i];
      // colores del club: OKLCH (misma luz y viveza del dise\u00f1o, tono del club)
      if (h.t === 'c' && CC.cambia && RIVAL_F.test(h.f) && !dado(datos, h.f) && !h.k) {
        const r = colorRival(CC), e = pz.ejemplo[h.f];
        if (mapa && /^#[0-9a-f]{6}$/i.test(e || '')) mapa.set(claveRGB(r), mapa.has(claveRGB(r)) && mapa.get(claveRGB(r)) !== claveRGB(e) ? '?' : claveRGB(e));
        return r;
      }
      const fc = h.t === 'c' && campoClub(h.f, datos);
      if (fc && /^(#[0-9a-f]{6}|#[0-9a-f]{3}|\d{1,3},\s*\d{1,3},\s*\d{1,3})$/i.test(String(h.k ? h.x : pz.ejemplo[h.f]).trim())) return colorClub(h.k ? h.x : pz.ejemplo[h.f], fc, CC);
      const v = val(h.f);
      let out;
      if (h.t === 's') out = String(v).trim() ? textoHueco(h, v) : '';
      else if (h.t === 'n') out = fmtNum(v, h.m);
      else if (h.t === 'd') { const d = new Date(v + 'T12:00:00Z'); out = isNaN(d) ? '' : h.m.map((t) => typeof t === 'string' ? t : esc(caso(compFecha(d, t[0]), t[1]))).join(''); }
      else if (h.t === 'c') return h.k ? tono(h, /^#[0-9a-f]{6}$/i.test(v) ? v : pz.ejemplo[h.f], pz.ejemplo[h.f]) : /^#[0-9a-f]{6}$/i.test(v) ? v : pz.ejemplo[h.f];
      else return v || TRANSPARENTE; // escudo
      return out === '' ? VACIO : (enTexto(off, all) ? LLENO + (ES_CTX.test(h.f) ? CTX : '') + out : out);
    });
  }
  G._rellena = rellena;

  // ── meter dentro letras e imágenes (una vez) ──
  const CACHE = new Map();
  const aData = (u, nombre) => {
    const k = u + '|' + (nombre || '');
    if (!CACHE.has(k)) CACHE.set(k, (async () => {
      const b = await (await traer(u)).blob();
      const d = await new Promise((ok, ko) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = ko; r.readAsDataURL(b); });
      // el nombre del archivo va dentro del dataURL: la coreografía reconoce al jugador (cut_), escudos y grano por el nombre
      return nombre ? d.replace(/^data:([^;,]+)/, (m, t) => 'data:' + t + ';n=' + nombre.replace(/[^\w.-]/g, '_')) : d;
    })());
    return CACHE.get(k);
  };
  const FUENTES = new Map();
  async function fuenteGoogle(href) {
    if (!FUENTES.has(href)) FUENTES.set(href, (async () => {
      // 2 intentos: si la red falla, la letra caería a una de sistema (serif) en el vídeo
      let css = '';
      for (let i = 0; i < 2 && !css; i++) { try { const r = await fetch(href); if (r.ok) css = await r.text(); } catch (e) {} }
      if (!css) { FUENTES.delete(href); throw new Error('fuente de Google sin red: ' + href); }
      // solo latín y latín ampliado (tildes, ñ, ç)
      css = css.split('/*').filter((b) => !b.trim() || /^\s*latin(-ext)?\s*\*\//.test(b)).map((b) => b ? '/*' + b : '').join('');
      const us = [...new Set([...css.matchAll(/url\((https:[^)]+)\)/g)].map((x) => x[1]))];
      const ds = await Promise.all(us.map((u) => aData(u)));
      us.forEach((u, i) => { css = css.split(u).join(ds[i]); });
      return css;
    })());
    return FUENTES.get(href);
  }
  // ── imágenes con el color del club dentro (15/12/2026): bandera de «Temporada», duotonos de «Bloques» y «Agenda»,
  // pinceladas de «Montaña». Mapa de color por píxel en OKLCH: cada zona de color de la imagen (su color clave) pasa
  // al color del club conservando pliegues y brillos (la luz se reparte como un mapa de degradado: el negro sigue negro,
  // el blanco sigue blanco y la luz de la clave pasa a la del color nuevo). Con los colores del ejemplo no se toca.
  // zonas: [color clave de la imagen, papel] · papel 'vivo' = como el resto del diseño (colorClub), 'principal' = el
  // principal del club con su luz, 'segundo' = 2.º color vivo del club (o blanco)
  const TINTES = [
    { re: /bandera_neutra_[a-z0-9]+\.png\.webp$/, zonas: [['#7a2a12', 'principal'], ['#c08a28', 'segundo']] },
    { re: /fotos_tex_(?:duo|semitono|pincel)_[^/]*\.(?:png|jpg)\.webp$/ },     // clave = el primer color del nombre
  ];
  const TINTE_CACHE = new Map();
  function claveTinte(nombre) {
    for (const t of TINTES) {
      if (!t.re.test(nombre)) continue;
      if (t.zonas) return t.zonas;
      // duotonos (fondos de foto): el principal del club con su luz; pinceladas (acentos): como el resto del diseño
      const m = nombre.match(/_([0-9a-f]{6})(?=[0-9a-f]{6}|[_.])/);
      return m ? [['#' + m[1], /pincel/.test(nombre) ? 'vivo' : 'principal']] : null;
    }
    return null;
  }
  async function tiñeImagenes(h, pz, datos) {
    const CC = coloresClub(pz, datos); CC.datos = datos;
    if (!CC.cambia) return h;
    const nombres = [...new Set([...h.matchAll(/r\/([A-Za-z0-9_.\-]+\.(?:png|jpg)\.webp)/g)].map((m) => m[1]))].filter((n) => claveTinte(n));
    if (!nombres.length) return h;
    const ok = (x) => x ? okDe(x) : null, vivaO = (o) => !!o && o[1] >= 0.06;
    const princ = ok(CC.U.vivo), caja = CC.dio.caja ? ok(CC.U.caja) : null;
    const segundo = CC.acento && CC.acento !== princ ? CC.acento : caja && (vivaO(caja) || Math.abs(caja[0] - (princ ? princ[0] : 0.5)) > 0.3) ? caja : [0.95, 0, 0];
    for (const n of nombres) {
      const zonas = claveTinte(n).map(([k, papel]) => {
        const kk = okDe(k);
        let t = papel === 'principal' ? (CC.fondo || princ) : papel === 'segundo' ? segundo : okDe(colorClub0(k, 'colores.vivo', CC));
        if (papel === 'principal' && t && t[1] >= 0.06) t = [Math.max(t[0], Math.min(0.62, luzTono(t[2]))), t[1], t[2]];
        return [kk, t || kk];
      });
      const clave = n + '|' + JSON.stringify(zonas.map((z) => z[1].map((v) => +v.toFixed(3))));
      if (!TINTE_CACHE.has(clave)) TINTE_CACHE.set(clave, (async () => {
        const im = await new Promise((res, rej) => { const i = new Image(); i.crossOrigin = 'anonymous'; i.onload = () => res(i); i.onerror = () => rej(new Error('tinte')); i.src = U('r/' + n); });
        const c = document.createElement('canvas'); c.width = im.naturalWidth; c.height = im.naturalHeight;
        const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(im, 0, 0);
        const id = g.getImageData(0, 0, c.width, c.height), d = id.data;
        const memo = new Map();
        for (let i = 0; i < d.length; i += 4) {
          if (d[i + 3] === 0) continue;
          const key = (d[i] << 16) | (d[i + 1] << 8) | d[i + 2];
          let o = memo.get(key);
          if (o === undefined) {
            const p = okDe(d[i] + ',' + d[i + 1] + ',' + d[i + 2]);
            // zona más parecida (por tono y viveza, la luz cuenta poco: las sombras de una zona siguen en su zona)
            let z = zonas[0], dm = 1e9;
            for (const zz of zonas) { const a = zz[0], dh = Math.abs(difH(p[2], a[2])) / 60 * Math.min(p[1], a[1]) * 10, e2 = dh * dh + ((p[1] - a[1]) * 4) ** 2 + ((p[0] - a[0]) * 0.8) ** 2; if (e2 < dm) { dm = e2; z = zz; } }
            const [k, t] = z;
            // luz como un mapa de degradado: negro → negro, clave → color nuevo, blanco → blanco
            const L = p[0] <= k[0] ? p[0] * t[0] / Math.max(1e-3, k[0]) : 1 - (1 - p[0]) * (1 - t[0]) / Math.max(1e-3, 1 - k[0]);
            const C = k[1] > 1e-3 ? p[1] * t[1] / k[1] : 0, H = t[1] < 0.02 ? 0 : (t[2] + giroTono(t[2], difH(p[2], k[2])) + 360) % 360;
            // los grises de la imagen (casi sin color) se quedan como estaban
            const w = Math.max(0, Math.min(1, (p[1] - 0.015) / 0.04));
            const Lf = p[0] + (L - p[0]) * w, Cf = Math.min(C * w, maxC(Lf, H));
            const rgb = okA(Math.min(1, Math.max(0, Lf)), Cf, H).map((x) => Math.round(Math.min(1, Math.max(0, gam(Math.min(1, Math.max(0, x))))) * 255));
            o = (rgb[0] << 16) | (rgb[1] << 8) | rgb[2]; memo.set(key, o);
          }
          d[i] = o >> 16; d[i + 1] = (o >> 8) & 255; d[i + 2] = o & 255;
        }
        g.putImageData(id, 0, 0);
        return c.toDataURL('image/webp', 0.9);
      })().catch(() => null));
      const url = await TINTE_CACHE.get(clave);
      if (url) h = h.split('r/' + n).join(url);
    }
    return h;
  }

  async function incrustar(h, nombres) {
    for (const m of [...h.matchAll(/<link href="(https:\/\/fonts\.googleapis\.com\/[^"]+)" rel="stylesheet">/g)]) {
      let css = '';
      try { css = await fuenteGoogle(m[1].replace(/&amp;/g, '&')); } catch (e) { css = ''; }
      h = h.replace(m[0], '<style>' + css + '</style>');
    }
    // @font-face: dentro, sin variables (no se permiten ahí)
    const ff = [...h.matchAll(/@font-face\s*\{[^}]*\}/g)].map((m) => m[0]);
    for (const bloque of new Set(ff)) {
      let nb = bloque;
      for (const m of [...bloque.matchAll(/url\(["']?((?:r\/)[^"')]+)["']?\)/g)]) nb = nb.split(m[0]).join('url("' + await aData(U(m[1])) + '")');
      h = h.split(bloque).join(nb);
    }
    // url(...) del CSS → variables --gN (una sola copia de cada imagen)
    const urls = [...new Set([...h.matchAll(/url\(["']?((?:r\/|blob:|data:image\/(?:png|jpeg|webp);base64,)[^"')]*)["']?\)/g)].map((x) => x[1]))];
    const ds = await Promise.all(urls.map((u) => u.startsWith('data:') ? u : aData(u.startsWith('blob:') ? u : U(u), nombres[u] || u.split('/').pop())));
    let vars = '';
    urls.forEach((u, i) => {
      for (const q of ['', '"', "'"]) h = h.split('url(' + q + u + q + ')').join('var(--g' + i + ')');
      vars += '--g' + i + ':url("' + ds[i] + '");';
    });
    // atributos (src/href de <img> e <image>)
    for (const m of [...new Set([...h.matchAll(/(?:src|href)="((?:r\/|blob:)[^"]+)"/g)].map((x) => x[1]))]) {
      const d = await aData(m.startsWith('blob:') ? m : U(m), nombres[m] || m.split('/').pop());
      h = h.split('="' + m + '"').join('="' + d + '"');
    }
    return h.replace(/<head>/i, '<head><style>:root{' + vars + '}</style>');
  }

  // ── montar ──
  let COREO = null;
  // lib/deporte.js (y deporte.json) solo se cargan si un vídeo pide otro deporte o catalán
  let DEP_JS = null;
  const cargaDeporte = () => (DEP_JS = DEP_JS || (window.GradaDeporte ? Promise.resolve() : new Promise((ok, ko) => {
    const s = document.createElement('script'); s.src = U('lib/deporte.js'); s.onload = ok; s.onerror = () => ko(new Error('No se pudo cargar lib/deporte.js')); document.head.appendChild(s);
  })).then(() => window.GradaDeporte.cargar(G.base)).then(() => window.GradaDeporte).catch((e) => { DEP_JS = null; return null; }));
  G.deporte = cargaDeporte;
  async function preparaHTML(pz, datos, conEjemplo) {
    // deporte e idioma (lib/deporte.js): otro deporte o catalán → imágenes, palabras y fechas de ese deporte/idioma
    const GD = datos && (datos.deporte || datos.idioma === 'ca') ? await cargaDeporte() : null;
    if (GD) ({ pz, datos } = GD.antes(pz, datos, conEjemplo));
    const mapa = new Map();   // color del club puesto → color del ejemplo (para contrasteClub)
    let h = rellena(pz, datos, conEjemplo, mapa);
    if (GD) h = GD.despues(h, pz, datos);
    // escudos subidos: el nombre lleva «escudo» (como los de siempre)
    const nombres = {};
    for (const c of pz.campos) if (c.tipo === 'escudo') { const v = datos && datos[c.id]; if (v) nombres[v] = 'escudo_' + c.id.replace(/\W/g, '_') + '.png'; }
    // el script que funde los cortes de los recortes se ejecuta a mano (antes de animar), no con su temporizador
    let cortes = null;
    h = h.replace(/<script>setTimeout\(\(\)=>\{([\s\S]*?)\},1200\)<\/script>/, (m, js) => { cortes = js; return ''; });
    return { h, nombres, cortes, mapa };
  }
  // mide cada texto que ha cambiado y, si ocupa más que el de ejemplo (o se sale del lienzo), lo encoge:
  // - si en el ejemplo iba en una línea: se estrecha/encoge con transform (sin mover nada de alrededor)
  // - si iba en varias líneas: se baja el tamaño de letra hasta que ocupa lo mismo
  function ajustaTextos(w, ejemploHTML, W, H) {
    const d = w.document;
    const ej = new DOMParser().parseFromString(ejemploHTML, 'text/html');
    const tn = (doc) => { const out = [], tw = doc.createTreeWalker(doc.body, NodeFilter.SHOW_TEXT); let n; while ((n = tw.nextNode())) { const p = n.parentElement; if (p && !/^(STYLE|SCRIPT)$/.test(p.tagName)) out.push(n); } return out; };
    const a = tn(d), b = tn(ej);
    // emparejar los textos de la pieza con los del ejemplo (los scripts de la pieza pueden haber añadido textos):
    // alineación por orden con la misma etiqueta/clase de padre y abuelo
    const sig = (n) => { const p = n.parentElement, q = p && p.parentElement; return p.tagName + '.' + p.getAttribute('class') + '|' + (q ? q.tagName + '.' + q.getAttribute('class') : ''); };
    const sa = a.map(sig), sb = b.map(sig), na = a.length, nb = b.length;
    const D = new Int32Array((na + 1) * (nb + 1));
    for (let i = na - 1; i >= 0; i--) for (let k = nb - 1; k >= 0; k--) {
      const m = sa[i] === sb[k] ? 1 + (a[i].textContent === b[k].textContent ? 1 : 0) + D[(i + 1) * (nb + 1) + k + 1] : -1;
      D[i * (nb + 1) + k] = Math.max(m, D[(i + 1) * (nb + 1) + k], D[i * (nb + 1) + k + 1]);
    }
    const pares = [];
    for (let i = 0, k = 0; i < na && k < nb;) {
      const v = D[i * (nb + 1) + k];
      if (sa[i] === sb[k] && v === 1 + (a[i].textContent === b[k].textContent ? 1 : 0) + D[(i + 1) * (nb + 1) + k + 1]) { pares.push([a[i], b[k]]); i++; k++; }
      else if (v === D[(i + 1) * (nb + 1) + k]) i++; else k++;
    }
    const rango = (n) => { const r = d.createRange(); r.selectNodeContents(n); return r; };
    const rect = (n) => rango(n).getBoundingClientRect();
    const cabe = (r, o) => r.left >= Math.min(o.left, 0) - 1 && r.right <= Math.max(o.right, W) + 1 && r.top >= Math.min(o.top, 0) - 1 && r.bottom <= Math.max(o.bottom, H) + 1 &&
      r.width <= o.width * 1.06 + 3 && r.height <= o.height * 1.12 + 3 &&
      (!o.caja || (r.left >= o.caja.left - 1 && r.right <= o.caja.right + 1 && r.top >= o.caja.top - 1 && r.bottom <= o.caja.bottom + 1));
    // caja que recorta (overflow) donde el texto de ejemplo cabía: el nuevo tampoco puede salirse
    const cajaDe = (n, o) => {
      for (let p = n.parentElement; p && p !== d.body; p = p.parentElement) {
        const q = w.getComputedStyle(p);
        if (q.overflow !== 'visible' || q.overflowX !== 'visible') {
          const c = p.getBoundingClientRect();
          if (o.left >= c.left - 2 && o.right <= c.right + 2 && o.top >= c.top - 2 && o.bottom <= c.bottom + 2) return c;
          return null;
        }
      }
      return null;
    };
    const cambiados = [];
    pares.forEach(([n, m]) => { if (n.textContent !== m.textContent && n.textContent.replace(/\u2063/g, '').trim()) cambiados.push([n, m.textContent]); });
    // medidas con el texto de ejemplo (todas a la vez, como en el original)
    const user = cambiados.map(([n]) => n.textContent);
    cambiados.forEach(([n, t]) => { n.textContent = t; });
    const r0 = cambiados.map(([n]) => rect(n)), lin0 = cambiados.map(([n]) => [...rango(n).getClientRects()].filter((r) => r.width > 0).length);
    cambiados.forEach(([n], i) => { n.textContent = user[i]; });
    // textos hermanos (misma lista o columna): pueden crecer hasta el más ancho del ejemplo
    const clave = (n) => { const p = n.parentElement; return p ? (p.parentElement ? p.parentElement : p) : null; };
    const maxGrupo = new Map();
    cambiados.forEach(([n], i) => { const k = clave(n), t = (n.parentElement.tagName + '.' + n.parentElement.className); const m = maxGrupo.get(k) || {}; m[t] = Math.max(m[t] || 0, r0[i].width); maxGrupo.set(k, m); });
    let tocados = 0;
    cambiados.forEach(([n], i) => {
      const g = maxGrupo.get(clave(n))[n.parentElement.tagName + '.' + n.parentElement.className] || 0;
      const o0 = r0[i];
      if (o0.left < -2 || o0.right > W + 2) return;   // texto que ya se sale de lado a propósito (cintas, fondos)
      const o = { left: o0.left, right: o0.right, top: o0.top, bottom: o0.bottom, height: o0.height, width: Math.max(o0.width, lin0[i] <= 1 ? g : 0) };
      o.caja = cajaDe(n, o0);
      if (o.width > o0.width) {
        const al = w.getComputedStyle(n.parentElement).textAlign, ext = o.width - o0.width;
        if (al === 'center') { o.left -= ext / 2; o.right += ext / 2; } else if (al === 'right' || al === 'end') o.left -= ext; else o.right += ext;
      }
      if (cabe(rect(n), o)) return;
      const p = n.parentElement, cs = w.getComputedStyle(p);
      tocados++;
      // letras rellenas con degradado (background-clip:text): un span con transform rompe el recorte → se baja la letra
      let recorta = false;
      for (let e = p, k = 0; e && k < 4; e = e.parentElement, k++) { const q = w.getComputedStyle(e); if (q.webkitBackgroundClip === 'text' || q.backgroundClip === 'text') { recorta = true; break; } }
      if (lin0[i] <= 1 && !recorta) {
        const s = d.createElement('span');
        s.style.cssText = 'display:inline-block;white-space:nowrap';
        // los espacios de los bordes se quedan fuera (dentro de un inline-block desaparecen y se pegan las palabras)
        const m0 = n.textContent.match(/^(\s*)([\s\S]*?)(\s*)$/);
        n.replaceWith(s); s.appendChild(n); p.style.whiteSpace = 'nowrap';
        if (m0[1] || m0[3]) { n.textContent = m0[2]; if (m0[1]) s.before(d.createTextNode(m0[1])); if (m0[3]) s.after(d.createTextNode(m0[3])); }
        const ancho = s.getBoundingClientRect().width, local = s.offsetWidth;
        if (!ancho || !local) return;
        // ancho que puede ocupar: el del ejemplo (un poco más) sin salir del lienzo
        let obj = Math.max(o.width * 1.04, 1);
        const al = cs.textAlign, origen = al === 'center' ? 'center' : (al === 'right' || al === 'end') ? 'right' : 'left';
        const cx = origen === 'center' ? (o.left + o.right) / 2 : origen === 'right' ? o.right : o.left;
        if (origen === 'center') obj = Math.min(obj, 2 * Math.min(cx, W - cx) + o.width * 0.0);
        else if (origen === 'right') obj = Math.min(obj, Math.max(o.right, 0)); else obj = Math.min(obj, Math.max(W - o.left, 0));
        obj = Math.max(obj, o.width);
        if (o.caja) obj = Math.min(obj, origen === 'center' ? 2 * Math.min(cx - o.caja.left, o.caja.right - cx) : origen === 'right' ? o.right - o.caja.left : o.caja.right - o.left);
        obj = Math.max(obj, 8);
        const k = Math.min(1, obj / ancho);
        if (k >= 0.999) return;
        const ky = Math.min(1, k / 0.85), pierde = local * (1 - k);
        s.style.transformOrigin = origen + ' 50%';
        s.style.transform = 'scale(' + k.toFixed(4) + ',' + ky.toFixed(4) + ')';
        if (origen === 'center') { s.style.marginLeft = s.style.marginRight = (-pierde / 2) + 'px'; }
        else if (origen === 'right') s.style.marginLeft = (-pierde) + 'px'; else s.style.marginRight = (-pierde) + 'px';
      } else {
        const fs0 = parseFloat(cs.fontSize);
        for (let k = 0; k < 40 && !cabe(rect(n), o); k++) {
          const fs = parseFloat(w.getComputedStyle(p).fontSize) * 0.95;
          if (fs < fs0 * 0.3) break;
          p.style.fontSize = fs + 'px';
        }
      }
    });
    return tocados;
  }
  // huecos vacíos: fuera separadores sueltos («·», «,», «′» sin minuto) y se esconden las filas que quedan sin nada
  function limpia(w) {
    const d = w.document, tw = d.createTreeWalker(d.body, NodeFilter.SHOW_TEXT), nodos = [];
    let n; while ((n = tw.nextNode())) nodos.push(n);
    const SEP = '[\\s·•|,/–—\\-]';
    const vacios = [];
    const conV = nodos.filter((t) => t.textContent.includes(VACIO));
    // «.º» / «ª» en su propio elemento detrás de un número vacío («{pos}<i>.º</i>»): también se va
    nodos.forEach((t, i) => {
      if (i && /^\s*\.?[ºª°]\s*$/.test(t.textContent) && /\u2063\s*$/.test(nodos[i - 1].textContent)) t.textContent = '';
    });
    for (const t of nodos) {
      let s = t.textContent;
      // el minuto y su nombre no se separan de línea
      if (/\d[′']\s/.test(s)) s = s.replace(/(\d[′'])\s+(?=\S)/g, '$1\u00a0');
      if (/\s,/.test(s)) s = s.replace(/\s+,/g, ',');   // la coma nunca empieza línea
      if (!s.includes(VACIO)) { if (s !== t.textContent) t.textContent = s; continue; }
      s = s.replace(/\u2063[′']/g, '\u2063')        // ′ sin minuto
        // unidades y etiquetas pegadas a un dato vacío («{hora} H», «MINUTO {min}», «{n} PTS») también se van
        .replace(/\u2063\s*(?:H|h|PTS|pts|Pts|PUNTOS|puntos|Puntos|%|\.?º|\.?ª|MIN|min)(?![\p{L}\p{N}])/gu, '\u2063')
        // «VS» / «v» al lado de un equipo vacío
        .replace(/(?<![\p{L}\p{N}])(?:VS|Vs|vs|V|v)\.?\s*\u2063/gu, '\u2063').replace(/\u2063\s*(?:VS|Vs|vs|V|v)\.?(?![\p{L}\p{N}])/gu, '\u2063')
        .replace(/(?<![\p{L}\p{N}])(?:MINUTO|Minuto|minuto|MIN|Min|min\.?|J|Jornada|JORNADA|DORSAL|Dorsal|#)\s*\u2063/gu, '\u2063')
        .replace(new RegExp(SEP + '*\u2063(' + SEP + '*\u2063)*' + SEP + '*', 'g'), (m, _, off, all) => {
          const ini = off === 0 || /[(\[«"]$/.test(all.slice(0, off)), fin = off + m.length >= all.length || /^[)\]»"]/.test(all.slice(off + m.length));
          if (ini || fin) return '';
          const sep = (m.match(/[·•|,/–—-]/) || [' '])[0];
          return sep === ',' ? ', ' : sep === ' ' ? ' ' : ' ' + sep + ' ';
        })
        .replace(/\u2063/g, '');
      // lo que queda en el nodo sin ningún valor relleno es la etiqueta de ese dato («LIGA», «GOLES DE»): fuera
      if (!s.includes(LLENO) && /[\p{L}\p{N}]/u.test(s) && s.trim().split(/\s+/).length <= 4 && !/^(SCRIPT|STYLE)$/.test(t.parentElement.tagName)) s = '';
      t.textContent = s;
      if (!/[\p{L}\p{N}]/u.test(s)) vacios.push(t);
      if (!/[\p{L}\p{N}]/u.test(s)) {
        // si toda la fila (el elemento) se queda sin letras ni cifras, se esconde
        const p = t.parentElement;
        if (p && !/[\p{L}\p{N}]/u.test(p.textContent.replace(/\u2063/g, '')) && !p.querySelector('img,svg,canvas')) {
          const pos = w.getComputedStyle(p).position;
          if (pos === 'absolute' || pos === 'fixed') p.style.visibility = 'hidden'; else p.style.display = 'none';
          (w.__escondidos = w.__escondidos || []).push(p);
        }
      }
    }
    // separadores que quedan sueltos en el texto de al lado («AL DESCANSO · » + hueco vacío en otro elemento)
    const visible = (t) => { for (let e = t.parentElement; e && e !== d.body; e = e.parentElement) if (e.style.display === 'none' || e.style.visibility === 'hidden') return false; return true; };
    const conTexto = (t) => /\S/.test(t.textContent) && visible(t) && !/^(SCRIPT|STYLE)$/.test(t.parentElement.tagName);
    const cerca = (a, b) => { let p = a.parentElement; for (let k = 0; k < 4 && p; k++, p = p.parentElement) if (p.contains(b)) return w.getComputedStyle(p).display !== 'block' || k < 2; return false; };
    const FIN = /\s*[·•|,/–—-]\s*$/, INI = /^\s*[·•|,/–—-]\s*/;
    for (const t of vacios) {
      const i = nodos.indexOf(t);
      let L = null, R = null;
      for (let k = i - 1; k >= 0; k--) if (conTexto(nodos[k])) { L = nodos[k]; break; }
      for (let k = i + 1; k < nodos.length; k++) if (conTexto(nodos[k])) { R = nodos[k]; break; }
      if (L && !cerca(t, L)) L = null;
      if (R && !cerca(t, R)) R = null;
      const lf = L && FIN.test(L.textContent), ri = R && INI.test(R.textContent);
      if (lf && (!R || ri)) L.textContent = L.textContent.replace(FIN, '');
      else if (ri && !L) R.textContent = R.textContent.replace(INI, '');
      for (const x of [L, R]) if (x && !/[\p{L}\p{N}]/u.test(x.textContent)) x.textContent = '';
    }
    etiquetasSinDato(w, conV, conTexto);
    // y ninguna marca dentro de atributos
    for (const e of d.querySelectorAll('*')) for (const at of [...e.attributes]) if (at.value.includes(VACIO) || at.value.includes(LLENO)) e.setAttribute(at.name, at.value.replace(/[\u2062-\u2064]/g, ''));
    for (const t of nodos) if (/[\u2062-\u2064]/.test(t.textContent)) t.textContent = t.textContent.replace(/[\u2062-\u2064]/g, '');
  }
  // Regla general: si el valor de una fila etiqueta+valor queda vacío, se esconde la fila entera (etiqueta, separador
  // y valor); si una lista o caja se queda sin nada visible, se esconde el bloque (rayas y fondos incluidos).
  // Lo que no se pueda esconder sin riesgo (títulos grandes, bloques enormes) se apunta en w.__etiquetasSinDato.
  function etiquetasSinDato(w, conV, conTexto) {
    const d = w.document, AREA = w.innerWidth * w.innerHeight;
    const oculto = (e) => { for (; e && e !== d.body; e = e.parentElement) if (e.style.display === 'none' || e.style.visibility === 'hidden') return true; return false; };
    const textos = (e) => { const tw = d.createTreeWalker(e, NodeFilter.SHOW_TEXT), o = []; let n; while ((n = tw.nextNode())) if (conTexto(n)) o.push(n); return o; };
    const letras = (s) => (s.replace(/[\u2063\u2064]/g, '').match(/[\p{L}\p{N}]/gu) || []).length;
    const esconde = (e) => { const p = w.getComputedStyle(e).position; if (p === 'absolute' || p === 'fixed') e.style.visibility = 'hidden'; else e.style.display = 'none'; };
    const imagen = (e) => {
      for (const x of [e, ...e.querySelectorAll('*')]) {
        if (oculto(x)) continue;
        if (/^(IMG|SVG|CANVAS|VIDEO|svg)$/.test(x.tagName)) return true;
        const cs = w.getComputedStyle(x);
        for (const v of [cs.backgroundImage, cs.webkitMaskImage || cs.maskImage]) if (v && /url\(/.test(v) && !v.includes(TRANSPARENTE.slice(22, 80))) return true;
      }
      return false;
    };
    const area = (e) => { const r = e.getBoundingClientRect(); return r.width * r.height / AREA; };
    const letraMax = (ts) => Math.max(0, ...ts.map((t) => parseFloat(w.getComputedStyle(t.parentElement).fontSize) || 0));
    const escondidos = [];
    // columnas paralelas (etiquetas en una columna y valores en otra, como «RIVAL / DÍA / HORA» | valores):
    // si el valor i queda vacío, se esconde también la etiqueta i
    const soloEtiquetas = (c) => [...c.children].every((x) => { const s = x.textContent; return !/[\u2063\u2064]/.test(s) && letras(s) <= 25; });
    for (const t of conV) {
      let V = t.parentElement;
      while (V && V.parentElement && V.parentElement !== d.body && V.parentElement.children.length < 2) V = V.parentElement;
      if (!V || !V.parentElement || V.parentElement === d.body) continue;
      if (letras(textos(V).map((x) => x.textContent).join('')) && textos(V).some((x) => x.textContent.includes(LLENO))) continue;
      const C = V.parentElement, i = [...C.children].indexOf(V), n = C.children.length;
      const cands = [];
      for (let P = C.parentElement, k = 0; P && P !== d.body && k < 2; P = P.parentElement, k++) cands.push(...[...P.querySelectorAll(':scope > *, :scope > * > *')]);
      const Cp = cands.find((x) => x !== C && !x.contains(C) && !C.contains(x) && x.children.length === n && n >= 1 && soloEtiquetas(x) && letras(x.textContent));
      if (Cp) { for (const e of [Cp.children[i], V]) if (!oculto(e)) { esconde(e); escondidos.push(e); } }
    }
    // tarjeta de una lista (otra hermana igual, con el mismo contexto: «DATO vs RIBERA» ×3)
    const repetida = (e) => {
      const P = e.parentElement; if (!P) return false;
      const ctxs = (x) => (x.textContent.match(/\u2064\u2062[^\u2062-\u2064<]*/g) || []).join('|');
      const mio = ctxs(e);
      return [...P.children].some((x) => x !== e && x.tagName === e.tagName && x.className === e.className && ctxs(x) === mio);
    };
    for (const t of conV) {
      if (!t.parentElement) continue;
      let cand = null;
      for (let e = t.parentElement, k = 0; e && e !== d.body && k < 4; e = e.parentElement, k++) {
        const ts = textos(e), s = ts.map((x) => x.textContent).join(' ');
        // aquí ya hay un dato: no se toca. Si el único dato es contexto («vs RIBERA») y la tarjeta tiene 2+ huecos
        // vacíos (cifra y texto de una estadística), la tarjeta no tiene nada que contar: se esconde entera
        const llenos = (s.match(/\u2064/g) || []).length, ctx = (s.match(/\u2064\u2062/g) || []).length;
        if (llenos && llenos > ctx) break;
        if (oculto(e.parentElement) && e.parentElement !== d.body) break;
        if (letras(s) > 40 || area(e) > 0.25 || letraMax(ts) > 90) break;
        if (llenos) { if (w.__momento && w.__momento !== 'orig' && conV.filter((x) => e.contains(x)).length >= 2 && repetida(e)) { cand = e; (w.__ctxEscondidos = w.__ctxEscondidos || []).push(s.replace(/[\u2062-\u2064]/g, '').slice(0, 60)); } continue; }
        cand = e;
      }
      if (cand && !(letras(textos(cand).map((x) => x.textContent).join('')) === 0 && imagen(cand))) { esconde(cand); escondidos.push(cand); }
    }
    // la etiqueta de una cifra vacía en su propio elemento al lado («{dorsal}» + «DORSAL»): fuera
    const UNIDAD = /^(DORSAL|GOLES?|MIN(UTO)?S?|PTS|PUNTOS|JORNADA|ASIST\.?|ASISTENCIAS|PARTIDOS|EDAD|POSICI[ÓO]N|N\.?º)$/i;
    for (const t of conV) {
      const V = t.parentElement;
      if (!V || letras(V.textContent)) continue;
      for (const sib of [V.previousElementSibling, V.nextElementSibling]) {
        if (sib && !oculto(sib) && !/[\u2063\u2064]/.test(sib.textContent) && UNIDAD.test(sib.textContent.trim())) { esconde(sib); escondidos.push(sib); }
      }
    }
    // un icono pequeño que acompañaba a un texto vacío («👁 {competición}»): sin su texto, fuera (icono incluido)
    const iconoSolo = (e) => {
      const ims = [...e.querySelectorAll('svg,img,canvas')].filter((x) => !oculto(x));
      if (!ims.length) return false;
      if ([e, ...e.querySelectorAll('*')].some((x) => { const v = w.getComputedStyle(x).backgroundImage; return v && /url\(/.test(v) && !v.includes(TRANSPARENTE.slice(22, 80)); })) return false;
      return ims.every((x) => { const r = x.getBoundingClientRect(); return r.width <= 80 && r.height <= 80; });
    };
    for (const t of conV) {
      // (15/12/2026: el texto vacío ya escondido no salva al balón de su fila: «Neón» con 1 gol enseñaba 4 balones)
      if (!t.parentElement) continue;
      let cand = null;
      for (let e = t.parentElement, k = 0; e && e !== d.body && k < 3; e = e.parentElement, k++) {
        if (letras(textos(e).map((x) => x.textContent).join('')) || area(e) > 0.05) break;
        if (iconoSolo(e)) cand = e;
      }
      if (cand) { esconde(cand); escondidos.push(cand); (w.__iconosEscondidos = w.__iconosEscondidos || []).push(cand.tagName); }
    }
    // bloques que se quedan sin nada visible (la raya de una lista sin filas)
    for (const e0 of escondidos.concat(w.__escondidos || [])) {
      for (let e = e0.parentElement, k = 0; e && e !== d.body && k < 3; e = e.parentElement, k++) {
        if (oculto(e)) break;
        if (letras(textos(e).map((x) => x.textContent).join('')) || imagen(e) || area(e) > 0.4) break;
        esconde(e);
      }
    }
    // lo que queda: etiquetas visibles junto a un dato vacío
    const sueltas = [];
    for (const t of conV) {
      for (let e = t.parentElement, k = 0; e && e !== d.body && k < 3; e = e.parentElement, k++) {
        if (oculto(e)) break;
        const s = textos(e).map((x) => x.textContent).join(' ');
        if (s.includes(LLENO)) break;
        if (letras(s)) { sueltas.push(s.replace(/[\u2063\u2064]/g, '').replace(/\s+/g, ' ').trim().slice(0, 50)); break; }
      }
    }
    w.__etiquetasSinDato = [...new Set(sueltas)];
  }
  // ── FOTO del usuario ──
  // datos.foto (dataURL/URL de la foto tal cual), datos.fotoRecorte (PNG sin fondo, opcional: si falta se hace aquí),
  // datos.fotoModo 'recorte'|'cuadro'|'ninguna', datos.fotoTipo 'jugador'|'equipo'.
  // Sin foto: en la vista previa con conEjemplo se queda la del ejemplo; en el vídeo real, «Sin foto».
  // Cada hueco de foto de la pieza se mide en el navegador (dónde se pinta la persona del ejemplo) y:
  //  · la persona principal (la que más se ve) se cambia por la foto del usuario, encajada donde estaba la del ejemplo
  //    (recorte: contenida y apoyada abajo; cuadro: foto con marco fino e inclinada; huecos de foto con fondo: la foto
  //    rellena el hueco como el ejemplo, o contenida sobre la misma foto difuminada si su forma no encaja)
  //  · las demás personas y, en «Sin foto», todas, se esconden con sus marcos (cajas sin texto que solo las enmarcaban).
  const listaCSS = (s) => { const o = []; let p = 0, c = ''; for (const ch of String(s || '')) { if (ch === '(') p++; if (ch === ')') p--; if (ch === ',' && !p) { o.push(c.trim()); c = ''; } else c += ch; } if (c.trim()) o.push(c.trim()); return o; };
  const ciclo = (l, n) => { const o = []; for (let i = 0; i < n; i++) o.push(l.length ? l[i % l.length] : ''); return o; };
  const nombreUrl = (u) => (String(u).match(/;n=([^;,"')]+)/) || [])[1] || (String(u).match(/(fotos_[^"')\/;,?]+)/) || [])[1] || '';
  const urlDe = (s) => (String(s).match(/^url\(\s*["']?([\s\S]*?)["']?\s*\)$/) || [])[1] || '';
  let FOTOS_JS = null;
  const cargaFotos = () => window.GradaFoto ? Promise.resolve(window.GradaFoto) : (FOTOS_JS = FOTOS_JS || new Promise((ok, ko) => {
    const s = document.createElement('script'); s.src = U('lib/fotos.js'); s.onload = () => ok(window.GradaFoto); s.onerror = () => { FOTOS_JS = null; ko(new Error('No se pudo cargar lib/fotos.js')); };
    document.head.appendChild(s);
  }));
  G.foto = cargaFotos;
  let ROT = null;
  const cargaRotulos = () => window.GradaRotulos ? Promise.resolve(window.GradaRotulos) : (ROT = ROT || new Promise((ok, ko) => {
    const s = document.createElement('script'); s.src = U('lib/rotulos.js'); s.onload = () => ok(window.GradaRotulos); s.onerror = () => { ROT = null; ko(new Error('No se pudo cargar lib/rotulos.js')); };
    document.head.appendChild(s);
  }));
  let ESC_SF = null;
  const cargaEscudoSF = () => window.GradaEscudoSF ? Promise.resolve(window.GradaEscudoSF) : (ESC_SF = ESC_SF || new Promise((ok, ko) => {
    const s = document.createElement('script'); s.src = U('lib/escudo_sf.js'); s.onload = () => ok(window.GradaEscudoSF); s.onerror = () => { ESC_SF = null; ko(new Error('No se pudo cargar lib/escudo_sf.js')); };
    document.head.appendChild(s);
  }));
  const ALFAS = new Map();
  // caja de lo que no es transparente en una imagen (en píxeles de la imagen) y si es opaca (foto con fondo)
  function alfaDe(url) {
    if (!ALFAS.has(url)) ALFAS.set(url, (async () => {
      const im = await imagen(url), nw = im.naturalWidth, nh = im.naturalHeight, k = Math.min(1, 220 / Math.max(nw, nh));
      const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(nw * k)); c.height = Math.max(1, Math.round(nh * k));
      const g = c.getContext('2d'); g.drawImage(im, 0, 0, c.width, c.height);
      const d = g.getImageData(0, 0, c.width, c.height).data; let x0 = c.width, y0 = c.height, x1 = -1, y1 = -1, opacos = 0;
      for (let y = 0; y < c.height; y++) for (let x = 0; x < c.width; x++) { const a = d[(y * c.width + x) * 4 + 3]; if (a > 250) opacos++; if (a > 28) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; } }
      const opaca = opacos > c.width * c.height * 0.97;
      if (x1 < 0) return { nw, nh, opaca, x0: 0, y0: 0, x1: nw, y1: nh };
      return { nw, nh, opaca, x0: x0 / k, y0: y0 / k, x1: (x1 + 1) / k, y1: (y1 + 1) / k };
    })().catch(() => null));
    return ALFAS.get(url);
  }
  // posición CSS («50% 100%», «12px 30%», «calc(50% + 10px) 0px») dentro de un hueco libre de (libreX, libreY)
  function posCSS(v, lx, ly) {
    const t = listaCSS(String(v || '50% 50%').replace(/\s+(?![^(]*\))/g, ',')).slice(0, 2);
    const uno = (s, libre) => { let px = 0; for (const m of String(s).matchAll(/(-?[\d.]+)(px|%)/g)) px += m[2] === '%' ? libre * parseFloat(m[1]) / 100 : parseFloat(m[1]); if (/^(left|top)$/.test(s)) px = 0; if (/^(right|bottom)$/.test(s)) px = libre; if (s === 'center') px = libre / 2; return px; };
    return [uno(t[0] || '50%', lx), uno(t[1] || t[0] || '50%', ly)];
  }
  // dónde se pinta la imagen (coordenadas locales del elemento, sin transformaciones; 0,0 = esquina del borde)
  function dibujoDe(w, el, capa, nw, nh) {
    const cs = w.getComputedStyle(el), n = (p) => parseFloat(cs[p]) || 0;
    const W0 = el.offsetWidth || el.getBoundingClientRect().width, H0 = el.offsetHeight || el.getBoundingClientRect().height;
    const b = { l: n('borderLeftWidth'), t: n('borderTopWidth'), r: n('borderRightWidth'), b: n('borderBottomWidth') }, p = { l: n('paddingLeft'), t: n('paddingTop'), r: n('paddingRight'), b: n('paddingBottom') };
    const caja = (o) => o === 'border-box' ? { x: 0, y: 0, w: W0, h: H0 } : o === 'content-box' ? { x: b.l + p.l, y: b.t + p.t, w: W0 - b.l - b.r - p.l - p.r, h: H0 - b.t - b.b - p.t - p.b } : { x: b.l, y: b.t, w: W0 - b.l - b.r, h: H0 - b.t - b.b };
    if (capa < 0) {
      const C = caja('content-box'), f = cs.objectFit;
      let dw = C.w, dh = C.h;
      if (/cover|contain|scale-down/.test(f)) { let s = f === 'cover' ? Math.max(C.w / nw, C.h / nh) : Math.min(C.w / nw, C.h / nh); if (f === 'scale-down') s = Math.min(1, s); dw = nw * s; dh = nh * s; }
      else if (f === 'none') { dw = nw; dh = nh; }
      const [px, py] = posCSS(cs.objectPosition, C.w - dw, C.h - dh);
      return { W0, H0, caja: C, d: { x: C.x + px, y: C.y + py, w: dw, h: dh } };
    }
    const nCap = listaCSS(cs.backgroundImage).length;
    const A = caja(ciclo(listaCSS(cs.backgroundOrigin), nCap)[capa] || 'padding-box');
    const sz = ciclo(listaCSS(cs.backgroundSize), nCap)[capa] || 'auto';
    let dw = nw, dh = nh;
    if (sz === 'cover' || sz === 'contain') { const s = sz === 'cover' ? Math.max(A.w / nw, A.h / nh) : Math.min(A.w / nw, A.h / nh); dw = nw * s; dh = nh * s; }
    else {
      const t = sz.split(/\s+/), med = (x, ref) => /%$/.test(x) ? ref * parseFloat(x) / 100 : /px$/.test(x) ? parseFloat(x) : null;
      const a = med(t[0] || 'auto', A.w), c = med(t[1] || 'auto', A.h);
      if (a != null && c != null) { dw = a; dh = c; } else if (a != null) { dw = a; dh = a * nh / nw; } else if (c != null) { dh = c; dw = c * nw / nh; }
    }
    const [px, py] = posCSS(ciclo(listaCSS(cs.backgroundPosition), nCap)[capa], A.w - dw, A.h - dh);
    const clip = caja(ciclo(listaCSS(cs.backgroundClip), nCap)[capa] || 'border-box');
    return { W0, H0, caja: clip, d: { x: A.x + px, y: A.y + py, w: dw, h: dh } };
  }
  const corta = (a, b) => { const x = Math.max(a.x, b.x), y = Math.max(a.y, b.y), x2 = Math.min(a.x + a.w, b.x + b.w), y2 = Math.min(a.y + a.h, b.y + b.h); return { x, y, w: Math.max(0, x2 - x), h: Math.max(0, y2 - y) }; };
  // huecos de foto de persona que se ven en la pieza montada
  async function huecosFoto(w) {
    const d = w.document, out = [], W = w.innerWidth, H = w.innerHeight;
    const oculto = (e) => { for (let x = e; x && x !== d.documentElement; x = x.parentElement) { const q = w.getComputedStyle(x); if (q.display === 'none' || q.visibility === 'hidden' || +q.opacity === 0) return true; } return false; };
    for (const el of d.body.querySelectorAll('*')) {
      const tag = el.tagName.toLowerCase();
      if (/^(script|style|link|meta)$/.test(tag)) continue;
      const cands = [];
      if (tag === 'img') { const s = el.getAttribute('src') || ''; if (G.esPersona(nombreUrl(s))) cands.push({ capa: -1, url: s }); }
      const bg = w.getComputedStyle(el).backgroundImage;
      if (bg && bg.includes('url(')) listaCSS(bg).forEach((l, i) => { const u = urlDe(l); if (u && G.esPersona(nombreUrl(u))) cands.push({ capa: i, url: u }); });
      if (!cands.length || oculto(el)) continue;
      const r = el.getBoundingClientRect(); if (r.width < 4 || r.height < 4) continue;
      // lo que se ve: el lienzo y las cajas de arriba que recortan (overflow o clip-path)
      let recorteVisible = { x: 0, y: 0, w: W, h: H };
      for (let p = el.parentElement; p && p !== d.documentElement; p = p.parentElement) {
        const q = w.getComputedStyle(p);
        if (q.overflowX !== 'visible' || q.overflowY !== 'visible' || q.clipPath !== 'none') { const b = p.getBoundingClientRect(); recorteVisible = corta(recorteVisible, { x: b.left, y: b.top, w: b.width, h: b.height }); }
      }
      if (recorteVisible.w < 4 || recorteVisible.h < 4) continue;
      for (const c of cands) {
        const a = await alfaDe(c.url); if (!a) continue;
        const g = dibujoDe(w, el, c.capa, a.nw, a.nh);
        const kx = g.d.w / a.nw, ky = g.d.h / a.nh;
        const per = corta({ x: g.d.x + a.x0 * kx, y: g.d.y + a.y0 * ky, w: (a.x1 - a.x0) * kx, h: (a.y1 - a.y0) * ky }, g.caja);
        const sx = r.width / g.W0, sy = r.height / g.H0;
        const vis = corta({ x: r.left + per.x * sx, y: r.top + per.y * sy, w: per.w * sx, h: per.h * sy }, recorteVisible);
        // parte que se ve (lienzo y cajas que recortan), en coordenadas del elemento
        const lienzo = corta({ x: (recorteVisible.x - r.left) / sx, y: (recorteVisible.y - r.top) / sy, w: recorteVisible.w / sx, h: recorteVisible.h / sy }, { x: 0, y: 0, w: g.W0, h: g.H0 });
        out.push({ el, tag, capa: c.capa, url: c.url, nombre: nombreUrl(c.url), opaca: a.opaca, g, per, area: vis.w * vis.h, lienzo, sx, sy });
      }
    }
    return out;
  }
  // esconder una foto y lo que solo la enmarcaba (cajas sin texto ni otras imágenes)
  function escondeFoto(w, h) {
    const d = w.document, el = h.el, AREA = w.innerWidth * w.innerHeight;
    const esconde = (e) => { e.style.visibility = 'hidden'; (w.__fotoEscondidos = w.__fotoEscondidos || []).push(e); };
    const conTexto = (e) => /[\p{L}\p{N}]/u.test((e.innerText || e.textContent || '').trim());
    const r0 = el.getBoundingClientRect();
    if (h.capa >= 0) {
      const cs = w.getComputedStyle(el), l = listaCSS(cs.backgroundImage);
      l[h.capa] = 'none';
      const quedan = l.some((x) => x !== 'none');
      if (quedan || conTexto(el) || el.querySelector('img,svg,canvas')) { el.style.backgroundImage = l.join(', '); return; }
    }
    esconde(el);
    const otraImagen = (e, fuera) => [e, ...e.querySelectorAll('*')].some((x) => {
      if (x === fuera || fuera.contains(x) || x.style.visibility === 'hidden') return false;
      if (/^(IMG|CANVAS|VIDEO)$/i.test(x.tagName)) return true;
      if (x.tagName.toLowerCase() === 'svg' && x.getBoundingClientRect().width > 30) return true;
      const b = w.getComputedStyle(x).backgroundImage; return !!b && b.includes('url(') && !listaCSS(b).every((y) => !y.startsWith('url(') || G.esPersona(nombreUrl(urlDe(y))));
    });
    // hacia arriba: marcos, sombras y cajas que solo tenían la foto
    let hijo = el;
    for (let p = el.parentElement; p && p !== d.body; hijo = p, p = p.parentElement) {
      const r = p.getBoundingClientRect();
      if (r.width * r.height > AREA * 0.5 || conTexto(p) || otraImagen(p, hijo)) break;
      esconde(p);
    }
    // al lado: cajas sin texto del mismo tamaño que la foto (marco, sombra o borde puestos encima o debajo)
    const io = (a, b) => { const x = Math.max(0, Math.min(a.right, b.right) - Math.max(a.left, b.left)) * Math.max(0, Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top)); return x / Math.max(1, a.width * a.height + b.width * b.height - x); };
    for (const s of el.parentElement ? el.parentElement.children : []) {
      if (s === el || s.style.visibility === 'hidden' || conTexto(s) || otraImagen(s, el)) continue;
      if (io(s.getBoundingClientRect(), r0) > 0.8) esconde(s);
    }
  }
  // poner una imagen (var CSS con su dataURL) en el hueco h, en el rectángulo local R; debajo, opcionalmente, otra capa
  function pintaFoto(w, h, varFoto, R, debajo) {
    const el = h.el, cs = w.getComputedStyle(el);
    const capa = { img: 'var(' + varFoto + ')', size: R.w.toFixed(1) + 'px ' + R.h.toFixed(1) + 'px', pos: R.x.toFixed(1) + 'px ' + R.y.toFixed(1) + 'px' };
    const nuevas = [capa].concat(debajo ? [debajo] : []);
    let L;
    if (h.capa < 0) {
      // <img>: se queda con su tamaño, sin imagen propia (pixel transparente con nombre de recorte) y la foto de fondo
      el.style.width = cs.width; el.style.height = cs.height;
      el.setAttribute('src', TRANSPARENTE.replace(/^data:image\/png/, 'data:image/png;n=cut_usuario.png'));
      L = { img: [], size: [], pos: [], rep: [], org: [], clip: [] }; h.capa = 0;
    } else {
      const n = listaCSS(cs.backgroundImage).length;
      L = { img: listaCSS(cs.backgroundImage), size: ciclo(listaCSS(cs.backgroundSize), n), pos: ciclo(listaCSS(cs.backgroundPosition), n), rep: ciclo(listaCSS(cs.backgroundRepeat), n), org: ciclo(listaCSS(cs.backgroundOrigin), n), clip: ciclo(listaCSS(cs.backgroundClip), n) };
      for (const k in L) L[k].splice(h.capa, 1);
    }
    nuevas.forEach((c, j) => { L.img.splice(h.capa + j, 0, c.img); L.size.splice(h.capa + j, 0, c.size); L.pos.splice(h.capa + j, 0, c.pos); L.rep.splice(h.capa + j, 0, 'no-repeat'); L.org.splice(h.capa + j, 0, 'border-box'); L.clip.splice(h.capa + j, 0, 'border-box'); });
    el.style.backgroundImage = L.img.join(', '); el.style.backgroundSize = L.size.join(', '); el.style.backgroundPosition = L.pos.join(', ');
    el.style.backgroundRepeat = L.rep.join(', '); el.style.backgroundOrigin = L.org.join(', '); el.style.backgroundClip = L.clip.join(', ');
  }
  // encajar una imagen (iw×ih) en T: contenida; ancla 'abajo' o 'centro'
  function encaja(iw, ih, T, ancla) {
    const s = Math.min(T.w / iw, T.h / ih), w = iw * s, h = ih * s;
    return { x: T.x + (T.w - w) / 2, y: ancla === 'abajo' ? T.y + T.h - h : T.y + (T.h - h) * 0.55, w, h };
  }
  const FOTO_CACHE = new Map();
  const cacheFoto = (k, f) => { if (!FOTO_CACHE.has(k)) FOTO_CACHE.set(k, f().catch((e) => { FOTO_CACHE.delete(k); throw e; })); return FOTO_CACHE.get(k); };
  const medidas = (src) => imagen(src).then((i) => ({ w: i.naturalWidth, h: i.naturalHeight }));
  const conNombre = (d, n) => String(d).replace(/^data:([^;,]+)(;n=[^;,]+)?/, 'data:$1;n=' + n);
  const hashTxt = (s) => { let h = 7; for (const c of String(s)) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h; };
  async function aplicaFoto(w, pz, datos, conEjemplo) {
    let modo = datos.fotoModo;
    if (!datos.foto && !datos.fotoRecorte && modo !== 'ninguna') modo = conEjemplo ? 'ejemplo' : 'ninguna';
    if (!modo) modo = 'recorte';
    if (modo === 'ejemplo') return null;
    const hs = await huecosFoto(w);
    if (!hs.length) return null;
    // persona principal: la foto que más se ve
    const por = new Map(); for (const h of hs) por.set(h.nombre, (por.get(h.nombre) || 0) + h.area);
    const principal = [...por].sort((a, b) => b[1] - a[1])[0][0];
    const info = { modo, huecos: hs.length, principal, personas: por.size };
    const tipo = datos.fotoTipo === 'equipo' ? 'equipo' : 'jugador';
    let F = null, original = null, recorte = null, cuadro = null, aviso = null;
    if (modo !== 'ninguna') {
      try {
        F = await cargaFotos();
        original = await cacheFoto('o|' + (datos.foto || datos.fotoRecorte), () => F.comprimir(datos.foto || datos.fotoRecorte, { max: 1400, calidad: 0.86 }).then((r) => ({ src: r.jpg, w: r.w, h: r.h })));
        if (modo === 'recorte') {
          try {
            recorte = datos.fotoRecorte ? await cacheFoto('r|' + datos.fotoRecorte, async () => Object.assign({ src: datos.fotoRecorte }, await medidas(datos.fotoRecorte)))
              : await cacheFoto('c|' + tipo + '|' + datos.foto, () => F.recortar(datos.foto, { tipo }).then((r) => ({ src: r.png, w: r.w, h: r.h })));
          } catch (e) { modo = 'cuadro'; aviso = 'No se pudo quitar el fondo: va en un cuadro'; }
        }
      } catch (e) { modo = 'ninguna'; aviso = 'No se pudo usar la foto'; }
    }
    info.modo = modo; if (aviso) info.aviso = aviso;
    const raiz = w.document.documentElement.style;
    // «Sin foto» y la persona ocupaba mucho: en su sitio va el escudo del club (si lo hay y no sale ya grande)
    if (modo === 'ninguna') {
      const hp = hs.filter((h) => h.nombre === principal).sort((a, b) => b.area - a.area)[0];
      // con el ejemplo (miniaturas «sin foto»), el escudo del club de ejemplo
      let dr = datos;
      if (!datos.escudo && conEjemplo && pz.ejemplo && typeof pz.ejemplo.escudo === 'string' && /^r\//.test(pz.ejemplo.escudo)) { try { dr = Object.assign({}, datos, { escudo: await aData(U(pz.ejemplo.escudo), 'escudo_ejemplo.png') }); } catch (e) { /* sin escudo */ } }
      // 14/12/2026: el escudo va CENTRADO y con acabado (lib/escudo_sf.js): busca sitio, recoloca lo del estilo solo en
      // «Sin foto» y esconde las personas; si no hay sitio, lo deja todo como estaba y va en el hueco, como antes
      let rel = false;
      try {
        const E = await cargaEscudoSF();
        const r = await E.colocar(w, pz, dr, { personas: hs.map((h) => h.el), esconde: () => { for (const h of hs) escondeFoto(w, h); } });
        if (r) { w.__relleno = r; info.relleno = 'escudo'; return info; }
      } catch (e) { info.avisoEscudo = String(e && e.message || e); }
      if (!rel) rel = await rellenoEscudo(w, pz, dr, hp);
      if (rel) {
        info.relleno = 'escudo';
        for (const h of hs) if (h !== hp) escondeFoto(w, h);
        return info;
      }
    }
    const angulo = [-2.6, 2.2, -1.6, 2.8, -2.2, 1.8][hashTxt(pz.id) % 6];
    for (const h of hs) {
      if (modo === 'ninguna' || h.nombre !== principal) { escondeFoto(w, h); continue; }
      const L = h.lienzo;
      if (h.opaca) {
        // hueco de foto con fondo (el diseño ya la enmarca): se rellena igual que el ejemplo
        const D = h.g.d;
        if (modo === 'recorte') {
          if (!raiz.getPropertyValue('--gfu')) raiz.setProperty('--gfu', 'url("' + conNombre(recorte.src, 'cut_usuario.png') + '")');
          if (!raiz.getPropertyValue('--gfs')) raiz.setProperty('--gfs', 'url("' + await aData(U(/papel/.test(h.nombre) ? 'r/fotos_tex_papel.jpg.webp' : 'r/fotos_px_14460275_estadio_noche.jpg.webp'), 'fondo_sustituto.jpg') + '")');
          const V = corta(corta(D, h.g.caja), L), T = { x: V.x + V.w * 0.04, y: V.y + V.h * 0.1, w: V.w * 0.92, h: V.h * 0.9 };
          pintaFoto(w, h, '--gfu', encaja(recorte.w, recorte.h, T, 'abajo'), { img: 'var(--gfs)', size: D.w.toFixed(1) + 'px ' + D.h.toFixed(1) + 'px', pos: D.x.toFixed(1) + 'px ' + D.y.toFixed(1) + 'px' });
        } else {
          if (!raiz.getPropertyValue('--gfo')) raiz.setProperty('--gfo', 'url("' + conNombre(original.src, 'foto_usuario.jpg') + '")');
          const V = corta(D, h.g.caja), ra = (original.w / original.h) / (V.w / V.h);
          if (ra > 0.6 && ra < 1.9) {
            // forma parecida: la foto rellena el hueco (como el ejemplo), la cara hacia arriba
            const s = Math.max(V.w / original.w, V.h / original.h), fw = original.w * s, fh = original.h * s;
            pintaFoto(w, h, '--gfo', { x: V.x + (V.w - fw) / 2, y: V.y + (V.h - fh) * 0.3, w: fw, h: fh });
          } else {
            // forma distinta (foto de equipo en un hueco alto): entera, sobre ella misma difuminada
            if (!raiz.getPropertyValue('--gfb')) raiz.setProperty('--gfb', 'url("' + conNombre(await cacheFoto('b|' + original.src, () => F.difuminada(original.src, 260)), 'foto_fondo.jpg') + '")');
            const s = Math.max(V.w / original.w, V.h / original.h);
            pintaFoto(w, h, '--gfo', encaja(original.w, original.h, V, 'centro'), { img: 'var(--gfb)', size: (original.w * s).toFixed(1) + 'px ' + (original.h * s).toFixed(1) + 'px', pos: (V.x + (V.w - original.w * s) / 2).toFixed(1) + 'px ' + (V.y + (V.h - original.h * s) / 2).toFixed(1) + 'px' });
          }
        }
        continue;
      }
      // hueco de recorte (persona sin fondo encima del diseño): donde se veía la persona del ejemplo
      let T = corta(h.per, L);
      if (T.w < 8 || T.h < 8) { escondeFoto(w, h); continue; }
      if (modo === 'recorte') {
        if (!raiz.getPropertyValue('--gfu')) raiz.setProperty('--gfu', 'url("' + conNombre(recorte.src, 'cut_usuario.png') + '")');
        const ua = recorte.w / recorte.h;
        if (ua > T.w / T.h * 1.1) {
          // foto apaisada (equipo) en un hueco alto: puede ensancharse hasta el ancho del elemento y del lienzo
          const C = corta(h.g.caja, L), nw = Math.min(C.w, Math.max(T.w, T.h * ua)), cx = Math.min(Math.max(T.x + T.w / 2, C.x + nw / 2), C.x + C.w - nw / 2);
          T = { x: cx - nw / 2, y: T.y, w: nw, h: T.h };
        }
        pintaFoto(w, h, '--gfu', encaja(recorte.w, recorte.h, T, 'abajo'));
      } else {
        if (!cuadro) {
          const c = await cacheFoto('q|' + angulo + '|' + original.src, () => F.cuadro(original.src, { angulo, borde: '#ffffff', max: 1000 }));
          cuadro = { src: c.png, w: c.w, h: c.h };
          raiz.setProperty('--gfc', 'url("' + conNombre(cuadro.src, 'cut_usuario_cuadro.png') + '")');
        }
        // el cuadro entero a la vista: dentro de la persona del ejemplo y del lienzo, con margen
        const V = T, m = Math.min(V.w, V.h) * 0.04;
        const T2 = { x: V.x + m, y: V.y + m, w: V.w - 2 * m, h: V.h - 2 * m };
        const R = encaja(cuadro.w, cuadro.h, T2, 'centro');
        pintaFoto(w, h, '--gfc', R);
      }
    }
    return info;
  }
  G._huecosFoto = huecosFoto;
  // escudo del club teñido (blanco sobre oscuro, color del club sobre claro) en el hueco de la persona principal
  async function rellenoEscudo(w, pz, datos, hp) {
    // la versión en color del escudo (si la web la manda) va tal cual en este hueco grande; si no, la de una tinta
    const esc = typeof datos.escudoColor === 'string' && datos.escudoColor.length > 40 ? datos.escudoColor : datos.escudo;
    if (!hp || !esc || typeof esc !== 'string' || esc === TRANSPARENTE) return false;
    const W = w.innerWidth, H = w.innerHeight;
    if (hp.area < W * H * 0.08) return false;
    // ¿ya hay un escudo grande a la vista?
    const pref = String(datos.escudo || esc).slice(0, 120);
    for (const e of w.document.body.querySelectorAll('*')) {
      const src = e.tagName === 'IMG' ? e.getAttribute('src') || '' : '', bg = w.getComputedStyle(e).backgroundImage || '';
      if (!(src.startsWith(pref) || bg.includes(pref) || /escudo/i.test(nombreUrl(src)))) continue;
      const r = e.getBoundingClientRect(); if (r.width * r.height > W * H * 0.03 && w.getComputedStyle(e).visibility !== 'hidden') return false;
    }
    // color de lo que hay detrás: primero lo que se ve en el centro del hueco (marco de papel, tarjeta…), luego los padres
    let lum = null;
    const lumDe = (e) => {
      const cs = w.getComputedStyle(e);
      if (cs.visibility === 'hidden' || +cs.opacity < 0.3) return null;
      const u = ((cs.backgroundImage || '').match(/url\("?([^")]+)"?\)/) || [])[1] || '', n = nombreUrl(u) + ' ' + u.slice(0, 200);
      if (/papel|paper|crema|carton|cartulina|blanco|white/i.test(n)) return 0.85;
      const c = (cs.backgroundColor.match(/[\d.]+/g) || []).map(Number);
      if (c.length >= 3 && (c.length < 4 || c[3] > 0.5)) return (0.299 * c[0] + 0.587 * c[1] + 0.114 * c[2]) / 255;
      return null;
    };
    try {
      const r = hp.el.getBoundingClientRect(), V0 = corta(hp.per, hp.lienzo), kx = r.width / Math.max(1, hp.el.offsetWidth), ky = r.height / Math.max(1, hp.el.offsetHeight);
      const x = r.left + (V0.x + V0.w / 2) * kx, y = r.top + (V0.y + V0.h / 2) * ky;
      for (const e of w.document.elementsFromPoint(x, y)) { if (e === hp.el || e === w.document.documentElement) continue; lum = lumDe(e); if (lum != null) break; }
    } catch (e) { lum = null; }
    for (let e = hp.el; e && lum == null; e = e.parentElement) {
      const c = (w.getComputedStyle(e).backgroundColor.match(/[\d.]+/g) || []).map(Number);
      if (c.length >= 3 && (c.length < 4 || c[3] > 0.5)) lum = (0.299 * c[0] + 0.587 * c[1] + 0.114 * c[2]) / 255;
    }
    if (lum == null) { const c = (w.getComputedStyle(w.document.body).backgroundColor.match(/[\d.]+/g) || [0, 0, 0]).map(Number); lum = c.length >= 4 && c[3] === 0 ? 0 : (0.299 * c[0] + 0.587 * c[1] + 0.114 * c[2]) / 255; }
    const vivo = /^#[0-9a-f]{6}$/i.test(datos['colores.vivo'] || '') ? datos['colores.vivo'] : (pz.ejemplo && pz.ejemplo['colores.vivo']) || '#222222';
    // sobre claro, el principal solo si es bastante oscuro para leerse (un amarillo o un celeste no): si no, el oscuro o casi negro
    const osc = /^#[0-9a-f]{6}$/i.test(datos['colores.oscuro'] || '') ? datos['colores.oscuro'] : '#161616';
    const tinta = lum < 0.55 ? '#ffffff' : okDe(vivo)[0] <= 0.62 ? vivo : okDe(osc)[0] <= 0.5 ? osc : '#161616';
    let im; try { im = await imagen(esc); } catch (e) { return false; }
    const k = Math.min(1, 700 / Math.max(im.naturalWidth, im.naturalHeight)), c = document.createElement('canvas');
    c.width = Math.max(1, Math.round(im.naturalWidth * k)); c.height = Math.max(1, Math.round(im.naturalHeight * k));
    const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(im, 0, 0, c.width, c.height);
    // escudo EN COLOR (opción «color» de lib/escudo.js, 15/12/2026): se pone tal cual; solo los de una tinta se tiñen
    let enColor = false;
    try { const px = g.getImageData(0, 0, c.width, c.height).data; let op = 0, viv = 0; for (let i = 0; i < px.length; i += 16) { if (px[i + 3] < 128) continue; op++; if (Math.max(px[i], px[i + 1], px[i + 2]) - Math.min(px[i], px[i + 1], px[i + 2]) > 60) viv++; } enColor = op > 0 && viv / op > 0.08; } catch (e) { enColor = false; }
    if (!enColor) { g.globalCompositeOperation = 'source-in'; g.fillStyle = tinta; g.globalAlpha = 0.94; g.fillRect(0, 0, c.width, c.height); }
    w.document.documentElement.style.setProperty('--gfe', 'url("' + conNombre(c.toDataURL('image/png'), 'cut_escudo_relleno.png') + '")');
    // centrado en el hueco que se ve (no en la persona, que suele ir a un lado); si el hueco ocupa casi todo el ancho,
    // centrado en la pieza
    const V = corta(hp.per, hp.lienzo), Lz = hp.lienzo, rr = hp.el.getBoundingClientRect(), kx = rr.width / Math.max(1, hp.el.offsetWidth) || 1;
    let cx = Lz.x + Lz.w / 2;
    if (Lz.w * kx >= W * 0.8) cx = (W / 2 - rr.left) / kx;
    const tw = Math.min(V.w * 0.62, Lz.w * 0.8), T = { x: cx - tw / 2, y: V.y + V.h * 0.22, w: tw, h: V.h * 0.5 };
    const E = encaja(c.width, c.height, T, 'centro');
    pintaFoto(w, hp, '--gfe', E);
    // para comprobar el centrado: caja del escudo y del hueco en la pieza
    w.__relleno = { cx: rr.left + (E.x + E.w / 2) * kx, hueco: rr.left + (Lz.x + Lz.w / 2) * kx, anchoHueco: Lz.w * kx, W };
    return true;
  }

  // ── foto de jugador en plantillas SIN hueco de foto (13/12/2026) ──
  // La foto va POR DETRÁS de lo que hay (textos, tarjetas, escudos) y por delante del fondo, pero la CARA tiene que
  // quedar libre: sin nada encima en la parte final de la animación (50 %, 75 % y 100 %). Recortada: pegada abajo.
  // En un cuadro: donde quepa. Aparece con un fundido al 45 %. Si no hay sitio para una foto digna, no se pone.
  function ocupacion(w, W, H, tiempos) {
    const g = w.__grada, C = 20, nx = Math.ceil(W / C), ny = Math.ceil(H / C), occ = new Uint8Array(nx * ny), d = w.document;
    const marca = (q, pad) => {
      const a = Math.max(0, Math.floor((q.left - pad) / C)), b = Math.min(nx - 1, Math.floor((q.right + pad) / C)), c = Math.max(0, Math.floor((q.top - pad) / C)), e = Math.min(ny - 1, Math.floor((q.bottom + pad) / C));
      for (let y = c; y <= e; y++) for (let x = a; x <= b; x++) occ[y * nx + x] = 1;
    };
    const ops = new Map(), opa = (e) => { if (!e || e === d.documentElement) return 1; if (ops.has(e)) return ops.get(e); const v = +w.getComputedStyle(e).opacity * opa(e.parentElement); ops.set(e, v); return v; };
    const alfa = (c) => { const v = (String(c).match(/[\d.]+/g) || []).map(Number); return v.length >= 4 ? v[3] : v.length ? 1 : 0; };
    let fondos = [], contenido = [];
    const t0 = g.tl.time(); g.tl.pause();
    tiempos.forEach((t, ti) => {
      g.tl.seek(t, false); ops.clear();
      const ultimo = ti === tiempos.length - 1;
      for (const el of d.body.querySelectorAll('*')) {
        if (el.hasAttribute('data-foto-extra')) continue;
        const cs = w.getComputedStyle(el);
        if (cs.display === 'none' || cs.visibility === 'hidden' || /^(SCRIPT|STYLE|PRE)$/.test(el.tagName) || +cs.zIndex >= 2147483000) continue;
        const o = opa(el); if (o < 0.08) continue;
        const r = el.getBoundingClientRect();
        if (r.width < 1 || r.height < 1 || r.right < 0 || r.bottom < 0 || r.left > W || r.top > H) continue;
        const area = r.width * r.height;
        if (area > W * H * 0.45) { if (ultimo) fondos.push(el); continue; }
        let ocupa = false;
        if ([...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim())) {
          // letras fantasma (contorno o casi transparentes) son fondo
          const recortado = /text/.test(cs.webkitBackgroundClip || '') || /text/.test(cs.backgroundClip || '');
          const fantasma = !recortado && o * Math.max(alfa(cs.color), parseFloat(cs.webkitTextStrokeWidth) > 0 ? 0.25 * alfa(cs.webkitTextStrokeColor) : 0) < 0.35;
          if (!fantasma) { const rg = d.createRange(); rg.selectNodeContents(el); for (const q of rg.getClientRects()) if (q.width > 1 && q.height > 1) { marca(q, 10); ocupa = true; } }
        }
        // barras y tarjetas pintadas con degradado también cuentan (las capas grandes de degradado, no: son fondo)
        const bg = alfa(cs.backgroundColor) * o > 0.25 || (/gradient\(/.test(cs.backgroundImage || '') && area < W * H * 0.2), im = /url\(/.test(cs.backgroundImage || '') || /^(IMG|svg|CANVAS|VIDEO)$/i.test(el.tagName);
        // líneas y pistas de barras (finas, aunque sean semitransparentes) y bordes visibles
        const fina = Math.min(r.width, r.height) < 14 && Math.max(r.width, r.height) > 40 && (alfa(cs.backgroundColor) * o > 0.08 || /gradient\(/.test(cs.backgroundImage || ''));
        const borde = ['Top', 'Bottom', 'Left', 'Right'].some((k) => parseFloat(cs['border' + k + 'Width']) >= 1 && alfa(cs['border' + k + 'Color']) * o > 0.15 && cs['border' + k + 'Style'] !== 'none');
        if (((bg || im) && o > 0.3) || fina || borde) { marca(r, 6); ocupa = true; }
        if (ocupa && ultimo) contenido.push(el);
      }
    });
    g.tl.seek(t0, false);
    return { occ, nx, ny, C, fondos, contenido };
  }
  // dónde está la cabeza en la foto (proporciones): primeras filas con algo opaco
  async function cabezaDe(src, cuadro) {
    if (cuadro) return { x: 0.15, y: 0.05, w: 0.7, h: 0.55 };
    const i = await imagen(src), k = 120 / Math.max(i.naturalWidth, i.naturalHeight), c = document.createElement('canvas');
    c.width = Math.max(1, Math.round(i.naturalWidth * k)); c.height = Math.max(1, Math.round(i.naturalHeight * k));
    const g = c.getContext('2d'); g.drawImage(i, 0, 0, c.width, c.height); const a = g.getImageData(0, 0, c.width, c.height).data;
    let top = 0; find: for (; top < c.height; top++) for (let x = 0; x < c.width; x++) if (a[(top * c.width + x) * 4 + 3] > 128) break find;
    const hh = Math.round(Math.min(c.height, c.width * 1.1) * 0.34); let x0 = c.width, x1 = 0;
    for (let y = top; y < Math.min(c.height, top + hh * 0.75); y++) for (let x = 0; x < c.width; x++) if (a[(y * c.width + x) * 4 + 3] > 128) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); }
    if (x1 <= x0) return { x: 0.25, y: 0, w: 0.5, h: 0.3 };
    const mx = (x1 - x0) * 0.15;
    return { x: Math.max(0, x0 - mx) / c.width, y: top / c.height, w: Math.min(c.width, x1 - x0 + 2 * mx) / c.width, h: Math.min(1, hh / c.height + 0.04) };
  }
  async function fotoExtra(w, pz, datos) {
    const modo = datos.fotoModo || 'recorte';
    if (modo === 'ninguna' || (!datos.foto && !datos.fotoRecorte) || !w.__grada || G.fotosDe(pz).length) return null;
    const W = pz.w, H = pz.h, tipo = datos.fotoTipo === 'equipo' ? 'equipo' : 'jugador';
    let img = null, aviso = null, m = modo;
    try {
      const F = await cargaFotos();
      if (m === 'recorte') {
        try {
          img = datos.fotoRecorte ? await cacheFoto('r|' + datos.fotoRecorte, async () => Object.assign({ src: datos.fotoRecorte }, await medidas(datos.fotoRecorte)))
            : await cacheFoto('c|' + tipo + '|' + datos.foto, () => F.recortar(datos.foto, { tipo }).then((r) => ({ src: r.png, w: r.w, h: r.h })));
        } catch (e) { m = 'cuadro'; aviso = 'No se pudo quitar el fondo: va en un cuadro'; }
      }
      if (m === 'cuadro') {
        const angulo = [-2.6, 2.2, -1.6, 2.8, -2.2, 1.8][hashTxt(pz.id) % 6];
        const c = await cacheFoto('q|' + angulo + '|' + (datos.foto || datos.fotoRecorte), () => F.cuadro(datos.foto || datos.fotoRecorte, { angulo, borde: '#ffffff', max: 1000 }));
        img = { src: c.png, w: c.w, h: c.h };
      }
    } catch (e) { return { modo: 'ninguna', extra: true, aviso: 'No se pudo usar la foto' }; }
    const g = w.__grada, dur = g.dur, O = ocupacion(w, W, H, [0.5, 0.75, 1].map((k) => k * dur));
    const cab = await cabezaDe(img.src, m === 'cuadro'), ar = img.w / img.h;
    // máscara de la foto (dónde hay jugador de verdad), para que nada pise el cuerpo
    const MK = await (async () => {
      if (m === 'cuadro') return null;
      try {
        const i = await imagen(img.src), mw = 64, mh = Math.max(1, Math.round(64 * i.naturalHeight / i.naturalWidth)), cv = document.createElement('canvas');
        cv.width = mw; cv.height = mh; const cx = cv.getContext('2d'); cx.drawImage(i, 0, 0, mw, mh);
        const px = cx.getImageData(0, 0, mw, mh).data, a = new Uint8Array(mw * mh); for (let k = 0; k < a.length; k++) a[k] = px[k * 4 + 3] > 60 ? 1 : 0;
        return { a, mw, mh };
      } catch (x) { return null; }
    })();
    // cuánto del cuerpo (en proporción de la foto) queda bajo un rectángulo
    const bajoCuerpo = (c, r) => {
      if (!MK) return 1;
      const x0 = Math.max(0, Math.floor((r.left - c.x) / c.pw * MK.mw)), x1 = Math.min(MK.mw - 1, Math.floor((r.right - c.x) / c.pw * MK.mw)), y0 = Math.max(0, Math.floor((r.top - c.y) / c.ph * MK.mh)), y1 = Math.min(MK.mh - 1, Math.floor((r.bottom - c.y) / c.ph * MK.mh));
      let n = 0; for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) n += MK.a[y * MK.mw + x];
      return n;
    };
    const libre = (x, y, ww, hh) => {
      const a = Math.max(0, Math.floor(x / O.C)), b = Math.min(O.nx - 1, Math.floor((x + ww) / O.C)), c = Math.max(0, Math.floor(y / O.C)), e = Math.min(O.ny - 1, Math.floor((y + hh) / O.C));
      for (let yy = c; yy <= e; yy++) for (let xx = a; xx <= b; xx++) if (O.occ[yy * O.nx + xx]) return false;
      return true;
    };
    const tapado = (x, y, ww, hh) => { let n = 0; const a = Math.max(0, Math.floor(x / O.C)), b = Math.min(O.nx - 1, Math.floor((x + ww) / O.C)), c = Math.max(0, Math.floor(y / O.C)), e = Math.min(O.ny - 1, Math.floor((y + hh) / O.C)); for (let yy = c; yy <= e; yy++) for (let xx = a; xx <= b; xx++) n += O.occ[yy * O.nx + xx]; return n / Math.max(1, (b - a + 1) * (e - c + 1)); };
    const cands = [];
    for (let ph = H * 0.62; ph >= H * 0.27; ph *= 0.93) {
      const pw = ph * ar; if (pw > W * 0.92) continue;
      const ys = m === 'recorte' ? [H - ph] : [...Array(24).keys()].map((k) => H * 0.04 + k * (H * 0.92 - ph) / 23).filter((y) => y + ph <= H * 0.97);
      for (const y of ys) for (let x = W * 0.02; x + pw <= W * 0.98; x += W * 0.02) {
        const f = { x: x + cab.x * pw, y: y + cab.y * ph, w: cab.w * pw, h: cab.h * ph };
        if (f.y < H * 0.03 || !libre(f.x, f.y, f.w, f.h)) continue;
        const tp = tapado(x, y, pw, ph);
        cands.push({ x, y, pw, ph, ocupado: tp > 0, nota: ph / H - 0.6 * tp - 0.15 * Math.abs(x + pw / 2 - W / 2) / W });
      }
    }
    cands.sort((a, b) => b.nota - a.nota);
    if (!cands.length) return { modo: 'ninguna', extra: true, sinHueco: true, aviso: 'Este diseño no tiene sitio para la foto' };
    // dónde va en el HTML: justo detrás de lo primero que es contenido (encima del último fondo grande)
    const d = w.document, e = d.createElement('img');
    e.setAttribute('data-foto-extra', ''); e.alt = '';
    e.src = conNombre(img.src, m === 'recorte' ? 'cut_usuario.png' : 'cut_usuario_cuadro.png');
    try { await e.decode(); } catch (x) { /* sigue */ }
    const ultimoFondo = O.fondos.filter((f) => f !== d.body && !f.contains(O.contenido[0] || null)).pop();
    const coloca = (c, z) => {
      e.style.cssText = `position:fixed;left:${c.x.toFixed(1)}px;top:${c.y.toFixed(1)}px;width:${c.pw.toFixed(1)}px;height:${c.ph.toFixed(1)}px;z-index:${z};margin:0;max-width:none;max-height:none;opacity:1;transform:none`;
      if (ultimoFondo && ultimoFondo.parentElement) ultimoFondo.after(e); else d.body.insertBefore(e, d.body.firstChild);
      // si algún padre tiene transformación, «fixed» va respecto a él: se corrige con lo que mide
      const r = e.getBoundingClientRect();
      if (Math.abs(r.left - c.x) > 1 || Math.abs(r.top - c.y) > 1 || Math.abs(r.width - c.pw) > 1) {
        const k = c.pw / Math.max(1, r.width);
        e.style.left = (c.x + (c.x - r.left) * k).toFixed(1) + 'px'; e.style.top = (c.y + (c.y - r.top) * k).toFixed(1) + 'px';
        e.style.width = (c.pw * k).toFixed(1) + 'px'; e.style.height = (c.ph * k).toFixed(1) + 'px';
      }
    };
    // comprobación: la cara se ve (nada encima) y lo que pisa la foto queda por encima de ella
    // ¿este elemento tapa lo que hay debajo? (fondo de color, imagen o letras que se ven)
    const pinta = (q) => {
      if (q === d.body || q === d.documentElement) return false;
      const cs = w.getComputedStyle(q); if (+cs.opacity < 0.25) return false;
      // capas de textura por encima de todo (grano, luz, papel): se ven a través, no tapan
      const r = q.getBoundingClientRect();
      if (r.width * r.height > W * H * 0.45 && (cs.mixBlendMode !== 'normal' || +cs.opacity < 0.75)) return false;
      const v = (cs.backgroundColor.match(/[\d.]+/g) || []).map(Number);
      if (v.length >= 3 && (v.length < 4 || v[3] > 0.35)) return true;
      if (/url\(/.test(cs.backgroundImage || '') || /^(IMG|CANVAS|VIDEO)$/i.test(q.tagName)) return true;
      if (/gradient\(/.test(cs.backgroundImage || '') && r.width * r.height < W * H * 0.2) return true;
      return false;
    };
    const comprueba = (c) => {
      const pe = d.createElement('style'); pe.textContent = '*{pointer-events:auto!important}'; d.head.appendChild(pe);
      try {
        const encima = (x, y) => { const l = d.elementsFromPoint(x, y).filter((q) => q === e || !(+w.getComputedStyle(q).zIndex >= 2147483000)); return l; };
        for (const [fx, fy] of [[0.5, 0.35], [0.3, 0.5], [0.7, 0.5], [0.5, 0.8]]) {
          const l = encima(c.x + (cab.x + cab.w * fx) * c.pw, c.y + (cab.y + cab.h * fy) * c.ph);
          const i = l.indexOf(e); if (i < 0) return false;
          if (l.slice(0, i).some((q) => O.contenido.includes(q) || O.contenido.some((k) => k.contains(q)) || pinta(q))) return false;
        }
        for (const el of O.contenido) {
          const r = el.getBoundingClientRect(), ix = Math.max(r.left, c.x), iy = Math.max(r.top, c.y), ax = Math.min(r.right, c.x + c.pw), ay = Math.min(r.bottom, c.y + c.ph);
          if (ax - ix < 4 || ay - iy < 4) continue;
          // la cara (con un margen) no la toca nada, ni siquiera de lado
          const fx0 = c.x + (cab.x - cab.w * 0.15) * c.pw, fy0 = c.y + (cab.y - cab.h * 0.1) * c.ph, fx1 = c.x + (cab.x + cab.w * 1.15) * c.pw, fy1 = c.y + (cab.y + cab.h * 1.1) * c.ph;
          if (Math.min(r.right, fx1) - Math.max(r.left, fx0) > 2 && Math.min(r.bottom, fy1) - Math.max(r.top, fy0) > 2) return false;
          // nada solapado: ningún texto, cifra o barra encima del cuerpo del jugador (solo puede rozar el borde)
          if (MK ? bajoCuerpo(c, r) >= 2 : true) {
            const bx = Math.max(r.left, c.x + c.pw * 0.18), by = Math.max(r.top, c.y + cab.y * c.ph), bx2 = Math.min(r.right, c.x + c.pw * 0.82), by2 = Math.min(r.bottom, c.y + c.ph);
            const texto = [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim());
            const l2 = encima((ix + ax) / 2, (iy + ay) / 2), ie2 = l2.indexOf(e), ik2 = l2.findIndex((q) => q === el || el.contains(q));
            if (MK && (texto || (ik2 >= 0 && (ie2 < 0 || ik2 < ie2)))) return false;
            if (!MK && (bx2 - bx > 6 && by2 - by > 6 && (bx2 - bx) * (by2 - by) > c.pw * c.ph * 0.0015)) return false;
            if (!MK && bx2 - bx > c.pw * 0.12 && by2 - by > 1) return false; // barras finas que cruzan el cuerpo
          }
          const l = encima((ix + ax) / 2, (iy + ay) / 2), ie = l.indexOf(e), ik = l.findIndex((q) => q === el || el.contains(q));
          if (ie >= 0 && ik >= 0 && ie < ik) return false;
        }
        return true;
      } finally { pe.remove(); }
    };
    const t0 = g.tl.time(); g.tl.pause(); g.tl.seek(dur, false);
    let hecho = null;
    for (const c of cands.slice(0, 40)) {
      coloca(c, 'auto'); if (comprueba(c)) { hecho = c; break; }
      // si la foto entera cae en sitio libre (nada de contenido en ningún momento del final), va por encima
      if (!c.ocupado) { coloca(c, '2147482000'); if (comprueba(c)) { hecho = c; break; } }
      if (hecho) break;
      if (cands.indexOf(c) > 12 && c.ph < cands[0].ph * 0.7) break;
    }
    g.tl.seek(t0, false);
    if (!hecho) { e.remove(); return { modo: 'ninguna', extra: true, sinHueco: true, aviso: 'Este diseño no tiene sitio para la foto' }; }
    w.gsap.set(e, { opacity: 0 });
    g.tl.fromTo(e, { opacity: 0, y: m === 'recorte' ? 50 : 20 }, { opacity: 1, y: 0, duration: 0.7, ease: 'power2.out', immediateRender: false }, dur * 0.45);
    return Object.assign({ modo: m, extra: true, huecos: 1, sitio: { x: hecho.x / W, y: hecho.y / H, w: hecho.pw / W, h: hecho.ph / H } }, aviso ? { aviso } : {});
  }
  G._fotoExtra = fotoExtra; G._ocupacion = ocupacion;

  // ── CONTRASTE de los textos con los colores del club (13/12/2026) ──
  // Cada texto se compara con lo que tiene detrás (lo que se ve en ese punto: caja, degradado, forma SVG o fondo).
  // Si con los colores del club se lee peor que en el ejemplo y no llega a 4.5 (letra pequeña) o 3 (grande, ≥ 40 px
  // en el lienzo), se sube o se baja la LUZ del texto, con el mismo tono. Solo actúa si se han puesto colores del club
  // (mapa con algo: con el ejemplo no cambia nada). Con foto o textura detrás no se toca (no se sabe qué hay).
  function rgbaDe(s) {
    s = String(s || '');
    let m = s.match(/^rgba?\(([^)]+)\)/);
    if (m) { const v = m[1].split(/[\s,/]+/).filter(Boolean).map(Number); return [v[0], v[1], v[2], v.length > 3 ? v[3] : 1]; }
    m = s.match(/^color\(srgb ([^)]+)\)/);
    // color(srgb …) = resultado de un color-mix (casi siempre con un color del club): se marca como «mezcla»
    if (m) { const v = m[1].split(/[\s/]+/).filter(Boolean).map(Number), c = [v[0] * 255, v[1] * 255, v[2] * 255, v.length > 3 ? v[3] : 1]; c.mezcla = true; return c; }
    return null;
  }
  const Yrel = (c) => 0.2126 * lin(c[0]) + 0.7152 * lin(c[1]) + 0.0722 * lin(c[2]);
  const razon = (a, b) => (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
  function contrasteClub(w, mapa) {
    if (!mapa || !mapa.size) return [];
    const d = w.document, W = w.innerWidth, H = w.innerHeight, hechos = [];
    // las capas de fondo (.capa) no reciben el ratón: para mirar qué hay detrás, todas cuentan un momento
    const pe = d.createElement('style'); pe.textContent = '*{pointer-events:auto!important}'; d.head.appendChild(pe);
    try { return contrasteClub1(w, mapa, d, W, H, hechos); } finally { pe.remove(); }
  }
  function contrasteClub1(w, mapa, d, W, H, hechos) {
    // color del ejemplo que había en ese sitio; si no se sabe (dos posibles o una mezcla), NaN → se exige el mínimo WCAG
    const ej = (c) => { if (c.mezcla) return [NaN, NaN, NaN, c[3]]; const k = mapa.get(c.slice(0, 3).map(Math.round).join(',')); return k === '?' ? [NaN, NaN, NaN, c[3]] : k ? k.split(',').map(Number).concat(c[3]) : c; };
    const colores = (s) => [...String(s).matchAll(/rgba?\([^)]+\)|color\(srgb [^)]+\)/g)].map((m) => rgbaDe(m[0])).filter((c) => c && c[3] > 0.4);
    const media = (cl, f) => cl.reduce((s, c) => s + Yrel(f(c)), 0) / cl.length;
    // luz de lo que hay detrás de un punto del texto: [Y con el club, Y en el ejemplo] o null (foto, textura, nada)
    function fondo(el, x, y) {
      const pila = d.elementsFromPoint(x, y);
      for (const e of pila) {
        const cs = w.getComputedStyle(e);
        if (cs.visibility === 'hidden' || +cs.opacity < 0.4) continue;
        // texturas por encima (grano, papel, polvo: con mezcla o casi transparentes) no tapan: se mira lo de debajo
        const velo = (cs.mixBlendMode && cs.mixBlendMode !== 'normal') || +cs.opacity < 0.7;
        // …salvo las que oscurecen mucho (pared o papel en «multiplicar» casi opaco): ahí no se sabe qué luz queda
        if (/url\(/.test(cs.backgroundImage || '') && /multiply|darken|color-burn/.test(cs.mixBlendMode || '') && +cs.opacity >= 0.6) return null;
        if (/^(IMG|CANVAS|VIDEO|image)$/.test(e.tagName)) { if (velo) continue; return null; }
        if (w.SVGGeometryElement && e instanceof w.SVGGeometryElement) {
          const f = rgbaDe(cs.fill); if (f && f[3] > 0.5 && +cs.fillOpacity > 0.5) return [Yrel(f), Yrel(ej(f))];
          continue;
        }
        const recorta = /text/.test(cs.webkitBackgroundClip || cs.backgroundClip || '');
        const bi = cs.backgroundImage;
        if (!recorta && bi && bi !== 'none') {
          if (/url\(/.test(bi)) { if (velo || (cs.backgroundBlendMode && cs.backgroundBlendMode !== 'normal' && rgbaDe(cs.backgroundColor) && rgbaDe(cs.backgroundColor)[3] > 0.5)) { const bc = rgbaDe(cs.backgroundColor); if (!velo && bc) return [Yrel(bc), Yrel(ej(bc))]; continue; } return null; }
          // degradado opaco = fondo; con partes transparentes (viñetas, brillos) es un velo: se mira lo de debajo
          const cl = [...String(bi).matchAll(/rgba?\([^)]+\)|color\(srgb [^)]+\)/g)].map((m) => rgbaDe(m[0])).filter(Boolean);
          if (cl.length && cl.every((c) => c[3] > 0.9)) return [media(cl, (c) => c), media(cl, ej)];
        }
        const bc = rgbaDe(cs.backgroundColor);
        if (!recorta && bc && bc[3] > 0.5) return [Yrel(bc), Yrel(ej(bc))];
      }
      return null;
    }
    for (const el of d.body.querySelectorAll('*')) {
      if (el.closest('svg')) continue;
      if (![...el.childNodes].some((n) => n.nodeType === 3 && /\S/.test(n.textContent))) continue;
      const cs = w.getComputedStyle(el);
      if (cs.visibility === 'hidden' || cs.display === 'none') continue;
      const r = el.getBoundingClientRect();
      if (r.width < 4 || r.height < 4 || r.right < 0 || r.bottom < 0 || r.left > W || r.top > H) continue;
      let tc = rgbaDe(cs.webkitTextFillColor); if (!tc || tc[3] < 0.5) tc = rgbaDe(cs.color);
      // texto con degradado recortado (background-clip:text): cuenta la luz media de sus colores
      let grad = null;
      if (!tc || tc[3] < 0.5) {
        const cl = /text/.test(cs.webkitBackgroundClip || cs.backgroundClip || '') ? colores(cs.backgroundImage) : [];
        if (!cl.length) continue;
        grad = cl; tc = null;
      }
      const ys = [];
      for (const fx of [0.3, 0.5, 0.7]) {
        const x = Math.min(W - 1, Math.max(0, r.left + r.width * fx)), y = Math.min(H - 1, Math.max(0, r.top + r.height / 2));
        const f = fondo(el, x, y); if (f) ys.push(f);
      }
      if (!ys.length) continue;
      ys.sort((a, b) => a[0] - b[0]);
      const [yb, ybEj] = ys[ys.length >> 1], yt = grad ? media(grad, (c) => c) : Yrel(tc), ytEj = grad ? media(grad, ej) : Yrel(ej(tc));
      const rN = razon(yt, yb), rE = isNaN(ytEj) || isNaN(ybEj) ? Infinity : razon(ytEj, ybEj);
      const objetivo = Math.min(parseFloat(cs.fontSize) >= 40 ? 3 : 4.5, rE * 0.95);
      if (rN >= objetivo) continue;
      // letra clara sobre un color vivo de luz media (rojo, naranja, verde del club): se queda blanca y se oscurece solo
      // detrás de ella con una sombra (como en la referencia de Adri), sin cambiar el color del fondo ni el del texto
      if (yt > 0.6 && yt > yb && rN >= 1.6) {
        const px = parseFloat(cs.fontSize) || 20, a = rN < 2.3 ? 0.62 : 0.5;
        el.style.setProperty('filter', ((cs.filter && cs.filter !== 'none') ? cs.filter + ' ' : '') +
          `drop-shadow(0 0 ${(px * 0.2).toFixed(1)}px rgba(0,0,0,${a})) drop-shadow(0 ${(px * 0.04).toFixed(1)}px ${(px * 0.06).toFixed(1)}px rgba(0,0,0,${a}))`);
        hechos.push({ texto: el.textContent.trim().slice(0, 24), antes: +rN.toFixed(2), ejemplo: +rE.toFixed(2), sombra: a });
        continue;
      }
      if (grad) {
        // degradado: se aclara u oscurece entero con un filtro de brillo (mismos colores, otra luz)
        const con = (k) => razon(media(grad, (c) => c.map((v, i) => i < 3 ? Math.min(255, v * k) : v)), yb);
        let k = 1;
        // (un texto ya blanco no se aclara más: entonces se oscurece)
        if (yt > yb && con(4) >= objetivo) { while (k < 4 && con(k) < objetivo) k += 0.1; } else { while (k > 0.1 && con(k) < objetivo) k -= 0.05; }
        if (Math.abs(k - 1) < 0.04) continue;
        el.style.setProperty('filter', ((cs.filter && cs.filter !== 'none') ? cs.filter + ' ' : '') + 'brightness(' + k.toFixed(2) + ')');
        hechos.push({ texto: el.textContent.trim().slice(0, 24), antes: +rN.toFixed(2), ejemplo: +rE.toFixed(2), brillo: +k.toFixed(2) });
        continue;
      }
      // sube o baja la luz del texto (mismo tono y viveza) hasta llegar; se elige el camino más corto
      const t = okDe(tc.slice(0, 3).map(Math.round).join(',')), prueba = (L) => { const C = Math.min(t[1], maxC(L, t[2])); const c = okA(L, C, t[2]).map((v) => Math.min(1, Math.max(0, gam(Math.min(1, Math.max(0, v))))) * 255); return [razon(Yrel(c), yb), c]; };
      let mejor = null;
      for (const dir of [1, -1]) for (let L = t[0]; L >= 0 && L <= 1; L += dir * 0.02) { const [q, c] = prueba(L); if (q >= objetivo) { const dl = Math.abs(L - t[0]); if (!mejor || dl < mejor[0]) mejor = [dl, c]; break; } }
      // texto gris (club blanco y negro): directamente casi blanco o casi negro, el que más se lea
      if (t[1] < ACROMA || !mejor) { const a = prueba(0.97), b = prueba(0.13); mejor = [1, a[0] >= b[0] ? a[1] : b[1]]; }
      const nuevo = 'rgb(' + mejor[1].map(Math.round).join(',') + ')';
      el.style.setProperty('color', nuevo, 'important');
      if (cs.webkitTextFillColor && rgbaDe(cs.webkitTextFillColor) && rgbaDe(cs.webkitTextFillColor)[3] > 0.5) el.style.setProperty('-webkit-text-fill-color', nuevo, 'important');
      hechos.push({ texto: el.textContent.trim().slice(0, 24), antes: +rN.toFixed(2), ejemplo: +rE.toFixed(2), color: nuevo });
    }
    return hechos;
  }

  // ── 2.º COLOR DEL CLUB EN LOS ACENTOS (15/12/2026, Adri: «Diagonal» del club de prueba todo rojo, sin nada de amarillo) ──
  // Si el club tiene un 2.º color vivo de otro tono (segundoVivo), se ve en los ACENTOS: flechitas, rayas, cajitas,
  // etiquetas y textos pequeños que llevan el principal del club. Con el color TAL CUAL (su luz real) y solo si contrasta
  // ≥ 3:1 con lo que tiene detrás (y su contenido con él); si no, ese acento no cambia. El principal sigue mandando: se
  // cambian como mucho grupos que sumen la mitad de lo que pinta el principal, los más pequeños primero, y nunca las
  // cajas con escudo (la del club y la del rival) ni las superficies grandes. Además: lo de dentro de la caja del rival
  // (escudo, texto blanco) pasa a oscuro si no se lee sobre su color.
  async function segundoColor(w, pz, datos, mapa) {
    const CC = coloresClub(pz, datos || {});
    if (!CC.cambia || !mapa) return null;
    const d = w.document, pe = d.createElement('style');
    pe.textContent = '*{pointer-events:auto!important}'; d.head.appendChild(pe);
    let plan;
    try { plan = segundoColor1(w, pz, datos || {}, mapa, CC, d); } finally { pe.remove(); }
    if (plan.decide) {
      // lo de detrás, medido en píxeles (también fotos y texturas); si el navegador no deja leerlos, vale lo calculado
      try { await plan.medir(); } catch (e) { plan.hechos.sinPixeles = String(e && e.message || e).slice(0, 80); }
      plan.decide();
    }
    return plan.hechos;
  }
  function segundoColor1(w, pz, datos, mapa, CC, d) {
    const W = w.innerWidth, H = w.innerHeight, AREA = W * H, hechos = { acentos: [], rival: [] };
    const OSCURO = '#141414', Yosc = Yrel(aRGB(OSCURO));
    const rgbK = (c) => c.slice(0, 3).map(Math.round).join(',');
    const visible = (e) => { const cs = w.getComputedStyle(e); return cs.display !== 'none' && cs.visibility !== 'hidden' && +cs.opacity >= 0.4; };
    const caja = (e) => { const r = e.getBoundingClientRect(); const x0 = Math.max(0, r.left), y0 = Math.max(0, r.top), x1 = Math.min(W, r.right), y1 = Math.min(H, r.bottom); return { r, a: Math.max(0, x1 - x0) * Math.max(0, y1 - y0) }; };
    // color de lo de dentro: textos y escudos/iconos pintados con máscara
    const contenido = (el) => {
      const out = [];
      for (const e of [el, ...el.querySelectorAll('*')]) {
        if (e.closest('svg') && e.tagName !== 'svg') continue;
        const cs = w.getComputedStyle(e);
        if (cs.display === 'none' || cs.visibility === 'hidden') continue;
        if ([...e.childNodes].some((n) => n.nodeType === 3 && /\S/.test(n.textContent))) { let t = rgbaDe(cs.webkitTextFillColor); if (!t || t[3] < 0.5) t = rgbaDe(cs.color); out.push({ e, tipo: 'texto', c: t }); }
        if (e !== el && /url\(/.test((cs.webkitMaskImage || '') + (cs.maskImage || ''))) out.push({ e, tipo: 'mascara', c: rgbaDe(cs.backgroundColor) });
        if (e !== el && /^(IMG|svg|CANVAS)$/.test(e.tagName)) out.push({ e, tipo: 'imagen', c: null });
      }
      return out;
    };
    const conEscudo = (el) => contenido(el).some((x) => x.tipo === 'mascara' || x.tipo === 'imagen');
    // (sin píxeles) luz de lo que hay detrás de un punto, sin contar el propio elemento si es caja o forma: Y o null
    let ultimo = null;   // color de lo de detrás que ha encontrado detras()
    function detras(el, x, y, propio) {
      ultimo = null;
      for (const e of d.elementsFromPoint(x, y)) {
        if (!propio ? (e === el || el.contains(e)) : (e !== el && el.contains(e))) continue;
        const cs = w.getComputedStyle(e);
        if (cs.visibility === 'hidden' || +cs.opacity < 0.4) continue;
        const velo = (cs.mixBlendMode && cs.mixBlendMode !== 'normal') || +cs.opacity < 0.7;
        if (/^(IMG|CANVAS|VIDEO|image)$/.test(e.tagName)) { if (velo) continue; return null; }
        if (w.SVGGeometryElement && e instanceof w.SVGGeometryElement) {
          if (/url\(/.test(cs.fill)) return null;
          const f = rgbaDe(cs.fill); if (f && f[3] > 0.5 && +cs.fillOpacity > 0.5) { ultimo = f; return Yrel(f); }
          continue;
        }
        if (e.tagName === 'svg' || e.tagName === 'g') continue;
        const recorta = /text/.test(cs.webkitBackgroundClip || cs.backgroundClip || '');
        const bi = cs.backgroundImage;
        if (!recorta && bi && bi !== 'none') {
          if (velo) continue;
          if (/url\(/.test(bi)) return null;
          const cl = [...String(bi).matchAll(/rgba?\([^)]+\)|color\(srgb [^)]+\)/g)].map((m) => rgbaDe(m[0])).filter(Boolean);
          if (cl.length && cl.every((c) => c[3] > 0.9)) { ultimo = cl[cl.length >> 1]; return cl.reduce((s, c) => s + Yrel(c), 0) / cl.length; }
          continue;
        }
        const bc = rgbaDe(cs.backgroundColor);
        if (!recorta && bc && bc[3] > 0.5) { if (velo) continue; ultimo = bc; return Yrel(bc); }
      }
      return null;
    }
    // puntos de muestra dentro de la caja del elemento
    const PUNTOS = [[0.5, 0.5], [0.2, 0.5], [0.8, 0.5], [0.35, 0.25], [0.65, 0.75], [0.5, 0.2], [0.5, 0.8]];
    const puntos = (r) => PUNTOS.map(([fx, fy]) => [Math.min(W - 1, Math.max(0, r.left + r.width * fx)), Math.min(H - 1, Math.max(0, r.top + r.height * fy))]);

    // 1) caja del rival (sin dato): lo de dentro, oscuro si no se lee sobre su color
    const rivales = new Set();
    for (const h of pz.huecos) if (h.t === 'c' && RIVAL_F.test(h.f) && !h.k && !dado(datos, h.f)) rivales.add(rgbK(aRGB(colorRival(CC))));
    if (rivales.size) for (const el of d.body.querySelectorAll('*')) {
      const bc = rgbaDe(w.getComputedStyle(el).backgroundColor);
      if (!bc || bc[3] < 0.5 || !rivales.has(rgbK(bc)) || !visible(el)) continue;
      const Yb = Yrel(bc);
      for (const x of contenido(el)) {
        if (!x.c || x.c[3] < 0.5 || razon(Yrel(x.c), Yb) >= 3 || razon(Yosc, Yb) < 3) continue;
        if (x.tipo === 'mascara') x.e.style.setProperty('background-color', OSCURO, 'important');
        else { x.e.style.setProperty('color', OSCURO, 'important'); x.e.style.setProperty('-webkit-text-fill-color', OSCURO, 'important'); }
        hechos.rival.push(x.tipo);
      }
    }

    // 2) acentos
    const S = segundoVivo(CC);
    if (!S) return { hechos };
    const Shex = CC.U.caja.toLowerCase(), YS = Yrel(aRGB(Shex));
    const P = CC.fondo || okDe(CC.U.vivo);
    // del tono del principal (vivo, no oscuro); «del club» = lo ha puesto colorClub o es una mezcla con él
    const tonoP = (o) => o[1] >= 0.06 && o[0] >= 0.35 && o[1] / Math.max(1e-6, maxC(o[0], o[2])) > 0.35 && Math.abs(difH(o[2], P[2])) <= 30;
    const esP = (c) => !!c && c[3] >= 0.9 && (c.mezcla || mapa.has(rgbK(c))) && tonoP(okDe(rgbK(c)));
    const esS = (c) => { if (!c || c[3] < 0.5) return false; const o = okDe(rgbK(c)); return o[1] >= S[1] * 0.6 && Math.abs(difH(o[2], S[2])) <= 20; };
    const grupos = new Map(); let areaP = 0, yaSe = 0;
    // textos de la pieza: para saber qué texto va ENCIMA de cada forma o caja («FIN» sobre el triángulo de «Diagonal»)
    const textos = [...d.body.querySelectorAll('*')].filter((e) => !e.closest('svg') && [...e.childNodes].some((n) => n.nodeType === 3 && /\S/.test(n.textContent)) && visible(e)).map((e) => [e, e.getBoundingClientRect()]);
    const encima = (el, r) => textos.filter(([t, q]) => { if (t === el || el.contains(t)) return false; const x = q.left + q.width / 2, y = q.top + q.height / 2; return x > r.left && x < r.right && y > r.top && y < r.bottom && x >= 0 && y >= 0 && x < W && y < H && d.elementsFromPoint(x, y).includes(el); }).map(([t]) => t);
    for (const el of d.body.querySelectorAll('*')) {
      if (!visible(el)) continue;
      const cs = w.getComputedStyle(el), enSvg = !!el.closest('svg'), forma = enSvg && w.SVGGeometryElement && el instanceof w.SVGGeometryElement;
      if (enSvg && !forma) continue;
      const pinta = [];   // [papel, color]
      let grad = null;   // forma rellena con un degradado SVG del principal (el triángulo de «Diagonal»): se cambian sus paradas
      if (forma) {
        const f = rgbaDe(cs.fill), u = String(cs.fill).match(/url\("?#([^")]+)"?\)/);
        if (f && +cs.fillOpacity > 0.9) pinta.push(['forma', f]);
        else if (u && +cs.fillOpacity > 0.9) {
          const gr = d.getElementById(u[1]), st = gr ? [...gr.querySelectorAll('stop')] : [];
          const cl = st.map((s) => { const c = rgbaDe(w.getComputedStyle(s).stopColor); if (c && !/rgba?\(/.test(String(w.getComputedStyle(s).stopColor))) c.mezcla = true; return c; });
          if (cl.length && cl.every((c) => c && c[3] >= 0.9 && tonoP(okDe(rgbK(c))))) { grad = st; const c = cl[0]; c.mezcla = true; pinta.push(['forma', c]); }
        }
      }
      else {
        if ([...el.childNodes].some((n) => n.nodeType === 3 && /\S/.test(n.textContent))) {
          let t = rgbaDe(cs.webkitTextFillColor); if (!t || t[3] < 0.5) t = rgbaDe(cs.color);
          if (t && t[3] >= 0.5) pinta.push(['texto', t]);
        }
        const bi = cs.backgroundImage, bc = rgbaDe(cs.backgroundColor);
        if (bc && bc[3] > 0.9 && (!bi || bi === 'none') && !/text/.test(cs.webkitBackgroundClip || cs.backgroundClip || '')) pinta.push(['caja', bc]);
      }
      if (!pinta.length) continue;
      const { r, a } = caja(el);
      if (a < 1) continue;
      const cn = typeof el.className === 'string' ? el.className : (el.className && el.className.baseVal) || '';
      for (const [papel, c] of pinta) {
        if (esS(c) && a >= AREA * 0.002 && !rivales.has(rgbK(c))) yaSe += a;   // la caja del rival no cuenta: es del rival
        let k = null, b = false;
        if (esP(c)) { areaP += a; k = papel + (grad ? '~degradado' : '') + '|' + el.tagName + '|' + cn + '|' + rgbK(c); }
        // plan B (si no hay otro acento): lo BLANCO pequeño encima del principal: el texto de su etiqueta («NOMBRE» blanco
        // en su cajita roja), la etiqueta blanca sobre el fondo rojo (con su texto del principal), rayos y flechas blancas
        else if (a <= AREA * (papel === 'texto' ? 0.02 : papel === 'forma' ? 0.06 : 0.015)) {
          const o = okDe(rgbK(c));
          if (o[1] < ACROMA && o[0] > 0.9) { k = 'B|' + papel + '|' + el.tagName + '|' + cn + '|' + rgbK(c); b = true; }
        }
        if (!k) continue;
        if (!grupos.has(k)) grupos.set(k, { papel, b, c, els: [], a: 0 });
        // lo de detrás sin píxeles (por si el navegador no deja leerlos): [contraste con el 2.º color, color de detrás]
        let m = Infinity, fondoC = null;
        for (const [x, y] of puntos(r)) { const Y = detras(el, x, y, papel === 'texto'); if (Y == null) { m = 0; break; } m = Math.min(m, razon(YS, Y)); fondoC = fondoC || (ultimo && okDe(rgbK(ultimo))); }
        const g = grupos.get(k); g.els.push({ el, r, a, con: m, fondo: fondoC, grad, sobre: papel === 'texto' || b ? [] : encima(el, r) }); g.a += a;
      }
    }
    // el 2.º color ya se ve (lo ha puesto el diseño, p. ej. «Foco» con su degradado): no hace falta más
    if (yaSe >= AREA * 0.004) { hechos.yaSeVe = +(yaSe / AREA * 100).toFixed(2); return { hechos }; }
    if (!grupos.size) return { hechos };
    const todos = [...grupos.values()];

    // lo de detrás medido en píxeles: se pinta la pieza (como un fotograma del vídeo) sin los textos candidatos y
    // otra vez sin las cajas y formas candidatas, y se mira la luz y el color en varios puntos de cada uno
    async function foto(oculta) {
      const guarda = [];
      for (const g of todos) for (const x of g.els) if (oculta(g)) {
        guarda.push([x.el, x.el.getAttribute('style')]);
        if (g.papel === 'texto') { x.el.style.setProperty('color', 'transparent', 'important'); x.el.style.setProperty('-webkit-text-fill-color', 'transparent', 'important'); x.el.style.setProperty('text-shadow', 'none', 'important'); x.el.style.setProperty('-webkit-text-stroke', '0', 'important'); }
        else x.el.style.setProperty('visibility', 'hidden', 'important');
      }
      let txt;
      try {
        const raiz = d.documentElement.cloneNode(true);
        raiz.querySelectorAll('script,link').forEach((e) => e.remove());
        txt = new XMLSerializer().serializeToString(raiz);
      } finally { for (const [e, s] of guarda) { if (s == null) e.removeAttribute('style'); else e.setAttribute('style', s); } }
      const im = await imagen('data:image/svg+xml;charset=utf-8,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="' + W + '" height="' + H + '"><foreignObject x="0" y="0" width="' + W + '" height="' + H + '">' + txt + '</foreignObject></svg>'));
      const k = 0.25, cv = document.createElement('canvas'); cv.width = Math.round(W * k); cv.height = Math.round(H * k);
      const g2 = cv.getContext('2d', { willReadFrequently: true }); g2.drawImage(im, 0, 0, cv.width, cv.height);
      const px = g2.getImageData(0, 0, cv.width, cv.height).data;
      return (x, y) => { const i = (Math.min(cv.height - 1, Math.round(y * k)) * cv.width + Math.min(cv.width - 1, Math.round(x * k))) * 4; return [px[i], px[i + 1], px[i + 2], 1]; };
    }
    async function medir() {
      const fT = await foto((g) => g.papel === 'texto'), fC = await foto((g) => g.papel !== 'texto');
      for (const g of todos) for (const x of g.els) {
        const f = g.papel === 'texto' ? fT : fC, cs = puntos(x.r).map(([px, py]) => f(px, py));
        const con = cs.map((c) => razon(YS, Yrel(c))).sort((a, b) => a - b);
        x.con = con[Math.min(1, con.length - 1)];            // el 2.º peor punto (una mota de la foto no manda)
        const med = cs.slice().sort((a, b) => Yrel(a) - Yrel(b))[cs.length >> 1];
        x.fondo = okDe(rgbK(med));
      }
      hechos.pixeles = true;
    }
    function decide() {
      const oscurecer = new Map();   // cajitas que pasan al 2.º color: su texto blanco, a oscuro si no se lee
      const filo = new Set();        // formas y cajas medianas que se despegan del fondo con un filo oscuro
      const vale = (g) => g.els.every((x) => {
        const { el, a, con, fondo, sobre } = x;
        // lo blanco del plan B tiene que estar encima del principal
        if (g.b && !(fondo && tonoP(fondo))) return false;
        // forma o caja mediana con texto encima (el triángulo con «FIN», etiquetas, cintas): vale aunque contraste poco con
        // el fondo si el texto de encima se lee (≥ 4,5:1, con su color de ahora); si no tiene borde ni sombra, filo oscuro
        if (g.papel !== 'texto' && sobre.length) {
          if (a > AREA * 0.08 || (g.papel === 'caja' && conEscudo(el))) return false;
          if (!sobre.every((t) => { const cs = w.getComputedStyle(t); if (cs.display === 'none' || cs.visibility === 'hidden') return true; let c = rgbaDe(cs.webkitTextFillColor); if (!c || c[3] < 0.5) c = rgbaDe(cs.color); return !!c && c[3] >= 0.5 && razon(Yrel(c), YS) >= 4.5; })) return false;
          if (g.papel === 'caja' && !contenido(el).every((y) => y.tipo === 'texto' && y.c && razon(Yrel(y.c), YS) >= 4.5)) return false;
          if (con < 3) filo.add(x);
          return true;
        }
        // formas y cajitas sin texto encima del principal (amarillo sobre rojo): basta 2,5:1; el resto, 3:1
        if (con < ((g.papel === 'forma' || (g.papel === 'caja' && !contenido(el).length)) && fondo && tonoP(fondo) ? 2.5 : 3)) return false;
        if (g.papel === 'texto') return a <= AREA * 0.06;
        // cajas y formas pequeñas; las cajas, sin escudo dentro y con su contenido legible sobre el 2.º color
        // (si su texto no se lee, pasa a oscuro, como en la caja del rival)
        if (a > AREA * (g.b && g.papel === 'forma' ? 0.06 : 0.03)) return false;
        if (g.papel === 'caja') {
          if (conEscudo(el)) return false;
          const cont = contenido(el);
          if (!cont.every((x) => x.tipo === 'texto' && x.c && (razon(Yrel(x.c), YS) >= 3 || razon(Yosc, YS) >= 4.5))) return false;
          oscurecer.set(el, cont.filter((x) => razon(Yrel(x.c), YS) < 3).map((x) => x.e));
        }
        return true;
      });
      const pon = (g) => {
        for (const x of g.els) {
          const el = x.el, cs = w.getComputedStyle(el);
          if (filo.has(x)) {
            if (g.papel === 'forma' && (cs.stroke === 'none' || !(parseFloat(cs.strokeWidth) > 0))) { el.style.setProperty('stroke', 'rgba(20,20,20,.55)', 'important'); el.style.setProperty('stroke-width', '3px', 'important'); }
            else if (g.papel === 'caja' && (!cs.boxShadow || cs.boxShadow === 'none') && !(parseFloat(cs.borderTopWidth) > 0)) el.style.setProperty('box-shadow', '0 0 0 2px rgba(20,20,20,.5)', 'important');
          }
          if (x.grad) {
            // degradado SVG: las paradas pasan al 2.º color (las más claras, al 2.º color con un poco de blanco)
            const L0 = okDe(rgbK(rgbaDe(w.getComputedStyle(x.grad[0]).stopColor)))[0];
            for (const st of x.grad) { const L = okDe(rgbK(rgbaDe(w.getComputedStyle(st).stopColor)))[0]; st.style.setProperty('stop-color', L > L0 + 0.03 ? 'color-mix(in srgb,' + Shex + ' 75%,#fff)' : Shex, 'important'); }
          }
          else if (g.papel === 'forma') el.style.setProperty('fill', Shex, 'important');
          else if (g.papel === 'caja') {
            el.style.setProperty('background-color', Shex, 'important');
            for (const t of oscurecer.get(el) || []) { t.style.setProperty('color', OSCURO, 'important'); t.style.setProperty('-webkit-text-fill-color', OSCURO, 'important'); }
          }
          else { el.style.setProperty('color', Shex, 'important'); el.style.setProperty('-webkit-text-fill-color', Shex, 'important'); }
        }
        hechos.acentos.push({ papel: (g.b ? 'B ' : '') + g.papel, n: g.els.length, que: (g.els[0].el.textContent || g.els[0].el.tagName).trim().slice(0, 20) });
      };
      // los más pequeños primero, sin pasar de la mitad de lo que pinta el principal
      let usado = 0;
      // (vale() se mira justo antes de cambiar cada grupo: los textos de encima pueden haber cambiado ya)
      if (w.__depuraSegundo) hechos.dbg = todos.map((g) => [g.papel, g.b, Math.round(g.a / AREA * 1000) / 10, g.els.map((x) => [x.el.tagName, +x.con.toFixed(2), x.sobre.length, !!x.grad])]);
      for (const g of todos.filter((g) => !g.b).sort((a, b) => a.a - b.a)) {
        if (usado + g.a > areaP * 0.5 || !vale(g)) continue;
        usado += g.a; pon(g);
      }
      // plan B: ningún acento del principal sirve → lo blanco pequeño sobre el principal (el principal no pierde nada)
      if (!hechos.acentos.length) for (const g of todos.filter((g) => g.b && vale(g)).sort((a, b) => a.a - b.a).slice(0, 2)) pon(g);
    }
    return { hechos, medir, decide };
  }

  // el fundido de cortes deja máscaras con listas de distinto largo («…, none, none»): en la captura (SVG) eso
  // esconde la capa entera. Se reescriben todas las listas con el mismo número de capas que la imagen de máscara.
  function arreglaMascaras(w) {
    const parte = (s) => { const o = []; let p = 0, c = ''; for (const ch of s) { if (ch === '(') p++; if (ch === ')') p--; if (ch === ',' && !p) { o.push(c.trim()); c = ''; } else c += ch; } if (c.trim()) o.push(c.trim()); return o; };
    for (const e of w.document.querySelectorAll('[style*="mask"]')) {
      const cs = w.getComputedStyle(e), img = parte(cs.maskImage || cs.webkitMaskImage || 'none').filter((x) => x !== 'none');
      if (img.length < 2) continue;
      const n = img.length, lista = (v) => { const l = parte(v || ''); while (l.length < n) l.push(l[l.length - 1] || ''); return l.slice(0, n).join(', '); };
      const val = { 'mask-image': img.join(', '), 'mask-size': lista(cs.maskSize), 'mask-position': lista(cs.maskPosition), 'mask-repeat': lista(cs.maskRepeat),
        'mask-composite': lista(cs.maskComposite), 'mask-origin': lista(cs.maskOrigin), 'mask-clip': lista(cs.maskClip), 'mask-mode': lista(cs.maskMode) };
      e.style.removeProperty('mask'); e.style.removeProperty('-webkit-mask');
      for (const k in val) e.style.setProperty(k, val[k]);
    }
  }
  async function espera(w) {
    const d = w.document;
    await d.fonts.ready;
    const urls = new Set();
    for (const el of d.querySelectorAll('*')) for (const v of [w.getComputedStyle(el).backgroundImage, w.getComputedStyle(el).webkitMaskImage || w.getComputedStyle(el).maskImage])
      for (const m of (v || '').matchAll(/url\("?([^")]+)"?\)/g)) urls.add(m[1]);
    await Promise.all([...urls].map((u) => { const i = new w.Image(); i.src = u; return i.decode().catch(() => 0); }).concat([...d.images].map((i) => i.decode().catch(() => 0))));
  }
  // ── QUITAR ELEMENTOS (15/12/2026) ──
  // Al cargar la plantilla, cada elemento lleva data-gid = su ruta en el DOM («3.0.2:polygon»): es estable, así la lista
  // datos.ocultos = ['3.0.2:polygon', …] quita lo mismo al recargar y en el vídeo que se descarga (va en el HTML capturado).
  // Lo que el motor añade después (foto añadida…) lleva «x» delante. Se esconde con visibility: nada se mueve y la
  // animación sigue igual (el elemento sigue ahí). Base para «combinar plantillas» más adelante.
  const SVGNS = 'http://www.w3.org/2000/svg';
  function rutaGid(el, raiz) { const r = []; for (let e = el; e && e !== raiz; e = e.parentElement) r.unshift([...e.parentElement.children].indexOf(e)); return r.join('.') + ':' + el.tagName.toLowerCase(); }
  const sinGid = (e) => /^(script|style|link|meta|defs|title)$/i.test(e.tagName) || !!e.closest('defs');
  function marcaGid(w) { const b = w.document.body; for (const e of b.querySelectorAll('*')) if (!sinGid(e)) e.setAttribute('data-gid', rutaGid(e, b)); }
  function cajaGid(w, e, W, H) {
    const r = e.getBoundingClientRect(); let x0 = r.left, y0 = r.top, x1 = r.right, y1 = r.bottom;
    const m = /^inset\(([^)]*)\)/.exec(w.getComputedStyle(e).clipPath || '');
    if (m) {
      const v = m[1].split(/\s+round\s+/)[0].trim().split(/\s+/), px = (s, l) => (/%$/.test(s) ? parseFloat(s) / 100 * l : parseFloat(s)) || 0;
      const [t, ri = t, bo = t, le = ri] = v;
      y0 += px(t, r.height); x1 -= px(ri, r.width); y1 -= px(bo, r.height); x0 += px(le, r.width);
    }
    x0 = Math.max(0, x0); y0 = Math.max(0, y0); x1 = Math.min(W, x1); y1 = Math.min(H, y1);
    return { x: x0, y: y0, w: Math.max(0, x1 - x0), h: Math.max(0, y1 - y0) };
  }
  function marcaNuevos(w, W, H) {
    const b = w.document.body, grande = new Map();
    const esGrande = (g) => { if (!grande.has(g)) { const c = cajaGid(w, g, W, H); grande.set(g, c.w * c.h >= 0.7 * W * H); } return grande.get(g); };
    for (const e of b.querySelectorAll('*')) {
      if (e.hasAttribute('data-gid') || sinGid(e)) continue;
      const a = e.parentElement && e.parentElement.closest('[data-gid]');
      if (a && !esGrande(a)) continue;
      e.setAttribute('data-gid', 'x' + rutaGid(e, b));
    }
  }
  // ¿el propio elemento pinta algo? (texto, imagen, forma, fondo, borde, sombra). Los contenedores vacíos no se eligen.
  function pintaAlgo(w, e) {
    if (e.namespaceURI === SVGNS) return !/^(svg|g)$/i.test(e.tagName);
    if (/^(IMG|CANVAS|VIDEO)$/.test(e.tagName)) return true;
    if ([...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim())) return true;
    const s = w.getComputedStyle(e), nada = (c) => !c || c === 'transparent' || /,\s*0\)$/.test(c);
    if (s.backgroundImage !== 'none' || (s.webkitMaskImage && s.webkitMaskImage !== 'none')) return true;
    if (!nada(s.backgroundColor) || s.boxShadow !== 'none') return true;
    for (const l of ['Top', 'Right', 'Bottom', 'Left']) if (parseFloat(s['border' + l + 'Width']) > 0 && s['border' + l + 'Style'] !== 'none' && !nada(s['border' + l + 'Color'])) return true;
    for (const p of ['::before', '::after']) { const c = w.getComputedStyle(e, p).content; if (c && c !== 'none' && c !== 'normal') return true; }
    return false;
  }
  function seVe(w, e) {
    if (w.getComputedStyle(e).visibility !== 'visible') return false;
    let o = 1; for (let x = e; x && x !== w.document.documentElement; x = x.parentElement) o *= +w.getComputedStyle(x).opacity;
    return o > 0.04;
  }
  function tipoGid(w, e, c, W, H) {
    const tag = e.tagName.toLowerCase();
    const t = e.namespaceURI === SVGNS && !/^(text|tspan|textpath)$/.test(tag) ? '' : (e.textContent || '').replace(/\s+/g, ' ').trim();
    if (t) return { tipo: 'texto', texto: t.length > 18 ? t.slice(0, 17) + '…' : t };
    const img = tag === 'img' || tag === 'image' || tag === 'canvas' || (e.namespaceURI !== SVGNS && w.getComputedStyle(e).backgroundImage.includes('url('));
    if (img) return { tipo: e.hasAttribute('data-foto-extra') || c.w * c.h > 0.12 * W * H ? 'foto' : 'imagen' };
    if (Math.min(c.w, c.h) <= 14) return { tipo: 'raya' };
    return { tipo: e.namespaceURI === SVGNS ? 'forma' : 'caja' };
  }
  const medidasGid = (w) => { const pz = w.__pieza || {}; return [pz.w || w.innerWidth, pz.h || w.innerHeight]; };
  // Grada.elementoEn(w, x, y) → {id, caja:{x,y,w,h}, tipo:'texto'|'imagen'|'foto'|'raya'|'caja'|'forma', texto?} | null
  // El elemento con sentido más pequeño bajo ese punto (coordenadas de la pieza). Nunca el fondo ni capas de todo el lienzo.
  G.elementoEn = (w, x, y) => {
    const d = w.document, [W, H] = medidasGid(w);
    let pe = d.getElementById('grada-toque');
    if (!pe) { pe = d.createElement('style'); pe.id = 'grada-toque'; pe.textContent = '*{pointer-events:auto!important}'; d.head.appendChild(pe); }
    for (const el of d.elementsFromPoint(x, y)) {
      if (el === d.documentElement || el === d.body) break;
      const g = el.closest('[data-gid]');
      if (!g || !pintaAlgo(w, el) || !seVe(w, g)) continue;
      const c = cajaGid(w, g, W, H);
      if (c.w * c.h < 4 || c.w * c.h >= 0.7 * W * H) continue;
      if (x < c.x - 2 || x > c.x + c.w + 2 || y < c.y - 2 || y > c.y + c.h + 2) continue;   // parte recortada: no se ve
      return Object.assign({ id: g.getAttribute('data-gid'), caja: c }, tipoGid(w, g, c, W, H));
    }
    return null;
  };
  // Grada.cajaDe(w, id) → la caja y el nombre de un elemento (para enseñar la lista de lo quitado)
  G.cajaDe = (w, id) => {
    const g = w.document.querySelector('[data-gid="' + String(id).replace(/["\\]/g, '') + '"]'); if (!g) return null;
    const [W, H] = medidasGid(w), c = cajaGid(w, g, W, H);
    return Object.assign({ id, caja: c }, tipoGid(w, g, c, W, H));
  };
  // Grada.ocultar(w, ids): esconde esos elementos (y lo que llevan dentro). Se puede llamar las veces que haga falta.
  G.ocultar = (w, ids) => {
    const d = w.document; let s = d.getElementById('grada-ocultos');
    if (!s) { s = d.createElement('style'); s.id = 'grada-ocultos'; d.head.appendChild(s); }
    const l = [...new Set((ids || []).filter((i) => typeof i === 'string' && /^x?[\d.]+:[\w-]+$/.test(i)))];
    s.textContent = l.length ? l.map((i) => '[data-gid="' + i + '"],[data-gid="' + i + '"] *').join(',') + '{visibility:hidden!important}' : '';
    w.__ocultos = l;
    return l;
  };
  G.montar = async (iframe, id, datos, op = {}) => {
    const avisa = op.alProgreso || (() => {});
    avisa('preparando', 0, '');
    const pz = await G.pieza(id);
    const { h: h0, nombres, cortes, mapa } = await preparaHTML(pz, datos || {}, op.conEjemplo);
    const ejemplo = (await preparaHTML(pz, { enCasa: (datos || {}).enCasa }, true)).h;
    avisa('letras', 0, '');
    let h = h0.replace(/<head>/i, '<head><base href="' + G.base + '">');
    try { h = await tiñeImagenes(h, pz, datos || {}); } catch (e) { /* sin teñir: queda la imagen del ejemplo */ }
    h = await incrustar(h, Object.assign({}, nombres, pz.nombres || {}));
    avisa('imagenes', 0, '');
    h = h.replace(/<\/body>/i, '<script src="lib/gsap.min.js"><\/script></body>');
    iframe.style.width = pz.w + 'px'; iframe.style.height = pz.h + 'px';
    await new Promise((ok) => { iframe.onload = ok; iframe.srcdoc = h; });
    const w = iframe.contentWindow;
    if (!w.gsap) await new Promise((ok) => { const t = setInterval(() => { if (w.gsap) { clearInterval(t); ok(); } }, 20); });
    await espera(w);
    // las stories hechas a partir del post se recolocan con su propio script (deja <pre id="hist"> al acabar):
    // hay que esperarlo, si no el vídeo sale con la maqueta del post (franja negra abajo)
    if (h.includes("p.id='hist'")) { const t0 = Date.now(); while (!w.document.getElementById('hist') && Date.now() - t0 < 5000) await new Promise((r) => setTimeout(r, 30)); }
    marcaGid(w);   // quitar elementos: ruta estable de cada elemento de la plantilla (antes de tocar nada)
    if (op.alMontar) op.alMontar(w);
    w.__ajustes = ajustaTextos(w, ejemplo.replace(/<head>/i, '<head><base href="' + G.base + '">'), pz.w, pz.h);
    w.__momento = pz.m;
    limpia(w);
    // la foto va antes del fundido de cortes (ese fundido es solo para los recortes del ejemplo)
    w.__fotos = await aplicaFoto(w, pz, datos || {}, op.conEjemplo);
    if (cortes) { try { w.eval('(()=>{' + cortes + '})()'); } catch (e) { /* sin fundido */ } }
    arreglaMascaras(w);
    // colores del club: cada texto, como mínimo tan legible como en el ejemplo (si no, se ajusta su luz)
    w.__mapaColor = mapa;
    try { w.__contraste = contrasteClub(w, mapa); } catch (e) { w.__contraste = []; w.__contrasteError = String(e && e.message || e); }
    // 2.º color del club en los acentos y contenido legible en la caja del rival (15/12/2026)
    try { w.__segundo = await segundoColor(w, pz, datos || {}, op.conEjemplo ? null : mapa); } catch (e) { w.__segundoError = String(e && e.message || e); }
    if (op.antesDeAnimar) op.antesDeAnimar(w);
    w.__VAR = pz.var; w.__PAPEL = pz.papel;
    COREO = COREO || await texto('lib/coreografia.js');
    w.eval(COREO);
    if (!w.__grada) throw new Error('La animación no ha arrancado');
    // 15/12/2026: acabado de los rótulos grandes como en ChatGPT (degradado, sombra doble, brillo del club): lib/rotulos.js
    if (!op.sinRotulos) { try { (await cargaRotulos()).aplicar(w, pz, datos || {}); } catch (e) { w.__rotulosError = String(e && e.message || e); } }
    if (!w.__fotos) { const x = await fotoExtra(w, pz, datos || {}); if (x) w.__fotos = x; }
    w.__pieza = pz;
    // quitar elementos: lo añadido al montar también se puede quitar; y se esconde lo que el usuario quitó
    try { marcaNuevos(w, pz.w, pz.h); G.ocultar(w, (datos || {}).ocultos); } catch (e) { w.__ocultosError = String(e && e.message || e); }
    return w;
  };

  // ── captura propia: la pieza ya lleva todo dentro → cada foto = su HTML dentro de un SVG ──
  function capturador(w, W, H) {
    const d = w.document;
    d.querySelectorAll('script,link').forEach((e) => e.remove());
    const ser = new XMLSerializer();
    return () => 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="' + W + '" height="' + H + '"><foreignObject x="0" y="0" width="' + W + '" height="' + H + '">' + ser.serializeToString(d.documentElement) + '</foreignObject></svg>');
  }
  const imagen = (src) => new Promise((ok, ko) => { const i = new Image(); i.decoding = 'async'; i.onload = () => ok(i); i.onerror = () => ko(new Error('No se pudo pintar una foto')); i.src = src; });

  async function codecVideo(OW, OH, movil) {
    for (const codec of (movil ? ['avc1.64001f', 'avc1.4d001f', 'avc1.42001f', 'avc1.640028', 'avc1.42e01f'] : ['avc1.640028', 'avc1.4d0028', 'avc1.42003e'])) {
      const c = { codec, width: OW, height: OH, bitrate: movil ? 6e6 : 9e6, framerate: FPS };
      try { if ((await VideoEncoder.isConfigSupported(c)).supported) return c; } catch (e) { /* siguiente */ }
    }
    return null;
  }
  async function codecAudio(sr, ch) {
    if (!('AudioEncoder' in window)) return null;
    const c = { codec: 'mp4a.40.2', sampleRate: sr, numberOfChannels: ch, bitrate: 160000 };
    try { if ((await AudioEncoder.isConfigSupported(c)).supported) return c; } catch (e) { /* nada */ }
    return null;
  }

  G.crearVideo = async ({ pieza, datos, iframe, movil, alProgreso, conEjemplo }) => {
    const avisa = alProgreso || (() => {});
    const t0 = performance.now();
    if (!('VideoEncoder' in window)) throw new Error('Este navegador no puede crear vídeo (no tiene WebCodecs).');
    let propioIframe = false, ve = null;
    if (!iframe) {
      iframe = document.createElement('iframe'); propioIframe = true;
      iframe.style.cssText = 'position:fixed;left:-99999px;top:0;border:0;visibility:hidden';
      document.body.appendChild(iframe);
    }
    try {
      const w = await G.montar(iframe, pieza, datos, { alProgreso: avisa, conEjemplo });
      const pz = w.__pieza, W = pz.w, H = pz.h;
      const mov = movil == null ? G.movil : movil;
      const OW = mov ? 720 : W, OH = mov ? Math.round(H * 720 / W / 2) * 2 : H;
      const tl = w.__grada.tl; tl.pause(0);
      // quitar elementos: para el vídeo solo hace falta la marca de lo quitado (cada foto lleva el HTML entero: más ligero)
      { const q = new Set(w.__ocultos || []); w.document.querySelectorAll('[data-gid]').forEach((e) => { if (!q.has(e.getAttribute('data-gid'))) e.removeAttribute('data-gid'); }); }
      const DUR = w.__grada.dur || 6.5, N = Math.round(DUR * FPS);
      const vc = await codecVideo(OW, OH, mov); if (!vc) throw new Error('Este navegador no puede codificar H.264.');
      // sonido (antes del vídeo: así se sabe si va con o sin audio)
      let audioBuf = null, ac = null;
      try { audioBuf = await G.sonido(pz, w.__grada.eventos, DUR); ac = await codecAudio(audioBuf.sampleRate, audioBuf.numberOfChannels); } catch (e) { audioBuf = null; }
      const muxer = new Mp4Muxer.Muxer({ target: new Mp4Muxer.ArrayBufferTarget(), video: { codec: 'avc', width: OW, height: OH, frameRate: FPS },
        ...(ac ? { audio: { codec: 'aac', sampleRate: ac.sampleRate, numberOfChannels: ac.numberOfChannels } } : {}), fastStart: 'in-memory', firstTimestampBehavior: 'offset' });
      let fallo = null;
      ve = new VideoEncoder({ output: (c, m) => muxer.addVideoChunk(c, m), error: (e) => { fallo = e; } });
      ve.configure(vc);
      const cv = document.createElement('canvas'); cv.width = OW; cv.height = OH; const g = cv.getContext('2d');
      const foto = capturador(w, W, H);
      tl.seek(0, false); await imagen(foto());
      const VUELO = mov ? 3 : 5, cola = [];
      const pide = (f) => { tl.seek(f / FPS, false); return imagen(foto()); };
      let sig = 0, tCap = 0;
      avisa('fotos', 0, '0/' + N);
      for (let f = 0; f < N; f++) {
        if (fallo) throw fallo;
        const a = performance.now();
        while (sig < N && cola.length < VUELO) cola.push(pide(sig++));
        const c = await cola.shift();
        tCap += performance.now() - a;
        g.clearRect(0, 0, OW, OH); g.drawImage(c, 0, 0, OW, OH); c.src = '';
        const vf = new VideoFrame(cv, { timestamp: Math.round(f * 1e6 / FPS), duration: Math.round(1e6 / FPS) });
        ve.encode(vf, { keyFrame: f % 60 === 0 }); vf.close();
        while (ve.encodeQueueSize > 4) await new Promise((r) => setTimeout(r, 5));
        avisa('fotos', (f + 1) / N, (f + 1) + '/' + N);
      }
      await ve.flush(); ve.close();
      if (ac) {
        avisa('sonido', 0, '');
        const ae = new AudioEncoder({ output: (c, m) => muxer.addAudioChunk(c, m), error: (e) => { fallo = e; } });
        ae.configure(ac);
        const sr = audioBuf.sampleRate, chn = audioBuf.numberOfChannels, len = Math.min(audioBuf.length, Math.round(DUR * sr)), PASO = 1024;
        const canales = [...Array(chn)].map((_, i) => audioBuf.getChannelData(i));
        for (let i = 0; i < len; i += PASO) {
          const n = Math.min(PASO, len - i), plano = new Float32Array(n * chn);
          for (let k = 0; k < chn; k++) plano.set(canales[k].subarray(i, i + n), k * n);
          const ad = new AudioData({ format: 'f32-planar', sampleRate: sr, numberOfFrames: n, numberOfChannels: chn, timestamp: Math.round(i * 1e6 / sr), data: plano });
          ae.encode(ad); ad.close();
        }
        await ae.flush(); ae.close();
        if (fallo) throw fallo;
        avisa('sonido', 1, '');
      }
      avisa('guardando', 0, '');
      muxer.finalize();
      const blob = new Blob([muxer.target.buffer], { type: 'video/mp4' });
      const s = (performance.now() - t0) / 1000;
      avisa('listo', 1, '');
      return { blob, url: URL.createObjectURL(blob), segundos: +s.toFixed(1), mb: blob.size / 1e6, ancho: OW, alto: OH, audio: !!ac, codec: vc.codec, msFoto: Math.round(tCap / N), ajustes: w.__ajustes, fotos: w.__fotos || null };
    } finally {
      // si se corta a medias, se suelta el codificador (si no, en el móvil se queda ocupando memoria)
      try { if (ve && ve.state !== 'closed') ve.close(); } catch (e) { /* ya cerrado */ }
      if (propioIframe) iframe.remove();
    }
  };

  // ── sonido (lo mismo que herramientas/agencia/animar/sonar.py) ──
  const DROPS = { 267: [11.60, 51.75], 283: [47.45, 23.50, 71.50], 1103: [21.75, 57.45, 32.70], 235: [56.05, 14.30, 88.25], 1068: [52.30, 40.30, 88.30] };
  const WHOOSH = ['1492', '1490', '3115'], IMPACTO = ['2908', '2909', '2902', '1143'];
  const BAJO = '2299', SWISH = '3115', SILBATO = '615', CHUTE = '2108', AMBIENTE = '2097';
  const GRITO = ['3022', '610', '2110'], OVACION = ['462', '610', '3022'], CANTICO = ['438', '2110'];
  let INICIOS = null; const AUD = new Map();
  async function audio(ctx, nombre) {
    if (!AUD.has(nombre)) AUD.set(nombre, traer(U('s/' + nombre + '.m4a')).then((r) => r.arrayBuffer()).then((ab) => new Promise((ok, ko) => ctx.decodeAudioData(ab, ok, ko))));
    return AUD.get(nombre);
  }
  G.sonido = async (pz, eventos, dur) => {
    INICIOS = INICIOS || await json('s/inicios.json');
    const nombre = pz.id + '_' + pz.club;
    const partes = nombre.split('__');
    const mom = partes.length > 2 ? partes[1] : 'orig';
    const club = nombre.split('_').pop();
    const h = BigInt('0x' + md5(partes[0] + '|' + club));
    const elige = (l, s) => l[Number((h >> BigInt(s)) % BigInt(l.length))];
    const sel = (s, n) => Number((h >> BigInt(s)) % BigInt(n));
    const pistas = Object.keys(DROPS).sort();
    const musica = elige(pistas, 0);
    const iDrop = sel(5, DROPS[musica].length), dropMus = DROPS[musica][iDrop];
    const wh = elige(WHOOSH, 9), imp = elige(IMPACTO, 13), imp2 = elige(IMPACTO, 17);
    const grito = elige(GRITO, 21), ova = elige(OVACION, 25), cant = elige(CANTICO, 29);
    const volMus = [0.55, 0.62, 0.7][sel(33, 3)], volAmb = [0.08, 0.14, 0.2][sel(37, 3)];
    const conBajo = sel(41, 4) !== 0;
    const ord = [...eventos].sort((a, b) => a[0] - b[0] || String(a[1]).localeCompare(String(b[1])) || a[2] - b[2]);
    const golpes = ord.filter((e) => e[1] === 'golpe').map((e) => e[0]).sort((a, b) => a - b);
    const drop = golpes.length ? golpes[0] : 0.35;
    const ev = []; let primero = true;
    for (const [t, s] of ord) {
      if (s === 'whoosh') ev.push([wh, t, 0.55]);
      else if (s === 'golpe' && primero) { if (conBajo) ev.push([BAJO, t, 0.85]); ev.push([imp, t, 0.55]); primero = false; }
      else if (s === 'golpe') ev.push([imp2, t, 0.4]);
      else if (s === 'pop') ev.push([SWISH, t, 0.3]);
      else if (s === 'tap') ev.push([SWISH, t, 0.2]);
    }
    const extra = { gol: [[CHUTE, Math.max(0, drop - 0.17), 1.0], [grito, drop + 0.1, 0.8]], final: [[SILBATO, 0.05, 0.6], [SILBATO, 0.35, 0.6], [ova, drop + 0.45, 0.5]],
      descanso: [[SILBATO, 0.05, 0.65], [SILBATO, 0.45, 0.55]], mvp: [[ova, 1.0, 0.35]], dia: [[cant, 0.9, 0.35]], orig: [[cant, 0.9, 0.35]],
      once: [[SWISH, 1.3, 0.3]], cambio: [[SWISH, 1.1, 0.4]], stats: [[SWISH, 1.6, 0.3]] };
    ev.push(...(extra[mom] || []));
    const SR = 48000, LEN = Math.round(dur * SR);
    const ctx = new OfflineAudioContext(2, LEN, SR);
    const pon = (buf, cuando, desde, vol, fades) => {
      const src = ctx.createBufferSource(); src.buffer = buf;
      const g = ctx.createGain(); g.gain.value = vol;
      if (fades) {
        g.gain.setValueAtTime(fades.in ? 0 : vol, 0);
        if (fades.in) g.gain.linearRampToValueAtTime(vol, fades.in);
        g.gain.setValueAtTime(vol, dur - 0.9); g.gain.linearRampToValueAtTime(0, dur);
      }
      src.connect(g).connect(ctx.destination);
      src.start(cuando, desde);
    };
    const kM = musica + '_' + iDrop;
    const [bm, ba] = await Promise.all([audio(ctx, 'm' + kM), audio(ctx, 'x' + AMBIENTE)]);
    pon(bm, 0, Math.max(0, dropMus - drop) - INICIOS[kM], volMus, { in: 0 });
    pon(ba, 0, 0, volAmb, { in: 0.4 });
    const bufs = await Promise.all(ev.map((e) => audio(ctx, 'x' + e[0])));
    ev.forEach((e, i) => pon(bufs[i], Math.max(0, e[1]), 0, e[2]));
    const out = await ctx.startRendering();
    normaliza(out);
    return out;
  };
  // limitador (0.89) + volumen a -14 LUFS aprox. + techo -1.5 dB (como alimiter + loudnorm)
  function normaliza(buf) {
    const ch = [...Array(buf.numberOfChannels)].map((_, i) => buf.getChannelData(i)), n = buf.length, sr = buf.sampleRate;
    const limita = (techo) => {
      const ata = Math.round(sr * 0.005), rel = Math.exp(-1 / (sr * 0.05));
      const pico = new Float32Array(n);
      for (let i = 0; i < n; i++) { let m = 0; for (const c of ch) m = Math.max(m, Math.abs(c[i])); pico[i] = m; }
      let g = 1;
      const gan = new Float32Array(n);
      // mirando un poco por delante
      const ventana = []; // máximo deslizante simple
      for (let i = n - 1; i >= 0; i--) { /* nada: se calcula abajo */ }
      for (let i = 0; i < n; i++) {
        let m = 0; for (let k = i; k < Math.min(n, i + ata); k += 8) m = Math.max(m, pico[k]);
        const obj = m > techo ? techo / m : 1;
        g = obj < g ? obj : obj + (g - obj) * rel;
        gan[i] = g;
      }
      for (const c of ch) for (let i = 0; i < n; i++) c[i] *= gan[i];
      for (const c of ch) for (let i = 0; i < n; i++) if (Math.abs(c[i]) > techo) c[i] = Math.sign(c[i]) * techo;
    };
    limita(0.89);
    // sonoridad aprox. (filtro K simplificado: paso alto + realce de agudos) con bloques de 400 ms
    const k = ch.map((c) => { const o = new Float32Array(n); let y1 = 0, x1 = 0; const a = Math.exp(-2 * Math.PI * 100 / sr); for (let i = 0; i < n; i++) { const y = a * (y1 + c[i] - x1); x1 = c[i]; y1 = y; o[i] = y; } return o; });
    const B = Math.round(sr * 0.4), P = Math.round(sr * 0.1), bloques = [];
    for (let s = 0; s + B <= n; s += P) { let e = 0; for (const o of k) for (let i = s; i < s + B; i++) e += o[i] * o[i]; bloques.push(e / B); }
    const lu = (e) => -0.691 + 10 * Math.log10(e + 1e-12);
    let v = bloques.filter((e) => lu(e) > -70);
    const media = (l) => l.reduce((a, b) => a + b, 0) / Math.max(1, l.length);
    const rel = lu(media(v)) - 10; v = v.filter((e) => lu(e) > rel);
    const L = lu(media(v));
    const gan = Math.pow(10, (-15.3 - L) / 20); // -14 LUFS reales (la medida de aquí sale ~1,3 dB alta)
    if (isFinite(gan)) for (const c of ch) for (let i = 0; i < n; i++) c[i] *= gan;
    limita(Math.pow(10, -1.5 / 20));
  }

  // md5 (para elegir la misma música y efectos que el render de siempre)
  function md5(str) {
    const b = new TextEncoder().encode(str);
    const K = [], S = [7, 12, 17, 22, 5, 9, 14, 20, 4, 11, 16, 23, 6, 10, 15, 21];
    for (let i = 0; i < 64; i++) K[i] = Math.floor(Math.abs(Math.sin(i + 1)) * 2 ** 32) >>> 0;
    const l = b.length, nb = ((l + 8) >> 6) + 1, M = new Uint32Array(nb * 16);
    for (let i = 0; i < l; i++) M[i >> 2] |= b[i] << ((i % 4) * 8);
    M[l >> 2] |= 0x80 << ((l % 4) * 8); M[nb * 16 - 2] = (l * 8) >>> 0; M[nb * 16 - 1] = Math.floor(l * 8 / 2 ** 32);
    let a0 = 0x67452301, b0 = 0xefcdab89, c0 = 0x98badcfe, d0 = 0x10325476;
    for (let j = 0; j < nb; j++) {
      let A = a0, B = b0, C = c0, D = d0;
      for (let i = 0; i < 64; i++) {
        let F, g;
        if (i < 16) { F = (B & C) | (~B & D); g = i; } else if (i < 32) { F = (D & B) | (~D & C); g = (5 * i + 1) % 16; } else if (i < 48) { F = B ^ C ^ D; g = (3 * i + 5) % 16; } else { F = C ^ (B | ~D); g = (7 * i) % 16; }
        F = (F + A + K[i] + M[j * 16 + g]) >>> 0; A = D; D = C; C = B;
        const s = S[(i >> 4) * 4 + (i % 4)]; B = (B + ((F << s) | (F >>> (32 - s)))) >>> 0;
      }
      a0 = (a0 + A) >>> 0; b0 = (b0 + B) >>> 0; c0 = (c0 + C) >>> 0; d0 = (d0 + D) >>> 0;
    }
    return [a0, b0, c0, d0].map((x) => [0, 8, 16, 24].map((s) => ((x >>> s) & 255).toString(16).padStart(2, '0')).join('')).join('');
  }
  G._md5 = md5;
  window.Grada = G;
})();
