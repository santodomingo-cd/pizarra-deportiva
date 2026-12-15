/* Modelo de datos, geometría de los trazos y almacenamiento local. */
(function (PD) {
  'use strict';
  const COLORS = ['#1f2933', '#e03131', '#1c7ed6', '#2f9e44', '#f08c00', '#ffffff'];
  const WIDTHS = [.004, .007, .012];               // relativos al tamaño de la pista
  const TOOLS = ['free', 'line', 'dash', 'circle', 'rect'];
  const KINDS = ['board', 'seq'], VIEWS = ['half', 'full'];
  const clone = o => JSON.parse(JSON.stringify(o));
  const r3 = n => Math.round(n * 1000) / 1000;
  const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
  const emptyStep = () => ({ strokes: [], tokens: [] });
  const newDoc = () => ({ id: null, name: '', dirty: false, cur: 0, steps: [emptyStep()] });

  /* ---- Geometría ---- */
  const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
  function outline(s) {                            // cualquier trazo como lista de puntos
    const p = s.p;
    if (s.t === 'rect') { const [a, b] = p; return [a, [b[0], a[1]], b, [a[0], b[1]], a]; }
    if (s.t === 'circle') {
      const [a, b] = p, cx = (a[0] + b[0]) / 2, cy = (a[1] + b[1]) / 2, rx = Math.abs(a[0] - b[0]) / 2, ry = Math.abs(a[1] - b[1]) / 2;
      return Array.from({ length: 49 }, (_, i) => [cx + rx * Math.cos(i * Math.PI / 24), cy + ry * Math.sin(i * Math.PI / 24)]);
    }
    return p;
  }
  function segDist(p, a, b) {
    const dx = b[0] - a[0], dy = b[1] - a[1], l = dx * dx + dy * dy;
    const t = l ? Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / l)) : 0;
    return dist(p, [a[0] + t * dx, a[1] + t * dy]);
  }
  function hit(s, p, tol) {
    const o = outline(s);
    if (o.length === 1) return dist(o[0], p) <= tol;
    for (let i = 1; i < o.length; i++) if (segDist(p, o[i - 1], o[i]) <= tol) return true;
    return false;
  }
  /* Parte inicial (k de 0 a 1) de una polilínea; el último punto es la posición actual. */
  function cut(pts, k) {
    if (k >= 1 || pts.length < 2) return pts;
    let total = 0; for (let i = 1; i < pts.length; i++) total += dist(pts[i - 1], pts[i]);
    let left = total * Math.max(0, k); const out = [pts[0]];
    for (let i = 1; i < pts.length; i++) {
      const d = dist(pts[i - 1], pts[i]);
      if (d >= left) { const t = d ? left / d : 0; out.push([pts[i - 1][0] + (pts[i][0] - pts[i - 1][0]) * t, pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * t]); break; }
      out.push(pts[i]); left -= d;
    }
    return out;
  }

  /* ---- Validación: todo lo que viene de un archivo o del navegador pasa por aquí ---- */
  const num = n => typeof n === 'number' && isFinite(n) && Math.abs(n) < 1000;
  const pt = p => Array.isArray(p) && num(p[0]) && num(p[1]);
  function cleanStep(s, sport) {
    const max = PD.courts.get(sport, 'half').players, seen = new Set();
    return {
      strokes: (Array.isArray(s && s.strokes) ? s.strokes : []).filter(k => k && TOOLS.includes(k.t) && COLORS.includes(k.c) && [0, 1, 2].includes(k.w) &&
        Array.isArray(k.p) && k.p.length && k.p.every(pt) && (k.t === 'free' || k.p.length === 2))
        .map(k => ({ t: k.t, c: k.c, w: k.w, p: k.p.map(p => [r3(p[0]), r3(p[1])]) })),
      tokens: (Array.isArray(s && s.tokens) ? s.tokens : []).filter(k => {
        if (!k || !['a', 'd', 'b'].includes(k.k) || !num(k.x) || !num(k.y)) return false;
        if (k.k === 'b' ? k.n !== 0 : !(Number.isInteger(k.n) && k.n >= 1 && k.n <= max)) return false;
        const id = k.k + k.n; if (seen.has(id)) return false; seen.add(id); return true;
      }).map(k => ({ k: k.k, n: k.n, x: r3(k.x), y: r3(k.y) }))
    };
  }
  const cleanSteps = (a, sport, kind) => {
    const s = (Array.isArray(a) ? a : []).slice(0, kind === 'board' ? 1 : 60).map(x => cleanStep(x, sport));
    return s.length ? s : [emptyStep()];
  };
  function cleanDoc(d, sport, kind) {
    if (!d || typeof d !== 'object') return newDoc();
    const steps = cleanSteps(d.steps, sport, kind);
    return { id: typeof d.id === 'string' ? d.id : null, name: String(d.name || '').slice(0, 60), dirty: !!d.dirty,
      cur: Number.isInteger(d.cur) ? Math.max(0, Math.min(steps.length - 1, d.cur)) : 0, steps };
  }
  function cleanItem(i) {
    if (!i || typeof i.id !== 'string' || !PD.courts.ids.includes(i.sport) || !VIEWS.includes(i.view) || !KINDS.includes(i.kind)) return null;
    return { id: i.id.slice(0, 40), sport: i.sport, view: i.view, kind: i.kind, name: String(i.name || '—').slice(0, 60),
      updated: typeof i.updated === 'number' && isFinite(i.updated) ? i.updated : 0, steps: cleanSteps(i.steps, i.sport, i.kind) };
  }

  /* ---- localStorage ---- */
  const K_LIB = 'pizarra-deportiva:guardadas', K_STATE = 'pizarra-deportiva:estado';
  const read = k => { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } };
  const write = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } };
  const library = () => { const l = read(K_LIB); return (Array.isArray(l) ? l : []).map(cleanItem).filter(Boolean); };

  PD.model = {
    COLORS, WIDTHS, TOOLS, KINDS, VIEWS, clone, r3, uid, emptyStep, newDoc, dist, outline, hit, cut, cleanDoc, cleanItem,
    library, saveLibrary: l => write(K_LIB, l), loadState: () => read(K_STATE), saveState: s => write(K_STATE, s)
  };
})(window.PD = window.PD || {});
