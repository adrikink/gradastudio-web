// Grada · coreografía automática para cualquier plantilla premium (HTML estático → timeline GSAP).
// Lee la página, reconoce cada pieza (fondo, formas, jugador, escudos, titulares, cifras, textos) y la hace entrar
// con un movimiento de su tipo, en orden de lectura, con la «personalidad» del diseño (papel, noche o claro).
// Deja window.__grada = {tl, dur, eventos:[[t, sfx, vol]]}.
(function () {
  // plantillas con coreografía propia (p. ej. «vestuario», premium_tanda8.py): la pieza trae window.__coreoPropia(tl, eventos, DUR, gsap)
  if (typeof window.__coreoPropia === 'function') {
    const tl = gsap.timeline({ paused: true }), eventos = [], DUR = 6.5;
    window.__coreoPropia(tl, eventos, DUR, gsap);
    tl.to({}, { duration: 0 }, DUR);
    window.__grada = { tl, dur: DUR, eventos, pers: 'propia', n: 0, roles: {}, enorme: 0 };
    return;
  }
  const W = innerWidth, H = innerHeight, AREA = W * H;
  const DUR = 6.5;
  const tl = gsap.timeline({ paused: true });
  const eventos = [];
  const cs = (e) => getComputedStyle(e);
  const visible = (e) => {
    const s = cs(e);
    if (s.display === 'none' || s.visibility === 'hidden' || +s.opacity === 0) return false;
    const r = e.getBoundingClientRect();
    return r.width > 2 && r.height > 2 && r.right > 0 && r.bottom > 0 && r.left < W && r.top < H;
  };
  const bgUrl = (e) => { const b = cs(e).backgroundImage; return b && b.includes('url(') ? b : ''; };
  const textoPropio = (e) => [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim());
  const fondoColor = (e) => { const c = cs(e).backgroundColor; return c && c !== 'transparent' && !/rgba\([^)]*,\s*0\)/.test(c); };
  const dentroSvg = (e) => e.ownerSVGElement || (e.closest('svg') && e.tagName.toLowerCase() !== 'svg');
  const html = document.documentElement.innerHTML;

  // ── personalidad del diseño ──
  const lum = (() => {
    const c = cs(document.body).backgroundColor.match(/\d+(\.\d+)?/g) || [255, 255, 255];
    let fondo = [...document.body.querySelectorAll('*')].find((e) => { const r = e.getBoundingClientRect(); return r.width >= W * .95 && r.height >= H * .95 && fondoColor(e); });
    const m = fondo ? (cs(fondo).backgroundColor.match(/\d+(\.\d+)?/g) || c) : c;
    return (0.299 * m[0] + 0.587 * m[1] + 0.114 * m[2]) / 255;
  })();
  // web: la pieza lleva letras e imágenes incrustadas (texto al azar), así que el generador dice si es de papel mirando el diseño original
  const PAPEL = typeof window.__PAPEL === 'boolean' ? window.__PAPEL : /paper|papel|torn|folds|pliegue|cartulina|kraft/i.test(html);
  const NOCHE = !PAPEL && lum < 0.35;
  const VAR = PAPEL ? 0 : (window.__VAR || 0) % 3;   // 0 editorial · 1 deslizar · 2 impacto (mismo número en todas las piezas de un diseño)
  const PERS = (PAPEL ? 'papel' : NOCHE ? 'noche' : 'claro') + ['', '·deslizar', '·impacto'][VAR];

  // temblor de cámara + destello (variante impacto)
  const destello = document.createElement('div');
  destello.style.cssText = 'position:fixed;inset:0;background:#fff;opacity:0;pointer-events:none;z-index:2147483645;mix-blend-mode:soft-light';
  // 07/12/2026 Adri: el destello y el brillo que cruza se ven cutres → fuera
  const sc = (e, k) => { if (!e.__b) e.__b = [gsap.getProperty(e, 'scaleX'), gsap.getProperty(e, 'scaleY')]; return { scaleX: e.__b[0] * k, scaleY: e.__b[1] * k }; }; // escala relativa: respeta la escala propia del diseño
  function temblor(t) {
    tl.to(document.body, { keyframes: { x: [0, -9, 7, -5, 3, 0], y: [0, 6, -5, 3, -2, 0] }, duration: .32, ease: 'none' }, t);
    eventos.push([t, 'golpe', .5]);
  }

  // ── reconocer piezas ──
  const unidades = [];
  const marcadas = new Set();
  const dentroDe = (e) => { for (let p = e.parentElement; p; p = p.parentElement) if (marcadas.has(p)) return p; return null; };
  for (const e of document.body.querySelectorAll('*')) {
    const tag = e.tagName.toLowerCase();
    if (['script', 'style', 'link', 'meta', 'br', 'filter', 'defs'].includes(tag) || dentroSvg(e)) continue;
    if (tag === 'svg' && e.getAttribute('width') === '0') continue;
    if (!visible(e)) continue;
    const r = e.getBoundingClientRect(), area = r.width * r.height, s = cs(e);
    const src = (tag === 'img' ? e.getAttribute('src') : bgUrl(e)) || '';
    let rol = null;
    if (dentroDe(e)) { // dentro de un texto o una imagen ya marcada: va con su padre
      const p = dentroDe(e); if (p.__rol === 'texto' || p.__rol === 'cifra' || p.__rol === 'jugador' || p.__rol === 'escudo') continue;
    }
    if (/cut_|jugador|player/i.test(src) && area < AREA * 0.95) rol = 'jugador';
    else if (/escudo|crest|logo/i.test(src)) rol = 'escudo';
    else if (area >= AREA * 0.55 && !textoPropio(e)) {
      if (src || tag === 'img' || tag === 'canvas') rol = (s.mixBlendMode !== 'normal' || +s.opacity < 1 || /grano|noise|grain|dust|scratch|motas/i.test(src + s.filter)) ? 'capa' : 'fondo';
      else if (s.filter.includes('url(')) rol = 'capa';
      else continue; // contenedores grandes: no se animan
    } else if (textoPropio(e)) {
      const t = e.textContent.trim(), fs = parseFloat(s.fontSize);
      rol = (/^\d{1,3}$/.test(t) && fs >= 90) ? 'cifra' : fs >= 95 ? 'titular' : fs >= 40 ? 'texto_m' : 'texto';
      if (rol === 'texto_m' || rol === 'texto') { e.__fs = fs; }
    } else if (tag === 'img' || src) rol = area > AREA * 0.25 ? 'foto' : 'icono';
    else if (tag === 'svg') rol = 'forma';
    else if ((fondoColor(e) || parseFloat(s.borderTopWidth) > 0 || parseFloat(s.borderLeftWidth) > 0 || s.backgroundImage !== 'none') && area < AREA * 0.55) rol = 'forma';
    if (!rol) continue;
    if (rol === 'titular' || rol === 'texto_m' || rol === 'texto') rol = rol === 'titular' ? 'titular' : 'texto';
    e.__rol = rol;
    marcadas.add(e);
    e.__b = [gsap.getProperty(e, 'scaleX'), gsap.getProperty(e, 'scaleY')]; // escala propia, antes de animar nada
    unidades.push({ e, rol, r, s });
  }

  // ── trocear titulares en letras (palabras sin romper) ──
  function trocear(e) {
    const s = cs(e);
    if (e.children.length || /text/.test(s.webkitBackgroundClip + s.backgroundClip) || e.textContent.length > 34) return null;
    const t = e.textContent;
    const medir = () => { const r = document.createRange(); r.selectNodeContents(e); const b = r.getBoundingClientRect(); return [b.left, b.width, b.height]; };
    const antes = medir(), copia = e.innerHTML;
    e.textContent = '';
    const letras = [];
    t.split(/(\s+)/).forEach((w) => {
      if (/^\s+$/.test(w)) { e.appendChild(document.createTextNode(w)); return; }
      const pw = document.createElement('span'); pw.style.cssText = 'display:inline-block;white-space:nowrap';
      [...w].forEach((ch) => { const c = document.createElement('span'); c.textContent = ch; c.style.display = 'inline-block'; pw.appendChild(c); letras.push(c); });
      e.appendChild(pw);
    });
    const despues = medir();
    if (Math.abs(despues[0] - antes[0]) > 3 || Math.abs(despues[1] - antes[1]) > Math.max(4, antes[1] * .012) || Math.abs(despues[2] - antes[2]) > 4) { e.innerHTML = copia; return null; }
    return letras;
  }

  const sinFiltro = (s) => s.filter === 'none';
  const sinClip = (s) => !/text/.test((s.webkitBackgroundClip || '') + (s.backgroundClip || '')) && s.clipPath === 'none' && (s.webkitMaskImage || 'none') === 'none' && (s.maskImage || 'none') === 'none';
  const ordenLectura = (a, b) => (a.r.top - b.r.top) || (a.r.left - b.r.left);
  const T0 = 0.15;
  let ultimo = 0;
  const marca = (t) => { ultimo = Math.max(ultimo, t); return t; };

  // fondo y capas
  unidades.filter((u) => u.rol === 'fondo').forEach((u, i) => {
    tl.fromTo(u.e, sc(u.e, 1.14), { ...sc(u.e, 1), duration: DUR, ease: 'power2.out', transformOrigin: '50% 45%' }, 0);
    if (i === 0) tl.from(u.e, { opacity: 0, duration: .5, ease: 'none' }, 0);
  });
  unidades.filter((u) => u.rol === 'capa').forEach((u) => {
    if (/grano|noise|grain/i.test(bgUrl(u.e) + (u.e.getAttribute('src') || '') + u.s.filter)) tl.to(u.e, { x: 7, y: -5, duration: DUR, ease: 'steps(' + Math.round(DUR * 12) + ')' }, 0);
    else tl.from(u.e, { opacity: 0, duration: .8 }, 0.1);
  });

  // formas (barras, cajas, cintas) en orden de lectura
  const formas = unidades.filter((u) => u.rol === 'forma' || u.rol === 'icono' || u.rol === 'foto').sort(ordenLectura);
  formas.forEach((u, i) => {
    const t = marca(T0 + Math.min(i * 0.06, 1.1) + (u.r.top / H) * 0.25), w = u.r.width, h = u.r.height;
    if (u.rol === 'foto') {
      tl.from(u.e, sinClip(u.s) ? { clipPath: 'inset(0% 0% 100% 0%)', duration: 1.0, ease: 'expo.inOut' } : { opacity: 0, y: 60, duration: .9, ease: 'expo.out' }, t);
      tl.fromTo(u.e, sc(u.e, 1.12), { ...sc(u.e, 1), duration: DUR - t, ease: 'power2.out' }, t);
      return;
    }
    if (PAPEL) { tl.from(u.e, { y: -90, rotation: (i % 2 ? 7 : -6), opacity: 0, duration: .75, ease: 'back.out(1.6)' }, t); return; }
    if (VAR === 1) { const izq = u.r.left + w / 2 < W / 2; tl.from(u.e, { x: izq ? -W * .7 : W * .7, duration: .85, ease: 'power4.out' }, t); return; }
    if (VAR === 2) { tl.from(u.e, { scale: 1.8, opacity: 0, duration: .5, ease: 'power4.out' }, t); return; }
    if (w > h * 2.2) tl.from(u.e, { scaleX: 0, transformOrigin: u.r.left + w / 2 > W / 2 + 40 ? '100% 50%' : '0% 50%', duration: .8, ease: 'expo.inOut' }, t);
    else if (h > w * 2.2) tl.from(u.e, { scaleY: 0, transformOrigin: '50% 100%', duration: .8, ease: 'expo.inOut' }, t);
    else tl.from(u.e, { scale: .7, opacity: 0, duration: .7, ease: 'back.out(1.7)' }, t);
  });

  // jugadores: se destapan desde abajo y siguen respirando
  unidades.filter((u) => u.rol === 'jugador').sort(ordenLectura).forEach((u, i) => {
    const t = marca(0.35 + i * 0.18);
    if (PAPEL) tl.from(u.e, { y: 140, rotation: -5, opacity: 0, duration: .9, ease: 'back.out(1.4)' }, t);
    else if (sinClip(u.s)) tl.from(u.e, { clipPath: 'inset(100% -20% -5% -20%)', y: 90, duration: 1.15, ease: 'expo.out' }, t);
    else tl.from(u.e, { y: 120, opacity: 0, duration: 1.1, ease: 'expo.out' }, t);
    tl.fromTo(u.e, sc(u.e, 1), { ...sc(u.e, 1.045), duration: DUR - t - .2, ease: 'sine.inOut', transformOrigin: '50% 100%' }, t + .2);
    if (i === 0) eventos.push([t, 'whoosh', .55]);
  });

  // titulares letra a letra
  unidades.filter((u) => u.rol === 'titular').sort(ordenLectura).forEach((u, i) => {
    const t = marca(0.5 + i * 0.22);
    const letras = trocear(u.e);
    if (letras && letras.length) {
      if (PAPEL) tl.from(letras, { y: -80, rotation: () => gsap.utils.random(-25, 25), opacity: 0, duration: .55, ease: 'back.out(2)', stagger: .04 }, t);
      else if (NOCHE) tl.from(letras, { yPercent: 70, scaleY: 1.6, opacity: 0, duration: .6, ease: 'expo.out', stagger: .035 }, t)
        .to(letras, { opacity: .35, duration: .04, repeat: 3, yoyo: true, stagger: { each: .05, from: 'random' } }, t + .5);
      else if (VAR === 1) tl.from(letras, { xPercent: -120, opacity: 0, duration: .55, ease: 'power4.out', stagger: .03 }, t);
      else if (VAR === 2 && u.r.height < 230) { tl.from(letras, { scale: 3, opacity: 0, duration: .45, ease: 'power4.out', stagger: .04 }, t); if (i === 0) temblor(t + .3 + letras.length * .04); } // gigantes: sin zoom (Adri, 08/12/2026)
      else tl.from(letras, { yPercent: 90, rotationX: -70, opacity: 0, duration: .7, ease: 'expo.out', stagger: .035, transformOrigin: '50% 100%' }, t);
    } else {
      tl.from(u.e, sinClip(u.s) ? { clipPath: 'inset(0% 100% 0% 0%)', x: -40, duration: .8, ease: 'power4.inOut' } : { y: 70, opacity: 0, duration: .8, ease: 'expo.out' }, t);
    }
    if (i < 2) eventos.push([t + .05, i ? 'tap' : 'golpe', i ? .5 : .6]);
  });

  // cifras: cuentan hasta su número y dan un golpe
  unidades.filter((u) => u.rol === 'cifra').sort(ordenLectura).forEach((u, i) => {
    const t = marca(0.9 + i * 0.25), fin = +u.e.textContent.trim(), o = { v: 0 };
    const pad = u.e.textContent.trim().length;
    const enorme = u.r.height >= 230; // cifras gigantes: suben desde abajo, sin zoom (Adri, 08/12/2026)
    tl.from(u.e, enorme ? { yPercent: 35, opacity: 0, duration: .7, ease: 'expo.out' } : { scale: 1.6, opacity: 0, duration: .55, ease: 'expo.out' }, t);
    if (fin > 0) tl.to(o, { v: fin, duration: Math.min(.4 + fin * .03, 1.1), ease: 'power2.out', onUpdate: () => { u.e.textContent = String(Math.round(o.v)).padStart(pad > 1 && fin < 10 ? pad : 1, '0'); } }, t);
    tl.fromTo(u.e, sc(u.e, 1), { ...sc(u.e, enorme ? 1.03 : 1.08), duration: .12, yoyo: true, repeat: 1, ease: 'power2.out' }, t + Math.min(.4 + fin * .03, 1.1));
    if (i < 2) eventos.push([t + Math.min(.4 + fin * .03, 1.1), 'golpe', .45]);
  });

  // escudos: giro y rebote
  unidades.filter((u) => u.rol === 'escudo').sort(ordenLectura).forEach((u, i) => {
    const t = marca(0.75 + i * 0.16);
    tl.from(u.e, { scale: 0, rotation: PAPEL ? -40 : -20, opacity: 0, duration: .75, ease: 'back.out(1.8)' }, t);
    tl.to(u.e, { y: -6, duration: 1.6, yoyo: true, repeat: 2, ease: 'sine.inOut' }, t + .8);
    if (i < 2) eventos.push([t + .1, 'pop', .45]);
  });

  // textos pequeños y medianos, en orden de lectura
  const textos = unidades.filter((u) => u.rol === 'texto').sort(ordenLectura);
  const paso = Math.min(.07, 1.6 / Math.max(textos.length, 1));
  textos.forEach((u, i) => {
    const t = marca(0.95 + i * paso);
    const grande = (u.e.__fs || 20) >= 40;
    if (PAPEL) tl.from(u.e, { y: -30, rotation: i % 2 ? 3 : -3, opacity: 0, duration: .5, ease: 'back.out(1.8)' }, t);
    else if (VAR === 1) tl.from(u.e, { x: (u.r.left + u.r.width / 2 < W / 2 ? -60 : 60), opacity: 0, duration: .55, ease: 'power3.out' }, t);
    else if (VAR === 2) tl.from(u.e, { scale: 1.35, opacity: 0, duration: .4, ease: 'power3.out' }, t);
    else if (grande && sinClip(u.s)) tl.from(u.e, { clipPath: 'inset(-10% 100% -10% 0%)', x: -24, duration: .6, ease: 'power3.out' }, t);
    else tl.from(u.e, { y: 26, opacity: 0, duration: .55, ease: 'expo.out' }, t);
  });
  if (textos.length) eventos.push([0.95, 'tap', .3]);

  // contornos SVG (líneas sin relleno): se dibujan
  let nTrazo = 0;
  document.querySelectorAll('svg path, svg polygon, svg polyline, svg rect, svg circle, svg ellipse, svg line').forEach((p) => {
    if (p.closest('filter,defs,mask,clipPath,pattern') || !visible(p)) return;
    const s = cs(p);
    if (s.stroke === 'none' || parseFloat(s.strokeWidth) === 0 || (s.fill !== 'none' && !/rgba\([^)]*,\s*0\)/.test(s.fill))) return;
    let L = 0; try { L = p.getTotalLength(); } catch (e) { return; }
    if (!L || L < 40) return;
    const t = marca(0.2 + Math.min(nTrazo++ * .08, .8));
    tl.fromTo(p, { strokeDasharray: L + ' ' + L, strokeDashoffset: L }, { strokeDashoffset: 0, duration: 1.2, ease: 'power3.inOut' }, t);
  });

  // cámara: todo el lienzo se asienta (empuje suave)
  tl.fromTo(document.documentElement, { scale: 1.05 }, { scale: 1, duration: 2.2, ease: 'expo.out', transformOrigin: '50% 50%' }, 0);

  // brillo que cruza (no en papel)
  const brillo = document.createElement('div');
  brillo.style.cssText = `position:fixed;left:0;top:-20%;width:45%;height:140%;pointer-events:none;z-index:2147483646;
    background:linear-gradient(100deg,transparent 0%,rgba(255,255,255,${NOCHE ? .22 : .14}) 45%,rgba(255,255,255,${NOCHE ? .32 : .2}) 50%,transparent 58%);
    mix-blend-mode:${NOCHE ? 'screen' : 'soft-light'};transform:translateX(-120%) skewX(-12deg)`;

  // salida en bucle: fundido corto a la primera imagen (que empieza oscura) → el bucle no salta
  tl.to({}, { duration: 0 }, DUR);
  window.__grada = { tl, dur: DUR, eventos, pers: PERS, n: unidades.length, roles: unidades.reduce((a, u) => (a[u.rol] = (a[u.rol] || 0) + 1, a), {}), enorme: unidades.filter((u) => (u.rol === 'cifra' || (u.rol === 'titular' && VAR === 2)) && u.r.height >= 230).length };
})();
