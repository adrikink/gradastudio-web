/* Grada V2 · motor.js
   Une la web con el MOTOR REAL que crea el vídeo en el navegador: ../prueba-generador/lib/generador.js (window.Grada).
   - Carga el motor y sus ayudantes (mp4-muxer y escudo).
   - Pasa el manifiesto a una lista sencilla de piezas.
   - Traduce cada campo de la pieza (ids como "momentos.final.final.gf") a un dato de la ficha ("gf"),
     para que el chat, el formulario y el motor hablen de lo mismo.
   La web solo habla con window.Motor. */
(function () {
  'use strict';
  const RAIZ = '../prueba-generador/';
  const carga = src => new Promise((ok, ko) => {
    const s = document.createElement('script'); s.src = src; s.async = false;
    s.onload = ok; s.onerror = () => ko(new Error('No se pudo cargar ' + src)); document.head.appendChild(s);
  });
  const MOMENTOS = { dia: 'Día de partido', once: 'Once', gol: 'Gol', cambio: 'Cambio', descanso: 'Descanso', final: 'Final', stats: 'Estadísticas', mvp: 'MVP', clasif: 'Clasificación', orig: 'Otras piezas' };
  const NORMALES = ['dia', 'once', 'gol', 'cambio', 'descanso', 'final', 'stats', 'mvp', 'clasif'];

  // ---- qué dato de la ficha es cada campo de una pieza ----
  // Devuelve {k, i?, p?, corto?} o null si es un texto propio de esa plantilla (lema, patrocinador…).
  function sem(c) {
    const id = c.id, t = c.tipo, ej = c.ejemplo;
    if (id === 'club') return { k: 'club' };
    if (id === 'corto') return { k: 'corto' };
    if (/(^|\.)apodo$/.test(id)) return { k: 'corto' };
    if (id === 'escudo') return { k: 'escudo' };
    if (id === 'colores.vivo') return { k: 'c1' };
    if (id === 'colores.oscuro') return { k: 'c2' };
    if (id === 'categoria') return { k: 'categoria' };
    if (id === 'siglas') return { k: 'siglas' };
    if (id === 'redes') return { k: 'redes' };
    if (id === 'campo_corto') return { k: 'campo_corto' };
    if (id === 'patrocinador') return { k: 'patrocinador' };
    if (id === 'colores.caja') return { k: 'c3' };
    if (/(^|\.)(mister|entrenador)$/.test(id)) return { k: 'mister' };
    const lista = /\.\d+(\.|$)/.test(id);
    if (!lista) {
      if (id === 'campo' || /\.campo$/.test(id)) return { k: 'campo' };
      if (/\.rival_corto$/.test(id)) return { k: 'rival', corto: true };
      if (/\.rival$/.test(id)) return { k: 'rival' };
      if (/\.gf$/.test(id)) return { k: 'gf' };
      if (/\.gc$/.test(id)) return { k: 'gc' };
      if (/\.fecha$/.test(id) && t === 'fecha') return { k: 'fecha' };
      if (/\.hora$/.test(id)) return { k: 'hora' };
      if (/\.(comp|competicion)$/.test(id)) return { k: 'comp' };
      if (/\.jornada$/.test(id) && t === 'numero') return { k: 'jornada' };
      if (/\.(minuto|min_corto)$/.test(id)) return { k: 'minuto', corto: /min_corto/.test(id) };
      if (/\.mvp\.(jugador|nombre)$/.test(id)) return { k: 'mvp' };
      if (/\.mvp\.dorsal$/.test(id)) return { k: 'mvpDorsal' };
      if (/\.gol\.(jugador|autor)$/.test(id)) return { k: 'goleador' };
      if (/\.gol\.dorsal$/.test(id)) return { k: 'golDorsal' };
    }
    let m;
    if ((m = /\.gol\.autor\.(\d)$/.exec(id))) return { k: t === 'numero' ? 'golDorsal' : 'goleador' };
    if ((m = /\.cambio\.(entra|sale)\.(\d)$/.exec(id))) return { k: m[1] + (t === 'numero' ? 'D' : '') };
    if ((m = /\.goles\.(\d+)\.(\d)$/.exec(id))) {
      const esMin = t === 'numero' || /^(\d{1,3}\s*['′]?\s*)+$/.test(String(ej || '').trim());
      return { k: 'goles', i: +m[1], p: esMin ? 'min' : 'nombre' };
    }
    if ((m = /(?:^|\.)once(?:\.titulares|\.titular)?\.(\d+)\.(\d)$/.exec(id))) {
      if (m[2] === '0' && t === 'numero') return { k: 'once', i: +m[1], p: 'dorsal' };
      if (m[2] === '1') return { k: 'once', i: +m[1], p: 'nombre' };
      return null;
    }
    if (/(^|\.)agenda\.partidos\.0\.escudo$|(^|\.)partidos\.0\.rival_escudo$|escudo_rival$|rival_escudo$/.test(id)) return { k: 'escudoRival' };
    return null;
  }

  const M = {
    real: true, listo: null, MOMENTOS, NORMALES, sem,
    _piezas: [], _campos: new Map(),
    piezas() { return this._piezas; },
    async campos(p) {
      if (!this._campos.has(p.id)) this._campos.set(p.id, (async () => {
        const cs = await window.Grada.campos(p.id);
        return cs.map(c => ({
          id: c.id, t: c.etiqueta || c.id, tipo: c.tipo || 'texto', max: c.max || null, grupo: c.grupo || 'Partido',
          ej: c.tipo === 'escudo' && c.ejemplo ? new URL(c.ejemplo, window.Grada.base).href : c.ejemplo,
          clase: c.clase || 'dato', deriva: c.deriva || null,
          // los «derivado» se rehacen solos con los datos del club: no se piden
          s: c.clase === 'derivado' ? null : sem(c),
        }));
      })());
      return this._campos.get(p.id);
    },
    montar(iframe, p, datos, conEjemplo) { return window.Grada.montar(iframe, p.id, datos, { conEjemplo: !!conEjemplo }); },
    async crearVideo(o) {
      const prueba = (location.search.match(/[?&]prueba=(\w+)/) || [])[1];
      const alP = o.alProgreso || (() => {});
      let n = 0;
      const prog = (f, x, t) => {
        // ganchos de prueba: ?prueba=memoria corta a mitad, ?prueba=navegador falla al empezar
        if (prueba === 'memoria' && f === 'fotos' && ++n > 40) { const e = new Error('Se cortó por falta de memoria'); e.codigo = 'memoria'; throw e; }
        alP(f, x, t);
      };
      if (prueba === 'navegador') { const e = new Error('Este navegador no puede crear vídeo (no tiene WebCodecs).'); e.codigo = 'navegador'; throw e; }
      const r = await window.Grada.crearVideo({ pieza: o.pieza.id, datos: o.datos, movil: o.calidad === 'baja' ? true : undefined, alProgreso: prog });
      return r && r.blob ? r : { blob: r };
    },
    escudo(file) { return window.Grada.escudo(file); },
    // fotos: recorte en el navegador (MediaPipe, se baja solo al usarlo), compresión y comprobación
    async fotos() { return window.Grada.foto(); },
    async recortar(src, tipo) { const F = await window.Grada.foto(); return F.recortar(src, { tipo }); },
    async comprimir(src, max) { const F = await window.Grada.foto(); return F.comprimir(src, { max: max || 1400, calidad: 0.85 }); },
  };

  M.listo = (async () => {
    await carga(RAIZ + 'lib/mp4-muxer.js');
    await carga(RAIZ + 'lib/escudo.js');
    await carga(RAIZ + 'lib/generador.js');
    if (!window.Grada || typeof window.Grada.piezas !== 'function') throw new Error('El motor no ha arrancado');
    const man = await window.Grada.piezas();
    const base = window.Grada.base;
    const nombres = Object.fromEntries((man.estilos || []).map(e => [e.id, e.n]));
    const orden = (man.estilos || []).map(e => e.id);
    const ps = (man.piezas || []).map(p => ({
      id: p.id, estilo: p.d, momento: p.m, formato: p.f === 'post' ? 'post' : 'story', w: p.w, h: p.h,
      mini: p.mini ? new URL(p.mini, base).href : null, video: p.video ? new URL(p.video, base).href : null,
      nombreEstilo: window.NombresEstilo ? NombresEstilo.de(p.d, nombres[p.d]) : (nombres[p.d] || p.d), colorFijo: !!p.colorFijo,
    }));
    // "Original" es la pieza con la que nació el estilo: hace del momento que le falta, si solo le falta uno
    for (const e of orden) for (const f of ['post', 'story']) {
      const del = ps.filter(p => p.estilo === e && p.formato === f);
      const faltan = NORMALES.filter(m => !del.some(p => p.momento === m));
      const orig = del.filter(p => p.momento === 'orig');
      if (orig.length === 1 && faltan.length === 1) orig[0].momento = faltan[0];
    }
    ps.forEach(p => { p.orden = orden.indexOf(p.estilo); });
    M._piezas = ps.filter(p => MOMENTOS[p.momento]).sort((a, b) => a.orden - b.orden);
    return M;
  })();

  window.Motor = M;
})();
