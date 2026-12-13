# Grada V2 · generador de vídeos en el navegador
Qué hace: el club cuenta el partido por chat, audio o rellenando la ficha, elige estilo y se crea el MP4 en su móvil (sin servidor).
Cómo usarlo: servir `web-dominio/` como web estática y abrir `/v2/`. Usa el motor de `../prueba-generador/lib/generador.js`.
Piezas: `lib/entiende.js` (frase → datos, sin IA), `lib/motor.js` (une la web y el motor), `lib/almacen.js` (tu club y Mis vídeos, solo en el dispositivo), `app.js` (pantallas).
Probar: `node v2/lib/entiende.test.mjs` · ganchos de prueba en la URL: `?prueba=memoria` y `?prueba=navegador`.
