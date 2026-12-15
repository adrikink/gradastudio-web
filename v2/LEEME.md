# Grada V2 · generador de vídeos en el navegador (rediseño 13/12/2026: Canva + mockups de Adri)
Qué hace: Inicio («¿Qué vamos a crear hoy?», texto/voz, acciones, diseños) → Editor (vista previa grande; en móvil herramientas Estilo·Datos·Fotos·Colores·Formato; en escritorio pasos y vista previa fija) → Mis vídeos. Foto: Jugador/Equipo/Sin foto, recortada en el navegador o en un cuadro. 3 vídeos gratis y muro «Hazte Pro» (sin cobro: `PAGO_URL` vacía en app.js).
Cómo usarlo: servir `web-dominio/` como web estática y abrir `/v2/`. Usa el motor de `../prueba-generador/lib/generador.js` (+ `lib/fotos.js` para el recorte).
Piezas: `lib/entiende.js` (frase → datos), `lib/almacen.js` (club, listas, favoritos, cuenta gratis/Pro, Mis vídeos y foto del equipo; solo en el dispositivo), `lib/nombres.js` (nombre corto de los 81 estilos), `lib/motor.js`, `app.js`.
Probar: `node v2/lib/entiende.test.mjs` · URL: `?prueba=memoria`, `?prueba=navegador`, `?sinBienvenida`, `?prueba=1` (acepta el código GRADA-PRUEBA en el muro).

## Con foto / Sin foto (13/12/2026)
- Interruptor grande «Con foto / Sin foto» en Inicio, Estilos y recomendados; se guarda en el dispositivo (`grada_v2_confoto`, por defecto con foto). Al elegir un diseño, el editor arranca en ese modo; en Fotos se cambia.
- Sin foto: miniaturas `d/sf/*-sf.webp` (el escudo ocupa el hueco, centrado). Con foto en diseños sin hueco: si cabe, la foto se añade sola (`d/cf/*-cf.webp`); lista en `prueba-generador/fotos_extra.json`.

## Quitar elementos de la pieza (15/12/2026)
- En la vista previa: pasar el ratón marca un elemento, pulsar lo quita (móvil: tocar marca, «Quitar» o un segundo toque lo quita). «Deshacer» (y Cmd/Ctrl+Z), fichas «volver a poner» y «Restaurar todo».
- Se guarda en `S.datos.ocultos` (ids estables `ruta:etiqueta`, p. ej. `0.5:polygon`) + `S.datos.ocultosDe` (la pieza). Viaja con «Mis vídeos» y lo último usado; al cambiar de plantilla o de formato se borra.
- Motor (`prueba-generador/lib/generador.js`): `marcaGid` pone `data-gid` al cargar la plantilla; `Grada.ocultar(w, ids)`, `Grada.elementoEn(w, x, y)`, `Grada.cajaDe(w, id)`. `montar` aplica `datos.ocultos`, así que el vídeo descargado sale igual. Nunca se elige nada que cubra el 70 % del lienzo o más.

## Inicio como Canva y tutorial (15/12/2026)
- Inicio (también en ordenador, sin vista previa): 4 tarjetas grandes (Crear vídeo, Mis vídeos, Estilos, Kit del club), una tarjeta por momento (abre Estilos filtrado por ese momento) y un carrusel por momento con sus plantillas animadas (solo se cargan los vídeos visibles: 3 en móvil, 8 en ordenador). Pulsar una plantilla abre el editor con ella. Barra lateral fina en ordenador, con «Inicio».
- Tutorial de 5 pasos la primera vez (`grada_v2_tutorial` en localStorage; «Saltar tutorial», Esc o acabar lo marcan como visto). Botón «?» junto al título para volver a verlo. `?sinTutorial` lo desactiva para pruebas.
- Tutorial del editor (Crear vídeo): 6 pasos la primera vez (`grada_v2_tutorial_editor`); en el móvil abre la hoja «Datos» para enseñar dónde se cuenta el partido. Si se llega con el del inicio abierto, espera a que se cierre. Botón «?» en la cabecera del editor.
- Pruebas: `?sinTutorial` no enseña ninguno; `?tutorial` borra los dos «visto» (vuelven a salir: el del inicio al abrir y el del editor al entrar en Crear vídeo) y se quita de la dirección.
- Pasos de «Crea tu vídeo»: se marcan solo con lo que hace el usuario en este vídeo (`S.hecho`): 1 = enviar la frase o cambiar un dato a mano; 2 = elegir una plantilla a propósito (inicio, Estilos, recomendados); 3 = crear el vídeo. En el móvil van en una fila bajo la cabecera del editor.
- «Volver» en Estilos, Mis vídeos, Kit del club y el editor: vuelve a la vista anterior con el mismo scroll. Cada vista es una entrada del historial (`pushState`/`popstate`), así que el «atrás» del navegador y el gesto del móvil hacen lo mismo.
- Carruseles del inicio: si la plantilla no tiene vídeo del modo (con/sin foto), se enseña su vídeo de ejemplo. En la galería también, con la etiqueta «Ejemplo con foto / sin foto». En otros deportes, solo si la plantilla no lleva jugador ni cambia de fondo.
