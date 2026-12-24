/* "Teach me": a guided lesson. It starts as a dialog in the middle and then moves beside the map, which shows what the text is about.
   The slides are in LEARN.lesson of each page:
   read:1 = how to read a number, first:[[digit, text, colour hue]] = small map of the first digit, keys = a group of 2-digit areas (near = cities just outside, to see where the border is),
   all:2 or all:3 = every 2-digit or 3-digit area (3 digits in short rounds), road:[[code, city]] = road map, about:code = how 3 digits work, shown with that area (rows [[word, text]]; once read, the chapter starts after it), zones:[codes] = patterns of the 3rd digit, trail:[[code, text]] = one number step by step, end:1 = last slide.
   Uses the map of map-quiz.js, which asks `lesson` what to draw while a lesson is open. */
if (C.lesson) (() => {
  const S = C.lesson, box = document.createElement("div"), back = document.createElement("div"), header = $("header"), side = $("aside"), stage = $("#stage");
  back.id = "tback"; box.id = "teach"; box.hidden = back.hidden = true; box.setAttribute("role", "dialog"); box.setAttribute("aria-labelledby", "tt"); document.body.append(back, box);
  const mid = s => !!(s.read || s.first || s.end), num = (c, m, f) => f.replace("{}", `<mark>${c.slice(0, m)}</mark>${c.slice(m)}`), town = k => byKey[3][k] ? byKey[3][k][0] : byKey[2][k][0];
  const row = (k, t, hue) => `<button class="trow" data-row="${k}"><b style="background:${hue === undefined ? tint(k) : `hsl(${hue} 68% 70%)`}">${k}</b><span>${refs.link(t)}</span></button>`;
  let i = 0, sub = 0, zone = null, zoneOpen = true, cleanT = 0, before = null, timer = 0, hard = store.get("lessonroad", false), real = false; // hard: the exercises use the real map, without the areas. real: this slide shows it, a look at how it is in the game

  /* ---- what the map shows ---- */
  const boxOf = ks => ks.map(core).reduce((a, b) => [Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[2], b[2]), Math.max(a[3], b[3])]);
  function look(m, ks, o = {}) { // mode, highlighted codes (null = all), options: road, towns, fit, pick
    lesson.labels = lesson.on = ks || Object.keys(m === 2 ? D.r2 : D.r3); lesson.towns = o.towns || []; lesson.four = o.four; lesson.near = o.near || []; lesson.fit = o.fit; lesson.also = refs.towns(o.text || ""); blind = real && !o.road;
    if (m !== mode) setMode(m); if (road !== (real || !!o.road)) setRoad(real || !!o.road); else looks();
    point(null); clearCls("good", "bad", "target"); for (const k in REG[m]) cls(k, "dim", !!ks && !ks.includes(k));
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
    if (REG[mode][k]) p.gB.prepend(el("path", {d:REG[mode][k].d, class:"halo"})); // in front of the neighbours, behind all names
    const r = view.querySelector(`.r[data-k="${k}"]`); if (r) p.gB.querySelectorAll(".b-big.in").forEach(e => e.classList.toggle("up", r.isPointInFill(new DOMPoint(+e.getAttribute("x"), +e.getAttribute("y"))))); // province names
    view.querySelectorAll(`[data-of="${k}"]`).forEach(e => { e.classList.add("up"); if (!e.classList.contains("lab") || e.classList.contains("four")) return; e.style.setProperty("--g", Math.max(1.3, 19 / (e.getAttribute("font-size") * p.s))); p.gT.append(e); e.classList.toggle("pop", !!fresh); });
    if (!REG[mode][k] || lesson.test) return; const l = REG[mode][k].l, parts = REG[mode][k].d.split("M").filter(Boolean).map(d => new Path2D("M" + d)), at = [...view.querySelectorAll(`.lab[data-of="${k}"]:not(.four)`)].map(e => [+e.getAttribute("x"), +e.getAttribute("y")]); // every part of it shows the number
    const write = (x, y, f) => { const e = el("text", {x, y, class:"lab up extra", "font-size":f / p.s, "stroke-width":3 / p.s}, p.gT); e.textContent = k; e.style.setProperty("--g", 1); e.setAttribute("data-of", k); at.push([x, y]); };
    for (const [x, y, r] of l) if (p.sees(x, y) && !at.some(q => Math.hypot(q[0] - x, q[1] - y) * p.s < 36 || parts.some(a => ctx.isPointInPath(a, x, y) && ctx.isPointInPath(a, ...q)))) write(x, r * p.s < 13 ? y + r + 12 / p.s : y, 14);
    if (!at.length) write(...refs.inside(l[0][0], l[0][1], k, 19, p.s).map((v, i) => i ? v - 6.6 / p.s : v), 19); // zoomed in past its number
  }
  const free1 = (k, e) => k && !e.target.classList.contains("dim") && !(road && lesson.test) ? k : null;
  const marks = (ks, n) => MARKS.filter(m => ks.includes(m.k) && m.i < n).map(m => m.c[0]); // cities to remember, most important first
  const more = (l, text) => { const has = new Set(l.map(c => D.towns[c] ? city(c) : c)); return [...l, ...refs.towns(text).map(t => t[3]).filter(n => baseCity[n] && !has.has(n))]; }; // and every city the text names
  /* a number in several places: the biggest town of each place. A town counts if the way from the number to it stays inside the area */
  const ctx = document.createElement("canvas").getContext("2d"), partTowns = ks => ks.flatMap(k => {
    const l = D.r3[k].l, area = l.length > 1 && new Path2D(D.r3[k].d); if (!area) return []; const all = (D.r4?.[k] || []).map(r => r[0]).filter(c => D.towns[c]).sort((a, b) => D.towns[b][3] - D.towns[a][3]);
    return l.map(([x, y]) => all.find(c => { const [, u, v] = D.towns[c]; let n = 0; for (let j = 0; j < 20; j++) n += ctx.isPointInPath(area, x + (u - x) * j / 20, y + (v - y) * j / 20); return n > 17; })).filter(c => c && !ks.some(q => town(q) === c)); });
  const zoneKeys = z => Object.keys(D.r3).filter(k => fam(k) === z);
  function scene() {
    const s = S[i]; lesson.route = []; lesson.sub = !!s.zones && !real && store.get("lesson4", false); if (mid(s)) return;
    if (s.keys) look(2, s.keys, {fit:s.keys, towns:more([...marks(s.keys, 9), ...(s.near || [])], s.html + s.rows.join("; ")), near:s.near, text:s.html + s.rows.join("; ")});
    else if (s.all) look(s.all, null, {towns:"auto"}); // auto: more cities when zoomed in
    else if (s.road) { look(2, null, {road:true, towns:s.road.map(r => r[1])}); lesson.labels = s.road.map(r => r[0]); paint(); }
    else if (s.zones) { const ks = zoneKeys(zone); look(3, ks, {fit:ks, towns:more([...new Set([...bigOf(zone), ...ks.map(town), ...partTowns(ks)])], FAM[zone].k), text:FAM[zone].k}); lesson.route = waysOf(zone); paint(); }
    else if (s.about) { const ks = zoneKeys(s.about); look(3, ks, {fit:ks, towns:[...new Set([...bigOf(s.about), ...ks.map(town)])]}); lesson.route = waysOf(s.about); paint(); }
    else if (s.trail) { const c = s.trail[sub][0], n = c.length; if (n === 1) look(2, Object.keys(D.r2).filter(k => k[0] === c)); else if (n === 2) look(2, [c], {fit:[c]}); else if (n === 3) look(3, [c], {fit:zoneKeys(c.slice(0, 2)), towns:[town(c)]}); else { const k = c.slice(0, 3); look(3, [k], {fit:[k], towns:[c], pick:c, four:k}); lesson.labels = []; paint(); } }
    if (real) { lesson.labels = []; lesson.route = []; paint(); } // the plain real map: an area and its number come when it is pointed at
  }

  /* every 3-digit area, in short rounds; what is left is remembered */
  const all3 = Object.keys(D.r3), left3 = () => store.get("all3", []).filter(k => D.r3[k]), pool3 = () => { const l = left3(); return l.length ? l : all3; }, round3 = Math.ceil(all3.length / Math.ceil(all3.length / 20)), count3 = () => `${all3.length - left3().length} of ${all3.length}`;

  /* ---- slides ---- */
  const svgFirst = s => { // the country split by the first digit
    const f = D.fit, hue = Object.fromEntries(s.first.map(r => [r[0], r[2]])), paths = Object.entries(D.r2).filter(([k]) => k !== "11").map(([k, r]) => `<path d="${r.d}" data-d="${k[0]}" style="--h:${hue[k[0]]}"/>`).join("");
    return `<svg id="tmap" viewBox="${f[0] - 12} ${f[1] - 12} ${f[2] + 24} ${f[3] + 24}" role="group" aria-label="${C.country} split by the first digit">${paths}<g data-d="1" style="--h:${hue[1]}"><circle cx="318" cy="299" r="46" class="hit"/><circle cx="318" cy="299" r="25"/><text x="318" y="299">1</text></g><text x="235" y="185" class="big">3</text><text x="150" y="440" class="big">2</text></svg>`;
  };
  let said = null; // the result of the part that was just finished
  const partNow = () => said ? partNext(said) || 1 : rightOf(zoneKeys(zone), true) === zoneKeys(zone).length && rightOf(zoneKeys(zone)) < zoneKeys(zone).length ? 2 : 1; // what "Try it" starts
  function body(s) {
    if (s.read) return `<div class="tcols"><div>${C.lead || ""}${$("#read .anat").outerHTML}</div><div>${C.intro}</div></div>`;
    if (s.first) return `<div class="tcols"><div>${svgFirst(s)}</div><div><p>${refs.link(s.html)}</p><div class="trows">${s.first.map(r => row(...r)).join("")}</div><div id="ask" aria-live="polite"></div></div></div>`;
    if (s.end) return `<div class="tend"><p>${s.html}</p><ol>${s.steps.map(x => `<li>${x}</li>`).join("")}</ol><div class="row"><button class="btn main" data-quiz="2">Start the 2-digit quiz</button><button class="btn" data-quiz="3">3-digit quiz</button></div><div class="tplay">${playBtn}</div></div>`;
    if (s.trail) { const c = s.trail[sub][0], full = s.trail.at(-1)[0]; return `<p>${s.html}</p><div class="digits" aria-hidden="true">${[...full].map((d, n) => `<b class="${n < c.length ? "on" : ""}">${d}</b>`).join("")}</div><div class="trows">${s.trail.slice(0, sub + 1).map(([k, t]) => `<p class="step"><b class="code">${k}</b><span>${refs.link(t)}</span></p>`).join("")}</div>`; }
    if (s.about) return `<p>${s.html}</p><p class="codes">${zoneKeys(s.about).map(k => refs.link(k)).join("")}</p><dl class="about">${s.rows.map(([w, t]) => `<dt>${w}</dt><dd>${esc(t)}</dd>`).join("")}</dl><p class="tdone">Stop whenever you like, your progress is saved.</p>`;
    const extra = s.zones ? `<div class="tchips tabs">${s.zones.map(z => { const ok = rightOf(zoneKeys(z)) === zoneKeys(z).length; return `<button data-zone="${z}" aria-pressed="${z === zone}"${z === zone ? ` aria-expanded="${zoneOpen}"` : ""}${ok ? ` aria-label="${z}, all right"` : ""} style="--c:${tint(z)}">${z}${ok ? `<i aria-hidden="true">✓</i>` : ""}</button>`; }).join("")}</div>${zoneInfo(zone)}<div class="hook withline">${eyeBtn}${wayRows(zone)}${D.r4 ? `<label class="ck four4"><input type="checkbox" id="t4"${store.get("lesson4", false) ? " checked" : ""}> Show 4-digit codes</label>` : ""}</div>` : s.road ? `<div class="trows two">${s.road.map(r => row(...r)).join("")}</div>` : s.keys ? `<div class="trows">${s.keys.map((k, n) => row(k, s.rows[n])).join("")}</div>` : "";
    return `${s.html ? `<p>${refs.link(s.html)}</p>` : ""}${extra}${s.zones ? partList([true, false].map(r => rightOf(zoneKeys(zone), r)), zoneKeys(zone).length, said ? partNext(said) : undefined) : ""}<div id="ask" aria-live="polite">${said ? refs.link(partSay(said)) : s.all === 3 && left3().length ? `<p class="tdone">${count3()} found so far.</p>` : ""}</div>`;
  }
  /* the chosen area in its own colour, joined to its button: which provinces, which big cities. Pointing at it shows only the shades, see clean() */
  const bigOf = z => { const seen = new Set(); return CODES.filter(c => c.startsWith(z) && D.towns[c][3] >= 400).sort((a, b) => D.towns[b][3] - D.towns[a][3]).filter(c => !seen.has(city(c)) && seen.add(city(c))).slice(0, 5); };
  const zoneInfo = z => {
    const f = FAM[z], ks = zoneKeys(z), cs = CODES.filter(c => c.startsWith(z)), l = t => t.split(", ").map(refs.prov).join(", "), all = f.all ? l(f.all) : f.part ? "" : [...new Set(cs.map(c => D.towns[c][0]))].map(refs.prov).join(", ");
    const big = bigOf(z).map(c => refs.town(city(c), D.towns[c][1], D.towns[c][2])).join(", ");
    return `<section class="zone${zoneOpen ? "" : " shut"}" style="--c:${tint(z)}"><button class="zh" id="zh" aria-expanded="${zoneOpen}" aria-controls="zi"><span>${esc(f.n.split(":")[0])}</span><small>${ks.length} codes</small></button><div class="zi" id="zi"><div><dl><dt>Provinces</dt><dd>${[all, f.part ? `${all ? "parts" : "Parts"} of ${l(f.part)}` : ""].filter(Boolean).join(" and ")}</dd><dt>Big cities</dt><dd>${big}</dd></dl></div></div></section>`;
  };
  const clean = v => { clearTimeout(cleanT); document.body.classList.toggle("clean", !!v && !real && !lesson?.test); }; // only the shades of the third digit and their numbers
  const flap = () => { zoneOpen = !zoneOpen; box.querySelector(".zone").classList.toggle("shut", !zoneOpen); box.querySelectorAll("#zh,[data-zone][aria-pressed=true]").forEach(e => e.setAttribute("aria-expanded", zoneOpen)); };
  box.addEventListener("pointermove", e => { if (e.pointerType !== "touch") clean(e.target.closest("[data-zone][aria-pressed=true],#zh")); }); box.addEventListener("pointerleave", e => { if (e.pointerType !== "touch") clean(false); });
  const openZone = z => { const zs = S.find(s => s.zones).zones, n = zs.indexOf(z) + 1; return [...zs.slice(n), ...zs.slice(0, Math.max(0, n - 1))].find(z => rightOf(zoneKeys(z)) < zoneKeys(z).length); }; // the next area that is not all right yet
  const last = () => i === S.length - 1, canTry = s => !!(s.first || s.keys || s.all || s.road || s.zones);
  function slide(to, n = 0) {
    clearTimeout(timer); clean(false); hideLines(false); lesson.test = null; document.body.classList.remove("quiz"); box.classList.remove("asking"); if (to !== i) real = false; i = to; sub = n; const s = S[i]; document.body.classList.toggle("fixed", !!s.road); if (s.zones && !s.zones.includes(zone)) zone = openZone() || s.zones[0];
    scene(); // first: colours below depend on the mode
    box.innerHTML = `<div class="ttop"><div class="tdots">${S.map((x, n) => `<button data-go="${n}" class="${n < i ? "was" : n === i ? "is" : ""}" aria-label="Slide ${n + 1}: ${esc(x.t)}"></button>`).join("")}</div><button class="x" id="tx" aria-label="Close the lesson" title="Close (Esc)">×</button></div>
      <div class="tbody"><h2 id="tt" tabindex="-1">${s.t}</h2>${body(s)}</div>
      <div class="tfoot"><button class="btn" id="tb"${i || sub ? "" : " disabled"}>Back</button>${canTry(s) ? `<button class="btn try" id="ty">${s.all === 3 && left3().length ? "Next round" : "Try it"}</button>` : ""}${last() ? "" : `<button class="btn ${canTry(s) ? "" : "main"}" id="tn">Next</button>`}</div>`;
    $("#tx").onclick = () => close(); $("#tb").onclick = prev; if ($("#tn")) $("#tn").onclick = next; const part = s.zones ? partNow() : 1; if ($("#ty")) $("#ty").onclick = () => practise(part); box.querySelectorAll("[data-part]").forEach(e => e.onclick = () => practise(+e.dataset.part));
    box.querySelectorAll("[data-go]").forEach(e => e.onclick = () => slide(+e.dataset.go)); box.querySelectorAll("[data-zone]").forEach(e => e.onclick = v => {
      if (e.dataset.zone === zone) flap(); else { zone = e.dataset.zone; zoneOpen = true; slide(i); box.querySelector(".zone").classList.add("new"); box.querySelector(`[data-zone="${zone}"]`).focus({preventScroll:true}); }
      if (v.detail) clean(true); if (v.pointerType === "touch") cleanT = setTimeout(() => clean(false), 2600); // a finger cannot point: a short look, then the lines
    }); if ($("#zh")) $("#zh").onclick = flap; if ($("#t4")) $("#t4").onchange = e => { store.set("lesson4", e.target.checked); lesson.sub = e.target.checked && !real; paint(); };
    box.querySelectorAll("[data-quiz]").forEach(e => e.onclick = () => { close(); setMode(+e.dataset.quiz); fillSets(); begin(); });
    box.querySelectorAll("[data-row]").forEach(e => { const on = v => { if (lesson.test || v && refs.code()) return; /* a code in the text of the row goes first */ const k = e.dataset.row; if (s.first) box.querySelectorAll("#tmap [data-d]").forEach(p => p.classList.toggle("off", v && p.dataset.d !== k)); else point(v ? k : null); }; e.onpointerenter = e.onfocus = () => on(true); e.onpointerleave = e.onblur = () => on(false); });
    if (s.first) $("#tmap").onclick = e => tap(e.target.closest("[data-d]")?.dataset.d);
    box.querySelectorAll("details").forEach(d => d.ontoggle = () => { if (lesson) place(); });
    if (last()) store.set("taught", 1); store.set("step", i); if (s.zones) store.set("about", 1);
    place(); $("#tt").focus({preventScroll:true});
  }
  /* the chapter is remembered, also when the tab is closed: basics (nothing on the button), 2 digits, 3 digits and beyond. The lesson then starts at its first slide */
  const two = S.findIndex(s => s.keys), three = S.findIndex(s => s.about || s.zones), first3 = () => store.get("about", 0) ? S.findIndex(s => s.zones) : three; // the introduction only as long as nobody went past it
  const chapter = () => { const n = +[].concat(store.get("step", 0))[0] || 0; return n >= three ? [first3(), "3-digits"] : n >= two ? [two, "2-digits"] : [0, ""]; };
  function button() { const [, t] = chapter(), e = $("#learn"); e.classList.toggle("new", !store.get("taught", 0)); e.querySelector("small")?.remove(); if (t) e.insertAdjacentHTML("beforeend", `<small>(${t})</small>`); }
  addEventListener("level", e => { if (store.get("step", null) === null) return; store.set("step", e.detail === 3 ? three : two); button(); }); // the switch 2-digit / 3-digit also chooses the chapter, once the lesson was opened
  const next = () => S[i].trail && sub < S[i].trail.length - 1 ? slide(i, sub + 1) : last() || slide(i + 1), prev = () => sub ? slide(i, sub - 1) : i && slide(i - 1, S[i - 1].trail ? S[i - 1].trail.length - 1 : 0);

  /* ---- short exercise: click where the number is from; a missed one comes back ---- */
  function practise(stage = 1) { // stage: areas with lines have two parts, 1 = in order, 2 = mixed
    const s = S[i]; clearTimeout(timer); hideLines(false); real = false; if (!s.first) { scene(); if (s.road || hard) { blind = true; if (!road) setRoad(true); } document.body.classList.add("quiz"); }
    const ks = s.first ? s.ask.slice() : s.keys ? s.keys.slice() : s.road ? s.road.map(r => r[0]) : s.zones ? zoneKeys(zone) : s.all === 3 ? shuffle(pool3().slice()).slice(0, round3) : Object.keys(D.r2);
    if (!s.zones) stage = 0; const row = stage === 1 ? waysOf(zone).flat() : []; lesson.route = [];
    lesson.test = {queue:row.length ? row : shuffle(ks), n:ks.length, stage, walk:row.length ? [] : null, done:0, missed:new Set(), key:null, reveal:false}; lesson.labels = []; lesson.four = null; // cities stay: they are what the game shows
    if (!s.first) { looks(); recolour(); } box.classList.add("asking"); $("#ty").hidden = true; ask1();
  }
  function flip() { if (mid(S[i]) || S[i].road || !GEO) return; if (!lesson.test) { const fit = lesson.refit; real = !real; lesson.refit = () => {}; scene(); lesson.refit = fit; return; } hard = !hard; store.set("lessonroad", hard); blind = hard; setRoad(hard); recolour(); } // road map or code map, in the middle of an exercise
  const mark = (k, c, on = true) => S[i].first ? box.querySelectorAll(`#tmap [data-d="${k}"]`).forEach(e => e.classList.toggle(c, on)) : cls(k, c, on), wipe = () => { clearCls("good", "bad", "target"); box.querySelectorAll("#tmap [data-d]").forEach(e => e.classList.remove("good", "bad", "target", "off")); };
  function ask1(ok) {
    const t = lesson.test, s = S[i]; t.reveal = false; lesson.labels = [...t.walk || []]; lesson.route = t.walk ? waysOf(zone).map(w => w.filter(k => t.walk.includes(k))) : []; lesson.told = ok ? t.code : null; if (!t.queue.length) return done(); // told: the town in the message, the map shows it
    t.key = t.queue.shift(); const m = s.first ? 1 : mode, cs = s.first ? Object.keys(D.towns).filter(c => c[0] === t.key && D.towns[c][3] > 700) : byKey[mode][t.key].slice(0, 3), c = cs[rnd(0, cs.length - 1)], f = C.formats(c, rnd);
    $("#ask").innerHTML = `${t.stage ? partTag(t.stage) : ""}<div class="tnum">${num(c, Math.min(m, c.length), f[rnd(0, f.length - 1)])}</div><p class="tmsg">${ok ? `<span class="yes">✓ ${ok}</span>` : t.stage ? `${t.stage === 1 ? "The numbers come in order." : "Any order now, without the lines."} Click where this number is from.` : "Click where this number is from."}</p><div class="bar"><i style="width:${t.done / t.n * 100}%"></i></div>`; if (!s.first) paint(); else { const m = $("#tmap"), [, x, y] = D.towns[lesson.told] || []; m.querySelectorAll(".told").forEach(e => e.remove()); if (x) m.insertAdjacentHTML("beforeend", `<circle class="told" cx="${x}" cy="${y}" r="7"/><text class="told" x="${x + (x > 230 ? -13 : 13)}" y="${y}" style="text-anchor:${x > 230 ? "end" : "start"}">${esc(city(lesson.told))}</text>`); } t.code = c;
  }
  function tap(k) {
    const t = lesson.test; if (!t || !k || !t.key) return; clearTimeout(timer); wipe();
    if (k === t.key) { if (!t.reveal && !S[i].first) record(k, true, t.stage === 1, t.missed.has(k)); if (t.walk && !t.walk.includes(k)) t.walk.push(k); if (!t.missed.has(k) || !t.reveal || t.stage === 1) { t.done++; if (S[i].all === 3) store.set("all3", pool3().filter(o => o !== k)); } const w = `0${t.code} ${isTown(t.code)}`; ask1(w); if (lesson.test) { mark(k, "good"); timer = setTimeout(wipe, 700); } return; }
    if (!t.reveal) { t.missed.add(t.key); if (!S[i].first) record(t.key, false, t.stage === 1); if (t.stage !== 1) t.queue.splice(Math.min(2, t.queue.length), 0, t.key); } t.reveal = true; lesson.told = null; box.querySelectorAll("#tmap .told").forEach(e => e.remove()); mark(k, "bad"); mark(t.key, "target"); lesson.labels = [...new Set([k, t.key, ...t.walk || []])];
    $(".tmsg").innerHTML = `<span class="no">That is ${k}. Click <b>${t.key}</b>, marked in yellow.</span>`; if (!S[i].first) { if (!panes[0].sees(...REG[mode][t.key].l[0])) lesson.refit(); paint(); } // the answer has to be in view
  }
  function done() {
    const t = lesson.test, m = t.missed.size; lesson.test = null; document.body.classList.remove("quiz"); box.classList.remove("asking"); scene();
    if (t.stage) { const o = setList().find(o => o[0] === zone); if (o && t.n === o[2].length) HIST.add({id:C.id + "|3." + zone + (t.stage === 1 ? ".order" : ""), store:C.id, mode:3, set:zone, row:t.stage === 1, label:o[1], n:t.n, missed:m}); const z = openZone(zone), ks = zoneKeys(zone), miss = [...t.missed]; said = {part:t.stage, n:t.n, miss, other:rightOf(ks, t.stage === 2), name:k => k, more:"pick another area"};
      const go = partNext(said); slide(i); said = null; box.querySelectorAll(".wn").forEach(e => e.classList.toggle("miss", miss.includes(e.textContent)));
      $("#ty").classList.remove("try"); $(".said").insertAdjacentHTML("beforeend", saidBtns(m, !go || t.stage === 2 ? z ? `Next area: ${z}` : "Next step" : "")); $("#tre").onclick = () => practise(t.stage); if ($("#tgo")) $("#tgo").onclick = () => { if (!z) return next(); zone = z; slide(i); };
      $(".said").scrollIntoView({block:"nearest"}); return (box.querySelector(".twice .go") || $("#tgo") || $("#tn")).focus({preventScroll:true}); }
    const more = S[i].all === 3 && left3().length > 0;
    $("#ask").innerHTML = `<p class="tdone">${S[i].all === 3 ? `${more ? count3() : "All " + all3.length} found. ` : ""}${m ? `${S[i].all === 3 ? "" : "Done. "}${[...t.missed].join(", ")} ${m === 1 ? "was" : "were"} tricky, have another look.` : more ? "No mistakes!" : "All correct!"}</p>${more ? "" : playNote(S[i].play, playBtn)}`;
    $("#ty").hidden = false; $("#ty").textContent = more ? "Next round" : "Again"; $("#ty").classList.toggle("try", more); $("#tn").classList.toggle("main", !more); if (S[i].play) $("#ask").scrollIntoView({block:"nearest"}); if (more) return $("#ty").focus({preventScroll:true}); $("#tn").focus({preventScroll:true});
  }

  /* ---- place: in the middle, or beside the map (on phones below it) ---- */
  function place() {
    const c = mid(S[i]), W = innerWidth, H = innerHeight; document.body.classList.toggle("docked", !c); back.classList.toggle("off", !c); box.classList.toggle("mid", c); stage.inert = c; if (!c && narrow()) scrollTo(0, 0);
    let r; if (c) { const w = Math.min(S[i].end ? 620 : 860, W - 24), old = [box.style.width, box.style.height]; Object.assign(box.style, {transition:"none", width:w + "px", height:"auto"}); // as high as its text
      const h = Math.min(box.offsetHeight, H - 24); [box.style.width, box.style.height] = old; box.offsetHeight; box.style.transition = ""; r = [(W - w) / 2, (H - h) / 2, w, h]; }
    else if (narrow()) r = [0, Math.round(H * .52), W, Math.round(H * .48)]; else { const a = side.getBoundingClientRect(); r = [a.left, a.top, W - a.left, H - a.top]; }
    ["left", "top", "width", "height"].forEach((p, n) => box.style[p] = r[n] + "px");
  }
  function open() {
    picker.close(true); goText(); if (Q) stop(); if (guide) endGuide(); leave2d(); before = {mode, road, blind}; hideTip(); show(null);
    lesson = {labels:[], on:[], near:[], towns:[], also:[], test:null, fit:null, refit:(quick) => fit(lesson.fit ? lesson.also.reduce((b, [, x, y]) => [Math.min(b[0], x - 2), Math.min(b[1], y - 2), Math.max(b[2], x + 2), Math.max(b[3], y + 2)], boxOf(lesson.fit)) : undefined, quick),
      click(k, e, p) { const t = lesson.test; if (!t) return point(free1(k, e)); // a tap highlights on phones
        const m = p.root.getScreenCTM(), hit = REG[mode][t.key].l.some(([x, y, r]) => r * p.s < 14 && Math.hypot(e.clientX - (x * m.a + m.e), e.clientY - (y * m.d + m.f)) < 15); if (hit && (t.reveal || closer(t.key, k, e, p))) tap(t.key); else if (k && (road || !e.target.classList.contains("dim"))) tap(k); }, flip, /* on the real map nothing says where the zone ends: outside of it is a miss */
      hov:null, lit, point, over(k, e) { point(free1(k, e)); },
      key(e, k) { if (k === "escape") close(); else if (k === "r") flip(); else if (k === "arrowright" && !lesson.test) next(); else if (k === "arrowleft" && !lesson.test) prev(); },
      resize() { place(); if (!mid(S[i])) lesson.refit(true); }};
    document.body.classList.add("teach"); header.inert = side.inert = true; box.hidden = back.hidden = false; box.classList.add("in"); zone = null; slide(chapter()[0]);
  }
  function close() {
    clearTimeout(timer); clean(false); hideLines(false); point(null); lesson = null; box.hidden = back.hidden = true; document.body.classList.remove("teach", "docked", "quiz", "fixed"); header.inert = side.inert = stage.inert = false; clearCls("good", "bad", "target", "dim", "hot"); document.querySelectorAll(".subs .pick").forEach(e => e.classList.remove("pick"));
    blind = before.blind; if (before.mode !== mode) setMode(before.mode); setRoad(before.road); recolour(); show(null); chips(); fit(); button(); $("#learn").focus({preventScroll:true});
  }
  addEventListener("resize", () => { if (lesson) lesson.resize(); });
  $("#learn").onclick = open; button(); if (url.has("teach")) open();
})();
