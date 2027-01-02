/* made by learn/tools/translate.js from learn/picker.js and learn/tools/de/, do not edit */
/* Choosing a quiz: how, in which order and what. Opens in the side panel, next to the map (phones: below it), so the map can show
   what a choice contains before it starts. Used by quiz.js and map-quiz.js, which hand over what they can do (see their calls of quizPicker). */
/* The way from code to code. at(key) = its label points [x, y, r], largest first; via[key] = points chosen by hand, all of them are passed.
   Without via an area in several parts gets the line through the part on the way. Returns the whole line and its steps: one color per code. */
/* third entry of a line: where it passes, "372 288,108 286,137; 265 ~131,250 *". Several points per code, all are passed. ~ = only a bend, no number,
   + = a second start or end, several of them are one piece ("+264,243 +~262,253"), ^ = the same, but it forks off at the first point of the code itself, * = the own label point. at(key) as below. Returns {key: [[x, y, number stands here, second start]]} */
window.wayVia = (ways, at) => Object.fromEntries((ways || []).flatMap(w => (w[2] || "").split(";").filter(Boolean)).map(v => { const [k, ...p] = v.trim().split(" "); return [k, p.map(q => q === "*" ? [...at(k)[0].slice(0, 2), true, false] : [...q.replace(/[~+^]/g, "").split(",").map(Number), !q.includes("~"), "+^".includes(q[0]), q[0] === "^"])]; }));
window.wayPoints = (ks, at, via = {}) => ks.flatMap((k, i) => { if (via[k]) return via[k].filter(v => !v[3]).map(([x, y]) => [x, y, i]); const l = at(k), near = [ks[i - 1], ks[i + 1]].filter(Boolean).map(q => (via[q] || at(q))[0]), far = p => near.reduce((s, q) => s + Math.hypot(p[0] - q[0], p[1] - q[1]), 0), p = l.filter(p => p[2] > l[0][2] * .5).sort((a, b) => far(a) - far(b))[0] || l[0]; return [[p[0], p[1], i]]; });
window.wayColour = (i, n) => { const t = n > 1 ? i / (n - 1) : 0; return `hsl(${(56 - 62 * t).toFixed(0)} 100% ${(88 - 38 * t).toFixed(0)}%)`; }; // pale yellow at the start, red at the end
/* Mixed order: never the order of the quiz "In order" (row) and never plain number order by chance, and not the same as last time (id) if there is another one.
   Two items have only one order that is not "in order", so that one wins over "not the same again" */
const lastMix = {};
window.mixUp = (list, row, id) => {
  const key = a => a.join("|"), n = new Intl.Collator("en", {numeric:true}), bad = [[key(row), 4], [key([...list].sort(n.compare)), 2], [lastMix[id], 1]]; let best = null, least = 9;
  for (let i = 0; i < 40 && least; i++) { const a = shuffle([...list]), k = key(a), v = bad.reduce((s, [q, w]) => s + (q === k ? w : 0), 0); if (v < least) { least = v; best = a; } }
  lastMix[id] = key(best || []); return best || [];
};
/* "Highlight": all numbers of the round, always visible. One block for each group, the last digit decides the column, so every number keeps its place.
   list: [{k, code, more (other numbers for the same place, only typed), g (group), c (color)}]. mark() shows the state, key() takes typed digits and gives back the number they stand for */
window.codeList = (box, list) => {
  const few = list.length < 13, col = c => +c.at(-1) || 10, by = new Map(), zero = list.some(x => /^0+$/.test(x.code)) /* Nairobi is 00: here the zeros have to be typed */, letters = list.every(x => /^[a-z]$/i.test(x.code)), bare = c => (zero ? c : c.replace(/^0/, "")).toLowerCase(), ways = x => [x.code, ...x.more || []].map(bare), esc = t => String(t).replace(/[&<>"]/g, c => `&#${c.charCodeAt(0)};`); let typed = "";
  for (const x of list) by.set(few ? "" : x.g, [...(by.get(few ? "" : x.g) || []), x]);
  if (!few && (by.size > 13 || matchMedia("(max-width:820px)").matches)) { let to = null; for (const [g, l] of [...by]) if (l.length < 4) { by.delete(g); if (!to || to.length + l.length > 10) by.set("+" + g, to = []); to.push(...l); } } // phones and long lists: small blocks share a row, so everything has room
  const tight = !few && by.size > 12 && list.length < by.size * 6; if (tight) { by.clear(); [...list].sort((a, b) => a.code < b.code ? -1 : 1).forEach((x, i) => { const r = Math.floor(i / 10); by.set(r, [...(by.get(r) || []), x]); }); } // rows that would stay half empty, as for Turkey (222, 224, 226, 228): full rows in order
  const pen = document.createElement("canvas").getContext("2d"), ink = c => { pen.fillStyle = "#fff"; pen.fillStyle = c; const [r, g, b] = pen.fillStyle.match(/[\da-f]{2}/gi).map(v => parseInt(v, 16)); return r * .3 + g * .59 + b * .11 < 118 ? ";color:#fff" : ""; };
  box.className = "codes" + (few ? " few" : ""); box.innerHTML = [...by.values()].map(l => { const own = !few && !tight && new Set(l.map(x => col(x.code))).size === l.length && new Set(l.map(x => x.code.length)).size === 1; return `<div>${l.map(x => `<button type="button" data-p="${esc(x.k)}" style="--c:${x.c}${ink(x.c)}${own ? `;grid-column:${col(x.code)};grid-row:1` : ""}">${esc(x.code)}</button>`).join("")}</div>`; }).join("");
  const btns = [...box.querySelectorAll("button")], pre = () => { for (const [i, x] of [...by.values()].flat().entries()) btns[i].classList.toggle("pre", !!typed && ways(x).some(w => w.startsWith(typed))); };
  return {
    mark(o = {}) { typed = ""; for (const b of btns) { const k = b.dataset.p; b.className = o.right === k ? "right" : o.wrong === k ? "wrong" : o.done?.has(k) ? "done" : o.off?.(k) ? "off" : ""; } },
    key(k) { // several digits one after the other, Backspace takes one back
      const find = () => list.filter(x => ways(x).some(w => w.startsWith(typed))); if (k === "backspace") typed = typed.slice(0, -1); else if (k !== "enter") { if (!typed && k === "0" && !zero) return null; typed += k; if (!find().length) typed = find((typed = k)).length ? k : ""; }
      const l = typed ? find() : [], hit = l.find(x => ways(x).includes(typed)); pre(); if (hit && (l.length === 1 || k === "enter")) { typed = ""; pre(); return hit.k; } return null;
    },
    zero, letters, get typed() { return typed; },
    fits: k => (!!typed || letters) && list.some(x => bare(x.code).startsWith(typed + k)) // a letter that goes on with the number, as in 2A, or all of them are letters
  };
};
/* Confetti over the whole screen for a perfect round: one canvas for about two seconds, it takes no clicks. Not for people who switched animations off */
window.confetti = (size = 1) => { // size: how big the occasion is
  if (atRest()) return; document.querySelector("#confetti")?.remove(); if (window.newYear?.()) return fireworks(size);
  const cv = document.createElement("canvas"), g = cv.getContext("2d"), W = cv.width = innerWidth, H = cv.height = innerHeight, END = 2300, HUE = [354, 28, 48, 145, 205, 280, 325], n = Math.round(Math.min(170, 70 + W / 13) * size), up = Math.sqrt(2 * 1.7 * H * H); cv.id = "confetti"; cv.setAttribute("aria-hidden", "true"); (document.querySelector("dialog[open]") || document.body).append(cv); /* above an open dialog */
  const bits = Array.from({length:n}, (_, i) => { const left = i % 2, v = .45 + Math.random() * .6; return {x:left ? -8 : W + 8, y:H * (.72 + Math.random() * .2), vx:(left ? 1 : -1) * W * (.12 + Math.random() * .95), vy:-up * v * .82, s:6 + Math.random() * 6, r:Math.random() * 6, w:(Math.random() - .5) * 14, c:`hsl(${HUE[i % HUE.length]} 88% 60%)`, round:i % 5 === 0}; });
  let t0 = 0; const end = () => cv.remove(); setTimeout(end, END + 700); // also when the tab is in the background
  const draw = now => { t0 ||= now; const t = (now - t0) / 1000; if (!cv.isConnected) return; if (now - t0 > END) return end(); g.clearRect(0, 0, W, H); g.globalAlpha = Math.min(1, (END - (now - t0)) / 500);
    for (const b of bits) { const drag = (1 - Math.exp(-1.5 * t)) / 1.5, x = b.x + b.vx * drag, y = b.y + b.vy * drag + H * .62 * t * t * .5; if (y > H + 20) continue; const a = b.r + b.w * t; g.setTransform(Math.cos(a), Math.sin(a), -Math.sin(a) * Math.cos(a * 1.7), Math.cos(a) * Math.cos(a * 1.7), x, y); g.fillStyle = b.c; if (b.round) { g.beginPath(); g.arc(0, 0, b.s / 2, 0, 7); g.fill(); } else g.fillRect(-b.s / 2, -b.s / 3, b.s, b.s * .66); }
    g.setTransform(1, 0, 0, 1, 0, 0); requestAnimationFrame(draw); }; requestAnimationFrame(draw);
};
/* On December 31 and January 1 it is fireworks. Every rocket has two colors, all sparks of a color are one path. The same rules as for the confetti */
const fireworks = size => {
  const cv = document.createElement("canvas"), g = cv.getContext("2d"), W = cv.width = innerWidth, H = cv.height = innerHeight, LIFE = 1.45, UP = .6, GOLD = 45, HUE = [350, GOLD, 200, 130, 285, 25, 320], dark = matchMedia("(prefers-color-scheme:dark)").matches, n = Math.max(2, Math.round((W < 600 ? 4 : 6) * size)), col = h => `hsl(${h} 95% ${dark ? 66 : h === GOLD ? 46 : 54}%)`; cv.id = "confetti"; cv.setAttribute("aria-hidden", "true"); (document.querySelector("dialog[open]") || document.body).append(cv);
  const all = Array.from({length:n}, (_, i) => { const k = 30 + i % 3 * 8, R = Math.min(W, H) * (.2 + Math.random() * .12); return {at:i * Math.min(.28, 1.5 / n), x:Math.max(R * 1.05, Math.min(W - R * 1.05, W * (.1 + .8 * ((i * 3 % n + (n % 3 ? 0 : i * 3 / n | 0)) + .3 + Math.random() * .4) / n))), y:Math.max(R * 1.05, H * (.16 + Math.random() * .3)), c:[HUE[i % 7], i % 2 ? GOLD : HUE[(i + 3) % 7]].map(col), rays:Array.from({length:k}, (_, j) => { const a = (j + Math.random() * .5) * 2 * Math.PI / k, r = R * (j % 2 ? .55 + Math.random() * .12 : .88 + Math.random() * .24); return [Math.cos(a) * r, Math.sin(a) * r]; })}; });
  const END = (all.at(-1).at + UP + LIFE) * 1000; let t0 = 0; const end = () => cv.remove(); setTimeout(end, END + 700);
  const draw = now => { t0 ||= now; if (!cv.isConnected) return; if (now - t0 > END) return end(); g.clearRect(0, 0, W, H); g.lineCap = "round";
    for (const o of all) { const t = (now - t0) / 1000 - o.at, q = t - UP; if (t < 0 || q > LIFE) continue;
      if (q < 0) { const y = t => H + 12 + (o.y - H - 12) * (1 - (1 - Math.max(0, t) / UP) ** 2); g.globalAlpha = .9; g.lineWidth = 3; g.strokeStyle = o.c[0]; g.beginPath(); g.moveTo(o.x, y(t - .08)); g.lineTo(o.x, y(t)); g.stroke(); continue; } // on its way up
      const at = q => [1 - Math.exp(-3.4 * q), H * .07 * q * q], [e, f] = at(q), [d, h] = at(Math.max(0, q - .14)); g.globalAlpha = 1 - (q / LIFE) ** 2; g.lineWidth = (W < 600 ? 3.4 : 4.4) - 1.7 * q / LIFE;
      for (const c of [0, 1]) { g.strokeStyle = o.c[c]; g.beginPath(); o.rays.forEach(([x, y], j) => { if (j % 2 === c) { g.moveTo(o.x + x * d, o.y + y * d + h); g.lineTo(o.x + x * e, o.y + y * e + f); } }); g.stroke(); } }
    requestAnimationFrame(draw); }; requestAnimationFrame(draw);
};
/* "Show pattern": the lines of an area and the words about them, switched together. In a lesson and in the list of areas it is on, and off only for a moment: the lines are back with another area or step, before and after an exercise and when the lesson closes.
   data-own: the switch of one open code in the side panel, off at first and remembered (map-quiz.js) */
const swPat = (on, own) => `<button type="button" class="pat" role="switch" aria-checked="${on}" aria-label="Muster zeigen" title="Muster zeigen"${own ? " data-own" : ""}><svg viewBox="0 0 26 14" width="26" height="14" aria-hidden="true"><path d="M2 11C6 1 10 1 13 7s7 5 11-4"/></svg><i></i></button>`;
const swSim = () => `<button type="button" class="sim" role="switch" aria-checked="${document.body.classList.contains("clean")}" title="Nur die Farben und ihre Nummern"><svg viewBox="0 0 20 16" width="20" height="16" aria-hidden="true"><path d="M1 3 8 1l1 7-7 5z"/><path d="m9.500 1 9 2-2 5-6 0z"/><path d="m3 14 6.500-5h7l1 6z"/></svg>Einfach<i></i></button>`;
window.patBtn = (on = true, own) => `<div class="sws">${swPat(on, own)}</div>`; // the pattern alone
window.viewBtns = line => `<div class="sws">${line ? swPat(!document.body.matches(".nolines,.clean")) : ""}${swSim()}</div>`; // with "Simple view": only the shades of the areas and their numbers. Off at first, and off again with another area or step like the pattern
const swNow = () => { const c = document.body.classList; document.querySelectorAll(".sim").forEach(e => e.setAttribute("aria-checked", c.contains("clean"))); document.querySelectorAll(".pat:not([data-own])").forEach(e => e.setAttribute("aria-checked", !c.contains("nolines") && !c.contains("clean"))); };
window.hideLines = v => { document.body.classList.toggle("nolines", !!v); swNow(); };
window.simpleView = v => { const c = document.body.classList, was = c.contains("clean"); c.toggle("clean", !!v); swNow(); if (was !== !!v) window.paint?.(); }; // the numbers get the room of the towns and lines
document.addEventListener("click", e => { const b = e.target.closest?.(".pat:not([data-own]),.sim"), c = document.body.classList; if (!b) return; if (b.matches(".sim")) simpleView(!c.contains("clean")); else if (c.contains("clean")) { simpleView(false); hideLines(false); } else { hideLines(!c.contains("nolines")); window.paint?.(); } }); // the pattern cannot be seen in the simple view: asking for it leaves that view
/* every code of a line, each with its color of the line. tag(code, style) = html of one code */
window.wayNums = (ks, paint, tag) => `<span class="wnums">${ks.map((k, i) => tag(k, `style="--c:${paint(k)};--w:${ks.length > 1 ? wayColour(i, ks.length) : paint(k)}"`)).join("")}</span>`;
/* A line and its colored pieces. A piece has the color of a code only above the area of this code (shape(key) = its path), a few pixels more are fine.
   Above other areas or the sea it is neutral (i = -1), so nobody learns a code where it is not. Only the two codes a piece joins count.
   Returns {d, steps: [[path, index in ks]]}, in map units. The way from code to code is walked in small steps, the result is kept. */
const wayCtx = document.createElement("canvas").getContext("2d"), wayShape = {}, wayKept = {};
window.wayLine = (ks, at, via, shape) => {
  const all = wayPoints(ks, at, via), id = ks.join() + all.join(); if (wayKept[id]) return wayKept[id];
  const xs = all.map(p => p[0]), ys = all.map(p => p[1]), tol = Math.hypot(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys)) / 90; wayCtx.lineWidth = tol * 2;
  const areas = ks.map(k => wayShape[k + shape(k).length] ||= new Path2D(shape(k))), above = (i, x, y) => wayCtx.isPointInPath(areas[i], x, y, "evenodd"), near = (i, x, y) => wayCtx.isPointInStroke(areas[i], x, y);
  const r = q => q.map(v => v.toFixed(1)).join(" "), d = [], steps = [];
  const run = (p, end) => { d.push(`M${r(p[0].slice(0, 2))}`); let own = null, from = null; const go = (i, a, z) => { if (i !== own) { steps.push([`M${r(a)}`, i]); own = i; } steps.at(-1)[0] += `L${r(z)}`; };
    for (let i = 1; i < end; i++) {
      const a = p[i - 2] || p[i - 1], b = p[i - 1], c = p[i], e = p[i + 1] || c, len = Math.hypot(c[0] - b[0], c[1] - b[1]), soft = (u, v) => { const x = v[0] - u[0], y = v[1] - u[1], h = Math.hypot(x, y) || 1, f = Math.min(h / 4.6, len * .46) / h; return [x * f, y * f]; }, m = soft(a, c), n = soft(b, e); // short pieces get short handles, so nothing overshoots
      const q = [b.slice(0, 2), [b[0] + m[0], b[1] + m[1]], [c[0] - n[0], c[1] - n[1]], c.slice(0, 2)]; d.push(`C${q.slice(1).map(r).join(" ")}`);
      const N = Math.max(4, Math.ceil(len / tol * 2)), on = t => { const u = 1 - t; return [0, 1].map(v => u * u * u * q[0][v] + 3 * u * u * t * q[1][v] + 3 * u * t * t * q[2][v] + t * t * t * q[3][v]); }; from = q[0];
      for (let j = 1; j <= N; j++) { const z = on(j / N), [x, y] = on((j - .5) / N), first = j <= N / 2 ? [b[2], c[2]] : [c[2], b[2]], k = first.find(k => above(k, x, y)) ?? first.find(k => near(k, x, y)) ?? -1; go(k, from, z); from = z; }
    } };
  run(all, all.length); ks.forEach((k, i) => { const v = (via?.[k] || []).filter(v => v[3]).map(([x, y]) => [x, y, i]); if (v.length) via[k].some(v => v[4]) ? run([all.find(q => q[2] === i), ...v], v.length + 1) : i < ks.length - 1 ? run([...v, ...all.filter(q => q[2] > i)], v.length + 1) : run([all.filter(q => q[2] < i).at(-1), ...v], v.length + 1); }); // a second start joins at the next code, a second end leaves from the one before
  return wayKept[id] = {d:d.join(""), steps};
};
window.drawWay = (ks, at, via, shape, el, g, all = ks) => { // all: every code of the line, so the colors stay while it grows
  const w = wayLine(ks, at, via, shape); el("path", {d:w.d, class:"route back"}, g); for (const [d, i] of w.steps) el("path", {d, class:i < 0 ? "step not" : "step", ...i < 0 ? {} : {style:"stroke:" + wayColour(all.indexOf(ks[i]), all.length), "data-w":ks[i]}}, g); el("path", {d:w.d, class:"route"}, g);
};
/* ---- a right answer: its line comes in with a small movement (.yes in picker.css) and a green +3 (its points) rises beside the score. One switch for all maps, in the quiz options ---- */
const lively = v => { try { if (v !== undefined) localStorage.setItem("learn.lively", v ? 1 : 0); return localStorage.getItem("learn.lively") !== "0"; } catch { return true; } };
window.plusOne = (e, at = "afterend", n = 1) => {
  if (!e || !lively()) return; const p = document.createElement("i"), home = e.parentElement; p.className = "plus1"; p.textContent = "+" + n; p.setAttribute("aria-hidden", "true"); if (getComputedStyle(home).position === "static") home.style.position = "relative";
  p.style.right = `${home.clientWidth - e.offsetLeft - (at === "end" ? e.offsetWidth : 0) + (at === "end" ? 0 : 8)}px`; p.style.top = `${e.offsetTop - (at === "end" ? 24 : 0)}px`; home.querySelectorAll(".plus1").forEach(q => q.remove()); home.append(p); p.onanimationend = () => p.remove(); setTimeout(() => p.remove(), 1500);
};
document.body.classList.toggle("still", !lively());
const atRest = () => !lively() || matchMedia("(prefers-reduced-motion:reduce)").matches;
/* several right answers one after the other: a flame from the third one on, larger at 5, 10 and 20 */
window.flame = n => n < 3 ? "" : `<span class="flame f${n < 5 ? 1 : n < 10 ? 2 : n < 20 ? 3 : 4}${[3, 5, 10, 20].includes(n) ? " up" : ""}" role="img" title="${n} in Folge" aria-label="${n} in Folge"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12.500 1.500c.6 4.300 6.500 6.300 6.500 13a7 7 0 0 1-14 0c0-3.300 2-4.800 2.700-7.500 1 .8 1.600 1.700 1.900 3 1.700-2.300 2.700-5 2.900-8.500z"/><path class="in" d="M12.300 12c.4 2 2.700 2.800 2.700 5.300a3 3 0 0 1-6 0c0-1.500.9-2.200 1.300-3.300.5.400.7.700.9 1.200.6-.9 1-1.900 1.100-3.200z"/></svg><b>${n}</b></span>`;
/* every fifth right answer in a row is said once, beside the score */
window.streakUp = Q => { const n = Q.streak; if (n === Q.cheered) return; Q.cheered = n; if (n && n % 5 === 0 && Q.solved.size < Q.keys.length) /* not over the result */ NAV.say("#score", `${n} in Folge`, "good", true); };
/* a wrong click: a short line leads from there to the right place. at: places on the map, the nearest one counts. Nothing when the map has to move first */
let tapAt = null; addEventListener("pointerup", e => { tapAt = e.target.closest?.("#map") ? [e.clientX, e.clientY, performance.now()] : null; }, true);
window.leadTo = at => {
  const from = tapAt; tapAt = null; leadTo.from = null; if (!from || performance.now() - from[2] > 400 || atRest() || !at.length) return; leadTo.from = from;
  const spot = () => { const m = view.getScreenCTM(); return at.map(([x, y]) => [x * m.a + m.e, y * m.d + m.f]).sort((a, b) => Math.hypot(a[0] - from[0], a[1] - from[1]) - Math.hypot(b[0] - from[0], b[1] - from[1]))[0]; }, was = spot();
  setTimeout(() => {
    const to = spot(), box = document.querySelector("#map").getBoundingClientRect(), d = Math.hypot(to[0] - from[0], to[1] - from[1]); if (Math.hypot(to[0] - was[0], to[1] - was[1]) > 2 || d < 26 || to[0] < box.left || to[0] > box.right || to[1] < box.top || to[1] > box.bottom) return;
    document.querySelector("#lead")?.remove(); const e = document.createElement("div"); e.id = "lead"; e.setAttribute("aria-hidden", "true"); e.style.cssText = `left:${from[0]}px;top:${from[1]}px;transform:rotate(${Math.atan2(to[1] - from[1], to[0] - from[0])}rad)`; e.innerHTML = `<i style="width:${d}px"></i><b style="left:${d}px"></b>`; document.body.append(e);
    const off = () => { e.remove(); for (const k of ["wheel", "pointerdown", "keydown"]) removeEventListener(k, off, true); }; for (const k of ["wheel", "pointerdown", "keydown"]) addEventListener(k, off, {capture:true, passive:true}); setTimeout(off, 1500); // the map may move now
  }, 60);
};
/* the place of the magnifier on the map, both quizzes: beside the area `r`, where it covers nothing that has to be seen. Free of everything as large as possible, otherwise where it covers least.
   o: {W, H: size of the map, sizes, ar: width by height, r, cy, things: buttons and answers, names: [[box, dot or null, weight]] (the name of a country beside it may rather be covered than a town), line: [from, to] of `leadTo`, pts: other areas, each: how much one of them counts, all: up to this size it may stand anywhere} */
window.lensPlace = ({W, H, sizes, ar, r, cy = (r[1] + r[3]) / 2, things, names = [], line, pts, each, all}) => {
  const g = 16, cx = (r[0] + r[2]) / 2, mid = (r[1] + r[3]) / 2, way = [], put = (v, n) => Math.max(8, Math.min(n - 8, v)); let best = null; if (line) { const [[a, b], [c, d]] = line, n = Math.ceil(Math.hypot(c - a, d - b) / 6); for (let i = 0; i <= n; i++) way.push([a + (c - a) * i / n, b + (d - b) * i / n]); }
  for (const max of sizes) {
    const w = Math.round(ar > 1 ? max : max * ar), h = Math.round(w / ar), bw = w + 4, bh = h + 4, far = max <= all ? Array.from({length:14}, (_, i) => i / 13) : []; let got = null;
    const over = (x, y, t) => Math.max(0, Math.min(x + bw, t[2]) - Math.max(x, t[0])) * Math.max(0, Math.min(y + bh, t[3]) - Math.max(y, t[1])), holds = (x, y, [u, v], m = 0) => u > x - m && u < x + bw + m && v > y - m && v < y + bh + m;
    const look = (x, y, more) => { x = put(x, W - bw); y = put(y, H - bh); const hit = over(x, y, r) * 1e3 + things.reduce((s, t) => s + over(x, y, t), 0) * 8 + names.reduce((s, [b, dot, n = 4]) => s + over(x, y, [b[0] - 2, b[1] - 2, b[2] + 2, b[3] + 2]) * n + (dot && holds(x, y, dot, 6) ? 3e3 : 0), 0) + way.filter(q => holds(x, y, q, 5)).length * 400, c = hit * 100 + pts.filter(q => holds(x, y, q)).length * each + more; if (!got || c < got.c) got = {c, x, y, w, h, hit}; };
    [r[2] + g, r[0] - g - bw, cx - bw / 2].forEach((x, i) => [cy - bh / 2, r[1] - g - bh, r[3] + g].forEach((y, j) => look(x, y, i * 9 + j * 5))); if (got.hit) for (const i of far) for (const j of far) { const x = 8 + i * (W - bw - 16), y = 8 + j * (H - bh - 16); look(x, y, 30 + Math.hypot(x + bw / 2 - cx, y + bh / 2 - mid) / 9); }
    if (!best || got.hit < best.hit) best = got; if (!got.hit) break;
  }
  return best;
};
/* a number that was just earned counts up. The text is right from the start, the movement comes on top */
window.countUp = (e, from = 0) => {
  const m = e && /\d+/.exec(e.textContent), to = m && +m[0]; if (!m || /[.,]\d/.test(e.textContent) || to <= from || atRest()) return; const text = e.textContent, t0 = performance.now() + 380, ms = Math.min(900, 260 + (to - from) * 90);
  const step = now => { if (!e.isConnected) return; const p = Math.max(0, Math.min(1, (now - t0) / ms)); e.textContent = p < 1 ? text.replace(m[0], Math.round(from + (to - from) * p)) : text; if (p < 1) requestAnimationFrame(step); else e.classList.add("earned"); }; requestAnimationFrame(step);
};
window.quizPicker = api => {
  const box = document.createElement("form"), $ = s => box.querySelector(s), esc = t => String(t).replace(/[&<>"]/g, c => ({"&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;"})[c]);
  const {TYPE, ICON} = Chips, {view:EYE, mix:MIX, areas:AREAS, road:ROADS, click:CLICK, write:WRITE, row:LINE} = ICON;
  box.id = "pick"; box.hidden = true; box.setAttribute("role", "dialog"); box.setAttribute("aria-label", "Wähle ein Quiz"); document.querySelector("#panel").prepend(box);
  addEventListener("change", e => { if (p.on && e.target.closest?.("#settings,#qopts")) setTimeout(mark); }); // an option of the quiz changes how hard it is
  /* "Still perfect?" on the quiz itself: what was perfect once and is due again, the same as in the profile. A button has the sign when one of the choices below it is due */
  let old = []; const AGAIN = '<i class="redo" title="Kannst du es noch fehlerfrei?"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4.500 14a8 8 0 1 0 1.700-7.200M5 3v4.500h4.500"/></svg></i>', kindOf = e => e.type || "find";
  const again = (types, rows) => old.some(e => types.includes(kindOf(e)) && (!rows || rows.includes(!!e.row))), /* the way to how it was played last */ chosen = set => { const l = old.filter(e => HIST.skill(e) === HIST.skill({type:api.type()}) && (e.row || !(api.order() && api.ordered())) && e.set === (set === "all" && api.whole || set)); return l.length ? l : null; }; /* what a perfect round proves as it is chosen now */
  let sets = [], over = null, fresh = false, writes = /w$/.test(api.type?.() || ""); // writes: stays when another kind of question is chosen
  const now = () => sets.find(s => s.id === api.set()) || sets[0], row = id => box.querySelector(`[data-set="${CSS.escape(id)}"]`), show = e => e?.scrollIntoView({block:"nearest"});
  const bar = (done, n) => done ? `<i class="pbar" style="--w:${Math.max(3, Math.floor(done / n * 100))}%"></i>` : "";
  /* how much of everything behind a button is right. A button stands for every choice below it: "Mixed" for both maps, a map only for the order that is chosen */
  const behind = (types, rows, maps) => types.flatMap(t => (rows || (api.order(t) ? [false, true] : [false])).flatMap(r => maps.map(m => api.part(t, r, m)))).reduce((a, x) => a.map((v, i) => v + x[i]), [0, 0, 0]);
  /* how far, in words. The number counts every combination of the rows, so with one of them complete it must not sound like mistakes */
  const far = (on, done, n) => { const a = on && sets.find(s => s.id === "all"); return done === n ? "Alles geschafft." : a && a.done === a.n ? "In dieser Kombination hast du alles geschafft. Probier auch die anderen aus." : done ? `${done} von ${n} geschafft.` : "Noch nicht begonnen."; };
  const choice = (name, id, on, icon, t, [done, n, again], say = "", due) => `<label data-n="${done}/${n}" title="${[say, far(on, done, n), toRepeat(again)].filter(Boolean).map(esc).join(" ")}"><input type="radio" name="${name}" value="${esc(id)}"${on ? " checked" : ""}>${icon}<span>${esc(t)}</span>${done === n ? `<small class="full" aria-hidden="true">✓</small>` : ""}<small class="vh">. ${far(on, done, n)}</small>${due ? AGAIN : ""}${bar(done, n)}</label>`;
  const p = {
    on:false, keys:null, line:false, // keys: what the map shows in color, line: draw the way from one to the next
    open() { Duel.free();
      if (p.on) return; p.on = true; box.hidden = false; document.body.classList.add("picking"); api.opened(); draw(); NAV.move(box.querySelector(".pbody"), "m-list"); $("input[name=set]:checked")?.focus({preventScroll:true}); show(row(now().id));
    },
    close(starts) { // starts: a quiz follows, the map does not have to be put back
      if (!p.on) return; p.on = false; p.keys = over = null; p.line = false; box.hidden = true; box.innerHTML = ""; document.body.classList.remove("picking"); if (!starts) api.closed(); if (Live.pick) Live.picked(false);
    },
    /* after a round: the ways that make sense from here, the best one first. In order, then mixed, then the next part, then everything */
    ways(q, miss, begin) { // q: the round that is over
      const retry = q.set === "retry", from = retry ? q.from : q.set, all = api.sets(), of = id => all.find(s => s.id === id), src = of(from), whole = of("all"), name = s => Round.part(s.n) ? Round.many(Round.part(s.n)) : s.id === "all" || !s.group ? s.label : `${s.label} (${s.n})`, l = [], add = (id, t, go) => l.push({id, t, go}), set = (s, row) => () => { api.setSet(s.id); begin(undefined, row); };
      if (q.rival) add("rematch", q.rival.team ? "Nochmal zusammen" : "Revanche", () => { if (q.rival.live) return Live.rematch(); Duel.against(q.rival); begin(undefined, q.row); });
      const key = window.LEARN.key, at = Duel.kit.at().split(",")[0], hard = miss.length > 2 && !retry && !q.rival && q.set !== "due"; // more than two mistakes: first learn it, unless the lesson of this view is done, or try it all again
      if (hard) { const o = window.LEARN_CATALOG.maps.find(m => m.key === key)?.modes.find(o => String(o.id) === at); if (o && window.Lesson?.left(o.id)) add("teachthis", `Lernen: ${o.label}`, () => Lesson.start(o.id)); add("next", "Neuer Versuch", () => begin(undefined, q.row)); }
      if (miss.length) add("again", "Fehler üben", () => begin(miss, q.row, from));
      if (q.set === "due") l.push({id:"maps", t:"Alle Karten", href:"learnable-overview.html"});
      else {
        const open = src?.group && all.slice(all.indexOf(src) + 1).concat(all).find(s => s.group && s !== src && s.done < s.n);
        if (q.some && !q.rival && src) add("full", src.id === "all" || !src.group ? src.label : `${src.label} (${src.n})`, () => { Round.some = 0; begin(undefined, q.row); }); // some of them are done: now everything
        else if (!miss.length && !retry) { if (q.row) add("mix", "Jetzt gemischt", set(src || whole, false)); else if (src?.group && open) add("onward", `Weiter: ${name(open)}`, set(open, false)); else if (from !== "all") add("all", name(whole), set(whole, false)); }
        if (retry && src) add("whole", name(src), set(src, q.row));
        if (!hard && (!retry || miss.length < q.keys.length)) add("next", "Noch mal", () => retry ? begin(q.keys, q.row, from) : begin(undefined, q.row));
        if (from !== "all" && !q.some && !l.some(w => w.id === "all")) add("all", name(whole), set(whole, q.row));
      }
      if (l.length < 4) { const duel = q.rival?.live && Live.within, w = {id:"other", t:duel && Live.guest ? "Quiz vorschlagen" : "Anderes Quiz", go:duel ? Live.choose : p.open}; if (miss.length || retry || q.row || q.some || from !== "all") l.push(w); else { // everything is right: something new, and by name. The next view of this map, then the next map
        const v = !q.rival && window.nextView?.(key, at), b = v && document.querySelector(`[data-layer="${v.o.id}"],#m${v.o.id}`), m = !q.rival && !b && window.nextMap?.(key, at, true);
        if (b) { const teach = window.Lesson?.left(v.o.id); l.unshift(...teach ? [{id:"teachnext", t:`Lernen: ${v.o.label}`, go() { b.click(); Lesson.start(v.o.id); }}] : [], {id:"upnext", t:teach ? `Quiz: ${v.o.label}` : v.name, go() { b.click(); p.open(); }}); } else if (m) l.unshift({id:"upnext", t:m.name, href:m.href}); b || m ? l.push(w) : l.unshift(w);
      } }
      const redo = miss.length && !q.rival ? (l.find(w => w.id === "next") || l.find(w => w.id === "again"))?.id : ""; // not everything was right: "Again" stands out in yellow, every button keeps its place. Only "Learn" stays green beside it
      return {html:l.map((w, i) => { const c = `btn${w.id === redo ? ` redo${i ? "" : " wide"}` : i ? "" : redo && w.id !== "teachthis" ? " wide" : " main"}${i || miss.length ? "" : " nudge"}`; return w.href ? `<a class="${c}" id="${w.id}" href="${w.href}">${w.t}</a>` : `<button class="${c}" id="${w.id}">${esc(w.t)}</button>`; }).join(""), wire() { for (const w of l) if (w.go) document.getElementById(w.id).onclick = () => w.go(); }};
    },
    refresh() { if (!p.on) return; const a = document.activeElement, n = box.contains(a) && a.name; over = null; draw(); if (n) $(`input[name=${n}]:checked`)?.focus({preventScroll:true}); }, // another layer was opened, or the map was switched on the map itself
    hover(k) { if (!p.on) return; const s = k && sets.find(s => s.group && s.has(k)), id = s ? s.id : null; if (id === over) return; look(id); if (s) show(row(id)); }, // pointing at the map works like pointing at the list
    take(k) { const s = k && sets.find(s => s.group && s.has(k)); if (s) { api.setSet(s.id); mark(); show(row(s.id)); } }
  };
  function look(id) { // the map shows this choice, null: the one that is selected
    over = id; for (const e of box.querySelectorAll("[data-set]")) e.classList.toggle("point", e.dataset.set === id);
    p.keys = sets.find(q => q.id === (id || now().id)).keys(); p.line = !!api.order() && api.ordered(); api.show(!id);
  }
  function mark() { // what is selected, in words. The button says what will start
    const s = now(), e = row(s.id)?.querySelector("input"); if (e) e.checked = true; $("#plive").disabled = s.id === "due" || s.id === "short"; const n = Round.part(s.n) || s.n, many = $(".pmany"); if (many.dataset.n !== String(s.n)) many.outerHTML = amount(s); if (Live.pick) { $("#pgo").disabled = $("#plive").disabled; Live.peeked(); } // what only this player has to repeat
    const bests = s.id === "all" && !(api.order() && api.ordered()) && !Round.part(s.n) ? Round.bests() : "", facts = [s.done ? `${s.done === s.n ? "✓ " : ""}${s.done} von ${s.n} richtig` : "", toRepeat(s.again), !bests && s.best ? `Bestzeit ${s.best}` : ""].filter(Boolean).join(" · "), was = chosen(s.id)?.[0];
    $("#pnow").innerHTML = `${api.hard ? HIST.meter(api.hard({...s, n}), HIST.lvOf(...api.here())) : ""}<b${bests ? ` class="pone"` : ""}>${esc(s.label)}</b>${bests ? `<div class="small pbests">${bests}<span class="soft" title="${facts}">${facts}</span></div>` : facts ? ` <span class="small soft">${facts}</span>` : ""}${s.pics?.length ? `<div class="ppics">${s.pics.map(u => `<img src="${esc(u)}" alt="">`).join("")}</div>` : ""}<p class="small soft">${was ? `<b class="redo">Kannst du es noch fehlerfrei?</b> Fehlerfrei ${HIST.ago(was.p)}.` : esc([api.type() === "two" ? "" : TYPE[api.type().replace(/w$/, "")]?.[1], s.note].filter(Boolean).join(" "))}</p>`;
    $("#pgo").innerHTML = `${Live.pick ? Live.guest ? "Dieses Quiz vorschlagen" : "Dieses Quiz nehmen" : "Starten"} <span>${esc(api.count(n))}${api.order() && api.ordered() ? " der Reihe nach" : ""}</span>`; look(null);
  }
  function times() { // time rush: no limit, three times that fit this quiz, or a time of your own
    const o = Round.choices(api.rush()), v = Round.rush, own = v && !o.includes(v); return `<fieldset class="pseg prush" title="So viel Zeit hast du für jede Frage."><legend class="vh">Time Rush</legend><div><b aria-hidden="true">Time Rush</b>${[0, ...o].map(s => `<label><input type="radio" name="rush" value="${s || ""}"${s === v ? " checked" : ""}><span>${s ? Round.say(s) : "Aus"}</span></label>`).join("")}<label class="own${own ? " on" : ""}" title="Eine eigene Zeit, 1 bis 120 Sekunden"><input id="rushown" type="text" inputmode="decimal" maxlength="5" autocomplete="off" placeholder="…" aria-label="Eigene Zeit in Sekunden" value="${own ? v.toLocaleString(document.documentElement.lang) : ""}"><span>s</span></label></div></fieldset>`;
  }
  function amount(s) { // how many questions: all, a few numbers that fit what is chosen, or a number of your own. A small part is always asked as a whole: the row stays, so nothing moves
    const v = Round.part(s.n), o = Round.amounts(s.n), own = v && !o.includes(v), off = s.n <= Round.LEAST; return `<fieldset class="pseg prush pmany" data-n="${s.n}"${off ? " disabled" : ""} title="${off ? "So wenige werden immer alle gefragt." : "Welche, wird jede Runde neu ausgelost. Punkte gibt es mit allen Fragen."}"><legend class="vh">Fragen</legend><div><b aria-hidden="true">Fragen</b>${[0, ...o].map(c => `<label><input type="radio" name="many" value="${c || ""}"${c === v ? " checked" : ""}><span>${c || "Alle"}</span></label>`).join("")}<label class="own${own ? " on" : ""}" title="Eine eigene Zahl, ab 10"><input id="manyown" type="text" inputmode="numeric" maxlength="4" autocomplete="off" placeholder="…" aria-label="Eine eigene Zahl" value="${own ? v : ""}"></label></div></fieldset>`;
  }
  function draw() {
    sets = api.sets(); old = HIST.again(...api.here()); const types = api.types(), kind = t => /w$/.test(t) ? t.slice(0, -1) : t, kinds = types.filter(t => kind(t) === t), own = t => types.filter(q => kind(q) === t), me = kind(api.type()), o = api.order(), at = $(".pbody")?.scrollTop || 0, ty = [api.type()], maps = api.maps() ? [false, true] : [false], row = [!!o && api.ordered()];
    box.innerHTML = `<div class="phead"><h2>${Live.pick ? "Quiz für die Party" : "Wähle ein Quiz"}</h2>${api.badge?.() || ""}${Live.pick ? "" : /* that title is longer */ HIST.useMark(LEARN_CATALOG.maps.find(m => m.key === LEARN.key), api.here()[1])}<button type="button" class="x" id="pclose" aria-label="Schließen" title="Schließen (Esc)">×</button></div><p class="psay">${esc(pitchOf(api.here()[1]))}</p><div class="pbody">${Live.pick ? Live.maps() : ""}
      ${kinds.length > 1 ? `<fieldset class="pseg${kinds.length > 2 ? " three" : ""}${kinds.length > 4 ? " five" : ""}"><legend class="vh">Wie</legend><div>${kinds.map(t => choice("type", t, t === me, TYPE[t][2], TYPE[t][0], behind(own(t), null, maps), TYPE[t][1], again(own(t)))).join("")}</div></fieldset>` : ""}
      ${types.some(t => kind(t) !== t) ? `<fieldset class="pseg"${own(me).length > 1 ? "" : " disabled"} title="${own(me).length > 1 ? "" : "Hier klickst du immer: Der Name ist die Frage."}"><legend class="vh">Antwort</legend><div>${choice("write", "", api.type() === me, CLICK, "Klicken", behind([me], null, maps), "", again([me]))}${choice("write", "w", api.type() !== me, WRITE, "Schreiben", own(me).length > 1 ? behind([me + "w"], null, maps) : [0, 1], "Schwerer. Kleine Tippfehler sind okay.", again([me + "w"]))}</div></fieldset>` : ""}
      ${o ? `<fieldset class="pseg"><legend class="vh">Reihenfolge</legend><div>${choice("order", "", !api.ordered(), MIX, "Gemischt", behind(ty, [false], maps), "Wie im Spiel.", again(ty, [false]))}${choice("order", "1", api.ordered(), LINE, "Der Reihe nach", behind(ty, [true], maps), `${o} Gut zum Lernen.`, again(ty, [true]))}</div></fieldset>` : ""}
      ${api.maps() ? `<fieldset class="pseg"><legend class="vh">Karte</legend><div>${choice("map", "", !api.road(), AREAS, api.areaMap || "Lernkarte", behind(ty, row, [false]), "Die Gebiete sind eingezeichnet. Gut für den Anfang.")}${choice("map", "1", api.road(), ROADS, "Straßenkarte", behind(ty, row, [true]), "Schwerer, wie im Spiel: nur Orte, Grenzen und Straßen.")}</div></fieldset>` : ""}
      ${api.scope?.() ? `<fieldset class="pseg"><legend class="vh">Länder</legend><div>${choice("scope", "", !api.scope()[0], AREAS, "Alle Länder", api.scope()[2](false), "Auch die, die nie vorkommen.")}${choice("scope", "1", api.scope()[0], EYE, "In GeoGuessr", api.scope()[2](true), "Nur Länder, die im Spiel vorkommen.")}</div></fieldset>` : ""}
      ${times()}${amount(now())}
      <fieldset class="plist"><legend class="vh">Was</legend>${sets.map(s => `<label data-set="${esc(s.id)}"><input type="radio" name="set" value="${esc(s.id)}">${s.icon || (s.id in {all:1, due:1, short:1, top:1, split:1} ? ICON[s.id] : "")}<span>${esc(s.label)}</span>${s.id === "due" || chosen(s.id) ? AGAIN : ""}<small${s.done === s.n ? ' class="full"' : ""}>${s.done === s.n ? "✓ " : ""}${s.n}</small>${s.again ? `<small class="rep" title="${toRepeat(s.again)}">↻ ${s.again}</small>` : ""}${bar(s.done, s.n)}</label>`).join("")}</fieldset><button type="button" class="link" id="popts">Quizoptionen</button></div>
      <div class="pfoot"><div id="pnow"></div><div class="pgos"><button class="btn main" id="pgo"></button><button type="button" class="btn" id="plive" title="Party: Alle spielen gleichzeitig, jeder auf seinem Gerät">${Duel.PARTY}<span>Party</span></button></div></div>`; $("#plive").hidden = Live.pick; if (Live.within) { const g = Live.guest; $("#plive span").textContent = g ? "Vorschlagen" : "Für die Party"; $("#plive").title = g ? "Dem Host dieses Quiz vorschlagen" : "Dieses Quiz in der Lobby spielen"; }
    $("#popts").onclick = () => Settings.open("quiz"); box.classList.toggle("haspics", sets.some(s => s.pics?.length)); $("#pclose").onclick = () => leave(); $("#plive").onclick = () => { p.close(); Live.host(); }; mark(); $(".pbody").scrollTop = at;
  }
  const leave = () => { p.close(); document.querySelector("#go").focus({preventScroll:true}); };
  box.addEventListener("change", e => {
    const {name, value} = e.target; if (name === "lmap") return Live.map(value); if (e.target.id === "rushown" || name === "rush") { Round.rush = value; draw(); return name ? $("input[name=rush]:checked")?.focus({preventScroll:true}) : undefined; } if (e.target.id === "manyown" || name === "many") { Round.some = +value >= now().n ? 0 : value; draw(); return name ? $("input[name=many]:checked")?.focus({preventScroll:true}) : undefined; } if (name === "set") { fresh = true; api.setSet(value); return mark(); }
    if (name === "type") api.setType(api.types().includes(value + "w") && writes ? value + "w" : value); else if (name === "write") { writes = !!value; api.setType(api.type().replace(/w$/, "") + value); } else if (name === "map") api.setRoad(!!value); else if (name === "scope") api.scope()[1](!!value); else api.setOrdered(!!value); draw(); $(`input[name=${name}]:checked`)?.focus({preventScroll:true});
  });
  box.addEventListener("submit", e => { e.preventDefault(); if (p.on && Live.pick) return Live.picked(true); if (p.on) { p.close(true); api.start(); } });
  const at = e => e.target.closest?.("[data-set]")?.dataset.set || null;
  box.addEventListener("pointerover", e => { if (e.pointerType !== "touch" && p.on && at(e) !== over) look(at(e)); });
  box.addEventListener("pointerleave", () => { if (p.on && over) look(null); });
  box.addEventListener("pointerdown", () => { fresh = false; }); box.addEventListener("dblclick", e => { if (at(e) && !fresh) box.requestSubmit(); }); // twice on the same row, not on two rows in a hurry
  addEventListener("keydown", e => { if (p.on && e.key === "Escape" && !document.querySelector("dialog:modal")) { e.preventDefault(); e.stopImmediatePropagation(); leave(); } }, true);
  return p;
};

/* ---- the button that starts a quiz: large in the side panel, on phones first under the map. While a quiz runs it is "Stop" in the header, while one is being chosen it is not there: the window has its own cross. There it stands, too, when the panel is closed or full of something else (a lesson, a result) ---- */
window.pitchOf = id => LEARN_CATALOG.maps.find(m => m.key === LEARN.key)?.modes.find(o => String(o.id) === String(id))?.say || ""; // what this view is good for, in one sentence: above the button and in the window that chooses
window.pitchAt = id => { const s = document.querySelector("#say"); if (!s.firstChild) for (const o of LEARN_CATALOG.maps.find(m => m.key === LEARN.key)?.modes || []) { const e = document.createElement("span"); e.dataset.v = o.id; e.textContent = o.say || ""; s.append(e); } for (const e of s.children) e.classList.toggle("on", e.dataset.v === String(id)); }; // all of them lie in one place, so there is room for the longest one and another view moves nothing
window.goHTML = `${window.LEARN_HEAD || ""}<span class="wide">Quiz spielen</span><span class="slim">Quiz</span>`;
window.seatGo = () => {
  const $ = s => document.querySelector(s), g = $("#go"), panel = $("#panel"), box = $("#gobox"), head = $("header"), next = g.nextElementSibling;
  const put = () => { const to = g.classList.contains("main") && !panel.hidden && !document.body.matches(".quiz,.teach,.result,.folded") ? box : head; if (g.parentNode === to) return; const had = document.activeElement === g; if (to === head) head.insertBefore(g, next?.parentNode === head ? next : null); else to.append(g); if (had) g.focus({preventScroll:true}); };
  const o = new MutationObserver(put), see = (e, a) => o.observe(e, {attributes:true, attributeFilter:[a]}); see(document.body, "class"); see(g, "class"); see(panel, "hidden"); put(); seatGo.put = put;
};

/* ---- lesson: an area with lines is asked in two parts, first in order, then mixed. Each has its own result and can be repeated on its own ---- */
{
  /* the steps of a lesson. state: "ok" done without a mistake, "bad" the last try had many mistakes, "near" only one or a few (two stars), "todo" seen but not tried, "" not opened yet. The current one gets a ring, never a color of its own */
  const STATE = {ok:"geschafft", bad:"letzter Versuch mit Fehlern", near:"letzter Versuch mit Fehlern", todo:"noch nicht gemacht", "":"noch nicht geöffnet"};
  window.stepDots = (states, i, names) => states.map((s, n) => `<button data-go="${n}" class="${[s, n === i ? "is" : ""].filter(Boolean).join(" ")}"${n === i ? ' aria-current="step"' : ""} title="${names[n]} (${STATE[s]})" aria-label="Schritt ${n + 1} von ${states.length}: ${names[n]}, ${STATE[s]}"></button>`).join("");
  window.whyBad = (own, others, near) => `<p class="why thide${near ? " near" : ""}">${own ? `Letztes Mal falsch: <b>${listOf(own)}</b>. Ein Versuch ohne Fehler macht diesen Schritt grün.` : `Noch zu wiederholen: <b>${listOf(others)}</b>.`}</p>`; // only on a step whose last try had mistakes
  const PARTS = ["Der Reihe nach", "Gemischt"], listOf = a => a.length < 2 ? a.join("") : a.length > 6 ? a.slice(0, 5).join(", ") + ` und ${a.length - 5} weitere` : a.slice(0, -1).join(", ") + " und " + a.at(-1);
  window.partTag = (n, of = 2) => `<p class="part p${n}"><b>Teil ${n} von ${of}</b>${PARTS[n - 1]}</p>`;
  window.partList = (best, n, now, names = PARTS) => now === undefined && !best.some(b => b.done) ? "" : `<div class="twice thide">${names.map((t, i) => { const {done:r, again} = best[i]; return `<button data-part="${i + 1}" class="${!r ? "new" : r === n ? "full" : "some"}${now === i + 1 ? " go" : ""}"><i>${i + 1}</i><span>${t}</span><small${r === n ? ' class="all"' : ""}>${!r ? "Starten" : r === n ? `✓ ${r} von ${n}` : `${r} von ${n}`}${again ? `<em>${toRepeat(again)}</em>` : ""}</small></button>`; }).join("")}</div>`; // the scores, the same as in the list of quizzes. The border: blue = not started, yellow = not all right yet, green = all right. A click repeats that part. now: the part to do next, it stands out
  /* after a part the slide is back, so the lines can be looked at again.
     o: part, n, miss (keys), other (right in the other part so far), partNext(o) = the part to do now, 0 = move on */
  /* stars of an exercise: 3 = no mistake, 2 = one or at most a fifth missed, 1 = done. The best result stays */
  const STAR = "M12 2.8l2.8 5.9 6.4.8-4.7 4.5 1.2 6.4L12 17.3l-5.7 3.1 1.2-6.4L2.8 9.5l6.4-.8z", star = c => `<svg viewBox="0 0 24 24" aria-hidden="true"${c}><path d="${STAR}"/></svg>`;
  window.starsFor = (n, miss) => !miss ? 3 : miss < n && miss <= Math.max(1, n / 5) ? 2 : 1;
  window.starRow = (n, was = n) => `<span class="stars" role="img" aria-label="${n} von 3 Sternen">${[1, 2, 3].map(i => star(` style="--i:${i}" class="${i <= n ? "on" : ""}${i <= n && i > was ? " new" : ""}"`)).join("")}</span>`;
  window.starSum = ([got, of]) => `<span class="stars one" title="${got} von ${of} Sternen">${star(' class="on"')}<b>${got}</b>/${of}</span>`;
  /* the end of an exercise: a dialog above the map, the answers stay visible behind it. First what was reached, then the ways on, each with a reason and a button. The best one is on top.
     o: n, miss (html), part (1 in order, 2 mixed), stars [now, before] or null, sum [stars, of], found ("12 of 120", a very big set in rounds), left (something is left), again(), redo (what its button says when only the missed ones are asked), next {t, why, b, go}, know (the whole map is known, in one sentence: then GeoGuessr is the best way on), soon (halfway: GeoGuessr is only a quiet offer), playBtn, href, quit() */
  window.knowAll = (n, unit) => unit && !(document.documentElement.lang === "de" && / /.test(unit)) /* "alle alte Provinzen" */ ? `Du kennst jetzt alle ${n} ${unit}!` : "Du kennst sie jetzt alle!"; // unit: in the plural, "" when what is learned is not the area itself but its sign or plate
  window.lessonEnd = o => {
    if (o.sum) try { localStorage.setItem("learn.path", JSON.stringify({map:C.key, got:o.sum[0], of:o.sum[1], at:Date.now()})); } catch {} // the start page offers to go on here
    const won = o.sum ? HIST.earn(HIST.learned(C.id, typeof REG === "undefined" ? "lesson" : "steps", o.sum)) : 0; lessonEnd.close(); const k = o.miss.length, d = document.createElement("dialog"), l = [], s = o.stars; d.id = "lend"; d.setAttribute("aria-labelledby", "lt");
    const next = o.next && {id:"tgo", t:o.next.t, why:o.next.why || "", b:o.next.b || "Weiter", go:o.next.go};
    if (o.know) l.push({t:o.know, why:next ? "Probier es in einer echten Runde, bevor es weitergeht." : "Probier es in einer echten Runde.", html:o.playBtn, tall:true});
    if (o.left) l.push({id:"tre", t:"Weiter so!", why:k ? `In der nächsten Runde noch mal: ${listOf(o.miss)}` : "", b:"Nächste Runde", go:o.again});
    else if (k) l.push({id:"tre", t:k === 1 ? "Nur 1 fehlt zu 100 %" : `${k} fehlen zu 100 %`, why:listOf(o.miss), b:o.redo || "Neuer Versuch", go:o.again});
    if (next) l.push(next); if (!o.left && !k) l.push({id:"tre", t:"Noch einmal", why:"Wiederholen festigt es.", b:"Noch mal", go:o.again});
    if (!o.left && !o.know && o.part !== 1 && o.href) l.push({t:o.soon ? "" : "Bereit fürs echte Spiel?", why:o.soon ? "Du kannst es schon ausprobieren, später kommt noch mehr." : "", html:`<a class="btn" href="${o.href}" target="_blank" rel="noopener">GeoGuessr</a>`});
    d.innerHTML = `<button class="x" aria-label="Zurück zur Lektion" title="Zurück zur Lektion (Esc)">×</button><div class="lhead">${s ? starRow(...s) : ""}<h2 id="lt">${won ? "Lektion geschafft!" : o.left ? "Gute Runde!" : !k ? o.part === 1 ? "Der Reihe nach geschafft!" : "Perfekt!" : s?.[0] === 2 ? "Fast perfekt!" : "Guter Anfang!"}</h2><p>${o.found ? `${o.found} gefunden` : `<b>${o.n - k}</b> von ${o.n} richtig`}</p>${won ? `<p class="gain">+${HIST.pts(won)}</p>` : ""}</div>${HIST.markLine()}
      <div class="lways">${l.map((w, i) => `<div class="lway${i ? "" : " best"}${w.tall ? " tall" : ""}"><p>${w.t ? `<b>${w.t}</b>` : ""}${w.why ? `<span>${w.why}</span>` : ""}</p>${w.html || `<button class="btn${i ? "" : " main"}${i || k && !o.left ? "" : " nudge"}" id="${w.id}">${w.b}</button>`}</div>`).join("")}</div>
      <div class="lfoot">${o.sum ? `${starSum(o.sum)}<span class="lbar"><i style="width:${o.sum[0] / o.sum[1] * 100}%"></i></span>` : ""}<button id="tpause">Pause machen</button></div>`;
    document.body.append(d); d.showModal(); for (const w of l) if (w.go) d.querySelector("#" + w.id).onclick = () => { lessonEnd.close(); w.go(); }; d.querySelector("#tpause").onclick = () => { lessonEnd.close(); o.quit(); };
    d.querySelector(".x").onclick = () => d.close(); d.onclick = e => { if (clickedBeside(d, e)) d.close(); }; d.onclose = () => d.remove(); const at = performance.now(); d.addEventListener("keydown", e => { e.stopPropagation(); /* the keys of the map rest */ if (e.key === "Enter" && (e.repeat || performance.now() - at < 400)) e.preventDefault(); /* the key that sent the last answer, held or hit twice, presses no button here */ }); d.querySelector(".best .btn,.best .gg")?.focus({preventScroll:true}); if (!k && !o.left) confetti(o.part === 1 ? .35 : .6); if (o.sum && s) countUp(d.querySelector(".lfoot .stars b"), o.sum[0] - Math.max(0, s[0] - s[1]));
  };
  lessonEnd.close = () => { const d = document.querySelector("#lend"); if (d) { d.onclose = null; d.remove(); } };
  window.partNext = o => o.miss.length ? o.part : o.part === 1 && o.other < o.n ? 2 : 0;
}
/* Focus mode: the button in the map options, and an icon in the header that is only there while it is on */
const FOCUS = `<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M2.500 7V4a1.500 1.500 0 0 1 1.500-1.500h3M13 2.500h3A1.500 1.500 0 0 1 17.500 4v3M17.500 13v3a1.500 1.500 0 0 1-1.500 1.500h-3M7 17.500H4A1.500 1.500 0 0 1 2.500 16v-3" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><circle cx="10" cy="10" r="3" fill="currentColor"/></svg>`;
window.focusBtn = `<button type="button" id="bare" aria-pressed="false" aria-keyshortcuts="F">${FOCUS}<span>Fokusmodus: nur die Karte</span><kbd>F</kbd></button>`;
window.focusTop = `<button type="button" id="focus" title="Fokusmodus beenden (F)" aria-label="Fokusmodus beenden" aria-keyshortcuts="F">${FOCUS}<kbd>F</kbd></button>`;
/* The open one of several labels and its section below them: a line in its color joins the two. It runs between the labels, never over one, however many rows they take. */
window.perRow = n => n > 8 ? Math.ceil(n / 2) : n; // labels in one row
window.tie = (row, sec) => {
  const b = row?.querySelector("[aria-pressed=true]"); if (!b || !sec) return; const NS = "http://www.w3.org/2000/svg", svg = row.querySelector(".tie") || row.appendChild(document.createElementNS(NS, "svg")); svg.setAttribute("class", "tie"); svg.setAttribute("aria-hidden", "true"); svg.style.setProperty("--c", b.style.getPropertyValue("--c"));
  const draw = () => {
    const o = row.getBoundingClientRect(), box = e => { const r = e.getBoundingClientRect(); return {l:r.left - o.left, r:r.right - o.left, t:r.top - o.top, b:r.bottom - o.top}; }, me = box(b), end = box(sec).t, below = {}; if (!o.width) return; for (const e of row.querySelectorAll("button")) { const r = box(e); if (r.t >= me.b) (below[Math.round(r.t)] ||= []).push(r); }
    let x = (me.l + me.r) / 2, y = me.b, d = `M${x} ${y + 1}`; for (const t of Object.keys(below).sort((p, q) => p - q)) {
      const rs = below[t], free = v => v > 1 && v < o.width - 1 && rs.every(r => v < r.l - 1.9 || v > r.r + 1.9), to = [x, ...rs.flatMap(r => [r.l - 3, r.r + 3])].filter(free).sort((p, q) => Math.abs(p - x) - Math.abs(q - x))[0] ?? x; if (to !== x) d += `V${(y + rs[0].t) / 2}H${to}`; x = to; y = Math.max(...rs.map(r => r.b)); }
    svg.innerHTML = `<path d="${d}V${end + 1}"/>`;
  };
  new ResizeObserver(draw).observe(row);
};

/* Phones: the map gets what the question and the bar below it leave of the screen. If that is little, the header scrolls away */
window.mapRoom = () => {
  seatGo.put?.(); /* "Stop" can give the header another row, so it goes there before it is measured */ const own = document.querySelector("#hud").offsetHeight, head = document.querySelector("header").offsetHeight, top = head + own + 356 > innerHeight; document.body.style.setProperty("--used", own + (top ? 0 : head) + "px");
  if (top) document.querySelector("#stage").scrollIntoView({block:"start"}); else scrollTo(0, 0);
};

/* Moving the map on phones and tablets. Drawing hundreds of outlines and labels anew for every step of a finger is far too slow there, so the finished picture is moved
   and scaled as a whole, which costs almost nothing, and the map is drawn once when the fingers rest. drawn(v): the map was just drawn for this view.
   move(v): shows the view by moving the picture, false = it has to be drawn. hold(f): the size of the map is read once while f draws, not again after every new label. */
window.Glide = (map, draw) => {
  const pane = document.createElement("div"), film = document.createElement("div"), touch = matchMedia("(pointer:coarse)"); pane.id = "pane"; film.id = "film"; map.before(pane); pane.append(film); film.append(map); // pane: the frame, film: what moves in it. Not the map itself, its texts would be measured anew each time
  let rect = null; map.getBoundingClientRect = () => moved && rect || (rect = pane.getBoundingClientRect()); addEventListener("scroll", () => rect = null, true); addEventListener("resize", () => rect = null); // the place on the page, no matter how the picture is moved
  let at = null, timer = 0, moved = false, size = null; const end = () => { clearTimeout(timer); if (moved) draw(); }, wait = ms => { clearTimeout(timer); timer = setTimeout(end, ms); };
  for (const n of ["clientWidth", "clientHeight"]) { const get = Object.getOwnPropertyDescriptor(Element.prototype, n).get; Object.defineProperty(map, n, {get:() => size ? size[n] : get.call(map)}); }
  let down = 0; pane.addEventListener("pointerdown", () => down++, true); for (const n of ["pointerup", "pointercancel"]) addEventListener(n, e => { down = e.isPrimary ? 0 : Math.max(0, down - 1); if (moved && !down) wait(60); });
  pane.addEventListener("click", end, true); // what is clicked has to be where it is seen
  return {pane, drawn(v) { at = {...v}; clearTimeout(timer); if (moved) { moved = false; film.style.transform = ""; pane.classList.remove("moving"); } },
    move(v) { const k = at && v.s / at.s; if (!at || !touch.matches || k > 3 || k < .34) return false; if (!moved) { moved = true; pane.classList.add("moving"); } film.style.transform = `translate(${v.x - at.x * k}px,${v.y - at.y * k}px) scale(${k})`; wait(down ? 260 : 90); return true; },
    hold(f) { if (size) return f(); size = {clientWidth:map.clientWidth, clientHeight:map.clientHeight}; try { return f(); } finally { size = null; } }};
};
/* phones: while an answer is written in a lesson, the keyboard lies over the lower half, right where the field is. Then only the question and the field stay, just above the keys, and the map gets the rest (--half is where the panel starts) */
{ const v = window.visualViewport, root = document.documentElement, ROOM = 176; let was = 0;
  const seat = () => {
    const e = document.activeElement, full = root.clientHeight, view = Math.round(v.height * v.scale), h = e?.id === "wr" && e.closest("#teach") && innerWidth <= 820 && full - view > 120 && view > ROOM + 100 ? view : 0;
    if (h !== was) { was = h; document.body.classList.toggle("keys", !!h); if (h) document.body.style.setProperty("--half", h - ROOM + "px"); else document.body.style.removeProperty("--half"); dispatchEvent(new Event("resize")); }
    if (h && (v.offsetTop || scrollY)) scrollTo(0, 0); // Safari has moved the page up to show the field: it is in view anyway now
  };
  if (v) { for (const t of ["resize", "scroll"]) v.addEventListener(t, seat); document.addEventListener("focusout", () => setTimeout(seat, 60)); }
}
