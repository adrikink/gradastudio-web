// Pruebas de entiende.js · node v2/lib/entiende.test.mjs
// Frases como las escribiría un delegado por WhatsApp (con faltas, sin tildes, con emojis).
// Clubes y jugadores inventados.
import { createRequire } from 'module';
const require = createRequire(import.meta.url);
const E = require('./entiende.js');

const CLUB = 'CF Pradera';
const G = (nombre, goles = 1, minutos = []) => ({ nombre, goles, minutos });

const CASOS = [
  // --- pruebas de tester (24/12) ---
  ['el sábado a las 5 contra el olivar', { momento: 'dia', hora: '17:00', visitante: 'Olivar' }],
  ['quedamos a las 10 de la mañana con el ribera', { hora: '10:00' }],
  ['ganamos 25-20 25-18 25-22 al marina', { momento: 'final', gl: 3, gv: 0 }],
  ['perdimos 25-23, 20-25, 18-25, 27-29 con el marina', { momento: 'final', gl: 1, gv: 3 }],
  ['ganamos 85-79 al ribera', { gl: 85, gv: 79 }],
  // --- goles del rival ---
  ['hemos ganado 3-1 al ribera, goles de marin 2 y ruiz, por ellos marco lopez', { momento: 'final', gl: 3, gv: 1, goleadores: [G('Marin', 2), G('Ruiz'), { nombre: 'Lopez', goles: 1, minutos: [], eq: 'rival' }] }],
  ['perdimos 1-2 con el olivar, gol de vidal, de ellos marcaron soto y mena. mvp vidal', { momento: 'final', goleadores: [G('Vidal'), { nombre: 'Soto', goles: 1, minutos: [], eq: 'rival' }, { nombre: 'Mena', goles: 1, minutos: [], eq: 'rival' }], mvp: 'Vidal' }],
  // --- dictado por voz (sin guiones ni comas) ---
  ['hemos ganado 42 al ribera', { momento: 'final', gl: 4, gv: 2, visitante: 'Ribera' }],
  ['hemos quedado 4 2 contra el ribera', { momento: 'final', gl: 4, gv: 2 }],
  ['hemos empatado 22 con el ribera', { momento: 'final', gl: 2, gv: 2 }],
  ['hemos ganado 103 a 98 al marina', { momento: 'final', gl: 103, gv: 98 }],
  ['hemos ganado 4 a 2 al ribera goles de marin dos ruiz y pol', { momento: 'final', gl: 4, gv: 2, goleadores: [G('Marin', 2), G('Ruiz'), G('Pol')] }],
  // --- resultado / final ---
  ['Hola, buenas, hemos ganado 3-1 al Ribera, Marín 2 y Ruiz, MVP Marín',
    { momento: 'final', local: CLUB, visitante: 'Ribera', gl: 3, gv: 1, goleadores: [G('Marín', 2), G('Ruiz')], mvp: 'Marín' }],
  ['Ganamos 3-1 al CD Olivar en casa, goles de Vidal 2 y Soler. MVP Vidal',
    { momento: 'final', local: CLUB, visitante: 'CD Olivar', gl: 3, gv: 1, goleadores: [G('Vidal', 2), G('Soler')], mvp: 'Vidal' }],
  ['perdimos 0-2 en casa del Ribera',
    { momento: 'final', local: 'Ribera', visitante: CLUB, gl: 2, gv: 0 }],
  ['Buenas! Hemos ganado 3-1 al Ribera ⚽ Goles de Luna (12\'), Costa (34\') y Mora (71\')',
    { momento: 'final', gl: 3, gv: 1, visitante: 'Ribera', goleadores: [G('Luna', 1, [12]), G('Costa', 1, [34]), G('Mora', 1, [71])] }],
  ['ganamos 2 a 0 al cd ribera goles de marin y ruiz',
    { momento: 'final', local: CLUB, visitante: 'CD Ribera', gl: 2, gv: 0, goleadores: [G('Marin'), G('Ruiz')] }],
  ['perdimos 0-2 contra la UD Peñas',
    { momento: 'final', local: CLUB, visitante: 'UD Peñas', gl: 0, gv: 2, goleadores: [] }],
  ['hemos perdido 2-1 contra el Ribera, gol de Vidal',
    { momento: 'final', gl: 1, gv: 2, visitante: 'Ribera', goleadores: [G('Vidal')] }],
  ['empate a 1 con el Ribera, marco Soler',
    { momento: 'final', gl: 1, gv: 1, visitante: 'Ribera', goleadores: [G('Soler')] }],
  ['Empatamos a cero contra el Atletico Sauce',
    { momento: 'final', gl: 0, gv: 0, visitante: 'Atletico Sauce' }],
  ['Pradera 2 Ribera 1',
    { momento: 'final', local: CLUB, visitante: 'Ribera', gl: 2, gv: 1, nosotros: 'local' }],
  ['Ribera 1 - Pradera 3. Goles de Marin x2 y Ruiz',
    { momento: 'final', local: 'Ribera', visitante: CLUB, gl: 1, gv: 3, nosotros: 'visitante', goleadores: [G('Marin', 2), G('Ruiz')] }],
  ['Pradera 4-0 Peñas!! doblete de Ruiz, Marín y Soler',
    { momento: 'final', local: CLUB, visitante: 'Peñas', gl: 4, gv: 0, goleadores: [G('Ruiz', 2), G('Marín'), G('Soler')] }],
  ['ganamos tres a uno al ribera',
    { momento: 'final', gl: 3, gv: 1, visitante: 'Ribera' }],
  ['victoria 5-2 fuera de casa contra el Olivar, hat trick de Toni y 2 de Nico',
    { momento: 'final', local: 'Olivar', visitante: CLUB, gl: 2, gv: 5, nosotros: 'visitante', goleadores: [G('Toni', 3), G('Nico', 2)] }],
  ['perdimos 3-2 en casa del Ribera. marcaron pol y dani',
    { momento: 'final', local: 'Ribera', visitante: CLUB, gl: 3, gv: 2, goleadores: [G('Pol'), G('Dani')] }],
  ['Final: ganamos 1-0 al Sauce con gol de Iker en el 89',
    { momento: 'final', gl: 1, gv: 0, visitante: 'Sauce', goleadores: [G('Iker', 1, [89])] }],
  ['ganamos 2-1 al Ribera, goles de Marín en el 34 y en el 70',
    { momento: 'final', goleadores: [G('Marín', 2, [34, 70])] }],
  ['3-1 al Ribera, Marin 2 y Ruiz',
    { momento: 'final', gl: 3, gv: 1, visitante: 'Ribera', goleadores: [G('Marin', 2), G('Ruiz')] }],
  ['hemos ganado dos a uno al Peñas, el mejor fue Ruiz',
    { momento: 'final', gl: 2, gv: 1, visitante: 'Peñas', mvp: 'Ruiz' }],
  ['Resultado final 2-2 contra el Ribera. Goles: Soler, Vidal. MVP: Soler',
    { momento: 'final', gl: 2, gv: 2, goleadores: [G('Soler'), G('Vidal')], mvp: 'Soler' }],
  ['ganamos al Ribera 4-1!!! 💪💪 goles de Marín (2), Ruiz y Pons. mvp marin',
    { momento: 'final', gl: 4, gv: 1, visitante: 'Ribera', goleadores: [G('Marín', 2), G('Ruiz'), G('Pons')], mvp: 'Marin' }],
  ['nos han ganado 1-0 los del Ribera',
    { momento: 'final', gl: 0, gv: 1 }],
  ['Victoria en casa 2-0 ante el CD Ribera, goles de Vidal y un gol en propia',
    { momento: 'final', local: CLUB, gl: 2, gv: 0, visitante: 'CD Ribera', casaSupuesta: false, goleadores: [G('Vidal'), G('En propia')] }],
  ['ganamos 6-0 al Sauce, triplete de Toni, 2 de Nico y Leo. Jugador del partido Toni',
    { momento: 'final', gl: 6, gv: 0, goleadores: [G('Toni', 3), G('Nico', 2), G('Leo')], mvp: 'Toni' }],
  ['hemos empatado 2 a 2 con el Ribera',
    { momento: 'final', gl: 2, gv: 2, visitante: 'Ribera' }],
  ['ganamos 3-1 al Ribera en la jornada 12 de liga',
    { momento: 'final', jornada: 12, competicion: 'Liga', visitante: 'Ribera' }],
  ['hola!! ganamos 2-0 al ribera. marcaron Marin y Ruiz. mvp para Marin. Gracias!!',
    { momento: 'final', gl: 2, gv: 0, goleadores: [G('Marin'), G('Ruiz')], mvp: 'Marin' }],
  ['ganamos 1-0',
    { momento: 'final', local: CLUB, visitante: null, gl: 1, gv: 0, casaSupuesta: true }],

  // --- descanso ---
  ['al descanso 1-0 contra el Ribera, gol de Marín',
    { momento: 'descanso', gl: 1, gv: 0, visitante: 'Ribera', goleadores: [G('Marín')] }],
  ['Descanso: vamos perdiendo 0-1 con el Peñas',
    { momento: 'descanso', gl: 0, gv: 1, visitante: 'Peñas' }],
  ['primera parte acabada, 2 a 0 ganando al Sauce',
    { momento: 'descanso', gl: 2, gv: 0 }],

  // --- gol en directo ---
  ['GOOOL de Marín en el minuto 34!! vamos 1-0 contra el Ribera',
    { momento: 'gol', gl: 1, gv: 0, visitante: 'Ribera', goleadores: [G('Marín', 1, [34])], minuto: 34 }],
  ['golazo de Ruiz min 12',
    { momento: 'gol', goleadores: [G('Ruiz', 1, [12])], minuto: 12 }],

  // --- día de partido / previa ---
  ['el sabado jugamos a las 12 en el Municipal contra el Ribera',
    { momento: 'dia', dia: 'Sábado', fecha: '2026-12-12', hora: '12:00', campo: 'Municipal', visitante: 'Ribera', local: CLUB, gl: null }],
  ['Mañana a las 17:30 recibimos al CD Ribera en el campo municipal de Pradera',
    { momento: 'dia', dia: 'Mañana', fecha: '2026-12-13', hora: '17:30', local: CLUB, visitante: 'CD Ribera', casaSupuesta: false }],
  ['domingo 14/12 a las 11 jugamos en casa del Sauce',
    { momento: 'dia', dia: 'Domingo 14/12', fecha: '2026-12-14', hora: '11:00', local: 'Sauce', visitante: CLUB }],
  ['partido el sabado a las cinco de la tarde vs UD Peñas',
    { momento: 'dia', dia: 'Sábado', hora: '17:00', visitante: 'UD Peñas' }],
  ['hoy jugamos a las doce y media contra el Olivar en el Polideportivo Norte',
    { momento: 'dia', dia: 'Hoy', hora: '12:30', visitante: 'Olivar', campo: 'Polideportivo Norte' }],
  ['previa: jornada 8, domingo 10h contra el ribera',
    { momento: 'dia', jornada: 8, dia: 'Domingo', fecha: '2026-12-13', hora: '10:00', visitante: 'Ribera' }],

  // --- once ---
  ['Once de hoy: 1 Pérez, 2 Gil, 4 Soler, 5 Vidal, 3 Mas, 8 Ruiz, 6 Pons, 10 Marín, 7 Toni, 11 Nico, 9 Leo',
    { momento: 'once', onceN: 11, once0: { dorsal: 1, nombre: 'Pérez' } }],
  ['alineacion contra el Ribera: Perez, Gil, Soler, Vidal, Mas, Ruiz, Pons, Marin, Toni, Nico y Leo',
    { momento: 'once', onceN: 11, visitante: 'Ribera', once0: { dorsal: null, nombre: 'Perez' } }],
  ['el once titular es\n1. Perez\n4. Soler\n10. Marin\n9. Leo\n7. Toni',
    { momento: 'once', onceN: 5, once0: { dorsal: 1, nombre: 'Perez' } }],

  // --- cambio ---
  ['cambio: entra Leo por Nico en el 60',
    { momento: 'cambio', cambio: { entra: 'Leo', sale: 'Nico' }, minuto: 60 }],
  ['sale Marin entra Toni min 75',
    { momento: 'cambio', cambio: { entra: 'Toni', sale: 'Marin' }, minuto: 75 }],

  // --- MVP suelto ---
  ['el MVP de la jornada es Ruiz',
    { momento: 'mvp', mvp: 'Ruiz' }],

  // --- estadísticas ---
  ['estadisticas: ganamos 2-0, posesion 60%, 8 tiros a puerta',
    { momento: 'stats', gl: 2, gv: 0 }],

  ['Buenas!! Ganamos 4 a 2 contra el Peñas en su campo. Goles: Marin x2, Ruiz y Pons. El MVP Ruiz',
    { momento: 'final', local: 'Peñas', visitante: CLUB, gl: 2, gv: 4, goleadores: [G('Marin', 2), G('Ruiz'), G('Pons')], mvp: 'Ruiz' }],
  ['3-0 ganamos!! marin, ruiz, pons',
    { momento: 'final', gl: 3, gv: 0, goleadores: [G('Marin'), G('Ruiz'), G('Pons')] }],
  ['Perdimos 1 a 3 ante el olivar, gol de Leo de penalti',
    { momento: 'final', gl: 1, gv: 3, visitante: 'Olivar', goleadores: [G('Leo')] }],
  ['partido el domingo 21 de diciembre a las 10:00 en el campo de futbol municipal vs ud peñas',
    { momento: 'dia', dia: 'Domingo 21/12', fecha: '2026-12-21', hora: '10:00', campo: 'Campo de Futbol Municipal', visitante: 'UD Peñas' }],
  ['hoy a las 18h vs el Sauce, jugamos fuera',
    { momento: 'dia', local: 'Sauce', visitante: CLUB, hora: '18:00', casaSupuesta: false }],
  ['q partidazo!! 2-1 al ribera con goles d marin y ruiz, el mejor ruiz',
    { momento: 'final', gl: 2, gv: 1, goleadores: [G('Marin'), G('Ruiz')], mvp: 'Ruiz' }],
  ['ganamos 2-1 al ribera. que partidazo, muy contentos',
    { momento: 'final', gl: 2, gv: 1, goleadores: [] }],

  ['el martes 6 de enero jugamos la copa a las 20:00 contra el CD Olivar',
    { momento: 'dia', fecha: '2027-01-06', hora: '20:00', competicion: 'Copa', visitante: 'CD Olivar' }],
  ['partido hoy a las 19h vs Sauce',
    { momento: 'dia', fecha: '2026-12-12', hora: '19:00', visitante: 'Sauce' }],

  // --- cosas que NO debe inventar ---
  ['hola que tal', { momento: null, local: null, visitante: null, gl: null, goleadores: [], mvp: null }],
  ['podeis hacerme el video del partido?', { gl: null, goleadores: [], mvp: null }],
  ['ganamos!!', { gl: null, goleadores: [] }],
];

// --- catalán (escrito y dictado: sin comas, números en letra) ---
const CA = (o) => Object.assign({ idioma: 'ca' }, o);
CASOS.push(
  ['Hem guanyat 3-1 al Ribera, gols de Marín i Ruiz', CA({ momento: 'final', local: CLUB, visitante: 'Ribera', gl: 3, gv: 1, goleadores: [G('Marín'), G('Ruiz')] })],
  ['hem guanyat tres a u al ribera gols de marin dos i ruiz', CA({ momento: 'final', gl: 3, gv: 1, visitante: 'Ribera', goleadores: [G('Marin', 2), G('Ruiz')] })],
  ["hem perdut dos a u contra el Olivar, gol d'Àlex. MVP Pol", CA({ momento: 'final', gl: 1, gv: 2, visitante: 'Olivar', goleadores: [G('Àlex')], mvp: 'Pol' })],
  ['hem empatat 2-2 amb el Sauce, han marcat Soler i Vidal', CA({ momento: 'final', gl: 2, gv: 2, visitante: 'Sauce', goleadores: [G('Soler'), G('Vidal')] })],
  ['guanyem 4-0 a casa contra la UD Penyes! doblet de Ruiz, Marín i Soler', CA({ momento: 'final', local: CLUB, visitante: 'UD Penyes', gl: 4, gv: 0, goleadores: [G('Ruiz', 2), G('Marín'), G('Soler')] })],
  ['hem perdut 3-2 a casa del Ribera, van marcar Pol i Dani', CA({ momento: 'final', local: 'Ribera', visitante: CLUB, gl: 3, gv: 2, goleadores: [G('Pol'), G('Dani')] })],
  ['hem guanyat quatre a dos al ribera', CA({ momento: 'final', gl: 4, gv: 2, visitante: 'Ribera' })],
  ['hem guanyat 4 2 contra el ribera', CA({ momento: 'final', gl: 4, gv: 2 })],
  ['al descans anem 1-0, gol de Vidal al minut 23', CA({ momento: 'descanso', gl: 1, gv: 0, goleadores: [G('Vidal', 1, [23])] })],
  ['gol de Marín al minut 34, anem guanyant 1-0', CA({ momento: 'gol', minuto: 34, goleadores: [G('Marín', 1, [34])] })],
  ['dissabte a les 18:00 juguem contra el CB Olivar al pavelló municipal', CA({ momento: 'dia', fecha: '2026-12-12', hora: '18:00', visitante: 'CB Olivar' })],
  ['diumenge a les 11 juguem a casa contra el Ribera, jornada 12', CA({ momento: 'dia', fecha: '2026-12-13', hora: '11:00', visitante: 'Ribera', jornada: 12 })],
  ['avui a les set de la tarda juguem contra el Sauce', CA({ momento: 'dia', fecha: '2026-12-12', hora: '19:00', visitante: 'Sauce' })],
  ['onze inicial: 1 Romero, 4 Pastor, 5 Olmo, 6 Gil, 3 Navas, 8 Vera, 10 Sáez, 7 Ibáñez, 11 Luna, 9 Costa, 2 Mora', CA({ momento: 'once', onceN: 11, once0: { dorsal: 1, nombre: 'Romero' } })],
  ['canvi: entra Ruiz per Marín al minut 60', CA({ momento: 'cambio', minuto: 60, cambio: { entra: 'Ruiz', sale: 'Marín' } })],
  ['el millor jugador del partit va ser Ruiz', CA({ momento: 'mvp', mvp: 'Ruiz' })],
  ['ens han guanyat 2 a 0 fora de casa', CA({ momento: 'final', visitante: CLUB, gl: 2, gv: 0 })],
  ['hem guanyat 3-1 al ribera gols de marin i ruiz mvp marin', CA({ momento: 'final', gl: 3, gv: 1, goleadores: [G('Marin'), G('Ruiz')], mvp: 'Marin' })],
  // --- deporte (también en castellano) ---
  ['hemos ganado el partido de básquet 84-79 al Marina', { momento: 'final', gl: 84, gv: 79, visitante: 'Marina', deporte: 'basket', idioma: 'es' }],
  ['ganamos 84 a 79 al Marina, Marín 22 puntos y Ruiz 15', { momento: 'final', gl: 84, gv: 79, deporte: null, goleadores: [G('Marín', 22), G('Ruiz', 15)] }],
  ['hem guanyat el partit de bàsquet 84 a 79 al Marina, Marín 22 punts i Ruiz 15', CA({ momento: 'final', gl: 84, gv: 79, deporte: 'basket', goleadores: [G('Marín', 22), G('Ruiz', 15)] })],
  ['canasta de Marín en el minuto 5, vamos ganando 12-8', { momento: 'gol', deporte: 'basket', goleadores: [G('Marín', 1, [5])] }],
  ['hem guanyat tres sets a u al Costa', CA({ momento: 'final', gl: 3, gv: 1, visitante: 'Costa', deporte: 'voley' })],
  ['ganamos tres sets a uno al Costa', { momento: 'final', gl: 3, gv: 1, deporte: 'voley' }],
  ["hem guanyat 28-24 al Arenal, partit d'handbol, gols de Ruiz 7 i Marín 5", CA({ momento: 'final', gl: 28, gv: 24, deporte: 'balonmano', goleadores: [G('Ruiz', 7), G('Marín', 5)] })],
  ['hemos ganado el partido de fútbol sala 5 a 3', { momento: 'final', gl: 5, gv: 3, deporte: 'sala' }],
  ['ganamos 2-0 al Ribera en el partido de fútbol', { deporte: 'futbol' }],
  ['ganamos 2-0 al Ribera', { deporte: null, idioma: 'es' }],
  // hockey patines
  ['hemos ganado el partido de hockey patines 5-3 al CP Ribera, goles de Marín 2, Ruiz y Soler 2', { momento: 'final', gl: 5, gv: 3, visitante: 'CP Ribera', deporte: 'hockey', goleadores: [G('Marín', 2), G('Ruiz'), G('Soler', 2)] }],
  ["hem guanyat 4 a 2 al Ribera, partit d'hoquei patins, gols de Pol i Vidal", CA({ momento: 'final', gl: 4, gv: 2, deporte: 'hockey', goleadores: [G('Pol'), G('Vidal')] })],
  ['dissabte a les 19:00 juguem a la pista del CH Olivar, hoquei', CA({ momento: 'dia', hora: '19:00', deporte: 'hockey' })],
);

// sin club guardado: "nosotros" queda vacío, no se inventa
const SIN_CLUB = [
  ['ganamos 3-1 al Ribera, Marín 2 y Ruiz', { local: null, visitante: 'Ribera', gl: 3, gv: 1, goleadores: [G('Marín', 2), G('Ruiz')] }],
  ['CF Pradera 2 - 1 CD Ribera', { local: 'CF Pradera', visitante: 'CD Ribera', gl: 2, gv: 1 }],
];

function igual(a, b) { return JSON.stringify(a) === JSON.stringify(b); }
let ok = 0, ko = 0;
function prueba(txt, esp, club) {
  const r = E.frase(txt, { club, hoy: '2026-12-12T10:00:00' }); // sábado 12/12/2026
  const fallos = [];
  for (const [k, v] of Object.entries(esp)) {
    let real;
    if (k === 'onceN') real = r.once.length;
    else if (k === 'once0') real = r.once[0] || null;
    else real = r[k];
    if (!igual(real, v)) fallos.push(`  ${k}: esperaba ${JSON.stringify(v)} y sale ${JSON.stringify(real)}`);
  }
  if (fallos.length) { ko++; console.log('NO  «' + txt.replace(/\n/g, ' / ') + '»\n' + fallos.join('\n')); }
  else ok++;
}
// --- listas de partidos (agenda / resultados del fin de semana, 25/12/2026): un partido por línea ---
const P = (cat, rival, fecha, hora, lugar, gf, gc) => ({ cat, rival, fecha, hora, lugar, gf, gc });
const LISTAS = [
  ['Alevín A 3-1 Ribera\nCadete A 0-2 Fuente\nInfantil 2-2 Olivar',
    [P('Alevín A', 'Ribera', null, null, null, 3, 1), P('Cadete A', 'Fuente', null, null, null, 0, 2), P('Infantil', 'Olivar', null, null, null, 2, 2)]],
  ['Cadete A sábado 16:00 contra Fuente en casa\nJuvenil domingo a las 11 contra el Marina fuera\nBenjamín B sábado 9:30 vs CD Brisa',
    [P('Cadete A', 'Fuente', '2026-12-12', '16:00', 'casa', null, null), P('Juvenil', 'Marina', '2026-12-13', '11:00', 'fuera', null, null),
     P('Benjamín B', 'CD Brisa', '2026-12-12', '09:30', null, null, null)]],
  ['Sábado\nAlevín A 10:00 Ribera casa\nInfantil 12:30 Olivar fuera\nDomingo\nCadete B 11:00 Marina',
    [P('Alevín A', 'Ribera', '2026-12-12', '10:00', 'casa', null, null), P('Infantil', 'Olivar', '2026-12-12', '12:30', 'fuera', null, null),
     P('Cadete B', 'Marina', '2026-12-13', '11:00', null, null, null)]],
  // el rival delante: juega en su casa, y los goles se dan la vuelta (los nuestros primero)
  ['Ribera 1-3 Alevín A\nInfantil 4-0 Olivar', [P('Alevín A', 'Ribera', null, null, 'fuera', 3, 1), P('Infantil', 'Olivar', null, null, null, 4, 0)]],
  ['- Prebenjamín 6-2 Lago\n- Femenino 5-0 Robles\n- Primer equipo 3-1 CD Rioseco',
    [P('Prebenjamín', 'Lago', null, null, null, 6, 2), P('Femenino', 'Robles', null, null, null, 5, 0), P('Primer equipo', 'CD Rioseco', null, null, null, 3, 1)]],
  ['Alevin A: 3 - 1 vs Ribera\nInfantil B: 0 - 0 vs UD Brisa', [P('Alevin A', 'Ribera', null, null, null, 3, 1), P('Infantil B', 'UD Brisa', null, null, null, 0, 0)]],
  // en catalán
  ['Aleví A 3-1 Ribera\nCadet A dissabte 16:00 contra Fuente a casa\nJuvenil diumenge 11:00 fora contra Marina',
    [P('Aleví A', 'Ribera', null, null, null, 3, 1), P('Cadet A', 'Fuente', '2026-12-12', '16:00', 'casa', null, null), P('Juvenil', 'Marina', '2026-12-13', '11:00', 'fuera', null, null)]],
  // una sola frase no es una lista
  ['ganamos 3-1 al ribera', []],
];
for (const [t, e] of LISTAS) {
  const r = E.lista(t, { hoy: '2026-12-12T10:00:00' });
  if (igual(r, e)) ok++; else { ko++; console.log('NO lista «' + t.replace(/\n/g, ' / ') + '»\n  esperaba ' + JSON.stringify(e) + '\n  sale     ' + JSON.stringify(r)); }
}
for (const [t, e] of CASOS) prueba(t, e, CLUB);
for (const [t, e] of SIN_CLUB) prueba(t, e, '');
console.log(`\n${ok} bien · ${ko} mal · ${ok + ko} frases`);
process.exit(ko ? 1 : 0);
