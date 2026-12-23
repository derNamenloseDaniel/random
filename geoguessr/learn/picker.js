/* Choosing a quiz: how, in which order and what. Opens in the side panel, next to the map (phones: below it), so the map can show
   what a choice contains before it starts. Used by quiz.js and map-quiz.js, which hand over what they can do (see their calls of quizPicker). */
/* a soft line through points [[x, y], ...]: the way from code to code */
window.curveOf = p => p.map(([x, y], i) => { if (!i) return `M${x} ${y}`; const a = p[i - 2] || p[i - 1], b = p[i - 1], c = p[i], d = p[i + 1] || c, r = q => q.toFixed(1); return `C${r(b[0] + (c[0] - a[0]) / 6)} ${r(b[1] + (c[1] - a[1]) / 6)} ${r(c[0] - (d[0] - b[0]) / 6)} ${r(c[1] - (d[1] - b[1]) / 6)} ${c[0]} ${c[1]}`; }).join("");
/* the points for it. An area in several parts: the one on the way. at(key) = its label points [x, y, r], largest first */
window.wayLine = (ks, at) => curveOf(ks.map((k, i) => { const l = at(k), near = [ks[i - 1], ks[i + 1]].filter(Boolean).map(q => at(q)[0]), far = p => near.reduce((s, q) => s + Math.hypot(p[0] - q[0], p[1] - q[1]), 0); return l.filter(p => p[2] > l[0][2] * .5).sort((a, b) => far(a) - far(b))[0] || l[0]; }));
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
    const facts = [s.done ? `${s.done} of ${s.n} learned` : "", s.best ? `best time ${s.best}` : ""].filter(Boolean).join(" · ");
    $("#pnow").innerHTML = `<b>${esc(s.label)}</b>${facts ? ` <span class="small soft">${facts}</span>` : ""}${s.pics?.length ? `<div class="ppics">${s.pics.map(u => `<img src="${esc(u)}" alt="">`).join("")}</div>` : ""}<p class="small soft">${esc(s.note || "")}</p>`;
    $("#pgo").innerHTML = `Start <span>${esc(api.count(s.n))}${api.order() && api.ordered() ? " in order" : ""}</span>`; look(null);
  }
  function draw() {
    sets = api.sets(); const types = api.types(), o = api.order(), at = $(".pbody")?.scrollTop || 0;
    box.innerHTML = `<div class="phead"><h2>Choose a quiz</h2><button type="button" class="x" id="pclose" aria-label="Close" title="Close (Esc)">×</button></div><div class="pbody">
      ${types.length > 1 ? `<fieldset class="pseg"><legend>How</legend><div>${types.map(t => choice("type", t, t === api.type(), TYPE[t][2], TYPE[t][0])).join("")}</div><p class="small soft">${TYPE[api.type()][1]}</p></fieldset>` : ""}
      ${o ? `<fieldset class="pseg"><legend>Order</legend><div>${choice("order", "", !api.ordered(), MIX, "Mixed")}${choice("order", "1", api.ordered(), LINE, "In order")}</div><p class="small soft">${api.ordered() ? `${o} Only mixed counts as learned.` : "Every question can be anywhere, like in the game."}</p></fieldset>` : ""}
      <fieldset class="plist"><legend>What</legend>${sets.map(s => `<label data-set="${esc(s.id)}"><input type="radio" name="set" value="${esc(s.id)}">${s.icon || ICON[s.id] || ""}<span>${esc(s.label)}</span><small>${s.n}</small><i style="width:${Math.round((s.done || 0) / s.n * 100)}%"></i></label>`).join("")}</fieldset></div>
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
