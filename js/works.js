/* Sample works for the Community Gallery.

   A person's main work is the first work sample they upload (Edit Profile). The sample people have uploaded
   nothing, so each one who shows a work (`work` in data.js) gets a small generated picture instead: flat and
   geometric, in the colours of their two interests, in one of a handful of kinds (a poster, a figure, a weave…).
   The same person always gets the same picture. Pictures come in different proportions, as real work would. */
(function () {
  const ICONS = window.CHI_ICONS, { CAT } = window.CHI;
  const INK = '#0e0e0e', PAPER = '#f1efe9', GREY = '#c4c4c4', DARK = '#1e1e1e';

  const hash = s => { let h = 2166136261; for (const ch of s) h = Math.imul(h ^ ch.charCodeAt(0), 16777619); return h >>> 0; };
  function rng(seed) {
    let a = seed >>> 0;
    return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  }
  const pick = (R, a) => a[Math.floor(R() * a.length)];
  const between = (R, a, b) => a + R() * (b - a);
  const n = v => +v.toFixed(1);
  const rect = (x, y, w, h, fill) => `<rect x="${n(x)}" y="${n(y)}" width="${n(w)}" height="${n(h)}" fill="${fill}"/>`;
  const ico = (id, x, y, size, fill) => { const i = ICONS[id]; return `<g transform="translate(${n(x)} ${n(y)}) scale(${(size / 250).toFixed(3)})" fill="${fill}"${i.even ? ' fill-rule="evenodd"' : ''}>${i.body}</g>`; };

  // each kind draws into a W × H sheet; c1 and c2 are the person's interest colours
  const KIND = {
    // a poster: the first interest's icon, far too big for the sheet, and a small second one
    poster(R, W, H, c1, c2, ids) {
      const [ground, mark, small] = pick(R, [[c1, INK, PAPER], [PAPER, INK, c1], [DARK, c1, c2], [c1, PAPER, INK]]);
      const size = Math.max(W, H) * between(R, 0.95, 1.3), s = W * 0.17;
      return rect(0, 0, W, H, ground) + ico(ids[0], W * between(R, -0.3, 0.2), H * between(R, 0.12, 0.42), size, mark)
        + ico(ids[1], W * 0.08, W * 0.08, s, small)
        + [0, 1, 2].map(k => rect(W * 0.92 - W * [0.3, 0.22, 0.26][k], W * 0.09 + k * s * 0.3, W * [0.3, 0.22, 0.26][k], s * 0.1, small)).join('');
    },
    // strips of colour, like the gallery's own Spectrum
    stripes(R, W, H, c1, c2) {
      const tiers = R() < 0.55 ? 2 : 1, th = H / tiers;
      let out = rect(0, 0, W, H, INK);
      for (let t = 0; t < tiers; t++) {
        for (let x = 0; x < W;) {
          const w = pick(R, [5, 5, 8, 8, 8, 12, 12, 18, 30, 54]), c = pick(R, [c1, c1, c1, c2, c2, PAPER, GREY, INK, INK]);
          if (c !== INK) out += rect(x, t * th + (tiers > 1 ? 4 * t : 0), w - 2, th - (tiers > 1 ? 4 : 0), c);
          x += w;
        }
      }
      return out;
    },
    // rings spreading from a point off to one side
    rings(R, W, H, c1, c2) {
      const [ground, a, b] = pick(R, [[PAPER, c1, INK], [c2, INK, c1], [DARK, c1, DARK], [c1, PAPER, c1]]);
      const cx = W * between(R, 0.15, 0.85), cy = H * between(R, 0.2, 0.8), k = 5 + Math.floor(R() * 4), r0 = Math.max(W, H) * between(R, 0.8, 1.05);
      let out = rect(0, 0, W, H, ground);
      for (let i = 0; i < k * 2; i++) out += `<circle cx="${n(cx)}" cy="${n(cy)}" r="${n(r0 * (1 - i / (k * 2)))}" fill="${i % 2 ? b : a}"/>`;
      return out;
    },
    // a floor of tiles, each with a quarter circle in one corner
    quarters(R, W, H, c1, c2) {
      const [a, b] = pick(R, [[c1, INK], [c1, PAPER], [c2, c1], [PAPER, c1]]);
      const nx = W >= H ? 5 : 4, c = W / nx, ny = Math.ceil(H / c - 0.01);
      let out = rect(0, 0, W, H, a);
      for (let y = 0; y < ny; y++) for (let x = 0; x < nx; x++) {
        const fl = R() < 0.5, x0 = x * c, y0 = y * c, k = Math.floor(R() * 4);
        const [px, py] = [[x0, y0], [x0 + c, y0], [x0 + c, y0 + c], [x0, y0 + c]][k];
        const [ax, ay] = [[x0 + c, y0], [x0 + c, y0 + c], [x0, y0 + c], [x0, y0]][k];
        const [bx, by] = [[x0, y0 + c], [x0, y0], [x0 + c, y0], [x0 + c, y0 + c]][k];
        if (fl) out += rect(x0, y0, c, c, b);
        out += `<path d="M${n(px)} ${n(py)}L${n(ax)} ${n(ay)}A${n(c)} ${n(c)} 0 0 1 ${n(bx)} ${n(by)}Z" fill="${fl ? a : b}"/>`;
      }
      return out;
    },
    // a figure from a paper: two series of points and the line through them
    plot(R, W, H, c1, c2) {
      const dark = R() < 0.6, ground = dark ? DARK : PAPER, fg = dark ? '#fff' : INK, m = W * 0.12, pw = W - 2 * m, ph = H - 2 * m;
      const up = R() < 0.7, y = t => m + ph * (up ? 1 - t : t);
      let out = rect(0, 0, W, H, ground) + `<path d="M${n(m)} ${n(m)}V${n(H - m)}H${n(W - m)}" fill="none" stroke="${fg}" stroke-width="2"/>`;
      for (let i = 1; i <= 4; i++) out += rect(m - 6, m + ph * i / 5 - 1, 6, 2, fg) + rect(m + pw * i / 5 - 1, H - m, 2, 6, fg);
      out += `<path d="M${n(m + pw * 0.04)} ${n(y(0.14))}L${n(m + pw * 0.96)} ${n(y(0.86))}" fill="none" stroke="${fg}" stroke-width="2" stroke-dasharray="2 7"/>`;
      for (let i = 0; i < 34; i++) {
        const t = between(R, 0.05, 0.95), v = Math.min(0.96, Math.max(0.04, 0.1 + t * 0.8 + (R() - 0.5) * 0.36)), r = between(R, 4, 9);
        out += i % 4 === 3 ? rect(m + pw * t - r, y(v * 0.7) - r, r * 2, r * 2, c2) : `<circle cx="${n(m + pw * t)}" cy="${n(y(v))}" r="${n(r)}" fill="${c1}"/>`;
      }
      return out;
    },
    // blocks, a circle and a line, set on a grid
    blocks(R, W, H, c1, c2) {
      const ground = pick(R, [PAPER, PAPER, DARK]), fg = ground === DARK ? PAPER : INK, u = W / 8, rows = Math.floor(H / u);
      let out = rect(0, 0, W, H, ground);
      const cols = [c1, c2, fg, GREY, c1];
      for (let i = 0; i < 5; i++) {
        const w = 2 + Math.floor(R() * 4), h = 1 + Math.floor(R() * Math.min(5, rows - 1)), x = Math.floor(R() * (9 - w)), y = Math.floor(R() * (rows - h + 1));
        out += rect(x * u, y * u, w * u, h * u, cols[i]);
      }
      const r = u * between(R, 1.1, 1.9);
      out += `<circle cx="${n(u * (1.5 + Math.floor(R() * 6)))}" cy="${n(u * (1.5 + Math.floor(R() * Math.max(1, rows - 2))))}" r="${n(r)}" fill="${pick(R, [c1, fg, c2])}"/>`;
      out += `<path d="M0 ${n(H * between(R, 0.15, 0.85))}L${n(W)} ${n(H * between(R, 0.15, 0.85))}" stroke="${fg}" stroke-width="2"/>`;
      return out;
    },
    // threads crossing over and under: something woven or knitted
    weave(R, W, H, c1, c2) {
      const [ground, line, knot] = pick(R, [[c1, INK, PAPER], [DARK, c1, c2], [PAPER, INK, c1], [c2, INK, PAPER]]);
      const rows = 8 + Math.floor(R() * 5), gap = H / rows, per = W / Math.round(between(R, 3, 6)), amp = gap * 0.36, sw = gap * 0.2;
      let out = rect(0, 0, W, H, ground);
      for (let i = 0; i < rows; i++) {
        const y0 = gap * (i + 0.5), ph = i % 2 ? per / 2 : 0;
        let d = `M${n(-ph)} ${n(y0)}`;
        for (let x = -ph, k = 0; x < W + per; x += per / 2, k++) d += `Q${n(x + per / 4)} ${n(y0 + (k % 2 ? amp : -amp) * 2)} ${n(x + per / 2)} ${n(y0)}`;
        out += `<path d="${d}" fill="none" stroke="${line}" stroke-width="${n(sw)}"/>`;
      }
      for (let i = 0; i < 6; i++) { const s = gap * 0.42; out += rect(per * (0.5 + Math.floor(R() * (W / per))) - s / 2, gap * (0.5 + Math.floor(R() * rows)) - s / 2, s, s, knot); }
      return out;
    },
    // a figure made of big pixels, the same on both sides
    pixels(R, W, H, c1, c2) {
      const [ground, a, b] = pick(R, [[DARK, c1, c2], [c2, INK, PAPER], [PAPER, c1, INK], [DARK, PAPER, c1]]);
      const cols = pick(R, [7, 9]), cell = W * 0.78 / cols, rows = Math.max(5, Math.floor(H * 0.78 / cell)), x0 = (W - cols * cell) / 2, y0 = (H - rows * cell) / 2;
      let out = rect(0, 0, W, H, ground);
      for (let y = 0; y < rows; y++) for (let x = 0; x <= (cols - 1) / 2; x++) {
        if (R() < 0.46) continue;
        const c = R() < 0.82 ? a : b, g = cell * 0.08;
        out += rect(x0 + x * cell + g, y0 + y * cell + g, cell - 2 * g, cell - 2 * g, c);
        if (x < (cols - 1) / 2) out += rect(x0 + (cols - 1 - x) * cell + g, y0 + y * cell + g, cell - 2 * g, cell - 2 * g, c);
      }
      return out;
    },
  };
  // which kinds suit which domain
  const LEAN = {
    ai: ['pixels', 'plot', 'poster'], access: ['rings', 'poster', 'blocks'], health: ['rings', 'weave', 'plot'], edu: ['blocks', 'quarters', 'poster'],
    social: ['quarters', 'stripes', 'rings'], design: ['blocks', 'poster', 'quarters'], physical: ['weave', 'rings', 'pixels'], spatial: ['quarters', 'blocks', 'rings'],
    dataviz: ['plot', 'stripes', 'pixels'], playful: ['pixels', 'quarters', 'stripes'], privacy: ['stripes', 'pixels', 'blocks'], society: ['weave', 'plot', 'poster'],
  };
  const SHAPES = [[3, 4], [3, 4], [4, 5], [1, 1], [1, 1], [4, 3], [4, 3], [3, 2], [2, 3]];

  const cache = {};
  function make(p) {
    if (cache[p.id]) return cache[p.id];
    const R = rng(hash(p.name + '|' + p.work)), [a, b] = pick(R, SHAPES), k = 400 / Math.max(a, b), W = a * k, H = b * k;
    const kind = pick(R, LEAN[p.ints[0]] || ['poster']);
    const body = KIND[kind](R, W, H, CAT[p.ints[0]].color, CAT[p.ints[1] || p.ints[0]].color, [p.ints[0], p.ints[1] || p.ints[0]]);
    return (cache[p.id] = { W, H, body, k: +between(R, 0.6, 0.82).toFixed(2) });
  }

  window.Works = {
    /** The picture, as an <svg>. It is sized by its longer side (class art--w or art--h); attrs go on the element. */
    art(p, attrs) { const w = make(p); return `<svg class="art art--${w.W >= w.H ? 'w' : 'h'}" viewBox="0 0 ${n(w.W)} ${n(w.H)}"${attrs ? ' ' + attrs : ''} aria-hidden="true">${w.body}</svg>`; },
    /** The picture's proportions: width over height. */
    ratio(p) { const w = make(p); return +(w.W / w.H).toFixed(4); },
    /** How much of its square the picture takes in the Works grid (0–1): pictures are not all one size. */
    scale(p) { return make(p).k; },
    /** A size for the tile of an uploaded picture, from its data alone, so it stays the same between visits. */
    scaleOf(src) { return +(0.62 + (hash(String(src).slice(-64)) % 19) / 100).toFixed(2); },
  };
})();
