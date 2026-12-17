/* Aplicación: estado, interacción y pantalla. */
(function (PD) {
  'use strict';
  const M = PD.model, R = PD.render, P = PD.player, $ = id => document.getElementById(id);
  const use = (b, icon) => b.querySelector('use').setAttribute('href', '#i-' + icon);
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  /* ================= Estado ================= */
  const S = { lang: 'es', sport: 'fiba', view: 'half', mode: 'board', tool: 'free', color: 1, width: 1, look: PD.dolls.clean(), docs: {} };
  (function restore() {
    const s = M.loadState(); if (!s || typeof s !== 'object') return;
    if (PD.i18n[s.lang]) S.lang = s.lang;
    if (PD.courts.ids.includes(s.sport)) S.sport = s.sport;
    if (M.VIEWS.includes(s.view)) S.view = s.view;
    if (M.KINDS.includes(s.mode)) S.mode = s.mode;
    if (M.TOOLS.includes(s.tool)) S.tool = s.tool;
    if (M.COLORS[s.color]) S.color = s.color;
    if (M.WIDTHS[s.width]) S.width = s.width;
    S.look = PD.dolls.clean(s.look);
    for (const sp of PD.courts.ids) for (const v of M.VIEWS) for (const k of M.KINDS) {
      const id = `${sp}:${v}:${k}`; if (s.docs && s.docs[id]) S.docs[id] = M.cleanDoc(s.docs[id], sp, k);
    }
  })();
  R.setLook(S.look);
  const hist = {};                                 // deshacer/rehacer, uno por pizarra
  const t = k => PD.i18n[S.lang][k];
  const view = () => PD.courts.isSingle(S.sport) ? 'half' : S.view;
  const keyOf = (mode = S.mode) => `${S.sport}:${view()}:${mode}`;
  const doc = () => S.docs[keyOf()] || (S.docs[keyOf()] = M.newDoc());
  const H = () => hist[keyOf()] || (hist[keyOf()] = { undo: [], redo: [] });
  const step = () => { const d = doc(); return d.steps[d.cur]; };
  const geo = () => PD.courts.get(S.sport, view());
  const isEmpty = d => !d.id && d.steps.every(s => !s.strokes.length && !s.tokens.length);

  let saveTimer, warned = false;
  function persist() {
    clearTimeout(saveTimer); saveTimer = 0;
    if (!M.saveState(S) && !warned) { warned = true; toast(t('noStore')); }
  }
  const persistSoon = () => { clearTimeout(saveTimer); saveTimer = setTimeout(persist, 250); };
  addEventListener('pagehide', () => { if (saveTimer) persist(); });

  /* Registra el estado anterior y aplica un cambio */
  function pushHistory(before) { const h = H(); h.undo.push(before); if (h.undo.length > 80) h.undo.shift(); h.redo = []; }
  function change(fn, dirty = true) {
    const before = JSON.stringify(doc()); fn(doc());
    if (JSON.stringify(doc()) === before) return;
    pushHistory(before); if (dirty) doc().dirty = true; refresh();
  }
  function travel(from, to) {
    const h = H(); if (!h[from].length || gesture) return;
    h[to].push(JSON.stringify(doc())); S.docs[keyOf()] = JSON.parse(h[from].pop()); refresh();
  }

  /* ================= Pintado ================= */
  const board = $('board'), rot = $('rot');
  let rotated = false;
  function layout() {
    const g = geo(), [vx, vy, vw, vh] = g.vb, st = $('stage'), cs = getComputedStyle(st);
    const W = st.clientWidth - 12, Hh = st.clientHeight - 12 - parseFloat(cs.paddingBottom);
    const a = Math.min(W / vw, Hh / vh), b = Math.min(W / vh, Hh / vw);
    rotated = b > a * 1.1;                         // en vertical, la pista se gira si así se ve más grande
    const k = Math.max(0, rotated ? b : a);
    board.setAttribute('width', (rotated ? vh : vw) * k); board.setAttribute('height', (rotated ? vw : vh) * k);
    board.setAttribute('viewBox', rotated ? `${-(vy + vh)} ${vx} ${vh} ${vw}` : g.vb.join(' '));
    rot.setAttribute('transform', rotated ? 'rotate(90)' : '');
    scale = k;
    if (play) drawFrame(); else draw();
  }
  let scale = 1, courtKey = '';
  function drawCourt() { const g = geo(), k = g.sport + g.view + rotated; if (k !== courtKey) { courtKey = k; $('g-court').innerHTML = R.court(g, rotated); } }
  function drawTokens() { $('g-tokens').innerHTML = R.tokens(step().tokens, geo(), rotated); }
  function drawGhost() {
    const d = doc(), prev = S.mode === 'seq' && d.cur > 0 && d.steps[d.cur - 1], g = geo();
    $('g-ghost').setAttribute('opacity', '.28');
    $('g-ghost').innerHTML = !prev ? '' : prev.strokes.map(s => R.stroke(s, g)).join('') +
      R.tokens(prev.tokens.filter(p => !step().tokens.some(x => x.k === p.k && x.n === p.n && M.dist([x.x, x.y], [p.x, p.y]) < .01)), g, rotated);
  }
  function drawStrokes() { const g = geo(); $('g-strokes').removeAttribute('opacity'); $('g-strokes').innerHTML = step().strokes.map(s => R.stroke(s, g)).join(''); }
  function draw() { drawCourt(); drawGhost(); drawStrokes(); drawTokens(); $('g-live').innerHTML = ''; }

  const seg = (el, items, cur, on) => {
    el.innerHTML = items.map(i => `<button type="button" data-v="${i.v}" aria-pressed="${i.v === cur}" ${i.l ? `aria-label="${esc(i.l)}" title="${esc(i.l)}"` : ''} ${i.st || ''} class="${i.c || ''}">${i.h}</button>`).join('');
    el.onclick = e => { const b = e.target.closest('button'); if (b) on(b.dataset.v); };
  };
  const label = (id, text, tip = text) => { const b = $(id), s = b.querySelector('span'); if (s) s.textContent = text; b.setAttribute('aria-label', tip); b.title = tip; };

  /* Textos y controles que dependen de idioma, deporte, modo o herramienta */
  function chrome() {
    document.documentElement.lang = S.lang;
    const sp = $('sport'), grass = S.sport === 'futbol' ? 'F' : '', m = S.mode;
    sp.setAttribute('aria-label', t('sport'));
    sp.innerHTML = PD.courts.ids.map(i => `<option value="${i}" ${i === S.sport ? 'selected' : ''}>${t('sports')[i]}</option>`).join('');
    $('view').hidden = PD.courts.isSingle(S.sport);
    seg($('view'), M.VIEWS.map(v => ({ v, l: t(v + grass), h: `<span class="long">${t(v + grass)}</span><span class="short">${t(v + grass + 'S')}</span>` })), view(), v => { S.view = v; go(); });
    $('lang').setAttribute('aria-label', t('language'));
    seg($('lang'), ['es', 'en'].map(v => ({ v, h: v.toUpperCase() })), S.lang, v => { S.lang = v; go(); });
    $('mode').setAttribute('aria-label', t('mode'));
    seg($('mode'), [{ v: 'board', l: t('board'), h: `<svg><use href="#i-board"/></svg><span>${t('board')}</span>` }, { v: 'seq', l: t('seq'), h: `<svg><use href="#i-seq"/></svg><span>${t('seq')}</span>` }], m, setMode);
    $('colors').setAttribute('aria-label', t('color'));
    seg($('colors'), M.COLORS.map((c, i) => ({ v: i, l: t('colors')[i], c: 'sw', h: `<i style="--c:${c}"></i>` })), S.color, v => { S.color = +v; if (S.tool === 'erase') S.tool = lastStroke; go(); });
    $('widths').setAttribute('aria-label', t('width'));
    seg($('widths'), [6, 11, 16].map((d, i) => ({ v: i, l: `${t('width')} ${i + 1}`, c: 'wd', h: `<i style="width:${d}px;height:${d}px"></i>` })), S.width, v => { S.width = +v; go(); });
    label('save', t('save_' + m)); label('mine', t('my_' + m)); label('menuBtn', t('menu')); label('only', t('only')); label('photo', t('photo')); label('film', t('film'), t('filmTitle')); label('pFilm', '', t('filmTitle')); label('pPhoto', '', t('photo')); label('langItem', S.lang === 'es' ? 'English' : 'Español'); label('showUi', t('exitOnly'));
    label('fullscreen', t(document.fullscreenElement ? 'exitFullscreen' : 'fullscreen'));
    $('fullscreen').hidden = !document.documentElement.requestFullscreen;
    label('play', t('play'), t('play')); label('addStep', t('addStep')); label('delStep', t('delStep'));
    label('strokeBtn', t('stroke'), t(lastStroke)); use($('strokeBtn'), lastStroke);
    label('eraser', t('eraser'), t('eraser') + ' (E)'); label('tokensBtn', t('tokens'));
    label('undo', t('undo'), t('undo') + ' (Ctrl+Z)'); label('redo', t('redo'), t('redo') + ' (Ctrl+Y)'); label('clear', t('clear'), t('clearTip'));
    label('pPrev', '', t('prev')); label('pNext', '', t('next')); label('pSpeed', '', t('speed')); label('pClose', '', t('close'));
    $('strokeBtn').setAttribute('aria-pressed', S.tool !== 'erase'); $('eraser').setAttribute('aria-pressed', S.tool === 'erase');
    board.classList.toggle('erase', S.tool === 'erase');
    board.setAttribute('aria-label', `${t('sports')[S.sport]} · ${t(view() + grass)}`);
  }
  /* Lo que cambia con cada edición */
  function refresh() {
    const d = doc(), h = H(), seq = S.mode === 'seq';
    $('docname').textContent = d.id ? d.name + (d.dirty ? ' · ' + t('dirty') : '') : t('unsaved_' + S.mode);
    $('undo').disabled = !h.undo.length; $('redo').disabled = !h.redo.length; $('clear').disabled = !step().strokes.length;
    $('seqtools').hidden = !seq;
    if (seq) {
      const el = $('steps'), x = el.scrollLeft, y = el.scrollTop;
      seg(el, d.steps.map((s, i) => ({ v: i, l: `${t('step')} ${i + 1}`, h: R.thumb(S.sport, view(), s) + `<b>${i + 1}</b>` })), d.cur, v => { doc().cur = +v; refresh(); });
      el.scrollLeft = x; el.scrollTop = y; const on = el.children[d.cur];
      const r = on.getBoundingClientRect(), q = el.getBoundingClientRect();
      if (r.left < q.left || r.right > q.right) el.scrollLeft += r.left - q.left - 40;
      if (r.top < q.top || r.bottom > q.bottom) el.scrollTop += r.top - q.top - 20;
      $('delStep').disabled = d.steps.length < 2; $('film').disabled = $('play').disabled = d.steps.length < 2 && !d.steps[0].strokes.length;
    }
    draw(); if (!$('tokensPop').hidden) fillTokens(); persistSoon();
  }
  function go() { chrome(); refresh(); layout(); }

  function setMode(v) {
    if (v === S.mode) return;
    if (v === 'seq') {                             // la primera vez, la secuencia parte de lo que hay en la pizarra
      const b = S.docs[keyOf('board')], q = S.docs[keyOf('seq')];
      if (b && (!q || (isEmpty(q) && q.steps.length === 1))) S.docs[keyOf('seq')] = { ...M.newDoc(), steps: M.clone(b.steps) };
    }
    S.mode = v; go();
  }

  /* ================= Dibujar, borrar y arrastrar ================= */
  let gesture = null, lastStroke = S.tool;
  const toCourt = e => { const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(rot.getScreenCTM().inverse()); return [p.x, p.y]; };
  const clamp = (p, m) => { const [x, y, w, h] = geo().vb; return [Math.max(x + m, Math.min(x + w - m, p[0])), Math.max(y + m, Math.min(y + h - m, p[1]))]; };
  /* Los muñecos son más altos que una ficha: se pueden coger desde la cabeza hasta los pies */
  const reach = (k, p) => {
    if (S.look.style !== 'doll' || k.k === 'b') return M.dist([k.x, k.y], p);
    const r = geo().r, i = rotated ? 0 : 1, d = [p[0] - k.x, p[1] - k.y];
    d[i] -= Math.max(-r * .9, Math.min(r * .7, d[i])); return Math.hypot(d[0], d[1]);
  };
  const tokenMargin = () => geo().r * (S.look.style === 'doll' ? 1.5 : 1);
  function pickToken(p) {
    const r = Math.max(geo().r * 1.15, 20 / scale); let best = null, bd = r;
    for (const k of step().tokens) { const d = reach(k, p) - (k.k === 'b' ? .01 : 0); if (d < bd) { bd = d; best = k; } }
    return best;
  }
  board.addEventListener('pointerdown', e => {
    if (play || gesture || !e.isPrimary || e.button) return;
    closePops(); const p = toCourt(e), before = JSON.stringify(doc()), id = e.pointerId;
    const tok = S.tool !== 'erase' && pickToken(p);
    if (tok) { gesture = { id, before, type: 'token', tok, off: [tok.x - p[0], tok.y - p[1]] }; board.classList.add('drag'); }
    else if (S.tool === 'erase') { gesture = { id, before, type: 'erase', last: p }; eraseAt(p); }
    else gesture = { id, before, type: 'stroke', s: { t: S.tool, c: M.COLORS[S.color], w: S.width, p: S.tool === 'free' ? [p] : [p, p] } };
    board.setPointerCapture(id); e.preventDefault();
  });
  function eraseAt(p) {
    const tol = Math.max(geo().u * .01, 9 / scale), s = step(), n = s.strokes.length;
    s.strokes = s.strokes.filter(k => !M.hit(k, p, tol)); if (s.strokes.length !== n) drawStrokes();
  }
  board.addEventListener('pointermove', e => {
    const G = gesture; if (!G || e.pointerId !== G.id) return;
    const evs = e.getCoalescedEvents ? e.getCoalescedEvents() : [], list = evs.length ? evs : [e];
    if (G.type === 'token') {
      const p = toCourt(e), c = clamp([p[0] + G.off[0], p[1] + G.off[1]], G.tok.k === 'b' ? geo().r : tokenMargin()); G.tok.x = M.r3(c[0]); G.tok.y = M.r3(c[1]); drawTokens(); drawGhost(); return;
    }
    if (G.type === 'erase') {
      const p = toCourt(e), n = Math.max(1, Math.ceil(M.dist(G.last, p) * scale / 8));
      for (let i = 1; i <= n; i++) eraseAt([G.last[0] + (p[0] - G.last[0]) * i / n, G.last[1] + (p[1] - G.last[1]) * i / n]);
      G.last = p; return;
    }
    for (const ev of list) {
      const p = clamp(toCourt(ev), 0);
      if (G.s.t === 'free') { if (M.dist(G.s.p[G.s.p.length - 1], p) * scale > 2.5) G.s.p.push(p); } else G.s.p[1] = p;
    }
    $('g-live').innerHTML = R.stroke(G.s, geo());
  });
  function endGesture(e) {
    const G = gesture; if (!G || e.pointerId !== G.id) return;
    gesture = null; board.classList.remove('drag');
    if (e.type === 'pointercancel') { S.docs[keyOf()] = JSON.parse(G.before); return refresh(); }
    if (G.type === 'stroke') {
      const big = M.dist(G.s.p[0], G.s.p[G.s.p.length - 1]) * scale > 4;
      if (G.s.t === 'free' || big) { G.s.p = G.s.p.map(p => p.map(M.r3)); step().strokes.push(G.s); }
    }
    if (JSON.stringify(doc()) !== G.before) { pushHistory(G.before); doc().dirty = true; }
    refresh();
  }
  board.addEventListener('pointerup', endGesture); board.addEventListener('pointercancel', endGesture);

  /* ================= Menús emergentes ================= */
  function closePops() {
    for (const [p, b] of [['strokePop', 'strokeBtn'], ['tokensPop', 'tokensBtn']]) { $(p).hidden = true; $(b).setAttribute('aria-expanded', 'false'); }
    $('actions').classList.remove('on'); $('menuBtn').setAttribute('aria-expanded', 'false');
  }
  function openPop(pop, btn, fill) {
    const was = !$(pop).hidden; closePops(); if (was) return;
    fill(); $(pop).hidden = false; $(btn).setAttribute('aria-expanded', 'true'); place(pop, btn);
  }
  function place(pop, btn) {
    const el = $(pop);
    const b = $(btn).getBoundingClientRect(), w = el.offsetWidth, h = el.offsetHeight;
    el.style.left = Math.max(8, Math.min(innerWidth - w - 8, b.left + b.width / 2 - w / 2)) + 'px';
    el.style.top = Math.max(8, b.top - h - 8) + 'px';
  }
  const HOT = { free: 'P', line: 'L', dash: 'D', circle: 'C', rect: 'S' };
  function setTool(v) { S.tool = v; if (v !== 'erase') lastStroke = v; closePops(); go(); }
  $('strokeBtn').onclick = () => openPop('strokePop', 'strokeBtn', () =>
    seg($('strokePop'), M.TOOLS.map(v => ({ v, h: `<svg><use href="#i-${v}"/></svg><span>${t(v)} (${HOT[v]})</span>` })), S.tool, setTool));
  $('tokensBtn').onclick = () => openPop('tokensPop', 'tokensBtn', fillTokens);

  const has = (k, n) => step().tokens.some(x => x.k === k && x.n === n);
  function addToken(k, n) {
    const g = geo(), one = step().tokens.find(x => x.k === 'a' && x.n === 1);
    let p = k === 'b' ? (one ? [one.x + g.r * 1.7, one.y] : [g.w / 2, g.h / 2]) : g.spot(k, n);
    p = clamp(p, k === 'b' ? g.r : tokenMargin()); step().tokens.push({ k, n, x: M.r3(p[0]), y: M.r3(p[1]) });
  }
  const drop = (k, n) => { step().tokens = step().tokens.filter(x => !(x.k === k && x.n === n)); };
  const lookRow = k => S.look.style === 'num' ? '' : `<div class="look">${PD.dolls.preview(k, S.look[k])}<div>
      <div class="seg">${PD.dolls.SEXES.map(x => `<button type="button" data-sex="${x}" data-team="${k}" aria-pressed="${S.look[k].sex === x}">${t(x)}</button>`).join('')}</div>
      <div class="skins" role="group" aria-label="${t('skin')}">${PD.dolls.SKINS.map((c, i) => `<button type="button" class="sw" data-skin="${i}" data-team="${k}" aria-pressed="${S.look[k].skin === i}" aria-label="${t('skin')} ${i + 1}"><i style="--c:${c[0]}"></i></button>`).join('')}</div>
    </div></div>`;
  function fillTokens() {
    const g = geo(), padel = S.sport === 'padel', N = Array.from({ length: g.players }, (_, i) => i + 1);
    const team = (k, name, c) => `<div class="team" style="--c:${c}"><i></i>${name}<button type="button" data-all="${k}" aria-label="${name}: ${t('all')}">${t('all')}</button></div>
      <div class="nums" style="--c:${c}">${N.map(n => `<button type="button" data-k="${k}" data-n="${n}" aria-pressed="${has(k, n)}" aria-label="${name} ${n}">${n}</button>`).join('')}</div>${lookRow(k)}`;
    $('tokensPop').innerHTML = `<div class="seg styles" role="group" aria-label="${t('look')}">${[['doll', 'dolls'], ['num', 'numbers']].map(([v, l]) => `<button type="button" data-style="${v}" aria-pressed="${S.look.style === v}">${t(l)}</button>`).join('')}</div>` + team('a', t(padel ? 'pairA' : 'att'), '#c8500f') + team('d', t(padel ? 'pairB' : 'def'), '#2c5fb3') +
      `<div class="nums" style="--c:#4b5666"><button type="button" class="wide" data-k="b" data-n="0" aria-pressed="${has('b', 0)}">${t(padel ? 'ballP' : 'ball')}</button></div>
      <p class="note">${t('tokensHelp')}</p><button type="button" class="btn" data-none ${step().tokens.length ? '' : 'disabled'}><svg><use href="#i-trash"/></svg>${t('tokensNone')}</button>`;
  }
  $('tokensPop').onclick = e => {
    const b = e.target.closest('button'); if (!b) return; const { k, n, all, style, sex, skin, team } = b.dataset;
    if (style || sex || skin) {                    // el aspecto es una preferencia: se guarda, pero no entra en deshacer
      if (style) S.look.style = style; else if (sex) S.look[team].sex = sex; else S.look[team].skin = +skin;
      refresh(); persist(); if (style) place('tokensPop', 'tokensBtn');
      $('tokensPop').querySelector(style ? `[data-style=${style}]` : sex ? `[data-sex=${sex}][data-team=${team}]` : `[data-skin="${skin}"][data-team=${team}]`).focus({ preventScroll: true });
      return;
    }
    const focus = k ? `[data-k="${k}"][data-n="${n}"]` : all ? `[data-all="${all}"]` : null;
    change(() => {
      if (k) has(k, +n) ? drop(k, +n) : addToken(k, +n);
      else if (all) { const N = Array.from({ length: geo().players }, (_, i) => i + 1); if (N.every(i => has(all, i))) N.forEach(i => drop(all, i)); else N.forEach(i => has(all, i) || addToken(all, i)); }
      else step().tokens = [];
    });
    if (focus) $('tokensPop').querySelector(focus).focus({ preventScroll: true });
  };
  document.addEventListener('pointerdown', e => { if (!e.target.closest('.pop,#strokeBtn,#tokensBtn,#actions,#menuBtn')) closePops(); });

  /* ================= Barra inferior y superior ================= */
  $('eraser').onclick = () => setTool(S.tool === 'erase' ? lastStroke : 'erase');
  $('undo').onclick = () => travel('undo', 'redo'); $('redo').onclick = () => travel('redo', 'undo');
  $('clear').onclick = () => change(() => { step().strokes = []; });
  $('addStep').onclick = () => change(d => { d.steps.splice(d.cur + 1, 0, { strokes: [], tokens: M.clone(step().tokens) }); d.cur++; });
  $('delStep').onclick = () => change(d => { if (d.steps.length > 1) { d.steps.splice(d.cur, 1); d.cur = Math.min(d.cur, d.steps.length - 1); } });
  $('sport').onchange = e => { S.sport = e.target.value; closePops(); go(); };
  $('menuBtn').onclick = () => { const on = !$('actions').classList.contains('on'); closePops(); $('actions').classList.toggle('on', on); $('menuBtn').setAttribute('aria-expanded', on); };
  $('actions').addEventListener('click', closePops);
  $('fullscreen').onclick = () => (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen()).catch(() => {});
  document.addEventListener('fullscreenchange', chrome);
  const setOnly = on => { document.body.classList.toggle('only', on); $('showUi').hidden = !on; closePops(); layout(); };
  $('langItem').onclick = () => { S.lang = S.lang === 'es' ? 'en' : 'es'; go(); };
  $('only').onclick = () => setOnly(true); $('showUi').onclick = () => setOnly(false);

  /* ================= Reproducción ================= */
  let play = null; const SPEEDS = [1, 1.5, 2, .5];
  function startPlay() {
    if (S.mode !== 'seq' || $('play').disabled) return;
    closePops(); $('toast').classList.remove('on'); const steps = M.clone(doc().steps);
    play = { steps, tl: P.build(steps, geo()), at: 0, on: true, speed: 1, last: 0 };
    document.body.classList.add('playing'); $('playerbar').hidden = false; $('showUi').hidden = true; $('pSpeed').textContent = '1×';
    layout(); $('pToggle').focus({ preventScroll: true }); requestAnimationFrame(tick);
  }
  function stopPlay() { if (!play) return; play = null; document.body.classList.remove('playing'); $('playerbar').hidden = true; $('showUi').hidden = !document.body.classList.contains('only'); layout(); }
  function tick(now) {
    if (!play || !play.on) return;
    if (play.last) play.at += (now - play.last) * play.speed; play.last = now;
    if (play.at >= play.tl.total) { play.at = play.tl.total; play.on = false; }
    drawFrame(); if (play.on) requestAnimationFrame(tick);
  }
  function drawFrame() {
    const g = geo(), f = P.frame(play.tl, play.steps, play.at), n = play.steps.length, end = play.at >= play.tl.total;
    drawCourt(); $('g-ghost').innerHTML = $('g-live').innerHTML = '';
    $('g-strokes').setAttribute('opacity', f.fade.toFixed(3)); $('g-strokes').innerHTML = f.strokes.map(x => R.stroke(x.s, g, x.k)).join('');
    $('g-tokens').innerHTML = R.tokens(f.tokens, g, rotated);
    const lab = `${t('step')} ${f.step + 1} / ${n}`; if ($('pLabel').textContent !== lab) $('pLabel').textContent = lab;
    const st = play.on ? 'pause' : end ? 'replay' : 'play';
    if ($('pToggle').dataset.s !== st) { $('pToggle').dataset.s = st; use($('pToggle'), st); }
    label('pToggle', '', t(st)); $('pPrev').disabled = play.at <= 0; $('pNext').disabled = end;
    play.step = f.step;
  }
  function toggle() { if (play.at >= play.tl.total) play.at = 0; play.on = !play.on; play.last = 0; drawFrame(); if (play.on) requestAnimationFrame(tick); }
  function jump(dir) {
    const here = P.startOf(play.tl, play.step);
    const i = dir > 0 ? play.step + 1 : (play.at - here > 600 ? play.step : play.step - 1);
    play.at = i >= play.steps.length ? play.tl.total : P.startOf(play.tl, Math.max(0, i));
    if (play.at >= play.tl.total) play.on = false;
    play.last = 0; drawFrame();
  }
  $('play').onclick = startPlay; $('pToggle').onclick = toggle; $('pPrev').onclick = () => jump(-1); $('pNext').onclick = () => jump(1); $('pClose').onclick = stopPlay;
  $('pSpeed').onclick = () => { play.speed = SPEEDS[(SPEEDS.indexOf(play.speed) + 1) % SPEEDS.length]; $('pSpeed').textContent = play.speed.toLocaleString(S.lang) + '×'; };

  /* ================= Guardar como imagen ================= */
  /* Captura lo que se ve en ese momento, también a mitad de una reproducción.
     En móvil abre el menú de compartir (WhatsApp, Fotos…); en ordenador descarga el PNG. */
  const fileName = extra => `${doc().name || t('sports')[S.sport]}${extra}`.normalize('NFD').replace(/[^\w -]/g, '').trim().replace(/\s+/g, '-') || 'pizarra';
  const canShare = file => !!(navigator.canShare && navigator.canShare({ files: [file] }));
  function download(file) {
    const a = document.createElement('a'); a.href = URL.createObjectURL(file); a.download = file.name; a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 20000);
  }
  async function savePhoto() {
    const d = doc(), drawing = ['g-ghost', 'g-strokes', 'g-tokens'].map(i => $(i).outerHTML).join('');
    const n = S.mode === 'seq' ? `-${t('step')}-${(play ? play.step : d.cur) + 1}` : '';
    const name = fileName(n);
    if (play && play.on) toggle();
    let blob; try { blob = await R.photo(geo(), rotated, drawing); } catch (e) { return toast(t('photoErr')); }
    const file = new File([blob], name + '.png', { type: 'image/png' });
    if (matchMedia('(pointer:coarse)').matches && canShare(file)) {
      try { return await navigator.share({ files: [file] }); } catch (e) { if (e.name === 'AbortError') return; }
    }
    download(file); toast(t('photoOk'));
  }
  $('photo').onclick = $('pPhoto').onclick = savePhoto;

  /* ================= Exportar la secuencia a vídeo o GIF ================= */
  const filmDlg = $('filmDlg'); let job = null;
  const filmView = id => ['filmPick', 'filmWork', 'filmDone'].forEach(x => { $(x).hidden = x !== id; });
  async function openFilm() {
    closePops(); if (play && play.on) toggle();
    const q = s => filmDlg.querySelector(s), v = q('[data-f=video]'), gi = q('[data-f=gif]');
    closeBtn(filmDlg); q('h2').textContent = t('filmTitle');
    v.querySelector('b').textContent = t('mp4'); v.querySelector('small').textContent = t('mp4Note'); v.disabled = true;
    gi.querySelector('b').textContent = t('gif'); gi.querySelector('small').textContent = t('gifNote');
    filmView('filmPick'); filmDlg.showModal();
    const ok = await PD.exporter.videoSupported(); v.disabled = !ok; if (!ok) v.querySelector('small').textContent = t('noMp4');
  }
  async function makeFilm(kind) {
    const me = job = { cancel: false }, W = $('filmWork'), bar = W.querySelector('progress');
    W.querySelector('p').textContent = t('making'); W.querySelector('button').textContent = t('cancel'); W.querySelector('button').onclick = () => filmDlg.close();
    bar.value = 0; filmView('filmWork');
    try {
      const blob = await PD.exporter[kind]({ steps: M.clone(play ? play.steps : doc().steps), g: geo(), rot: rotated, speed: play ? play.speed : 1, job: me, onProgress: p => { if (!me.cancel) bar.value = p; } });
      if (me.cancel) return;
      const file = new File([blob], fileName('') + (kind === 'gif' ? '.gif' : '.mp4'), { type: blob.type }), D = $('filmDone'), sh = D.querySelector('[data-d=share]'), sv = D.querySelector('[data-d=save]');
      D.querySelector('p').textContent = `${t('ready')}: ${file.name} (${(file.size / 1048576).toLocaleString(S.lang, { maximumFractionDigits: 1, minimumFractionDigits: 1 })} MB)`;
      sh.textContent = t('share'); sv.textContent = t('download'); sh.hidden = !canShare(file); sv.classList.toggle('main', sh.hidden);
      sh.onclick = () => navigator.share({ files: [file] }).catch(e => { if (e.name !== 'AbortError') download(file); });
      sv.onclick = () => download(file); filmView('filmDone'); (sh.hidden ? sv : sh).focus();
    } catch (e) { if (!me.cancel) { filmView('filmPick'); toast(t('filmErr')); } }
  }
  $('filmPick').onclick = e => { const b = e.target.closest('button'); if (b) makeFilm(b.dataset.f); };
  filmDlg.addEventListener('close', () => { if (job) job.cancel = true; });
  $('film').onclick = $('pFilm').onclick = openFilm;

  /* ================= Guardar, abrir, exportar ================= */
  let toastT; function toast(m) { const el = $('toast'); el.textContent = m; el.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => el.classList.remove('on'), 3200); if (document.querySelector('dialog[open]')) document.querySelector('dialog[open]').append(el); else document.body.append(el); }
  const saveDlg = $('saveDlg'), listDlg = $('listDlg');
  const closeBtn = d => { const x = d.querySelector('.x'); x.setAttribute('aria-label', t('close')); x.onclick = () => d.close(); };
  $('save').onclick = () => {
    const d = doc(), q = s => saveDlg.querySelector(s); closeBtn(saveDlg);
    q('h2').textContent = t('save_' + S.mode); q('label').textContent = t('name'); $('nameIn').value = d.name; $('nameIn').placeholder = t('namePh');
    q('[data-a=cancel]').textContent = t('cancel'); q('[data-a=cancel]').onclick = () => saveDlg.close(); q('[data-a=save]').textContent = t('save');
    q('[data-a=copy]').textContent = t('saveNew'); q('[data-a=copy]').hidden = !d.id; saveDlg.showModal(); $('nameIn').select();
  };
  // Enter debe guardar, no crear una copia
  $('nameIn').addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); saveDlg.querySelector('[data-a=save]').click(); } });
  saveDlg.querySelector('form').onsubmit = e => {
    const name = $('nameIn').value.trim(); if (!name) { e.preventDefault(); $('nameIn').value = ''; $('nameIn').reportValidity(); return; }
    const d = doc(), lib = M.library(), copy = e.submitter && e.submitter.value === 'copy', id = !copy && d.id || M.uid();
    const item = { id, sport: S.sport, view: view(), kind: S.mode, name, updated: Date.now(), steps: M.clone(d.steps) };
    const i = lib.findIndex(x => x.id === id); if (i >= 0) lib[i] = item; else lib.push(item);
    if (!M.saveLibrary(lib)) return toast(t('noStore'));
    Object.assign(d, { id, name, dirty: false }); refresh(); saveDlg.close(); toast(t('saved'));
  };
  function fillList() {
    closeBtn(listDlg); const kind = S.mode, items = M.library().filter(i => i.sport === S.sport && i.kind === kind).sort((a, b) => b.updated - a.updated);
    listDlg.querySelector('h2').textContent = `${t('my_' + kind)} · ${t('sports')[S.sport]}`;
    const b = (id, ic, tx) => { $(id).innerHTML = `<svg><use href="#i-${ic}"/></svg>${tx}`; };
    b('newDoc', 'plus', t('new_' + kind)); b('exportBtn', 'export', t('export')); b('importBtn', 'import', t('import'));
    $('emptyNote').textContent = t('empty_' + kind); $('emptyNote').hidden = !!items.length; $('localNote').textContent = t('local');
    $('list').innerHTML = items.map(i => {
      const bits = [PD.courts.isSingle(i.sport) ? '' : t(i.view + (i.sport === 'futbol' ? 'F' : '')), kind === 'seq' ? (i.steps.length === 1 ? t('oneStep') : `${i.steps.length} ${t('steps')}`) : '', new Date(i.updated).toLocaleDateString(S.lang)];
      return `<li data-id="${esc(i.id)}"><button type="button" class="open">${R.thumb(i.sport, i.view, i.steps[0])}<span><b>${esc(i.name)}</b><small>${bits.filter(Boolean).join(' · ')}</small></span></button><button type="button" class="act del" aria-label="${t('del')} ${esc(i.name)}"><svg><use href="#i-trash"/></svg></button></li>`;
    }).join('');
  }
  $('mine').onclick = () => { fillList(); listDlg.showModal(); };
  $('list').onclick = e => {
    const li = e.target.closest('li'); if (!li) return; const id = li.dataset.id, del = e.target.closest('.del');
    if (del) {
      if (!del.classList.contains('sure')) { del.classList.add('sure'); del.textContent = t('delSure'); return; }
      if (!M.saveLibrary(M.library().filter(i => i.id !== id))) return toast(t('noStore'));
      for (const k in S.docs) if (S.docs[k].id === id) Object.assign(S.docs[k], { id: null, dirty: false });
      fillList(); refresh(); return toast(t('deleted'));
    }
    if (!e.target.closest('.open')) return;
    const it = M.library().find(i => i.id === id); if (!it) return;
    S.view = it.view; change(d => Object.assign(d, { id: it.id, name: it.name, dirty: false, cur: 0, steps: M.clone(it.steps) }), false);
    listDlg.close(); go();
  };
  $('newDoc').onclick = () => { change(d => Object.assign(d, M.newDoc()), false); listDlg.close(); };
  $('exportBtn').onclick = () => {
    const items = M.library(); if (!items.length) return toast(t('nothing'));
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify({ app: 'pizarra-deportiva', version: 1, items })], { type: 'application/json' }));
    a.download = `pizarra-deportiva-${new Date().toISOString().slice(0, 10)}.json`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  };
  $('importBtn').onclick = () => $('importFile').click();
  $('importFile').onchange = async e => {
    const file = e.target.files[0]; e.target.value = ''; if (!file) return; let data;
    try { data = JSON.parse(await file.text()); } catch (x) { return toast(t('badFile')); }
    if (!data || data.app !== 'pizarra-deportiva' || !Array.isArray(data.items)) return toast(t('badFile'));
    const lib = M.library(); let n = 0;
    for (const raw of data.items) {                // si ya existe, gana la versión más reciente
      const it = M.cleanItem(raw); if (!it) continue; const i = lib.findIndex(x => x.id === it.id);
      if (i < 0) { lib.push(it); n++; } else if (it.updated > lib[i].updated) { lib[i] = it; n++; }
    }
    if (!M.saveLibrary(lib)) return toast(t('noStore'));
    fillList(); toast(t('imported') + n);
  };

  /* ================= Teclado ================= */
  addEventListener('keydown', e => {
    if (document.querySelector('dialog[open]')) return;
    const k = e.key.toLowerCase();
    if (play) {
      if (k === 'escape') stopPlay(); else if (k === 'arrowright') { if (!$('pNext').disabled) jump(1); } else if (k === 'arrowleft') jump(-1);
      else if (k === ' ' && e.target.tagName !== 'BUTTON') { e.preventDefault(); toggle(); }
      return;
    }
    if (e.ctrlKey || e.metaKey) {
      if (k === 'z') { e.preventDefault(); e.shiftKey ? travel('redo', 'undo') : travel('undo', 'redo'); }
      else if (k === 'y') { e.preventDefault(); travel('redo', 'undo'); }
      else if (k === 's') { e.preventDefault(); $('save').click(); }
      return;
    }
    if (e.altKey || gesture || e.target.tagName === 'SELECT') return;
    if (k === 'escape') { if (!$('strokePop').hidden || !$('tokensPop').hidden || $('actions').classList.contains('on')) closePops(); else if (document.body.classList.contains('only')) setOnly(false); return; }
    if (k === 'e') return setTool('erase');
    const tool = Object.keys(HOT).find(x => HOT[x].toLowerCase() === k); if (tool) setTool(tool);
  });

  new ResizeObserver(layout).observe($('stage'));
  addEventListener('resize', closePops);
  go();
  if ('serviceWorker' in navigator && location.protocol.startsWith('http')) navigator.serviceWorker.register('sw.js').catch(() => {});
})(window.PD = window.PD || {});
