/* Community Gallery: everyone who is here, the work they bring to CHI, and the groups they gather in.

   One tab, two views, and a page for each person and each group:
     #/gallery               People     from everyone as strips of colour to the works alone, on a slider
     #/gallery/groups        Groups
     #/gallery/person/<id>   a person   (<id> "me" is the person using the app)
     #/gallery/group/<id>    a group

   People. With the slider at its smallest, everyone at CHI is a strip, A to Z, in the colour of their first
   interest; a wider strip is someone showing work (the first work sample they upload in Edit Profile is their
   main work). Dragging the slider up turns those strips into the works, one thing at a time: they slide along
   their rows until they stand over the columns of a grid, while everyone else draws up into the line they hang
   from and goes; the rows close up into the rows of the grid; and each strip opens like a shutter onto its
   maker's work. At the slider's largest only the works are left, at their own proportions, and nothing else.
   Each work takes the square nearest to where its strip stood, so nothing passes over anything on the way.

   Over the strips, pointing at one (or touching it, or sliding along a row) sets that person's name above it
   on a dotted leader, like a point on a timeline; the name, or a second tap, opens their page. The row of
   domains above the strips is the colour key, and choosing one dims everyone else. Over the works, pointing
   at one shows whose it is in its place, and a click or a tap opens that person's page.

   Groups, and the pages of people and groups, are built around a creative badge, drawn by the same engine as
   the back of the dashboard badge (creative.js).

   The people and groups are sample content (data.js: GALLERY; the people on the venue map join the strips).
   The person using the app is added as "You". Nothing about them leaves this device. */
(function () {
  const { CATS, CAT, EVENT, EVENTS, DAYS, ROOM, ROLES, PRESENTERS, GALLERY, ORGS } = window.CHI;
  const A = window.APP, Creative = window.Creative, Works = window.Works, FX = window.FX;
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => Array.from(el.querySelectorAll(s));
  const esc = A.esc;

  // an arrow that leaves the app: used on links to LinkedIn, Instagram, Slack and Discord
  const OUT = '<svg class="g" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 17L17 7M9 7h8v8" fill="none" stroke="currentColor" stroke-width="2"/></svg>';
  const MINUS = '<svg class="g" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14" fill="none" stroke="currentColor" stroke-width="2.4"/></svg>';
  const SITE = { linkedin: 'LinkedIn', instagram: 'Instagram' };

  const hash = s => { let h = 0; for (const ch of s) h = (h * 31 + ch.charCodeAt(0)) >>> 0; return h; };
  // a blend of the three threads from a list of domains; the first one counts double
  const mixOf = ids => {
    const m = [0, 0, 0];
    ids.forEach((id, i) => CAT[id].mix.forEach((v, k) => { m[k] += v * (i ? 1 : 2); }));
    const s = m[0] + m[1] + m[2] || 1;
    return m.map(v => v / s);
  };
  const parts = p => [...new Set(p.at.map(a => a.part))];
  const roleTag = p => (ROLES.find(r => r.id === p.role) || {}).tag || 'Attendee';

  /* ---------- who is in the gallery ---------- */
  // the person using the app, in the same shape as the sample people. Their work samples are the pictures they
  // uploaded; the first is their main work. With "Show Your Work to Public" off they show none of them (hides).
  function me() {
    const u = A.state().user;
    if (!u) return null;
    const pres = u.presenter && PRESENTERS[u.email] ? PRESENTERS[u.email] : null, cr = A.creativeOf(u), shown = !cr.hidden;
    return {
      id: 'me', me: true, name: u.name, role: u.role, org: u.org || '', ints: A.interestsOf(u).map(x => x.id), links: u.links || {},
      at: pres ? pres.presentations.map(p => ({ event: p.event, part: p.kind, title: p.title })) : [],
      twin: pres ? pres.name : null, // a sample presenter account is not listed a second time under its own name
      works: shown ? cr.images.slice() : [], img: shown ? cr.images[0] || '' : '', work: '', hides: !shown,
    };
  }
  // the people with a page that says what they are at CHI for: you, and the gallery's own
  function people() {
    const mine = me();
    return (mine ? [mine] : []).concat(GALLERY.people.filter(p => !(mine && mine.twin === p.name)));
  }
  // Everyone else in the building: the gallery's people, the people on the venue map (map.js) and the rest of the
  // hall (GALLERY.crowd). The list never changes, so it is made once.
  let OTHERS = null, BYID = null;
  function others() {
    if (OTHERS) return OTHERS;
    const onMap = [];
    if (A.mapPerson) for (let i = 0; i < 5000; i++) { const p = A.mapPerson('m' + i); if (!p) break; onMap.push(p); }
    OTHERS = GALLERY.people.concat(onMap, GALLERY.crowd);
    BYID = {};
    OTHERS.forEach(p => { BYID[p.id] = p; });
    return OTHERS;
  }
  const known = id => { others(); return BYID[id]; };
  function everyone() {
    const mine = me();
    return (mine ? [mine] : []).concat(others().filter(p => !(mine && mine.twin === p.name)));
  }
  const hasWork = p => !!(p.img || p.work);
  const groupById = id => GALLERY.groups.find(g => g.id === id);
  const personById = id => (id === 'me' ? me() : null) || known(id) || named()[id];

  /* ---------- who presents an event ----------
     Everyone in the gallery who lists the event, you included when you present there, and the people named in
     the event's line ("Chair: S. Lindqvist", "Organizers: M. Tavares, J. Oyelaran", "Moderator: …", "Hosts: …"). A named
     person who is not in the gallery gets a page of their own, set from the event's domain. */
  const PART = { Chair: 'Session chair', 'General Chairs': 'General chair', Organizers: 'Workshop organizer', Moderator: 'Panel moderator', Hosts: 'Host', Host: 'Host' };
  // the line may have several parts ("General Chairs: A. Moreau, K. Osei · Keynote speaker TBA"); only named roles count
  const namesIn = e => (e.people || '').split(/\s+·\s+/).flatMap(seg => {
    const m = /^(Chair|General Chairs|Organizers|Moderator|Hosts|Host):\s*(.+)$/.exec(seg);
    return m ? m[2].split(/\s*,\s*/).map(name => ({ name, part: PART[m[1]] })) : [];
  });
  const same = (a, b) => a.split(' ').pop() === b.split(' ').pop() && a[0] === b[0]; // "N. Okafor" is Ngozi Okafor
  const slug = s => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  let NAMED = null;
  function named() {
    if (NAMED) return NAMED;
    NAMED = {};
    EVENTS.forEach(e => namesIn(e).forEach(({ name, part }) => {
      if (GALLERY.people.some(p => same(p.name, name))) return;
      const id = 'x-' + slug(name), h = hash(name);
      let two = CATS[h % CATS.length].id; if (two === e.cat) two = CATS[(h + 1) % CATS.length].id;
      const p = NAMED[id] || (NAMED[id] = { id, name, role: 'researcher', org: ORGS[h % (ORGS.length - 1)], ints: [e.cat, two], bio: '', at: [], links: ['linkedin'] });
      p.at.push({ event: e.id, part, title: '' });
    }));
    return NAMED;
  }
  function presentersOf(id) {
    const e = EVENT[id];
    if (!e) return [];
    const list = people().filter(p => p.at.some(a => a.event === id));
    namesIn(e).forEach(({ name, part }) => {
      if (list.some(p => same(p.name, name))) return;
      const g = GALLERY.people.find(p => same(p.name, name));
      if (g) list.push({ ...g, at: g.at.concat({ event: id, part, title: '' }) });
      else if (named()['x-' + slug(name)]) list.push(named()['x-' + slug(name)]);
    });
    return list;
  }
  A.presentersOf = presentersOf;
  const whole = g => g.cats.length > 1; // the one group for all of CHI

  // What the collage engine needs to draw a badge: someone to draw (name, mix, sentence, seed) and their
  // interests. Keys are "p:<person id>" and "g:<group id>".
  function sheet(key) {
    const kind = key.slice(0, 1), id = key.slice(2);
    if (kind === 'p' && id === 'me') {
      const u = A.state().user;
      if (!u) return null;
      A.creativeOf(u);
      return { u, ints: A.interestsOf(u) };
    }
    if (kind === 'p') {
      const p = known(id) || named()[id];
      return p ? { u: { name: p.name, mix: mixOf(p.ints), creative: { v: 2, bio: p.bio, seed: 1 + hash(p.name) % 900, images: [] } }, ints: p.ints.map(c => ({ id: c })) } : null;
    }
    const g = groupById(id);
    return g ? { u: { name: g.title, mix: mixOf(g.cats), creative: { v: 2, bio: g.bio, seed: 1 + hash(g.id + g.title) % 900, images: [], lead: 'icon' } }, ints: g.cats.map(c => ({ id: c })) } : null;
  }
  const bioOf = key => { const s = sheet(key); return s ? Creative.bioText(s.u, s.ints) : ''; };
  function drawAll(root) {
    $$('[data-badge]', root || document).forEach(el => { const s = sheet(el.dataset.badge); if (s) Creative.render(el, s.u, s.ints); });
  }

  /* ---------- People: one view, from everyone as strips to the works ----------
     The slider says how far the strips are open. At 0 everyone is a strip. On the way to 1 the strips of the
     people who show no work draw up into their line and go, while the others, still as strips, slide along
     their rows to stand over the columns of the grid, move down or up as those rows close into the grid's,
     and then open there like shutters, each onto its maker's main work. At 1 only the works are left.
     (One movement at a time, and each work in the square nearest its strip, so that nothing passes over
     anything else: see seat.) */
  let zoom = 1;        // where the slider stands: 0 is everyone as strips, 1 is the works (where it starts again
                       // whenever the gallery has been left for another page)
  let specSel = null;  // over the strips: whose name is showing
  let specCat = null;  // the one domain picked out in the key, if any
  let live = null;     // the People view while it is on screen: what the buttons and the key act on
  const kept = { people: 0, groups: 0 }; // how far each list was scrolled when a page was opened from it

  const collate = new Intl.Collator('en', { sensitivity: 'base' });
  const byName = (a, b) => collate.compare(a.name, b.name) || (a.id < b.id ? -1 : 1);
  const initial = p => (p.name.normalize('NFD')[0] || '#').toUpperCase();
  const roster = () => everyone().sort(byName); // everyone, A to Z: the order of the strips
  const slot = p => hasWork(p) || (!!p.me && !p.hides); // has a square among the works: a work, or (you) the place for one
  const units = p => (hasWork(p) ? 4 : 1);      // how wide a strip is, in thin strips
  const lerp = (a, b, t) => a + (b - a) * t;
  const ramp = (t, a, b) => Math.min(1, Math.max(0, (t - a) / (b - a))); // 0 up to a, 1 from b on
  const ease = t => t * t * (3 - 2 * t);
  const LEAD = 14; // px between a name and the line its row hangs from: the dotted leader, then the ring
  const GTOP = 12; // px over the first row of works
  // The slider's three movements. Up to LINED the strips of people showing work slide along their own rows until
  // they stand over the columns of the grid, and by GONE everyone else has left; from GONE to CLOSED the rows
  // close up into the grid's; from OPENS the strips open into the works. − and + go from one stop to the next.
  const GONE = 0.3, LINED = 0.34, OPENS = 0.5, CLOSED = 0.62, STOPS = [0, LINED, CLOSED, 1];
  const NAMES = LINED + 0.12; // up to here a name can stand over a strip; past it the works are what is pointed at

  // what the line over the view says is on show
  function countHTML(works) {
    const all = everyone();
    if (works) return `Works <span>(${all.filter(hasWork).length})</span>`;
    return specCat ? `${esc(CAT[specCat].name)} <span>(${all.filter(p => p.ints[0] === specCat).length} of ${all.length})</span>` : `Everyone <span>(${all.length})</span>`;
  }
  // The rows of strips, filled for a width of W pixels. Strips are placed by their share of the row (flex-grow),
  // so every full row ends flush with the edge; a gap marks each new letter.
  function rowsHTML(W, sep) {
    const u = W < 560 ? 4 : W < 1000 ? 5 : 6, gap = 2;
    const rows = [];
    let row = null, x = 0;
    roster().forEach(p => {
      const L = initial(p), k = units(p), w = k * u + (k - 1) * gap;
      let lead = row && row.items.length ? (L === row.to ? gap : sep) : 0;
      if (!row || x + lead + w > W) { row = { items: [], from: L }; rows.push(row); x = 0; lead = 0; }
      row.items.push({ p, w, brk: lead === sep });
      x += lead + w; row.to = L; row.x = x;
    });
    return rows.map((r, i) => `<div class="spec__row"><p class="lbl spec__k">${r.from}${r.to !== r.from ? ' – ' + r.to : ''}</p>
      <div class="spec__band"${i === rows.length - 1 && r.x < W * 0.97 ? ` style="width:${(r.x / W * 100).toFixed(2)}%"` : ''}>${r.items.map(({ p, w, brk }) =>
        `<a class="strip${p.me ? ' is-me' : ''}${slot(p) ? ' is-w' : ''}${brk ? ' is-brk' : ''}" href="#/gallery/person/${p.id}" data-id="${p.id}" data-cat="${p.ints[0]}" tabindex="-1" aria-label="${esc(p.name)}" style="--c:${CAT[p.ints[0]].color};flex-grow:${w}"></a>`).join('')}</div></div>`).join('');
  }
  // A work: the square it ends in. On the way there it is a window, as narrow as its maker's strip at first,
  // with the strip's colour behind the picture. Someone signed in with no work sample yet has an empty square.
  function tileHTML(p) {
    const c = CAT[p.ints[0]].color;
    if (!hasWork(p)) {
      return `<button class="wtile wtile--add is-me" data-act="cb-edit" data-id="me" tabindex="-1" aria-label="Add your work" style="--k:.66;--c:${c}">
        <i class="wtile__tint"></i><span class="wtile__in">${A.G.plus}<span class="lbl">Add your work</span></span></button>`;
    }
    return `<a class="wtile${p.me ? ' is-me' : ''}" href="#/gallery/person/${p.id}" data-id="${p.id}" data-cat="${p.ints[0]}" tabindex="-1" style="--k:${p.img ? Works.scaleOf(p.img) : Works.scale(p)};--c:${c}" aria-label="${esc(p.me ? 'Your main work' + (A.altOf(p.img) ? ': ' + A.altOf(p.img) : '') : 'Work by ' + p.name)}">
      <i class="wtile__tint"></i>
      <span class="wtile__in">${p.img ? `<img class="art" src="${p.img}" alt="">` : Works.art(p)}</span>
      <span class="wtile__name">${esc(p.name)}${p.me ? '<em class="tag tag--solid">You</em>' : ''}</span>
    </a>`;
  }

  function mountPeople() {
    const box = $('#spec');
    if (!box) return () => {};
    const rowsEl = $('#g-rows'), tilesEl = $('#g-tiles'), tip = $('#spec-tip'), pin = $('#spec-pin');
    const fold = $('#g-fold'), count = $('#g-count'), range = $('#g-range');
    const [less, more] = $$('#g-zoom .gzoom__b');
    let W = 0, HS = 0, HG = 0, cell = 1, stripH = 48, foldH = 0;
    let T = [];        // the works: { el, id, s: the box of its maker's strip, g: its square in the grid }
    let bands = [];    // the rows of strips: { band, label }
    let shown = zoom;  // what is on screen, on its way to where the slider stands
    let at = null;     // where the name stands: { t: the work it follows, cx and y: its strip, tw and th: its own size }
    let faded = 1, saidWorks = null, raf = 0, then = 0, tau = 70, last = 'mouse', tapPrev = null;
    // how far the works have slid across (X), moved down or up (Y) and opened (Q), and how far two that shared a
    // column have come into line (Z)
    let X = 0, Y = 0, Q = 0, Z = 0;

    // the box of a work on its way: its middle slides across, then down or up, and its size opens
    function boxOf(t) {
      const s = t.s, g = t.g, w = lerp(s.w, g.w, Q), h = lerp(s.h, g.h, Q);
      return { x: lerp(s.x + s.w / 2, g.x + g.w / 2 + t.off, X) - t.off * Z - w / 2, y: lerp(s.y + s.h / 2, g.y + g.h / 2, Y) - h / 2, w, h };
    }
    // the name and its leader, over the strip it belongs to or over the work that strip has become
    function place(a) {
      if (!at) return;
      let cx = at.cx, y = at.y;
      if (at.t && a > 0.0005) { const r = boxOf(at.t); cx = r.x + r.w / 2; y = r.y - (at.t.s.y - at.y) * (1 - Y); }
      const left = Math.max(0, Math.min(W - at.tw, cx - at.tw / 2));
      tip.style.transform = `translate(${Math.round(left)}px, ${Math.round(y - LEAD - at.th)}px)`;
      pin.style.transform = `translate(${cx.toFixed(1)}px, ${Math.round(y)}px)`;
    }

    // everything, for the slider standing at a (0 to 1)
    function apply(a) {
      const open = a > 0.0005, works = a > 0.9995;
      box.classList.toggle('is-open', open);
      box.classList.toggle('is-works', works);
      // One thing at a time, so that no work ever passes over another: across while each is still in its own row,
      // down or up once each stands in its column, and open (or into line, for two that shared a column) only as
      // far as the rows have moved apart: two strips of one row are cell * Y apart on their way to rows of the grid.
      X = ease(ramp(a, 0, LINED)); Y = ease(ramp(a, GONE, CLOSED));
      Q = Math.max(0, Math.min(ramp(a, OPENS, 1), (cell * Y - stripH) / Math.max(1, cell - stripH)));
      Z = ramp(Y, Math.min(0.9, (stripH + 6) / cell), 1);
      box.style.height = lerp(HS, HG, Y).toFixed(1) + 'px';
      // the strips of people showing no work draw up into the line they hang from, and go
      const fade = 1 - ramp(a, 0.02, GONE);
      if (fade > 0 || faded > 0) {
        const up = open ? `scaleY(${(1 - 0.65 * ramp(a, 0, GONE)).toFixed(3)})` : '', lab = open ? (1 - ramp(a, 0, 0.1)).toFixed(3) : '';
        bands.forEach(b => { b.band.style.transform = up; b.band.style.opacity = open ? fade.toFixed(3) : ''; b.label.style.opacity = lab; });
      }
      faded = fade;
      rowsEl.style.visibility = fade > 0 ? '' : 'hidden';
      box.classList.toggle('is-far', fade < 0.35);
      // the works: each strip to the middle of its square, then open; the picture grows with the height it has,
      // and the strip's colour goes as the picture comes
      const ts = tilesEl.style;
      ts.setProperty('--z', (lerp(stripH, cell, Q) / cell).toFixed(4));
      ts.setProperty('--tint', (1 - ramp(Q, 0.04, 0.7)).toFixed(3));
      ts.setProperty('--art', ramp(Q, 0, 0.5).toFixed(3));
      ts.setProperty('--offo', lerp(0.13, 1, ramp(a, OPENS, 0.9)).toFixed(3));
      T.forEach(t => {
        const r = boxOf(t), st = t.el.style;
        st.transform = `translate(${r.x.toFixed(2)}px, ${r.y.toFixed(2)}px)`;
        st.width = r.w.toFixed(2) + 'px';
        st.height = r.h.toFixed(2) + 'px';
      });
      // what belongs to the strips alone folds away as they open: the key and the name
      const f = ramp(a, 0, 0.5), seen = 1 - ramp(a, 0, 0.3);
      if (fold) { fold.style.height = f > 0 ? (foldH * (1 - f)).toFixed(1) + 'px' : ''; fold.style.opacity = seen.toFixed(3); fold.style.visibility = f < 1 ? '' : 'hidden'; }
      // the name stays with a strip that becomes a work while it slides into its column, and goes as the rows
      // close up (there is no room over the first row of the grid); over anyone else it goes when they do
      const named = at && at.t ? 1 - ramp(a, LINED, NAMES) : fade;
      tip.style.opacity = pin.style.opacity = named.toFixed(3);
      tip.style.visibility = pin.style.visibility = named > 0 ? '' : 'hidden';
      place(a);
      if ((a >= GONE) !== saidWorks) { saidWorks = a >= GONE; count.innerHTML = countHTML(saidWorks); }
    }
    // once it has come to rest: what the keyboard reaches. Over the strips the view is one stop and the arrow
    // keys move the name; once the name has gone, each work is a link of its own.
    function settle() {
      const works = shown >= NAMES;
      box.tabIndex = works ? -1 : 0;
      box.setAttribute('aria-label', works ? 'The works, one for each person showing one.' : 'Everyone at CHI 2027, one strip each. The arrow keys move between people; Enter opens a profile.');
      T.forEach(t => { t.el.tabIndex = works ? 0 : -1; });
    }

    // set the name over one strip (or over none)
    function pick(id) {
      $$('.strip.is-on', rowsEl).forEach(s => s.classList.remove('is-on'));
      $$('.spec__k.is-under', rowsEl).forEach(k => k.classList.remove('is-under'));
      const s = id ? $(`.strip[data-id="${id}"]`, rowsEl) : null, p = s && personById(id);
      if (!p) { specSel = null; at = null; tip.hidden = pin.hidden = true; return; }
      specSel = id;
      s.classList.add('is-on');
      const c = CAT[p.ints[0]];
      tip.href = '#/gallery/person/' + id;
      tip.style.setProperty('--c', c.color);
      tip.innerHTML = `<b>${esc(p.name)}${p.me ? '<em class="tag tag--solid">You</em>' : ''}</b><span class="lbl"><i></i>${esc(c.name)}</span>`;
      tip.hidden = pin.hidden = false;
      // across: measured (the rows only ever move up and down); down: where the row's line is laid out
      const row = s.closest('.spec__row'), B = box.getBoundingClientRect(), r = s.getBoundingClientRect();
      at = { t: T.find(t => t.id === id) || null, cx: r.left + r.width / 2 - B.left, y: row.offsetTop + s.parentElement.offsetTop, tw: tip.offsetWidth, th: tip.offsetHeight };
      place(shown);
      // the row's own label steps aside when the name lands on it
      const k = $('.spec__k', row);
      if (k && Math.max(0, Math.min(W - at.tw, at.cx - at.tw / 2)) < k.offsetWidth + 10) k.classList.add('is-under');
    }
    function applyCat() {
      const off = el => !!specCat && el.dataset.cat !== specCat;
      $$('.strip', rowsEl).forEach(s => s.classList.toggle('is-off', off(s)));
      T.forEach(t => t.el.classList.toggle('is-off', !!t.el.dataset.cat && off(t.el)));
    }

    // Where each work starts (the box of its maker's strip, as the rows are laid out) and where it ends (its
    // square in the grid). The rows are new when this runs, so nothing here has been moved yet.
    function measure() {
      box.style.height = '';
      const B = box.getBoundingClientRect(), strips = {};
      $$('.strip.is-w', rowsEl).forEach(s => { strips[s.dataset.id] = s; });
      const rows = $$('.spec__row', rowsEl);
      T.forEach((t, i) => {
        const r = strips[t.id] ? strips[t.id].getBoundingClientRect() : null;
        t.s = r ? { x: r.left - B.left, y: r.top - B.top, w: r.width, h: r.height } : { x: 0, y: 0, w: 0, h: 0 };
        t.row = r ? rows.indexOf(strips[t.id].closest('.spec__row')) : -1 - i;
      });
      HS = B.height;
      stripH = T.length && T[0].s.h ? T[0].s.h : 48;
      bands = rows.map(row => ({ band: $('.spec__band', row), label: $('.spec__k', row) }));
      if (fold) { fold.style.height = ''; foldH = fold.offsetHeight; }
      const cols = W < 560 ? 3 : W < 1000 ? 5 : 6;
      cell = W / cols;
      seat(cols);
      HG = GTOP + Math.ceil(T.length / cols) * cell;
      tilesEl.style.setProperty('--cell', cell.toFixed(2) + 'px');
      // the keyboard reaches the works in the order they stand in
      const had = document.activeElement;
      T.slice().sort((a, b) => a.g.y - b.g.y || a.g.x - b.g.x).forEach(t => tilesEl.appendChild(t.el));
      if (had && had !== document.activeElement && tilesEl.contains(had)) had.focus({ preventScroll: true });
    }
    // Which square each work takes. The squares are dealt out a row of strips at a time, so the grid fills from
    // the top and its last row from the left, and every column takes its works from the rows of strips in the
    // order those rows stand in. Within a row of strips the works keep their order from left to right, so they
    // can slide along it without meeting. A row with more works than there are columns sends two to one column:
    // those stand side by side there (off) until the rows have moved far enough apart to let them into line.
    // Of all the ways to do that, this finds the one with the least sliding (a row of strips at a time, keeping
    // the best way to leave each set of columns free).
    function seat(cols) {
      const n = T.length, cap = g => Math.max(0, Math.min(cols, n - g * cols)), full = g => (1 << cap(g)) - 1;
      // to begin with, the squares in the order of the strips: what stands if nothing better is found
      T.forEach((t, i) => { t.g = { x: (i % cols) * cell, y: GTOP + Math.floor(i / cols) * cell, w: cell, h: cell }; t.off = 0; });
      const colsOf = m => { const out = []; for (let c = 0; c < cols; c++) if (m >> c & 1) out.push(c); return out; };
      const pickOf = (m, k) => {   // every way to take k of the columns in m
        const cs = colsOf(m), out = [];
        (function go(i, left, acc) {
          if (!left) { out.push(acc); return; }
          for (let j = i; j <= cs.length - left; j++) go(j + 1, left - 1, acc | 1 << cs[j]);
        })(0, k, 0);
        return out;
      };
      const runs = [];             // the works of each row of strips, from left to right
      T.forEach((t, i) => {
        const r = runs[runs.length - 1];
        if (r && r.row === t.row) r.n++; else runs.push({ row: t.row, from: i, n: 1 });
      });
      const shared = (cell / 3) * (cell / 3);   // what sharing a column costs, next to the sliding
      let ways = new Map([[full(0), { cost: 0 }]]), done = 0;
      runs.forEach(run => {
        const g = Math.floor(done / cols), after = done + run.n, next = new Map();
        ways.forEach((way, free) => {
          const f = colsOf(free).length, at = (m, row) => colsOf(m).map(c => [c, row]);
          let takes;
          if (run.n <= f) takes = pickOf(free, run.n).map(m => ({ cells: at(m, g), left: free & ~m }));
          else {
            // all that is free in this row of the grid, any whole rows after it, and some of the row after those
            let cells = at(free, g), rest = run.n - f, row = g + 1;
            while (cap(row) && rest >= cap(row)) { cells = cells.concat(at(full(row), row)); rest -= cap(row); row++; }
            takes = pickOf(full(row), rest).map(m => ({ cells: cells.concat(at(m, row)), left: full(row) & ~m }));
          }
          takes.forEach(take => {
            const cells = take.cells.sort((p, q) => p[0] - q[0] || p[1] - q[1]);
            let cost = way.cost;
            cells.forEach((c, j) => {
              const t = T[run.from + j], d = t.s.x + t.s.w / 2 - (c[0] + 0.5) * cell;
              cost += d * d + (j && cells[j - 1][0] === c[0] ? shared : 0);
            });
            const left = take.left || full(Math.floor(after / cols)), was = next.get(left);
            if (!was || cost < was.cost) next.set(left, { cost, cells, from: run.from, prev: way });
          });
        });
        ways = next; done = after;
      });
      let best = null;
      ways.forEach(way => { if (!best || way.cost < best.cost) best = way; });
      for (let way = best; way && way.cells; way = way.prev) {
        const cs = way.cells;
        cs.forEach((c, j) => {
          const t = T[way.from + j];
          let i0 = j, i1 = j;
          while (i0 && cs[i0 - 1][0] === c[0]) i0--;
          while (i1 < cs.length - 1 && cs[i1 + 1][0] === c[0]) i1++;
          t.g = { x: c[0] * cell, y: GTOP + c[1] * cell, w: cell, h: cell };
          t.off = (j - (i0 + i1) / 2) * (t.s.w + 3);
        });
      }
    }
    // the rows are filled for the width there is, so they are made again when it changes; the works only when
    // who is showing work may have changed (force)
    function build(force) {
      const w = Math.floor(box.clientWidth);
      if (!w || (w === W && !force)) return;
      W = w;
      if (force || !T.length) {
        tilesEl.innerHTML = roster().filter(slot).map(tileHTML).join('');
        T = $$('.wtile', tilesEl).map(el => ({ el, id: el.dataset.id }));
      }
      const sep = w < 560 ? 8 : 12;
      box.style.setProperty('--sep', sep + 'px');
      rowsEl.innerHTML = rowsHTML(w, sep);
      applyCat();
      measure();
      faded = 1; saidWorks = null;
      // a name is always ready: the one last looked at, else yours, else the first person of the gallery
      const there = id => id && $(`.strip[data-id="${id}"]:not(.is-off)`, rowsEl), first = $('.strip:not(.is-off)', rowsEl);
      pick([specSel, 'me', GALLERY.people[0].id].find(there) || (first ? first.dataset.id : null));
      apply(shown);
      settle();
    }

    // what is on screen follows the slider smoothly, whether it is dragged or stepped
    const tick = now => {
      raf = 0;
      const dt = Math.min(64, Math.max(1, now - then)), d = zoom - shown;
      then = now;
      shown = Math.abs(d) < 0.001 ? zoom : shown + d * (1 - Math.exp(-dt / tau));
      apply(shown);
      if (shown !== zoom) raf = requestAnimationFrame(tick); else settle();
    };
    function move() {
      if (FX.reduced || document.hidden) { cancelAnimationFrame(raf); raf = 0; shown = zoom; apply(shown); settle(); return; }
      if (!raf) { then = performance.now() - 16; raf = requestAnimationFrame(tick); }
    }
    // the slider itself: its thumb, the filled part of its line, what it reads out, and its two ends
    function said() {
      range.value = Math.round(zoom * 1000);
      range.style.setProperty('--v', zoom.toFixed(3));
      range.setAttribute('aria-valuetext', zoom < 0.02 ? 'Everyone, as strips' : zoom > 0.98 ? 'The works' : Math.round(zoom * 100) + '% open');
      const had = document.activeElement;
      less.disabled = zoom <= 0.0005; more.disabled = zoom >= 0.9995;
      if ((had === less && less.disabled) || (had === more && more.disabled)) range.focus({ preventScroll: true });
    }
    // a drag is followed closely; a step from one stop to the next is taken slowly enough to watch
    const set = (v, slow) => { zoom = Math.min(1, Math.max(0, v)); tau = slow ? 180 : 70; said(); move(); };
    const step = d => {
      const to = d > 0 ? STOPS.find(v => v > zoom + 0.01) : STOPS.slice().reverse().find(v => v < zoom - 0.01);
      if (to != null) set(to, true);
    };
    range.addEventListener('input', () => set(range.value / 1000));
    range.addEventListener('keydown', e => {
      const k = e.key, by = { ArrowRight: 0.05, ArrowUp: 0.05, ArrowLeft: -0.05, ArrowDown: -0.05 }[k];
      if (by) set(zoom + by);
      else if (k === 'PageUp' || k === 'PageDown') step(k === 'PageUp' ? 1 : -1);
      else if (k === 'Home' || k === 'End') set(k === 'End' ? 1 : 0, true);
      else return;
      e.preventDefault();
    });

    said();
    build(true);
    const ro = new ResizeObserver(() => build());
    ro.observe(box);

    // Over the strips (and over the works while they are still sliding into their columns) a pointer shows
    // names. After that the works are plain links, and a click or a tap opens one; once only the works are
    // left, pointing at one shows the name in its place.
    const under = e => {
      if (shown >= NAMES) return null;
      const el = document.elementFromPoint(e.clientX, e.clientY), t = el && el.closest ? el.closest('.wtile, .strip') : null;
      return t && box.contains(t) ? t.dataset.id : null;
    };
    box.addEventListener('pointerdown', e => {
      last = e.pointerType;
      if (last === 'mouse') return;
      tapPrev = specSel;
      const id = under(e); if (id) pick(id);
    });
    // a mouse passing over, or a finger sliding along a row (touch events stay with the strip they began on)
    box.addEventListener('pointermove', e => { const id = under(e); if (id && id !== specSel) pick(id); });
    // touch: the first tap on a strip only shows the name; tapping it again, or the name, opens the page
    box.addEventListener('click', e => {
      if (shown >= NAMES || last === 'mouse') return;
      const t = e.target.closest('a.wtile, .strip');
      if (t && t.dataset.id !== tapPrev) e.preventDefault();
    });
    box.addEventListener('keydown', e => {
      if (e.target !== box) return;
      // once the other strips have gone, the arrow keys move among the people showing work
      const all = $$(shown > GONE ? '.strip.is-w:not(.is-off)' : '.strip:not(.is-off)', rowsEl);
      if (!all.length) return;
      let i = all.findIndex(s => s.dataset.id === specSel);
      if (e.key === 'Enter' || e.key === ' ') { if (specSel) { e.preventDefault(); A.go('gallery/person/' + specSel); } return; }
      if (e.key === 'ArrowRight') i = Math.min(all.length - 1, i + 1);
      else if (e.key === 'ArrowLeft') i = Math.max(0, i - 1);
      else if (e.key === 'Home') i = 0;
      else if (e.key === 'End') i = all.length - 1;
      else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        // the strip nearest this one in the row below or above
        const cur = all[Math.max(0, i)], rows = $$('.spec__row', rowsEl), to = rows.indexOf(cur.closest('.spec__row')) + (e.key === 'ArrowDown' ? 1 : -1);
        if (!rows[to]) return;
        const cx = cur.getBoundingClientRect().left + cur.offsetWidth / 2, mid = s => { const r = s.getBoundingClientRect(); return Math.abs(r.left + r.width / 2 - cx); };
        const near = all.filter(s => rows[to].contains(s)).sort((a, b) => mid(a) - mid(b))[0];
        if (!near) return;
        i = all.indexOf(near);
      } else return;
      e.preventDefault();
      pick(all[Math.max(0, i)].dataset.id);
      if (shown <= GONE) all[Math.max(0, i)].scrollIntoView({ block: 'nearest' });
    });

    live = {
      nudge: step,
      rebuild: () => build(true),
      // the key changed: who is dimmed, how many that leaves, and whose name shows
      cat() {
        applyCat();
        saidWorks = null; apply(shown);
        const cur = specSel && $(`.strip[data-id="${specSel}"]`, rowsEl);
        if (specCat && (!cur || cur.classList.contains('is-off'))) { const first = $('.strip:not(.is-off)', rowsEl); pick(first ? first.dataset.id : null); }
      },
    };
    return () => { ro.disconnect(); cancelAnimationFrame(raf); live = null; };
  }

  /* ---------- the two views ---------- */
  const badgeBox = key => `<span class="gcard__badge"><span class="cb" data-badge="${key}" aria-hidden="true"></span></span>`;
  function groupCard(g, i) {
    return `<a class="gcard${whole(g) ? ' gcard--big' : ''} rise" style="--c:${whole(g) ? '#fff' : CAT[g.cats[0]].color};--i:${Math.min(i, 14)}" href="#/gallery/group/${g.id}">
      ${badgeBox('g:' + g.id)}
      <span class="gcard__n"><b>${esc(g.name)}</b></span>
      <span class="gcard__s lbl">${whole(g) ? 'All of CHI · ' : ''}${g.platform}</span>
    </a>`;
  }
  const VIEWS = [['people', 'gallery', 'People'], ['groups', 'gallery/groups', 'Groups']];
  function listPage(view) {
    const tab = ([v, href, name]) => `<a href="#/${href}"${view === v ? ' class="is-on" aria-current="page"' : ''}>${name}</a>`;
    const head = `<div class="gallery__head">
        <h1 class="display">Community<br>Gallery</h1>
        <nav class="seg seg--inline" aria-label="Gallery view">${VIEWS.map(tab).join('')}<i></i></nav>
      </div>`;
    if (view === 'groups') {
      return `${A.bar()}<section class="gallery" data-view="groups">${head}
        <p class="gallery__lede">One group for all of CHI and one for each of the twelve domains. Open a group to join it in Slack or Discord.</p>
        <div class="ggrid ggrid--groups">${GALLERY.groups.map(groupCard).join('')}</div>
        ${A.footer()}
      </section>`;
    }
    const n = {};
    everyone().forEach(p => { n[p.ints[0]] = (n[p.ints[0]] || 0) + 1; });
    return `${A.bar()}<section class="gallery" data-view="people">${head}
      <div class="gbar">
        <p class="lbl gbar__n" id="g-count" aria-live="polite">${countHTML(zoom >= GONE)}</p>
        <div class="gzoom" id="g-zoom">
          <button class="gzoom__b" data-act="g-size" data-d="-1" aria-label="Fold the works back toward strips">${MINUS}</button>
          <input class="gzoom__r" id="g-range" type="range" min="0" max="1000" step="1" value="${Math.round(zoom * 1000)}" aria-label="From everyone as strips to the works">
          <button class="gzoom__b" data-act="g-size" data-d="1" aria-label="Open the strips toward works">${A.G.plus}</button>
        </div>
      </div>
      <div class="gfold" id="g-fold"><div class="gfold__in">
        <p class="gallery__lede">Meet your people and their works at CHI 2027. A wider strip is someone showing work.</p>
        <div class="fchips" id="g-legend" role="toolbar" aria-label="Pick out one domain">
          ${CATS.map(c => `<button class="fchip${specCat === c.id ? ' is-on' : ''}" data-act="g-cat" data-cat="${c.id}" style="--c:${c.color}" aria-pressed="${specCat === c.id}">${A.icon(c.id)}${c.name}<em>${n[c.id] || 0}</em></button>`).join('')}
        </div>
      </div></div>
      <div class="spec rise" id="spec" tabindex="0" role="group">
        <div class="spec__rows" id="g-rows"></div>
        <div class="spec__tiles" id="g-tiles"></div>
        <span class="spec__pin" id="spec-pin" hidden></span><a class="spec__tip" id="spec-tip" tabindex="-1" hidden></a>
      </div>
      ${A.footer()}
    </section>`;
  }

  /* ---------- a person ---------- */
  function atRow(a) {
    const e = EVENT[a.event];
    if (!e) return '';
    return `<button class="gat" data-act="event" data-id="${e.id}" style="--c:${CAT[e.cat].color}">
      <span class="lbl"><b>${esc(a.part)}</b> · ${DAYS[e.day].dow} ${e.start}–${e.end} · ${esc(ROOM[e.room].name)}</span>
      <strong>${esc(a.title || e.title)}</strong>
      ${a.title ? `<span class="gat__in">In “${esc(e.title)}”</span>` : ''}
      <span class="gat__go">${A.G.arrow}</span>
    </button>`;
  }
  // A sample person's links only say what they would open. Your own are real links, when you have added them.
  function linksHTML(p) {
    if (!p.me) return p.links.map(k => `<button class="btn btn--ghost btn--sm" data-act="g-profile" data-kind="${k}" data-name="${esc(p.name.split(' ')[0])}">${SITE[k]} ${OUT}</button>`).join('');
    const mine = Object.keys(SITE).map(k => [k, A.linkOf(k, p.links[k])]).filter(x => x[1]);
    return mine.length
      ? mine.map(([k, url]) => `<a class="btn btn--ghost btn--sm" href="${esc(url)}" target="_blank" rel="noopener noreferrer">${SITE[k]} ${OUT}</a>`).join('')
      : '<p class="hint">No links yet. Add your LinkedIn, and Instagram if you like, so people can find you after CHI.</p>';
  }
  // their work: the main one at its own proportions (it is the picture the gallery shows), then any others.
  // A work has no title: there is nowhere to give one in Edit Profile, so the sample people's works show none either.
  function workHTML(p) {
    if (p.me) {
      if (!p.works.length) return '';
      return `<h2 class="lbl gpage__h">${p.works.length > 1 ? 'Work samples' : 'Work'}</h2>
        <div class="gwork"><img class="gwork__main" src="${p.works[0]}" alt="${esc(A.altOf(p.works[0]) || 'Your main work')}">
          ${p.works.length > 1 ? `<div class="gwork__more">${p.works.slice(1).map((src, i) => `<img src="${src}" alt="${esc(A.altOf(src) || 'Work sample ' + (i + 2))}">`).join('')}</div>` : ''}</div>`;
    }
    if (!p.work) return '';
    return `<h2 class="lbl gpage__h">Work</h2>
      <div class="gwork"><span class="gwork__pic" role="img" aria-label="${esc('Work by ' + p.name)}" style="--ar:${Works.ratio(p)}">${Works.art(p)}</span></div>`;
  }
  function bodyHTML(p) {
    const key = 'p:' + p.id, first = p.name.split(' ')[0];
    return `<p class="lbl">${esc([roleTag(p)].concat(parts(p)).join(' · '))}${p.me ? ' · You' : ''}</p>
      <h1>${esc(p.name)}</h1>
      ${p.org ? `<p class="gpage__org">${esc(p.org)}</p>` : ''}
      ${p.note ? `<p class="tag gpage__note">${esc(p.note)}</p>` : ''}
      <p class="gpage__bio">${esc(bioOf(key))}</p>
      <ul class="gints" aria-label="Interests">${p.ints.map(id => `<li><a href="#/gallery/group/${id}" style="--c:${CAT[id].color}">${A.icon(id)}${CAT[id].name}</a></li>`).join('')}</ul>
      ${workHTML(p)}
      ${p.at.length ? `<h2 class="lbl gpage__h">At CHI 2027</h2><div class="gats">${p.at.map(atRow).join('')}</div>` : ''}
      <h2 class="lbl gpage__h">${p.me ? 'Your links' : 'Find ' + esc(first) + ' on'}</h2>
      <div class="glinks">${linksHTML(p)}</div>
      ${p.me ? `<button class="btn btn--primary gpage__edit" data-act="cb-edit">${A.G.edit} Edit Profile</button>` : ''}`;
  }
  function personPage(p) {
    const key = 'p:' + p.id, first = p.name.split(' ')[0];
    const prev = A.prevRoute ? A.prevRoute() : '';
    const back = prev && !/^gallery\/person\//.test(prev) ? prev : p.from || 'gallery';
    return `${A.bar({ back })}<section class="gpage" style="--c:${CAT[p.ints[0]].color}"><div class="gpage__cols">
      <div class="gpage__badge"><div class="gbadge"><div class="cb"${p.me ? ' id="cb"' : ''} data-badge="${key}" role="img" aria-label="${p.me ? 'Your' : esc(first) + '’s'} creative badge"></div></div></div>
      <div class="gpage__body" id="g-body">${bodyHTML(p)}</div>
      </div>
      ${A.footer()}
    </section>`;
  }

  /* ---------- a group ---------- */
  function groupPage(g) {
    const url = /^https:\/\//.test(g.url) ? g.url : '', label = `Open in ${g.platform} ${OUT}`;
    return `${A.bar({ back: 'gallery/groups' })}<section class="gpage" style="--c:${whole(g) ? '#fff' : CAT[g.cats[0]].color}"><div class="gpage__cols">
      <div class="gpage__badge"><div class="gbadge"><div class="cb" data-badge="g:${g.id}" role="img" aria-label="The group’s creative badge"></div></div></div>
      <div class="gpage__body">
        <p class="lbl">Group · ${whole(g) ? 'All of CHI' : 'Domain'} · ${g.platform}</p>
        <h1>${esc(g.name)}</h1>
        <p class="gpage__bio">${esc(g.bio)}</p>
        <h2 class="lbl gpage__h">Join the conversation</h2>
        <div class="glinks">${url
          ? `<a class="btn btn--primary" href="${esc(url)}" target="_blank" rel="noopener noreferrer">${label}</a>`
          : `<button class="btn btn--primary" data-act="g-join" data-id="${g.id}">${label}</button>`}</div>
        <p class="hint">The group lives in ${g.platform}. It opens in a new tab.</p>
      </div>
      </div>
      ${A.footer()}
    </section>`;
  }

  /* ---------- screen ---------- */
  const Gallery = {
    html(arg) {
      arg = arg || [];
      if (arg[0] === 'person') { const p = personById(arg[1]); if (p) return personPage(p); }
      if (arg[0] === 'group') { const g = groupById(arg[1]); if (g) return groupPage(g); }
      return listPage(arg[0] === 'groups' ? 'groups' : 'people');
    },
    mount(arg) {
      arg = arg || [];
      const off = [];
      drawAll();
      Creative.ready.then(() => drawAll());
      // badges are laid out in pixels for the size they have, so they are set again whenever that changes
      let raf = 0;
      const ro = new ResizeObserver(() => { cancelAnimationFrame(raf); raf = requestAnimationFrame(() => drawAll()); });
      $$('.ggrid, .gbadge').forEach(el => ro.observe(el));
      off.push(() => { ro.disconnect(); cancelAnimationFrame(raf); });

      if ($('#spec')) off.push(mountPeople());
      // back from a page that was opened from a list: the list is where it was left
      const list = $('.gallery'), app = $('.app');
      if (list && app) {
        const view = list.dataset.view;
        if (/^gallery\/(person|group)\//.test(A.prevRoute ? A.prevRoute() : '')) app.scrollTop = kept[view] || 0;
        off.push(() => { kept[view] = app.scrollTop; });
      }
      // Off to a page outside the gallery: the next visit starts afresh, on the works, with nobody picked out.
      // (Its own tabs and the pages of people and groups keep everything as it was, for the way back.)
      off.push(() => {
        if (/^#\/gallery(\/|$)/.test(location.hash)) return;
        zoom = 1; specCat = null; specSel = null; kept.people = kept.groups = 0;
      });

      // whatever shows the person using the app keeps up while they edit their profile in the sheet over it
      const onProfile = () => {
        const mine = me();
        if (!mine) return;
        const body = $('#g-body');
        if (body && $('#cb')) body.innerHTML = bodyHTML(mine);
        if (live) live.rebuild();
      };
      document.addEventListener('chi:profile', onProfile);
      off.push(() => document.removeEventListener('chi:profile', onProfile));
      return () => off.forEach(f => f());
    },
  };

  Object.assign(A.actions, {
    // the − and + at the ends of the slider: to the stop before, or the next one
    'g-size'(el) { if (live) live.nudge(+el.dataset.d); },
    // the colour key: one domain at a time, and again to let everyone back
    'g-cat'(el) {
      specCat = specCat === el.dataset.cat ? null : el.dataset.cat;
      $$('#g-legend .fchip').forEach(b => { const on = b.dataset.cat === specCat; b.classList.toggle('is-on', on); b.setAttribute('aria-pressed', on); });
      if (live) live.cat();
    },
    // the people in the gallery are samples, with no real profiles behind them
    'g-profile'(el) { A.toast(`Sample person: this would open ${el.dataset.name}’s ${SITE[el.dataset.kind]}`); },
    // a group's invitation link goes in data.js (GALLERY.groups, url); until then there is nowhere to send people
    'g-join'(el) { const g = groupById(el.dataset.id); if (g) A.toast(`This would open the group in ${g.platform}. Its link is not set up yet.`); },
  });

  A.screens.gallery = Gallery;
})();
