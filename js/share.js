/* The share screen: where Done in Edit Profile leads, in the same drawer.

   It shows what was just made and lets it out of the app:
     - both badges, side by side to swipe between (or pick with the switch under them): the simple badge and
       the creative badge, each as the picture that Download saves, on a ground the person chooses;
     - Download (a PNG) and, where the device offers it, Share (the system's own share sheet, with the picture);
     - their profile, as the Community Gallery shows it, with a link to open it and a button to copy its address.

   The pictures are drawn on a canvas: the creative badge by creative.js (Creative.paint), the simple badge
   here (front), following the .badge rules in styles.css. Nothing is uploaded anywhere: the picture is made
   on the device and handed to the browser's download or share. */
(function () {
  const { CAT, BRAND, ROLES } = window.CHI;
  const A = window.APP, Creative = window.Creative;
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => Array.from(el.querySelectorAll(s));
  const esc = A.esc;

  // the picture: a 4:5 sheet (it fits a feed and a story) with the badge standing on it
  const PW = 1080, PH = 1350, M = 60, CW = 760, CH = Math.round(CW / 0.73), CX = (PW - CW) / 2, CY = 150;
  const SANS = 'Roboto, system-ui, sans-serif';
  const KINDS = [['badge', 'Badge'], ['creative', 'Creative badge']];
  const st = { kind: 'badge', ground: 0, run: 0 };

  // under the name, on anything made to be passed on: what they do and where. Not their email address, which
  // the badge on their own dashboard shows when they gave no institution.
  const subLine = u => ((ROLES.find(r => r.id === u.role) || {}).tag || 'Attendee') + (u.org ? ' · ' + u.org : '');
  const fonts = () => (document.fonts && document.fonts.load
    ? Promise.all(['500 20px Roboto', '700 20px Roboto', '900 20px Roboto'].map(f => document.fonts.load(f))).catch(() => {}) : Promise.resolve());
  const spacing = (ctx, px) => { try { ctx.letterSpacing = px.toFixed(2) + 'px'; } catch (e) { /* older browsers: no tracking */ } };

  // the grounds on offer: black, then the colours of the person's first interests
  function grounds() {
    const u = A.state().user, ids = A.interestsOf(u).slice(0, 2).map(x => x.id);
    return [{ c: '#0e0e0e', name: 'Black' }].concat(ids.map(id => ({ c: CAT[id].color, name: CAT[id].name })));
  }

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

  /* ---------- the whole picture ---------- */
  async function poster(canvas, kind, ground) {
    const u = A.state().user, ints = A.interestsOf(u), ink = A.onColor(ground);
    A.creativeOf(u);
    const ctx = canvas.getContext('2d');
    await fonts();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = ground; ctx.fillRect(0, 0, PW, PH);
    // the mark, top left, as in the app's top bar
    const yb = M + 46;
    ctx.fillStyle = ink; ctx.textBaseline = 'alphabetic'; ctx.textAlign = 'left';
    ctx.font = `900 62px ${SANS}`; spacing(ctx, -2.5);
    ctx.fillText('CHI', M, yb);
    let x = M + ctx.measureText('CHI').width + 8;
    ctx.font = `500 27px ${SANS}`; spacing(ctx, 1);
    ctx.fillText('27', x, yb);
    x += ctx.measureText('27').width + 9;
    [BRAND.g, BRAND.r, BRAND.b].forEach((c, i) => { ctx.fillStyle = c; ctx.fillRect(x, yb - 45 + i * 17, 12, 12); });
    // small labels in the corners
    ctx.fillStyle = ink; ctx.font = `500 22px ${SANS}`; spacing(ctx, 22 * 0.08);
    ctx.textAlign = 'right'; ctx.fillText('MAY 10–14, 2027', PW - M, yb);
    ctx.fillText('PITTSBURGH, PA', PW - M, PH - M);
    ctx.textAlign = 'left'; ctx.fillText('FIND ME AT CHI 2027', M, PH - M);
    spacing(ctx, 0);
    // the badge
    if (kind === 'creative') { ctx.fillStyle = '#1e1e1e'; ctx.fillRect(CX, CY, CW, CH); await Creative.paint(ctx, CX, CY, CW, CH, u, ints); }
    else await front(ctx, CX, CY, CW, CH, u, ints);
  }
  // draw both pictures again (a new ground, or the screen has just opened)
  function paintAll() {
    const run = ++st.run, g = grounds()[st.ground] || grounds()[0];
    return Promise.all(KINDS.map(([k]) => {
      const shown = $(`.share__card[data-kind="${k}"] canvas`);
      if (!shown) return null;
      // drawn off screen first, so the card never shows a half-made picture
      const c = document.createElement('canvas'); c.width = PW; c.height = PH;
      return poster(c, k, g.c).then(() => { if (run === st.run && shown.isConnected) shown.getContext('2d').drawImage(c, 0, 0); });
    }));
  }

  /* ---------- the screen ---------- */
  function html() {
    // the profile card shows what the gallery shows: no work when "Show Your Work to Public" is off
    const u = A.state().user, cr = A.creativeOf(u), ints = A.interestsOf(u), gs = grounds(), main = cr.hidden ? '' : cr.images[0];
    const canSend = !!(navigator.share && navigator.canShare && window.File);
    st.ground = Math.min(st.ground, gs.length - 1);
    return `<div class="share" data-kind="${st.kind}">
      <h2>Ready to share</h2>
      <p class="share__lede">Save a badge as an image, or send people to your profile.</p>
      <div class="share__rail" id="share-rail" aria-label="Your badges">${KINDS.map(([k, name]) => `<button class="share__card${k === st.kind ? ' is-on' : ''}" data-act="share-kind" data-kind="${k}" aria-label="${name}"><canvas width="${PW}" height="${PH}"></canvas></button>`).join('')}</div>
      <div class="seg seg--inline share__seg" role="group" aria-label="Which badge">${KINDS.map(([k, name]) => `<button class="${k === st.kind ? 'is-on' : ''}" data-act="share-kind" data-kind="${k}" aria-pressed="${k === st.kind}">${name}</button>`).join('')}<i></i></div>
      <div class="share__grounds" role="radiogroup" aria-label="Background">${gs.map((g, i) => `<button class="share__sw${i === st.ground ? ' is-on' : ''}" style="--c:${g.c}" role="radio" aria-checked="${i === st.ground}" data-act="share-ground" data-i="${i}" aria-label="${g.name}" title="${g.name}"></button>`).join('')}</div>
      <div class="share__acts${canSend ? '' : ' is-one'}">
        <button class="btn btn--primary" data-act="share-save">${DOWN} Download</button>
        ${canSend ? `<button class="btn btn--ghost" data-act="share-send">Share</button>` : ''}
      </div>
      <p class="lbl share__h">Your profile</p>
      <a class="share__me" href="#/gallery/person/me" data-go="gallery/person/me" style="--c:${CAT[ints[0].id].color}">
        ${main ? `<span class="share__thumb" style="background-image:url(${main})"></span>` : `<span class="share__thumb share__thumb--ico">${A.icon(ints[0].id)}</span>`}
        <span class="share__who"><b>${esc(u.name)}</b><span>${esc(subLine(u))}</span><span class="share__bio">${esc(Creative.bioText(u, ints))}</span></span>
        <span class="share__go">${A.G.arrow}</span>
      </a>
      <p class="share__note">${cr.hidden ? 'Your work is hidden from the Community Gallery.' : main ? 'Your main work is your cover in the Community Gallery.' : 'Add a work sample and it becomes your cover in the Community Gallery.'}</p>
      <div class="share__foot">
        <button class="btn btn--ghost btn--sm" data-act="share-copy">${LINK} Copy profile link</button>
        <button class="btn btn--text btn--sm" data-act="share-edit"><u>Keep editing</u></button>
      </div>
    </div>`;
  }
  const DOWN = '<svg class="g" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4v11M7 11l5 5 5-5M5 20h14" fill="none" stroke="currentColor" stroke-width="2"/></svg>';
  const LINK = '<svg class="g" viewBox="0 0 24 24" aria-hidden="true"><path d="M10 14l4-4M9 7l1.500-1.500a4 4 0 0 1 5.700 5.700L15 12.500M15 17l-1.500 1.500a4 4 0 0 1-5.700-5.700L9 11.500" fill="none" stroke="currentColor" stroke-width="2"/></svg>';

  // how far the rail must be scrolled for a card to stand in its middle
  const centred = (rail, card) => { const R = rail.getBoundingClientRect(), c = card.getBoundingClientRect(); return rail.scrollLeft + c.left + c.width / 2 - R.left - rail.clientWidth / 2; };
  // the card nearest the middle of the rail is the one chosen; the switch under it follows, and leads
  function choose(kind, scroll) {
    const root = $('.share'), rail = $('#share-rail');
    if (!root) return;
    st.kind = kind;
    root.dataset.kind = kind;
    $$('.share__card', root).forEach(c => c.classList.toggle('is-on', c.dataset.kind === kind));
    $$('.share__seg button', root).forEach(b => { const on = b.dataset.kind === kind; b.classList.toggle('is-on', on); b.setAttribute('aria-pressed', on); });
    const card = $(`.share__card[data-kind="${kind}"]`, root);
    if (scroll && rail && card) rail.scrollTo({ left: centred(rail, card), behavior: window.FX.reduced ? 'auto' : 'smooth' });
  }
  function open() {
    A.sheetScreen(html(), 1);
    const rail = $('#share-rail');
    if (!rail) return;
    choose(st.kind, false);
    const card = $(`.share__card[data-kind="${st.kind}"]`);
    if (card) rail.scrollLeft = centred(rail, card);
    let timer = 0, quiet = 0;
    rail.addEventListener('scroll', () => {
      clearTimeout(timer);
      timer = setTimeout(() => {
        if (performance.now() < quiet || !rail.isConnected) return; // the rail is on its way to the card the switch asked for
        const mid = rail.getBoundingClientRect().left + rail.clientWidth / 2, off = c => { const r = c.getBoundingClientRect(); return Math.abs(r.left + r.width / 2 - mid); };
        const near = $$('.share__card', rail).sort((a, b) => off(a) - off(b))[0];
        if (near && near.dataset.kind !== st.kind) choose(near.dataset.kind, false);
      }, 70);
    }, { passive: true });
    rail._hold = () => { quiet = performance.now() + 600; };
    paintAll();
  }

  const fileName = () => `chi27-${st.kind === 'creative' ? 'creative-badge' : 'badge'}-${String(A.state().user.name).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'me'}.png`;
  // the chosen picture, freshly drawn at full size
  async function blob() {
    const c = document.createElement('canvas'); c.width = PW; c.height = PH;
    await poster(c, st.kind, (grounds()[st.ground] || grounds()[0]).c);
    return new Promise(res => c.toBlob(res, 'image/png'));
  }
  const profileURL = () => location.href.split('#')[0] + '#/gallery/person/me';

  Object.assign(A.actions, {
    'share-kind'(el) { const rail = $('#share-rail'); rail && rail._hold && rail._hold(); choose(el.dataset.kind, true); },
    'share-ground'(el) {
      st.ground = +el.dataset.i;
      $$('.share__sw').forEach((b, i) => { const on = i === st.ground; b.classList.toggle('is-on', on); b.setAttribute('aria-checked', on); });
      paintAll();
    },
    async 'share-save'() {
      const b = await blob();
      if (!b) { A.toast('That image could not be made on this device'); return; }
      const a = document.createElement('a'), url = URL.createObjectURL(b);
      a.href = url; a.download = fileName();
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 10000);
      A.toast(`${st.kind === 'creative' ? 'Creative badge' : 'Badge'} downloaded`);
    },
    async 'share-send'() {
      const b = await blob();
      if (!b) { A.toast('That image could not be made on this device'); return; }
      const file = new File([b], fileName(), { type: 'image/png' });
      if (!navigator.canShare({ files: [file] })) { A.toast('This device can’t share images from here. Download it instead.'); return; }
      try { await navigator.share({ files: [file], title: 'My CHI 2027 badge' }); } catch (e) { /* the share sheet was closed */ }
    },
    async 'share-copy'() {
      const url = profileURL();
      try { await navigator.clipboard.writeText(url); A.toast('Profile link copied'); }
      catch (e) { window.prompt('Copy your profile link', url); }
    },
    'share-edit'() { A.editProfile(); },
  });

  A.share = { open, poster, SIZE: [PW, PH] };
})();
