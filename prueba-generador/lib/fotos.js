/* Grada · FOTOS del usuario (todo en el navegador, sin servidor).
 *
 * GradaFoto.recortar(file|blob|url, {tipo:'jugador'|'equipo'}) → Promise<{png, w, h, ms, modelo}>
 *     Quita el fondo con MediaPipe Tasks Vision (ImageSegmenter, Apache 2.0). El código (≈150 kB) y el modelo
 *     (≈15 MB de wasm + 16 MB de modelo) se piden a jsdelivr / storage.googleapis.com SOLO la primera vez que se llama.
 *     Modelo selfie_multiclass_256x256 (persona = todo lo que no es fondo), en 2 pasadas: foto entera → zoom a la
 *     gente (más detalle en el borde). Probado también deeplab_v3 para equipos: deja fondo entre las piernas; fuera.
 *     Bordes suavizados (1-2 px), se quitan manchas sueltas y se recorta al contenido. png = dataURL PNG.
 *     Si falla (sin WebAssembly, sin red, sin persona) lanza un Error con .codigo = 'sin_soporte'|'sin_red'|'sin_persona'.
 * GradaFoto.soporta() → true si el navegador puede recortar (WebAssembly + canvas).
 * GradaFoto.cuadro(src, {angulo, borde, sombra, max}) → Promise<{png, w, h}>
 *     La foto tal cual dentro de un marco fino con sombra y una ligera inclinación (fondo transparente).
 * GradaFoto.comprimir(file|blob|url, {max:1600, calidad:.85}) → Promise<{jpg (dataURL), w, h, blob}>
 * GradaFoto.difuminada(src, ancho=240) → Promise<dataURL> (para rellenar huecos de otra forma)
 * GradaFoto.cargar() → Promise (precarga MediaPipe; opcional)
 */
(function () {
  'use strict';
  const VER = '1.4.0';
  const CDN = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@' + VER;
  const MODELOS = {
    multiclase: 'https://storage.googleapis.com/mediapipe-models/image_segmenter/selfie_multiclass_256x256/float32/latest/selfie_multiclass_256x256.tflite',
    ligero: 'https://storage.googleapis.com/mediapipe-models/image_segmenter/selfie_segmenter/float16/latest/selfie_segmenter.tflite',
  };
  const F = {};
  const err = (txt, codigo) => { const e = new Error(txt); e.codigo = codigo; return e; };

  F.soporta = () => {
    try {
      if (typeof WebAssembly !== 'object' || typeof WebAssembly.instantiate !== 'function') return false;
      const c = document.createElement('canvas'); return !!c.getContext('2d');
    } catch (e) { return false; }
  };

  // ── cargar imágenes ──
  async function imagen(src) {
    let url = src, propia = false;
    if (typeof src !== 'string') { url = URL.createObjectURL(src); propia = true; }
    try {
      const im = new Image(); im.decoding = 'async'; im.crossOrigin = 'anonymous';
      await new Promise((ok, ko) => { im.onload = ok; im.onerror = () => ko(err('No se pudo abrir la foto', 'foto')); im.src = url; });
      return im;
    } finally { if (propia) setTimeout(() => URL.revokeObjectURL(url), 2000); }
  }
  function lienzo(w, h) { const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; }
  // foto a un tamaño máximo (lado mayor)
  function reduce(im, max) {
    const k = Math.min(1, max / Math.max(im.naturalWidth || im.width, im.naturalHeight || im.height));
    const c = lienzo((im.naturalWidth || im.width) * k, (im.naturalHeight || im.height) * k);
    const g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(im, 0, 0, c.width, c.height);
    return c;
  }

  F.comprimir = async (src, op = {}) => {
    const im = await imagen(src), c = reduce(im, op.max || 1600);
    const jpg = c.toDataURL('image/jpeg', op.calidad || 0.85);
    const blob = await new Promise((ok) => c.toBlob(ok, 'image/jpeg', op.calidad || 0.85));
    return { jpg, w: c.width, h: c.height, blob };
  };
  F.difuminada = async (src, ancho = 240) => {
    const im = await imagen(src), w0 = im.naturalWidth, h0 = im.naturalHeight, k = ancho / w0;
    const c = lienzo(ancho, h0 * k), g = c.getContext('2d');
    g.filter = 'blur(' + Math.max(4, Math.round(ancho / 28)) + 'px) brightness(.72) saturate(1.1)';
    // se pinta un poco más grande para que el borde del difuminado no deje marco claro
    g.drawImage(im, -c.width * 0.06, -c.height * 0.06, c.width * 1.12, c.height * 1.12);
    return c.toDataURL('image/jpeg', 0.8);
  };

  // ── MediaPipe (solo cuando hace falta) ──
  let MP = null; const SEG = {};
  F.cargar = () => (MP = MP || (async () => {
    if (!F.soporta()) throw err('Este navegador no puede quitar el fondo', 'sin_soporte');
    let vision;
    try { vision = await import(CDN + '/vision_bundle.mjs'); } catch (e) { MP = null; throw err('No se pudo descargar el recortador (¿sin conexión?)', 'sin_red'); }
    const fs = await vision.FilesetResolver.forVisionTasks(CDN + '/wasm');
    return { vision, fs };
  })().catch((e) => { MP = null; throw e; }));
  async function segmentador(nombre) {
    if (!SEG[nombre]) SEG[nombre] = (async () => {
      const { vision, fs } = await F.cargar();
      const op = (delegate) => ({ baseOptions: { modelAssetPath: MODELOS[nombre], delegate }, runningMode: 'IMAGE', outputConfidenceMasks: true, outputCategoryMask: false });
      try { return await vision.ImageSegmenter.createFromOptions(fs, op('CPU')); }
      catch (e) { try { return await vision.ImageSegmenter.createFromOptions(fs, op('GPU')); } catch (e2) { throw err('No se pudo preparar el recortador', 'sin_red'); } }
    })().catch((e) => { delete SEG[nombre]; throw e; });
    return SEG[nombre];
  }
  // probabilidad de «persona» por píxel (Float32Array w*h) para un lienzo
  async function personaEn(nombre, c) {
    const s = await segmentador(nombre);
    const r = s.segment(c);
    try {
      const ms = r.confidenceMasks || [];
      if (!ms.length) throw err('El recortador no ha devuelto nada', 'sin_persona');
      const w = ms[0].width, h = ms[0].height, n = w * h;
      let p;
      if (ms.length > 1) { const f = ms[0].getAsFloat32Array(); p = new Float32Array(n); for (let i = 0; i < n; i++) p[i] = 1 - f[i]; } // 0 = fondo
      else p = ms[0].getAsFloat32Array().slice();
      return { p, w, h };
    } finally { if (r.close) r.close(); }
  }
  // remuestrea una máscara (bilineal) a w×h
  function escala(m, w, h) {
    if (m.w === w && m.h === h) return m.p;
    const o = new Float32Array(w * h), kx = m.w / w, ky = m.h / h;
    for (let y = 0; y < h; y++) {
      const sy = Math.min(m.h - 1, Math.max(0, (y + 0.5) * ky - 0.5)), y0 = Math.floor(sy), y1 = Math.min(m.h - 1, y0 + 1), fy = sy - y0;
      for (let x = 0; x < w; x++) {
        const sx = Math.min(m.w - 1, Math.max(0, (x + 0.5) * kx - 0.5)), x0 = Math.floor(sx), x1 = Math.min(m.w - 1, x0 + 1), fx = sx - x0;
        const a = m.p[y0 * m.w + x0], b = m.p[y0 * m.w + x1], c = m.p[y1 * m.w + x0], d = m.p[y1 * m.w + x1];
        o[y * w + x] = (a * (1 - fx) + b * fx) * (1 - fy) + (c * (1 - fx) + d * fx) * fy;
      }
    }
    return o;
  }
  // caja de lo que es persona (umbral) en una máscara w×h
  function caja(a, w, h, u) {
    let x0 = w, y0 = h, x1 = -1, y1 = -1;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (a[y * w + x] > u) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    return x1 < 0 ? null : { x0, y0, x1: x1 + 1, y1: y1 + 1 };
  }
  // quita manchas sueltas: se quedan las zonas grandes (respecto a la mayor)
  function limpiaManchas(a, w, h, minimo) {
    const lab = new Int32Array(w * h).fill(-1), tam = [], pila = new Int32Array(w * h);
    let n = 0;
    for (let i = 0; i < w * h; i++) {
      if (a[i] <= 0.5 || lab[i] >= 0) continue;
      let sp = 0, t = 0; pila[sp++] = i; lab[i] = n;
      while (sp) {
        const j = pila[--sp]; t++;
        const x = j % w, y = (j / w) | 0;
        if (x > 0 && lab[j - 1] < 0 && a[j - 1] > 0.5) { lab[j - 1] = n; pila[sp++] = j - 1; }
        if (x < w - 1 && lab[j + 1] < 0 && a[j + 1] > 0.5) { lab[j + 1] = n; pila[sp++] = j + 1; }
        if (y > 0 && lab[j - w] < 0 && a[j - w] > 0.5) { lab[j - w] = n; pila[sp++] = j - w; }
        if (y < h - 1 && lab[j + w] < 0 && a[j + w] > 0.5) { lab[j + w] = n; pila[sp++] = j + w; }
      }
      tam.push(t); n++;
    }
    if (!n) return 0;
    const mayor = Math.max(...tam), vale = tam.map((t) => t >= mayor * minimo);
    // lo semitransparente pegado a una zona buena se queda; lo que cuelga de una mancha mala se va
    for (let i = 0; i < w * h; i++) if (lab[i] >= 0 && !vale[lab[i]]) a[i] = 0;
    // zonas flojas (<0.5) lejos de todo: se mira con una caja de 6 px alrededor de lo bueno
    const bueno = new Uint8Array(w * h); for (let i = 0; i < w * h; i++) bueno[i] = lab[i] >= 0 && vale[lab[i]] ? 1 : 0;
    const R = 6, cerca = dilata(bueno, w, h, R);
    for (let i = 0; i < w * h; i++) if (!cerca[i]) a[i] = 0;
    return mayor;
  }
  function dilata(b, w, h, r) {
    const t = new Uint8Array(w * h), o = new Uint8Array(w * h);
    for (let y = 0; y < h; y++) { let ult = -1e9; for (let x = 0; x < w; x++) { if (b[y * w + x]) ult = x; t[y * w + x] = x - ult <= r ? 1 : 0; } ult = 1e9; for (let x = w - 1; x >= 0; x--) { if (b[y * w + x]) ult = x; if (ult - x <= r) t[y * w + x] = 1; } }
    for (let x = 0; x < w; x++) { let ult = -1e9; for (let y = 0; y < h; y++) { if (t[y * w + x]) ult = y; o[y * w + x] = y - ult <= r ? 1 : 0; } ult = 1e9; for (let y = h - 1; y >= 0; y--) { if (t[y * w + x]) ult = y; if (ult - y <= r) o[y * w + x] = 1; } }
    return o;
  }
  // desenfoque de caja (r px) sobre la alfa: borde suave
  function suaviza(a, w, h, r) {
    if (r < 1) return a;
    const t = new Float32Array(w * h), o = new Float32Array(w * h), d = 2 * r + 1;
    for (let y = 0; y < h; y++) { let s = 0; for (let x = -r; x <= r; x++) s += a[y * w + Math.min(w - 1, Math.max(0, x))]; for (let x = 0; x < w; x++) { t[y * w + x] = s / d; s += a[y * w + Math.min(w - 1, x + r + 1)] - a[y * w + Math.max(0, x - r)]; } }
    for (let x = 0; x < w; x++) { let s = 0; for (let y = -r; y <= r; y++) s += t[Math.min(h - 1, Math.max(0, y)) * w + x]; for (let y = 0; y < h; y++) { o[y * w + x] = s / d; s += t[Math.min(h - 1, y + r + 1) * w + x] - t[Math.max(0, y - r) * w + x]; } }
    return o;
  }
  const curva = (v, a, b) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };

  F.recortar = async (src, op = {}) => {
    const t0 = performance.now(), tipo = op.tipo === 'equipo' ? 'equipo' : 'jugador';
    const im = await imagen(src);
    const MAX = 1400, c = reduce(im, MAX), W = c.width, H = c.height;
    // 1) foto entera
    let alfa;
    let MOD = op.modelo === 'ligero' ? 'ligero' : 'multiclase', m1;
    // si el modelo bueno (16 MB) no se puede bajar, se prueba con el ligero (250 kB, bordes peores)
    try { m1 = await personaEn(MOD, c); } catch (e) { if (MOD === 'ligero' || e.codigo === 'sin_soporte') throw e; MOD = 'ligero'; m1 = await personaEn(MOD, c); }
    alfa = escala(m1, W, H);
    const bb = caja(alfa, W, H, 0.5);
    if (!bb || (bb.x1 - bb.x0) * (bb.y1 - bb.y0) < W * H * 0.01) throw err('No encuentro a nadie en la foto', 'sin_persona');
    // 2) zoom a la persona (más detalle en el borde): solo si ocupa poco de la foto
    const bw = bb.x1 - bb.x0, bh = bb.y1 - bb.y0;
    if (bw * bh < W * H * 0.6) {
      const m = 0.12, x0 = Math.max(0, Math.floor(bb.x0 - bw * m)), y0 = Math.max(0, Math.floor(bb.y0 - bh * m)), x1 = Math.min(W, Math.ceil(bb.x1 + bw * m)), y1 = Math.min(H, Math.ceil(bb.y1 + bh * m));
      const cw = x1 - x0, ch = y1 - y0, cc = lienzo(cw, ch); cc.getContext('2d').drawImage(c, x0, y0, cw, ch, 0, 0, cw, ch);
      const mz = await personaEn(MOD, cc), z = escala(mz, cw, ch);
      for (let y = 0; y < ch; y++) for (let x = 0; x < cw; x++) {
        const i = (y + y0) * W + x + x0, v = z[y * cw + x];
        // dentro del zoom manda la pasada fina; se mezcla un poco con la entera para no perder trozos
        alfa[i] = 0.75 * v + 0.25 * alfa[i];
      }
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (x < x0 || x >= x1 || y < y0 || y >= y1) alfa[y * W + x] = 0;
    }
    for (let i = 0; i < W * H; i++) alfa[i] = curva(alfa[i], 0.32, 0.68);
    limpiaManchas(alfa, W, H, tipo === 'equipo' ? 0.04 : 0.08);
    const r = Math.max(1, Math.round(Math.max(W, H) / 900)); // 1-2 px
    alfa = suaviza(alfa, W, H, r);
    const b2 = caja(alfa, W, H, 0.04);
    if (!b2) throw err('No encuentro a nadie en la foto', 'sin_persona');
    // 3) pintar con la alfa y recortar al contenido (lado mayor ≤ 1000 px)
    const g = c.getContext('2d'), d = g.getImageData(0, 0, W, H);
    for (let i = 0; i < W * H; i++) d.data[i * 4 + 3] = Math.round(255 * alfa[i]);
    g.putImageData(d, 0, 0);
    const pad = 1, x0 = Math.max(0, b2.x0 - pad), y0 = Math.max(0, b2.y0 - pad), cw = Math.min(W, b2.x1 + pad) - x0, ch = Math.min(H, b2.y1 + pad) - y0;
    const k = Math.min(1, 1000 / Math.max(cw, ch)), o = lienzo(cw * k, ch * k), go = o.getContext('2d');
    go.imageSmoothingQuality = 'high'; go.drawImage(c, x0, y0, cw, ch, 0, 0, o.width, o.height);
    // ¿toca el borde de abajo de la foto? (persona cortada por la cintura → se apoya abajo del hueco)
    const cortadaAbajo = b2.y1 >= H - 2;
    return { png: o.toDataURL('image/png'), w: o.width, h: o.height, ms: Math.round(performance.now() - t0), modelo: MOD, cortadaAbajo, ocupa: +((b2.x1 - b2.x0) * (b2.y1 - b2.y0) / (W * H)).toFixed(3) };
  };

  // ── foto en un cuadro: marco fino, sombra suave y un poco inclinada ──
  F.cuadro = async (src, op = {}) => {
    const im = await imagen(src), max = op.max || 1000;
    const k = Math.min(1, max / Math.max(im.naturalWidth, im.naturalHeight));
    const w = Math.round(im.naturalWidth * k), h = Math.round(im.naturalHeight * k);
    const b = Math.max(6, Math.round(Math.max(w, h) * (op.grosor || 0.018)));         // borde fino
    const ang = (op.angulo == null ? -2.2 : op.angulo) * Math.PI / 180;
    const fw = w + 2 * b, fh = h + 2 * b;
    const cos = Math.abs(Math.cos(ang)), sin = Math.abs(Math.sin(ang));
    const rw = fw * cos + fh * sin, rh = fw * sin + fh * cos;
    const sombra = op.sombra == null ? Math.round(Math.max(fw, fh) * 0.035) : op.sombra;
    const m = sombra * 2 + 4, c = lienzo(rw + 2 * m, rh + 2 * m), g = c.getContext('2d');
    g.translate(c.width / 2, c.height / 2); g.rotate(ang);
    g.shadowColor = 'rgba(0,0,0,.42)'; g.shadowBlur = sombra; g.shadowOffsetY = sombra * 0.45;
    g.fillStyle = op.borde || '#ffffff'; g.fillRect(-fw / 2, -fh / 2, fw, fh);
    g.shadowColor = 'transparent';
    g.imageSmoothingQuality = 'high'; g.drawImage(im, -w / 2, -h / 2, w, h);
    // filo interior muy suave (que la foto no parezca pegada a pelo)
    g.strokeStyle = 'rgba(0,0,0,.12)'; g.lineWidth = 1; g.strokeRect(-w / 2 + 0.5, -h / 2 + 0.5, w - 1, h - 1);
    return { png: c.toDataURL('image/png'), w: c.width, h: c.height, foto: { x: m, y: m, w: rw, h: rh } };
  };

  window.GradaFoto = F;
})();
