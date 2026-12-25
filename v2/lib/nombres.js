/* Grada V2 · nombres.js — nombre corto y reconocible de cada estilo (en vez de «Estilo 06»)
   y los estilos que se recomiendan primero (cambian bien de color con el club). */
(function () {
  'use strict';
  const N = {
    once: 'Clásico', cambios2: 'Limpio', cambios3: 'Naranja', matchday: 'Estadio', final: 'Neón', gol: 'Chispa', gol2: 'Rayo',
    geometrico: 'Geométrico', gol3: 'Contraste', descanso: 'Blanco y negro', resultado: 'Marcador', marcador_story: 'Gigante',
    descanso_azul: 'Grada', pitido_final: 'Silbato', partido_hoy: 'Portada', cambios: 'Minimal', cambio_sub: 'Diagonal',
    agenda_lona: 'Lona', temporada: 'Temporada', en_directo: 'En directo', desafio: 'Desafío', temporada_rota: 'Rasgado',
    temporada_neon: 'Pabellón', mes: 'Bloques', dorado: 'Dorado', horas: 'Reloj', jugador_jornada: 'Protagonista', mvp: 'Foco',
    record_club: 'Récord', calendario_camisetas: 'Camisetas', calendario_cinta: 'Cinta', horas_kickoff: 'Lista', cromos: 'Corcho',
    mes_story: 'Póster', valoraciones: 'Collage', siete_ideal: 'Cartel', resultado_curva: 'Curva', jugador_semana: 'Círculo',
    jugador_partido: 'Papel', marina: 'Noche', montana: 'Victoria', casa_calendario: 'Casa', horarios: 'Horarios',
    fichaje_cromo: 'Cromo', acceso_total: 'Acceso', az_descanso: 'Pastel', bk_fichado: 'Fichaje', esquirlas: 'Esquirlas',
    estadio_vertical: 'Vertical', formas_liquidas: 'Líquido', gd_dia: 'Gran día', gd_gran_dia: 'Amarillo', goal_ventana: 'Ventana',
    gol_estudio: 'Estudio', gol_franja: 'Franja', gol_repetido: 'Eco', pizarra_rayas: 'Pizarra', pr_retrato: 'Retrato',
    tv_titulo: 'Tele', clasif_tabla: 'Tabla', clasif_posicion: 'Posición', clasif_carrera: 'Carrera', clasif_podio: 'Podio',
    clasif_movimientos: 'Sube y baja', clasif_columnas: 'Columnas', az_bienvenido: 'Bienvenida', az_campeones: 'Campeones',
    az_victoria: 'Triunfo', calendario_escudos: 'Escudos', marina_caraacara: 'Cara a cara', marina_dia: 'Marea', marina_mvp: 'Ola',
    marina_noche: 'Luna', marina_seguir: 'Seguimos', marina_temporada: 'Faro', montana_110: 'Cumbre', montana_400: 'Hito',
    montana_mil: 'Mil', montana_quinto: 'Quinto', montana_tercero: 'Tercero', montana_victorias: 'Racha', vestuario: 'Vestuario',
    agenda_finde: 'Agenda', resultados_finde: 'Resultados', patrocinador: 'Patrocinador', convocatoria: 'Convocatoria',
  };
  // primero estos (se ven bien con cualquier color de club); luego el resto en el orden del catálogo
  const PREFERIDOS = ['temporada_neon', 'mvp', 'marina', 'montana', 'jugador_semana', 'resultado', 'descanso_azul', 'gol2', 'partido_hoy',
    'once', 'cromos', 'valoraciones', 'siete_ideal', 'jugador_jornada', 'final', 'matchday', 'gd_gran_dia', 'clasif_tabla', 'clasif_podio'];
  window.NombresEstilo = { de: (id, n) => N[id] || n || id, PREFERIDOS };
})();
