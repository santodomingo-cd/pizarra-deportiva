/*
 * Reproductor de secuencias. Cada paso tiene dos fases:
 *   1) se dibujan sus trazos, uno detrás de otro
 *   2) las fichas se desplazan a su posición del paso siguiente
 * Si un trazo empieza en una ficha y acaba donde esa ficha estará después, la ficha recorre el trazo.
 */
(function (PD) {
  'use strict';
  const M = PD.model, ease = t => t < .5 ? 2 * t * t : 1 - (2 - 2 * t) ** 2 / 2;

  function route(a, b, strokes, r) {
    const A = [a.x, a.y], B = [b.x, b.y];
    for (const s of strokes) {
      if (!['free', 'line', 'dash'].includes(s.t) || s.p.length < 2) continue;
      const p = s.p, q = p[p.length - 1], near = r * 2.6;
      if (M.dist(p[0], A) < near && M.dist(q, B) < near) return [A, ...p.slice(1, -1), B];
      if (M.dist(q, A) < near && M.dist(p[0], B) < near) return [A, ...p.slice(1, -1).reverse(), B];
    }
    return [A, B];
  }
  function build(steps, g) {
    const segs = []; let t = 0;
    steps.forEach((s, i) => {
      const draw = s.strokes.length ? Math.min(3200, s.strokes.length * 650) + 350 : 450;
      segs.push({ i, type: 'draw', t0: t, d: draw }); t += draw;
      const n = steps[i + 1]; if (!n) return;
      const moves = s.tokens.map(a => { const b = n.tokens.find(x => x.k === a.k && x.n === a.n); return { a, b, path: b && M.dist([a.x, a.y], [b.x, b.y]) > .01 ? route(a, b, s.strokes, g.r) : null }; });
      const enter = n.tokens.filter(b => !s.tokens.some(a => a.k === b.k && a.n === b.n));
      const d = moves.some(m => m.path) ? 1300 : 350;
      segs.push({ i, type: 'move', t0: t, d, moves, enter }); t += d;
    });
    return { segs, total: t };
  }
  /* Fotograma en el instante t: { step, strokes:[{s,k}], fade, tokens } */
  function frame(tl, steps, t) {
    const seg = tl.segs.find(s => t < s.t0 + s.d) || tl.segs[tl.segs.length - 1];
    const k = Math.min(1, (t - seg.t0) / seg.d), st = steps[seg.i];
    if (seg.type === 'draw') {
      const n = st.strokes.length, each = n ? (seg.d - 350) / n : 1, e = t - seg.t0;
      return { step: seg.i, fade: 1, tokens: st.tokens, strokes: st.strokes.map((s, j) => ({ s, k: Math.max(0, Math.min(1, (e - j * each) / each)) })).filter(x => x.k > 0) };
    }
    const q = ease(k);
    return {
      step: seg.i, fade: 1 - k, strokes: st.strokes.map(s => ({ s, k: 1 })),
      tokens: seg.moves.map(m => {
        if (!m.b) return { ...m.a, op: 1 - k };
        if (!m.path) return m.a;
        const c = M.cut(m.path, q), p = c[c.length - 1];
        return { ...m.a, x: p[0], y: p[1] };
      }).concat(seg.enter.map(b => ({ ...b, op: k })))
    };
  }
  PD.player = { build, frame, startOf: (tl, i) => tl.segs.find(s => s.i === i && s.type === 'draw').t0 };
})(window.PD = window.PD || {});
