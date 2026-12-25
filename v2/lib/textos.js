/* Grada V2 · textos.js — la web en español o en catalán (fase 2, 13/12/2026).
   Los textos de app.js e index.html se escriben en español (la clave es el propio texto) y, si el idioma es catalán,
   este archivo los cambia al vuelo: textos, placeholder, aria-label y title, también los que app.js pinta después
   (avisos, hojas, botones). Los datos del usuario no se tocan: solo se traduce un texto si es EXACTAMENTE uno de la
   tabla (o un patrón con números, como «Te quedan 3 vídeos gratis»).
   Uso: Textos.idioma() → 'es'|'ca' · Textos.pon('ca') · Textos.t('Crear vídeo') → «Crear vídeo» en el idioma actual. */
(function () {
  'use strict';
  const K = 'grada_v2_idioma';
  const CA = {
    // cabecera, menú, barra
    'Grada Studio, ir a la web': "Grada Studio, anar al web", 'Mis vídeos': 'Els meus vídeos', 'Mi club': 'El meu club', 'Elegir equipo del club': 'Triar equip del club',
    'Tu club': 'El teu club', 'Secciones': 'Seccions', 'Crear vídeo': 'Crear vídeo', 'Estilos': 'Estils', 'Kit del club': 'Kit del club',
    'Vídeos para tu club en segundos': 'Vídeos per al teu club en segons', 'Inicio': 'Inici', 'Menú': 'Menú', 'Cerrar': 'Tancar',
    // inicio
    '¿Qué vamos a': 'Què crearem', 'crear hoy?': 'avui?', 'Dictar por voz': 'Dictar per veu', 'Cuéntanos qué ha pasado en el partido': "Explica'ns què ha passat al partit",
    'Cuéntanos qué ha pasado en el partido…': "Explica'ns què ha passat al partit…", 'Enviar': 'Enviar', 'Qué vídeo quieres': 'Quin vídeo vols',
    'Diseños con foto o sin foto': 'Dissenys amb foto o sense foto', 'Diseños para tu club': 'Dissenys per al teu club', 'Ver todos': 'Veure-ho tot',
    'Últimos vídeos': 'Últims vídeos', 'Aquí saldrán tus vídeos': 'Aquí sortiran els teus vídeos', 'Pon tu club': 'Posa el teu club', 'Colores del club': 'Colors del club',
    'Editar mi club': 'Editar el meu club', 'Con foto': 'Amb foto', 'Sin foto': 'Sense foto', 'Favorito': 'Preferit', 'Hoy': 'Avui',
    'Diseños con foto de jugador': 'Dissenys amb foto de jugador', 'Diseños sin foto: así salen tal cual': 'Dissenys sense foto: surten tal qual',
    'Guardado en favoritos': 'Desat als preferits', 'Quitado de favoritos': 'Tret dels preferits',
    '¿Para qué equipo?': 'Per a quin equip?', 'Sale en los vídeos que lo usen (categoría). Los equipos se añaden en «Mi club».': 'Surt als vídeos que el facin servir (categoria). Els equips s’afegeixen a «El meu club».',
    'Sin equipo concreto': 'Sense equip concret',
    // momentos y acciones
    'Resultado final': 'Resultat final', 'Previa del partido': 'Prèvia del partit', 'Alineación': 'Alineació', 'Gol': 'Gol', 'Canasta': 'Cistella', 'Punto': 'Punt',
    'Descanso': 'Descans', 'Cambio': 'Canvi', 'MVP': 'MVP', 'Estadísticas': 'Estadístiques', 'Clasificación': 'Classificació', 'Otras piezas': 'Altres peces',
    'Previa': 'Prèvia', 'Resultado': 'Resultat', 'Tu vídeo': 'El teu vídeo', 'Partido': 'Partit',
    // crear
    'Crea tu vídeo': 'Crea el teu vídeo', 'Volver al inicio': "Tornar a l'inici", 'Estilo': 'Estil',
    'Pon los datos del partido y elige un estilo. En menos de un minuto lo tienes listo.': "Posa les dades del partit i tria un estil. En menys d'un minut el tens a punt.",
    'Atajo opcional:': 'Drecera opcional:', 'escribe o dicta el partido y rellenamos los datos solos. Si lo prefieres, ponlos tú más abajo.': "escriu o dicta el partit i omplim les dades sols. Si ho prefereixes, posa-les tu més avall.",
    'Pon los datos': 'Posa les dades', 'Atajo: cuenta el partido': "Drecera: explica el partit", 'No es obligatorio. Si te va mejor, escríbelo o díctalo y rellenamos los datos solos.': "No és obligatori. Si et va millor, escriu-lo o dicta'l i omplim les dades sols.",
    'Cuéntanos el partido': "Explica'ns el partit", 'Hemos ganado 3-1 al Ribera, goles de Marín 2 y Ruiz, MVP Marín': 'Hem guanyat 3-1 al Ribera, gols de Marín 2 i Ruiz, MVP Marín',
    'Datos detectados': 'Dades detectades', 'Foto': 'Foto', 'Más opciones': 'Més opcions', 'Colores': 'Colors', 'Formato': 'Format', 'Datos': 'Dades', 'Fotos': 'Fotos',
    'Datos del partido': 'Dades del partit', 'Herramientas del vídeo': 'Eines del vídeo',
    'Cuéntanos el partido ': "Explica'ns el partit", 'Elige un estilo': 'Tria un estil', 'Genera y comparte': 'Genera i comparteix',
    'Toca para cambiar': 'Toca per canviar', 'Falta · toca para ponerlo': 'Falta · toca per posar-ho', 'No sale · toca para añadir': 'No surt · toca per afegir-ho',
    'Rival · toca': 'Rival · toca', 'En casa': 'A casa', 'Fuera': 'Fora', 'VS': 'VS',
    'Este estilo no necesita datos del partido: sale con los de tu club.': 'Aquest estil no necessita dades del partit: surt amb les del teu club.',
    'Rival': 'Rival', 'Goles de tu club': 'Gols del teu club', 'Goles del rival': 'Gols del rival', 'Puntos de tu club': 'Punts del teu club', 'Puntos del rival': 'Punts del rival',
    'Sets de tu club': 'Sets del teu club', 'Sets del rival': 'Sets del rival', 'Goleadores': 'Golejadors', 'Anotadores': 'Anotadors', 'Quién marca': 'Qui marca', 'Quién anota': 'Qui anota',
    'Minuto': 'Minut', 'Set': 'Set', 'Entra': 'Entra', 'Sale': 'Surt', 'Fecha': 'Data', 'Hora': 'Hora', 'Campo': 'Camp', 'Pabellón': 'Pavelló', 'Competición': 'Competició',
    'Jornada': 'Jornada', 'Entrenador': 'Entrenador', 'Equipo': 'Equip', 'Dorsal': 'Dorsal', 'Dorsal del MVP': "Dorsal de l'MVP", 'Dorsal del que entra': 'Dorsal del que entra',
    'Dorsal del que sale': 'Dorsal del que surt', 'Siglas': 'Sigles', 'Redes': 'Xarxes', 'Campo (corto)': 'Camp (curt)', 'Pabellón (corto)': 'Pavelló (curt)', 'Patrocinador': 'Patrocinador',
    'Equipo (categoría)': 'Equip (categoria)', 'Sin patrocinador': 'Sense patrocinador', 'Otros datos de este estilo': "Altres dades d'aquest estil",
    'Palabras del diseño': 'Paraules del disseny', 'Este estilo no tiene más opciones.': "Aquest estil no té més opcions.", 'Ej.: Juvenil A': 'Ex.: Juvenil A',
    'Deporte de este vídeo': "Esport d'aquest vídeo", 'Idioma del vídeo': 'Idioma del vídeo', 'El del club': 'El del club',
    'Gol de tu club': 'Gol del teu club',
    // editar datos
    'Cámbialo y pulsa Guardar.': 'Canvia-ho i prem Desar.', 'Guardar': 'Desar', 'Nombre del rival': 'Nom del rival', 'Ej.: CD Ribera': 'Ex.: CD Ribera',
    'Escudo del rival': 'Escut del rival', '(opcional)': '(opcional)', 'Cambiar escudo': 'Canviar escut', 'Subir escudo': 'Pujar escut',
    'Foto o captura: lo pasamos a una tinta': 'Foto o captura: el passem a una tinta',
    'Un gol por línea. Toca el equipo para cambiarlo (tuyo o del rival). El minuto con − y +.': "Un gol per línia. Toca l'equip per canviar-lo (teu o del rival). El minut amb − i +.",
    'Un anotador por línea. Toca el equipo para cambiarlo (tuyo o del rival). Los puntos, entre paréntesis.': "Un anotador per línia. Toca l'equip per canviar-lo (teu o del rival). Els punts, entre parèntesis.",
    'Un punto por línea. Toca el equipo para cambiarlo (tuyo o del rival). El set con − y +.': "Un punt per línia. Toca l'equip per canviar-lo (teu o del rival). El set amb − i +.",
    'Añadir gol': 'Afegir gol', 'Añadir canasta': 'Afegir cistella', 'Añadir punto': 'Afegir punt', 'Toca un jugador para añadir su gol:': 'Toca un jugador per afegir-li el gol:',
    'Dorsal y nombre. Toca un jugador guardado para añadirlo.': 'Dorsal i nom. Toca un jugador desat per afegir-lo.', 'Añadir jugador': 'Afegir jugador',
    'Mañana': 'Demà', 'Sábado': 'Dissabte', 'Domingo': 'Diumenge', 'Menos': 'Menys', 'Más': 'Més', 'Quitar': 'Treure', 'Nombre': 'Nom', 'min': 'min', 'nº': 'núm.',
    'De qué equipo es el gol (toca para cambiar)': "De quin equip és el gol (toca per canviar)", 'Nuestro': 'Nostre', 'Quién marca ': 'Qui marca',
    // foto
    'Qué foto': 'Quina foto', 'Jugador': 'Jugador', 'Equipo ': 'Equip', 'Tu foto': 'La teva foto', 'Otra foto': 'Una altra foto', 'Subir foto': 'Pujar foto',
    'Usar la del club': 'Fer servir la del club', 'Cómo va la foto': 'Com va la foto', 'Recortada': 'Retallada', 'En un cuadro': 'En un quadre',
    'Le quitamos el fondo aquí, en tu móvil.': 'Li traiem el fons aquí, al teu mòbil.', 'La foto tal cual, con un marco fino.': 'La foto tal qual, amb un marc fi.',
    'Si no subes foto, el vídeo sale sin foto.': 'Si no puges foto, el vídeo surt sense foto.', 'Este estilo luce con una foto de grupo.': 'Aquest estil llueix amb una foto de grup.',
    'En este diseño la foto va en un hueco libre, detrás de los textos y con la cara a la vista.': 'En aquest disseny la foto va en un espai lliure, darrere dels textos i amb la cara a la vista.',
    'El diseño se recoloca sin el hueco de la foto (si queda mucho sitio, va tu escudo).': "El disseny es recol·loca sense l'espai de la foto (si queda molt lloc, hi va el teu escut).",
    'El diseño se recoloca sin el hueco de la foto.': "El disseny es recol·loca sense l'espai de la foto.",
    'Tu foto recortada': 'La teva foto retallada', 'Quitando el fondo…': 'Traient el fons…', 'La primera vez tarda un poco más (se baja el recortador).': 'La primera vegada triga una mica més (es baixa el retallador).',
    'Usar así': 'Fer-la servir així', 'Mejor en un cuadro': 'Millor en un quadre', 'Usar en un cuadro': 'Fer-la servir en un quadre', 'Tu foto sin fondo': 'La teva foto sense fons',
    'No encuentro a nadie en la foto.': 'No trobo ningú a la foto.', 'Este navegador no puede quitar el fondo.': 'Aquest navegador no pot treure el fons.',
    'No se pudo quitar el fondo (¿sin conexión?).': "No s'ha pogut treure el fons (sense connexió?).", 'Puedes ponerla en un cuadro, tal cual.': 'La pots posar en un quadre, tal qual.',
    'No se pudo abrir esa foto. Prueba con otra.': "No s'ha pogut obrir aquesta foto. Prova'n una altra.", 'No se pudo abrir esa foto.': "No s'ha pogut obrir aquesta foto.",
    'No se pudo abrir esa foto ': "No s'ha pogut obrir aquesta foto",
    // estilos
    'Ver todos los estilos': 'Veure tots els estils', 'Elegido': 'Triat', 'Tus favoritos': 'Els teus preferits', 'Historia': 'Història', 'Post': 'Post',
    'Todos se adaptan a tu escudo y tus colores.': "Tots s'adapten al teu escut i als teus colors.", 'Qué vídeo': 'Quin vídeo',
    '9:16 · Stories, Reels y TikTok': '9:16 · Stories, Reels i TikTok', '4:5 · Publicación del muro': '4:5 · Publicació del mur', 'con otro estilo': 'amb un altre estil',
    'Este estilo tiene sus propios colores: el cambio se nota poco.': 'Aquest estil té els seus propis colors: el canvi es nota poc.', 'Los de mi club': 'Els del meu club',
    'O prueba otros solo para este vídeo:': "O prova'n d'altres només per a aquest vídeo:",
    'Verde': 'Verd', 'Azul': 'Blau', 'Rojo': 'Vermell', 'Negro': 'Negre', 'Amarillo': 'Groc', 'Morado': 'Morat', 'Naranja': 'Taronja', 'Celeste': 'Cel',
    'Elige otro estilo: lo creo con los mismos datos': "Tria un altre estil: el faig amb les mateixes dades",
    // vista previa
    'Vista previa': 'Previsualització', 'Cerrar la vista previa': 'Tancar la previsualització', 'Vista previa de tu vídeo': 'Previsualització del teu vídeo', 'Actualizando…': 'Actualitzant…',
    'Reproducir': 'Reproduir', 'Pausar': 'Pausar', 'Momento del vídeo': 'Moment del vídeo', 'Descargar': 'Descarregar', 'Compartir': 'Compartir', 'Otro estilo': 'Un altre estil',
    'Cambiar datos': 'Canviar dades', 'Así quedará con tus datos. Pulsa «Crear vídeo» para tenerlo.': 'Així quedarà amb les teves dades. Prem «Crear vídeo» per tenir-lo.',
    'No se pudo enseñar la vista previa, pero puedes crear el vídeo igual.': "No s'ha pogut mostrar la previsualització, però pots crear el vídeo igualment.",
    // crear el vídeo
    'Empezando…': 'Començant…', 'Calculando el tiempo…': 'Calculant el temps…', 'Preparando letras, escudos y foto': 'Preparant lletres, escuts i foto',
    'Montando las escenas': 'Muntant les escenes', 'Añadiendo el sonido': 'Afegint el so', 'Terminando el vídeo': 'Acabant el vídeo',
    'Este ya está creado. Descárgalo o compártelo; si cambias algo, se crea otro.': 'Aquest ja està creat. Descarrega’l o comparteix-lo; si canvies alguna cosa, se’n crea un altre.',
    'Ya estoy creando uno. Espera un momento.': "Ja n'estic creant un. Espera un moment.", 'Datos listos. Revisa y pulsa «Crear vídeo».': 'Dades a punt. Revisa-les i prem «Crear vídeo».',
    'Probar en calidad más baja': 'Provar amb qualitat més baixa', 'Reintentar': 'Tornar-ho a provar',
    'Este navegador no puede crear el vídeo': 'Aquest navegador no pot crear el vídeo', 'Prueba con Chrome o con Safari actualizado. Tus datos se quedan guardados aquí.': 'Prova amb Chrome o amb Safari actualitzat. Les teves dades queden desades aquí.',
    'Se cortó a medias': "S'ha tallat a mitges", 'El móvil se ha quedado sin memoria. Prueba en calidad más baja: en Instagram se ve igual de bien.': "El mòbil s'ha quedat sense memòria. Prova amb qualitat més baixa: a Instagram es veu igual de bé.",
    'No hemos podido crear el vídeo': "No hem pogut crear el vídeo", 'Vuelve a intentarlo. Tus datos siguen aquí, no se ha perdido nada.': "Torna-ho a provar. Les teves dades encara són aquí, no s'ha perdut res.",
    'Descargando el vídeo': 'Descarregant el vídeo', 'Este navegador no deja compartir archivos: lo he descargado': "Aquest navegador no deixa compartir fitxers: l'he descarregat",
    'No he podido guardarlo en «Mis vídeos». Descárgalo para no perderlo.': "No l'he pogut desar a «Els meus vídeos». Descarrega'l per no perdre'l.",
    'Vídeo del partido': 'Vídeo del partit',
    // gratis y Pro
    'Ya usaste tus vídeos gratis': 'Ja has fet servir els teus vídeos gratis', 'Hazte Pro': 'Fes-te Pro', 'Vídeos ilimitados': 'Vídeos il·limitats',
    'Todos los estilos, con tu escudo y tus colores': 'Tots els estils, amb el teu escut i els teus colors', 'Cancela cuando quieras': 'Cancel·la quan vulguis',
    'Muy pronto': 'Molt aviat', 'Tengo un código': 'Tinc un codi', 'Activar': 'Activar', 'La vista previa es siempre gratis.': 'La previsualització sempre és gratis.',
    'Ese código no vale. Revísalo.': 'Aquest codi no és vàlid. Revisa’l.', '¡Ya eres Pro! Vídeos ilimitados.': 'Ja ets Pro! Vídeos il·limitats.', ' /mes': ' /mes', '/mes': '/mes',
    // mis vídeos
    'Aún no has creado ningún vídeo.': 'Encara no has creat cap vídeo.', 'Crear mi primer vídeo': 'Crear el meu primer vídeo', 'Duplicar': 'Duplicar', 'Borrar': 'Esborrar',
    '¿Seguro? Otra vez': 'Segur? Una altra vegada', 'Vídeo borrado': 'Vídeo esborrat', 'Duplicado: cambia lo que quieras y crea uno nuevo.': "Duplicat: canvia el que vulguis i crea'n un de nou.",
    'Se guardan solo en este dispositivo (los': 'Només es desen en aquest dispositiu (els', 'últimos).': 'últims).',
    // mi club
    'Lo pones una vez y sale solo en todos tus vídeos. Se guarda solo en este dispositivo.': "Ho poses una vegada i surt sol a tots els teus vídeos. Només es desa en aquest dispositiu.",
    'Nombre del club': 'Nom del club', 'Por ejemplo: CF Pradera': 'Per exemple: CF Pradera', '(toca una muestra)': '(toca una mostra)',
    'Principal': 'Principal', 'Segundo': 'Segon', 'Oscuro': 'Fosc', 'Escudo': 'Escut', '(foto, captura o PNG: lo pasamos a una tinta)': '(foto, captura o PNG: el passem a una tinta)',
    'Se guarda aquí, no en internet': 'Es desa aquí, no a internet', 'Nombre corto': 'Nom curt', 'Vuestro campo': 'El vostre camp', 'Vuestro pabellón': 'El vostre pavelló',
    'Campo Municipal': 'Camp Municipal', 'Pabellón Municipal': 'Pavelló Municipal', 'Equipos del club': 'Equips del club',
    'Alevín, Juvenil A, Femenino… Eliges uno arriba, junto al nombre del club.': 'Aleví, Juvenil A, Femení… En tries un a dalt, al costat del nom del club.',
    'Añadir': 'Afegir', 'Nuevo equipo': 'Equip nou', 'Jugadores': 'Jugadors', 'Se apuntan solos al crear vídeos. Luego los eliges con un toque.': "S'apunten sols en crear vídeos. Després els tries amb un toc.",
    'Ej.: Marín': 'Ex.: Marín', 'Nuevo jugador': 'Jugador nou', 'Patrocinadores': 'Patrocinadors', 'Ej.: Panadería La Espiga': 'Ex.: Forn La Espiga', 'Nuevo patrocinador': 'Patrocinador nou',
    'Foto del equipo': "Foto de l'equip", 'Se guarda aquí (comprimida) para no subirla cada vez. Sale cuando eliges «Equipo» en la foto.': "Es desa aquí (comprimida) per no haver-la de pujar cada vegada. Surt quan tries «Equip» a la foto.",
    'Cambiar la foto': 'Canviar la foto', 'Subir foto del equipo': "Pujar foto de l'equip", 'Ninguno todavía.': 'Encara cap.', 'Empezar': 'Començar', 'Guardar mi club': 'Desar el meu club',
    'Ahora no': 'Ara no', '¿Compartes el móvil?': 'Comparteixes el mòbil?', 'Borrar mis datos de este dispositivo': "Esborrar les meves dades d'aquest dispositiu",
    '¿Borrar tus datos?': 'Esborrar les teves dades?', 'Se borran tu club, tu escudo, la foto, tus listas y tus vídeos de este dispositivo. No se puede deshacer.': "S'esborren el teu club, el teu escut, la foto, les teves llistes i els teus vídeos d'aquest dispositiu. No es pot desfer.",
    'Sí, borrar todo': 'Sí, esborrar-ho tot', 'No': 'No', 'Pon el nombre de tu club': 'Posa el nom del teu club', 'Guardado. Sale solo en todos tus vídeos.': 'Desat. Surt sol a tots els teus vídeos.',
    '¡Listo! Ya puedes crear tu primer vídeo.': 'Fet! Ja pots crear el teu primer vídeo.', 'Guardado, pero el escudo no cabía en este dispositivo': "Desat, però l'escut no hi cabia en aquest dispositiu",
    'Foto del equipo guardada': "Foto de l'equip desada", 'No se pudo abrir esa foto ': "No s'ha pogut obrir aquesta foto", 'Pasando el escudo a una tinta…': "Passant l'escut a una tinta…",
    'No se pudo leer el escudo. Sube otra imagen (mejor PNG o una captura nítida).': "No s'ha pogut llegir l'escut. Puja una altra imatge (millor PNG o una captura nítida).",
    'Dibujo': 'Dibuix', 'Al revés': "A l'inrevés", 'Lo blanco': 'El blanc', 'Sin lo negro': 'Sense el negre', 'Silueta': 'Silueta',
    'Tu club,': 'El teu club,', 'una sola vez': 'una sola vegada', 'Nombre, colores y escudo. Lo guardamos aquí y sale solo en todos tus vídeos.': 'Nom, colors i escut. Ho desem aquí i surt sol a tots els teus vídeos.',
    'Deporte': 'Esport', 'Idioma': 'Idioma', 'Idioma de la web y de los vídeos': 'Idioma del web i dels vídeos', 'Español': 'Español', 'Català': 'Català',
    'Hockey patines': 'Hoquei patins', 'Pista': 'Pista', 'Vuestra pista': 'La vostra pista', 'Pista Municipal': 'Pista Municipal', 'Pista (corta)': 'Pista (curta)',
    'Fútbol': 'Futbol', 'Fútbol sala': 'Futbol sala', 'Básquet': 'Bàsquet', 'Balonmano': 'Handbol', 'Vóley': 'Voleibol',
    'Cambia fondos, jugador de ejemplo y palabras (GOL, PUNTOS…).': 'Canvia fons, jugador d’exemple i paraules (GOL, PUNTS…).',
    // errores y avisos
    'No se pudo cargar el generador': "No s'ha pogut carregar el generador", 'Revisa tu conexión y vuelve a abrir la página.': 'Revisa la connexió i torna a obrir la pàgina.',
    'Volver a cargar': 'Tornar a carregar', 'No se pudieron leer los datos de este estilo': "No s'han pogut llegir les dades d'aquest estil",
    'Eso no lo he pillado. Prueba: «Ganamos 2-1 al Ribera, goles de Marín y Ruiz»': "No ho he entès. Prova: «Hem guanyat 2-1 al Ribera, gols de Marín i Ruiz»",
    'Toca el micro del teclado de tu móvil y habla: se escribe solo.': 'Toca el micro del teclat del mòbil i parla: s’escriu sol.', 'No se pudo abrir el micro. Escríbelo si prefieres.': "No s'ha pogut obrir el micro. Escriu-ho si ho prefereixes.",
    'No tengo permiso para el micrófono. Escríbelo o usa el micro del teclado.': 'No tinc permís per al micròfon. Escriu-ho o fes servir el micro del teclat.', 'No te he oído. Toca el micro y prueba otra vez.': "No t'he sentit. Toca el micro i torna-ho a provar.",
    'No se pudo abrir el micro.': "No s'ha pogut obrir el micro.", 'Te escucho. Cuéntalo todo seguido; toca el micro cuando acabes.': "T'escolto. Explica-ho tot seguit; toca el micro quan acabis.",
    'Este diseño no tiene sitio para una foto (la cara quedaría tapada). Prueba otro en «Estilo».': 'Aquest disseny no té lloc per a una foto (la cara quedaria tapada). Prova’n un altre a «Estil».',
    'La última vez se cortó a medias (falta de memoria). Prueba otra vez: tus datos siguen aquí.': "L'última vegada es va tallar a mitges (falta de memòria). Torna-ho a provar: les teves dades encara són aquí.",
    'Este diseño no tiene sitio para la foto': 'Aquest disseny no té lloc per a la foto', 'No se pudo quitar el fondo: va en un cuadro': "No s'ha pogut treure el fons: va en un quadre", 'No se pudo usar la foto': "No s'ha pogut fer servir la foto",
    // nombres de los momentos a quién falta
    'el nombre de tu club': 'el nom del teu club', 'el rival': 'el rival', 'el resultado': 'el resultat', 'quién marca': 'qui marca', 'quién anota': 'qui anota', 'la fecha': 'la data', 'la hora': "l'hora",
    'el MVP': "l'MVP", 'quién entra': 'qui entra', 'quién sale': 'qui surt', 'los jugadores': 'els jugadors',
    // nombres de los estilos (nombres.js)
    'Clásico': 'Clàssic', 'Limpio': 'Net', 'Estadio': 'Estadi', 'Neón': 'Neó', 'Chispa': 'Espurna', 'Rayo': 'Llamp', 'Geométrico': 'Geomètric', 'Contraste': 'Contrast',
    'Blanco y negro': 'Blanc i negre', 'Marcador': 'Marcador', 'Gigante': 'Gegant', 'Grada': 'Grada', 'Silbato': 'Xiulet', 'Portada': 'Portada', 'Minimal': 'Minimal',
    'Diagonal': 'Diagonal', 'Lona': 'Lona', 'Temporada': 'Temporada', 'En directo': 'En directe', 'Desafío': 'Desafiament', 'Rasgado': 'Esquinçat', 'Bloques': 'Blocs',
    'Dorado': 'Daurat', 'Reloj': 'Rellotge', 'Protagonista': 'Protagonista', 'Foco': 'Focus', 'Récord': 'Rècord', 'Camisetas': 'Samarretes', 'Cinta': 'Cinta', 'Lista': 'Llista',
    'Corcho': 'Suro', 'Póster': 'Pòster', 'Collage': 'Collage', 'Cartel': 'Cartell', 'Curva': 'Corba', 'Círculo': 'Cercle', 'Papel': 'Paper', 'Noche': 'Nit', 'Victoria': 'Victòria',
    'Casa': 'Casa', 'Horarios': 'Horaris', 'Cromo': 'Cromo', 'Acceso': 'Accés', 'Pastel': 'Pastel', 'Fichaje': 'Fitxatge', 'Esquirlas': 'Estelles', 'Vertical': 'Vertical',
    'Líquido': 'Líquid', 'Gran día': 'Gran dia', 'Ventana': 'Finestra', 'Estudio': 'Estudi', 'Franja': 'Franja', 'Eco': 'Eco', 'Pizarra': 'Pissarra', 'Retrato': 'Retrat',
    'Tele': 'Tele', 'Tabla': 'Taula', 'Posición': 'Posició', 'Carrera': 'Cursa', 'Podio': 'Podi', 'Sube y baja': 'Puja i baixa', 'Columnas': 'Columnes', 'Bienvenida': 'Benvinguda',
    'Campeones': 'Campions', 'Triunfo': 'Triomf', 'Escudos': 'Escuts', 'Cara a cara': 'Cara a cara', 'Marea': 'Marea', 'Ola': 'Onada', 'Luna': 'Lluna', 'Seguimos': 'Seguim',
    // quitar elementos de la pieza (15/12/2026)
    'Toca algo del diseño para quitarlo.': 'Toca qualsevol cosa del disseny per treure-la.',
    'Pasa el ratón por el diseño y pulsa lo que quieras quitar.': 'Passa el ratolí pel disseny i clica el que vulguis treure.',
    'Deshacer': 'Desfer', 'Restaurar todo': 'Restaurar-ho tot', 'Volver a poner': 'Tornar a posar', 'Lo que has quitado': 'El que has tret',
    'Elemento': 'Element', 'Texto': 'Text', 'Imagen': 'Imatge', 'Raya': 'Ratlla', 'Caja': 'Caixa', 'Forma': 'Forma',
    // tanda 9 (25/12/2026): fin de semana, patrocinador y convocatoria
    'Fin de semana': 'Cap de setmana', 'Patrocinadores': 'Patrocinadors', 'Club': 'Club', 'Agenda': 'Agenda', 'Resultados': 'Resultats',
    'Convocatoria': 'Convocatòria', 'Partidos': 'Partits', 'Logo del patrocinador': 'Logo del patrocinador', 'Nuevo o renovado': 'Nou o renovat',
    'Citación': 'Citació', 'Día': 'Dia', 'Casa/fuera': 'Casa/fora', 'Tus goles': 'Els teus gols', 'Categoría (Alevín A)': 'Categoria (Aleví A)',
    'Añadir partido': 'Afegir partit', 'Leer la lista': 'Llegir la llista', 'Pega la lista': 'Enganxa la llista', '(opcional, un partido por línea)': '(opcional, un partit per línia)',
    'Nuevo patrocinador': 'Nou patrocinador', 'Renueva': 'Renova', 'Subir logo': 'Pujar el logo', 'Cambiar logo': 'Canviar el logo',
    'Quitar el logo (sale el nombre)': 'Treure el logo (surt el nom)', 'Logo puesto': 'Logo posat', 'Renovado': 'Renovat', 'Nuevo': 'Nou',
    'Caben 12 partidos como mucho.': 'Hi caben 12 partits com a màxim.', 'En casa o fuera (toca para cambiar)': 'A casa o fora (toca per canviar)',
    'No veo la lista: pon un partido por línea, por ejemplo «Alevín A 3-1 Ribera».': 'No veig la llista: posa un partit per línia, per exemple «Aleví A 3-1 Ribera».',
    'Un partido por fila (hasta 12): categoría, rival, en casa o fuera y el resultado. Tu club va primero si jugáis en casa.': 'Un partit per fila (fins a 12): categoria, rival, a casa o fora i el resultat. El teu club va primer si jugueu a casa.',
    'Un partido por fila (hasta 12): categoría, rival, día, hora y si es en casa o fuera.': 'Un partit per fila (fins a 12): categoria, rival, dia, hora i si és a casa o fora.',
    'Alevín A 3-1 Ribera\nCadete A 0-2 Fuente': 'Aleví A 3-1 Ribera\nCadet A 0-2 Fuente',
    'Cadete A sábado 16:00 contra Fuente en casa\nJuvenil domingo 11:00 Marina fuera': 'Cadet A dissabte 16:00 contra Fuente a casa\nJuvenil diumenge 11:00 Marina fora',
    'Faro': 'Far', 'Cumbre': 'Cim', 'Hito': 'Fita', 'Mil': 'Mil', 'Quinto': 'Cinquè', 'Tercero': 'Tercer', 'Racha': 'Ratxa', 'Vestuario': 'Vestidor', 'Pabellón ': 'Pavelló',
    // inicio como Canva y tutorial (15/12/2026)
    '¿Qué vamos a ': 'Què crearem ', 'Ver la guía otra vez': 'Tornar a veure la guia', '¿Qué ha pasado?': 'Què ha passat?',
    'Pon los datos y sale solo': 'Posa les dades i surt sol', 'Los que ya has hecho': 'Els que ja has fet', 'Todos los diseños': 'Tots els dissenys',
    'Escudo y colores, una sola vez': 'Escut i colors, una sola vegada', 'Anteriores': 'Anteriors', 'Siguientes': 'Següents',
    'Saltar tutorial': 'Saltar el tutorial', 'Atrás': 'Enrere', 'Siguiente': 'Següent', '¡A crear!': 'A crear!',
    'Empieza aquí': 'Comença aquí', 'Pulsa «Crear vídeo», pon los datos del partido y sale tu vídeo.': 'Prem «Crear vídeo», posa les dades del partit i surt el teu vídeo.',
    'Elige qué ha pasado': 'Tria què ha passat', '¿Qué quieres publicar?': 'Què vols publicar?', 'Antes': 'Abans', 'Durante': 'Durant', 'Después': 'Després', 'Del club': 'Del club', 'Antes del partido': 'Abans del partit', 'Durante el partido': 'Durant el partit', 'Después del partido': 'Després del partit', 'Buscar': 'Cercar', 'Cerrar búsqueda': 'Tancar la cerca', 'Cuándo': 'Quan', 'Busca: resultados, agenda, patrocinador…': 'Cerca: resultats, agenda, patrocinador…', 'No encontramos nada con esa palabra. Prueba con resultados, agenda o gol.': 'No hem trobat res amb aquesta paraula. Prova amb resultats, agenda o gol.', 'Elige qué quieres publicar': 'Tria què vols publicar', 'Son los partidos de tu agenda: pon solo los goles.': 'Són els partits de la teva agenda: posa només els gols.', 'Poner mis equipos': 'Posar els meus equips', 'Goles': 'Gols', 'No se pudo leer el escudo. Prueba con otra imagen.': 'No s’ha pogut llegir l’escut. Prova amb una altra imatge.', 'El escudo del rival es opcional: si no lo pones, sale uno con su inicial. Los que subas se guardan para la próxima vez.': 'L’escut del rival és opcional: si no el poses, en surt un amb la inicial. Els que pugis es guarden per a la propera vegada.', 'Escudo del rival (opcional)': 'Escut del rival (opcional)', 'Antes, durante o después del partido, o cosas del club. Cada tipo tiene sus plantillas.': 'Abans, durant o després del partit, o coses del club. Cada tipus té les seves plantilles.', 'Gol, resultado, alineación… Cada momento tiene sus plantillas.': 'Gol, resultat, alineació… Cada moment té les seves plantilles.',
    'Plantillas en movimiento': 'Plantilles en moviment', 'Toca una y pon los datos de tu partido.': 'Toca’n una i posa-hi les dades del teu partit.',
    'Tu club, una sola vez': 'El teu club, una sola vegada', 'Pon tu escudo y tus colores: salen solos en todos los vídeos.': "Posa el teu escut i els teus colors: surten sols a tots els vídeos.",
    // volver, pasos y tutorial del editor (15/12/2026)
    'Volver': 'Tornar', 'Pasos': 'Passos', 'Crear': 'Crear', 'Ejemplo con foto': 'Exemple amb foto', 'Ejemplo sin foto': 'Exemple sense foto',
    'Cuenta el partido': 'Explica el partit', 'Escríbelo o díctalo con el micro y pulsa la flecha para enviar.': "Escriu-lo o dicta'l amb el micro i prem la fletxa per enviar-lo.",
    'En «Datos» lo escribes o lo dictas con el micro, y pulsas la flecha.': "A «Dades» l'escrius o el dictes amb el micro, i prems la fletxa.",
    '¿Qué vídeo haces?': 'Quin vídeo fas?', 'Elige el momento: previa, gol, resultado final…': 'Tria el moment: prèvia, gol, resultat final…',
    'Lo que hemos entendido. Toca un dato para cambiarlo.': 'El que hem entès. Toca una dada per canviar-la.',
    'Elige foto de jugador, de equipo o sin foto.': "Tria foto de jugador, d'equip o sense foto.", 'Aquí eliges foto de jugador, de equipo o sin foto.': "Aquí tries foto de jugador, d'equip o sense foto.",
    'Así quedará. Pulsa una pieza del diseño para quitarla.': 'Així quedarà. Prem una peça del disseny per treure-la.', 'Así quedará. Toca una pieza del diseño para quitarla.': 'Així quedarà. Toca una peça del disseny per treure-la.',
    'Descargar y compartir': 'Descarregar i compartir', 'Cuando te guste, descárgalo o compártelo.': "Quan t'agradi, descarrega'l o comparteix-lo.",
    'Pulsa aquí y después lo descargas o lo compartes.': 'Prem aquí i després el descarregues o el comparteixes.',
    '¿Dudas?': 'Dubtes?', 'Pulsa aquí para ver esta guía otra vez.': 'Prem aquí per tornar a veure aquesta guia.',
  };
  // textos con números o nombres dentro
  const PAT = [
    [/^Te quedan? (\d+) vídeos? gratis$/, (m, n) => (+n === 1 ? 'Et queda 1 vídeo gratis' : `Et queden ${n} vídeos gratis`)],
    [/^(\d+) gratis$/, (m, n) => `${n} gratis`],
    [/^Estilo «(.+)» · (Post|Historia)$/, (m, a, b) => `Estil «${tr(a)}» · ${b === 'Post' ? 'Post' : 'Història'}`],
    [/^Estilo (.+)$/, (m, a) => `Estil ${tr(a)}`],
    [/^«(.+)»$/, (m, a) => `«${tr(a)}»`],
    [/^«(.+)» no tiene ese formato: uso «(.+)»$/, (m, a, b) => `«${tr(a)}» no té aquest format: faig servir «${tr(b)}»`],
    [/^Ver los (\d+) estilos$/, (m, n) => `Veure els ${n} estils`],
    [/^Faltan? (\d+)$/, (m, n) => (+n === 1 ? 'Falta 1' : `Falten ${n}`)],
    [/^(\d+) opcionales$/, (m, n) => `${n} opcionals`],
    [/^Recomendados para «(.+)»$/, (m, a) => `Recomanats per a «${tr(a)}»`],
    [/^Todos \((\d+)\)$/, (m, n) => `Tots (${n})`],
    [/^(\d+) estilos\. Todos se adaptan a tu escudo y tus colores\. Toca la estrella para guardar tus favoritos\.$/, (m, n) => `${n} estils. Tots s'adapten al teu escut i als teus colors. Toca l'estrella per desar els teus preferits.`],
    [/^«(.+)» elegido$/, (m, a) => `«${tr(a)}» triat`],
    [/^Me falta (.+)\. Tócalo en «Datos detectados»\.$/, (m, a) => `Em falta ${a.split(/(, | y )/).map((x) => (x === ' y ' ? ' i ' : x === ', ' ? x : tr(x))).join('')}. Toca-ho a «Dades detectades».`],
    [/^Faltan unos (\d+) (s|min)$/, (m, n, u) => `Falten uns ${n} ${u}`],
    [/^(Preparando letras, escudos y foto|Montando las escenas|Añadiendo el sonido|Terminando el vídeo) · (\d+\/\d+)$/, (m, a, b) => `${tr(a)} · ${b}`],
    [/^¡Listo! (.+) · tardó (\d+) s\. Guardado en «Mis vídeos»\.$/, (m, a, n) => `Fet! ${tr(a)} · ha trigat ${n} s. Desat a «Els meus vídeos».`],
    [/^No cierres esta pestaña\. Se hace en tu (móvil|ordenador): no se envía nada\.$/, (m, a) => `No tanquis aquesta pestanya. Es fa al teu ${a === 'móvil' ? 'mòbil' : 'ordinador'}: no s'envia res.`],
    [/^Quitamos el fondo aquí, en tu (móvil|ordenador)\. No se envía a nadie\.$/, (m, a) => `Traiem el fons aquí, al teu ${a === 'móvil' ? 'mòbil' : 'ordinador'}. No s'envia a ningú.`],
    [/^Ya has hecho tus (\d+) vídeos gratis\. Tus vídeos siguen en «Mis vídeos» y puedes verlos y descargarlos\.$/, (m, n) => `Ja has fet els teus ${n} vídeos gratis. Els teus vídeos continuen a «Els meus vídeos» i els pots veure i descarregar.`],
    [/^Hazte Pro · (.+)$/, (m, a) => `Fes-te Pro · ${a}`],
    [/^Hoy · (\d\d:\d\d)$/, (m, h) => `Avui · ${h}`],
    [/^(.+) · hoy$/, (m, a) => `${tr(a)} · avui`],
    [/^(.+) y (\d+) más$/, (m, a, n) => `${a} i ${n} més`],
    [/^Jornada (\d+)$/, (m, n) => `Jornada ${n}`],
    [/^Categoría (\d+)$/, (m, n) => `Categoria ${n}`],
    [/^Rival (\d+)$/, (m, n) => `Rival ${n}`],
    [/^(\d+) partidos leídos\. Revisa y pulsa Guardar\.$/, (m, n) => `${n} partits llegits. Revisa i prem Desar.`],
    [/^(\d+) (partidos|resultados) leídos\. Revisa y pulsa «Crear vídeo»\.$/, (m, n, a) => `${n} ${a === 'partidos' ? 'partits llegits' : 'resultats llegits'}. Revisa i prem «Crear vídeo».`],
    [/^Goleador (\d+)$/, (m, n) => `Golejador ${n}`],
    [/^Jugador (\d+)$/, (m, n) => `Jugador ${n}`],
    [/^Quitar (.+)$/, (m, a) => `Treure ${a}`],
    [/^Vídeo de (.+)$/, (m, a) => `Vídeo de ${tr(a)}`],
    [/^Ver las (\d+)$/, (m, n) => `Veure-les totes (${n})`],
    [/^(Previa del partido|Alineación|Gol|Canasta|Punto|Resultado final|MVP|Descanso|Cambio|Estadísticas|Clasificación) · (.+)$/, (m, a, b) => `${CA[a]} · ${tr(b)}`],
    [/^(.+?) · (.+)$/, (m, a, b) => `${tr(a)} · ${tr(b)}`],   // «Prèvia del partit · Foco» (la primera parte ya viene en catalán)
  ];
  let IDI = 'es';
  const ORIG = new WeakMap();
  function tr(s) {
    if (IDI !== 'ca' || s == null) return s;
    const t = String(s);
    if (Object.prototype.hasOwnProperty.call(CA, t)) return CA[t];
    for (const [re, f] of PAT) { const m = re.exec(t); if (m) return f(...m); }
    // frases seguidas: se traduce cada una si todas están en la tabla
    const fr = t.split(/(?<=[.!?])\s+/);
    if (fr.length > 1 && fr.every((x) => Object.prototype.hasOwnProperty.call(CA, x))) return fr.map((x) => CA[x]).join(' ');
    return t;
  }
  const ATR = ['placeholder', 'aria-label', 'title'];
  function nodo(n) {
    if (n.nodeType === 3) {
      const p = n.parentElement; if (!p || /^(SCRIPT|STYLE|TEXTAREA)$/.test(p.tagName) || p.closest('[data-no-t]')) return;
      const v = n.nodeValue, m = /^(\s*)([\s\S]*?)(\s*)$/.exec(v);
      if (!m[2] || !/\p{L}/u.test(m[2])) return;
      if (IDI === 'es') { if (ORIG.has(n)) { n.nodeValue = ORIG.get(n); ORIG.delete(n); } return; }
      if (ORIG.has(n)) return;   // ya está en catalán
      const x = tr(m[2]); if (x !== m[2]) { ORIG.set(n, v); n.nodeValue = m[1] + x + m[3]; }
      return;
    }
    if (n.nodeType !== 1 || n.closest('[data-no-t]')) return;
    for (const a of ATR) {
      if (!n.hasAttribute(a)) continue;
      const k = 'data-es-' + a;
      if (IDI === 'es') { if (n.hasAttribute(k)) { n.setAttribute(a, n.getAttribute(k)); n.removeAttribute(k); } continue; }
      const v = n.getAttribute(a), x = tr(v);
      if (x !== v) { n.setAttribute(k, v); n.setAttribute(a, x); }
    }
  }
  function arbol(r) {
    if (!r) return;
    if (r.nodeType === 3) { nodo(r); return; }
    if (r.nodeType !== 1 && r.nodeType !== 9 && r.nodeType !== 11) return;
    if (r.nodeType === 1) nodo(r);
    const tw = document.createTreeWalker(r, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT);
    let n; while ((n = tw.nextNode())) nodo(n);
  }
  let obs = null;
  function vigila() {
    if (obs || !document.body) return;
    obs = new MutationObserver((ms) => {
      if (IDI !== 'ca') return;
      obs.disconnect();
      for (const m of ms) {
        if (m.type === 'childList') m.addedNodes.forEach(arbol);
        else if (m.type === 'characterData') { ORIG.delete(m.target); nodo(m.target); }
        else if (m.type === 'attributes' && !String(m.attributeName).startsWith('data-es-')) { m.target.removeAttribute('data-es-' + m.attributeName); nodo(m.target); }
      }
      conecta();
    });
    conecta();
  }
  function conecta() { obs.observe(document.body, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ATR }); }
  const guardado = () => { try { return localStorage.getItem(K); } catch (e) { return null; } };
  const T = {
    idioma: () => IDI,
    t: tr,
    // idioma por defecto: el elegido; si no hay, el del navegador (catalán si lo tiene en catalán)
    inicial() { const g = guardado(); return g === 'ca' || g === 'es' ? g : (/^ca\b/i.test(navigator.language || '') ? 'ca' : 'es'); },
    pon(id) {
      IDI = id === 'ca' ? 'ca' : 'es';
      try { localStorage.setItem(K, IDI); } catch (e) { /* nada */ }
      document.documentElement.lang = IDI;
      if (document.body) { if (obs) obs.disconnect(); arbol(document.body); if (obs) conecta(); else vigila(); }
      document.title = IDI === 'ca' ? 'Grada Studio · Crea el vídeo del teu partit' : 'Grada Studio · Crea el vídeo de tu partido';
    },
  };
  IDI = T.inicial();
  document.documentElement.lang = IDI;
  if (IDI === 'ca') document.title = 'Grada Studio · Crea el vídeo del teu partit';
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => { arbol(document.body); vigila(); });
  else { arbol(document.body); vigila(); }
  window.Textos = T;
})();
