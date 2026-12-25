/* Grada · DEPORTE e IDIOMA de las piezas (fase 2, 13/12/2026).
 *
 * Cualquier plantilla sirve para cualquier deporte (futbol | sala | basket | balonmano | voley | hockey) y en español o catalán.
 * Al cambiar de deporte cambian los fondos (pabellón, campo), el jugador de ejemplo (misma pose), las palabras del
 * diseño («GOL» → «CANASTA», «1.ª PARTE» → «1.ª MITAD»), las estadísticas, las posiciones y las filas de la alineación.
 * En catalán se traducen las palabras del diseño, las fechas, los ordinales (1r, 2a) y los apóstrofos (GOL D'ÀLEX).
 * Los datos que pone el usuario no se tocan nunca.
 *
 * Datos: deporte.json (lo hace _build/deporte_runtime.py con las tablas de la fase 1).
 * Lo engancha lib/generador.js en preparaHTML (antes y después de rellenar). También lo usa la V2 (etiquetas, galería).
 *
 * API (window.GradaDeporte)
 *  cargar(base?) → Promise<datos>          carga deporte.json una vez
 *  natal(pz | id) → deporte con el que nació la pieza
 *  toca(pz, datos) → true si hay que cambiar algo (otro deporte o catalán)
 *  antes(pz, datos, conEjemplo) → {pz, datos}   copia de la pieza con imágenes, palabras y fechas cambiadas
 *  despues(html, pz, datos) → html              ordinales y apóstrofos en catalán (con los datos ya puestos)
 *  palabra(texto, de, a, idioma) → texto         traduce un texto suelto del diseño (sin datos)
 *  etiqueta(texto, deporte, idioma) → texto      etiqueta de un campo del formulario («Goles de tu club» → «Punts del teu club»)
 *  ejemplo(valor, de, a, idioma) → valor         estadística o posición de ejemplo del otro deporte
 *  filas(id) → nº de filas de alineación de la pieza (o 0)   ·  n(deporte) → titulares (11, 5, 5, 7, 6)
 *  mini(id, deporte, k) → miniatura del deporte ('cf' con foto | 'sf' sin foto) o null
 *  cambiaCa(id, deporte?) · miniCa(id, deporte|null, k) ('o'|'sf'|'cf') · videoCa(id) → lo mismo en catalán (ca_minis.json)
 */
(function () {
  'use strict';
  const D = {};
  const DEPS = ['futbol', 'sala', 'basket', 'balonmano', 'voley', 'hockey'];
  D.DEPORTES = DEPS;
  let J = null, CARGA = null;
  const raiz = document.currentScript ? new URL('..', document.currentScript.src).href : null;
  D.cargar = (base) => (CARGA = CARGA || fetch(new URL('deporte.json', base || raiz || (window.Grada && window.Grada.base) || location.href).href)
    .then((r) => { if (!r.ok) throw new Error('deporte.json ' + r.status); return r.json(); })
    // miniaturas por deporte (las hace _build/minis_deporte.mjs; si aún no están, se usa la del deporte original)
    .then((j) => fetch(new URL('deporte_minis.json', base || raiz || (window.Grada && window.Grada.base) || location.href).href)
      .then((r) => (r.ok ? r.json() : null)).catch(() => null).then((m) => { if (m && m.minis) j.minis = m.minis; return j; }))
    // miniaturas y vídeos en catalán (_build/ca_minis.mjs); sin ellas, la galería usa las de español
    .then((j) => fetch(new URL('ca_minis.json', base || raiz || (window.Grada && window.Grada.base) || location.href).href)
      .then((r) => (r.ok ? r.json() : null)).catch(() => null).then((m) => { if (m) { j.caM = m; j.caSet = new Set(m.lista || []); } return j; }))
    .then((j) => { J = j; prepara(); return j; })
    .catch((e) => { CARGA = null; throw e; }));
  D.listo = () => !!J;
  D.datos = () => J;

  const L = '\\p{L}\\p{N}';
  const escRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  // misma forma de mayúsculas que el original: «GOL» → «CANASTA», «Gol» → «Canasta», «gol» → «canasta»
  function comoOriginal(orig, rep) {
    const letras = orig.replace(/[^\p{L}]/gu, '');
    if (!letras || letras === letras.toLocaleUpperCase('es')) return rep;
    if (letras === letras.toLocaleLowerCase('es')) return rep.toLocaleLowerCase('ca');
    const r = rep.toLocaleLowerCase('ca'), i = r.search(/\p{L}/u);
    return i < 0 || /^%/.test(r) ? r : r.slice(0, i) + r[i].toLocaleUpperCase('ca') + r.slice(i + 1);   // «% de tiro», no «% De tiro»
  }
  // una palabra o frase como expresión: sin pegarse a otras letras; «·» en una frase = un dato (hueco) o el punto «·»
  const HUECO = '(?:·|\\ue000\\d+\\ue001)';
  function patron(clave) {
    const partes = clave.trim().split('·');
    const cuerpo = partes.map((p) => p.trim().split(/\s+/).filter(Boolean).map(escRe).join('\\s+')).join('\\s*(' + HUECO + ')\\s*');
    const ini = /^[\p{L}\p{N}]/u.test(clave.trim()) ? '(?<![' + L + '])' : '', fin = /[\p{L}\p{N}]$/u.test(clave.trim()) ? '(?![' + L + '])' : '';
    return new RegExp(ini + cuerpo + fin, 'giu');
  }
  let FR = null, PAL = null;
  function prepara() {
    // frases (de la más larga a la más corta) y palabras del catalán
    FR = Object.entries(J.ca.frases).sort((a, b) => b[0].length - a[0].length).map(([k, v]) => [patron(k), v, k.includes('·')]);
    PAL = Object.entries(J.ca.palabras).filter(([k, v]) => k !== v).sort((a, b) => b[0].length - a[0].length).map(([k, v]) => [patron(k), v]);
  }
  // palabras del deporte: lo del deporte de origen → lo del deporte de destino (en el idioma pedido)
  const SPORT = new Map();
  const CRUZA = new Set(['gol_titulo', 'gol', 'goles', 'goleador', 'goleadores', 'maximo_goleador', 'primera_parte', 'segunda_parte', 'primera_parte_larga', 'lugar', 'deporte', 'golazo', 'estadio', 'canastas', 'alineacion', 'mister']);
  function tablaDeporte(de, a, idioma) {
    const k = de + '>' + a + '>' + idioma;
    if (!SPORT.has(k)) {
      const vistas = new Set(), l = [];
      const mete = (o, v) => { if (!o || !v || vistas.has(o.toUpperCase())) return; vistas.add(o.toUpperCase()); if (o !== v) l.push([patron(o), v, o]); };
      for (const e of J.sport) mete(e.es[de], e[idioma][a]);
      // piezas que ya mezclaban deportes («1.ª PARTE» en una de básquet, «CAMPO» en una de pabellón): también se cambian
      for (const e of J.sport) if (CRUZA.has(e.id)) for (const x of DEPS) mete(e.es[x], e[idioma][a]);
      l.sort((x, y) => y[2].length - x[2].length);
      SPORT.set(k, l);
    }
    return SPORT.get(k);
  }
  // traduce un texto (puede llevar huecos N): primero el deporte, luego frases y palabras del catalán.
  // Lo ya cambiado se protege para que no se traduzca dos veces.
  function traduce(s, de, a, idioma) {
    if (idioma === 'ca') s = s.replace(/[¡¿]/g, '');   // en catalán no se abren exclamaciones ni preguntas
    if (!/\p{L}/u.test(s)) return s;
    const guard = [];
    const guarda = (t) => '' + (guard.push(t) - 1) + '';
    const aplica = (re, v, conHueco) => {
      s = s.replace(re, (...m) => {
        const orig = m[0], gr = m.slice(1, -2).filter((x) => typeof x === 'string');
        let out = comoOriginal(orig.replace(/\d+/g, ''), v);
        if (conHueco) { let i = 0; out = out.replace(/·/g, () => (gr[i] !== undefined ? gr[i++] : '·')); }
        return guarda(out);
      });
    };
    if (de !== a || idioma === 'ca') for (const [re, v] of tablaDeporte(de, a, idioma)) aplica(re, v, false);
    if (idioma === 'ca') {
      for (const [re, v, h] of FR) aplica(re, v, h);
      for (const [re, v] of PAL) aplica(re, v, false);
      s = s.replace(/¡/g, '').replace(/¿/g, '');
    }
    return s.replace(/(\d+)/g, (_, i) => guard[+i]);
  }
  D.palabra = (t, de, a, idioma) => (J ? traduce(String(t), de || a, a || de, idioma || 'es') : t);

  // etiquetas HTML (con atributos entre comillas que pueden llevar «<» o «>», como los SVG dentro de url())
  const TAG = /(<(?:[^>"']|"[^"]*"|'[^']*')*>)/;
  // aplica fn a cada texto visible del HTML (fuera de etiquetas, <style> y <script>)
  function enTextos(html, fn) {
    const partes = html.split(TAG);
    let salta = null;
    for (let i = 0; i < partes.length; i++) {
      const p = partes[i];
      if (i % 2) {
        const m = /^<(\/?)(style|script)\b/i.exec(p); if (m) salta = m[1] ? null : m[2].toLowerCase();
        // palabras que el diseño repite o pinta desde un atributo (data-word="QUINTETO", data-txt)
        else if (!salta && /\sdata-(?:word|txt)="/.test(p)) partes[i] = p.replace(/(\sdata-(?:word|txt)=")([^"]*)"/g, (x, a, v) => a + (/\p{L}/u.test(v) ? fn(v, i, partes) : v) + '"');
        continue;
      }
      if (!salta && p && /\p{L}/u.test(p)) partes[i] = fn(p, i, partes);
    }
    return partes.join('');
  }
  // textos visibles en orden (para palabras partidas en varias cajas: CLASIFI|CACIÓN)
  function partidas(html, idioma) {
    if (idioma !== 'ca') return html;
    const partes = html.split(TAG), txt = [];
    let salta = null;
    partes.forEach((p, i) => {
      if (i % 2) { const m = /^<(\/?)(style|script)\b/i.exec(p); if (m) salta = m[1] ? null : m[2].toLowerCase(); return; }
      if (!salta && p.trim()) txt.push(i);
    });
    for (let k = 0; k < txt.length; k++) {
      for (const e of J.ca.partidas) {
        const n = e.es.length; if (k + n > txt.length) continue;
        let ok = true;
        for (let j = 0; j < n && ok; j++) if (partes[txt[k + j]].trim().toUpperCase() !== e.es[j].toUpperCase()) ok = false;
        if (!ok) continue;
        for (let j = 0; j < n; j++) { const t = partes[txt[k + j]]; partes[txt[k + j]] = t.replace(t.trim(), '' + comoOriginal(t.trim(), e.ca[j]) + ''); }
        k += n - 1; break;
      }
    }
    return partes.join('');
  }
  // palabras deletreadas (una letra por caja, como gol_franja): se rehacen las cajas con la palabra nueva
  function deletreadas(html, de, a, idioma) {
    return html.replace(/(?:<span>[^<\s]<\/span>){2,}/g, (m) => {
      const letras = [...m.matchAll(/<span>([^<])<\/span>/g)].map((x) => x[1]).join('');
      const nueva = traduce(letras, de, a, idioma);
      if (nueva === letras) return m;
      return '' + [...nueva.replace(/[¡!¿?\s]/g, '')].map((c) => '<span>' + c + '</span>').join('') + '';
    });
  }

  // ── fechas en catalán ──
  const caso = (s, c) => c === 'U' ? s.toLocaleUpperCase('ca') : c === 'L' ? s.toLocaleLowerCase('ca') : c === 'T' ? s.slice(0, 1).toLocaleUpperCase('ca') + s.slice(1).toLocaleLowerCase('ca') : s;
  const p2 = (n) => String(n).padStart(2, '0');
  function fechaCa(d, k) {
    const wd = (d.getUTCDay() + 6) % 7, F = J.ca.fechas;
    switch (k) {
      case 'd': return String(d.getUTCDate()); case 'dd': return p2(d.getUTCDate());
      case 'm': return String(d.getUTCMonth() + 1); case 'mm': return p2(d.getUTCMonth() + 1);
      case 'yyyy': return String(d.getUTCFullYear()); case 'yy': return p2(d.getUTCFullYear() % 100);
      case 'dl': case 'd3': case 'd3s': return F[k][wd];
      case 'ml': case 'm3': return F[k][d.getUTCMonth()];
      default: return null;   // inglés (de, me…): se queda como estaba
    }
  }

  // ── lo de antes de rellenar ──
  D.natal = (pz) => {
    if (typeof pz === 'string') return (J && J.natal[pz]) || 'futbol';
    return pz.deporte || (J && (J.clubes[pz.club] || J.natal[pz.id])) || 'futbol';
  };
  const norm = (dep) => (DEPS.includes(dep) ? dep : null);
  D.toca = (pz, datos) => {
    if (!datos) return false;
    const a = norm(datos.deporte), id = datos.idioma === 'ca' ? 'ca' : 'es';
    return id === 'ca' || (!!a && a !== D.natal(pz));
  };
  D.n = (dep) => (J ? J.deportes[dep].n : { futbol: 11, sala: 5, basket: 5, balonmano: 7, voley: 6, hockey: 5 }[dep]) || 11;
  D.filas = (id) => (J && J.filas[id]) || 0;
  // catalán: ¿cambia algún texto de la pieza (en su deporte o en otro)? Si no, vale la miniatura o el vídeo de español
  D.cambiaCa = (id, dep) => !J || !J.caM ? true : dep ? !!(J.caM.listaDep && (J.caM.listaDep[id] || []).includes(dep)) : J.caSet.has(id);
  D.miniCa = (id, dep, k) => { const m = J && J.caM; if (!m) return null; const o = dep ? m.dep && m.dep[id] && m.dep[id][dep] : m.minis && m.minis[id]; return (o && o[k]) || null; };
  D.videoCa = (id) => (J && J.caM && J.caM.videos && J.caM.videos[id]) || null;
  D.mini = (id, dep, k) => (J && J.minis && J.minis[id] && J.minis[id][dep] && J.minis[id][dep][k]) || null;

  // estadísticas y posiciones de ejemplo: la n-ésima del deporte de origen → la n-ésima del de destino
  D.ejemplo = (v, de, a, idioma) => {
    if (!J || v == null || typeof v !== 'string' || !v.trim()) return v;
    const t = v.trim(), up = t.toLocaleUpperCase('es');
    const busca = (l) => (l || []).findIndex((x) => x.toLocaleUpperCase('es') === up);
    // el ejemplo puede venir de otro deporte que el de la pieza (p. ej. posiciones de sala en una pieza de fútbol): se busca primero en el suyo y luego en los demás
    const origenes = [de].concat(Object.keys(J.pos).filter((x) => x !== de && x !== a));
    for (const [tabla, ks] of [[J.est, ['es']], [J.pos, ['es', 'abrev_es']]]) for (const de2 of origenes) {
      const o = tabla[de2], dst = tabla[de === a ? de2 : a]; if (!o || !dst) continue;   // mismo deporte (solo idioma): se traduce dentro del deporte donde está la palabra
      for (const k of ks) {
        const i = busca(o[k]); if (i < 0) continue;
        const k2 = idioma === 'ca' ? k.replace('es', 'ca') : k;
        let l = dst[k2];
        // sin abreviaturas (balonmano, vóley): iniciales («Extremo izquierdo» → EI) o 3 letras («Central» → CEN)
        if (!l && k.startsWith('abrev')) l = (dst[idioma === 'ca' ? 'ca' : 'es'] || []).map((x) => { const w = x.split(/[\s-]+/); return (w.length > 1 ? w.map((y) => y[0]).join('') : x.slice(0, 3)).toLocaleUpperCase('es'); });
        if (!l) l = dst[idioma === 'ca' ? 'ca' : 'es'];
        if (!l || !l.length) continue;
        return comoOriginal(t, l[i % l.length].toLocaleUpperCase('ca'));
      }
    }
    return v;
  };
  // fechas escritas en el ejemplo («12 y 13 de diciembre», «Sábado 12 de abril») → catalán
  const MES_ES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
  const DIA_ES = ['lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado', 'domingo'];
  function fechaTxtCa(v) {
    const re = new RegExp('(\\b(?:de|del)\\s+)?\\b(' + MES_ES.join('|') + ')\\b', 'giu');
    if (!re.test(v)) return null;
    const cs = (o) => (o === o.toLocaleUpperCase('es') ? 'U' : o[0] === o[0].toLocaleUpperCase('es') ? 'T' : 'L');
    const F = J.ca.fechas;
    let x = v.replace(re, (m, de, mes) => {
      const ca = F.ml[MES_ES.indexOf(mes.toLowerCase())], vocal = /^[aeiouàèéíòóú]/i.test(ca);
      return (de ? caso(vocal ? "d’" : 'de ', cs(de.trim())) : '') + caso(ca, cs(mes));
    });
    x = x.replace(new RegExp('\\b(' + DIA_ES.join('|') + ')\\b', 'giu'), (m) => caso(F.dl[DIA_ES.indexOf(m.toLowerCase())], cs(m)));
    return x.replace(/(\d)\s+y\s+(\d)/gi, (m, a, b) => a + (m.includes('Y') ? ' I ' : ' i ') + b);
  }
  // un texto de ejemplo solo se traduce si TODAS sus palabras están en la tabla (si no, saldría a medias: «a el pecho»)
  let CONOCE = null;
  const cubierto = (v, extra) => {
    if (!CONOCE) {
      CONOCE = new Set();
      const mete = (t) => String(t).toLocaleUpperCase('es').split(/[^\p{L}]+/u).forEach((w) => w && CONOCE.add(w));
      Object.keys(J.ca.palabras).forEach(mete); Object.keys(J.ca.frases).forEach(mete);
      J.sport.forEach((e) => Object.values(e.es).forEach(mete));
    }
    return String(v).toLocaleUpperCase('es').split(/[^\p{L}]+/u).every((w) => !w || w.length < 2 || CONOCE.has(w) || (extra && extra.has(w)));
  };
  // campos de ejemplo que son nombres (clubes, jugadores, patrocinador…): no se traducen nunca
  const NOMBRE = /(^|\.)(club|corto|rival|rival_corto|siglas|redes|jugador|nombre|autor|entra|sale|mvp|mister|entrenador|patrocinador|apodo|dorsal)(\.|$)|\.goles\.\d+\.\d|(^|\.)once\.|\.partidos\.\d+\.(rival|nombre)|equipos?\.\d+\.(nombre|corto)/;

  const MARCADOR = { futbol: [[2, 1], [1, 3], [3, 2]], sala: [[4, 2], [3, 5], [5, 3]], basket: [[84, 79], [76, 81], [92, 88]], balonmano: [[28, 24], [25, 27], [31, 26]], voley: [[3, 1], [2, 3], [3, 0]], hockey: [[5, 3], [2, 4], [4, 2]] };
  const GRUPO = { futbol: 'f', sala: 'f', basket: 'b', balonmano: 'm', voley: 'v', hockey: 'h' };
  D.antes = (pz, datos, conEjemplo) => {
    if (!J || !D.toca(pz, datos)) return { pz, datos };
    const de = D.natal(pz), a = norm(datos.deporte) || de, idioma = datos.idioma === 'ca' ? 'ca' : 'es';
    const cambiaDep = a !== de;
    const img = (html) => html.replace(/r\/((?:fotos|texturas)_[^"')\s&;]+)/g, (m, n) => {
      if (!cambiaDep) return m;
      const j = J.jug[n] && J.jug[n][a]; if (j) return j;
      const i = J.img[n] && J.img[n][a]; if (i) return 'r/../' + i;   // «r/../» para que el motor la meta dentro como las de r/
      return m;
    });
    const svg = (html) => (!cambiaDep || !J.svg_horas[a] || pz.d !== 'horas') ? html
      : html.replace(/(<svg class="campo"[^>]*>)[\s\S]*?(<\/svg>)/, (m, x, y) => x + J.svg_horas[a] + y);
    const texto = (html) => {
      html = deletreadas(html, de, a, idioma);
      html = partidas(html, idioma);
      html = enTextos(html, (t) => t.split(/([\s\S]*?)/).map((x) => x.startsWith('') ? x : traduce(x, de, a, idioma)).join(''));
      return html.replace(/[]/g, '');
    };
    // vóley: no hay minutos, el número es el set («SET 3», sin la comilla del minuto)
    const sinMinuto = (html) => (a === 'voley' && de !== 'voley') ? html.replace(/(\ue000\d+\ue001)[′’']/g, '$1') : html;
    // la palabra gigante de gol_franja (una sola caja estirada): en básquet «+2» (CANASTA quedaría aplastada)
    const gigante = (html) => (a === 'basket' && pz.d === 'gol_franja') ? html.replace(/(<div class="gw"[^>]*>)([^<]*)(<\/div>)/g, (m, x, t, y) => /GOL/i.test(t) ? x + '\ue300+2\ue301' + y : m) : html;
    const conv = (html) => texto(gigante(svg(img(sinMinuto(html)))));
    // fechas: el formato se queda y los nombres de día/mes van en catalán
    const fechas = (huecos) => idioma !== 'ca' ? huecos : huecos.map((h) => {
      if (h.t !== 'd') return h;
      const v = datos[h.f] != null ? datos[h.f] : (conEjemplo ? pz.ejemplo[h.f] : null);
      const d = new Date(v + 'T12:00:00Z'); if (!v || isNaN(d)) return h;
      return Object.assign({}, h, { m: h.m.map((t) => { if (typeof t === 'string') return t; const x = fechaCa(d, t[0]); return x == null ? t : caso(x, t[1]); }) });
    });
    const pz2 = Object.assign({}, pz, { html: conv(pz.html), huecos: fechas(pz.huecos), __dep: { de, a, idioma } });
    if (pz.fuera) pz2.fuera = Object.assign({}, pz.fuera, { html: conv(pz.fuera.html), huecos: fechas(pz.fuera.huecos) });
    // palabras del diseño (campos «diseno») y lemas («SOMOS {corto}»): también cambian
    pz2.ejemplo = Object.assign({}, pz.ejemplo);
    pz2.campos = pz.campos.map((c) => {
      if (c.clase === 'derivado' && c.deriva) return Object.assign({}, c, { deriva: c.deriva.split(/(\{[\w.]+\})/).map((x) => /^\{/.test(x) ? x : traduce(x, de, a, idioma)).join('') });
      return c;
    });
    const tipo = new Map(pz.campos.map((c) => [c.id, c]));
    // el nombre del club del ejemplo dentro de una frase («de Marina somos») no impide traducirla
    const delClub = new Set(); for (const [f, v] of Object.entries(pz.ejemplo)) if (/(^|\.)(club|corto)$/.test(f) && typeof v === 'string') v.toLocaleUpperCase('es').split(/[^\p{L}]+/u).forEach((w) => w && delClub.add(w));
    const d2 = Object.assign({}, datos);
    for (const [f, v] of Object.entries(pz.ejemplo)) {
      const c = tipo.get(f) || {};
      if (typeof v !== 'string' || c.tipo === 'color' || c.tipo === 'escudo' || /^r\/|^#|^\d{4}-\d\d-\d\d$/.test(v)) continue;
      if (c.clase === 'diseno') pz2.ejemplo[f] = traduce(v, de, a, idioma);
      else if (conEjemplo && c.clase !== 'derivado' && !/(^|\.)campo(_corto)?(\.\d)?$/.test(f)) {
        const x = D.ejemplo(v, de, a, idioma), fx = idioma === 'ca' && x === v ? fechaTxtCa(v) : null;
        pz2.ejemplo[f] = fx != null ? fx : x !== v ? x : (NOMBRE.test(f) && !/(^|\.)once\.\d+\.2$|\.(stats|datos|atributos)(\.filas)?\.\d+\.\d+$/.test(f)) || (/(^|\.)once\.\d+\.2$/.test(f) && /^[A-ZÁÉÍÓÚ]{2,4}$/.test(v)) || !cubierto(v, delClub) ? v : traduce(v, de, a, idioma);   // posiciones (once.N.2) y etiquetas de estadísticas: sí se traducen
        // con nombres dentro no se traduce la frase, pero sí la palabra que va detrás de una cifra («Pons 9 goles» → «Pons 9 gols», «142 GOLES»)
        if (pz2.ejemplo[f] === v && (idioma === 'ca' || a !== de)) pz2.ejemplo[f] = v.replace(/(\d+\s+)(\p{L}+)(?![\p{L}])/gu, (m, n, w) => (cubierto(w) ? n + traduce(w, de, a, idioma) : m));
      }
    }
    // posiciones de la alineación de ejemplo al cambiar de deporte: el portero sigue de portero y el resto toma, en orden, las del deporte nuevo
    // (por número de lista salían cosas sin sentido: «Mediocentro» → «Portero», dos porteros)
    if (conEjemplo && a !== de && J.pos[a]) {
      const PORT = /^(portero|porter|por|portera)$/i, grupos = {};
      for (const f of Object.keys(pz.ejemplo)) { const m = f.match(/^(.*(?:^|\.)once)\.(\d+)\.2$/); if (m && typeof pz.ejemplo[f] === 'string' && pz.ejemplo[f].trim()) (grupos[m[1]] = grupos[m[1]] || []).push([+m[2], f]); }
      const P = J.pos[a], ca = idioma === 'ca';
      const ini = (l) => l.map((x) => { const w = x.split(/[\s-]+/); return (w.length > 1 ? w.map((y) => y[0]).join('') : x.slice(0, 3)).toLocaleUpperCase('es'); });
      for (const g of Object.values(grupos)) {
        g.sort((x, y) => x[0] - y[0]); let j = 0;
        for (const [, f] of g) {
          const v = pz.ejemplo[f].trim(), abrev = /^[A-ZÁÉÍÓÚ]{2,4}$/.test(v);
          const l = abrev ? (P[ca ? 'abrev_ca' : 'abrev_es'] || ini(P[ca ? 'ca' : 'es'])) : P[ca ? 'ca' : 'es'];
          if (!l || !l.length) continue;
          const tienePort = PORT.test(P.es[0]);
          const i = PORT.test(v) && tienePort ? 0 : tienePort ? 1 + (j++ % (l.length - 1)) : (j++ % l.length);
          pz2.ejemplo[f] = comoOriginal(v, l[i].toLocaleUpperCase('ca'));
        }
      }
    }
    // estadísticas del ejemplo al cambiar de deporte: lo que existe en el deporte nuevo se queda (Asistencias sigue siendo Asistencias);
    // lo que no existe allí («Penaltis forzados» en básquet, «Gol» en vóley) pasa a una estadística del deporte nuevo que no esté ya en la tarjeta
    if (conEjemplo && a !== de && J.est[a]) {
      const ALIAS = { 'GOL': 'GOLES', 'ASIST': 'ASISTENCIAS', 'ASISTENCIA': 'ASISTENCIAS', 'TIROS': 'TIROS A PUERTA', 'A PUERTA': 'TIROS A PUERTA', 'PENALTIS FORZADOS': 'PENALTIS', 'PENALTIS (7 M)': 'PENALTIS', 'PUNTO': 'PUNTOS', 'REBOTE': 'REBOTES', 'TAPÓN': 'TAPONES', 'PARADA': 'PARADAS' };
      const GEN = /^(MINUTOS|MIN|PASES|PASES BUENOS|% ACIERTO|%|RECUPERACIONES|KM|PTS|FÍSICO|FUERZA|DEFINICIÓN|TÁCTICA|VELOCIDAD|PARTIDOS|VALORACIÓN|EDAD|ALTURA|DORSAL)$/;
      const canon = (s) => { const u = String(s).trim().toLocaleUpperCase('es').replace(/\.$/, ''); return ALIAS[u] || u; };
      const ABR = { 'REBOTES': 'Reb.', 'LANZAMIENTOS': 'Lanz.', 'BLOQUEOS': 'Bloq.', 'ASISTENCIAS': 'Asist.', 'PARADAS': 'Par.', 'EXCLUSIONES': 'Excl.', 'TAPONES': 'Tap.', 'RECEPCIÓN': 'Rec.', 'ATAQUES': 'Atq.', 'TIROS A PUERTA': 'Tiros', 'PÉRDIDAS': 'Pérd.', 'OCASIONES': 'Ocas.', 'POSESIÓN': 'Pos.', 'PENALTIS (7 M)': 'Pen.', 'FALTAS DIRECTAS': 'F. dir.', 'TARJETAS AZULES': 'T. azul',
        'REBOTS': 'Reb.', 'LLANÇAMENTS': 'Llanç.', 'BLOCATGES': 'Bloc.', 'BLOCS': 'Blocs', 'ASSISTÈNCIES': 'Assist.', 'ATURADES': 'Atur.', 'EXCLUSIONS': 'Excl.', 'RECEPCIÓ': 'Rec.', 'TIRS A PORTA': 'Tirs', 'PÈRDUES': 'Pèrd.', 'OCASIONS': 'Ocas.', 'POSSESSIÓ': 'Poss.', 'PENALS (7 M)': 'Pen.', 'FALTES DIRECTES': 'F. dir.', 'TARGETES BLAVES': 'T. blava' };
      const ENTERA = new Set([].concat(...Object.values(J.est).map((x) => x.es.map((y) => y.toLocaleUpperCase('es')))));
      const TODAS = new Set([].concat(...Object.values(J.est).map((x) => x.es.map(canon))));
      const E = J.est[a], LI = E[idioma === 'ca' ? 'ca' : 'es'] || E.es, CN = E.es.map(canon);
      const grupos = {};
      for (const f of Object.keys(pz.ejemplo)) {
        const m = f.match(/^(.*\.(?:stats|datos|atributos)(?:\.filas)?)\.(\d+)\.(\d+)$/), v = pz.ejemplo[f];
        if (!m || f in datos || typeof v !== 'string' || !/\p{L}/u.test(v)) continue;
        (grupos[m[1] + '|' + m[3]] = grupos[m[1] + '|' + m[3]] || []).push([+m[2], f]);
      }
      for (const g of Object.values(grupos)) {
        g.sort((x, y) => x[0] - y[0]);
        if (!g.some(([, f]) => TODAS.has(canon(pz.ejemplo[f])))) continue;   // columna de etiquetas, no de números o textos («1.º de la liga»)
        const usados = new Set(), faltan = [];
        for (const [, f] of g) {
          const v = pz.ejemplo[f], c = canon(v), i = CN.indexOf(c);
          if (GEN.test(c)) continue;
          if (i >= 0 && !usados.has(i)) {
            usados.add(i);
            const t = v.trim();
            if (ENTERA.has(t.toLocaleUpperCase('es'))) pz2.ejemplo[f] = comoOriginal(t, LI[i].toLocaleUpperCase('ca'));   // «Penaltis (7 m)» en hockey → «Penaltis»
            else pz2.ejemplo[f] = idioma === 'ca' && cubierto(t) ? traduce(t, a, a, 'ca') : t;   // «Asist.», «Gol»: tal cual (en catalán, traducida)
          }
          else faltan.push(f);
        }
        const PCT = (s) => /^%|^(POSESIÓN|RECEPCIÓN)$/.test(s.toLocaleUpperCase('es'));
        for (const f of faltan) {
          // si la fila lleva porcentajes («58 %»), una estadística de porcentaje («% de tiro»); si no, una que no lo sea
          const mm = f.match(/^(.*)\.(\d+)\.\d+$/), fila = mm[1] + '.' + mm[2] + '.';
          const pct = Object.keys(pz.ejemplo).some((k) => k !== f && k.startsWith(fila) && /%/.test(String(pz.ejemplo[k])));
          let i = E.es.findIndex((s, j) => !usados.has(j) && PCT(s) === pct);
          if (i < 0) i = E.es.findIndex((s, j) => !usados.has(j));
          if (i < 0) break;
          usados.add(i);
          const v = pz.ejemplo[f].trim(); let w = LI[i];
          if (/\.$/.test(v)) w = ABR[w.toLocaleUpperCase('ca')] || (w.length <= 7 ? w : w.slice(0, 4) + '.');   // abreviada («asist.») → abreviada
          pz2.ejemplo[f] = comoOriginal(v, w.toLocaleUpperCase('ca'));
        }
      }
    }
    if (conEjemplo) {
      // el campo del ejemplo: «Pabellón de la Playa» ↔ «Campo Municipal» (y «Camp», «Pavelló» en catalán)
      const lugar = idioma === 'ca' ? (a === 'futbol' ? 'Camp' : 'Pavelló') : (a === 'futbol' ? 'Campo' : 'Pabellón');
      for (const f of Object.keys(pz.ejemplo)) if (/(^|\.)campo(_corto)?(\.\d)?$/.test(f) && typeof pz.ejemplo[f] === 'string' && !(f in datos))
        pz2.ejemplo[f] = pz.ejemplo[f].replace(/^(Campo|Pabellón|Estadio|Polideportivo|Pista|Camp|Pavelló)(?![\p{L}])/iu, (m) => comoOriginal(m, lugar.toUpperCase()));
    }
    if (conEjemplo && cambiaDep) {
      // marcador del ejemplo con cifras del deporte (básquet 84-79, balonmano 28-24)
      const M = MARCADOR[a];
      if (M && GRUPO[a] !== GRUPO[de]) {
        let i = 0;
        const pares = new Map();
        for (const f of Object.keys(pz.ejemplo)) { const m = /^(.*\.)(gf|gc)$/.exec(f); if (m) { if (!pares.has(m[1])) pares.set(m[1], M[i++ % M.length]); } }
        for (const [k, [x, y]] of pares) {
          const gf = pz.ejemplo[k + 'gf'], gc = pz.ejemplo[k + 'gc'];
          if (typeof gf === 'number' || /^\d+$/.test(String(gf))) pz2.ejemplo[k + 'gf'] = +gf >= +gc ? Math.max(x, y) : Math.min(x, y);
          if (typeof gc === 'number' || /^\d+$/.test(String(gc))) pz2.ejemplo[k + 'gc'] = +gf >= +gc ? Math.min(x, y) : Math.max(x, y);
        }
      }
      // máximos anotadores de básquet (24, 18, 12 puntos) en otro deporte: 3, 2, 1 goles
      if (de === 'basket' && a !== 'basket') {
        const cs = Object.keys(pz.ejemplo).filter((f) => /\.goles\.\d+\.\d$/.test(f) && /^\d+$/.test(String(pz.ejemplo[f])) && +pz.ejemplo[f] > 9);
        cs.sort((x, y) => +pz.ejemplo[y] - +pz.ejemplo[x]).forEach((f, i) => { if (!(f in datos)) pz2.ejemplo[f] = typeof pz.ejemplo[f] === 'number' ? Math.max(1, 3 - i) : String(Math.max(1, 3 - i)); });
      }
      if (a === 'voley' && de !== 'voley') for (const f of Object.keys(pz.ejemplo)) {
        // «38'», «38» o «Minuto 38» → número de set (1-5); la palabra «Minuto» la cambia luego la tabla del deporte
        const v = pz.ejemplo[f], m = /^((?:minuto|min\.?)\s*)?(\d{1,3})\s*[′’']?$/i.exec(String(v));
        const set = m ? Math.min(5, Math.max(1, Math.ceil(+m[2] / 25))) : 0;
        if (m && (/(^|\.)(minuto|min_corto|min)$/.test(f) || (/\.goles\.\d+\.\d$/.test(f) && /[′’']/.test(String(v)))) && !(f in datos)) pz2.ejemplo[f] = typeof v === 'number' ? set : String(pz2.ejemplo[f] ?? v).replace(/\d{1,3}\s*[′’']?/, String(set));
      }
      // alineación: solo los titulares del deporte (las filas que sobran se esconden solas al quedar vacías)
      const n = D.n(a);
      for (const c of pz.campos) { const m = /(?:^|\.)once(?:\.titulares|\.titular)?\.(\d+)\.(\d)$/.exec(c.id); if (m && +m[1] >= n && !(c.id in datos) && !/\.convocatoria\./.test(c.id)) d2[c.id] = ''; }   // la convocatoria lleva todos los convocados, no solo los titulares
    }
    return { pz: pz2, datos: d2 };
  };

  // ── lo de después de rellenar (con los datos puestos) ──
  const ORD_M = (n) => n === 1 ? '1r' : n === 2 ? '2n' : n === 3 ? '3r' : n === 4 ? '4t' : n + 'è';
  D.despues = (html, pz, datos) => {
    const x = pz && pz.__dep;
    if (!x || x.idioma !== 'ca') return html;
    return enTextos(html, (t) => t
      // ordinales: «3.º» → «3r», «2.ª» → «2a» (con o sin marcas de hueco entre medio)
      .replace(/(\d+)([⁢-⁤]*)\.?º/g, (m, n, k) => ORD_M(+n) + k)
      .replace(/(\d+)([⁢-⁤]*)\.?ª/g, (m, n, k) => n + 'a' + k)
      // apóstrofos: «DE ÀLEX» → «D'ÀLEX», «EL ONZE» → «L'ONZE» (delante de vocal o h)
      .replace(/(?<![\p{L}\p{N}])(DE|De|de|EL|El|el) ([⁢-⁤]*)(?=[AEIOUHÀÈÉÍÒÓÚaeiouhàèéíòóú])/gu, (m, w, k) => ({ DE: 'D', De: 'D', de: 'd', EL: 'L', El: 'L', el: 'l' })[w] + '’' + k));
  };

  // ── etiquetas del formulario ──
  const ET_CA = {
    'Pie': 'Peu', 'línea': 'línia', 'Línea': 'Línia', 'Boton': 'Botó', 'Botón': 'Botó', 'Texto': 'Text', 'Título': 'Títol', 'Subtítulo': 'Subtítol', 'Frase': 'Frase', 'Lema': 'Lema',
    'Etiqueta': 'Etiqueta', 'Temporada': 'Temporada', 'Categoría': 'Categoria', 'Lugar': 'Lloc', 'Mensaje': 'Missatge', 'Aviso': 'Avís', 'Cifra': 'Xifra', 'Palabra': 'Paraula',
    'Nombre del club': 'Nom del club', 'Nombre corto del club': 'Nom curt del club', 'Nombre corto': 'Nom curt', 'Escudo de tu club': 'Escut del teu club',
    'Escudo del rival': "Escut del rival", 'Escudo': 'Escut', 'Color principal': 'Color principal', 'Color oscuro': 'Color fosc', 'Color de las cajas': 'Color de les caixes',
    'Color fondo': 'Color de fons', 'Color del rival': 'Color del rival', 'Rival': 'Rival', 'Competición': 'Competició', 'Jornada': 'Jornada', 'Fecha': 'Data', 'Hora': 'Hora',
    'Minuto': 'Minut', 'Dorsal': 'Dorsal', 'Jugador': 'Jugador', 'Entrenador': 'Entrenador', 'Siglas': 'Sigles', 'Redes (@…)': 'Xarxes (@…)', 'Patrocinador': 'Patrocinador',
    'Nombre': 'Nom', 'Posición': 'Posició', 'texto': 'text', 'cifra': 'xifra', 'puesto': 'posició', 'nombre corto': 'nom curt', 'nombre': 'nom', 'Foto': 'Foto',
    'Equipo': 'Equip', 'Partido': 'Partit', 'Dato': 'Dada', 'Gol': 'Gol', 'Entra': 'Entra', 'Sale': 'Surt', 'Goleador': 'Golejador', 'Campo': 'Camp', 'Campo (corto)': 'Camp (curt)', 'Pista': 'Pista', 'Pista (corta)': 'Pista (curta)',
    'Categoría': 'Categoria', 'Lema': 'Lema', 'Título': 'Títol', 'Texto': 'Text', 'Resultado': 'Resultat', 'Goles': 'Gols', 'Asistencias': 'Assistències', 'Edad': 'Edat',
    'Partidos': 'Partits', 'Temporada': 'Temporada', 'Clasificación': 'Classificació', 'clasificación': 'classificació', 'Local': 'Local', 'Visitante': 'Visitant', 'escudo': 'escut',
  };
  D.etiqueta = (t, dep, idioma) => {
    if (!t) return t;
    let s = String(t);
    dep = norm(dep) || 'futbol'; idioma = idioma === 'ca' ? 'ca' : 'es';
    if (J) for (const [k, v] of Object.entries(J.etiquetas)) {
      const es = v.es.futbol; if (!es) continue;
      if (s === es || s.startsWith(es + ' ') || s.endsWith(' ' + es) || s.includes(' ' + es + ' ')) s = s.split(es).join(v[idioma][dep]);
    }
    if (idioma === 'es') return s;
    if (ET_CA[s]) return ET_CA[s];
    return s.split(/( · |\s*\(|\)\s*)/).map((p) => {
      if (ET_CA[p]) return ET_CA[p];
      const m = /^(\p{L}+)(\s+\d+)$/u.exec(p); if (m && ET_CA[m[1]]) return ET_CA[m[1]] + m[2];
      return J ? traduce(p, dep, dep, 'ca') : p;
    }).join('');
  };

  window.GradaDeporte = D;
})();
