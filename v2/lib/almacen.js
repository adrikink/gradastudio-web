/* Grada V2 · almacen.js
   Todo se guarda SOLO en el dispositivo:
   - localStorage: tu club (nombre, colores, escudo) y lo último que usaste.
   - IndexedDB: "Mis vídeos", con límite para no llenar el móvil. */
(function () {
  'use strict';
  const K_CLUB = 'grada_v2_club', K_ULT = 'grada_v2_ultimo', K_CREANDO = 'grada_v2_creando';
  const MAX_VIDEOS = 12, MAX_BYTES = 150e6;

  const lee = k => { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch (e) { return null; } };
  const pon = (k, v) => { try { if (v == null) localStorage.removeItem(k); else localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } };

  let db = null;
  function abre() {
    if (db) return db;
    db = new Promise((ok, ko) => {
      if (!('indexedDB' in window)) return ko(new Error('sin IndexedDB'));
      const r = indexedDB.open('grada_v2', 1);
      r.onupgradeneeded = () => r.result.createObjectStore('videos', { keyPath: 'id' });
      r.onsuccess = () => ok(r.result);
      r.onerror = () => ko(r.error);
    });
    return db;
  }
  const tx = async (modo, fn) => {
    const d = await abre();
    return new Promise((ok, ko) => {
      const t = d.transaction('videos', modo), s = t.objectStore('videos');
      let res; const r = fn(s);
      if (r) r.onsuccess = () => { res = r.result; };
      t.oncomplete = () => ok(res); t.onerror = () => ko(t.error); t.onabort = () => ko(t.error);
    });
  };

  const A = {
    club: () => lee(K_CLUB),
    guardaClub: c => pon(K_CLUB, c),
    ultimo: () => lee(K_ULT),
    guardaUltimo: u => pon(K_ULT, u),
    creando: () => lee(K_CREANDO),
    marcaCreando: v => pon(K_CREANDO, v),
    async videos() {
      try { const l = await tx('readonly', s => s.getAll()); return (l || []).sort((a, b) => b.fecha - a.fecha); }
      catch (e) { return []; }
    },
    async guardaVideo(v) {
      try {
        await tx('readwrite', s => s.put(v));
        // límite: como mucho 12 vídeos y 150 MB; se borran los más antiguos
        const l = await A.videos();
        let bytes = 0;
        const fuera = [];
        l.forEach((x, i) => { bytes += x.blob ? x.blob.size : 0; if (i >= MAX_VIDEOS || bytes > MAX_BYTES) fuera.push(x.id); });
        for (const id of fuera) if (id !== v.id) await tx('readwrite', s => s.delete(id));
        return true;
      } catch (e) { return false; }
    },
    async borraVideo(id) { try { await tx('readwrite', s => s.delete(id)); } catch (e) { /* nada */ } },
    MAX_VIDEOS,
  };
  window.Almacen = A;
})();
