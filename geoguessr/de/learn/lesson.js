/* made by learn/tools/translate.js from learn/lesson.js and learn/tools/de/, do not edit */
/* "Teach me": a guided lesson. It starts as a dialog in the middle and then moves beside the map, which shows what the text is about.
   The slides are in LEARN.lesson of each page:
   read:1 = how to read a number, first:[[digit, text, color hue]] = small map of the first digit, keys = a group of 2-digit areas (near = cities just outside, to see where the border is),
   all:2 or all:3 = every 2-digit or 3-digit area at once, road:[[code, city]] = road map, about:code = how 3 digits work, shown with that area (rows [[word, text]]; once read, the chapter starts after it), zones:[codes] = patterns of the 3rd digit (families.steps: a scattered area in small steps, see TEACH.md), trail:[[code, text]] = one number step by step, end:1 = last slide.
   Uses the map of map-quiz.js, which asks `lesson` what to draw while a lesson is open. */
if (C.lesson) (() => {
  const S = C.lesson, box = document.createElement("div"), back = document.createElement("div"), header = $("header"), side = $("aside"), stage = $("#stage");
  back.id = "tback"; box.id = "teach"; box.hidden = back.hidden = true; box.setAttribute("role", "dialog"); box.setAttribute("aria-labelledby", "tt"); document.body.append(back, box);
  const mid = s => !!(s.read || s.first || s.end), num = (c, m, f) => f.replace("{}", `<mark>${c.slice(0, m)}</mark>${c.slice(m)}`), town = k => byKey[3][k] ? byKey[3][k][0] : byKey[2][k][0];
  const row = (k, t, hue) => `<button class="trow" data-row="${k}"><b style="background:${hue === undefined ? tint(k) : `hsl(${hue} 68% 70%)`}">${k}</b><span>${refs.link(t)}</span></button>`;
  let i = 0, sub = 0, bite = 0, bitten = null, zone = null, zoneOpen = true, before = null, timer = 0, hard = store.get("lessonroad", false), real = false; // hard: the exercises use the real map, without the areas. real: this slide shows it, a look at how it is in the game

  /* ---- what the map shows ---- */
  const boxOf = ks => ks.map(core).reduce((a, b) => [Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[2], b[2]), Math.max(a[3], b[3])]);
  function look(m, ks, o = {}) { // mode, highlighted codes (null = all), options: road, towns, fit, pick
    lesson.labels = lesson.on = ks || Object.keys(m === 2 ? D.r2 : D.r3); lesson.towns = o.towns || []; lesson.few = o.few; lesson.four = o.four; lesson.near = o.near || []; lesson.fit = o.fit; lesson.also = refs.towns(o.text || ""); blind = real && !o.road;
    if (m !== mode) setMode(m); if (road !== (real || !!o.road)) setRoad(real || !!o.road); else looks();
    point(null); clearCls("good", "bad", "target", "asked", "done"); for (const k in REG[m]) cls(k, "dim", !!ks && !ks.includes(k));
    document.querySelectorAll(".subs .pick").forEach(e => e.classList.remove("pick")); if (o.pick) document.querySelectorAll(`.subs [data-c="${o.pick}"]`).forEach(e => e.classList.add("pick"));
    recolour(); lesson.refit();
  }
  /* one area is pointed at, on the map or in the list: the others step back, its number grows, its cities stay */
  function point(k) {
    k = k || null; if (k === lesson.hov) return; lesson.hov = k; clearCls("hot"); if (k) cls(k, "hot"); if (real && !lesson.test) { lesson.labels = k ? [k] : []; paint(); }
    stage.classList.toggle("point", !!k); box.querySelectorAll("[data-row]").forEach(e => e.classList.toggle("on", e.dataset.row === k)); box.querySelectorAll(".wn").forEach(e => e.classList.toggle("at", e.textContent === k)); lit(true);
  }
  function lit(fresh) { // also after every repaint, for example while zooming
    const p = panes[0], k = lesson.hov; view.querySelectorAll(".halo,.extra").forEach(e => e.remove()); view.querySelectorAll("[data-of]").forEach(e => e.classList.remove("up", "pop")); if (!k) return;
    if (REG[mode][k]) p.gB.prepend(el("path", {d:REG[mode][k].d, class:"halo"})); // in front of the neighbors, behind all names
    const r = view.querySelector(`.r[data-k="${k}"]`); if (r) p.gB.querySelectorAll(".b-big.in").forEach(e => e.classList.toggle("up", r.isPointInFill(new DOMPoint(+e.getAttribute("x"), +e.getAttribute("y"))))); // province names
    view.querySelectorAll(`[data-of="${k}"]`).forEach(e => { e.classList.add("up"); if (!e.classList.contains("lab") || e.classList.contains("four")) return; const f = e.getAttribute("font-size") * p.s, g = Math.max(1.3, 19 / f), l = REG[mode][k]?.l || [], x = +e.getAttribute("x"), y = +e.getAttribute("y"), r = l.length > 1 && gapsOf(k).some(q => q[2] * p.s < 26 && Math.hypot(q[0] - x, q[1] - y) * p.s < 45) && l.reduce((a, b) => Math.hypot(a[0] - x, a[1] - y) < Math.hypot(b[0] - x, b[1] - y) ? a : b)[2]; e.style.setProperty("--g", r ? Math.min(g, Math.max(1, r * p.s / .9 / f)) : g); /* beside another place of the same number it grows only as far as its own place is wide: the gap stays visible */ p.gT.append(e); e.classList.toggle("pop", !!fresh); });
    if (!REG[mode][k] || lesson.test) return; const l = REG[mode][k].l, parts = REG[mode][k].d.split("M").filter(Boolean).map(d => new Path2D("M" + d)), at = [...view.querySelectorAll(`.lab[data-of="${k}"]:not(.four)`)].map(e => [+e.getAttribute("x"), +e.getAttribute("y")]); // every part of it shows the number
    const write = (x, y, f) => { const e = el("text", {x, y, class:"lab up extra", "font-size":f / p.s, "stroke-width":3 / p.s}, p.gT); e.textContent = k; e.style.setProperty("--g", 1); e.setAttribute("data-of", k); at.push([x, y]); };
    for (const [x, y, r] of l) if (p.sees(x, y) && !at.some(q => Math.hypot(q[0] - x, q[1] - y) * p.s < 36 || parts.some(a => ctx.isPointInPath(a, x, y) && ctx.isPointInPath(a, ...q)))) write(x, r * p.s < 13 ? y + r + 12 / p.s : y, 16);
    if (!at.length) write(...refs.inside(l[0][0], l[0][1], k, 19, p.s).map((v, i) => i ? v - 6.6 / p.s : v), 19); // zoomed in past its number
    if (!road) moreTowns(p, p.s, [...new Set([...mode === 3 ? partTowns([k]) : [], ...[...byKey[mode][k]].sort((a, b) => D.towns[b][3] - D.towns[a][3])])], Math.max(4, l.length), {k}); // its main towns, one in each place first: there while it is pointed at, not bold
  }
  const free1 = (k, e) => k && !e.target.classList.contains("dim") && !(road && lesson.test) ? k : null;
  const marks = (ks, n) => MARKS.filter(m => ks.includes(m.k) && m.i < n).map(m => m.c[0]); // cities to remember, most important first
  const more = (l, text) => { const has = new Set(l.map(c => D.towns[c] ? city(c) : c)); return [...l, ...refs.towns(text).map(t => t[3]).filter(n => baseCity[n] && !has.has(n))]; }; // and every city the text names
  const roomy = (l, ks) => { const [x0, y0, x1, y1] = ks.map(k => D.r3[k].b).reduce((a, b) => [Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[2], b[2]), Math.max(a[3], b[3])]), s = Math.min(map.clientWidth / (x1 - x0), map.clientHeight / (y1 - y0)), far = (a, x, y, dx, dy) => a.every(q => Math.abs(q[0] - x) * s > dx || Math.abs(q[1] - y) * s > dy), nums = ks.flatMap(k => D.r3[k].l), big = bigOf(zone), at = []; return l.filter(c => { const [, x, y] = D.towns[c] || baseCity[c], ok = far(at, x, y, 74, 17) && (big.includes(c) || far(nums, x, y, 16, 9)); if (ok) at.push([x, y]); return ok; }); }; // on a phone: only the towns with room for the name, the most important first. The others light up when the text is tapped
  /* a number in several places: the biggest town of each place. A town counts if the way from the number to it stays inside the area */
  const ctx = document.createElement("canvas").getContext("2d"), partTowns = ks => ks.flatMap(k => {
    const l = D.r3[k].l, area = l.length > 1 && new Path2D(D.r3[k].d); if (!area) return []; const all = (D.r4?.[k] || []).map(r => r[0]).filter(c => D.towns[c]).sort((a, b) => D.towns[b][3] - D.towns[a][3]);
    return l.map(([x, y]) => all.find(c => { const [, u, v] = D.towns[c]; let n = 0; for (let j = 0; j < 20; j++) n += ctx.isPointInPath(area, x + (u - x) * j / 20, y + (v - y) * j / 20); return n > 17; })).filter(c => c && !ks.some(q => town(q) === c)); });
  const zoneKeys = z => Object.keys(D.r3).filter(k => fam(k) === z);
  /* steps inside an area: {t, clean:1} only the shades, {t, keys, rows, tip} a few codes, the last one is the whole area. halves: [[name, codes], ...] = the exercises before the whole area */
  const bitesOf = z => FAM[z]?.steps, biteNow = () => S[i].zones && bitesOf(zone)?.[bite] || null, learnt = z => store.get("halves", {})[z] || [], halvesOf = z => FAM[z].halves.map(h => [h[0], h[1].split(" ")]), bitesFor = n => { const ks = halvesOf(zone)[n][1]; return bitesOf(zone).findLastIndex(x => x.keys?.some(k => ks.includes(k))); }; // the last step that explains this half
  const firstBite = z => rightOf(zoneKeys(z)) === zoneKeys(z).length ? bitesOf(z).length - 1 : Math.min(bitesOf(z).length - 1, store.get("bite", {})[z] || 0); // go on where it stopped
  const goBite = n => { bite = n; zoneOpen = !n; store.set("bite", {...store.get("bite", {}), [zone]:n}); slide(i); };
  const half = n => { const l = halvesOf(zone); if (n === l.length) { if (bite !== bitesOf(zone).length - 1) goBite(bitesOf(zone).length - 1); practise(partNow()); } else { if (bite !== bitesFor(n)) goBite(bitesFor(n)); practise(1, n); } };
  const halfRow = () => { const l = halvesOf(zone), all = zoneKeys(zone), r = rightOf(all), at = l.findIndex((h, n) => bite === bitesFor(n)), now = bite === bitesOf(zone).length - 1 ? l.length : at, b = (n, t, k, ok, some) => `<button type="button" data-half="${n}"${n === l.length ? ' id="ty"' : ""} class="${n === now ? "go" : ""}${ok ? " ok" : some ? " some" : ""}">${t}<small>${ok ? "✓ alles richtig" : n < l.length ? `${k} Vorwahlen` : `Teil ${partNow()}`}</small></button>`; return `<div class="halves" role="group" aria-label="Quiz"><b>Quiz</b>${l.map((h, n) => b(n, h[0], h[1].length, learnt(zone).includes(n))).join("")}${b(l.length, "Alle", all.length, r === all.length, r > 0)}</div>`; };
  function scene(ask) { // ask: the codes of a short exercise
    const s = S[i], b = biteNow(); lesson.route = []; lesson.sub = !!s.zones && !b?.keys && !real; if (mid(s)) return;
    if (s.keys) look(2, s.keys, {fit:s.keys, towns:more([...marks(s.keys, 9), ...(s.near || [])], s.html + s.rows.join("; ")), near:s.near, text:s.html + s.rows.join("; ")});
    else if (s.all) look(s.all, null, {towns:"auto"}); // auto: more cities when zoomed in
    else if (s.road) { look(2, null, {road:true, towns:s.road.map(r => r[1])}); lesson.labels = s.road.map(r => r[0]); paint(); }
    else if (b?.keys) { const ks = ask || b.keys, text = b.rows.join("; ") + " " + (b.tip || "") + " " + b.keys.filter(k => FOUR[k] && far4(k)).map(say4).join(". "); look(3, ks, {fit:ks, towns:more([...new Set([...ks.map(town), ...partTowns(ks)])], text), text}); lesson.route = ask ? [] : linesOf(zone).filter(w => w.every(k => ks.includes(k))); paint(); }
    else if (s.zones) { const ks = zoneKeys(zone), text = `${FAM[zone].k} ${text4(ks)}`; look(3, ks, {fit:ks, few:C.learn?.[zone] && !b?.clean ? (l => narrow() ? roomy(l, ks) : l)([...bigOf(zone), ...C.learn[zone].filter(t => !bigOf(zone).some(c => city(c) === t))]) : null, towns:b?.clean ? [] : narrow() ? roomy(more([...new Set([...bigOf(zone), ...partTowns(ks), ...ks.map(town)])], text), ks) : more([...new Set([...bigOf(zone), ...ks.map(town), ...partTowns(ks)])], text), text}); lesson.route = linesOf(zone); paint(); }
    else if (s.about) { const ks = zoneKeys(s.about); look(3, ks, {fit:ks, towns:[...new Set([...bigOf(s.about), ...ks.map(town)])]}); paint(); } // no lines and no 4-digit shades here, see .flat3
    else if (s.trail) { const c = s.trail[sub][0], n = c.length; if (n === 1) look(2, Object.keys(D.r2).filter(k => k[0] === c)); else if (n === 2) look(2, [c], {fit:[c]}); else if (n === 3) look(3, [c], {fit:zoneKeys(c.slice(0, 2)), towns:[town(c)]}); else { const k = c.slice(0, 3); look(3, [k], {fit:[k], towns:[c], pick:c, four:k}); lesson.labels = []; paint(); } }
    if (real) { lesson.labels = []; lesson.route = []; paint(); } // the plain real map: an area and its number come when it is pointed at
    document.body.classList.toggle("flat3", !!s.about); clean();
  }

  /* every 3-digit area at once. What is left is remembered after every answer, for clicking (all3) and writing (all3w) apart: after a break it goes on there, after the round only what was missed is asked. Empty: not begun, or done */
  const all3 = Object.keys(D.r3), key3 = w => w ? "all3w" : "all3", left3 = w => steps().did?.[idOf(S.find(s => s.all === 3)) + (w ? W : "")] ? [] : store.get(key3(w), []).filter(k => D.r3[k]), pool3 = w => { const l = left3(w); return l.length ? l : all3; };
  const label3 = w => { const n = left3(w).length, m = steps().miss?.[idOf(S.find(s => s.all === 3)) + (w ? W : "")]; return !n ? "Probier es" : m && n <= (m[0] || []).length ? `${n} wiederholen` : "Weitermachen"; };

  /* ---- the last try of every step ---- saved under its English title, the same in every language. did = no mistake, miss = what was missed, for each part on its own (1 in order, 2 mixed, 0 without parts, h0 and h1 for the halves of an area) */
  const idOf = s => s.en || s.t, steps = () => store.get("steps", {}), info = s => !(s.first || s.keys || s.all || s.road || s.zones), keysOf = s => s.keys || s.road?.map(r => r[0]) || (s.all === 2 ? Object.keys(D.r2) : s.all === 3 ? all3 : null), allRight = ks => !!ks && rightOf(ks) === ks.length, W = "|w", both = s => !!(s.keys || s.zones || s.all), /* asked both ways: the second exercise marks the area and wants its number, saved under the same id with |w */ wrote = id => !!steps().did?.[id + W], zoneHit = z => !!steps().did?.["z" + z] || allRight(zoneKeys(z)), zoneOk = z => zoneHit(z) && wrote("z" + z), stepHit = s => !!steps().did?.[idOf(s)] || allRight(keysOf(s));
  /* what is done stays done: a mistake in another step or in the quiz does not take it back, only an own try with mistakes does */
  function keep() { const o = steps(), l = S.filter(s => !info(s)).flatMap(s => s.zones ? s.zones.filter(z => allRight(zoneKeys(z))).map(z => "z" + z) : allRight(keysOf(s)) ? [idOf(s)] : []).filter(id => !o.did?.[id]); if (!l.length) return; o.did ||= {}; for (const id of l) o.did[id] = 1; store.set("steps", o); }
  const seen = s => { const q = steps().seen; return q ? !!q[idOf(s)] : S.indexOf(s) < (+[].concat(store.get("step", 0))[0] || 0); }, see = s => { if (seen(s) && steps().seen) return; const o = steps(); o.seen ||= Object.fromEntries(S.filter(seen).map(s => [idOf(s), 1])); o.seen[idOf(s)] = 1; store.set("steps", o); };
  const doneOf = s => info(s) ? seen(s) : s.zones ? s.zones.every(zoneOk) : stepHit(s) && (!both(s) || wrote(idOf(s))), missIn = id => missOf(id) || missOf(id + W), missOf = id => { const q = steps().miss?.[id]; return q ? q[2] || q[0] || q[1] || Object.values(q)[0] || null : null; };
  const badOf = s => s.zones ? s.zones.filter(z => missIn("z" + z) && !zoneOk(z)) : missIn(idOf(s)) ? [s.t] : [], stateOf = s => doneOf(s) ? "ok" : info(s) ? "" : badOf(s).length ? "bad" : seen(s) ? "todo" : "", fine = () => S[i].zones ? zoneOk(zone) : doneOf(S[i]), mild = s => badOf(s).every(z => { const id = s.zones ? "z" + z : idOf(s); return [id, id + W].every(q => !missOf(q) || starOf(q, s) > 1); }), dots = () => stepDots(S.map(s => stateOf(s) === "bad" && mild(s) ? "near" : stateOf(s)), i, S.map(x => esc(x.t)));
  const starIds = s => info(s) ? [] : (s.zones ? s.zones.map(z => "z" + z) : [idOf(s)]).flatMap(id => both(s) ? [id, id + W] : [id]), starOf = (id, s = S[i]) => Math.max(steps().stars?.[id] || 0, steps().did?.[id] || !id.endsWith(W) && allRight(s.zones ? zoneKeys(id.slice(1)) : keysOf(s)) ? 3 : missOf(id) ? 1 : 0), starsOf = ss => ss.reduce(([a, b], s) => starIds(s).reduce(([a, b], id) => [a + starOf(id, s), b + 3], [a, b]), [0, 0]), hereId = () => S[i].zones ? "z" + zone : idOf(S[i]); // see lessonEnd in picker.js
  const whyNow = s => !said && stateOf(s) === "bad" ? (l => !l && s.zones && badOf(s).includes(zone) ? "" : whyBad(l, badOf(s), mild(s)))(!s.zones || badOf(s).includes(zone) ? missIn(s.zones ? "z" + zone : idOf(s)) : null) : "";
  function result(part, names, all = true, id = hereId()) {
    const o = steps(), q = {...o.miss?.[id]}; if (names.length) q[part] = names; else if (part === 0 || part === 2) for (const k in q) delete q[k]; else delete q[part];
    (o.miss ||= {})[id] = q; if (!Object.keys(q).length) delete o.miss[id]; o.did ||= {}; if (part === 0) { if (names.length) delete o.did[id]; else if (all) o.did[id] = 1; } else if (names.length && (part === 1 || part === 2)) delete o.did[id]; store.set("steps", o);
  }
  const bindDots = () => box.querySelectorAll("[data-go]").forEach(e => e.onclick = () => slide(+e.dataset.go));

  /* ---- slides ---- */
  const svgFirst = s => { // the country split by the first digit
    const f = D.fit, hue = Object.fromEntries(s.first.map(r => [r[0], r[2]])), paths = Object.entries(D.r2).filter(([k]) => k !== "11").map(([k, r]) => `<path d="${r.d}" data-d="${k[0]}" style="--h:${hue[k[0]]}"/>`).join("");
    return `<svg id="tmap" viewBox="${f[0] - 12} ${f[1] - 12} ${f[2] + 24} ${f[3] + 24}" role="group" aria-label="${C.country}, geteilt nach der ersten Ziffer">${paths}<g data-d="1" style="--h:${hue[1]}"><circle cx="318" cy="299" r="46" class="hit"/><circle cx="318" cy="299" r="25"/><text x="318" y="299">1</text></g><text x="235" y="185" class="big">3</text><text x="150" y="440" class="big">2</text></svg>`;
  };
  let said = null; // the result of the part that was just finished
  const nextPart = o => partNext(o) || (o.part === 2 && !wrote("z" + zone) ? 3 : 0), scoreIn = (id, ks) => { const m = missOf(id); return {done:steps().did?.[id] || !id.endsWith(W) && allRight(ks) ? ks.length : S[i].all === 3 ? (n => n && ks.length - n)(left3(id.endsWith(W)).length) : m ? Math.max(0, ks.length - m.length) : 0}; };
  const partNow = () => said ? nextPart(said) || 1 : zoneHit(zone) && !wrote("z" + zone) ? 3 : rightOf(zoneKeys(zone), true) === zoneKeys(zone).length && rightOf(zoneKeys(zone)) < zoneKeys(zone).length ? 2 : 1; // what "Try it" starts
  const tabs = s => `<div class="ft tabs" style="--n:${perRow(s.zones.length)}">${s.zones.map(z => { const ok = zoneOk(z); return `<button data-zone="${z}" aria-pressed="${z === zone}"${z === zone ? ` aria-expanded="${zoneOpen}"` : ""}${ok ? ` aria-label="${z}, alles richtig"` : ""} style="--c:${tint(z)}">${z}${ok ? `<i aria-hidden="true">✓</i>` : ""}</button>`; }).join("")}</div>${zoneInfo(zone, zoneOpen)}`;
  const biteHead = b => { const a = bitesOf(zone); return `<div class="bites" role="group" aria-label="Schritte">${a.map((x, n) => `<button data-bite="${n}"${n === bite ? ' aria-current="step"' : ""} title="${esc(x.t)}" aria-label="Schritt ${n + 1}: ${esc(x.t)}">${n === a.length - 1 ? "Alle" : n + 1}</button>`).join("")}</div><h3>${esc(b.t)}</h3>`; };
  function body(s) {
    if (s.read) return `<div class="tcols"><div>${refs.link(C.lead || "")}${$("#read .anat").outerHTML}</div><div>${refs.link(C.intro)}</div></div>`;
    if (s.first) return `<div class="tcols"><div>${svgFirst(s)}</div><div><p>${refs.link(s.html)}</p><div class="trows">${s.first.map(r => row(...r)).join("")}</div><div id="ask" aria-live="polite"></div></div></div>`;
    if (s.end) return `<div class="tend"><p>${s.html}</p><ol>${s.steps.map(x => `<li>${x}</li>`).join("")}</ol><div class="row"><button class="btn main" data-quiz="2">Quiz mit 2 Ziffern starten</button><button class="btn" data-quiz="3">Quiz mit 3 Ziffern</button></div><div class="tplay">${playBtn}</div></div>`;
    if (s.trail) { const c = s.trail[sub][0], full = s.trail.at(-1)[0]; return `<p>${s.html}</p><div class="digits" aria-hidden="true">${[...full].map((d, n) => `<b class="${n < c.length ? "on" : ""}">${d}</b>`).join("")}</div><div class="trows">${s.trail.slice(0, sub + 1).map(([k, t]) => `<p class="step"><b class="code">${k}</b><span>${refs.link(t)}</span></p>`).join("")}</div>`; }
    if (s.about) return `<p>${s.html}</p><p class="codes">${zoneKeys(s.about).map(k => refs.link(k)).join("")}</p><dl class="about">${s.rows.map(([w, t]) => `<dt>${w}</dt><dd>${esc(t)}</dd>`).join("")}</dl><p class="tdone">Weiter so! Dein Fortschritt bleibt gespeichert, auch wenn du mal Pause machst.</p>`;
    const b = biteNow(), steps = b ? biteHead(b) : "";
    if (b && (b.keys || b.clean)) return `${tabs(s)}<div class="hook">${steps}${viewBtns(b.clean ? linesOf(zone).length : linesOf(zone).some(w => w.every(k => b.keys.includes(k))))}${b.html ? `<p>${refs.link(b.html)}</p>` : ""}${b.clean ? `<dl class="parts">${halvesOf(zone).map(([n, ks]) => `<dt>${n}</dt><dd class="codes">${ks.map(k => refs.link(k)).join("")}</dd>`).join("")}</dl>${b.tip ? `<p class="edge">${refs.link(b.tip)}</p>` : ""}` : ""}${b.keys ? `<div class="trows">${b.keys.map((k, n) => row(k, b.rows[n])).join("")}</div>${b.tip ? `<p class="edge"><b>Stell es dir vor</b> ${refs.link(b.tip)}</p>` : ""}` : ""}</div>${(b.keys || []).filter(k => FOUR[k] && far4(k)).map(k => tip4(k)).join("")}<div id="ask" aria-live="polite"></div>`;
    const extra = s.zones ? `${tabs(s)}<div class="hook">${steps}${viewBtns(linesOf(zone).length)}${wayRows(zone)}</div>${list4(zoneKeys(zone))}` : s.road ? `<div class="trows two">${s.road.map(r => row(...r)).join("")}</div>` : s.keys ? `<div class="trows">${s.keys.map((k, n) => row(k, s.rows[n])).join("")}</div>` : "";
    return `${s.html ? `<p>${refs.link(s.html)}</p>` : ""}${extra}${s.zones ? partList([...[true, false].map(r => bestOf(zoneKeys(zone), r)), scoreIn("z" + zone + W, zoneKeys(zone))], zoneKeys(zone).length, said && (said.miss.length || !partNext(said)) ? nextPart(said) : undefined, ["Der Reihe nach", "Gemischt", "Schreiben"]) : s.keys || s.all ? partList([scoreIn(idOf(s), keysOf(s)), scoreIn(idOf(s) + W, keysOf(s))], keysOf(s).length, fine() ? 0 : writeNow(s), ["Anklicken", "Schreiben"]) : ""}<div id="ask" aria-live="polite"></div>`;
  }
  const writeNow = s => stepHit(s) && !wrote(idOf(s)) ? 2 : 1;
  const clean = () => simpleView(!!biteNow()?.clean && !real && !lesson?.test); // only the shades of the third digit and their numbers
  const flap = () => { zoneOpen = !zoneOpen; box.querySelector(".zone").classList.toggle("shut", !zoneOpen); box.querySelectorAll("#zh,[data-zone][aria-pressed=true]").forEach(e => e.setAttribute("aria-expanded", zoneOpen)); };
  const openZone = z => { const zs = S.find(s => s.zones).zones, n = zs.indexOf(z) + 1; return [...zs.slice(n), ...zs.slice(0, Math.max(0, n - 1))].find(z => !zoneOk(z)); }; // the next area that is not all right yet
  const last = () => i === S.length - 1, canTry = s => !!(s.first || s.keys || s.all || s.road || s.zones && !biteNow());
  function slide(to, n = 0) { lessonEnd.close(); keep();
    clearTimeout(timer); clean(); hideLines(false); lesson.test = null; document.body.classList.remove("quiz"); box.classList.remove("asking"); if (to !== i) { real = false; if (box.querySelector("#tt") && info(S[i])) see(S[i]); } if (!info(S[to]) || to === S.length - 1) see(S[to]); i = to; sub = n; const s = S[i]; document.body.classList.toggle("fixed", !!s.road); if (s.zones && !s.zones.includes(zone)) zone = openZone() || s.zones[0]; if (!s.zones) bitten = null; else if (bitten !== zone) { bitten = zone; bite = bitesOf(zone) ? firstBite(zone) : 0; if (bite) zoneOpen = false; }
    hideLines(!!s.zones && quiet(zone)); scene(); // first: colors below depend on the mode
    box.innerHTML = `<div class="ttop"><div class="tdots">${dots()}</div><button class="x" id="tx" aria-label="Lektion schließen" title="Schließen (Esc)">×</button></div>
      <div class="tbody"><h2 id="tt" tabindex="-1">${s.t}${info(s) ? "" : both(s) ? (n => n ? starSum([n, 6]) : "")(starOf(hereId()) + starOf(hereId() + W)) : starOf(hereId()) ? starRow(starOf(hereId())) : ""}</h2>${whyNow(s)}${body(s)}</div>
      <div class="tfoot">${biteNow() ? halfRow() : ""}<button class="btn" id="tb"${i || sub ? "" : " disabled"}>Zurück</button>${canTry(s) ? `<button class="btn try${fine() ? " fine" : ""}" id="ty">${s.all === 3 ? label3(writeNow(s) === 2) : "Probier es"}</button>` : ""}${last() ? "" : `<button class="btn ${canTry(s) && !fine() || biteNow() && bite && (bite === bitesOf(zone).length - 1 || halvesOf(zone).some((h, n) => bite === bitesFor(n))) ? "" : "main"}" id="tn">Weiter</button>`}</div>`;
    tie(box.querySelector(".tabs"), box.querySelector(".zone")); $("#tx").onclick = () => close(); $("#tb").onclick = prev; if ($("#tn")) $("#tn").onclick = next; const part = s.zones ? partNow() : both(s) ? writeNow(s) : 1; if ($("#ty")) $("#ty").onclick = () => practise(part); box.querySelectorAll("[data-half]").forEach(e => e.onclick = () => half(+e.dataset.half)); box.querySelectorAll("[data-part]").forEach(e => e.onclick = () => practise(+e.dataset.part));
    bindDots(); box.querySelectorAll("[data-zone]").forEach(e => e.onclick = v => {
      if (e.dataset.zone === zone) flap(); else { zone = e.dataset.zone; zoneOpen = true; slide(i); box.querySelector(".zone").classList.add("new"); box.querySelector(`[data-zone="${zone}"]`).focus({preventScroll:true}); }
    }); if ($("#zh")) $("#zh").onclick = flap;
    box.querySelectorAll("[data-bite]").forEach(e => e.onclick = () => { goBite(+e.dataset.bite); box.querySelector(".bites [aria-current]").focus({preventScroll:true}); });
    box.querySelectorAll("[data-quiz]").forEach(e => e.onclick = () => { close(); setMode(+e.dataset.quiz); fillSets(); begin(); });
    box.querySelectorAll("[data-row]").forEach(e => { const on = v => { if (lesson.test || v && refs.code()) return; /* a code in the text of the row goes first */ const k = e.dataset.row; if (s.first) box.querySelectorAll("#tmap [data-d]").forEach(p => p.classList.toggle("off", v && p.dataset.d !== k)); else point(v ? k : null); }; e.onpointerenter = e.onfocus = () => on(true); e.onpointerleave = e.onblur = () => on(false); });
    if (s.first) $("#tmap").onclick = e => tap(e.target.closest("[data-d]")?.dataset.d);
    box.querySelectorAll("details").forEach(d => d.ontoggle = () => { if (lesson) place(); });
    if (last()) store.set("taught", 1); store.set("step", i); if (s.zones) store.set("about", 1);
    place(); $("#tt").focus({preventScroll:true});
  }
  /* the chapter is remembered, also when the tab is closed: basics (nothing on the button), 2 digits, 3 digits and beyond. The lesson then starts at its first slide */
  const two = S.findIndex(s => s.keys), three = S.findIndex(s => s.about || s.zones), first3 = () => store.get("about", 0) ? S.findIndex(s => s.zones) : three; // the introduction only as long as nobody went past it
  const chapter = () => { const n = +[].concat(store.get("step", 0))[0] || 0; return n >= three ? [first3(), 3] : n >= two ? [two, 2] : [0, ""]; };
  function button() { const [, t] = chapter(), e = $("#learn"); e.classList.toggle("new", !store.get("taught", 0)); e.querySelector("small")?.remove(); if (t) e.insertAdjacentHTML("beforeend", `<small>(${"x".repeat(t)})</small>`); seatTeach(store.get("taught", 0)); }
  addEventListener("level", e => { if (store.get("step", null) === null) return; store.set("step", e.detail === 3 ? three : two); button(); }); // the switch 2-digit / 3-digit also chooses the chapter, once the lesson was opened
  const next = () => biteNow() && bite < bitesOf(zone).length - 1 ? goBite(bite + 1) : S[i].trail && sub < S[i].trail.length - 1 ? slide(i, sub + 1) : last() || slide(i + 1), prev = () => lesson.test ? (slide(i, sub), $("#ty")?.focus({preventScroll:true})) /* first ends the exercise, the slide stays */ : biteNow() && bite ? goBite(bite - 1) : sub ? slide(i, sub - 1) : i && slide(i - 1, S[i - 1].trail ? S[i - 1].trail.length - 1 : 0);

  /* ---- short exercise: click where the number is from; a missed one comes back ---- */
  function practise(stage = 1, part = null) { // stage: areas with lines have two parts, 1 = in order, 2 = mixed
    const s = S[i], pool = part === null ? null : halvesOf(zone)[part][1]; clearTimeout(timer); hideLines(!!s.zones && quiet(zone)); real = false; if (!s.first) { scene(pool); if (s.road || hard) { blind = true; if (!road) setRoad(true); } document.body.classList.add("quiz"); }
    const write = part === null && both(s) && stage === (s.zones ? 3 : 2), on = s.all === 3 && label3(write) === "Weitermachen", ks = s.first ? s.ask.slice() : s.keys ? s.keys.slice() : s.road ? s.road.map(r => r[0]) : pool ? pool.flatMap(k => [...new Set([town(k), ...partTowns([k])])]).map(c => "=" + c) : s.zones ? zoneKeys(zone) : s.all === 3 ? pool3(write) : Object.keys(D.r2);
    if (!s.zones || pool || write) stage = 0; const row = stage === 1 ? waysOf(zone).flat() : []; lesson.route = [];
    lesson.test = {queue:row.length ? row : mixUp(ks, stage === 2 ? waysOf(zone).flat() : ks, `${i} ${zone} ${part}${write ? " w" : ""}`), write, once:new Set(), green:new Set(on ? all3.filter(k => !ks.includes(k)) : []), n:ks.length, stage, walk:row.length ? [] : null, half:part, done:0, missed:new Set(), key:null, reveal:false}; lesson.labels = []; lesson.four = null; // cities stay: they are what the game shows
    if (!s.first) { looks(); recolour(); } for (const k of lesson.test.green) mark(k, "done"); /* goes on after a break: what was right is still green */ box.classList.add("asking"); $("#ty").hidden = true; ask1();
  }
  function flip() { if (mid(S[i]) || S[i].road || !GEO) return; if (!lesson.test) { const fit = lesson.refit; real = !real; lesson.refit = () => {}; scene(); lesson.refit = fit; return; } hard = !hard; store.set("lessonroad", hard); blind = hard; setRoad(hard); recolour(); } // road map or code map, in the middle of an exercise
  const mark = (k, c, on = true) => S[i].first ? box.querySelectorAll(`#tmap [data-d="${k}"]`).forEach(e => e.classList.toggle(c, on)) : cls(k, c, on), wipe = () => { clearCls("good", "bad", "target"); box.querySelectorAll("#tmap [data-d]").forEach(e => e.classList.remove("good", "bad", "target", "off")); };
  function ask1(ok) {
    const t = lesson.test, s = S[i]; t.reveal = false; lesson.labels = [...t.walk || []]; lesson.route = t.walk ? linesOf(zone).map(w => w.filter(k => t.walk.includes(k))) : []; lesson.told = ok ? t.code : null; if (!t.queue.length) return done(); // told: the town in the message, the map shows it
    const q = t.queue.shift(); t.key = q.replace(/^=(...).*/, "$1"); t.ask = q; /* "=2972": this town, so every piece of an area comes up */ const m = s.first ? 1 : mode, cs = s.first ? Object.keys(D.towns).filter(c => c[0] === t.key && D.towns[c][3] > 700) : byKey[mode][t.key].slice(0, 3), c = q[0] === "=" ? q.slice(1) : cs[rnd(0, cs.length - 1)], f = C.formats(c, rnd);
    if (t.write) { t.code = c; return askWrite(ok); }
    $("#ask").innerHTML = `${flame(t.streak || 0)}${t.stage ? partTag(t.stage, 3) : ""}<div class="tnum">${num(c, Math.min(m, c.length), f[rnd(0, f.length - 1)])}</div><p class="tmsg">${ok ? `<span class="yes">✓ ${ok}</span>` : t.stage ? `${t.stage === 1 ? "Die Nummern kommen der Reihe nach." : `Jetzt gemischt${linesOf(zone).length && !quiet(zone) ? ", ohne die Linien" : ""}.`} Klick dorthin, wo diese Nummer herkommt.` : `${t.half === null || t.half === undefined ? "" : `${halvesOf(zone)[t.half][0]}: Jedes Stück kommt einmal dran. `}Klick dorthin, wo diese Nummer herkommt.`}</p><div class="bar"><i style="width:${t.done / t.n * 100}%"></i></div>`; if (ok) plusOne(box.querySelector("#ask .bar"), "end"); if (!s.first) paint(); else { const m = $("#tmap"), [, x, y] = D.towns[lesson.told] || []; m.querySelectorAll(".told").forEach(e => e.remove()); if (x) m.insertAdjacentHTML("beforeend", `<circle class="told" cx="${x}" cy="${y}" r="7"/><text class="told" x="${x + (x > 230 ? -13 : 13)}" y="${y}" style="text-anchor:${x > 230 ? "end" : "start"}">${esc(city(lesson.told))}</text>`); } t.code = c;
  }
  /* the area is marked, its number is written. The field stays the same one the whole time, or the keyboard of a phone would close after every answer */
  const toField = () => $("#wr")?.focus({preventScroll:true}), bare = c => c.replace(/\D/g, "").replace(/^0+(?=.)/, "");
  function askWrite(ok) {
    const t = lesson.test; if (!$("#ask #write")) {
      $("#ask").innerHTML = `<p class="tmsg two"></p><form id="write"><input id="wr" type="text" inputmode="numeric" maxlength="8" autocomplete="off" autocorrect="off" spellcheck="false" enterkeyhint="go" aria-label="Deine Antwort" placeholder="Nummer"><button class="btn main">OK</button></form><div class="row"><button class="btn" id="tshow" type="button">Zeigen</button><span class="wtop"></span></div><div class="bar"><i></i></div>`;
      $("#write").onsubmit = e => { e.preventDefault(); check($("#wr").value); }; $("#tshow").onclick = () => { if (!lesson.test.reveal) wrongNumber(null); toField(); };
    }
    $(".wtop").innerHTML = flame(t.streak || 0); $("#tshow").disabled = false; $(".tmsg").innerHTML = ok ? `<span class="yes">✓ ${ok}</span>` : "Das Gebiet ist auf der Karte markiert. Schreib seine Nummer."; $("#wr").value = ""; $("#ask .bar i").style.width = t.done / t.n * 100 + "%";
    if (ok) plusOne(box.querySelector("#ask .bar"), "end"); clearCls("asked"); cls(t.key, "asked"); paint(); if (!panes[0].sees(...REG[mode][t.key].l[0])) lesson.refit(); toField();
  }
  function check(text) {
    const t = lesson?.test; if (!t?.write) return; if (!text.trim()) return toField(); const k = bare(text), say = h => { $(".tmsg").innerHTML = h; $("#wr").select(); };
    if (k === t.key) { clearCls("asked"); return tap(k); } if (t.reveal) return say(`Noch nicht. Schreib <b>${t.key}</b> , um weiterzumachen.`);
    if (!REG[mode][k]) return say(`Die Nummer „${esc(text.trim())}“ gibt es hier nicht. Schreib eine andere.`); wrongNumber(k, text.trim()); toField(); // no mistake: probably a typo
  }
  function wrongNumber(k, text) { // k: the area that was written instead, text: as it was typed. null: "Show me"
    const t = lesson.test; clearTimeout(timer); wipe(); clearCls("asked"); t.missed.add(t.key); record(t.key, false, false); t.queue.splice(Math.min(2, t.queue.length), 0, t.ask); t.reveal = true; t.streak = 0; lesson.told = null; if (k) mark(k, "bad"); mark(t.key, "target"); lesson.labels = [k, t.key].filter(Boolean);
    $(".wtop").innerHTML = ""; $("#tshow").disabled = true; $("#wr").value = ""; $(".tmsg").innerHTML = `<span class="no">${k ? `<span class="wrote">Du hast eingegeben: ${esc(text)}</span>${panes[0].sees(...REG[mode][k].l[0]) ? `${k} (rot) ist falsch.` : `${k} ist falsch.`} ` : ""}<b>${t.key}</b> ist gelb markiert. Schreib es, um weiterzumachen.</span>`; paint();
  }
  function tap(k) {
    const t = lesson.test; if (!t || !k || !t.key || k !== t.key && t.green.has(k)) return; /* green: solved already, a slip and no answer, as in the quiz */ clearTimeout(timer); wipe();
    if (k === t.key) { if (!t.reveal) t.streak = (t.streak || 0) + 1; if (!t.reveal && !S[i].first && !t.ask?.startsWith("=")) record(k, true, t.stage === 1, t.missed.has(k)); if (t.walk && !t.walk.includes(k)) t.walk.push(k); if (!t.missed.has(k) || !t.reveal || t.stage === 1) { t.done++; if (S[i].all === 3 && !t.missed.has(k) && !steps().did?.[hereId() + (t.write ? W : "")]) store.set(key3(t.write), pool3(t.write).filter(o => o !== k)); } if (!t.reveal) { if (t.queue.some(q => q.replace(/^=(...).*/, "$1") === k)) t.once?.add(k); else t.once?.delete(k); } /* right, but it comes up again: a green border until then */ const w = `0${t.code} ${isTown(t.code)}`; ask1(w); if (lesson.test) { if (t.key !== k && !t.queue.some(q => q.replace(/^=(...).*/, "$1") === k)) { t.green.add(k); mark(k, "done"); } /* stays green, like in the quiz, once it does not come again */ mark(k, "good"); timer = setTimeout(wipe, 700); } return; }
    if (!t.reveal) { t.missed.add(t.key); if (!S[i].first && t.ask[0] !== "=") record(t.key, false, t.stage === 1); if (t.stage !== 1) t.queue.splice(Math.min(2, t.queue.length), 0, t.ask); } t.reveal = true; t.streak = 0; $("#ask .flame")?.remove(); lesson.told = null; box.querySelectorAll("#tmap .told").forEach(e => e.remove()); mark(k, "bad"); mark(t.key, "target"); lesson.labels = [...new Set([k, t.key, ...t.walk || []])];
    $(".tmsg").innerHTML = `<span class="no">Das ist ${k}. Klick auf <b>${t.key}</b>, gelb markiert.</span>`; if (!S[i].first) { if (!panes[0].sees(...REG[mode][t.key].l[0])) lesson.refit(); else leadTo(REG[mode][t.key].l); paint(); } // the answer has to be in view
  }
  const calm = () => box.querySelectorAll(".halves .go").forEach(e => e.classList.remove("go")); // with a result, only its own button stands out
  function done() {
    const t = lesson.test, m = t.missed.size; lesson.test = null; document.body.classList.remove("quiz"); box.classList.remove("asking"); scene();
    const miss = [...t.missed], tag = k => S[i].first ? esc(k) : `<span class="mk" style="--c:${tint(k)}">${k}</span>`, show = o => lessonEnd({n:t.n, miss:miss.map(tag), part:t.stage, playBtn, href:PLAY, quit:() => close(), ...o});
    if (t.half !== null && !S[i].first) { // one half of an area: not in the scores, only its own tick
      const n = t.half, hs = halvesOf(zone); result("h" + n, miss); if (!m) store.set("halves", {...store.get("halves", {}), [zone]:[...new Set([...learnt(zone), n])]}); slide(i); scene(hs[n][1]); calm(); const open = hs.findIndex((h, k) => !learnt(zone).includes(k) && k !== n);
      return show({href:"", again:() => half(n), next:{t:open < 0 ? "Jetzt alles zusammen" : hs[open][0], why:`${open < 0 ? zoneKeys(zone).length : hs[open][1].length} Vorwahlen`, go:() => goBite(open < 0 ? bitesOf(zone).length - 1 : bitesOf(zone).findIndex(x => x.keys?.some(k => hs[open][1].includes(k))))}}); }
    if (S[i].all === 3) store.set(key3(t.write), m ? miss : []); // only they are asked again
    const id = hereId() + (t.write ? W : ""), was = starOf(id), n1 = S[i].all === 3 ? all3.length : t.n, got = t.stage === 1 ? Math.min(2, starsFor(t.n, m)) : starsFor(n1, m); let z = null, mixed = false;
    if (t.stage) { const o = setList().find(o => o[0] === zone); if (o && t.n === o[2].length) HIST.add({id:C.id + "|3." + zone + (t.stage === 1 ? ".order" : ""), store:C.id, mode:3, set:zone, row:t.stage === 1, label:o[1], n:t.n, missed:m}); z = openZone(zone); } else if (t.write && S[i].zones) z = openZone(zone);
    result(t.stage || 0, miss, true, id); { const o = steps(); (o.stars ||= {})[id] = Math.max(was, got); store.set("steps", o); }
    if (t.stage) { said = {part:t.stage, n:t.n, miss, other:rightOf(zoneKeys(zone), t.stage === 2)}; mixed = !m && partNext(said) === 2; } slide(i); said = null; calm(); const write = both(S[i]) && !t.write && t.stage !== 1 && !((t.stage || S[i].all === 3) && m) && !wrote(hereId()); if (t.stage) box.querySelectorAll(".wn").forEach(e => e.classList.toggle("miss", miss.includes(e.textContent)));
    const s = S[i], n = S[i + 1]; show({stars:[got, Math.min(was, got)], sum:starsOf(S), n:n1, redo:s.all === 3 && m ? label3(t.write) : "", know:s.all && !m && fine() ? `Du kennst jetzt alle ${n1} Gebiete!` : "", soon:!!s.play, again:() => practise(t.write ? S[i].zones ? 3 : 2 : t.stage || 1),
      next:mixed ? {t:"Jetzt gemischt", why:"Die Nummern kommen gemischt.", b:"Starten", go:() => practise(2)} : write ? {t:"Jetzt schreiben", why:"Das Gebiet ist markiert, du schreibst seine Nummer. Das Kapitel braucht beides.", b:"Starten", go:() => practise(S[i].zones ? 3 : 2)} : z ? {t:`${z}x`, why:"Nächstes Gebiet", go() { zone = z; slide(i); }} : n ? {t:esc(n.t), why:"Nächster Schritt", go:next} : null});
  }

  /* ---- place: in the middle, or beside the map (on phones below it) ---- */
  function place() {
    const c = mid(S[i]), W = innerWidth, H = innerHeight; document.body.classList.toggle("docked", !c); back.classList.toggle("off", !c); box.classList.toggle("mid", c); stage.inert = c; if (!c && narrow()) scrollTo(0, 0);
    let r; if (c) { const w = Math.min(S[i].end ? 620 : 860, W - 24), old = [box.style.width, box.style.height]; Object.assign(box.style, {transition:"none", width:w + "px", height:"auto"}); // as high as its text
      const h = Math.min(box.offsetHeight, H - 24); [box.style.width, box.style.height] = old; box.offsetHeight; box.style.transition = ""; r = [(W - w) / 2, (H - h) / 2, w, h]; }
    else if (narrow()) { const y = Math.round(stage.getBoundingClientRect().bottom); r = [0, y, W, H - y]; } else { const a = side.getBoundingClientRect(); r = [a.left, a.top, W - a.left, H - a.top]; }
    ["left", "top", "width", "height"].forEach((p, n) => box.style[p] = r[n] + "px");
  }
  function open() {
    picker.close(true); goText(); Duel.free(); if (Q) stop(); if (guide) endGuide(); leave2d(); before = {mode, road, blind}; bitten = null; hideTip(); show(null);
    lesson = {again() { if (!lesson.test) scene(); }, labels:[], on:[], near:[], towns:[], also:[], test:null, fit:null, box:() => lesson.fit ? lesson.also.reduce((b, [, x, y]) => [Math.min(b[0], x - 2), Math.min(b[1], y - 2), Math.max(b[2], x + 2), Math.max(b[3], y + 2)], boxOf(lesson.fit)) : undefined, refit:quick => fit(lesson.box(), quick),
      click(k, e, p) { const t = lesson.test; if (t?.write) return toField(); if (!t) return point(free1(k, e)); // a tap highlights on phones
        const m = p.root.getScreenCTM(), hit = REG[mode][t.key].l.some(([x, y, r]) => r * p.s < 14 && Math.hypot(e.clientX - (x * m.a + m.e), e.clientY - (y * m.d + m.f)) < 15); if (hit && (t.reveal || closer(t.key, k, e, p))) tap(t.key); else if (k && (road || !e.target.classList.contains("dim"))) tap(k); }, flip, /* on the real map nothing says where the zone ends: outside of it is a miss */
      hov:null, lit, point, over(k, e) { point(free1(k, e)); },
      key(e, k) { if (k === "escape") close(); else if (k === "r") flip(); else if (k === "arrowright" && !lesson.test) next(); else if (k === "arrowleft" && !lesson.test) prev(); },
      resize() { place(); if (!mid(S[i])) lesson.refit(true); }};
    document.body.classList.add("teach"); header.inert = side.inert = true; box.hidden = back.hidden = false; box.classList.add("in"); zone = null; slide(chapter()[0]);
  }
  function close() {
    clearTimeout(timer); clean(); hideLines(false); point(null); lesson = null; HIST.follow(); box.hidden = back.hidden = true; document.body.classList.remove("teach", "clean", "flat3", "docked", "quiz", "fixed"); header.inert = side.inert = stage.inert = false; clearCls("good", "bad", "target", "asked", "done", "dim", "hot"); document.querySelectorAll(".subs .pick").forEach(e => e.classList.remove("pick"));
    blind = before.blind; if (before.mode !== mode) setMode(before.mode); setRoad(before.road); recolour(); show(null); chips(); fit(); button(); $("#learn").focus({preventScroll:true});
  }
  addEventListener("resize", () => { if (lesson) lesson.resize(); });
  /* for the result of a round (picker.ways): is there something left to learn for this view, and the way there */
  window.Lesson = {left:m => S.some((s, n) => !info(s) && (n >= three) === (+m === 3) && !doneOf(s)), start(m) { store.set("step", +m === 3 ? three : two); button(); open(); }};
  $("#learn").onclick = open; button(); setTimeout(() => HIST.learned(C.id, "steps", starsOf(S))); /* completed before lessons had points */ if (url.has("teach")) open();
})();
