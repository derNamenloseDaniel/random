/* made by learn/tools/translate.js from learn/map-quiz.js and learn/tools/de/, do not edit */
/* Learnable map: study view, border guide, road map and timed quiz for one country.
   A page sets window.LEARN (texts, families, number formats) and loads data/<key>.js and geo/<key>.js before this file. See README.md. */
"use strict";
const C = window.LEARN, D = window.LEARN_DATA, GEO = window.LEARN_GEO, FAM = C.families, PLAY = "https://www.geoguessr.com/maps?search=" + encodeURIComponent(C.search).replace(/%20/g, "+") + "&sort=relevance";
const playBtn = `<a class="gg" href="${PLAY}" target="_blank" rel="noopener" title="Vorwahlkarten für ${C.country} auf GeoGuessr"><svg viewBox="0 0 24 30" aria-hidden="true"><path d="M12 1C5.9 1 1 5.8 1 11.8 1 19.600 12 29 12 29s11-9.400 11-17.200C23 5.800 18.100 1 12 1z" fill="#e8323c" stroke="#fff" stroke-width="2"/><circle cx="12" cy="11.500" r="4.200" fill="#fff"/></svg>Auf GeoGuessr spielen</a>`;
document.body.innerHTML = `
<header>
  <div class="name">${HIST.BRAND}<div class="htop"><h1 style="display:grid">${HIST.headline(C.views)}</h1></div></div>
  ${focusTop}
  ${C.lesson ? '<button id="learn" title="Eine kurze geführte Lektion"><svg viewBox="0 0 28 24" aria-hidden="true"><path d="M14 2 1 8.500 14 15l13-6.500z" fill="#fff"/><path d="M6 12.500v5.300c0 1.900 3.600 3.700 8 3.700s8-1.800 8-3.700v-5.300l-8 4z" fill="#fff" opacity=".85"/><path d="M25.500 9.500v7" stroke="#fff" stroke-width="2" stroke-linecap="round"/><circle cx="25.500" cy="18" r="1.800" fill="#fff"/></svg>Lernen</button>' : ""}
  <div class="seg" role="group" aria-label="Ziffern zum Lernen"><button id="m2" title="Die ersten zwei Ziffern: große Gebiete (2)">2-stellig</button><button id="m3" title="Drei Ziffern: feinere Gebiete. Gleiche Farbe heißt gleiche erste zwei Ziffern (3)">3-stellig</button>${window.LEARN.other ? `<a href="${window.LEARN.other.page}" title="${window.LEARN.other.title}"><span>${window.LEARN.other.label}</span><span>${window.LEARN.other.short}</span></a>` : ""}</div>
  <button class="btn main" id="go">${goHTML}</button>
  ${HIST.linkButton}${window.NAV?.button || ""}
</header>
<main>
  <div id="stage">
    <svg id="map" role="group" aria-label="Karte der Vorwahlgebiete: ${C.country}"><g id="view"></g></svg>
    <div id="side-r"><div id="hud" hidden></div></div>
    <div id="lens" aria-hidden="true" hidden><b></b></div>
    <div id="style"${GEO ? "" : " hidden"}><button id="vMap" title="Karte umschalten (R)"><svg class="t-code" preserveAspectRatio="xMidYMid slice" aria-hidden="true"></svg><svg class="t-road" preserveAspectRatio="xMidYMid slice" aria-hidden="true"></svg><span></span></button></div>
    <p id="tip" hidden></p>
    <button id="unfold" aria-controls="panel" hidden><svg viewBox="0 0 10 16" aria-hidden="true"><path d="M8 2 2 8l6 6" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg></button>
    <div id="zoom"><button id="zi" aria-label="Vergrößern">+</button><button id="zo" aria-label="Verkleinern">−</button><button id="zr" aria-label="Ganzes Land zeigen" title="Ganzes Land zeigen (0)">⤢</button></div>
  </div>
  <aside id="panel">
    <section id="prog"><div class="prow"><span id="plater"></span><b id="ph"></b><span class="soft" id="ptext"></span><span id="pruns"></span></div><div class="bar"><i id="pbar"></i></div></section>
    <section id="lookup"><input id="find" type="search" inputmode="tel" autocomplete="off" aria-label="Nummer oder Stadt suchen" placeholder="${C.placeholder}"><p class="small soft" id="found" aria-live="polite"></p></section>
    <p id="say"></p><div id="gobox"></div>
    <section id="do">${playBtn}</section>
    <section id="info" aria-live="polite"></section>
    <section id="more">${/* what helps most comes first: how to read it, then the list, then more of the country */ ""}
      <details name="more" id="read"><summary>So liest du eine Nummer</summary>${C.lead || ""}<div class="anat">${C.read.map(([n, l, on]) => `<div${on ? ' class="on"' : ""}><b>${n}</b><span>${l}</span></div>`).join("")}</div>${C.intro}</details>
      <details id="codes"><summary id="csum"></summary><div id="chips"></div><p class="small soft">Gelernt ist, was du einmal richtig hattest, egal in welcher Art von Quiz.</p><p class="small soft" id="shade" hidden>Je dunkler die Farbe, desto kleiner die letzte Ziffer. 0 ist am hellsten.</p>${GEO ? '<button class="card" id="tour"><b>Grenztour</b><span class="small soft">Sieh, wo eine Vorwahl endet und die nächste beginnt</span></button>' : ""}</details>${window.relatedHTML?.(C.key) || ""}
      <details name="more" id="about"><summary>Über diese Karte</summary>${window.linksHTML?.(C.links) || ""}<p class="small soft">${C.about} Straßenkarte: Straßen von <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">© OpenStreetMap-Mitwirkende</a>, Flüsse und Länder von Natural Earth, Stadtgrößen von <a href="https://www.geonames.org" target="_blank" rel="noopener">GeoNames</a>. Die Nummern im Quiz sind zufällig. Der Fortschritt wird in diesem Browser gespeichert. Für weitere Geräte öffne das Profil auf der Startseite.</p></details>
    </section>
  </aside>
  ${/* every option of the map and of the quiz. They wait here until settings.js shows them in its window: a new one is a new line here */ ""}
  <div id="opts" hidden>
    <div id="barerow" title="Nur die Vorwahlgebiete und ihre Nummern">${focusBtn}</div>
    <label class="ck" id="altrow" title="Dicke Grenzen, Vorwahlen nur als Farbe (A)"><input type="checkbox" id="alt"> Provinzgrenzen hervorheben</label>
    <label class="ck" id="blindrow" hidden><input type="checkbox" id="blind" checked> Vorwahlgebiete zeigen</label>
    <label class="ck" id="fourrow" hidden><input type="checkbox" id="oFour"> 4-stellige Vorwahlen zeigen</label></div>
  <div id="qopts" hidden>
    <label class="ck"><input type="checkbox" id="oKeep"> Gelöste Vorwahlen auf der Karte lassen</label>
    <label class="ck"><input type="checkbox" id="oStates"> Namen der Provinzen zeigen</label></div>
</main>`;

const $ = s => document.querySelector(s), NS = "http://www.w3.org/2000/svg";
const el = (n, a, p) => { const e = document.createElementNS(NS, n); for (const k in a) e.setAttribute(k, a[k]); if (p) p.append(e); return e; };
const esc = s => String(s).replace(/[&<>"]/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const fold = s => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/đ/gi, "d").replace(/ı/g, "i").toLowerCase();
const fam = k => k.slice(0, 2), pre = (c, m) => c.slice(0, m);
/* town = [name, x, y, weight, main city?, current province?] */
for (const c in C.weight || {}) D.towns[c][3] = C.weight[c];
const CODES = Object.keys(D.towns), name = c => D.towns[c][0], city = c => D.towns[c][4] || D.towns[c][0];
const byKey = {2:{}, 3:{}}, REG = {2:D.r2, 3:D.r3};
for (const m of [2, 3]) { for (const c of CODES) (byKey[m][pre(c, m)] ||= []).push(c); for (const k in byKey[m]) byKey[m][k].sort((a, b) => D.towns[b][3] - D.towns[a][3]); }
const weight = (k, m) => byKey[m][k].reduce((s, c) => s + D.towns[c][3], 0);

/* ---- saved state ---- */
const load = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } }, save = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} window.Sync?.touch(); };
const store = { get:(k, d) => load(C.id + "." + k, d), set:(k, v) => save(C.id + "." + k, v) };
const url = HIST.asked();
let mode = +(url.get("mode") || store.get("mode", 2)) === 3 ? 3 : 2, road = url.has("view") ? url.get("view") === "road" : store.get("road", false), blind = false, bare = store.get("bare", false), alt = store.get("borders", true), folded = bare && !url.has("find"); // bare: focus mode, the code map with nothing but areas and codes. folded: its side panel is closed. alt: thick province borders, code areas without lines
const LV = store.get("levels", {}), SEEN = store.get("seen", {}), BEST = store.get("best", {});
const opt = Object.assign({keep:true, prov:true, states:true, four:true}, savedOptions(store.get("opt", {})), {prov:true}, HIST.shownBy(["keep", "states"])); // the thin province borders are always there
const lv = k => LV[k] || 0, DAY = 864e5, GAP = [0, 1, 3, 7, 16, 35]; // days until a code is due again, by level
for (const k in LV) SEEN[k] ||= Date.now();
const due = k => lv(k) > 0 && Date.now() - (SEEN[k] || 0) >= GAP[Math.min(5, lv(k))] * DAY;
const scoresNow = () => scoresOf(store.get("right", null), LV, C.id, e => e.type ? [] : Object.keys(D["r" + e.mode] || {}).filter(k => e.set === "all" || k.startsWith(e.set))), RIGHT = scoresNow(); // what was right at the first try when it was last asked: in order and mixed, code map and road map, each on its own. The quiz and "Teach me" share it
/* kinds of quiz. find: click the area of a number. high: an area lights up, its number is picked from the list. split: the same with every separate piece of an area, "293#2" is the third piece of 293 */
const TYPES = {find:"Finden", high:"Highlight", split:"Split"}, areaOf = id => id.split("#")[0], nthOf = id => +(id.split("#")[1] || 0), kinds = () => mode === 3 && Object.values(D.r3).filter(r => r.l.length > 1).length > 4 ? ["find", "high", "split"] : ["find", "high"]; // split: only where many areas are in pieces
let wanted = url.get("type") || (url.has("set") ? "find" : store.get("type", "find")); const kind = () => kinds().includes(wanted) ? wanted : wanted === "split" ? "high" : "find";
const asked = (ks, t) => t === "split" ? ks.flatMap(k => REG[mode][k]?.l.length > 1 ? REG[mode][k].l.map((_, i) => k + "#" + i) : [k]) : ks, own = (id, t = "find") => t === "find" ? id : t + ":" + id; // every kind has its own progress
const pieceCtx = document.createElement("canvas").getContext("2d"), pieces = {}, pieceOf = id => { // the outline of one piece: around its number, with the holes in it and the small islands next to it
  const k = areaOf(id), l = REG[mode][k].l; if (!id.includes("#")) return REG[mode][k].d;
  return (pieces[k] ||= (() => { const subs = REG[mode][k].d.split(/(?=M)/).filter(Boolean), at = subs.map(d => l.findIndex(([x, y]) => pieceCtx.isPointInPath(new Path2D(d), x, y))), first = d => d.match(/-?[\d.]+/g).slice(0, 2).map(Number); return l.map((_, i) => subs.filter((d, n) => { if (at[n] >= 0) return at[n] === i; const [x, y] = first(d), far = l.map(q => Math.hypot(q[0] - x, q[1] - y) - q[2]); return far.indexOf(Math.min(...far)) === i; }).join("")); })())[nthOf(id)];
};
const rightOf = (ks, row, onRoad, t = "find") => asked(ks, t).filter(id => RIGHT[scoreAt(row, onRoad)][own(id, t)]).length;
const bestOf = (ks, row, onRoad, t = "find") => bestIn(RIGHT, scoreAt(row, onRoad), asked(ks, t).map(id => own(id, t))); // for the page: once all right stays all right, see bestIn in history.js
function hold(id, row, how) { // a mistake: what was complete with this area is written down first
  const lists = [Object.keys(REG[mode]), ...setList().filter(o => o[0] !== "due").map(o => o[2])]; for (const r of lesson ? [false, true] : [road]) keepBest(RIGHT, scoreAt(row, r), own(id, how), lists.map(l => asked(l, how).map(q => own(q, how))));
  if (!row) { const ov = overall(LV, RIGHT); keepBest(RIGHT, "known", areaOf(id), lists, k => ov[k] >= 3); }
}
function record(id, right, row, again, how = "find") { // one answer: score, level, time, daily log. row: asked in order, which says nothing about the level. again: it was missed before in this round
  if (right === false) hold(id, row, how); const k = own(id, how); for (const r of lesson ? [false, true] : [road]) if (!r || road) { const s = RIGHT[scoreAt(row, r)]; if (right === false) delete s[k]; else if (right && !again) s[k] = 1; } store.set("right", RIGHT); // a lesson has one score, on the real map it counts for that one too
  if (!row && how === "find") { LV[k] = right ? Math.min(5, lv(k) + 1) : right === false ? Math.max(0, Math.min(3, lv(k)) - 1) : lv(k); SEEN[k] = Date.now(); store.set("levels", LV); store.set("seen", SEEN); }
  const log = load("learn.log", {}), d = new Date(), t = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; log[t] = (log[t] || 0) + 1; save("learn.log", log);
  save("learn.last", {map:C.key, mode});
}

/* ---- colors: one hue per 2-digit family. The shade is the 3rd digit, 1 darkest to 9 and 0 lightest: 1 has the biggest cities.
   The 4th digit repeats the pattern in smaller steps around it. ---- */
const step = d => (+d + 9) % 10, depth = k => k.length < 3 ? (mode === 3 && k in D.r3 ? 56 : 68) : 56 + 3.7 * step(k[2]) + (k[3] ? 1.15 * (step(k[3]) - 4.5) : 0);
const dark = matchMedia("(prefers-color-scheme:dark)"), calm = {less:matchMedia("(prefers-reduced-motion:reduce)"), get matches() { return this.less.matches || document.body.classList.contains("still"); }}; // the map jumps instead of flying
const tint = k => { const f = FAM[fam(k)]; return `hsl(${f.h} ${f.s}% ${(depth(k) - (dark.matches ? 6 : 0)).toFixed(1)}%)`; };
const fillOf = k => live() || window.lesson?.test ? "var(--plain)" : tint(k); // colored for studying, neutral in the quiz: colors would give the answer away

/* ---- map: the main map and the zoom window are drawn the same way ---- */
const map = $("#map"), view = $("#view"), glide = Glide(map, () => paint());
let V = {x:0, y:0, s:1};
const panes = [{svg:map, root:view, get s() { return V.s; }, sees:(x, y) => { const X = x * V.s + V.x, Y = y * V.s + V.y; return X > -20 && Y > -20 && X < map.clientWidth + 20 && Y < map.clientHeight + 20; }}];
/* zoom window: opens next to the region that is pointed at or open, as long as the region is small on screen */
const lens = {svg:el("svg", {}, $("#lens")), b:[0, 0, 1, 1], on:false, w:1, get s() { return this.w / this.b[2]; }, sees(x, y) { const b = this.b; return x > b[0] && x < b[0] + b[2] && y > b[1] && y < b[1] + b[3]; }};
lens.root = lens.svg; panes.push(lens);
const boxAt = id => { const v = pieceOf(id).match(/-?[\d.]+/g).map(Number), X = v.filter((_, i) => !(i % 2)), Y = v.filter((_, i) => i % 2); return [Math.min(...X), Math.min(...Y), Math.max(...X), Math.max(...Y)]; };
const cores = {}, core = k => cores[mode + k] ||= (() => { // box of a region without far-away islands
  const o = [1e9, 1e9, -1e9, -1e9], f = D.fit; for (const d of REG[mode][k].d.split("M").filter(Boolean)) { const v = d.match(/[\d.-]+,[\d.-]+/g).map(q => q.split(",").map(Number)), X = v.map(q => q[0]), Y = v.map(q => q[1]), c = [Math.min(...X), Math.min(...Y), Math.max(...X), Math.max(...Y)]; if (c[2] < f[0] || c[0] > f[2] || c[3] < f[1] || c[1] > f[3]) continue; for (const i of [0, 1]) { o[i] = Math.min(o[i], c[i]); o[i + 2] = Math.max(o[i + 2], c[i + 2]); } }
  return o; })();
let hov = null, src = null, curY = 0; // hovered code, the pane it is hovered in, mouse height
function placeLens() { lens.on = openLens(); $("#lens").hidden = !lens.on; }
function openLens(names) { // names: what is written on the map. First without them, it decides how the map is drawn; then again, so that it covers none of them
  const box = $("#lens"), T = lesson?.test?.write ? {key:lesson.test.key, id:lesson.test.key, reveal:lesson.test.reveal} : live() ? Q : null /* in a lesson an area is marked and its number is written: the same as in "Name it" */, pick = T && T.id && (T !== Q || Q.type !== "find"), ask = T && (T.reveal || pick), k = lens.k = ask ? T.key : !live() && !guide && !isPure() && (pinned || hov); box.classList.toggle("ask", !!ask && !pick); if (!k) { lens.sig = ""; /* the next answer looks for its own place */ return false; }
  const sig = ask ? [k, T.id, T.reveal, V.x, V.y, V.s, innerWidth, innerHeight].join() : ""; if (sig && sig === lens.sig) { const a = box.getBoundingClientRect(), h = $("#hud").getBoundingClientRect(); if (!(a.left < h.right && a.right > h.left && a.top < h.bottom && a.bottom > h.top)) return true; } // it must not jump away from the mouse
  lens.sig = ""; if (!names) lens.beside = null;
  const p = !ask && src || panes[0], q = pick && T.id.includes("#") ? boxAt(T.id) : core(k), M = p.root.getScreenCTM();
  const st = map.getBoundingClientRect(), pr = p.svg.getBoundingClientRect(), a = {left:q[0] * M.a + M.e, top:q[1] * M.d + M.f, right:q[2] * M.a + M.e, bottom:q[3] * M.d + M.f}, r = [Math.max(a.left, pr.left), Math.max(a.top, pr.top), Math.min(a.right, pr.right), Math.min(a.bottom, pr.bottom)];
  if (r[2] <= r[0] || r[3] <= r[1] || Math.max(a.right - a.left, a.bottom - a.top) > (narrow() ? 110 : 190)) return false; // out of view, or big enough already
  if (ask && REG[mode][k].l[pick ? nthOf(T.id) : 0][2] * V.s >= (pick ? 9 : 16)) return false; // clearly visible on the map
  if (ask) { r[0] -= 34; r[1] -= 34; r[2] += 34; r[3] += 50; } // room for the circle and its code
  const wide = pick ? 2.4 : 1.3, bw = (q[2] - q[0]) * wide, bh = (q[3] - q[1]) * wide, ar = Math.max(.75, Math.min(1.45, bw / bh)), vw = Math.max(bw, bh * ar), vh = vw / ar;
  // where it covers least: never the region itself; quiz box and other regions only if nothing else is free; smaller if it does not fit
  // where it covers least: never the region itself; quiz box and other regions only if nothing else is free; smaller if it does not fit
  const N = panes[0].root.getScreenCTM(), on = ([x, y]) => [x * N.a + N.e - st.left, y * N.d + N.f - st.top], rel = b => [b[0] - st.left, b[1] - st.top, b[2] - st.left, b[3] - st.top], area = rel(r);
  const ins = [...document.querySelectorAll("#hud:not([hidden]),#zoom,#style,#ver,#snd")].map(e => { const o = e.getBoundingClientRect(); return rel([o.left, o.top, o.right, o.bottom]); }), miss = ask && T === Q && T.reveal && Q.wrong && !pick ? REG[mode][Q.wrong] : null; if (miss) for (const l of miss.l) { const [u, v] = on(l); ins.push([u - 26, v - 26, u + 26, v + 26]); }
  const tap = leadTo.from && performance.now() - leadTo.from[2] < 2000 && [leadTo.from[0] - st.left, leadTo.from[1] - st.top], from = miss && (tap || on(miss.l[0])), line = from && [from, REG[mode][k].l.map(on).sort((a, b) => Math.hypot(a[0] - from[0], a[1] - from[1]) - Math.hypot(b[0] - from[0], b[1] - from[1]))[0]];
  const best = lensPlace({W:st.width, H:st.height, ar, r:area, cy:src && !pinned && !ask ? curY - st.top : undefined, things:ins, names:ask && names ? names.map(c => [rel(c.b), c.dot && [c.dot[0] - st.left, c.dot[1] - st.top], c.e.matches(".far") ? 1 : 4]) : [], line, sizes:narrow() ? ask ? [180, 140, 110, 90, 76] : [180, 140, 110] : st.width < 500 || st.height < 400 ? [170, 135, 110, 90] : [330, 270, 210, ...ask ? [160] : []], all:ask ? 999 : 99, pts:Object.values(REG[mode]).flatMap(v => v.l.map(on)), each:4}), {w} = best; lens.at = [best.x + st.left, best.y + st.top, best.x + st.left + best.w + 4, best.y + st.top + best.h + 4];
  lens.b = [(q[0] + q[2] - vw) / 2, (q[1] + q[3] - vh) / 2, vw, vh]; lens.w = w; lens.svg.setAttribute("viewBox", lens.b.join(" ")); box.style.width = w + 4 + "px"; { const hide = pick && !T.reveal; box.firstChild.textContent = hide ? "?" : k; box.firstChild.style.background = hide ? "var(--mark)" : tint(k); }
  const o = $("#stage").getBoundingClientRect(); box.style.transform = `translate(${Math.round(lens.at[0] - o.left)}px,${Math.round(lens.at[1] - o.top)}px)`; lens.sig = sig; return true;
}
/* the names on the map for the place of the zoom window, and the way out when there is no free one: the name of a town it covers moves to another side of its dot */
const written = () => [...map.querySelectorAll("text")].filter(e => e.textContent && e.checkVisibility({visibilityProperty:true})).map(e => { const r = e.getBoundingClientRect(); return {e, b:[r.left, r.top + r.height * .15, r.right, r.bottom - r.height * .15], dot:e.town && [e.town[0] * V.s + V.x + map.getBoundingClientRect().left, e.town[1] * V.s + V.y + map.getBoundingClientRect().top]}; });
function besideNames() {
  const all = written(), cut = (a, b) => a[0] < b[2] && a[2] > b[0] && a[1] < b[3] && a[3] > b[1], M = map.getBoundingClientRect(); const was = lens.sig; if (!was || was !== lens.beside) { lens.sig = ""; lens.on = openLens(all); lens.beside = lens.sig; } const at = lens.at;
  for (const c of all) if (c.dot && cut(c.b, at) && !(c.dot[0] > at[0] - 6 && c.dot[0] < at[2] + 6 && c.dot[1] > at[1] - 6 && c.dot[1] < at[3] + 6)) { const [x, y] = c.dot, w = c.b[2] - c.b[0], h = c.b[3] - c.b[1];
    for (const [dx, dy, a] of [[9, 4, "start"], [-9, 4, "end"], [0, -10, "middle"], [0, 19, "middle"], [9, -9, "start"], [-9, -9, "end"], [9, 17, "start"], [-9, 17, "end"], [0, -24, "middle"], [0, 33, "middle"], [-20, -22, "end"], [20, -22, "start"], [-20, 31, "end"], [20, 31, "start"]]) { const l = x + dx - (a === "end" ? w : a === "middle" ? w / 2 : 0), b = [l, y + dy - h * .8, l + w, y + dy + h * .2]; if (b[0] < M.left + 2 || b[2] > M.right - 2 || b[1] < M.top + 2 || b[3] > M.bottom - 2 || cut(b, at) || all.some(o => o !== c && cut(b, o.b))) continue; c.e.setAttribute("x", c.e.town[0] + dx / V.s); c.e.setAttribute("y", c.e.town[1] + dy / V.s); c.e.setAttribute("text-anchor", a); c.e.aside = true; c.b = b; break; } }
}
function base(root) { // offline road map
  const g = el("g", {class:"base"}, root), B = GEO.base;
  for (const n in B.land) el("path", {d:B.land[n], class:"b-out"}, g);
  for (const k in D.r2) el("path", {d:D.r2[k].d, class:"b-in"}, g);
  el("path", {d:B.lakes, class:"b-lake"}, g); for (const r of B.rivers) el("path", {d:r[1], class:"b-riv"}, g);
  el("path", {d:D.prov, class:"b-prov"}, g);
  const all = B.roads.map(r => r[1]).join(""); el("path", {d:all, class:"b-case"}, g); el("path", {d:all, class:"b-road"}, g);
}
addEventListener("placenames", () => draw()); // other names of places, see towns.js
function draw() {
  const R = REG[mode];
  for (const p of panes) {
    p.root.textContent = ""; if (GEO) base(p.root);
    el("path", {d:Object.values(D.r2).map(r => r.d).join(""), class:"coast"}, p.root); const g = el("g", {}, p.root);
    for (const k in R) { const e = el("path", {d:R[k].d, class:"r", "data-k":k}, g); e.style.setProperty("--f", e.style.fill = fillOf(k));
      if (mode === 3 && D.r4?.[k]) { e.classList.add("has"); const q = el("g", {class:"subs"}, g); for (const [c, d] of D.r4[k]) { const s = el("path", {d, "data-c":c}, q).style; s.setProperty("--f", s.fill = tint(c)); } el("path", {d:R[k].d, class:"edge"}, q); } } // areas of the 4-digit codes: to look at, not to point at
    if (mode === 3) for (const k in D.r2) el("path", {d:D.r2[k].d, class:"fam"}, p.root);
    el("path", {d:D.prov, class:"prov"}, p.root).toggleAttribute("hidden", !opt.prov && !alt);
    p.gB = el("g", {}, p.root); p.gL = el("g", {}, p.root); p.gX = el("g", {}, p.root); p.gT = el("g", {}, p.root);
  }
  paint();
}
const paths = k => document.querySelectorAll(`.r[data-k="${k}"]`);
const cls = (k, c, on = true) => paths(k).forEach(p => p.classList.toggle(c, on));
const clearCls = (...c) => document.querySelectorAll(".r").forEach(p => p.classList.remove(...c));
/* ways: how to walk through an area, [["341 342", "text"], ...]. Every line is a row in the panel and drawn on the map */
const quiet = f => !!FAM[f]?.steps; // an area taught in steps is scattered: its lines are off until somebody wants them, the words are always there
const linesOf = f => FAM[f]?.plain || !waysOf(f).some(w => w.length > 1) ? [] : waysOf(f); // no line where every code stands alone, or where it would say nothing (plain: two neighbors)
const VIA = wayVia(Object.values(FAM).flatMap(f => f.ways || []), k => D.r3[k].l); // where a line passes and its numbers stand, map units
const waysOf = f => (FAM[f]?.ways || []).map(w => w[0].split(" ")), wayName = (w, to = "–") => { const c = w[0].split(" "); return c.length > 2 && c.every((x, i) => !i || +x === +c[i - 1] + 1) ? c[0] + to + c.at(-1) : c.join(" "); }, sum3 = f => { const n = Object.keys(D.r3).filter(k => fam(k) === f && k.length === 3).length; return n ? `<p class="sum3">Anzahl 3-stelliger Gebiete: ${n}</p>` : ""; }, wayRows = f => FAM[f].ways ? `${sum3(f)}<ul class="ways${quiet(f) ? " say" : ""}">${FAM[f].ways.map(w => `<li>${wayNums(w[0].split(" "), tint, (k, a, b = FAM[f].plain ? `style="--c:${tint(k)};--w:transparent"` : a) => `<span class="ref ref-k wn" data-ref="k|${k}" ${b}>${k}</span>`)}<span class="wt">${refs.link(esc(w[1]))}</span></li>`).join("")}</ul>` : `<p>${refs.link(esc(FAM[f].k))}</p>`;
for (const f in FAM) if (FAM[f].ways) FAM[f].k = FAM[f].ways.map(w => `${wayName(w, " bis ")}: ${w[1]}`).join(" ");
const recolour = () => { document.querySelectorAll(".r[data-k]").forEach(p => p.style.setProperty("--f", p.style.fill = fillOf(p.dataset.k))); document.querySelectorAll(".subs [data-c]").forEach(p => p.style.setProperty("--f", p.style.fill = tint(p.dataset.c))); };
const live = () => Q && !Q.over;

/* what the 4th digit tells: C.fourth. C.apart: pieces far apart, always visible. The rest opens and stays the way it was left */
let open4 = store.get("fourth", false); const FOUR = C.fourth || {}, far4 = k => !!C.apart?.includes(k), say4 = k => FOUR[k].map(r => r[1]).join(". ");
const rows4 = k => `<ul class="f4">${FOUR[k].map(([d, t]) => `<li><span class="c4">${(d ? d.split(" ").map(x => k + x) : [k]).map(c => `<b style="--c:${tint(k)}"${c.length > 3 ? ` data-ref="k|${c}"` : ""}>${c}</b>`).join("")}</span><span>${refs.link(esc(t))}</span></li>`).join("")}</ul>`, shut4 = (t, html) => `<details class="d4"${open4 ? " open" : ""}><summary>${t}</summary>${html}</details>`;
const tog4 = ks => !ks.some(k => D.r4?.[k]?.some(r => r[0] !== k)) || mode !== 3 || live() ? "" : `<label class="ck four4"><input type="checkbox" data-four${opt.four ? " checked" : ""}> 4-stellige Vorwahlen zeigen</label>`; // one setting for the map, the lesson and the map options
const tip4 = (k, top = "", end = "") => !FOUR[k] ? "" : far4(k) ? `<div class="hook t4"><h4>${k} ist geteilt: Schau auf die 4. Ziffer</h4>${top}${rows4(k)}${end}</div>` : shut4("Was die 4. Ziffer verrät", top + rows4(k) + end); // top: the switch for the map, above the list, so nobody has to scroll for it
const now4 = ks => { const f = ks.filter(k => FOUR[k] && far4(k)); return f.length > 2 ? [] : f; }, list4 = ks => { const now = now4(ks), rest = ks.filter(k => FOUR[k] && !now.includes(k)); const whole = ks.length > 1 && mode === 3 && D.r4 ? ks.filter(k => byKey[3][k].every(c => c.length < 4)) : [], end = (whole.length ? `<p class="small soft">Nur 3 Ziffern: ${refs.link(whole.join(", "))}</p>` : ""), top = tog4(ks); /* complete with three: nothing is missing in the list */ return now.map((k, i) => tip4(k, !rest.length && !i ? top : "", !rest.length && i === now.length - 1 ? end : "")).join("") + (rest.length ? shut4(`Was die 4. Ziffer verrät (${rest.length})`, top + rest.map(rows4).join("") + end) : now.length ? "" : end + top); }; // a whole area: with many far pieces (29) they are shown step by step
const text4 = (ks, all) => ks.filter(k => FOUR[k] && (all || open4 || now4(ks).includes(k))).map(say4).join(". "); // what is written right now: the map shows these towns
document.addEventListener("change", e => { if (e.target.matches?.("[data-four]")) $("#oFour").click(); });
document.addEventListener("toggle", e => { if (!e.target.matches?.(".d4") || open4 === e.target.open) return; open4 = e.target.open; store.set("fourth", open4); if (lesson) lesson.again?.(); else paint(); }, true);
const tipFor = k => C.hints?.[k] || ""; // one hint about this code only
let openF = store.get("family", true); // the explanation of the whole family in the panel: open until it is closed by hand
let openP = store.get("pattern", false); // "Show pattern" for the open code: the lines of its family and the words about them
const withText = f => linesOf(f).length ? openP : openF, pattern = () => openP && mode === 3 && !!pinned && pinned === shown && !live() && !lesson && !guide && !picking() && !isPure();
const told3 = k => tipFor(k) + (withText(fam(k)) && fam(k) !== k ? " " + (FAM[fam(k)].k || "") : "") + (mode === 3 && FOUR[k] && (far4(k) || open4) ? " " + say4(k) : ""); // all that is written in the panel right now
const townOf = {}; for (const k in D.r3) for (const c of byKey[3][k]) townOf[D.towns[c].slice(1, 3)] = k; // place -> 3-digit area
/* 3-digit map, one 2-digit area by itself. near2d: seen from close up, until it is left again. hov2d: pointed at in the list of the side panel */
let open2d = true; // the section of the open area in the list
let at4 = null; // the 4-digit code pointed at on the map
let parted = false; // the page was opened with one 2-digit area (?set=37): it is open until the player closes it
let near2d = null, hov2d = null, back2d = null; const only2d = () => hov2d || near2d, off2d = k => !!only2d() && k?.slice(0, 2) !== only2d();
const box2d = f => Object.keys(D.r3).filter(k => fam(k) === f).map(core).reduce((a, b) => [Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[2], b[2]), Math.max(a[3], b[3])]);
const leave2d = () => { near2d = hov2d = back2d = null; flat2d(); simpleView(false); hideLines(false); };
function flat2d() { for (const k in REG[mode]) { cls(k, "flat", mode === 3 && !!near2d && fam(k) !== near2d); cls(k, "away", mode === 3 && !!hov2d && fam(k) !== hov2d); } }
function closeUp(f, stay) { // f: the area, null: back to where the map was. stay: the map is moved by something else
  if (f === near2d) return; if (f && !near2d) back2d = {...(goal || V)}; near2d = f; hov2d = null; flat2d(); simpleView(false); hideLines(quiet(f));
  if (!stay) { if (f) fit(box2d(f)); else if (back2d) moveTo(keep(back2d)); } if (!f) back2d = null; if (parted && f !== setId) { parted = false; setId = "all"; HIST.follow(); } if (shown) nearBtn(); else if (!live() && !lesson && !guide) show(null); paint();
}
function nearBtn() { const b = $("#near"); if (!b || !shown) return; const f = fam(shown), on = f === near2d; b.textContent = on ? "Zurück zur ganzen Karte" : `${f}x vergrößern`; b.setAttribute("aria-pressed", on); b.onclick = () => { closeUp(on ? null : f); if (narrow()) scrollTo(0, 0); }; } // on a phone the map is above
/* a 2-digit area in its own color: which provinces, which big cities */
const LEARNT = new Set(Object.values(C.learn || {}).flat()); // C.learn: the cities to remember in a 2-digit area, chosen by hand
const bigOf = z => { if (C.learn?.[z]) return C.learn[z].map(t => CODES.find(c => c.startsWith(z) && city(c) === t)).filter(Boolean); const seen = new Set(); return CODES.filter(c => c.startsWith(z) && D.towns[c][3] >= 400).sort((a, b) => D.towns[b][3] - D.towns[a][3]).filter(c => !seen.has(city(c)) && seen.add(city(c))).slice(0, 5); };
const zoneInfo = (z, zoneOpen, end = "") => { // end: a button at the bottom of the section, also there while it is folded
  const f = FAM[z], ks = Object.keys(D.r3).filter(k => fam(k) === z), cs = CODES.filter(c => c.startsWith(z)), l = t => t.split(", ").map(refs.prov).join(", "), all = f.all ? l(f.all) : f.part ? "" : [...new Set(cs.map(c => D.towns[c][0]))].map(refs.prov).join(", ");
  const big = bigOf(z).map(c => refs.town(city(c), D.towns[c][1], D.towns[c][2])).join(", ");
  return `<section class="zone${zoneOpen ? "" : " shut"}" style="--c:${tint(z)}"><button class="zh" id="zh" aria-expanded="${zoneOpen}" aria-controls="zi"><span>${esc(f.n.split(":")[0])}</span><small>${ks.length} ${(ks.length) === 1 ? "Vorwahl" : "Vorwahlen"}</small></button><div class="zi" id="zi"><div><dl><dt>Provinzen</dt><dd>${[all, f.part ? `${all ? "Teile" : "Teile"} von ${l(f.part)}` : ""].filter(Boolean).join(" und ")}</dd><dt>Große Städte</dt><dd>${big}</dd></dl></div></div>${end}</section>`;
};
/* how far a 2-digit area is, for the ring around its number: "full" = every code right the last time, in one kind of quiz, "some" = tried, "" = not tried yet */
const farOf = f => { const ks = Object.keys(D.r3).filter(k => fam(k) === f), ts = kinds(); return ts.some(t => [false, true].some(r => rightOf(ks, false, r, t) === asked(ks, t).length)) ? "full" : ks.some(k => SEEN[k] || ts.some(t => lv(own(k, t)) > 0 || rightOf([k], false, false, t))) ? "some" : ""; }, FAR = {full:"alles richtig", some:"noch nicht alles richtig", "":"noch nicht versucht"};
function list2d() { // nothing is open: the 2-digit areas. A click opens one like in the lesson: its section, the map close up with its lines
  const fs = Object.keys(D.r2), n = near2d && Object.keys(D.r3).filter(k => fam(k) === near2d).length, line = near2d && linesOf(near2d).length;
  const say = f => f ? `<b>${f}</b> ${esc(FAM[f].n)}` : matchMedia("(hover:hover)").matches ? "Zeig auf ein Gebiet, um es auf der Karte zu sehen." : "Tipp auf ein Gebiet, um es zu vergrößern.";
  const card = near2d ? `<div class="fz">${zoneInfo(near2d, open2d, n > 1 ? `<button class="btn main" id="drill2">${near2d}x üben (${n} Vorwahlen)</button>` : "")}${FAM[near2d].k ? `<div class="hook">${viewBtns(line)}${wayRows(near2d)}</div>${list4(Object.keys(D.r3).filter(k => fam(k) === near2d))}` : ""}</div>` : "";
  return {html:`<div class="fams"><div class="ft" style="--n:${perRow(fs.length)}">${fs.map(f => `<button data-f="${f}" class="${farOf(f)}" style="--c:${tint(f)}" aria-pressed="${f === near2d}" aria-label="${f}, ${FAR[farOf(f)]}"${f === near2d ? ` title="Zurück zur ganzen Karte"` : ""}>${f}</button>`).join("")}</div>${near2d ? card : `<p class="small soft">${say()}</p>`}</div>`,
    wire(box) { tie(box.querySelector(".ft"), box.querySelector(".fz")); const p = box.querySelector(".fams>p"); /* only the hint of the closed list, never a line inside an open area */ box.querySelectorAll("[data-f]").forEach(b => { const f = b.dataset.f, on = v => { if (!p) return; hov2d = v ? f : null; p.innerHTML = say(v ? f : null); flat2d(); paint(); };
      b.onpointerenter = e => { if (e.pointerType !== "touch") on(true); }; b.onpointerleave = e => { if (e.pointerType !== "touch" && hov2d) on(false); }; b.onfocus = () => { if (b.matches(":focus-visible")) on(true); }; b.onblur = () => { if (hov2d) on(false); };
      b.onclick = e => { if (f === near2d) { closeUp(null); $(`.fams [data-f="${f}"]`)?.focus({preventScroll:true}); return; } open2d = true; closeUp(f); $(`.fams [data-f="${f}"]`)?.focus({preventScroll:true}); $(".fams .zone")?.classList.add("new"); }; });
      const flap = () => { open2d = !open2d; $(".fams .zone").classList.toggle("shut", !open2d); $("#zh").setAttribute("aria-expanded", open2d); }; /* the label opens and leaves the area, the title only folds the section, as in the lesson */
      if ($("#zh")) $("#zh").onclick = flap; if ($("#drill2")) $("#drill2").onclick = () => { const f = near2d; fillSets(f); begin(); }; }};
}
const section = () => !!near2d && !shown && mode === 3 && !live() && !lesson && !guide && !picking(); // an area is open in the list: the others step back
const peek = () => section() ? refs.code() || (hov && fam(hov) === near2d ? hov : null) : null; // pointed at while a section is open: the section stays
const partSeen = (k, i) => !live() || Q.type !== "split" || k === Q.wrong || Q.reveal && k === Q.key && i === nthOf(Q.id) || opt.keep && [k, k + "#" + i].some(id => Q.solved.has(id)); // the other pieces of an area do not give themselves away
function labelSet() { // which codes may be written on the map right now
  if (lesson) return lesson.labels;
  if (live()) return [...new Set([...(opt.keep ? [...Q.solved].map(areaOf) : []), ...(Q.reveal ? [Q.key, Q.wrong] : [])])].filter(Boolean);
  if (picking()) return [...picker.keys || []]; return (hov2d || section()) && mode === 3 ? Object.keys(REG[3]).filter(k => fam(k) === only2d()) : road && blind ? pattern() ? Object.keys(REG[3]).filter(k => fam(k) === fam(pinned)) : [] : Object.keys(REG[mode]);
}
let shields = null;
const space = s => { const used = []; return Object.assign((x, y, w, h) => { const b = [x * s, y * s - h / 2, x * s + w, y * s + h / 2]; if (used.some(u => b[0] < u[2] && b[2] > u[0] && b[1] < u[3] && b[3] > u[1])) return false; used.push(b); return true; }, {used}); };
const BESIDE = [16, 28, 40].flatMap(d => [[d, 0], [-d, 0], [d, 14], [-d, 14], [d, -14], [-d, -14]]).concat([[0, 32], [0, -32], [20, 26], [-20, 26], [20, -26], [-20, -26]]), linePoints = new Map();
const pointsOf = e => { const d = e.getAttribute("d"); if (!linePoints.has(d)) { const n = e.getTotalLength(); linePoints.set(d, Array.from({length:241}, (_, i) => { const q = e.getPointAtLength(n * i / 240); return [q.x, q.y]; })); } return linePoints.get(d); };
const zoomed = s => s / fitted().s; // 1 = the whole country is in view
/* cities: the last value is the population in thousands. It decides which names show at which zoom, like on Google Maps */
const BIG = C.big || 250, near2 = (w, gap) => w > BIG ? Math.min(gap, 30) : gap; // two big cities may stand closer together (La Plata and Buenos Aires)
if (GEO) for (const k in D.r3) { // a 3-digit code steps aside for the main city of its area, as little as possible, so both can be read
  const main = city(byKey[3][k][0]), c = GEO.base.cities.find(q => q[0] === main), l = D.r3[k].l; if (!c) continue;
  const rs = D.r3[k].d.split("M").filter(Boolean).map(d => d.match(/[\d.-]+,[\d.-]+/g).map(v => v.split(",").map(Number))), within = (x, y, of = rs) => of.reduce((n, v) => n + v.reduce((m, a, i) => { const e = v[(i + 1) % v.length]; return m + (a[1] > y !== e[1] > y && x < (e[0] - a[0]) * (y - a[1]) / (e[1] - a[1]) + a[0]); }, 0), 0) % 2 === 1;
  const edge = (x, y) => Math.min(...rs.flatMap(v => v.map((a, i) => { const e = v[(i + 1) % v.length], X = e[0] - a[0], Y = e[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * X + (y - a[1]) * Y) / (X * X + Y * Y || 1))); return Math.hypot(a[0] + t * X - x, a[1] + t * Y - y); })));
  const far = (x, y) => Math.hypot((x - c[1]) * .45, y - c[2]), q = l.reduce((a, b) => far(b[0], b[1]) < far(a[0], a[1]) ? b : a), [x, y, r] = q, part = rs.filter(v => within(x, y, [v])), inside = (u, v) => within(u, v) && part.every(p => within(u, v, [p])); if (far(x, y) >= r * .8) continue; // names are wide: a row apart is enough
  let best = null; for (let i = -9; i <= 9; i++) for (let j = -9; j <= 9; j++) { const u = x + i * r / 3, v = y + j * r / 3; if (Math.hypot(i, j) > 9 || !inside(u, v)) continue; const e = edge(u, v); if (e < r * .6) continue; const s = Math.min(far(u, v) / r, 1) * 5 + Math.min(e / r, 1) * 4 - Math.hypot(i, j) * .15; if (!best || s > best[0]) best = [s, u, v]; }
  if (best) l[l.indexOf(q)] = [+best[1].toFixed(1), +best[2].toFixed(1), r];
}
const MAIN3 = new Set(Object.values(byKey[3]).map(cs => city(cs[0]))), byRank = GEO ? GEO.base.cities.map(c => [c, c[3] * (MAIN3.has(c[0]) ? 2 : 1) * (townDot(c[0]).cap ? 1.5 : 1)]).sort((a, b) => b[1] - a[1]).map(c => c[0]) : [];
const baseCity = GEO ? Object.fromEntries(GEO.base.cities.map(c => [c[0], c])) : {}, hit = document.createElement("canvas").getContext("2d");
function partOf(k, x, y) { // which of the separate parts of an area a city is in (number of the label point)
  const l = D.r2[k].l, near = ls => ls.reduce((a, b) => Math.hypot(b[0] - x, b[1] - y) < Math.hypot(a[0] - x, a[1] - y) ? b : a), into = (p, a, b, t = 0) => [[0, 0], [t, 0], [-t, 0], [0, t], [0, -t]].some(([u, v]) => hit.isPointInPath(p, a + u, b + v));
  for (const d of D.r2[k].d.split("M").filter(Boolean)) { const p = new Path2D("M" + d); if (into(p, x, y, 1.5)) { const own = l.filter(q => into(p, q[0], q[1])); if (own.length) return l.indexOf(near(own)); } }
  return l.indexOf(near(l));
}
const MARKS = GEO ? Object.entries(C.marks).flatMap(([k, ts]) => { const seen = new Set(); return ts.map((t, i) => { const c = baseCity[t], q = partOf(k, c[1], c[2]), first = !seen.has(q); seen.add(q); return {k, i:first ? 0 : Math.max(i, 1), c}; }); }).sort((a, b) => a.i - b.i || b.c[3] - a.c[3]) : [];
let refs = {link:t => t.replace(/[[\]]/g, ""), towns:() => [], codeAt:() => null, draw() {}, code:() => null, four:() => null, moved() {}, again() {}, prov:esc, river:esc, town:esc}; // places and codes named in a hint, see refs.js
/* towns that lie where the code of their own area stands, such as Chacabuco in 235: from closer up they come before the codes, which move aside */
const BELOW = new Set(GEO && D.r3 ? GEO.base.cities.filter(c => c[3] >= 20 && D.r3[townOf[c.slice(1, 3)]]?.l.some(l => Math.hypot(l[0] - c[1], l[1] - c[2]) < 3)).map(c => c[0]) : []), below = (s, write) => { if (mode === 3 && s > 5.5) for (const c of SMALL) if (BELOW.has(c[0]) && c[4] * s >= 64) write(c); };
/* every other town: written as soon as the next more important place is far enough away on the screen, so empty regions show villages early and a name stays while zooming in */
const SMALL = GEO ? (() => { const big = GEO.base.cities.filter(c => c[3] > 0).sort((a, b) => b[3] - a[3]); return [...big.map((c, i) => [...c, Math.min(...big.slice(0, i).map(o => Math.hypot(o[1] - c[1], o[2] - c[2])), 999)]), ...GEO.towns || []].sort((a, b) => b[4] - a[4]); })() : [];
function smallTowns(p, s, gap, write) { if (p === panes[0] && zoomed(s) < 1.2) return; /* only big cities while the whole country is in view */ for (const c of SMALL) { if (c[4] * s < gap) break; if (p.sees(c[1], c[2])) write(c); } }
/* the few names of a running quiz: capitals count three times. The cities chosen by hand (C.learn) come as soon as somebody zooms in. Villages only from close up, a full map is harder to read than an empty one.
   first: written before the codes, which move aside: the two most important cities always, others when there is room */
const CALM = GEO ? GEO.base.cities.filter(c => c[3] > 0).map(c => [c, c[3] * (townDot(c[0]).cap ? 3 : 1)]).sort((a, b) => b[1] - a[1]).map(c => c[0]) : [];
const calmTowns = z => { const n = (narrow() ? 12 : 24) * Math.max(1, z / 2) ** 1.8 | 0, near = z > 1.6; return {first:CALM.filter((c, i) => i < 2 || c[3] > BIG && (z >= 2.5 || near && LEARNT.has(c[0]))), then:CALM.filter((c, i) => i < n || near && LEARNT.has(c[0]))}; };
const isMark = t => MARKS.some(m => m.c[0] === t), popAt = GEO ? Object.fromEntries(GEO.base.cities.map(c => [c.slice(1, 3), c[3]])) : {}, pop = c => popAt[D.towns[c].slice(1, 3)] || 0;
const FIRST = MARKS.filter(m => !m.i).map(m => m.c), byPop = GEO ? GEO.base.cities.filter(c => c[3] > 0).sort((a, b) => b[3] - a[3]) : [];
const picks = z => { // 2 digits: big cities first, then a small town for every separate part that has none, then more towns when zoomed in
  const rest = byPop.filter(c => !FIRST.includes(c) && c[3] >= (isMark(c[0]) ? 90 : C.others || 150) / z ** 1.6), gap = Math.min(100, 48 + z * 8), big = c => c[3] >= 90;
  return [...FIRST.filter(big).map(c => [c, 40, true]), ...rest.filter(c => big(c) && isMark(c[0])).map(c => [c, gap]), ...FIRST.filter(c => !big(c)).map(c => [c, 24, true]), ...rest.filter(c => !big(c) || !isMark(c[0])).map(c => [c, gap])];
};
function marksFor(p, s) { // on the code map: cities to remember that are not too close together, more of them when zoomed in
  const o = []; for (const [[t, x, y, w], gap] of picks(p === panes[0] ? zoomed(s) : 1.5)) if (p.sees(x, y) && !o.some(q => Math.hypot(q[1] - x, q[2] - y) * s < near2(w, gap))) o.push([t, x, y, MARKS.find(m => m.c[0] === t)?.k || townOf[[x, y]]?.slice(0, 2)]); return o;
}
/* As little text as possible. 2-digit: province names and one or two anchor cities per area. 3-digit: one main city per area; road numbers and provinces only when zoomed in. */
function roadLabels(p, s, free, named, anchors) {
  const g = p.gB, B = GEO.base, main = p === panes[0], z = main ? zoomed(s) : p === lens ? 3 : 1.5, spots = anchors || !main ? p.spots = [] : p.spots, inside = (x, W) => main || (x > p.b[0] && x + W / s < p.b[0] + p.b[2]), later = (x, y, W, H, t) => mode === 2 && FIRST.some(c => c[0] !== t && c[3] > (baseCity[t]?.[3] || 0) / 2 && !named.has(c[0]) && c[1] > x - 5 / s && c[1] < x + (W + 5) / s && Math.abs(c[2] - y) < (H / 2 + 5) / s), room = (x, y, W, H, t) => inside(x, W) && !later(x, y, W, H, t) && free(x, y, W, H); // later: the dot of a main city of similar size that is still to come
  const town = ([t, x, y, w], gap, rows = [0]) => { // rows: heights the name may be written at, next to its dot
    if (!p.sees(x, y) || named.has(t) || spots.some(q => Math.hypot(q[0] - x, q[1] - y) * s < near2(w, gap))) return;
    const f = w > BIG ? 13.5 : w > 20 ? 12.5 : 11.5, o = Math.max(0, dotOf(x, y, t).out - 3); let left, dy = 0, n = [mapName(t, x), C.short?.[t]].find(n => { if (!n) return false; const W = n.length * f * .56 + 12 + o; return rows.some(d => { dy = d / s; const n0 = free.used.length; if (Math.abs(d) > 9 && !free(x - 5 / s, y, 10, 10)) return false; /* a small shift still covers the dot */ left = !room(x - 5 / s, y + dy, W, f + 5, t); const fits = !left || room(x + (5 - W) / s, y + dy, W, f + 5, t); if (!fits) free.used.length = n0; return fits; }); }); if (!n) return; spots.push([x, y]); named.add(t);
    drawDot(g, x, y, s, {}, "b-dot", t);
    named4(el("text", {x:x + (left ? -6 - o : 6 + o) / s, y:y + dy + f * .34 / s, "text-anchor":left ? "end" : "start", class:"b-city", "font-size":f / s, "stroke-width":3 / s, "font-weight":w > 20 ? 600 : 500}, g), t).textContent = n;
  };
  const provs = f => { if (main) provNames(p, s, free, f, "b-big" + (mode === 3 ? " low" : ""), null, named); };
  if (anchors && mode === 3) { if (z > 2.5) for (const c of byRank) if (MAIN3.has(c[0]) && c[3] > BIG) town(c, 64); below(s, c => town(c, 64)); if (z > 2.5) smallTowns(p, s, 130, c => town(c, 64)); return; }
  if (mode === 2) {
    if (anchors) { for (const c of B.cities) if (C.anchors.includes(c[0])) town(c, 0); return; }
    if (!main) for (const c of B.cities) if (C.anchors.includes(c[0])) town(c, 0);
    const list = picks(z), put = early => { for (const [c, gap, first] of list) if ((c[3] >= 90 || !!first && z > 1.6) === early) town(c, gap, first || c[3] >= 90 ? [0, 4, -4, 13, -13] : [0]); };
    put(true); provs(11); put(false); // province names can move aside, cities cannot
  } else for (const c of byRank) if (c[3] > (MAIN3.has(c[0]) ? 90 / z ** 2 : z > 5 ? 15 : 1e9)) town(c, z > 5 ? 130 : 64);
  smallTowns(p, s, narrow() ? 50 : 54, c => town(c, 44));
  if (z > (mode === 2 ? 2.6 : 1.6)) {
    shields ||= B.roads.map(([n, d]) => [n, d.match(/[\d.-]+,[\d.-]+/g).map(q => q.split(",").map(Number))]);
    let m = 0; const max = main ? 9 : 3; for (const [t, v] of shields) {
      let k = 0; const W = t.length * 7 + 9; for (let i = 1; i < 12 && k < 1 && m < max; i++) { const q = v[v.length * i * 5 / 12 % v.length | 0]; if (!p.sees(...q) || !free(q[0] - W / 2 / s, q[1], W, 16)) continue; k++; m++;
        el("rect", {x:q[0] - W / 2 / s, y:q[1] - 7.5 / s, width:W / s, height:15 / s, rx:3.5 / s, class:"b-sh"}, g); el("text", {x:q[0], y:q[1] + .5 / s, class:"b-shn", "font-size":10.5 / s}, g).textContent = t; }
    }
  }
  if (mode === 3 && z > 1.6) provs(10);
  if (main) for (const [name, x, y] of C.near) { const t = PlaceNames.en(name), W = t.length * 8.4; if (p.sees(x, y) && free(x - W / 2 / s, y, W, 17)) el("text", {x, y:y + 5 / s, class:"b-land", "font-size":14.5 / s, "stroke-width":3 / s}, g).textContent = t; }
}
/* province names, long ones in two lines; small provinces get theirs when zoomed in */
const roomy = GEO ? GEO.base.provs.map(a => Math.min(...GEO.base.provs.filter(b => b !== a).map(b => Math.hypot(a[1] - b[1], a[2] - b[2])))) : [];
function provNames(p, s, free, f, c, only, named) {
  GEO.base.provs.forEach(([name, x, y], i) => {
    const t = PlaceNames.en(name, x); if (!p.sees(x, y) || (only && !only(x, y))) return;
    if (named?.has(name)) { const q = GEO.base.cities.find(q => q[0] === name); if (q && Math.hypot(q[1] - x, q[2] - y) * s < 62) return; } // the city next to it already says so
    const m = t.length > 10 && t.includes(" ") ? t.lastIndexOf(" ", Math.max(t.indexOf(" "), t.length * .6)) : 0, L = m ? [t.slice(0, m), t.slice(m + 1)] : [t], W = Math.max(...L.map(l => l.length)) * f * .8, H = L.length * (f + 2), d = roomy[i] * s; if (W / 2 > d) return;
    for (const [dx, dy] of [[0, 0], [0, 16], [0, -16], [-14, 16], [14, 16], [-14, -16], [14, -16], [0, 26], [0, -26], [-18, 0], [18, 0], [0, 38], [0, -38]]) { if (Math.hypot(dx, dy) > d * .5 + 6) continue; if (!free(x + (dx - W / 2) / s, y + dy / s, W, H)) continue;
      L.forEach((l, n) => { const e = el("text", {x:x + dx / s, y:y + (dy + (n - (L.length - 1) / 2) * (f + 2) + f * .36) / s, class:c, "font-size":f / s, "stroke-width":3 / s}, p.gB); e.textContent = l.toUpperCase(); if (t !== name) e.dataset.n = name.toUpperCase(); }); return; }
  });
}
function focus() { // quiz: the other regions step back a little while one is pointed at
  $("#stage").classList.toggle("focus", !guide && !lesson && (!!document.querySelector(".r.hot") || (!!pinned && !live())));
}
/* In a quiz nothing on the map comes or goes with an answer. So every code has its place from the start, whether it is solved or not: beside the names of the towns, in its own area or right beside its middle.
   Only where that is impossible the names give way (walls), also from the start. at: {"code,x,y": [x, y, size]}, all: the boxes of the codes on the screen. For one view of the map */
let plan = null;
const NEAR9 = [[0, 0], [0, -18], [0, 18], [-20, 0], [20, 0], [0, -30], [0, 30], [-30, 0], [30, 0]], AROUND = [.5, .85, 1.2, 1.6, 2.1].flatMap(r => [0, 6, 3, 9, 1, 7, 4, 10, 2, 8, 5, 11].map(a => [r * Math.cos(a * Math.PI / 6), r * Math.sin(a * Math.PI / 6)]));
function planOf(p, s) {
  const id = [V.x, V.y, V.s, map.clientWidth, map.clientHeight, mode, road, bare, opt.states, narrow(), PlaceNames.on].join(); if (plan?.id === id) return plan;
  const simple = document.body.matches(".clean:not(.road)");
  return plan = {id, walls:[], all:[], at:null, redo:false, lay(names, tops) { // tops: the names of the two main towns, they never give way
    this.at = {}; const hit = (b, l) => l.some(u => b[0] < u[2] && b[2] > u[0] && b[1] < u[3] && b[3] > u[1]), left = [], jobs = [];
    for (const k in REG[mode]) for (const [i, [x, y, r]] of REG[mode][k].l.entries()) { const px = r * s, f = mode === 2 ? (px < 8 ? 12 : 19) : 12.5; if (p.sees(x, y) && px >= (mode === 2 ? 3.4 : simple ? 1.5 : 9.5)) jobs.push({k, i, x, y, px, F:Math.min(f * (px > 40 ? 1.25 : 1), 24)}); }
    jobs.sort((a, b) => !!a.i - !!b.i || a.px - b.px); // small areas have the least choice
    const take = (q, names) => { const e = view.querySelector(`.r[data-k="${q.k}"]`), {x, y, px} = q;
      for (const F of q.F > 13 ? [q.F, 13] : [q.F]) { const w = F * .6 * q.k.length, box = (u, v) => [x * s + u - w / 2, y * s + v - F / 2, x * s + u + w / 2, y * s + v + F / 2], inn = b => [[0, 1], [2, 1], [0, 3], [2, 3]].every(([i, j]) => e?.isPointInFill(new DOMPoint(b[i] / s, b[j] / s)));
        for (const [list, far, loose] of [[NEAR9, false], [AROUND, true], ...names.length ? [[AROUND, true, true]] : []]) for (const [m, n] of list) { const u = far ? m * px : m, v = far ? n * px : n, b = box(u, v); if (far ? !(loose ? e?.isPointInFill(new DOMPoint(x + u / s, y + v / s)) : inn(b)) : Math.hypot(u, v) > Math.max(px, 30)) continue; if (hit(b, names) || hit(b, this.all)) continue;
          this.all.push(b); this.at[`${q.k},${q.x},${q.y}`] = [x + u / s, y + v / s, F, b]; return b; } }
      return null; };
    for (const q of jobs) if (!take(q, names)) left.push(q);
    let pushed = false; for (const q of left) if (take(q, tops)) pushed = true; if (pushed) { this.walls = this.all; this.redo = true; }
  }};
}
/* dots of cities: size by people, a second ring for capitals (towns.js) */
const TOWN = GEO ? Object.fromEntries([...GEO.towns || [], ...GEO.base.cities].map(c => [c.slice(1, 3), c])) : {}, TOPS = {}, dotOf = (x, y, t) => { const c = TOWN[[x, y]]; return townDot(c?.[0] || t, c?.[3] || 10, c && c[3] < TOPS[c[0]]); }; for (const c of Object.values(TOWN)) TOPS[c[0]] = Math.max(TOPS[c[0]] || 0, c[3] || 0); // the village Rawson is not the capital Rawson
const drawDot = (g, x, y, s, a = {}, c = "dot", t) => { const d = dotOf(x, y, t); if (d.cap) el("circle", {cx:x, cy:y, r:d.out / s, class:"cap" + (c === "dot" ? "" : " low"), ...a}, g); el("circle", {cx:x, cy:y, r:d.r / s, class:c + (d.cap ? " in" : ""), ...a}, g); };
// writes a name at the first free place around its dot. Learned or asked: as in the texts, everything else like PlaceNames says. data-n: the name it has in the texts
const named4 = (e, t, x, y) => { if (x !== undefined) e.town = [x, y]; if (PlaceNames.on) e.dataset.n = t; return e; }, mapName = (t, x, c = "") => PlaceNames.of(t, x, !!lesson || !!guide || c.includes("told"))[0], textName = e => e.dataset.n || e.textContent;
function nameTown(p, s, free, put, x, y, t, c, f, must) { // must: a hint names this place, so it is written even where it is tight. A list instead of true: boxes of the codes, it stands on a name rather than on them
  const W = map.clientWidth, o = Math.max(0, dotOf(x, y, t).out - 3.2), n = t; t = mapName(t, x, c); const w = t.length * f * .55 + 6; let tight = null, better = null; // o: a bigger dot pushes the name out
  const lines = lesson && p.svg === map ? [...p.gB.querySelectorAll(".route:not(.back)")].flatMap(pointsOf) : [], ways = lines.length ? [lines, null] : [null]; /* first a place beside the pattern line of the lesson, then any */ for (const way of ways) for (const [dx, dy, a] of [[8 + o, 4.5, "start"], [-8 - o, 4.5, "end"], [8 + o, 17, "start"], [-8 - o, 17, "end"], [8 + o, -9, "start"], [-8 - o, -9, "end"], [0, 18 + o, "middle"], [0, -9 - o, "middle"], [0, 29 + o, "middle"], [0, -20 - o, "middle"], ...must?.length ? [[10 + o, 26, "start"], [-10 - o, 26, "end"], [10 + o, -18, "start"], [-10 - o, -18, "end"], [0, 40 + o, "middle"], [0, -31 - o, "middle"]] : []]) {
    const X = x + (a === "end" ? -7 - o - w : a === "middle" ? -w / 2 : 7 + o) / s; if (p === lens && (X < p.b[0] || X + w / s > p.b[0] + p.b[2]) || (lesson || guide || must || PlaceNames.on) && p.svg === map && (X * s + V.x < 2 || X * s + w + V.x > W - 2 || PlaceNames.on && !must && (y * s + V.y + dy < f || y * s + V.y + dy > map.clientHeight - 4))) continue; // would be cut off
    tight ||= [dx, dy, a]; if (must?.length && !better) { const b = [X * s, y * s + dy - 4.5 - f / 2, X * s + w, y * s + dy - 4.5 + f / 2]; if (!must.some(u => b[0] < u[2] && b[2] > u[0] && b[1] < u[3] && b[3] > u[1])) better = [dx, dy, a]; }
    if (way && way.some(q => q[0] > X - 3 / s && q[0] < X + (w + 1) / s && Math.abs(q[1] - y - (dy - 4.5) / s) * s < f / 2 + 6)) continue; // on the line of the pattern
    if (free(X, y + (dy - 4.5) / s, w, f + 1)) { named4(put(p.gX, x + dx / s, y + dy / s, t, c, f, 3.5), n, x, y).setAttribute("text-anchor", a); return true; }
  }
  if (!must) return false;
  if (must.length && !better) for (const d of [18, -9, 29, -20, 40, -31, 52, -43, 64, -55]) { const u = Math.max(3, Math.min(W - w - 3, x * s + V.x - w / 2)) - V.x, v = y * s + d - 4.5, b = [u, v - f / 2, u + w, v + f / 2]; if (v + V.y > f && v + V.y < map.clientHeight - f && !must.some(q => b[0] < q[2] && b[2] > q[0] && b[1] < q[3] && b[3] > q[1])) { better = [u - x * s, d, "start"]; break; } } // at the edge of the map: above or below, pushed back into it
  const [dx, dy, a] = better || tight || [(Math.max(w / 2 + 4, Math.min(W - w / 2 - 4, x * s + V.x)) - x * s - V.x), -9, "middle"], X = (x + (dx - (a === "end" ? w : a === "middle" ? w / 2 : 0)) / s) * s, Y = y * s + dy - 4.5; free.used.push([X, Y - f / 2, X + w, Y + f / 2]); named4(put(p.gX, x + dx / s, y + dy / s, t, c, f, 3.5), n, x, y).setAttribute("text-anchor", a); return true;
}
let picker = null; const picking = () => !!picker?.on; // choosing a quiz (picker.js): the map shows what a choice contains
const isPure = () => bare && !road && !guide && !lesson && !picking(); // focus mode: pointing and clicking do nothing, a search still shows the place
function paint() { glide.hold(repaint); } // a real function: picker.js calls window.paint
function repaint() { // everything with a constant on-screen size
  glide.drawn(V); view.setAttribute("transform", `translate(${V.x} ${V.y}) scale(${V.s})`);
  const pure = isPure(); document.body.classList.toggle("pure", pure); document.body.classList.toggle("alt", alt && !road && !guide && !lesson && !pure); $("#altrow").hidden = road || !!guide; $("#fourrow").hidden = mode !== 3 || !D.r4; $("#barerow").hidden = road || !!guide; for (const id of ["bare", "blind", "oFour"]) $("#" + id).disabled = live(); /* not in the middle of a round */ // the border tour needs its towns
  view.classList.toggle("sect", section()); focus(); placeLens(); view.classList.toggle("far", zoomed(V.s) < 1.7);
  const simple = document.body.matches(".clean:not(.road)"), lines = mode !== 3 || simple ? [] : lesson ? lesson.route || [] : picking() ? picker.line ? linesOf(setId) : [] : section() ? linesOf(near2d) : pattern() ? linesOf(fam(pinned)) : [], route = lines[0]?.[0] && quiet(fam(lines[0][0])) && document.body.classList.contains("nolines") ? [] : lines, onWay = new Set(route.flat().filter(k => VIA[k]));
  for (const p of panes) {
    if (p === lens && lens.on && lens.svg.parentNode.classList.contains("ask")) besideNames(); if (p === lens && !lens.on) continue; // the map is drawn: the window finds its place beside the names
    const s = p.s, main = p === panes[0], big = shown && !live() && !guide && !(pure && (src || !pinned)), put = (g, x, y, t, c, f, w = 3) => { const e = el("text", {x, y, class:c, "font-size":f / s, "stroke-width":w / s}, g); e.textContent = t; return e; };
    p.gB.textContent = p.gL.textContent = p.gX.textContent = p.gT.textContent = ""; const also = big ? refs.code() || (pinned && hov !== shown && hov) || null : null; /* a second area, pointed at on the map or by its code in the text */ for (const c of also ? ["hl back", "hl"] : []) el("path", {d:REG[mode][also].d, class:c}, p.gB); if (big) for (const c of ["hl back", "hl"]) el("path", {d:REG[mode][shown].d, class:c}, p.gB); for (const c of peek() ? ["hl back", "hl"] : []) el("path", {d:REG[3][peek()].d, class:c}, p.gB); if (hov2d && mode === 3 && !live() && !lesson) for (const c of ["hl back", "hl"]) el("path", {d:D.r2[hov2d].d, class:c}, p.gB); // a strong outline, the other areas keep their colors
    if (main) for (const ks of route) if (ks.length > 1) drawWay(ks, k => REG[mode][k].l, VIA, k => REG[mode][k].d, el, p.gB, waysOf(fam(ks[0])).find(w => w.includes(ks[0]))); // the way through an area, one line after the other
    if (live() && Q.id && Q.type !== "find") { // what is asked lights up. Of an area in pieces only the ones that are solved are green
      if (opt.keep && Q.type === "split") for (const id of Q.solved) if (id.includes("#") && !allDone(areaOf(id))) el("path", {d:pieceOf(id), class:"piece", "data-is":"done"}, p.gB); if (Q.flash) el("path", {d:pieceOf(Q.flash), class:"piece", "data-is":"good"}, p.gB);
      el("path", {d:pieceOf(Q.id), class:"piece", "data-is":Q.reveal ? "told" : "asked"}, p.gB); const [x, y, r] = REG[mode][Q.key].l[nthOf(Q.id)]; if (main && r * s < 9) el("circle", {cx:x, cy:y, r:17 / s, class:"spotted"}, p.gB);
    }
    if (main && lesson?.test?.write) { const [x, y, r] = REG[mode][lesson.test.key].l[0]; if (r * s < 9) el("circle", {cx:x, cy:y, r:17 / s, class:lesson.test.reveal ? "spotted told" : "spotted"}, p.gB); } // too small to see at once
    for (const k of lesson?.test?.once || []) if (REG[mode][k]) el("path", {d:REG[mode][k].d, class:"once"}, p.gB);
    let dots = []; const free = space(s), named = new Set(); if (p === lens) free(p.b[0], p.b[1] + 16 / s, 62, 34); // corner with the code; named = towns already labeled
    const quizNames = main && live() && !road && !bare && GEO, names4 = quizNames && calmTowns(Math.max(1, zoomed(s))), at = [], add = ([t, x, y, w], gap = 0) => { if (p.sees(x, y) && !named.has(t) && !at.some(q => Math.hypot(q[0] - x, q[1] - y) * s < (gap || (dotOf(x, y, t).cap || w > 2 * BIG ? 28 : 56))) && free(x - 5 / s, y, 10, 10) && nameTown(p, s, free, (g, ...a) => put(p.gL, ...a), x, y, t, "town", w > 20 ? 12 : 11)) { at.push([x, y]); named.add(t); drawDot(p.gL, x, y, s, {}, "dot", t); } };
    const solved = pure || p === lens ? null : lesson ? lesson.test && lesson.told : live() && Q.told, still = main && live() && !pure; /* a running quiz: no town comes or goes with an answer. All of them are written first, whatever is solved, then the town of the solution. The codes have their places from the start, beside the names, see `plan` */
    const walls = still ? planOf(p, s) : null; if (names4) for (const c of names4.first.slice(0, 2)) add(c); const tops = [...free.used]; if (walls) free.used.push(...walls.walls); // the capital comes first and keeps its place whatever was answered, the codes move aside for it
    const tellTown = on => { // the town the solution names is always on the map
      if (!solved || !main) return; const [, x, y] = D.towns[solved], t = city(solved), old = still && named.has(t) && [...p.svg.querySelectorAll("text")].find(e => textName(e) === t && !e.classList.contains("lab")); if (old) { old.classList.add("told"); for (const e of p.svg.querySelectorAll("circle:not(.cap)")) if (+e.getAttribute("cx") === x && +e.getAttribute("cy") === y) e.classList.add("told"); return; }
      if (p.sees(x, y)) { free(x - 5 / s, y, 10, 10); nameTown(p, s, free, put, x, y, t, "town told", 13, on || true); drawDot(p.gX, x, y, s, {}, "dot told", t); named.add(t); } }; if (!still) tellTown(); // before everything else
    const quizTowns = () => { // quiz options, not in focus mode: something to go by
      if (!quizNames) return; for (const c of names4.then) add(c); for (const c of CALM) add(c, narrow() ? 110 : 150); // no large part of the map without a name
      if (opt.states) provNames(p, s, free, narrow() ? 10 : 11, "b-big in", null, named);
      if (zoomed(s) > 4) smallTowns(p, s, 120, c => add(c));
    };
    const force = new Set(lesson ? (mode === 3 && lesson.towns === "auto" && !lesson.test ? [] : lesson.labels) : live() && Q.reveal ? [Q.key, Q.wrong] : guide ? [guide.a, guide.b] : []);
    const cities = () => { // in the zoom window if it is open, otherwise on the map
      if (pure || (p === lens ? !lens.k : !big || lens.on)) return;
      const cs = byKey[mode][p === lens ? lens.k : shown].filter(c => p.sees(D.towns[c][1], D.towns[c][2])).sort((a, b) => mode === 2 ? pop(b) - pop(a) : 0), cap = (mode === 2 ? Math.max(1, cs.filter(c => isMark(city(c))).length) : 3) * (main ? Math.max(1, zoomed(s)) : 1) | 0, n0 = cs.length; // zooming in adds towns
      if (p !== lens) for (let i = cs.length; i--;) if (named.has(city(cs[i])) || dots.some(d => Math.hypot(d[1] - D.towns[cs[i]][1], d[2] - D.towns[cs[i]][2]) * s < 9)) cs.splice(i, 1); // written already
      cs.length = Math.min(cs.length, Math.max(0, cap - n0 + cs.length));
      const dot = c => free(D.towns[c][1] - 4 / s, D.towns[c][2], 8, 8), name1 = c => nameTown(p, s, free, put, D.towns[c][1], D.towns[c][2], city(c), "town", p === lens ? 13 : 12);
      if (!cs.length) return; const n = free.used.length; let open = cs.map(() => true), first = true; cs.forEach(dot); // names stay off all dots
      if (!name1(cs[0])) { // the main city always gets its name, even if smaller towns have to go
        free.used.length = n; dot(cs[0]); first = name1(cs[0]) || p === lens || cs.length === n0; if (!first || p !== lens) {} else if (![...p.gX.childNodes].some(e => textName(e) === city(cs[0]))) named4(put(p.gX, p.b[0] + p.b[2] / 2, D.towns[cs[0]][2] + 18 / s, mapName(city(cs[0]), D.towns[cs[0]][1]), "town", 12, 3.5), city(cs[0])).setAttribute("text-anchor", "middle");
        open = cs.map((c, i) => !i || dot(c));
      }
      cs.forEach((c, i) => { // no dot without a name: towns that do not fit show up when zooming in
        if (i ? !open[i] || !name1(c) : !first) return;
        drawDot(p.gX, D.towns[c][1], D.towns[c][2], s, {}, "dot", city(c)); named.add(city(c));
      });
    };
    const at3 = [], mains = min => { // 3 digits, code map: main cities. The big ones come before the codes, which move aside
      if (pure || mode !== 3 || !GEO || road || guide || live() || lesson && lesson.towns !== "auto" || p === lens) return; const z = main ? zoomed(s) : 1.5; const early = t => min === BIG && z >= 2.5 && LEARNT.has(t) && !MAIN3.has(t) && D.towns[Object.keys(D.towns).find(c => city(c) === t)]?.[3] > BIG; /* Zárate: a small area right beside Buenos Aires, its code moves aside */ if (min === BIG && z < 2.5) return;
      const own = !lesson && !live() && only2d(); for (const [t, x, y, w] of byRank) if ((own ? min !== BIG && townOf[[x, y]]?.slice(0, 2) === own : early(t) || MAIN3.has(t) && w > (min === BIG ? BIG : min / z ** 2)) && p.sees(x, y) && !named.has(t) && !at3.some(q => Math.hypot(q[0] - x, q[1] - y) * s < near2(w, early(t) ? 30 : dotOf(x, y, t).cap ? 44 : 64)) && free(x - 5 / s, y, 10, 10) && nameTown(p, s, free, (g, ...a) => { const e = put(p.gL, ...a); if (lesson) e.setAttribute("data-of", townOf[[x, y]]); return e; }, x, y, t, "town", 12)) { at3.push([x, y]); named.add(t); drawDot(p.gL, x, y, s, lesson ? {"data-of":townOf[[x, y]]} : {}, "dot", t); }
    };
    if (guide) drawGuide(p, s, put, free, named); // first: codes and other names move aside
    if (names4) { for (const c of names4.first) add(c); below(s, c => add(c, 64)); }
    if (p === lens) cities(); mains(BIG); if (lesson) p.spots = []; else if (road && GEO && main) roadLabels(p, s, free, named, true); // anchor cities keep their place, codes move aside
    if (still) { quizTowns(); if (road && GEO) roadLabels(p, s, free, named); }
    const under = [], towns = lesson?.few && s < fitted(lesson.box()).s * 1.3 ? lesson.few : lesson?.towns; /* few: as long as nobody has zoomed in */ dots = simple ? [] : lesson && towns !== "auto" ? towns.map(c => D.towns[c] ? [towns.length === 1 ? name(c) : city(c), ...D.towns[c].slice(1, 3), Object.keys(byKey[mode]).find(k => byKey[mode][k].includes(c))] : [...baseCity[c].slice(0, 3), MARKS.find(m => m.c[0] === c)?.k]).filter(c => p.sees(c[1], c[2])) : mode === 2 && !road && !guide && !pure && p !== lens ? marksFor(p, s) : []; const told = lesson ? new Set(lesson.also.map(t => t[3])) : new Set(); dots.sort((a, b) => told.has(b[0]) - told.has(a[0])); for (const [, x, y] of dots) free(x - 5 / s, y, 10, 10); // codes move aside for the dots
    const writeDots = () => { for (const [t, x, y, k] of dots) { const faded = !lesson && k !== shown; if (!named.has(t) && (told.has(t) || !under.some(u => x > u[0] - 4 / s && x < u[2] + 4 / s && y > u[1] - 4 / s && y < u[3] + 4 / s)) && [t, C.short?.[t]].filter(Boolean).some((n, i, l) => nameTown(p, s, free, (g, ...a) => { const e = put(faded ? p.gL : g, ...a); if (lesson) e.setAttribute("data-of", k); return e; }, x, y, n, lesson?.near.includes(t) ? "town beside" : "town", 12.5, told.has(t) && i === l.length - 1))) { drawDot(faded ? p.gL : p.gX, x, y, s, {"data-of":k}, "dot", t); named.add(t); } } };
    if (still) { writeDots(); if (!walls.at) walls.lay(free.used, tops); if (walls.redo) { walls.redo = false; return repaint(); } const on = labelSet().flatMap(k => REG[mode][k].l.map(([x, y]) => walls.at[k + "," + x + "," + y]?.[3]).filter(Boolean)); free.used.splice(tops.length, walls.walls.length); free.used.push(...on); tellTown(on); } // the first time for this view: now the names are known, and the codes get their places
    for (const k of labelSet()) { const on = big && (shown === k || also === k); if (p === lens && k === lens.k) continue; // the open region keeps its code, in front of everything else
      const l = REG[mode][k].l.filter((q, i) => partSeen(k, i)); if (!l.length) continue; const via = p !== lens && onWay.has(k) ? VIA[k].filter(v => v[2]) : [], far = (v, q) => Math.hypot(v[0] - q[0], v[1] - q[1]), taken = via.map(v => l.reduce((a, q) => far(v, q) < far(v, a) ? q : a)); [...via.map(([x, y]) => [x, y, l[0][2], 1]), ...l.filter(q => !taken.includes(q))].forEach(([x, y, r, own], i) => { // on a line the numbers stand on it
        if (!p.sees(x, y)) return; const px = r * s, f = mode === 2 ? (px < 8 ? 12 : 19) : 12.5;
        if (px < (mode === 2 ? 3.4 : simple ? 1.5 : 9.5) && !own && !((on || force.has(k)) && i === 0) && k !== also) return;
        const F = on ? Math.max(15, Math.min(f * 1.2, 24)) : Math.min(f * (px > 40 ? 1.25 : 1), 24), own4 = still && !(force.has(k) && i === 0 && px < 16) && walls.at[k + "," + x + "," + y]; if (own4) return void put(p.gL, own4[0], own4[1], k, "lab", own4[2]).setAttribute("data-of", k); const Y = live() && force.has(k) && i === 0 && px < 16 ? y + (k === Q.key ? 35 : px + 11) / s : simple && px < 5 ? y + (px + 9) / s : y; // beside a tiny region, not on top of it
        const w = F * .6 * k.length, at = ((road && mode === 2) || simple || lesson || guide || still || solved && !force.has(k) || dots.length || mode === 3 && zoomed(s) > 2.5 ? [[0, 0], [0, -18], [0, 18], [-20, 0], [20, 0], [0, -30], [0, 30], [-30, 0], [30, 0], ...still && force.has(k) ? [[0, -44], [0, 44], [-42, 0], [42, 0], [-32, -32], [32, -32], [-32, 32], [32, 32], [0, -58], [0, 58], [-56, 0], [56, 0]] : []] : [[0, 0]]).find(([dx, dy]) => Math.hypot(dx, dy) <= (still && force.has(k) ? 60 : lesson && road || still ? Math.max(px, 30) : simple || lesson || guide || solved || (dots.length && zoomed(s) > 1.5) || mode === 3 && zoomed(s) > 2.5 ? Math.max(px, 20) : px) && free(x + (dx - w / 2) / s, Y + dy / s, w, F));
        const home = !at && still && walls.at[k + "," + x + "," + y]; if (home) return void put(p.gL, home[0], home[1], k, "lab", home[2]).setAttribute("data-of", k); // no room beside it: its own place, never on a name
        if (!at) under.push([x - w / 2 / s, y - F / 2 / s, x + w / 2 / s, y + F / 2 / s]);
        if (!at && p === lens) return; put(on ? p.gT : p.gL, x + (at ? at[0] : 0) / s, Y + (at ? at[1] : 0) / s, k, on ? "lab on" : "lab", F).setAttribute("data-of", k);
      }); }
    if (lesson?.four && p !== lens) for (const [c, , [x, y]] of D.r4[lesson.four]) if (p.sees(x, y)) { put(p.gL, x, y, c, "lab", 17); free(x - 22 / s, y, 44, 18); }
    if (!still) writeDots();
    if (lesson && !road && main && mode === 2 && GEO) { const rs = lesson.on.map(k => view.querySelector(`.r[data-k="${k}"]`)); provNames(p, s, free, 11, "b-big in", (x, y) => rs.some(r => r.isPointInFill(new DOMPoint(x, y))), named); } // province names are on the game map too
    if (!still) quizTowns();
    if (!guide && !pure && p !== lens) {
      cities();
      if (big && main && mode === 3) for (const [t, x, y, full] of refs.towns(told3(shown))) if (p.sees(x, y) && !named.has(full) && nameTown(p, s, free, put, x, y, t, "town", 12, true)) { drawDot(p.gX, x, y, s, {}, "dot", full); named.add(full); } // places the explanation names
      if (GEO && main && mode === 2 && big && !road && !lens.on) { const e = view.querySelector(`.r[data-k="${shown}"]`); provNames(p, s, free, 11, "b-big in", (x, y) => e.isPointInFill(new DOMPoint(x, y))); }
    }
    mains(90); // the other main cities where there is room between the codes
    const seek = live() ? Q.reveal && Q.key : lesson?.test?.reveal && lesson.test.key;
    if (seek && p !== lens && REG[mode][seek]) { const [x, y, r] = REG[mode][seek].l[0]; if (r * s < 16 && p.sees(x, y)) for (const c of ["ring back", "ring"]) el("circle", {cx:x, cy:y, r:24 / s, class:c}, p.gB); } // below the names: a ring must not cover one
    if (road && GEO && !still) roadLabels(p, s, free, named);
    const onLine = lesson?.sub || route.length ? [...p.gB.querySelectorAll(".route:not(.back)")].flatMap(pointsOf) : [];
    if (mode === 3 && D.r4 && !live() && !guide && opt.four && (!lesson || lesson.sub && !lesson.test && !road) && !picking() && !(road && blind)) for (const k in D.r4) if (lesson ? lesson.on.includes(k) : !off2d(k) && (p !== lens || k === lens.k)) for (const [c, , [x, y, r]] of D.r4[k]) { // 4-digit codes where there is room
      const px = r * s; if (pure && p !== lens && zoomed(s) < 2.5) break; if (c === k || px < (road ? 20 : 14) || !p.sees(x, y)) continue; const f = Math.min(13, 10.5 + px / 40), w = f * 2.4, spots = [[0, 0], [0, 14], [0, -14], [0, 22], [0, -22], ...lesson || route.length ? BESIDE : []], fits = ([dx, dy]) => Math.hypot(dx * .8, dy) < px - 5 && free(x + (dx - w / 2) / s, y + dy / s, w, f), off = ([dx, dy]) => !onLine.some(q => Math.abs((q[0] - x) * s - dx) < w / 2 + 5 && Math.abs((q[1] - y) * s - dy) < f / 2 + 4), at = spots.find(o => off(o) && fits(o)) || spots.find(fits); // beside the lines of the lesson, on them only if there is no other place
      if (at) { const e = put(big && k === shown ? p.gX : p.gL, x + at[0] / s, y + at[1] / s, c, "lab four", f, 2.5); if (lesson) e.setAttribute("data-of", k); if (p !== lens) { e.dataset.k = k; e.dataset.c = c; } } }
    if (p === panes[0]) draw4(p, s, put);
    refs.draw(p, s);
  }
  if (lesson?.hov) lesson.lit();
}
const apply = () => { if (!ptr.size && !goal || !glide.move(V)) paint(); }; // the map only moves, nothing else has changed
let anim = 0, goal = null; // goal: the view the map is on its way to
function moveTo(t, quick) {
  cancelAnimationFrame(anim); refs.moved(); goal = null; if (quick || calm.matches) { V = t; return apply(); }
  goal = t;
  const a = {...V}, t0 = performance.now();
  (function step(n) { const p = Math.max(0, Math.min(1, (n - t0) / 350)), e = 1 - (1 - p) ** 3; V = {x:a.x + (t.x - a.x) * e, y:a.y + (t.y - a.y) * e, s:a.s + (t.s - a.s) * e}; if (p >= 1) goal = null; apply(); if (p < 1) anim = requestAnimationFrame(step); })(t0);
}
const narrow = () => innerWidth < 560 || innerWidth <= 820 && innerHeight > 500;
function fitted(b = D.fit, max = 14) { // the view that shows box b in the free part of the stage
  const w = map.clientWidth, h = map.clientHeight, pad = 22;
  const s = Math.min((w - 2 * pad) / (b[2] - b[0]), (h - 2 * pad) / (b[3] - b[1]), max);
  let x = (w - (b[0] + b[2]) * s) / 2; if (!narrow() && b === D.fit) x = Math.max(x, Math.min((innerWidth < 1250 ? 122 : 212) - b[0] * s, w - b[2] * s)); // keep clear of the map switch
  return {s, x, y:(h - (b[1] + b[3]) * s) / 2};
}
function fit(b, quick) { moveTo(fitted(b), quick); }
const coast = Object.values(D.r2).flatMap(r => r.d.split("M").filter(Boolean).map(d => d.match(/[\d.-]+,[\d.-]+/g).map(v => v.split(",").map(Number))).filter(v => { const s = i => Math.max(...v.map(q => q[i])) - Math.min(...v.map(q => q[i])); return s(0) * s(1) > 60; }).flat()) // without small islands
  .filter(([x, y]) => x >= D.fit[0] && x <= D.fit[2] && y >= D.fit[1] && y <= D.fit[3]);
function keep(v) { // never lose the country: some land always stays in view. There is always room to move, so that nothing is stuck at the edge
  const w = map.clientWidth, h = map.clientHeight, f = D.fit, edge = (pos, a, b, W) => { const S = (b - a) * v.s, m = W * (.2 + .2 * Math.max(0, Math.min(1, (S / W - 1) * 2))), lo = Math.min(0, W - S) - m - a * v.s, hi = Math.max(0, W - S) + m - a * v.s; return Math.max(lo, Math.min(hi, pos)); };
  v = {s:v.s, x:edge(v.x, f[0], f[2], w), y:edge(v.y, f[1], f[3], h)};
  const m = Math.min(80, w / 4, h / 4); let best = null;
  for (const [cx, cy] of coast) {
    const x = cx * v.s + v.x, y = cy * v.s + v.y, dx = Math.max(m - x, 0) + Math.min(w - m - x, 0), dy = Math.max(m - y, 0) + Math.min(h - m - y, 0), d = Math.hypot(dx, dy); if (!d) return v;
    if (!best || d < best[0]) best = [d, dx, dy];
  }
  const mid = new DOMPoint((w / 2 - v.x) / v.s, (h / 2 - v.y) / v.s); // no coast or border in sight: in the middle of a big region, or out at sea?
  return [...view.querySelectorAll(".r")].some(e => e.isPointInFill(mid)) ? v : {s:v.s, x:v.x + best[1], y:v.y + best[2]};
}
function zoomAt(f, cx = map.clientWidth / 2, cy = map.clientHeight / 2, smooth) {
  const all = fitted(), s = Math.min(40, V.s * f); if (s <= all.s) return moveTo(all, !smooth); // the whole country is as far out as it goes
  const k = s / V.s; moveTo(keep({s, x:cx - (cx - V.x) * k, y:cy - (cy - V.y) * k}), !smooth);
}
map.addEventListener("wheel", e => { e.preventDefault(); const r = map.getBoundingClientRect(); zoomAt(Math.exp(-e.deltaY * .0016), e.clientX - r.left, e.clientY - r.top); }, {passive:false});
const ptr = new Map(); let dragged = false, start = null;
glide.pane.addEventListener("pointerdown", e => { ptr.set(e.pointerId, [e.clientX, e.clientY]); if (ptr.size === 1) { dragged = false; start = [e.clientX, e.clientY]; } });
addEventListener("pointermove", e => {
  const p = ptr.get(e.pointerId); if (!p) return; const r = map.getBoundingClientRect();
  if (ptr.size === 1) {
    if (!dragged && Math.hypot(e.clientX - start[0], e.clientY - start[1]) < 6) return;
    dragged = true; map.classList.add("drag"); cancelAnimationFrame(anim); goal = null; refs.moved(); V = keep({s:V.s, x:V.x + e.clientX - p[0], y:V.y + e.clientY - p[1]}); apply();
  } else { const o = [...ptr].find(([i]) => i !== e.pointerId)[1]; dragged = true; const f = Math.hypot(e.clientX - o[0], e.clientY - o[1]) / Math.max(1, Math.hypot(p[0] - o[0], p[1] - o[1])); zoomAt(f, (e.clientX + o[0]) / 2 - r.left, (e.clientY + o[1]) / 2 - r.top); }
  ptr.set(e.pointerId, [e.clientX, e.clientY]);
});
for (const n of ["pointerup", "pointercancel"]) addEventListener(n, e => { ptr.delete(e.pointerId); map.classList.remove("drag"); });
// the asked region may be only a few pixels wide: a click right next to it counts
// a click beside a small region counts for it, but not if it is closer to the middle of the region that was really hit
function closer(key, k, e, p) { const m = p.root.getScreenCTM(), d = q => Math.min(...REG[mode][q].l.map(([x, y]) => Math.hypot(e.clientX - (x * m.a + m.e), e.clientY - (y * m.d + m.f)))); return !k || k === key || !REG[mode][k] || d(key) < d(k); }
function near(e, p) {
  const m = p.root.getScreenCTM(); return REG[mode][Q.key].l.some(([x, y, r], i) => (Q.reveal && !i ? r * p.s < 16 : r * p.s < 7) && Math.hypot(e.clientX - (x * m.a + m.e), e.clientY - (y * m.d + m.f)) < (Q.reveal && !i ? 26 : 10));
}
for (const p of panes) {
  let down = null; p.svg.addEventListener("pointerdown", e => { down = [e.clientX, e.clientY]; }, true);
  p.svg.addEventListener("click", e => {
    if (p.svg === map && dragged) return;
    if (e.pointerType === "touch" && down) { const [clientX, clientY] = down, o = document.elementFromPoint(clientX, clientY); e = {clientX, clientY, target:o && p.svg.contains(o) ? o : e.target, detail:e.detail, pointerType:"touch"}; } // phones move a tap a few pixels toward a neighbor: take the real place
    const k = e.target.dataset?.k; if (lesson) return lesson.click(k, e, p);
    if (live()) { if (Q.type !== "find" || again2(e)) return; const a = near(e, p) && (Q.reveal || closer(Q.key, k, e, p)) ? Q.key : k; if (a && (a === Q.key || !e.target.classList.contains("dim"))) answer(a); return; }
    if (picking()) return picker.take(k); if (isPure()) { if (pinned) { pinned = null; show(null); } return; } if (guide) endGuide(); pinned = k && k !== pinned ? k : null; src = p; curY = e.clientY; if (e.pointerType === "touch") { hov = null; at4 = pinned && e.target.dataset?.c || null; } show(pinned); paint();
  });
  p.svg.addEventListener("pointerover", e => { const k = e.target.dataset?.k, c = e.target.dataset?.c || null; if (e.pointerType === "touch" || c && c === at4) return; /* drawn anew below the mouse */ if (c !== at4) { at4 = c; paint(); } if (lesson) return lesson.over(k, e); if (picking()) return picker.hover(k); clearCls("hot"); if (live() && (road || Q.type !== "find")) return; if (k) cls(k, "hot"); if (live()) return focus(); if (isPure()) return; hov = k || null; if (!pinned) { src = p; curY = e.clientY; } if (near2d && !shown) document.querySelectorAll(".fams .wn").forEach(e => e.classList.toggle("at", e.textContent === k)); else if (!pinned && !guide && k) show(k); paint(); });
  p.svg.addEventListener("pointerleave", e => { if (e.pointerType === "touch") return; clearCls("hot"); hov = at4 = null; if (lesson) return lesson.over(null); if (picking()) return picker.hover(null); if (live()) return focus(); if (isPure()) return; if (!pinned && !guide) show(null); paint(); });
}
/* the towns of a code that is pointed at, as long as it is: only where there is room, never over a number, a name or the gap between two places of the code */
const gaps = {}, gapsOf = k => gaps[mode + k] ||= (() => { const parts = REG[mode][k].d.split("M").filter(Boolean).map(d => [...d.matchAll(/(-?[\d.]+)[ ,](-?[\d.]+)/g)].map(q => [+q[1], +q[2]])), out = []; parts.forEach((a, i) => parts.slice(i + 1).forEach(b => { for (const v of a) { const w = b.reduce((q, z) => Math.hypot(z[0] - v[0], z[1] - v[1]) < Math.hypot(q[0] - v[0], q[1] - v[1]) ? z : q); out.push([(v[0] + w[0]) / 2, (v[1] + w[1]) / 2, Math.hypot(v[0] - w[0], v[1] - w[1])]); } })); return out; })();
function moreTowns(p, s, cs, n, {cls:c = "extra", k, must} = {}) {
  const g = el("g", {class:c}, p.gT), free = space(s), has = new Set(), put = (_, x, y, t, c, f, w = 3) => { const e = el("text", {x, y, class:c, "font-size":f / s, "stroke-width":w / s}, g); e.textContent = t; return e; };
  for (const e of p.root.querySelectorAll(".lab,.town,.b-city")) { const [x, y, f] = ["x", "y", "font-size"].map(a => +e.getAttribute(a)), town = !e.classList.contains("lab"), z = f * s * (e.classList.contains("up") && +e.style.getPropertyValue("--g") || 1), w = e.textContent.length * z * (town ? .55 : .6), a = e.getAttribute("text-anchor"); if (town) has.add(textName(e)); free.used.push([x * s - (town && a !== "middle" ? a === "end" ? w : 0 : w / 2), y * s - (town ? 4.5 : 0) - z / 2, x * s + (town && a !== "middle" ? a === "end" ? 0 : w : w / 2), y * s - (town ? 4.5 : 0) + z / 2]); }
  if (k && REG[mode][k].l.length > 1) for (const [x, y, d] of gapsOf(k)) if (d * s < 26) free.used.push([x * s - 4, y * s - 4, x * s + 4, y * s + 4]);
  for (const c of cs) { if (n < 1) break; const [, x, y] = D.towns[c], t = city(c); if (has.has(t)) { n--; continue; } if (!p.sees(x, y) || !must && !free(x - 5 / s, y, 10, 10)) continue; if (nameTown(p, s, free, put, x, y, t, "town", 12.5, must)) { drawDot(g, x, y, s, {}, "dot", t); has.add(t); n--; } }
}
/* one 4-digit code, pointed at on the map or in the text: both look the same, and its town is there */
function draw4(p, s, put) {
  const c = mode === 3 && (refs.four() || (!live() && at4)), r = c && D.r4?.[c.slice(0, 3)]?.find(r => r[0] === c); document.querySelectorAll(".c4 [data-ref]").forEach(e => e.classList.toggle("at", e.dataset.ref === "k|" + c)); if (!r) return;
  el("path", {d:r[1], class:"hl4"}, p.gB); let e = p.root.querySelector(`.lab.four[data-c="${c}"]`); if (!e) { const [x, y] = refs.inside(r[2][0], r[2][1], c, 15, s); e = put(p.gT, x, y, c, "lab four", 13, 3); e.dataset.k = c.slice(0, 3); e.dataset.c = c; } e.classList.add("at"); e.setAttribute("stroke-width", 5 / s); if (!road && D.towns[c]) moreTowns(p, s, [c], 1, {cls:"here", must:true});
}
const again2 = e => e.detail > 1 && performance.now() - Q.at < 500; // second half of a double click on the last answer
$("#lens").onclick = e => { // the click has to hit the region, a few pixels beside it are fine
  if (!live() || !Q.reveal || Q.type !== "find" || again2(e)) return; const m = lens.svg.getScreenCTM().inverse(), at = (dx, dy) => new DOMPoint(e.clientX + dx, e.clientY + dy).matrixTransform(m), rs = [...lens.svg.querySelectorAll(".r")], own = rs.find(r => r.dataset.k === Q.key);
  if ([[0, 0], [7, 0], [-7, 0], [0, 7], [0, -7]].some(d => own.isPointInFill(at(...d)))) return answer(Q.key);
  answer(rs.find(r => r.isPointInFill(at(0, 0)))?.dataset.k);
};
$("#zi").onclick = () => zoomAt(1.6, undefined, undefined, true); $("#zo").onclick = () => zoomAt(1 / 1.6, undefined, undefined, true); $("#zr").onclick = () => { closeUp(null, true); fit(); };

/* ---- study panel ---- */
let shown = null, pinned = null, openB = false, openG = false;
/* one thing at a time in the panel: what is open or pointed at, or else the rest of it. The result of a round stands alone: it stays until it is closed, the map only lights up */
let scrolled = 0;
function details(on) {
  const b = document.body.classList, p = $("#panel"), alone = !!Q?.over, v = on && !alone, was = b.contains("detail"); b.toggle("result", alone); if (v && !was) scrolled = p.scrollTop;
  b.toggle("detail", v); if (v) p.scrollTop = 0; else if (was) p.scrollTop = scrolled;
}
const panel = () => details(!live() && !!(shown || guide));
const hideTip = () => { if (!$("#tip").hidden) { $("#tip").hidden = true; save("learn.tip", 1); } };
if (!load("learn.tip", 0)) { $("#tip").textContent = matchMedia("(hover:hover)").matches ? "Zeig auf ein Gebiet, um seine Städte zu sehen. Ein Klick hält es offen." : "Tipp auf ein Gebiet, um seine Städte zu sehen."; $("#tip").hidden = false; }
const pct = s => s > .985 ? "" : ` ${Math.round(s * 100)}%`, badge = k => `<span style="background:${tint(k)}">${k}</span>`;
function show(k) {
  if (k === shown && k) return; if (shown) { cls(shown, "sel", false); if (!k && near2d) hideLines(quiet(near2d)); } if (k && hov2d) { hov2d = null; flat2d(); }
  shown = k; if (k) { cls(k, "sel"); if (near2d) { simpleView(false); hideLines(false); } } paint();
  const box = $("#info"); panel();
  if (!k) {
    box.innerHTML = isPure() && !live() ? `<h2>Fokusmodus</h2><p>Nur die Gebiete und ihre Vorwahlen. Keine Städte, keine Provinzgrenzen, und nichts leuchtet auf.</p><p>Geh von Nummer zu Nummer und merk dir, wo sie liegt. Dann teste dich mit <b>Quiz</b>.</p><button class="btn" id="unbare" title="F">Fokusmodus beenden</button>` : "";
    if (mode === 3 && !isPure() && !Q && !lesson && !guide) { const l = list2d(); box.innerHTML = l.html; l.wire(box); }
    if ($("#unbare")) $("#unbare").onclick = () => { setBare(false); $("#gear")?.focus(); }; return;
  }
  hideTip();
  const f = FAM[fam(k)], r = REG[mode][k], cs = byKey[mode][k], one = cs.length === 1 && D.towns[cs[0]][4], bs = GEO ? GEO.borders[mode].filter(b => b.a === k || b.b === k) : [], fk = Object.keys(D.r3).filter(q => fam(q) === fam(k));
  box.innerHTML = `<div id="code">${badge(k)}<strong>${mode === 2 ? esc(f.n) : cs.slice(0, 2).map(c => refs.link(esc(name(c)))).join(", ")}</strong><button class="x" id="x" aria-label="Schließen" title="Schließen (Esc)">×</button></div>
    <p class="soft where">${one ? (D.towns[cs[0]][5] && D.towns[cs[0]][5] !== name(cs[0]) ? `Heute Teil von ${refs.prov(D.towns[cs[0]][5])}` : city(cs[0]) !== name(cs[0]) ? refs.link(esc(city(cs[0]))) : "") : andList(r.p.filter(([, q], i) => !i || q > .12).slice(0, 3).map(([n]) => refs.prov(n)))}</p>
    ${mode === 3 && tipFor(k) ? `<p class="hook">${refs.link(esc(tipFor(k)))}</p>` : ""}
    ${fk.length > 1 ? `<button class="btn main" id="drill">${fam(k)}x üben (${fk.length} Vorwahlen)</button>${mode === 3 ? '<button class="btn" id="near"></button>' : ""}` : ""}
    ${mode === 3 ? tip4(k, tog4([k])) : ""}
    ${mode === 3 && linesOf(fam(k)).length ? `<div class="hook" id="fk">${patBtn(openP, true)}${openP ? wayRows(fam(k)) : ""}</div>` : mode === 3 && f.k ? `<details id="fk"${openF ? " open" : ""}><summary>So ist ${fam(k)}x geteilt</summary>${wayRows(fam(k))}</details>` : ""}
    ${bs.length ? `<details id="bd"${openB ? " open" : ""}><summary>Wo die Grenzen verlaufen (${bs.length})</summary><div class="bl-list">${bs.map((b, i) => `<button data-b="${i}"><b class="code">${k} | ${b.a === k ? b.b : b.a}</b><br><span class="small soft">${esc(brief(b))}</span></button>`).join("")}</div></details>` : ""}`;
  { const w = $(".where"); if (!w.textContent || w.textContent === $("#code strong").textContent) w.remove(); }
  $("#x").onclick = () => { pinned = null; src = null; $("#find").value = $("#found").textContent = ""; show(null); };
  nearBtn(); if ($("#drill")) $("#drill").onclick = () => { const f = fam(k); setMode(3); fillSets(f); begin(); };
  if ($("#fk .pat")) $("#fk .pat").onclick = () => { openP = !openP; store.set("pattern", openP); show(null); show(k); $("#fk .pat").focus({preventScroll:true}); };
  if ($("#fk")) $("#fk").ontoggle = e => { if (openF !== e.target.open) { openF = e.target.open; store.set("family", openF); paint(); } };
  if ($("#bd")) $("#bd").ontoggle = e => { openB = e.target.open; };
  box.querySelectorAll("[data-b]").forEach(e => e.onclick = () => { const b = +e.dataset.b; openGuide(b, bs, k); });
}

/* ---- border guide ---- */
let guide = null, tour = null;
const andList = a => a.length < 2 ? a.join("") : a.slice(0, -1).join(", ") + " und " + a.at(-1);
const brief = b => b.p.length && b.p[0][1] >= 20 ? `Meist zwischen ${b.p[0][0].replace(" and ", " und ")}`.replace("Meist", b.p[0][1] >= 55 ? "Meist" : "Teils") : b.r.length ? `Teils entlang des Flusses ${b.r[0][0]}` : b.x.length ? `Zwischen ${b.x[0][1]} und ${b.x[0][2]}` : b.n[0].length && b.n[1].length ? `Zwischen ${b.n[0][0][0]} und ${b.n[1][0][0]}` : "Verläuft durch offenes Land";
function openGuide(i, list, from) {
  if (live()) return; leave2d(); const b = list[i]; if (shown) cls(shown, "sel", false); shown = pinned = null; guide = b; tour = {i, list, from}; clearCls("sel", "dim"); hideTip(); panel();
  for (const k in REG[mode]) cls(k, "dim", k !== b.a && k !== b.b);
  const note = (C.borders || {})[b.a + "|" + b.b], facts = [], pair = (t, by = " und ") => t.split(" and ").map(refs.prov).join(by); b.m = note ? refs.towns(esc(note)) : [];
  if (b.p.length === 1) facts.push(`${b.p[0][1] >= 95 ? "Ganz" : "Zu etwa " + b.p[0][1] + " %"} entlang der Provinzgrenze zwischen ${pair(b.p[0][0])}.`);
  else if (b.p.length) facts.push(`Sie folgt den Provinzgrenzen zwischen ${andList(b.p.map(([n, s]) => `${pair(n, "/")} (${s}%)`))}.`);
  if (b.r.length) facts.push(`Sie verläuft ein Stück entlang von: ${andList(b.r.map(r => refs.river(r[0])))}.`);
  const now = k => byKey[mode][k].length === 1 ? D.towns[byKey[mode][k][0]][5] : null;
  if (now(b.a) && now(b.a) === now(b.b)) facts.push(`Beide Seiten gehören seit 2025 zu ${refs.prov(now(b.a))}, neue Karten zeigen hier also keine Grenze.`);
  if (!facts.length) facts.push("Hier gibt es keine Provinzgrenze und keinen großen Fluss. Merk dir die Orte auf beiden Seiten.");
  $("#info").innerHTML = `<div class="tour"><span class="small soft">Grenze ${i + 1} von ${list.length}</span><button class="btn" id="gp" ${i ? "" : "disabled"}>Zurück</button><button class="btn" id="gn" ${i < list.length - 1 ? "" : "disabled"}>Weiter</button></div>
    <div class="pair">${badge(b.a)}|${badge(b.b)}</div><p class="hook">${note ? refs.link(esc(note)) : facts[0]}</p>
    <p class="small keys"${b.s.some(v => v[0] !== "n") ? "" : " hidden"}>${[["p", "Provinzgrenze"], ["r", "Fluss"], ["n", "offenes Land"]].filter(([q]) => b.s.some(v => v[0] === q)).map(([q, l]) => `<span class="key ${q}"></span>${l}`).join(" &nbsp; ")}</p>
    <details id="gd"${openG ? " open" : ""}><summary>Mehr zu dieser Grenze</summary>${note || facts.length > 1 ? `<p>${facts.slice(note ? 0 : 1).join(" ")}</p>` : ""}
    ${b.x.length ? `<table>${b.x.map(x => `<tr><td>${refs.link(x[0])}</td><td>${refs.town(x[1], ...x[5])} <b class="code">${b.a}</b> → ${refs.town(x[2], ...x[6])} <b class="code">${b.b}</b></td></tr>`).join("")}</table>` : ""}</details>
    <div class="row"><button class="btn" id="gr">${road ? "Auf der Lernkarte zeigen" : "Auf der Straßenkarte zeigen"}</button><button class="btn" id="gx">Schließen</button></div>`;
  $("#gd").ontoggle = e => { openG = e.target.open; };
  $("#gp").onclick = () => openGuide(i - 1, list, from); $("#gn").onclick = () => openGuide(i + 1, list, from); $("#gr").onclick = () => setRoad(!road); $("#gx").onclick = () => { endGuide(); show(from && mode === (from.length > 2 ? 3 : mode) ? (pinned = from) : null); fit(); };
  const q = b.m.reduce((q, [, x, y]) => [Math.min(q[0], x), Math.min(q[1], y), Math.max(q[2], x), Math.max(q[3], y)], b.q), m = Math.max(q[2] - q[0], q[3] - q[1]) * .18 + 3; tour.box = [q[0] - m, q[1] - m, q[2] + m, q[3] + m]; fit(tour.box);
}
function endGuide() { guide = tour = null; panel(); clearCls("dim"); paint(); }
function drawGuide(p, s, put, free, named) {
  for (const [, d] of guide.s) el("path", {d, class:"bd c"}, p.gB); for (const [k, d] of guide.s) el("path", {d, class:"bd " + k}, p.gB);
  const seen = [], pts = [...(guide.m || []).map(t => [t[0], t[1], t[2], refs.codeAt(t[1], t[2]), t[3]]), ...guide.x.flatMap(x => [[x[1], ...x[5], guide.a], [x[2], ...x[6], guide.b]]), ...guide.n[0].map(t => [t[0], t[1], t[2], guide.a]), ...guide.n[1].map(t => [t[0], t[1], t[2], guide.b])];
  const side = {}, show = pts.filter(([t, x, y, k], i) => p.sees(x, y) && !seen.some(q => q[0] === t || Math.hypot(q[1] - x, q[2] - y) < .6) && (i < (guide.m || []).length || (side[k] || 0) < 2) && seen.push([t, x, y]) && (side[k] = (side[k] || 0) + 1)); // all places the hint names, otherwise two on each side
  for (const [, x, y] of show) free(x - 5 / s, y, 10, 10); // keep labels off every dot
  for (const [t, x, y, k, full] of show) {
    const e = el("circle", {cx:x, cy:y, r:5 / s, class:"bt"}, p.gX); e.style.fill = k ? tint(k) : "#fff"; e.style.stroke = "#141a22"; named.add(full || t);
    nameTown(p, s, free, put, x, y, t, "bl", 13, !!full);
  }
}

/* ---- lookup ---- */
$("#find").addEventListener("input", e => {
  const t = e.target.value.trim(), out = $("#found"); let c = null; src = null; if (guide) endGuide();
  if (/\d/.test(t)) {
    const d = C.parse(t); if (d.length < 2) { out.textContent = ""; pinned = null; return show(null); }
    c = CODES.filter(c => d.startsWith(c)).sort((a, b) => b.length - a.length)[0];
    const k = c ? pre(c, mode) : Object.keys(REG[mode]).find(k => d.startsWith(k)) || (d.length < mode && fam(d) in FAM ? null : undefined);
    if (k === undefined) { out.textContent = C.noCode ? C.noCode(d) : "Keine Vorwahl beginnt so."; pinned = null; return show(null); }
    out.textContent = c ? `Vorwahl 0${c}: ${name(c)}` : k ? "" : "Gib noch eine Ziffer ein."; pinned = k; return show(k);
  }
  const hit = s => fold(s || "").split(/\s/).some((w, i, a) => a.slice(i).join(" ").startsWith(fold(t)));
  if (t.length > 1) c = CODES.filter(c => hit(name(c)) || hit(D.towns[c][4])).sort((a, b) => D.towns[b][3] - D.towns[a][3])[0];
  out.textContent = c ? `${name(c)}${city(c) !== name(c) ? ` (${city(c)})` : ""}: Vorwahl 0${c}` : t.length > 1 ? "Nicht gefunden. Nur der Hauptort jeder Vorwahl steht hier." : "";
  pinned = c ? pre(c, mode) : null; show(pinned);
});

/* ---- progress ---- */
addEventListener("synced", () => { Sync.refill(LV, store.get("levels", {})); Sync.refill(SEEN, store.get("seen", {})); Sync.refill(BEST, store.get("best", {})); Sync.refill(RIGHT, scoresNow()); if (!Q && !lesson) chips(); }); // progress came from another device (sync.js)
function chips(missed = []) {
  const ov = overall(LV, RIGHT), lv = k => ov[k] || 0, ks = Object.keys(REG[mode]), best = bestIn(RIGHT, "known", ks, k => lv(k) >= 3);
  $("#pruns").innerHTML = Round.runsButton(); $("#ptext").textContent = [`${best.done} von ${ks.length} gelernt`, toRepeat(best.again)].filter(Boolean).join(" · "); $("#pbar").style.width = best.again ? "100%" : ks.reduce((s, k) => s + Math.min(3, lv(k)), 0) / ks.length / .03 + "%"; Later.seat($("#plater"), C.key + "/" + mode); seatNext(C.key, mode, best.done >= ks.length); $("#csum").textContent = `Alle ${ks.length} Vorwahlen`;
  $("#chips").innerHTML = ks.map(k => `<button data-c="${k}" class="${missed.includes(k) ? "miss" : ""}" style="--lv:${Math.min(3, lv(k))}" ${live() ? "disabled" : ""} aria-label="${k}, ${Math.min(3, lv(k))} von 3">${k}</button>`).join("");
}
$("#chips").addEventListener("click", e => { const k = e.target.dataset.c; if (!k) return; if (guide) endGuide(); src = null; pinned = k; show(k); if (!panes[0].sees(...REG[mode][k].l[0])) fit(); });

/* ---- what to practice ---- */
const dueKeys = () => Object.keys(REG[mode]).filter(due);
let setId = "all", ordered = store.get("order", false); // what the next quiz asks, and whether it counts up
const rankOf = k => { const i = waysOf(fam(k)).flat().indexOf(k); return +fam(k) * 100 + (i < 0 ? +k.slice(2) : i); }, inOrder = ks => [...ks].sort((a, b) => mode === 3 ? rankOf(areaOf(a)) - rankOf(areaOf(b)) || nthOf(a) - nthOf(b) : a.localeCompare(b)), bestKey = (set, row, t = kind()) => own(mode, t) + "." + set + (road ? ".road" : "") + (row ? ".order" : "");
const inPieces = () => Object.keys(REG[mode]).filter(k => REG[mode][k].l.length > 1), splitOn = () => kind() === "split" && inPieces().length > 2; // areas in more than one piece: what this kind of quiz is about, so it is chosen at first
function setList() { // everything there is to choose from: [id, text, codes]
  const o = [["all", "Alle Vorwahlen", keysFor("all")]], d = kind() === "find" ? dueKeys().slice(0, 20) : []; if (d.length) o.push(["due", "Zu wiederholen", d]); if (splitOn()) o.push(["split", "Nur geteilte Gebiete", keysFor("split")]);
  if (mode === 3) { o.push(["top", C.top.label, keysFor("top")]); for (const f in FAM) { const ks = keysFor(f); if (ks.length > 1) o.push([f, `${f}x ${FAM[f].n.split(":")[0]}`, ks]); } } return o;
}
function fillSets(want) { setId = !want && splitOn() ? "split" : "all"; if (want && (want === "due" ? dueKeys().length : setList().some(o => o[0] === want))) setId = want; } // all codes, unless something else is picked
const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = chance() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
function keysFor(set) {
  const all = Object.keys(REG[mode]);
  if (set === "due") return dueKeys().slice(0, 20);
  if (set === "split") return inPieces(); if (set === "top") return C.top.codes.slice(); if (set in FAM) return all.filter(k => fam(k) === set); return all;
}

/* ---- quiz ---- */
let Q = null, tick = 0, wait = 0;
var lesson = null; // set by lesson.js while a lesson is open
const fmt = ms => { const s = ms / 1000 | 0; return `${s / 60 | 0}:${String(s % 60).padStart(2, "0")}`; };
const rnd = (a, b) => a + chance() * (b - a + 1) | 0;
function makeNumber(k) { // a random number in one of the ways it is written on signs
  let cs = byKey[mode][k].filter(c => Q.set !== "top" || C.top.codes.includes(c)); if (Q.id.includes("#")) { const p = new Path2D(pieceOf(Q.id)), own = cs.filter(c => pieceCtx.isPointInPath(p, D.towns[c][1], D.towns[c][2])); if (own.length) cs = own; } // a town of this piece
  const w = cs.map(c => Math.sqrt(D.towns[c][3] + 1)); let t = chance() * w.reduce((a, b) => a + b, 0), c = cs[0];
  for (let i = 0; i < cs.length; i++) if ((t -= w[i]) <= 0) { c = cs[i]; break; }
  const f = C.formats(c, rnd), m = Math.min(mode, c.length);
  return {c, f:f[rnd(0, f.length - 1)].replace("{}", `<mark>${c.slice(0, m)}</mark>${c.slice(m)}`)};
}
function seat() { // the question never covers the map: in the side panel, on phones above the map
  const h = $("#hud"), to = $(narrow() ? "#side-r" : "#panel"); if (h.parentNode !== to) if (narrow()) to.prepend(h); else $("#lookup").after(h);
}
const infoNow = () => ({map:HIST.mapBy(C.id), mode, type:Q.type, set:Q.set, label:Q.label, row:Q.row, road, rush:Q.rush, some:Q.some}), chipsNow = () => Chips.list(infoNow()).map(Chips.chip).join(""), howNow = () => Chips.list(infoNow())[0].i; // what is running, in pictures
const tagsOf = q => [`${mode}-stellig`, q.label, q.type !== "find" && TYPES[q.type], q.row && "der Reihe nach", road && "Straßenkarte", Round.many(q.some), Round.tag(q.rush)].filter(Boolean), nowText = () => tagsOf(Q).map(esc).join(" · "); // above the clock: which quiz is running
function begin(only, row, from, run) { // only: just these, row: in order, from: the set they were missed in, run: a round that goes on after a reload
  picker?.close(true); row = !!row; leave2d();
  clearTimeout(wait); clearInterval(tick); clearCls("good", "bad", "target", "done", "dim", "sel", "hot", "missed"); guide = tour = pinned = null; $("#panel").scrollTop = 0;
  Duel.free(); const rival = Duel.take(), set = setId, t = kind(), seed = rival?.seed ?? Duel.seed(), full = only || asked(keysFor(set), t), keys = run?.keys || rival?.keys || (only ? only : Round.cut(full, seed)), some = !only && keys.length < full.length ? keys.length : 0; if (!keys.length) return; Q = null; show(null);
  Q = {some, from:only && from, set:only ? "retry" : set, type:t, label:only ? `${keys.length} ${keys.length === 1 ? "falsche Vorwahl" : "falsche Vorwahlen"}` : set === "all" ? t === "split" ? `Alle ${full.length} Stücke` : `Alle ${full.length} Vorwahlen` : `${set === "due" ? "Wiederholen" : setList().find(o => o[0] === set)[1]} (${full.length})`, row, keys, rival, seed, queue:rival ? [...keys] : row ? inOrder(keys) : mixUp(keys, inOrder(keys), own(mode + set, t)), solved:new Set(), missed:new Set(), asked:0, right:0, streak:0, rush:Round.rush, log:[], t0:performance.now()}; if (run) Round.goOn(Q, run);
  document.body.classList.add("quiz"); HIST.follow(); hideTip(); panel(); looks(); $("#go").textContent = "Beenden"; $("#go").classList.remove("main"); $("#hud").hidden = false; $("#lookup").hidden = true; seat(); folded = false; foldSide(); $("#panel").scrollTop = 0;
  $("#hud").innerHTML = `<p id="which">${howNow()}${nowText()}</p><div class="top"><span id="clock" role="timer">0:00</span><span id="score"></span></div><div class="bar"><i id="fillbar"></i></div>${Duel.bar(Q)}${Round.bar(Q)}
    ${t === "find" ? `<div id="num"></div>` : `<div id="nums" role="group" aria-label="Antworten"></div>`}<div class="row"><button class="btn" id="hint" title="H. Kostet 1 Punkt">Tipp</button><button class="btn" id="skip" title="S">Zeigen</button>${Round.rest(Q)}</div><p id="msg" aria-live="polite"></p>`;
  $("#hint").onclick = hint; $("#skip").onclick = () => answer(null);
  if (t !== "find") { // all numbers that can be right. After a round only the missed ones are asked, but the list stays complete
    const all = [...new Set((only || some ? keysFor(set) : keys).map(areaOf))]; Q.list = codeList($("#nums"), inList(all).map(k => ({k, code:k, g:fam(k), c:tint(k)}))); $("#nums").onclick = e => { const b = e.target.closest("[data-p]"); if (b && live() && !again2(e)) answer(b.dataset.p); };
  }
  $("#info").innerHTML = "";
  tick = setInterval(() => { $("#clock").textContent = fmt(Math.max(0, performance.now() - Q.t0)); }, 200); Round.lead(Q);
  if (set in FAM && !only) { for (const k in D.r3) if (fam(k) !== set) cls(k, "dim"); fit(D.r2[set].b); } else fit();
  chips(); ask(); if (run?.hinted) hint(); if (run && t === "find" && opt.keep) for (const k of new Set([...Q.solved].map(areaOf))) if (allDone(k)) cls(k, "done"); Duel.run(Q); Round.keep(Q); if (narrow()) { mapRoom(); fit(set in FAM ? D.r2[set].b : undefined, true); } Round.start(Q, `<div class="which chips">${chipsNow()}</div>`); // phones: the question and the map on one screen
}
const inList = ks => [...ks].sort((a, b) => fam(a).localeCompare(fam(b)) || (+a.at(-1) || 10) - (+b.at(-1) || 10)), allDone = k => (ids => ids.length && ids.every(id => Q.solved.has(id)))(asked([k], Q.type).filter(id => !Q.some || Q.keys.includes(id))), marks = () => Q.list?.mark({done:new Set(opt.keep ? Q.keys.map(areaOf).filter(allDone) : []), right:Q.reveal && Q.key, wrong:Q.reveal && Q.wrong, off:k => Q.near && fam(k) !== Q.near});
function goOn(k) { // right region clicked: the next number is there at once, the region stays green for a moment
  const done = Q.type === "find" ? describe() : `<b>${Q.key}</b>: ${describe()}`, was = Q.id; Q.at = performance.now(); ask(done); if (!live()) return; if (Q.type !== "find") { Q.flash = was; paint(); wait = setTimeout(() => { if (!live()) return; Q.flash = null; paint(); }, 700); return; } cls(k, "good"); wait = setTimeout(() => clearCls("good"), 700);
}
function ask(done) {
  clearCls("good", "bad", "target"); Duel.share(Q); if (!Q.queue.length && !Q.cur) return finish();
  if (!Q.row && Q.queue.length > 1 && Q.queue[0] === Q.id) Q.queue.push(Q.queue.shift());
  Q.told = done ? Q.code : null; Q.id = Q.cur || Q.queue.shift(); Q.cur = null; Duel.deal(Q, Q.id); Q.key = areaOf(Q.id); Q.reveal = Q.hinted = 0; Q.wrong = Q.near = Q.flash = null; const n = makeNumber(Q.key); Q.code = n.c;
  if ($("#num")) $("#num").innerHTML = `<span>${n.f}</span>`; else { marks(); const [x, y] = REG[mode][Q.key].l[nthOf(Q.id)]; if (!panes[0].sees(x, y)) fit(Q.set in FAM ? D.r2[Q.set].b : undefined); } $("#msg").className = ""; if (done) $("#msg").innerHTML = `<span class="yes">✓ ${done}</span>`; else $("#msg").textContent = Q.type !== "find" ? "Welche Nummer hat das markierte Gebiet? Klick sie an oder tipp sie ein." : Q.asked ? "Woher kommt diese Nummer?" : `Klick auf ${road ? "den Ort" : "das Gebiet"}, aus dem diese Nummer kommt. Die ersten ${mode} Ziffern der Vorwahl entscheiden.`;
  $("#hint").disabled = $("#skip").disabled = false; score(); paint(); Round.ask(Q, () => answer(null));
}
function score() { const n = Duel.points(Q.log); if (n > (Q.shown || 0)) plusOne($("#score"), "afterend", n - (Q.shown || 0)); Q.shown = n; $("#score").innerHTML = `${flame(Q.streak)}${Q.rival ? "" : `<span class="pts${n > 999 ? " big" : ""}">${HIST.pts(n).replace(/^[\d.,]+/, "$&<i>")}</i></span>`}${Q.solved.size} / ${Q.keys.length}`; $("#fillbar").style.width = Duel.part(Q) / Q.keys.length * 100 + "%"; streakUp(Q); }
const LONG = CODES.some(c => c.length > 3), isTown = c => `ist ${esc(name(c))}${city(c) !== name(c) ? ` (${esc(city(c))})` : ""}${LONG && mode === 3 && c.length === 3 ? `<span class="small soft">, nur 3 Ziffern</span>` : ""}`, describe = () => `<b>0${Q.code}</b> ${isTown(Q.code)}`; // the town in brackets is the one on the map
function hint() {
  if (!live() || Q.reveal || Q.hinted) return; Q.hinted = 1; $("#hint").disabled = true;
  if (mode === 3 && !(Q.set in FAM)) { for (const k in D.r3) cls(k, "dim", fam(k) !== fam(Q.key)); Q.near = fam(Q.key); marks(); $("#msg").innerHTML = `Tipp: Es liegt im Gebiet <b>${fam(Q.key)}</b> . ${esc(FAM[fam(Q.key)].n)}.`; }
  else if (mode === 3) $("#msg").innerHTML = `Tipp: Denk an ${esc(city(Q.code))}.`;
  else $("#msg").innerHTML = `Tipp: ${esc(andList(REG[2][Q.key].p.slice(0, 2).map(p => p[0])))}.`;
}
function answer(k) {
  if (k && k !== Q.key && opt.keep && allDone(k)) return; // it is green already: a slip, no answer
  clearTimeout(wait); clearCls("good"); Q.flash = null; const pick = Q.type !== "find";
  if (Q.reveal) { // after a miss only a click on the right region goes on
    if (!k) return; clearCls("bad");
    if (k === Q.key) return goOn(k);
    Q.wrong = k; cls(k, "bad"); $("#msg").className = "bad"; $("#msg").innerHTML = `Das ist ${k}. Klick auf <b>${Q.key}</b>, gelb markiert, um weiterzumachen.`; marks(); paint(); return;
  }
  Q.asked++; $("#hint").disabled = $("#skip").disabled = true; if (!(Q.set in FAM)) clearCls("dim");
  if (k === Q.key) {
    Round.note(Q, Q.id, true); Q.right++; Q.streak++; Q.solved.add(Q.id); record(Q.id, Q.hinted ? null : true, Q.row, Q.missed.has(Q.id), Q.type);
    if (opt.keep && allDone(k)) cls(k, "done"); goOn(k); if (live()) chips(); return;
  }
  Round.note(Q, Q.id, false); Q.rival?.see?.(Q.id, k || ""); Q.reveal = true; Q.told = Q.code; Q.streak = 0; Q.wrong = k; Q.missed.add(Q.id); record(Q.id, false, Q.row, false, Q.type);
  Q.queue.splice(Q.row ? Q.queue.length : Math.min(3, Q.queue.length), 0, Q.id); // in order: again at the end
  if (k) cls(k, "bad"); if (pick) { Q.near = null; marks(); } else cls(Q.key, "target");
  const tip = mode === 3 && tipFor(Q.key);
  $("#msg").className = k ? "bad" : ""; $("#msg").innerHTML = `${k ? `Das war ${k}. ` : ""}${pick ? `Das ist <b>${Q.key}</b>: ${describe()}. Klick auf die ${Q.key}, um weiterzumachen.` : `${describe()}. Klick auf den gelb markierten Ort, um weiterzumachen.`}${tip ? `<br><span class="small soft">${refs.link(esc(tip))}</span>` : ""}`;
  if (!pick && !panes[0].sees(...REG[mode][Q.key].l[0])) fit();
  score(); chips(); paint(); if (k && !pick) leadTo(REG[mode][Q.key].l);
}
Round.kit = {at:() => [C.id, mode, C.id + "|" + bestKey("all", false) + "|" + kind() + (Round.rush ? ".r" + Round.rush : "")], title:() => `Vorwahlen ${C.country}, ${mode}-stellig`, pre:() => "", name:f => areaOf(f), begin(ids) { if (typeof lesson !== "undefined" && lesson) return; const all = asked(Object.keys(REG[mode]), kind()); begin(ids.every(id => all.includes(id)) ? ids : asked([...new Set(ids.map(areaOf))], kind()) /* they were asked in another way: pieces or whole codes */, false, "all"); }};
function finish() {
  clearInterval(tick); const ms = performance.now() - Q.t0, miss = [...Q.missed], codes = [...new Set(miss.map(areaOf))], id = bestKey(Q.set, Q.row, Q.type) + Round.key(Q.rush) + Round.manyKey(Q.some), team = Duel.own(Q), fixed = !team && !["retry", "due"].includes(Q.set), old = BEST[id], rec = fixed && (!old || ms < old);
  if (rec) { BEST[id] = Math.round(ms); store.set("best", BEST); }
  const name0 = Q.label.replace(/ \(\d+\)$/, ""), times = Round.facts(Q, {type:Q.type, road, all:Object.keys(REG[mode]).length}), h = team || Q.set === "retry" ? null : HIST.add({some:Q.some, med:times.med, rate:times.rate, id:C.id + "|" + bestKey(Q.set, Q.row, Q.type), rush:Q.rush, store:C.id, mode, set:Q.set, type:Q.type, row:Q.row, road, label:name0, n:Q.keys.length, missed:miss.length, ms, log:Q.log, pre:Round.kit.pre(), old, live:!!Q.rival?.live, hard:hardOf(Q.keys.length, Q.row, Q.type), show:showOf()}), over = {...Q, road};
  const fin = Q.set === "due"; Q.over = true; Q.reveal = false; idle(); $("#hud").hidden = false; fillSets(Q.set === "retry" ? setId : Q.set === "due" ? "all" : Q.set);
  // a result is often shared as a picture: it says which quiz it was
  dueSigns(); const hard = over.hard = hardOf(Q.keys.length, Q.row, Q.type); over.show = showOf();
  const ways = picker.ways(over, miss, begin); const card = {rec:h?.run ? !!h.run.best && !!h.run.was : rec && !!old, like:Later.button(C.key + "/" + mode) + HIST.rate(C.id, mode, Q.type), Q, ms, times, miss:miss.length, tags:`<b>Vorwahlen: ${C.country}</b><div class="qrow">${chipsNow()}</div>${HIST.badge(C.id, mode)}${HIST.meter(hard, HIST.lvOf(C.id, mode), true)}`, words:h?.say, gain:h?.gain, best:Round.bestLine(h) || (fixed ? `${rec ? (old ? `Neue Bestzeit. Vorher: ${fmt(old)}.` : "Erste Bestzeit gespeichert.") : `Bestzeit: ${fmt(old)}.`}` : ""), again:miss.length ? `<p class="small">Schau dir diese noch mal an:</p><div class="row again">${codes.map(k => `<button class="btn code hue" style="--c:${tint(k)};--i:#141a22" data-m="${k}" data-ref="k|${k}">${k}</button>`).join("")}</div>` : "",
    buttons:ways.html, after:`${h ? HIST.button("hshare") + Duel.button(Q) : ""}${playBtn}`, name:areaOf, ref:id => `data-ref="k|${areaOf(id)}"`};
  $("#hud").innerHTML = Round.result(card); Round.wire(card);
  if (h) $("#hshare").onclick = () => shareRound(over, miss, ms, h, name0); if ($("#dare")) $("#dare").onclick = () => Duel.send({Q:over, ms, all:everything(over.type), title:Duel.kit.title, what:tagsOf({...over, label:name0}), link:linkTo(over), live() { setId = over.set; Live.host(); }});
  $("#hud").querySelectorAll("[data-m]").forEach(e => e.onclick = () => { src = null; pinned = e.dataset.m; show(pinned); });
  ways.wire(); $("#close").onclick = stop;
  chips(codes); shown = null; show(null); $("#panel").scrollTop = 0; fit(); for (const k of codes) cls(k, "missed"); paint(); Live.watch() || Round.replay(Q.log.map(l => areaOf(l[0]))); if (!miss.length && Q.set !== "retry") confetti(Q.set === "all" ? 1.5 : .85);
}
function shareRound(q, miss, ms, h, what) { // the map with everything of this round in color, what was missed as an outline
  const mine = new Set(q.keys.map(areaOf)), no = new Set(miss.map(areaOf)), R = REG[mode], title = HIST.nameOf(HIST.mapBy(C.id)), duel = Duel.tale(q, ms), lv = HIST.lvOf(C.id, mode), kind = [`${mode}-stellig`, q.type !== "find" && TYPES[q.type], q.row ? "Der Reihe nach" : "Gemischt", q.road && "Straßenkarte", Round.many(q.some)].filter(Boolean), hot = HIST.hotOf(q, lv, TYPES[q.type], Round.level(q.rush, {type:q.type, road:q.road, all:Object.keys(R).length})), say = duel ? `${duel.say} ${title}, ${what}. ${duel.ask}` : `${title}, ${what} (${[...hot.filter(t => kind.includes(t)), ...kind.filter(t => !hot.includes(t))].join(", ")}): ${miss.length ? `${q.keys.length - miss.length} von ${q.keys.length} beim ersten Versuch richtig` : `perfekte Runde, alle ${q.keys.length} richtig`} in ${fmt(ms) + (q.rush ? ", " + Round.tag(q.rush) : "")}. Schwierigkeit: ${HIST.meterText(q.hard, lv)} ${miss.length ? "Schaffst du mehr?" : "Schaffst du das auch?"}`;
  return HIST.share(HIST.quizCard({title, lv, hot, tags:[kind[0], what, ...kind.slice(1), Round.tag(q.rush)].filter(Boolean), med:h.med, log:q.log, n:q.keys.length, missed:miss.length, ms, kept:h.kept, hard:q.hard, duel, map:{fit:D.fit, road:q.road && {land:Object.values(GEO.base.land).join(""), own:Object.values(D.r2).map(v => v.d).join(""), lakes:GEO.base.lakes, rivers:GEO.base.rivers.map(v => v[1]).join(""), lines:D.prov, roads:GEO.base.roads.map(v => v[1]).join("")}, near:[...mine].map(k => R[k].d), shapes:Object.keys(R).map(k => [R[k].d, mine.has(k) ? HIST.solid(tint(k)) : "", no.has(k)])}}), say,
    linkTo(q), {right:q.keys.length - miss.length, n:q.keys.length, ms});
}
const someNow = () => Round.part(asked(keysFor(setId), kind()).length); // how many questions are chosen, 0: all
const linkTo = q => LEARN_PAGE + HIST.link({mode, set:q.set, type:q.type === "find" ? "" : q.type, row:q.row, road:q.road, rush:q.rush, some:q.some, show:q.show}, true), everything = t => asked(Object.keys(REG[mode]), t); // everything: what a challenge counts its questions by
/* the full link of what is open, for the address (history.js). In a quiz: what was started. In a lesson, and when only the missed ones are asked again, the address stays as it was */
function openLink() { if (lesson || Q?.set === "retry") return ""; if (Q?.link) return Q.link; const s = linkTo({...(Q || {set:setId, type:kind(), row:ordered, rush:Round.rush, some:someNow()}), road, show:undefined}).replace(/&quiz$/, "") + (Live.code ? "" : Q || picking() ? "&quiz" : ""); if (Q) Q.link = s; return s; }
const goText = () => { const p = picking(); $("#go").innerHTML = goHTML; $("#go").classList.add("main"); $("#go").setAttribute("aria-expanded", p); HIST.follow(); };
function idle() { Round.stop(); Duel.free(); clearTimeout(wait); clearInterval(tick); document.body.classList.remove("quiz"); $("#hud").hidden = true; $("#lookup").hidden = false; goText(); clearCls("good", "bad", "target", "done", "dim", "hot"); looks(); }
function stop() { Q = null; clearCls("missed"); idle(); shown = pinned = null; show(null); chips(); fit(); }
seatGo(); $("#go").onclick = () => live() ? stop() : picking() ? picker.close() : picker.open();
/* what makes a round harder or easier, see hardness in history.js. show: the helps that are on, a shared link brings them along */
function dueSigns() { for (const d of [2, 3]) HIST.dueSign($("#m" + d), !!HIST.again(C.id, d).length); } // also after a round: it may just have been proved
const helpsOf = () => ["keep", ...(road ? [] : ["states"])], hardOf = (n, row, t = kind()) => HIST.hardness({type:t, row, road, n, lv:HIST.lvOf(C.id, mode), part:n < Object.keys(REG[mode]).length / 2, off:helpsOf().filter(k => !opt[k]).length, rush:Round.level(Round.rush, {type:t, road, all:Object.keys(REG[mode]).length})}), showOf = () => ["keep", "states"].filter(k => opt[k]).join();
let lifted = false; // the side panel was closed (focus mode)
picker = quizPicker({
  here:() => [C.id, mode], hard:s => hardOf(s.n, ordered), badge:() => HIST.badge(C.id, mode), rush:() => ({type:kind(), road, all:Object.keys(REG[mode]).length}),
  opened() { lifted = folded; folded = false; if (guide) endGuide(); leave2d(); hov = pinned = null; clearCls("hot", "missed"); if (Q?.over) { Q = null; $("#hud").hidden = true; } show(null); hideTip(); goText(); foldSide(); looks(); if (narrow()) scrollTo(0, 0); fit(); },
  closed() { folded = lifted; goText(); clearCls("dim"); looks(); shown = undefined; show(null); foldSide(); fit(); },
  show(chosen) { for (const k in REG[mode]) cls(k, "dim", !picker.keys.has(k)); paint(); if (chosen && narrow()) fit(FAM[setId] ? D.r2[setId].b : undefined); },
  maps:() => !!GEO, road:() => road, setRoad(v) { setRoad(v); }, types:kinds, type:kind, setType(t) { const other = t !== wanted; wanted = t; store.set("type", t); fillSets(other && setId === "all" ? undefined : setId); HIST.follow(); }, part:(t, row, onRoad) => { const ks = Object.keys(REG[mode]), b = bestOf(ks, row, onRoad, t); return [b.done, asked(ks, t).length, b.again]; }, order:() => mode === 3 ? "Entlang der Linien." : "1, 2, 3…", ordered:() => ordered, setOrdered(v) { ordered = v; store.set("order", v); HIST.follow(); },
  set:() => setId, setSet(id) { setId = id; HIST.follow(); }, count:n => kind() === "split" ? `${n} Stücke` : `${n} ${n === 1 ? "Vorwahl" : "Vorwahlen"}`, start() { begin(undefined, ordered); },
  sets:() => setList().map(([id, label, ks]) => { const f = FAM[id], b = BEST[bestKey(id, ordered) + Round.key(Round.rush) + Round.manyKey(Round.part(asked(ks, kind()).length))], in3 = id === "top" ? new Set(ks.map(c => c in REG[mode] ? c : pre(c, mode))) : new Set(ks);
    return {id, label, n:asked(ks, kind()).length, ...id === "due" ? {done:0} : bestOf(ks, ordered, road, kind()), group:!!f, icon:f ? `<i class="sw" style="background:${tint(id)}"></i>` : "", best:b ? fmt(b) : "", note:f ? (f.k || "").replace(/[[\]]/g, "").replace(/(\d) to (\d)/g, "$1–$2") : id === "due" ? "Schon gelernt. Frisch sie auf, bevor du sie vergisst." : "", keys:() => in3, has:k => ks.includes(k)}; })
});

/* ---- switches ---- */
function looks() { // which map style, and whether the phone code areas are visible on the road map
  recolour();
  document.body.classList.toggle("road", road); document.body.classList.toggle("blind", road && (live() || blind && !picking())); $("#vMap span").textContent = road ? "Lernkarte" : "Straßenkarte"; // like Google Maps: the tile shows the other map
  $("#blindrow").hidden = !road; $("#blind").checked = !blind;
}
function setRoad(v) { road = v && !!GEO; if (!lesson) store.set("road", road); HIST.follow(); looks(); if (road && !lesson) simpleView(false); if (!live() && !guide && !shown) show(null); foldSide(); paint(); if (guide) $("#gr").textContent = road ? "Auf der Lernkarte zeigen" : "Auf der Straßenkarte zeigen"; picker?.refresh(); }
function setMode(m) {
  if (m === mode && panes[0].gL) return; const on = live(), row = Q?.row; if (Q) stop(); guide = tour = null; { const was = near2d; leave2d(); if (was) fit(); } mode = m; store.set("mode", m); HIST.headed(m); pitchAt(m); shown = pinned = hov = null;
  $("#m2").setAttribute("aria-pressed", m === 2); $("#m3").setAttribute("aria-pressed", m === 3); window.Unseen?.here(m); dueSigns(); $("#ph").textContent = "Vorwahlen"; if (GEO) $("#tour").hidden = m === 3; // 3 digits have hundreds of borders: they are in the details of each region
  fillSets(); $("#shade").hidden = mode === 2; draw(); show(null); chips(); if (on) begin(undefined, row); picker?.refresh(); HIST.follow();
}
const pickMode = m => { setMode(m); dispatchEvent(new CustomEvent("level", {detail:m})); }; $("#m2").onclick = () => pickMode(2); $("#m3").onclick = () => pickMode(3); /* the user chose it: the lesson follows */ if (GEO) $("#tour").onclick = () => openGuide(0, GEO.borders[mode]);
$("#vMap").onclick = () => lesson ? lesson.flip() : live() || setRoad(!road);
if (GEO) { // small previews of both maps
  const [x, y, w, h] = D.thumb, vb = [x - w * .5, y - h * .5, w * 2, h * 2].join(" "), a = $(".t-code"), r = $(".t-road"); a.setAttribute("viewBox", vb); r.setAttribute("viewBox", vb);
  for (const k in D.r2) { const f = FAM[k]; el("path", {d:D.r2[k].d, fill:`hsl(${f.h} ${f.s}% 70%)`}, a); } base(r);
}
$("#blind").onclick = () => { blind = !blind; looks(); paint(); };
function setBare(v, keepOpen) { if (v) closeUp(null); bare = v; store.set("bare", bare); $("#bare").setAttribute("aria-pressed", bare); folded = v && !keepOpen && !Q; if (!live() && !guide && !(keepOpen && shown)) { pinned = null; show(null); } foldSide(); paint(); }
/* the side panel closes in focus mode, the button at the edge of the map opens it again. The view stays where it is */
let folding = false;
function foldSide() {
  const on = isPure(), f = on && folded, u = $("#unfold"), was = document.body.classList.contains("folded"); u.hidden = !on; u.setAttribute("aria-expanded", !f); u.setAttribute("aria-label", u.title = f ? "Seitenleiste zeigen" : "Seitenleiste ausblenden");
  if (f === was) return; const near = zoomed(V.s) > 1.02, c = [(map.clientWidth / 2 - V.x) / V.s, (map.clientHeight / 2 - V.y) / V.s], w = map.clientWidth, h = map.clientHeight; document.body.classList.toggle("folded", f);
  if (map.clientWidth === w && map.clientHeight === h) return; folding = true; if (near) { V = keep({s:V.s, x:map.clientWidth / 2 - c[0] * V.s, y:map.clientHeight / 2 - c[1] * V.s}); apply(); } else fit(live() && Q.set in FAM ? D.r2[Q.set].b : undefined, true);
}
$("#unfold").onclick = () => { folded = !folded; foldSide(); };
$("#bare").onclick = () => setBare(!bare); $("#focus").onclick = () => setBare(false);
const provs = () => document.querySelectorAll(".prov").forEach(p => p.toggleAttribute("hidden", !opt.prov && !alt));
function setAlt(v) { alt = v; store.set("borders", alt); $("#alt").checked = alt; provs(); paint(); }
$("#alt").onclick = () => setAlt(!alt);
dark.addEventListener("change", recolour);
document.body.classList.toggle("states", opt.states);
for (const [id, k] of [["oKeep", "keep"], ["oStates", "states"], ["oFour", "four"]]) { $("#" + id).checked = opt[k]; $("#" + id).onchange = e => { opt[k] = e.target.checked; store.set("opt", opt); if (k === "four") document.querySelectorAll("[data-four]").forEach(e => { e.checked = opt.four; }); provs(); document.body.classList.toggle("states", opt.states); if (live()) { new Set([...Q.solved].map(areaOf)).forEach(s => cls(s, "done", opt.keep && allDone(s))); marks(); } paint(); }; }
addEventListener("keydown", e => {
  if (e.ctrlKey || e.metaKey || e.altKey || /INPUT|SELECT/.test(e.target.tagName)) return; const k = e.key.toLowerCase(); if (lesson) return lesson.key(e, k); if (picking() && k !== "r" && k !== "0" && k !== "2" && k !== "3") { if (k === "enter" && e.target === document.body) $("#pgo").click(); return; }
  if (live() && Q.list && (/^[1-9]$/.test(k) || k === "backspace" || Q.list.typed && (k === "0" || k === "enter" && (e.target === document.body || e.target.closest?.("#nums"))))) { if (e.repeat) return; if (k === "enter") e.preventDefault(); /* a number clicked before still has the focus */ const hit = Q.list.key(k); if (hit) answer(hit); return; }
  if (k === "escape") { if (Q) stop(); else if (guide) $("#gx").click(); else if (pinned) { pinned = null; show(null); } else closeUp(null); } else if (k === "h") hint(); else if (k === "p" && live() && !e.repeat) Round.pause(); else if (k === "s" && live() && !Q.reveal) answer(null); else if (k === "r" && (lesson || !live())) setRoad(!road); else if (k === "f" && !road && !guide) setBare(!bare); else if (k === "a" && !road && !guide) setAlt(!alt); else if (k === "2" && !Q) setMode(2); else if (k === "3" && !Q) setMode(3); else if (k === "0") $("#zr").click();
  else if (guide && k === "arrowright") $("#gn").click(); else if (guide && k === "arrowleft") $("#gp").click();
});
{ const c = document.createElement("canvas").getContext("2d"); c.font = "700 100px ui-monospace,Consolas,Menlo,monospace"; document.body.style.setProperty("--digit", (c.measureText("0").width / 100 || .61).toFixed(3)); } // for #num, see map-quiz.css
{ const m = mode; mode = 0; setMode(m); setRoad(road); setBare(bare, !folded); setAlt(alt); fit(undefined, true); }
addEventListener("resize", seat); let rs, first = true; new ResizeObserver(() => { if (first) { first = false; folding = false; return; } if (folding) { folding = false; return; } clearTimeout(rs); rs = setTimeout(() => { if (lesson) lesson.resize(); else if (guide) fit(tour.box, true); else fit(Q && Q.set in FAM ? D.r2[Q.set].b : near2d ? box2d(near2d) : undefined, true); refs.again(); }, 80); }).observe($("#stage"));
function lookOn() { // colors of a round that is watched, see live.js
  clearCls("wok", "wno", "wnow", "wbad", "woff"); const w = Live.seen; if (!w) return paint(); const has = s => new Set([...s].map(areaOf)), ok = has(w.ok), no = has(w.no), now = w.now && areaOf(w.now); for (const k in REG[mode]) cls(k, w.bad === k ? "wbad" : now === k ? "wnow" : no.has(k) ? "wno" : ok.has(k) ? "wok" : "woff"); paint();
}
Duel.kit = {at:() => [mode, kind()].join(), again(run) { if (setList().some(o => o[0] === run.set)) fillSets(run.set); if (run.foe) Duel.against(run.foe); begin(run.set === "retry" ? run.keys : undefined, run.row, run.from, run); }, seat, look:lookOn, what:areaOf, spot:k => Object.hasOwn(REG[mode], k) ? k : "", title:HIST.nameOf(HIST.mapBy(C.id)), all:() => everything(kind()), keys:() => asked(keysFor(setId), kind()), row:() => ordered, inOrder, tags:() => tagsOf({label:setId === "all" ? kind() === "split" ? `Alle ${Duel.kit.keys().length} Stücke` : `Alle ${Duel.kit.keys().length} Vorwahlen` : setList().find(o => o[0] === setId)?.[1], type:kind(), row:ordered, rush:Round.rush, some:someNow()}), link:() => linkTo({set:setId, type:kind(), row:ordered, road, rush:Round.rush, some:someNow(), show:showOf()}), start() { begin(undefined, ordered); }, other() { picker.open(); }, got(id, who) { if (Q.id === id) { clearTimeout(wait); return ask(`<b>${areaOf(id)}</b>: ${esc(who)}`); } score(); paint(); }};
/* links from the overview: ?mode=3&set=weak&start or ?find=0351 */
if (url.get("set") || url.has("type")) fillSets(url.get("set") || "all"); if (location.hash && url.has("quiz") || HIST.exact) ordered = url.has("order"); const run = Round.saved(); if (run) Duel.kit.again(run); else if (Duel.invited(Duel.kit)) ; else if (url.has("quiz")) { ordered = url.has("order"); picker.open(); } else if (url.has("start")) begin(undefined, url.has("order")); else if (url.get("find")) { $("#find").value = url.get("find"); $("#find").dispatchEvent(new Event("input")); }
if (mode === 3 && setId in FAM && !Q && !picking() && !pinned && !document.querySelector("#duel")) { closeUp(setId, true); fit(box2d(setId), true); parted = true; }
HIST.follow(openLink);
