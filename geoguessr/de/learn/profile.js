/* made by learn/tools/translate.js from learn/profile.js and learn/tools/de/, do not edit */
/* The profile at the top right: the picture opens the profile, pointing at it lists what is worth doing now. Uses the functions of overview.js.
   From top to bottom: the picture with the points around it, the four levels, what to repeat, perfect scores or activity, the buttons. Words are in the tooltips where a picture says it. */
"use strict";
window.Profile = (() => {
  const box = document.createElement("div"); box.className = "me"; $(".search").after(box);
  box.innerHTML = `<button id="me" aria-haspopup="dialog"></button><div id="notes" hidden></div>`; const icon = $("#me"), hang = $("#notes"), num = HIST.num;
  const mine = () => load("learn.avatar", "none"), modeOf = x => x.m.modes.length > 1 ? x.o.label : "", plus = p => p ? `, ${esc(p)}` : "";
  const line = d => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`, STAR = "M12 3.500l2.600 5.500 6 .8-4.400 4.200 1.100 6L12 17.100 6.700 20l1.100-6-4.400-4.200 6-.8z", BACK = "M4.500 14a8 8 0 1 0 1.700-7.200M5 3v4.500h4.500", PEN = "M5 19l1-4L16.500 4.500l3 3L9 18z", PULSE = "M3 12h4l3-7 4 14 3-7h4", BIN = "M5 7h14M10 7V4.500h4V7M7 7l1 12.500h8L17 7M10.500 10.500v5.500M13.500 10.500v5.500", DOWN = "M6 9l6 6 6-6";
  /* a small map in its colors. A quiz about one region shows only that one */
  function pic(m, set) {
    const ix = index(m); if (!ix) return ""; const gs = Object.keys(ix.thumb), own = gs.includes(String(set)), c = thumb(m, true).shapes;
    return `<svg class="pmap" viewBox="0 0 ${ix.w} ${ix.h}" aria-hidden="true">${gs.map((g, i) => `<path d="${c[i][0]}"${!own || g === String(set) ? ` style="fill:${c[i][1]}"` : ""}/>`).join("")}</svg>`;
  }

  /* ---- what is worth doing: perfect scores to prove, codes to repeat. Only these count at the icon ---- */
  function notes() {
    const all = CAT.maps.flatMap(m => m.modes.map(o => ({m, o, p:progress(m, o.id)}))), last = load("learn.last", null), open = x => !nextOf(x.m, x.o).over, cur = last && all.find(x => x.m.key === last.map && x.o.id === last.mode), tried = all.some(x => x.p.tried);
    const list = [...HIST.due().filter(e => mapBy(e.store)).map(e => ({m:mapBy(e.store), e, sub:partOf(e), url:hrefOf(e), go:"Beweis es", tip:`Perfekt ${HIST.ago(e.p)}`, text:`<b>Kannst du es noch fehlerfrei?</b> ${esc(nameOf(mapBy(e.store)))}${plus(partOf(e))}: ${HIST.ago(e.p)} perfekt`})),
      ...all.filter(x => x.p.due).map(x => ({m:x.m, sub:modeOf(x), url:href(x.m, x.o.id, "&set=due&view=code&quiz"), go:"Wiederholen", due:x.p.due, tip:`${x.p.due} zu wiederholen`, text:`<b>${x.p.due} zu wiederholen</b> ${esc(nameOf(x.m))}${plus(modeOf(x))}`}))];
    const next = cur && open(cur) ? cur : all.find(x => x.m.key === last?.map && open(x)) || all.find(x => x.p.tried && open(x)), q = next && nextOf(next.m, next.o);
    const log = load("learn.log", {}), before = Object.keys(log).filter(d => log[d] && d < day(new Date())).sort().at(-1), away = before && !log[day(new Date())] ? HIST.dayOf(Date.now()) - HIST.dayOf(new Date(before + "T12:00").getTime()) : 0; // a break is nothing to be sorry about
    const soon = HIST.kept().filter(e => mapBy(e.store)).sort((a, b) => a.due - b.due)[0], more = !tried ? HIST.starts().map(x => { const name = x.m.modes.length > 1 ? `${x.m.country}: ${x.o.label}` : nameOf(x.m); return {m:x.m, sub:"", name, url:nextOf(x.m, x.o).url, go:"Entdecken", text:`<b>${esc(name)}</b>`}; }) : q && !next.p.due ? [{m:next.m, sub:modeOf(next), url:q.url, go:q.word, tip:q.text, text:`<b>${esc(nameOf(next.m))}</b>${plus(modeOf(next))}${q.text ? `. ${esc(q.text)}` : ""}`}] : [];
    return {list, more, title:!tried ? "Neu hier? Probier eins davon" : away > 6 ? "Willkommen zurück!" : list.length ? "Zeit zum Wiederholen" : "Heute nichts zu wiederholen", say:tried && !list.length && soon ? `Alles frisch. Nächste Prüfung: ${esc(nameOf(mapBy(soon.store)))}, ${HIST.inDays(soon.due - HIST.dayOf(Date.now()))}.` : ""};
  }
  /* the same for the profile, with the quizzes that lost points first. Each quiz is there once. hot: how much of the red number at the icon it stands for, those are the first ones */
  function tasks(n, s) {
    const low = s.low.map(({m, o, w}) => ({m, mode:o.id, sub:modeOf({m, o}), url:href(m, o.id, "&set=all&view=code&quiz"), lv:w.lv, gain:w.max - w.now, tip:`Wiederhole es und hol dir ${HIST.pts(w.max - w.now)} zurück`})), same = (x, e) => e?.set === "all" && !e.row && x.m.store === e.store && String(x.o.id) === String(e.mode), has = e => s.low.some(x => same(x, e)); low.forEach((t, i) => t.hot = n.list.filter(x => same(s.low[i], x.e)).length);
    return [...[...low, ...n.list.filter(x => !has(x.e)).map(x => ({...x, hot:1}))].sort((a, b) => !!b.hot - !!a.hot)]; // what goes on (n.more) stands apart: it is no repetition
  }
  const hot = c => c ? `<i class="hot" aria-hidden="true">${c > 9 ? "9+" : c}</i>` : ""; // the red number
  const rows = l => l.map(x => `<li><a href="${x.url}"><span class="th">${pic(x.m, x.e?.set)}</span><span>${x.text}${HIST.heart(x.m.store)}</span><span class="go">${x.go}</span></a></li>`).join("");
  /* the red number counts what has come since the profile was open last. What was done falls out of the list, so it counts again when it is due again */
  function fresh(l, open) { const urls = l.map(x => x.url), was = load("learn.read", []), read = open ? urls : was.filter(u => urls.includes(u)); if (read.join() !== was.join()) try { localStorage.setItem("learn.read", JSON.stringify(read)); } catch {} return urls.filter(u => !read.includes(u)).length; }
  function draw(only) { // only: the friends have changed, the profile that is open does that part itself
    const n = notes(), c = n.list.length, h = fresh(n.list, dialog?.open), f = Friends.count, s = score(); icon.innerHTML = `${shown()}${hot(h + f)}`; icon.setAttribute("aria-label", c ? `Profil, ${c} zu wiederholen` : Friends.news ? "Profil, neue Nachrichten" : Friends.ahead ? "Profil, ein Freund liegt vor dir" : f ? "Profil, ein Freund hat gefragt" : "Profil");
    hang.innerHTML = `${s.total ? `<div class="mini">${ring(s)}<span><b>${num(s.now)}</b> / ${num(s.total)}</span>${lost(s)}</div>` : ""}<h2>${n.title}${hot(h)}</h2>${n.say ? `<p class="soft small">${n.say}</p>` : ""}<ul>${Friends.hints()}${rows(n.list.slice(0, 4))}${rows(n.more)}</ul>${c > 4 ? `<button class="link" data-more>${c - 4} weitere</button>` : ""}${NAV.words()}`; if (dialog?.open && !only) fill();
  }

  /* ---- hanging on the picture while the pointer is there. A tap opens the profile, which has the same list ---- */
  let wait; const show = on => { clearTimeout(wait); hang.hidden = !on; box.classList.toggle("open", on); }, later = (on, ms) => { clearTimeout(wait); wait = setTimeout(show, ms, on); };
  box.addEventListener("pointerenter", e => { if (e.pointerType !== "touch") later(true, 60); }); box.addEventListener("pointerleave", e => { if (e.pointerType !== "touch") later(false, 220); });
  icon.addEventListener("focus", () => { if (icon.matches(":focus-visible")) show(true); }); box.addEventListener("focusout", e => { if (!box.contains(e.relatedTarget) && !box.matches(":hover")) show(false); });
  box.addEventListener("keydown", e => { if (e.key === "Escape" && !hang.hidden) { show(false); icon.focus(); show(false); } }); icon.onclick = () => { show(false); profile(); }; hang.onclick = e => { if (e.target.closest("[data-more]")) { show(false); profile(); } };

  /* ---- the parts of the profile ---- */
  const lost = s => s.total > s.now ? `<span class="lost" title="Punkte zum Zurückholen">${line(BACK)}+${num(s.total - s.now)}</span>` : "";
  function ring(s) { // one arc per level, as long as its points. What faded is pale
    let at = 0; const live = s.levels.filter(l => l.total), gap = live.length > 1 ? 1.4 : 0, arc = (l, from, n, c) => n > gap ? `<circle class="arc${c} l${l}" cx="50" cy="50" r="45" pathLength="100" style="stroke-dasharray:${(n - gap).toFixed(2)} 100" transform="rotate(${(from * 3.6 - 90).toFixed(1)} 50 50)"/>` : "";
    return `<svg class="ring" viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="45"/>${live.map(l => { const from = at, n = l.total / s.total * 100; at += n; return arc(l.l, from, n, " pale") + arc(l.l, from, n * l.now / l.total, ""); }).join("")}</svg>`;
  }
  const shown = () => Cosmetics.face(mine(), Cosmetics.mine()), face = () => `${shown()}<i>${line(PEN)}</i>`, tint = () => /fill="(#\w+)"/.exec(AVATARS.svg(mine()))[1]; // the top of the profile has the color of the picture
  function medal(l) {
    const [name, max] = HIST.LEVELS[l.l], say = `${l.done} von ${l.n} geschafft, ${l.open} angefangen. Je ${HIST.pts(max)}`;
    return `<button class="lev l${l.l}${l.done ? " got" : ""}" data-level="${l.l}" title="${say}" aria-label="${name}: ${say}"><span class="medal">${HIST.rank(l.l)}</span><span class="cnt"><b>${l.done}</b>/${l.n}</span><span class="name">${name}</span><span class="seg">${Array.from({length:l.n}, (_, i) => `<i class="${i < l.done ? "on" : i < l.done + l.open ? "part" : ""}"></i>`).join("")}</span></button>`;
  }
  const facts = e => { const l = Chips.line(infoOf(e)), m = mapBy(e.store); return m.modes.length > 1 && /,| (and|und) /.test(m.topic) ? l : `<span>${esc(m.topic)}</span>${l}`; }; // the same in pictures
  const about = (m, sub) => sub && m.modes.length > 1 && /,| (and|und) /.test(m.topic) ? esc(sub) : esc(m.topic) + plus(sub); // "Capitals" says it without "States, flags and capitals"
  const chip = x => x.gain ? `<span class="chip l${x.lv}">${HIST.rank(x.lv)}+${num(x.gain)}</span>` : x.due ? `<span class="chip">${line(BACK)}${x.due}</span>` : `<span class="go">${x.go}</span>`;
  const task = x => `<li><a class="task${x.gain ? " fade" : ""}" href="${x.url}"${x.tip ? ` title="${esc(x.tip)}"` : ""}><span class="th">${pic(x.m, x.e?.set)}</span><span class="what"><b>${esc(x.m.country)}${HIST.heart(x.m.store)}</b><small>${x.e ? facts(x.e) : `<span class="qline"><i class="qs" aria-hidden="true">${Chips.subject(x.m, x.mode)}</i><span>${about(x.m, x.sub)}</span></span>`}</small></span>${chip(x)}${hot(x.hot)}</a></li>`;
  const bars = (n, of, say) => `<span class="mem" role="img" aria-label="${say}" title="${say}">${Array.from({length:of}, (_, i) => `<i class="${i < n ? "on" : ""}"></i>`).join("")}</span>`;
  function trophy(e, i) {
    const m = mapBy(e.store), d = e.due - HIST.dayOf(Date.now()), w = full(e);
    return `<li${w ? ` class="l${w.lv}${w.left > 0 ? "" : " fade"}"` : ""}><a href="${hrefOf(e)}" title="Perfekt ${HIST.ago(e.p)}${d > 0 ? `, nächste Prüfung ${HIST.inDays(d)}` : ""}"><span class="th">${pic(m, e.set)}</span><b>${esc(m.country)}${HIST.heart(m.store)}</b><small title="${esc(partOf(e))}">${facts(e)}</small></a><span class="tag">${w ? HIST.rank(w.lv) : line(STAR)}</span>${bars(e.lv, 6, `Gedächtnis: ${HIST.STAGE[e.lv]}, ${e.lv} von 6`)}<button class="ic" data-share="${i}" aria-label="${esc(nameOf(m))} teilen" title="Teilen">${HIST.ICON}</button></li>`;
  }
  /* what is liked, the latest first. A heart that is taken back stays until the profile is opened again, so that a slip can be undone */
  const hearts = () => Object.entries(HIST.likes()).filter(([s]) => mapBy(s)).flatMap(([s, w]) => Object.entries(w).filter(([k, e]) => e[1] || back.has(s + "|" + k)).map(([k, e]) => ({s, k, at:e[2]}))).sort((a, b) => b.at - a.at);
  function loved({s, k}) { const i = k.lastIndexOf("."), e = {store:s, mode:k.slice(0, i), type:k.slice(i + 1), set:"all"}, m = mapBy(s); if (e.type === "find") delete e.type; return `<li class="task"><a href="${hrefOf(e)}"><span class="th">${pic(m)}</span><span class="what"><b>${esc(m.country)}</b><small>${facts(e)}</small></span></a>${HIST.likeButton(s, k)}</li>`; }
  const round = ([at, s, mode, l, n, miss, ms, set, med, rate, how = ""]) => `<tr><td><b>${esc(nameOf(mapBy(s)))}</b><small>${how ? Chips.line({map:mapBy(s), mode, set, label:l, type:how.split(".")[0], row:/order/.test(how), road:/road/.test(how)}) : esc(l)}</small></td><td class="hit"><span>${miss ? "" : '<i class="pstar">★</i> '}${n - miss}/${n}</span><i class="bar"><i style="width:${(n - miss) / n * 100}%"></i></i></td><td>${ms ? HIST.time(ms) : ""}${rate ? bars(rate, 5, med ? `Tempo ${rate} von 5, ${num(Math.round(med / 100) / 10)} s pro Frage` : `Tempo ${rate} von 5`) : ""}</td><td class="soft">${HIST.ago(at)}</td></tr>`;

  /* ---- the profile ---- */
  let dialog = null, seen = {}, back = new Set(); // back: likes that were just taken back
  document.addEventListener("liked", () => { if (dialog?.open) for (const b of dialog.querySelectorAll("[data-like]")) back.add(b.dataset.like); render(); });
  seen = {}; // seen: what is unfolded, the open tab
  const full = e => e.set === "all" && !e.row && HIST.worth(e.store, e.mode), value = e => { const w = full(e); return w ? w.left > 0 ? w.max : w.now / 99 : 0; }, trophies = () => HIST.good().filter(e => mapBy(e.store)).sort((a, b) => value(b) - value(a) || b.lv - a.lv || b.p - a.p), // the best ones first, faded ones after them
    folded = (l, k, max, draw) => { const few = seen[k] || l.length <= max ? l : l.slice(0, max - 1), n = l.length - few.length; return `<ul class="${k}">${few.map(draw).join("")}${n ? `<li class="rest"><button data-all="${k}" aria-label="Alle ${l.length} zeigen" title="Alle ${l.length} zeigen">+${n}${line(DOWN)}</button>${hot(l.slice(few.length).reduce((a, x) => a + (x.hot || 0), 0))}</li>` : ""}</ul>`; };
  function profile() {
    dialog?.remove(); dialog = document.createElement("dialog"); dialog.id = "profile"; dialog.setAttribute("aria-label", "Profil"); document.body.append(dialog); seen = {}; back.clear(); fill(); if (!User.id()) User.ensure().then(v => { if (v && dialog.open) fill(); }); dialog.classList.add("in"); NAV.move(dialog, "m-in", 1200); dialog.showModal(); draw(true); dialog.onclick = press; dialog.onclose = () => { dialog.remove(); icon.focus({preventScroll:true}); show(false); };
    const bar = () => dialog.classList.toggle("down", dialog.scrollTop > 6); dialog.addEventListener("scroll", bar, {passive:true}); // the picture on top is gone: the button to close gets a bar, so that nothing is read below it
    dialog.addEventListener("keydown", e => { if (e.target.id !== "uname") return; if (e.key === "Enter" || e.key === "Escape") { e.preventDefault(); rename(e.key === "Enter"); } });
    dialog.onchange = e => { if (e.target.id === "uname") return rename(true); try { localStorage.setItem("learn.avatar", JSON.stringify(e.target.value)); } catch {} Sync.touch(true); $("#profile .big").innerHTML = face(); $("#profile .hero").style.setProperty("--me", tint()); icon.querySelector("svg").outerHTML = shown(); };
  }
  function rename(yes) { const f = dialog.querySelector("#uname"); if (!f || !seen.name) return; seen.name = false; if (yes) User.rename(f.value); fill(); if (yes) NAV.say(dialog.querySelector("[data-name]"), "Gespeichert", "good"); dialog.querySelector("[data-name]")?.focus({preventScroll:true}); }
  const called = v => seen.name ? `<input id="uname" type="text" maxlength="20" autocomplete="nickname" aria-label="Dein Name" placeholder="${User.id() ? `user#${User.id()}` : "Dein Name"}" value="${esc(v ?? User.name())}">` : `<button data-name="1" title="Namen ändern"><b>${esc(User.shown()) || "Dein Name"}</b>${line(PEN)}</button>${User.name() && User.id() ? `<small title="Deine Nummer. Sie bleibt immer gleich">user#${User.id()}</small>` : ""}`;
  // what the points mean: beside the mouse, on a phone after a tap
  const rules = s => `<div class="ptip" id="ptip" role="tooltip"><h3>Deine aktuellen Punkte</h3><p>${s.total ? "So viel hast du schon gesammelt. Spiel weiter:" : "Perfekte Runden bringen Punkte."} <b>Je schwerer das Quiz, desto mehr Punkte.</b> Am meisten bringt eine ganze Lektion.</p><p>Nach ein paar Tagen fragt dich <b>„Kannst du es noch fehlerfrei?“</b> Schaffst du das Quiz wieder perfekt, zählt es <b>voll</b>, und du hast beim nächsten Mal <b>1 Tag länger</b> Zeit.</p><table><thead><tr><th>Stufe</th><th>Quiz</th><th>Zählt voll für</th><th>Danach noch</th><th>Lektion</th></tr></thead><tbody>${HIST.LEVELS.slice(1).map(([name, max, low, days], i) => `<tr class="l${i + 1}"><td>${HIST.rank(i + 1)}${name}</td><td>${num(max)}</td><td>${days} Tage</td><td>${num(low)}</td><td>${HIST.SCHOOL[i + 1]}</td></tr>`).join("")}</tbody></table></div>`;
  // perfect rounds that earned nothing: only a part, or in order. Which quizzes to play as a whole
  function partly() {
    const m = new Map(); for (const e of Object.values(HIST.sets())) { if (!e.np || HIST.counts(e) || !mapBy(e.store)) continue; const w = HIST.worth(e.store, e.mode), k = e.store + "|" + e.mode; if (w && !w.p && (!m.has(k) || m.get(k).e.p < e.p)) m.set(k, {e, w}); }
    const l = [...m.values()].sort((a, b) => b.w.max - a.w.max); return `<div class="ptip" id="stip"><h3>Perfekt, aber nur ein Teil</h3><p>Diese Runden fragten nur einen Teil des Quiz ab oder liefen der Reihe nach. ${l.length ? "Spiel das ganze Quiz, dann gibt es Punkte:" : "Die Punkte für diese Quizze hast du schon alle."}</p>${l.length ? `<ul>${l.map(({e, w}) => { const m = mapBy(e.store), o = m.modes.find(o => String(o.id) === String(e.mode)), q = {store:e.store, mode:e.mode, set:"all", type:e.type, road:e.road}; return `<li><a href="${hrefOf(q)}"><span>${esc(m.country)} <small>${esc(m.modes.length > 1 ? o.label : m.topic)}</small></span><b class="chip l${w.lv}">${HIST.rank(w.lv)}+${num(w.max)}</b></a></li>`; }).join("")}</ul>` : ""}</div>`;
  }
  function fill() {
    const top = dialog.scrollTop, ways = () => [...dialog.querySelectorAll("a,button,input")], at = ways().indexOf(document.activeElement), typed = dialog.querySelector("#uname")?.value, n = notes(), s = score(), todo = tasks(n, s), on = n.more.filter(x => !s.low.some(l => l.m === x.m && modeOf(l) === x.sub)), love = hearts(), best = trophies(), last = HIST.rounds().filter(r => mapBy(r[1])).reverse().slice(0, 6), log = load("learn.log", {}), phone = matchMedia("(max-width:820px)").matches;
    const days = [...Array(7)].map((_, i) => { const d = new Date(); d.setDate(d.getDate() - 6 + i); return [d, log[day(d)] || 0]; }), max = Math.max(10, ...days.map(d => d[1])), st = stats(), tried = st[0][0] || Object.keys(log).length, tab = best.length ? seen.tab || "best" : "log", ask = s.low.length + n.list.length, hi = n.title === "Willkommen zurück!";
    const c = n.list.length, todos = `<section class="todo"><h2>${ask ? `${hi ? "Willkommen zurück! " : ""}Kannst du es noch fehlerfrei?` : n.title}${hot(c)}${lost(s)}</h2>${n.say && !ask ? `<p class="soft small">${n.say}</p>` : ""}${folded(todo, "tasks", phone ? 4 : 6, task)}${todo.length && on.length ? `<h3>Weitermachen</h3>` : ""}${on.length ? `<ul class="tasks">${on.map(task).join("")}</ul>` : ""}</section>`; // what the red number is about comes first
    dialog.innerHTML = `<div class="xbar"><button class="x" data-x="1" aria-label="Schließen">×</button></div><div class="hero" style="--me:${tint()}"><div class="uname">${called(typed)}</div>
      <div class="gauge">${ring(s)}<button class="big" data-faces="1" aria-expanded="${!!seen.faces}" aria-label="Dein Bild" title="Dein Bild">${face()}</button></div>
      <div class="pts"><button class="now" data-tip="ptip" aria-expanded="false" aria-describedby="ptip"><b>${num(s.now)}</b><span>${s.total ? "Aktuelle Punkte" : "Punkte"}</span></button>${s.total ? `<div title="Jedes geschaffte Quiz mit vollem Wert"><b>${num(s.total)}</b><span>Punkte gesamt</span></div>` : ""}</div>${rules(s)}${st.some(x => x[3] === 1) ? partly() : ""}
      ${tried ? `<div class="nums">${st.map(([v, w, name, is]) => { const say = is === 3 ? w : `${num(v)} ${w}`, body = `<b>${is === 3 ? v : num(v)}</b><span>${name}</span>`; return is === 1 ? `<button class="why" data-tip="stip" aria-expanded="false" aria-label="${say}. Warum keine Punkte?">${body}<i aria-hidden="true">!</i></button>` : `<div title="${say}">${body}</div>`; }).join("")}</div>` : ""}</div>
      <div class="faces" role="radiogroup" aria-label="Dein Bild"${seen.faces ? "" : " hidden"}>${AVATARS.list.map(a => `<label title="${a.name}"><input type="radio" name="face" value="${a.id}" aria-label="${a.name}"${a.id === mine() ? " checked" : ""}><span>${AVATARS.svg(a.id)}</span></label>`).join("")}</div>
      <div class="levs">${s.levels.map(medal).join("")}</div>${c ? todos : ""}${Friends.html()}${Collection.html()}${tried ? Journey.html(seen.way) : ""}
      ${c ? "" : todos}
      ${love.length ? `<section class="loves"><h2>Gefällt mir</h2>${folded(love, "loved", phone ? 4 : 6, loved)}</section>` : ""}
      ${best.length || last.length || days.some(d => d[1]) ? `<section class="shelf"><div class="tabs">${best.length ? `<button data-tab="best" aria-pressed="${tab === "best"}">${line(STAR)}Perfekte Runden <em>${best.length}</em></button>` : ""}<button data-tab="log" aria-pressed="${tab === "log"}">${line(PULSE)}Aktivität</button></div>
        ${tab === "best" ? folded(best, "best", phone ? 4 : 6, trophy) : `<div class="log"><div class="week" role="img" aria-label="Antworten in den letzten 7 Tagen: ${days.map(d => d[1]).join(", ")}">${days.map(([d, v]) => `<div title="${d.toLocaleDateString("de", {weekday:"long"})}: ${v}"><i class="${v ? "" : "no"}" style="height:${v ? Math.max(10, v / max * 100) : 5}%"></i><small>${d.toLocaleDateString("de", {weekday:"narrow"})}</small></div>`).join("")}</div>${last.length ? `<table>${last.map(round).join("")}</table>` : ""}</div>`}</section>` : ""}
      <footer>${tried ? HIST.button("hprofile", "Mein Profil teilen") : ""}<div class="synced">${Connect.line()}</div>${tried ? `<button class="ic" id="reset" aria-label="Meinen Fortschritt löschen" title="Meinen Fortschritt löschen">${line(BIN)}</button>` : ""}</footer>`;
    dialog.classList.remove("in"); const t = dialog.querySelector(".synced small"); if (t && !Sync.problem) { t.closest("button").title = t.textContent; t.remove(); } // only a problem is said aloud
    dialog.scrollTop = top; ways()[at]?.focus({preventScroll:true});
  }
  function press(e) {
    if (clickedBeside(dialog, e)) return dialog.close(); const b = e.target.closest("button"), d = b?.dataset, tips = [...dialog.querySelectorAll(".ptip")], tip = d?.tip && tips.find(t => t.id === d.tip), was = tip?.classList.contains("open"); if (!e.target.closest(".ptip")) { for (const t of tips) t.classList.toggle("open", t === tip && !was); for (const q of dialog.querySelectorAll("[data-tip]")) q.setAttribute("aria-expanded", q === b && !was); } if (!b || tip) return; if (d.f) return Friends.press(b);
    if (d.x) dialog.close(); else if (d.share) shareScore(trophies()[d.share]); else if (d.tab) { seen.tab = d.tab; fill(); } else if (b.id === "hprofile") shareProfile(); else if (b.id === "jshare") Journey.share(); else if (b.id === "jall") { seen.way = !seen.way; fill(); } else if (b.id === "reset") forget(); else if ("connect" in d) Connect.show();
    else if (d.name) { seen.name = true; fill(); const f = dialog.querySelector("#uname"); f.focus(); f.select(); }
    else if (d.faces) { seen.faces = !seen.faces; dialog.querySelector(".faces").hidden = !seen.faces; b.setAttribute("aria-expanded", seen.faces); }
    else if (d.all) { const i = b.parentNode.parentNode.children.length; seen[d.all] = 1; fill(); dialog.querySelector(`.${d.all} li:nth-child(${i}) a`)?.focus({preventScroll:true}); }
    else if (d.level) { level = +d.level; setView("list"); sections(); dialog.close(); scrollTo(0, 0); } // the quizzes of this level, in the list
  }
  function forget() {
    if (!confirm(Sync.me() ? "Den ganzen Fortschritt, die Bestzeiten und den Verlauf aller Karten löschen, auf allen verbundenen Geräten? Das lässt sich nicht rückgängig machen." : "Den ganzen Fortschritt, alle Bestzeiten und den Verlauf jeder Karte löschen? Das lässt sich nicht rückgängig machen.")) return;
    try { for (const m of CAT.maps) for (const k of ["levels", "seen", "best", "right", "steps", "lesson", "taught", "step", "all3", "halves", "bite"]) localStorage.removeItem(m.store + "." + k); localStorage.removeItem("learn.log"); localStorage.removeItem("learn.last"); localStorage.removeItem("learn.path"); localStorage.removeItem("learn.shown"); } catch {} HIST.clear(); Daily.forget(); dispatchEvent(new Event("daily")); Sync.touch(true); render();
  }
  /* the picture as an image, to draw it on the card that is shared */
  const image = () => mine() === "none" && !Cosmetics.mine()?.f ? Promise.resolve(null) : new Promise(r => { const i = new Image(); i.onload = () => r(i); i.onerror = () => r(null); i.src = "data:image/svg+xml," + encodeURIComponent(Cosmetics.framed(AVATARS.svg(mine(), 160), Cosmetics.mine()?.f, 160)); });
  return {draw, notes, open:profile, image, pic};
})();
