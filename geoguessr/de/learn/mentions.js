/* made by learn/tools/translate.js from learn/mentions.js and learn/tools/de/, do not edit */
/* Mentions: every place, code and road a text names is marked in it. Pointing at one (or tapping it) shows it on the map.
   Loaded after quiz.js and learn/places/<key>.js (built by tools/mentions.py), before teach.js. The twin for the 3-digit maps is refs.js, both share the styles in picker.css.
   Places (LEARN_PLACES): {all: {name: place}, at: {"layer/", "layer/item" or "layer/item/row": {name: place}}, no: [phrases that are no place]} */
(() => {
  const P = _de.places(window.LEARN_PLACES || {all:{}, at:{}}), NUM = l => (C.layers.find(q => q.id === l) || {}).ask === "number", KEYS = l => Object.keys(D.layers[l]?.items || {}), ROADS = C.layers.some(l => l.shield && Object.values(D.layers[l.id].items).some(v => v.line));
  const has = f => !!D.layers[kindOf(f)]?.items[keyOf(f)], safe = n => esc(n).replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), NO = new Set((P.no || []).map(esc));
  const list = [...new Set([...Object.keys(P.all), ...Object.values(P.at).flatMap(Object.keys), ...(P.no || [])])].sort((a, b) => b.length - a.length).map(safe).join("|") || "(?!)";
  const PLAIN = "(?! (?:Ziffern?|auf einmal|Bundesstaaten|Bundesländer|Provinzen|Vorwahlen|Länder|Gebiete|zusammen|Teile|weitere|Minuten)\\b)(?!%|[.,]?\\d| \\d|–)";
  const rx = s => { try { return new RegExp(s, "gu"); } catch { return /(?!)/g; } }; // Safari before 16.4 cannot read it: plain text there
  const RX = rx(`<a\\b[\\s\\S]*?</a>|<figure class="shot"[\\s\\S]*?</figure>|<svg[\\s\\S]*?</svg>|<[^>]*>|&[a-z]+;|(?<![\\p{L}\\p{N}-])(I-|US |N|R)(\\d{1,3})(?: bis \\1?(\\d{1,3}))?(?![\\p{L}\\p{N}])|(?<![\\p{L}\\p{N}.,+%–-]|\\d |Route )(\\d{1,4})(x?)(?: bis (\\d{1,4}))?${PLAIN}(?![\\p{L}\\p{N}])|(?<![\\p{L}\\p{N}])(${list})(?: \\(0\\d+\\))?(?![\\p{L}\\p{N}])|(?<![\\p{L}\\p{N}])([NR])<mark>(\\d)</mark>(\\d\\d?)(?!\\d)`); // the last one: R565 with the first digit marked

  /* ---- text -> marked text ---- */
  const tag = (kind, ref, html, style = "") => `<span class="ref ref-${kind}" data-ref="${esc(ref)}"${style}>${html}</span>`;
  const items = fs => fs.map(f => "=" + f).join(" "), kind = p => typeof p === "string" ? itemOf(p.split(" ")[0]).d ? "p" : "w" : p.l ? "r" : p.d || p.length > 2 ? "p" : "c";
  const colour = f => kindOf(f) === cur && !roads ? ` style="--c:${paper(keyOf(f))}${inkOn(keyOf(f)) ? ";color:" + inkOn(keyOf(f)) : ""}"` : ' style="--c:var(--mark)"';
  const road = (pre, n) => (pre === "I-" ? ["is"] : pre === "US " ? ["us"] : pre === "N" ? ["n"] : ["r", "r3"]).map(l => l + "/" + n).find(has);
  function numbers(n, x, to, l) { // the codes a number in a text stands for: 42, 042, "42 to 46", "51x"
    const bare = n.replace(/^0/, "");
    for (const q of new Set([l, ...C.layers.map(q => q.id)])) {
      if (!NUM(q) || q !== l && bare.length < 2) continue; const ks = KEYS(q), o = x ? ks.filter(k => k.startsWith(bare) && k !== bare) : to ? ks.filter(k => k.length === bare.length && +k >= +bare && +k <= +to) : ks.filter(k => k === bare || k === n);
      if (o.length) return o.map(k => q + "/" + k);
    }
    return null;
  }
  function link(html, where = cur + "/") { // html: escaped text or HTML. where: see "at" above
    const l = where.slice(0, where.indexOf("/")), here = P.at[where] || {}, bare = ROADS && (l === "is" || l === "us");
    return html.replace(RX, (all, pre, a, b, n, x, to, name, R, d1, d2) => {
      if (R) { const f = ROADS && road(R, d1 + d2); return f ? tag("w", items([f]), all) : all; }
      if (pre) { const f = ROADS && road(pre, a); return f ? tag("w", items(b ? KEYS(kindOf(f)).filter(k => +k >= +a && +k <= +b).map(k => kindOf(f) + "/" + k) : [f]), all) : all; }
      if (n) {
        if (bare && !x) { const fs = (to ? KEYS(l).filter(k => +k >= +n && +k <= +to) : [n]).map(k => l + "/" + k).filter(has); return fs.length ? tag("w", items(fs), all) : all; }
        const fs = numbers(n, x, to, l); return fs ? tag("k", items(fs), all, colour(fs[0])) : all;
      }
      if (!name || NO.has(name)) return all; const p = here[name] || P.all[name]; return p ? tag(kind(p), typeof p === "string" ? items(p.split(" ")) : (here[name] ? where : "") + "@" + name, all) : all;
    });
  }

  /* ---- what is pointed at ---- */
  let on = null, home = null, back = 0, mine = false, g = null, off = []; // home: the view to return to, g: what is drawn, off: the same names on the map, hidden meanwhile
  const go = v => { mine = true; moveTo(v); mine = false; }, moved = () => { if (!mine) { clearTimeout(back); home = null; } }; // moved by anything else: nothing to return to
  const pts = d => (d.match(/-?[\d.]+,-?[\d.]+/g) || []).map(q => q.split(",").map(Number)), memo = {}, mid = d => { const v = pts(d); return v[v.length >> 1]; };
  const join = (a, b) => [Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[2], b[2]), Math.max(a[3], b[3])];
  const box = d => memo[d] ||= (() => { // bounds without small islands
    const bs = d.split("M").filter(Boolean).map(pts).map(v => [Math.min(...v.map(q => q[0])), Math.min(...v.map(q => q[1])), Math.max(...v.map(q => q[0])), Math.max(...v.map(q => q[1]))]), size = b => Math.max(b[2] - b[0], .01) * Math.max(b[3] - b[1], .01), top = Math.max(...bs.map(size)); return bs.filter(b => size(b) >= top * .12).reduce(join); })();
  function resolve(ref, text) { // {areas, lines, round or town, tags: [[text, x, y]], box}
    const t = text.replace(/ \(0\d+\)$/, "");
    if (ref[0] === "=") {
      const fs = ref.split(" ").map(f => f.slice(1)), vs = fs.map(itemOf), name = f => { const v = itemOf(f); return NUM(kindOf(f)) ? as(f, codeOf) : v.line ? as(f, k => digits(k)) : v.n; }, own = fs.length === 1 && /\p{L}/u.test(t);
      const areas = vs.filter(v => v.d).map(v => v.d), lines = vs.filter(v => !v.d).map(v => v.line); return {areas, lines, box:[...areas, ...lines].map(box).reduce(join), tags:fs.length > 24 ? [] : fs.map((f, i) => { const v = vs[i], q = v.d ? v.l[0] : mid(v.line); return [own ? t : name(f), q[0], q[1]]; })};
    }
    if (ref.startsWith("c|")) { const [, x, y, n] = ref.split("|"); return {town:[+x, +y], tags:[[n, +x, +y]], box:[+x, +y, +x, +y]}; }
    const i = ref.indexOf("@"), p = (i ? P.at[ref.slice(0, i)] : P.all)[ref.slice(i + 1)];
    if (p.d || p.l) return {areas:p.d ? [p.d] : [], lines:p.l ? [p.l] : [], tags:[[t, p.x, p.y]], box:box(p.d || p.l)}; const [x, y, r = 0] = p; return {[r ? "round" : "town"]:p, tags:[[t, x, y]], box:[x - r, y - r, x + r, y + r]};
  }
  const rect = (v = V) => [-v.x / v.s, -v.y / v.s, (map.clientWidth - v.x) / v.s, (map.clientHeight - v.y) / v.s], within = (q, r, m) => q[0] > r[0] + m && q[0] < r[2] - m && q[1] > r[1] + m && q[1] < r[3] - m;
  function near(b) { const f = join(VIEW, D.fit), w = (f[2] - f[0]) * .06, h = (f[3] - f[1]) * .06, c = [Math.max(b[0], f[0] - w), Math.max(b[1], f[1] - h), Math.min(b[2], f[2] + w), Math.min(b[3], f[3] + h)]; return c[2] >= c[0] && c[3] >= c[1] ? c : null; } // an ocean or a neighbor: only the part beside the country
  function seen(t, v) {
    const r = rect(v), m = 24 / v.s, b = near(t.box); if (!b) return true; if (t.town) return within(b, r, m);
    if (t.lines?.length && !t.areas.length) { const q = t.lines.flatMap(pts); return q.filter(q => within(q, r, m)).length > Math.min(2, q.length - 1); }
    const w = Math.min(b[2], r[2]) - Math.max(b[0], r[0]), h = Math.min(b[3], r[3]) - Math.max(b[1], r[1]); return w > 0 && h > 0 && w * h > .4 * Math.min((b[2] - b[0]) * (b[3] - b[1]), (r[2] - r[0]) * (r[3] - r[1]));
  }
  function point(e) {
    clearTimeout(back); if (on?.e === e) return; clear(); on = {e, ...resolve(e.dataset.ref, e.textContent)}; e.classList.add("on"); $("#stage").classList.add("spot");
    const v0 = goal || V; if (!seen(on, v0)) { // zoom out just far enough to take it in, and return afterwards
      home ||= {...v0}; const b = near(on.box), m = 46 / v0.s, r = rect(v0), t = fitted(join([Math.max(r[0], VIEW[0]), Math.max(r[1], VIEW[1]), Math.min(r[2], VIEW[2]), Math.min(r[3], VIEW[3])], [b[0] - m, b[1] - m, b[2] + m, b[3] + m]));
      if (t.s > v0.s) { const w = map.clientWidth / 2, h = map.clientHeight / 2, x = (w - t.x) / t.s, y = (h - t.y) / t.s; t.s = v0.s; t.x = w - x * t.s; t.y = h - y * t.s; } go(t);
    }
    paint(); if (narrow() && !lesson) { const b = map.getBoundingClientRect(), up = Math.min(-b.top, innerHeight - 60 - e.getBoundingClientRect().bottom); if (up > 0) scrollBy({top:-up, behavior:calm.matches ? "auto" : "smooth"}); } // the map comes into view, the text stays
  }
  function clear() { if (!on) return; on.e.classList.remove("on"); on = null; g?.remove(); g = null; for (const e of off) e.style.visibility = ""; off = []; $("#stage").classList.remove("spot"); }
  function leave() { if (!on) return; clear(); clearTimeout(back); if (home) back = setTimeout(() => { const h = home; home = null; if (h) go(h); }, 160); }
  const at = e => e.target.closest?.("[data-ref]");
  let tapped = -1e4; document.addEventListener("pointerdown", e => { tapped = e.pointerType === "touch" ? performance.now() : -1e4; }, true); // a tap can scroll the map into view. Some browsers then tell of a mouse where the finger was, it is no leaving either (as in refs.js)
  document.addEventListener("pointerover", e => { if (e.pointerType === "touch" || performance.now() - tapped < 1200) return; const r = at(e); if (r) point(r); else leave(); }, true);
  document.addEventListener("click", e => { if (e.pointerType !== "touch") return; const r = at(e); if (r?.matches(".ref") && on?.e !== r) point(r); else leave(); }, true);
  document.addEventListener("pointerleave", e => { if (e.pointerType !== "touch") leave(); }); // a lifted finger is no leaving

  function draw() {
    if (!on) return; if (!on.e.isConnected) { clear(); home = null; return; } // the text is gone, the map has moved on as well
    const s = V.s, r = rect(); g?.remove(); g = el("g", {class:"spots", transform:view.getAttribute("transform")}, map); /* above all labels */ for (const e of off) e.style.visibility = ""; off = [];
    const inside = (x, y, t, f) => { const w = (wide(t, f) / 2 + 6) / s, h = f / s; return [Math.max(r[0] + w, Math.min(r[2] - w, x)), Math.max(r[1] + h, Math.min(r[3] - h, y)) + f * .35 / s]; };
    const put = (x, y, t, f, a = "middle") => { el("text", {x, y, class:"sp-t", "font-size":f / s, "stroke-width":4.5 / s, "text-anchor":a}, g).textContent = t; };
    const names = new Set(on.tags.map(t => t[0])); if (on.town) for (const c of [...CITIES, ...SMALL]) if (Math.hypot(c[1] - on.town[0], c[2] - on.town[1]) < 1.5) names.add(c[0]); /* its newer name */ for (const e of map.querySelectorAll("text")) if (!g.contains(e) && names.has(e.dataset.n || e.textContent)) { e.style.visibility = "hidden"; off.push(e); } // written once, bigger
    if (on.town) {
      const [x, y] = on.town, t = on.tags[0][0], w = wide(t, 16.5) + 30, left = (r[2] - x) * s < w, tight = left && (x - r[0]) * s < w; el("circle", {cx:x, cy:y, r:15 / s, class:"sp-r"}, g); el("circle", {cx:x, cy:y, r:5.5 / s, class:"sp-d"}, g);
      if (tight) put(...inside(x, y + (y - 34 / s > r[1] ? -26 : 26) / s, t, 16.5), t, 16.5); else put(x + (left ? -20 : 20) / s, y + 5.5 / s, t, 16.5, left ? "end" : "start"); return;
    }
    for (const d of on.areas || []) el("path", {d, class:"sp-a whole"}, g); for (const c of ["back", ""]) for (const d of [...(on.areas || []), ...(on.lines || [])]) el("path", {d, class:"sp-l " + c}, g);
    if (on.round) for (const c of ["sp-a whole", "sp-l back", "sp-l"]) el("circle", {cx:on.round[0], cy:on.round[1], r:Math.max(on.round[2], 12 / s), class:c}, g);
    const lined = !on.areas?.length && !on.round, f = on.tags.length > 6 ? 13 : on.tags.length > 1 ? 15 : 17;
    const beside = ([x, y], v, t) => { // the name of a line: above it, right, left or below, where it covers the least of it
      const w = wide(t, f) / 2 + 12, on = (a, b) => v.reduce((n, p, i) => { const q = v[i + 1] || p; for (let j = 0; j < 8; j++) if (Math.abs(p[0] + (q[0] - p[0]) * j / 8 - a) * s < w - 6 && Math.abs(p[1] + (q[1] - p[1]) * j / 8 - b + f * .35 / s) * s < f * .75) n++; return n; }, 0);
      return [[0, -17], [w, 0], [-w, 0], [0, 25]].map(([a, b]) => inside(x + a / s, y + b / s, t, f)).map(p => [p, on(...p)]).reduce((m, p) => p[1] < m[1] ? p : m)[0];
    };
    for (let [t, x, y] of on.tags) { if (lined && on.lines.length === 1) { const v = pts(on.lines[0]).filter(q => within(q, r, 40 / s)), q = v[v.length >> 1]; if (q) { put(...beside(q, v, t), t, f); continue; } } put(...inside(x, y - (lined ? 17 / s : 0), t, f), t, f); }
  }

  const PLACELESS = /^(Postal codes?|Postal code|Phone codes?|Phone|Since 2017|Plates|Other plates)$/, town = (c, t = c[0]) => tag("c", `c|${c[1]}|${c[2]}|${t}`, esc(t));
  Object.assign(refs, {link, moved, draw, town, text:(t, where) => link(esc(t), where), items:(fs, t) => tag(kind(fs[0]), items(fs), esc(t)), group:fs => ` data-ref="${esc(items(fs))}"`,
    row:(k, r, t) => PLACELESS.test(r) ? esc(t) : r === "Official capital" && I[k].city ? town(I[k].city, t) : link(esc(t), `${full(k)}/${r}`)});
  const read = $("#read"); if (read && typeof fillRead === "function") { delete read.dataset.of; fillRead(); } else if (read) for (const e of [...read.children]) if (e.tagName !== "SUMMARY") e.outerHTML = link(e.outerHTML, "/");
  if (shown) { const k = shown; shown = null; show(k); }
})();
