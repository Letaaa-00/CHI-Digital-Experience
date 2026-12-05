/* CHI 2027 — mobile web prototype. Hash-routed, no build step. */
(function () {
  const ICONS = window.CHI_ICONS;
  const { CATS, CAT, PILLARS, DAYS, TYPES, PROGRAMS, FLOORS, ROOM, EVENTS, EVENT, PRESENTERS, ROLES, TOPICS, INFO } = window.CHI;
  const FX = window.FX, Creative = window.Creative;

  const app = document.getElementById('app');
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => Array.from(el.querySelectorAll(s));
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  /* ---------- state ---------- */
  const KEY = 'chi27-proto-v1';
  const blank = () => ({ mode: null, user: null, schedule: [], checks: {}, seen: {} }); // seen: first-visit guides already shown
  let S = (() => { try { return Object.assign(blank(), JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (e) { return blank(); } })();
  if (!S.seen || typeof S.seen !== 'object') S.seen = {};
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); return true; } catch (e) { return false; /* private mode or storage full — keep in memory */ } };

  const newSetup = () => ({ step: 0, name: '', email: '', org: '', role: null, mix: [1 / 3, 1 / 3, 1 / 3], topics: [] });
  const UI = { evDay: 0, evCats: [], evType: null, dashDay: 0, flipped: false, setup: newSetup() };

  /* ---------- small pieces ---------- */
  const G = {
    arrow: '<svg class="g" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12h15M13 6l6 6-6 6" fill="none" stroke="currentColor" stroke-width="2"/></svg>',
    back: '<svg class="g" viewBox="0 0 24 24" aria-hidden="true"><path d="M20 12H5M11 6l-6 6 6 6" fill="none" stroke="currentColor" stroke-width="2"/></svg>',
    plus: '<svg class="g g-plus" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14" fill="none" stroke="currentColor" stroke-width="2.4"/></svg>',
    check: '<svg class="g g-check" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5" fill="none" stroke="currentColor" stroke-width="2.6"/></svg>',
    chev: '<svg class="g" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    qr: '<svg class="g" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4z" fill="none" stroke="currentColor" stroke-width="2"/><path d="M14 14h2v2h-2zM18 14h2v2h-2zM16 16h2v2h-2zM14 18h2v2h-2zM18 18h2v2h-2z" fill="currentColor"/></svg>',
    close: '<svg class="g" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" fill="none" stroke="currentColor" stroke-width="2"/></svg>',
    pin: '<svg class="g" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21s7-6.2 7-11.5A7 7 0 0 0 5 9.5C5 14.800 12 21 12 21z" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="12" cy="9.500" r="2.200" fill="currentColor"/></svg>',
    edit: '<svg class="g" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20h4L19.500 8.500l-4-4L4 16v4zM13 7l4 4" fill="none" stroke="currentColor" stroke-width="2"/></svg>',
    share: '<svg class="g" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 14V4.500M9 6.500l3-3 3 3M8 11H5v9h14v-9h-3" fill="none" stroke="currentColor" stroke-width="2"/></svg>',
    lock: '<svg class="g" viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="11" width="14" height="9" fill="currentColor"/><path d="M8 11V8a4 4 0 0 1 8 0v3" fill="none" stroke="currentColor" stroke-width="2"/></svg>',
  };

  // ico--sym marks the icons that look the same mirrored both ways (data.js); only those turn when an icon animates
  function icon(id, cls) {
    const i = ICONS[id];
    return `<svg class="ico${CAT[id] && CAT[id].sym ? ' ico--sym' : ''} ${cls || ''}" viewBox="${i.vb}" fill="currentColor"${i.even ? ' fill-rule="evenodd"' : ''} aria-hidden="true">${i.body}</svg>`;
  }
  function onColor(hex) {
    const c = [1, 3, 5].map(k => parseInt(hex.slice(k, k + 2), 16) / 255).map(v => (v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4)));
    return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2] > 0.2 ? '#000' : '#fff';
  }
  const dayLabel = d => `${DAYS[d].dow} May ${DAYS[d].d}`;
  const mins = t => +t.slice(0, 2) * 60 + +t.slice(3);
  const floorOf = roomId => FLOORS[ROOM[roomId].floorIndex];
  const whereLabel = roomId => `${ROOM[roomId].name} · ${floorOf(roomId).name}`;

  // legend: true lists the three shares under the bar; 'tip' keeps them out of sight until the bar is
  // hovered, held or focused, when the share under the pointer shows in a small black box
  function mixBar(mix, legend, noPct) {
    const s = mix[0] + mix[1] + mix[2] || 1;
    const p = mix.map(v => Math.round(v / s * 100));
    const tip = legend === 'tip', said = PILLARS.map((pl, i) => `${pl.name} ${p[i]}%`).join(', ');
    return `<div class="mix${tip ? ' mix--tip' : ''}"><div class="mix__bar"${tip ? ` tabindex="0" role="img" aria-label="Your mix: ${said}"` : ''}>${['g', 'r', 'b'].map((k, i) => (mix[i] / s < 0.004 ? '' : `<span style="flex:${mix[i] / s};background:var(--${k})" data-n="${PILLARS[i].name}" data-p="${p[i]}"></span>`)).join('')}</div>${
      legend === true ? `<ul class="mix__legend">${PILLARS.map((pl, i) => `<li><i style="background:${pl.color}"></i>${pl.name}${noPct ? '' : `<b>${p[i]}%</b>`}</li>`).join('')}</ul>` : ''}${
      tip ? '<div class="mix__tip" hidden></div>' : ''}</div>`;
  }
  // While the dot is dragged the bar under the triangle is updated in place: rebuilding it on every move
  // made it blink for a frame.
  function paintMix(host, mix) {
    const bar = host.querySelector('.mix__bar'), s = mix[0] + mix[1] + mix[2] || 1;
    if (!bar || !bar.dataset.live) { host.innerHTML = mixBar([1, 1, 1]); const b = host.querySelector('.mix__bar'); b.dataset.live = 1; }
    host.querySelectorAll('.mix__bar span').forEach((sp, i) => {
      const v = mix[i] / s;
      sp.style.flex = String(v); sp.style.minWidth = v < 0.004 ? '0' : ''; sp.dataset.p = Math.round(v * 100);
    });
  }
  // the black box: over one colour for a pointer (x = where it is), or all three for keyboard focus
  const MixTip = {
    host: null, held: false,
    show(mixEl, x) {
      const bar = $('.mix__bar', mixEl), tip = $('.mix__tip', mixEl), segs = bar ? $$('span', bar) : [];
      if (!tip || !segs.length) return;
      const box = mixEl.getBoundingClientRect();
      let list = segs, cx = box.left + box.width / 2;
      if (x != null) {
        const seg = segs.find(sg => x <= sg.getBoundingClientRect().right + 1) || segs[segs.length - 1], r = seg.getBoundingClientRect();
        list = [seg]; cx = r.left + r.width / 2;
      }
      const key = list.map(sg => sg.dataset.n).join();
      if (MixTip.host === mixEl && tip.dataset.key === key && !tip.hidden) return;
      tip.dataset.key = key;
      tip.innerHTML = list.map(sg => `<span><i style="background:${sg.style.background}"></i>${sg.dataset.n}<b>${sg.dataset.p}%</b></span>`).join('');
      tip.hidden = false; MixTip.host = mixEl;
      const w = tip.offsetWidth, left = Math.max(0, Math.min(box.width - w, cx - box.left - w / 2));
      tip.style.left = left + 'px';
      tip.style.setProperty('--ax', Math.max(10, Math.min(w - 10, cx - box.left - left)) + 'px');
    },
    hide() { if (MixTip.host) { const t = $('.mix__tip', MixTip.host); if (t) t.hidden = true; } MixTip.host = null; MixTip.held = false; },
  };
  document.addEventListener('pointerdown', e => {
    const m = e.target.closest && e.target.closest('.mix--tip');
    if (m) { MixTip.held = e.pointerType !== 'mouse'; MixTip.show(m, e.clientX); } else MixTip.hide();
  });
  document.addEventListener('pointermove', e => {
    const m = e.target.closest && e.target.closest('.mix--tip');
    if (m && (e.pointerType === 'mouse' || MixTip.held)) MixTip.show(m, e.clientX);
    else if (MixTip.host && e.pointerType === 'mouse' && !MixTip.host.matches(':focus-within')) MixTip.hide();
  });
  ['pointerup', 'pointercancel'].forEach(t => document.addEventListener(t, e => { if (e.pointerType !== 'mouse') MixTip.hide(); }));
  document.addEventListener('focusin', e => { const b = e.target.closest && e.target.closest('.mix--tip .mix__bar'); if (b && b.matches(':focus-visible')) MixTip.show(b.parentNode, null); });
  document.addEventListener('focusout', e => { if (e.target.closest && e.target.closest('.mix--tip')) MixTip.hide(); });

  const logo = href => `<a class="logo" href="${href}" aria-label="CHI 2027"><b>CHI</b><span>27</span><i><s></s><s></s><s></s></i></a>`;
  function bar(opts) {
    opts = opts || {};
    const cur = current(), n = S.schedule.length;
    // desktop shows the menu inline; phones and tablets get the hamburger
    const nav = `<nav class="bar__nav" aria-label="Main">${NAV.map(([r, name]) => `<a href="#/${r}"${cur === r ? ' class="is-cur" aria-current="page"' : ''}>${name}${r === 'dashboard' ? `<em data-sched-count${n ? '' : ' hidden'}>${n}</em>` : ''}</a>`).join('')}${S.user ? `<button class="bar__out" data-act="logout">Log out</button>` : `<button class="btn btn--primary btn--sm" data-go="join">Join</button>`}</nav>`;
    return `<header class="bar ${opts.cls || ''}">
      ${opts.back != null ? `<button class="iconbtn" data-act="back" data-to="${opts.back}" aria-label="Back">${G.back}</button>` : opts.noLogo ? '<span></span>' : logo(opts.onboarding ? '#/' : '#/home')}
      ${opts.right != null ? opts.right : nav + `<button class="burger" data-act="menu" aria-label="Open menu" aria-haspopup="dialog"><i></i><i></i></button>`}
    </header>`;
  }
  const wide = window.matchMedia('(min-width: 760px)');
  const split = window.matchMedia('(min-width: 900px)');
  const canHover = window.matchMedia('(hover: hover)');
  const TWIST_EVERY = 6000; // ms between the badge's small twists
  const secHead = (title, extra) => `<div class="sec-h"><h2>${title}</h2>${extra || ''}</div>`;

  /* ---------- schedule ---------- */
  const myPresentations = () => (S.user && S.user.presenter && PRESENTERS[S.user.email] ? PRESENTERS[S.user.email].presentations : []);
  const presentingAt = id => myPresentations().find(p => p.event === id);
  const inSched = id => S.schedule.includes(id);
  const sortEv = (a, b) => a.day - b.day || mins(a.start) - mins(b.start);

  function addBtn(id) {
    if (presentingAt(id)) return `<span class="add add--locked" title="You’re presenting here">${G.lock}</span>`;
    const on = inSched(id);
    return `<button class="add ${on ? 'is-on' : ''}" data-act="toggle" data-id="${id}" aria-pressed="${on}" aria-label="${on ? 'Remove from' : 'Add to'} my schedule">${G.plus}${G.check}</button>`;
  }
  function toggleSched(id) {
    const had = S.user ? interestsOf(S.user).map(x => x.id) : [];
    const on = !inSched(id);
    S.schedule = on ? S.schedule.concat(id) : S.schedule.filter(x => x !== id);
    save();
    $$(`.add[data-id="${id}"]`).forEach(b => {
      b.classList.toggle('is-on', on);
      b.setAttribute('aria-pressed', on);
      b.setAttribute('aria-label', (on ? 'Remove from' : 'Add to') + ' my schedule');
      if (on) { b.classList.remove('pop'); void b.offsetWidth; b.classList.add('pop'); }
    });
    const e = EVENT[id];
    const has = S.user ? interestsOf(S.user).map(x => x.id) : [];
    const gained = has.find(x => !had.includes(x));
    const link = current() === 'dashboard' ? null : { label: 'View', go: 'dashboard' };
    if (on) {
      const clash = S.schedule.map(x => EVENT[x]).find(o => o.id !== id && o.day === e.day && mins(o.start) < mins(e.end) && mins(e.start) < mins(o.end));
      toast(gained ? `${CAT[gained].name} joins your badge — ${ALSO_EVENTS} events saved` : clash ? `Added — overlaps with “${clash.title}”` : `Added to ${dayLabel(e.day)}`, link);
      UI.dashDay = e.day;
    } else toast('Removed from your schedule');
    if (current() === 'dashboard') {
      Dashboard.paintSchedule();
      if (has.join() !== had.join()) Dashboard.paintProfile();
    }
    updateBurger();
  }

  function evCard(e, opts) {
    opts = opts || {};
    const c = CAT[e.cat];
    const mine = presentingAt(e.id);
    return `<article class="ev" style="--c:${c.color}" data-act="event" data-id="${e.id}" tabindex="0" role="button" aria-label="${esc(e.title)}">
      <div class="ev__ico">${icon(e.cat)}</div>
      <div class="ev__body">
        <p class="lbl ev__meta"><span>${opts.day ? DAYS[e.day].dow + ' ' : ''}${e.start}–${e.end}</span><span>${TYPES[e.type]}</span></p>
        <h3>${esc(e.title)}</h3>
        <p class="ev__where">${ROOM[e.room].name}</p>
        ${mine ? `<span class="tag tag--solid">You’re presenting</span>` : ''}${e.apply ? `<span class="tag">Apply to join</span>` : ''}
      </div>
      ${addBtn(e.id)}
    </article>`;
  }

  /* ---------- toast / sheet / menu ---------- */
  const toastEl = document.getElementById('toast');
  let toastT = 0;
  function toast(msg, action) {
    toastEl.innerHTML = `<span>${esc(msg)}</span>${action ? `<button data-go="${action.go}">${action.label}</button>` : ''}`;
    toastEl.classList.add('is-on');
    clearTimeout(toastT);
    toastT = setTimeout(() => toastEl.classList.remove('is-on'), 2600);
  }

  const sheetEl = document.getElementById('sheet');
  let sheetReturn = null;
  function openSheet(html) {
    sheetReturn = document.activeElement;
    sheetEl.innerHTML = `<div class="sheet__scrim" data-act="close-sheet" aria-hidden="true"></div><div class="sheet__panel" role="dialog" aria-modal="true"><div class="sheet__grip" aria-hidden="true"></div><button class="iconbtn sheet__x" data-act="close-sheet" aria-label="Close">${G.close}</button><div class="sheet__body">${html}</div></div>`;
    sheetEl.hidden = false;
    requestAnimationFrame(() => sheetEl.classList.add('is-on'));
    const x = $('.sheet__x', sheetEl); x && x.focus({ preventScroll: true });
    dragToClose($('.sheet__panel', sheetEl), $('.sheet__grip', sheetEl));
  }
  // phones: pull the sheet down by its grip to dismiss it; a short pull springs back
  function dragToClose(panel, grip) {
    if (!panel || !grip) return;
    const scrim = $('.sheet__scrim', sheetEl);
    let y0 = 0, t0 = 0, dy = 0, on = false;
    grip.addEventListener('pointerdown', e => {
      on = true; y0 = e.clientY; t0 = performance.now(); dy = 0;
      grip.setPointerCapture(e.pointerId);
      panel.style.transition = 'none'; scrim && (scrim.style.transition = 'none');
    });
    grip.addEventListener('pointermove', e => {
      if (!on) return;
      dy = Math.max(0, e.clientY - y0);
      panel.style.transform = `translateY(${dy}px)`;
      scrim && (scrim.style.opacity = String(Math.max(0, 1 - dy / panel.offsetHeight)));
    });
    const end = () => {
      if (!on) return; on = false;
      const fast = dy / Math.max(1, performance.now() - t0) > 0.5;
      panel.style.transition = ''; scrim && (scrim.style.transition = '');
      if (dy > Math.min(120, panel.offsetHeight * 0.25) || (fast && dy > 30)) {
        panel.style.transform = 'translateY(102%)'; scrim && (scrim.style.opacity = '0');
        closeSheet();
      } else { panel.style.transform = ''; scrim && (scrim.style.opacity = ''); }
    };
    grip.addEventListener('pointerup', end);
    grip.addEventListener('pointercancel', end);
  }
  function closeSheet(now) {
    if (sheetEl.hidden) return;
    sheetEl.classList.remove('is-on');
    const done = () => { sheetEl.hidden = true; sheetEl.innerHTML = ''; };
    now ? done() : setTimeout(done, 320);
    if (Tour.aside) { Tour.back(); return; } // the tour had stepped aside for the editor: it takes it from here
    if (sheetReturn && sheetReturn.focus && !now) sheetReturn.focus({ preventScroll: true });
  }

  // The event sheet. Saving it to your schedule is the round button beside the title; below, Presenters Info
  // (everyone presenting, chairing or hosting, in a list on a second screen of the same sheet, even when there is
  // only one) and the room on the map.
  const presentersOf = id => (window.APP.presentersOf ? window.APP.presentersOf(id) : []);
  function eventHTML(id) {
    const e = EVENT[id], c = CAT[e.cat], mine = presentingAt(id), who = presentersOf(id);
    const onMap = parts()[0] === 'map'; // already on the map: no need to send them there
    const presBtn = who.length ? `<button class="btn btn--ghost" data-act="ev-pres" data-id="${id}">Presenters Info</button>` : '';
    return `<div class="evd" style="--c:${c.color}">
      <div class="evd__top"><div class="evd__ico">${icon(e.cat)}</div><p class="lbl">${TYPES[e.type]}<br><span>${c.name}</span></p></div>
      <div class="evd__head">
        <div class="evd__main"><h2>${esc(e.title)}</h2>
          ${mine ? `<p class="tag tag--solid">You’re presenting · ${mine.slot}</p>` : ''}
          <p class="evd__blurb">${esc(e.blurb)}</p></div>
        ${addBtn(id).replace('class="add', 'class="add add--hi')}
      </div>
      <dl class="kv">
        <div><dt>When</dt><dd>${dayLabel(e.day)}<br>${e.start} – ${e.end}</dd></div>
        <div><dt>Where</dt><dd>${ROOM[e.room].name}<br>${floorOf(e.room).name}</dd></div>
        <div><dt>Who</dt><dd>${esc(e.people)}</dd></div>
        ${e.a11y && e.a11y.length ? `<div><dt>Accessibility</dt><dd><ul class="evd__a11y">${e.a11y.map(x => `<li>${G.check}${esc(x)}</li>`).join('')}</ul></dd></div>` : ''}
      </dl>
      <div class="evd__actions">
        ${presBtn}
        ${onMap ? '' : `<button class="btn btn--ghost" data-go="map/room/${e.room}">${G.pin} Find the room</button>`}
      </div>
    </div>`;
  }
  // the second screen: everyone presenting, chairing or hosting; each opens their Community Gallery page
  function presentersHTML(id) {
    const e = EVENT[id], c = CAT[e.cat];
    return `<div class="evp" style="--c:${c.color}">
      <button class="evp__back" data-act="ev-pres-back" data-id="${id}">${G.back}<span>Back to the event</span></button>
      <p class="lbl evp__k">${TYPES[e.type]} · ${esc(e.title)}</p>
      <h2>Presenters</h2>
      <ul class="evp__list">${presentersOf(id).map(p => {
        const part = (p.at.find(a => a.event === id) || {}).part || '';
        return `<li><button class="evp__row" data-go="gallery/person/${p.id}" style="--c:${CAT[p.ints[0]].color}">
          <span class="evp__ico">${icon(p.ints[0])}</span>
          <span class="evp__t"><b>${esc(p.name)}${p.me ? ' <em class="tag tag--solid">You</em>' : ''}</b><span>${esc([part, p.org].filter(Boolean).join(' · '))}</span></span>
          <span class="evp__go">${G.arrow}</span></button></li>`;
      }).join('')}</ul>
    </div>`;
  }
  // swap what the open sheet shows, sliding in from the side it comes from
  // Going on to a second screen keeps the drawer exactly as tall as the first; coming back lets it fit again.
  function sheetScreen(html, dir) {
    const body = $('.sheet__body', sheetEl), panel = $('.sheet__panel', sheetEl);
    if (!body) return;
    if (dir > 0) panel.style.height = panel.offsetHeight + 'px'; else panel.style.height = '';
    body.innerHTML = html;
    body.scrollTop = 0;
    body.classList.remove('from-left', 'from-right'); void body.offsetWidth;
    body.classList.add(dir < 0 ? 'from-left' : 'from-right');
    const first = $('button', body); first && first.focus({ preventScroll: true });
  }
  function eventSheet(id) { openSheet(eventHTML(id)); }

  const menuEl = document.getElementById('menu');
  const NAV = [['home', 'Home'], ['events', 'Events'], ['map', 'Map'], ['gallery', 'Community Gallery'], ['about', 'About'], ['dashboard', 'My Dashboard']];
  function openMenu() {
    const cur = current();
    const who = S.user ? `Signed in as <b>${esc(S.user.name)}</b>` : 'Browsing in <b>guest mode</b>';
    menuEl.innerHTML = `<div class="menu__top">${logo('#/home')}<button class="burger is-open" data-act="close-menu" aria-label="Close menu"><i></i><i></i></button></div>
      <nav class="menu__nav">${NAV.map(([r, n], i) => `<a href="#/${r}" class="${cur === r ? 'is-cur' : ''}" style="--i:${i}"><b>${n}</b>${r === 'dashboard' && S.schedule.length ? `<em>${S.schedule.length}</em>` : ''}</a>`).join('')}</nav>
      <div class="menu__foot" style="--i:6">
        <p>${who}</p>
        <div>${S.user ? `<button class="btn btn--ghost btn--sm" data-act="logout">Log out</button>` : `<button class="btn btn--primary btn--sm" data-go="join">Join Conference</button>`}
        <button class="btn btn--text btn--sm" data-act="reset">Reset prototype</button></div>
      </div>`;
    menuEl.hidden = false;
    requestAnimationFrame(() => menuEl.classList.add('is-on'));
  }
  function closeMenu(now) {
    if (menuEl.hidden) return;
    menuEl.classList.remove('is-on');
    const done = () => { menuEl.hidden = true; menuEl.innerHTML = ''; };
    now ? done() : setTimeout(done, 380);
  }
  function updateBurger() {
    $$('[data-sched-count]').forEach(el => { el.textContent = S.schedule.length; el.hidden = !S.schedule.length; });
  }

  /* ---------- interest scoring ---------- */
  // a domain's score = how close its mix sits to the person's mix + points from the topics they picked;
  // the two highest are the person's primary and secondary interest
  function rank(mix, topics) {
    const sc = {};
    CATS.forEach(c => {
      const m = c.mix.map(v => v / 100);
      sc[c.id] = 10 * (1 - Math.hypot(m[0] - mix[0], m[1] - mix[1], m[2] - mix[2]) / 1.2);
    });
    topics.forEach(n => { const t = TOPICS.find(x => x.name === n); if (t) { sc[t.a] += 6; sc[t.b] += 3; } });
    return CATS.map(c => c.id).sort((a, b) => sc[b] - sc[a]);
  }
  /* The badge's icons, in order (MAX_ICONS at most). u.primary and u.secondary are what the questions gave.
     - Not presenting: those two.
     - Presenting: the domain you present in comes first, then the closest domain from your answers;
       a second domain you present in, if it is not already there, is the third icon.
     - Either way, a further domain joins once ALSO_EVENTS events from it are in your schedule.
     Everything that shows a person's interests (badge, creative badge, icon page, suggestions) reads this list. */
  const ALSO_EVENTS = 2, MAX_ICONS = 6;
  function interestsOf(u) {
    const list = [];
    const add = (id, kind) => { if (id && CAT[id] && list.length < MAX_ICONS && !list.some(x => x.id === id)) list.push({ id, kind }); };
    const pres = [...new Set(myPresentations().map(p => EVENT[p.event].cat))];
    if (pres.length) {
      add(pres[0], 'Presenting');
      add([u.primary, u.secondary].find(id => id !== pres[0]), 'Interest');
      pres.slice(1).forEach(id => add(id, 'Presenting'));
    } else { add(u.primary, 'Interest'); add(u.secondary, 'Interest'); }
    CATS.forEach(c => { if (list.length < 2) add(c.id, 'Interest'); }); // never fewer than two, whatever was stored
    const n = {};
    S.schedule.forEach(id => { const e = EVENT[id]; if (e) n[e.cat] = (n[e.cat] || 0) + 1; });
    CATS.map(c => c.id).filter(id => n[id] >= ALSO_EVENTS).sort((a, b) => n[b] - n[a]).forEach(id => add(id, 'Saved'));
    return list;
  }
  // creative-badge settings, always in a known shape. bio is the person's own sentence; '' means "use the suggested one".
  // images are the work samples (the first is the person's main work, their cover in the Community Gallery);
  // personal are the interest images. Both kinds appear in the collage.
  function creativeOf(u) {
    const c = u.creative || {};
    let h = 0; for (const ch of u.name || '') h = (h * 31 + ch.charCodeAt(0)) >>> 0;
    const images = (Array.isArray(c.images) ? c.images : []).filter(Creative.okImage).slice(0, Creative.MAX_IMAGES);
    const personal = (Array.isArray(c.personal) ? c.personal : []).filter(Creative.okImage).slice(0, Creative.MAX_PERSONAL);
    // alts: the person's own description of each picture (its text alternative), by the picture's key;
    // descriptions of pictures that have been removed are dropped
    const alts = {}, had = c.alts && typeof c.alts === 'object' ? c.alts : {};
    images.concat(personal).forEach(src => { const k = imgKey(src); if (typeof had[k] === 'string' && had[k].trim()) alts[k] = had[k].slice(0, ALT_MAX); });
    // hidden: "Show Your Work to Public" is off, so the Community Gallery shows none of their work samples
    u.creative = { v: 2, bio: c.v === 2 && typeof c.bio === 'string' ? c.bio : '', seed: c.seed || 1 + (h % 900), images, personal, alts, hidden: c.hidden === true };
    return u.creative;
  }
  // A short, stable key for an uploaded picture (a data: URL), so its description follows it when pictures move.
  const ALT_MAX = 250;
  function imgKey(src) {
    let h = 2166136261;
    for (let i = 0; i < src.length; i += Math.max(1, src.length >> 12)) h = Math.imul(h ^ src.charCodeAt(i), 16777619) >>> 0;
    return 'i' + h.toString(36) + src.length.toString(36);
  }
  /** The description the person gave this picture, or '' if none. */
  const altOf = src => (S.user && src && creativeOf(S.user).alts[imgKey(src)]) || '';
  // The profile links a person may add for their Community Gallery page: LinkedIn, and Instagram if they like.
  // What they type (a full address, or just the name or @handle) is turned into a link to that site and
  // nowhere else; anything that does not look like one gives '' and is not shown.
  function linkOf(site, typed) {
    const v = String(typed || '').trim();
    if (site === 'linkedin') {
      const m = v.match(/^(?:https?:\/\/)?(?:[a-z]{2,3}\.)?linkedin\.com\/in\/([\w\-.%]{3,100})\/?$/i) || v.match(/^([\w\-.]{3,100})$/);
      return m ? `https://www.linkedin.com/in/${m[1]}` : '';
    }
    if (site === 'instagram') {
      const m = v.match(/^(?:https?:\/\/)?(?:www\.)?instagram\.com\/([\w.]{1,30})\/?$/i) || v.match(/^@?([\w.]{1,30})$/);
      return m ? `https://www.instagram.com/${m[1]}/` : '';
    }
    return '';
  }
  const linksOf = u => { u.links = Object.assign({ linkedin: '', instagram: '' }, u.links); return u.links; };
  // uploaded images are shrunk (to `side` pixels on their longer side) and kept in this browser only
  function shrink(file, side) {
    return new Promise((res, rej) => {
      const url = URL.createObjectURL(file), img = new Image();
      img.onload = () => {
        const k = Math.min(1, side / Math.max(img.width, img.height));
        const c = document.createElement('canvas');
        c.width = Math.max(1, Math.round(img.width * k)); c.height = Math.max(1, Math.round(img.height * k));
        const x = c.getContext('2d');
        x.fillStyle = '#1e1e1e'; x.fillRect(0, 0, c.width, c.height);
        x.drawImage(img, 0, 0, c.width, c.height);
        URL.revokeObjectURL(url);
        res(c.toDataURL('image/jpeg', 0.82));
      };
      img.onerror = () => { URL.revokeObjectURL(url); rej(new Error('unreadable')); };
      img.src = url;
    });
  }
  // kind: 'work' (a work sample) or 'personal' (an interest image). Work samples are kept larger: the first
  // one is shown on its own, in the gallery and on the person's page.
  async function addImages(files, kind) {
    const cr = creativeOf(S.user), work = kind !== 'personal';
    const list = work ? cr.images : cr.personal, max = work ? Creative.MAX_IMAGES : Creative.MAX_PERSONAL, had = cr.images.length;
    let bad = 0;
    for (const f of Array.from(files)) {
      if (list.length >= max) break;
      if (!/^image\//.test(f.type)) { bad++; continue; }
      try {
        list.push(await shrink(f, work ? 960 : 640));
        if (!save()) { list.pop(); toast('No room left on this device for that image'); break; }
      } catch (e) { bad++; }
    }
    if (bad) toast(bad === 1 ? 'One file wasn’t an image we could read' : `${bad} files weren’t images we could read`);
    UI.coverNew = !had && cr.images.length > 0; // the first work sample: the gallery preview makes its entrance
    Dashboard.paintEditor();
    profileChanged();
  }
  // whatever shows the person's profile somewhere else on the page (their gallery page, the Works grid) keeps up
  const profileChanged = () => document.dispatchEvent(new CustomEvent('chi:profile'));
  function recommend(limit) {
    const top = S.user ? interestsOf(S.user) : [];
    let pool = EVENTS.filter(e => !inSched(e.id) && !presentingAt(e.id));
    const w = e => (top[0] && e.cat === top[0].id ? 5 : top[1] && e.cat === top[1].id ? 2.5 : 0) + (e.type === 'keynote' ? 1.5 : 0);
    return pool.map(e => [w(e), e]).filter(x => x[0] > 0).sort((a, b) => b[0] - a[0] || sortEv(a[1], b[1])).slice(0, limit).map(x => x[1]);
  }

  /* ======================================================================
     Screens
     ====================================================================== */

  /* ---------- 1. Landing ---------- */
  const Landing = {
    html() {
      const u = S.user;
      return `<section class="landing">
        ${bar({ onboarding: true, noLogo: true, right: '<span class="lbl dim">ACM SIGCHI</span>', cls: 'bar--clear' })}
        <div class="landing__title">
          <p class="lbl">Conference on Human Factors<br>in Computing Systems</p>
          <h1>CHI<br>2027</h1>
        </div>
        <div class="landing__stage">
          <canvas class="pix" id="pix" aria-hidden="true"></canvas>
          <p class="lbl landing__now"><i id="pixdot"></i><span id="pixname">&nbsp;</span></p>
        </div>
        <div class="landing__foot">
          <dl class="facts">
            <div><dt class="lbl">When</dt><dd>${INFO.dates}</dd></div>
            <div><dt class="lbl">Where</dt><dd>${INFO.city}<small>${INFO.venue}</small></dd></div>
          </dl>
          ${u ? `<button class="btn btn--primary" data-go="dashboard">Continue as ${esc(u.name.split(' ')[0])} ${G.arrow}</button>
                 <button class="btn btn--text" data-go="home">Go to the conference home</button>`
              : `<button class="btn btn--primary" data-go="join">Join Conference ${G.arrow}</button>
                 <button class="btn btn--text" data-go="login">Already have an account? <u>Log in</u></button>`}
        </div>
      </section>`;
    },
    mount() {
      const ids = CATS.map(c => c.id).sort(() => Math.random() - 0.5);
      const f = FX.field($('#pix'), {
        ids, cy: () => 0.5, padBottom: () => (split.matches ? 0 : 44),
        onChange(id) {
          const n = $('#pixname'), d = $('#pixdot');
          if (!n) return;
          n.textContent = CAT[id].name; d.style.background = CAT[id].color;
          n.classList.remove('flip'); void n.offsetWidth; n.classList.add('flip');
        },
      });
      return () => f.destroy();
    },
  };

  /* ---------- 2. Join: attendee / visitor / guest ---------- */
  const Join = {
    html() {
      return `<section class="join stagger">
        ${bar({ back: '', right: '', cls: 'bar--clear' })}
        <h1 class="display">How are you<br>joining us?</h1>
        <button class="role" data-act="mode" data-mode="attendee" style="--c:var(--g)">
          <span class="lbl">Attendee</span>
          <b>I’m attending CHI.</b>
          <span class="role__line">Plan around sessions and meet people with shared interests.</span>
          <span class="role__go">${G.arrow}</span>
        </button>
        <button class="role" data-act="mode" data-mode="visitor" style="--c:var(--r)">
          <span class="lbl">Visitor</span>
          <b>I’m a visitor.</b>
          <span class="role__line">Explore talks, demos, meet-ups and receptions — all open to visitors.</span>
          <span class="role__go">${G.arrow}</span>
        </button>
        <div class="join__guest">
          <button class="btn btn--text" data-act="mode" data-mode="guest">Just looking around? <u>Continue as guest</u></button>
        </div>
      </section>`;
    },
  };

  /* ---------- 3. Setup: badge + interest questions ---------- */
  const STEPS = ['you', 'role', 'mix', 'topics'];
  const TRI = { A: [0.5, 0.16], B: [0.1, 0.84], C: [0.9, 0.84] }; // communities / methods / behaviors
  const Setup = {
    html() {
      if (!S.mode || S.mode === 'guest') S.mode = 'attendee';
      return `<section class="setup">
        ${bar({ back: '@setup', right: `<span class="lbl dim" id="stepno"></span>`, cls: 'bar--clear' })}
        <div class="prog" id="prog">${STEPS.map(() => '<i></i>').join('')}</div>
        <div class="setup__body" id="step"></div>
        <div class="setup__foot">
          <button class="btn btn--primary" id="next" data-act="next"></button>
        </div>
      </section>`;
    },
    mount() { Setup.paint(1); },
    stepHTML(step) {
      const su = UI.setup, visitor = S.mode === 'visitor';
      if (step === 'you') return `
        <h1 class="display">First,<br>your badge.</h1>
        <label class="field"><span class="lbl">Name</span><input id="f-name" data-in="name" autocomplete="name" autocapitalize="words" placeholder="What should we call you?" value="${esc(su.name)}"></label>
        <label class="field"><span class="lbl">Email${visitor ? ' — optional' : ''}</span><input id="f-email" data-in="email" type="email" inputmode="email" autocomplete="email" autocapitalize="off" spellcheck="false" placeholder="${visitor ? 'you@example.org' : 'The email you registered with'}" value="${esc(su.email)}"></label>
        <label class="field"><span class="lbl">University or organization — optional</span><input id="f-org" data-in="org" autocomplete="organization" autocapitalize="words" placeholder="Where you study or work" value="${esc(su.org)}"></label>
        <div id="match"></div>
        ${visitor ? '' : `<p class="hint">Presenting a paper, poster or demo? Use your registration email and your slots are added for you. <button class="link" data-act="demo-email">Try a sample presenter</button></p>`}`;
      if (step === 'role') return `
        <h1 class="display">What brings<br>you to CHI?</h1>
        <div class="opts" role="radiogroup">${ROLES.map((r, i) => `<button class="opt ${su.role === r.id ? 'is-on' : ''}" role="radio" aria-checked="${su.role === r.id}" data-act="role" data-id="${r.id}" style="--i:${i}"><i></i><b>${r.name}</b><span class="lbl">${r.tag}</span></button>`).join('')}</div>`;
      if (step === 'mix') return `
        <h1 class="display">Mix your CHI.</h1>
        <p class="lede">Drag the dot toward what you’re most curious about.</p>
        <div class="tri" id="tri">
          <div class="tri__fill"></div>
          <div class="tri__grain"></div>
          ${PILLARS.map((p, i) => `<button class="tri__v tri__v--${p.id}" data-act="tri-snap" data-k="${i}"><b>${p.name}</b><span class="lbl" id="tri-p${i}"></span></button>`).join('')}
          <div class="tri__puck" id="puck" role="slider" tabindex="0" aria-label="Interest mix" aria-describedby="tri-help"></div>
        </div>
        <p class="sr-only" id="tri-help">Arrow keys move the dot: up toward ${PILLARS[0].name}, left toward ${PILLARS[1].name}, right toward ${PILLARS[2].name}. Or choose a corner.</p>
        <div id="trimix"></div>`;
      return `
        <h1 class="display">What makes you<br>stop scrolling?</h1>
        <p class="lede">Pick up to five. <span class="lbl" id="topicn"></span></p>
        <div class="chips">${TOPICS.map((t, i) => `<button class="chip ${su.topics.includes(t.name) ? 'is-on' : ''}" data-act="topic" data-name="${esc(t.name)}" aria-pressed="${su.topics.includes(t.name)}" style="--i:${i}">${t.name}</button>`).join('')}</div>`;
    },
    paint(dir) {
      const su = UI.setup, step = STEPS[su.step];
      const body = $('#step');
      body.className = 'setup__body stagger ' + (dir < 0 ? 'from-left' : 'from-right');
      body.innerHTML = Setup.stepHTML(step);
      $$('#prog i').forEach((el, i) => el.classList.toggle('is-on', i <= su.step));
      $('#stepno').textContent = `${su.step + 1} / ${STEPS.length}`;
      $('#next').innerHTML = (su.step === STEPS.length - 1 ? 'Reveal my icon' : 'Continue') + ' ' + G.arrow;
      app.scrollTop = 0;
      if (step === 'you') Setup.paintMatch();
      if (step === 'mix') Setup.mountTri();
      if (step === 'topics') Setup.paintTopics();
      Setup.gate();
      // a new step is a new question: focus its heading so it is read out, and Tab starts there
      const h = body.querySelector('h1');
      titleFrom(h);
      if (h && dir) { h.setAttribute('tabindex', '-1'); h.focus({ preventScroll: true }); }
    },
    gate() {
      const su = UI.setup, step = STEPS[su.step];
      const ok = step === 'you' ? su.name.trim().length > 0 : step === 'role' ? !!su.role : true;
      $('#next').disabled = !ok;
    },
    paintMatch() {
      const el = $('#match'); if (!el) return;
      const p = S.mode === 'attendee' && PRESENTERS[UI.setup.email.trim().toLowerCase()];
      el.innerHTML = p ? `<p class="match"><span>${G.check}</span><span><b>Presenter record found.</b> ${p.presentations.length} presentation${p.presentations.length > 1 ? 's' : ''} (${p.presentations.map(x => x.kind.toLowerCase()).join(' + ')}) will be added to your schedule.</span></p>` : '';
    },
    paintTopics() {
      const n = UI.setup.topics.length;
      $('#topicn').textContent = `${n} / 5`;
      $$('.chips .chip').forEach(c => { c.disabled = n >= 5 && !c.classList.contains('is-on'); });
    },
    mountTri() {
      const el = $('#tri'), puck = $('#puck');
      const { A, B, C } = TRI;
      const place = () => {
        const [a, b, c] = UI.setup.mix;
        puck.style.left = (a * A[0] + b * B[0] + c * C[0]) * 100 + '%';
        puck.style.top = (a * A[1] + b * B[1] + c * C[1]) * 100 + '%';
        puck.style.background = FX.mixColor(UI.setup.mix);
        UI.setup.mix.forEach((v, i) => { $('#tri-p' + i).textContent = Math.round(v * 100) + '%'; });
        puck.setAttribute('aria-valuetext', PILLARS.map((p, i) => `${p.name} ${Math.round(UI.setup.mix[i] * 100)}%`).join(', '));
        paintMix($('#trimix'), UI.setup.mix);
      };
      const setFrom = (clientX, clientY) => {
        const r = el.getBoundingClientRect();
        const px = (clientX - r.left) / r.width, py = (clientY - r.top) / r.height;
        const d = (B[1] - C[1]) * (A[0] - C[0]) + (C[0] - B[0]) * (A[1] - C[1]);
        let a = ((B[1] - C[1]) * (px - C[0]) + (C[0] - B[0]) * (py - C[1])) / d;
        let b = ((C[1] - A[1]) * (px - C[0]) + (A[0] - C[0]) * (py - C[1])) / d;
        let c = 1 - a - b;
        a = Math.max(0, a); b = Math.max(0, b); c = Math.max(0, c);
        const s = a + b + c || 1;
        UI.setup.mix = [a / s, b / s, c / s];
        place();
      };
      let drag = false;
      el.addEventListener('pointerdown', e => {
        if (e.target.closest('.tri__v')) return;
        drag = true; el.setPointerCapture(e.pointerId); puck.classList.add('is-drag'); setFrom(e.clientX, e.clientY);
      });
      el.addEventListener('pointermove', e => { if (drag) setFrom(e.clientX, e.clientY); });
      const end = () => { drag = false; puck.classList.remove('is-drag'); };
      el.addEventListener('pointerup', end); el.addEventListener('pointercancel', end);
      puck.addEventListener('keydown', e => {
        const k = { ArrowUp: 0, ArrowLeft: 1, ArrowRight: 2 }[e.key];
        if (k == null) return;
        e.preventDefault(); Setup.nudge(k, 0.08); place();
      });
      Setup.placeTri = place;
      place();
    },
    nudge(k, amt) {
      const m = UI.setup.mix.slice();
      m[k] += amt;
      const s = m[0] + m[1] + m[2];
      UI.setup.mix = m.map(v => v / s);
    },
    finish() {
      const su = UI.setup;
      const ranked = rank(su.mix, su.topics);
      const email = su.email.trim().toLowerCase();
      const pres = S.mode === 'attendee' && PRESENTERS[email];
      const prev = S.user;
      S.user = { name: su.name.trim(), email, org: su.org.trim(), role: su.role, primary: ranked[0], secondary: ranked[1], mix: su.mix, topics: su.topics, presenter: !!pres, creative: prev ? prev.creative : undefined };
      if (pres) pres.presentations.forEach(p => { if (!inSched(p.event)) S.schedule.push(p.event); });
      save();
      UI.setup = newSetup();
      UI.revealPlay = true;    // fresh answers: the icon page plays its reveal once
      UI.revealOnboard = true; // and, as the end of the questions, leads on to the dashboard
      go('icon');
    },
  };

  /* ---------- 4. Icon reveal ----------
     Straight after the questions (first time or a retake) the icon assembles itself. Opened any other way,
     such as "Show my icon" on the dashboard, the page simply shows the result; tapping the icon replays it.
     The way on differs too. After the questions it is the end of the onboarding: Retake is a link at the top
     and the white button goes on to the dashboard. Opened from "Show my icon" it is a page to look at and close:
     a × at the top goes back to the dashboard, and Retake is the button at the bottom, a white line on black. */
  const Reveal = {
    html() {
      const u = S.user;
      if (!u) return `<section class="reveal"><p class="lede">No badge yet.</p><button class="btn btn--primary" data-go="join">Join Conference</button></section>`;
      const [a, b] = interestsOf(u), p = CAT[a.id], s = CAT[b.id], onboard = !!UI.revealOnboard;
      const right = onboard ? '<button class="btn btn--text btn--sm reveal__retake" data-act="retake"><u>Retake</u></button>'
        : `<button class="iconbtn reveal__x" data-go="dashboard" aria-label="Close">${G.close}</button>`;
      return `<section class="reveal${UI.revealPlay ? '' : ' is-done is-still'}" id="reveal" style="--c:${p.color};--c2:${s.color}">
        ${bar({ onboarding: true, right, cls: 'bar--clear' })}
        <button class="reveal__stage" data-act="replay" aria-label="Replay the reveal">
          <canvas id="rv" aria-hidden="true"></canvas>
          <span class="reveal__svg">${icon(a.id)}</span>
        </button>
        <div class="reveal__main">
          <p class="lbl">Primary interest</p>
          <h1>${p.name}</h1>
        </div>
        <div class="reveal__second">
          <span class="reveal__ico2">${icon(b.id)}</span>
          <div><p class="lbl">With a streak of</p><h2>${s.name}</h2></div>
        </div>
        <div class="reveal__mix">${mixBar(u.mix, true, true)}</div>
        <div class="reveal__foot">
          ${onboard ? `<button class="btn btn--primary" data-go="dashboard">Go to my dashboard ${G.arrow}</button>` : '<button class="btn btn--line" data-act="retake">Retake</button>'}
        </div>
      </section>`;
    },
    mount() {
      if (!S.user) return;
      let fx = null;
      const run = () => {
        const root = $('#reveal'); if (!root) return;
        root.classList.remove('is-done', 'is-still');
        fx && fx.destroy();
        fx = FX.reveal($('#rv'), {
          id: interestsOf(S.user)[0].id, mix: S.user.mix,
          onDone() { root.classList.add('is-done'); },
        });
      };
      Reveal.replay = run;
      const play = UI.revealPlay;
      UI.revealPlay = false;
      if (play) run();
      // leaving it for another page ends the onboarding: from then on this is the page "Show my icon" opens
      return () => { fx && fx.destroy(); if (current() !== 'icon') UI.revealOnboard = false; };
    },
  };

  /* ---------- 5. Log in ---------- */
  const Login = {
    html() {
      return `<section class="login stagger">
        ${bar({ back: '', right: '<span class="lbl dim">Log in</span>', cls: 'bar--clear' })}
        <h1 class="display">Welcome<br>back.</h1>
        <form id="loginform" novalidate>
          <label class="field"><span class="lbl">Email</span><input id="l-email" type="email" inputmode="email" autocomplete="username" autocapitalize="off" spellcheck="false" placeholder="you@example.org"></label>
          <label class="field"><span class="lbl">Password</span><input id="l-pass" type="password" autocomplete="current-password" placeholder="••••••••"></label>
          <p class="err" id="l-err" role="alert"></p>
          <p class="hint">Prototype: any password works. <button type="button" class="link" data-act="demo-login">Use a sample presenter account</button></p>
          <div class="login__foot">
            <button class="btn btn--primary" type="submit">Log in ${G.arrow}</button>
            <button class="btn btn--ghost" type="button" data-act="mode" data-mode="guest">Continue as guest</button>
          </div>
        </form>
      </section>`;
    },
    mount() {
      $('#loginform').addEventListener('submit', e => {
        e.preventDefault();
        const email = $('#l-email').value.trim().toLowerCase();
        if (!/^\S+@\S+\.\S+$/.test(email)) { $('#l-err').textContent = 'Enter the email you registered with.'; $('#l-email').focus(); return; }
        const pres = PRESENTERS[email];
        if (!(S.user && S.user.email === email)) {
          let h = 0; for (const ch of email) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
          const cats = pres ? pres.presentations.map(p => EVENT[p.event].cat) : [];
          const primary = cats[0] || CATS[h % 12].id;
          const secondary = cats.find(c => c !== primary) || CATS[(h + 5) % 12].id;
          const nm = pres ? pres.name : email.split('@')[0].split(/[._-]+/).map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' ');
          S.user = { name: nm, email, role: 'researcher', primary, secondary: secondary === primary ? 'design' : secondary, mix: CAT[primary].mix.map(v => v / 100), topics: [], presenter: !!pres };
        }
        S.mode = 'attendee';
        if (pres) pres.presentations.forEach(p => { if (!inSched(p.event)) S.schedule.push(p.event); });
        save();
        go('dashboard');
        toast(`Welcome back, ${S.user.name.split(' ')[0]}`);
      });
    },
  };

  /* ---------- ticket ----------
     A stand-in QR code: it has a real code's finder squares, timing lines and alignment block so it reads as one,
     but the rest is a pattern drawn from the email address, so it is the same every time for the same person
     and scans as nothing. */
  function fakeQR(seed) {
    const N = 25, m = Array.from({ length: N }, () => Array(N).fill(null));
    let h = 2166136261; for (const ch of seed) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
    const rnd = () => ((h = Math.imul(h ^ (h >>> 15), 2246822507) ^ Math.imul(h ^ (h >>> 13), 3266489909)) >>> 0) / 4294967296;
    const finder = (r0, c0) => {
      for (let r = -1; r <= 7; r++) for (let c = -1; c <= 7; c++) {
        const y = r0 + r, x = c0 + c; if (y < 0 || x < 0 || y >= N || x >= N) continue;
        const ring = Math.max(Math.abs(r - 3), Math.abs(c - 3));
        m[y][x] = r >= 0 && r <= 6 && c >= 0 && c <= 6 && ring !== 2;
      }
    };
    finder(0, 0); finder(0, N - 7); finder(N - 7, 0);
    for (let i = 8; i < N - 8; i++) { m[6][i] = i % 2 === 0; m[i][6] = i % 2 === 0; }
    for (let r = -2; r <= 2; r++) for (let c = -2; c <= 2; c++) m[18 + r][18 + c] = Math.max(Math.abs(r), Math.abs(c)) !== 1;
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) if (m[y][x] === null) m[y][x] = rnd() < 0.5;
    let path = '';
    m.forEach((row, y) => row.forEach((on, x) => { if (on) path += `M${x + 4} ${y + 4}h1v1h-1z`; }));
    return `<svg class="ticket__qr" viewBox="0 0 33 33" role="img" aria-label="Ticket code" shape-rendering="crispEdges"><rect width="33" height="33" fill="#fff"/><path d="${path}" fill="#000"/></svg>`;
  }
  function ticketSheet() {
    const u = S.user; if (!u) return;
    const kind = S.mode === 'visitor' ? 'Visitor' : u.presenter ? 'Presenter' : 'Attendee';
    const seed = (u.email || u.name || 'guest').toLowerCase();
    let n = 0; for (const ch of seed) n = (n * 31 + ch.charCodeAt(0)) >>> 0;
    const id = `CHI27-${kind[0]}-${n.toString(36).toUpperCase().padStart(6, '0').slice(-6)}`;
    openSheet(`<div class="ticket">
      <p class="lbl">CHI 2027 · ${kind}</p>
      <h2>${esc(u.name)}</h2>
      ${fakeQR(seed)}
      <p class="ticket__id lbl">${id}</p>
      <dl class="kv">
        <div><dt>When</dt><dd>${INFO.dates}</dd></div>
        <div><dt>Where</dt><dd>${INFO.venue}</dd></div>
      </dl>
      <p class="hint">Show this at registration and session doors.</p>
    </div>`);
  }

  /* ---------- 6. Dashboard (account page) ---------- */
  const Dashboard = {
    html() {
      const u = S.user;
      // Profile: beside the heading, the pencil opens Edit Profile and the share button opens Ready to share;
      // Preview Profile, under the badge, opens your own page in the Community Gallery
      return `${bar()}<section class="dash">
        <h1 class="sr-only">My Dashboard</h1>
        <div class="dash__side">
        ${secHead('Profile', u ? `<span class="dash__tools"><button class="iconbtn dash__tool" id="dash-edit" data-act="cb-edit" aria-label="Edit Profile">${G.edit}</button><button class="iconbtn dash__tool" id="dash-share" data-act="share-open" aria-label="Share">${G.share}</button></span>` : '')}
        ${u ? `<div id="dash-profile">${Dashboard.badge()}</div>` : `<div class="guestcard">
            <p class="lbl">Guest mode</p>
            <h3>You’re browsing without a badge.</h3>
            <p>Create one to get your icon, matched events and — if you’re presenting — your slots.</p>
            <button class="btn btn--primary" data-go="join">Join Conference ${G.arrow}</button>
          </div>`}
        </div>
        <div class="dash__main">
        ${u && S.mode !== 'visitor' ? secHead('My Presentations') + `<div id="dash-pres">${Dashboard.presHTML()}</div>` : ''}
        ${secHead('My Schedule', `<button class="link" data-go="events">Browse all</button>`)}
        <div id="dash-sched"></div>
        ${secHead('Events that might interest you')}
        <div id="dash-recs">${Dashboard.recsHTML()}</div>
        </div>
        <p class="dash__end lbl dim">${INFO.dates} · ${INFO.venue}</p>
      </section>`;
    },
    mount() {
      Dashboard.paintSchedule();
      Dashboard.mountProfile();
      const stopTour = S.user && !S.seen.dash ? Tour.queue() : null;
      // on the way out the badge turns back to its front, so that is the side shown on the next visit
      return () => { Dashboard.unmountProfile && Dashboard.unmountProfile(); stopTour && stopTour(); UI.flipped = false; };
    },
    // the line under the name on the badge: what you do, and where (or your email, when you gave no institution)
    subText() {
      const u = S.user, role = (ROLES.find(r => r.id === u.role) || {}).tag || 'Attendee';
      return role + (u.org ? ' · ' + u.org : u.email ? ' · ' + u.email : '');
    },
    // the name, institution or role was edited: the badge's front and both collages follow
    syncProfile() {
      const u = S.user, b = $('#badge');
      if (b) {
        const h = $('h3', b), sub = $('.badge__sub', b), face = $('#cb');
        if (h) h.textContent = u.name;
        if (sub) sub.textContent = Dashboard.subText();
        if (face) face.setAttribute('aria-label', Creative.bioText(u, interestsOf(u)));
      }
      Dashboard.drawCreative();
    },
    // the simple badge (front) and the creative badge (back); a click flips it
    badge() {
      const u = S.user, ints = interestsOf(u);
      creativeOf(u);
      const kind = S.mode === 'visitor' ? 'Visitor' : u.presenter ? 'Presenter' : 'Attendee';
      const flipped = !!UI.flipped;
      return `<div class="badge ${flipped ? 'is-flipped' : ''}" id="badge" tabindex="0" role="button" aria-pressed="${flipped}" aria-label="Your badge. Activate to flip between the simple side and the creative side.">
        <div class="badge__inner">
          <div class="badge__face badge__front"${flipped ? ' inert' : ''}>
            <div class="badge__row lbl"><span>CHI 2027</span><span>${kind}</span><span>May 10–14</span></div>
            <div class="badge__icons">${ints.map(x => `<span class="badge__ico" style="--c:${CAT[x.id].color}" title="${CAT[x.id].name}">${icon(x.id)}</span>`).join('')}</div>
            <h3>${esc(u.name)}</h3>
            <p class="badge__sub">${esc(Dashboard.subText())}</p>
          </div>
          <div class="badge__face badge__back"${flipped ? '' : ' inert'}>
            <div class="cb" id="cb" role="img" aria-label="${esc(Creative.bioText(u, ints))}"></div>
          </div>
        </div>
      </div>
      <div class="dash__mix">${mixBar(u.mix, 'tip')}</div>
      <div class="dash__preview"><button class="btn btn--ghost" data-go="gallery/person/me">Preview Profile</button></div>
      <div class="dash__ticket"><button class="btn btn--primary" data-act="ticket">${G.qr} Show my ticket</button></div>
      <div class="dash__actions"><button class="btn btn--text btn--sm" data-go="icon">Show my icon</button></div>`;
    },
    /* Edit Profile, in the sheet. From the top: who you are, your sentence, your links, the creative badge they
       make (with Shuffle under it), your pictures in two rows (work samples, then interest images) and, once
       there is a work sample, how the Community Gallery will show you. Done goes on to the share screen (share.js). */
    editorHTML() {
      const u = S.user, cr = creativeOf(u), ints = interestsOf(u), links = linksOf(u);
      const bad = k => (links[k] && !linkOf(k, links[k]) ? ' aria-invalid="true"' : '');
      const suggested = Creative.defaultBio(u, ints), text = cr.bio || suggested;
      const n = Creative.bioWords(text).length, main = cr.images[0];
      // one row of pictures: what is there, then a + while there is room
      const row = (kind, list, max, label, what) => `<div class="cbe__field"><span class="lbl"><span>${label}</span><em>${list.length} / ${max}</em></span>
          <div class="cbe__imgs">${list.map((src, i) => `<span class="cbe__thumb${kind === 'work' && !i ? ' is-main' : ''}" style="background-image:url(${src})">${
            kind !== 'work' ? '' : i ? `<button class="cbe__pick" data-act="cb-main" data-i="${i}" aria-label="Make ${what} ${i + 1} your main work"></button>` : '<em class="cbe__main">Main</em>'}<button class="cbe__rm" data-act="cb-rm" data-kind="${kind}" data-i="${i}" aria-label="Remove ${what} ${i + 1}">${G.close}</button></span>`).join('')}
            ${list.length >= max ? '' : `<button class="cbe__add" data-act="cb-add" data-kind="${kind}" aria-label="Add ${what}s">${G.plus}</button><input type="file" data-file="${kind}" accept="image/*" multiple hidden>`}</div>
          ${list.map((src, i) => `<label class="cbe__alt"><span class="lbl"><span>Describe ${what} ${i + 1}</span><em>For screen readers</em></span>
            <input class="cbe__in" type="text" data-alt="${imgKey(src)}" maxlength="${ALT_MAX}" autocomplete="off" placeholder="What’s in the picture?" value="${esc(altOf(src))}"></label>`).join('')}</div>`;
      return `<div class="cbe">
        <h2>Edit Profile</h2>
        <div class="cbe__field"><span class="lbl">Name</span>
          <input class="cbe__in" id="pf-name" type="text" autocomplete="name" autocapitalize="words" spellcheck="false" maxlength="60" aria-label="Name" value="${esc(u.name)}"></div>
        <div class="cbe__field"><span class="lbl"><span>University or organization</span><em>Optional</em></span>
          <input class="cbe__in" id="pf-org" type="text" autocomplete="organization" autocapitalize="words" maxlength="80" placeholder="Where you study or work" aria-label="University or organization" value="${esc(u.org || '')}"></div>
        <div class="cbe__field"><span class="lbl">Role</span>
          <div class="cbe__roles" role="radiogroup" aria-label="Role">${ROLES.map(r => `<button class="fchip${u.role === r.id ? ' is-on' : ''}" role="radio" aria-checked="${u.role === r.id}" data-act="cb-role" data-id="${r.id}">${r.tag}</button>`).join('')}</div></div>
        <hr class="cbe__hr">
        <label class="cbe__field"><span class="lbl">Bio <em id="cb-count" class="${n >= Creative.BIO_WORDS ? 'is-full' : ''}">${n} / ${Creative.BIO_WORDS} words</em></span>
          <textarea id="cb-bio" rows="3" maxlength="180" autocomplete="off" spellcheck="false" placeholder="${esc(suggested)}">${esc(text)}</textarea></label>
        <button class="link cbe__reset" data-act="cb-reset"${cr.bio ? '' : ' hidden'}>Use the suggested sentence</button>
        <hr class="cbe__hr">
        <div class="cbe__field"><span class="lbl"><span>Links · Shown on your profile</span><em>Optional</em></span>
          <input class="cbe__in" id="cb-in" data-link="linkedin" type="text" inputmode="url" autocomplete="off" autocapitalize="off" spellcheck="false" maxlength="140" placeholder="LinkedIn: linkedin.com/in/your-name" aria-label="LinkedIn profile" value="${esc(links.linkedin)}"${bad('linkedin')}>
          <input class="cbe__in" id="cb-ig" data-link="instagram" type="text" autocomplete="off" autocapitalize="off" spellcheck="false" maxlength="140" placeholder="Instagram: @yourhandle" aria-label="Instagram" value="${esc(links.instagram)}"${bad('instagram')}></div>
        <hr class="cbe__hr">
        <div class="cbe__field"><span class="lbl">Creative badge</span>
          <div class="cbe__preview"><div class="cb" id="cb-prev"></div></div>
          <button class="btn btn--ghost btn--sm cbe__shuffle" data-act="cb-shuffle">Shuffle</button></div>
        <hr class="cbe__hr">
        ${row('work', cr.images, Creative.MAX_IMAGES, `Work samples (${Creative.MAX_IMAGES} max)`, 'work sample')}
        ${row('personal', cr.personal, Creative.MAX_PERSONAL, `Interest images (${Creative.MAX_PERSONAL} max)`, 'interest image')}
        <hr class="cbe__hr">
        <button class="cbe__pub" data-act="cb-public" role="switch" aria-checked="${!cr.hidden}"><span>Show Your Work to Public</span><i class="switch" aria-hidden="true"></i></button>
        ${main && !cr.hidden ? `<div class="cbe__field cbe__cover${UI.coverNew ? ' is-new' : ''}" id="cbe-cover"><span class="lbl"><span>Your main work</span><em>Gallery preview</em></span>
          <div class="cbe__tile"><span class="wtile wtile--demo" style="--k:${window.Works.scaleOf(main)}"><span class="wtile__in"><img class="art" src="${main}" alt="${esc(altOf(main) || 'Your main work')}"></span><span class="wtile__name" id="cbe-cover-name">${esc(u.name)}</span></span></div>
          <p class="cbe__note">This is how you show in the Community Gallery.</p></div>` : ''}
        <div class="cbe__foot"><button class="btn btn--primary" data-act="cb-done">Done</button></div>
      </div>`;
    },
    openEditor() {
      if (!S.user) return;
      Dashboard.flip(true);
      openSheet(Dashboard.editorHTML());
      Dashboard.drawCreative();
    },
    paintEditor() {
      const el = $('.cbe');
      if (el) el.outerHTML = Dashboard.editorHTML();
      Dashboard.drawCreative();
      // the gallery preview has just appeared: bring it into view, so it is seen arriving
      if (UI.coverNew) { const c = $('#cbe-cover'); c && c.scrollIntoView({ block: 'nearest', behavior: FX.reduced ? 'auto' : 'smooth' }); }
      UI.coverNew = false;
    },
    paintProfile() {
      const el = $('#dash-profile'); if (!el || !S.user) return;
      el.innerHTML = Dashboard.badge();
      Dashboard.mountProfile();
    },
    // draws the collage on the badge and, when the editor is open, in its preview
    drawCreative() {
      if (!S.user) return;
      const ints = interestsOf(S.user);
      ['#cb', '#cb-prev'].forEach(sel => { const el = $(sel); if (el) Creative.render(el, S.user, ints); });
    },
    mountProfile() {
      if (Dashboard.unmountProfile) Dashboard.unmountProfile();
      Dashboard.unmountProfile = null;
      const b = $('#badge');
      if (!b) return;
      Dashboard.drawCreative();
      Creative.ready.then(Dashboard.drawCreative);
      let raf = 0;
      const ro = new ResizeObserver(() => { cancelAnimationFrame(raf); raf = requestAnimationFrame(Dashboard.drawCreative); });
      ro.observe(b);
      b.addEventListener('click', () => Dashboard.flip());
      b.addEventListener('keydown', e => { if ((e.key === 'Enter' || e.key === ' ') && e.target === b) { e.preventDefault(); Dashboard.flip(); } });
      // a small twist soon after the badge appears and again every few seconds, to show it has another side.
      // It waits while the badge is being handled, has just been flipped, or something is open over the page.
      b.addEventListener('animationend', e => { if (e.animationName.startsWith('peek')) b.classList.remove('peek'); });
      const first = setTimeout(() => Dashboard.twist(), 900), again = setInterval(() => Dashboard.twist(), TWIST_EVERY);
      Dashboard.unmountProfile = () => { ro.disconnect(); cancelAnimationFrame(raf); clearTimeout(first); clearInterval(again); };
    },
    twist(force) {
      const b = $('#badge');
      if (!b || FX.reduced || document.hidden) return;
      if (!force && (Tour.on || !sheetEl.hidden || !menuEl.hidden || performance.now() - (UI.flipAt || 0) < 1600
        || (canHover.matches && b.matches(':hover')) || b.matches(':focus-visible'))) return;
      b.classList.remove('peek'); void b.offsetWidth; b.classList.add('peek');
    },
    flip(to) {
      const b = $('#badge'); if (!b) return;
      const was = UI.flipped;
      UI.flipped = to == null ? !UI.flipped : !!to;
      if (was !== UI.flipped) UI.flipAt = performance.now();
      b.classList.remove('peek');
      b.classList.toggle('is-flipped', UI.flipped);
      b.setAttribute('aria-pressed', UI.flipped);
      const front = $('.badge__front', b), back = $('.badge__back', b);
      if (front) front.inert = UI.flipped;
      if (back) back.inert = !UI.flipped;
    },
    presHTML() {
      const list = myPresentations();
      if (!list.length) return `<div class="linkcard">
        <p><b>Nothing to present — yet.</b> If you have a paper, poster or demo, link the email you registered with and your slots, rooms and requirements appear here.</p>
        <form id="linkform" class="inline"><input id="link-email" type="email" inputmode="email" autocapitalize="off" spellcheck="false" placeholder="Registration email" aria-label="Registration email" value="${esc(S.user.email || '')}"><button class="btn btn--primary btn--sm" type="submit">Link</button></form>
        <p class="err" id="link-err" role="alert"></p>
        <button class="link" data-act="demo-link">Try a sample presenter</button>
      </div>`;
      return list.map(p => {
        const e = EVENT[p.event], c = CAT[e.cat];
        const done = p.needs.filter((_, i) => S.checks[p.id + ':' + i]).length;
        return `<article class="pres" style="--c:${c.color};--on:${onColor(c.color)}">
          <header><span class="tag tag--c">${p.kind}</span><span class="lbl">${dayLabel(e.day)}</span></header>
          <h3>${esc(p.title)}</h3>
          <dl class="kv">
            <div><dt>Time</dt><dd>${p.slot.split(' · ')[0]}</dd></div>
            <div><dt>Place</dt><dd>${ROOM[e.room].name}${p.slot.includes(' · ') ? '<br>' + p.slot.split(' · ')[1] : ''}<br><span class="dim">${floorOf(e.room).name}</span></dd></div>
            <div class="kv__wide"><dt>${p.kind === 'Paper' ? 'Session' : 'Part of'}</dt><dd>${esc(e.title)} · ${e.start}–${e.end}</dd></div>
          </dl>
          <details ${done < p.needs.length ? 'open' : ''}>
            <summary><span>What you need to do</span><span class="lbl" data-count="${p.id}">${done}/${p.needs.length}</span></summary>
            <ul class="checks">${p.needs.map((n, i) => `<li><label><input type="checkbox" data-check="${p.id}:${i}" ${S.checks[p.id + ':' + i] ? 'checked' : ''}><i>${G.check}</i><span>${esc(n)}</span></label></li>`).join('')}</ul>
          </details>
          <button class="btn btn--ghost btn--sm" data-go="map/room/${e.room}">${G.pin} Find the room</button>
        </article>`;
      }).join('');
    },
    paintSchedule() {
      const el = $('#dash-sched'); if (!el) return;
      const items = S.schedule.map(id => EVENT[id]).filter(Boolean).sort(sortEv);
      const counts = DAYS.map((_, d) => items.filter(e => e.day === d).length);
      const today = items.filter(e => e.day === UI.dashDay);
      if (wide.matches) {
        // tablet and desktop: the whole week side by side
        el.innerHTML = `<div class="week">${DAYS.map((d, i) => {
          const list = items.filter(e => e.day === i);
          return `<div class="week__col"><div class="week__h"><span class="lbl">${d.dow}</span><b>${d.d}</b>${list.length ? `<i>${list.length}</i>` : ''}</div>${list.length ? list.map(e => {
            const mine = presentingAt(e.id);
            const clash = list.find(o => o !== e && mins(o.start) < mins(e.end) && mins(e.start) < mins(o.end));
            return `<div class="wk ${mine ? 'is-mine' : ''}" style="--c:${CAT[e.cat].color}" data-act="event" data-id="${e.id}" tabindex="0" role="button">
              <p class="lbl">${e.start}–${e.end}</p>
              <h3>${esc(mine ? mine.title : e.title)}</h3>
              <p class="wk__where">${ROOM[e.room].name}</p>
              ${mine ? `<span class="tag tag--solid">Presenting · ${mine.kind}</span>` : `<button class="iconbtn wk__x" data-act="toggle" data-id="${e.id}" aria-label="Remove from my schedule">${G.close}</button>`}
              ${clash ? `<p class="tl__clash lbl">Overlaps</p>` : ''}
            </div>`;
          }).join('') : `<button class="week__empty" data-act="browse-day" data-day="${i}">${G.plus}<span>Browse ${d.dow}</span></button>`}</div>`;
        }).join('')}</div>`;
        return;
      }
      el.innerHTML = `<div class="days" role="tablist">${DAYS.map((d, i) => `<button class="day ${i === UI.dashDay ? 'is-on' : ''}" data-act="dash-day" data-day="${i}" role="tab" aria-selected="${i === UI.dashDay}"><span class="lbl">${d.dow}</span><b>${d.d}</b>${counts[i] ? '<i aria-hidden="true"></i>' : ''}</button>`).join('')}</div>
        ${today.length ? `<ol class="tl">${today.map((e, i) => {
          const mine = presentingAt(e.id);
          const clash = today.find(o => o !== e && mins(o.start) < mins(e.end) && mins(e.start) < mins(o.end));
          return `<li class="tl__item ${mine ? 'is-mine' : ''}" style="--c:${CAT[e.cat].color};--i:${i}">
            <div class="tl__time lbl"><b>${e.start}</b>${e.end}</div>
            <div class="tl__card" data-act="event" data-id="${e.id}" tabindex="0" role="button">
              <p class="lbl">${mine ? `<span class="tag tag--solid">Presenting · ${mine.kind}</span>` : TYPES[e.type]}</p>
              <h3>${esc(mine ? mine.title : e.title)}</h3>
              <p class="tl__where">${icon(e.cat)}${whereLabel(e.room)}${mine ? ' · ' + mine.slot.split(' · ')[0] : ''}</p>
              ${clash ? `<p class="tl__clash lbl">Overlaps with ${esc(clash.title)}</p>` : ''}
            </div>
            ${mine ? '' : `<button class="iconbtn tl__x" data-act="toggle" data-id="${e.id}" aria-label="Remove from my schedule">${G.close}</button>`}
          </li>`;
        }).join('')}</ol>` : `<div class="empty"><p>Nothing on ${DAYS[UI.dashDay].dow} yet.</p><button class="btn btn--ghost btn--sm" data-act="browse-day">Browse ${DAYS[UI.dashDay].dow}’s events</button></div>`}`;
      const first = $('.tl__item', el);
      if (first) $$('.tl__item', el).forEach(li => li.classList.add('rise'));
    },
    recsHTML() {
      const recs = recommend(8);
      if (!recs.length) {
        const fallback = EVENTS.filter(e => e.type !== 'papers' && !inSched(e.id)).slice(0, 6);
        return `<div class="recs">${fallback.map(Dashboard.recCard).join('')}</div>`;
      }
      return `<div class="recs">${recs.map(Dashboard.recCard).join('')}</div>`;
    },
    recCard(e) {
      const c = CAT[e.cat];
      const top = S.user ? interestsOf(S.user) : [];
      const why = top[0] && e.cat === top[0].id ? 'Primary interest' : top[1] && e.cat === top[1].id ? 'Secondary interest' : e.type === 'keynote' ? 'Everyone’s there' : 'Open to all';
      return `<article class="rec" style="--c:${c.color};--on:${onColor(c.color)}" data-act="event" data-id="${e.id}" tabindex="0" role="button">
        <div class="rec__top"><span class="rec__ico">${icon(e.cat)}</span><span class="lbl">${why}</span></div>
        <h3>${esc(e.title)}</h3>
        <p class="lbl rec__meta">${DAYS[e.day].dow} ${e.start}–${e.end}<br>${ROOM[e.room].name}</p>
        ${addBtn(e.id)}
      </article>`;
    },
  };

  /* ---------- 7. Home ----------
     What the first screen holds (styles.css, "Home"):
     - phone, with a badge: the icon wall, the title, then when and where along the bottom edge;
     - phone, guest: the wall, the title and the Join button at the very bottom;
     - tablet and desktop: the wall, the title (and Join), then when, where and the countdown in one row.
     On a phone the countdown row comes after the first screen, which is why it sits outside .first.
     The wall is a picture, not a menu: its tiles are not links. */
  const Home = {
    html() {
      const days = Math.ceil((new Date(INFO.start) - Date.now()) / 864e5);
      return `${bar()}<section class="home">
        <div class="home__top">
        <div class="first${S.user ? '' : ' first--guest'}">
        <div class="hero">
          <div class="hero__wall"><div class="wall" id="wall" role="img" aria-label="The icons of the twelve CHI 2027 domains">${CATS.map((c, i) => `<span class="tile" style="--c:${c.color};--i:${i}">${icon(c.id)}</span>`).join('')}</div></div>
          <div class="hero__title">
            <p class="lbl">ACM CHI Conference on Human Factors in Computing Systems</p>
            <h1>CHI 2027<span>Bridges</span></h1>
            ${S.user ? '' : `<div class="home__join">
              <button class="btn btn--primary" data-go="join">Join CHI 2027 ${G.arrow}</button>
            </div>`}
          </div>
        </div>

        <div class="when">
          <div><p class="lbl">When</p><p class="when__big">May 10–14</p><p class="dim">Monday to Friday, 2027</p></div>
          <div><p class="lbl">Where</p><p class="when__big">Pittsburgh</p><p class="dim">${INFO.venue}</p></div>
        </div>
        </div>
        <div class="when__row">
          ${days > 0 ? `<p class="count"><b>${days}</b><span class="lbl">days<br>to go</span></p>` : `<p class="count"><b>Now</b><span class="lbl">on</span></p>`}
          <button class="btn btn--ghost btn--sm" data-go="map">${G.pin} Open the map</button>
        </div>
        </div>

        ${secHead('About CHI 2027')}
        <div class="about-s">
          <p class="lede">CHI is the leading international conference on human–computer interaction. For five days in May, researchers, designers and makers meet in Pittsburgh to share how people and technology shape each other.</p>
          <p>This year’s theme is <b>bridges</b> — after the city’s yellow river crossings, and the connections CHI builds between disciplines, communities and ideas.</p>
          <ul class="pillars">${PILLARS.map(p => `<li><i style="background:${p.color}"></i><b>${p.name}</b><span>${p.line}</span></li>`).join('')}</ul>
          <button class="btn btn--ghost btn--sm" data-go="about">More about CHI ${G.arrow}</button>
        </div>

        ${secHead('Discover CHI')}
        <div class="progs">${PROGRAMS.map(p => {
          return `<details class="prog-row" name="prog">
            <summary><b>${p.name}</b><i></i></summary>
            <div><p>${p.line}</p><button class="btn btn--ghost btn--sm" data-act="type" data-type="${p.type}">See ${p.name.toLowerCase()} ${G.arrow}</button></div>
          </details>`;
        }).join('')}</div>

        ${secHead('Browse by domain')}
        <div class="domains">${CATS.map(c => `<button class="domain" style="--c:${c.color}" data-act="domain" data-cat="${c.id}">${icon(c.id)}<span>${c.name}</span></button>`).join('')}</div>

        ${footer()}
      </section>`;
    },
    mount() {
      const tiles = $$('#wall .tile');
      const flip = () => {
        const t = tiles[Math.floor(Math.random() * tiles.length)];
        t.classList.toggle('is-inv');
      };
      [1, 4, 6, 11].forEach(i => tiles[i] && tiles[i].classList.add('is-inv'));
      if (FX.reduced) return;
      const iv = setInterval(flip, 900);
      return () => clearInterval(iv);
    },
  };
  function footer() {
    return `<footer class="foot">
      ${logo('#/home')}
      <p>${INFO.dates}<br>${INFO.venue}<br>${INFO.address}</p>
      <p class="lbl dim">CHI is sponsored by ACM SIGCHI.<br>Prototype — sessions, rooms and people are sample content.</p>
    </footer>`;
  }

  /* ---------- 8. Events ---------- */
  const Events = {
    html() {
      // arriving from the menu (or any plain link) starts unfiltered; Home's domain / type / day shortcuts set UI.evKeep first
      if (!UI.evKeep) { UI.evCats = []; UI.evType = null; }
      UI.evKeep = false;
      return `${bar()}<section class="events">
        <div class="events__head">
          <h1 class="display">Events</h1>
          <div class="days days--sticky" id="ev-days"></div>
          <div class="fchips" id="ev-cats" role="toolbar" aria-label="Filter events">
            <button class="fchip fchip--select" id="ev-type-pill" data-act="ev-type-open" aria-haspopup="dialog"><span id="ev-type-t">All types</span>${G.chev}</button>
            <i class="fchips__sep" aria-hidden="true"></i>
            ${Events.chipOrder().map(c => `<button class="fchip" style="--c:${c.color}" data-act="ev-cat" data-cat="${c.id}" aria-pressed="false">${icon(c.id)}${c.name}</button>`).join('')}
          </div>
        </div>
        <div id="ev-list"></div>
        ${footer()}
      </section>`;
    },
    // domain chip order: a domain chosen on the way in, then the person's own interests as their badge lists them, then the rest
    chipOrder() {
      const first = UI.evCats.concat(S.user ? interestsOf(S.user).map(x => x.id) : []);
      const ids = [...new Set(first.concat(CATS.map(c => c.id)))];
      return ids.map(id => CAT[id]).filter(Boolean);
    },
    mount() {
      Events.paint();
      // a domain chosen on the way in is rendered first, right after the type pill
      $('#ev-cats').scrollLeft = 0;
    },
    paint() {
      const all = EVENTS.filter(evMatch);
      const counts = DAYS.map((_, d) => all.filter(e => e.day === d).length);
      $('#ev-days').innerHTML = DAYS.map((d, i) => `<button class="day ${i === UI.evDay ? 'is-on' : ''} ${counts[i] ? '' : 'is-empty'}" data-act="ev-day" data-day="${i}" role="tab" aria-selected="${i === UI.evDay}"><span class="lbl">${d.dow}</span><b>${d.d}</b>${(UI.evCats.length || UI.evType) && counts[i] ? '<i aria-hidden="true"></i>' : ''}</button>`).join('');
      // filters: the type pill shows the chosen type; domain chips are on or off
      $('#ev-type-t').textContent = UI.evType ? PROGRAMS.find(p => p.type === UI.evType).name : 'All types';
      $('#ev-type-pill').classList.toggle('is-on', !!UI.evType);
      $('#ev-type-pill').setAttribute('aria-label', `Activity type: ${$('#ev-type-t').textContent}. Change`);
      $$('#ev-cats .fchip[data-cat]').forEach(b => { const on = UI.evCats.includes(b.dataset.cat); b.classList.toggle('is-on', on); b.setAttribute('aria-pressed', on); });
      const list = all.filter(e => e.day === UI.evDay).sort(sortEv);
      const slots = [];
      list.forEach(e => { const s = slots[slots.length - 1]; if (s && s.start === e.start) s.items.push(e); else slots.push({ start: e.start, items: [e] }); });
      $('#ev-list').innerHTML = (list.length
        ? slots.map((s, i) => `<div class="slot rise" style="--i:${i}"><p class="slot__t lbl">${s.start}</p><div class="slot__items">${s.items.map(e => evCard(e)).join('')}</div></div>`).join('')
        : `<div class="empty"><p>No matching events on ${DAYS[UI.evDay].dow}.</p>${counts.some(Boolean) ? `<button class="btn btn--ghost btn--sm" data-act="ev-next">Jump to the next one</button>` : `<button class="btn btn--ghost btn--sm" data-act="ev-clear">Clear filters</button>`}</div>`);
    },
  };

  /* ---------- 9. About ---------- */
  const About = {
    html() {
      return `${bar()}<section class="about stagger">
        <p class="lbl">About</p>
        <h1 class="display">Where people<br>and technology<br>meet.</h1>
        <p class="lede">The ACM CHI Conference on Human Factors in Computing Systems is the leading international conference on human–computer interaction.</p>
        <p>CHI 2027 comes to Pittsburgh — a city that moved from steel to culture and technology — under the theme <b>bridges</b>. The week brings together papers, posters, interactive demos, panels, workshops and meet-ups, all under one roof at the ${INFO.venue}, the first LEED-certified convention center in North America.</p>

        ${secHead('Three threads')}
        <p>Everything at CHI pulls on three threads. They are also the three brand colors.</p>
        <ul class="pillars pillars--big">${PILLARS.map(p => `<li><i style="background:${p.color}"></i><b>${p.name}</b><span>${p.line}</span></li>`).join('')}</ul>

        ${secHead('Twelve domains')}
        <p>Each domain is a different mix of the three threads — which is where its color comes from. Tap one to see its events.</p>
        <div class="mixes">${CATS.map(c => `<button class="mixrow" style="--c:${c.color}" data-act="domain" data-cat="${c.id}">${icon(c.id)}<span><b>${c.name}</b>${mixBar(c.mix)}</span></button>`).join('')}</div>

        ${secHead('Ways to take part')}
        <ul class="kinds">${PROGRAMS.map(p => `<li><b>${p.name}</b><span>${p.short}</span></li>`).join('')}</ul>
        <p class="hint">Everything is open to attendees and visitors.</p>

        ${secHead('Accessibility')}
        <p>We aim for this site to meet the Web Content Accessibility Guidelines (WCAG) 2.2 at level AA, and for the week to work for everyone who comes.</p>
        <ul class="kinds">
          <li><b>Screen readers</b><span>Works with VoiceOver and TalkBack. Pages, buttons, people and rooms all have names, and a creative badge is read as one sentence.</span></li>
          <li><b>Pictures</b><span>When you add work samples or interest images, you can describe each one for people who can’t see it.</span></li>
          <li><b>Color</b><span>Color is never the only sign: every domain has its icon and name too, and small colored text is lightened to stay readable.</span></li>
          <li><b>Motion and zoom</b><span>Animations are cut back when your phone asks for reduced motion. Pages reflow when you zoom in or use larger text.</span></li>
          <li><b>Keyboard</b><span>On a computer, everything works from the keyboard, the map and the interest triangle included.</span></li>
          <li><b>At the conference</b><span>Each session lists its access provision, such as live captions, ASL interpretation or transcripts. The map shows the accessible route on every level.</span></li>
        </ul>

        ${secHead('The venue')}
        <dl class="kv kv--stack">
          <div><dt>Dates</dt><dd>${INFO.dates} · Monday to Friday</dd></div>
          <div><dt>Venue</dt><dd>${INFO.venue}<br><span class="dim">${INFO.address}</span></dd></div>
          <div><dt>General chairs</dt><dd>Amy Ogan and Anind Dey</dd></div>
        </dl>
        <button class="btn btn--ghost" data-go="map">${G.pin} Explore the map</button>
        ${footer()}
      </section>`;
    },
  };

  /* ---------- first-visit tour of the dashboard ----------
     A few coach marks. For each part of the page, in this order:
       1. the page moves the part into view and a frame is drawn around all of it, while the rest dims;
       2. a moment later (TOUR_HOLD) a small panel pops up and explains it.
     On phones the panel sits along the bottom edge and the top bar steps aside, so the framed part has the
     whole screen to itself first. Where the panel then covers the foot of a tall part, the frame stops above
     it (after a whole item, for a list); and when the step is about something down there (focus: 'bottom')
     the page moves up to show it. On wider screens the panel goes beside, below or above
     the part. While the tour runs the page underneath can't be used, scrolled or left; Skip (or Escape) ends
     it. It shows once on this device, the first time someone with a badge opens their dashboard.
     The badge itself still answers a tap: on the first step, tapping it turns it over and moves on to the
     second; on the second, tapping the pencil beside Profile (Edit Profile) opens the editor for real while the
     tour steps aside, points at the drawer's close button, and picks up again at the third step once the drawer
     is closed. */
  const tourEl = document.getElementById('tour');
  tourEl && tourEl.addEventListener('click', e => Tour.tap(e));
  tourEl && tourEl.addEventListener('pointermove', e => Tour.hover(e));
  const TOUR_TOP = 84;   // wider screens: where a part is scrolled to, just under the top bar
  const TOUR_HOLD = 600; // ms a part is shown framed on its own before the panel pops up
  const lerp = (a, b, t) => a + (b - a) * t;
  const Tour = {
    on: false, aside: false, to: null, i: 0, list: [], raf: 0, wait: 0, cur: null, last: null, still: 0, heldAt: 0, safe: 0, fw: 0, fh: 0, fixes: 0,
    phase: 'frame', // 'frame': moving into view · 'held': framed, waiting · 'panel': the panel is up
    where: '', ch: 0,
    // focus: 'bottom' = the step is about the foot of the part · list = the part is a list (the frame may end after a whole item)
    steps() {
      const sec = id => () => { const body = $(id); return body ? [body.previousElementSibling, body] : []; };
      const n = ['', 'one', 'two', 'three'][ALSO_EVENTS] || ALSO_EVENTS;
      return [
        { els: () => [$('#badge')], flip: false, twist: true, title: 'This is your badge',
          text: `Your interest icons and your name. Save ${n} events from another area and its icon joins. Tap the badge to turn it over.` },
        { els: () => [$('#dash-edit'), $('#badge')], flip: true, hint: true, title: 'The other side is yours',
          text: 'Your creative badge. Tap the pencil to rewrite your sentence and add images of your work. The first one is your cover in the Community Gallery.' },
        $('#dash-pres') && { els: sec('#dash-pres'), list: true, title: 'My Presentations',
          text: myPresentations().length ? 'Your slots, rooms and what to prepare for each.' : 'Presenting a paper, poster or demo? Link your registration email and your slots show up here.' },
        { els: sec('#dash-sched'), list: true, title: 'My Schedule', text: 'Every event you save lands here, day by day.' },
        { els: sec('#dash-recs'), list: true, title: 'Events that might interest you', text: 'Picked to match your interests. Tap + to save one.' },
      ].filter(Boolean);
    },
    // phones: the panel docks along an edge of the screen and the top bar is out of the way
    narrow: f => f.width < 760,
    top: f => (f.width < 760 ? 10 : TOUR_TOP - 12),
    bot: f => f.height - 12 - Tour.safe,
    // Scroll the page by dy. Tour.to remembers where the scroll will end, so the frame can head straight for
    // where the part is going to be instead of chasing it while it is still on its way (which overshot and came back).
    scroll(dy) {
      const to = Math.max(0, Math.min(app.scrollHeight - app.clientHeight, app.scrollTop + dy));
      Tour.to = to;
      app.scrollTo({ top: to, behavior: FX.reduced ? 'auto' : 'smooth' });
    },
    // where the part will be once the page has finished scrolling
    ahead(r) {
      if (!r || Tour.to == null) return r;
      const rem = Tour.to - app.scrollTop;
      return Math.abs(rem) < 0.5 ? r : { ...r, y: r.y - rem };
    },
    // How far the page has to scroll (down is positive) for a part to sit where its step wants it.
    // Phones: at the very top, so as much of it as possible shows. Wider screens: just under the top bar,
    // unless it is already in full view and either tall or in the upper part of the screen.
    aim(r, f) {
      const top = Tour.top(f);
      if (Tour.narrow(f)) return r.y - top;
      if (r.y >= top && r.y + r.h <= Tour.bot(f) && (r.h >= f.height * 0.5 || r.y + r.h <= f.height * 0.62)) return 0;
      return r.y - TOUR_TOP;
    },
    // called when the dashboard opens; starts once the page has settled
    queue() {
      clearTimeout(Tour.wait);
      Tour.wait = setTimeout(() => { if (current() === 'dashboard' && S.user && !S.seen.dash && sheetEl.hidden && menuEl.hidden) Tour.start(); }, FX.reduced ? 200 : 700);
      return () => clearTimeout(Tour.wait);
    },
    start() {
      if (Tour.on || !tourEl) return;
      Tour.on = true; Tour.aside = false; Tour.list = Tour.steps(); Tour.cur = null;
      app.inert = true; app.classList.add('is-touring');
      toastEl.classList.remove('is-on');
      tourEl.innerHTML = '<div class="tour__hole"></div><div class="tour__card" role="dialog" aria-modal="true" aria-labelledby="tour-t" aria-describedby="tour-d" inert></div>';
      tourEl.hidden = false;
      Tour.safe = parseFloat(getComputedStyle(tourEl).paddingBottom) || 0; // room for the phone's home indicator
      requestAnimationFrame(() => tourEl.classList.add('is-on'));
      Tour.show(0);
      Tour.raf = requestAnimationFrame(Tour.tick);
    },
    // begin a step: the panel goes away, and the part is brought into view to be framed on its own first
    show(i) {
      const st = Tour.list[i];
      if (!st) { Tour.end(); return; }
      const f = tourEl.getBoundingClientRect(), card = $('.tour__card', tourEl);
      Tour.i = i; Tour.phase = 'frame'; Tour.still = performance.now(); Tour.last = null; Tour.fw = f.width; Tour.fh = f.height; Tour.fixes = 0;
      card.classList.remove('is-on'); card.inert = true; // out of sight and out of reach until it is set down again
      if (st.flip != null) Dashboard.flip(st.flip);
      const ed = $('#dash-edit'); ed && ed.classList.toggle('is-hint', !!st.hint);
      const r = Tour.rect(st, f), dy = r ? Tour.aim(r, f) : 0;
      if (Math.abs(dy) > 3) Tour.scroll(dy);
    },
    // What a tap on the dimmed page reaches while the tour runs: the badge on step 1, the pencil on step 2
    target(x, y) {
      const hit = (el, pad) => { if (!el) return false; const b = el.getBoundingClientRect(); return x >= b.left - pad && x <= b.right + pad && y >= b.top - pad && y <= b.bottom + pad; };
      if (Tour.i === 0 && hit($('#badge'), 0)) return 'flip';
      if (Tour.i === 1 && hit($('#dash-edit'), 4)) return 'edit';
      return null;
    },
    tap(e) {
      if (!Tour.on || Tour.aside || e.target.closest('.tour__card')) return;
      const t = Tour.target(e.clientX, e.clientY);
      if (t === 'flip') Tour.show(1);        // turning the badge over is what step 2 is about
      else if (t === 'edit') Tour.toEditor();
    },
    hover(e) { if (Tour.on && !Tour.aside) tourEl.style.cursor = Tour.target(e.clientX, e.clientY) ? 'pointer' : ''; },
    // Step 2, the pencil (Edit Profile) tapped: the real editor drawer opens; the tour fades out of the way and its close button pulses.
    toEditor() {
      Tour.aside = true;
      const card = $('.tour__card', tourEl); card.classList.remove('is-on'); card.inert = true;
      const ed = $('#dash-edit'); ed && ed.classList.remove('is-hint');
      tourEl.classList.add('is-aside'); tourEl.style.cursor = '';
      Dashboard.openEditor();
      const x = $('.sheet__x', sheetEl); x && x.classList.add('is-hint');
    },
    // the drawer was closed (×, the scrim, a pull or Escape): back to the tour, at step 3
    back() {
      Tour.aside = false;
      tourEl.classList.remove('is-aside');
      Tour.cur = null; // the frame grows in afresh from the whole screen
      Tour.show(2);
    },
    // the part's box inside the frame, with a little air around it
    rect(st, f) {
      const els = st.els().filter(Boolean);
      if (!els.length) return null;
      let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
      els.forEach(el => { const b = el.getBoundingClientRect(); x0 = Math.min(x0, b.left); y0 = Math.min(y0, b.top); x1 = Math.max(x1, b.right); y1 = Math.max(y1, b.bottom); });
      const pad = Tour.narrow(f) ? 6 : 8;
      return { x: x0 - f.left - pad, y: y0 - f.top - pad, w: x1 - x0 + 2 * pad, h: y1 - y0 + 2 * pad };
    },
    // What is framed: all of the part that is on screen. Once the panel is up, the frame also stays clear of it.
    clip(st, r, f) {
      const top = Tour.top(f), bot = Tour.bot(f);
      let y0 = Math.max(top, r.y), y1 = Math.min(bot, r.y + r.h);
      if (Tour.phase === 'panel') {
        const s = Tour.where, lim = bot - Tour.ch - 12;
        if ((s === 'dock' || s === 'below') && y1 > lim) y1 = st.list ? Tour.snap(st, f, y0, lim) : lim;
        if (s === 'dock-top' || s === 'above') y0 = Math.max(y0, top + Tour.ch + 12);
      }
      const x0 = Math.max(6, r.x), x1 = Math.min(f.width - 6, r.x + r.w);
      return { x: x0, y: y0, w: Math.max(0, x1 - x0), h: Math.max(0, y1 - y0) };
    },
    // A list cut short by the panel ends after its last whole item above `lim`, not through the middle of one,
    // as long as that still shows a good part of the room. (A week laid out in columns has no such line: there
    // the frame simply stops at `lim`.)
    snap(st, f, y0, lim) {
      let best = 0;
      st.els().filter(Boolean).forEach(el => el.querySelectorAll(':scope > *, :scope > * > *').forEach(c => {
        const b = c.getBoundingClientRect(), y = b.bottom - f.top + 8;
        if (b.height > 20 && y <= lim && y > best) best = y;
      }));
      return best >= y0 + (lim - y0) * 0.55 ? best : lim;
    },
    // Write the panel for this step and set it down: along the bottom edge on phones (the top edge, if the part
    // sits low and can't come up); beside, below or above the part on wider screens.
    place(st, r, f) {
      const card = $('.tour__card', tourEl), n = Tour.list.length, last = Tour.i === n - 1;
      card.innerHTML = `<h3 id="tour-t">${st.title}</h3><p class="lbl" aria-label="Step ${Tour.i + 1} of ${n}">${Tour.i + 1} / ${n}</p><p id="tour-d">${st.text}</p>
        <div class="tour__row">${last ? '' : '<button class="btn btn--text btn--sm" data-act="tour-skip">Skip</button>'}<button class="btn btn--primary btn--sm" data-act="tour-next">${last ? 'Done' : 'Next ' + G.arrow}</button></div>`;
      const cw = card.offsetWidth, ch = card.offsetHeight, top = Tour.top(f), bot = Tour.bot(f);
      const where = Tour.narrow(f) ? (r.y >= top + ch + 14 ? 'dock-top' : 'dock')
        : r.x + r.w + 16 + cw <= f.width - 12 ? 'right'
        : bot - ch - 12 - Math.max(r.y, top) >= Math.min(r.h, 160) ? 'below' : 'above';
      Tour.where = where; Tour.ch = ch; Tour.phase = 'panel';
      const t = Tour.clip(st, r, f), side = Math.max(12, Math.min(f.width - cw - 12, t.x));
      const [x, y] = where === 'dock' ? [12, bot - ch] : where === 'dock-top' ? [12, top]
        : where === 'right' ? [t.x + t.w + 16, Math.max(top, Math.min(bot - ch, t.y))]
        : where === 'below' ? [side, Math.min(bot - ch, t.y + t.h + 12)] : [side, Math.max(top, t.y - 12 - ch)];
      card.style.left = x + 'px'; card.style.top = y + 'px';
      card.inert = false; card.classList.add('is-on');
      const next = $('[data-act="tour-next"]', card); next && next.focus({ preventScroll: true });
      if (st.twist) Dashboard.twist(true);
      // The panel now covers the foot of a part taller than the room left above it. When that is what the step
      // is about, the page moves up until the foot shows above the panel.
      if (st.focus === 'bottom' && (where === 'dock' || where === 'below')) {
        const over = r.y + r.h - (bot - ch - 12);
        if (over > 1) Tour.scroll(over);
      }
    },
    // every frame: the frame follows the part (through scrolling and the badge turning over); once the part has
    // come to rest it is held framed on its own for a moment, and then the panel is set down
    tick() {
      if (!Tour.on) return;
      if (Tour.aside) { Tour.raf = requestAnimationFrame(Tour.tick); return; }
      const st = Tour.list[Tour.i], f = tourEl.getBoundingClientRect(), hole = $('.tour__hole', tourEl), r = Tour.rect(st, f);
      if (r && hole) {
        // the screen changed size (a phone turned, a window resized): take this step again from the start
        if (Math.abs(f.width - Tour.fw) + Math.abs(f.height - Tour.fh) > 1) { Tour.show(Tour.i); Tour.raf = requestAnimationFrame(Tour.tick); return; }
        const l = Tour.last, now = performance.now();
        const moved = !l || Math.abs(r.x - l.x) + Math.abs(r.y - l.y) + Math.abs(r.w - l.w) + Math.abs(r.h - l.h) >= 0.5;
        if (moved) Tour.still = now; // when it last moved
        // the scroll has come to rest (or was cut short): stop predicting
        if (Tour.to != null && (Math.abs(Tour.to - app.scrollTop) < 0.5 || now - Tour.still > 160)) Tour.to = null;
        Tour.last = { x: r.x, y: r.y, w: r.w, h: r.h, at: now };
        if (Tour.phase === 'frame' && now - Tour.still >= 110) {
          // at rest. If it settled a little off (the page was still arranging itself when the step began), nudge it once or twice more
          const dy = Tour.aim(r, f), to = Math.max(0, Math.min(app.scrollHeight - app.clientHeight, app.scrollTop + dy));
          if (Tour.fixes < 2 && Math.abs(to - app.scrollTop) > 3) { Tour.fixes++; Tour.scroll(dy); Tour.still = now; }
          else { Tour.phase = 'held'; Tour.heldAt = now; }
        }
        else if (Tour.phase === 'held' && moved) Tour.phase = 'frame';
        else if (Tour.phase === 'held' && now - Tour.heldAt >= (FX.reduced ? 0 : TOUR_HOLD)) Tour.place(st, r, f);
        const t = Tour.clip(st, Tour.ahead(r), f), c = Tour.cur || { x: 0, y: 0, w: f.width, h: f.height };
        const k = FX.reduced ? 1 : 1 - Math.exp(-(l ? Math.min(64, now - l.at) : 16) / 110); // same glide at any frame rate
        const near = (a, b) => (Math.abs(a - b) < 0.4 ? b : lerp(a, b, k));
        Tour.cur = { x: near(c.x, t.x), y: near(c.y, t.y), w: near(c.w, t.w), h: near(c.h, t.h) };
        hole.style.transform = `translate(${Tour.cur.x.toFixed(1)}px,${Tour.cur.y.toFixed(1)}px)`;
        hole.style.width = Tour.cur.w.toFixed(1) + 'px'; hole.style.height = Tour.cur.h.toFixed(1) + 'px';
      }
      Tour.raf = requestAnimationFrame(Tour.tick);
    },
    end() {
      if (!Tour.on) return;
      Tour.on = false; Tour.aside = false; cancelAnimationFrame(Tour.raf);
      tourEl.classList.remove('is-aside'); tourEl.style.cursor = '';
      S.seen.dash = true; save();
      app.inert = false; app.classList.remove('is-touring');
      const ed = $('#dash-edit'); ed && ed.classList.remove('is-hint');
      Dashboard.flip(false);
      tourEl.classList.remove('is-on');
      setTimeout(() => { if (!Tour.on) { tourEl.hidden = true; tourEl.innerHTML = ''; } }, 320);
      app.scrollTo({ top: 0, behavior: FX.reduced ? 'auto' : 'smooth' });
      const b = $('#badge'); b && b.focus({ preventScroll: true });
    },
  };

  /* ======================================================================
     Router + actions
     ====================================================================== */
  const SCREENS = { '': Landing, join: Join, setup: Setup, icon: Reveal, login: Login, dashboard: Dashboard, home: Home, events: Events, about: About, accessibility: About };   // an old link to #/accessibility opens About
  /* Scroll-linked reveals. As a section scrolls up from the bottom edge, its heading types out letter by letter
     and its content fades up; everything is fully shown by the time it reaches the middle of the screen.
     Each piece plays once: it never goes backwards, and once fully shown it stays shown, including when the
     reader comes back to the page later in the same visit (until the page is reloaded).
     Sections already in the top three-quarters of the screen when a page opens are left alone,
     and nothing moves until the reader's first scroll. */
  const ScrollReveal = (() => {
    const on = !FX.reduced;
    let heads = [], items = [], scrolled = false, frame = 0;
    const seen = new Set(); // keys of headings and items already fully shown
    const clamp = v => (v < 0 ? 0 : v > 1 ? 1 : v);
    // 0 when the element's top is at the bottom edge, 1 once it reaches the middle
    // (or the highest point it can reach, for anything near the end of a short page)
    function progress(el, box) {
      if (!scrolled) return 0;
      const top = el.getBoundingClientRect().top;
      const end = Math.max(box.top + box.height / 2, top - (app.scrollHeight - app.clientHeight - app.scrollTop));
      return clamp((box.bottom - top) / Math.max(1, box.bottom - end));
    }
    function update() {
      frame = 0;
      const box = app.getBoundingClientRect();
      heads = heads.filter(h => h.el.isConnected && !h.done);
      items = items.filter(it => it.el.isConnected && !it.done);
      heads.forEach(h => {
        const p = Math.max(h.p, progress(h.el, box)); // never goes backwards
        if (p === h.p && h.k >= 0) return;
        h.p = p;
        const k = Math.round(p * h.chars.length);
        h.k = k;
        h.chars.forEach((c, i) => { c.classList.toggle('on', i < k); c.classList.toggle('cur', p > 0 && i === k); });
        h.lbl && (h.lbl.style.opacity = clamp(p * 4));
        h.rest.forEach(x => { x.style.opacity = clamp((p - 0.75) * 4); });
        if (p >= 1) { h.done = true; seen.add(h.key); h.lbl && (h.lbl.style.opacity = ''); h.rest.forEach(x => { x.style.opacity = ''; }); }
      });
      items.forEach(it => {
        const p = Math.max(it.p, progress(it.el, box));
        if (p === it.p) return;
        it.p = p;
        it.el.style.opacity = p >= 1 ? '' : p;
        it.el.style.transform = p >= 1 ? '' : `translateY(${((1 - p) * 18).toFixed(1)}px)`;
        if (p >= 1) { it.done = true; seen.add(it.key); }
      });
    }
    const queue = () => { if (!frame) frame = requestAnimationFrame(update); };
    if (on) {
      app.addEventListener('scroll', () => { scrolled = true; queue(); }, { passive: true });
      window.addEventListener('resize', queue);
    }
    return {
      scan(root) {
        if (!on) return;
        heads = []; items = []; scrolled = false;
        if (app.scrollHeight - app.clientHeight < 40) return; // page doesn't really scroll: show everything
        const box = app.getBoundingClientRect(), line = box.top + box.height * 0.75;
        const below = el => el.getBoundingClientRect().top >= line;
        const page = location.hash || '#/';
        root.querySelectorAll('.sec-h').forEach(sh => {
          const h2 = sh.querySelector('h2');
          if (!h2 || !below(sh)) return;
          const text = h2.textContent, key = page + '|h|' + text;
          if (seen.has(key)) return;
          h2.setAttribute('aria-label', text);
          h2.innerHTML = [...text].map(ch => `<span class="ch" aria-hidden="true">${esc(ch)}</span>`).join('');
          const rest = [...sh.children].filter(x => x !== h2 && !x.classList.contains('lbl'));
          heads.push({ el: sh, key, chars: [...h2.children], lbl: sh.querySelector(':scope > .lbl'), rest, k: -1, p: 0 });
        });
        root.querySelectorAll('.about-s, .progs, .domains, .recs').forEach((list, li) => {
          [...list.children].forEach((c, i) => {
            const key = page + '|i|' + li + '.' + i;
            if (!seen.has(key) && below(c)) items.push({ el: c, key, p: -1 });
          });
        });
        update();
      },
    };
  })();

  let leave = null;
  const parts = () => location.hash.replace(/^#\/?/, '').split('/');
  const current = () => parts()[0] || '';

  let route = '', prevRoute = '';
  function render() {
    const now = location.hash.replace(/^#\/?/, '');
    if (now !== route) { prevRoute = route; route = now; }
    // the dashboard tour holds the page until it is finished or skipped
    if (Tour.on) { if (current() !== 'dashboard') history.replaceState(null, '', '#/dashboard'); return; }
    const p = parts(), name = p[0] || '';
    const screen = SCREENS[name] || Landing;
    if (leave) { try { leave(); } catch (e) { /* ignore */ } leave = null; }
    closeSheet(true); closeMenu(true);
    app.className = 'app app--' + (SCREENS[name] ? name || 'landing' : 'landing');
    app.innerHTML = screen.html(p.slice(1));
    app.scrollTop = 0;
    leave = (screen.mount && screen.mount(p.slice(1))) || null;
    ScrollReveal.scan(app);
    announcePage(firstRender);
    firstRender = false;
  }
  // Each view names itself in the browser tab (WCAG 2.4.2). After a change of view, focus moves to its main
  // heading so a screen reader says where you are and Tab starts from the top of the new page (2.4.3).
  let firstRender = true;
  function titleFrom(h) {
    // a line break in a heading reads as a space
    const name = h ? [...h.childNodes].map(n => n.nodeName === 'BR' ? ' ' : n.textContent).join('').replace(/\s+/g, ' ').trim() : '';
    document.title = (name && !/^CHI\s*2027/.test(name) ? name + ' · ' : '') + 'CHI 2027 — Pittsburgh, May 10–14';
  }
  function announcePage(initial) {
    const h = app.querySelector('h1');
    titleFrom(h);
    if (initial || !h) return;
    h.setAttribute('tabindex', '-1');
    h.focus({ preventScroll: true });
  }
  function go(r) { if (location.hash === '#/' + r) render(); else location.hash = '#/' + r; }

  const ACT = {
    menu: openMenu,
    'close-menu': () => closeMenu(),
    'close-sheet': () => closeSheet(),
    back(el) {
      if (el.dataset.to === '@setup') {
        if (UI.setup.step > 0) { UI.setup.step--; Setup.paint(-1); } else go('join');
      } else { if (el.dataset.to === 'events') UI.evKeep = true; go(el.dataset.to); } // back to Events keeps its filters
    },
    mode(el) {
      const m = el.dataset.mode;
      el.classList.add('is-picked');
      setTimeout(() => {
        if (m === 'guest') { S.mode = 'guest'; S.user = null; save(); go('home'); toast('Guest mode — join any time from the menu'); }
        else { S.mode = m; save(); UI.setup = newSetup(); go('setup'); }
      }, el.classList.contains('role') && !FX.reduced ? 340 : 0);
    },
    next() {
      const su = UI.setup;
      if (su.step < STEPS.length - 1) { su.step++; Setup.paint(1); } else Setup.finish();
    },
    role(el) {
      UI.setup.role = el.dataset.id;
      $$('.opt').forEach(o => { const on = o === el; o.classList.toggle('is-on', on); o.setAttribute('aria-checked', on); });
      Setup.gate();
    },
    'tri-snap'(el) {
      const k = +el.dataset.k, m = [0.12, 0.12, 0.12]; m[k] = 0.76;
      UI.setup.mix = m; $('#puck').classList.add('is-snap'); Setup.placeTri();
      setTimeout(() => { const p = $('#puck'); p && p.classList.remove('is-snap'); }, 400);
    },
    topic(el) {
      const t = UI.setup.topics, n = el.dataset.name, i = t.indexOf(n);
      if (i >= 0) t.splice(i, 1); else if (t.length < 5) t.push(n);
      const on = t.includes(n);
      el.classList.toggle('is-on', on); el.setAttribute('aria-pressed', on);
      Setup.paintTopics();
    },
    'demo-email'() {
      const su = UI.setup;
      su.email = 'alex.rivera@example.org'; if (!su.name.trim()) su.name = 'Alex Rivera';
      $('#f-email').value = su.email; $('#f-name').value = su.name;
      Setup.paintMatch(); Setup.gate();
    },
    'demo-login'() { $('#l-email').value = 'alex.rivera@example.org'; $('#l-pass').value = 'prototype'; $('#l-err').textContent = ''; },
    'demo-link'() { $('#link-email').value = 'sam.okonkwo@example.org'; },
    replay() { Reveal.replay && Reveal.replay(); },
    retake() {
      const u = S.user;
      UI.setup = Object.assign(newSetup(), u ? { name: u.name, email: u.email, org: u.org || '', role: u.role, mix: u.mix.slice(), topics: (u.topics || []).slice(), step: STEPS.indexOf('role') } : {});
      if (!S.mode || S.mode === 'guest') S.mode = 'attendee';
      go('setup');
    },
    logout() { S.user = null; S.mode = null; S.seen = {}; save(); go(''); toast('Logged out'); }, // the next person here gets the first-visit guides again
    'tour-next'() { Tour.show(Tour.i + 1); },
    'tour-skip'() { Tour.end(); },
    reset() { S = blank(); save(); UI.setup = newSetup(); UI.evCats = []; UI.evType = null; UI.evDay = UI.dashDay = 0; go(''); toast('Prototype reset'); },
    'cb-edit'() { Dashboard.openEditor(); },
    'cb-add'(el) { const f = $(`[data-file="${el.dataset.kind}"]`); f && f.click(); },
    'cb-rm'(el) { const cr = creativeOf(S.user); (el.dataset.kind === 'personal' ? cr.personal : cr.images).splice(+el.dataset.i, 1); save(); Dashboard.paintEditor(); profileChanged(); },
    // a work sample is tapped: it moves to the front and becomes the main work
    // Show Your Work to Public, on or off; the switch keeps the focus when the editor is drawn again
    'cb-public'() {
      const cr = creativeOf(S.user);
      cr.hidden = !cr.hidden;
      save(); Dashboard.paintEditor(); profileChanged();
      const sw = $('.cbe__pub'); sw && sw.focus({ preventScroll: true });
    },
    'cb-main'(el) { const list = creativeOf(S.user).images, i = +el.dataset.i; if (list[i]) { list.unshift(list.splice(i, 1)[0]); save(); Dashboard.paintEditor(); profileChanged(); } },
    'cb-role'(el) {
      S.user.role = el.dataset.id; save();
      $$('.cbe__roles .fchip').forEach(b => { const on = b === el; b.classList.toggle('is-on', on); b.setAttribute('aria-checked', on); });
      Dashboard.syncProfile(); profileChanged();
    },
    'cb-reset'() { creativeOf(S.user).bio = ''; save(); Dashboard.paintEditor(); profileChanged(); },
    // Done: on to the share screen (share.js), in the same drawer
    'cb-done'() { const sh = window.APP.share; if (sh && S.user) sh.open(); else closeSheet(); },
    // the share button beside Profile: Ready to share, straight away, in a drawer of its own, with the badge the
    // dashboard is showing (the simple side, or the creative side once it is turned over) chosen
    'share-open'() { const sh = window.APP.share; if (sh && S.user) sh.open(true, UI.flipped ? 'creative' : 'badge'); },
    'cb-shuffle'() {
      const cr = creativeOf(S.user), faces = $$('#cb, #cb-prev');
      cr.seed = cr.seed % 9000 + 1; save();
      faces.forEach(el => el.classList.add('is-swap'));
      setTimeout(() => { Dashboard.drawCreative(); faces.forEach(el => el.classList.remove('is-swap')); }, FX.reduced ? 0 : 160);
    },
    toggle(el) { toggleSched(el.dataset.id); },
    ticket() { ticketSheet(); },
    'ev-pres'(el) { sheetScreen(presentersHTML(el.dataset.id), 1); },
    'ev-pres-back'(el) { sheetScreen(eventHTML(el.dataset.id), -1); },
    event(el) { eventSheet(el.dataset.id); },
    'dash-day'(el) { UI.dashDay = +el.dataset.day; Dashboard.paintSchedule(); },
    'browse-day'(el) { UI.evKeep = true; UI.evDay = el.dataset.day != null ? +el.dataset.day : UI.dashDay; UI.evCats = []; UI.evType = null; go('events'); },
    'ev-day'(el) { UI.evDay = +el.dataset.day; Events.paint(); },
    'ev-cat'(el) {
      // tap to add a domain, tap again to take it away; any number can be on at once
      const c = el.dataset.cat;
      UI.evCats = UI.evCats.includes(c) ? UI.evCats.filter(x => x !== c) : UI.evCats.concat(c);
      Events.jumpIfEmpty(); Events.paint();
    },
    // the activity-type picker: a sheet in the site's own style, with rows big enough for a thumb
    'ev-type-open'() {
      const n = type => EVENTS.filter(e => (!type || e.type === type) && (!UI.evCats.length || UI.evCats.includes(e.cat))).length;
      const row = (type, name) => {
        const on = (UI.evType || '') === type;
        return `<li><button class="tpick__row${on ? ' is-on' : ''}${n(type) ? '' : ' is-zero'}" data-act="ev-type-pick" data-type="${type}" role="option" aria-selected="${on}">
          <span class="tpick__t"><b>${name}</b></span></button></li>`;
      };
      openSheet(`<div class="tpick"><p class="lbl">Activity type${UI.evCats.length ? ` · in ${UI.evCats.length} domain${UI.evCats.length > 1 ? 's' : ''}` : ''}</p>
        <ul role="listbox" aria-label="Activity type">${row('', 'All types')}${PROGRAMS.map(p => row(p.type, p.name)).join('')}</ul></div>`);
    },
    'ev-type-pick'(el) {
      UI.evType = el.dataset.type || null;
      closeSheet(); Events.jumpIfEmpty(); Events.paint();
      $('#ev-type-pill').focus({ preventScroll: true });
    },
    'ev-clear-cats'() { UI.evCats = []; Events.paint(); },
    'ev-clear'() { UI.evType = null; UI.evCats = []; Events.paint(); },
    'ev-next'() { Events.jumpIfEmpty(true); Events.paint(); },
    // from Home or About: a domain arrives on its own with every type; a type arrives with every domain
    domain(el) { UI.evKeep = true; UI.evCats = [el.dataset.cat]; UI.evType = null; Events.jumpIfEmpty(); go('events'); },
    type(el) { UI.evKeep = true; UI.evType = el.dataset.type; UI.evCats = []; Events.jumpIfEmpty(); go('events'); },
  };
  // an event passes when it's of the chosen type (or any) and in one of the chosen domains (or any)
  function evMatch(e) { return (!UI.evType || e.type === UI.evType) && (!UI.evCats.length || UI.evCats.includes(e.cat)); }
  Events.jumpIfEmpty = function () {
    if (EVENTS.some(e => evMatch(e) && e.day === UI.evDay)) return;
    for (let k = 1; k <= 5; k++) { const d = (UI.evDay + k) % 5; if (EVENTS.some(e => evMatch(e) && e.day === d)) { UI.evDay = d; return; } }
  };

  document.addEventListener('click', e => {
    const goEl = e.target.closest('[data-go]');
    const actEl = e.target.closest('[data-act]');
    // innermost wins when both are present
    if (goEl && (!actEl || actEl.contains(goEl))) { e.preventDefault(); closeSheet(true); go(goEl.dataset.go); return; }
    if (actEl) {
      const fn = ACT[actEl.dataset.act] || (window.APP.actions && window.APP.actions[actEl.dataset.act]);
      if (fn) { e.preventDefault(); fn(actEl, e); }
    }
  });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape') { if (Tour.aside) closeSheet(); else if (Tour.on) Tour.end(); else if (!sheetEl.hidden) closeSheet(); else if (!menuEl.hidden) closeMenu(); return; }
    if ((e.key === 'Enter' || e.key === ' ') && e.target.matches && e.target.matches('[role="button"][data-act]')) { e.preventDefault(); e.target.click(); }
  });
  // a picture's description: kept as it is typed, written to storage when the field is left
  document.addEventListener('input', e => {
    const t = e.target;
    if (!t.dataset || !t.dataset.alt || !S.user) return;
    const alts = creativeOf(S.user).alts, v = t.value.slice(0, ALT_MAX);
    if (v.trim()) alts[t.dataset.alt] = v; else delete alts[t.dataset.alt];
  });
  document.addEventListener('change', e => {
    const t = e.target;
    if (!(t.dataset && t.dataset.alt && S.user)) return;
    save();
    // the gallery preview follows, without redrawing the editor (focus stays where the person moved it)
    const cov = document.querySelector('#cbe-cover img');
    if (cov) cov.alt = altOf(creativeOf(S.user).images[0]) || 'Your main work';
    profileChanged();
  });
  document.addEventListener('input', e => {
    const t = e.target;
    if (t.dataset && t.dataset.in) { UI.setup[t.dataset.in] = t.value; Setup.gate(); if (t.dataset.in === 'email') Setup.paintMatch(); }
    if (t.id === 'cb-bio' && S.user) {
      // hold the sentence to the word cap as it is typed or pasted
      const cap = Creative.BIO_WORDS, words = t.value.split(/\s+/).filter(Boolean);
      if (words.length > cap) t.value = words.slice(0, cap).join(' ');
      else if (words.length === cap && /\s$/.test(t.value)) t.value = t.value.replace(/\s+$/, '');
      const cr = creativeOf(S.user), ints = interestsOf(S.user);
      const mine = t.value.replace(/\s+/g, ' ').trim();
      cr.bio = mine && mine !== Creative.defaultBio(S.user, ints) ? mine : ''; // '' = follow the suggested sentence
      save();
      const n = Math.min(words.length, cap), c = $('#cb-count'), r = $('.cbe__reset');
      if (c) { c.textContent = `${n} / ${cap} words`; c.classList.toggle('is-full', n >= cap); }
      if (r) r.hidden = !cr.bio;
      const face = $('#cb'); if (face) face.setAttribute('aria-label', Creative.bioText(S.user, ints));
      Dashboard.drawCreative();
      profileChanged(); // the gallery page of the person editing keeps up
    }
    if ((t.id === 'pf-name' || t.id === 'pf-org') && S.user) {
      // name and institution. A name can't be empty: until there is one again, the last one stays
      const v = t.value.replace(/\s+/g, ' ').trim();
      if (t.id === 'pf-name') {
        if (!v) { t.setAttribute('aria-invalid', 'true'); return; }
        t.removeAttribute('aria-invalid');
        S.user.name = v;
        // a sentence still on the suggested wording follows the new name
        const cr = creativeOf(S.user), bio = $('#cb-bio'), sug = Creative.defaultBio(S.user, interestsOf(S.user));
        if (bio) { bio.placeholder = sug; if (!cr.bio) bio.value = sug; }
        const c = $('#cb-count'); if (c && !cr.bio) c.textContent = `${Creative.bioWords(sug).length} / ${Creative.BIO_WORDS} words`;
        const nm = $('#cbe-cover-name'); if (nm) nm.textContent = v;
      } else S.user.org = v;
      save();
      Dashboard.syncProfile();
      profileChanged();
    }
    if (t.dataset && t.dataset.link && S.user) {
      // a profile link, kept as typed; it only shows once it reads as a link to that site
      const site = t.dataset.link;
      linksOf(S.user)[site] = t.value.trim();
      save();
      if (t.value.trim() && !linkOf(site, t.value)) t.setAttribute('aria-invalid', 'true'); else t.removeAttribute('aria-invalid');
      profileChanged();
    }
  });
  document.addEventListener('change', e => {
    const t = e.target;
    if (t.dataset && t.dataset.file && S.user) { addImages(t.files, t.dataset.file); return; }
    if (t.dataset && t.dataset.check) {
      S.checks[t.dataset.check] = t.checked; save();
      const pid = t.dataset.check.split(':')[0];
      const boxes = $$(`[data-check^="${pid}:"]`);
      const c = $(`[data-count="${pid}"]`); if (c) c.textContent = `${boxes.filter(b => b.checked).length}/${boxes.length}`;
    }
  });
  document.addEventListener('focusout', e => {
    const t = e.target;
    if (t.id === 'pf-name' && S.user && !t.value.trim()) { t.value = S.user.name; t.removeAttribute('aria-invalid'); }
  });
  document.addEventListener('submit', e => {
    if (e.target.id !== 'linkform') return;
    e.preventDefault();
    const email = $('#link-email').value.trim().toLowerCase();
    const pres = PRESENTERS[email];
    if (!pres) { $('#link-err').textContent = 'No presenter record for that email. Check it matches your registration.'; return; }
    S.user.email = email; S.user.presenter = true;
    pres.presentations.forEach(p => { if (!inSched(p.event)) S.schedule.push(p.event); });
    UI.dashDay = EVENT[pres.presentations[0].event].day;
    save(); render();
    toast(`${pres.presentations.length} presentation${pres.presentations.length > 1 ? 's' : ''} added to your schedule`);
    const sec = $('#dash-pres'); sec && sec.scrollIntoView({ block: 'center' });
  });
  document.addEventListener('keydown', e => {
    if (e.key === 'Enter' && e.target.matches && e.target.matches('.setup input')) { e.preventDefault(); const n = $('#next'); if (n && !n.disabled) n.click(); }
  });

  window.APP = { prevRoute: () => prevRoute, screens: SCREENS, actions: {}, icon, esc, toast, openSheet, closeSheet, sheetScreen, eventSheet, addBtn, evCard, go, bar, G, state: () => S, dayLabel, floorOf, presentingAt,
    interestsOf, creativeOf, altOf, linkOf, linksOf, onColor, footer, mode: () => S.mode,
    // back from the share screen to the editor, in the same drawer
    editProfile: () => { sheetScreen(Dashboard.editorHTML(), -1); Dashboard.drawCreative(); },
    subText: () => Dashboard.subText(),
    seen: k => !!S.seen[k], markSeen: k => { S.seen[k] = true; save(); } };

  wide.addEventListener('change', () => { if (current() === 'dashboard') Dashboard.paintSchedule(); });
  window.addEventListener('hashchange', render);
  window.addEventListener('DOMContentLoaded', render);
})();
