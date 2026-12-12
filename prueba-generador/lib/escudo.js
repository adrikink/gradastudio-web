// Grada · escudo en color (con o sin fondo) → logo de una sola tinta en PNG transparente, en el navegador.
// Versión web del método «regiones» de herramientas/agencia/clubes/blanco.py:
//  1) quita el fondo (si el PNG no trae transparencia): el color del borde y todo lo parecido conectado con el borde;
//  2) agrupa el escudo en sus colores planos y decide cuáles van en tinta y cuáles en hueco para que se sigan viendo
//     todas las fronteras (contorno, letras, rayas), como haría un diseñador.
// Devuelve varias opciones ({auto, invertido, claro, silueta}) para que el usuario elija la que mejor se vea.
(function () {
  const LADO = 600;

  function cargar(src) {
    return new Promise((ok, ko) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ko(new Error('No se pudo leer la imagen')); i.src = src; });
  }

  function lienzo(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }

  // 1) quitar el fondo → {data(RGBA), w, h}
  function quitarFondo(img) {
    const s = Math.min(1, 900 / Math.max(img.naturalWidth, img.naturalHeight));
    const w = Math.max(1, Math.round(img.naturalWidth * s)), h = Math.max(1, Math.round(img.naturalHeight * s));
    const c = lienzo(w, h), g = c.getContext('2d', { willReadFrequently: true });
    g.drawImage(img, 0, 0, w, h);
    const id = g.getImageData(0, 0, w, h), d = id.data, N = w * h;
    let transp = 0;
    for (let i = 0; i < N; i++) if (d[i * 4 + 3] < 250) transp++;
    if (transp > N * 0.01) return { d, w, h };
    // color del fondo = mediana del borde
    const borde = [];
    for (let x = 0; x < w; x++) borde.push(x, (h - 1) * w + x);
    for (let y = 0; y < h; y++) borde.push(y * w, y * w + w - 1);
    const med = [0, 1, 2].map(k => { const v = borde.map(p => d[p * 4 + k]).sort((a, b) => a - b); return v[v.length >> 1]; });
    const dist = p => Math.hypot(d[p * 4] - med[0], d[p * 4 + 1] - med[1], d[p * 4 + 2] - med[2]);
    const TOL = 52;
    const fuera = new Uint8Array(N), cola = new Int32Array(N);
    let a = 0, b = 0;
    for (const p of borde) if (!fuera[p] && dist(p) < TOL) { fuera[p] = 1; cola[b++] = p; }
    while (a < b) {
      const p = cola[a++], x = p % w, y = (p / w) | 0;
      const vec = [x > 0 ? p - 1 : -1, x < w - 1 ? p + 1 : -1, y > 0 ? p - w : -1, y < h - 1 ? p + w : -1];
      for (const q of vec) if (q >= 0 && !fuera[q] && dist(q) < TOL) { fuera[q] = 1; cola[b++] = q; }
    }
    // piezas sueltas pequeñas (restos de marco, ruido) también fuera
    const lab = new Int32Array(N).fill(-1), tam = [];
    for (let p0 = 0; p0 < N; p0++) {
      if (fuera[p0] || lab[p0] >= 0) continue;
      const id2 = tam.length; let n = 0; a = 0; b = 0; cola[b++] = p0; lab[p0] = id2;
      while (a < b) {
        const p = cola[a++], x = p % w, y = (p / w) | 0; n++;
        const vec = [x > 0 ? p - 1 : -1, x < w - 1 ? p + 1 : -1, y > 0 ? p - w : -1, y < h - 1 ? p + w : -1];
        for (const q of vec) if (q >= 0 && !fuera[q] && lab[q] < 0) { lab[q] = id2; cola[b++] = q; }
      }
      tam.push(n);
    }
    const mx = Math.max(0, ...tam);
    for (let p = 0; p < N; p++) if (!fuera[p] && tam[lab[p]] < 0.04 * mx) fuera[p] = 1;
    // borde suave: lo que toca el fondo y se parece a él queda semitransparente
    for (let p = 0; p < N; p++) {
      if (fuera[p]) { d[p * 4 + 3] = 0; continue; }
      const x = p % w, y = (p / w) | 0;
      const toca = (x > 0 && fuera[p - 1]) || (x < w - 1 && fuera[p + 1]) || (y > 0 && fuera[p - w]) || (y < h - 1 && fuera[p + w]);
      if (toca) d[p * 4 + 3] = Math.max(0, Math.min(255, Math.round((dist(p) - TOL * 0.5) / (TOL * 1.5) * 255)));
    }
    return { d, w, h };
  }

  // recorta al escudo y lo escala a LADO
  function encuadrar({ d, w, h }) {
    let x0 = w, y0 = h, x1 = -1, y1 = -1;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (d[(y * w + x) * 4 + 3] > 40) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    if (x1 < 0) throw new Error('No se ha encontrado el escudo en la imagen');
    const src = lienzo(w, h); src.getContext('2d').putImageData(new ImageData(d, w, h), 0, 0);
    const cw = x1 - x0 + 1, ch = y1 - y0 + 1, s = LADO / Math.max(cw, ch);
    const W = Math.round(cw * s), H = Math.round(ch * s);
    const c = lienzo(W, H), g = c.getContext('2d', { willReadFrequently: true });
    g.imageSmoothingQuality = 'high'; g.drawImage(src, x0, y0, cw, ch, 0, 0, W, H);
    return { d: g.getImageData(0, 0, W, H).data, w: W, h: H };
  }

  // 2) regiones de color → etiquetas por píxel (-1 = fondo)
  function regiones({ d, w, h }, K = 6) {
    const N = w * h, dentro = new Uint8Array(N);
    const px = [];
    for (let p = 0; p < N; p++) if (d[p * 4 + 3] > 128) { dentro[p] = 1; px.push(p); }
    const paso = Math.max(1, Math.floor(px.length / 20000));
    const mu = []; for (let i = 0; i < px.length; i += paso) mu.push(px[i]);
    const col = p => [d[p * 4], d[p * 4 + 1], d[p * 4 + 2]];
    // k-means con semillas repartidas (determinista)
    let cen = []; for (let j = 0; j < K; j++) cen.push(col(mu[Math.floor((j + 0.5) * mu.length / K)]));
    const cerca = (c, cs) => { let m = 1e12, k = 0; for (let j = 0; j < cs.length; j++) { const e = (c[0] - cs[j][0]) ** 2 + (c[1] - cs[j][1]) ** 2 + (c[2] - cs[j][2]) ** 2; if (e < m) { m = e; k = j; } } return k; };
    for (let it = 0; it < 15; it++) {
      const sum = cen.map(() => [0, 0, 0, 0]);
      for (const p of mu) { const c = col(p), k = cerca(c, cen); sum[k][0] += c[0]; sum[k][1] += c[1]; sum[k][2] += c[2]; sum[k][3]++; }
      cen = cen.map((c, j) => sum[j][3] ? [sum[j][0] / sum[j][3], sum[j][1] / sum[j][3], sum[j][2] / sum[j][3]] : c);
    }
    // juntar colores casi iguales (degradados, antialias, jpg)
    while (cen.length > 2) {
      let dm = 1e9, I = 0, J = 1;
      for (let i = 0; i < cen.length; i++) for (let j = i + 1; j < cen.length; j++) { const e = Math.hypot(cen[i][0] - cen[j][0], cen[i][1] - cen[j][1], cen[i][2] - cen[j][2]); if (e < dm) { dm = e; I = i; J = j; } }
      if (dm > 75) break;
      cen[I] = cen[I].map((v, k) => (v + cen[J][k]) / 2); cen.splice(J, 1);
    }
    const k = cen.length;
    let L = new Int8Array(N).fill(-1);
    for (const p of px) L[p] = cerca(col(p), cen);
    // filtro de moda 5x5 para limpiar el ruido de los bordes
    const L2 = new Int8Array(N).fill(-1), cnt = new Int32Array(k + 1);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const p = y * w + x; if (!dentro[p]) continue;
      cnt.fill(0);
      for (let dy = -2; dy <= 2; dy++) { const yy = y + dy; if (yy < 0 || yy >= h) continue; for (let dx = -2; dx <= 2; dx++) { const xx = x + dx; if (xx < 0 || xx >= w) continue; cnt[L[yy * w + xx] + 1]++; } }
      let best = 1, bv = -1; for (let j = 1; j <= k; j++) if (cnt[j] > bv) { bv = cnt[j]; best = j; }
      L2[p] = best - 1;
    }
    return { L: L2, k, cen, dentro };
  }

  // qué colores van en tinta: el reparto que deja más fronteras visibles
  function elegir({ L, k }, w, h) {
    const n = k + 1, fr = new Float64Array(n * n), area = new Float64Array(k);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const p = y * w + x, a = L[p] + 1; if (a > 0) area[a - 1]++;
      if (x < w - 1) { const b = L[p + 1] + 1; if (a !== b) { fr[a * n + b]++; fr[b * n + a]++; } }
      if (y < h - 1) { const b = L[p + w] + 1; if (a !== b) { fr[a * n + b]++; fr[b * n + a]++; } }
    }
    const tot = area.reduce((s, v) => s + v, 0);
    let mejor = null, bs = -1;
    for (let m = 1; m < (1 << k); m++) {
      const asg = [0]; for (let j = 0; j < k; j++) asg.push((m >> j) & 1);
      let sc = 0; for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) if (asg[i] !== asg[j]) sc += fr[i * n + j];
      let fa = 0; for (let j = 0; j < k; j++) if (asg[j + 1]) fa += area[j];
      sc *= 1 - 0.35 * Math.abs(fa / tot - 0.45);
      if (sc > bs) { bs = sc; mejor = asg; }
    }
    return mejor;
  }

  // máscara (0..1 por píxel) → PNG de una tinta
  function aPng(alfa, w, h, color = '#ffffff', origAlfa) {
    // suavizado 3x3
    const s = new Float32Array(w * h);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      let t = 0, c = 0;
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const xx = x + dx, yy = y + dy; if (xx >= 0 && yy >= 0 && xx < w && yy < h) { t += alfa[yy * w + xx]; c++; } }
      s[y * w + x] = t / c;
    }
    const c = lienzo(w, h), g = c.getContext('2d'), id = g.createImageData(w, h);
    const r = parseInt(color.slice(1, 3), 16), gg = parseInt(color.slice(3, 5), 16), b = parseInt(color.slice(5, 7), 16);
    for (let p = 0; p < w * h; p++) {
      id.data[p * 4] = r; id.data[p * 4 + 1] = gg; id.data[p * 4 + 2] = b;
      id.data[p * 4 + 3] = Math.round(Math.min(s[p] * 255, origAlfa ? origAlfa[p] : 255));
    }
    g.putImageData(id, 0, 0);
    return c.toDataURL('image/png');
  }

  async function convertir(src) {
    const img = await cargar(src);
    const base = encuadrar(quitarFondo(img));
    const { d, w, h } = base, N = w * h;
    const oa = new Uint8Array(N); for (let p = 0; p < N; p++) oa[p] = d[p * 4 + 3];
    const R = regiones(base), asg = elegir(R, w, h);
    const auto = new Float32Array(N), inv = new Float32Array(N), sil = new Float32Array(N), cla = new Float32Array(N);
    for (let p = 0; p < N; p++) {
      if (!R.dentro[p]) continue;
      const t = asg[R.L[p] + 1] ? 1 : 0;
      auto[p] = t; inv[p] = 1 - t; sil[p] = 1;
      const lum = 0.3 * d[p * 4] + 0.59 * d[p * 4 + 1] + 0.11 * d[p * 4 + 2];
      cla[p] = Math.max(0, Math.min(1, (lum - 120) / 110));
    }
    // la opción «invertido» lleva el contorno de la silueta para que no se pierda la forma del escudo
    const aro = 5;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const p = y * w + x; if (!R.dentro[p]) continue;
      let borde = false;
      for (let dy = -aro; dy <= aro && !borde; dy += aro) for (let dx = -aro; dx <= aro && !borde; dx += aro) { const xx = x + dx, yy = y + dy; if (xx < 0 || yy < 0 || xx >= w || yy >= h || !R.dentro[yy * w + xx]) borde = true; }
      if (borde) { inv[p] = 1; cla[p] = 1; }
    }
    // la que mejor se lee: muchas fronteras visibles y ni casi todo tinta ni casi nada
    const nota = (m) => {
      let fr = 0, tinta = 0, area = 0;
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
        const p = y * w + x; if (!R.dentro[p]) continue; area++; const v = m[p] > 0.5; if (v) tinta++;
        if (x < w - 1 && R.dentro[p + 1] && (m[p + 1] > 0.5) !== v) fr++;
        if (y < h - 1 && R.dentro[p + w] && (m[p + w] > 0.5) !== v) fr++;
      }
      const f = tinta / Math.max(1, area), grosor = Math.min(tinta, area - tinta) / Math.max(1, fr);
      // trazos muy finos (líneas de 1-2 px) se pierden en pequeño: penalizan
      return fr * (1 - 1.2 * Math.abs(f - 0.5)) * Math.min(1, grosor / 6);
    };
    const notas = { auto: nota(auto), invertido: nota(inv), claro: nota(cla) };
    const recomendada = Object.keys(notas).sort((x, y) => notas[y] - notas[x])[0];
    return {
      w, h, recomendada, notas,
      opciones: {
        auto: aPng(auto, w, h, '#ffffff', oa),
        invertido: aPng(inv, w, h, '#ffffff', oa),
        claro: aPng(cla, w, h, '#ffffff', oa),
        silueta: aPng(sil, w, h, '#ffffff', oa),
      },
    };
  }

  window.GradaEscudo = { convertir };
})();
