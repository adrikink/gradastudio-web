/* Grada V2 · app.js — asistente de creación (rediseño 13/12/2026 sobre los mockups de Adri).
   El usuario cuenta el partido (texto o voz) o toca una acción → «Datos detectados» → foto → estilo recomendado → Crear.
   Todo pasa en el navegador. Habla con el motor solo a través de window.Motor. Una sola ficha de datos: S.datos. */
(function () {
  'use strict';
  const $ = id => document.getElementById(id);
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const ico = n => `<svg class="i"><use href="#i-${n}"/></svg>`;
  const ESCRITORIO = () => matchMedia('(min-width:1000px)').matches;
  // Pago: 3 vídeos gratis y luego Pro. El cobro aún no existe: cuando Adri abra la cuenta, se pone aquí el enlace.
  const PAGO_URL = '';
  const GRATIS = 3, PRECIO = '9,99 €/mes';
  const NOM_M = { final: 'Resultado final', dia: 'Previa del partido', once: 'Alineación', gol: 'Gol', descanso: 'Descanso', cambio: 'Cambio', mvp: 'MVP', stats: 'Estadísticas', clasif: 'Clasificación', semana: 'Fin de semana', club: 'Patrocinadores', orig: 'Otras piezas' };
  const ACCIONES = [['dia', 'Previa', 'cal'], ['once', 'Alineación', 'gente'], ['gol', 'Gol', 'balon'], ['final', 'Resultado', null], ['mvp', 'MVP', 'copa'], ['descanso', 'Descanso', 'reloj'], ['cambio', 'Cambio', 'cambio'], ['stats', 'Estadísticas', 'lista'], ['clasif', 'Clasificación', 'lista']];
  const OTROS_M = ['descanso', 'cambio', 'stats', 'clasif', 'semana', 'club'];
  const nomM = m => tt_(m === 'gol' ? PD('Gol') : (NOM_M[m] || ''));
  const PALETA = [['#12a150', '#ffffff', '#003016', 'Verde'], ['#1e5fd0', '#ffffff', '#0b1d3f', 'Azul'], ['#c8322a', '#ffffff', '#3a0d0a', 'Rojo'], ['#111111', '#ffffff', '#ff4d2e', 'Negro'], ['#f3c316', '#111111', '#4a3b0b', 'Amarillo'], ['#6a2bb8', '#ffffff', '#1f0b3a', 'Morado'], ['#ff7a1a', '#111111', '#3d1a04', 'Naranja'], ['#7ec8f0', '#0b2a40', '#0b2a40', 'Celeste']];

  // ---------- deporte e idioma (fase 2, 13/12/2026) ----------
  // Deporte e idioma del club (Mi club) y, si hace falta, otros solo para un vídeo (S.datos.deporte / S.datos.idioma).
  const tt_ = s => (window.Textos ? Textos.t(s) : s);
  const GD = () => (window.GradaDeporte && GradaDeporte.listo() ? GradaDeporte : null);
  const DEPORTES = [['futbol', 'Fútbol', 'balon'], ['sala', 'Fútbol sala', 'sala'], ['basket', 'Básquet', 'basket'], ['balonmano', 'Balonmano', 'balonmano'], ['voley', 'Vóley', 'voley'], ['hockey', 'Hockey patines', 'hockey']];
  const NOM_DEP = Object.fromEntries(DEPORTES.map(([k, n]) => [k, n]));
  const depClub = () => (S.club && S.club.deporte) || 'futbol';
  const vDep = () => S.datos.deporte || depClub();
  const idiClub = () => (S.club && S.club.idioma) || (window.Textos ? Textos.idioma() : 'es');
  const vIdi = () => S.datos.idioma || idiClub();
  const PAB = { sala: 1, basket: 1, balonmano: 1, voley: 1 };
  const DEP_UI = {
    Gol: { basket: 'Canasta', voley: 'Punto' }, Goleadores: { basket: 'Anotadores', voley: 'Anotadores' }, 'Quién marca': { basket: 'Quién anota', voley: 'Quién anota' },
    'quién marca': { basket: 'quién anota', voley: 'quién anota' }, Minuto: { voley: 'Set' }, 'Añadir gol': { basket: 'Añadir canasta', voley: 'Añadir punto' },
    'Goles de tu club': { basket: 'Puntos de tu club', voley: 'Sets de tu club' }, 'Goles del rival': { basket: 'Puntos del rival', voley: 'Sets del rival' },
    'Un gol por línea. Toca el equipo para cambiarlo (tuyo o del rival). El minuto con − y +.': { basket: 'Un anotador por línea. Toca el equipo para cambiarlo (tuyo o del rival). Los puntos, entre paréntesis.', voley: 'Un punto por línea. Toca el equipo para cambiarlo (tuyo o del rival). El set con − y +.' },
  };
  for (const [a, b] of [['Campo', 'Pabellón'], ['Vuestro campo', 'Vuestro pabellón'], ['Campo Municipal', 'Pabellón Municipal'], ['Campo (corto)', 'Pabellón (corto)']]) DEP_UI[a] = Object.fromEntries(Object.keys(PAB).map(k => [k, b]));
  // hockey patines: se juega en una pista (con valla), no en un campo
  for (const [a, b] of [['Campo', 'Pista'], ['Vuestro campo', 'Vuestra pista'], ['Campo Municipal', 'Pista Municipal'], ['Campo (corto)', 'Pista (corta)']]) DEP_UI[a].hockey = b;
  // palabra según el deporte del vídeo (en español; Textos la pasa al catalán si toca)
  const PD = (es, dep) => (DEP_UI[es] && DEP_UI[es][dep || vDep()]) || es;

  const S = {
    piezas: [], porId: new Map(), estilos: [], pieza: null, formato: 'story', momento: null,
    datos: {}, raw: {}, cs: [], vista: 'inicio', club: null, equipo: null, creando: null, resultado: null, filtro: 'final',
    foto: { tipo: 'jugador', modo: 'recorte', src: null, recorte: null }, estiloElegido: {},
    // lo que el usuario ha hecho DE VERDAD en este vídeo (los datos de ejemplo o del club no cuentan)
    hecho: { partido: false, estilo: false },
  };

  // ---------- avisos y hoja ----------
  let tt;
  function toast(t, ms = 2800) { const e = $('toast'); e.textContent = t; e.classList.add('on'); clearTimeout(tt); tt = setTimeout(() => e.classList.remove('on'), ms); }
  let alCerrar = null, prestado = null;
  // paneles del asistente que se meten en la hoja (móvil) y vuelven a su sitio al cerrar
  function devuelve() {
    if (prestado) { prestado.casa.after(...prestado.nodos); prestado.casa.remove(); prestado = null; }
    document.querySelectorAll('.herr-b button').forEach(b => b.classList.remove('on'));
  }
  function abreHojaCon(tit, nodos, opt = {}) {
    abreHoja(`<h2 id="hojaTit">${esc(tit)}</h2>`, opt);
    const casa = document.createComment('panel'); nodos[0].before(casa);
    nodos.forEach(n => $('hojaIn').appendChild(n));
    prestado = { casa, nodos };
  }
  let focoAntes = null; $('hoja').inert = true;
  function abreHoja(html, opt = {}) {
    devuelve();
    $('hojaIn').innerHTML = html; $('hoja').classList.add('on'); $('velo').classList.add('on');
    $('hojaX').classList.toggle('oculto', !!opt.sinCerrar); alCerrar = opt.alCerrar || null; $('hoja').dataset.fija = opt.sinCerrar ? '1' : '';
    $('hojaIn').scrollTop = 0;
    // teclado y lectores de pantalla: el foco entra en la ventana y vuelve al botón de antes al cerrarla
    $('hoja').inert = false; if (!focoAntes) focoAntes = document.activeElement;
    requestAnimationFrame(() => { const f = opt.sinCerrar ? $('hoja') : $('hojaX'); /* sin abrir el teclado del móvil */ try { f.focus({ preventScroll: true }); } catch (e) { /* nada */ } });
    return $('hojaIn');
  }
  function cierraHoja() {
    if ($('hoja').dataset.fija) return;
    $('hoja').classList.remove('on'); $('velo').classList.remove('on'); $('hoja').inert = true;
    if (focoAntes && focoAntes.isConnected && focoAntes !== document.body) { try { focoAntes.focus({ preventScroll: true }); } catch (e) { /* nada */ } }
    focoAntes = null;
    $('hojaIn').querySelectorAll('video').forEach(v => v.pause());
    devuelve();
    const f = alCerrar; alCerrar = null; if (f) f();
  }
  $('velo').onclick = cierraHoja; $('hojaX').onclick = cierraHoja;
  addEventListener('keydown', e => { if (e.key === 'Escape') { if ($('hoja').classList.contains('on')) cierraHoja(); else cierraPrevia(); } });
  (() => { let y0 = null; const h = $('hoja');
    h.addEventListener('touchstart', e => { if (e.target.closest('.agarre') || $('hojaIn').scrollTop <= 0) y0 = e.touches[0].clientY; }, { passive: true });
    h.addEventListener('touchmove', e => { if (y0 == null || h.dataset.fija) return; const d = e.touches[0].clientY - y0; if (d > 0) h.style.transform = `translateY(${d}px)`; }, { passive: true });
    h.addEventListener('touchend', e => { if (y0 == null) return; const d = e.changedTouches[0].clientY - y0; h.style.transform = ''; y0 = null; if (d > 110) cierraHoja(); });
  })();

  // ---------- navegación ----------
  // historial: cada vista es una entrada (atrás del navegador y el gesto de volver del móvil van a la vista anterior,
  // con el mismo scroll). La primera entrada es la de la página: el primer «atrás» no saca de la web si no hay vista anterior.
  let histI = 0;
  function ir(v, opt = {}) {
    const antes = S.vistaHecha ? S.vista : null;
    try {
      if (!antes) { history.replaceState({ v, y: 0, i: 0 }, ''); histI = 0; }
      else if (antes !== v && !opt.pop) {
        const sc0 = $('v-' + antes);
        history.replaceState(Object.assign({}, history.state, { v: antes, y: sc0 ? sc0.scrollTop : 0, i: histI }), '');
        history.pushState({ v, y: 0, i: ++histI }, '');
      }
    } catch (e) { /* sin historial */ }
    S.vistaHecha = true;
    S.vista = v; document.body.dataset.vista = v;
    document.querySelectorAll('.vista').forEach(s => s.classList.toggle('on', s.id === 'v-' + v));
    document.querySelectorAll('.barra [data-ir], .menu [data-ir]').forEach(b => b.setAttribute('aria-current', b.dataset.ir === v));
    document.body.classList.toggle('editor', v === 'crear' && !ESCRITORIO());
    if (v !== 'crear' && !ESCRITORIO()) { quitaVideo(); if (ventana && ventana.__grada) ventana.__grada.tl.pause(); }
    if (v === 'inicio' && ESCRITORIO() && ventana && ventana.__grada) ventana.__grada.tl.pause();
    if (v === 'crear') requestAnimationFrame(() => document.documentElement.style.setProperty('--herr', $('herr').offsetHeight + 'px'));
    if (v !== 'estilos') document.querySelectorAll('.tarjeta video').forEach(x => { x.pause(); if (x.getAttribute('src')) { x.classList.remove('on'); x.removeAttribute('src'); x.load(); } });
    if (v === 'estilos') pintaEstilos();
    if (v === 'mis') pintaMis();
    if (v === 'club') pintaClub();
    if (v === 'inicio') { pintaUltimos(); pintaDisenos(); }
    if (v === 'crear') { pintaCrear(); previaPronto(); }
    pintaGratis();
    const sc = $('v-' + v); if (sc && antes !== v) sc.scrollTop = opt.y || 0;
    reparteVideos(); reparteI();
    if (v === 'inicio') tutQuizas('inicio');
    if (v === 'crear') tutQuizas('editor');
  }
  document.addEventListener('click', e => { const b = e.target.closest('[data-ir]'); if (b) { e.preventDefault(); ir(b.dataset.ir); } });
  // «Volver»: a la vista anterior (la del historial); si se entró directo, al inicio
  function volver() { if (history.state && history.state.i > 0) history.back(); else ir('inicio'); }
  document.addEventListener('click', e => { if (e.target.closest('[data-volver]')) { e.preventDefault(); volver(); } });
  addEventListener('popstate', e => {
    const st = e.state; if (!st || !st.v) return;
    histI = st.i || 0;
    if (tutAbierto) tutCierra();
    if ($('hoja').classList.contains('on') && !$('hoja').dataset.fija) cierraHoja();
    if (st.v === S.vista) return;
    ir(st.v, { pop: true, y: st.y || 0 });
    // la vista ya está pintada: se vuelve a poner el scroll cuando acaba de colocarse
    requestAnimationFrame(() => { const sc = $('v-' + st.v); if (sc) sc.scrollTop = st.y || 0; });
  });

  // ---------- piezas, momento y estilo ----------
  const nomEstilo = p => p ? p.nombreEstilo : '';
  // galería «Con foto / Sin foto»: cada diseño se enseña tal cual saldría
  // con otro deporte: la miniatura de ese deporte (si la pieza cambia de fondo o de jugador). Sin miniatura propia,
  // la del deporte con el que nació. La muestra en vídeo solo si la pieza se ve igual en este deporte.
  const otroDep = p => p.natal && vDep() !== p.natal;
  // en catalán: la miniatura y el vídeo en catalán si la pieza cambia algún texto (ca_minis.json); si no cambia, vale la de español
  const enCa = () => vIdi() === 'ca';
  const abs = u => new URL(u, window.Grada.base).href;
  const miniDe = p => {
    const g = GD();
    // cf = con foto (jugador del deporte o foto de muestra en el hueco) · sf = sin foto; si falta una, la otra
    if (g && otroDep(p)) {
      const ks = S.conFoto ? ['cf', 'sf'] : ['sf', 'cf'];
      const ca = enCa() && g.cambiaCa(p.id, vDep()) ? (g.miniCa(p.id, vDep(), ks[0]) || g.miniCa(p.id, vDep(), ks[1])) : null;
      const m = ca || g.mini(p.id, vDep(), ks[0]) || g.mini(p.id, vDep(), ks[1]);
      if (m) return abs(m);   // si aún no está en catalán, la del deporte en español
    }
    if (g && enCa() && g.cambiaCa(p.id)) {
      // la misma variante que en español: o = la original · sf = sin foto · cf = con la foto de muestra añadida
      const k = S.conFoto ? (p.fotoAnadida ? 'cf' : 'o') : (p.miniSin && p.miniSin !== p.mini ? 'sf' : 'o');
      const m = g.miniCa(p.id, null, k); if (m) return abs(m);
    }
    return (S.conFoto ? p.miniCon : p.miniSin) || p.mini;
  };
  const videoDe = p => {
    const v = S.conFoto ? p.videoCon : p.videoSin;
    if (!v || otroDep(p)) return null;
    if (!enCa()) return v;
    const g = GD(); if (!g) return null;
    if (!g.cambiaCa(p.id)) return v;   // no cambia ningún texto: el vídeo en español sirve
    const c = g.videoCa(p.id); return c ? abs(c) : null;
  };
  // Muestra en movimiento para escaparates (carruseles del inicio, galería): la del modo actual y, si no hay,
  // el vídeo de ejemplo de la plantilla. En otro deporte solo si la plantilla no lleva jugador ni cambia de
  // fondo para ese deporte (si no, saldrían futbolistas al club de hockey). En catalán, solo si no cambia texto o hay versión catalana.
  const videoMuestra = p => {
    const v = videoDe(p); if (v) return v;
    const g = GD();
    if (otroDep(p) && (p.admiteFoto || p.fotoAnadida || !g || g.mini(p.id, vDep(), 'cf') || g.mini(p.id, vDep(), 'sf'))) return null;
    const u = p.videoCon || p.videoSin || p.video; if (!u) return null;
    if (!enCa() || !g || !g.cambiaCa(p.id)) return u;
    const c = g.videoCa(p.id); return c ? abs(c) : null;
  };
  // el ejemplo enseña algo distinto de lo que saldrá (con foto / sin foto): se avisa en la tarjeta de la galería
  const avisoEjemplo = p => { if (videoDe(p)) return ''; const u = videoMuestra(p); if (!u) return ''; const conJug = u === p.videoCon || (u === p.video && p.admiteFoto); return conJug === S.conFoto ? '' : (conJug ? 'Ejemplo con foto' : 'Ejemplo sin foto'); };
  // alineaciones: solo las que tienen sitio para los titulares de este deporte (11, 5, 5, 7, 6) y no les sobran muchas filas
  function valeAlineacion(p) {
    if (!p.filas) return true;
    const n = GD() ? GD().n(vDep()) : 11;
    return p.filas >= n && p.filas <= n + 2;
  }
  function pintaInterruptores() {
    document.querySelectorAll('[data-confoto]').forEach(c => { c.innerHTML = `<button type="button" data-cf="1" aria-pressed="${S.conFoto}">${ico('persona')}Con foto</button><button type="button" data-cf="0" aria-pressed="${!S.conFoto}">${ico('nada')}Sin foto</button>`; });
  }
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-cf]'); if (!b) return;
    const v = b.dataset.cf === '1'; if (v === S.conFoto) return;
    S.conFoto = v; Almacen.ponConFoto(v); pintaInterruptores(); pintaDisenos(true);
    if (S.pieza) pintaRecos(); if (S.vista === 'estilos') pintaEstilos();
    toast(v ? 'Diseños con foto de jugador' : 'Diseños sin foto: así salen tal cual');
  });
  // al elegir un diseño desde la galería, el editor arranca en el modo del interruptor (en Fotos se puede cambiar)
  function modoDeGaleria() { if (!S.conFoto) S.foto.tipo = 'ninguna'; else if (S.foto.tipo === 'ninguna') S.foto.tipo = 'jugador'; }
  const estiloNom = id => { const p = S.piezas.find(x => x.estilo === id); return p ? p.nombreEstilo : id; };
  function piezaDe(estilo, momento, formato) {
    const l = S.piezas.filter(p => p.estilo === estilo);
    return l.find(p => p.momento === momento && p.formato === formato) || l.find(p => p.momento === momento) || null;
  }
  // estilos recomendados para un momento: favoritos, el último usado, los que cambian bien de color, el resto
  function recomendados(m, f, n = 4) {
    const fav = Almacen.favoritos(), ult = S.estiloElegido[m];
    const con = S.estilos.filter(e => S.piezas.some(p => p.estilo === e && p.momento === m && p.formato === f && valeAlineacion(p)));
    const nota = e => {
      const p = piezaDe(e, m, f); let s = 0;
      if (e === ult) s -= 1000; if (fav.includes(e)) s -= 500 - fav.indexOf(e);
      const k = NombresEstilo.PREFERIDOS.indexOf(e); s += k >= 0 ? k : 100 + S.estilos.indexOf(e);
      if (p && p.colorFijo) s += 300;
      return s;
    };
    return con.sort((a, b) => nota(a) - nota(b)).slice(0, n);
  }
  // momento sugerido según el día y la hora
  function momentoDelDia(d = new Date()) {
    const dia = d.getDay(), h = d.getHours();
    if (dia === 5) return 'dia';
    if (dia === 6) return h < 14 ? 'dia' : 'final';
    if (dia === 0) return h < 13 ? 'dia' : 'final';
    if (dia === 1) return 'mvp';
    return 'dia';
  }
  async function ponMomento(m, opt = {}) {
    S.momento = m;
    const est = opt.estilo || S.estiloElegido[m] || recomendados(m, S.formato, 1)[0];
    let p = piezaDe(est, m, S.formato) || S.piezas.find(x => x.momento === m && x.formato === S.formato) || S.piezas.find(x => x.momento === m);
    await ponPieza(p);
  }
  // un estilo elegido a propósito (plantilla del inicio, galería, recomendados): cuenta como paso 2
  async function eligeAPosta(p) { modoDeGaleria(); await ponPieza(p); S.hecho.estilo = true; pintaPasos(); }
  async function ponPieza(p) {
    if (!p) return;
    const cambiaEstilo = !S.pieza || S.pieza.estilo !== p.estilo;
    if (S.momento !== p.momento) S.hecho = { partido: false, estilo: false };
    S.pieza = p; S.momento = p.momento; S.formato = p.formato; S.estiloElegido[p.momento] = p.estilo;
    if (cambiaEstilo) S.raw = {};
    // lo quitado de la pieza es de esa pieza: al cambiar de plantilla (o de formato) se empieza limpio
    if (S.datos.ocultosDe && S.datos.ocultosDe !== p.id) { delete S.datos.ocultos; delete S.datos.ocultosDe; }
    marcaQ = null; pintaQuitar();
    try { S.cs = await Motor.campos(p); } catch (e) { S.cs = []; toast('No se pudieron leer los datos de este estilo'); }
    if (S.pieza !== p) return;
    aplicaClub(); S.resultado = null; guardaUltimo();
    $('edMom').textContent = nomM(p.momento) || tt_('Tu vídeo'); $('edEst').textContent = tt_('Estilo') + ' «' + tt_(p.nombreEstilo) + '»' + (p.formato === 'post' ? ' · Post' : ' · ' + tt_('Historia'));
    $('segF').querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b.dataset.f === p.formato));
    if (S.vista === 'crear' || ESCRITORIO()) pintaCrear();
    pintaAcciones(); pintaDisenos();
    previaPronto();
  }
  function cambiaFormato(f) {
    const p = piezaDe(S.pieza.estilo, S.momento, f);
    if (p && p.formato === f) ponPieza(p);
    else { const q = S.piezas.find(x => x.momento === S.momento && x.formato === f); if (q) { toast(`«${nomEstilo(S.pieza)}» no tiene ese formato: uso «${nomEstilo(q)}»`); ponPieza(q); } }
  }
  $('segF').onclick = e => { const b = e.target.closest('button'); if (b) cambiaFormato(b.dataset.f); };

  // ---------- ficha (datos) ----------
  const SEM = {
    club: 'Tu club', rival: 'Rival', gf: 'Goles de tu club', gc: 'Goles del rival', goles: 'Goleadores', goleador: 'Quién marca', minuto: 'Minuto',
    mvp: 'MVP', entra: 'Entra', sale: 'Sale', fecha: 'Fecha', hora: 'Hora', campo: 'Campo', comp: 'Competición', jornada: 'Jornada', once: 'Alineación',
    mister: 'Entrenador', categoria: 'Equipo', golDorsal: 'Dorsal', mvpDorsal: 'Dorsal del MVP', entraD: 'Dorsal del que entra', saleD: 'Dorsal del que sale',
    siglas: 'Siglas', redes: 'Redes', campo_corto: 'Campo (corto)', patrocinador: 'Patrocinador',
    partidos: 'Partidos', patroLogo: 'Logo del patrocinador', patroTipo: 'Nuevo o renovado', temporada: 'Temporada', citacion: 'Citación',
  };
  const NECESARIOS = { final: ['rival', 'gf', 'gc'], descanso: ['rival', 'gf', 'gc'], stats: ['rival'], gol: ['goleador'], dia: ['rival', 'fecha', 'hora'], mvp: ['mvp'], cambio: ['entra', 'sale'], once: ['once'], semana: ['partidos'], club: ['patrocinador'] };
  // filas que se ven siempre (si el estilo las usa); el resto, en «Más opciones»
  const PRINCIPALES = ['partidos', 'goles', 'goleador', 'minuto', 'mvp', 'entra', 'sale', 'fecha', 'hora', 'once', 'citacion', 'patroLogo', 'patroTipo'];
  const BLANCO = '';
  const PREF = /^(cf|cd|ud|sd|ad|ce|ue|fc|rcd|sad|cp|ca|ac|cfi|efb|ef|club|c\.f\.|c\.d\.|u\.d\.|bm|cb|fs)$/i;
  const corto = n => { if (!n) return n; const ws = String(n).trim().split(/\s+/); const r = ws.filter(w => !PREF.test(w)); return (r.length ? r : ws).join(' '); };
  const vacio = v => v == null || String(v).trim() === '' || (Array.isArray(v) && !v.length);
  const usa = k => S.cs.some(c => c.s && c.s.k === k);
  const tieneFoto = () => S.cs.some(c => c.tipo === 'foto');
  const CLAVES_CLUB = ['siglas', 'redes', 'campo', 'mister'];
  // si el club aún no tiene escudo, uno provisional con la inicial (para que no queden huecos en blanco en el vídeo)
  const MONO = new Map();
  function monograma(nombre, c1, c3) {
    const k = nombre + c1 + c3; if (MONO.has(k)) return MONO.get(k);
    const cv = document.createElement('canvas'); cv.width = cv.height = 256; const g = cv.getContext('2d');
    g.fillStyle = c1 || '#12a150'; g.beginPath(); g.moveTo(128, 8); g.lineTo(236, 44); g.lineTo(236, 130); g.quadraticCurveTo(232, 210, 128, 250); g.quadraticCurveTo(24, 210, 20, 130); g.lineTo(20, 44); g.closePath(); g.fill();
    // la inicial va calada (transparente): así se sigue leyendo aunque el vídeo pinte el escudo de un solo color
    g.globalCompositeOperation = 'destination-out'; g.font = '400 140px Anton, Impact, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText((Entiende.nucleo(nombre) || nombre || '?').charAt(0).toUpperCase(), 128, 136);
    g.globalCompositeOperation = 'source-over';
    const u = cv.toDataURL('image/png'); MONO.set(k, u); return u;
  }
  function aplicaClub() {
    const c = S.club; if (!c) return;
    if (c.nombre) { S.datos.club = c.nombre; S.datos.corto = c.corto || corto(c.nombre); }
    if (c.escudo) S.datos.escudo = c.escudo; else if (c.nombre) S.datos.escudo = monograma(c.nombre, c.c1, c.c3);
    S.datos.escudoColor = c.escudo && c.escudoColor ? c.escudoColor : null;
    if (!S.datos.colorPropio) { if (c.c1) S.datos.c1 = c.c1; if (c.c2) S.datos.c2 = c.c2; if (c.c3) S.datos.c3 = c.c3; }
    for (const k of CLAVES_CLUB) if (c[k] && vacio(S.datos[k]) && !(k === 'campo' && S.datos.lado === 'fuera')) S.datos[k] = c[k];
    if (vacio(S.datos.categoria) && S.equipo) S.datos.categoria = S.equipo;
    const pat = c.patrocinadores || (c.patrocinador ? [c.patrocinador] : []);
    if (vacio(S.datos.patrocinador) && pat.length) S.datos.patrocinador = pat[0];
  }
  function fichaDesde(r) {
    const d = {};
    let us = r.nosotros;
    if (!us && r.local && r.visitante) us = 'local';
    if (us) {
      const otro = us === 'local' ? 'visitante' : 'local';
      if (r[otro]) d.rival = r[otro];
      const gus = us === 'local' ? r.gl : r.gv, gel = us === 'local' ? r.gv : r.gl;
      if (gus != null) d.gf = gus; if (gel != null) d.gc = gel;
      if (!r.casaSupuesta) d.lado = us === 'local' ? 'casa' : 'fuera';
      if (!S.club && r[us]) d.club = r[us];
    }
    if (r.goleadores.length) {
      const l = [];
      r.goleadores.forEach(g => {
        const eq = g.eq === 'rival' ? 'rival' : undefined;
        g.minutos.forEach(m => l.push({ min: m, nombre: g.nombre, eq }));
        const resto = g.goles - g.minutos.length;
        if (resto > 0) l.push({ min: null, nombre: g.nombre + (resto > 1 ? ' (' + resto + ')' : ''), eq });
      });
      l.sort((a, b) => (a.min == null ? 999 : a.min) - (b.min == null ? 999 : b.min));
      d.goles = l; d.goleador = (r.goleadores.find(g => g.eq !== 'rival') || r.goleadores[0]).nombre;
    } else if (d.gf != null) d.goles = [];
    if (r.minuto != null) d.minuto = r.minuto;
    for (const [k, v] of [['mvp', 'mvp'], ['fecha', 'fecha'], ['hora', 'hora'], ['campo', 'campo'], ['competicion', 'comp'], ['jornada', 'jornada']]) if (r[k] != null) d[v] = r[k];
    if (r.once.length) d.once = r.once.map(x => ({ dorsal: x.dorsal, nombre: x.nombre }));
    if (r.cambio) { if (r.cambio.entra) d.entra = r.cambio.entra; if (r.cambio.sale) d.sale = r.cambio.sale; }
    return d;
  }
  function faltan() {
    const l = [];
    if ((usa('club') || usa('corto')) && vacio(S.datos.club)) l.push('club');
    for (const k of NECESARIOS[S.momento] || []) if (usa(k) && vacio(S.datos[k])) l.push(k);
    return l;
  }
  function minTxt(v, c) {
    if (vacio(v)) return undefined;
    if (c.tipo === 'numero') return +v;
    const ej = String(c.ej || '');
    if (vDep() === 'voley') return /^minuto/i.test(ej) ? 'Set ' + v : String(v);   // en vóley no hay minutos: el número es el set
    if ((c.s && c.s.corto) || /'/.test(ej)) return v + "'";
    if (/^minuto/i.test(ej)) return 'Minuto ' + v;
    return String(v);
  }
  // goles en la plantilla: primero los de tu club y después los del rival, con su nombre corto entre paréntesis
  function golesOrden(d) {
    if (!Array.isArray(d.goles)) return undefined;
    const ord = (a, b) => (a.min ?? 999) - (b.min ?? 999);
    const r = d.rival ? corto(d.rival) : 'Rival';
    return [...d.goles.filter(g => g.eq !== 'rival').sort(ord), ...d.goles.filter(g => g.eq === 'rival').sort(ord).map(g => ({ ...g, nombre: g.nombre ? g.nombre + ' (' + r + ')' : g.nombre }))];
  }
  // máximos anotadores: un jugador por fila con cuántos ha metido (de más a menos; los del rival, con su nombre)
  function golesCuenta(d, filas) {
    if (!Array.isArray(d.goles)) return undefined;
    const r = d.rival ? corto(d.rival) : 'Rival', m = new Map();
    for (const g of d.goles) {
      if (!g.nombre) continue;
      const k = String(g.nombre).replace(/\s*\((\d+)\)$/, ''), n = +((/\((\d+)\)$/.exec(g.nombre) || [])[1] || 1);
      const key = (g.eq === 'rival' ? 'R|' : 'N|') + k;
      const x = m.get(key) || { nombre: g.eq === 'rival' ? k + ' (' + r + ')' : k, n: 0, eq: g.eq };
      x.n += n; m.set(key, x);
    }
    const l = [...m.values()].sort((a, b) => b.n - a.n || (a.eq === 'rival') - (b.eq === 'rival'));
    // dos tarjetas (una por equipo, local | visitante): el máximo goleador de cada uno
    if (filas === 2) {
      const nos = l.find(x => x.eq !== 'rival'), ellos = l.find(x => x.eq === 'rival');
      const sinEq = x => x && { ...x, nombre: String(x.nombre).replace(/\s*\([^)]*\)$/, '') };   // la columna ya dice de qué equipo es
      return d.lado === 'fuera' ? [sinEq(ellos), sinEq(nos)] : [sinEq(nos), sinEq(ellos)];
    }
    return l;
  }
  function valorMotor(c) {
    const s = c.s, d = S.datos;
    if (!s) return S.raw[c.id];
    if (s.k === 'corto') return d.corto || (d.club && corto(d.club));
    if (s.k === 'rival') return s.corto ? (d.rival && corto(d.rival)) : d.rival;
    if (s.k === 'minuto') return minTxt(d.minuto, c);
    // partidos del fin de semana (hasta 12 filas): lo que no hay va vacío (la pieza esconde la fila)
    if (s.k === 'partidos') {
      const x = (d.partidos || [])[s.i]; if (!x) return BLANCO;
      const v = x[s.p];
      if (s.p === 'escudo' && vacio(v)) return x.rival ? (Almacen.escudoRival(x.rival) || monograma(x.rival, '#5b5a62', '#ffffff')) : BLANCO;   // sin escudo: uno con la inicial (25/12/2026)
      if (vacio(v)) return BLANCO;
      return c.tipo === 'numero' ? +v : v;
    }
    if (s.k === 'patroLogo') return d.patroLogo || BLANCO;
    if (s.k === 'goles' || s.k === 'once') {
      const l = s.k === 'goles' ? (s.lista === 'cuenta' ? golesCuenta(d, s.filas) : golesOrden(d)) : d[s.k]; if (!Array.isArray(l)) return undefined;
      const x = l[s.i]; if (!x) return BLANCO;
      if (s.p === 'cuenta') return c.tipo === 'numero' ? +x.n : String(x.n);
      const v = x[s.p]; if (vacio(v)) return BLANCO;
      if (s.p === 'min') return c.tipo === 'numero' ? +v : v + "'";
      return c.tipo === 'numero' ? +v : v;
    }
    const v = d[s.k];
    if (vacio(v)) return undefined;
    return c.tipo === 'numero' ? +v : v;
  }
  function datosMotor() {
    const out = {};
    for (const c of S.cs) { if (c.tipo === 'foto') continue; const v = valorMotor(c); if (v != null && (v !== '' || (c.s && (c.s.k === 'goles' || c.s.k === 'once' || c.s.k === 'partidos' || c.s.k === 'patroLogo')))) out[c.id] = v; }
    out.enCasa = S.datos.lado !== 'fuera';
    out.deporte = vDep(); out.idioma = vIdi();
    // elementos que el usuario ha quitado de esta pieza (el motor los esconde también en el vídeo)
    if (ocultosQ().length) out.ocultos = ocultosQ().slice();
    // rival sin escudo: uno provisional con su inicial (así no queda un cuadro en blanco)
    for (const c of S.cs) if (c.s && c.s.k === 'escudoRival' && !S.datos.escudoRival && S.datos.rival) out[c.id] = monograma(S.datos.rival, '#5b5a62', '#ffffff');
    if (tieneFoto()) {
      const f = S.foto;
      if (f.tipo === 'ninguna' || !f.src) out.fotoModo = 'ninguna';
      else { out.foto = f.src; out.fotoModo = f.modo; out.fotoTipo = f.tipo; if (f.modo === 'recorte' && f.recorte) out.fotoRecorte = f.recorte; }
      if (S.datos.escudo) out.escudo = out.escudo || S.datos.escudo;
      // versión en color del escudo del club, para el escudo grande de «Sin foto» (solo si el escudo es el del club)
      if (S.datos.escudoColor && S.club && out.escudo === S.club.escudo) out.escudoColor = S.datos.escudoColor;
    }
    return out;
  }
  let tg;
  function guardaUltimo() {
    clearTimeout(tg);
    tg = setTimeout(() => {
      if (!S.pieza) return;
      const d = Object.assign({}, S.datos);
      if (S.club && (d.escudo === S.club.escudo || !S.club.escudo)) delete d.escudo;
      delete d.escudoColor;
      const u = { pieza: S.pieza.id, datos: d, raw: S.raw, estilos: S.estiloElegido, equipo: S.equipo, foto: { tipo: S.foto.tipo, modo: S.foto.modo } };
      if (!Almacen.guardaUltimo(u)) { delete d.escudoRival; Almacen.guardaUltimo(u); }
    }, 400);
  }
  const cambiado = () => { S.resultado = null; guardaUltimo(); pintaCrear(); previaPronto(); };

  // =================================================================
  // INICIO (móvil)
  // =================================================================
  function htmlEscudo(c, tam) {
    const st = `--c1:${esc((c && c.c1) || '#12a150')};width:${tam}px;height:${tam}px;${c && c.escudo ? `background-image:url('${c.escudo}')` : ''}`;
    return `<i class="esc ${c && (c.escudo || c.nombre) ? '' : 'vacio'}" style="${st}">${c && c.escudo ? '' : c && c.nombre ? esc(Entiende.nucleo(c.nombre).charAt(0).toUpperCase()) : ico('escudo')}</i>`;
  }
  function pintaBarClub() {
    const c = S.club || {};
    const eqs = c.equipos || [];
    if ($('barClub')) $('barClub').innerHTML = `${htmlEscudo(c, 44)}<button type="button" class="nom" id="bcNom">${c.nombre ? `<span>${esc(c.nombre)}${S.equipo ? `<small>${esc(S.equipo)}</small>` : ''}</span>${eqs.length ? ico('abajo') : ''}` : '<span>Pon tu club</span>'}</button>
      <div class="puntos" aria-label="Colores del club"><i style="background:${esc(c.c1 || '#12a150')}"></i><i style="background:${esc(c.c3 || '#ffffff')}"></i><i style="background:${esc(c.c2 || '#003016')}"></i></div>
      <button type="button" class="lapiz" data-ir="club" aria-label="Editar mi club">${ico('edit')}</button>`;
    if ($('bcNom')) $('bcNom').onclick = () => (c.nombre ? eligeEquipo() : ir('club'));
    pintaGrandes();
    $('chipNom').textContent = c.nombre ? c.nombre + (S.equipo ? ' · ' + S.equipo : '') : 'Tu club';
    const ce = $('chipEsc'); ce.style.setProperty('--c1', c.c1 || '#12a150'); ce.style.backgroundImage = c.escudo ? `url('${c.escudo}')` : ''; ce.textContent = c.escudo ? '' : (c.nombre ? Entiende.nucleo(c.nombre).charAt(0).toUpperCase() : '+');
  }
  $('chipClub').onclick = () => (S.club && S.club.nombre ? eligeEquipo() : ir('club'));
  // ---------- idioma con banderas (cabecera) ----------
  const pintaIdi = () => { const k = window.Textos ? Textos.idioma() : 'es'; $('idiBand').className = 'band ' + k; $('idiCod').textContent = k.toUpperCase(); $('idiM').querySelectorAll('[data-idim]').forEach(b => b.setAttribute('aria-checked', b.dataset.idim === k)); };
  const idiAbre = (on) => { $('idiM').classList.toggle('on', on); $('idiB').setAttribute('aria-expanded', on); };
  $('idiB').onclick = (e) => { e.stopPropagation(); idiAbre(!$('idiM').classList.contains('on')); };
  $('idiM').onclick = (e) => {
    const b = e.target.closest('[data-idim]'); if (!b) return; const k = b.dataset.idim; idiAbre(false);
    if (window.Textos) Textos.pon(k);
    if (S.club && S.club.nombre) { S.club.idioma = k; Almacen.guardaClub(S.club); if (S.datos.idioma === k) delete S.datos.idioma; }
    const ci = document.getElementById('cIdi'); if (ci) ci.querySelectorAll('[data-idi]').forEach(x => x.setAttribute('aria-pressed', x.dataset.idi === k));
    pintaIdi();
    // lo que se pintó ya traducido (títulos, listas) se vuelve a pintar en el idioma nuevo
    try { const sc = $('v-' + S.vista), y = sc ? sc.scrollTop : 0; if (S.vista) ir(S.vista); if (sc) sc.scrollTop = y; const p = S.pieza; if (p) { $('edMom').textContent = nomM(p.momento) || tt_('Tu vídeo'); $('edEst').textContent = tt_('Estilo') + ' «' + tt_(p.nombreEstilo) + '»' + (p.formato === 'post' ? ' · Post' : ' · ' + tt_('Historia')); } pintaAcciones(); pintaDisenos(); } catch (er) { /* vista sin crear */ }
  };
  document.addEventListener('click', (e) => { if (!e.target.closest('.idi')) idiAbre(false); const v = e.target.closest('[data-idiv]'); if (v) { const k = v.dataset.idiv; if (k === idiClub()) delete S.datos.idioma; else S.datos.idioma = k; v.parentElement.querySelectorAll('[data-idiv]').forEach(x => x.setAttribute('aria-pressed', x === v)); cambiado(); pintaAcciones(); pintaDisenos(); } });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') idiAbre(false); });
  pintaIdi();
  function eligeEquipo() {
    const eqs = (S.club && S.club.equipos) || [];
    const h = abreHoja(`<h2 id="hojaTit">¿Para qué equipo?</h2><p class="sub">Sale en los vídeos que lo usen (categoría). Los equipos se añaden en «Mi club».</p>
      <div class="pila">${['', ...eqs].map(e => `<button type="button" class="btn grande ${e === (S.equipo || '') ? 'pri' : ''}" data-eq="${esc(e)}">${e ? esc(e) : 'Sin equipo concreto'}</button>`).join('')}
      <button type="button" class="btn grande" data-ir="club">${ico('edit')}Editar mi club</button></div>`);
    h.onclick = e => { const b = e.target.closest('[data-eq]'); if (!b) { if (e.target.closest('[data-ir]')) cierraHoja(); return; } S.equipo = b.dataset.eq || null; S.datos.categoria = S.equipo || null; pintaBarClub(); cierraHoja(); cambiado(); };
  }
  // =================================================================
  // INICIO como Canva (15/12/2026, Adri: «abro la web y no sé por dónde empezar»)
  // 4 tarjetas grandes · una tarjeta por momento · un carrusel animado por momento
  // =================================================================
  const ORDEN_M = ['dia', 'once', 'gol', 'final', 'mvp', 'semana', 'descanso', 'cambio', 'stats', 'clasif', 'club'];
  const COL_M = { dia: ['#3b6df0', '#1b2f7a'], once: ['#14a37f', '#0a4a3a'], gol: ['#ff5a36', '#9c1f0c'], final: ['#8a4dff', '#3a1580'], mvp: ['#e7a50f', '#7a4b00'], descanso: ['#1a9fc4', '#0b4357'], cambio: ['#e2437a', '#6e1236'], stats: ['#5b6378', '#262a36'], clasif: ['#2f9e44', '#123f1c'], semana: ['#0f8fa8', '#08404d'], club: ['#c9862b', '#5c3a0c'] };
  const ICO_M = () => { const icD = { futbol: 'balon', sala: 'sala', basket: 'basket', balonmano: 'balonmano', voley: 'voley', hockey: 'hockey' }[vDep()] || 'balon'; return { dia: 'cal', once: 'gente', gol: icD, final: null, mvp: 'copa', descanso: 'reloj', cambio: 'cambio', stats: 'lista', clasif: 'lista', semana: 'cal', club: 'estrella' }; };
  // Grupos del inicio (25/12/2026, Adri aprueba la maqueta): Antes · Durante · Después · Del club, sobre la fila de momentos de siempre.
  // «Fin de semana» (agenda y resultados del finde) sale en Antes y en Después.
  const GRUPOS = [['antes', 'Antes', ['semana', 'dia', 'once']], ['durante', 'Durante', ['gol', 'descanso', 'cambio']], ['despues', 'Después', ['final', 'semana', 'mvp', 'stats', 'clasif']], ['club', 'Del club', ['club']]];
  const NUEVOS_M = new Set(Date.now() < Date.UTC(2027, 2, 1) ? ['semana', 'club'] : []);
  const hayM = m => S.piezas.some(p => p.momento === m);
  // lo que toca hoy en el inicio: viernes y sábado por la mañana, la agenda; domingo tarde y lunes, los resultados del finde
  function hoyInicio(d = new Date()) {
    const dia = d.getDay(), h = d.getHours();
    if (hayM('semana') && (dia === 5 || (dia === 6 && h < 12) || dia === 1)) return ['semana', dia === 1 ? 'despues' : 'antes'];
    const m = momentoDelDia(d);
    return [m, GRUPOS.find(g => g[2].includes(m))[0]];
  }
  const gruposVivos = () => GRUPOS.filter(g => g[2].some(hayM));
  const grupoAct = () => { const v = gruposVivos(); if (!v.some(g => g[0] === S.grupo)) S.grupo = (v.find(g => g[0] === hoyInicio()[1]) || v[0] || [''])[0]; return S.grupo; };
  const momentosInicio = () => { const g = GRUPOS.find(x => x[0] === grupoAct()); const [hoy, gh] = hoyInicio(); const l = g ? g[2].filter(hayM) : ORDEN_M.filter(hayM); return gh === S.grupo ? l.sort((a, b) => (a === hoy ? -1 : 0) - (b === hoy ? -1 : 0)) : l; };
  const NORM = t => String(t).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  const KW_M = { dia: 'previa partido hoy jugamos matchday dia de partido previa partit avui juguem', once: 'alineacion once titulares convocatoria convocados citados lista alineacio convocats', gol: 'gol golazo canasta punto marcador cistella punt', final: 'resultado final marcador victoria derrota empate ganado perdido resultat empat', mvp: 'mvp mejor jugador del partido millor jugador', descanso: 'descanso medio tiempo media parte descans mitja part', cambio: 'cambio sustitucion entra sale canvi substitucio', stats: 'estadisticas datos tiros posesion estadistiques', clasif: 'clasificacion tabla liga puntos classificacio taula', semana: 'fin de semana finde agenda horarios partidos resultados jornada todos los equipos categorias cap de setmana partits resultats', club: 'patrocinador patrocinadores sponsor empresa gracias patrocinadors' };
  function buscaMomentos(q) {
    const w = NORM(q).split(/\s+/).filter(Boolean); if (!w.length) return [];
    return ORDEN_M.filter(hayM).filter(m => { const t = NORM(nomM(m) + ' ' + (NOM_M[m] || '') + ' ' + (KW_M[m] || '')); return w.every(x => { const r = x.length > 4 ? x.replace(/(es|s)$/, '') : x; return t.split(/\s+/).some(y => y.startsWith(x) || y.startsWith(r)); }); });
  }
  const plantillasDe = m => S.estilos.map(e => S.piezas.find(p => p.estilo === e && p.momento === m && p.formato === 'story')).filter(p => p && valeAlineacion(p));
  // miniatura de adorno para las tarjetas grandes: sin foto (sin caras que se corten)
  const adorno = (m, i) => { const l = recomendados(m, 'story', 8).map(e => piezaDe(e, m, 'story')).filter(Boolean); const p = l[i % Math.max(1, l.length)]; return p ? (p.miniSin || p.mini) : ''; };
  function pintaGrandes() {
    const g = $('grandes'); if (!g || !S.piezas.length) return;
    const c = S.club || {};
    const img = (u, i) => u ? `<img src="${esc(u)}" alt="" loading="lazy">` : '';
    const mis = S.ultPoster ? img(S.ultPoster) : img(adorno('final', 1));
    g.innerHTML = `<button type="button" class="gr g-crear" data-ir="crear"><span class="g-t"><b>Crear vídeo</b><small>Pon los datos y sale solo</small></span><span class="g-img">${img(adorno('gol', 0))}</span><span class="g-mas">${ico('mas')}</span></button>
      <button type="button" class="gr g-mis" data-ir="mis"><span class="g-t"><b>Mis vídeos</b><small>Los que ya has hecho</small></span><span class="g-img">${mis}</span></button>
      <button type="button" class="gr g-est" data-ir="estilos"><span class="g-t"><b>Estilos</b><small>Todos los diseños</small></span><span class="g-img">${img(adorno('final', 0))}${img(adorno('mvp', 0))}${img(adorno('dia', 2))}</span></button>
      <button type="button" class="gr g-club" data-ir="club"><span class="g-t"><b>Kit del club</b><small>Escudo y colores, una sola vez</small></span><span class="g-img">${htmlEscudo(c.nombre || c.escudo ? c : null, 64)}<span class="cols"><i style="background:${esc(c.c1 || '#12a150')}"></i><i style="background:${esc(c.c3 || '#ffffff')}"></i><i style="background:${esc(c.c2 || '#003016')}"></i></span></span></button>`;
  }
  function pintaAcciones() {
    if (!S.piezas.length) return;
    const [hoy, gh] = hoyInicio(), g = grupoAct(), ic = ICO_M();
    $('grupos').innerHTML = gruposVivos().map(x => `<button type="button" class="chip" data-g="${x[0]}" aria-pressed="${x[0] === g}">${esc(tt_(x[1]))}</button>`).join('');
    $('acciones').innerHTML = momentosInicio().map(m => `<button type="button" class="mom" data-m="${m}" style="--a:${COL_M[m][0]};--b:${COL_M[m][1]}"><span class="ic">${ic[m] ? ico(ic[m]) : '<span class="marc">2-1</span>'}</span>${m === hoy && g === gh ? `<span class="hoy">${esc(tt_('Hoy'))}</span>` : NUEVOS_M.has(m) ? `<span class="hoy nuevo">${esc(tt_('Nuevo'))}</span>` : ''}<b>${esc(nomM(m))}</b></button>`).join('');
    $('acciones').scrollLeft = 0;
    flechas();
  }
  // un momento → la galería de Estilos solo con ese momento
  const verMomento = m => { S.filtro = m; if (S.formato !== 'story' && !S.piezas.some(p => p.momento === m && p.formato === S.formato)) cambiaFormato('story'); ir('estilos'); };
  $('acciones').onclick = e => { const b = e.target.closest('[data-m]'); if (b) verMomento(b.dataset.m); };
  $('grupos').onclick = e => { const b = e.target.closest('[data-g]'); if (!b || b.dataset.g === S.grupo) return; S.grupo = b.dataset.g; pintaAcciones(); pintaDisenos(); };
  // lupa del inicio: escribe «agenda», «patrocinador», «resultados»… y sale el tipo directo
  function pintaBusca() {
    const q = $('buscaTxt').value.trim(), r = $('buscaRes'), ic = ICO_M();
    $('grupos').classList.toggle('oculto', !!q); $('acciones').closest('.car-w').classList.toggle('oculto', !!q); r.classList.toggle('oculto', !q);
    if (!q) { r.innerHTML = ''; return; }
    const l = buscaMomentos(q);
    r.innerHTML = l.length ? l.map(m => { const gs = GRUPOS.filter(x => x[2].includes(m)).map(x => tt_({ antes: 'Antes del partido', durante: 'Durante el partido', despues: 'Después del partido', club: 'Del club' }[x[0]])).join(' · '); return `<button type="button" class="bres" data-m="${m}"><span class="sw" style="--a:${COL_M[m][0]};--b:${COL_M[m][1]}">${ic[m] ? ico(ic[m]) : '<span class="marc">2-1</span>'}</span><span class="bt"><b>${esc(nomM(m))}</b><small>${esc(gs)}</small></span>${ico('der')}</button>`; }).join('')
      : `<p class="bnada">${esc(tt_('No encontramos nada con esa palabra. Prueba con resultados, agenda o gol.'))}</p>`;
  }
  const abreBusca = (si) => { $('buscaIni').classList.toggle('oculto', !si); $('lupaB').setAttribute('aria-expanded', si); if (si) $('buscaTxt').focus(); else { $('buscaTxt').value = ''; pintaBusca(); } };
  $('lupaB').onclick = () => abreBusca($('buscaIni').classList.contains('oculto'));
  $('buscaX').onclick = () => { abreBusca(false); $('lupaB').focus(); };
  $('buscaTxt').oninput = pintaBusca;
  $('buscaTxt').onkeydown = e => { if (e.key === 'Escape') { abreBusca(false); $('lupaB').focus(); } if (e.key === 'Enter') { const b = $('buscaRes').querySelector('[data-m]'); if (b) { abreBusca(false); verMomento(b.dataset.m); } } };
  $('buscaRes').onclick = e => { const b = e.target.closest('[data-m]'); if (b) { abreBusca(false); verMomento(b.dataset.m); } };
  let claveIni = '';
  function pintaDisenos(forzar) {
    if (!S.piezas.length) return;
    const clave = [vDep(), vIdi(), S.conFoto, window.Textos ? Textos.idioma() : 'es', grupoAct()].join('|');
    if (!forzar && clave === claveIni && $('disenos').children.length) return;   // no repintar (y no perder el carrusel) si nada cambia
    claveIni = clave;
    const quieto = matchMedia('(prefers-reduced-motion:reduce)').matches;
    $('disenos').innerHTML = momentosInicio().map(m => {
      const todas = plantillasDe(m), recos = recomendados(m, 'story', 12);
      const l = recos.map(e => todas.find(p => p.estilo === e)).filter(Boolean);
      return `<section class="sec"><div class="titbar"><h2>${esc(nomM(m))}</h2><button type="button" class="enlace" data-ver="${m}">Ver todos<svg class="i"><use href="#i-der"/></svg></button></div>
        <div class="car-w"><div class="car plantillas">${l.map(p => { const v = !quieto && videoMuestra(p); return `<button type="button" class="plant" data-id="${esc(p.id)}" aria-label="${esc(nomM(m))} · ${esc(p.nombreEstilo)}"><img loading="lazy" decoding="async" src="${esc(miniDe(p))}" alt="">${v ? `<video muted loop playsinline preload="none" data-src="${esc(v)}" aria-hidden="true"></video>` : ''}<span class="pie-t">${esc(p.nombreEstilo)}</span></button>`; }).join('')}
        <button type="button" class="plant todas" data-ver="${m}"><span class="c">${ico('grid')}</span><span>Ver las ${todas.length}</span></button></div>
        <button type="button" class="flecha izq" aria-label="Anteriores"><svg class="i" style="transform:scaleX(-1)"><use href="#i-der"/></svg></button><button type="button" class="flecha der" aria-label="Siguientes"><svg class="i"><use href="#i-der"/></svg></button></div></section>`;
    }).join('');
    observaI(); flechas();
  }
  $('v-inicio').addEventListener('click', async e => {
    const f = e.target.closest('.flecha');
    if (f) { const c = f.parentElement.querySelector('.car'); c.scrollBy({ left: (f.classList.contains('der') ? 1 : -1) * c.clientWidth * 0.85, behavior: 'smooth' }); return; }
    const v = e.target.closest('[data-ver]'); if (v) { verMomento(v.dataset.ver); return; }
    const b = e.target.closest('.plant[data-id]'); if (!b) return;
    const p = S.porId.get(b.dataset.id); if (!p) return;
    await eligeAPosta(p); ir('crear');
  });
  // flechas «>» como en Canva: solo si hay más a ese lado (y solo con ratón)
  function flechas() {
    document.querySelectorAll('#v-inicio .car-w').forEach(w => {
      const c = w.querySelector('.car'); if (!c) return;
      const mas = c.scrollWidth - c.clientWidth;
      w.querySelector('.flecha.izq').classList.toggle('ver', c.scrollLeft > 8);
      w.querySelector('.flecha.der').classList.toggle('ver', c.scrollLeft < mas - 8);
    });
  }
  $('v-inicio').addEventListener('scroll', e => { if (e.target.classList && e.target.classList.contains('car')) flechas(); }, true);
  addEventListener('resize', () => { if (S.vista === 'inicio') flechas(); });
  // plantillas animadas: solo las que se ven (máx. 3 en el móvil, 8 en el ordenador), silenciadas y en bucle;
  // las que salen de la pantalla se descargan del todo (en iPhone, muchos vídeos a la vez cuelgan la página)
  const visI = new Set(); let rtI;
  const ioI = new IntersectionObserver(es => { es.forEach(e => { if (e.isIntersecting) visI.add(e.target); else { visI.delete(e.target); descarga(e.target); } }); clearTimeout(rtI); rtI = setTimeout(reparteI, 200); }, { threshold: 0.6 });
  function observaI() { visI.clear(); ioI.disconnect(); document.querySelectorAll('#v-inicio video').forEach(v => ioI.observe(v)); }
  function reparteI() {
    const todos = document.querySelectorAll('#v-inicio video');
    if (S.vista !== 'inicio' || document.hidden || tutAbierto) { todos.forEach(descarga); return; }
    const toca = [...visI].filter(v => v.isConnected).slice(0, ESCRITORIO() ? 8 : 3);
    todos.forEach(v => { if (!toca.includes(v)) descarga(v); });
    toca.forEach(v => { if (!v.getAttribute('src')) { v.addEventListener('loadeddata', () => v.classList.add('on'), { once: true }); v.preload = 'auto'; v.src = v.dataset.src; } v.play().catch(() => {}); });
  }
  async function pintaUltimos() {
    const l = (await Almacen.videos()).slice(0, 1);
    S.ultPoster = l[0] && l[0].poster || null;
    pintaGrandes();
  }

  // =================================================================
  // TUTORIALES de la primera vez (se guardan en el dispositivo): uno para el inicio y otro para el editor
  // =================================================================
  const TUTS = {
    inicio: { k: 'grada_v2_tutorial', vista: 'inicio', pasos: () => [
      { sel: '#grandes [data-ir=crear]', tit: 'Empieza aquí', txt: 'Pulsa «Crear vídeo», pon los datos del partido y sale tu vídeo.' },
      { sel: '#grupos', tit: 'Elige qué quieres publicar', txt: 'Antes, durante o después del partido, o cosas del club. Cada tipo tiene sus plantillas.' },
      { sel: '#disenos .car', tit: 'Plantillas en movimiento', txt: 'Toca una y pon los datos de tu partido.' },
      { sel: '#grandes [data-ir=club]', tit: 'Tu club, una sola vez', txt: 'Pon tu escudo y tus colores: salen solos en todos los vídeos.' },
      { sel: '#tutB', tit: '¿Dudas?', txt: 'Pulsa aquí para ver esta guía otra vez.' },
    ] },
    // editor: en el ordenador todo está a la vista; en el móvil, contar el partido, momentos y datos viven en la hoja «Datos»
    editor: { k: 'grada_v2_tutorial_editor', vista: 'crear', pasos: () => ESCRITORIO() ? [
      { sel: '#entrada2', tit: 'Atajo: cuenta el partido', txt: 'No es obligatorio. Si te va mejor, escríbelo o díctalo y rellenamos los datos solos.' },
      { sel: '#qmom', tit: '¿Qué vídeo haces?', txt: 'Elige el momento: previa, gol, resultado final…' },
      { sel: '#datosPanel', tit: 'Datos detectados', txt: 'Lo que hemos entendido. Toca un dato para cambiarlo.' },
      { sel: '#fotoPanel', tit: 'Foto', txt: 'Elige foto de jugador, de equipo o sin foto.' },
      { sel: '#marco', tit: 'Vista previa', txt: 'Así quedará. Pulsa una pieza del diseño para quitarla.' },
      { sel: '#pp .pp-acc', tit: 'Descargar y compartir', txt: 'Cuando te guste, descárgalo o compártelo.' },
    ] : [
      { sel: '#hojaIn #entrada2', hoja: 'datos', tit: 'Atajo: cuenta el partido', txt: 'No es obligatorio. Si te va mejor, escríbelo o díctalo y rellenamos los datos solos.' },
      { sel: '#hojaIn #qmom', hoja: 'datos', tit: '¿Qué vídeo haces?', txt: 'Elige el momento: previa, gol, resultado final…' },
      { sel: '#hojaIn #datos', hoja: 'datos', tit: 'Datos detectados', txt: 'Lo que hemos entendido. Toca un dato para cambiarlo.' },
      { sel: '#herr [data-h=foto]', tit: 'Fotos', txt: 'Aquí eliges foto de jugador, de equipo o sin foto.' },
      { sel: '#lienzo', tit: 'Vista previa', txt: 'Así quedará. Toca una pieza del diseño para quitarla.' },
      { sel: '#crearM', tit: 'Crear vídeo', txt: 'Pulsa aquí y después lo descargas o lo compartes.' },
    ] },
  };
  let tutAbierto = false, tutI = 0, tutT = null, tutL = [], tutHoja = false, tutN = 0;
  // ?tutorial en la dirección: los dos tutoriales vuelven a salir como la primera vez (y se quita de la dirección para que recargar no lo repita)
  if (/[?&]tutorial(=[^&]*)?(&|$)/.test(location.search)) {
    try { Object.values(TUTS).forEach(t => localStorage.removeItem(t.k)); } catch (e) { /* nada */ }
    try { const u = new URL(location.href); u.searchParams.delete('tutorial'); history.replaceState(history.state, '', u.pathname + u.search + u.hash); } catch (e) { /* nada */ }
  }
  const tutVisto = t => { try { return !!localStorage.getItem(TUTS[t].k); } catch (e) { return true; } };
  const libre = () => $('bienv').classList.contains('oculto') && !$('hoja').classList.contains('on') && !S.creando;
  function tutQuizas(t) {
    if (!t || tutVisto(t) || /[?&]sinTutorial/.test(location.search)) return;
    // si hay otro tutorial abierto, este espera a que se cierre (tutCierra lo vuelve a mirar)
    if (tutAbierto) return;
    setTimeout(() => { if (!tutAbierto && !tutVisto(t) && S.vista === TUTS[t].vista && libre()) tutAbre(t); }, 800);
  }
  function tutAbre(t) {
    if (S.vista !== TUTS[t].vista) ir(TUTS[t].vista);
    tutAbierto = true; tutT = t; tutL = TUTS[t].pasos(); tutI = 0; reparteI();
    $('tut').classList.remove('oculto'); tutPinta(); $('tutSig').focus();
  }
  function tutCierra() {
    if (!tutAbierto) return;
    tutAbierto = false; $('tut').classList.add('oculto');
    try { localStorage.setItem(TUTS[tutT].k, '1'); } catch (e) { /* nada */ }
    if (tutHoja) { tutHoja = false; cierraHoja(); }
    reparteI();
    // el otro tutorial que esperaba (p. ej. se llegó al editor con el del inicio abierto)
    const v = Object.keys(TUTS).find(k => TUTS[k].vista === S.vista && k !== tutT);
    if (v) tutQuizas(v);
  }
  // la zona: la hoja «Datos» se abre o se cierra según el paso (móvil); el scroll se mueve en su contenedor
  function tutPinta() {
    const paso = tutL[tutI], n = ++tutN;
    const quiereHoja = !!paso.hoja && !ESCRITORIO();
    let espera = 0;
    if (quiereHoja && !tutHoja) { abreHerr(paso.hoja); tutHoja = true; espera = 380; }
    else if (!quiereHoja && tutHoja) { tutHoja = false; cierraHoja(); espera = 330; }
    $('tutLuz').style.opacity = espera ? '0' : '';
    setTimeout(() => { if (n === tutN && tutAbierto) tutMuestra(paso); }, espera);
  }
  const scroller = el => { for (let p = el.parentElement; p && p !== document.body; p = p.parentElement) { const o = getComputedStyle(p).overflowY; if ((o === 'auto' || o === 'scroll') && p.scrollHeight > p.clientHeight + 1) return p; } return null; };
  function tutMuestra(paso) {
    const el = document.querySelector(paso.sel);
    const visible = el && el.offsetParent !== null && el.getClientRects().length;
    if (!visible) { tutL.splice(tutI, 1); if (tutI < tutL.length) tutPinta(); else tutCierra(); return; }   // p. ej. un diseño sin sitio para foto
    $('tutTit').textContent = tt_(paso.tit); $('tutTxt').textContent = tt_(paso.txt);
    $('tutN').textContent = (tutI + 1) + ' / ' + tutL.length;
    $('tutAtras').classList.toggle('oculto', tutI === 0);
    $('tutSig').textContent = tt_(tutI === tutL.length - 1 ? '¡A crear!' : 'Siguiente');
    $('tutLuz').style.opacity = '';
    // que la zona quepa con el bocadillo: centrada si cabe; si es alta, su principio arriba
    const sc = scroller(el);
    if (sc) {
      const arriba = $('tutX').getBoundingClientRect().bottom + 10, r0 = el.getBoundingClientRect(), rs = sc.getBoundingClientRect();
      const top = Math.max(rs.top, arriba), bot = Math.min(rs.bottom, innerHeight), h = $('tutBo').offsetHeight + 30;
      sc.scrollTop += r0.height + h <= bot - top ? (r0.top + r0.height / 2) - (top + bot) / 2 : r0.top - top - 8;
    }
    requestAnimationFrame(() => tutColoca(el));
  }
  function tutColoca(el) {
    const vw = innerWidth, vh = innerHeight, pad = 8, arriba = $('tutX').getBoundingClientRect().bottom + 10;
    const r = el.getBoundingClientRect(), bo = $('tutBo'), w = bo.offsetWidth, h = bo.offsetHeight, hueco = 14;
    let L = Math.max(4, r.left - pad), T = Math.max(arriba, r.top - pad), R = Math.min(vw - 4, r.right + pad), B = Math.min(vh - 4, r.bottom + pad);
    // si la zona y el bocadillo no caben juntos, se ilumina solo la parte de arriba de la zona (el bocadillo nunca la tapa)
    const cabeLado = vw - R - hueco - 12 >= w || L - hueco - 12 >= w;   // en ordenador, si es alta, mejor al lado que recortarla
    if (!cabeLado && B - T + h + hueco + 8 > vh - arriba && vh - T - h - hueco - 8 >= 80) B = Math.min(B, vh - h - hueco - 8);
    Object.assign($('tutLuz').style, { left: L + 'px', top: T + 'px', width: (R - L) + 'px', height: Math.max(40, B - T) + 'px' });
    const debajo = vh - B - hueco - 8, encima = T - arriba - hueco;
    let top, lado;
    if (debajo >= h) { top = B + hueco; lado = 'abajo'; }
    else if (encima >= h) { top = T - hueco - h; lado = 'arriba'; }
    else if (vw - R - hueco - 12 >= w) { top = Math.min(Math.max(arriba, T), vh - h - 8); lado = 'al-der'; }   // zona alta: el bocadillo al lado, sin taparla
    else if (L - hueco - 12 >= w) { top = Math.min(Math.max(arriba, T), vh - h - 8); lado = 'al-izq'; }
    else { top = Math.max(arriba, vh - h - 8); lado = 'nada'; }
    const cx = (L + R) / 2, left = lado === 'al-der' ? R + hueco : lado === 'al-izq' ? L - hueco - w : Math.min(Math.max(12, cx - w / 2), vw - w - 12);
    bo.className = 'tut-bo ' + lado; bo.style.top = top + 'px'; bo.style.left = left + 'px';
    bo.style.setProperty('--px', Math.min(Math.max(22, cx - left), w - 22) + 'px');
  }
  document.addEventListener('click', e => { const b = e.target.closest('[data-tut]'); if (b && !tutAbierto) tutAbre(b.dataset.tut); });
  $('tutX').onclick = tutCierra;
  $('tutSig').onclick = () => { if (tutI < tutL.length - 1) { tutI++; tutPinta(); } else tutCierra(); };
  $('tutAtras').onclick = () => { if (tutI > 0) { tutI--; tutPinta(); } };
  addEventListener('keydown', e => { if (!tutAbierto) return; if (e.key === 'Escape') { e.stopImmediatePropagation(); tutCierra(); } else if (e.key === 'ArrowRight') $('tutSig').click(); else if (e.key === 'ArrowLeft') $('tutAtras').click(); }, true);
  addEventListener('resize', () => { if (tutAbierto) { tutL = TUTS[tutT].pasos(); tutI = Math.min(tutI, tutL.length - 1); tutPinta(); } });

  // =================================================================
  // TEXTO Y VOZ
  // =================================================================
  for (const n of ['2']) {
    const t = $('txt' + n), f = $('entrada' + n);
    const crece = () => { t.style.height = 'auto'; t.style.height = Math.min(140, t.scrollHeight) + 'px'; };
    t.addEventListener('input', crece);
    t.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); f.requestSubmit(); } });
    t.addEventListener('focus', () => { if (!ESCRITORIO()) document.body.classList.add('teclado'); });
    t.addEventListener('blur', () => setTimeout(() => { if (!/TEXTAREA|INPUT/.test((document.activeElement || {}).tagName || '')) document.body.classList.remove('teclado'); }, 120));
    f.onsubmit = e => { e.preventDefault(); const v = t.value.trim(); if (!v) { t.focus(); return; } t.blur(); procesa(v); if (n === '1') { t.value = ''; crece(); } };
  }
  async function procesa(t) {
    $('txt2').value = t;
    // una lista (un partido por línea): agenda o resultados del fin de semana, con todas las categorías
    const lp = Entiende.lista(t);
    if (lp.length && S.piezas.some(p => p.momento === 'semana')) {
      const conRes = lp.some(x => x.gf != null), fam = conRes ? /^resultados_finde/ : /^agenda_finde/, ya = S.estiloElegido.semana, est = ya && fam.test(ya) ? ya : (conRes ? 'resultados_finde' : 'agenda_finde');   // versiones nuevas: resultados_finde_b…
      S.datos.partidos = lp;
      { const cats = lp.map(x => x.cat).filter(Boolean); if (cats.length) Almacen.recuerda('equipos', cats.slice().reverse()); if (!conRes) Almacen.guardaAgenda(lp); }
      if (S.momento !== 'semana' || !S.pieza || S.pieza.estilo !== est) await ponMomento('semana', { estilo: est });
      S.hecho.partido = true;
      if (S.vista !== 'crear') ir('crear'); else cambiado();
      toast(lp.length + (conRes ? ' resultados leídos.' : ' partidos leídos.') + ' Revisa y pulsa «Crear vídeo».', 3200);
      return;
    }
    const club = S.club && S.club.nombre || '';
    const r = Entiende.frase(t, { club, idioma: window.Textos ? Textos.idioma() : 'es' });
    const d = fichaDesde(r);
    // deporte dicho en la frase («el partido de básquet»): si no es el del club, este vídeo va de ese deporte
    if (r.deporte) d.deporte = r.deporte;
    if (!r.momento && !Object.keys(d).length) {
      toast('Eso no lo he pillado. Prueba: «Ganamos 2-1 al Ribera, goles de Marín y Ruiz»', 4200);
      if (S.vista !== 'crear') ir('crear');
      return;
    }
    // una corrección («el mvp fue Ruiz») solo cambia lo que dice; un partido nuevo empieza limpio
    const soloDetalle = !d.rival && d.gf == null && !d.fecha && !d.hora && !d.once && !d.entra && !d.sale;
    if (S.momento && (soloDetalle || !r.momento)) { if (d.goles && !d.goles.length) delete d.goles; Object.assign(S.datos, d); }
    else { const dep = S.datos.deporte, idi = S.datos.idioma, oc = S.datos.ocultos, ocD = S.datos.ocultosDe; S.datos = {}; if (oc) { S.datos.ocultos = oc; S.datos.ocultosDe = ocD; } S.raw = {}; aplicaClub(); if (idi) S.datos.idioma = idi; if (dep && !d.deporte) S.datos.deporte = dep; Object.assign(S.datos, d); }
    if (S.datos.deporte === depClub()) delete S.datos.deporte;
    if (d.deporte && d.deporte !== depClub()) toast(tt_('Vídeo de') + ' ' + tt_(NOM_DEP[d.deporte]).toLowerCase(), 2400);
    if (r.momento && r.momento !== S.momento) await ponMomento(r.momento);
    else if (!S.momento) await ponMomento(momentoDelDia());
    S.hecho.partido = true;
    if (S.vista !== 'crear') ir('crear'); else cambiado();
    const f = faltan();
    if (f.length) marcaFaltan(f); else toast('Datos listos. Revisa y pulsa «Crear vídeo».');
  }
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  let rec = null, oyendo = false;
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-mic]'); if (!b) return;
    const caja = b.closest('form'), t = caja.querySelector('textarea');
    if (oyendo && rec) { (rec.__parar || rec.stop).call(rec); return; }
    if (!SR) { toast('Toca el micro del teclado de tu móvil y habla: se escribe solo.', 4200); t.focus(); return; }
    // escucha seguida: no se corta en las pausas. Termina al tocar el micro o tras 4 s callado (si ya has hablado).
    const base = t.value.trim() ? t.value.trim() + ' ' : '';
    let fijo = '', parcial = '', parar = false, silencio = null, reintentos = 0;
    const junta = () => (base + fijo + parcial).replace(/\s+/g, ' ').trim();
    const espera = () => { clearTimeout(silencio); silencio = setTimeout(() => { parar = true; try { rec.stop(); } catch (er) {} }, 4000); };
    const abre = () => {
      try { rec = new SR(); } catch (er) { toast('No se pudo abrir el micro. Escríbelo si prefieres.'); return false; }
      rec.lang = window.Textos && Textos.idioma() === 'ca' ? 'ca-ES' : 'es-ES'; rec.interimResults = true; rec.continuous = true; rec.maxAlternatives = 1;
      rec.onresult = ev => {
        parcial = '';
        for (let i = ev.resultIndex; i < ev.results.length; i++) {
          const x = ev.results[i][0].transcript;
          if (ev.results[i].isFinal) fijo += x.trim() + ' '; else parcial += x;
        }
        t.value = junta(); reintentos = 0; espera();
      };
      rec.onerror = ev => {
        if (ev.error === 'not-allowed' || ev.error === 'service-not-allowed') { parar = true; toast('No tengo permiso para el micrófono. Escríbelo o usa el micro del teclado.', 4200); }
        else if (ev.error === 'no-speech' && !fijo && !parcial) { parar = true; toast('No te he oído. Toca el micro y prueba otra vez.'); }
      };
      rec.onend = () => {
        // el navegador corta solo en las pausas (sobre todo en iPhone): si no has terminado, sigue escuchando
        if (parcial) { fijo += parcial.trim() + ' '; parcial = ''; }
        if (!parar && reintentos++ < 20) { if (abre()) { try { rec.start(); return; } catch (er) {} } }
        clearTimeout(silencio); oyendo = false; caja.classList.remove('oye');
        const dicho = junta(); t.value = dicho; if (dicho) procesa(dicho);
      };
      return true;
    };
    if (!abre()) return;
    try { rec.start(); } catch (er) { toast('No se pudo abrir el micro.'); return; }
    rec.__parar = () => { parar = true; clearTimeout(silencio); try { rec.stop(); } catch (er) {} };
    oyendo = true; caja.classList.add('oye'); toast('Te escucho. Cuéntalo todo seguido; toca el micro cuando acabes.', 3200);
  });

  // =================================================================
  // ASISTENTE: pasos, datos detectados, foto, estilo, más opciones
  // =================================================================
  function pintaCrear() {
    if (!S.pieza) return;
    pintaPasos();
    const hoy = momentoDelDia();
    $('qmom').innerHTML = ['dia', 'once', 'gol', 'final', 'mvp', ...OTROS_M].sort((a, b) => (a === hoy ? -1 : 0) - (b === hoy ? -1 : 0)).filter(m => S.piezas.some(p => p.momento === m)).map(m => `<button type="button" class="chip" data-m="${m}" aria-pressed="${m === S.momento}">${nomM(m)}${m === hoy ? ' · ' + tt_('Hoy').toLowerCase() : ''}</button>`).join('');
    pintaDatos(); pintaFoto(); pintaRecos(); pintaMas(); pintaColores(S.herr === 'formato' ? 'formato' : 'colores'); pintaGratis();
  }
  // pasos: cada uno se marca solo si el usuario lo ha hecho (contar o cambiar un dato · elegir un estilo a propósito · crear)
  function pintaPasos() {
    const hecho = [S.hecho.partido, S.hecho.estilo, !!S.resultado], on = hecho.indexOf(false);
    const pinta = (nombres, tag) => nombres.map((t, i) => `${i ? '<i></i>' : ''}<${tag} ${tag === 'button' ? `type="button" data-pasoh="${i}"` : ''} class="paso ${i === on ? 'on' : hecho[i] ? 'hecho' : ''}"><b>${hecho[i] ? '✓' : i + 1}</b>${t}</${tag}>`).join('');
    $('pasos').innerHTML = pinta(['Pon los datos', 'Elige un estilo', 'Genera y comparte'], 'span');
    $('pasosM').innerHTML = pinta(['Partido', 'Estilo', 'Crear'], 'button');
  }
  const marcaHecho = k => { if (!S.hecho[k]) { S.hecho[k] = true; pintaPasos(); } };
  $('pasosM').onclick = e => { const b = e.target.closest('[data-pasoh]'); if (!b) return; const i = +b.dataset.pasoh; if (i === 0) abreHerr('datos'); else if (i === 1) abreHerr('estilo'); else $('crearM').focus(); };
  $('qmom').onclick = e => { const b = e.target.closest('[data-m]'); if (b && b.dataset.m !== S.momento) ponMomento(b.dataset.m); };

  const ICO_K = { partidos: 'lista', citacion: 'reloj', patroLogo: 'estrella', patroTipo: 'estrella', goles: 'balon', goleador: 'balon', minuto: 'reloj', mvp: 'estrella', entra: 'cambio', sale: 'cambio', fecha: 'cal', hora: 'reloj', campo: 'lugar', once: 'lista', comp: 'copa', jornada: 'cal' };
  const loc = () => (window.Textos && Textos.idioma() === 'ca' ? 'ca-ES' : 'es-ES');
  const fechaBonita = iso => { const d = new Date(iso + 'T12:00:00'); return isNaN(d) ? iso : d.toLocaleDateString(loc(), { weekday: 'long', day: 'numeric', month: 'long' }); };
  function valorTxt(k, v) {
    if (vacio(v)) return '';
    if (k === 'goles') { const c = new Map(); (golesOrden({ ...S.datos, goles: v }) || v).forEach(g => { const n = g.nombre || '?'; c.set(n, (c.get(n) || []).concat(g.min != null ? [g.min + "'"] : [])); }); return [...c].map(([n, m]) => n + (m.length ? ' ' + m.join(' ') : '')).join(', '); }
    if (k === 'once') { const l = v.map(x => (x.dorsal != null ? x.dorsal + ' ' : '') + x.nombre); return l.length > 3 ? l.slice(0, 3).join(' · ') + ` y ${l.length - 3} más` : l.join(' · '); }
    if (k === 'partidos') { const l = v.filter(x => x.cat || x.rival).map(x => (x.cat || '') + (x.gf != null && x.gc != null ? ' ' + x.gf + '-' + x.gc : '') + (x.rival ? ' · ' + x.rival : '')); return l.length > 2 ? l.slice(0, 2).join(' / ') + ` y ${l.length - 2} más` : l.join(' / '); }
    if (k === 'patroLogo') return 'Logo puesto';
    if (k === 'patroTipo') return /renov/i.test(v) ? 'Renovado' : 'Nuevo';
    if (k === 'minuto') return v + "'";
    if (k === 'jornada') return 'Jornada ' + v;
    if (k === 'fecha') return fechaBonita(v);
    return String(v);
  }
  function pintaDatos() {
    const d = S.datos, nec = new Set(faltan());
    let h = '';
    if (usa('rival')) {
      const c = S.club || {}, nos = { nombre: d.club || 'Tu club', escudo: S.club && S.club.escudo, c1: d.c1 }, ellos = { nombre: d.rival, escudo: d.escudoRival, c1: '#6b6a72' };
      const eq = (o, k) => `<button type="button" class="eq ${k && nec.has(k) ? 'falta' : ''}" data-k="${k || 'club'}">${htmlEscudo(o.escudo || o.nombre ? o : null, 38)}<span>${o.nombre ? esc(corto(o.nombre)) : k === 'rival' ? 'Rival · toca' : 'Tu club'}</span></button>`;
      const g = k => `<span class="${nec.has(k) ? 'falta' : ''}">${vacio(d[k]) ? '?' : esc(d[k])}</span>`;
      const fuera = d.lado === 'fuera';
      const mid = usa('gf') ? `<button type="button" class="gs" data-k="gf">${fuera ? g('gc') : g('gf')} - ${fuera ? g('gf') : g('gc')}</button>` : `<span class="gs vs">VS</span>`;
      h += `<div class="fila-res">${ico(usa('gf') ? 'copa' : 'cal')}<span class="et">${usa('gf') ? 'Resultado' : 'Partido'}</span><div class="marcador">${fuera ? eq(ellos, 'rival') + mid + eq(nos, null) : eq(nos, null) + mid + eq(ellos, 'rival')}</div></div>
        <div class="lado" style="padding:0 12px 10px"><button type="button" class="chip" data-lado="casa" aria-pressed="${!fuera}">${ico('casa')}En casa</button><button type="button" class="chip" data-lado="fuera" aria-pressed="${fuera}">Fuera</button></div>`;
    } else if (usa('club') || usa('corto')) h += fila('club', 'Tu club', d.club, nec.has('club'), 'escudo');
    for (const k of PRINCIPALES) {
      if (!usa(k)) continue;
      if (k === 'minuto' && usa('goleador')) continue;
      if (k === 'goleador' && usa('goles')) continue;
      let v = valorTxt(k, d[k]);
      if (k === 'goleador' && v && usa('minuto') && !vacio(d.minuto)) v += ' · ' + d.minuto + "'";
      h += fila(k, k === 'goleador' ? PD('Gol') : PD(SEM[k]), v, nec.has(k), ICO_K[k]);
    }
    if (!h) h = `<div class="vacio-datos">Este estilo no necesita datos del partido: sale con los de tu club.</div>`;
    $('datos').innerHTML = `<div class="filas">${h}</div>`;
    $('datosSub').textContent = nec.size ? `Falta${nec.size > 1 ? 'n' : ''} ${nec.size}` : 'Toca para cambiar';
  }
  function fila(k, et, v, falta, ic) {
    return `<button type="button" class="fila ${falta ? 'falta' : ''}" data-k="${k}">${ico(ic || 'edit')}<span class="et">${esc(et)}</span><span class="val">${v ? `<span>${esc(v)}</span>` : falta ? '<span>Falta · toca para ponerlo</span>' : '<em>No sale · toca para añadir</em>'}</span><span class="lapiz">${ico('edit')}</span></button>`;
  }
  $('datos').addEventListener('click', e => {
    const l = e.target.closest('[data-lado]');
    if (l) { const f = l.dataset.lado === 'fuera'; if ((S.datos.lado === 'fuera') !== f) { S.datos.lado = f ? 'fuera' : 'casa'; if (f && S.club && S.datos.campo === S.club.campo) delete S.datos.campo; aplicaClub(); S.hecho.partido = true; cambiado(); } return; }
    const k = e.target.closest('[data-k]'); if (!k) return;
    if (k.dataset.k === 'club') { ir('club'); return; }
    editaDato(k.dataset.k);
  });
  function marcaFaltan(f) {
    const nom = { club: 'el nombre de tu club', rival: 'el rival', gf: 'el resultado', gc: 'el resultado', goleador: PD('quién marca'), fecha: 'la fecha', hora: 'la hora', mvp: 'el MVP', entra: 'quién entra', sale: 'quién sale', once: 'los jugadores' };
    const l = [...new Set(f.map(k => nom[k] || k))].join(', ').replace(/, ([^,]*)$/, ' y $1');
    toast('Me falta ' + l + '. Tócalo en «Datos detectados».', 3600);
    setTimeout(() => f.forEach(k => { const x = $('datos').querySelector(`[data-k="${k}"]`) || (k === 'gc' && $('datos').querySelector('[data-k="gf"]')); if (x) { const r = x.closest('.fila,.fila-res'); if (r) { r.classList.remove('marca'); void r.offsetWidth; r.classList.add('marca'); r.scrollIntoView({ block: 'center', behavior: 'smooth' }); } } }), 60);
  }

  // ---------- editar un dato (hoja con lo justo: +/−, selector nativo, listas guardadas) ----------
  const numero = (id, v, max = 99) => `<div class="num"><button type="button" data-paso="-1" data-for="${id}" aria-label="Menos">−</button><input id="${id}" inputmode="numeric" maxlength="3" value="${esc(v ?? '')}" data-max="${max}"><button type="button" data-paso="1" data-for="${id}" aria-label="Más">+</button></div>`;
  const chipsDe = (lista, attr) => lista.length ? `<div class="chips">${lista.slice(0, 14).map(x => `<button type="button" class="chip" data-${attr}="${esc(x)}">${esc(x)}</button>`).join('')}</div>` : '';
  function sumaPaso(h) {
    h.addEventListener('click', e => {
      const b = e.target.closest('[data-paso]'); if (!b) return;
      const i = h.querySelector('#' + b.dataset.for) || h.querySelector(`[data-num="${b.dataset.for}"]`);
      const max = +(i.dataset.max || 99); i.value = Math.max(0, Math.min(max, (+i.value || 0) + +b.dataset.paso)); i.dispatchEvent(new Event('input', { bubbles: true }));
    });
  }
  const jugadores = () => Almacen.lista('jugadores');
  function editaDato(k) {
    const d = S.datos;
    let tit = PD(SEM[k] || k), cuerpo = '', sub = 'Cámbialo y pulsa Guardar.';
    if (k === 'gf' || k === 'gc') {
      tit = 'Resultado';
      cuerpo = `<div class="campos">${['gf', 'gc'].map(x => `<div class="campo"><label for="e_${x}">${esc(x === 'gf' ? (d.club || 'Tu club') : (d.rival || 'Rival'))}</label>${numero('e_' + x, d[x], vDep() === 'basket' ? 199 : 99)}</div>`).join('')}</div>`;
    } else if (k === 'rival') {
      cuerpo = `<div class="campo"><label for="e_v">Nombre del rival</label><input id="e_v" maxlength="30" value="${esc(d.rival ?? '')}" placeholder="Ej.: CD Ribera" autocomplete="off"></div>${chipsDe(Almacen.lista('rivales'), 'pon')}
        <div class="campo" style="margin-top:14px"><label>Escudo del rival <em>(opcional)</em></label><label class="subir"><input type="file" accept="image/*" id="e_f">${htmlEscudo(d.escudoRival ? { escudo: d.escudoRival, c1: '#6b6a72' } : null, 48)}<span><b>${d.escudoRival ? 'Cambiar escudo' : 'Subir escudo'}</b>Foto o captura: lo pasamos a una tinta</span></label><div class="ops oculto" id="e_ops"></div></div>`;
    } else if (k === 'goles') {
      sub = PD('Un gol por línea. Toca el equipo para cambiarlo (tuyo o del rival). El minuto con − y +.');
      const l = (d.goles && d.goles.length ? d.goles : [{ min: null, nombre: '' }]);
      cuerpo = `<div class="listaed" id="e_l">${l.map((g, i) => linGol(g, i)).join('')}</div><button type="button" class="btn" id="e_add" style="margin-top:10px;width:100%">${ico('mas')}${PD('Añadir gol')}</button>${jugadores().length ? '<p class="nota">Toca un jugador para añadir su gol:</p>' + chipsDe(jugadores(), 'jug') : ''}`;
    } else if (k === 'once') {
      sub = 'Dorsal y nombre. Toca un jugador guardado para añadirlo.';
      const nDep = { futbol: 11, sala: 5, basket: 5, balonmano: 7, voley: 6, hockey: 5 }[vDep()] || 11;   // vacía: ya salen tantas filas como titulares tiene el deporte
      const l = (d.once && d.once.length ? d.once : Array.from({ length: nDep }, () => ({ dorsal: null, nombre: '' })));
      cuerpo = `<div class="listaed" id="e_l">${l.map((x, i) => linOnce(x, i)).join('')}</div><button type="button" class="btn" id="e_add" style="margin-top:10px;width:100%">${ico('mas')}Añadir jugador</button>${chipsDe(jugadores(), 'jug')}`;
    } else if (k === 'partidos') {
      const conG = S.cs.some(c => c.s && c.s.k === 'partidos' && c.s.p === 'gf');
      sub = conG ? 'Un partido por fila (hasta 12): categoría, rival, en casa o fuera y el resultado. Tu club va primero si jugáis en casa.' : 'Un partido por fila (hasta 12): categoría, rival, día, hora y si es en casa o fuera.';
      const ag = conG && !(d.partidos && d.partidos.length) ? Almacen.agenda() : null, eqs = Almacen.lista('equipos');
      const l = d.partidos && d.partidos.length ? d.partidos : ag ? ag.map(x => Object.assign({}, x, { gf: null, gc: null })) : [{}, {}, {}];
      const sinGoles = conG && d.partidos && d.partidos.length && d.partidos.every(x => x.gf == null && x.gc == null);
      const avisoAg = ag || sinGoles ? `<p class="aviso-ok">${esc(tt_('Son los partidos de tu agenda: pon solo los goles.'))}</p>` : '';
      const misEq = eqs.length && !(d.partidos && d.partidos.length) && !ag ? `<button type="button" class="btn" id="e_mis" style="margin-bottom:10px;width:100%">${ico('lista')}${esc(tt_('Poner mis equipos'))} (${eqs.length})</button>` : '';
      cuerpo = avisoAg + misEq + `<datalist id="e_eqs">${eqs.map(x => `<option value="${esc(x)}">`).join('')}</datalist><div class="campo"><label for="e_pega">Pega la lista <em>(opcional, un partido por línea)</em></label><textarea id="e_pega" rows="3" placeholder="${conG ? 'Alevín A 3-1 Ribera&#10;Cadete A 0-2 Fuente' : 'Cadete A sábado 16:00 contra Fuente en casa&#10;Juvenil domingo 11:00 Marina fuera'}"></textarea><button type="button" class="btn" id="e_lee" style="margin-top:6px;width:100%">Leer la lista</button></div>
        <div class="listaed" id="e_l">${l.map((x, i) => linPar(x, i, conG)).join('')}</div><button type="button" class="btn" id="e_add" style="margin-top:10px;width:100%">${ico('mas')}Añadir partido</button><p class="nota-esc">${esc(tt_('El escudo del rival es opcional: si no lo pones, sale uno con su inicial. Los que subas se guardan para la próxima vez.'))}</p><input type="file" accept="image/*" id="e_pf" class="oculto">`;
    } else if (k === 'patroTipo') {
      const ren = /renov/i.test(d.patroTipo || '');
      cuerpo = `<div class="chips"><button type="button" class="chip" data-pon="nuevo" aria-pressed="${!ren}">Nuevo patrocinador</button><button type="button" class="chip" data-pon="renovado" aria-pressed="${ren}">Renueva</button></div><input type="hidden" id="e_v" value="${ren ? 'renovado' : 'nuevo'}">`;
    } else if (k === 'patroLogo') {
      cuerpo = `<div class="campo"><label>Logo del patrocinador</label><label class="subir"><input type="file" accept="image/*" id="e_f">${d.patroLogo ? `<img src="${esc(d.patroLogo)}" alt="" style="width:48px;height:48px;object-fit:contain">` : ''}<span><b>${d.patroLogo ? 'Cambiar logo' : 'Subir logo'}</b>Foto o captura: lo pasamos a una tinta</span></label><div class="ops oculto" id="e_ops"></div></div>${d.patroLogo ? '<button type="button" class="btn" id="e_quitaLogo" style="margin-top:8px;width:100%">Quitar el logo (sale el nombre)</button>' : ''}`;
    } else if (k === 'goleador' || k === 'minuto') {
      tit = PD('Gol');
      cuerpo = `<div class="campo"><label for="e_v">${PD('Quién marca')}</label><input id="e_v" maxlength="30" value="${esc(d.goleador ?? '')}" autocomplete="off"></div>${chipsDe(jugadores(), 'pon')}${usa('minuto') ? `<div class="campo" style="margin-top:14px"><label for="e_min">${PD('Minuto')}</label>${numero('e_min', d.minuto, vDep() === 'voley' ? 5 : 130)}</div>` : ''}`;
    } else if (k === 'mvp' || k === 'entra' || k === 'sale') {
      cuerpo = `<div class="campo"><label for="e_v">${esc(PD(SEM[k]))}</label><input id="e_v" maxlength="30" value="${esc(d[k] ?? '')}" autocomplete="off"></div>${chipsDe(jugadores(), 'pon')}`;
    } else if (k === 'fecha') {
      const hoy = new Date(), iso = x => new Date(x.getTime() - x.getTimezoneOffset() * 6e4).toISOString().slice(0, 10);
      const sig = n => { const x = new Date(hoy); x.setDate(x.getDate() + ((n - x.getDay() + 7) % 7 || 7)); return x; };
      const man = new Date(hoy); man.setDate(man.getDate() + 1);
      cuerpo = `<div class="campo"><label for="e_v">Fecha</label><input id="e_v" type="date" value="${esc(d.fecha ?? '')}"></div><div class="chips">${[['Hoy', hoy], ['Mañana', man], ['Sábado', sig(6)], ['Domingo', sig(0)]].map(([n, x]) => `<button type="button" class="chip" data-pon="${iso(x)}">${n}</button>`).join('')}</div>`;
    } else if (k === 'hora') {
      cuerpo = `<div class="campo"><label for="e_v">Hora</label><input id="e_v" type="time" step="300" value="${esc(d.hora ?? '')}"></div><div class="chips">${['10:00', '11:00', '12:00', '16:00', '17:00', '18:00', '19:30'].map(x => `<button type="button" class="chip" data-pon="${x}">${x}</button>`).join('')}</div>`;
    } else if (k === 'jornada') {
      cuerpo = `<div class="campo"><label for="e_v">Jornada</label>${numero('e_v', d.jornada, 60)}</div>`;
    } else {
      cuerpo = `<div class="campo"><label for="e_v">${esc(tit)}</label><input id="e_v" maxlength="40" value="${esc(d[k] ?? '')}" autocomplete="off"></div>${k === 'campo' && S.club && S.club.campo ? chipsDe([S.club.campo], 'pon') : ''}`;
    }
    const h = abreHoja(`<h2 id="hojaTit">${esc(tit)}</h2><p class="sub">${sub}</p><form id="eF">${cuerpo}<div class="pila"><button class="btn pri grande" type="submit">Guardar</button></div></form>`, { alCerrar: vuelveHerr });
    sumaPaso(h);
    let escNuevo = null;
    h.addEventListener('click', e => {
      const p = e.target.closest('[data-pon]'); if (p) { const i = h.querySelector('#e_v'); i.value = p.dataset.pon; if (p.hasAttribute('aria-pressed')) p.parentElement.querySelectorAll('[aria-pressed]').forEach(x => x.setAttribute('aria-pressed', x === p)); return; }
      const j = e.target.closest('[data-jug]');
      if (j) { const l = h.querySelector('#e_l'); const n = l.children.length; const vac = [...l.querySelectorAll('[data-nom]')].find(x => !x.value.trim()); if (vac) vac.value = j.dataset.jug; else l.insertAdjacentHTML('beforeend', k === 'once' ? linOnce({ dorsal: null, nombre: j.dataset.jug }, n) : linGol({ min: null, nombre: j.dataset.jug }, n)); return; }
      if (k === 'partidos' && e.target.closest('#e_mis')) { const conG = S.cs.some(c => c.s && c.s.k === 'partidos' && c.s.p === 'gf'); h.querySelector('#e_l').innerHTML = Almacen.lista('equipos').slice(0, 12).map((c, i) => linPar({ cat: c }, i, conG)).join(''); e.target.closest('#e_mis').remove(); return; }
      const pe = e.target.closest('[data-pesc]'); if (pe) { filaEsc = pe.closest('.lin'); h.querySelector('#e_pf').click(); return; }
      if (k === 'partidos' && e.target.closest('#e_add')) { const l = h.querySelector('#e_l'); if (l.children.length < 12) l.insertAdjacentHTML('beforeend', linPar({}, l.children.length, S.cs.some(c => c.s && c.s.k === 'partidos' && c.s.p === 'gf'))); else toast('Caben 12 partidos como mucho.'); return; }
      if (e.target.closest('#e_lee')) { const r = Entiende.lista(h.querySelector('#e_pega').value); if (!r.length) { toast('No veo la lista: pon un partido por línea, por ejemplo «Alevín A 3-1 Ribera».', 4000); return; } const conG = S.cs.some(c => c.s && c.s.k === 'partidos' && c.s.p === 'gf'); h.querySelector('#e_l').innerHTML = r.map((x, i) => linPar(x, i, conG)).join(''); toast(r.length + ' partidos leídos. Revisa y pulsa Guardar.'); return; }
      const lz = e.target.closest('[data-lz]'); if (lz) { const f = lz.dataset.lz === 'casa' ? 'fuera' : lz.dataset.lz === 'fuera' ? '' : 'casa'; lz.dataset.lz = f; lz.textContent = f === 'casa' ? 'En casa' : f === 'fuera' ? 'Fuera' : 'Casa/fuera'; return; }
      if (e.target.closest('#e_quitaLogo')) { d.patroLogo = null; cierraHoja(); cambiado(); return; }
      if (e.target.closest('#e_add')) { const l = h.querySelector('#e_l'), n = l.children.length; l.insertAdjacentHTML('beforeend', k === 'once' ? linOnce({ dorsal: null, nombre: '' }, n) : linGol({ min: null, nombre: '' }, n)); const ins = l.lastElementChild.querySelector('[data-nom]'); if (ins && !matchMedia('(pointer:coarse)').matches) ins.focus(); return; }
      const qe = e.target.closest('[data-eq]'); if (qe) { const r = qe.classList.toggle('riv'); qe.querySelector('span').textContent = nomEq(r); return; }
      const q = e.target.closest('.quita'); if (q) { q.closest('.lin').remove(); }
    });
    let filaEsc = null;
    const pf = h.querySelector('#e_pf');
    if (pf) pf.onchange = async () => {
      const f = pf.files[0], fila = filaEsc; pf.value = ''; if (!f || !fila) return;
      const b = fila.querySelector('[data-pesc]'); b.classList.add('cargando');
      try { const r = await Motor.escudo(f), o = r.opciones || r, u = o[r.recomendada] || o.auto; fila.dataset.esc = u; b.innerHTML = `<img src="${u}" alt="">`; const n = fila.querySelector('[data-priv]').value.trim(); if (n) Almacen.guardaEscudoRival(n, u); }
      catch (er) { toast(tt_('No se pudo leer el escudo. Prueba con otra imagen.')); }
      b.classList.remove('cargando');
    };
    if (k === 'partidos') h.addEventListener('change', e => { const i = e.target.closest('[data-priv]'); if (!i) return; const fila = i.closest('.lin'), u = Almacen.escudoRival(i.value); if (u && !fila.dataset.esc) { fila.dataset.esc = u; fila.querySelector('[data-pesc]').innerHTML = `<img src="${u}" alt="">`; } });
    const fi = h.querySelector('#e_f');
    if (fi) fi.onchange = () => fi.files[0] && eligeEscudo(fi.files[0], h.querySelector('#e_ops'), u => { escNuevo = u; }, k === 'patroLogo' ? '#111111' : '#6b6a72');
    setTimeout(() => { const i = h.querySelector('input:not([type=file]):not([type=date]):not([type=time])'); if (i && !matchMedia('(pointer:coarse)').matches) i.focus(); }, 280);
    h.querySelector('#eF').onsubmit = e => {
      e.preventDefault();
      const val = id => { const i = h.querySelector('#' + id); return i ? i.value.trim() : ''; };
      if (k === 'gf' || k === 'gc') for (const x of ['gf', 'gc']) { const n = val('e_' + x).replace(/\D/g, ''); d[x] = n === '' ? null : +n; }
      else if (k === 'goles') d.goles = [...h.querySelectorAll('.lin')].map(l => ({ nombre: l.querySelector('[data-nom]').value.trim() || null, min: l.querySelector('[data-num]').value === '' ? null : +l.querySelector('[data-num]').value, eq: l.querySelector('[data-eq].riv') ? 'rival' : undefined })).filter(g => g.nombre || g.min != null).sort((a, b) => (a.min ?? 999) - (b.min ?? 999));
      else if (k === 'once') d.once = [...h.querySelectorAll('.lin')].map(l => ({ dorsal: l.querySelector('[data-num]').value === '' ? null : +l.querySelector('[data-num]').value, nombre: l.querySelector('[data-nom]').value.trim() })).filter(x => x.nombre);
      else if (k === 'goleador' || k === 'minuto') { d.goleador = val('e_v') || null; const m = val('e_min').replace(/\D/g, ''); if (h.querySelector('#e_min')) d.minuto = m === '' ? null : +m; if (d.goleador && Array.isArray(d.goles) && !d.goles.length) d.goles = [{ min: d.minuto ?? null, nombre: d.goleador }]; }
      else if (k === 'jornada') { const n = val('e_v').replace(/\D/g, ''); d.jornada = n === '' ? null : +n; }
      else if (k === 'partidos') d.partidos = [...h.querySelectorAll('.lin')].map(l => { const q = a => { const i = l.querySelector(`[data-${a}]`); return i ? i.value.trim() : ''; }, n = a => { const v = q(a).replace(/\D/g, ''); return v === '' ? null : +v; };
        return { cat: q('pcat') || null, rival: q('priv') || null, fecha: q('pfec') || null, hora: q('phor') || null, lugar: l.querySelector('[data-lz]').dataset.lz || null, gf: n('pgf'), gc: n('pgc'), escudo: l.dataset.esc || null }; }).filter(x => x.cat || x.rival).slice(0, 12);
      else if (k === 'patroLogo') { if (escNuevo) d.patroLogo = escNuevo; }
      else { const v = val('e_v'); d[k] = v === '' ? null : v; if (k === 'rival' && escNuevo) { d.escudoRival = escNuevo; Almacen.guardaEscudoRival(d.rival, escNuevo); } else if (k === 'rival' && d.rival && !d.escudoRival) { const u = Almacen.escudoRival(d.rival); if (u) d.escudoRival = u; } }
      if (k === 'partidos') { const cats = d.partidos.map(x => x.cat).filter(Boolean); if (cats.length) Almacen.recuerda('equipos', cats.slice().reverse()); if (!S.cs.some(c => c.s && c.s.k === 'partidos' && c.s.p === 'gf') && d.partidos.length) Almacen.guardaAgenda(d.partidos); }
      if (k === 'goles' && d.goles.length && !d.goleador) d.goleador = (d.goles.find(g => g.eq !== 'rival') || {}).nombre || null;
      S.hecho.partido = true; cierraHoja(); cambiado();
    };
  }
  const nomEq = r => r ? (S.datos.rival ? corto(S.datos.rival) : 'Rival') : (S.datos.corto || (S.datos.club && corto(S.datos.club)) || 'Nuestro');
  const linGol = (g, i) => `<div class="lin"><button type="button" class="eqg ${g.eq === 'rival' ? 'riv' : ''}" data-eq aria-label="De qué equipo es el gol (toca para cambiar)"><i></i><span>${esc(nomEq(g.eq === 'rival'))}</span></button><input data-nom placeholder="Quién marca" value="${esc(g.nombre || '')}" aria-label="Goleador ${i + 1}" autocomplete="off"><div class="num"><button type="button" data-paso="-1" data-for="g${i}" aria-label="Menos">−</button><input data-num="g${i}" inputmode="numeric" placeholder="min" value="${esc(g.min ?? '')}" data-max="130" aria-label="Minuto"><button type="button" data-paso="1" data-for="g${i}" aria-label="Más">+</button></div><button type="button" class="quita" aria-label="Quitar">${ico('x')}</button></div>`;
  // una fila de la agenda / resultados del fin de semana
  const linPar = (x, i, conG) => { const ue = x.escudo || (x.rival && Almacen.escudoRival(x.rival)) || ''; return `<div class="lin par" data-esc="${esc(ue)}" style="border:1px solid var(--line);border-radius:14px;padding:8px"><input data-pcat list="e_eqs" placeholder="Categoría (Alevín A)" value="${esc(x.cat || '')}" aria-label="Categoría ${i + 1}" autocomplete="off" style="flex:1 1 45%"><button type="button" class="pesc" data-pesc aria-label="Escudo del rival (opcional)">${ue ? `<img src="${esc(ue)}" alt="">` : ico('escudo')}</button><input data-priv placeholder="Rival" value="${esc(x.rival || '')}" aria-label="Rival ${i + 1}" autocomplete="off" style="flex:1 1 35%"><button type="button" class="chip" data-lz="${esc(x.lugar || '')}" aria-label="En casa o fuera (toca para cambiar)">${x.lugar === 'casa' ? 'En casa' : x.lugar === 'fuera' ? 'Fuera' : 'Casa/fuera'}</button>${conG ? `<input data-pgf inputmode="numeric" placeholder="Goles" value="${esc(x.gf ?? '')}" aria-label="Goles de tu club" style="flex:1 1 70px"><input data-pgc inputmode="numeric" placeholder="Rival" value="${esc(x.gc ?? '')}" aria-label="Goles del rival" style="flex:1 1 70px">` : ''}<input data-pfec type="date" value="${esc(x.fecha || '')}" aria-label="Día" style="flex:1 1 140px"><input data-phor type="time" step="300" value="${esc(x.hora || '')}" aria-label="Hora" style="flex:1 1 100px"><button type="button" class="quita" aria-label="Quitar">${ico('x')}</button></div>`; };
  const linOnce = (x, i) => `<div class="lin"><div class="num"><button type="button" data-paso="-1" data-for="o${i}" aria-label="Menos">−</button><input data-num="o${i}" inputmode="numeric" placeholder="nº" value="${esc(x.dorsal ?? '')}" data-max="99" aria-label="Dorsal"><button type="button" data-paso="1" data-for="o${i}" aria-label="Más">+</button></div><input data-nom placeholder="Nombre" value="${esc(x.nombre || '')}" aria-label="Jugador ${i + 1}" autocomplete="off"><button type="button" class="quita" aria-label="Quitar">${ico('x')}</button></div>`;

  // ---------- FOTO ----------
  function pintaFoto() {
    const hay = tieneFoto();
    $('fotoPanel').classList.toggle('oculto', !hay);
    if (!hay) return;
    const f = S.foto, c = S.cs.find(x => x.tipo === 'foto');
    let h = `<div class="seg" role="group" aria-label="Qué foto"><button type="button" data-ft="jugador" aria-pressed="${f.tipo === 'jugador'}">${ico('persona')}Jugador</button><button type="button" data-ft="equipo" aria-pressed="${f.tipo === 'equipo'}">${ico('gente')}Equipo</button><button type="button" data-ft="ninguna" aria-pressed="${f.tipo === 'ninguna'}">${ico('nada')}Sin foto</button></div>`;
    if (f.tipo === 'ninguna') h += `<p class="nota">El diseño se recoloca sin el hueco de la foto${S.datos.escudo ? ' (si queda mucho sitio, va tu escudo)' : ''}.</p>`;
    else {
      const muestra = f.src ? (f.modo === 'recorte' && f.recorte ? f.recorte : f.src) : null;
      h += `<div class="foto-fila"><div class="foto-mini ${f.modo === 'cuadro' ? 'cuadro' : ''}">${muestra ? `<img src="${muestra}" alt="Tu foto">` : ico('camara')}</div><div class="foto-acc">
        <label class="btn ${f.src ? '' : 'pri'}" style="position:relative">${ico('subir')}${f.src ? 'Otra foto' : 'Subir foto'}<input type="file" accept="image/*" id="fotoIn" style="position:absolute;inset:0;opacity:0"></label>
        ${f.tipo === 'equipo' && S.fotoClub && S.fotoClub.src !== f.src ? `<button type="button" class="btn" id="fotoClub">${ico('escudo')}Usar la del club</button>` : ''}</div></div>`;
      if (f.src) h += `<div class="seg" role="group" aria-label="Cómo va la foto" style="margin-top:12px"><button type="button" data-fm="recorte" aria-pressed="${f.modo === 'recorte'}">${ico('tijera')}Recortada</button><button type="button" data-fm="cuadro" aria-pressed="${f.modo === 'cuadro'}">${ico('cuadro')}En un cuadro</button></div>`;
      h += `<p class="nota">${f.src ? (f.modo === 'recorte' ? 'Le quitamos el fondo aquí, en tu móvil.' : 'La foto tal cual, con un marco fino.') : `Si no subes foto, el vídeo sale sin foto. ${c && c.fotoTipo === 'equipo' ? 'Este estilo luce con una foto de grupo.' : ''}`}${c && c.extra ? ' En este diseño la foto va en un hueco libre, detrás de los textos y con la cara a la vista.' : ''}</p>`;
    }
    $('foto').innerHTML = h;
  }
  $('foto').addEventListener('click', async e => {
    const t = e.target.closest('[data-ft]');
    if (t) {
      S.foto.tipo = t.dataset.ft;
      if (S.foto.tipo === 'equipo' && !S.foto.src && S.fotoClub) Object.assign(S.foto, { src: S.fotoClub.src, recorte: S.fotoClub.recorte || null });
      else if (S.foto.tipo === 'jugador' && S.fotoClub && S.foto.src === S.fotoClub.src) Object.assign(S.foto, { src: null, recorte: null });
      cambiado(); return;
    }
    const m = e.target.closest('[data-fm]');
    if (m) { if (m.dataset.fm === 'recorte' && !S.foto.recorte) { abreRecorte(S.foto.src); return; } S.foto.modo = m.dataset.fm; cambiado(); return; }
    if (e.target.closest('#fotoClub')) { Object.assign(S.foto, { src: S.fotoClub.src, recorte: S.fotoClub.recorte || null }); cambiado(); }
  });
  $('foto').addEventListener('change', async e => {
    const i = e.target.closest('#fotoIn'); if (!i || !i.files[0]) return;
    const f = i.files[0]; i.value = '';
    let src;
    try { src = (await Motor.comprimir(f, 1600)).jpg; } catch (er) { toast('No se pudo abrir esa foto. Prueba con otra.'); return; }
    abreRecorte(src);
  });
  // Vista del recorte antes de crear: «Usar así» / «Mejor en un cuadro» / «Otra foto»
  async function abreRecorte(src, alUsar) {
    const tipo = S.foto.tipo === 'equipo' ? 'equipo' : 'jugador';
    const h = abreHoja(`<h2 id="hojaTit">Tu foto recortada</h2><p class="sub">Quitamos el fondo aquí, en tu ${matchMedia('(pointer:coarse)').matches ? 'móvil' : 'ordenador'}. No se envía a nadie.</p>
      <div class="recorte-v" id="rv"><div class="espera">Quitando el fondo…<br><small style="font-weight:500">La primera vez tarda un poco más (se baja el recortador).</small></div></div>
      <div class="pila" id="rAcc"></div>`, { alCerrar: vuelveHerr });
    const fin = (modo, rec) => { Object.assign(S.foto, { src, recorte: rec || S.foto.recorte, modo }); if (S.foto.tipo === 'ninguna') S.foto.tipo = tipo; if (alUsar) alUsar(S.foto); cierraHoja(); cambiado(); };
    const botones = ok => {
      $('rAcc').innerHTML = (ok ? `<button type="button" class="btn pri grande" data-r="usar">${ico('tijera')}Usar así</button>` : '') + `<button type="button" class="btn grande ${ok ? '' : 'pri'}" data-r="cuadro">${ico('cuadro')}${ok ? 'Mejor en un cuadro' : 'Usar en un cuadro'}</button><label class="btn grande" style="position:relative">${ico('subir')}Otra foto<input type="file" accept="image/*" id="rOtra" style="position:absolute;inset:0;opacity:0"></label>`;
    };
    botones(false); $('rAcc').querySelector('[data-r="cuadro"]').classList.remove('pri');
    let rec = null;
    $('rAcc').onclick = ev => { const b = ev.target.closest('[data-r]'); if (!b) return; if (b.dataset.r === 'usar') fin('recorte', rec); else fin('cuadro', rec); };
    $('rAcc').onchange = async ev => { const i = ev.target.closest('#rOtra'); if (!i || !i.files[0]) return; try { const s = (await Motor.comprimir(i.files[0], 1600)).jpg; abreRecorte(s, alUsar); } catch (er) { toast('No se pudo abrir esa foto.'); } };
    const t0 = performance.now();
    try {
      const r = await Motor.recortar(src, tipo);
      rec = r.png; S.ultimoRecorteMs = Math.round(performance.now() - t0);
      if (!$('rv')) return;
      $('rv').innerHTML = `<img src="${rec}" alt="Tu foto sin fondo">`;
      botones(true);
    } catch (er) {
      if (!$('rv')) return;
      const txt = er.codigo === 'sin_persona' ? 'No encuentro a nadie en la foto.' : er.codigo === 'sin_soporte' ? 'Este navegador no puede quitar el fondo.' : 'No se pudo quitar el fondo (¿sin conexión?).';
      $('rv').innerHTML = `<div class="espera" style="color:#ffb8a8">${txt}<br><small style="font-weight:500;color:var(--soft)">Puedes ponerla en un cuadro, tal cual.</small></div>`;
      botones(false);
    }
  }

  // ---------- estilo (recomendados) ----------
  function pintaRecos() {
    const m = S.momento, f = S.formato, fav = Almacen.favoritos();
    let l = recomendados(m, f, 4);
    if (!l.includes(S.pieza.estilo)) l = [S.pieza.estilo, ...l.slice(0, 3)];
    $('recos').innerHTML = `<div class="interruptor" data-confoto role="group" aria-label="Diseños con foto o sin foto"></div><div class="recos">${l.map(e => { const p = piezaDe(e, m, f) || piezaDe(e, m, 'story'); return p ? `<button type="button" class="reco ${p.formato === 'post' ? 'post' : ''}" data-e="${esc(e)}" aria-pressed="${e === S.pieza.estilo}" aria-label="Estilo ${esc(p.nombreEstilo)}"><img loading="lazy" src="${esc(miniDe(p))}" alt=""><span class="fav ${fav.includes(e) ? 'on' : ''}" data-fav="${esc(e)}" role="button" aria-label="Favorito">${ico('estrella')}</span><span class="n">${esc(p.nombreEstilo)}</span></button>` : ''; }).join('')}</div>
      <button type="button" class="btn ver-todos" data-ir="estilos">${ico('grid')}Ver los ${S.estilos.length} estilos</button>`;
    $('estiloSub').textContent = '«' + nomEstilo(S.pieza) + '»';
    pintaInterruptores();
  }
  $('recos').addEventListener('click', e => {
    const fv = e.target.closest('[data-fav]'); if (fv) { e.stopPropagation(); const on = Almacen.cambiaFavorito(fv.dataset.fav); fv.classList.toggle('on', on); toast(on ? 'Guardado en favoritos' : 'Quitado de favoritos'); return; }
    const b = e.target.closest('[data-e]'); if (b) { const p = piezaDe(b.dataset.e, S.momento, S.formato); if (p) eligeAPosta(p); }
  });

  // ---------- más opciones (plegado) ----------
  function pintaMas() {
    const d = S.datos, c = S.club || {};
    let h = '<div class="campos">', n = 0;
    const filaTxt = (k, t, tipo) => { n++; return `<div class="campo ${tipo ? 'medio' : ''}"><label for="m_${k}">${esc(t)}</label><input id="m_${k}" data-mk="${k}" ${tipo === 'num' ? 'inputmode="numeric"' : ''} value="${esc(d[k] ?? '')}" autocomplete="off"></div>`; };
    if (usa('campo') && !PRINCIPALES.includes('campo')) h += filaTxt('campo', PD('Campo'));
    if (usa('comp')) h += filaTxt('comp', 'Competición');
    if (usa('jornada')) h += filaTxt('jornada', 'Jornada', 'num');
    if (usa('categoria')) { n++; const eqs = c.equipos || []; h += `<div class="campo"><label for="m_categoria">Equipo (categoría)</label>${eqs.length ? `<select id="m_categoria" data-mk="categoria"><option value="">—</option>${eqs.map(x => `<option ${x === d.categoria ? 'selected' : ''}>${esc(x)}</option>`).join('')}</select>` : `<input id="m_categoria" data-mk="categoria" value="${esc(d.categoria ?? '')}" placeholder="Ej.: Juvenil A">`}</div>`; }
    if (usa('patrocinador')) { n++; const ps = c.patrocinadores || []; h += `<div class="campo"><label for="m_patrocinador">Patrocinador</label>${ps.length ? `<select id="m_patrocinador" data-mk="patrocinador"><option value="">Sin patrocinador</option>${ps.map(x => `<option ${x === d.patrocinador ? 'selected' : ''}>${esc(x)}</option>`).join('')}</select>` : `<input id="m_patrocinador" data-mk="patrocinador" value="${esc(d.patrocinador ?? '')}">`}</div>`; }
    for (const k of ['mister', 'golDorsal', 'mvpDorsal', 'entraD', 'saleD']) if (usa(k)) h += filaTxt(k, PD(SEM[k]), /D$|Dorsal/.test(k) ? 'num' : null);
    // este vídeo de otro deporte o en otro idioma (clubes con varias secciones); por defecto, lo del club
    n++; h += `<div class="campo medio"><label for="m_deporte">${tt_('Deporte de este vídeo')}</label><select id="m_deporte" data-mk="deporte">${DEPORTES.map(([k, nm]) => `<option value="${k === depClub() ? '' : k}" ${k === vDep() ? 'selected' : ''}>${esc(tt_(nm))}${k === depClub() ? ' ✓' : ''}</option>`).join('')}</select></div>`;
    n++; h += `<div class="campo medio"><label>${tt_('Idioma del vídeo')}</label><div class="seg" role="group" aria-label="${tt_('Idioma del vídeo')}" data-no-t>${[['es', 'Español'], ['ca', 'Català']].map(([k, nm]) => `<button type="button" data-idiv="${k}" aria-pressed="${k === vIdi()}"><i class="band ${k}"></i>${nm}</button>`).join('')}</div></div>`;
    const g = GD(), et = t => (g ? g.etiqueta(t, vDep(), window.Textos ? Textos.idioma() : 'es') : t);
    const ejD = v => (g && v ? g.palabra(v, S.pieza.natal || 'futbol', vDep(), vIdi()) : v), ejO = v => { if (!g || !v) return v; const x = g.ejemplo(v, S.pieza.natal || 'futbol', vDep(), vIdi()); return x !== v || vIdi() !== 'ca' ? x : g.palabra(v, S.pieza.natal || 'futbol', vDep(), 'ca'); };
    const otros = S.cs.filter(x => !x.s && x.clase === 'dato' && x.tipo !== 'color' && x.tipo !== 'escudo' && x.tipo !== 'foto');
    const dis = S.cs.filter(x => x.clase === 'diseno' && x.tipo !== 'color');
    if (otros.length) { h += `<div class="grupo-t">Otros datos de este estilo</div>`; otros.forEach(x => { n++; h += `<div class="campo ${x.tipo === 'numero' || x.tipo === 'fecha' ? 'medio' : ''}"><label for="r_${n}" data-no-t>${esc(et(x.t))}</label><input id="r_${n}" data-raw="${esc(x.id)}" ${x.tipo === 'fecha' ? 'type="date"' : x.tipo === 'numero' ? 'inputmode="numeric"' : ''} value="${esc(S.raw[x.id] ?? '')}" placeholder="${esc(x.tipo === 'fecha' ? '' : ejO(x.ej) ?? '')}" autocomplete="off" data-no-t></div>`; }); }
    if (dis.length) { h += `<div class="grupo-t">Palabras del diseño</div>`; dis.forEach(x => { n++; h += `<div class="campo"><label for="r_${n}" data-no-t>${esc(et(x.t))}</label><input id="r_${n}" data-raw="${esc(x.id)}" value="${esc(S.raw[x.id] ?? '')}" placeholder="${esc(ejD(x.ej) ?? '')}" autocomplete="off" data-no-t></div>`; }); }
    h += '</div>';
    $('masIn').innerHTML = n ? h : '<p class="nota" style="margin:0">Este estilo no tiene más opciones.</p>';
    $('masSub').textContent = n ? n + ' opcionales' : '';
  }
  let tm;
  $('masIn').addEventListener('input', e => {
    const i = e.target;
    if (i.dataset.mk === 'deporte' || i.dataset.mk === 'idioma') { if (i.value) S.datos[i.dataset.mk] = i.value; else delete S.datos[i.dataset.mk]; S.hecho.partido = true; cambiado(); pintaAcciones(); pintaDisenos(); return; }
    if (i.dataset.mk) { const v = i.value.trim(); S.datos[i.dataset.mk] = v === '' ? null : (/jornada|D$|Dorsal/.test(i.dataset.mk) ? +v.replace(/\D/g, '') || null : v); }
    else if (i.dataset.raw) { const v = i.value; if (v === '') delete S.raw[i.dataset.raw]; else S.raw[i.dataset.raw] = v; }
    else return;
    S.resultado = null; guardaUltimo(); marcaHecho('partido'); clearTimeout(tm); tm = setTimeout(previaPronto, 300);
  });

  // =================================================================
  // VISTA PREVIA (fija en escritorio; capa en móvil)
  // =================================================================
  let tp, montando = false, otraVez = false, ventana = null, raf = null;
  function previaPronto() { clearTimeout(tp); tp = setTimeout(previa, 650); }
  function previaAbierta() { return ESCRITORIO() || S.vista === 'crear'; }
  async function previa() {
    if (!S.pieza || !S.cs.length || !previaAbierta()) return;
    if (S.resultado) { muestraResultado(); return; }
    if (montando) { otraVez = true; return; }
    montando = true; $('lienzo').classList.add('carga'); marcaQ = null; pintaMarcaQ();
    const p = S.pieza, fr = $('fr');
    quitaVideo();
    $('lienzo').classList.toggle('post', p.formato === 'post');
    fr.style.width = p.w + 'px'; fr.style.height = p.h + 'px'; escala();
    try {
      const nada = !S.club && !Object.keys(S.datos).some(k => !['c1', 'c2', 'lado'].includes(k)) && !Object.keys(S.raw).length;
      ventana = await Motor.montar(fr, p, datosMotor(), nada); escala();
      if (ventana && ventana.__grada) { ventana.__grada.tl.play(0); sigue(); }
      $('ppNota').textContent = 'Así quedará con tus datos. Pulsa «Crear vídeo» para tenerlo.';
    } catch (e) { $('ppNota').textContent = 'No se pudo enseñar la vista previa, pero puedes crear el vídeo igual.'; }
    montando = false; $('lienzo').classList.remove('carga'); pintaQuitar();
    if (otraVez) { otraVez = false; previa(); }
  }
  function escala() { if (!S.pieza) return; const l = $('lienzo'); $('fr').style.transform = `scale(${l.clientWidth / S.pieza.w})`; }
  addEventListener('resize', () => { escala(); });
  new ResizeObserver(escala).observe($('lienzo'));
  const mmss = s => Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0');
  function sigue() {
    cancelAnimationFrame(raf);
    const paso = () => {
      const v = $('lienzo').querySelector('video');
      let t, dur, jugando;
      if (v) { t = v.currentTime; dur = v.duration || 6.5; jugando = !v.paused; }
      else if (ventana && ventana.__grada) { const tl = ventana.__grada.tl; t = tl.time(); dur = ventana.__grada.dur; jugando = tl.isActive(); }
      else return;
      $('ppT').textContent = mmss(t) + ' / ' + mmss(dur);
      if (!arrastra) $('ppR').value = Math.round(1000 * t / dur);
      $('ppPlay').innerHTML = ico(jugando ? 'pausa' : 'play'); $('ppPlay').setAttribute('aria-label', jugando ? 'Pausar' : 'Reproducir');
      raf = requestAnimationFrame(paso);
    };
    raf = requestAnimationFrame(paso);
  }
  let arrastra = false;
  $('ppR').addEventListener('pointerdown', () => { arrastra = true; });
  addEventListener('pointerup', () => { arrastra = false; });
  $('ppR').addEventListener('input', () => {
    const k = $('ppR').value / 1000, v = $('lienzo').querySelector('video');
    if (v) v.currentTime = k * (v.duration || 6.5);
    else if (ventana && ventana.__grada) { ventana.__grada.tl.pause(); ventana.__grada.tl.seek(k * ventana.__grada.dur); }
  });
  $('ppPlay').onclick = () => {
    const v = $('lienzo').querySelector('video');
    if (v) { if (v.paused) v.play(); else v.pause(); return; }
    if (ventana && ventana.__grada) { const tl = ventana.__grada.tl; if (tl.isActive()) tl.pause(); else { if (tl.progress() >= 1) tl.play(0); else tl.play(); } sigue(); }
    else previa();
  };
  function quitaVideo() { const v = $('lienzo').querySelector('video'); if (v) { v.pause(); URL.revokeObjectURL(v.src); v.remove(); } $('fr').style.visibility = ''; $('ppMas').classList.add('oculto'); $('pp').classList.remove('listo'); $('crearM').classList.add('pri'); }
  function muestraResultado() {
    const it = S.resultado; if (!it) return;
    quitaVideo();
    const v = document.createElement('video'); v.src = URL.createObjectURL(it.blob); v.autoplay = true; v.loop = true; v.muted = true; v.playsInline = true; v.setAttribute('playsinline', '');
    $('lienzo').classList.toggle('post', it.formato === 'post');
    $('lienzo').appendChild(v); $('fr').style.visibility = 'hidden';
    v.play().catch(() => {}); sigue();
    $('ppMas').classList.remove('oculto'); $('pp').classList.add('listo');
    $('crearM').classList.remove('pri');
    $('ppNota').textContent = `¡Listo! ${it.nombre} · tardó ${it.seg} s. Guardado en «Mis vídeos».`;
    pintaQuitar();
  }
  function abrePrevia() { ir('crear'); }
  function cierraPrevia() { /* en móvil la vista previa vive en el editor */ }
  $('ppX').onclick = () => ir('inicio');
  $('ppBajar').onclick = () => { if (S.resultado) descargar(S.resultado.blob, nombreArchivo(S.resultado)); else crear(); };
  $('ppComp').onclick = () => { if (S.resultado) compartir(S.resultado.blob, nombreArchivo(S.resultado)); else crear(); };
  $('ppOtro').onclick = () => { cierraPrevia(); S.otroEstilo = true; ir('estilos'); toast('Elige otro estilo: lo creo con los mismos datos', 3200); };
  $('ppDatos').onclick = () => { cierraPrevia(); ir('crear'); };

  // =================================================================
  // QUITAR ELEMENTOS DE LA PIEZA (15/12/2026)
  // Pasar el ratón marca un elemento; pulsar lo quita (en el móvil: tocar marca, tocar otra vez o «Quitar» lo quita).
  // La lista va en S.datos.ocultos (ids estables del motor) + S.datos.ocultosDe (la pieza): viaja con «Mis vídeos» y el
  // motor la aplica al montar, también en el vídeo que se descarga.
  // =================================================================
  const NOM_TIPO = { texto: 'Texto', imagen: 'Imagen', foto: 'Foto', raya: 'Raya', caja: 'Caja', forma: 'Forma' };
  let marcaQ = null, punteroQ = 'mouse', rafQ = null;
  const ocultosQ = () => (S.pieza && S.datos.ocultosDe === S.pieza.id && Array.isArray(S.datos.ocultos) ? S.datos.ocultos : []);
  const puedeQuitar = () => !!(ventana && ventana.__grada && S.pieza && !S.resultado && !S.creando && !montando);
  const tactil = () => matchMedia('(pointer:coarse)').matches;
  function puntoQ(e) { const r = $('lienzo').getBoundingClientRect(), k = r.width / S.pieza.w; return [(e.clientX - r.left) / k, (e.clientY - r.top) / k]; }
  function pintaMarcaQ() {
    const m = $('marcaQ'), b = $('quitarQ'); if (!m) return;
    m.classList.remove('fantasma');
    const c = marcaQ && puedeQuitar() && Motor.cajaDe(ventana, marcaQ.id);
    $('toqueQ').style.cursor = c ? 'pointer' : '';
    if (!c) { m.hidden = true; b.hidden = true; cancelAnimationFrame(rafQ); rafQ = null; return; }
    const k = $('lienzo').clientWidth / S.pieza.w, x = c.caja.x * k, y = c.caja.y * k, w = c.caja.w * k, h = c.caja.h * k;
    Object.assign(m.style, { left: (x - 4) + 'px', top: (y - 4) + 'px', width: (w + 8) + 'px', height: (h + 8) + 'px' });
    m.hidden = false;
    // en el móvil, un botón «Quitar» pegado a lo marcado (debajo; si no cabe, encima)
    b.hidden = punteroQ === 'mouse';
    if (!b.hidden) {
      const L = $('lienzo'), bw = b.offsetWidth || 90, bh = b.offsetHeight || 36;
      const top = y + h + 10 + bh < L.clientHeight ? y + h + 10 : Math.max(4, y - bh - 10);
      b.style.left = Math.max(4, Math.min(L.clientWidth - bw - 4, x + w / 2 - bw / 2)) + 'px'; b.style.top = top + 'px';
    }
    // lo marcado se mueve con la animación: se sigue mientras esté marcado
    if (!rafQ) { const paso = () => { rafQ = null; if (marcaQ) { pintaMarcaQ(); } }; rafQ = requestAnimationFrame(paso); }
  }
  function ponOcultos(l) {
    if (l.length) { S.datos.ocultos = l; S.datos.ocultosDe = S.pieza.id; } else { delete S.datos.ocultos; delete S.datos.ocultosDe; }
    marcaQ = null;
    // si se estaba viendo el vídeo ya creado, se vuelve a la vista previa con el cambio
    if (S.resultado) { S.resultado = null; previaPronto(); } else if (ventana && ventana.__grada) Motor.ocultar(ventana, l);
    pintaMarcaQ(); pintaQuitar(); guardaUltimo();
  }
  function quitaQ(id) { if (!id || ocultosQ().includes(id)) return; ponOcultos(ocultosQ().concat(id)); }
  function deshacerQ() { const l = ocultosQ(); if (l.length) ponOcultos(l.slice(0, -1)); }
  function nombreQ(id) {
    const c = ventana && ventana.__grada ? Motor.cajaDe(ventana, id) : null;
    if (!c) return { t: tt_('Elemento'), dato: false };
    return c.tipo === 'texto' ? { t: '«' + c.texto + '»', dato: true } : { t: tt_(NOM_TIPO[c.tipo] || 'Elemento'), dato: false };
  }
  function pintaQuitar() {
    const q = $('quitar'); if (!q) return;
    const l = ocultosQ();
    q.classList.toggle('oculto', !S.pieza || (!l.length && !!S.resultado));
    const ayuda = tactil() ? 'Toca algo del diseño para quitarlo.' : 'Pasa el ratón por el diseño y pulsa lo que quieras quitar.';
    q.innerHTML = !l.length ? `<span class="q-ayuda">${ico('tijera')}${esc(tt_(ayuda))}</span>`
      : `<button type="button" class="q-b" data-q="deshacer">${ico('deshacer')}${esc(tt_('Deshacer'))}</button>`
        + (l.length > 1 ? `<button type="button" class="q-b" data-q="todo">${esc(tt_('Restaurar todo'))}</button>` : '')
        + `<div class="q-lista" aria-label="${esc(tt_('Lo que has quitado'))}">${l.map(id => { const n = nombreQ(id); return `<button type="button" class="q-chip" data-q="poner" data-id="${esc(id)}" title="${esc(tt_('Volver a poner'))}"><span ${n.dato ? 'data-no-t' : ''}>${esc(n.t)}</span>${ico('otra')}</button>`; }).join('')}</div>`;
  }
  $('quitar').onclick = e => {
    const b = e.target.closest('[data-q]'); if (!b) return;
    if (b.dataset.q === 'deshacer') deshacerQ();
    else if (b.dataset.q === 'todo') ponOcultos([]);
    else if (b.dataset.q === 'poner') ponOcultos(ocultosQ().filter(x => x !== b.dataset.id));
  };
  // al pasar el ratón por una ficha de lo quitado, se marca (con raya discontinua) dónde estaba
  function fantasmaQ(id) {
    const m = $('marcaQ'), c = id && puedeQuitar() && Motor.cajaDe(ventana, id);
    m.classList.toggle('fantasma', !!c);
    if (!c) { pintaMarcaQ(); return; }
    const k = $('lienzo').clientWidth / S.pieza.w;
    Object.assign(m.style, { left: (c.caja.x * k - 4) + 'px', top: (c.caja.y * k - 4) + 'px', width: (c.caja.w * k + 8) + 'px', height: (c.caja.h * k + 8) + 'px' });
    m.hidden = false;
  }
  $('quitar').addEventListener('pointerover', e => { const b = e.target.closest('[data-q="poner"]'); if (b && e.pointerType === 'mouse') fantasmaQ(b.dataset.id); });
  $('quitar').addEventListener('pointerout', e => { const b = e.target.closest('[data-q="poner"]'); if (b && !b.contains(e.relatedTarget)) fantasmaQ(null); });
  const toqueQ = $('toqueQ');
  toqueQ.addEventListener('pointerdown', e => { punteroQ = e.pointerType || 'mouse'; });
  toqueQ.addEventListener('pointermove', e => {
    if (e.pointerType !== 'mouse') return;
    punteroQ = 'mouse';
    if (!puedeQuitar()) { if (marcaQ) { marcaQ = null; pintaMarcaQ(); } return; }
    const [x, y] = puntoQ(e), h = Motor.elementoEn(ventana, x, y);
    if ((h && h.id) !== (marcaQ && marcaQ.id)) { marcaQ = h; pintaMarcaQ(); }
  });
  toqueQ.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse' && marcaQ) { marcaQ = null; pintaMarcaQ(); } });
  toqueQ.addEventListener('click', e => {
    if (!puedeQuitar()) return;
    const [x, y] = puntoQ(e), h = Motor.elementoEn(ventana, x, y);
    if (punteroQ === 'mouse') { if (h) quitaQ(h.id); return; }
    // dedo: el primer toque marca; el segundo (sobre lo mismo) lo quita
    if (h && marcaQ && h.id === marcaQ.id) quitaQ(h.id);
    else { marcaQ = h; pintaMarcaQ(); }
  });
  $('quitarQ').onclick = e => { e.stopPropagation(); if (marcaQ) quitaQ(marcaQ.id); };
  addEventListener('keydown', e => {
    if ((e.metaKey || e.ctrlKey) && !e.shiftKey && e.key.toLowerCase() === 'z' && !/^(INPUT|TEXTAREA|SELECT)$/.test((document.activeElement || {}).tagName || '') && ocultosQ().length && previaAbierta()) { e.preventDefault(); deshacerQ(); }
    if (e.key === 'Escape' && marcaQ) { marcaQ = null; pintaMarcaQ(); }
  });

  // =================================================================
  // HERRAMIENTAS DEL EDITOR (móvil): cada una abre su panel desde abajo
  // =================================================================
  const HERR = {
    estilo: ['Estilo', () => [$('recosPanel')]],
    datos: ['Datos del partido', () => [$('atajo'), $('entrada2'), $('qmom'), $('datosPanel'), $('mas')]],
    foto: ['Fotos', () => [$('fotoPanel')]],
    colores: ['Colores', () => [$('coloresPanel')]],
    formato: ['Formato', () => [$('coloresPanel')]],
  };
  function abreHerr(k) {
    if (ESCRITORIO()) { const n = HERR[k][1]()[0]; if (n) n.scrollIntoView({ block: 'start', behavior: 'smooth' }); return; }
    S.herr = k; pintaCrear();
    if (k === 'foto' && !tieneFoto()) { toast('Este diseño no tiene sitio para una foto (la cara quedaría tapada). Prueba otro en «Estilo».', 3600); return; }
    if (k === 'formato') { pintaColores('formato'); }
    else if (k === 'colores') pintaColores('colores');
    if (k === 'datos') $('mas').open = false;
    const nodos = HERR[k][1]();
    abreHojaCon(HERR[k][0], nodos, { alCerrar: () => { S.herr = null; } });
    document.querySelectorAll('.herr-b button').forEach(b => b.classList.toggle('on', b.dataset.h === k));
  }
  // al cerrar una hoja de editar dato, se vuelve a la herramienta en la que estaba
  const vuelveHerr = () => { if (!ESCRITORIO() && S.herr) { const k = S.herr; setTimeout(() => abreHerr(k), 60); } };
  $('herr').querySelector('.herr-b').onclick = e => { const b = e.target.closest('[data-h]'); if (b) abreHerr(b.dataset.h); };
  function pintaColores(modo) {
    const d = S.datos, c = S.club || {}, fijo = S.pieza && S.pieza.colorFijo;
    $('coloresPanel').querySelector('h3').textContent = modo === 'formato' ? 'Formato' : 'Colores';
    if (modo === 'formato') {
      const hay = f => !!piezaDe(S.pieza.estilo, S.momento, f) && piezaDe(S.pieza.estilo, S.momento, f).formato === f;
      $('colores').innerHTML = `<div class="pila" style="margin-top:0">${[['story', 'Historia', '9:16 · Stories, Reels y TikTok', 'movil'], ['post', 'Post', '4:5 · Publicación del muro', 'post']].map(([f, n, t, ic]) => `<button type="button" class="btn grande ${S.formato === f ? 'pri' : ''}" data-fmt="${f}">${ico(ic)}${n}<small style="font-weight:500;opacity:.8">${hay(f) ? t : 'con otro estilo'}</small></button>`).join('')}</div>`;
      return;
    }
    $('colores').innerHTML = `${fijo ? '<p class="nota" style="margin-top:0">Este estilo tiene sus propios colores: el cambio se nota poco.</p>' : ''}
      <div class="pila" style="margin-top:0"><button type="button" class="btn grande ${!d.colorPropio ? 'pri' : ''}" data-col="club"><span class="puntos" style="border:0;padding:0"><i style="background:${esc(c.c1 || '#12a150')}"></i><i style="background:${esc(c.c3 || '#fff')}"></i><i style="background:${esc(c.c2 || '#003016')}"></i></span>Los de mi club</button></div>
      <p class="nota">O prueba otros solo para este vídeo:</p><div class="paleta" style="margin-top:8px">${PALETA.map(([a, b, z, n]) => `<button type="button" style="--a:${a};--b:${z}" data-pal="${a},${b},${z}" aria-label="${n}" class="${d.colorPropio && d.c1 === a ? 'on' : ''}"></button>`).join('')}</div>`;
  }
  $('colores').onclick = e => {
    const f = e.target.closest('[data-fmt]'); if (f) { cambiaFormato(f.dataset.fmt); cierraHoja(); return; }
    const k = e.target.closest('[data-col]'); if (k) { delete S.datos.colorPropio; aplicaClub(); pintaColores('colores'); cambiado(); return; }
    const b = e.target.closest('[data-pal]'); if (!b) return;
    const [a, z, y] = b.dataset.pal.split(','); Object.assign(S.datos, { c1: a, c3: z, c2: y, colorPropio: true }); pintaColores('colores'); cambiado();
  };

  // ---------- vídeos gratis y Pro (sin cobrar todavía) ----------
  const esPro = () => Almacen.cuenta().pro;
  const quedan = () => Math.max(0, GRATIS - Almacen.cuenta().hechos);
  const puedeCrear = () => esPro() || quedan() > 0;
  function pintaGratis() {
    const n = quedan(), t = esPro() ? '' : n ? `Te queda${n > 1 ? 'n' : ''} ${n} vídeo${n > 1 ? 's' : ''} gratis` : 'Ya usaste tus vídeos gratis';
    $('gratisE').textContent = t; $('gratisMenu').textContent = t; $('gratisM').textContent = esPro() ? '' : n ? `${n} gratis` : 'Hazte Pro';
  }
  // Comprobación del código Pro, aislada: cuando haya cobro de verdad, aquí se pregunta al servidor de pagos.
  async function comprobarCodigo(codigo) {
    const c = String(codigo || '').trim().toUpperCase();
    if (c === 'GRADA-PRUEBA' && /[?&]prueba=1\b/.test(location.search)) return true;
    return false;
  }
  $('gratisM').onclick = () => { if (!puedeCrear()) muro(); };
  function muro() {
    const h = abreHoja(`<div class="muro"><h2 id="hojaTit" style="padding:0">Hazte Pro</h2><p class="sub">Ya has hecho tus ${GRATIS} vídeos gratis. Tus vídeos siguen en «Mis vídeos» y puedes verlos y descargarlos.</p>
      <div class="precio">9,99 €<small> /mes</small></div>
      <ul><li>${ico('estrella')}Vídeos ilimitados</li><li>${ico('grid')}Todos los estilos, con tu escudo y tus colores</li><li>${ico('cambio')}Cancela cuando quieras</li></ul>
      <div class="pila"><button type="button" class="btn pri grande" id="mPagar" ${PAGO_URL ? '' : 'disabled aria-disabled="true"'}>${PAGO_URL ? 'Hazte Pro · ' + PRECIO : 'Muy pronto'}</button></div>
      <form class="codigo" id="mCod"><label class="sr" for="mCodI">Tengo un código</label><input id="mCodI" placeholder="Tengo un código" autocomplete="off" autocapitalize="characters"><button class="btn" type="submit">Activar</button></form>
      <p class="nota" id="mNota">La vista previa es siempre gratis.</p></div>`);
    h.querySelector('#mPagar').onclick = () => { if (PAGO_URL) window.open(PAGO_URL, '_blank', 'noopener'); };
    h.querySelector('#mCod').onsubmit = async e => {
      e.preventDefault(); const v = h.querySelector('#mCodI').value;
      if (await comprobarCodigo(v)) { Almacen.ponPro(v.trim().toUpperCase()); pintaGratis(); cierraHoja(); toast('¡Ya eres Pro! Vídeos ilimitados.'); }
      else { const n = h.querySelector('#mNota'); n.textContent = 'Ese código no vale. Revísalo.'; n.classList.add('mal'); }
    };
  }

  // =================================================================
  // CREAR EL VÍDEO
  // =================================================================
  const FASES = [['preparar', 0, 0.1], ['fotogramas', 0.1, 0.9], ['sonido', 0.9, 0.96], ['guardar', 0.96, 1]];
  const TXT_FASE = { preparar: 'Preparando letras, escudos y foto', fotogramas: 'Montando las escenas', sonido: 'Añadiendo el sonido', guardar: 'Terminando el vídeo' };
  function faseDe(n) {
    n = String(n || '').toLowerCase();
    if (/son|audio/.test(n)) return 'sonido';
    if (/guard|listo/.test(n)) return 'guardar';
    if (/^fotos$/.test(n)) return 'fotogramas';
    return 'preparar';
  }
  $('crearBtn').onclick = $('crearM').onclick = () => crear();
  async function crear(opt = {}) {
    if (S.creando) { toast('Ya estoy creando uno. Espera un momento.'); return; }
    const huellaAhora = () => { try { return (S.pieza && S.pieza.id) + '|' + JSON.stringify(datosMotor()); } catch (e) { return String(Math.random()); } };
    if (S.resultado && S.huellaHecha === huellaAhora()) { toast('Este ya está creado. Descárgalo o compártelo; si cambias algo, se crea otro.', 4000); return; } // no gastar otro vídeo gratis en uno repetido
    if (!S.pieza) await ponMomento(momentoDelDia());
    const f = faltan();
    if (f.length) { if (S.vista !== 'crear') ir('crear'); if (!ESCRITORIO()) abreHerr('datos'); marcaFaltan(f); return; }
    if (!puedeCrear()) { muro(); return; }
    const p = S.pieza, datos = datosMotor();
    const huella = p.id + '|' + JSON.stringify(datos);
    S.otroEstilo = false;
    if (S.vista !== 'crear') ir('crear');
    cierraHoja();
    quitaVideo();
    const caja = document.createElement('div'); caja.className = 'prog';
    caja.innerHTML = `<div class="pc">0<small>%</small></div><div class="barra-p"><i></i></div><div class="fase">Empezando…</div><div class="eta">Calculando el tiempo…</div><p class="aviso">No cierres esta pestaña. Se hace en tu ${matchMedia('(pointer:coarse)').matches ? 'móvil' : 'ordenador'}: no se envía nada.</p>`;
    $('lienzo').appendChild(caja);
    const pc = caja.querySelector('.pc'), bar = caja.querySelector('.barra-p i'), fase = caja.querySelector('.fase'), eta = caja.querySelector('.eta');
    const t0 = performance.now(); let total = 0;
    S.creando = { p, pct: 0 }; $('crearBtn').disabled = $('crearM').disabled = true; $('puntoCrear').classList.remove('oculto');
    let lock = null; try { lock = await navigator.wakeLock.request('screen'); } catch (e) { /* nada */ }
    Almacen.marcaCreando({ pieza: p.id, t: Date.now() });
    const avisoSalir = e => { e.preventDefault(); e.returnValue = ''; };
    addEventListener('beforeunload', avisoSalir);
    const pinta = (fn, fr, txtF) => {
      const F = FASES.find(x => x[0] === faseDe(fn));
      const v = Math.max(total, F[1] + (F[2] - F[1]) * Math.max(0, Math.min(1, +fr || 0))); total = v;
      const n = Math.min(99, Math.floor(v * 100));
      pc.innerHTML = n + '<small>%</small>'; bar.style.width = (v * 100).toFixed(1) + '%';
      fase.textContent = TXT_FASE[F[0]] + (F[0] === 'fotogramas' && /^\d+\/\d+$/.test(txtF || '') ? ' · ' + txtF : '');
      const pasado = (performance.now() - t0) / 1000;
      if (v > 0.12 && pasado > 1.2) { const falta = Math.max(1, Math.round(pasado / v * (1 - v))); eta.textContent = falta > 50 ? `Faltan unos ${Math.round(falta / 60) || 1} min` : `Faltan unos ${falta} s`; }
      S.creando.pct = n; $('puntoCrear').textContent = n + '%';
    };
    try {
      const r = await Motor.crearVideo({ pieza: p, datos, alProgreso: pinta, calidad: opt.calidad });
      const blob = r && r.blob;
      if (!blob || !blob.size) throw new Error('El vídeo ha salido vacío');
      const seg = Math.round((performance.now() - t0) / 1000);
      const item = { id: 'v' + Date.now(), fecha: Date.now(), pieza: p.id, estilo: p.estilo, nombre: nomEstilo(p), momento: p.momento, formato: p.formato, datos: Object.assign({}, S.datos), raw: Object.assign({}, S.raw), blob, seg, dur: r.duracion || 6.5, fotos: r.fotos || null };
      if (r.url) URL.revokeObjectURL(r.url); // el motor devuelve también un enlace al vídeo: aquí no se usa y retendría el vídeo en memoria
      S.resultado = item; S.huellaHecha = huella; pintaPasos();
      Almacen.sumaHecho(); pintaGratis();
      // las listas se guardan solas: rivales y jugadores usados
      if (S.datos.rival) Almacen.recuerda('rivales', S.datos.rival);
      Almacen.recuerda('jugadores', [S.datos.mvp, S.datos.goleador, S.datos.entra, S.datos.sale, ...(S.datos.goles || []).map(g => String(g.nombre || '').replace(/\s*\(\d+\)$/, '')), ...(S.datos.once || []).map(x => x.nombre)].filter(Boolean));
      if (r.fotos && r.fotos.aviso) toast(r.fotos.aviso, 4000);
      caja.remove(); fiesta(); muestraResultado(); pintaCrear();
      poster(blob).then(img => { item.poster = img; return Almacen.guardaVideo(item); }).then(ok => { if (ok === false) toast('No he podido guardarlo en «Mis vídeos». Descárgalo para no perderlo.', 4000); pintaUltimos(); });
    } catch (e) {
      caja.remove();
      const er = amable(e);
      const h = abreHoja(`<div class="err-ico">${ico('alerta')}</div><h2 id="hojaTit">${esc(er.tit)}</h2><p class="sub">${esc(er.txt)}</p><div class="pila">${er.tipo === 'memoria' ? `<button type="button" class="btn pri grande" data-err="baja">Probar en calidad más baja</button>` : ''}<button type="button" class="btn ${er.tipo === 'memoria' ? '' : 'pri'} grande" data-err="otra">${ico('otra')}Reintentar</button><button type="button" class="btn grande" data-err="cerrar">Cerrar</button></div>`);
      h.onclick = ev => { const b = ev.target.closest('[data-err]'); if (!b) return; cierraHoja(); if (b.dataset.err === 'baja') crear({ calidad: 'baja' }); if (b.dataset.err === 'otra') crear(opt); };
    } finally {
      S.creando = null; $('crearBtn').disabled = $('crearM').disabled = false; $('puntoCrear').classList.add('oculto');
      Almacen.marcaCreando(null); removeEventListener('beforeunload', avisoSalir);
      if (lock) lock.release().catch(() => {});
    }
  }
  function amable(e) {
    const m = String(e && e.message || e).toLowerCase(), c = e && e.codigo;
    if (c === 'navegador' || /webcodecs|videoencoder|h\.264|no puede (crear|codificar)|not supported/.test(m)) return { tipo: 'navegador', tit: 'Este navegador no puede crear el vídeo', txt: 'Prueba con Chrome o con Safari actualizado. Tus datos se quedan guardados aquí.' };
    if (c === 'memoria' || /memor|cort|crash|allocation|quota|out of/.test(m)) return { tipo: 'memoria', tit: 'Se cortó a medias', txt: 'El móvil se ha quedado sin memoria. Prueba en calidad más baja: en Instagram se ve igual de bien.' };
    return { tipo: 'otro', tit: 'No hemos podido crear el vídeo', txt: 'Vuelve a intentarlo. Tus datos siguen aquí, no se ha perdido nada.' };
  }
  const nombreArchivo = it => `grada-${it.momento}-${new Date(it.fecha).toISOString().slice(0, 10)}.mp4`;
  function descargar(blob, nombre) {
    const a = document.createElement('a'), u = URL.createObjectURL(blob); a.href = u; a.download = nombre; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 60000);
    toast('Descargando el vídeo');
  }
  async function compartir(blob, nombre) {
    const file = new File([blob], nombre, { type: 'video/mp4' });
    if (navigator.canShare && navigator.canShare({ files: [file] })) {
      try { await navigator.share({ files: [file], title: 'Vídeo del partido' }); }
      catch (e) { if (e.name !== 'AbortError') descargar(blob, nombre); }
    } else { descargar(blob, nombre); toast('Este navegador no deja compartir archivos: lo he descargado', 3600); }
  }
  function poster(blob) {
    return new Promise(ok => {
      const v = document.createElement('video'), url = URL.createObjectURL(blob);
      v.muted = true; v.playsInline = true; v.preload = 'auto'; v.src = url;
      const fin = r => { URL.revokeObjectURL(url); ok(r); };
      v.onloadedmetadata = () => { v.currentTime = Math.max(0, (v.duration || 1) * 0.8); };
      v.onseeked = () => { try { const c = document.createElement('canvas'); c.width = 270; c.height = Math.round(270 * v.videoHeight / v.videoWidth); c.getContext('2d').drawImage(v, 0, 0, c.width, c.height); fin(c.toDataURL('image/jpeg', 0.72)); } catch (e) { fin(null); } };
      v.onerror = () => fin(null); setTimeout(() => fin(null), 6000);
    });
  }
  function fiesta() {
    if (matchMedia('(prefers-reduced-motion:reduce)').matches) return;
    const c = $('fiesta'), g = c.getContext('2d'); c.width = innerWidth; c.height = innerHeight;
    const ps = Array.from({ length: 70 }, () => ({ x: innerWidth / 2, y: innerHeight * 0.55, vx: (Math.random() - 0.5) * 12, vy: -Math.random() * 13 - 4, r: Math.random() * 360, c: ['#ff4d2e', '#f3f1ec', '#ff8a5c', '#25d366'][Math.random() * 4 | 0] }));
    let t = 0; (function paso() { g.clearRect(0, 0, c.width, c.height); ps.forEach(p => { p.x += p.vx; p.y += p.vy; p.vy += 0.45; p.r += 9; g.save(); g.translate(p.x, p.y); g.rotate(p.r * Math.PI / 180); g.fillStyle = p.c; g.fillRect(-4, -2, 8, 4); g.restore(); }); if (++t < 70) requestAnimationFrame(paso); else g.clearRect(0, 0, c.width, c.height); })();
  }

  // =================================================================
  // ESTILOS (galería secundaria)
  // =================================================================
  function pintaEstilos() {
    if (!S.pieza) return;
    const m = S.filtro = S.filtro || S.momento, f = S.formato, fav = Almacen.favoritos();
    $('estFil').innerHTML = `<div class="seg" style="flex:none;grid-auto-columns:auto"><button type="button" data-f="story" aria-pressed="${f === 'story'}">Historia</button><button type="button" data-f="post" aria-pressed="${f === 'post'}">Post</button></div>` +
      ['final', 'dia', 'once', 'gol', 'mvp', ...OTROS_M].filter(x => S.piezas.some(p => p.momento === x && p.formato === f)).map(x => `<button type="button" class="chip" data-fil="${x}" aria-pressed="${x === m}">${nomM(x)}</button>`).join('');
    const todos = S.estilos.map(e => S.piezas.find(p => p.estilo === e && p.momento === m && p.formato === f)).filter(p => p && valeAlineacion(p));
    const recos = recomendados(m, f, 4), favs = todos.filter(p => fav.includes(p.estilo) && !recos.includes(p.estilo));
    const tarjeta = p => `<button type="button" class="tarjeta ${p.id === S.pieza.id ? 'sel' : ''}" data-id="${esc(p.id)}" aria-label="Estilo ${esc(p.nombreEstilo)}"><img loading="lazy" decoding="async" src="${esc(miniDe(p))}" alt="">${videoMuestra(p) ? `<video muted loop playsinline preload="none" data-src="${esc(videoMuestra(p))}" aria-hidden="true"></video>` : ''}${p.id === S.pieza.id ? '<span class="tag">Elegido</span>' : ''}${avisoEjemplo(p) ? `<span class="ej">${avisoEjemplo(p)}</span>` : ''}<span class="fav ${fav.includes(p.estilo) ? 'on' : ''}" data-fav="${esc(p.estilo)}" role="button" aria-label="Favorito">${ico('estrella')}</span><span class="pie-t">${esc(p.nombreEstilo)}</span></button>`;
    const rej = l => `<div class="rejilla ${f === 'post' ? 'post' : ''}">${l.map(tarjeta).join('')}</div>`;
    $('estCont').innerHTML = `<div class="secc">${tt_('Recomendados para')} «${nomM(m)}»</div>${rej(recos.map(e => todos.find(p => p.estilo === e)).filter(Boolean))}${favs.length ? `<div class="secc">Tus favoritos</div>${rej(favs)}` : ''}<div class="secc">Todos (${todos.length})</div>${rej(todos.filter(p => !recos.includes(p.estilo)))}`;
    $('estSub').textContent = `${S.estilos.length} estilos. Todos se adaptan a tu escudo y tus colores. Toca la estrella para guardar tus favoritos.`;
    observaVideos(); pintaInterruptores();
    // que se vea el momento elegido (en el móvil la fila de momentos se sale de la pantalla)
    // la fila de momentos empieza por su principio (en el móvil va en varias líneas: no hay nada cortado)
    $('estFil').scrollLeft = 0;
  }
  $('estFil').onclick = e => {
    const fb = e.target.closest('[data-f]'); if (fb) { cambiaFormato(fb.dataset.f); setTimeout(pintaEstilos, 50); return; }
    const b = e.target.closest('[data-fil]'); if (b) { S.filtro = b.dataset.fil; pintaEstilos(); }
  };
  $('estCont').addEventListener('click', async e => {
    const fv = e.target.closest('[data-fav]'); if (fv) { e.stopPropagation(); const on = Almacen.cambiaFavorito(fv.dataset.fav); fv.classList.toggle('on', on); toast(on ? 'Guardado en favoritos' : 'Quitado de favoritos'); return; }
    const t = e.target.closest('.tarjeta'); if (!t) return;
    const p = S.porId.get(t.dataset.id); if (!p) return;
    await eligeAPosta(p);
    if (S.otroEstilo) { ir('crear'); crear(); } else { toast('«' + p.nombreEstilo + '» elegido'); ir('crear'); }
  });
  const vis = new Set(); let rt;
  // Muestras en vídeo: como mucho 2 cargadas en el móvil (4 en el ordenador). El resto se descarga del todo
  // (sin src): en iPhone, decenas de vídeos cargados a la vez llenan la memoria y la página se cuelga.
  const io = new IntersectionObserver(es => { es.forEach(e => { if (e.isIntersecting) vis.add(e.target); else { vis.delete(e.target); descarga(e.target); } }); clearTimeout(rt); rt = setTimeout(reparteVideos, 250); }, { threshold: 0.6 });
  function descarga(v) { v.pause(); if (v.getAttribute('src')) { v.classList.remove('on'); v.removeAttribute('src'); v.load(); } }
  function observaVideos() { document.querySelectorAll('.tarjeta video').forEach(descarga); vis.clear(); io.disconnect(); document.querySelectorAll('.tarjeta video').forEach(v => io.observe(v)); }
  function reparteVideos() {
    const todos = document.querySelectorAll('.tarjeta video');
    if (S.vista !== 'estilos' || document.hidden) { todos.forEach(descarga); return; }
    const toca = [...vis].filter(v => v.isConnected).slice(0, ESCRITORIO() ? 4 : 2);
    todos.forEach(v => { if (!toca.includes(v)) descarga(v); });
    toca.forEach(v => { if (!v.getAttribute('src')) { v.addEventListener('loadeddata', () => v.classList.add('on'), { once: true }); v.preload = 'auto'; v.src = v.dataset.src; } v.play().catch(() => {}); });
  }
  document.addEventListener('visibilitychange', () => { reparteVideos(); reparteI(); });

  // =================================================================
  // MIS VÍDEOS
  // =================================================================
  const fechaCorta = t => { const d = new Date(t), h = new Date(); return (d.toDateString() === h.toDateString() ? tt_('Hoy') : d.toLocaleDateString(loc(), { day: 'numeric', month: 'short' })) + ' · ' + d.toLocaleTimeString(loc(), { hour: '2-digit', minute: '2-digit' }); };
  let MIS = [];
  async function pintaMis() {
    $('maxV').textContent = Almacen.MAX_VIDEOS;
    MIS = await Almacen.videos();
    $('mis').innerHTML = MIS.length ? MIS.map(v => `<button type="button" class="vid" data-v="${v.id}">${v.poster ? `<img src="${v.poster}" alt="">` : ''}<span class="dur">${ico('play')}0:${String(Math.round(v.dur || 6)).padStart(2, '0')}</span><span class="pie"><b>${esc(nomM(v.momento))}${v.datos && v.datos.rival ? ' · ' + (v.datos.gf != null && v.datos.gc != null ? esc(v.datos.gf) + '-' + esc(v.datos.gc) + ' ' : 'vs ') + esc(corto(v.datos.rival)) : ''}</b>${esc(v.nombre || '')} · ${fechaCorta(v.fecha)}</span></button>`).join('')
      : `<div class="vid ph" style="grid-column:1/-1;aspect-ratio:auto;padding:30px">Aún no has creado ningún vídeo.<br><button type="button" class="btn pri" data-ir="crear" style="margin-top:14px">Crear mi primer vídeo</button></div>`;
  }
  $('mis').addEventListener('click', e => { const b = e.target.closest('[data-v]'); if (b) abreVideo(b.dataset.v); });
  async function abreVideo(id) {
    const it = (await Almacen.videos()).find(x => x.id === id); if (!it) return;
    const url = URL.createObjectURL(it.blob);
    const h = abreHoja(`<h2 id="hojaTit">${esc(nomM(it.momento))}</h2><p class="sub">${esc(it.nombre)} · ${fechaCorta(it.fecha)}</p><video src="${url}" autoplay muted loop playsinline controls style="width:100%;max-height:56vh;border-radius:14px;background:#000"></video>
      <div class="pp-acc"><button type="button" class="btn" data-a="bajar">${ico('down')}Descargar</button><button type="button" class="btn pri" data-a="compartir">${ico('share')}Compartir</button></div>
      <div class="pp-mas"><button type="button" class="btn" data-a="usar">${ico('otra')}Duplicar</button><button type="button" class="btn" data-a="borrar">${ico('borra')}Borrar</button></div>`, { alCerrar: () => URL.revokeObjectURL(url) });
    h.onclick = async ev => {
      const a = ev.target.closest('[data-a]'); if (!a) return;
      if (a.dataset.a === 'bajar') descargar(it.blob, nombreArchivo(it));
      if (a.dataset.a === 'compartir') compartir(it.blob, nombreArchivo(it));
      if (a.dataset.a === 'usar') { const p = S.porId.get(it.pieza); S.datos = Object.assign({}, it.datos); S.raw = Object.assign({}, it.raw || {}); if (p) await ponPieza(p); cierraHoja(); ir('crear'); toast('Duplicado: cambia lo que quieras y crea uno nuevo.'); }
      if (a.dataset.a === 'borrar') { if (a.dataset.seguro) { await Almacen.borraVideo(it.id); cierraHoja(); pintaMis(); pintaUltimos(); toast('Vídeo borrado'); } else { a.dataset.seguro = '1'; a.innerHTML = ico('borra') + '¿Seguro? Otra vez'; a.style.color = 'var(--o)'; } }
    };
  }

  // =================================================================
  // MI CLUB (y primera vez)
  // =================================================================
  // «En color» (15/12/2026): el escudo entero, sin fondo. Solo sale si el recorte es limpio (r.colorLimpio). Las plantillas
  // siguen usando la de una tinta (la tiñen con máscaras); la de color va en el escudo grande de las piezas «Sin foto».
  const NOM_ESC = { color: 'En color', auto: 'Dibujo', invertido: 'Al revés', claro: 'Lo blanco', negativo: 'Sin lo negro', silueta: 'Silueta' };
  async function eligeEscudo(file, ops, alElegir, color) {
    ops.classList.remove('oculto'); ops.style.setProperty('--c1', color || (S.club && S.club.c1) || '#12a150');
    ops.innerHTML = '<span style="grid-column:1/-1;font-size:14px;color:var(--soft)">Pasando el escudo a una tinta…</span>';
    try {
      const r = await Motor.escudo(file), o = r.opciones || r;
      const ks = Object.keys(NOM_ESC).filter(k => o[k] && (k !== 'color' || r.colorLimpio));
      // por defecto «En color» si el recorte es limpio; elegir una de una tinta = una tinta en todas partes
      const rec = r.colorLimpio && o.color ? 'color' : r.recomendada;
      ops.innerHTML = ks.map(k => `<div><button type="button" data-op="${k}" style="background-image:url('${o[k]}')" aria-label="${NOM_ESC[k]}"></button><small>${NOM_ESC[k]}${k === rec ? ' ★' : ''}</small></div>`).join('');
      ops.onclick = ev => { const b = ev.target.closest('[data-op]'); if (!b) return; ops.querySelectorAll('button').forEach(x => x.classList.toggle('on', x === b)); const k = b.dataset.op; alElegir(k === 'color' ? o[r.recomendada] : o[k], k === 'color' ? o.color : null); };
      const bRec = ops.querySelector(`[data-op="${rec}"]`) || ops.querySelector('[data-op]'); if (bRec) bRec.click();
    } catch (err) { ops.innerHTML = '<span style="grid-column:1/-1;font-size:14px;color:#ffb8a8">No se pudo leer el escudo. Sube otra imagen (mejor PNG o una captura nítida).</span>'; }
  }
  // formulario de club: completo (Mi club) o mínimo (primera vez)
  function htmlClub(c, minimo) {
    const col = (id, v, n) => `<div><span class="color"><input type="color" id="${id}" value="${esc(v)}" aria-label="${n}"></span><div class="color-l">${n}</div></div>`;
    let h = `<div class="caja-c"><div class="campos">
      <div class="campo"><label for="cNom">Nombre del club</label><input id="cNom" maxlength="28" value="${esc(c.nombre || '')}" placeholder="Por ejemplo: CF Pradera" autocomplete="organization"></div>
      <div class="campo"><label>Colores <em style="font-style:normal;color:var(--mute)">(toca una muestra)</em></label><div class="paleta" id="cPal">${PALETA.map(([a, b, z, n]) => `<button type="button" style="--a:${a};--b:${z}" data-pal="${a},${b},${z}" aria-label="${n}" title="${n}" class="${a === c.c1 ? 'on' : ''}"></button>`).join('')}</div>
       <div class="colores" style="margin-top:10px">${col('cC1', c.c1 || '#12a150', 'Principal')}${col('cC3', c.c3 || '#ffffff', 'Segundo')}${col('cC2', c.c2 || '#003016', 'Oscuro')}</div></div>
      <div class="campo"><label>Deporte</label><div class="deportes" id="cDep" role="group" aria-label="Deporte">${DEPORTES.map(([k, nm, ic]) => `<button type="button" data-dep="${k}" aria-pressed="${(c.deporte || 'futbol') === k}">${ico(ic)}<span>${esc(nm)}</span></button>`).join('')}</div>
       <p class="nota" style="margin:6px 0 0">Cambia fondos, jugador de ejemplo y palabras (GOL, PUNTOS…).</p></div>
      <div class="campo"><label>Idioma de la web y de los vídeos</label><div class="seg" id="cIdi" role="group" aria-label="Idioma">${[['es', 'Español'], ['ca', 'Català']].map(([k, nm]) => `<button type="button" data-idi="${k}" aria-pressed="${(c.idioma || (window.Textos ? Textos.idioma() : 'es')) === k}" data-no-t><i class="band ${k}"></i>${nm}</button>`).join('')}</div></div>
      <div class="campo"><label>Escudo <em style="font-style:normal;color:var(--mute)">(foto, captura o PNG: lo pasamos a una tinta)</em></label><label class="subir"><input type="file" accept="image/*" id="cEsc"><span id="cEscV">${htmlEscudo(c.escudo ? c : null, 48)}</span><span><b id="cEscT">${c.escudo ? 'Cambiar escudo' : 'Subir escudo'}</b>Se guarda aquí, no en internet</span></label><div class="ops oculto" id="cOps"></div></div>`;
    if (!minimo) h += `
      <div class="campo medio"><label for="cCorto">Nombre corto</label><input id="cCorto" maxlength="16" value="${esc(c.corto && c.corto !== corto(c.nombre) ? c.corto : '')}" placeholder="${esc(c.nombre ? corto(c.nombre) : 'Pradera')}"></div>
      <div class="campo medio"><label for="cSiglas">Siglas</label><input id="cSiglas" maxlength="6" value="${esc(c.siglas || '')}" placeholder="CFP"></div>
      <div class="campo medio"><label for="cRedes">Redes</label><input id="cRedes" maxlength="30" value="${esc(c.redes || '')}" placeholder="@tuclub"></div>
      <div class="campo medio"><label for="cMister">Entrenador</label><input id="cMister" maxlength="24" value="${esc(c.mister || '')}" placeholder="J. Gómez"></div>
      <div class="campo"><label for="cCampo">${PD('Vuestro campo', c.deporte || 'futbol')}</label><input id="cCampo" maxlength="40" value="${esc(c.campo || '')}" placeholder="${PD('Campo Municipal', c.deporte || 'futbol')}"></div>`;
    h += `</div></div>`;
    if (!minimo) h += `
      <div class="caja-c"><h2>Equipos del club</h2><p class="nota" style="margin:-6px 0 10px">Alevín, Juvenil A, Femenino… Eliges uno arriba, junto al nombre del club.</p><div class="etiquetas" id="cEqs"></div><div class="anade"><input id="cEqN" maxlength="24" placeholder="Ej.: Juvenil A" aria-label="Nuevo equipo"><button type="button" class="btn" id="cEqA">${ico('mas')}Añadir</button></div></div>
      <div class="caja-c"><h2>Jugadores</h2><p class="nota" style="margin:-6px 0 10px">Se apuntan solos al crear vídeos. Luego los eliges con un toque.</p><div class="etiquetas" id="cJugs"></div><div class="anade"><input id="cJugN" maxlength="24" placeholder="Ej.: Marín" aria-label="Nuevo jugador"><button type="button" class="btn" id="cJugA">${ico('mas')}Añadir</button></div></div>
      <div class="caja-c"><h2>Patrocinadores</h2><div class="etiquetas" id="cPats"></div><div class="anade"><input id="cPatN" maxlength="30" placeholder="Ej.: Panadería La Espiga" aria-label="Nuevo patrocinador"><button type="button" class="btn" id="cPatA">${ico('mas')}Añadir</button></div></div>
      <div class="caja-c"><h2>Foto del equipo</h2><p class="nota" style="margin:-6px 0 10px">Se guarda aquí (comprimida) para no subirla cada vez. Sale cuando eliges «Equipo» en la foto.</p><div class="foto-fila" style="margin:0"><div class="foto-mini" id="cFotoV">${S.fotoClub ? `<img src="${S.fotoClub.recorte || S.fotoClub.src}" alt="Foto del equipo">` : ico('gente')}</div><div class="foto-acc"><label class="btn" style="position:relative">${ico('subir')}${S.fotoClub ? 'Cambiar la foto' : 'Subir foto del equipo'}<input type="file" accept="image/*" id="cFoto" style="position:absolute;inset:0;opacity:0"></label>${S.fotoClub ? `<button type="button" class="btn" id="cFotoB">${ico('borra')}Quitar</button>` : ''}</div></div></div>`;
    h += `<div class="pila"><button type="button" class="btn pri grande" id="cGuarda">${minimo ? 'Empezar' : 'Guardar mi club'}</button>${minimo ? '<button type="button" class="btn grande" id="cLuego">Ahora no</button>' : ''}</div>`;
    if (!minimo) h += `<p class="nota">¿Compartes el móvil? <button type="button" id="cBorra" style="color:var(--o);font-weight:700;min-height:44px">Borrar mis datos de este dispositivo</button></p>`;
    return h;
  }
  let escTmp, escColTmp, eqsTmp, patsTmp;
  function montaClub(cont, minimo) {
    const c = S.club || {};
    escTmp = undefined; escColTmp = undefined; eqsTmp = [...(c.equipos || [])]; patsTmp = [...(c.patrocinadores || (c.patrocinador ? [c.patrocinador] : []))];
    cont.innerHTML = htmlClub(c, minimo);
    const q = s => cont.querySelector(s);
    const pintaEsc = () => { const u = escTmp !== undefined ? escTmp : c.escudo; q('#cEscV').innerHTML = htmlEscudo(u ? { escudo: u, c1: q('#cC1').value } : null, 48); q('#cEscT').textContent = u ? 'Cambiar escudo' : 'Subir escudo'; };
    const etq = (id, l) => { const e = q(id); if (e) e.innerHTML = l.length ? l.map((x, i) => `<span class="chip">${esc(x)}<button type="button" data-quita="${i}" aria-label="Quitar ${esc(x)}">${ico('x')}</button></span>`).join('') : '<span class="nota" style="margin:0">Ninguno todavía.</span>'; };
    etq('#cEqs', eqsTmp); etq('#cPats', patsTmp);
    q('#cPal').onclick = e => { const b = e.target.closest('[data-pal]'); if (!b) return; const [a, z, y] = b.dataset.pal.split(','); q('#cC1').value = a; q('#cC3').value = z; q('#cC2').value = y; q('#cPal').querySelectorAll('button').forEach(x => x.classList.toggle('on', x === b)); pintaEsc(); };
    q('#cC1').oninput = pintaEsc;
    // deporte e idioma: el idioma cambia la web al momento (se guarda con «Guardar»)
    let depTmp = c.deporte || 'futbol', idiTmp = c.idioma || (window.Textos ? Textos.idioma() : 'es');
    q('#cDep').onclick = e => { const b = e.target.closest('[data-dep]'); if (!b) return; depTmp = b.dataset.dep; q('#cDep').querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', x === b)); const l = q('label[for="cCampo"]'); if (l) l.textContent = tt_(PD('Vuestro campo', depTmp)); const i = q('#cCampo'); if (i) i.placeholder = tt_(PD('Campo Municipal', depTmp)); };
    q('#cIdi').onclick = e => { const b = e.target.closest('[data-idi]'); if (!b) return; idiTmp = b.dataset.idi; q('#cIdi').querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', x === b)); if (window.Textos) Textos.pon(idiTmp); pintaIdi(); };
    montaClub.valores = () => ({ deporte: depTmp, idioma: idiTmp });
    q('#cEsc').onchange = async e => { const f = e.target.files[0]; if (!f) return; await eligeEscudo(f, q('#cOps'), (u, col) => { escTmp = u; escColTmp = col || null; pintaEsc(); }, q('#cC1').value); e.target.value = ''; };
    const anade = (inp, lista, id) => { const v = q(inp).value.trim(); if (!v) return; if (!lista.includes(v)) lista.push(v); q(inp).value = ''; etq(id, lista); };
    if (!minimo) {
      const jugs = () => etq('#cJugs', Almacen.lista('jugadores'));
      jugs();
      const anadeJ = () => { const v = q('#cJugN').value.trim(); if (v) { Almacen.recuerda('jugadores', v); q('#cJugN').value = ''; jugs(); } };
      q('#cJugA').onclick = anadeJ; q('#cJugN').onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); anadeJ(); } };
      q('#cJugs').onclick = e => { const b = e.target.closest('[data-quita]'); if (b) { Almacen.olvida('jugadores', Almacen.lista('jugadores')[+b.dataset.quita]); jugs(); } };
      q('#cEqA').onclick = () => anade('#cEqN', eqsTmp, '#cEqs'); q('#cPatA').onclick = () => anade('#cPatN', patsTmp, '#cPats');
      q('#cEqN').onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); anade('#cEqN', eqsTmp, '#cEqs'); } };
      q('#cPatN').onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); anade('#cPatN', patsTmp, '#cPats'); } };
      q('#cEqs').onclick = e => { const b = e.target.closest('[data-quita]'); if (b) { eqsTmp.splice(+b.dataset.quita, 1); etq('#cEqs', eqsTmp); } };
      q('#cPats').onclick = e => { const b = e.target.closest('[data-quita]'); if (b) { patsTmp.splice(+b.dataset.quita, 1); etq('#cPats', patsTmp); } };
      q('#cFoto').onchange = async e => {
        const f = e.target.files[0]; if (!f) return; e.target.value = '';
        try {
          const r = await Motor.comprimir(f, 1600);
          S.foto.tipo = 'equipo';
          abreRecorte(r.jpg, async ft => { S.fotoClub = { id: 'equipo', src: ft.src, recorte: ft.recorte || null, blob: r.blob }; await Almacen.guardaFoto({ id: 'equipo', blob: r.blob, recorte: ft.recorte || null }); toast('Foto del equipo guardada'); montaClub(cont, minimo); });
        } catch (er) { toast('No se pudo abrir esa foto'); }
      };
      if (q('#cFotoB')) q('#cFotoB').onclick = async () => { await Almacen.borraFoto('equipo'); S.fotoClub = null; montaClub(cont, minimo); };
      q('#cBorra').onclick = () => {
        const h = abreHoja(`<h2 id="hojaTit">¿Borrar tus datos?</h2><p class="sub">Se borran tu club, tu escudo, la foto, tus listas y tus vídeos de este dispositivo. No se puede deshacer.</p><div class="pila"><button type="button" class="btn pri grande" id="bSi">Sí, borrar todo</button><button type="button" class="btn grande" id="bNo">No</button></div>`);
        h.querySelector('#bNo').onclick = cierraHoja;
        h.querySelector('#bSi').onclick = async () => { for (const v of await Almacen.videos()) await Almacen.borraVideo(v.id); await Almacen.borraFoto('equipo'); try { localStorage.clear(); } catch (e) { /* nada */ } location.reload(); };
      };
    } else q('#cLuego').onclick = () => { $('bienv').classList.add('oculto'); try { sessionStorage.setItem('grada_v2_luego', '1'); } catch (e) { /* navegador sin guardado */ } tutQuizas(S.vista === 'crear' ? 'editor' : 'inicio'); };
    q('#cGuarda').onclick = () => {
      const nombre = q('#cNom').value.trim();
      if (!nombre) { q('#cNom').focus(); toast('Pon el nombre de tu club'); return; }
      const v = s => (q(s) ? q(s).value.trim() : '');
      const viejo = S.club || {};
      const red = v('#cRedes');
      S.club = Object.assign({}, viejo, { nombre, corto: v('#cCorto') || corto(nombre), c1: q('#cC1').value, c2: q('#cC2').value, c3: q('#cC3').value, escudo: escTmp !== undefined ? escTmp : viejo.escudo || null, escudoColor: escTmp !== undefined ? escColTmp : viejo.escudoColor || null }, montaClub.valores());
      if (window.Textos) Textos.pon(S.club.idioma);
      pintaIdi();
      if (S.datos.deporte === S.club.deporte) delete S.datos.deporte;
      if (S.datos.idioma === S.club.idioma) delete S.datos.idioma;
      if (!minimo) Object.assign(S.club, { siglas: v('#cSiglas'), redes: red && !red.startsWith('@') ? '@' + red : red, campo: v('#cCampo'), mister: v('#cMister'), equipos: eqsTmp, patrocinadores: patsTmp });
      delete S.club.patrocinador;
      if (S.equipo && !(S.club.equipos || []).includes(S.equipo)) S.equipo = null;
      // si no cabe, primero se quita la versión en color (la de una tinta es la que usan todas las plantillas)
      if (!Almacen.guardaClub(S.club) && S.club.escudoColor) { S.club.escudoColor = null; }
      if (!Almacen.guardaClub(S.club)) { S.club.escudo = null; Almacen.guardaClub(S.club); toast('Guardado, pero el escudo no cabía en este dispositivo', 3600); }
      else toast(minimo ? '¡Listo! Ya puedes crear tu primer vídeo.' : 'Guardado. Sale solo en todos tus vídeos.');
      for (const k of CLAVES_CLUB) if (viejo[k] && S.datos[k] === viejo[k]) delete S.datos[k];
      delete S.datos.patrocinador;
      aplicaClub(); pintaBarClub(); guardaUltimo(); S.resultado = null; pintaAcciones(); pintaDisenos();
      if (minimo) { $('bienv').classList.add('oculto'); ir('inicio'); }
      else ir('inicio');
      previaPronto();
    };
  }
  function pintaClub() { montaClub($('clubForm'), false); }
  function bienvenida() {
    const b = $('bienv'); b.classList.remove('oculto');
    b.innerHTML = `<div class="bienv-in"><a class="logo" href="../index.html"><i></i><span class="pila-l"><b>GRADA</b><span>STUDIO</span></span></a><h1>Tu club,<em>una sola vez</em></h1><p>Nombre, colores y escudo. Lo guardamos aquí y sale solo en todos tus vídeos.</p><div id="bienvForm"></div></div>`;
    montaClub($('bienvForm'), true);
  }

  // =================================================================
  // ARRANQUE
  // =================================================================
  async function arranca() {
    try { await Motor.listo; }
    catch (e) { abreHoja(`<div class="err-ico">${ico('alerta')}</div><h2 id="hojaTit">No se pudo cargar el generador</h2><p class="sub">Revisa tu conexión y vuelve a abrir la página.</p><div class="pila"><button type="button" class="btn pri grande" onclick="location.reload()">Volver a cargar</button></div>`, { sinCerrar: true }); return; }
    S.piezas = Motor.piezas(); S.piezas.forEach(p => S.porId.set(p.id, p));
    S.estilos = [...new Set(S.piezas.map(p => p.estilo))];
    $('nEst').textContent = Math.floor(S.estilos.length / 10) * 10 + '+';
    S.club = Almacen.club(); S.conFoto = Almacen.conFoto();
    if (S.club && S.club.idioma && window.Textos && Textos.idioma() !== S.club.idioma) Textos.pon(S.club.idioma);
    pintaIdi();
    if (S.club && S.club.patrocinador && !S.club.patrocinadores) S.club.patrocinadores = [S.club.patrocinador];
    const u = Almacen.ultimo();
    if (u) { if (u.datos) S.datos = u.datos; if (u.estilos) S.estiloElegido = u.estilos; if (u.equipo) S.equipo = u.equipo; if (u.foto) Object.assign(S.foto, u.foto); }
    try { const f = await Almacen.foto('equipo'); if (f && f.blob) { const src = await new Promise(ok => { const r = new FileReader(); r.onload = () => ok(r.result); r.readAsDataURL(f.blob); }); S.fotoClub = { id: 'equipo', src, recorte: f.recorte || null }; } } catch (e) { /* sin foto */ }
    if (S.foto.tipo === 'equipo' && S.fotoClub) Object.assign(S.foto, { src: S.fotoClub.src, recorte: S.fotoClub.recorte });
    if (!S.foto.src && S.foto.tipo !== 'ninguna') S.foto.tipo = S.foto.tipo || 'jugador';
    pintaBarClub();
    let p = u && S.porId.get(u.pieza);
    if (p) await ponPieza(p); else await ponMomento(momentoDelDia());
    if (u && u.raw && p && u.pieza === p.id) S.raw = u.raw;
    S.momentoInicio = S.momento;
    pintaAcciones(); pintaUltimos();
    $('promoImg').src = (S.piezas.find(x => x.estilo === 'gol2' && x.formato === 'story') || S.piezas[0]).mini;
    ir('inicio');
    const luego = (() => { try { return sessionStorage.getItem('grada_v2_luego'); } catch (e) { return null; } })();
    if (!S.club && !luego && !/[?&]sinBienvenida/.test(location.search)) bienvenida();
    const c = Almacen.creando();
    if (c && Date.now() - c.t < 3600e3) { Almacen.marcaCreando(null); toast('La última vez se cortó a medias (falta de memoria). Prueba otra vez: tus datos siguen aquí.', 5000); }
    window.__grada = { S, videoDe, videoMuestra, crear, procesa, ir, ponMomento, ponPieza, abreRecorte, abrePrevia, momentoDelDia, cambiado };
  }
  let anchoEra = ESCRITORIO();
  addEventListener('resize', () => { const e = ESCRITORIO(); if (e !== anchoEra) { anchoEra = e;  if (!e) $('pp').classList.remove('abierta'); previaPronto(); } });
  arranca();
})();
