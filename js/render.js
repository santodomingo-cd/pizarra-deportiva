/* Dibujo en SVG: pista, trazos y fichas. Solo genera cadenas, no guarda estado. */
(function (PD) {
  'use strict';
  const M = PD.model, f = n => +n.toFixed(3);

  /* El escudo se carga una sola vez en la página y se reutiliza con <use> (también en las miniaturas) */
  const L = PD.logo, R0 = .5603;      // R0: radio del círculo que envuelve el escudo, respecto a su alto
  if (L) document.querySelector('.sprite').insertAdjacentHTML('beforeend',
    `<symbol id="club-logo" viewBox="0 0 ${L.w} ${L.h}"><image href="${L.src}" width="${L.w}" height="${L.h}"/></symbol>`);
  function logo(g, rot) {
    if (!L) return '';
    const [x, y, r] = g.logo, h = r / R0, w = h * L.w / L.h;
    return `<use href="#club-logo" x="${f(-w / 2)}" y="${f(-h / 2)}" width="${f(w)}" height="${f(h)}" transform="translate(${f(x)} ${f(y)})${rot ? ' rotate(-90)' : ''}" opacity="${L.opacity}"/>`;
  }

  /* Estilos del dibujo: los comparten la página y las imágenes exportadas */
  const CSS = `.tok text{font-family:system-ui,"Segoe UI",Roboto,sans-serif;stroke:none}
.tok{stroke-linecap:butt}
.court{stroke:var(--ink);stroke-width:var(--lw);stroke-linecap:butt;stroke-linejoin:miter}
.court .dot{fill:var(--ink);stroke:none}
.court .bold,.court .net{stroke-width:calc(var(--lw)*1.7)}
.court .glass{stroke:#3f9ad6;stroke-width:calc(var(--lw)*2.6)}
.court .mesh{stroke-width:calc(var(--lw)*1.8);stroke-dasharray:.14 .12}`;
  document.head.insertAdjacentHTML('beforeend', `<style>${CSS}</style>`);

  const base = g => `<rect x="${g.vb[0]}" y="${g.vb[1]}" width="${g.vb[2]}" height="${g.vb[3]}" fill="${g.bg}"/>` +
    `<g class="court" style="--ink:${g.ink};--lw:${f(g.u * .0034)}">${g.markup}</g>`;
  const court = (g, rot) => base(g) + logo(g, rot);

  function stroke(s, g, k = 1) {
    const w = f(g.u * M.WIDTHS[s.w]);
    let a = `fill="none" stroke="${s.c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"`;
    if (s.t === 'dash') a += ` stroke-dasharray="${f(g.u * .014)} ${f(g.u * .014 + w)}"`;
    const p = M.cut(M.outline(s), k);
    if (p.length === 1) return `<circle cx="${f(p[0][0])}" cy="${f(p[0][1])}" r="${w / 2}" fill="${s.c}"/>`;
    let d = `M${f(p[0][0])} ${f(p[0][1])}`;
    if (s.t === 'free') {                          // curva suave por los puntos medios
      for (let i = 1; i < p.length - 1; i++) d += `Q${f(p[i][0])} ${f(p[i][1])} ${f((p[i][0] + p[i + 1][0]) / 2)} ${f((p[i][1] + p[i + 1][1]) / 2)}`;
      const e = p[p.length - 1]; d += `L${f(e[0])} ${f(e[1])}`;
    } else {
      for (let i = 1; i < p.length; i++) d += `L${f(p[i][0])} ${f(p[i][1])}`;
      if (k >= 1 && (s.t === 'rect' || s.t === 'circle')) d += 'Z';
    }
    return `<path d="${d}" ${a}/>`;
  }

  function ball(kind, r) {
    const sw = f(r * .13);
    if (kind === 'basket') return `<circle r="${r}" fill="#ee8a35" stroke="#43240c" stroke-width="${sw}"/><path d="M${-r} 0H${r}M0 ${-r}V${r}M${-r * .7} ${-r * .7}Q0 0 ${-r * .7} ${r * .7}M${r * .7} ${-r * .7}Q0 0 ${r * .7} ${r * .7}" fill="none" stroke="#43240c" stroke-width="${sw}"/>`;
    if (kind === 'padel') return `<circle r="${r}" fill="#d6ee3c" stroke="#4d5a08" stroke-width="${sw}"/><path d="M${-r * .7} ${-r * .7}Q0 0 ${-r * .7} ${r * .7}M${r * .7} ${-r * .7}Q0 0 ${r * .7} ${r * .7}" fill="none" stroke="#fff" stroke-width="${sw}"/>`;
    const pent = Array.from({ length: 5 }, (_, i) => { const a = -Math.PI / 2 + i * Math.PI * .4; return [Math.cos(a), Math.sin(a)]; });
    return `<circle r="${r}" fill="#fff" stroke="#15191e" stroke-width="${sw}"/><path d="M${pent.map(p => `${f(p[0] * r * .42)} ${f(p[1] * r * .42)}`).join('L')}Z" fill="#15191e"/>` +
      `<path d="${pent.map(p => `M${f(p[0] * r * .42)} ${f(p[1] * r * .42)}L${f(p[0] * r)} ${f(p[1] * r)}`).join('')}" stroke="#15191e" stroke-width="${sw}"/>`;
  }
  let look = PD.dolls.clean();                     // muñecos o números, sexo y tono de piel
  function token(t, g, rot, op = 1) {
    const r = f(g.r), o = op < 1 ? ` opacity="${f(op)}"` : '';
    const open = `<g class="tok" transform="translate(${f(t.x)} ${f(t.y)})${rot ? ' rotate(-90)' : ''}"${o}>`;
    if (t.k === 'b') return open + ball(g.ball, f(r * .62)) + '</g>';
    if (look.style === 'doll') return open + `<g transform="scale(${f(g.r * 1.12)})">${PD.dolls.draw(t.k, t.n, look[t.k], g.sport)}</g></g>`;
    return open + `<circle r="${r}" fill="${t.k === 'a' ? '#c8500f' : '#2c5fb3'}" stroke="#fff" stroke-width="${f(r * .14)}"/>` +
      `<text y="${f(r * .38)}" font-size="${f(r * 1.08)}" text-anchor="middle" fill="#fff" font-weight="700">${t.n}</text></g>`;
  }
  // De arriba abajo, para que quien está más cerca tape a quien está detrás; el balón, siempre encima
  const tokens = (l, g, rot) => l.slice().sort((a, b) => (a.k === 'b') - (b.k === 'b') || (rot ? a.x - b.x : a.y - b.y)).map(t => token(t, g, rot, t.op)).join('');

  /* Miniatura completa (pasos y lista de guardadas) */
  const thumb = (sport, view, step) => {
    const g = PD.courts.get(sport, view);
    return `<svg viewBox="${g.vb.join(' ')}" aria-hidden="true">${court(g)}${step.strokes.map(s => stroke(s, g)).join('')}${tokens(step.tokens, g, false)}</svg>`;
  };
  /* Imagen PNG (Blob). Se pinta por capas —pista, escudo y dibujo— porque Safari no siempre
     carga una imagen incrustada dentro de un SVG. `drawing` es el SVG de trazos y fichas. */
  const load = src => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; });
  async function photo(g, rot, drawing) {
    const [vx, vy, vw, vh] = g.vb, box = rot ? [-(vy + vh), vx, vh, vw] : g.vb, k = 2000 / g.u;
    const W = Math.round(box[2] * k), H = Math.round(box[3] * k), c = document.createElement('canvas'), x = c.getContext('2d');
    c.width = W; c.height = H;
    const svg = inner => load('data:image/svg+xml;charset=utf-8,' + encodeURIComponent(
      `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="${box.join(' ')}" fill="none"><style>${CSS}</style><g${rot ? ' transform="rotate(90)"' : ''}>${inner}</g></svg>`));
    x.drawImage(await svg(base(g)), 0, 0, W, H);
    if (L) {
      const [lx, ly, r] = g.logo, h = r / R0 * k, w = h * L.w / L.h, cx = (rot ? -ly : lx) - box[0], cy = (rot ? lx : ly) - box[1];
      x.globalAlpha = L.opacity; x.drawImage(await load(L.src), cx * k - w / 2, cy * k - h / 2, w, h); x.globalAlpha = 1;
    }
    x.drawImage(await svg(drawing), 0, 0, W, H);
    return new Promise((ok, no) => c.toBlob(b => b ? ok(b) : no(new Error('toBlob')), 'image/png'));
  }
  PD.render = { setLook: l => { look = l; }, photo, court, stroke, token, tokens, thumb };
})(window.PD = window.PD || {});
