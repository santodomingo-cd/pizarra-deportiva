/*
 * Exporta una secuencia a vídeo MP4 (H.264, con WebCodecs) o a GIF animado.
 * Todo se calcula en el navegador, sin servidor ni librerías.
 */
(function (PD) {
  'use strict';
  const P = PD.player, R = PD.render, TAIL = 1000;  // ms que se mantiene el final
  const cancelled = () => Object.assign(new Error('cancelado'), { name: 'AbortError' });
  const pause = () => new Promise(r => setTimeout(r, 0));

  /* Recorre los fotogramas a `fps`. Cede el hilo de vez en cuando para que la página responda. */
  async function frames({ steps, g, rot, speed, job, onProgress }, size, fps, each) {
    const tl = P.build(steps, g), stage = await R.film(g, rot, steps, size), n = Math.max(2, Math.ceil((tl.total / speed + TAIL) / 1000 * fps));
    let last = performance.now();
    const at = i => stage.draw(P.frame(tl, steps, Math.min(tl.total, i / fps * 1000 * speed)));
    await each.start(stage, tl, t => stage.draw(P.frame(tl, steps, t)));
    for (let i = 0; i < n; i++) {
      at(i); await each.frame(i, stage);
      if (performance.now() - last > 40) { onProgress((i + 1) / n); await pause(); last = performance.now(); }
      if (job.cancel) throw cancelled();
    }
    onProgress(1);
  }

  /* ================= MP4 ================= */
  const CODECS = ['avc1.42E028', 'avc1.420028', 'avc1.4D0028'];
  const FPS = 30, config = (codec, w, h) => ({ codec, width: w, height: h, bitrate: 4e6, framerate: FPS, avc: { format: 'avc' } });
  async function codecFor(w, h) {
    if (!window.VideoEncoder || !window.VideoFrame) return null;
    for (const c of CODECS) { try { if ((await VideoEncoder.isConfigSupported(config(c, w, h))).supported) return c; } catch (e) { /* se prueba el siguiente */ } }
    return null;
  }
  const videoSupported = () => codecFor(1280, 1280).then(Boolean);

  async function video(opt) {
    const samples = []; let enc, avcC, fail;
    try {
      await frames(opt, 1280, FPS, {
        async start({ canvas: c }) {
          const codec = await codecFor(c.width, c.height); if (!codec) throw new Error('sin H.264');
          enc = new VideoEncoder({
            output(chunk, meta) {
              const d = meta && meta.decoderConfig && meta.decoderConfig.description;
              if (d) avcC = ArrayBuffer.isView(d) ? new Uint8Array(d.buffer, d.byteOffset, d.byteLength).slice() : new Uint8Array(d).slice();
              const b = new Uint8Array(chunk.byteLength); chunk.copyTo(b); samples.push({ data: b, key: chunk.type === 'key' });
            },
            error(e) { fail = e; }
          });
          enc.configure(config(codec, c.width, c.height)); this.size = [c.width, c.height];
        },
        async frame(i, { canvas }) {
          const fr = new VideoFrame(canvas, { timestamp: Math.round(i * 1e6 / FPS), duration: Math.round(1e6 / FPS) });
          enc.encode(fr, { keyFrame: i % (FPS * 2) === 0 }); fr.close();
          while (enc.encodeQueueSize > 6 && !fail) await pause();
          if (fail) throw fail;
          opt.size = this.size;
        }
      });
      await enc.flush(); if (fail) throw fail;
    } finally { if (enc && enc.state !== 'closed') enc.close(); }
    if (!avcC || !samples.length) throw new Error('vídeo vacío');
    return new Blob(mp4(samples, avcC, opt.size[0], opt.size[1]), { type: 'video/mp4' });
  }

  /* Contenedor MP4 mínimo: una pista de vídeo y el índice al principio */
  function mp4(samples, avcC, w, h) {
    const u16 = n => [n >> 8 & 255, n & 255], u32 = n => [n >>> 24, n >> 16 & 255, n >> 8 & 255, n & 255], z = n => new Array(n).fill(0);
    const str = s => [...s].map(c => c.charCodeAt(0)), flat = a => a.reduce((o, x) => { for (const v of x) o.push(v); return o; }, []);
    const box = (type, ...c) => { const b = flat(c); return [...u32(b.length + 8), ...str(type), ...b]; };
    const full = (type, flags, ...c) => box(type, u32(flags), ...c);
    const TS = 3000, D = TS / FPS, dur = samples.length * D, n = samples.length, MATRIX = flat([1 << 16, 0, 0, 0, 1 << 16, 0, 0, 0, 1 << 30].map(u32));
    const keys = samples.map((s, i) => s.key ? i + 1 : 0).filter(Boolean);
    const moov = offset => box('moov',
      full('mvhd', 0, u32(0), u32(0), u32(TS), u32(dur), u32(0x10000), u16(0x100), z(10), MATRIX, z(24), u32(2)),
      box('trak',
        full('tkhd', 3, u32(0), u32(0), u32(1), u32(0), u32(dur), z(8), u16(0), u16(0), u16(0), u16(0), MATRIX, u32(w << 16), u32(h << 16)),
        box('mdia',
          full('mdhd', 0, u32(0), u32(0), u32(TS), u32(dur), u16(0x55c4), u16(0)),
          full('hdlr', 0, u32(0), str('vide'), z(12), str('Video'), [0]),
          box('minf', full('vmhd', 1, z(8)), box('dinf', full('dref', 0, u32(1), full('url ', 1))),
            box('stbl',
              full('stsd', 0, u32(1), box('avc1', z(6), u16(1), z(16), u16(w), u16(h), u32(0x480000), u32(0x480000), u32(0), u16(1), z(32), u16(24), u16(0xffff), box('avcC', avcC))),
              full('stts', 0, u32(1), u32(n), u32(D)),
              full('stss', 0, u32(keys.length), ...keys.map(u32)),
              full('stsc', 0, u32(1), u32(1), u32(n), u32(1)),
              full('stsz', 0, u32(0), u32(n), ...samples.map(s => u32(s.data.length))),
              full('stco', 0, u32(1), u32(offset)))))));
    const ftyp = box('ftyp', str('isom'), u32(512), str('isomiso2avc1mp41')), size = samples.reduce((a, s) => a + s.data.length, 0);
    const at = ftyp.length + moov(0).length + 8;
    return [new Uint8Array([...ftyp]), new Uint8Array(moov(at)), new Uint8Array([...u32(size + 8), ...str('mdat')]), ...samples.map(s => s.data)];
  }

  /* ================= GIF ================= */
  const GIF_FPS = 12.5, CLEAR = 255;               // el color 255 significa «igual que antes»
  const bucket = (r, g, b) => (r >> 3) << 10 | (g >> 3) << 5 | b >> 3;

  /* Los 255 colores más usados en fotogramas de muestra */
  function palette(list) {
    const n = new Uint32Array(32768), sum = new Float64Array(32768 * 3);
    for (const d of list) for (let i = 0; i < d.length; i += 4) { const k = bucket(d[i], d[i + 1], d[i + 2]); n[k]++; sum[k * 3] += d[i]; sum[k * 3 + 1] += d[i + 1]; sum[k * 3 + 2] += d[i + 2]; }
    const top = [...n.keys()].filter(k => n[k]).sort((a, b) => n[b] - n[a]).slice(0, 255);
    const rgb = new Uint8Array(768); top.forEach((k, i) => { for (let c = 0; c < 3; c++) rgb[i * 3 + c] = Math.round(sum[k * 3 + c] / n[k]); });
    const map = new Int16Array(32768).fill(-1); top.forEach((k, i) => { map[k] = i; });
    const find = (r, g, b) => {
      const k = bucket(r, g, b); if (map[k] >= 0) return map[k];
      let best = 0, bd = 1e9;
      for (let i = 0; i < top.length; i++) { const a = rgb[i * 3] - r, e = rgb[i * 3 + 1] - g, o = rgb[i * 3 + 2] - b, d = a * a * 2 + e * e * 4 + o * o * 3; if (d < bd) { bd = d; best = i; } }
      return map[k] = best;
    };
    return { rgb, find };
  }
  function lzw(px) {                               // compresión LZW de 8 bits, en bloques de 255 bytes
    const out = []; let buf = 0, bits = 0, size = 9, next = 258, dict = new Map(), cur = px[0];
    const emit = c => { buf |= c << bits; bits += size; while (bits >= 8) { out.push(buf & 255); buf >>>= 8; bits -= 8; } };
    emit(256);
    for (let i = 1; i < px.length; i++) {
      const k = cur << 8 | px[i], c = dict.get(k);
      if (c !== undefined) { cur = c; continue; }
      emit(cur);
      if (next < 4096) { if (next === 1 << size) size++; dict.set(k, next++); } else { emit(256); dict = new Map(); next = 258; size = 9; }
      cur = px[i];
    }
    emit(cur);
    if (next === 1 << size && size < 12) size++;
    emit(257); if (bits) out.push(buf & 255);
    const b = new Uint8Array(out.length + Math.ceil(out.length / 255) + 2); let o = 0; b[o++] = 8;
    for (let i = 0; i < out.length; i += 255) { const m = Math.min(255, out.length - i); b[o++] = m; for (let j = 0; j < m; j++) b[o++] = out[i + j]; }
    return b;
  }
  async function gif(opt) {
    const parts = [], u16 = n => [n & 255, n >> 8]; let W, H, pal, prev = null, wait = null;
    const pixels = s => s.ctx.getImageData(0, 0, W, H).data;
    const flush = () => { if (!wait) return; const { x, y, w, h, data, cs } = wait; parts.push(new Uint8Array([0x21, 0xf9, 4, 5, ...u16(cs), CLEAR, 0, 0x2c, ...u16(x), ...u16(y), ...u16(w), ...u16(h), 0]), data); wait = null; };
    await frames(opt, 720, GIF_FPS, {
      async start(stage, tl, drawAt) {
        W = stage.canvas.width; H = stage.canvas.height;
        const pick = tl.segs.length > 16 ? tl.segs.filter((s, i) => i % Math.ceil(tl.segs.length / 16) === 0) : tl.segs;
        pal = palette(pick.map(s => { drawAt(s.t0 + s.d * .6); return pixels(stage); }).concat([(drawAt(tl.total), pixels(stage))]));
        parts.push(new Uint8Array([...'GIF89a'].map(c => c.charCodeAt(0)).concat(u16(W), u16(H), [0xf7, 0, 0])), pal.rgb,
          new Uint8Array([0x21, 0xff, 11, ...[...'NETSCAPE2.0'].map(c => c.charCodeAt(0)), 3, 1, 0, 0, 0]));
      },
      async frame(i, stage) {
        const d = pixels(stage), idx = new Uint8Array(W * H); let x0 = W, y0 = H, x1 = -1, y1 = -1;
        for (let p = 0, j = 0; p < idx.length; p++, j += 4) {
          const c = idx[p] = pal.find(d[j], d[j + 1], d[j + 2]);
          if (!prev || prev[p] !== c) { const x = p % W, y = (p - x) / W; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
        }
        if (x1 < 0 && wait) { wait.cs += 100 / GIF_FPS; return; }   // nada ha cambiado: se alarga el fotograma anterior
        flush(); const w = x1 - x0 + 1, h = y1 - y0 + 1, px = new Uint8Array(w * h);
        for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const p = (y + y0) * W + x + x0; px[y * w + x] = prev && prev[p] === idx[p] ? CLEAR : idx[p]; }
        wait = { x: x0, y: y0, w, h, data: lzw(px), cs: 100 / GIF_FPS }; prev = idx;
      }
    });
    flush(); parts.push(new Uint8Array([0x3b])); return new Blob(parts, { type: 'image/gif' });
  }

  PD.exporter = { video, gif, videoSupported };
})(window.PD = window.PD || {});
