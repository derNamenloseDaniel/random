/* Choosing a quiz: how, in which order and what. Opens in the side panel, next to the map (phones: below it), so the map can show
   what a choice contains before it starts. Used by quiz.js and map-quiz.js, which hand over what they can do (see their calls of quizPicker). */
/* The way from code to code. at(key) = its label points [x, y, r], largest first; via[key] = points chosen by hand, all of them are passed.
   Without via an area in several parts gets the line through the part on the way. Returns the whole line and its steps: one colour per code. */
window.wayPoints = (ks, at, via = {}) => ks.flatMap((k, i) => { if (via[k]) return via[k].filter(v => !v[3]).map(([x, y]) => [x, y, i]); const l = at(k), near = [ks[i - 1], ks[i + 1]].filter(Boolean).map(q => (via[q] || at(q))[0]), far = p => near.reduce((s, q) => s + Math.hypot(p[0] - q[0], p[1] - q[1]), 0), p = l.filter(p => p[2] > l[0][2] * .5).sort((a, b) => far(a) - far(b))[0] || l[0]; return [[p[0], p[1], i]]; });
window.wayColour = (i, n) => { const t = n > 1 ? i / (n - 1) : 0; return `hsl(${(56 - 62 * t).toFixed(0)} 100% ${(88 - 38 * t).toFixed(0)}%)`; }; // pale yellow at the start, red at the end
/* every code of a line, each with its colour of the line. tag(code, style) = html of one code */
window.wayNums = (ks, paint, tag) => `<span class="wnums">${ks.map((k, i) => tag(k, `style="--c:${paint(k)};--w:${ks.length > 1 ? wayColour(i, ks.length) : paint(k)}"`)).join("")}</span>`;
window.wayLine = (ks, at, via) => {
  const all = wayPoints(ks, at, via), r = q => q.map(v => v.toFixed(1)).join(" "), mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], d = [], steps = ks.map(() => []);
  const run = (p, end) => { d.push(`M${r(p[0].slice(0, 2))}`); for (let i = 1; i < end; i++) {
    const a = p[i - 2] || p[i - 1], b = p[i - 1], c = p[i], e = p[i + 1] || c, len = Math.hypot(c[0] - b[0], c[1] - b[1]), soft = (u, v) => { const x = v[0] - u[0], y = v[1] - u[1], h = Math.hypot(x, y) || 1, f = Math.min(h / 4.6, len * .46) / h; return [x * f, y * f]; }, m = soft(a, c), n = soft(b, e); // short pieces get short handles, so nothing overshoots
    const q0 = b.slice(0, 2), q1 = [b[0] + m[0], b[1] + m[1]], q2 = [c[0] - n[0], c[1] - n[1]], q3 = c.slice(0, 2); d.push(`C${r(q1)} ${r(q2)} ${r(q3)}`);
    if (b[2] === c[2]) { steps[b[2]].push(`M${r(q0)}C${r(q1)} ${r(q2)} ${r(q3)}`); continue; }
    const s = mid(q0, q1), h = mid(q1, q2), u = mid(q2, q3), sh = mid(s, h), hu = mid(h, u), o = mid(sh, hu); steps[b[2]].push(`M${r(q0)}C${r(s)} ${r(sh)} ${r(o)}`); steps[c[2]].push(`M${r(o)}C${r(hu)} ${r(u)} ${r(q3)}`); // the colour changes half way
  } };
  run(all, all.length); ks.forEach((k, i) => { if (i < ks.length - 1) for (const v of via?.[k] || []) if (v[3]) run([[v[0], v[1], i], ...all.filter(q => q[2] > i)], 2); }); // a second start joins at the next code
  return {d:d.join(""), steps:steps.map((s, i) => [s.join(""), wayColour(i, ks.length)])};
};
window.drawWay = (ks, at, via, el, g, all) => { // all: every code of the line, so the colours stay while it grows
  const w = wayLine(ks, at, via); el("path", {d:w.d, class:"route back"}, g); w.steps.forEach(([d], i) => d && el("path", {d, class:"step", style:"stroke:" + wayColour((all || ks).indexOf(ks[i]), (all || ks).length)}, g)); el("path", {d:w.d, class:"route"}, g);
};
window.quizPicker = api => {
  const box = document.createElement("form"), $ = s => box.querySelector(s), esc = t => String(t).replace(/[&<>"]/g, c => ({"&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;"})[c]);
  const svg = d => `<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
  const TYPE = {
    find:["Find it", "You see the question and click the place.", svg('<path d="M12 21s-6.500-6-6.500-11a6.500 6.500 0 0 1 13 0c0 5-6.500 11-6.500 11z"/><circle cx="12" cy="10" r="2.200"/>')],
    name:["Name it", "A place is marked and you pick its name.", svg('<path d="M4 6h16M4 12h10M4 18h7"/><path d="m16 17 2 2 4-4"/>')],
    towns:["Towns", "You see towns and click the road that links them.", svg('<circle cx="5" cy="17" r="2"/><circle cx="12" cy="8" r="2"/><circle cx="19" cy="14" r="2"/><path d="m6.300 15.400 4.400-5.700M13.800 9.400l3.500 3"/>')]};
  const MIX = svg('<path d="M3 7h3.500c4 0 6 10 10 10H21M3 17h3.500c1.600 0 2.900-1.600 4-3.600M13.500 9.600C14.500 8 15.500 7 16.500 7H21M18 4l3 3-3 3M18 14l3 3-3 3"/>'), LINE = svg('<circle cx="4" cy="12" r="1.800"/><circle cx="11" cy="12" r="1.800"/><path d="M14.500 12H21M18 9l3 3-3 3"/>');
  box.id = "pick"; box.hidden = true; box.setAttribute("role", "dialog"); box.setAttribute("aria-label", "Choose a quiz"); document.querySelector("#panel").prepend(box);
  let sets = [], over = null, fresh = false;
  const now = () => sets.find(s => s.id === api.set()) || sets[0], row = id => box.querySelector(`[data-set="${CSS.escape(id)}"]`), show = e => e?.scrollIntoView({block:"nearest"});
  const ICON = {all:svg('<rect x="4" y="4" width="6.500" height="6.500" rx="1.500"/><rect x="13.500" y="4" width="6.500" height="6.500" rx="1.500"/><rect x="4" y="13.500" width="6.500" height="6.500" rx="1.500"/><rect x="13.500" y="13.500" width="6.500" height="6.500" rx="1.500"/>'), due:svg('<circle cx="12" cy="12" r="8"/><path d="M12 7.500V12l3 2"/>'), short:svg('<path d="M13 3 5 14h6l-1 7 8-11h-6z"/>'), top:svg('<path d="M4 20V10h5v10M9 20V5h6v15M15 20v-7h5v7M3 20h18"/>')};
  const choice = (name, id, on, icon, t) => `<label><input type="radio" name="${name}" value="${esc(id)}"${on ? " checked" : ""}>${icon}<span>${esc(t)}</span></label>`;
  const p = {
    on:false, keys:null, line:false, // keys: what the map shows in colour, line: draw the way from one to the next
    open() {
      if (p.on) return; p.on = true; box.hidden = false; document.body.classList.add("picking"); api.opened(); draw(); $("input[name=set]:checked")?.focus({preventScroll:true}); show(row(now().id));
    },
    close(starts) { // starts: a quiz follows, the map does not have to be put back
      if (!p.on) return; p.on = false; p.keys = over = null; p.line = false; box.hidden = true; box.innerHTML = ""; document.body.classList.remove("picking"); if (!starts) api.closed();
    },
    refresh() { if (p.on) { over = null; draw(); } }, // another layer was opened
    hover(k) { if (!p.on) return; const s = k && sets.find(s => s.group && s.has(k)), id = s ? s.id : null; if (id === over) return; look(id); if (s) show(row(id)); }, // pointing at the map works like pointing at the list
    take(k) { const s = k && sets.find(s => s.group && s.has(k)); if (s) { api.setSet(s.id); mark(); show(row(s.id)); } }
  };
  function look(id) { // the map shows this choice, null: the one that is selected
    over = id; for (const e of box.querySelectorAll("[data-set]")) e.classList.toggle("point", e.dataset.set === id);
    p.keys = sets.find(q => q.id === (id || now().id)).keys(); p.line = !!api.order() && api.ordered(); api.show(!id);
  }
  function mark() { // what is selected, in words. The button says what will start
    const s = now(), e = row(s.id)?.querySelector("input"); if (e) e.checked = true;
    const facts = [s.done ? `${s.done === s.n ? "✓ " : ""}${s.done} of ${s.n} right` : "", s.best ? `best time ${s.best}` : ""].filter(Boolean).join(" · ");
    $("#pnow").innerHTML = `<b>${esc(s.label)}</b>${facts ? ` <span class="small soft">${facts}</span>` : ""}${s.pics?.length ? `<div class="ppics">${s.pics.map(u => `<img src="${esc(u)}" alt="">`).join("")}</div>` : ""}<p class="small soft">${esc(s.note || "")}</p>`;
    $("#pgo").innerHTML = `Start <span>${esc(api.count(s.n))}${api.order() && api.ordered() ? " in order" : ""}</span>`; look(null);
  }
  function draw() {
    sets = api.sets(); const types = api.types(), o = api.order(), at = $(".pbody")?.scrollTop || 0;
    box.innerHTML = `<div class="phead"><h2>Choose a quiz</h2><button type="button" class="x" id="pclose" aria-label="Close" title="Close (Esc)">×</button></div><div class="pbody">
      ${types.length > 1 ? `<fieldset class="pseg"><legend>How</legend><div>${types.map(t => choice("type", t, t === api.type(), TYPE[t][2], TYPE[t][0])).join("")}</div><p class="small soft">${TYPE[api.type()][1]}</p></fieldset>` : ""}
      ${o ? `<fieldset class="pseg"><legend>Order</legend><div>${choice("order", "", !api.ordered(), MIX, "Mixed")}${choice("order", "1", api.ordered(), LINE, "In order")}</div><p class="small soft">${api.ordered() ? `${o} Has its own score.` : "Every question can be anywhere, like in the game."}</p></fieldset>` : ""}
      <fieldset class="plist"><legend>What</legend>${sets.map(s => `<label data-set="${esc(s.id)}"><input type="radio" name="set" value="${esc(s.id)}">${s.icon || ICON[s.id] || ""}<span>${esc(s.label)}</span><small${s.done === s.n ? ' class="full"' : ""}>${s.done === s.n ? "✓ " : ""}${s.n}</small>${s.done ? `<i class="pbar" style="--w:${Math.max(3, s.done / s.n * 100).toFixed(0)}%"></i>` : ""}</label>`).join("")}</fieldset></div>
      <div class="pfoot"><div id="pnow"></div><button class="btn main" id="pgo"></button></div>`;
    box.classList.toggle("haspics", sets.some(s => s.pics?.length)); $("#pclose").onclick = () => leave(); mark(); $(".pbody").scrollTop = at;
  }
  const leave = () => { p.close(); document.querySelector("#go").focus({preventScroll:true}); };
  box.addEventListener("change", e => {
    const {name, value} = e.target; if (name === "set") { fresh = true; api.setSet(value); return mark(); }
    if (name === "type") api.setType(value); else api.setOrdered(!!value); draw(); $(`input[name=${name}]:checked`)?.focus({preventScroll:true});
  });
  box.addEventListener("submit", e => { e.preventDefault(); if (p.on) { p.close(true); api.start(); } });
  const at = e => e.target.closest?.("[data-set]")?.dataset.set || null;
  box.addEventListener("pointerover", e => { if (e.pointerType !== "touch" && p.on && at(e) !== over) look(at(e)); });
  box.addEventListener("pointerleave", () => { if (p.on && over) look(null); });
  box.addEventListener("pointerdown", () => { fresh = false; }); box.addEventListener("dblclick", e => { if (at(e) && !fresh) box.requestSubmit(); }); // twice on the same row, not on two rows in a hurry
  addEventListener("keydown", e => { if (p.on && e.key === "Escape") { e.preventDefault(); e.stopImmediatePropagation(); leave(); } }, true);
  return p;
};

/* ---- lesson: an area with lines is asked in two parts, first in order, then mixed. Each has its own result and can be repeated on its own ---- */
{
  const PARTS = ["In order", "Mixed"], listOf = a => a.length < 2 ? a.join("") : a.length > 6 ? a.slice(0, 5).join(", ") + ` and ${a.length - 5} more` : a.slice(0, -1).join(", ") + " and " + a.at(-1);
  window.partTag = n => `<p class="part p${n}"><b>Part ${n} of 2</b>${PARTS[n - 1]}</p>`;
  window.partList = (best, n) => !best.some(Boolean) ? "" : `<div class="twice thide">${PARTS.map((t, i) => { const r = best[i]; return `<button data-part="${i + 1}"><i>${i + 1}</i><span>${t}</span><small${r === n ? ' class="all"' : ""}>${!r ? "Start" : r === n ? `✓ ${r} of ${n}` : `${r} of ${n}`}</small></button>`; }).join("")}</div>`; // the scores, the same as in the list of quizzes. A click repeats that part
  window.partResult = (el, o) => { // o: part, n, miss (names), other (right in the other part so far), next (text), start(part), go(), note
    const ok = !o.miss.length, both = o.other === o.n, again = () => o.start(o.part), text = ok ? (both ? "Both parts without a mistake. You know this area now." : o.part === 2 ? "Well done, you know this area now." : o.other ? `Well done! Mixed is at ${o.other} of ${o.n} so far. Get the rest too?` : "Well done! Time for a harder challenge: mixed, without the lines.") : `${listOf(o.miss)} ${o.miss.length === 1 ? "was" : "were"} tricky.`;
    const two = o.part === 1 && !both ? (ok ? [["Mixed quiz", () => o.start(2)], ["In order again", again]] : [["Try again", again], ["Go on to mixed", () => o.start(2)]]) : ok ? [[o.next, o.go], ["Again", again]] : [["Try again", again], [o.next, o.go]];
    el.innerHTML = `${partTag(o.part)}<div class="res${ok ? " good" : ""}"><strong>${ok ? "No mistakes!" : `${o.n - o.miss.length} of ${o.n} right`}</strong><p></p></div><div class="resb"><button class="btn main" id="r1"></button><button class="btn" id="r2"></button></div>${o.note || ""}`;
    el.querySelector(".res p").textContent = text; two.forEach(([t, f], i) => { const e = el.querySelector("#r" + (i + 1)); e.textContent = t; e.onclick = f; }); el.closest("#teach").classList.add("resulting"); el.parentNode.scrollTop = 0; el.querySelector("#r1").focus({preventScroll:true});
  };
}
