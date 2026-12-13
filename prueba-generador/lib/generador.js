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
    return cs;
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
  function rellena(pz, datos, conEjemplo) {
    const val = valores(pz, datos, conEjemplo);
    const v2 = datos && datos.enCasa === false && pz.fuera ? pz.fuera : pz;
    const enTexto = (off, all) => {
      if (all.lastIndexOf('<', off) > all.lastIndexOf('>', off)) return false;   // dentro de una etiqueta (atributo)
      for (const t of ['style', 'script']) if (all.lastIndexOf('<' + t, off) > all.lastIndexOf('</' + t, off)) return false;
      return true;
    };
    return v2.html.replace(/\ue000(\d+)\ue001/g, (_, i, off, all) => {
      const h = v2.huecos[+i], v = val(h.f);
      let out;
      if (h.t === 's') out = String(v).trim() ? textoHueco(h, v) : '';
      else if (h.t === 'n') out = fmtNum(v, h.m);
      else if (h.t === 'd') { const d = new Date(v + 'T12:00:00Z'); out = isNaN(d) ? '' : h.m.map((t) => typeof t === 'string' ? t : esc(caso(compFecha(d, t[0]), t[1]))).join(''); }
      else if (h.t === 'c') return h.k ? tono(h, /^#[0-9a-f]{6}$/i.test(v) ? v : pz.ejemplo[h.f], pz.ejemplo[h.f]) : /^#[0-9a-f]{6}$/i.test(v) ? v : pz.ejemplo[h.f];
      else return v || TRANSPARENTE; // escudo
      return out === '' ? VACIO : (enTexto(off, all) ? LLENO + out : out);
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
  async function preparaHTML(pz, datos, conEjemplo) {
    let h = rellena(pz, datos, conEjemplo);
    // escudos subidos: el nombre lleva «escudo» (como los de siempre)
    const nombres = {};
    for (const c of pz.campos) if (c.tipo === 'escudo') { const v = datos && datos[c.id]; if (v) nombres[v] = 'escudo_' + c.id.replace(/\W/g, '_') + '.png'; }
    // el script que funde los cortes de los recortes se ejecuta a mano (antes de animar), no con su temporizador
    let cortes = null;
    h = h.replace(/<script>setTimeout\(\(\)=>\{([\s\S]*?)\},1200\)<\/script>/, (m, js) => { cortes = js; return ''; });
    return { h, nombres, cortes };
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
    for (const e of d.querySelectorAll('*')) for (const at of [...e.attributes]) if (at.value.includes(VACIO) || at.value.includes(LLENO)) e.setAttribute(at.name, at.value.replace(/[\u2063\u2064]/g, ''));
    for (const t of nodos) if (/[\u2063\u2064]/.test(t.textContent)) t.textContent = t.textContent.replace(/[\u2063\u2064]/g, '');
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
    for (const t of conV) {
      if (!t.parentElement) continue;
      let cand = null;
      for (let e = t.parentElement, k = 0; e && e !== d.body && k < 4; e = e.parentElement, k++) {
        const ts = textos(e), s = ts.map((x) => x.textContent).join(' ');
        if (s.includes(LLENO)) break;                               // aquí ya hay un dato: no se toca
        if (oculto(e.parentElement) && e.parentElement !== d.body) break;
        if (letras(s) > 40 || area(e) > 0.25 || letraMax(ts) > 90) break;
        cand = e;
      }
      if (cand && !(letras(textos(cand).map((x) => x.textContent).join('')) === 0 && imagen(cand))) { esconde(cand); escondidos.push(cand); }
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
  G.montar = async (iframe, id, datos, op = {}) => {
    const avisa = op.alProgreso || (() => {});
    avisa('preparando', 0, '');
    const pz = await G.pieza(id);
    const { h: h0, nombres, cortes } = await preparaHTML(pz, datos || {}, op.conEjemplo);
    const ejemplo = (await preparaHTML(pz, { enCasa: (datos || {}).enCasa }, true)).h;
    avisa('letras', 0, '');
    let h = h0.replace(/<head>/i, '<head><base href="' + G.base + '">');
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
    if (op.alMontar) op.alMontar(w);
    w.__ajustes = ajustaTextos(w, ejemplo.replace(/<head>/i, '<head><base href="' + G.base + '">'), pz.w, pz.h);
    limpia(w);
    if (cortes) { try { w.eval('(()=>{' + cortes + '})()'); } catch (e) { /* sin fundido */ } }
    arreglaMascaras(w);
    if (op.antesDeAnimar) op.antesDeAnimar(w);
    w.__VAR = pz.var; w.__PAPEL = pz.papel;
    COREO = COREO || await texto('lib/coreografia.js');
    w.eval(COREO);
    if (!w.__grada) throw new Error('La animación no ha arrancado');
    w.__pieza = pz;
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
    let propioIframe = false;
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
      const DUR = w.__grada.dur || 6.5, N = Math.round(DUR * FPS);
      const vc = await codecVideo(OW, OH, mov); if (!vc) throw new Error('Este navegador no puede codificar H.264.');
      // sonido (antes del vídeo: así se sabe si va con o sin audio)
      let audioBuf = null, ac = null;
      try { audioBuf = await G.sonido(pz, w.__grada.eventos, DUR); ac = await codecAudio(audioBuf.sampleRate, audioBuf.numberOfChannels); } catch (e) { audioBuf = null; }
      const muxer = new Mp4Muxer.Muxer({ target: new Mp4Muxer.ArrayBufferTarget(), video: { codec: 'avc', width: OW, height: OH, frameRate: FPS },
        ...(ac ? { audio: { codec: 'aac', sampleRate: ac.sampleRate, numberOfChannels: ac.numberOfChannels } } : {}), fastStart: 'in-memory', firstTimestampBehavior: 'offset' });
      let fallo = null;
      const ve = new VideoEncoder({ output: (c, m) => muxer.addVideoChunk(c, m), error: (e) => { fallo = e; } });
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
      return { blob, url: URL.createObjectURL(blob), segundos: +s.toFixed(1), mb: blob.size / 1e6, ancho: OW, alto: OH, audio: !!ac, codec: vc.codec, msFoto: Math.round(tCap / N), ajustes: w.__ajustes };
    } finally {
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
