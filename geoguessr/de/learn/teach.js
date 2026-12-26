/* made by learn/tools/translate.js from learn/teach.js and learn/tools/de/, do not edit */
/* "Teach me" for the pages with quiz.js: a guided lesson from coarse to fine, with a short exercise after every step.
   The slides are in LEARN.lesson of the page, see TEACH.md. Uses the map of quiz.js, which asks `lesson` what to draw while a lesson is open. */
if (C.lesson) (() => {
  const S = C.lesson, box = document.createElement("div"), back = document.createElement("div"), header = $("header"), side = $("#panel"), stage = $("#stage");
  back.id = "tback"; box.id = "teach"; box.hidden = back.hidden = true; box.setAttribute("role", "dialog"); box.setAttribute("aria-labelledby", "tt"); document.body.append(back, box);
  ($("header .seg") || $("#go")).insertAdjacentHTML("beforebegin", '<button id="learn" title="Eine kurze geführte Lektion"><svg viewBox="0 0 28 24" aria-hidden="true"><path d="M14 2 1 8.500 14 15l13-6.500z" fill="#fff"/><path d="M6 12.500v5.300c0 1.900 3.600 3.700 8 3.700s8-1.800 8-3.700v-5.300l-8 4z" fill="#fff" opacity=".85"/><path d="M25.500 9.500v7" stroke="#fff" stroke-width="2" stroke-linecap="round"/><circle cx="25.500" cy="18" r="1.800" fill="#fff"/></svg>Lernen</button>');
  const mid = s => !!(s.intro || s.end), ROUND = 12, HUES = [208, 32, 128, 285, 350, 58, 178];
  let i = 0, zone = null, area = null, now = null, before = null, timer = 0, rest = null; // rest: the area of the last click, the mouse is still on it, zone, area: the chosen group and region, now: what the slide shows

  /* ---- what a slide is about ---- */
  const asked = () => Object.keys(I).filter(k => !I[k].skip && (L.clues || !I[k].on)), inG = g => asked().filter(k => [].concat(g).includes(I[k].g)), regionsOf = g => Object.entries(C.regions || {}).filter(([, r]) => r.g === g);
  function middle(ks) { // where the name of a part is written: the item closest to its middle
    let x = 0, y = 0, w = 0; for (const k of ks) { const [a, b, r] = I[k].l[0], q = (r || 1) ** 2; x += a * q; y += b * q; w += q; } x /= w; y /= w; return ks.map(k => I[k].l[0]).sort((a, b) => Math.hypot(a[0] - x, a[1] - y) - Math.hypot(b[0] - x, b[1] - y))[0].slice(0, 2);
  }
  const part = (id, n, t, keys, hue) => ({id, n, t, keys, hue, at:middle(keys)}), groups = (rows = {}) => Object.keys(L.groups).map(g => [g, inG(g)]).filter(([, ks]) => ks.length).map(([g, ks]) => part(g, L.groups[g].n, rows[g] || "", ks));
  const nameOf = s => { const q = String(s.en || s.t || s.g || (s.intro ? "intro" : "end")), first = S.find(x => String(x.en || x.t || x.g) === q); return first && first !== s ? q + "#" + (s.layer || "") : q; }; // what is saved for a step, the same in every language. Two layers can have the same group: each on its own
  function read(s) { // keys: what stays strong on the map, parts: pieces that light up together, ask: what the exercise wants
    const o = {s, keys:asked(), parts:null, words:null, items:null, ask:s.ask, chips:"", hook:""};
    if (s.words) { o.words = s.words.map(([w, re, t]) => ({w, t, keys:asked().filter(k => re.test(I[k].n))})); o.keys = [...new Set(o.words.flatMap(w => w.keys))]; o.parts = groups(); o.ask ||= "part"; }
    else if (s.parts) { o.parts = s.parts === true ? groups(s.rows) : Object.entries(s.parts).map(([id, p]) => part(id, p.n, p.t || "", p.k ? p.k.split(" ").filter(k => I[k] && !I[k].skip) : p.more ? asked().filter(k => I[k].more?.some(r => p.more.test(r[1]))) : inG(p.g), p.h)); o.keys = o.parts.flatMap(p => p.keys); o.ask ??= "name"; }
    else if (s.pick) {
      const list = s.pick === true ? Object.keys(L.groups).filter(g => inG(g).length > 1) : s.pick; if (!list.includes(zone)) { zone = list[0]; area = null; } const rs = regionsOf(zone), chip = (id, n, on, at) => `<button data-${at}="${esc(id)}" aria-pressed="${on}" class="${did(at === "zone" && !s.split && regionsOf(id).length ? null : at === "zone" ? id : zone + "/" + id) ? "did" : ""}">${esc(n)}</button>`;
      o.chips = `<div class="tchips thide">${list.map(g => chip(g, L.groups[g].n, g === zone, "zone")).join("")}</div>`; o.hook = s.about?.[zone] || L.groups[zone].k || "";
      if (s.split) { o.parts = rs.map(([id, r], n) => part(id, r.n, r.t, asked().filter(k => C.regionOf(k) === id), HUES[n])); o.keys = o.parts.flatMap(p => p.keys); o.ask ||= "part"; o.hook = ""; }
      else { if (rs.length) { if (!rs.some(r => r[0] === area)) area = rs[0][0]; o.chips += `<div class="tchips thide">${rs.map(([id, r]) => chip(id, r.n, id === area, "area")).join("")}</div>`; o.keys = asked().filter(k => C.regionOf(k) === area); o.hook = C.regions[area].t.replace(/\.?$/, "."); } else o.keys = inG(zone); o.items = o.keys; }
    }
    else if (s.g) { o.items = o.keys = inG(s.g); o.ways = L.groups[s.g]?.ways || null; } else if (s.keys) o.items = o.keys = s.keys.filter(k => I[k]);
    o.ask ??= "item"; o.pool = o.ask === "name" ? o.parts.map(p => p.id) : (s.pool || o.keys).filter(k => I[k]); o.id = [nameOf(s), s.pick ? zone : "", s.pick && !s.split && area || ""].join("|"); return o;
  }
  const saved = () => store.get("lesson", {}), didId = q => [nameOf(S[i]), ...(q.includes("/") ? q.split("/") : [q, ""])].join("|"), did = q => q && !!saved().did?.[didId(q)];
  const layerOf = s => C.layers.find(l => l.id === (s.layer || C.layers[0].id)), allRight = s => { const l = layerOf(s).id, g = [].concat(s.g), ks = Object.entries(D.layers[l].items).filter(([, v]) => g.includes(v.g) && !v.skip); return ks.length > 0 && ks.every(([k]) => RIGHT.mixed[l + "/" + k]); }, idOf = s => [nameOf(s), "", ""].join("|"), info = s => mid(s) || s.ask === "none"; // info: nothing to try, reading is enough
  const picks = s => { const l = layerOf(s), is = Object.values(D.layers[l.id].items).filter(v => !v.skip); return (s.pick === true ? Object.keys(l.groups).filter(g => is.filter(v => [].concat(v.g).includes(g)).length > 1) : s.pick).flatMap(g => { const rs = s.split ? [] : regionsOf(g); return rs.length ? rs.map(([id, r]) => [nameOf(s) + "|" + g + "|" + id, r.n]) : [[nameOf(s) + "|" + g + "|", l.groups[g].n]]; }); }; // [id, name] of everything that can be chosen on this slide
  const seen = s => { const q = saved().seen; return q ? !!q[idOf(s)] : S.indexOf(s) < (+store.get("step", 0) || 0); }, see = s => { if (seen(s) && saved().seen) return; const o = saved(); o.seen ||= Object.fromEntries(S.filter(seen).map(s => [idOf(s), 1])); o.seen[idOf(s)] = 1; store.set("lesson", o); };
  const doneOf = s => info(s) ? seen(s) : s.pick ? picks(s).every(([id]) => saved().did?.[id]) : !!saved().did?.[idOf(s)] || !!s.g && allRight(s); // also when it was done in the quiz
  /* the last try of every step: did = no mistake, miss = what was missed, for each part on its own (1 in order, 2 mixed, 0 without parts) */
  const missOf = id => { const q = !saved().did?.[id] && saved().miss?.[id]; return q ? q[2] || q[0] || q[1] || null : null; }, badOf = s => (s.pick ? picks(s) : [[idOf(s), ""]]).filter(([id]) => missOf(id));
  const stateOf = s => doneOf(s) ? "ok" : info(s) ? "" : badOf(s).length ? "bad" : seen(s) ? "todo" : "", fine = () => S[i].pick ? !!saved().did?.[now.id] : doneOf(S[i]), dots = () => stepDots(S.map(stateOf), i, S.map(x => esc(titleOf(x))));
  function result(part, names, all = true) { // all: nothing of a big set is left
    const o = saved(), id = now.id, q = {...o.miss?.[id]}; if (names.length) q[part] = names; else if (part === 1) delete q[1]; else for (const k in q) delete q[k];
    (o.miss ||= {})[id] = q; if (!Object.keys(q).length) delete o.miss[id]; o.did ||= {}; if (part !== 1) { if (names.length) delete o.did[id]; else if (all) o.did[id] = 1; } store.set("lesson", o);
  }
  const STEPS = S.map((s, n) => mid(s) ? -1 : n).filter(n => n >= 0), doneN = () => STEPS.filter(n => doneOf(S[n])).length, svgList = '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m3 6 1.500 1.500L7 5M3 12.500 4.500 14 7 11.500M3 19l1.500 1.500L7 18M11 6.500h10M11 13h10M11 19.500h10"/></svg>';
  const sizeOf = s => { const l = layerOf(s), is = D.layers[l.id].items, n = s.keys ? s.keys.length : s.g ? Object.values(is).filter(v => [].concat(s.g).includes(v.g) && !v.skip).length : 0; return n ? `${n} ${l.unit[n > 1 ? 1 : 0]}` : ""; };
  const partOf = k => now.parts?.find(p => p.keys.includes(k)), titleOf = s => s.t || (s.intro ? C.introTitle : s.g ? (g => { const l = layerOf(s), is = D.layers[l.id].items, k = Object.keys(is).filter(k => is[k].g === g).map(k => codeOf(k, is)); return (l.ask === "number" ? (k.some(c => c.startsWith(g)) ? g + "x: " : (p => /[1-9]/.test(p) ? p + "x: " : "")(k.find(c => c.length === k.at(-1).length).slice(0, -1))) : "") + l.groups[g].n; })([].concat(s.g)[0]) : "");

  /* ---- the map ---- */
  const none = new Set();
  function look() { // after every change of what is shown
    const t = lesson.test, vs = t && vsOf(t.key), on = vs ? new Set(vs) : placesOf(t && (now.words || L.clues) ? asked() : now.keys), hot = lesson.hot, real = !t && onRoad(); lesson.on = on; // real: the plain real map, an area comes when it is pointed at
    lesson.labels = t ? placesOf([...(vs || []), ...t.show, ...(t.walk || [])]) : real || now.parts || now.s.plain ? none : on; lesson.names = t ? t.names : !real && now.parts && now.s.names !== false ? now.parts : [];
    lesson.ring = t && t.reveal && (t.kind === "item" || t.right.length < 3) ? t.right : []; lesson.marks = !t ? [] : [...(t.good ? [[t.good, "good"]] : []), ...(t.reveal && t.kind !== "item" ? t.right.map(k => [k, "target"]) : []), ...(t.bad ? [[t.bad, "bad"]] : []), ...(t.reveal && t.kind === "item" ? t.right.map(k => [k, "target"]) : [])];
    lesson.cls = k => t ? t.reveal && t.right.includes(k) ? " target" : t.bad === k ? " bad" : t.good === k || t.flash?.has(k) ? " good" : t.got.has(k) ? " done" : t.once.has(k) ? " once" : on.has(k) ? "" : " dim" : real ? hot?.has(k) ? " target" : "" : !on.has(k) || hot && !hot.has(k) ? " off" : "";
    lesson.tint = k => { if (t || !on.has(k)) return ""; const p = now.parts && partOf(k); return p?.hue === undefined ? tint(k) : `hsl(${p.hue} 60% ${(dark.matches ? 56 : 62) + (I[k].c || 0) * 5}%)`; };
    lesson.route = !now.ways || real ? [] : !t ? waysOf(now.s.g).filter(w => !hot || w.some(k => hot.has(k))) : t.walk ? waysOf(now.s.g).map(w => w.filter(k => t.walk.includes(k))) : []; // while practicing it grows with every right answer
    restyle(); lens.key = ""; frame();
  }
  function over(k, map) { // an item, or a whole part, is pointed at on the map or in the list
    if (lesson.test) return; if (map && k !== rest) rest = null; const had = lesson.hot, p = k && now.parts && !now.words ? partOf(k) : null, on = k && lesson.on.has(k) ? k : null, id = on ? p ? "p:" + p.id : "i:" + k : I[k]?.on ? "i:" + k : null; if (id === lesson.at) return; lesson.at = id;
    if (L.clues) { lesson.hot = !k ? null : I[k].on ? new Set(I[k].on) : on ? new Set([on]) : null; shown = null; let first = null; for (const e of box.querySelectorAll("[data-row]")) { const q = e.dataset.row.slice(2), v = !!k && (q === k || !!on && !!I[q]?.on?.includes(k)); e.classList.toggle("on", v); if (v) first ||= e; } if (map && !rest) first?.scrollIntoView({block:"nearest"}); return look(); } // a clue lights up its areas, an area all its clues
    lesson.hot = p && on ? new Set(p.keys) : null; shown = on && !p ? on : null; for (const e of box.querySelectorAll("[data-row]")) { const v = e.dataset.row === id; e.classList.toggle("on", v); if (v && map && !rest) e.scrollIntoView({block:"nearest"}); } if (now.parts || had) look(); else frame();
  }
  function overRow(id) { // "i:key", "p:part" or "w:word"
    if (lesson.test) return; const [t, q] = id ? [id[0], id.slice(2)] : []; if (t === "i") return over(q); if (t === "p") return over(now.parts.find(p => p.id === q).keys[0]);
    lesson.at = id; shown = null; box.querySelectorAll("[data-row]").forEach(e => e.classList.toggle("on", e.dataset.row === id)); lesson.hot = t === "w" ? new Set(now.words[q].keys) : t === "y" ? new Set(waysOf(now.s.g)[q]) : null; look();
  }

  /* ---- slides ---- */
  const areaText = k => I[k].on.length > 5 ? `${I[k].on.length} ${AREA()[1]}.` : `${andList(I[k].on.map(q => I[q].n))}.`; // where a clue is found
  const badge = k => isShield() ? shieldIcon(L.shield, codeOf(k), 34) : L.show === "image" || L.clues ? `<img src="${esc(pic(k))}" alt="">` : codeOf(k) ? `<b style="background:${paper(k)};${inkOn(k) && "color:" + inkOn(k)}">${esc(codeOf(k))}</b>` : `<b class="dotc" style="background:${paper(k)}"></b>`;
  const about = k => now.s.rows?.[k] || hintOf(k) || I[k].on && areaText(k) || (I[k].from ? `${I[k].from} bis ${I[k].to}.` : I[k].city && I[k].city[0] !== I[k].n && L.ask !== "number" ? `${cityWord()}: ${I[k].city[0]}.` : "");
  const aboutHTML = k => { const w = full(k), t = about(k); if (I[k].on) return `${areaList(I[k].on, 5)}.${hintOf(k) ? ` ${refs.text(hintOf(k), w)}` : ""}`; return now.s.rows?.[k] || hintOf(k) ? refs.text(t, now.s.rows?.[k] ? undefined : w) : I[k].from ? `${refs.text(I[k].from, w + "/From")} bis ${refs.text(I[k].to, w + "/To")}.` : t && `${cityWord()}: ${refs.town(I[k].city)}.`; }; // its places can be pointed at
  function rows() {
    if (now.words) return `<div class="trows thide">${now.words.map((w, n) => `<button class="trow" data-row="w:${n}"><b class="word">${esc(w.w)}</b><span>${refs.text(w.t)}</span></button>`).join("")}</div>`;
    if (now.parts) return `<div class="trows thide">${now.parts.length > 9 ? "" : now.parts.map(p => `<button class="trow" data-row="p:${esc(p.id)}"><b class="dotc" style="background:${p.hue === undefined ? paper(p.keys[0]) : `hsl(${p.hue} 60% 62%)`}"></b><span><strong>${esc(p.n)}</strong>${p.t ? `<br>${refs.text(p.t)}` : ""}</span></button>`).join("")}</div>`;
    if (now.ways) return `<div class="trows thide">${patBtn()}${now.ways.map((w, n) => `<div class="trow way" tabindex="0" data-row="y:${n}">${wayNums(w[0].split(" ").filter(k => I[k]), paper, (k, a) => `<button class="wn" data-row="i:${k}" ${a}>${esc(codeOf(k))}</button>`)}<span class="wt">${refs.text(w[1])}</span></div>`).join("")}</div>`;
    if (!now.items) return ""; const tight = !L.clues && now.items.length > 14 || now.s.pick && !now.items.some(hintOf); return `<div class="trows thide${tight ? " tight" : ""}">${now.items.map(k => `<button class="trow" data-row="i:${esc(k)}">${badge(k)}<span>${tight ? nameHTML(k) : `<strong>${nameHTML(k)}</strong>${about(k) ? `<br>${aboutHTML(k)}` : ""}`}</span></button>`).join("")}</div>`;
  }
  let said = null; // the result of the part that was just finished
  const partNow = () => { const ks = now.pool.map(full); return said ? partNext(said) || 1 : rightOf(ks, true) === ks.length && rightOf(ks) < ks.length ? 2 : 1; }; // what "Try it" starts
  function body(s) {
    if (s.intro) { const d = document.createElement("div"); d.innerHTML = refs.link(C.intro, "/"); const p = d.querySelector(".photo"); if (!p) return d.innerHTML; const a = d.firstElementChild; p.remove(); a.remove(); return `<div class="tcols"><div>${a.outerHTML}${p.outerHTML}</div><div>${d.innerHTML}</div></div>`; }
    if (s.end) return `<div class="tend"><p>${refs.link(s.html || "Jetzt festigen. Ein paar kurze Runden bringen mehr als eine lange.")}</p><ol>${(s.steps || [`Spiel das Quiz, bis dir eine perfekte Runde gelingt.`, "Komm morgen wieder. Das Quiz bietet dann an, was zu wiederholen ist.", "Nutz es im Spiel."]).map(x => `<li>${refs.link(x)}</li>`).join("")}</ol><div class="row">${C.layers.slice(s.from || 0).map((l, n) => `<button class="btn ${n ? "" : "main"}" data-quiz="${l.id}">${C.layers.length > 1 ? `Quiz: ${esc(l.label)}` : "Quiz starten"}</button>`).join("")}</div><div class="tplay">${playBtn}</div></div>`;
    const html = s.html ?? (s.g ? L.groups[[].concat(s.g)[0]].k : ""), left = leftOf(); return `${html ? `<p class="thide">${refs.link(html)}</p>` : ""}${now.chips}${now.hook ? `<p class="hook thide">${refs.text(now.hook)}</p>` : ""}${rows()}${now.ways ? partList([true, false].map(r => rightOf(now.pool.map(full), r)), now.pool.length, said && (said.miss.length || !partNext(said)) ? partNext(said) : undefined) : ""}<div id="ask" aria-live="polite">${said ? partSay(said) : left.length < now.pool.length ? `<p class="tdone">${countOf()} bisher gefunden.</p>` : ""}</div>`;
  }
  /* a big set (more than 30) is asked in short rounds, what has been found is remembered */
  const foundOf = () => !big() ? [] : (saved().found?.[now.id] || []).filter(k => now.pool.includes(k)), leftOf = () => { const f = foundOf(), l = now.pool.filter(k => !f.includes(k)); return l.length ? l : now.pool; }, countOf = () => `${foundOf().length} von ${now.pool.length}`, big = () => now.pool.length > 30; // up to 30 are asked in one go
  const keep = (what, v) => { const o = saved(); (o[what] ||= {})[now.id] = v; store.set("lesson", o); }, last = () => i === S.length - 1;
  function slide(to) {
    if (to !== i) { lesson.real = false; if (box.querySelector("#tt") && info(S[i])) see(S[i]); } if (!info(S[to]) || to === S.length - 1) see(S[to]); clearTimeout(timer); hideLines(false); lesson.test = null; lesson.hot = lesson.at = null; shown = null; document.body.classList.remove("quiz"); box.classList.remove("asking"); i = to; const s = S[i]; document.body.classList.toggle("docked", !mid(s)); room = {}; // first, the map has another height then
    if (!mid(s)) { const l = s.layer || C.layers[0].id; if (l !== mode) { now = null; lesson.route = []; lesson.on = none; lesson.labels = none; lesson.names = []; lesson.cls = lesson.tint = () => ""; /* the slide before belongs to the other layer */ setLayer(l); } now = read(s); lesson.fit = now.keys.length < asked().length ? now.keys : null; settled = true; look(); fit(lesson.box()); }
    const can = !mid(s) && now.ask !== "none";
    box.innerHTML = `<div class="ttop"><button class="tlist" id="tl" aria-expanded="false" title="Alle Kapitel">${svgList}<span>${doneN()} von ${STEPS.length}</span></button><div class="tdots">${dots()}</div><button class="x" id="tx" aria-label="Lektion schließen" title="Schließen (Esc)">×</button></div>
      <div class="tbody"><h2 id="tt" tabindex="-1">${esc(titleOf(s))}</h2>${!said && can && stateOf(s) === "bad" ? whyBad(missOf(now.id)?.map(esc), badOf(s).map(b => esc(b[1]))) : ""}${body(s)}</div>
      <div class="tfoot"><button class="btn" id="tb"${i ? "" : " disabled"}>Zurück</button>${can ? `<button class="btn try${fine() ? " fine" : ""}" id="ty">${big() && foundOf().length ? "Nächste Runde" : "Probier es"}</button>` : ""}${last() ? "" : `<button class="btn ${can ? "" : "main"}" id="tn">Weiter</button>`}</div>`;
    $("#tx").onclick = close; $("#tl").onclick = chapters; $("#tb").onclick = prev; if ($("#tn")) $("#tn").onclick = next; const part = !mid(s) && now.ways ? partNow() : 1; if ($("#ty")) $("#ty").onclick = () => practise(part); for (const e of box.querySelectorAll("[data-part]")) e.onclick = () => practise(+e.dataset.part);
    bindDots();
    for (const e of box.querySelectorAll("[data-zone]")) e.onclick = () => { const off = e.dataset.zone === zone && document.body.classList.contains("nolines"); zone = e.dataset.zone; area = null; again("zone", zone); if (off) hideLines(true); /* still the same one */ }; for (const e of box.querySelectorAll("[data-area]")) e.onclick = () => { area = e.dataset.area; again("area", area); };
    for (const e of box.querySelectorAll("[data-quiz]")) e.onclick = () => { close(); setLayer(e.dataset.quiz); fillSets("all"); begin(); };
    for (const e of box.querySelectorAll("[data-row]")) { e.onpointerenter = e.onfocus = () => overRow(e.dataset.row); e.onpointerleave = e.onblur = v => overRow(v.relatedTarget?.closest?.("[data-row]")?.dataset.row || null); e.onclick = v => { v.stopPropagation(); overRow(e.dataset.row); }; /* from a number back to its line */ }
    if (last()) store.set("taught", 1); store.set("step", i); place(); $("#tt").focus({preventScroll:true});
  }
  function bindDots() { for (const e of box.querySelectorAll("[data-go]")) e.onclick = () => slide(+e.dataset.go); }
  /* all chapters with a tick for what is done: one click goes there, so nobody has to do everything at once */
  function chapters() {
    const b = $("#tl"), open = b.getAttribute("aria-expanded") === "true"; if (open) return slide(i); clearTimeout(timer); lesson.test = null; document.body.classList.remove("quiz"); box.classList.remove("asking"); if (now && !mid(S[i])) look(); b.setAttribute("aria-expanded", true); const next = STEPS.find(n => !doneOf(S[n]));
    $(".tbody").innerHTML = `<h2 id="tt" tabindex="-1">Kapitel</h2><p>Jedes Kapitel hilft dir in der nächsten Runde. Dein Fortschritt bleibt gespeichert, auch wenn du mal Pause machst.</p><div class="tchap">${STEPS.map(n => `<button data-to="${n}" class="${doneOf(S[n]) ? "did" : stateOf(S[n]) + (n === next ? " next" : "")}"><i>${doneOf(S[n]) ? "✓" : stateOf(S[n]) === "bad" ? "!" : ""}</i><span>${esc(titleOf(S[n]))}</span><small>${sizeOf(S[n])}</small></button>`).join("")}</div>`; $(".tfoot").innerHTML = `<button class="btn" id="tb">Zurück</button>`; $("#tb").onclick = () => slide(i);
    for (const e of box.querySelectorAll("[data-to]")) e.onclick = () => slide(+e.dataset.to); place(); (box.querySelector(".tchap .next") || $("#tt")).focus({preventScroll:true});
  }
  const again = (at, id) => { slide(i); box.querySelector(`[data-${at}="${id}"]`)?.focus({preventScroll:true}); }, next = () => last() || slide(i + 1), quit = () => { slide(i); $("#ty")?.focus({preventScroll:true}); }, /* ends the exercise, the slide stays */ prev = () => lesson.test ? quit() : i && slide(i - 1);
  /* the button says where the lesson goes on: at the first slide of the last chapter. After the last slide it starts again */
  function chapter() { let n = Math.min(+store.get("step", 0) || 0, S.length - 1); if (n === S.length - 1) return [0, ""]; if (n && doneOf(S[n]) && n < S.length - 2) n++; while (n > 0 && !S[n].ch) n--; return [n, S[n].ch || ""]; }
  addEventListener("level", e => { // another layer was chosen: the lesson goes on with its first open chapter, once it was opened
    const n = store.get("step", null), of = s => mid(s) ? null : layerOf(s).id, ks = S.map((s, n) => n).filter(n => of(S[n]) === e.detail && S[n].ch); if (n === null || !ks.length || S[n] && of(S[n]) === e.detail) return; store.set("step", ks.find(n => !doneOf(S[n])) ?? ks[0]); button();
  });
  function button() { const t = chapter()[1], e = $("#learn"); e.classList.toggle("new", !store.get("taught", 0)); e.querySelector("small")?.remove(); if (t) e.insertAdjacentHTML("beforeend", `<small>(${esc(t)})</small>`); }

  /* ---- exercise: a missed one comes back ---- */
  const word = () => now.s.word || (now.s.split ? "region" : "group"), TASKS = {name:() => L.areas ? `Klick auf ${_de.den((L.areas[0]))} mit ${_de.diesem((L.unit[0]))}.` : `Klick ${_de.diesen((L.unit[0]))} auf der Karte an.`, image:() => L.clues ? vsOf(lesson.test.key) ? `${I[vsOf(lesson.test.key)[0]].n} oder ${I[vsOf(lesson.test.key)[1]].n}? Klick auf das Land.` : I[lesson.test.key].two ? `Wo gibt es beides? Klick auf ${_de.den((AREA()[0]))}.` : `Wo gibt es das? Klick auf ${_de.ein(AREA()[0], "a")}${lesson.test.right.length > 1 ? ", wo es das gibt" : ""}.` : `Klick auf ${_de.den((L.unit[0]))} mit ${_de.diesem((THING()))}.`, shield:() => `Klick ${_de.diesen((L.unit[0]))} auf der Karte an.`, number:() => "Klick auf das Gebiet, aus dem diese Nummer kommt."};
  function practise(stage = 1) { // stage: areas with lines have two parts, 1 = in order, 2 = mixed
    clearTimeout(timer); hideLines(false); const mix = mixUp(leftOf(), now.ways ? waysOf(now.s.g).flat() : leftOf(), `${i} ${zone} ${area}`).slice(0, big() ? ROUND : 99), row = now.ways && stage === 1 ? waysOf(now.s.g).flat() : [], ks = row.length ? row : mix; if (!now.ways) stage = 0; lesson.real = false; shown = null; lesson.hot = lesson.at = null;
    lesson.test = {kind:now.ask, queue:[...ks], n:ks.length, stage, walk:row.length ? [] : null, done:0, missed:new Set(), key:null, right:[], got:new Set(), once:new Set(), reveal:false, bad:null, good:null, show:[], names:[], at:0}; document.body.classList.add("quiz"); box.classList.add("asking"); $("#ty").hidden = true; $(".tbody").scrollTop = 0; ask1();
  }
  function ask1(ok) {
    const t = lesson.test; t.reveal = false; t.bad = null; t.show = []; t.names = []; if (!t.queue.length) return done(); const twin = t.key && t.kind === "item" ? sameOf(t.key) : [], n = Math.max(0, t.queue.findIndex(k => !twin.includes(k))); t.key = t.queue.splice(n, 1)[0];
    t.part = t.kind === "name" ? now.parts.find(p => p.id === t.key) : t.kind === "part" ? partOf(t.key) : null; t.right = t.part ? t.part.keys : sameOf(t.key);
    $("#ask").innerHTML = `${t.stage ? partTag(t.stage) : ""}<div id="num" class="${t.kind === "name" ? "name" : L.ask + photoBox()}">${t.kind === "name" ? `<span>${esc(t.part.n)}</span>` : question(t.key)}</div><p class="tmsg">${ok ? `<span class="yes">✓ ${ok}</span>` : t.stage ? `${t.stage === 1 ? "Die Nummern kommen der Reihe nach." : "Jetzt gemischt und ohne Linien."} Klick auf das Gebiet, aus dem diese Nummer kommt.` : now.s.task || (t.kind === "name" ? `Klick ${_de.diesen((word()))} auf der Karte an.` : t.kind === "part" ? `Wo liegt das? Klick auf ${_de.den((word()))}.` : TASKS[L.ask]())}</p><div class="bar"><i style="width:${t.done / t.n * 100}%"></i></div>`; if (ok) plusOne(box.querySelector("#ask .bar"), "end"); look();
  }
  function tap(k) {
    const t = lesson.test; clearTimeout(timer); t.good = t.flash = null;
    if (t.right.includes(k)) {
      if (t.walk && !t.walk.includes(k)) t.walk.push(k); if (!t.reveal) { if (t.kind === "item") record(full(t.key), true, t.stage === 1, t.missed.has(t.key)); t.done++; if (big() && !t.missed.has(t.key)) keep("found", [...new Set([...foundOf(), t.key])]); } else if (t.stage === 1) t.done++; /* it can be repeated as a whole */ else if (!t.queue.includes(t.key)) t.queue.splice(Math.min(2, t.queue.length), 0, t.key);
      { const p = t.part, q = t.queue; if (!p) for (const g of L.clues ? [] : [k, t.key]) { if (!q.includes(g)) { t.got.add(g); t.once.delete(g); } else if (!t.reveal) t.once.add(g); } else if (!q.includes(p.id) && !(t.kind === "part" && q.some(g => p.keys.includes(g)))) p.keys.forEach(g => t.got.add(g)); } // stays green, like in the quiz, once it does not come again
      t.at = performance.now(); const p = t.part, c = !p && I[t.key]; ask1(c.on ? `<b>${esc(c.n)}</b>: ${areaList(c.on)}` : t.kind === "name" ? `<b>${esc(p.n)}</b>` : t.kind === "part" ? `${esc(I[t.key].n)}: <b>${esc(p.n)}</b>` : `<b>${esc(label(k))}</b>${sameNote(k) ? `. <span class="small soft">${sameNote(k)}</span>` : ""}`);
      if (lesson.test) { t.good = p ? null : k; t.flash = p && !roads ? new Set(p.keys) : null; if (roads) t.good = k; look(); timer = setTimeout(() => { t.good = t.flash = null; if (lesson?.test === t) look(); }, 700); } return;
    }
    if (!t.reveal && t.kind === "item" && alsoIn(t.key, k)) { $(".tmsg").innerHTML = alsoText(k); return; }
    if (!t.reveal) { t.missed.add(t.key); if (t.kind === "item") record(full(t.key), false, t.stage === 1); } t.reveal = true; t.bad = k; const q = t.part && partOf(k), tip = t.part ? "" : hintOf(t.key);
    if (!t.part) compare(t.key); if (t.part) t.names = [q, t.part].filter(Boolean); else if (L.clues) t.show = [k, ...t.right]; else t.show = L.show === "image" && narrow() ? [k] : [k, t.key]; // on a phone the sign would cover the yellow state
    if (L.clues && !t.part) $(".tmsg").innerHTML = `<span class="no">${esc(I[k].n)} stimmt nicht. <b>${esc(I[t.key].n)}</b>: ${areaList(t.right)}, gelb markiert. Klick ${t.right.length > 1 ? "eines davon" : "es"} an, um weiterzumachen.</span>${tip ? `<br><span class="small soft">${refs.text(tip, full(t.key))}</span>` : ""}`; else
    $(".tmsg").innerHTML = `<span class="no">${t.part ? `${q && q !== t.part ? `Das ist ${esc(q.n)}. ` : ""}${t.kind === "part" ? `Es liegt in <b>${esc(t.part.n)}</b>` : `<b>${esc(t.part.n)}</b> is`}` : t.right.length > 1 ? `Das ist ${esc(I[k].n)}. Gesucht ist <b>${esc(andList(t.right.map(r => I[r].n)))}</b>` : `Das ist ${esc(label(k))}. <b>${esc(label(t.key))}</b> is`}${L.ask === "number" ? "," : " ist"} gelb markiert. Klick darauf, um weiterzumachen.</span>${tip ? `<br><span class="small soft">${esc(tip)}</span>` : ""}`;
    look(); if (!t.right.some(inView)) fit(lesson.box());
  }
  function onward(at, ok) { // below a result, see chapterEnd in picker.js
    const n = S[i + 1]; at.insertAdjacentHTML("beforeend", chapterEnd({saved:ok ? `Kapitel gespeichert, ${doneN()} von ${STEPS.length} geschafft.` : "Dein Fortschritt ist gespeichert.", next:ok && n ? esc(titleOf(n)) : "", href:PLAY, apply:!S[i].play})); $("#tpause").onclick = close;
  }
  function done() {
    const t = lesson.test, m = [...t.missed].map(k => t.kind === "name" ? now.parts.find(p => p.id === k).n : isShield() ? label(k) : L.ask === "number" ? codeOf(k) : I[k].n); lesson.test = null; document.body.classList.remove("quiz"); box.classList.remove("asking");
    { const g = now.s.g, layer = layerOf(now.s).id; if (g && L.groups[g] && !now.s.split && t.kind === "item" && !big() && t.n === ofGroup(g).length) HIST.add({id:C.id + "|" + layer + "." + g + (t.stage === 1 ? ".order" : ""), store:C.id, mode:layer, set:g, row:t.stage === 1, label:L.groups[g].n, n:t.n, missed:t.missed.size}); } // the same as this part in the quiz
    if (t.stage) { const miss = [...t.missed]; result(t.stage, m);
      said = {part:t.stage, n:t.n, miss, other:rightOf(now.pool.map(full), t.stage === 2), name:k => `<button class="mk" data-row="i:${k}" style="--c:${paper(k)}">${esc(codeOf(k))}</button>`, more:"weiter zum nächsten Kapitel"};
      const go = partNext(said); slide(i); said = null; box.querySelectorAll(".wn").forEach(e => e.classList.toggle("miss", miss.includes(e.dataset.row.slice(2)))); 
      $("#ty").classList.remove("try"); $(".said p").insertAdjacentHTML("afterend", saidBtns(miss.length, !last() && (!go || t.stage === 2) ? `Nächstes Kapitel${S[i + 1].ch ? `: ${esc(S[i + 1].ch)}` : ""}` : go === 2 && !miss.length ? "Weiter: Gemischt" : "", t.stage)); if (t.stage === 2) onward($(".said"), !miss.length); if (!miss.length) confetti(); $("#tre").onclick = () => practise(t.stage); if ($("#tgo")) $("#tgo").onclick = () => go === 2 && !miss.length ? practise(2) : next(); $(".said").scrollIntoView({block:"nearest"}); return (box.querySelector(".twice .go") || $("#tgo") || $("#ty")).focus({preventScroll:true}); }
    if (big() && t.missed.size) keep("found", foundOf().filter(k => !t.missed.has(k))); /* they come again in the next round */ const more = big() && foundOf().length < now.pool.length; result(0, m, !more); if (!more && !m.length) confetti(); if (box.querySelector(".tchips") && !more && !m.length) for (const e of box.querySelectorAll("[data-zone],[data-area]")) if (e.getAttribute("aria-pressed") === "true" && did(e.dataset.area ? zone + "/" + e.dataset.area : regionsOf(zone).length && !now.s.split ? null : zone)) e.classList.add("did");
    $("#ask").innerHTML = `<p class="tdone">${big() ? `${more ? countOf() : `Alle ${now.pool.length}`} gefunden. ` : ""}${m.length ? `${esc(andList(m.slice(0, 6)))}${m.length > 6 ? ` und ${m.length - 6} weitere` : ""} ${/war/.test((m.length === 1 ? "was" : "were")) ? (m.length === 1 ? "was" : "were") : m.length === 1 ? "war" : "waren"} knifflig, schau noch mal hin.` : more ? "Keine Fehler!" : "Alles richtig!"}</p>${more ? "" : playNote(S[i].play, playBtn)}`; look();
    if (!more && !last()) onward($("#ask"), !m.length && !S[i].pick); $("#tl span").textContent = `${doneN()} von ${STEPS.length}`; box.querySelector(".tdots").innerHTML = dots(); bindDots(); $("#ty").classList.toggle("fine", fine()); $("#ty").hidden = false; $("#ty").textContent = more ? "Nächste Runde" : "Noch mal"; $("#ty").classList.toggle("try", more); $("#tn")?.classList.toggle("main", !more); $("#tn")?.classList.toggle("nudge", !more && !m.length); $("#ask").scrollIntoView({block:"nearest"}); (more ? $("#ty") : $("#tn")).focus({preventScroll:true});
  }

  /* ---- place: in the middle, or beside the map (on phones below it) ---- */
  function place() {
    const c = mid(S[i]), W = innerWidth, H = innerHeight; document.body.classList.toggle("docked", !c); back.classList.toggle("off", !c); box.classList.toggle("mid", c); stage.inert = c; if (!c && narrow()) scrollTo(0, 0);
    let r; if (c) { const w = Math.min(S[i].end ? 620 : box.querySelector(".tcols") ? 860 : 680, W - 24), old = [box.style.width, box.style.height]; Object.assign(box.style, {transition:"none", width:w + "px", height:"auto"}); // as high as its text
      const h = Math.min(box.offsetHeight, H - 24); [box.style.width, box.style.height] = old; box.offsetHeight; box.style.transition = ""; r = [(W - w) / 2, (H - h) / 2, w, h]; }
    else if (narrow()) r = [0, Math.round(H * .52), W, Math.round(H * .48)]; else { const a = side.getBoundingClientRect(); r = [a.left, a.top, W - a.left, H - a.top]; }
    ["left", "top", "width", "height"].forEach((p, n) => box.style[p] = r[n] + "px");
  }
  function open() {
    picker.close(true); goText(); if (Q) stop(); $("#hud").innerHTML = ""; const text = $("#find").value; if (filt) noFilter(); const chosen = sel?.id; select(null); clearFind(); pinned = null; show(null); hideTip(); before = {mode, type, bare, chosen, text:C.filter ? text : ""}; if (bare) setBare(false);
    type = "find"; hov = null; map.classList.remove("hand"); room = {};
    lesson = {test:null, on:none, labels:none, names:[], ring:[], marks:[], hot:null, at:null, fit:null, cls:() => "", tint, out:k => !!lesson.test && !lesson.on.has(k) && !onRoad(), /* on the real map nothing says where the zone ends: outside of it is a miss */
      real:false, flip() { if (!GEO || roads || mid(S[i])) return; if (!lesson.test) { lesson.real = !lesson.real; room = {}; return look(); } hard = !hard; store.set("lessonroad", hard); room = {}; look(); },
      box() { if (!lesson.fit) return undefined; const b = boxOf(lesson.fit.flatMap(k => { const c = roads ? I[k].b : near(k); return [[c[0], c[1]], [c[2], c[3]]]; })), x = (b[2] - b[0]) * .12, y = (b[3] - b[1]) * .12, f = VIEW; if (b[2] - b[0] > (f[2] - f[0]) * .8 || b[3] - b[1] > (f[3] - f[1]) * .8) return undefined; return [b[0] - x, b[1] - y, b[2] + x, b[3] + y]; },
      over, click(k, e) { const t = lesson.test; if (!t) return e.pointerType === "touch" ? over(k, true) : undefined; if (e.detail > 1 && performance.now() - t.at < 500) return; rest = e.pointerType === "touch" ? null : k; /* the result stays in view until the mouse moves on */ const a = t.kind === "item" || roads ? meant(k, e, t.right, t.reveal) : k; if (a && (t.right.includes(a) || lesson.on.has(a) || onRoad())) tap(a); },
      key(e, k) { if (k === "escape") close(); else if (k === "r") lesson.flip(); else if (k === "arrowright" && !lesson.test) next(); else if (k === "arrowleft" && !lesson.test) prev(); }};
    document.body.classList.add("teach"); header.inert = side.inert = true; box.hidden = back.hidden = false; zone = area = null; styles(); slide(chapter()[0]); before.i = i;
  }
  function close() {
    clearTimeout(timer); hideLines(false); lesson = null; shown = null; box.hidden = back.hidden = true; box.innerHTML = ""; document.body.classList.remove("teach", "docked", "quiz"); header.inert = side.inert = stage.inert = false; room = {}; settled = true;
    const stay = before.mode !== mode && before.i !== i; type = before.type; /* the layer of the last slide stays open, unless the lesson was only looked at */ if (before.mode !== mode && !stay) setLayer(before.mode); else { if (stay) { showTypes(); fillSets(); before.chosen = null; before.text = ""; } use(mode); } if (before.bare) setBare(true); show(null); progress(); if (before.chosen) select(before.chosen); if (before.text) { $("#find").value = before.text; runFilter(before.text); } fit(); button(); $("#learn").focus({preventScroll:true});
  }
  addEventListener("resize", () => { if (lesson) { place(); room = {}; } });
  $("#learn").onclick = open; button(); if (url.has("teach")) open();
})();
