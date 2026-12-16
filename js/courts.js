/*
 * Pistas. Todas las medidas están en METROS.
 *
 * Cada deporte define `end`: las líneas de UN extremo, con la portería/canasta arriba
 * (x = ancho, y = distancia a la línea de fondo). Con eso se construyen las dos vistas:
 *   half -> el extremo tal cual (canasta o portería arriba)
 *   full -> el mismo extremo girado a izquierda y derecha (pista apaisada)
 */
(function (PD) {
  'use strict';
  const f = n => +n.toFixed(3);
  const line = (x1, y1, x2, y2, a = '') => `<line x1="${f(x1)}" y1="${f(y1)}" x2="${f(x2)}" y2="${f(y2)}" ${a}/>`;
  const rect = (x, y, w, h, a = '') => `<rect x="${f(x)}" y="${f(y)}" width="${f(w)}" height="${f(h)}" ${a}/>`;
  const circ = (x, y, r, a = '') => `<circle cx="${f(x)}" cy="${f(y)}" r="${f(r)}" ${a}/>`;
  const path = (d, a = '') => `<path d="${d}" ${a}/>`;
  const dot = (x, y, r) => circ(x, y, r, 'class="dot"');

  /* ---------- Baloncesto ---------- */
  const HOOP = 1.575, BOARD = 1.2;
  const hoop = line(6.6, BOARD, 8.4, BOARD, 'class="bold"') + line(7.5, BOARD, 7.5, HOOP - 0.225) + circ(7.5, HOOP, 0.225);
  // Zona de 4,90 m, línea de tiros libres a `ft` metros del fondo y semicírculo de 1,80 m
  const key = ft => rect(5.05, 0, 4.9, ft) + path(`M5.7 ${ft}A1.8 1.8 0 0 0 9.3 ${ft}`);
  const marks = [1.75, 2.6, 3, 3.85, 4.7].map(y => line(4.9, y, 5.05, y) + line(9.95, y, 10.1, y)).join('');
  const arcY = f(HOOP + Math.sqrt(6.75 ** 2 - 6.6 ** 2));
  const fibaEnd = hoop + key(5.8) + marks +
    path(`M0.9 0V${arcY}A6.75 6.75 0 0 0 14.1 ${arcY}V0`) +                         // línea de 6,75 m (0,90 m a banda)
    path(`M6.25 ${BOARD}V${HOOP}A1.25 1.25 0 0 0 8.75 ${HOOP}V${BOARD}`);            // semicírculo de no carga
  // Minibasket: tiro libre a 4 m del tablero; línea de 3 rectangular, a 4 m del eje de la pista
  const MINI_FT = BOARD + 4;
  const miniEnd = hoop + key(MINI_FT) + path(`M3.5 0V${MINI_FT}H11.5V0`);

  const basketFull = circ(14, 7.5, 1.8) + line(14, -0.15, 14, 15.15);
  const basketHalf = path('M5.7 14A1.8 1.8 0 0 1 9.3 14');

  // Posiciones iniciales [ancho, fondo] en tanto por uno
  const fiveOut = [[.5, .68], [.13, .5], [.87, .5], [.08, .1], [.92, .1]];
  const guard = (pts, depth) => pts.map(([x, y]) => [x + (.5 - x) * .28, y + (HOOP / depth - y) * .28]);
  const basketOwn = [[.5, .4], [.18, .32], [.82, .32], [.3, .16], [.7, .16]];

  /* ---------- Fútbol ---------- */
  const footEnd = rect(13.84, 0, 40.32, 16.5) + rect(24.84, 0, 18.32, 5.5) + rect(30.34, -2, 7.32, 2) + dot(34, 11, .35) +
    path(`M${f(34 - 7.3125)} 16.5A9.15 9.15 0 0 0 ${f(34 + 7.3125)} 16.5`) + path('M1 0A1 1 0 0 1 0 1') + path('M67 0A1 1 0 0 0 68 1');

  /* ---------- Fútbol sala ---------- */
  const futsalEnd = path('M2.42 0A6 6 0 0 0 8.42 6H11.58A6 6 0 0 0 17.58 0') + rect(8.5, -1, 3, 1) + dot(10, 6, .13) + dot(10, 10, .13) +
    path('M.25 0A.25 .25 0 0 1 0 .25') + path('M19.75 0A.25 .25 0 0 0 20 .25');

  /* ---------- Pádel ---------- */
  const padelEnd = line(0, 3.05, 10, 3.05) + line(5, 2.85, 5, 10) +                  // saque a 6,95 m de la red, central +20 cm
    path('M0 4V0H10V4', 'class="glass"') + line(0, 4, 0, 9, 'class="mesh"') + line(10, 4, 10, 9, 'class="mesh"');

  const C = {
    futbol: {
      logo: 9.15, logoHalf: 6.4, W: 68, L: 105, pad: 3, bg: '#e3ecdc', ink: '#2f4a33', ball: 'foot', players: 11, end: footEnd,
      full: circ(52.5, 34, 9.15) + dot(52.5, 34, .35) + line(52.5, 0, 52.5, 68),
      half: path('M24.85 52.5A9.15 9.15 0 0 1 43.15 52.5') + dot(34, 52.5, .35),
      own: [[.5, .035], [.86, .17], [.62, .15], [.38, .15], [.14, .17], [.5, .27], [.76, .31], [.24, .31], [.5, .44], [.82, .42], [.18, .42]],
      att: [[.5, .94], [.86, .69], [.62, .81], [.38, .81], [.14, .69], [.5, .64], [.74, .57], [.26, .57], [.5, .33], [.84, .36], [.16, .36]],
      def: [[.5, .05], [.2, .24], [.4, .21], [.6, .21], [.8, .24], [.5, .45], [.32, .47], [.68, .47], [.4, .69], [.28, .65], [.72, .65]]
    },
    futsal: {
      logo: 3, W: 20, L: 40, pad: 1.6, bg: '#dfe9ee', ink: '#27465a', ball: 'foot', players: 5, end: futsalEnd,
      full: circ(20, 10, 3) + dot(20, 10, .13) + line(20, 0, 20, 20) + [10, 15, 25, 30].map(x => line(x, 19.6, x, 20.4)).join(''),
      half: path('M7 20A3 3 0 0 1 13 20') + dot(10, 20, .13) + line(-.4, 10, .4, 10) + line(-.4, 15, .4, 15),
      own: [[.5, .04], [.5, .2], [.18, .3], [.82, .3], [.5, .42]],
      att: [[.5, .93], [.5, .76], [.1, .52], [.9, .52], [.5, .39]],
      def: [[.5, .05], [.5, .25], [.24, .42], [.76, .42], [.5, .62]]
    },
    fiba: {
      logo: 1.8, W: 15, L: 28, pad: 1, bg: '#f1e8d6', ink: '#453a2c', ball: 'basket', players: 5, end: fibaEnd,
      full: basketFull + line(8.325, -.15, 8.325, 0) + line(19.675, -.15, 19.675, 0),
      half: basketHalf + line(-.15, 8.325, 0, 8.325),
      own: basketOwn, att: fiveOut, def: guard(fiveOut, 14)
    },
    mini: {
      logo: 1.8, W: 15, L: 28, pad: 1, bg: '#f5e2d3', ink: '#54382a', ball: 'basket', players: 5, end: miniEnd,
      full: basketFull, half: basketHalf, own: basketOwn, att: fiveOut, def: guard(fiveOut, 14)
    },
    b3x3: {
      logo: 1.8, W: 15, L: 11, pad: 1, bg: '#e6e4ee', ink: '#3b3653', ball: 'basket', players: 3, end: fibaEnd, single: true, half: '',
      att: [[.5, .86], [.12, .55], [.88, .55]], def: guard([[.5, .86], [.12, .55], [.88, .55]], 11)
    },
    padel: {
      logo: 1.6, logoHalf: 1, W: 10, L: 20, pad: 1, bg: '#d9e6f2', ink: '#1f4468', ball: 'padel', players: 2, end: padelEnd, walls: true,
      full: line(10, -.25, 10, 10.25, 'class="net"') + dot(10, -.25, .12) + dot(10, 10.25, .12),
      half: line(-.25, 10, 10.25, 10, 'class="net"') + dot(-.25, 10, .12) + dot(10.25, 10, .12),
      own: [[.25, .12], [.75, .12]], att: [[.25, .72], [.75, .72]], def: [[.25, .2], [.75, .2]]
    }
  };

  /* Devuelve la geometría lista para pintar de un deporte y una vista. */
  const cache = {};
  function get(sport, view) {
    const c = C[sport];
    if (c.single) view = 'half';
    const k = sport + view;
    if (cache[k]) return cache[k];
    const isFull = view === 'full';
    const w = isFull ? c.L : c.W, h = isFull ? c.W : (c.single ? c.L : c.L / 2);
    const vb = [-c.pad, -c.pad, w + 2 * c.pad, h + 2 * c.pad];
    const u = Math.max(vb[2], vb[3]);
    const body = isFull
      ? `<g transform="matrix(0 -1 1 0 0 ${c.W})">${c.end}</g><g transform="matrix(0 1 -1 0 ${c.L} 0)">${c.end}</g>${c.full}`
      : c.end + c.half;
    /* Escudo [centro x, centro y, radio]: en el círculo central (pista completa) o en la
       esquina libre junto al medio campo, abajo a la derecha (media pista). */
    const q = c.logoHalf || c.logo, gap = c.W * .035;
    const logo = isFull ? [w / 2, h / 2, c.logo * .97] : [w - q - gap, h - q - gap, q];
    const spot = (team, n) => {
      if (isFull) {
        const [x, d] = c.own[n - 1];
        return team === 'a' ? [d * c.L, (1 - x) * c.W] : [(1 - d) * c.L, x * c.W];
      }
      const [x, y] = (team === 'a' ? c.att : c.def)[n - 1];
      return [x * w, y * h];
    };
    return cache[k] = {
      sport, view, w, h, vb, u, logo, bg: c.bg, ink: c.ink, ball: c.ball, players: c.players, spot,
      r: u * (isFull ? .021 : .027),
      markup: (c.walls ? '' : rect(0, 0, w, h)) + body
    };
  }
  PD.courts = { ids: Object.keys(C), get, isSingle: s => !!C[s].single };
})(window.PD = window.PD || {});
