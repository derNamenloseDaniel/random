/* made by learn/tools/translate.js from learn/refs.js and learn/tools/de/, do not edit */
/* References in the hints: every city, province, code, river and road a hint names is marked in the text.
   Pointing at one (or tapping it) shows it on the map. Loaded after map-quiz.js, before lesson.js.
   Texts are scanned, nothing has to be marked by hand, except [Name] = the province where a city has the same name.
   Page options: places {name: [x, y]}, alias {name in the text: name on the map}, regions {name: [provinces]}, rivers [names that work without "river"] */
if (GEO) {
  const B = GEO.base, CITY = {}, AREA = {}, RIVER = {}, ROAD = {}, HWY = C.id.includes("viet") || C.country === "Vietnam" ? "QL" : "RN";
  const add = (n, x, y) => { if (n && !CITY[n]) CITY[n] = [x, y]; };
  for (const n in C.places || {}) add(n, ...C.places[n]);
  for (const c of byPop) add(c[0], c[1], c[2]);
  for (const c of CODES) add(city(c), D.towns[c][1], D.towns[c][2]);
  for (const m of [2, 3]) for (const b of GEO.borders[m]) { for (const x of b.x) { add(x[1], ...x[5]); add(x[2], ...x[6]); } for (const t of [...b.n[0], ...b.n[1]]) add(t[0], t[1], t[2]); }
  if (B.area) for (const n in B.area) AREA[n] = B.area[n];
  else for (const c of CODES) for (const n of new Set([name(c), D.towns[c][5]])) if (n && D.r3[c]) AREA[n] = (AREA[n] || "") + D.r3[c].d; // provinces made of 3-digit areas
  for (const n in C.regions || {}) AREA[n] = C.regions[n].map(p => AREA[p]).join("");
  const SHAPE = (window.LEARN_PLACES && _de.places(LEARN_PLACES).all) || {}; for (const n in SHAPE) AREA[n] ||= SHAPE[n].d; // landscapes and neighbors, tools/mentions.py
  for (const [n, d] of B.rivers) if (n) RIVER[n] = d;
  for (const [n, d] of B.roads) ROAD[n] = d;
  const ALIAS = Object.assign(Object.fromEntries(Object.entries(C.short || {}).map(([a, b]) => [b, a])), C.alias), real = n => ALIAS[n] || n;
  const names = [...new Set([...Object.keys(CITY), ...Object.keys(AREA), ...Object.keys(RIVER), ...Object.keys(ALIAS)])].sort((a, b) => b.length - a.length).map(n => n.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|");
  const rx = s => { try { return new RegExp(s, "gu"); } catch { return /(?!)/g; } }; // Safari before 16.4 cannot read it: plain text there
  const RX = rx(`<[^>]*>|\\[([^\\]]+)\\]|\\b(?:${HWY}) ?(\\d+\\w?)\\b|(?<![\\d.,+]|\\d )(\\d{2,4})(?: bis (\\d{3}))?(?![\\d%]|,\\d| \\d)|(?<![\\p{L}\\p{N}])(${names})( province| river)?(?![\\p{L}\\p{N}])`);
  const isCode = c => !!(D.r2[c] || D.r3[c] || D.r4?.[c.slice(0, 3)]?.some(r => r[0] === c));
  const codePath = c => (D.r2[c] || D.r3[c])?.d || D.r4[c.slice(0, 3)].find(r => r[0] === c)[1];

  /* ---- text -> marked text ---- */
  const tag = (type, val, html, style = "") => `<span class="ref ref-${type}" data-ref="${esc(type + "|" + val)}"${style}>${html}</span>`;
  const kinds = (n, tail) => { if (tail === " province" && AREA[n]) return ["p", n]; n = real(n); return tail === " river" && RIVER[n] ? ["r", n] : tail === " province" && AREA[n] ? ["p", n] : CITY[n] ? ["c", CITY[n].join("|") + "|" + n] : AREA[n] ? ["p", n] : (C.rivers || []).includes(n) ? ["r", n] : null; };
  const link = html => html.replace(RX, (all, prov, hwy, code, to, n, tail, at) => {
    if (n && !tail && /\bFluss(es)? $/.test(html.slice(Math.max(0, at - 9), at)) && RIVER[real(n)]) return tag("r", real(n), n); // German puts the word first: "am Fluss Paraná" is the river, not the city
    if (all[0] === "<") return all;
    if (prov) return AREA[prov] ? tag("p", prov, prov) : prov;
    if (hwy) return ROAD[hwy] ? tag("w", hwy, all) : all;
    if (code) { if (!isCode(code)) return all; const l = to ? Object.keys(D.r3).filter(k => k >= code && k <= to) : [code]; return tag("k", l.join(","), all, ` style="--c:${tint(code)}"`); }
    const k = kinds(n, tail); return !k ? all : k[0] === "c" && tail ? tag(...k, n) + tail : tag(...k, n + (tail || ""));
  });
  const towns = html => { const o = []; for (const m of link(html).matchAll(/data-ref="c\|([\d.-]+)\|([\d.-]+)\|([^"]*)">([^<]*)</g)) if (!o.some(t => t[1] === +m[1] && t[2] === +m[2])) o.push([m[4], +m[1], +m[2], m[3]]); return o; }; // [name in the text, x, y, name on the map]

  /* ---- what is pointed at ---- */
  let on = null, home = null, back = 0, mine = false; // home: the view to return to
  const go = v => { mine = true; moveTo(v); mine = false; }, moved = () => { if (!mine) { clearTimeout(back); home = null; } }; // moved by anything else: nothing to return to
  const nums = d => d.match(/-?[\d.]+,-?[\d.]+/g).map(q => q.split(",").map(Number)), cache = {};
  const box = d => cache[d] ||= (() => { // bounds without small islands
    const bs = d.split("M").filter(Boolean).map(nums).map(v => [Math.min(...v.map(q => q[0])), Math.min(...v.map(q => q[1])), Math.max(...v.map(q => q[0])), Math.max(...v.map(q => q[1]))]), size = b => (b[2] - b[0]) * (b[3] - b[1]), top = Math.max(...bs.map(size));
    return bs.filter(b => size(b) >= top * .12).reduce((a, b) => [Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[2], b[2]), Math.max(a[3], b[3])]); })();
  function resolve(e) {
    const [type, a, b, n] = e.dataset.ref.split("|");
    if (type === "c") return {type, x:+a, y:+b, same:[n, C.short?.[n], e.textContent], label:e.textContent, box:[+a, +b, +a, +b]};
    if (type === "k") { const ks = a.split(","), ds = ks.map(codePath); return {type, areas:ks.map((k, i) => [ds[i], tint(k)]), box:ds.map(box).reduce((p, q) => [Math.min(p[0], q[0]), Math.min(p[1], q[1]), Math.max(p[2], q[2]), Math.max(p[3], q[3])]), same:ks, tags:ks.flatMap(k => { const l = (D.r2[k] || D.r3[k])?.l || [D.r4[k.slice(0, 3)].find(r => r[0] === k)[2]]; const v = ks.length === 1 && VIA[k]?.filter(q => q[2]) || []; const near = v.map(o => l.reduce((a, q) => Math.hypot(q[0] - o[0], q[1] - o[1]) < Math.hypot(a[0] - o[0], a[1] - o[1]) ? q : a)); return (v.length > 1 ? [...v.map(q => [q[0], q[1], 99]), ...l.filter(q => !near.includes(q))] : l.filter((q, i) => !i || ks.length === 1)).map(q => [k, ...q]); })}; /* a code in several parts: its number on each */ }
    if (type === "p") { const d = AREA[a], q = B.provs.find(p => p[0] === a), c = box(d), at = SHAPE[a] ? [SHAPE[a].x, SHAPE[a].y] : q && B.area ? [q[1], q[2]] : [(c[0] + c[2]) / 2, (c[1] + c[3]) / 2]; return {type, areas:[[d, null]], box:c, same:[a, a.toUpperCase(), SHAPE[a]?.n], tags:[[SHAPE[a]?.n || a, ...at]]}; }
    const d = type === "r" ? RIVER[a] : ROAD[a]; return {type, line:d, box:box(d), same:type === "w" ? [a] : [], label:type === "w" ? e.textContent : `Fluss ${a}`.replace(/River river$/, "Fluss")};
  }
  const rect = (v = V) => [-v.x / v.s, -v.y / v.s, (map.clientWidth - v.x) / v.s, (map.clientHeight - v.y) / v.s];
  function seen(t, v) {
    const r = rect(v), m = 24 / v.s; if (t.type === "c") return t.x > r[0] + m && t.x < r[2] - m && t.y > r[1] + m && t.y < r[3] - m;
    if (t.line) return nums(t.line).filter(q => q[0] > r[0] + m && q[0] < r[2] - m && q[1] > r[1] + m && q[1] < r[3] - m).length > 2;
    const w = Math.min(t.box[2], r[2]) - Math.max(t.box[0], r[0]), h = Math.min(t.box[3], r[3]) - Math.max(t.box[1], r[1]); return w > 0 && h > 0 && w * h > .4 * Math.min((t.box[2] - t.box[0]) * (t.box[3] - t.box[1]), (r[2] - r[0]) * (r[3] - r[1]));
  }
  /* one code whose area can be pointed at on the map: the text does exactly what the area itself does, nothing is drawn here */
  const asArea = t => { const k = t.type === "k" && t.same.length === 1 && t.same[0]; return k && REG[mode][k] && !guide && !isPure() && (lesson ? !lesson.test && lesson.on.includes(k) : !live() && !picking() && !!shown) ? k : null; };
  const light = (k, v, e) => { if (lesson) { if (v || lesson.hov === k) lesson.point(v ? k : e.closest("[data-row]:hover")?.dataset.row); /* back on its row */ } else cls(k, "hot", v); };
  function point(e) {
    clearTimeout(back); if (on?.e === e) return; if (on) { on.e.classList.remove("on"); if (on.as) light(on.as, false, on.e); } on = {e, ...resolve(e)}; on.as = asArea(on); on.four = mode === 3 && on.type === "k" && !on.same[1] && on.same[0].length === 4 && D.r4?.[on.same[0].slice(0, 3)] ? on.same[0] : null; e.classList.add("on");
    const st = $("#stage").classList; st.toggle("spot-area", !!on.areas && !on.as && !on.four); st.toggle("spot", !on.as && !on.four); st.toggle("aside", !!on.as); if (on.as) light(on.as, true);
    const v0 = goal || V; if (!seen(on, v0)) { // zoom out just far enough to take it in, and return afterwards
      home ||= {...v0}; const r = rect(v0), f = D.fit, t = on.box, m = 42 / v0.s, v = [Math.max(r[0], Math.min(f[0], t[0])), Math.max(r[1], Math.min(f[1], t[1])), Math.min(r[2], Math.max(f[2], t[2])), Math.min(r[3], Math.max(f[3], t[3]))];
      go(fitted([Math.min(v[0], t[0] - m), Math.min(v[1], t[1] - m), Math.max(v[2], t[2] + m), Math.max(v[3], t[3] + m)], v0.s));
    } else if (!lesson || !on.as) paint(); // the lesson has drawn it already
    if (narrow() && !lesson) { // bring the map into view, the text stays on screen
      const b = map.getBoundingClientRect(); const up = Math.min(-b.top, innerHeight - 60 - e.getBoundingClientRect().bottom); if (up > 0) scrollBy({top:-up, behavior:calm.matches ? "auto" : "smooth"}); }
  }
  function leave(now) {
    if (!on) return; const {as:k, e} = on; e.classList.remove("on"); on = null; if (k) light(k, false, e); $("#stage").classList.remove("spot", "spot-area", "aside"); paint();
    clearTimeout(back); if (home) back = setTimeout(() => { const h = home; home = null; if (h) go(h); }, now ? 0 : 160);
  }
  const at = e => e.target.closest?.("[data-ref]");
  let tapped = -1e4; document.addEventListener("pointerdown", e => { tapped = e.pointerType === "touch" ? performance.now() : -1e4; }, true); // a tap can scroll the map into view. Some browsers then tell of a mouse where the finger was, it is no leaving either
  document.addEventListener("pointerover", e => { if (e.pointerType === "touch" || performance.now() - tapped < 1200) return; const r = at(e); if (r) point(r); else leave(); }, true); // before the map hears of it: first the old place goes, then the new one comes
  document.addEventListener("click", e => { const r = at(e); if (e.pointerType !== "touch") return; if (r?.matches(".ref") && on?.e !== r) point(r); else leave(); }, true);
  document.addEventListener("pointerleave", e => { if (e.pointerType !== "touch") leave(); }); // a lifted finger is no leaving

  const inside = (x, y, t, f, s) => { const r = rect(), w = (t.length * f * .32 + 8) / s, h = f / s; return [Math.max(r[0] + w, Math.min(r[2] - w, x)), Math.max(r[1] + h, Math.min(r[3] - h, y)) + f * .35 / s]; }; // the middle of a name, never cut off at the edge
  function drawSpot(p, s) {
    if (p !== panes[0]) return; if (on && !on.e.isConnected) { if (on.as) cls(on.as, "hot", false); on = home = null; $("#stage").classList.remove("spot", "spot-area", "aside"); } // the text is gone: the map has moved on as well
    if (!on || on.as || on.four) return; const g = p.gT, put = (x, y, t, f, a = "middle") => { const e = el("text", {x, y, class:"sp-t", "font-size":f / s, "stroke-width":4.5 / s, "text-anchor":a}, g); e.textContent = t; };
    for (const e of view.querySelectorAll("text")) if (on.same.includes(e.dataset.n || e.textContent) || (on.type === "p" && on.same[1].split(" ").includes(e.textContent) && e.classList.contains("b-big"))) e.style.visibility = "hidden"; // written once, bigger
    if (on.type === "k") for (const e of view.querySelectorAll(".lab.four")) e.classList.toggle("own", on.same.includes(e.textContent.slice(0, 3))); // its 4-digit codes stay readable
    if (on.areas) {
      for (const [d, c] of on.areas) { const e = el("path", {d, class:"sp-a" + (c ? "" : " whole")}, p.gB); if (c) e.style.fill = c; }
      for (const c of ["back", ""]) for (const [d] of on.areas) el("path", {d, class:"sp-l " + c}, p.gB);
      const f = on.type === "p" ? 17 : on.tags.length > 1 ? 15 : 20; for (const [t, x, y, r] of on.tags) { const small = on.tags.length > 1 && on.same.length === 1 && r * s < 13; put(...inside(x, small ? y + (r + 12 / s) : y, t, small ? 14 : f, s), t, small ? 14 : f); } /* a tiny part: below it, not on top */
    } else if (on.line) {
      for (const c of ["back", ""]) el("path", {d:on.line, class:"sp-l " + c}, g);
      const r = rect(), m = 50 / s, v = nums(on.line).filter(q => q[0] > r[0] + m && q[0] < r[2] - m && q[1] > r[1] + m && q[1] < r[3] - m), q = v[v.length >> 1]; if (q) put(...inside(q[0], q[1] - 17 / s, on.label, 15, s), on.label, 15);
    } else {
      const w = on.label.length * 9 + 30, r = rect(), left = (r[2] - on.x) * s < w, tight = left && (on.x - r[0]) * s < w; el("circle", {cx:on.x, cy:on.y, r:15 / s, class:"sp-r"}, g); el("circle", {cx:on.x, cy:on.y, r:5.5 / s, class:"sp-d"}, g);
      if (tight) /* no room on either side: above it */ put(...inside(on.x, on.y + (on.y - 34 / s > r[1] ? -26 : 26) / s, on.label, 16.5, s), on.label, 16.5);
      else put(on.x + (left ? -20 : 20) / s, on.y + 5.5 / s, on.label, 16.5, left ? "end" : "start");
    }
  }
  const codeAt = (x, y) => Object.keys(D.r2).find(k => hit.isPointInPath(new Path2D(D.r2[k].d), x, y));
  const again = () => { const e = on?.e; if (e?.isConnected) { on = null; point(e); } }; // the map got a new size: keep the place in view
  Object.assign(refs, {code:() => on?.as || null, four:() => on?.four || null, inside, link, moved, again, towns, codeAt, draw:drawSpot, prov:n => AREA[n] ? tag("p", n, esc(n)) : esc(n), river:n => RIVER[n] ? tag("r", n, esc(n)) : esc(n), town:(n, x, y) => tag("c", `${x}|${y}|${n}`, esc(n))});
  for (const e of [...$("#read").children]) if (e.tagName !== "SUMMARY") e.outerHTML = link(e.outerHTML); // how to read a number: the code and the town of the example, too
}
