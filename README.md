# Pizarra Deportiva

Pizarra táctica para entrenadores. Dibuja jugadas, encadénalas por pasos y reprodúcelas animadas, en móvil, tableta u ordenador.

![Captura de la pizarra](docs/captura.png)

**Deportes:** fútbol · fútbol sala · baloncesto FIBA · minibasket · baloncesto 3x3 · pádel

## Ejecutarlo

No hay nada que instalar ni compilar.

- **Lo más rápido:** abre `index.html` con doble clic.
- **Con servidor local** (necesario para probar el modo sin conexión):

  ```bash
  python -m http.server 8000
  # o bien: npx serve
  ```

  y entra en <http://localhost:8000>.

## Subirlo a GitHub y publicarlo

1. Crea un repositorio vacío en GitHub y, desde esta carpeta:

   ```bash
   git init -b main
   git add .
   git commit -m "Pizarra Deportiva"
   git remote add origin https://github.com/TU-USUARIO/pizarra-deportiva.git
   git push -u origin main
   ```

2. En el repositorio: **Settings → Pages → Deploy from a branch → `main` / `(root)` → Save**.
3. En un par de minutos estará en `https://TU-USUARIO.github.io/pizarra-deportiva/`.

Con GitHub gratuito, Pages solo funciona en repositorios públicos. También sirve cualquier alojamiento estático (Cloudflare Pages, Netlify, un IIS…).

## Qué hace

- Trazos: mano alzada, línea recta, discontinua, círculo y cuadrado; 6 colores y 3 grosores.
- Borrador, deshacer, rehacer y limpiar.
- Jugadores como muñecos con dorsal o como fichas numeradas, y balón. En los muñecos se elige chica o chico y el tono de piel de cada equipo; la elección se recuerda.
- Los jugadores se colocan solos y se arrastran.
- Escudo del club en el círculo central (pista completa) o en la esquina junto al medio campo (media pista).
- Media pista o pista completa (el 3x3 solo tiene una). En vertical, la pista se gira si así se ve más grande.
- Secuencias por pasos, con el paso anterior en transparencia y reproducción a 0,5×, 1×, 1,5× y 2×.
  Si un trazo sale de una ficha y termina donde estará en el paso siguiente, la ficha recorre ese trazo.
- Exportar la secuencia a vídeo MP4 o a GIF animado, sin servidor. El MP4 necesita un navegador con codificador H.264 (Chrome, Edge o Safari actualizados); el GIF funciona en todos.
- Guardar la pizarra como imagen PNG: en móvil se comparte directamente; en ordenador se descarga.
- Guardar, abrir, exportar e importar. Español e inglés.
- Publicada en una web, se puede instalar en el móvil y funciona sin conexión tras la primera visita.

Todo se guarda en el navegador de cada dispositivo (`localStorage`); no hay servidor ni cuentas. Para pasar jugadas a otro dispositivo, usa **Exportar todo** e **Importar**.

### Atajos de teclado

| Tecla | Acción |
|---|---|
| `P` `L` `D` `C` `S` | Mano alzada, línea, discontinua, círculo, cuadrado |
| `E` | Borrador |
| `Ctrl+Z` / `Ctrl+Y` | Deshacer / rehacer |
| `Ctrl+S` | Guardar |
| `←` `→` `Espacio` `Esc` | En reproducción: paso anterior, siguiente, pausa, salir |

## Medidas de las pistas

| Deporte | Pista | Líneas principales |
|---|---|---|
| Fútbol | 105 × 68 m | Área 16,5 m · área pequeña 5,5 m · penalti 11 m · círculo 9,15 m |
| Fútbol sala | 40 × 20 m | Área 6 m · penalti 6 m · doble penalti 10 m · círculo 3 m |
| Baloncesto FIBA | 28 × 15 m | Triple 6,75 m · tiro libre 5,80 m del fondo · zona 4,90 m |
| Minibasket | 28 × 15 m | Tiro libre a 4 m del tablero · triple rectangular, a 4 m del eje de la pista |
| 3x3 | 15 × 11 m | Línea de 2 puntos 6,75 m · tiro libre 5,80 m |
| Pádel | 20 × 10 m | Saque a 6,95 m de la red · central prolongada 20 cm |

En minibasket la línea de tres cambia según la competición: algunas usan la propia zona. Se ajusta en `miniEnd`, dentro de `js/courts.js`.

## Estructura

```
index.html        Página e iconos
css/styles.css    Estilos
js/i18n.js        Textos ES / EN
js/logo.js        Escudo del club en base64
js/courts.js      Pistas y posiciones iniciales, en metros
js/model.js       Datos, geometría, validación y guardado
js/dolls.js       Muñecos: dibujo, tonos de piel y peinados
js/render.js      Dibujo SVG
js/player.js      Animación de secuencias
js/export.js      Exportación a MP4 y GIF
js/app.js         Interacción
sw.js             Funcionamiento sin conexión
```

Para añadir un deporte: una entrada nueva en `C` (`js/courts.js`) y su nombre en `sports` (`js/i18n.js`).

Si añades o renombras archivos, actualiza también la lista `FILES` de `sw.js`.
