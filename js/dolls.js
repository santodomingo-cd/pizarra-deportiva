/*
 * Muñecos: dibujo original en SVG, en unidades del radio de la ficha (1 = radio).
 * El punto (0,0) es el centro de la camiseta, donde va el dorsal.
 */
(function (PD) {
  'use strict';
  const SKINS = [                                  // piel, sombra, pelo
    ['#fbdcc3', '#e8b592', '#b5763a'], ['#efc09a', '#d69a6c', '#5b3a24'], ['#d19a68', '#b27a49', '#33211a'],
    ['#9b6540', '#7d4d2d', '#231713'], ['#62402c', '#482c1d', '#17100d']
  ];
  const SEXES = ['f', 'm'];
  const KIT = { a: ['#d5570f', '#8f3605'], d: ['#2c5fb3', '#173b78'] };

  const LEGS = 'M-.42 .62V1.2H-.1V.8H.1V1.2H.42V.62Z';
  const SHOES = 'M-.5 1.16H-.08V1.4H-.6Q-.62 1.2 -.5 1.16ZM.5 1.16H.08V1.4H.6Q.62 1.2 .5 1.16Z';
  const ARMS = 'M-.6 -.1L-.86 .36M.6 -.1L.86 .36';
  const SHIRT = 'M-.3 -.46H.3Q.56 -.44 .7 -.26L.84 .02L.6 .14L.54 .06V.6H-.54V.06L-.6 .14L-.84 .02L-.7 -.26Q-.56 -.44 -.3 -.46Z';
  const SHORTS = 'M-.54 .54H.54L.56 .94H.06L0 .8L-.06 .94H-.56Z';
  const HAIR = {
    f: {                                           // melena recogida en coleta
      back: 'M-.66 -.95A.66 .68 0 0 1 .66 -.95Q.68 -.62 .5 -.5H-.5Q-.68 -.62 -.66 -.95ZM.46 -1.42Q1.06 -1.6 1.1 -1.1Q1.12 -.72 .88 -.5Q.86 -.86 .58 -1.04Z',
      front: 'M-.62 -.92Q-.66 -1.62 0 -1.62Q.66 -1.62 .62 -.92Q.5 -1.2 .2 -1.3Q-.2 -1.06 -.62 -.92Z'
    },
    m: {                                           // pelo corto
      back: 'M-.62 -1A.62 .62 0 0 1 .62 -1L.56 -.86H-.56Z',
      front: 'M-.63 -.98Q-.74 -1.58 -.2 -1.6Q.1 -1.74 .42 -1.56Q.76 -1.42 .63 -.98Q.56 -1.16 .44 -1.24Q0 -1.12 -.4 -1.26Q-.56 -1.16 -.63 -.98Z'
    }
  };
  function draw(team, n, look, sport) {
    const [skin, shade, hair] = SKINS[look.skin], [kit, dark] = KIT[team], h = HAIR[look.sex];
    const racket = sport === 'padel' ? '<path d="M.86 .36L1 .1" stroke="#222a33" stroke-width=".14"/><ellipse cx="1.12" cy="-.2" rx=".27" ry=".34" fill="#222a33" stroke="#fff" stroke-width=".06"/>' : '';
    return '<g stroke-linecap="round" stroke-linejoin="round">' +
      '<ellipse cy="1.38" rx=".78" ry=".16" fill="#000" opacity=".2"/>' +
      // contorno blanco, para que destaque sobre la pista, el escudo y los trazos
      `<g fill="#fff" stroke="#fff" stroke-width=".26"><path d="${h.back}${h.front}${SHIRT}${LEGS}${SHOES}"/><path d="${ARMS}" stroke-width=".48"/></g>` +
      `<path d="${h.back}" fill="${hair}"/><path d="${LEGS}" fill="${skin}"/><path d="${SHOES}" fill="#222a33"/>` +
      `<path d="${ARMS}" fill="none" stroke="${skin}" stroke-width=".24"/>${racket}` +
      `<path d="M-.14 -.62H.14V-.4Q0 -.3 -.14 -.4Z" fill="${shade}"/><path d="${SHORTS}" fill="${dark}"/><path d="${SHIRT}" fill="${kit}"/>` +
      `<circle cy="-1" r=".54" fill="${skin}"/><circle cx="-.54" cy="-.94" r=".1" fill="${skin}"/><circle cx=".54" cy="-.94" r=".1" fill="${skin}"/>` +
      `<path d="${h.front}" fill="${hair}"/>` +
      `<circle cx="-.2" cy="-.95" r=".075" fill="#1b1512"/><circle cx=".2" cy="-.95" r=".075" fill="#1b1512"/>` +
      `<path d="M-.14 -.75Q0 -.62 .14 -.75" fill="none" stroke="#1b1512" stroke-width=".06"/>` +
      `</g><text y=".4" font-size=".86" text-anchor="middle" fill="#fff" font-weight="800">${n}</text>`;
  }
  const preview = (team, look) => `<svg viewBox="-1.25 -1.85 2.5 3.4" aria-hidden="true">${draw(team, '', look)}</svg>`;

  /* Aspecto elegido por el usuario; si falta algo o no es válido, se usa el de partida */
  function clean(l) {
    const one = (x, sex) => ({ sex: x && SEXES.includes(x.sex) ? x.sex : sex, skin: x && Number.isInteger(x.skin) && SKINS[x.skin] ? x.skin : 1 });
    l = l && typeof l === 'object' ? l : {};
    return { style: l.style === 'num' ? 'num' : 'doll', a: one(l.a, 'f'), d: one(l.d, 'f') };
  }
  PD.dolls = { SKINS, SEXES, draw, preview, clean, top: 1.7, bottom: 1.45 };
})(window.PD = window.PD || {});
