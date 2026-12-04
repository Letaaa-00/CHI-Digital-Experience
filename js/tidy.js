/* No word left alone on a last line.

   Wherever a piece of running text has to break, its last line keeps at least two words: the space between
   the last two is swapped for a no-break space. An initial stays with its surname the same way ("K. Osei").

   The tie is only made when the two words fit side by side in the block they sit in, and it is taken back if
   it made that block spill or grow after all, so it can never push text out of a narrow column. Everything is
   judged again when the widths change (a turned phone, a resized window). Text with fewer than three words is
   left as it is, and so is text that is typed into (fields), set word by word (the creative badge) or read out
   as it changes (live regions). Add data-loose to an element to leave everything inside it alone.

   This watches the page for new text, so every screen and sheet gets it as it is drawn, with no call from
   them. styles.css asks the browser for the same thing (text-wrap: pretty) where it knows how. */
(function () {
  const NB = ' ';
  const root = document.getElementById('frame') || document.body;
  const SKIP = 'textarea, input, select, option, script, style, svg, canvas, pre, code, .cb, [contenteditable], [aria-live], [data-loose]';
  const SLACK = 2; // px kept free beside the two words: measuring is not exact to the pixel
  const mine = new WeakMap(); // text node → { from: the text as it was written, to: the text as it was left }
  const ctx = document.createElement('canvas').getContext('2d');
  const INITIAL = /(^|[\s(])([A-Z])\. (?=[A-Z][a-zÀ-ɏ'’])/g; // "K. Osei", "A. Moreau"
  const PAIR = /^([\s\S]*\S)[ \t\n\r]+(\S+)(\s*)$/;                     // …, the last word, and what trails it

  // the block a text is set in: its nearest ancestor that is not inline
  function blockOf(el) {
    for (let n = el; n && n !== document.documentElement; n = n.parentElement) {
      const d = getComputedStyle(n).display;
      if (d !== 'inline' && d !== 'contents') return n;
    }
    return null;
  }
  // the width a line of text has in it
  function room(b) {
    const cs = getComputedStyle(b);
    return b.clientWidth - (parseFloat(cs.paddingLeft) || 0) - (parseFloat(cs.paddingRight) || 0);
  }
  function widthOf(text, cs) {
    const s = cs.textTransform === 'uppercase' ? text.toUpperCase() : text;
    ctx.font = `${cs.fontStyle} ${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
    return ctx.measureText(s).width + (parseFloat(cs.letterSpacing) || 0) * s.length;
  }
  // is this the last text of its element, with nothing after it?
  function isLast(t) {
    for (let n = t.parentNode.lastChild; n; n = n.previousSibling) {
      if (n === t) return true;
      if (n.nodeType === 1 || (n.nodeType === 3 && n.nodeValue.trim())) return false;
    }
    return false;
  }
  // Read only: what a text node should say. Returns null to leave it, or a job: the node, the text now wanted
  // (out), the text as written (src), the text without the last tie (safe) and, where the last two words are
  // tied, the block they sit in with its widths as they are now.
  function plan(t) {
    const el = t.parentElement;
    if (!el || !t.isConnected || el.closest(SKIP)) return null;
    const rec = mine.get(t);
    const src = rec && rec.to === t.nodeValue ? rec.from : t.nodeValue; // start again from the text as written
    if (!/\S\s+\S/.test(src)) { if (rec) mine.delete(t); return null; }  // a single word
    const safe = src.replace(INITIAL, '$1$2.' + NB);
    let out = safe, b = null;
    const m = isLast(t) ? PAIR.exec(safe) : null;
    if (m && (el.textContent.match(/\S+/g) || []).length >= 3) {
      const cs = getComputedStyle(el);
      if (!cs.whiteSpace || cs.whiteSpace === 'normal') {
        const w1 = m[1].slice(m[1].search(/[^ \t\n\r]+$/)); // the word before, with anything already tied to it
        b = blockOf(el);
        if (b && widthOf(w1 + ' ' + m[2], cs) <= room(b) - SLACK) out = m[1] + NB + m[2] + m[3]; else b = null;
      }
    }
    if (out === t.nodeValue) { if (out === src) mine.delete(t); return null; } // it already says so
    return { t, out, src, safe, b, w: b ? b.clientWidth : 0, s: b ? b.scrollWidth : 0 };
  }
  // every text under a node
  function texts(node, into) {
    if (node.nodeType === 3) { into.add(node); return; }
    if (node.nodeType !== 1 || !node.isConnected || node.closest(SKIP)) return;
    const w = document.createTreeWalker(node, NodeFilter.SHOW_TEXT);
    for (let n = w.nextNode(); n; n = w.nextNode()) if (n.nodeValue.length > 3) into.add(n);
  }
  // all the reading first, then all the writing: the page is laid out once more, not once per text
  function run(nodes) {
    const jobs = [];
    nodes.forEach(t => { const j = plan(t); if (j) jobs.push(j); });
    jobs.forEach(j => { j.t.nodeValue = j.out; });
    // Measuring cannot see everything (an icon sharing the line, say). A tie that made its block spill or grow
    // is taken back.
    const back = jobs.filter(j => j.b && (j.b.clientWidth > j.w || j.b.scrollWidth - j.b.clientWidth > j.s - j.w));
    back.forEach(j => { j.out = j.safe; j.t.nodeValue = j.safe; });
    jobs.forEach(j => { if (j.out !== j.src) mine.set(j.t, { from: j.src, to: j.out }); else mine.delete(j.t); });
    mo.takeRecords(); // those changes were ours
  }
  // from the top: every text back as it was written, then judged again at the widths of the moment
  const all = () => {
    const set = new Set();
    texts(root, set);
    set.forEach(t => { const r = mine.get(t); if (r && r.to === t.nodeValue && r.from !== r.to) t.nodeValue = r.from; });
    run(set);
  };

  const mo = new MutationObserver(recs => {
    const set = new Set();
    recs.forEach(r => {
      if (r.type === 'characterData') { set.add(r.target); return; }
      if (r.type === 'attributes') { texts(r.target, set); return; }
      if (r.target.nodeType === 1 && r.target.closest(SKIP)) return;
      r.addedNodes.forEach(n => texts(n, set));
      // a neighbour arriving or leaving can change which text is the last one
      r.target.childNodes.forEach(n => { if (n.nodeType === 3) set.add(n); });
    });
    if (set.size) run(set);
  });
  mo.observe(root, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ['hidden'] });

  // widths change with the window, and once more when Roboto has arrived
  let timer = 0;
  window.addEventListener('resize', () => { clearTimeout(timer); timer = setTimeout(all, 140); });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(all);
  all();

  window.Tidy = { all };
})();
