/* Grada V2 · entiende.js
   Saca los datos de un partido de una frase en español o en catalán (escrita o dictada), SIN IA y sin servidor.
   También dice de qué deporte habla (R.deporte) y en qué idioma (R.idioma).
   Uso:  Entiende.frase("Hemos ganado 3-1 al Ribera, Marín 2 y Ruiz, MVP Marín", {club:"CF Pradera"})
   Devuelve una ficha. Lo que no entiende se queda vacío (null o []): nunca se inventa.
   Funciona en el navegador (window.Entiende) y en Node (require). */
(function (root) {
  'use strict';

  // ---------- utilidades ----------
  const NUM = { cero: 0, uno: 1, dos: 2, tres: 3, cuatro: 4, cinco: 5, seis: 6, siete: 7, ocho: 8, nueve: 9, diez: 10,
    doce: 12, trece: 13, catorce: 14, quince: 15, dieciseis: 16, diecisiete: 17, dieciocho: 18, diecinueve: 19, veinte: 20,
    veintiuno: 21, veintidos: 22, veintitres: 23, veinticuatro: 24, veinticinco: 25, veintiseis: 26, veintisiete: 27,
    veintiocho: 28, veintinueve: 29, treinta: 30, cuarenta: 40, cincuenta: 50, sesenta: 60, setenta: 70, ochenta: 80, noventa: 90 };
  const DECENAS = 'treinta|cuarenta|cincuenta|sesenta|setenta|ochenta|noventa';
  const UNIDADES = 'uno|dos|tres|cuatro|cinco|seis|siete|ocho|nueve';

  // Palabras que nunca son parte de un nombre de jugador o club
  const STOP = new Set(('y e o u con en por que el la los las lo a al del de para pero ha han he hemos habeis fue fueron es era ' +
    'gol goles golazo golazos golito marco marcaron marca metio metieron hizo hicieron anoto anotaron mvp hoy ayer manana tarde noche ' +
    'partido partidazo partidos sabado domingo lunes martes miercoles jueves viernes minuto minutos min doblete triplete hat trick poker ' +
    'despues antes primera segunda parte descanso final finalmente ganamos ganado gana ganan perdimos perdido pierde empatamos empatado empate ' +
    'victoria derrota jugador jugadores mejor campo estadio casa fuera domicilio vamos va jugamos juega jugaremos contra ante vs frente resultado ' +
    'buenas buenos hola dias saludos gracias equipo chavales chicos chicas crack cracks enhorabuena vamoos vamos muy bien mal otro otra uno una un ' +
    'su sus nuestro nuestra nuestros mi mis tu tus nos se le les me te asi tambien ademas luego ya aun todavia hasta segun sin sobre tras entre ' +
    'pp propia puerta penalti penalty falta cabeza tiro remate jornada liga copa amistoso torneo alineacion once titular titulares convocatoria convocados ' +
    'entra sale cambio cambios sustitucion por favor porfa porfavor pls plis video vídeo hacer haz hazme podeis puedes quiero queremos foto fotos ' +
    'estadisticas posesion tiros corners asistencia asistencias como esta estan este estos aqui alli no si x vs.').split(/\s+/));
  const PREFIJOS = new Set('cf cd ud sd ad ce ue fc rcd sad cp ca ac cfi efb ef cb bm fs cv ch cbm ab ae hc cph chp club deportivo deportiva atletico real union sociedad'.split(' '));
  const SIGLAS = new Set('cf cd ud sd ad ce ue fc rcd sad cp ca ac cfi efb ef cb bm fs cv ch cbm ab ae hc cph chp'.split(' '));

  const sinTilde = c => {
    const n = c.normalize('NFD')[0];
    const l = n.toLowerCase();
    return l.length === 1 ? l : n;
  };

  // Mayúsculas de nombre: "marin" -> "Marin", "CD RIBERA" -> "CD Ribera"
  function capital(t) {
    if (!t) return t;
    return t.split(/\s+/).map((w, i) => {
      const b = [...w].map(sinTilde).join('');
      if (SIGLAS.has(b)) return w.toUpperCase();
      if (i > 0 && /^(de|del|la|las|los|y)$/.test(b)) return w.toLowerCase();
      if (w === w.toLowerCase() || w === w.toUpperCase()) return w.charAt(0).toUpperCase() + w.slice(1).toLowerCase();
      return w;
    }).join(' ');
  }

  // Parte importante del nombre de un club: "CF Pradera" -> "pradera"
  function nucleo(nombre) {
    if (!nombre) return '';
    const ws = [...nombre].map(sinTilde).join('').split(/[^a-z0-9ñ]+/).filter(Boolean);
    const r = ws.filter(w => !PREFIJOS.has(w) && w !== 'de' && w !== 'del');
    return (r.length ? r : ws).join(' ');
  }

  // ---------- preparar el texto ----------
  // orig: el texto con sus mayúsculas; base: igual pero en minúsculas y sin tildes, CON LA MISMA LONGITUD,
  // así lo que se encuentra en base se recorta tal cual de orig.
  function preparar(texto) {
    let o = String(texto || '')
      .replace(/[\u{1F000}-\u{1FFFF}☀-➿️‍]/gu, ' ')
      .replace(/[’´`‘]/g, "'").replace(/[–—]/g, '-').replace(/[“”«»]/g, '"')
      .replace(/\r/g, '').replace(/[ \t]+/g, ' ');
    let b = [...o].map(sinTilde).join('');
    if (b.length !== o.length) { o = [...o].map(c => (sinTilde(c).length === 1 ? c : ' ')).join(''); b = [...o].map(sinTilde).join(''); }
    const pon = (i, j, txt) => {
      txt = String(txt);
      o = o.slice(0, i) + txt + o.slice(j);
      b = b.slice(0, i) + txt + b.slice(j);
    };
    // "hat trick", "hat-trick" -> una palabra
    for (const m of [...b.matchAll(/hat[\s-]?trick/g)]) pon(m.index, m.index + m[0].length, 'triplete'.padEnd(m[0].length));
    // números en letra -> cifras (de derecha a izquierda para no mover posiciones pendientes)
    const re = new RegExp('\\b(?:(' + DECENAS + ')(?: y (' + UNIDADES + '))?|(cero|uno|dos|tres|cuatro|cinco|seis|siete|ocho|nueve|diez|doce|trece|catorce|quince|dieciseis|diecisiete|dieciocho|diecinueve|veinte|veinti(?:uno|dos|tres|cuatro|cinco|seis|siete|ocho|nueve))|(once)|(un)(?= gol\\b)|(una)(?= y (?:media|cuarto)|\\b(?!\\s+(?:victoria|derrota|pena|parte|jornada))))\\b', 'g');
    const hits = [];
    let m;
    while ((m = re.exec(b))) {
      let v = null;
      if (m[1]) v = NUM[m[1]] + (m[2] ? NUM[m[2]] : 0);
      else if (m[3]) v = NUM[m[3]];
      else if (m[4]) {
        // "once" solo es 11 si va con un marcador, un minuto o una hora
        const antes = b.slice(Math.max(0, m.index - 14), m.index), despues = b.slice(m.index + 4, m.index + 14);
        if (/(\d|a|minuto|min|las)\s*$/.test(antes) && !/(el|nuestro|vuestro|su|este|del)\s*$/.test(antes) || /^\s*(a|-)\s*\d/.test(despues)) v = 11;
      } else if (m[5]) v = 1;
      else if (m[6]) {
        const antes = b.slice(Math.max(0, m.index - 6), m.index);
        if (/la\s*$/.test(antes)) v = 1;
      }
      if (v !== null) hits.push([m.index, m.index + m[0].length, v]);
    }
    for (let k = hits.length - 1; k >= 0; k--) pon(hits[k][0], hits[k][1], hits[k][2]);
    // dictado por voz: «hemos ganado 4 2» / «quedado 42» / «empatado 22» -> marcador «4-2»
    const VERBO = '(?:ganad\\w*|ganamos|perdid\\w*|perdimos|empatad\\w*|empatamos|quedad\\w*|quedamos|acabad\\w*|acabamos|terminad\\w*|terminamos|resultado|final|vamos|ganando|perdiendo|empatando)';
    let mv = new RegExp('\\b' + VERBO + '\\s+(?:por\\s+)?(\\d{1,3})\\s+(\\d{1,3})\\b(?!\\s*(?:\'|min|h\\b|horas|de la|a\\s+\\d|-))', 'i').exec(b);
    if (mv) { const i = mv.index + mv[0].length - mv[2].length - 1; pon(i, i + 1, '-'); }
    else if ((mv = new RegExp('\\b' + VERBO + '\\s+(?:por\\s+)?(\\d)(\\d)\\b(?!\\s*(?:-|a\\s+\\d|x|:|\'|min|puntos|h\\b|horas))', 'i').exec(b))) {
      const i = mv.index + mv[0].length - 1; pon(i, i, '-');
    }
    // dictado sin comas: «goles de marin 2 ruiz y pol» -> «marin 2, ruiz y pol»
    for (const m2 of [...b.matchAll(/\b([a-z]{3,}) (\d{1,2}) (?!(?:a|y|e|o|de|del|en|al|el|la|los|las|con|contra|goles?|min\w*|puntos?|horas?|h|partidos?|asist\w*)\b)(?=[a-z]{3,})/g)].reverse()) {
      if (/^(?:jornada|las?|minuto|min|dorsal|numero|ganad\w*|perdid\w*|empatad\w*|quedad\w*|ganamos|perdimos|vamos)$/.test(m2[1])) continue;
      const i = m2.index + m2[1].length + 1 + m2[2].length; pon(i, i, ',');
    }
    return { o, b };
  }

  // Lee un nombre (jugador o club) a partir de la posición i. Para en palabras vacías, cifras o signos.
  function leeNombre(T, i, max = 3, opt = {}) {
    const { o, b } = T;
    const re = /[\p{L}][\p{L}'.]*/uy;
    let p = i, palabras = [], ini = -1, fin = i;
    while (palabras.length < max) {
      while (p < b.length && b[p] === ' ') p++;
      if (p >= b.length) break;
      re.lastIndex = p;
      const m = re.exec(b);
      if (!m) break;
      const w = m[0].replace(/\.$/, '');
      const conector = /^(de|del)$/.test(w);
      if (conector) {
        // "UD Peñas de Arriba": solo si la palabra siguiente va en mayúscula
        const sig = /^\s*([\p{L}])/u.exec(o.slice(p + m[0].length));
        if (!palabras.length || !sig || sig[1] === sig[1].toLowerCase()) break;
      } else if (STOP.has(w) && !(opt.siglas && SIGLAS.has(w))) break;
      if (!conector && w.length < 2 && !SIGLAS.has(w)) break;
      if (ini < 0) ini = p;
      palabras.push(w);
      p += m[0].length;
      if (!conector) fin = p;
      if (opt.siglas && SIGLAS.has(w)) max++;
    }
    while (palabras.length && /^(de|del)$/.test(palabras[palabras.length - 1])) palabras.pop();
    if (ini < 0 || !palabras.length) return null;
    const txt = o.slice(ini, fin).replace(/\.$/, '').trim();
    if (!txt) return null;
    return { texto: capital(txt), ini, fin };
  }

  const DIAS = { lunes: 'Lunes', martes: 'Martes', miercoles: 'Miércoles', jueves: 'Jueves', viernes: 'Viernes', sabado: 'Sábado', domingo: 'Domingo', hoy: 'Hoy', manana: 'Mañana' };
  const MESES = 'enero febrero marzo abril mayo junio julio agosto septiembre setiembre octubre noviembre diciembre'.split(' ');

  // ---------- catalán y deporte (fase 2, 13/12/2026) ----------
  // La frase en catalán se pasa a castellano palabra a palabra (solo palabras de la lista: los nombres no se tocan)
  // y luego se lee con el mismo código. El deporte sale de palabras como «básquet», «canasta», «balonmano», «sets».
  const llano = t => [...String(t || '')].map(sinTilde).join('');
  const CA_FUERTE = /\b(onze|anem|anam|minut|guanyant|perdent|empatant|hem|guanyat|guanyem|guanya|perdut|perdem|empatat|empatem|gols|golas|golejador\w*|partit|descans|avui|dema|ahir|dissabte|diumenge|dilluns|dimarts|dimecres|dijous|divendres|amb|cistell\w*|punts|alineacio|canvi|surt|juguem|ens|dels|tambe|molt|millor|golejada|remuntada|setmana|pavello|lliga)\b/g;
  function esCatala(t) {
    const b = llano(t).toLowerCase();
    const n = (b.match(CA_FUERTE) || []).length + (/\b(?:d|l)'\p{L}/u.test(b) ? 1 : 0) + (/\s i\s/.test(' ' + b + ' ') ? 1 : 0);
    return n >= 1;
  }
  // [catalán (sin tildes, minúsculas), castellano]; primero las frases largas
  const CA_FR = [
    ['ens han guanyat', 'nos han ganado'], ['ens van guanyar', 'nos ganaron'], ['ens han golejat', 'nos golearon'], ['ens han empatat', 'nos han empatado'],
    ['hem guanyat', 'hemos ganado'], ['hem perdut', 'hemos perdido'], ['hem empatat', 'hemos empatado'], ['hem jugat', 'hemos jugado'],
    ['va marcar', 'marco'], ['van marcar', 'marcaron'], ['ha marcat', 'ha marcado'], ['han marcat', 'han marcado'], ['ha fet', 'hizo'], ['han fet', 'hicieron'],
    ['va fer', 'hizo'], ['va ser', 'fue'], ['ha estat', 'ha sido'], ['per part d\'ells', 'por parte de ellos'], ['per ells', 'por ellos'], ['d\'ells', 'de ellos'],
    ['els seus', 'los suyos'], ['el seu', 'el suyo'], ['fora de casa', 'fuera de casa'], ['a casa del', 'en casa del'], ['a casa de', 'en casa de'],
    ['a casa', 'en casa'], ['al seu camp', 'en su campo'], ['al camp del', 'en el campo del'], ['al camp de', 'en el campo de'], ['al descans', 'al descanso'],
    ['primera part', 'primera parte'], ['segona part', 'segunda parte'], ['mitja part', 'media parte'], ['cap de setmana', 'fin de semana'],
    ['de la tarda', 'de la tarde'], ['del mati', 'de la manana'], ['de la nit', 'de la noche'], ['a les', 'a las'], ['i mitja', 'y media'], ['i quart', 'y cuarto'],
    ['el millor', 'el mejor'], ['millor jugador', 'mejor jugador'], ['jugador del partit', 'jugador del partido'], ['en propia porta', 'en propia puerta'],
    ['propia porta', 'propia puerta'], ['fora de joc', 'fuera de joc'], ['dema passat', 'pasado manana'], ['onze inicial', 'once inicial'], ['a domicili', 'a domicilio'],
    ['futbol sala', 'futbol sala'], ['gol en propia', 'gol en propia'], ['al pavello', 'en el pabellon'], ['al poliesportiu', 'en el polideportivo'], ['al camp', 'en el campo'],
  ];
  const CA_PAL = {
    guanyem: 'ganamos', guanyat: 'ganado', guanya: 'gana', guanyen: 'ganan', guanyar: 'ganar', victoria: 'victoria', perdem: 'perdimos', perdut: 'perdido', perd: 'pierde',
    perdre: 'perder', empatem: 'empatamos', empatat: 'empatado', empat: 'empate', golejada: 'goleada', remuntada: 'remontada', gols: 'goles', golas: 'golazo',
    golassos: 'golazos', golejador: 'goleador', golejadors: 'goleadores', marcat: 'marcado', partit: 'partido', partidas: 'partidazo', partits: 'partidos', minut: 'minuto',
    minuts: 'minutos', descans: 'descanso', part: 'parte', avui: 'hoy', ahir: 'ayer', dema: 'manana', dilluns: 'lunes', dimarts: 'martes', dimecres: 'miercoles',
    dijous: 'jueves', divendres: 'viernes', dissabte: 'sabado', diumenge: 'domingo', gener: 'enero', febrer: 'febrero', marc: 'marzo', maig: 'mayo', juny: 'junio',
    juliol: 'julio', agost: 'agosto', setembre: 'septiembre', novembre: 'noviembre', desembre: 'diciembre', lliga: 'liga', amistos: 'amistoso', torneig: 'torneo',
    amb: 'con', i: 'y', els: 'los', les: 'las', dels: 'de los', als: 'a los', ens: 'nos', hem: 'hemos', tambe: 'tambien', despres: 'despues', abans: 'antes',
    segona: 'segunda', canvi: 'cambio', canvis: 'cambios', surt: 'sale', surten: 'salen', entren: 'entran', alineacio: 'alineacion', titulars: 'titulares',
    convocatoria: 'convocatoria', convocats: 'convocados', estadistiques: 'estadisticas', possessio: 'posesion', tirs: 'tiros', porta: 'puerta', corners: 'corners',
    assistencia: 'asistencia', assistencies: 'asistencias', camp: 'campo', pavello: 'pabellon', poliesportiu: 'polideportivo', juguem: 'jugamos', jugarem: 'jugaremos',
    juga: 'juega', rebem: 'recibimos', visitem: 'visitamos', doblet: 'doblete', triplet: 'triplete', cistella: 'canasta', cistelles: 'canastas', punts: 'puntos',
    anotadors: 'anotadores', basquet: 'basquet', handbol: 'balonmano', voleibol: 'voley', molt: 'muy', be: 'bien', gracies: 'gracias', equip: 'equipo',
    nostre: 'nuestro', nostra: 'nuestra', per: 'por', zero: 'cero', quatre: 'cuatro', cinc: 'cinco', sis: 'seis', vuit: 'ocho', dotze: 'doce', tretze: 'trece',
    catorze: 'catorce', quinze: 'quince', setze: 'dieciseis', disset: 'diecisiete', divuit: 'dieciocho', dinou: 'diecinueve', vint: 'veinte', trenta: 'treinta',
    quaranta: 'cuarenta', cinquanta: 'cincuenta', seixanta: 'sesenta', setanta: 'setenta', vuitanta: 'ochenta', noranta: 'noventa', millor: 'mejor', figura: 'figura',
    penal: 'penalti', falta: 'falta', cap: 'cabeza', xut: 'tiro', jornada: 'jornada', copa: 'copa', contra: 'contra', vs: 'vs', mvp: 'mvp', hola: 'hola', bones: 'buenas',
    entra: 'entra', fins: 'hasta', sense: 'sin', golejat: 'goleado', golejar: 'golear', remuntat: 'remontado', triomf: 'triunfo', aquest: 'este', aquesta: 'esta',
    proper: 'proximo', propera: 'proxima', vinent: 'que viene', anem: 'vamos', anam: 'vamos', guanyant: 'ganando', perdent: 'perdiendo', empatant: 'empatando',
  };
  const UNI_CA = { u: 1, un: 1, una: 1, dos: 2, tres: 3, quatre: 4, cinc: 5, sis: 6, set: 7, vuit: 8, nou: 9 };
  const DEC_CA = { vint: 20, trenta: 30, quaranta: 40, cinquanta: 50, seixanta: 60, setanta: 70, vuitanta: 80, noranta: 90 };
  function catala(texto) {
    let t = String(texto || '').replace(/[’´`‘]/g, "'");
    // apóstrofos: «d'Àlex» → «de Àlex», «l'Olivar» → «el Olivar», «a l'Olivar» → «al Olivar»
    t = t.replace(/\b([aA]) [lL]'(?=\p{L})/gu, '$1l ').replace(/\b([dD])'(?=\p{L})/gu, (m, d) => (d === 'D' ? 'De ' : 'de ')).replace(/\b([lL])'(?=\p{L})/gu, (m, l) => (l === 'L' ? 'El ' : 'el '));
    // «vint-i-u», «trenta-dos» → cifras
    t = t.replace(/\b(vint|trenta|quaranta|cinquanta|seixanta|setanta|vuitanta|noranta)(?:-i-|-)(u|un|una|dos|tres|quatre|cinc|sis|set|vuit|nou)\b/gi, (m, d, u) => String(DEC_CA[llano(d).toLowerCase()] + UNI_CA[llano(u).toLowerCase()]));
    // números que también son palabras («set», «nou», «deu», «u»): solo junto a un marcador («tres a u», «set a dos») o un minut
    t = t.replace(/\b(u|un|set|nou|deu|onze)\b(?=\s+a\s+(?:\d|zero|u\b|un\b|una\b|dos|tres|quatre|cinc|sis|set|vuit|nou|deu|onze))/gi, (m) => ({ u: 'uno', un: 'uno', set: 'siete', nou: 'nueve', deu: 'diez', onze: 'once' })[llano(m).toLowerCase()]);
    t = t.replace(/(\b(?:\d{1,3}|zero|dos|tres|quatre|cinc|sis|vuit|deu)\s+a\s+)(u|un|una|set|nou|deu|onze)\b/gi, (m, a, n) => a + ({ u: 'uno', un: 'uno', una: 'uno', set: 'siete', nou: 'nueve', deu: 'diez', onze: 'once' })[llano(n).toLowerCase()]);
    // la hora: «a les set de la tarda» → «a las 7 de la tarde»
    t = t.replace(/\b(a\s+les|a\s+la)\s+(u|una|dos|tres|quatre|cinc|sis|set|vuit|nou|deu|onze|dotze)\b/gi, (m, a, n) => a + ' ' + ({ u: 1, una: 1, dos: 2, tres: 3, quatre: 4, cinc: 5, sis: 6, set: 7, vuit: 8, nou: 9, deu: 10, onze: 11, dotze: 12 })[llano(n).toLowerCase()]);
    t = t.replace(/\b(minut|min)\s+(set|nou|deu)\b/gi, (m, a, n) => a + ' ' + ({ set: 7, nou: 9, deu: 10 })[llano(n).toLowerCase()]);
    // frases y palabras de la lista (sin tildes, sin distinguir mayúsculas); la primera letra se queda como estaba
    const como = (orig, rep) => (/^\p{Lu}/u.test(orig) ? rep.charAt(0).toUpperCase() + rep.slice(1) : rep);
    for (const [ca, es] of CA_FR) {
      const re = new RegExp('(?<![\\p{L}\\p{N}])' + ca.split(' ').map(w => [...w].map(c => (/[a-z]/.test(c) ? '[' + c + c.toUpperCase() + 'àèéíòóúïüçÀÈÉÍÒÓÚÏÜÇ]' : c.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))).join('')).join('\\s+') + '(?![\\p{L}\\p{N}])', 'gu');
      t = t.replace(re, m => (llano(m).toLowerCase().replace(/\s+/g, ' ') === ca ? como(m, es) : m));
    }
    t = t.replace(/[\p{L}·]+/gu, w => { const k = llano(w).toLowerCase().replace(/·/g, ''); return Object.prototype.hasOwnProperty.call(CA_PAL, k) ? como(w, CA_PAL[k]) : w; });
    return t;
  }
  function deporteDe(texto) {
    const b = llano(texto).toLowerCase();
    // hockey patines (hoquei patins): «hockey», «hoquei», «patines/patins», «stick/estic»
    if (/\b(hockey|hoquei|hoqui|rink hockey)\b|\b(hockey|hoquei) (sobre )?(patines|patins)\b|\b(stick|estic)\b/.test(b)) return 'hockey';
    if (/\b(futbol sala|futsal|f\. ?sala)\b/.test(b)) return 'sala';
    if (/\b(balonmano|handbol|handball)\b/.test(b)) return 'balonmano';
    if (/\b(voley|voleibol|volei|volley|voleyball)\b|\bsets\b|\b(primer|segundo|segon|tercer|quinto|cinque|ultimo|darrer) set\b|\bset \d/.test(b)) return 'voley';
    if (/\b(basket|basquet|baloncesto|canastas?|cistell\w*|triples?|tapon\w*|rebotes?|rebots?|mates?)\b/.test(b)) return 'basket';
    if (/\b(futbol|football|soccer)\b/.test(b)) return 'futbol';
    return null;
  }

  // ---------- la función principal ----------
  function frase(texto, opciones) {
    const op = opciones || {};
    const club = (op.club || '').trim() || null;
    // catalán: se pasa a castellano antes de leer (solo palabras de la lista)
    const deporte = deporteDe(texto);
    const idioma = op.idioma === 'ca' || esCatala(texto) ? 'ca' : 'es';
    // «tres sets a uno» → «tres a uno» (vóley)
    texto = String(texto || '').replace(/\s+sets?\s+(?=a\s)/gi, ' ');
    // parciales de vóley «25-20, 25-18, 25-22» → sets ganados «3-0» (solo si todos son sets válidos: a 25, o a 15 el quinto, por 2)
    texto = texto.replace(/\b\d{1,2}\s*[-–:]\s*\d{1,2}(?:\s*[,;y]?\s+\d{1,2}\s*[-–:]\s*\d{1,2}\b){1,4}/gi, (m) => {
      const S = [...m.matchAll(/(\d{1,2})\s*[-–:]\s*(\d{1,2})/g)].map((x) => [+x[1], +x[2]]);
      const ok = S.length >= 2 && S.every(([a, c], i) => { const w = Math.max(a, c), l = Math.min(a, c), meta = i === 4 ? 15 : 25; return (w === meta && l <= meta - 2) || (w > meta && w - l === 2); });
      if (!ok) return m;
      const g = S.filter(([a, c]) => a > c).length; return g + '-' + (S.length - g);
    });
    if (idioma === 'ca') texto = catala(texto);
    const T = preparar(texto);
    const b = T.b;
    const R = {
      momento: null, local: null, visitante: null, gl: null, gv: null, nosotros: null, casaSupuesta: false,
      goleadores: [], mvp: null, dia: null, fecha: null, hora: null, campo: null, competicion: null, jornada: null,
      once: [], cambio: null, minuto: null, deporte, idioma
    };
    if (!b.trim()) return fin(R);

    // máscara: tapamos horas y fechas para que no parezcan marcadores
    let mk = b;
    const tapa = (i, j) => { mk = mk.slice(0, i) + ' '.repeat(j - i) + mk.slice(j); };

    // --- hora ---
    let m = /\ba las? (\d{1,2})(?:\s*[:.h]\s*(\d{2})| y (media|cuarto))?(?:\s*(?:h|hrs?|horas)\b)?(?:\s*de la (tarde|noche|manana))?/.exec(b) ||
      /\b(\d{1,2})[:h](\d{2})\b(?:\s*de la (tarde|noche|manana))?/.exec(b) ||
      /\b(\d{1,2})\s*(?:h|hrs|horas)\b(?:\s*de la (tarde|noche|manana))?/.exec(b);
    if (m) {
      let h = +m[1], mi = 0, franja = null;
      for (const g of m.slice(2)) {
        if (!g) continue;
        if (/^\d{2}$/.test(g)) mi = +g;
        else if (g === 'media') mi = 30;
        else if (g === 'cuarto') mi = 15;
        else franja = g;
      }
      if ((franja === 'tarde' || franja === 'noche') && h < 12) h += 12;
      else if (!franja && h >= 1 && h <= 8) h += 12;   // «a las 5» en un partido es por la tarde: 17:00
      if (h <= 24 && mi < 60) {
        R.hora = String(h).padStart(2, '0') + ':' + String(mi).padStart(2, '0');
        tapa(m.index, m.index + m[0].length);
      }
    }
    // --- día ---
    m = /\b(?:el |este |esta |proximo |el proximo )?(pasado manana|manana|hoy|lunes|martes|miercoles|jueves|viernes|sabado|domingo)\b/.exec(b);
    // "mañana" solo cuenta como día si no es "de la mañana"
    if (m && m[1] === 'manana' && /de la $/.test(b.slice(0, m.index + (m[0].length - m[1].length)))) m = null;
    let fecha = /\b(\d{1,2})\s*(?:\/|de)\s*(\d{1,2}|enero|febrero|marzo|abril|mayo|junio|julio|agosto|septiembre|setiembre|octubre|noviembre|diciembre)\b/.exec(mk);
    if (fecha && /^\d+$/.test(fecha[2]) && (+fecha[2] > 12 || +fecha[1] > 31)) fecha = null;
    if (m || fecha) {
      const partes = [];
      if (m) partes.push(m[1] === 'pasado manana' ? 'Pasado mañana' : DIAS[m[1]]);
      if (fecha) {
        const mes = /^\d+$/.test(fecha[2]) ? +fecha[2] : MESES.indexOf(fecha[2]) + 1 - (MESES.indexOf(fecha[2]) > 8 ? 1 : 0);
        partes.push(+fecha[1] + '/' + mes);
        tapa(fecha.index, fecha.index + fecha[0].length);
      }
      R.dia = partes.join(' ');
      // fecha exacta (AAAA-MM-DD) contando desde hoy
      const hoy = op.hoy ? new Date(op.hoy) : new Date();
      hoy.setHours(12, 0, 0, 0);
      let f = null;
      if (fecha) {
        const d = +fecha[1], mes = /^\d+$/.test(fecha[2]) ? +fecha[2] : MESES.indexOf(fecha[2]) + 1 - (MESES.indexOf(fecha[2]) > 8 ? 1 : 0);
        f = new Date(hoy.getFullYear(), mes - 1, d, 12);
        if (f < hoy - 864e5 * 2) f.setFullYear(f.getFullYear() + 1);
      } else if (m) {
        const sum = { hoy: 0, manana: 1, 'pasado manana': 2 }[m[1]];
        const dw = ['domingo', 'lunes', 'martes', 'miercoles', 'jueves', 'viernes', 'sabado'].indexOf(m[1]);
        f = new Date(hoy);
        f.setDate(f.getDate() + (sum != null ? sum : (dw - hoy.getDay() + 7) % 7));
      }
      if (f && !isNaN(f)) R.fecha = f.getFullYear() + '-' + String(f.getMonth() + 1).padStart(2, '0') + '-' + String(f.getDate()).padStart(2, '0');
    }
    // --- campo ---
    m = /\ben (?:el |la )?((?:campo|estadio|municipal|polideportivo|ciudad deportiva|complejo|instalaciones|pabellon|camp|nou|sport)\b)/.exec(b);
    if (m && !/^campo del /.test(b.slice(m.index + m[0].length - m[1].length))) {
      const ini = m.index + m[0].length - m[1].length;
      const fin = /[,.;!?\n]| a las | el (?:sabado|domingo|lunes|martes|miercoles|jueves|viernes)| contra | vs | ante | hoy | manana /.exec(b.slice(ini));
      const j = ini + (fin ? fin.index : b.length - ini);
      let t = T.o.slice(ini, j).trim().split(/\s+/).slice(0, 5).join(' ');
      if (t) R.campo = capital(t);
    }
    // --- competición y jornada ---
    m = /\b(?:jornada|j)\s*(\d{1,2})\b/.exec(b);
    if (m) { R.jornada = +m[1]; tapa(m.index, m.index + m[0].length); }
    m = /\b(liga|copa(?: del rey| federacion)?|amistoso|torneo|playoff|play off|supercopa)\b/.exec(b);
    if (m) R.competicion = capital(m[1].replace('play off', 'playoff'));

    // --- quién es "nosotros" ---
    const nuc = nucleo(club);
    const esNuestro = t => !!(nuc && t && (nucleo(t) === nuc || nucleo(t).includes(nuc) || nuc.includes(nucleo(t)) && nucleo(t).length > 3));

    // --- sentido: ganamos / perdimos / empatamos ---
    let sentido = null;
    if (/\b(empat\w*|tablas|igualada)\b/.test(b)) sentido = 'empata';
    if (/\b(ganamos|ganado|hemos ganado|victoria|vencimos|ganar|triunfo|gana|ganan|ganaron|ganando|remontada|remontamos|goleada|goleamos)\b/.test(b)) sentido = 'gana';
    if (/\b(perdimos|perdido|hemos perdido|derrota|caimos|palmamos|perder|perdiendo|pierde|perdemos|nos ganaron|nos han ganado|nos gano|nos golearon)\b/.test(b)) sentido = 'pierde';

    // --- en casa / fuera ---
    let casa = null;
    if (/\b(en casa|recibimos|recibe|recibimos al|en nuestro campo)\b/.test(b) && !/\ben casa del?\b/.test(b)) casa = 'local';
    if (/\b(fuera de casa|a domicilio|visitamos|visita|en casa del?|en su campo|en el campo del|vamos a|jugamos en|salimos a|fuera)\b/.test(b) && !/\bfuera de juego\b/.test(b)) casa = casa || 'visitante';

    // --- rival ---
    let rival = null;
    const reRival = /\b(?:al|a la|contra(?: el| la| los)?|ante(?: el| la)?|frente a(?:l| la)?|vs\.?(?: el| la)?|versus|con(?: el| la)|recibimos al?|visitamos al?|en casa del?|en el campo del|en su campo,? el)\s+/g;
    while ((m = reRival.exec(mk))) {
      const n = leeNombre(T, m.index + m[0].length, 3, { siglas: true });
      if (!n) continue;
      if (esNuestro(n.texto)) continue;
      // "con el" solo vale tras empatar o jugar
      rival = n; break;
    }

    // --- marcador ---
    let gA = null, gB = null, scoreIni = -1, scoreFin = -1, ordenExplicito = null;
    const reScore = /(?<![\d\/:.])(\d{1,3})\s*(?:-|a|x|:)\s*(\d{1,3})(?![\d\/:'h]|\s*(?:'|min|de la))/g;
    while ((m = reScore.exec(mk))) {
      const x = +m[1], y = +m[2];
      if ((x > 30 || y > 30) && !(x >= 15 && y >= 15 && x <= 200 && y <= 200)) continue;   // básquet / balonmano: 103-98, 31-27
      gA = x; gB = y; scoreIni = m.index; scoreFin = m.index + m[0].length; break;
    }
    if (gA === null) {
      m = /\bempat\w*\s+(?:a\s+)?(\d{1,2})\b/.exec(mk) || /\b(\d{1,2})\s+iguales\b/.exec(mk);
      if (m) { gA = gB = +m[1]; scoreIni = m.index; scoreFin = m.index + m[0].length; sentido = 'empata'; }
      else if (/\bempat\w*\s+a\s+0\b|\bempate sin goles\b|\b0 a 0\b/.test(mk)) { gA = gB = 0; sentido = 'empata'; }
    }
    // "Pradera 2 Ribera 1" / "Pradera 2, Ribera 1"
    if (gA === null) {
      const reNN = /([\p{L}][\p{L}' ]{1,30}?)\s+(\d{1,2})\s*[,-]?\s+([\p{L}][\p{L}' ]{1,30}?)\s+(\d{1,2})\b(?!\s*(?:'|min))/gu;
      while ((m = reNN.exec(mk))) {
        const ws1 = m[1].trim().split(/\s+/), ini1 = m.index + m[1].lastIndexOf(ws1[ws1.length - 1]);
        const n1 = leeNombre(T, ini1, 1, { siglas: true }), n2 = leeNombre(T, m.index + m[0].indexOf(m[3], m[1].length + m[2].length), 3, { siglas: true });
        if (!n1 || !n2) continue;
        if (+m[2] > 20 || +m[4] > 20) continue;
        // si son jugadores ("Marín 2, Ruiz 1") no es un marcador: tiene que estar el club o haber un "final"
        if (!(esNuestro(n1.texto) || esNuestro(n2.texto) || /\b(final|resultado|acaba|termina)\b/.test(b))) continue;
        ordenExplicito = { local: n1.texto, visitante: n2.texto };
        gA = +m[2]; gB = +m[4]; scoreIni = m.index; scoreFin = m.index + m[0].length; break;
      }
    }
    // "Pradera 2-1 Ribera": nombre justo antes y después del marcador
    if (gA !== null && !ordenExplicito && scoreIni >= 0) {
      const antes = b.slice(0, scoreIni).replace(/\s+$/, '');
      const wAnt = /([\p{L}]+)$/u.exec(antes);
      if (wAnt && !STOP.has(wAnt[1]) && wAnt[1].length > 2) {
        // retrocede hasta 3 palabras para el nombre local
        let k = wAnt.index, ws = 1;
        while (ws < 3) {
          const p = /([\p{L}]+)\s+$/u.exec(b.slice(0, k));
          if (!p || STOP.has(p[1]) && !SIGLAS.has(p[1])) break;
          k = p.index; ws++;
        }
        const n1 = leeNombre(T, k, 3, { siglas: true });
        const n2 = leeNombre(T, scoreFin, 3, { siglas: true });
        if (n1 && n2 && /^[\s:,]*$/.test(b.slice(n1.fin, scoreIni))) {
          ordenExplicito = { local: n1.texto, visitante: n2.texto };
          if (!rival || rival.ini === n2.ini) rival = null;
        }
      }
    }

    // --- montar local / visitante ---
    if (ordenExplicito) {
      R.local = ordenExplicito.local; R.visitante = ordenExplicito.visitante;
      R.gl = gA; R.gv = gB;
      if (esNuestro(R.local)) { R.nosotros = 'local'; if (club) R.local = club; }
      else if (esNuestro(R.visitante)) { R.nosotros = 'visitante'; if (club) R.visitante = club; }
    } else {
      let nos = null, ellos = null;
      if (gA !== null) {
        if (sentido === 'gana') { nos = Math.max(gA, gB); ellos = Math.min(gA, gB); }
        else if (sentido === 'pierde') { nos = Math.min(gA, gB); ellos = Math.max(gA, gB); }
        else { nos = gA; ellos = gB; }
      }
      const hayPartido = gA !== null || rival || casa || R.hora || R.dia;
      R.nosotros = hayPartido ? casa || 'local' : null;
      R.casaSupuesta = !!hayPartido && !casa;
      const nombreNos = club || null, nombreEllos = rival ? rival.texto : null;
      if (!hayPartido) { /* nada que montar */ }
      else if (R.nosotros === 'local') { R.local = nombreNos; R.visitante = nombreEllos; R.gl = nos; R.gv = ellos; }
      else { R.local = nombreEllos; R.visitante = nombreNos; R.gl = ellos; R.gv = nos; }
    }

    // --- MVP ---
    const reMvp = /\b(?:mvp|m\.v\.p\.?|el mejor|mejor jugador|jugador del partido|figura del partido|la figura)\b(?:\s*(?:del partido|de la jornada|de hoy|del dia))?(?:\s*(?:fue|para|es|ha sido|:|-|el|la|=|pa))*\s*/g;
    let mvpIni = -1;
    while ((m = reMvp.exec(b))) {
      const n = leeNombre(T, m.index + m[0].length, 2);
      if (mvpIni < 0) mvpIni = m.index;
      if (n) { R.mvp = n.texto; break; }
    }
    if (!R.mvp) {
      m = /([\p{L}]{3,})\s+(?:mvp|fue el mejor|el mejor)\b/u.exec(b);
      if (m && !STOP.has(m[1])) { const n = leeNombre(T, m.index, 1); if (n) { R.mvp = n.texto; if (mvpIni < 0 || m.index < mvpIni) mvpIni = m.index; } }
    }

    // --- cambio ---
    m = /\b(?:entra|sale)\s+/.exec(b);
    if (m && /\b(entra|sale)\b[\s\S]*\b(sale|entra|por)\b/.test(b)) {
      const ent = /\bentra\s+/.exec(b), sal = /\bsale\s+/.exec(b), por = /\bentra\s+[\p{L} ]+?\s+por\s+/u.exec(b);
      const e = ent ? leeNombre(T, ent.index + ent[0].length, 2) : null;
      let s = sal ? leeNombre(T, sal.index + sal[0].length, 2) : null;
      if (!s && por) s = leeNombre(T, por.index + por[0].length, 2);
      if (e || s) {
        R.cambio = { entra: e ? e.texto : null, sale: s ? s.texto : null };
        const mm = /(?:min(?:uto)?\.?|en el|al)\s*(\d{1,2})\b|\b(\d{1,2})\s*(?:'|min)/.exec(mk);
        if (mm) R.minuto = +(mm[1] || mm[2]);
      }
    }

    // --- once / alineación ---
    m = /\b(once(?: inicial| titular)?|alineacion|titulares|convocatoria|convocados|11 inicial|11 titular)\b\s*(?:de hoy|para hoy|del partido|de manana|del sabado|del domingo|es|sera)?\s*[:\-]?\s*/.exec(b);
    if (m) {
      let k0 = m.index + m[0].length;
      const dos = /^[^,\n]{0,40}?:\s*/.exec(b.slice(k0));
      if (dos) k0 += dos[0].length;
      const resto = T.o.slice(k0), restoB = b.slice(k0);
      const items = resto.split(/[,;\n]|\s+y\s+|\s+-\s+/);
      let pos = 0;
      const lista = [];
      for (const it of items) {
        const k = restoB.indexOf(it.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').slice(0, 3), pos);
        pos = k >= 0 ? k + it.length : pos;
        let s = it.trim();
        if (!s) continue;
        let dorsal = null;
        let d = /^(\d{1,2})\s*[.)\-:]?\s*(.+)$/.exec(s) || /^(.+?)\s*\(?#?(\d{1,2})\)?$/.exec(s);
        if (d) {
          if (/^\d/.test(d[1])) { dorsal = +d[1]; s = d[2]; } else { dorsal = +d[2]; s = d[1]; }
        }
        s = s.replace(/[.!?]+$/, '').trim();
        const ws = s.split(/\s+/).filter(w => !STOP.has([...w].map(sinTilde).join('')));
        if (!ws.length || ws.length > 3 || /\d/.test(s)) continue;
        lista.push({ dorsal, nombre: capital(ws.join(' ')) });
      }
      if (lista.length >= 3) R.once = lista.slice(0, 18);
    }

    // --- goleadores ---
    R.goleadores = goleadores(T, mk, { rival, scoreFin, mvpIni, esNuestro, puntos: deporte === 'basket' || /\bpuntos\b/.test(b) });

    // --- momento ---
    const hayScore = R.gl !== null;
    const finalPal = /\b(final|resultado|ganamos|ganado|perdimos|perdido|empatamos|empatado|empate|victoria|derrota|termin\w*|acab\w*|vencimos|remontada|goleada|tablas)\b/.test(b);
    if (/\b(descanso|al descanso|primera parte|medio tiempo|entretiempo|media parte)\b/.test(b)) R.momento = 'descanso';
    else if (R.cambio) R.momento = 'cambio';
    else if (R.once.length) R.momento = 'once';
    else if (/\b(estadisticas|posesion|tiros a puerta|corners|corneres)\b/.test(b)) R.momento = 'stats';
    else if (/\b(gol(?:azo)?|go+l+|canasta|triple)\b/.test(b) && /\b(minuto|min|en el \d|vamos|ganando|perdiendo|se adelanta|nos adelantamos|marca|acaba de)\b|\d\s*'/.test(b) && !finalPal) R.momento = 'gol';
    else if (hayScore) R.momento = 'final';
    else if (R.mvp && !R.hora && !R.dia && R.visitante == null && !R.goleadores.length) R.momento = 'mvp';
    else if (/\b(jugamos|juega|jugaremos|partido|previa|dia de partido|matchday|nos vemos|recibimos|visitamos|os esperamos|venid|animar)\b/.test(b) || R.hora || R.dia) R.momento = 'dia';
    else if (R.mvp) R.momento = 'mvp';
    else if (R.goleadores.length) R.momento = 'gol';
    if (R.momento === 'gol' && R.goleadores[0] && R.goleadores[0].minutos.length) R.minuto = R.goleadores[0].minutos[0];
    // en la previa, el rival puede ir sin marcador
    return fin(R);
  }

  // Goleadores: tras "goles de", "marcaron"... o, si no hay palabra, lo que viene tras el rival / el marcador.
  function goleadores(T, mk, ctx) {
    const { b, o } = T;
    let ini = -1, libre = false;
    const reTrig = /\b(?:go+l+(?:es)?(?: nuestros)? de?|goleadores?|anotadores?|maximos? anotador(?:es)?|canastas? de|triples? de|puntos de|marcaron|marco|han marcado|ha marcado|tantos de|anotaron|anoto|golazo(?:s)? de|doblete\s+de|triplete\s+de|poker\s+de|marcan|marca|goles)\b\s*:?\s*/g;
    let m = ctx.desde != null ? null : reTrig.exec(b);
    if (ctx.desde != null) ini = ctx.desde;
    else if (m) {
      ini = m.index;
      // "doblete de X" / "triplete de X": el número va dentro del trozo
      if (!/^(doblete|triplete|poker)/.test(m[0])) ini = m.index + m[0].length;
    } else {
      // sin palabra clave: después del rival o del marcador, lo último que se dijo
      const desde = Math.max(ctx.rival ? ctx.rival.fin : -1, ctx.scoreFin);
      if (desde < 0) return [];
      ini = desde; libre = true;
      // salta verbos y signos: "3-0 ganamos!! marin, ruiz"
      const salto = /^(?:[\s!.,:;¡¿?]+|[\p{L}]+)/u;
      for (let k = 0; k < 6; k++) {
        const s = salto.exec(b.slice(ini));
        if (!s) break;
        if (/\p{L}/u.test(s[0]) && !STOP.has(s[0])) break;
        ini += s[0].length;
      }
    }
    // final del tramo: MVP, punto, exclamación o salto de línea
    let finT = b.length;
    const corte = /\b(?:mvp|m\.v\.p|el mejor|mejor jugador|jugador del partido|figura|la figura)\b|[.!?\n](?!\d)|\bal descanso\b|\b(?:vamos|seguimos)\b/g;
    corte.lastIndex = ini;
    const c = corte.exec(b);
    if (c) finT = c.index;
    if (ctx.mvpIni > ini && ctx.mvpIni < finT) finT = ctx.mvpIni;
    // goles del rival: «por ellos marcó López», «el suyo lo metió López», «de ellos López»
    let delRival = [];
    if (ctx.desde == null) {
      const RIV = /\b(?:por|de|para) (?:ellos|parte (?:del rival|de ellos)|el rival|los rivales)\b|\b(?:el|los) suyos?\b|\bdel rival\b/g;
      RIV.lastIndex = Math.max(0, ini);
      const rm = RIV.exec(b);
      if (rm && !(ctx.mvpIni > ini && rm.index > ctx.mvpIni)) {
        if (rm.index < finT || finT < b.length) {
          let d0 = rm.index + rm[0].length;
          const salta = /^\s*(?:(?:lo|la|los|las|han|ha|que|el|gol|goles|de|:|,)\s+)*(?:marc\w*|meti\w*|anot\w*|hizo|hicieron)?\s*:?\s*/.exec(b.slice(d0));
          if (salta) d0 += salta[0].length;
          delRival = goleadores(T, mk, { ...ctx, desde: d0 }).map(g => ({ ...g, eq: 'rival' }));
          if (rm.index < finT) finT = rm.index;
        }
      }
    }
    const tramoB = b.slice(ini, finT), tramoO = o.slice(ini, finT);
    if (!tramoB.trim()) return delRival;

    // trocear por comas e "y"
    const trozos = [];
    const reSep = /\s*(?:,|;|\/|\+|\by\b|\be\b|\bmas\b)\s*/g;
    let p = 0, s;
    while ((s = reSep.exec(tramoB))) {
      if (s[0].length === 0) { reSep.lastIndex++; continue; }
      trozos.push([p, s.index]); p = s.index + s[0].length;
    }
    trozos.push([p, tramoB.length]);

    const cortos = trozos.length >= 2 && trozos.every(([a, z]) => tramoB.slice(a, z).trim().split(/\s+/).length <= 3);
    const out = [];
    const reNum = /\d{1,2}/g;
    for (const [i0, i1] of trozos) {
      const tb = tramoB.slice(i0, i1), to = tramoO.slice(i0, i1);
      if (!tb.trim()) continue;
      let goles = null;
      const minutos = [];
      // básquet: «Marín 22 puntos» (los puntos de cada uno, sin el límite de 9)
      const pts = /\b(\d{1,3})\s*(?:puntos|pts|ptos)\b/.exec(tb);
      if (pts) goles = +pts[1];
      if (/\bdoblete\b/.test(tb)) goles = 2;
      if (/\btriplete\b/.test(tb)) goles = 3;
      if (/\bpoker\b/.test(tb)) goles = 4;
      let mm;
      const reMin = /(?:\bmin(?:uto)?s?\.?\s*|\ben el\s+|\bal\s+)(\d{1,2})\b|\b(\d{1,2})\s*(?:'|min\b|minutos?\b)/g;
      while ((mm = reMin.exec(tb))) minutos.push(+(mm[1] || mm[2]));
      const sinMin = tb.replace(reMin, ' ').replace(/\b\d{1,3}\s*(?:puntos|pts|ptos)\b/g, ' ');
      // básquet: el número detrás del nombre son sus puntos («Ruiz 15»)
      if (ctx.puntos && goles === null) { const n = /(?<![\d'])\b(\d{1,3})\b(?!\s*(?:'|min))/.exec(sinMin); if (n) goles = +n[1]; }
      mm = /\(?\s*x?\s*(?<!\d)(\d)\s*\)?\s*(?:gol(?:es)?)?\s*$|^\s*(\d)\s+(?:gol(?:es)?\s+)?(?:de\s+)?|\b(\d)\s*gol(?:es)?\b|\bx\s*(\d)\b/.exec(sinMin);
      if (mm && goles === null) { const g = +(mm[1] || mm[2] || mm[3] || mm[4]); if (g >= 1 && g <= 9) goles = g; }
      // número suelto alto sin marca de minuto -> minuto
      if (goles === null) {
        reNum.lastIndex = 0; let n;
        while ((n = reNum.exec(sinMin))) { const v = +n[0]; if (v > 9 && v <= 120) minutos.push(v); }
      }
      // nombre: la primera palabra que no es vacía
      let nombre = null;
      if (/\b(pp|en propia|propia puerta|autogol)\b/.test(tb)) nombre = 'En propia';
      else {
        const reW = /[\p{L}][\p{L}'.]*/gu; let w;
        while ((w = reW.exec(tb))) {
          const wb = w[0].replace(/\.$/, '');
          if (STOP.has(wb) || wb.length < 2) continue;
          const n = leeNombre(T, ini + i0 + w.index, 2);
          if (n) { nombre = n.texto; break; }
        }
      }
      if (!nombre) {
        // "Marín en el 34 y en el 70": el segundo trozo es otro minuto del mismo
        if (minutos.length && out.length) { const u = out[out.length - 1]; u.minutos.push(...minutos); u.goles = Math.max(u.goles, u.minutos.length); }
        continue;
      }
      if (libre) {
        // sin "goles de", solo aceptamos cosas con pinta de goleador
        const pareceNombre = /^[\p{Lu}]/u.test(to.trim()) || goles !== null || minutos.length || out.length || cortos;
        if (!pareceNombre) continue;
        if (tb.trim().split(/\s+/).length > 4) continue;
      }
      if (ctx.esNuestro && ctx.esNuestro(nombre)) continue;
      if (ctx.rival && nombre === ctx.rival.texto) continue;
      const g = Math.max(goles || 1, minutos.length || 0);
      const ya = out.find(x => x.nombre.toLowerCase() === nombre.toLowerCase());
      if (ya) { ya.goles += g; ya.minutos.push(...minutos); }
      else out.push({ nombre, goles: g, minutos });
    }
    out.forEach(x => x.minutos.sort((a, b) => a - b));
    return out.slice(0, 11).concat(delRival.slice(0, 8));
  }

  // ---------- lista de partidos (un partido por línea: agenda o resultados del fin de semana) ----------
  // «Alevín A 3-1 Ribera» · «Cadete A sábado 16:00 contra Fuente en casa» · «Sábado» (cabecera: vale para las de debajo)
  // Devuelve [{cat, rival, fecha, hora, lugar:'casa'|'fuera'|null, gf, gc}] (máx. 12) o [] si no parece una lista.
  const CATS = /\b(prebenjamin|pre-benjamin|benjamin|alevin|prebenjami|benjami|alevi|cadet|femeni|infantil|cadete|juvenil|senior|amateur|aficionados|femenino|femenina|veteranos|veterans|primer equipo|filial|querubin|debutantes?|biberon|minibasket|mini|premini|base|escuela|escoleta|absoluto|regional|primera|segunda|tercera)\b((?:\s+(?:femenino|femenina|fem|masculino|b|a|c|d|e|f|g|h|[1-9]|\d\.?ª?)\b)*)/;
  const DIAS_L = ['domingo', 'lunes', 'martes', 'miercoles', 'jueves', 'viernes', 'sabado'];
  function lista(texto, opciones) {
    const op = opciones || {};
    let t = String(texto || '');
    const lineas = t.split(/\n|;|\s\|\s/).map(x => x.trim()).filter(Boolean);
    if (lineas.length < 2) return [];
    const ca = esCatala(t) || /\b(fora|dissabte|diumenge|contra el|a casa)\b/i.test(t) && /\b(dissabte|diumenge|fora)\b/i.test(t);
    const hoy = op.hoy ? new Date(op.hoy) : new Date(); hoy.setHours(12, 0, 0, 0);
    const iso = f => f.getFullYear() + '-' + String(f.getMonth() + 1).padStart(2, '0') + '-' + String(f.getDate()).padStart(2, '0');
    const diaDe = (b, pasado) => {
      const m = /\b(lunes|martes|miercoles|jueves|viernes|sabado|domingo|hoy|manana|ayer)\b(?:\s+(\d{1,2})\b(?![:.h]\d))?/.exec(b);
      if (!m) return null;
      const f = new Date(hoy);
      if (m[1] === 'hoy') return { f: iso(f), m };
      if (m[1] === 'manana') { f.setDate(f.getDate() + 1); return { f: iso(f), m }; }
      if (m[1] === 'ayer') { f.setDate(f.getDate() - 1); return { f: iso(f), m }; }
      const dw = DIAS_L.indexOf(m[1]);
      if (m[2]) {   // «sábado 27»: el día 27 más cercano que cae en sábado
        for (let k = -40; k <= 40; k++) { const g = new Date(hoy); g.setDate(g.getDate() + (pasado ? -k : k)); if (g.getDate() === +m[2] && g.getDay() === dw) return { f: iso(g), m }; }
      }
      f.setDate(f.getDate() + (pasado ? -((hoy.getDay() - dw + 7) % 7) : (dw - hoy.getDay() + 7) % 7));
      return { f: iso(f), m };
    };
    const out = [];
    let diaCab = null;
    for (const l0 of lineas) {
      let l = ca ? catala(l0).replace(/\bfora\b/gi, 'fuera').replace(/\ba casa\b/gi, 'en casa') : l0;
      const T = preparar(l.replace(/^[\s\-•*·\d.)]+(?=[^\d\s-])/, (x) => /\d/.test(x) && !/^\s*\d+[.)]\s/.test(x) ? x : ' '.repeat(x.length)));
      let o = T.o, b = T.b;
      const tapa = (i, j) => { b = b.slice(0, i) + ' '.repeat(j - i) + b.slice(j); o = o.slice(0, i) + ' '.repeat(j - i) + o.slice(j); };
      const sc = /(?:^|[^\d:.])(\d{1,3})\s*-\s*(\d{1,3})(?![\d:])/.exec(b) || /\b(\d{1,3})\s+a\s+(\d{1,3})\b(?!\s*h)/.exec(b);
      // cabecera de día («Sábado», «Domingo 28»): vale para las líneas de debajo
      const soloDia = /^\s*(?:el\s+)?(lunes|martes|miercoles|jueves|viernes|sabado|domingo|hoy|manana|ayer)(?:\s+\d{1,2})?(?:\s+de\s+[a-z]+)?\s*[:.\-]?\s*$/.test(b);
      if (soloDia) { diaCab = b; continue; }
      const r = { cat: null, rival: null, fecha: null, hora: null, lugar: null, gf: null, gc: null };
      let iSc = -1;
      if (sc) { const a = sc.index + sc[0].indexOf(sc[1]); iSc = a; r.gf = +sc[1]; r.gc = +sc[2]; tapa(sc.index, sc.index + sc[0].length); }
      const pasado = r.gf != null;
      const d = diaDe(b, pasado) || (diaCab ? diaDe(diaCab, pasado) : null);
      if (d) { r.fecha = d.f; if (d.m && b.indexOf(d.m[0]) >= 0 && diaDe(b, pasado)) tapa(d.m.index, d.m.index + d.m[0].length); }
      let h = /\b(?:a las\s+)?(\d{1,2})\s*[:.h]\s*(\d{2})\b/.exec(b) || /\ba las\s+(\d{1,2})\b(?:\s+y\s+(media|cuarto))?/.exec(b);
      if (h) {
        let hh = +h[1], mm = h[2] === 'media' ? 30 : h[2] === 'cuarto' ? 15 : h[2] ? +h[2] : 0;
        if (!h[2] || /^(media|cuarto)$/.test(h[2])) { if (hh >= 1 && hh <= 8) hh += 12; }
        if (hh <= 23 && mm <= 59) { r.hora = String(hh).padStart(2, '0') + ':' + String(mm).padStart(2, '0'); tapa(h.index, h.index + h[0].length); }
      }
      const lg = /\b(en casa|casa|en nuestro campo|local|como locales?)\b|\b(fuera|fuera de casa|visitante|a domicilio|como visitantes?)\b/.exec(b);
      if (lg) { r.lugar = lg[1] ? 'casa' : 'fuera'; tapa(lg.index, lg.index + lg[0].length); }
      const c = CATS.exec(b);
      let iCat = -1;
      if (c) { iCat = c.index; r.cat = o.slice(c.index, c.index + c[0].length).trim(); tapa(c.index, c.index + c[0].length); }
      // rival: tras «contra / vs / ante / con el», o lo que queda
      let rv = /\b(?:contra|vs\.?|ante|frente a|con)\s+(?:el|la|los|las)?\s*([^,;]+)/.exec(b);
      let txt = rv ? o.slice(rv.index + rv[0].length - rv[1].length, rv.index + rv[0].length) : null;
      if (!txt) {
        // lo que queda sin tapar (quitando palabras sueltas): el trozo más largo
        const trozos = [...b.matchAll(/[a-z0-9ñ][a-z0-9ñ.' ]*[a-z0-9ñ.]|[a-z0-9ñ]/g)].map(m => ({ i: m.index, t: o.slice(m.index, m.index + m[0].length).trim() }))
          .filter(x => !/^(el|la|los|las|de|del|vs|y|partido|jornada|contra|al|a|en|hoy)$/i.test(x.t));
        const tr = trozos.filter(x => x.t.length > 1).sort((a, z) => z.t.length - a.t.length)[0];
        if (tr) { txt = tr.t; if (iSc >= 0 && iCat >= 0 && iCat > iSc && tr.i < iSc) { /* «Ribera 1-3 Alevín A»: el rival va primero */ } }
      }
      if (txt) r.rival = capital(txt.replace(/^(?:el|la|los|las|al|del)\s+/i, '').replace(/\s+(?:el|la|en|a|de)$/i, '').replace(/[.:\-\s]+$/, '').trim()) || null;
      // marcador con el rival delante («Ribera 1-3 Alevín A»): sus goles van primero; el que va primero es el local
      if (r.gf != null && iCat > iSc && iSc >= 0) { const g = r.gf; r.gf = r.gc; r.gc = g; if (!r.lugar) r.lugar = 'fuera'; }
      if (r.cat) r.cat = r.cat.replace(/\s+/g, ' ').split(' ').map((w, i) => /^[a-h]$/i.test(w) ? w.toUpperCase() : i ? w.toLowerCase() : w.charAt(0).toUpperCase() + w.slice(1).toLowerCase()).join(' ');
      if (r.cat || r.rival) out.push(r);
    }
    return out.length >= 2 ? out.slice(0, 12) : [];
  }

  function fin(R) {
    const huecos = [];
    const pide = {
      final: ['local', 'visitante', 'gl', 'gv'], descanso: ['local', 'visitante', 'gl', 'gv'], gol: ['local', 'visitante', 'goleadores'],
      dia: ['local', 'visitante', 'dia', 'hora'], once: ['once'], mvp: ['mvp'], cambio: ['cambio'], stats: ['local', 'visitante']
    }[R.momento] || [];
    for (const k of pide) {
      const v = R[k];
      if (v === null || v === undefined || (Array.isArray(v) && !v.length)) huecos.push(k);
    }
    R.huecos = huecos;
    return R;
  }

  const api = { frase, lista, preparar, nucleo, capital, catala, esCatala, deporteDe, version: 2 };
  root.Entiende = api;
  if (typeof module === 'object' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
