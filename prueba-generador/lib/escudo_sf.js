// Grada · escudo del club en las piezas «Sin foto» (14/12/2026, petición de Adri).
// Antes el escudo se pintaba en el hueco de la persona (a un lado, cortado o tapado). Ahora:
//  · se esconden todas las personas y se busca el mejor sitio CENTRADO en horizontal (abajo como cierre o arriba como
//    protagonista) donde el escudo quepa grande sin tocar ningún texto ni cruzar ninguna caja;
//  · si el diseño no deja sitio, cada estilo puede recolocar sus bloques solo en «Sin foto» (CONF[estilo].css);
//  · acabado de la referencia de ChatGPT sobre el PNG del club, sin redibujarlo: placa rellena con su silueta, canto
//    biselado con brillo, filo metálico, brillo diagonal suave, sombra doble y halo de luz detrás.
// Lo usa lib/generador.js (aplicaFoto, modo 'ninguna'). Deja w.__relleno = {cx, caja, W, H, pos} para comprobar.
(function () {
  // ── recolocar bloques en «Sin foto» por estilo (solo se aplica con fotoModo 'ninguna') ──
  // pos: 'abajo' | 'arriba' | 'centro' | 'auto'. css: reglas que solo se ponen en «Sin foto». alto: tope del escudo
  // (proporción del alto). Las reglas cambian sitio y tamaño de bloques ya existentes: nunca textos ni datos.
  // prep(h): recoloca bloques (h.q selector, h.r caja, h.cx centrar, h.top/h.bot poner arriba/abajo, h.mv mover, h.sc escalar).
  // Puede devolver {cx, anchoMax} (escudo junto a una tabla) o {y0, y1} (franja donde buscar sitio, en px).
  const CONF = {
    geometrico: { pos: 'abajo', solo: true, prep(h) {
      const t = h.q('.tjs')[0]; if (!t) return;
      // tarjetas anchas (cambio, filas): columna centrada; dos tarjetas estrechas: en fila. El escudo cierra abajo
      if ([...t.children].some((c) => h.r(c).width > h.W * 0.45)) { h.cx(t); return; }
      for (const [k, v] of [['flex-direction', 'row'], ['height', 'auto'], ['width', 'auto'], ['align-items', 'stretch'], ['left', '0px'], ['top', '0px']]) t.style.setProperty(k, v, 'important');
      for (const c of t.children) c.style.setProperty('width', '330px', 'important');
      h.cx(t); h.top(t, h.r(h.q('.tit, .tit > *')).bottom + h.H * 0.035);
    } },
    mes: { pos: 'centro', prep(h) {
      const c = h.q('.cel'), sub = h.q('.sub, .tit, .cab'), marca = h.q('.marca');
      if (c[0]) { h.cx(c[0]); h.top(c[0], h.r(sub).bottom + h.H * 0.035); }
      if (c[1]) { h.cx(c[1]); h.bot(c[1], (marca.length ? h.r(marca).top : h.H * 0.92) - h.H * 0.03); }
      for (const e of c.slice(2)) h.cx(e);
    } },
    cambios3: { pos: 'abajo', solo: true, fantasma: '.fant', prep(h) {
      const cuad = h.q('.cuad'), lis = h.q('.lis'), tri = h.q('svg.tri'), tit = h.q('.tit');
      const par = (l) => [l, ...tri.filter((t) => Math.abs(h.r(t).top + h.r(t).height / 2 - (h.r(l).top + h.r(l).height / 2)) < 90)];
      let y = cuad.length ? h.r(cuad).bottom + h.H * 0.03 : h.H * 0.08;
      const pila = [];
      if (lis[0]) pila.push(par(lis[0]));
      if (tit[0]) { h.sc(tit[0], h.H > h.W * 1.5 ? 0.78 : 0.62); pila.push([tit[0]]); }
      if (lis[1]) pila.push(par(lis[1]));
      // la caja del «MVP» lleva aire debajo de las letras: se recorta al apilar
      const spon = h.q('.spon'); if (spon.length) { h.cx(spon); h.bot(spon, h.H * 0.975); }
      for (const g of pila) { h.cx(g); h.top(g, y); const q = h.r(g); y = q.bottom - (g.includes(tit[0]) ? q.height * 0.2 : 0) + h.H * 0.012; }
    } },
    matchday: { pos: 'centro', prep(h) {
      const f = h.q('.franja'); if (f.length) h.bot(f, h.H * (h.H > h.W * 1.5 ? 0.86 : 0.955));
    } },
    partido_hoy: { pos: 'centro', prep(h) {
      const tits = h.q('.logo, .tit'), horas = h.q('.hora'), ce = h.q('.ce');
      if (tits.length) h.cx(tits);
      const marc = [...ce, ...horas.filter((e) => ce.some((c) => Math.abs(h.r(c).top - h.r(e).top) < 120))];
      const fin = horas.filter((e) => !marc.includes(e));
      const elip = h.q('body > svg').filter((s) => fin.some((f) => h.cruza(h.r(s), h.r(f))));
      // como ChatGPT: título, escudo, marcador, línea «vs» y «FINAL» abajo
      let y = h.H * 0.95;
      if (fin.length) { h.cx([...fin, ...elip]); h.bot([...fin, ...elip], y); y = h.r([...fin, ...elip]).top - h.H * 0.025; }
      const vs = h.q('.vs');
      for (const e of vs.slice().reverse()) { h.cx(e); h.bot(e, y); y = h.r(e).top - h.H * 0.006; }
      if (marc.length) { h.cx(marc); h.bot(marc, y - h.H * 0.012); }
    } },
    temporada: { pos: 'arriba', fantasma: '.anio', prep(h) {
      const t = h.q('.t1, .t2'), tj = h.q('.tj');
      if (t.length) h.cx(t);
      if (tj.length) { h.cx(tj); h.bot(tj, h.H * 0.93); }
    } },
    estadio_vertical: { pos: 'centro', prep(h) {
      if (h.H > h.W * 1.5) return;
      const vt = h.q('.vt'), co = h.q('.colm'); if (!vt.length || !co.length) return;
      const a = h.r(vt).right, b = h.r(co).left; if (b - a < h.W * 0.15) return;
      return { cx: (a + b) / 2 / h.W, anchoMax: (b - a) * 0.86 / h.W };
    } },
    agenda_lona: { pos: 'arriba', prep(h) {
      const fi = h.q('.fi'), sello = h.q('.sello').filter((e) => h.r(e).top > h.H * 0.5);
      if (!fi.length) return;
      fi.forEach((e) => h.sc(e, 0.86, '0 0'));
      let y = (sello.length ? h.r(sello).top : h.H * 0.9) - h.H * 0.015;
      for (const e of fi.slice().reverse()) { h.bot(e, y); y = h.r(e).top - h.H * 0.008; }
    } },
    jugador_semana: { prep(h) {
      // el círculo verde hace de medallón: centrado, y el escudo dentro
      const c1 = h.q('.c1'), c2 = h.q('.c2'); if (!c1.length) return;
      const dx = h.W / 2 - (h.r(c1).left + h.r(c1).width / 2); h.mv([...c1, ...c2], dx, 0);
      const q = h.r(c1); return { y0: q.top / h.H, y1: Math.min(0.97, q.bottom / h.H), alto: q.height * 0.62 / h.H };
    } },
    calendario_camisetas: { fantasma: '.eco, body > div:not([class])' },
    // como la referencia: el escudo junto a los datos, en el hueco libre entre la tira vertical y el bloque de la derecha
    cambios: { pos: 'centro', prep(h) {
      // como ChatGPT: marcador, MVP más arriba y el escudo grande en el centro, sobre el nombre
      const m = h.q('.marc')[0], t = h.q('.tit')[0]; if (!t) return;
      h.top(t, (m ? h.r(m).bottom : h.H * 0.2) + h.H * 0.01);
    } },
    mvp: { pos: 'centro', fantasma: '.franja, .funde', prep(h) {
      // Focus (referencia de Adri, _test/manlleu/ref_chatgpt.jpg): grande, a media altura, a la izquierda del «+3»
      const d = h.q('.der')[0]; if (!d) return; const a = h.W * 0.03, b = h.r(d).left - h.W * 0.01;
      const mas = [...d.querySelectorAll('*')].filter((e) => /^\+\s*\d/.test((e.textContent || '').trim()) && e.children.length === 0)[0];
      const q = mas ? h.r(mas) : null, cy = q ? (q.top + q.height / 2) : h.H * 0.5;
      const alto = Math.min((b - a) * 1.25, h.H * (h.H > h.W * 1.5 ? 0.3 : 0.42));
      return { cx: (a + b) / 2 / h.W, anchoMax: (b - a) * 0.95 / h.W, alto: alto / h.H,
        y0: Math.max(0.03, (cy - alto * 0.62) / h.H), y1: Math.min(0.97, (cy + alto * 0.62) / h.H) };
    } },
    mes_story: { pos: 'abajo', solo: true, fantasma: 'body > div:not([class])' },
    casa_calendario: { pos: 'abajo', fantasma: 'body > svg' },
    // fondos de palabras repetidas o gigantes: cuentan como fondo, el escudo va por delante
    goal_ventana: { fantasma: '.fila' },
    gol_repetido: { fantasma: '.fila' },
    valoraciones: { fantasma: '.fondo-t' },
    desafio: { fantasma: '.gigante' },
    gol_franja: { pos: 'abajo', solo: true, fantasma: '.col, .grande' },
    clasif_tabla: { pos: 'arriba', prep(h) {
      // como ChatGPT: grande, a la derecha del título, encima de la tabla
      const t = h.q('.top')[0], pa = h.q('.panel')[0]; if (!t || !pa) return;
      const a = h.r(t).right + h.W * 0.02, b = h.W * 0.96;
      return { cx: (a + b) / 2 / h.W, anchoMax: (b - a) * 0.92 / h.W, y0: h.r(t).top / h.H, y1: (h.r(pa).top - h.H * 0.01) / h.H, alto: 0.2 };
    } },
    siete_ideal: { pos: 'centro', prep(h) {
      // como ChatGPT: dentro del panel naranja donde iba el jugador, grande
      const c = h.q('.cel')[0], n = h.q('.nom')[0]; if (!c) return;
      const q = h.r(c);
      return { cx: (q.left + q.width / 2) / h.W, anchoMax: q.width * 0.9 / h.W, y0: q.top / h.H, y1: (n ? h.r(n).top : q.bottom) / h.H, alto: 0.3 };
    } },
    jugador_partido: { pos: 'centro', fantasma: '.rep, [class*=rep]', despues(d, w) {
      // sin la foto, el papel queda en blanco (como en ChatGPT) para que el escudo vaya encima
      const f = d.querySelector('.foto'); if (!f) return;
      f.style.setProperty('visibility', 'visible', 'important'); f.style.setProperty('background', 'linear-gradient(180deg,#f4f2ee,#e4e1da)', 'important');
      for (const e of f.querySelectorAll('img, canvas, video')) e.style.setProperty('visibility', 'hidden', 'important');
    }, prep(h) {
      // como ChatGPT: el escudo dentro del papel blanco, encima de las cifras
      const f = h.q('.foto')[0], st = h.q('.sts')[0]; if (!f) return;
      const q = h.r(f), cin = h.q('.cinta')[0];
      return { y0: (cin ? h.r(cin).bottom : q.top) / h.H, y1: (st ? h.r(st).top : q.bottom) / h.H, alto: 0.3, anchoMax: q.width * 0.8 / h.W };
    } },
    cromos: { pos: 'centro', fantasma: '.cielo', prep(h) {
      // como ChatGPT: el escudo dentro del cromo de la foto (el cielo del estadio)
      const c = h.q('.cielo')[0]; if (!c) return; const p = h.r(c);
      return { cx: (p.left + p.width / 2) / h.W, anchoMax: p.width * 0.86 / h.W, y0: p.top / h.H, y1: p.bottom / h.H, alto: p.height * 0.7 / h.H };
    } },
    gd_gran_dia: { pos: 'abajo', prep(h) {
      const chk = h.q('.chk'), tira = chk.filter((e) => { const q = h.r(e); return q.height > q.width * 4 && q.width < h.W * 0.08; });
      const x0 = tira.length ? h.r(tira).right : h.W * 0.08;
      const der = h.q('.chk, body > div').filter((e) => { const q = h.r(e); return !tira.includes(e) && q.left > h.W * 0.45 && q.top > h.H * 0.3 && q.bottom < h.H * 0.9 && q.width < h.W * 0.6 && /[\p{L}\p{N}]/u.test(e.textContent); });
      if (!der.length) return;
      const x1 = Math.min(...der.map((e) => h.r(e).left));
      const tit = chk.filter((e) => !tira.includes(e) && h.r(e).width > h.W * 0.3);
      return { cx: (x0 + x1) / 2 / h.W, anchoMax: (x1 - x0) * 0.82 / h.W, y0: tit.length ? Math.min(...tit.map((e) => h.r(e).top)) / h.H : 0.18, y1: 0.93 };
    } },
  };

  const imagen = (src) => new Promise((ok, ko) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ko(new Error('escudo')); i.src = src; });
  const rgbDe = (h) => { h = String(h || '').replace('#', ''); if (h.length === 3) h = h.replace(/./g, '$&$&'); const n = parseInt(h, 16); return isNaN(n) ? [34, 34, 34] : [n >> 16 & 255, n >> 8 & 255, n & 255]; };
  const hex = (c) => '#' + c.map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');
  const mezcla = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k);
  const luz = (c) => (0.299 * c[0] + 0.587 * c[1] + 0.114 * c[2]) / 255;
  const rgba = (c, a) => `rgba(${c.map(Math.round).join(',')},${a})`;

  // ── qué hay en la pieza montada (estado final, estático): textos, cajas con texto, imágenes pequeñas ──
  function mapa(w, W, H) {
    const d = w.document, out = { textos: [], cajas: [], imgs: [] }; mapa.cv = null;
    const ops = new Map(), opa = (e) => { if (!e || e === d.documentElement) return 1; if (ops.has(e)) return ops.get(e); const v = +w.getComputedStyle(e).opacity * opa(e.parentElement); ops.set(e, v); return v; };
    const alfa = (c) => { const v = (String(c).match(/[\d.]+/g) || []).map(Number); return v.length >= 4 ? v[3] : v.length ? 1 : 0; };
    const oculto = (e) => { for (let x = e; x && x !== d.documentElement; x = x.parentElement) { const q = w.getComputedStyle(x); if (q.display === 'none' || q.visibility === 'hidden') return true; } return false; };
    const conTexto = (e) => /[\p{L}\p{N}]/u.test((e.textContent || '').trim());
    for (const el of d.body.querySelectorAll('*')) {
      if (/^(SCRIPT|STYLE|PRE|LINK|META|BR)$/.test(el.tagName) || el.closest('[data-escudo-sf]')) continue;
      if (el.ownerSVGElement) continue;
      const cs = w.getComputedStyle(el);
      if (cs.display === 'none' || cs.visibility === 'hidden' || +cs.zIndex >= 2147483000) continue;
      const o = opa(el); if (o < 0.15) continue;
      const r = el.getBoundingClientRect();
      if (r.width < 2 || r.height < 2 || r.right < 0 || r.bottom < 0 || r.left > W || r.top > H) continue;
      const area = r.width * r.height;
      // textos (no los fantasma: contorno, casi transparentes o gigantes de fondo)
      if ([...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim())) {
        const recortado = /text/.test(cs.webkitBackgroundClip || '') || /text/.test(cs.backgroundClip || '');
        const fs = parseFloat(cs.fontSize) || 0;
        const tinta = recortado ? 1 : Math.max(alfa(cs.color), parseFloat(cs.webkitTextStrokeWidth) > 0 ? 0.25 * alfa(cs.webkitTextStrokeColor) : 0);
        const fantasma = o * tinta < 0.35 || (fs > 230 && o * tinta < 0.6);
        if (!fantasma && !oculto(el)) {
          const rg = d.createRange(); rg.selectNodeContents(el);
          // letras grandes: solo la altura real de las letras (la caja de la línea lleva mucho aire arriba y abajo)
          let ajusta = null;
          if (fs >= 50) {
            try {
              const g = (mapa.cv = mapa.cv || d.createElement('canvas').getContext('2d'));
              g.font = `${cs.fontStyle} ${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
              const t = g.measureText(el.textContent.trim() || 'H'), fa = t.fontBoundingBoxAscent, fd = t.fontBoundingBoxDescent;
              if (fa > 0 && t.actualBoundingBoxAscent > 0) ajusta = (q) => { const k = q.height / (fa + fd); return { y: q.top + Math.max(0, fa - t.actualBoundingBoxAscent) * k, h: (Math.min(fa, t.actualBoundingBoxAscent) + Math.min(fd, Math.max(0, t.actualBoundingBoxDescent))) * k }; };
            } catch (e) { ajusta = null; }
          }
          for (const q of rg.getClientRects()) if (q.width > 1 && q.height > 1) { const a = ajusta ? ajusta(q) : { y: q.top, h: q.height }; out.textos.push({ x: q.left, y: a.y, w: q.width, h: a.h, el }); }
        }
      }
      if (area > W * H * 0.5) continue;
      const tag = el.tagName.toLowerCase(), bgu = /url\(/.test(cs.backgroundImage || '');
      if (tag === 'img' || tag === 'svg' || tag === 'canvas' || (bgu && !conTexto(el))) {
        // imágenes pequeñas (iconos, escudos, logos) no se pisan; las grandes son fondo
        if (area < W * H * 0.16 && o > 0.3) out.imgs.push({ x: r.left, y: r.top, w: r.width, h: r.height, el });
        continue;
      }
      const pinta = alfa(cs.backgroundColor) * o > 0.25 || /gradient\(/.test(cs.backgroundImage || '') || bgu
        || ['Top', 'Bottom', 'Left', 'Right'].some((k) => parseFloat(cs['border' + k + 'Width']) >= 1 && alfa(cs['border' + k + 'Color']) * o > 0.2 && cs['border' + k + 'Style'] !== 'none');
      if (pinta && conTexto(el)) out.cajas.push({ x: r.left, y: r.top, w: r.width, h: r.height, el });
    }
    return out;
  }
  const cruza = (a, b, m = 0) => Math.min(a.x + a.w, b.x + b.w + m) - Math.max(a.x, b.x - m) > 0 && Math.min(a.y + a.h, b.y + b.h + m) - Math.max(a.y, b.y - m) > 0;
  const dentro = (a, b) => a.x >= b.x - 1 && a.y >= b.y - 1 && a.x + a.w <= b.x + b.w + 1 && a.y + a.h <= b.y + b.h + 1;
  // ¿el escudo en E choca con algo? textos e imágenes: nada (con margen); cajas: o fuera o dentro entera, nunca a caballo
  function choca(M, E, W) {
    const mt = W * 0.028, mi = W * 0.018;
    for (const t of M.textos) if (cruza(E, t, mt)) return t;
    for (const i of M.imgs) if (cruza(E, i, mi)) return i;
    for (const c of M.cajas) if (cruza(E, c, mi) && !dentro({ x: E.x - mi, y: E.y - mi, w: E.w + 2 * mi, h: E.h + 2 * mi }, c)) return c;
    return null;
  }
  // sitio centrado en horizontal (cx) más grande posible; con varios iguales, el de la preferencia
  function sitio(M, W, H, ar, pref, conf) {
    const altoMax = H * (conf.alto || (H > W * 1.5 ? 0.28 : 0.33)), anchoMax = W * (conf.anchoMax || 0.5), altoMin = Math.max(H * 0.1, W * 0.17);
    const cx = W * (conf.cx || 0.5), y0 = H * (conf.y0 != null ? conf.y0 : 0.035), y1 = H * (conf.y1 != null ? conf.y1 : 0.965);
    const cands = [];
    for (let hh = Math.min(altoMax, anchoMax / ar); hh >= altoMin; hh *= 0.96) {
      const ww = hh * ar, oks = [];
      for (let y = y0; y + hh <= y1; y += 6) { const E = { x: cx - ww / 2, y, w: ww, h: hh }, c = choca(M, E, W); if (!c) oks.push(E); else if (M.bloqueos && M.bloqueos.size < 12) M.bloqueos.add(Math.round(c.y) + '-' + Math.round(c.y + c.h) + ' ' + Math.round(c.x) + '-' + Math.round(c.x + c.w) + ' ' + ((c.el.className && c.el.className.baseVal === undefined ? c.el.className : '') || c.el.tagName) + ':' + (c.el.textContent || '').trim().slice(0, 16)); }
      // tramos libres: el escudo va en el centro del tramo (no pegado a lo de arriba o abajo)
      const tramos = []; for (const E of oks) { const t = tramos[tramos.length - 1]; if (t && E.y - t.b <= 7) t.b = E.y; else tramos.push({ a: E.y, b: E.y }); }
      for (const t of tramos) {
        const yc = (t.a + t.b) / 2 + hh / 2;
        const encaja = pref === 'arriba' ? yc < H * 0.5 : pref === 'abajo' ? yc > H * 0.5 : pref === 'centro' ? Math.abs(yc - H / 2) < H * 0.17 : true;
        if (conf.solo && !encaja) continue;
        cands.push({ x: cx - ww / 2, y: (t.a + t.b) / 2, w: ww, h: hh, nota: hh * (encaja ? 1 : 0.78) + (t.b - t.a) * 0.02 + (pref === 'abajo' ? yc : pref === 'arriba' ? -yc : 0) * 0.001 });
      }
      if (cands.length && hh < cands[0].h * 0.7) break;
    }
    cands.sort((p, q) => q.nota - p.nota);
    const mejor = cands[0] || null;
    return mejor;
  }

  // ── acabado: placa con la silueta, bisel, filo metálico, brillo (todo con el PNG del club, sin redibujarlo) ──
  async function acabado(src, elige) {
    const im = await imagen(src), L = 640, k = Math.min(L / im.naturalWidth, L / im.naturalHeight);
    const iw = Math.max(1, Math.round(im.naturalWidth * k)), ih = Math.max(1, Math.round(im.naturalHeight * k));
    const R = Math.round(Math.max(iw, ih) * 0.034), P = R + 4, cw = iw + 2 * P, ch = ih + 2 * P;
    const lienzo = () => { const c = document.createElement('canvas'); c.width = cw; c.height = ch; return c; };
    // escudo teñido (como antes: blanco sobre oscuro, color del club sobre claro)
    const E = lienzo(), ge = E.getContext('2d'); ge.drawImage(im, P, P, iw, ih);
    const a0 = ge.getImageData(0, 0, cw, ch).data;
    // silueta rellena: todo lo que no es «fuera» (relleno desde el borde por lo transparente)
    const fuera = new Uint8Array(cw * ch), pila = [];
    const abre = (i) => { if (!fuera[i] && a0[i * 4 + 3] < 60) { fuera[i] = 1; pila.push(i); } };
    for (let x = 0; x < cw; x++) { abre(x); abre((ch - 1) * cw + x); }
    for (let y = 0; y < ch; y++) { abre(y * cw); abre(y * cw + cw - 1); }
    while (pila.length) { const i = pila.pop(), x = i % cw, y = (i - x) / cw; if (x > 0) abre(i - 1); if (x < cw - 1) abre(i + 1); if (y > 0) abre(i - cw); if (y < ch - 1) abre(i + cw); }
    const S = lienzo(), gs = S.getContext('2d'), sd = gs.createImageData(cw, ch);
    let x0 = cw, y0 = ch, x1 = 0, y1 = 0;
    for (let i = 0; i < cw * ch; i++) if (!fuera[i]) { sd.data[i * 4 + 3] = 255; const x = i % cw, y = (i - x) / cw; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    gs.putImageData(sd, 0, 0);
    // cuánto de la silueta es escudo pintado: escudo macizo con letras caladas (mucho) o escudo de líneas (poco).
    // Los colores salen de ahí para que siempre se vea como en ChatGPT: relleno de color y dibujo en blanco
    let lleno = 0, dentroN = 0; for (let i = 0; i < cw * ch; i++) if (!fuera[i]) { dentroN++; if (a0[i * 4 + 3] > 128) lleno++; }
    const { tinta, placa, filo } = elige(dentroN ? lleno / dentroN : 0.5);
    ge.globalCompositeOperation = 'source-in';
    if (Array.isArray(tinta)) { const gt = ge.createLinearGradient(0, y0, 0, y1); tinta.forEach((c, i) => gt.addColorStop(i / (tinta.length - 1), c)); ge.fillStyle = gt; } else ge.fillStyle = tinta;
    ge.fillRect(0, 0, cw, ch); ge.globalCompositeOperation = 'source-over';
    // filo: la silueta ensanchada R px
    const F = lienzo(), gf = F.getContext('2d');
    for (let a = 0; a < 32; a++) for (const rr of [R * 0.5, R]) gf.drawImage(S, Math.cos(a / 32 * Math.PI * 2) * rr, Math.sin(a / 32 * Math.PI * 2) * rr);
    gf.drawImage(S, 0, 0);
    gf.globalCompositeOperation = 'source-in';
    const gF = gf.createLinearGradient(0, 0, 0, ch); filo.forEach((c, i) => gF.addColorStop(i / (filo.length - 1), c)); gf.fillStyle = gF; gf.fillRect(0, 0, cw, ch);
    gf.globalCompositeOperation = 'source-over';
    // canto del filo: línea fina oscura por fuera para que se despegue de cualquier fondo
    const O = lienzo(), go = O.getContext('2d');
    for (let a = 0; a < 32; a++) go.drawImage(F, Math.cos(a / 32 * Math.PI * 2) * 2.2, Math.sin(a / 32 * Math.PI * 2) * 2.2);
    go.globalCompositeOperation = 'source-in'; go.fillStyle = 'rgba(0,0,0,.55)'; go.fillRect(0, 0, cw, ch);
    // placa: color de relleno con luz arriba
    const Pl = lienzo(), gp = Pl.getContext('2d'); gp.drawImage(S, 0, 0); gp.globalCompositeOperation = 'source-in';
    const gP = gp.createLinearGradient(0, y0, 0, y1); gP.addColorStop(0, placa[0]); gP.addColorStop(0.55, placa[1]); gP.addColorStop(1, placa[2]);
    gp.fillStyle = gP; gp.fillRect(0, 0, cw, ch); gp.globalCompositeOperation = 'source-over';
    // bisel interior: luz arriba-izquierda, sombra abajo-derecha
    const bisel = (dx, dy, color) => {
      const B = lienzo(), gb = B.getContext('2d'); gb.drawImage(S, 0, 0); gb.globalCompositeOperation = 'destination-out'; gb.drawImage(S, dx, dy);
      gb.globalCompositeOperation = 'source-in'; gb.fillStyle = color; gb.fillRect(0, 0, cw, ch); return B;
    };
    const bv = Math.max(3, R * 0.45);
    const out = lienzo(), g = out.getContext('2d');
    g.drawImage(O, 0, 0); g.drawImage(F, 0, 0);
    // brillo del filo arriba (metal)
    const Fb = lienzo(), gfb = Fb.getContext('2d'); gfb.drawImage(F, 0, 0); gfb.globalCompositeOperation = 'destination-out'; gfb.drawImage(F, 0, R * 0.35);
    gfb.globalCompositeOperation = 'source-in'; gfb.fillStyle = 'rgba(255,255,255,.75)'; gfb.fillRect(0, 0, cw, ch); g.drawImage(Fb, 0, 0);
    g.drawImage(Pl, 0, 0);
    g.drawImage(bisel(bv, bv, 'rgba(255,255,255,.42)'), 0, 0);
    g.drawImage(bisel(-bv, -bv, 'rgba(0,0,0,.38)'), 0, 0);
    // el escudo del club encima, con su propio relieve (sombra corta y luz)
    const Es = lienzo(), ges = Es.getContext('2d'); ges.drawImage(E, 0, 0); ges.globalCompositeOperation = 'source-in'; ges.fillStyle = 'rgba(0,0,0,.35)'; ges.fillRect(0, 0, cw, ch);
    g.drawImage(Es, 1.5, 2.5); g.drawImage(E, 0, 0);
    // brillo: luz arriba y una banda diagonal suave, solo dentro de la silueta
    const Br = lienzo(), gb = Br.getContext('2d');
    const gl = gb.createLinearGradient(0, y0, 0, y0 + (y1 - y0) * 0.55); gl.addColorStop(0, 'rgba(255,255,255,.26)'); gl.addColorStop(1, 'rgba(255,255,255,0)');
    gb.fillStyle = gl; gb.fillRect(0, 0, cw, ch);
    const gd = gb.createLinearGradient(x0, y0, x1, y1); gd.addColorStop(0.28, 'rgba(255,255,255,0)'); gd.addColorStop(0.36, 'rgba(255,255,255,.16)'); gd.addColorStop(0.44, 'rgba(255,255,255,0)');
    gb.fillStyle = gd; gb.fillRect(0, 0, cw, ch);
    gb.globalCompositeOperation = 'destination-in'; gb.drawImage(S, 0, 0);
    g.drawImage(Br, 0, 0);
    // caja útil (lo que se ve: silueta + filo)
    const m = R + 2.5;
    return { src: out.toDataURL('image/png'), cw, ch, caja: { x: Math.max(0, x0 - m), y: Math.max(0, y0 - m), w: Math.min(cw, x1 - x0 + 1 + 2 * m), h: Math.min(ch, y1 - y0 + 1 + 2 * m) } };
  }

  // luz de lo que hay detrás de un punto (caja, fondo de color, papel) o la luz media del fondo de la pieza
  function luzEn(w, x, y, pz) {
    const d = w.document;
    for (const e of d.elementsFromPoint(x, y)) {
      if (e === d.documentElement || e.closest('[data-escudo-sf]')) continue;
      const cs = w.getComputedStyle(e);
      if (cs.visibility === 'hidden' || +cs.opacity < 0.3 || /^(screen|overlay|soft-light|multiply|lighten|darken)$/.test(cs.mixBlendMode)) continue;
      const u = ((cs.backgroundImage || '').match(/url\("?([^")]+)"?\)/) || [])[1] || '';
      if (/papel|paper|crema|carton|cartulina|lona/i.test(u.slice(0, 300))) return 0.85;
      const c = (cs.backgroundColor.match(/[\d.]+/g) || []).map(Number);
      if (c.length >= 3 && (c.length < 4 || c[3] > 0.5)) return luz(c);
      const gr = (cs.backgroundImage || '').match(/rgba?\([^)]+\)|#[0-9a-f]{6}/gi);
      if (gr && /gradient/.test(cs.backgroundImage)) { const cc = gr.map((s) => s[0] === '#' ? rgbDe(s) : (s.match(/[\d.]+/g) || []).map(Number)).filter((v) => v.length < 4 || v[3] > 0.5); if (cc.length) return cc.reduce((s, v) => s + luz(v), 0) / cc.length; }
      if (u) break; // foto o textura: se usa la luz media del diseño
    }
    return typeof pz.luz === 'number' ? pz.luz : 0.3;
  }

  // ayudas para recolocar: mueven con la propiedad CSS «translate»/«scale» (no tocan la animación, que usa transform)
  function ayudas(w, W, H, tocados) {
    const d = w.document, L0 = (x) => [].concat(x).filter(Boolean);
    const L = (x) => { const l = L0(x); for (const e of l) if (!tocados.has(e)) tocados.set(e, e.getAttribute('style')); return l; };
    const vis = (e) => { const c = w.getComputedStyle(e); return c.display !== 'none' && c.visibility !== 'hidden'; };
    const r = (x) => { let a = Infinity, b = Infinity, c = -Infinity, e = -Infinity; for (const el of L0(x)) { const q = el.getBoundingClientRect(); if (q.width * q.height < 1) continue; a = Math.min(a, q.left); b = Math.min(b, q.top); c = Math.max(c, q.right); e = Math.max(e, q.bottom); } return a === Infinity ? { left: 0, top: 0, right: 0, bottom: 0, width: 0, height: 0 } : { left: a, top: b, right: c, bottom: e, width: c - a, height: e - b }; };
    // mover con left/top (la animación usa transform y no lo pisa); si cambia de tamaño, se fija el que tenía
    const mv = (x, dx, dy) => { for (const el of L(x)) {
      const cs = w.getComputedStyle(el), q0 = el.getBoundingClientRect();
      if (cs.position === 'static') el.style.position = 'relative';
      const c2 = w.getComputedStyle(el), l = parseFloat(c2.left) || 0, t = parseFloat(c2.top) || 0;
      if (dx) { el.style.setProperty('left', (l + dx).toFixed(1) + 'px', 'important'); el.style.setProperty('right', 'auto', 'important'); }
      if (dy) { el.style.setProperty('top', (t + dy).toFixed(1) + 'px', 'important'); el.style.setProperty('bottom', 'auto', 'important'); }
      const q1 = el.getBoundingClientRect();
      if (Math.abs(q1.width - q0.width) > 1) el.style.setProperty('width', el.offsetWidth ? (el.offsetWidth * q0.width / q1.width).toFixed(1) + 'px' : q0.width + 'px', 'important');
      if (Math.abs(q1.height - q0.height) > 1) el.style.setProperty('height', el.offsetHeight ? (el.offsetHeight * q0.height / q1.height).toFixed(1) + 'px' : q0.height + 'px', 'important');
    } };
    return {
      W, H, r, mv,
      q: (s) => [...d.querySelectorAll(s)].filter(vis),
      cruza: (a, b) => Math.min(a.right, b.right) > Math.max(a.left, b.left) && Math.min(a.bottom, b.bottom) > Math.max(a.top, b.top),
      cx: (x, c = W / 2) => { const q = r(x); mv(x, c - (q.left + q.width / 2), 0); },
      top: (x, y) => mv(x, 0, y - r(x).top),
      bot: (x, y) => mv(x, 0, y - r(x).bottom),
      // escalar un grupo alrededor de un punto del lienzo (ox, oy)
      scg: (x, k, ox, oy) => { for (const el of L(x)) { const q = el.getBoundingClientRect(), sx = el.offsetWidth ? q.width / el.offsetWidth : 1, sy = el.offsetHeight ? q.height / el.offsetHeight : 1; el.style.transformOrigin = ((ox - q.left) / sx).toFixed(1) + 'px ' + ((oy - q.top) / sy).toFixed(1) + 'px'; el.style.scale = String(k); } },
      sc: (x, k, o = '50% 0') => { for (const el of L(x)) { el.style.transformOrigin = o; el.style.scale = String(k); } },
    };
  }
  // ── escudo EN COLOR (15/12/2026, referencia de Adri): entero, sin teñir, con borde blanco y canto fino oscuro ──
  // (la placa de color y el bisel son solo para el de una tinta). La sombra la pone el filtro de la capa.
  async function acabadoColor(src) {
    const im = await imagen(src), L = 640, k = Math.min(L / im.naturalWidth, L / im.naturalHeight);
    const iw = Math.max(1, Math.round(im.naturalWidth * k)), ih = Math.max(1, Math.round(im.naturalHeight * k));
    const R = Math.round(Math.max(iw, ih) * 0.03), P = R + 4, cw = iw + 2 * P, ch = ih + 2 * P;
    const lienzo = () => { const c = document.createElement('canvas'); c.width = cw; c.height = ch; return c; };
    const E = lienzo(), ge = E.getContext('2d', { willReadFrequently: true }); ge.drawImage(im, P, P, iw, ih);
    const a0 = ge.getImageData(0, 0, cw, ch).data;
    let x0 = cw, y0 = ch, x1 = 0, y1 = 0;
    for (let i = 0; i < cw * ch; i++) if (a0[i * 4 + 3] > 60) { const x = i % cw, y = (i - x) / cw; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    // borde blanco: la silueta ensanchada R px; por fuera, un canto oscuro muy fino para que se despegue de un fondo claro
    const B = lienzo(), gb = B.getContext('2d');
    for (let a = 0; a < 32; a++) for (const rr of [R * 0.5, R]) gb.drawImage(E, Math.cos(a / 32 * Math.PI * 2) * rr, Math.sin(a / 32 * Math.PI * 2) * rr);
    gb.globalCompositeOperation = 'source-in'; gb.fillStyle = '#ffffff'; gb.fillRect(0, 0, cw, ch);
    const O = lienzo(), go = O.getContext('2d');
    for (let a = 0; a < 24; a++) go.drawImage(B, Math.cos(a / 24 * Math.PI * 2) * 1.6, Math.sin(a / 24 * Math.PI * 2) * 1.6);
    go.globalCompositeOperation = 'source-in'; go.fillStyle = 'rgba(0,0,0,.35)'; go.fillRect(0, 0, cw, ch);
    const out = lienzo(), g = out.getContext('2d');
    g.drawImage(O, 0, 0); g.drawImage(B, 0, 0); g.drawImage(E, 0, 0);
    const m = R + 2;
    return { src: out.toDataURL('image/png'), cw, ch, caja: { x: Math.max(0, x0 - m), y: Math.max(0, y0 - m), w: Math.min(cw, x1 - x0 + 1 + 2 * m), h: Math.min(ch, y1 - y0 + 1 + 2 * m) } };
  }

  async function colocar(w, pz, datos, op = {}) {
    // si la web manda la versión en color del escudo (escudoColor, recorte limpio), va esa; si no, la de una tinta
    const escCol = typeof datos.escudoColor === 'string' && datos.escudoColor.length > 40 ? datos.escudoColor : null;
    const esc = escCol || datos.escudo; if (!esc || typeof esc !== 'string' || /^data:image\/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAAB/.test(esc)) return null;
    const W = pz.w, H = pz.h, d = w.document, conf = CONF[pz.d] || {};
    // reglas del estilo solo para «Sin foto»
    const tocados = new Map(), deshaz = () => { for (const [e, v] of tocados) { if (v == null) e.removeAttribute('style'); else e.setAttribute('style', v); } d.querySelectorAll('[data-escudo-sf-css]').forEach((e) => e.remove()); };
    if (conf.css) { const st = d.createElement('style'); st.setAttribute('data-escudo-sf-css', ''); st.textContent = typeof conf.css === 'function' ? conf.css(pz) : conf.css; d.head.appendChild(st); }
    if (conf.esconde) for (const s of [].concat(conf.esconde)) d.querySelectorAll(s).forEach((e) => { if (!tocados.has(e)) tocados.set(e, e.getAttribute('style')); e.style.visibility = 'hidden'; });
    let extra = {};
    if (conf.prep) { try { const hh_ = ayudas(w, W, H, tocados); hh_.personas = (op.personas || []).map((e) => e.getBoundingClientRect()).filter((r) => r.width > 20 && r.height > 20); extra = conf.prep(hh_) || {}; } catch (e) { extra = {}; w.__escudoSFerror = String(e && e.stack || e).slice(0, 300); } }
    const conf2 = Object.assign({}, conf, extra);
    const fant = conf.fantasma ? [...d.querySelectorAll(conf.fantasma)] : [];
    await new Promise((r) => w.requestAnimationFrame(() => r()));
    // colores: principal y oscuro del club
    const vivo = rgbDe(/^#[0-9a-f]{6}$/i.test(datos['colores.vivo'] || '') ? datos['colores.vivo'] : (pz.ejemplo && pz.ejemplo['colores.vivo']) || '#222222');
    const osc0 = /^#[0-9a-f]{6}$/i.test(datos['colores.oscuro'] || '') ? rgbDe(datos['colores.oscuro']) : null;
    // primero, sitio con una proporción de escudo típica; luego se afina con la de verdad
    const M = mapa(w, W, H);
    if (op.personas) for (const k of ['textos', 'cajas', 'imgs']) M[k] = M[k].filter((t) => !op.personas.some((p) => p === t.el || p.contains(t.el)));
    M.bloqueos = new Set();
    if (fant.length) for (const k of ['textos', 'cajas', 'imgs']) M[k] = M[k].filter((t) => !fant.some((f) => f.contains(t.el)));
    const im0 = await imagen(esc), ar0 = (im0.naturalWidth || 1) / (im0.naturalHeight || 1);
    let pref = conf.pos || 'auto';
    let S = sitio(M, W, H, Math.min(1.6, Math.max(0.6, ar0)) * 1.04, pref, conf2);
    // sin hueco centrado (tablas, clasificaciones): junto a la tabla, lo más cerca posible del centro
    if (!S && conf.lado !== false && !conf.solo) for (let k = 1; k <= 14 && !S; k++) for (const sg of [-1, 1]) { const c = 0.5 + sg * k * 0.02; S = sitio(M, W, H, Math.min(1.6, Math.max(0.6, ar0)) * 1.04, 'auto', Object.assign({}, conf2, { cx: c, anchoMax: Math.min(conf2.anchoMax || 0.44, 2 * Math.min(c, 1 - c) - 0.06) })); if (S) { S.lado = c; conf2.cx = c; conf2.anchoMax = Math.min(conf2.anchoMax || 0.44, 2 * Math.min(c, 1 - c) - 0.06); pref = 'auto'; break; } }
    if (!S) { w.__escudoSF = { sinSitio: [...M.bloqueos] }; deshaz(); return null; }
    if (op.esconde) op.esconde();
    if (conf.despues) { try { conf.despues(w.document, w); } catch (e) { w.__escudoSFerror = String(e).slice(0, 300); } }
    const lum = luzEn(w, S.x + S.w / 2, S.y + S.h / 2, pz);
    const claro = lum >= 0.55;
    // como en las referencias de ChatGPT: placa rellena del color del club (intenso, no apagado), escudo en blanco
    // encima y filo plateado; sobre fondo claro la sombra y un canto oscuro fino lo despegan
    const hsl = (c) => { const [r, g, b] = c.map((v) => v / 255), mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2; if (mx === mn) return [0, 0, l]; const dd = mx - mn, ss = l > 0.5 ? dd / (2 - mx - mn) : dd / (mx + mn); const hh = mx === r ? (g - b) / dd + (g < b ? 6 : 0) : mx === g ? (b - r) / dd + 2 : (r - g) / dd + 4; return [hh / 6, ss, l]; };
    const rgbH = (h, s2, l) => { if (!s2) return [l * 255, l * 255, l * 255]; const q = l < 0.5 ? l * (1 + s2) : l + s2 - l * s2, p2 = 2 * l - q, f = (t) => { t = (t + 1) % 1; return t < 1 / 6 ? p2 + (q - p2) * 6 * t : t < 0.5 ? q : t < 2 / 3 ? p2 + (q - p2) * (2 / 3 - t) * 6 : p2; }; return [f(h + 1 / 3) * 255, f(h) * 255, f(h - 1 / 3) * 255]; };
    let [hh0, ss0] = hsl(vivo); if (ss0 < 0.12) { const o = osc0 ? hsl(osc0) : null; if (o && o[1] >= 0.12) [hh0, ss0] = o; }
    const sat = ss0 < 0.12 ? ss0 : Math.max(ss0, 0.62);
    // relleno: fondo oscuro → casi negro del club (como calendario_cinta, agenda_lona o estadio_vertical en ChatGPT);
    // si no, el color del club intenso. Dibujo en blanco. Filo de metal teñido del club (dorado en naranjas y amarillos)
    const oscuroF = (typeof pz.luz === 'number' ? pz.luz : lum) < 0.1;
    const fill = oscuroF ? [rgbH(hh0, sat * 0.5, 0.2), rgbH(hh0, sat * 0.45, 0.12), rgbH(hh0, sat * 0.4, 0.06)] : [rgbH(hh0, sat, 0.52), rgbH(hh0, sat, 0.42), rgbH(hh0, sat, 0.3)];
    const blanco = ['#ffffff', '#ffffff', hex(mezcla([255, 255, 255], rgbH(hh0, sat, 0.8), 0.35))];
    const mt = rgbH(hh0, Math.min(1, sat * 0.85), 0.62);
    const filo = ['#ffffff', hex(mezcla([255, 255, 255], mt, 0.55)), hex(mezcla(mt, [40, 40, 44], 0.35)), hex(mezcla([255, 255, 255], mt, 0.3)), hex(mezcla(mt, [60, 60, 64], 0.2))];
    const A = escCol ? await acabadoColor(escCol) : await acabado(esc, (cob) => cob > 0.38
      // escudo macizo con letras caladas: el escudo toma el color y lo calado (letras) queda blanco
      ? { tinta: fill.map(hex), placa: blanco, filo }
      // escudo de líneas: el dibujo en blanco sobre la placa de color
      : { tinta: blanco.slice(0, 2).concat(['#f4f4f4']), placa: fill.map(hex), filo });
    const ar = A.caja.w / A.caja.h;
    S = sitio(M, W, H, ar, pref, conf2) || S;
    const k = S.h / A.caja.h, iw = A.cw * k, ih = A.ch * k;
    const ix = S.x + S.w / 2 - (A.caja.x + A.caja.w / 2) * k, iy = S.y - A.caja.y * k;
    // capa: caja con halo detrás, escudo acabado con sombra doble; la coreografía la anima como «escudo» (nombre)
    const halo = claro ? rgba(rgbH(hh0, sat, 0.55), 0.42) : rgba(rgbH(hh0, Math.max(sat, 0.7), 0.56), 0.85);
    const box = d.createElement('div'); box.setAttribute('data-escudo-sf', '');
    const hx = S.w * 2.1, hy = S.h * 1.7;
    box.style.cssText = `position:absolute;left:${(S.x + S.w / 2 - hx / 2).toFixed(1)}px;top:${(S.y + S.h / 2 - hy / 2).toFixed(1)}px;width:${hx.toFixed(1)}px;height:${hy.toFixed(1)}px;z-index:900;pointer-events:none;margin:0;`
      + `background:url("data:image/png;n=escudo_sf_caja.png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=") 0 0/1px 1px no-repeat`;
    const hl = d.createElement('div');
    hl.style.cssText = `position:absolute;inset:0;border-radius:50%;background:radial-gradient(closest-side,${halo} 0%,${halo.replace(/[\d.]+\)$/, (m) => (parseFloat(m) * 0.45).toFixed(3) + ')')} 48%,rgba(0,0,0,0) 100%)`;
    box.appendChild(hl);
    // luz de suelo bajo el escudo (cierre abajo)
    const suelo = d.createElement('div');
    suelo.style.cssText = `position:absolute;left:${(hx / 2 - S.w * 0.62).toFixed(1)}px;width:${(S.w * 1.24).toFixed(1)}px;top:${(hy / 2 + S.h * 0.42).toFixed(1)}px;height:${(S.h * 0.2).toFixed(1)}px;border-radius:50%;background:radial-gradient(closest-side,${claro ? 'rgba(0,0,0,.22)' : rgba(mezcla(vivo, [255, 255, 255], 0.2), 0.42)},rgba(0,0,0,0))`;
    box.appendChild(suelo);
    const img = d.createElement('img');
    img.src = A.src.replace(/^data:image\/png/, 'data:image/png;n=escudo_sf.png'); img.alt = '';
    img.style.cssText = `position:absolute;left:${(ix - (S.x + S.w / 2 - hx / 2)).toFixed(1)}px;top:${(iy - (S.y + S.h / 2 - hy / 2)).toFixed(1)}px;width:${iw.toFixed(1)}px;height:${ih.toFixed(1)}px;max-width:none;max-height:none;margin:0;`
      + `filter:drop-shadow(0 ${(S.h * 0.012).toFixed(1)}px ${(S.h * 0.014).toFixed(1)}px rgba(0,0,0,.5)) drop-shadow(0 ${(S.h * 0.05).toFixed(1)}px ${(S.h * 0.06).toFixed(1)}px rgba(0,0,0,${claro ? 0.28 : 0.45}))`;
    box.appendChild(img);
    d.body.appendChild(box);
    // plantillas con coreografía propia (vestuario): el escudo no lo anima la coreografía general → entrada propia
    if (typeof w.__coreoPropia === 'function' && !w.__coreoPropia.__sf) {
      const f = w.__coreoPropia, g = function (tl, ev, DUR, gs) { f(tl, ev, DUR, gs); tl.fromTo(box, { opacity: 0, scale: 0.6 }, { opacity: 1, scale: 1, duration: 0.7, ease: 'back.out(1.6)' }, 0.9); };
      g.__sf = 1; w.__coreoPropia = g;
    }
    try { await img.decode(); } catch (e) { /* sigue */ }
    return { lado: !!conf2.cx && conf2.cx !== 0.5, bloqueos: [...M.bloqueos].slice(0, 6), cx: S.x + S.w / 2, caja: { x: S.x, y: S.y, w: S.w, h: S.h }, W, H, pos: pref, lum, claro };
  }
  window.GradaEscudoSF = { colocar, mapa, choca, CONF };
})();
