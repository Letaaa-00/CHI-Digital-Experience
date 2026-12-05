/* The share screen: where Done in Edit Profile leads, in the same drawer, and where the share button beside
   Profile on the dashboard leads, in a drawer of its own.

   It shows the badges and lets them out of the app:
     - both badges side by side, the simple badge and the creative badge, each alone with nothing around it,
       just as Download saves it: the chosen one in the middle and the other beside it, to swipe to or click;
     - Download: a PNG of the chosen badge and nothing else, big enough to print and wear;
     - Copy Link: the address of their profile in the Community Gallery.

   The pictures are drawn on a canvas: the creative badge by creative.js (Creative.paint), the simple badge
   here (front), following the .badge rules in styles.css. Nothing is uploaded anywhere: the picture is made
   on the device and handed to the browser's download. */
(function () {
  const { CAT, ROLES } = window.CHI;
  const A = window.APP, Creative = window.Creative;
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => Array.from(el.querySelectorAll(s));

  // The badge at its own proportions (.badge in styles.css). The picture Download saves is 1200 pixels wide,
  // which is 4 inches at 300 dots per inch: the width of a conference badge, so it prints sharp at the size it
  // is worn. The screen shows the same drawings, at the size they are shown.
  const RATIO = 0.73, PW = 1200, PH = Math.round(PW / RATIO);
  const SANS = 'Roboto, system-ui, sans-serif';
  const KINDS = [['badge', 'Badge'], ['creative', 'Creative badge']];
  const sideName = k => (k === 'creative' ? 'creative badge' : 'badge');
  const st = { kind: 'badge', run: 0 };

  // under the name, on anything made to be passed on: what they do and where. Not their email address, which
  // the badge on their own dashboard shows when they gave no institution.
  const subLine = u => ((ROLES.find(r => r.id === u.role) || {}).tag || 'Attendee') + (u.org ? ' · ' + u.org : '');
  const fonts = () => (document.fonts && document.fonts.load
    ? Promise.all(['500 20px Roboto', '700 20px Roboto', '900 20px Roboto'].map(f => document.fonts.load(f))).catch(() => {}) : Promise.resolve());
  const spacing = (ctx, px) => { try { ctx.letterSpacing = px.toFixed(2) + 'px'; } catch (e) { /* older browsers: no tracking */ } };

  /* ---------- the simple badge, on a canvas ---------- */
  // break text into lines no wider than max; two lines are balanced, as the badge's name is on screen
  function lines(ctx, text, max) {
    const words = String(text).split(/\s+/).filter(Boolean), out = [];
    let cur = '';
    words.forEach(w => { const t = cur ? cur + ' ' + w : w; if (cur && ctx.measureText(t).width > max) { out.push(cur); cur = w; } else cur = t; });
    if (cur) out.push(cur);
    if (out.length === 2) {
      let best = out, bw = Math.max(ctx.measureText(out[0]).width, ctx.measureText(out[1]).width);
      for (let k = 1; k < words.length; k++) {
        const a = words.slice(0, k).join(' '), b = words.slice(k).join(' '), w = Math.max(ctx.measureText(a).width, ctx.measureText(b).width);
        if (w < bw && w <= max) { bw = w; best = [a, b]; }
      }
      return best;
    }
    return out;
  }
  async function front(ctx, x, y, w, h, u, ints) {
    const q = w / 100, pad = 6.6 * q, inner = w - 2 * pad;
    const kind = A.mode() === 'visitor' ? 'Visitor' : u.presenter ? 'Presenter' : 'Attendee';
    ctx.fillStyle = '#1e1e1e'; ctx.fillRect(x, y, w, h);
    ctx.fillStyle = '#fff'; ctx.textBaseline = 'alphabetic';
    // the row of small labels
    const fl = 2.7 * q, ly = y + pad + fl * 1.07;
    ctx.font = `500 ${fl}px ${SANS}`; spacing(ctx, fl * 0.08);
    ctx.textAlign = 'left'; ctx.fillText('CHI 2027', x + pad, ly);
    ctx.fillText(kind.toUpperCase(), x + pad + ctx.measureText('CHI 2027').width + 2.6 * fl, ly);
    ctx.textAlign = 'right'; ctx.fillText('MAY 10–14', x + w - pad, ly);
    // the interest icons: three to a row
    const gap = 4.4 * q, cell = (inner - 2 * gap) / 3, top = y + pad + fl * 1.45 + 6 * q;
    const pics = await Promise.all(ints.map(i => Creative.iconImage(i.id, CAT[i.id].color)));
    pics.forEach((p, i) => { if (p.im) ctx.drawImage(p.im, x + pad + (i % 3) * (cell + gap), top + Math.floor(i / 3) * (cell + gap), cell, cell); });
    // from the foot up: the line with role and institution, then the name
    ctx.textAlign = 'left';
    const fsub = 3.3 * q;
    ctx.font = `400 ${fsub}px ${SANS}`; spacing(ctx, 0);
    const sub = lines(ctx, subLine(u), inner);
    let yy = y + h - pad - sub.length * fsub * 1.5;
    sub.forEach((t, i) => ctx.fillText(t, x + pad, yy + i * fsub * 1.5 + fsub * 1.09));
    let fn = 11 * q;
    const widest = () => Math.max(...String(u.name).split(/\s+/).map(t => ctx.measureText(t).width));
    ctx.font = `500 ${fn}px ${SANS}`;
    while (fn > 4 * q && widest() > inner) { fn *= 0.94; ctx.font = `500 ${fn}px ${SANS}`; } // one very long word: set the name smaller
    spacing(ctx, fn * -0.012);
    const name = lines(ctx, u.name, inner);
    yy -= 2.4 * q + name.length * fn * 1.12;
    name.forEach((t, i) => ctx.fillText(t, x + pad, yy + i * fn * 1.12 + fn * 0.9));
    spacing(ctx, 0);
  }

  /* ---------- one side of the badge, filling the canvas ---------- */
  async function draw(canvas, kind) {
    const u = A.state().user, ints = A.interestsOf(u), w = canvas.width, h = canvas.height;
    A.creativeOf(u);
    const ctx = canvas.getContext('2d');
    await fonts();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    if (kind === 'creative') { ctx.fillStyle = '#1e1e1e'; ctx.fillRect(0, 0, w, h); await Creative.paint(ctx, 0, 0, w, h, u, ints); }
    else await front(ctx, 0, 0, w, h, u, ints);
  }
  // both badges, for the screen that has just opened, as sharp as the screen shows them
  function paint() {
    const run = ++st.run, card = $('.share__card');
    if (!card) return Promise.resolve();
    const w = Math.min(PW, Math.ceil(card.clientWidth * (window.devicePixelRatio || 1))), h = Math.round(w / RATIO);
    return Promise.all(KINDS.map(([k]) => {
      const shown = $(`.share__card[data-kind="${k}"] canvas`);
      if (!shown) return null;
      // drawn off screen first, so the card never shows a half-made picture
      const c = document.createElement('canvas'); c.width = w; c.height = h;
      return draw(c, k).then(() => {
        if (run !== st.run || !shown.isConnected) return;
        shown.width = w; shown.height = h;
        shown.getContext('2d').drawImage(c, 0, 0);
      });
    }));
  }
  // From Done, the drawer arrives at the height Edit Profile had. On a phone it then settles to what this screen needs, so
  // there is no empty space under the buttons (on a wider screen it is the full height either way).
  function settle() {
    const panel = $('.sheet__panel');
    if (!panel || !panel.style.height) return;
    const from = panel.offsetHeight;
    panel.style.height = '';
    const to = panel.offsetHeight;
    if (Math.abs(to - from) < 2 || window.FX.reduced) return;
    panel.style.height = from + 'px';
    void panel.offsetHeight;
    panel.style.transition = 'transform .42s var(--ease), height .38s var(--ease)';
    panel.style.height = to + 'px';
    setTimeout(() => { panel.style.height = ''; panel.style.transition = ''; }, 420);
  }

  /* ---------- the screen ---------- */
  function html() {
    return `<div class="share" data-kind="${st.kind}">
      <h2>Ready to share</h2>
      <p class="share__lede">Save a badge as an image, or send people to your profile.</p>
      <div class="share__rail" id="share-rail" role="group" aria-label="Your badges">${KINDS.map(([k, name]) => `<button class="share__card${k === st.kind ? ' is-on' : ''}" data-act="share-kind" data-kind="${k}" aria-pressed="${k === st.kind}" aria-label="${name}"><canvas width="73" height="100"></canvas></button>`).join('')}</div>
      <div class="share__acts">
        <button class="btn btn--primary" data-act="share-save">${DOWN} Download<span class="sr-only" id="share-side"> the ${sideName(st.kind)}</span></button>
        <button class="btn btn--ghost" data-act="share-copy">${LINK} Copy Link</button>
      </div>
    </div>`;
  }
  const DOWN = '<svg class="g" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4v11M7 11l5 5 5-5M5 20h14" fill="none" stroke="currentColor" stroke-width="2"/></svg>';
  const LINK = '<svg class="g" viewBox="0 0 24 24" aria-hidden="true"><path d="M10 14l4-4M9 7l1.500-1.500a4 4 0 0 1 5.700 5.700L15 12.500M15 17l-1.500 1.500a4 4 0 0 1-5.700-5.700L9 11.500" fill="none" stroke="currentColor" stroke-width="2"/></svg>';

  // how far the rail must be scrolled for a card to stand in its middle
  const centred = (rail, card) => { const R = rail.getBoundingClientRect(), c = card.getBoundingClientRect(); return rail.scrollLeft + c.left + c.width / 2 - R.left - rail.clientWidth / 2; };
  // the card nearest the middle of the rail is the chosen one, and the one Download saves
  function choose(kind, scroll) {
    const root = $('.share'), rail = $('#share-rail');
    if (!root) return;
    st.kind = kind;
    root.dataset.kind = kind;
    $$('.share__card', root).forEach(c => { const on = c.dataset.kind === kind; c.classList.toggle('is-on', on); c.setAttribute('aria-pressed', on); });
    const side = $('#share-side'); if (side) side.textContent = ' the ' + sideName(kind);
    const card = $(`.share__card[data-kind="${kind}"]`, root);
    if (scroll && rail && card) rail.scrollTo({ left: centred(rail, card), behavior: window.FX.reduced ? 'auto' : 'smooth' });
  }
  // fresh: opened from the dashboard, in a drawer of its own (from Done it slides into Edit Profile's drawer);
  // kind: the badge to choose first (otherwise the one chosen last time)
  function open(fresh, kind) {
    if (kind) st.kind = kind;
    if (fresh) A.openSheet(html()); else A.sheetScreen(html(), 1);
    const rail = $('#share-rail');
    if (!rail) return;
    settle();
    choose(st.kind, false);
    const card = $(`.share__card[data-kind="${st.kind}"]`);
    if (card) rail.scrollLeft = centred(rail, card);
    let timer = 0, quiet = 0;
    rail.addEventListener('scroll', () => {
      clearTimeout(timer);
      timer = setTimeout(() => {
        if (performance.now() < quiet || !rail.isConnected) return; // the rail is on its way to the card that was clicked
        const mid = rail.getBoundingClientRect().left + rail.clientWidth / 2, off = c => { const r = c.getBoundingClientRect(); return Math.abs(r.left + r.width / 2 - mid); };
        const near = $$('.share__card', rail).sort((a, b) => off(a) - off(b))[0];
        if (near && near.dataset.kind !== st.kind) choose(near.dataset.kind, false);
      }, 70);
    }, { passive: true });
    rail._hold = () => { quiet = performance.now() + 600; };
    paint();
  }

  const fileName = () => `chi27-${st.kind === 'creative' ? 'creative-badge' : 'badge'}-${String(A.state().user.name).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'me'}.png`;
  // the chosen badge, freshly drawn at full size
  async function blob() {
    const c = document.createElement('canvas'); c.width = PW; c.height = PH;
    await draw(c, st.kind);
    return new Promise(res => c.toBlob(res, 'image/png'));
  }
  const profileURL = () => location.href.split('#')[0] + '#/gallery/person/me';

  Object.assign(A.actions, {
    // a click on a badge chooses it, and brings it to the middle
    'share-kind'(el) { const rail = $('#share-rail'); rail && rail._hold && rail._hold(); choose(el.dataset.kind, true); },
    async 'share-save'() {
      const b = await blob();
      if (!b) { A.toast('That image could not be made on this device'); return; }
      const a = document.createElement('a'), url = URL.createObjectURL(b);
      a.href = url; a.download = fileName();
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 10000);
      A.toast(`${st.kind === 'creative' ? 'Creative badge' : 'Badge'} downloaded`);
    },
    async 'share-copy'() {
      const url = profileURL();
      try { await navigator.clipboard.writeText(url); A.toast('Profile link copied'); }
      catch (e) { window.prompt('Copy your profile link', url); }
    },
  });

  A.share = { open };
})();
