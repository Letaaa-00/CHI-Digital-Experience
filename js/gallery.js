/* Community Gallery: who is at CHI, and the groups they gather in.

   One tab, two views (People and Groups), and a page for each person and each group:
     #/gallery               People
     #/gallery/groups        Groups
     #/gallery/person/<id>   a person   (<id> "me" is the person using the app)
     #/gallery/group/<id>    a group

   Every card and page is built around a creative badge, drawn by the same engine as the back of the
   dashboard badge (creative.js). A person's badge is set from their own sentence and their two interests.
   A group's is set from the group's sentence and led by its domain icon; the group for all of CHI carries
   all twelve icons.

   The people and groups are sample content (data.js: GALLERY). The person using the app is added to the
   People view as "You", with the badge they made. Nothing about them leaves this device. */
(function () {
  const { CATS, CAT, EVENT, EVENTS, DAYS, ROOM, ROLES, PRESENTERS, GALLERY, ORGS } = window.CHI;
  const A = window.APP, Creative = window.Creative;
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => Array.from(el.querySelectorAll(s));
  const esc = A.esc;

  // an arrow that leaves the app: used on links to LinkedIn, Instagram, Slack and Discord
  const OUT = '<svg class="g" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 17L17 7M9 7h8v8" fill="none" stroke="currentColor" stroke-width="2"/></svg>';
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
  // the person using the app, in the same shape as the sample people
  function me() {
    const u = A.state().user;
    if (!u) return null;
    const pres = u.presenter && PRESENTERS[u.email] ? PRESENTERS[u.email] : null;
    return {
      id: 'me', me: true, name: u.name, role: u.role, org: u.org || '', ints: A.interestsOf(u).map(x => x.id), links: u.links || {},
      at: pres ? pres.presentations.map(p => ({ event: p.event, part: p.kind, title: p.title })) : [],
      twin: pres ? pres.name : null, // a sample presenter account is not listed a second time under its own name
    };
  }
  function people() {
    const mine = me();
    return (mine ? [mine] : []).concat(GALLERY.people.filter(p => !(mine && mine.twin === p.name)));
  }
  const groupById = id => GALLERY.groups.find(g => g.id === id);
  // someone tapped on the venue map (map.js): not listed in the gallery, but they have a page of their own
  const fromMap = id => (A.mapPerson ? A.mapPerson(id) : null);
  const personById = id => people().find(x => x.id === id) || GALLERY.people.find(x => x.id === id) || fromMap(id) || named()[id];

  /* ---------- who presents an event ----------
     Everyone in the gallery who lists the event, you included when you present there, and the people named in
     the event's line ("Chair: S. Lindqvist", "Organisers: M. Tavares, J. Oyelaran", "Moderator: …", "Hosts: …"). A named
     person who is not in the gallery gets a page of their own, set from the event's domain. */
  const PART = { Chair: 'Session chair', 'General Chairs': 'General chair', Organisers: 'Workshop organiser', Moderator: 'Panel moderator', Hosts: 'Host', Host: 'Host' };
  // the line may have several parts ("General Chairs: A. Moreau, K. Osei · Keynote speaker TBA"); only named roles count
  const namesIn = e => (e.people || '').split(/\s+·\s+/).flatMap(seg => {
    const m = /^(Chair|General Chairs|Organisers|Moderator|Hosts|Host):\s*(.+)$/.exec(seg);
    return m ? m[2].split(/\s*,\s*/).map(name => ({ name, part: PART[m[1]] })) : [];
  });
  const same = (a, b) => a.split(' ').pop() === b.split(' ').pop() && a[0] === b[0]; // "N. Okafor" is Ngozi Okafor
  const slug = s => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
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
      const p = GALLERY.people.find(x => x.id === id) || fromMap(id) || named()[id];
      return p ? { u: { name: p.name, mix: mixOf(p.ints), creative: { v: 2, bio: p.bio, seed: 1 + hash(p.name) % 900, images: [] } }, ints: p.ints.map(c => ({ id: c })) } : null;
    }
    const g = groupById(id);
    return g ? { u: { name: g.title, mix: mixOf(g.cats), creative: { v: 2, bio: g.bio, seed: 1 + hash(g.id + g.title) % 900, images: [], lead: 'icon' } }, ints: g.cats.map(c => ({ id: c })) } : null;
  }
  const bioOf = key => { const s = sheet(key); return s ? Creative.bioText(s.u, s.ints) : ''; };
  function drawAll(root) {
    $$('[data-badge]', root || document).forEach(el => { const s = sheet(el.dataset.badge); if (s) Creative.render(el, s.u, s.ints); });
  }

  /* ---------- the two views ---------- */
  // what a person is at CHI for, as the filter groups it; anything not listed falls under "more"
  const KIND = { Paper: 'talks', 'Session chair': 'talks', Poster: 'posters', Demo: 'demos' };
  const FILTERS = [['all', 'All'], ['talks', 'Talks'], ['posters', 'Posters'], ['demos', 'Demos'], ['more', 'Panels, workshops & meet-ups']];
  let filter = 'all';
  const shown = () => people().filter(p => filter === 'all' || p.at.some(a => (KIND[a.part] || 'more') === filter));

  const badgeBox = key => `<span class="gcard__badge"><span class="cb" data-badge="${key}" aria-hidden="true"></span></span>`;
  function personCard(p, i) {
    return `<a class="gcard rise" style="--c:${CAT[p.ints[0]].color};--i:${Math.min(i, 14)}" href="#/gallery/person/${p.id}">
      ${badgeBox('p:' + p.id)}
      <span class="gcard__n"><b>${esc(p.name)}</b>${p.me ? '<em class="tag tag--solid">You</em>' : ''}</span>
      <span class="gcard__s lbl">${esc(parts(p).join(' · ') || roleTag(p))}</span>
    </a>`;
  }
  function groupCard(g, i) {
    return `<a class="gcard${whole(g) ? ' gcard--big' : ''} rise" style="--c:${whole(g) ? '#fff' : CAT[g.cats[0]].color};--i:${Math.min(i, 14)}" href="#/gallery/group/${g.id}">
      ${badgeBox('g:' + g.id)}
      <span class="gcard__n"><b>${esc(g.name)}</b></span>
      <span class="gcard__s lbl">${whole(g) ? 'All of CHI · ' : ''}${g.platform}</span>
    </a>`;
  }
  const peopleHTML = () => {
    const list = shown();
    return list.length ? list.map(personCard).join('') : '<div class="empty"><p>Nobody here for that yet.</p></div>';
  };
  const countText = () => { const n = shown().length; return `${n} ${n === 1 ? 'person' : 'people'}`; };

  function listPage(view) {
    const tab = (v, href, name) => `<a href="#/${href}"${view === v ? ' class="is-on" aria-current="page"' : ''}>${name}</a>`;
    return `${A.bar()}<section class="gallery" data-view="${view}">
      <div class="gallery__head">
        <h1 class="display">Community<br>Gallery</h1>
        <nav class="seg seg--inline" aria-label="Gallery view">${tab('people', 'gallery', 'People')}${tab('groups', 'gallery/groups', 'Groups')}<i></i></nav>
      </div>
      ${view === 'groups' ? `
        <p class="gallery__lede">One group for all of CHI and one for each of the twelve domains. Open a group to join it in Slack or Discord.</p>
        <div class="ggrid ggrid--groups">${GALLERY.groups.map(groupCard).join('')}</div>` : `
        <p class="gallery__lede">The people giving talks, showing posters and demos, and hosting sessions at CHI 2027, each with the badge they made.</p>
        <div class="fchips" id="g-filters" role="toolbar" aria-label="Filter people by what they are here for">
          ${FILTERS.map(([f, name]) => `<button class="fchip${f === filter ? ' is-on' : ''}" data-act="g-filter" data-f="${f}" aria-pressed="${f === filter}">${name}</button>`).join('')}
        </div>
        <p class="gallery__count lbl" id="g-count" aria-live="polite">${countText()}</p>
        <div class="ggrid" id="g-people">${peopleHTML()}</div>`}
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
  function personPage(p) {
    const key = 'p:' + p.id, first = p.name.split(' ')[0];
    const prev = A.prevRoute ? A.prevRoute() : '';
    const back = prev && !/^gallery\/person\//.test(prev) ? prev : p.from || 'gallery';
    return `${A.bar({ back })}<section class="gpage" style="--c:${CAT[p.ints[0]].color}">
      <div class="gpage__badge"><div class="gbadge"><div class="cb"${p.me ? ' id="cb"' : ''} data-badge="${key}" role="img" aria-label="${p.me ? 'Your' : esc(first) + '’s'} creative badge"></div></div></div>
      <div class="gpage__body">
        <p class="lbl">${esc([roleTag(p)].concat(parts(p)).join(' · '))}${p.me ? ' · You' : ''}</p>
        <h1>${esc(p.name)}</h1>
        ${p.org ? `<p class="gpage__org">${esc(p.org)}</p>` : ''}
        ${p.note ? `<p class="tag gpage__note">${esc(p.note)}</p>` : ''}
        <p class="gpage__bio" id="g-bio">${esc(bioOf(key))}</p>
        <ul class="gints" aria-label="Interests">${p.ints.map(id => `<li><a href="#/gallery/group/${id}" style="--c:${CAT[id].color}">${A.icon(id)}${CAT[id].name}</a></li>`).join('')}</ul>
        ${p.at.length ? `<h2 class="lbl gpage__h">At CHI 2027</h2><div class="gats">${p.at.map(atRow).join('')}</div>` : ''}
        <h2 class="lbl gpage__h">${p.me ? 'Your links' : 'Find ' + esc(first) + ' on'}</h2>
        <div class="glinks" id="g-links">${linksHTML(p)}</div>
        ${p.me ? `<button class="btn btn--primary gpage__edit" data-act="cb-edit">${A.G.edit} Edit my badge and links</button>` : ''}
      </div>
      ${A.footer()}
    </section>`;
  }

  /* ---------- a group ---------- */
  function groupPage(g) {
    const url = /^https:\/\//.test(g.url) ? g.url : '', label = `Open in ${g.platform} ${OUT}`;
    return `${A.bar({ back: 'gallery/groups' })}<section class="gpage" style="--c:${whole(g) ? '#fff' : CAT[g.cats[0]].color}">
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
    mount() {
      drawAll();
      Creative.ready.then(() => drawAll());
      // badges are laid out in pixels for the size they have, so they are set again whenever that changes
      let raf = 0;
      const ro = new ResizeObserver(() => { cancelAnimationFrame(raf); raf = requestAnimationFrame(() => drawAll()); });
      $$('.ggrid, .gbadge').forEach(el => ro.observe(el));
      // your own page keeps up while you edit your badge or links in the sheet over it
      const onProfile = () => {
        const mine = me(), bio = $('#g-bio'), links = $('#g-links');
        if (!mine || !$('#cb')) return;
        if (bio) bio.textContent = bioOf('p:me');
        if (links) links.innerHTML = linksHTML(mine);
      };
      document.addEventListener('chi:profile', onProfile);
      return () => { ro.disconnect(); cancelAnimationFrame(raf); document.removeEventListener('chi:profile', onProfile); };
    },
  };

  Object.assign(A.actions, {
    'g-filter'(el) {
      filter = el.dataset.f;
      const box = $('#g-people');
      if (!box) return;
      box.innerHTML = peopleHTML();
      $$('#g-filters .fchip').forEach(b => { const on = b.dataset.f === filter; b.classList.toggle('is-on', on); b.setAttribute('aria-pressed', on); });
      $('#g-count').textContent = countText();
      drawAll(box);
    },
    // the people in the gallery are samples, with no real profiles behind them
    'g-profile'(el) { A.toast(`Sample person: this would open ${el.dataset.name}’s ${SITE[el.dataset.kind]}`); },
    // a group's invitation link goes in data.js (GALLERY.groups, url); until then there is nowhere to send people
    'g-join'(el) { const g = groupById(el.dataset.id); if (g) A.toast(`This would open the group in ${g.platform}. Its link is not set up yet.`); },
  });

  A.screens.gallery = Gallery;
})();
