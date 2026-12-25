/* Grada V2 · almacen.js
   Todo se guarda SOLO en el dispositivo:
   - localStorage: tu club (nombre, colores, escudo, equipos, patrocinadores), lo último que usaste, estilos favoritos
     y las listas de rivales y jugadores (se van guardando solas al crear vídeos).
   - IndexedDB: "Mis vídeos" (con límite para no llenar el móvil) y la foto de equipo por defecto (comprimida). */
(function () {
  'use strict';
  const K_CLUB = 'grada_v2_club', K_ULT = 'grada_v2_ultimo', K_CREANDO = 'grada_v2_creando', K_FAV = 'grada_v2_favoritos', K_LIS = 'grada_v2_listas', K_CUENTA = 'grada_v2_cuenta';
  const MAX_VIDEOS = 12, MAX_BYTES = 150e6, MAX_LISTA = 40;

  const lee = k => { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch (e) { return null; } };
  const pon = (k, v) => { try { if (v == null) localStorage.removeItem(k); else localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } };

  let db = null;
  function abre() {
    if (db) return db;
    db = new Promise((ok, ko) => {
      if (!('indexedDB' in window)) return ko(new Error('sin IndexedDB'));
      const r = indexedDB.open('grada_v2', 2);
      r.onupgradeneeded = () => {
        if (!r.result.objectStoreNames.contains('videos')) r.result.createObjectStore('videos', { keyPath: 'id' });
        if (!r.result.objectStoreNames.contains('fotos')) r.result.createObjectStore('fotos', { keyPath: 'id' });
      };
      r.onsuccess = () => ok(r.result);
      r.onerror = () => ko(r.error);
    });
    return db;
  }
  const tx = async (almacen, modo, fn) => {
    const d = await abre();
    return new Promise((ok, ko) => {
      const t = d.transaction(almacen, modo), s = t.objectStore(almacen);
      let res; const r = fn(s);
      if (r) r.onsuccess = () => { res = r.result; };
      t.oncomplete = () => ok(res); t.onerror = () => ko(t.error); t.onabort = () => ko(t.error);
    });
  };
  const limpia = s => String(s || '').replace(/\s+/g, ' ').trim();

  const A = {
    club: () => lee(K_CLUB),
    guardaClub: c => pon(K_CLUB, c),
    ultimo: () => lee(K_ULT),
    guardaUltimo: u => pon(K_ULT, u),
    creando: () => lee(K_CREANDO),
    marcaCreando: v => pon(K_CREANDO, v),
    // estilos favoritos
    favoritos: () => lee(K_FAV) || [],
    cambiaFavorito(id) { const l = A.favoritos(); const i = l.indexOf(id); if (i >= 0) l.splice(i, 1); else l.unshift(id); pon(K_FAV, l); return i < 0; },
    // listas que se guardan solas: rivales y jugadores (lo último usado, primero)
    lista: k => ((lee(K_LIS) || {})[k] || []),
    recuerda(k, valores) {
      const t = lee(K_LIS) || {}, l = t[k] || [];
      for (const v0 of [].concat(valores)) {
        const v = limpia(v0); if (!v || v.length > 40) continue;
        const i = l.findIndex(x => x.toLowerCase() === v.toLowerCase()); if (i >= 0) l.splice(i, 1);
        l.unshift(v);
      }
      t[k] = l.slice(0, MAX_LISTA); pon(K_LIS, t);
    },
    // escudos de rivales ya subidos (25/12/2026): el próximo partido contra ese rival sale solo. Como mucho 24.
    escudoRival: n => { const k = limpia(n).toLowerCase(); return k ? ((lee('grada_v2_escriv') || {})[k] || null) : null; },
    guardaEscudoRival(n, u) {
      const k = limpia(n).toLowerCase(); if (!k || !u) return;
      const t = lee('grada_v2_escriv') || {}; delete t[k]; t[k] = u;
      const ks = Object.keys(t); while (ks.length > 24) delete t[ks.shift()];
      while (!pon('grada_v2_escriv', t) && Object.keys(t).length > 1) delete t[Object.keys(t)[0]];
    },
    // la última agenda del finde: el lunes se convierte en los resultados (solo faltan los goles)
    agenda: () => { const a = lee('grada_v2_agenda'); return a && Date.now() - a.t < 10 * 864e5 ? a.partidos : null; },
    guardaAgenda: l => pon('grada_v2_agenda', { t: Date.now(), partidos: l }),
    olvida(k, v) { const t = lee(K_LIS) || {}; t[k] = (t[k] || []).filter(x => x !== v); pon(K_LIS, t); },
    // cuenta de vídeos gratis y Pro (solo en el dispositivo; el cobro de verdad aún no existe)
    // galería: diseños «con foto» (por defecto) o «sin foto»
    conFoto: () => lee('grada_v2_confoto') !== false,
    ponConFoto: v => pon('grada_v2_confoto', !!v),
    cuenta: () => Object.assign({ hechos: 0, pro: false }, lee(K_CUENTA) || {}),
    sumaHecho() { const c = A.cuenta(); c.hechos++; pon(K_CUENTA, c); return c; },
    ponPro(codigo) { const c = A.cuenta(); c.pro = true; c.codigo = codigo; c.desde = Date.now(); pon(K_CUENTA, c); return c; },
    async videos() {
      try { const l = await tx('videos', 'readonly', s => s.getAll()); return (l || []).sort((a, b) => b.fecha - a.fecha); }
      catch (e) { return []; }
    },
    async guardaVideo(v) {
      try {
        await tx('videos', 'readwrite', s => s.put(v));
        // límite: como mucho 12 vídeos y 150 MB; se borran los más antiguos
        const l = await A.videos();
        let bytes = 0;
        const fuera = [];
        l.forEach((x, i) => { bytes += x.blob ? x.blob.size : 0; if (i >= MAX_VIDEOS || bytes > MAX_BYTES) fuera.push(x.id); });
        for (const id of fuera) if (id !== v.id) await tx('videos', 'readwrite', s => s.delete(id));
        return true;
      } catch (e) { return false; }
    },
    async borraVideo(id) { try { await tx('videos', 'readwrite', s => s.delete(id)); } catch (e) { /* nada */ } },
    // foto de equipo por defecto: {id:'equipo', blob (jpg comprimido), recorte (png dataURL, opcional)}
    async foto(id) { try { return (await tx('fotos', 'readonly', s => s.get(id))) || null; } catch (e) { return null; } },
    async guardaFoto(f) { try { await tx('fotos', 'readwrite', s => s.put(f)); return true; } catch (e) { return false; } },
    async borraFoto(id) { try { await tx('fotos', 'readwrite', s => s.delete(id)); } catch (e) { /* nada */ } },
    MAX_VIDEOS,
  };
  window.Almacen = A;
})();
