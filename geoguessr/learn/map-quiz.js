/* Learnable map: study view, border guide, road map and timed quiz for one country.
   A page sets window.LEARN (texts, families, number formats) and loads data/<key>.js and geo/<key>.js before this file. See README.md. */
"use strict";
const C = window.LEARN, D = window.LEARN_DATA, GEO = window.LEARN_GEO, FAM = C.families;
document.body.innerHTML = `
<header>
  <div class="name"><a href="learnable-overview.html">← All maps</a><h1>${C.title}</h1></div>
  <div class="seg" role="group" aria-label="Digits to learn"><button id="m2">2-digit</button><button id="m3">3-digit</button></div>
  <div class="seg" role="group" aria-label="Map style"><button id="vCode">Code map</button><button id="vRoad" title="Roads, rivers, cities and borders, like the map in the game (R)">Road map</button></div>
  <button class="btn" id="colour" title="Colour the regions by their first two digits (C)">Colours</button>
  <select id="set" aria-label="What to practise"></select>
  <button class="btn main" id="go">Start learning</button>
</header>
<main>
  <div id="stage">
    <svg id="map" role="group" aria-label="Map of ${C.country}'s phone code regions"><g id="view"></g></svg>
    <div id="side-r"><div id="hud" hidden></div><div id="insets"></div></div>
    <button class="btn" id="blind" hidden>Hide code borders</button>
    <div id="zoom"><button id="zi" aria-label="Zoom in">+</button><button id="zo" aria-label="Zoom out">−</button><button id="zr" aria-label="Show whole country" title="Show whole country (0)">⤢</button></div>
  </div>
  <aside>
    <section id="info" aria-live="polite"></section>
    <section id="lookup"><h2><label for="find">Look up a number</label></h2>
      <input id="find" inputmode="tel" autocomplete="off" placeholder="${C.placeholder}"><p class="small soft" id="found" style="margin-top:6px"></p></section>
    <section><h2 id="ph">Your progress</h2><p class="small soft" id="ptext"></p><div id="chips"></div></section>
    <section><h2>Quiz options</h2>
      <label class="ck"><input type="checkbox" id="oMark"> Highlight the digits that matter</label>
      <label class="ck"><input type="checkbox" id="oKeep"> Keep solved codes on the map</label>
      <label class="ck"><input type="checkbox" id="oProv"> Show province borders</label>
      <p class="small soft" style="margin-top:6px">On the road map the quiz shows no code borders, just like in the game. Keys: <kbd>H</kbd> hint, <kbd>S</kbd> show me, <kbd>R</kbd> road map, <kbd>Esc</kbd> stop. Scroll or pinch to zoom, drag to move.</p></section>
    <section><h2>Play it on GeoGuessr</h2><ul class="links">${C.links.map(([u, t, d]) => `<li><a href="${u}"${/^http/.test(u) ? ' target="_blank" rel="noopener"' : ""}>${t}</a><br><span class="small soft">${d}</span></li>`).join("")}</ul></section>
    <section><h2>About the map</h2><p class="small soft">${C.about} Road map: roads from <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">© OpenStreetMap contributors</a>, rivers and countries from Natural Earth. The quiz numbers are random. Progress is saved in this browser only.</p></section>
  </aside>
</main>`;

const $ = s => document.querySelector(s), NS = "http://www.w3.org/2000/svg";
const el = (n, a, p) => { const e = document.createElementNS(NS, n); for (const k in a) e.setAttribute(k, a[k]); if (p) p.append(e); return e; };
const esc = s => String(s).replace(/[&<>"]/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const fold = s => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/đ/gi, "d").toLowerCase();
const fam = k => k.slice(0, 2), pre = (c, m) => c.slice(0, m);
/* town = [name, x, y, weight, main city?, current province?] */
const CODES = Object.keys(D.towns), name = c => D.towns[c][0], city = c => D.towns[c][4] || D.towns[c][0];
const byKey = {2:{}, 3:{}}, REG = {2:D.r2, 3:D.r3};
for (const m of [2, 3]) { for (const c of CODES) (byKey[m][pre(c, m)] ||= []).push(c); for (const k in byKey[m]) byKey[m][k].sort((a, b) => D.towns[b][3] - D.towns[a][3]); }
const weight = (k, m) => byKey[m][k].reduce((s, c) => s + D.towns[c][3], 0);

/* ---- saved state ---- */
const load = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } }, save = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} };
const store = { get:(k, d) => load(C.id + "." + k, d), set:(k, v) => save(C.id + "." + k, v) };
const url = new URLSearchParams(location.search);
let mode = +(url.get("mode") || store.get("mode", 2)) === 3 ? 3 : 2, colours = store.get("colours", true), road = url.has("view") ? url.get("view") === "road" : store.get("road", false), blind = false;
const LV = store.get("levels", {}), SEEN = store.get("seen", {}), BEST = store.get("best", {});
const opt = Object.assign({mark:true, keep:true, prov:true}, store.get("opt", {}));
const lv = k => LV[k] || 0, DAY = 864e5, GAP = [0, 1, 3, 7, 16, 35]; // days until a code is due again, by level
for (const k in LV) SEEN[k] ||= Date.now();
const due = k => lv(k) > 0 && Date.now() - (SEEN[k] || 0) >= GAP[Math.min(5, lv(k))] * DAY;
function record(k, right) { // one answer: level, time, daily log
  LV[k] = right ? Math.min(5, lv(k) + 1) : right === false ? Math.max(0, Math.min(3, lv(k)) - 1) : lv(k); SEEN[k] = Date.now(); store.set("levels", LV); store.set("seen", SEEN);
  const log = load("learn.log", {}), d = new Date(), t = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; log[t] = (log[t] || 0) + 1; save("learn.log", log);
  save("learn.last", {map:C.key, mode});
}

/* ---- colours: one hue per 2-digit family, neighbours inside it get different shades ---- */
const shade = {};
{ const at = {}; for (const k in D.r3) for (const v of D.r3[k].d.match(/[\d.-]+,[\d.-]+/g)) (at[v] ||= new Set()).add(k);
  const nb = {}; for (const v in at) for (const a of at[v]) for (const b of at[v]) if (a !== b) (nb[a] ||= new Set()).add(b);
  for (const k of Object.keys(D.r3)) { const used = new Set([...(nb[k] || [])].filter(o => fam(o) === fam(k)).map(o => shade[o])); let i = 0; while (used.has(i)) i++; shade[k] = i; } }
const dark = matchMedia("(prefers-color-scheme:dark)"), calm = matchMedia("(prefers-reduced-motion:reduce)");
const tint = k => { const f = FAM[fam(k)], i = k.length === 3 ? shade[k] % 5 : 1; return `hsl(${f.h} ${f.s}% ${[77, 68, 85, 60, 73][i] - (dark.matches ? 9 : 0)}%)`; };
const fillOf = k => colours ? tint(k) : "var(--plain)";

/* ---- map: the main map and its close-ups are drawn the same way ---- */
const map = $("#map"), view = $("#view");
let V = {x:0, y:0, s:1};
const panes = [{svg:map, root:view, get s() { return V.s; }, sees:(x, y) => { const X = x * V.s + V.x, Y = y * V.s + V.y; return X > -20 && Y > -20 && X < map.clientWidth + 20 && Y < map.clientHeight + 20; }}];
$("#insets").style.setProperty("--n", Math.max(1.35, D.insets.length));
const room = () => $("#insets").style.setProperty("--room", $("#stage").clientHeight - 340 - 36 * D.insets.length + "px"); room(); // what the quiz box leaves free
D.insets.forEach(({t, b}) => {
  const box = document.createElement("div"); box.className = "insetbox"; box.style.setProperty("--ar", b[2] / b[3]); box.innerHTML = `<p>${t}</p>`; $("#insets").append(box);
  const svg = el("svg", {viewBox:b.join(" "), role:"group", "aria-label":t}, box);
  panes.push({svg, root:svg, b, get s() { return (svg.clientWidth || 240) / b[2]; }, sees:(x, y) => x > b[0] + b[2] * .02 && x < b[0] + b[2] * .98 && y > b[1] + b[3] * .02 && y < b[1] + b[3] * .98});
});
function base(root) { // offline road map
  const g = el("g", {class:"base"}, root), B = GEO.base;
  for (const n in B.land) el("path", {d:B.land[n], class:"b-out"}, g);
  for (const k in D.r2) el("path", {d:D.r2[k].d, class:"b-in"}, g);
  el("path", {d:B.lakes, class:"b-lake"}, g); for (const r of B.rivers) el("path", {d:r[1], class:"b-riv"}, g);
  el("path", {d:D.prov, class:"b-prov"}, g);
  const all = B.roads.map(r => r[1]).join(""); el("path", {d:all, class:"b-case"}, g); el("path", {d:all, class:"b-road"}, g);
}
function draw() {
  const R = REG[mode];
  for (const p of panes) {
    p.root.textContent = ""; if (GEO) base(p.root);
    const g = el("g", {}, p.root);
    for (const k in R) { const e = el("path", {d:R[k].d, class:"r", "data-k":k}, g); e.style.fill = fillOf(k); }
    if (mode === 3) for (const k in D.r2) el("path", {d:D.r2[k].d, class:"fam"}, p.root);
    el("path", {d:D.prov, class:"prov"}, p.root).toggleAttribute("hidden", !opt.prov);
    if (p.svg === map) for (const i of D.insets) el("rect", {x:i.b[0], y:i.b[1], width:i.b[2], height:i.b[3], class:"box"}, p.root);
    p.gB = el("g", {}, p.root); p.gL = el("g", {}, p.root); p.gX = el("g", {}, p.root);
  }
  paint();
}
const paths = k => document.querySelectorAll(`.r[data-k="${k}"]`);
const cls = (k, c, on = true) => paths(k).forEach(p => p.classList.toggle(c, on));
const clearCls = (...c) => document.querySelectorAll(".r").forEach(p => p.classList.remove(...c));
const recolour = () => document.querySelectorAll(".r").forEach(p => p.style.fill = fillOf(p.dataset.k));
const live = () => Q && !Q.over;

function labelSet() { // which codes may be written on the map right now
  if (live()) return [...new Set([...(opt.keep ? Q.solved : []), ...(Q.reveal ? [Q.key, Q.wrong] : [])])].filter(Boolean);
  return road && blind ? [] : Object.keys(REG[mode]);
}
let shields = null;
const space = s => { const used = []; return (x, y, w, h) => { const b = [x * s, y * s - h / 2, x * s + w, y * s + h / 2]; if (used.some(u => b[0] < u[2] && b[2] > u[0] && b[1] < u[3] && b[3] > u[1])) return false; used.push(b); return true; }; };
function roadLabels(p, s, free, named) { // cities, road numbers and names, placed without overlaps
  const g = p.gB, B = GEO.base, fs = 12, inset = p !== panes[0];
  let n = 0; for (const [t, x, y, w] of B.cities) {
    if (n > (inset ? 14 : 60)) break; if (!p.sees(x, y) || (w < 0 && inset) || named.has(t)) continue;
    const f = w > 1500 ? 14.5 : w > 500 ? 13 : fs, W = t.length * f * .56 + 12, left = !free(x - 5 / s, y, W, f + 5); if (left && !free(x + (5 - W) / s, y, W, f + 5)) continue; n++;
    el("circle", {cx:x, cy:y, r:(w > 500 ? 3.4 : 2.6) / s, class:"b-dot"}, g);
    el("text", {x:x + (left ? -6 : 6) / s, y:y + f * .34 / s, "text-anchor":left ? "end" : "start", class:"b-city", "font-size":f / s, "stroke-width":3 / s, "font-weight":w > 500 ? 700 : 500}, g).textContent = t;
  }
  shields ||= B.roads.map(([n, d]) => { const v = d.match(/[\d.-]+,[\d.-]+/g).map(q => q.split(",").map(Number)); return [n, v]; });
  let m = 0; for (const [t, v] of shields) {
    let k = 0; const W = t.length * 7 + 9; for (let i = 1; i < 12 && k < 2 && m < (inset ? 8 : 46); i++) { const q = v[v.length * i * 5 / 12 % v.length | 0]; if (!p.sees(...q) || !free(q[0] - W / 2 / s, q[1], W, 16)) continue; k++; m++;
      el("rect", {x:q[0] - W / 2 / s, y:q[1] - 7.5 / s, width:W / s, height:15 / s, rx:3.5 / s, class:"b-sh"}, g); el("text", {x:q[0], y:q[1] + .5 / s, class:"b-shn", "font-size":10.5 / s}, g).textContent = t; }
  }
  if (!inset) for (const [t, x, y] of B.provs) { const f = 11.5, W = t.length * f * .74; if (p.sees(x, y) && free(x - W / 2 / s, y, W, 15)) el("text", {x, y, class:"b-big", "font-size":f / s, "stroke-width":3 / s}, g).textContent = t.toUpperCase(); }
}
function focus() { // fade the other regions while one is highlighted
  $("#stage").classList.toggle("focus", !guide && (!!document.querySelector(".r.hot") || (!!pinned && !live())));
}
function paint() { // everything with a constant on-screen size
  focus();
  for (const p of panes) {
    const s = p.s, main = p === panes[0], big = shown && !live() && !guide, put = (g, x, y, t, c, f, w = 3) => { const e = el("text", {x, y, class:c, "font-size":f / s, "stroke-width":w / s}, g); e.textContent = t; return e; };
    p.gB.textContent = p.gL.textContent = p.gX.textContent = ""; p.gL.style.opacity = big ? .4 : 1;
    const free = space(s), named = new Set(); // named = towns already labelled by the study view
    const force = new Set(live() && Q.reveal ? [Q.key, Q.wrong] : guide ? [guide.a, guide.b] : []);
    for (const k of labelSet()) { if (shown === k && big) continue;
      REG[mode][k].l.forEach(([x, y, r], i) => {
        if (!p.sees(x, y)) return; const px = r * s, f = mode === 2 ? (px < 8 ? 12 : 19) : 12.5;
        if (px < (mode === 2 ? 3.4 : 9.5) && !(force.has(k) && i === 0)) return;
        const F = Math.min(f * (px > 40 ? 1.25 : 1), 24); free(x - F * .3 * k.length / s, y, F * .6 * k.length, F); put(p.gL, x, y, k, "lab", F);
      }); }
    if (guide) drawGuide(p, s, put, free);
    else if (big) byKey[mode][shown].slice(0, main ? 14 : 99).forEach((c, i) => {
      const [, x, y] = D.towns[c]; if (!p.sees(x, y)) return; el("circle", {cx:x, cy:y, r:3.2 / s, class:"dot"}, p.gX);
      if ((i < 3 || s > 5) && free(x + 5 / s, y - 9 / s, city(c).length * 6.6, 13)) { named.add(city(c)); put(p.gX, x + 6 / s, y - 5 / s, city(c), "town", 12); }
    });
    if (live() && Q.reveal && !Q.ok) { const [x, y, r] = REG[mode][Q.key].l[0]; if (r * s < 16 && p.sees(x, y)) el("circle", {cx:x, cy:y, r:24 / s, class:"ring"}, p.gX); }
    if (road && GEO) roadLabels(p, s, free, named);
  }
}
const apply = () => { view.setAttribute("transform", `translate(${V.x} ${V.y}) scale(${V.s})`); paint(); };
let anim = 0;
function moveTo(t, quick) {
  cancelAnimationFrame(anim); if (quick || calm.matches) { V = t; return apply(); }
  const a = {...V}, t0 = performance.now();
  (function step(n) { const p = Math.max(0, Math.min(1, (n - t0) / 350)), e = 1 - (1 - p) ** 3; V = {x:a.x + (t.x - a.x) * e, y:a.y + (t.y - a.y) * e, s:a.s + (t.s - a.s) * e}; apply(); if (p < 1) anim = requestAnimationFrame(step); })(t0);
}
const narrow = () => innerWidth <= 820;
function fit(b = D.fit, quick, max = 14) {
  const w = map.clientWidth, h = map.clientHeight, free = narrow() ? w : w - $("#side-r").offsetWidth - 20, pad = 22;
  const s = Math.min((free - 2 * pad) / (b[2] - b[0]), (h - 2 * pad) / (b[3] - b[1]), max);
  moveTo({s, x:(free - (b[0] + b[2]) * s) / 2, y:(h - (b[1] + b[3]) * s) / 2}, quick);
}
function zoomAt(f, cx = map.clientWidth / 2, cy = map.clientHeight / 2, smooth) {
  const s = Math.max(.35, Math.min(40, V.s * f)), k = s / V.s; moveTo({s, x:cx - (cx - V.x) * k, y:cy - (cy - V.y) * k}, !smooth);
}
map.addEventListener("wheel", e => { e.preventDefault(); const r = map.getBoundingClientRect(); zoomAt(Math.exp(-e.deltaY * .0016), e.clientX - r.left, e.clientY - r.top); }, {passive:false});
const ptr = new Map(); let dragged = false, start = null;
map.addEventListener("pointerdown", e => { ptr.set(e.pointerId, [e.clientX, e.clientY]); if (ptr.size === 1) { dragged = false; start = [e.clientX, e.clientY]; } });
addEventListener("pointermove", e => {
  const p = ptr.get(e.pointerId); if (!p) return; const r = map.getBoundingClientRect();
  if (ptr.size === 1) {
    if (!dragged && Math.hypot(e.clientX - start[0], e.clientY - start[1]) < 6) return;
    dragged = true; map.classList.add("drag"); cancelAnimationFrame(anim); V.x += e.clientX - p[0]; V.y += e.clientY - p[1]; apply();
  } else { const o = [...ptr].find(([i]) => i !== e.pointerId)[1]; dragged = true; const f = Math.hypot(e.clientX - o[0], e.clientY - o[1]) / Math.max(1, Math.hypot(p[0] - o[0], p[1] - o[1])); zoomAt(f, (e.clientX + o[0]) / 2 - r.left, (e.clientY + o[1]) / 2 - r.top); }
  ptr.set(e.pointerId, [e.clientX, e.clientY]);
});
for (const n of ["pointerup", "pointercancel"]) addEventListener(n, e => { ptr.delete(e.pointerId); map.classList.remove("drag"); });
// the asked region may be only a few pixels wide: a click right next to it counts
function near(e, p) {
  const m = p.root.getScreenCTM(); return REG[mode][Q.key].l.some(([x, y, r]) => r * p.s < 7 && Math.hypot(e.clientX - (x * m.a + m.e), e.clientY - (y * m.d + m.f)) < 10);
}
for (const p of panes) {
  p.svg.addEventListener("click", e => {
    if (p.svg === map && dragged) return; const k = e.target.dataset?.k;
    if (live()) { const a = near(e, p) ? Q.key : k; if (a && (a === Q.key || !e.target.classList.contains("dim"))) answer(a); return; }
    if (guide) endGuide(); pinned = k && k !== pinned ? k : null; show(pinned);
  });
  p.svg.addEventListener("pointerover", e => { const k = e.target.dataset?.k; if (e.pointerType === "touch") return; clearCls("hot"); if (road && live()) return; if (k) cls(k, "hot"); if (!live() && !pinned && !guide && k) show(k); focus(); });
  p.svg.addEventListener("pointerleave", () => { clearCls("hot"); if (!live() && !pinned && !guide) show(null); focus(); });
}
$("#zi").onclick = () => zoomAt(1.6, undefined, undefined, true); $("#zo").onclick = () => zoomAt(1 / 1.6, undefined, undefined, true); $("#zr").onclick = () => fit();

/* ---- study panel ---- */
let shown = null, pinned = null;
const pct = s => s > .985 ? "" : ` ${Math.round(s * 100)}%`, badge = k => `<span style="background:${fillOf(k)}">${k}</span>`;
function show(k) {
  if (k === shown && k) return; if (shown) cls(shown, "sel", false);
  shown = k; if (k) cls(k, "sel"); paint();
  const box = $("#info");
  if (!k) {
    box.innerHTML = `<h2>How the codes work</h2>${C.intro}<p class="soft">${mode === 2 ? `Learn the ${Object.keys(D.r2).length} two-digit regions first.` : "Same colour means same first two digits. Thick lines show the 2-digit regions."} Point at a region to see its cities, click to keep it open.</p>
      ${GEO ? `<h2>Learn the borders</h2><p>The real map shows no phone codes. The border tour shows what each border follows and between which towns the code changes.</p><button class="btn" id="tour">Start border tour (${GEO.borders[mode].length})</button>` : ""}`;
    if (GEO) $("#tour").onclick = () => openGuide(0, GEO.borders[mode]); return;
  }
  const f = FAM[fam(k)], r = REG[mode][k], cs = byKey[mode][k], one = cs.length === 1 && D.towns[cs[0]][4], bs = GEO ? GEO.borders[mode].filter(b => b.a === k || b.b === k) : [];
  box.innerHTML = `<div id="code">${badge(k)}<strong>${esc(mode === 2 ? f.n : cs.slice(0, 2).map(name).join(", "))}</strong></div>
    ${one ? `<p class="soft">Main city: ${esc(city(cs[0]))}${D.towns[cs[0]][5] !== name(cs[0]) ? `. Since 2025 part of ${esc(D.towns[cs[0]][5])}` : ""}.</p>` : `<p class="soft">${r.p.map(([n, s]) => esc(n) + pct(s)).join(", ")}</p>`}<p class="hook">${esc(f.k)}</p>
    ${one ? "" : `<table>${cs.slice(0, mode === 2 ? 9 : 20).map(c => `<tr><td>0${c}</td><td>${esc(name(c))}${D.towns[c][4] && city(c) !== name(c) ? ` <span class="soft">${esc(city(c))}</span>` : ""}</td></tr>`).join("")}</table>`}
    ${mode === 2 && cs.length > 9 ? `<p class="small soft" style="margin-top:6px">and ${cs.length - 9} more area codes. Switch to 3-digit to see them.</p>` : ""}
    ${bs.length ? `<h2>Where its borders run</h2><div class="bl-list">${bs.map((b, i) => `<button data-b="${i}"><b class="code">${k} | ${b.a === k ? b.b : b.a}</b><br><span class="small soft">${esc(brief(b))}</span></button>`).join("")}</div>` : ""}`;
  box.querySelectorAll("[data-b]").forEach(e => e.onclick = () => { const b = +e.dataset.b; openGuide(b, bs, k); });
}

/* ---- border guide ---- */
let guide = null, tour = null;
const andList = a => a.length < 2 ? a.join("") : a.slice(0, -1).join(", ") + " and " + a.at(-1);
const brief = b => b.p.length && b.p[0][1] >= 20 ? `Mostly between ${b.p[0][0]}`.replace("Mostly", b.p[0][1] >= 55 ? "Mostly" : "Partly") : b.r.length ? `Partly along the river ${b.r[0][0]}` : b.x.length ? `Between ${b.x[0][1]} and ${b.x[0][2]}` : b.n[0].length && b.n[1].length ? `Between ${b.n[0][0][0]} and ${b.n[1][0][0]}` : "Runs through open country";
function openGuide(i, list, from) {
  if (live()) return; const b = list[i]; if (shown) cls(shown, "sel", false); shown = pinned = null; guide = b; tour = {i, list, from}; clearCls("sel", "dim");
  for (const k in REG[mode]) cls(k, "dim", k !== b.a && k !== b.b);
  const note = (C.borders || {})[b.a + "|" + b.b], facts = [];
  if (b.p.length === 1) facts.push(`${b.p[0][1] >= 95 ? "All" : "About " + b.p[0][1] + "%"} of it follows the province border between ${esc(b.p[0][0])}.`);
  else if (b.p.length) facts.push(`It follows the province borders between ${andList(b.p.map(([n, s]) => `${esc(n.replace(" and ", "/"))} (${s}%)`))}.`);
  if (b.r.length) facts.push(`It runs along the ${andList(b.r.map(r => esc(r[0])))} river${b.r.length > 1 ? "s" : ""} for part of the way.`);
  const now = k => byKey[mode][k].length === 1 ? D.towns[byKey[mode][k][0]][5] : null;
  if (now(b.a) && now(b.a) === now(b.b)) facts.push(`Both sides belong to ${esc(now(b.a))} since 2025, so new maps show no border here.`);
  if (!facts.length) facts.push("No province border or large river to go by here. Remember the towns on each side.");
  $("#info").innerHTML = `<div class="tour"><span class="small soft">Border ${i + 1} of ${list.length}</span><button class="btn" id="gp" ${i ? "" : "disabled"}>Previous</button><button class="btn" id="gn" ${i < list.length - 1 ? "" : "disabled"}>Next</button></div>
    <div class="pair">${badge(b.a)}|${badge(b.b)}</div>${note ? `<p class="hook">${esc(note)}</p>` : ""}<p>${facts.join(" ")}</p>
    ${b.x.length ? `<h2>Where the code changes on main roads</h2><table>${b.x.map(x => `<tr><td>${x[0]}</td><td>${esc(x[1])} <b class="code">${b.a}</b> → ${esc(x[2])} <b class="code">${b.b}</b></td></tr>`).join("")}</table>` : ""}
    ${b.n.some(n => n.length) ? `<h2>Towns close to the line</h2>${[b.a, b.b].map((k, j) => b.n[j].length ? `<p><b class="code">${k}</b> ${b.n[j].map(t => esc(t[0])).join(", ")}</p>` : "").join("")}` : ""}
    <h2>Line on the map</h2><p class="small"><span class="key p"></span>follows a province border<br><span class="key r"></span>follows a river<br><span class="key n"></span>follows neither</p>
    <div class="row"><button class="btn" id="gr">${road ? "Show on code map" : "Show on road map"}</button><button class="btn" id="gx">Close</button></div>`;
  $("#gp").onclick = () => openGuide(i - 1, list, from); $("#gn").onclick = () => openGuide(i + 1, list, from); $("#gr").onclick = () => setRoad(!road); $("#gx").onclick = () => { endGuide(); show(from && mode === (from.length > 2 ? 3 : mode) ? (pinned = from) : null); fit(); };
  const q = b.q, m = Math.max(q[2] - q[0], q[3] - q[1]) * .18 + 3; fit([q[0] - m, q[1] - m, q[2] + m, q[3] + m]);
}
function endGuide() { guide = tour = null; clearCls("dim"); paint(); }
function drawGuide(p, s, put, free) {
  for (const [, d] of guide.s) el("path", {d, class:"bd c"}, p.gB); for (const [k, d] of guide.s) el("path", {d, class:"bd " + k}, p.gB);
  const seen = new Set(), pts = [...guide.x.flatMap(x => [[x[1], ...x[5], guide.a], [x[2], ...x[6], guide.b]]), ...guide.n[0].map(t => [t[0], t[1], t[2], guide.a]), ...guide.n[1].map(t => [t[0], t[1], t[2], guide.b])];
  const show = pts.filter(([t, x, y]) => !seen.has(t) && p.sees(x, y) && seen.add(t)); for (const [, x, y] of show) free(x - 5 / s, y, 10, 10); // keep labels off every dot
  for (const [t, x, y, k] of show) {
    const e = el("circle", {cx:x, cy:y, r:5 / s, class:"bt"}, p.gX); e.style.fill = tint(k); e.style.stroke = "#141a22";
    const w = t.length * 7.1 + 6; 
    for (const [dx, dy, a] of [[8, 4.5, "start"], [-8, 4.5, "end"], [8, 17, "start"], [-8, 17, "end"], [8, -9, "start"], [-8, -9, "end"]]) if (free(x + (a === "end" ? -7 - w : 7) / s, y + (dy - 4.5) / s, w, 14)) { put(p.gX, x + dx / s, y + dy / s, t, "bl", 13, 3.5).setAttribute("text-anchor", a); break; }
  }
}

/* ---- lookup ---- */
$("#find").addEventListener("input", e => {
  const t = e.target.value.trim(), out = $("#found"); let c = null; if (guide) endGuide();
  if (/\d/.test(t)) {
    const d = C.parse(t); if (d.length < 2) { out.textContent = ""; pinned = null; return show(null); }
    c = CODES.filter(c => d.startsWith(c)).sort((a, b) => b.length - a.length)[0];
    const k = c ? pre(c, mode) : Object.keys(REG[mode]).find(k => d.startsWith(k)) || (d.length < mode && fam(d) in FAM ? null : undefined);
    if (k === undefined) { out.textContent = C.noCode ? C.noCode(d) : "No area code starts like this."; pinned = null; return show(null); }
    out.textContent = c ? `Area code 0${c}: ${name(c)}` : k ? "" : "Type one more digit."; pinned = k; return show(k);
  }
  const hit = s => fold(s || "").split(/\s/).some((w, i, a) => a.slice(i).join(" ").startsWith(fold(t)));
  if (t.length > 1) c = CODES.filter(c => hit(name(c)) || hit(D.towns[c][4])).sort((a, b) => D.towns[b][3] - D.towns[a][3])[0];
  out.textContent = c ? `${name(c)}${city(c) !== name(c) ? ` (${city(c)})` : ""}: area code 0${c}` : t.length > 1 ? "Not found. Only the main town of each area code is listed." : "";
  pinned = c ? pre(c, mode) : null; show(pinned);
});

/* ---- progress ---- */
function chips(missed = []) {
  const ks = Object.keys(REG[mode]), done = ks.filter(k => lv(k) >= 3).length;
  $("#ptext").textContent = `${done} of ${ks.length} learned. A code counts as learned after 3 correct answers.`;
  $("#chips").innerHTML = ks.map(k => `<button data-c="${k}" class="${missed.includes(k) ? "miss" : ""}" style="--lv:${Math.min(3, lv(k))}" ${live() ? "disabled" : ""} aria-label="${k}, ${Math.min(3, lv(k))} of 3">${k}</button>`).join("");
}
$("#chips").addEventListener("click", e => { const k = e.target.dataset.c; if (!k) return; if (guide) endGuide(); pinned = k; show(k); if (!panes[0].sees(...REG[mode][k].l[0])) fit(); });

/* ---- what to practise ---- */
const dueKeys = () => Object.keys(REG[mode]).filter(due);
function fillSets(want) {
  const s = $("#set"), last = want || store.get("set" + mode, ""), o = [], n = Object.keys(REG[mode]).length, d = dueKeys().length;
  if (d) o.push(["due", `Review (${d} due)`]);
  if (mode === 2) o.push(["all", `All ${n} codes`], ["weak", "My 6 weakest"]);
  else { o.push(["weak", "Next 8 for me"], ["top", `${C.top.label} (${C.top.codes.length})`]); for (const f in FAM) { const n = Object.keys(D.r3).filter(k => fam(k) === f).length; if (n > 1) o.push([f, `${f}x ${FAM[f].n.split(":")[0]} (${n})`]); } o.push(["all", `All ${n} codes`]); }
  s.innerHTML = o.map(([v, t]) => `<option value="${v}">${esc(t)}</option>`).join(""); if (o.some(x => x[0] === last)) s.value = last;
}
$("#set").onchange = e => { store.set("set" + mode, e.target.value); if (live()) begin(); };
const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
function keysFor(set) {
  const all = Object.keys(REG[mode]);
  if (set === "due") return dueKeys().slice(0, 20);
  if (set === "weak") return all.sort((a, b) => Math.min(3, lv(a)) - Math.min(3, lv(b)) || weight(b, mode) - weight(a, mode)).slice(0, mode === 2 ? 6 : 8);
  if (set === "top") return C.top.codes.slice(); if (set in FAM) return all.filter(k => fam(k) === set); return all;
}

/* ---- quiz ---- */
let Q = null, tick = 0, wait = 0;
const fmt = ms => { const s = ms / 1000 | 0; return `${s / 60 | 0}:${String(s % 60).padStart(2, "0")}`; };
const rnd = (a, b) => a + Math.random() * (b - a + 1) | 0;
function makeNumber(k) { // a random number in one of the ways it is written on signs
  const cs = byKey[mode][k].filter(c => Q.set !== "top" || C.top.codes.includes(c)), w = cs.map(c => Math.sqrt(D.towns[c][3] + 1)); let t = Math.random() * w.reduce((a, b) => a + b, 0), c = cs[0];
  for (let i = 0; i < cs.length; i++) if ((t -= w[i]) <= 0) { c = cs[i]; break; }
  const f = C.formats(c, rnd), m = Math.min(mode, c.length);
  return {c, html:f[rnd(0, f.length - 1)].replace("{}", (opt.mark ? `<mark>${c.slice(0, m)}</mark>` : c.slice(0, m)) + c.slice(m))};
}
function begin(only) {
  clearTimeout(wait); clearInterval(tick); clearCls("good", "bad", "target", "done", "dim", "sel", "hot"); guide = tour = null; show(null); pinned = null;
  const set = $("#set").value, keys = only || keysFor(set); if (!keys.length) return;
  Q = {set:only ? "retry" : set, keys, queue:shuffle(keys.slice()), solved:new Set(), missed:new Set(), asked:0, right:0, streak:0, t0:performance.now()};
  document.body.classList.add("quiz"); looks(); $("#go").textContent = "Stop"; $("#go").classList.remove("main"); $("#hud").hidden = false; $("#lookup").hidden = true;
  $("#hud").innerHTML = `<div class="top"><span id="clock" role="timer">0:00</span><span id="score"></span></div><div class="bar"><i id="fillbar"></i></div>
    <div id="num"></div><p id="msg" aria-live="polite"></p><div class="row"><button class="btn" id="hint">Hint</button><button class="btn" id="skip">Show me</button></div>`;
  $("#hint").onclick = hint; $("#skip").onclick = () => answer(null);
  $("#info").innerHTML = `<h2>Learning</h2><p>Click ${road ? "the place on the map where" : "the region"} this phone number belongs${road ? "" : " to"}. If you miss, the right region lights up. Click it to go on, and the code comes back a few questions later.</p>`;
  tick = setInterval(() => { $("#clock").textContent = fmt(performance.now() - Q.t0); }, 200);
  if (set in FAM && !only) { for (const k in D.r3) if (fam(k) !== set) cls(k, "dim"); fit(D.r2[set].b); } else fit();
  chips(); ask();
}
function ask() {
  clearCls("good", "bad", "target"); if (!Q.queue.length) return finish();
  if (Q.queue.length > 1 && Q.queue[0] === Q.key) Q.queue.push(Q.queue.shift());
  Q.key = Q.queue.shift(); Q.reveal = Q.ok = Q.hinted = false; Q.wrong = null; const n = makeNumber(Q.key); Q.code = n.c;
  $("#num").innerHTML = n.html; $("#msg").className = ""; $("#msg").textContent = Q.asked ? "Where is this number from?" : `Where is this number from? Look at the first ${mode} digits of the area code.`;
  $("#hint").disabled = $("#skip").disabled = false; score(); paint();
}
function score() { $("#score").textContent = `${Q.solved.size} / ${Q.keys.length}${Q.streak > 2 ? ` · ${Q.streak} in a row` : ""}`; $("#fillbar").style.width = Q.solved.size / Q.keys.length * 100 + "%"; }
const describe = () => `<b>0${Q.code}</b> is ${esc(name(Q.code))}`;
function hint() {
  if (!live() || Q.reveal || Q.hinted) return; Q.hinted = true; $("#hint").disabled = true;
  if (mode === 3 && !(Q.set in FAM)) { for (const k in D.r3) cls(k, "dim", fam(k) !== fam(Q.key)); $("#msg").innerHTML = `Hint: it is in the <b>${fam(Q.key)}</b> area. ${esc(FAM[fam(Q.key)].n)}.`; }
  else if (mode === 3) $("#msg").innerHTML = `Hint: think of ${esc(city(Q.code))}.`;
  else $("#msg").innerHTML = `Hint: ${esc(andList(REG[2][Q.key].p.slice(0, 2).map(p => p[0])))}.`;
}
function answer(k) {
  if (Q.ok) return;
  if (Q.reveal) { if (k === Q.key) { Q.ok = true; ask(); } return; } // had to find the revealed region
  Q.asked++; $("#hint").disabled = $("#skip").disabled = true; if (!(Q.set in FAM)) clearCls("dim");
  if (k === Q.key) {
    Q.ok = Q.reveal = true; Q.right++; Q.streak++; Q.solved.add(k); record(k, Q.hinted ? null : true);
    cls(k, "good"); if (opt.keep) cls(k, "done"); $("#msg").className = "good"; $("#msg").innerHTML = `Correct. ${describe()}.`;
    score(); paint(); chips(); wait = setTimeout(ask, 1000); return;
  }
  Q.reveal = true; Q.streak = 0; Q.wrong = k; Q.missed.add(Q.key); record(Q.key, false);
  Q.queue.splice(Math.min(3, Q.queue.length), 0, Q.key);
  if (k) cls(k, "bad"); cls(Q.key, "target");
  const b = k && GEO && GEO.borders[mode].find(b => (b.a === k && b.b === Q.key) || (b.b === k && b.a === Q.key)), tip = b && b.x[0] ? `The code changes between ${b.x[0][1]} (${b.a}) and ${b.x[0][2]} (${b.b}) on ${b.x[0][0]}.` : FAM[fam(Q.key)].k;
  $("#msg").className = k ? "bad" : ""; $("#msg").innerHTML = `${k ? `That was ${k}. ` : ""}${describe()}. Click the yellow region.<br><span class="small soft">${esc(tip)}</span>`;
  if (!panes[0].sees(...REG[mode][Q.key].l[0])) fit();
  score(); chips(); paint();
}
function finish() {
  clearInterval(tick); const ms = performance.now() - Q.t0, miss = [...Q.missed], id = mode + "." + Q.set + (road ? ".road" : ""), fixed = !["weak", "retry", "due"].includes(Q.set), old = BEST[id], rec = fixed && (!old || ms < old);
  if (rec) { BEST[id] = Math.round(ms); store.set("best", BEST); }
  const again = Q.set === "weak" ? "Next round" : "Again", fin = Q.set === "due"; Q.over = true; Q.reveal = false; idle(); $("#hud").hidden = false; fillSets(Q.set === "retry" ? $("#set").value : Q.set);
  $("#hud").innerHTML = `<strong style="font-size:18px">${miss.length ? "Round finished" : "Perfect round"}</strong>
    <div class="stats"><div><b>${fmt(ms)}</b>time</div><div><b>${Math.round(Q.right / Q.asked * 100)}%</b>correct</div><div><b>${miss.length}</b>missed</div></div>
    ${fixed ? `<p class="small soft">${rec ? (old ? `New best time. Before: ${fmt(old)}.` : "First best time saved.") : `Best time: ${fmt(old)}.`}</p>` : ""}
    ${miss.length ? `<p class="small">Look at these again: <b>${miss.join(", ")}</b></p>` : ""}
    <div class="row">${miss.length ? `<button class="btn main" id="again">Retry missed</button>` : ""}${fin ? `<a class="btn ${miss.length ? "" : "main"}" href="learnable-overview.html">All maps</a>` : `<button class="btn ${miss.length ? "" : "main"}" id="next">${again}</button>`}<button class="btn" id="close">Close</button></div>`;
  if (miss.length) $("#again").onclick = () => begin(miss); if (!fin) $("#next").onclick = () => begin(); $("#close").onclick = stop;
  chips(miss); shown = null; show(null); fit();
}
function idle() { clearTimeout(wait); clearInterval(tick); document.body.classList.remove("quiz"); $("#hud").hidden = true; $("#lookup").hidden = false; $("#go").textContent = "Start learning"; $("#go").classList.add("main"); clearCls("good", "bad", "target", "done", "dim", "hot"); looks(); }
function stop() { Q = null; idle(); shown = null; show(null); chips(); fit(); }
$("#go").onclick = () => live() ? stop() : begin();

/* ---- switches ---- */
function looks() { // which map style, and whether code borders are visible on the road map
  document.body.classList.toggle("road", road); document.body.classList.toggle("blind", road && (live() || blind)); $("#vRoad").setAttribute("aria-pressed", road); $("#vCode").setAttribute("aria-pressed", !road);
  $("#blind").hidden = !road || live(); $("#blind").textContent = blind ? "Show code borders" : "Hide code borders"; $("#blind").setAttribute("aria-pressed", blind);
}
function setRoad(v) { road = v && !!GEO; store.set("road", road); looks(); paint(); if (guide) $("#gr").textContent = road ? "Show on code map" : "Show on road map"; }
function setMode(m) {
  if (m === mode && panes[0].gL) return; const on = live(); if (Q) stop(); guide = tour = null; mode = m; store.set("mode", m); shown = pinned = null;
  $("#m2").setAttribute("aria-pressed", m === 2); $("#m3").setAttribute("aria-pressed", m === 3); $("#ph").textContent = `Your progress, ${m}-digit`;
  fillSets(); draw(); show(null); chips(); if (on) begin();
}
$("#m2").onclick = () => setMode(2); $("#m3").onclick = () => setMode(3); $("#vCode").onclick = () => setRoad(false); $("#vRoad").onclick = () => setRoad(true);
$("#blind").onclick = () => { blind = !blind; looks(); paint(); };
function setColour(v) { colours = v; store.set("colours", v); $("#colour").setAttribute("aria-pressed", v); recolour(); if (shown) { const k = shown; shown = null; show(k); } }
$("#colour").onclick = () => setColour(!colours); dark.addEventListener("change", recolour);
for (const [id, k] of [["oMark", "mark"], ["oKeep", "keep"], ["oProv", "prov"]]) { $("#" + id).checked = opt[k]; $("#" + id).onchange = e => { opt[k] = e.target.checked; store.set("opt", opt); document.querySelectorAll(".prov").forEach(p => p.toggleAttribute("hidden", !opt.prov)); if (live()) Q.solved.forEach(s => cls(s, "done", opt.keep)); paint(); }; }
addEventListener("keydown", e => {
  if (e.ctrlKey || e.metaKey || e.altKey || /INPUT|SELECT/.test(e.target.tagName)) return; const k = e.key.toLowerCase();
  if (k === "escape") { if (Q) stop(); else if (guide) $("#gx").click(); } else if (k === "h") hint(); else if (k === "s" && live() && !Q.reveal) answer(null); else if (k === "c") setColour(!colours); else if (k === "r") setRoad(!road); else if (k === "2" && !Q) setMode(2); else if (k === "3" && !Q) setMode(3); else if (k === "0") fit();
  else if (guide && k === "arrowright") $("#gn").click(); else if (guide && k === "arrowleft") $("#gp").click();
});
{ const m = mode; mode = 0; setMode(m); setColour(colours); setRoad(road); fit(undefined, true); }
let rs, first = true; new ResizeObserver(() => { if (first) { first = false; return; } clearTimeout(rs); rs = setTimeout(() => { room(); if (guide) openGuide(tour.i, tour.list, tour.from); else fit(Q && Q.set in FAM ? D.r2[Q.set].b : undefined, true); }, 80); }).observe($("#stage"));
/* links from the overview: ?mode=3&set=weak&start or ?find=0351 */
if (url.get("set")) fillSets(url.get("set")); if (url.has("start")) begin(); else if (url.get("find")) { $("#find").value = url.get("find"); $("#find").dispatchEvent(new Event("input")); }
if (url.has("start") || url.has("find")) history.replaceState(null, "", location.pathname);
