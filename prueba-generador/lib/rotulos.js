/* Grada · acabado de los rótulos grandes («FINAL», «MVP», «¡GOL!», marcadores…) — 15/12/2026
 * Como en las versiones mejoradas con ChatGPT (mejora_chatgpt/RESUMEN.md, trucos 1, 2 y 8):
 *  · volumen: degradado vertical en la letra, más claro arriba y más oscuro abajo, sacado de SU color
 *    (el que ya ha dejado contrasteClub), así vale para cualquier club y no cambia la lectura;
 *  · sombra doble: una corta y dura y otra larga y suave (con drop-shadow, porque text-shadow taparía el degradado);
 *  · brillo suave del color del club detrás de las letras claras sobre fondo oscuro.
 * No cambia textos, tamaños ni sitio. Se aplica después de la coreografía (las letras ya están troceadas)
 * y deja en window.__rotulos lo que ha tocado (para comprobar el contraste).
 * Uso: GradaRotulos.aplicar(w, pz, datos)
 */
(function () {
  // cualquier color CSS (oklch, color(srgb…), rgb…) a rgb 0-255 con un píxel de canvas
  let cx0 = null;
  const rgbDe = (s) => {
    if (!s) return null;
    cx0 = cx0 || Object.assign(document.createElement('canvas'), { width: 1, height: 1 }).getContext('2d', { willReadFrequently: true });
    cx0.clearRect(0, 0, 1, 1); cx0.fillStyle = '#000'; cx0.fillStyle = s; cx0.fillRect(0, 0, 1, 1);
    const p = cx0.getImageData(0, 0, 1, 1).data; return { r: p[0], g: p[1], b: p[2], a: p[3] / 255 };
  };
  const lin = (c) => { c /= 255; return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); };
  const Y = (c) => 0.2126 * lin(c.r) + 0.7152 * lin(c.g) + 0.0722 * lin(c.b);
  const mezcla = (a, b, t) => ({ r: a.r + (b.r - a.r) * t, g: a.g + (b.g - a.g) * t, b: a.b + (b.b - a.b) * t });
  const css = (c, a) => `rgba(${Math.round(c.r)},${Math.round(c.g)},${Math.round(c.b)},${a == null ? 1 : a})`;
  const sat = (c) => { const M = Math.max(c.r, c.g, c.b), m = Math.min(c.r, c.g, c.b); return M ? (M - m) / M : 0; };
  const BL = { r: 255, g: 255, b: 255 }, NE = { r: 0, g: 0, b: 0 };

  function aplicar(w, pz, datos) {
    const d = w.document, W = pz && pz.w || w.innerWidth, g = w.__grada;
    if (!g || !g.tl) return [];
    const MIN = Math.max(80, W * 0.088);   // solo rótulos grandes (≈ 95 px en 1080)
    // se mide al final de la animación (al principio todo está transparente)
    g.tl.seek(g.dur, false);
    const club = rgbDe(datos && datos['colores.vivo'] || '') || null;
    const hechos = [], vistos = new Set();
    // dónde está cada texto de la pieza ANTES de tocar nada: el acabado no puede mover ninguno (15/12/2026)
    const cajaTexto = (e) => { const rg = d.createRange(); rg.selectNodeContents(e); return rg.getBoundingClientRect(); };
    const textos = [...d.body.querySelectorAll('*')].filter((e) => [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim()));
    const pos0 = new Map(textos.map((e) => [e, cajaTexto(e)]));
    const seMueve = () => textos.some((t) => { const a = pos0.get(t), b = cajaTexto(t); return Math.abs(a.left - b.left) > 1 || Math.abs(a.top - b.top) > 1 || Math.abs(a.right - b.right) > 1 || Math.abs(a.bottom - b.bottom) > 1; });
    const guarda = (st, ks) => ks.map((k) => [k, st.getPropertyValue(k), st.getPropertyPriority(k)]);
    const vuelve = (st, g) => { for (const [k, v, pr] of g) { if (v) st.setProperty(k, v, pr); else st.removeProperty(k); } };
    // palabras repetidas de fondo («FINAL FINAL FINAL…»): son decorado, no rótulo → no se tocan
    const raiz = (e) => { let k = e; while (k.parentElement && k.parentElement !== d.body && k.textContent.trim().length < 3) k = k.parentElement; return k; };
    const veces = new Map(), raices = new Set();
    for (const e of d.body.querySelectorAll('*')) if ([...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim()) && parseFloat(w.getComputedStyle(e).fontSize) >= MIN) raices.add(raiz(e));
    for (const k of raices) { const t = k.textContent.replace(/\s+/g, ' ').trim(); veces.set(t, (veces.get(t) || 0) + 1); }
    // fondo de cada letra: la primera caja opaca por encima (si la hay); si no, la luz media de la pieza
    // fondo de cada letra: lo que hay debajo de ella (elementsFromPoint) con color de fondo propio;
    // si solo hay imágenes, la luz media de la pieza
    const pe = d.createElement('style'); pe.textContent = '*{pointer-events:auto!important}'; d.head.appendChild(pe);
    const fondoDe = (e) => {
      const r = e.getBoundingClientRect(), vals = [];
      for (const [fx, fy] of [[0.5, 0.5], [0.15, 0.5], [0.85, 0.5], [0.5, 0.2], [0.5, 0.85]]) {
        const x = r.left + r.width * fx, y = r.top + r.height * fy;
        if (x < 0 || y < 0 || x >= w.innerWidth || y >= w.innerHeight) continue;
        for (const el of d.elementsFromPoint(x, y)) {
          if (el === e || e.contains(el) || el === d.documentElement) continue;
          const s2 = w.getComputedStyle(el), b = rgbDe(s2.backgroundColor);
          let o = 1; for (let k = el; k && k !== d.documentElement; k = k.parentElement) o *= +w.getComputedStyle(k).opacity;
          if (b && b.a * o > 0.6) { vals.push(Y(b)); break; }
          if ((el.tagName === 'IMG' || s2.backgroundImage !== 'none') && o > 0.6) break;   // imagen: no se sabe
        }
      }
      return vals.length ? vals.reduce((a, b) => a + b) / vals.length : null;
    };
    for (const e of d.body.querySelectorAll('*')) {
      if (vistos.has(e) || e.closest('[data-escudo-sf], svg, [data-rotulo]')) continue;
      if (!/^(DIV|SPAN|B|STRONG|EM|I|H1|H2|H3|P|SMALL|U)$/.test(e.tagName)) continue;
      if (![...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim())) continue;
      const cs = w.getComputedStyle(e), fs = parseFloat(cs.fontSize);
      if (!(fs >= MIN) || cs.display === 'none' || cs.visibility === 'hidden') continue;
      const c = rgbDe(cs.color), fill = rgbDe(cs.webkitTextFillColor || cs.color);
      if (!c || !fill || fill.a < 0.5 || c.a < 0.5) continue;                       // contorno o texto hueco
      if ((cs.webkitBackgroundClip || cs.backgroundClip) === 'text') continue;       // ya lleva degradado propio
      let o = 1; for (let x = e; x && x !== d.documentElement; x = x.parentElement) o *= +w.getComputedStyle(x).opacity;
      if (o * c.a < 0.6 || (fs > 230 && o < 0.8)) continue;                          // letras fantasma de fondo
      if (cs.mixBlendMode !== 'normal') continue;
      let borroso = false; for (let x = e; x && x !== d.body; x = x.parentElement) if (/blur/.test(w.getComputedStyle(x).filter)) { borroso = true; break; }
      if (borroso) continue;                                                         // letras desenfocadas de fondo
      // ¿qué hay detrás? la luz de la pieza (pz.luz) o, si no, se supone lo contrario de la letra
      const Lc = Y(c), claro = Lc > 0.42;
      if (Lc > 0.12 && Lc < 0.75 && sat(c) < 0.15) continue;                         // grises medios: van sobre cajas, no se tocan
      if ((veces.get(raiz(e).textContent.replace(/\s+/g, ' ').trim()) || 0) >= 3) continue;
      const fb = fondoDe(e), luz = fb != null ? fb : (typeof pz.luz === 'number' ? pz.luz : 0.3);
      // el degradado se aleja del fondo, nunca se acerca: letra más clara que la pieza → solo se aclara arriba;
      // letra más oscura → solo se oscurece abajo. Así se lee igual o mejor
      const sube = Lc > luz;
      // las palabras de color (segunda palabra del título, «GOLES», «VICTORIA») conservan su color: brillo suave arriba
      const vivo = sat(c) > 0.25;
      const arriba = sube ? mezcla(c, BL, vivo ? 0.22 : (Lc > 0.42 ? 0.55 : 0.38)) : mezcla(c, BL, 0.1);
      // blanco → plata (como ChatGPT); color → algo más oscuro abajo
      // y sin perder lectura: el tono de abajo se acerca al fondo como mucho un 12 % del contraste de antes
      const cr = (a, b) => (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05), c0 = cr(Lc, luz);
      let abajo = c;
      if (sube) {
        const hacia = sat(c) < 0.12 && Lc > 0.7 ? { r: 120, g: 128, b: 140 } : NE;
        for (let t = sat(c) < 0.12 && Lc > 0.7 ? 0.42 : (vivo ? 0.06 : 0.12); t > 0.01; t -= 0.03) { const m = mezcla(c, hacia, t); if (cr(Y(m), luz) >= c0 * 0.88) { abajo = m; break; } }
      } else abajo = mezcla(c, NE, 0.35);
      const medio = c;
      e.setAttribute('data-rotulo', '');
      const st = e.style;
      const g0 = guarda(st, ['background-image', '-webkit-background-clip', 'background-clip', '-webkit-text-fill-color', 'text-shadow']);
      st.setProperty('background-image', `linear-gradient(180deg, ${css(arriba)} 6%, ${css(medio)} 48%, ${css(abajo)} 100%)`, 'important');
      st.setProperty('-webkit-background-clip', 'text', 'important'); st.setProperty('background-clip', 'text', 'important');
      st.setProperty('-webkit-text-fill-color', 'transparent', 'important');
      st.setProperty('text-shadow', 'none', 'important');
      // las letras cursivas o muy juntas se salen de su caja y el degradado solo pinta dentro: se ensancha la caja
      // por los lados (relleno + margen negativo: no se mueve nada)
      const pl = parseFloat(cs.paddingLeft) || 0, pr = parseFloat(cs.paddingRight) || 0, ml = parseFloat(cs.marginLeft) || 0, mr = parseFloat(cs.marginRight) || 0, ex = fs * 0.2;
      const w0 = e.offsetWidth;
      const g1 = guarda(st, ['padding-left', 'padding-right', 'margin-left', 'margin-right', 'width', 'min-width', 'max-width', 'flex-shrink']);
      st.setProperty('padding-left', (pl + ex) + 'px', 'important'); st.setProperty('padding-right', (pr + ex) + 'px', 'important');
      st.setProperty('margin-left', (ml - ex) + 'px', 'important'); st.setProperty('margin-right', (mr - ex) + 'px', 'important');
      // caja de ancho fijo (border-box: el relleno se comía el sitio y las cifras de «Neón» se pisaban, 15/12/2026):
      // se ensancha lo mismo que el relleno para que el texto no se mueva
      if (cs.display !== 'inline' && w0 && e.offsetWidth < w0 + 2 * ex - 1) {
        st.setProperty('width', (w0 + 2 * ex) + 'px', 'important'); st.setProperty('min-width', (w0 + 2 * ex) + 'px', 'important');
        st.setProperty('max-width', 'none', 'important'); st.setProperty('flex-shrink', '0', 'important');
      }
      // si el ensanche mueve cualquier texto de la pieza (cajas centradas con translate, flex, marcadores…), se deshace;
      // y si entonces la letra se sale de su caja, sin degradado (se cortaría): solo las sombras
      if (seMueve()) {
        vuelve(st, g1);
        const q = cajaTexto(e), bb = e.getBoundingClientRect();
        if (q.left < bb.left - 1 || q.right > bb.right + 1) vuelve(st, g0);
        if (seMueve()) { vuelve(st, g0); }
      }
      const u = fs / 100;
      const sombras = sube
        ? [`drop-shadow(0 ${(2.2 * u).toFixed(1)}px 0 rgba(0,0,0,.45))`, `drop-shadow(0 ${(8 * u).toFixed(1)}px ${(14 * u).toFixed(1)}px rgba(0,0,0,.42))`]
        : [`drop-shadow(0 ${(1.6 * u).toFixed(1)}px 0 rgba(0,0,0,.22))`, `drop-shadow(0 ${(7 * u).toFixed(1)}px ${(12 * u).toFixed(1)}px rgba(0,0,0,.18))`];
      // brillo del club: solo letras claras (sobre fondo oscuro o de color) y si el club tiene color
      const tono = sat(c) > 0.35 ? c : (club && sat(club) > 0.3 ? club : null);
      if (sube && tono && luz < 0.45) sombras.push(`drop-shadow(0 0 ${(16 * u).toFixed(1)}px ${css(tono, 0.45)})`);
      const f0 = cs.filter && cs.filter !== 'none' ? cs.filter + ' ' : '';
      st.setProperty('filter', f0 + sombras.join(' '), 'important');
      const r = e.getBoundingClientRect();
      hechos.push({ t: e.textContent.trim().slice(0, 16), fs: Math.round(fs), x: r.left, y: r.top, w: r.width, h: r.height, c: [c.r, c.g, c.b], arriba: [arriba.r, arriba.g, arriba.b].map(Math.round), abajo: [abajo.r, abajo.g, abajo.b].map(Math.round), claro });
      // las letras troceadas de un mismo rótulo no se repiten como padres
      for (const k of e.querySelectorAll('*')) vistos.add(k);
    }
    pe.remove();
    g.tl.seek(0, false);
    w.__rotulos = hechos;
    return hechos;
  }
  window.GradaRotulos = { aplicar };
})();
