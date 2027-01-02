/* made by learn/tools/translate.js from learn/history.js and learn/tools/de/, do not edit */
/* Finished rounds: when something was last perfect, when it is time to try again, kind words about it, and pictures to share.
   Used by every map and the overview. Everything stays in this browser:
   learn.sets    what was practiced, one entry per quiz: "<store>|<mode>.<set>" as in the best times
   learn.rounds  the last 40 finished rounds
   learn.marks   {milestone: when}, 0 = reached before they were counted
   learn.likes   {store: {"<mode>.<type>": [first result seen, liked 0 or 1, changed]}}, only what was played since there are likes */
"use strict";
(() => {
  const $e = s => document.querySelector(s), KEEP = 40, HOME = SITE.at;
  const load = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } }, save = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} window.Sync?.touch(); };
  const esc = s => String(s).replace(/[&<>"]/g, c => ({"&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;"}[c]));
  /* a perfect round after a break makes the next break longer. Days are calendar days: evening and next morning are one day apart */
  const GAP = [0, 1, 3, 7, 16, 35, 90], STAGE = ["", "Neu", "Wächst", "Sitzt", "Fest", "Langzeit", "Für immer"];
  const dayOf = t => { const d = new Date(t); return Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5; }, plural = (n, w) => `${n} ${w}${n === 1 ? "" : "e"}`;
  const ago = t => { const n = dayOf(Date.now()) - dayOf(t); return n < 1 ? "heute" : n === 1 ? "gestern" : n < 14 ? `vor ${n} Tagen` : n < 60 ? `vor ${Math.round(n / 7)} Wochen` : `vor ${Math.round(n / 30)} Monaten`; };
  const inDays = n => n < 1 ? "heute" : n === 1 ? "morgen" : `in ${n} Tagen`;
  const time = ms => { const s = ms / 1000 | 0; return `${s / 60 | 0}:${String(s % 60).padStart(2, "0")}`; };

  /* r: {store, mode, set, type, row, road, label, n, missed, ms, med: median ms per question, rate: 1 to 5, see round.js}. "due" and "short" ask something else each time, they are only kept in the list of rounds. Gives back {say, kept, gain: points} */
  /* ---- the points of this week, for the ranking among friends: {week: points}. Weeks begin on Monday and are counted from 1970 ---- */
  const weekOf = (t = Date.now()) => Math.floor((dayOf(t) + 3) / 7), week = () => load("learn.week", {})[weekOf()] || 0; let last = null;
  function earn(n) { if (n > 0) { const w = load("learn.week", {}), now = weekOf(); w[now] = (w[now] || 0) + n; for (const k in w) if (k < now - 3) delete w[k]; save("learn.week", w); } return n; }
  /* What is reminded of is something one knows, not a combination of options: a part of a level and where its places are, or its flags, its outlines ... Mixed or on the road map, find or highlight, with all countries or only those in the game: a perfect round in any of these proves it. Only in order proves nothing but in order, and the whole level includes its parts */
  const skill = e => { const t = (e.type || "find").replace(/(.)w$/, "$1"); return /^(find|name|high|split)$/.test(t) ? "place" : t; }, topic = (e, set = e.set) => [e.store, e.mode, set, skill(e)].join("|");
  const setsNow = () => { const s = load("learn.sets", {}); for (const k in s) { if (/\.sv(\.|$)/.test(k)) s[k].sv = 1; if (/\.terr(\.|$)/.test(k)) s[k].terr = 1; } return s; }; // older entries say it only in their name
  /* ---- the rounds of a whole quiz, mixed and played alone: the last 5, and for good the fastest one without a mistake and the fastest one with at least one. Each way to play has its own list.
     learn.runs  {id: {s: store, m: mode, k: type and map, r: [the last ones], c: fastest without a mistake, w: fastest with mistakes, b: fewest mistakes as long as there is no c, f: the first one, only its numbers, o: a best time from before, nobody knows which kind}}
     a round: [when, questions, missed (null: unknown), ms, every question with its time and result]. What is only repeated (missed, due, short) and what is only a part never gets here ---- */
  const LAST = 5, ROOM = 250000, KIND = ["ok", "hint", "hint2", "late", "no"], packed = (log, pre) => log.map(([k, t, w]) => `${k.startsWith(pre) ? k.slice(pre.length) : "/" + k}~${Math.min(46655, Math.round(t / 100)).toString(36)}${KIND.indexOf(w)}`).join("|");
  const logOf = (run, pre) => (run?.[4] || "").split("|").filter(Boolean).map(x => { const i = x.lastIndexOf("~"), k = x.slice(0, i); return [k[0] === "/" ? k.slice(1) : pre + k, parseInt(x.slice(i + 1, -1), 36) * 100, KIND[x.at(-1)]]; });
  const faster = (a, b) => !b || a && (a[1] > b[1] || a[1] === b[1] && a[3] < b[3]), fewer = (a, b) => !b || a && (a[1] > b[1] || a[1] === b[1] && (a[2] < b[2] || a[2] === b[2] && a[3] < b[3])); // with more questions than before it is a new race
  function into(e, run) { if (run[2]) { if (faster(run, e.w)) e.w = run; if (!e.c && fewer(run, e.b)) e.b = run; } else { if (faster(run, e.c)) e.c = run; delete e.b; } e.f ||= run.slice(0, 4); e.r = [...e.r || [], run].slice(-LAST); return e; }
  function addRun(r) { // gives back which best time it is: "c", "w" or ""
    if (!r.log || r.live || r.row || r.some || r.set === "due" || r.set === "short" || !counts({store:r.store, set:r.set})) return null;
    const all = load("learn.runs", {}), k = [r.type || "find", r.road && "road"].filter(Boolean).join("."), id = r.id + "|" + (r.type || "find") + (r.rush ? ".r" + r.rush : ""); let e = all[id];
    if (!e) { // the first one here: what is known from before
      e = {s:r.store, m:r.mode, k}; const old = r.rush ? [] : load("learn.rounds", []).filter(x => x[1] === r.store && String(x[2]) === String(r.mode) && x[4] === r.n /* not only a part. The label is no help, it is in the language of that day */ && x[7] === r.set && x[10] === k); for (const x of old) into(e, [x[0], x[4], x[5], x[6]]);
      if (r.old && r.type !== "two" /* has its best time together with "find" */ && !old.some(x => Math.abs(x[6] - r.old) < 2)) { const s = setsNow()[r.id]; if (s && !s.np && !e.c) { if (!e.w || r.old < e.w[3]) e.w = [0, s.n || r.n, null, r.old]; } else e.o = r.old; }
    }
    const best = r.missed ? "w" : "c", was = e[best]?.[3], run = [Date.now(), r.n, r.missed, Math.round(r.ms || 0), packed(r.log, r.pre || "")]; into(e, run); const rec = e[best] === run; if (rec && e.o && run[3] <= e.o) delete e.o; if (r.rush) e.q = r.rush; all[id] = e;
    for (const x of Object.values(all).sort((a, b) => a.r.at(-1)[0] - b.r.at(-1)[0])) { if (JSON.stringify(all).length < ROOM) break; if (x !== e) x.r = x.r.map(q => q.slice(0, 4)); } // very much was played: the oldest ones keep only their numbers
    save("learn.runs", all); return {id, best:rec ? best : "", was:rec && was || 0};
  }
  const runsOf = (store, mode) => Object.entries(load("learn.runs", {})).filter(([, e]) => e.s === store && String(e.m) === String(mode) && e.r?.length).map(([id, e]) => ({id, ...e})).sort((a, b) => b.r.at(-1)[0] - a.r.at(-1)[0]);
  /* where it gets stuck: missed most often in the last rounds, or much slower than the others */
  function stuck(e, pre) {
    const m = new Map(), l = (e.r || []).map(x => logOf(x, pre)).filter(x => x.length); if (l.length < 2) return [];
    for (const log of l) { const mid = log.map(x => x[1]).sort((a, b) => a - b)[log.length >> 1] || 1; for (const [k, t, w] of log) { const o = m.get(k) || {k, bad:0, slow:0, n:0}; o.n++; if (w === "no" || w === "late") o.bad++; o.slow += t / mid; m.set(k, o); } }
    return [...m.values()].map(o => ({...o, slow:o.slow / o.n})).filter(o => o.bad || o.n > 1 && o.slow > 3).sort((a, b) => b.bad - a.bad || b.slow - a.slow).slice(0, 5);
  }
  function add(r) {
    const run = addRun(r); // before the round itself is in the list
    last = r; window.User?.ensure(); const now = Date.now(), today = dayOf(now), rounds = load("learn.rounds", []); rounds.push([now, r.store, r.mode, r.label, r.n, r.missed, Math.round(r.ms || 0), r.set, Math.round(r.med || 0), r.rate || 0, [r.type || "find", r.row && "order", r.road && "road", r.rush && "r" + r.rush, r.live && "live"].filter(Boolean).join(".")]); save("learn.rounds", rounds.slice(-KEEP));
    if (r.set === "due" || r.set === "short") return {say:r.missed ? "Gut, dass du es geprüft hast. Was falsch war, kommt bald wieder." : "Alles richtig! Durch Wiederholen bleibt es hängen.", kept:0, med:r.med};
    if (r.some) return {say:`${r.missed ? `${r.n - r.missed} von ${r.n} beim ersten Versuch.` : "Alles richtig!"} Punkte gibt es mit allen Fragen.`, kept:0, med:r.med}; // only some of the questions
    const was0 = worth(r.store, r.mode), had = was0?.now || 0, sets = setsNow(), e = sets[r.id] ||= {store:r.store, mode:r.mode, set:r.set, c:0, np:0, lv:0, best:0, keep:0}, own = e.p, was = e.best;
    Object.assign(e, {l:r.label, n:r.n, at:now}); if (r.type && r.type !== "find") e.type = r.type; if (r.row) e.row = 1; if (r.road) e.road = 1; if (r.sv !== undefined) e.sv = r.sv; if (r.terr !== undefined) e.terr = r.terr; if (r.rush) e.rush = r.rush; else delete e.rush; e.c++; e.best = Math.max(e.best, r.n - r.missed);
    const same = Object.values(sets).filter(o => o !== e && o.p && topic(o) === topic(e) && !o.row === !e.row), before = r.missed ? own : Math.max(own || 0, ...same.map(o => o.p)) || undefined; // the same with other options
    const gone = before ? today - dayOf(before) : 0; let say; const proof = !r.missed && was0?.p && was0.left <= 0 && counts(e); // it was due and still known: full points, and one day more until the next time
    if (proof) e.x = was0.extra + 1;
    if (!r.missed) {
      e.np++; e.p = now; e.top = Math.max(e.top || 0, e.hard || 0); /* badges keep what was earned */ e.hard = r.hard; e.of = CAP[lvOf(r.store, r.mode)]; e.show = r.show; e.keep = Math.max(e.keep, gone); if (r.ms && (!e.ms || r.ms < e.ms)) e.ms = Math.round(r.ms);
      for (const o of same) if (o.lv > (e.lv || 0)) { e.lv = o.lv; e.s = o.s; }
      if (!e.lv) { e.lv = 1; e.s = today; } else if (today - e.s >= GAP[e.lv]) { e.lv = Math.min(GAP.length - 1, e.lv + 1); e.s = today; }
      e.due = today + GAP[e.lv];
      for (const o of same) { o.lv = e.lv; o.s = e.s; o.due = e.due; }
      for (const o of Object.values(sets)) if (o !== e && o.p && (!e.row || o.row) && (topic(o) === topic(e) || r.set === "all" && topic(o, "all") === topic(e))) o.due = Math.max(o.due, e.due); // the whole map includes its parts, mixed includes in order
      say = !before || !own && !gone ? `Deine erste perfekte Runde hier. Schaffst du es ${inDays(GAP[e.lv])} noch mal?` : proof ? `Nach ${gone === 1 ? "einem Tag" : gone + " Tagen"} immer noch perfekt! Wieder volle Punkte, jetzt für ${was0.days + 1} ${was0.days ? "Tage" : "Tag"}.` : gone ? `Nach ${gone === 1 ? "einem Tag" : gone + " Tagen"} immer noch perfekt! Nächste Prüfung ${inDays(GAP[e.lv])}.` : `Wieder perfekt. Am besten bleibt es hängen, wenn du ${inDays(GAP[e.lv])} wiederkommst.`;
    } else {
      if (e.p) { e.lv = Math.max(1, e.lv - 1); e.s = today; e.due = today + 1; for (const o of same) { o.lv = e.lv; o.s = e.s; o.due = e.due; } }
      say = before && gone ? `${r.missed} vergessen nach ${gone === 1 ? "einem Tag" : gone + " Tagen"}. Das ist normal, und beim zweiten Mal geht es schneller.` : r.missed < 4 && r.n > 4 ? `Ganz knapp: Nur ${r.missed} ${r.missed === 1 ? "fehlte" : "fehlten"} zur perfekten Runde.` : was && e.best > was ? `Dein bisher bestes Ergebnis: ${e.best} von ${r.n} beim ersten Versuch.` : `${r.n - r.missed} von ${r.n} beim ersten Versuch. Mit jeder Runde werden es mehr.`;
    }
    save("learn.sets", sets); window.Sync?.touch(true); const w = worth(r.store, r.mode); return {say, kept:r.missed ? 0 : gone, gain:earn((w?.now || 0) - had), med:r.med, run};
  }

  /* ---- points: a perfect round with everything (not in order, not only a part) earns them. Without another one they lose value, the harder the sooner. [name, points, what is left of them, days]. Every round that proves it after that time adds one day ---- */
  const LEVELS = [null, ["Einsteiger", 1, .5, 7], ["Fortgeschritten", 3, 1.5, 5], ["Könner", 5, 2.5, 4], ["Profi", 15, 5, 2]], num = n => n.toLocaleString(document.documentElement.lang || "en");
  const counts = e => !e.row && (e.set === "all" || !!mapBy(e.store)?.lands && /^[A-Z]{2}$/.test(e.set)); // the whole quiz, all countries or those in Street View. A map of many countries (lands in the catalog): all cities of one country. e.x: days won by proving it
  function worth(store, mode, sets = load("learn.sets", {})) {
    const lv = mapBy(store)?.modes.find(o => String(o.id) === String(mode))?.lv; if (!lv) return null; const [name, max, low, least] = LEVELS[lv], own = Object.values(sets).filter(e => e.store === store && String(e.mode) === String(mode) && counts(e)), extra = Math.max(0, ...own.map(e => e.x || 0)), days = least + extra;
    const p = Math.max(0, ...own.map(e => e.p || 0)), left = days - (Date.now() - p) / 864e5; return {lv, name, max, days, extra, p, total:p ? max : 0, now:!p ? 0 : left > 0 ? max : low, left:Math.ceil(left)};
  }
  /* a whole lesson: every exercise in it was done without a mistake once. It is worth more than a quiz and never fades. As hard as the hardest quiz of the map */
  const SCHOOL = [0, 10, 20, 30, 50];
  /* Lessons that got something new everybody has to do. Who had finished one before gets half of its points until the new part is done, and is told so in yellow (profile.js). Every change that touches a score belongs here, the newest one last.
     maps: the keys of the lessons, t: what is new, say: why */
  const CHANGES = [{id:"write", maps:["argentina-phone", "brazil-phone", "brazil-states", "britain-roads", "finland-roads", "france-departments", "france-phone", "germany-phone", "germany-states", "indonesia-provinces", "ireland-roads", "italy-phone", "japan-phone", "japan-prefectures", "mexico-phone", "mexico-states", "peru-provinces", "philippines-provinces", "poland-roads", "russia-phone", "south-africa-phone", "spain-phone", "spain-provinces", "switzerland-cantons", "thailand-phone", "thailand-roads", "turkey-phone", "usa-phone", "usa-states", "vietnam-phone", "vietnam-phone-old", "vietnam-provinces", "world"], t:"Lektionen: Jetzt schreibst du die Antworten auch", say:"Erst klickst du, dann ist der Ort markiert und du schreibst seinen Namen oder seine Nummer. Nur was du aufschreiben kannst, hast du wirklich gelernt."},
    {id:"writeall", maps:["argentina-phone", "brazil-phone", "brazil-states", "britain-roads", "bulgaria-roads", "croatia-phone", "czechia-phone", "denmark-roads", "estonia-roads", "finland-roads", "france-departments", "germany-phone", "germany-states", "greece-phone", "hungary-roads", "iceland-roads", "indonesia-provinces", "italy-phone", "japan-phone", "japan-prefectures", "mexico-phone", "mexico-states", "new-zealand-roads", "nigeria-states", "philippines-provinces", "poland-roads", "portugal-phone", "romania-phone", "russia-phone", "serbia-phone", "slovakia-phone", "slovenia-phone", "south-africa-phone", "south-korea-phone", "spain-phone", "spain-provinces", "sweden-phone", "switzerland-cantons", "thailand-phone", "usa-states", "vietnam-phone", "vietnam-phone-old", "vietnam-provinces"], t:"Lektionen: Auch die großen Runden werden geschrieben", say:"Wo eine Lektion die ganze Karte auf einmal fragt, schreibst du die Antworten jetzt auch. Nur was du aufschreiben kannst, hast du wirklich gelernt."},
    {id:"wholemap", maps:["australia-clues", "france-departments", "indonesia-provinces", "peru-provinces", "philippines-provinces", "spain-provinces", "turkey-phone", "usa-phone", "usa-plates", "usa-states"], t:"Lektionen: am Ende die ganze Karte auf einmal", say:"Nach dem letzten Teil kommt die ganze Karte dran, alles in einer Runde. Erst dann kannst du sie wirklich."},
    {id:"parts", maps:["brazil-states", "ecuador-roads", "france-departments", "germany-districts", "indonesia-kabupaten", "indonesia-provinces", "mexico-states", "nigeria-states", "norway-highways", "paraguay-roads", "peru-provinces", "philippines-provinces", "russia-phone", "south-africa-highways", "spain-provinces", "usa-highways", "usa-plates", "usa-states", "world"], t:"Lektionen: Teile und Straßen werden auch geschrieben", say:"Was eine Folie erklärt, übst du jetzt gleich dort: die erste Ziffer in Russland, die Teile der USA, die Nummern der Straßen. Erst klickst du, dann schreibst du."}], revs = (m, l = CHANGES) => l.filter(c => c.maps.includes(m.key)).length;
  const renewed = () => CHANGES.map((c, i) => ({...c, open:window.LEARN_CATALOG.maps.filter(m => c.maps.includes(m.key) && lesson(m).again > revs(m, CHANGES.slice(i + 1)))})).filter(c => c.open.length);
  function lesson(m) { const lv = Math.max(...m.modes.map(o => o.lv)), path = load("learn.path", null), p = load(m.store + ".lesson", {}).done || load(m.store + ".steps", {}).done || (path?.map === m.key && path.of && path.got === path.of ? path.at : 0); const v = load(m.store + ".lesson", {}).v || load(m.store + ".steps", {}).v || 0, again = p ? Math.max(0, revs(m) - v) : 0; return {lv, max:SCHOOL[lv], p, again, total:p ? SCHOOL[lv] : 0, now:!p ? 0 : again ? SCHOOL[lv] / 2 : SCHOOL[lv]}; } // again: how many changes are not done yet
  function learned(store, kind, [got, of]) { // writes down that the lesson is complete, gives back the points. kind: where the page keeps its lesson
    const m = mapBy(store), o = load(store + "." + kind, {}); if (!m || !of) return 0; if (got < of) { const p = !o.done && lesson(m).p; if (p) { o.done = p; save(store + "." + kind, o); } return 0; } /* complete before lessons had points: only the path says so, and the next exercise writes over it */ const was = lesson(m), had = o.done ? was.now : 0; if (o.done && !was.again) return 0; o.done ||= Date.now(); o.v = revs(m); save(store + "." + kind, o); window.Sync?.touch(true); return was.max - had;
  }
  const RANK = ['<path d="M5 15l7-6 7 6"/>', '<path d="M5 11l7-6 7 6M5 19l7-6 7 6"/>', '<path d="M5 9l7-5.500 7 5.500M5 15l7-5.500 7 5.500M5 21l7-5.500 7 5.500"/>', '<path class="f" d="M3 7l4.500 4L12 4l4.500 7L21 7l-2 12H5z"/>'], rank = lv => `<svg viewBox="0 0 24 24" aria-hidden="true">${RANK[lv - 1]}</svg>`;
  const pts = n => n === 1 ? "1 Punkt" : `${num(n)} Punkte`;
  function badge(store, mode) { // the label of a quiz: how hard, how many points, whether they are earned. The words are in the tooltip
    const w = worth(store, mode); if (!w) return ""; const say = !w.p ? `${w.name}: ${pts(w.max)} für eine perfekte Runde mit allem` : w.left > 0 ? `${w.name}: ${pts(w.max)} verdient. Voller Wert noch für ${plural(w.left, "Tag")}` : `${w.name}: Jetzt noch ${num(w.now)} von ${num(w.max)} Punkten wert. Eine perfekte Runde holt sie zurück`;
    return `<span class="lvb l${w.lv}${w.p ? " got" : ""}${w.p && w.left <= 0 ? " low" : ""}" role="img" title="${say}" aria-label="${say}">${rank(w.lv)}<b>${w.max}</b></span>`;
  }

  /* ---- how useful a view is for GeoGuessr (use.js, made from the plan): three bars and a word, the reason comes when one points at it or taps it. Without mode: the best view of the map ---- */
  const USE = [null, "Extra", "Nützlich", "Wichtig"], useOf = (m, mode) => { const l = window.LEARN_USE?.[m?.key], o = l && (mode === undefined ? m.modes.reduce((a, b) => l[b.id][0] > l[a.id][0] ? b : a) : m.modes.find(o => String(o.id) === String(mode))); return o && l[o.id] ? {u:l[o.id][0], why:l[o.id][1], o} : null; }, useful = m => useOf(m)?.u || 0;
  function useMark(m, mode) { const x = useOf(m, mode); if (!x) return ""; const part = mode === undefined && m.modes.length > 1 ? x.o.label : ""; return `<button type="button" class="use u${x.u}" data-why="${esc(x.why)}"${part ? ` data-part="${esc(part)}"` : ""} aria-label="${USE[x.u]}: ${part ? `${esc(part)}. ` : ""}${esc(x.why)}"><svg viewBox="0 0 16 14" aria-hidden="true"><path d="M1 9h3.500v4H1z"/><path d="M6.250 5h3.500v8h-3.500z"/><path d="M11.500 1H15v12h-3.500z"/></svg><b>${USE[x.u]}</b></button>`; }
  const byUse = l => l.map((m, i) => [m, i]).sort((a, b) => useful(b[0]) - useful(a[0]) || a[1] - b[1]).map(x => x[0]), starts = () => (window.LEARN_CATALOG?.start || []).map(v => { const [k, id] = v.split("/"), m = window.LEARN_CATALOG.maps.find(m => m.key === k); return m && {m, o:m.modes.find(o => String(o.id) === id) || m.modes[0]}; }).filter(Boolean);
  { let at = null, tip = null; const off = () => { if (!at) return; at.removeAttribute("aria-describedby"); at = null; tip.classList.remove("on"); };
    const on = b => { if (at === b) return; off(); at = b; if (!tip) { tip = document.createElement("div"); tip.id = "usetip"; tip.setAttribute("role", "tooltip"); } (b.closest("dialog") || document.body).append(tip); /* a window lies above everything else */
      tip.innerHTML = `<b>${b.dataset.part ? `${esc(b.dataset.part)}: ` : ""}${esc(b.querySelector("b").textContent)}</b> ${esc(b.dataset.why)}`; const r = b.getBoundingClientRect(), W = document.documentElement.clientWidth, w = tip.offsetWidth, h = tip.offsetHeight, over = r.top - h - 8; tip.style.left = `${Math.max(8, Math.min(r.left - 10, W - w - 8))}px`; tip.style.top = `${over > 8 ? over : r.bottom + 8}px`; tip.classList.add("on"); b.setAttribute("aria-describedby", "usetip"); };
    addEventListener("click", e => { const b = e.target.closest?.(".use"); if (!b) return off(); e.preventDefault(); e.stopPropagation(); if (at === b && e.pointerType !== "mouse") off(); else on(b); }, true); // a tap on it is no tap on what lies around it
    addEventListener("pointerover", e => { if (e.pointerType !== "mouse") return; const b = e.target.closest?.(".use"); if (b) on(b); else if (at && document.activeElement !== at) off(); }); addEventListener("keydown", e => { if (e.key === "Escape" && at) { off(); e.stopPropagation(); e.preventDefault(); } }, true); addEventListener("scroll", off, true); addEventListener("resize", off); addEventListener("focusin", e => { if (at && e.target !== at) off(); }); }

  /* ---- likes. Each map can be played in several ways (3 digits, Name it, ...), each has a like of its own. The heart of the map is as strong as the part of them that is liked. What was never played does not count ---- */
  const HEART = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20.500C5.500 15.800 2.800 12.400 2.800 8.900a4.900 4.900 0 0 1 9.200-2.400 4.900 4.900 0 0 1 9.200 2.400c0 3.500-2.700 6.900-9.200 11.600z"/></svg>', likes = () => load("learn.likes", {});
  function like(store, way, on) { const all = likes(), m = all[store] ||= {}, now = Date.now(), e = m[way]; if (e && on === undefined) return; m[way] = [e?.[0] || now, on ? 1 : 0, now]; save("learn.likes", all); }
  const liked = store => { const a = Object.values(likes()[store] || {}), n = a.filter(e => e[1]).length; return {n, of:a.length, share:n ? n / a.length : 0}; };
  function heart(store) { const {n, of, share} = liked(store); if (!n) return ""; const say = n === of ? "Gefällt dir" : `Dir gefallen ${n} von ${of} Spielarten, die du gespielt hast`; return `<span class="heart" role="img" title="${say}" aria-label="${say}" style="--l:${share.toFixed(2)}">${HEART}</span>`; }
  const likeButton = (store, way) => { const on = !!likes()[store]?.[way]?.[1]; return `<button class="like" data-like="${esc(store)}|${esc(way)}" aria-pressed="${on}" aria-label="Gefällt mir" title="${on ? "Gefällt mir nicht mehr" : "Gefällt mir"}">${HEART}</button>`; };
  const wayOf = (mode, type) => `${mode}.${type || "find"}`, rate = (store, mode, type) => { const w = wayOf(mode, type); like(store, w); return likeButton(store, w); }; // for the result: from now on this way counts as played
  document.addEventListener("click", e => { const b = e.target.closest?.("[data-like]"); if (!b) return; const i = b.dataset.like.indexOf("|"), on = b.getAttribute("aria-pressed") !== "true"; like(b.dataset.like.slice(0, i), b.dataset.like.slice(i + 1), on); b.setAttribute("aria-pressed", on); b.title = on ? "Gefällt mir nicht mehr" : "Gefällt mir"; if (on) b.classList.add("pop"); document.dispatchEvent(new Event("liked")); });

  /* ---- milestones: what was reached, and when. Only what somebody really knows or did counts, nothing can be lost again. A quiz that was perfect with everything is one of its own ---- */
  const MARKS = {areas:[[10, 25, 50, 100, 250, 500, 1000, 2500, 5000], n => `${num(n)} Gebiete gelernt`], perfect:[[1, 10, 25, 50, 100, 250, 500, 1000], n => n === 1 ? "Erste perfekte Runde" : `${num(n)} perfekte Runden`], stars:[[10, 25, 50, 100, 250, 500, 1000, 2000], n => `${num(n)} Sterne`], points:[[10, 25, 50, 100, 200, 400], n => `${num(n)} Punkte`], memory:[[7, 30, 90, 180, 365], n => `Nach ${n} Tagen noch perfekt`], answers:[[100, 1000, 5000, 10000, 25000, 50000, 100000], n => `${num(n)} Antworten`]};
  const starsIn = store => ["lesson", "steps"].reduce((s, k) => { const o = load(store + "." + k, {}), a = {...Object.fromEntries(Object.keys(o.did || {}).map(q => [q, 3])), ...o.stars}; return s + Object.values(a).reduce((x, y) => x + (+y || 0), 0); }, 0);
  function tally(m = load("learn.marks", {})) { // how much there is of everything. m: the milestones so far, some kinds of cosmetics.js count them
    const maps = window.LEARN_CATALOG?.maps || [], sets = load("learn.sets", {}), own = Object.values(sets).filter(e => mapBy(e.store)), sum = (l, f) => l.reduce((s, x) => s + f(x), 0);
    return {areas:sum(maps, m => Object.values(overallOf(m.store)).filter(v => v >= 3).length), perfect:sum(own, e => counts(e) && e.np || 0), stars:sum(maps, m => starsIn(m.store)), points:sum(maps, m => lesson(m).total + sum(m.modes, o => worth(m.store, o.id, sets)?.total || 0)), memory:Math.max(0, ...own.map(e => e.keep || 0)), answers:sum(Object.values(load("learn.log", {})), v => v || 0), ...window.Cosmetics?.counts(m, own)};
  }
  function marks(quiet) { // writes down what is new and gives it back, the best first. quiet: it was reached before anybody counted it
    if (!window.LEARN_CATALOG) return []; const old = load("learn.marks", null), m = {...old}, now = Date.now(), fresh = [], sets = load("learn.sets", {}), own = Object.values(sets).filter(e => mapBy(e.store)), once = own.every(e => !e.p || e.np === 1) && own.filter(e => e.p).map(e => e.p).sort((a, b) => a - b); let n = 0; const days = Object.entries(load("learn.log", {})).sort().map(([d, v]) => [n += v || 0, d]);
    const before = {perfect:n => once && once[n - 1] || 0, answers:n => { const d = days.find(d => d[0] >= n); return d ? new Date(d[1] + "T12:00").getTime() : 0; }}; // dates that can still be told
    for (const map of window.LEARN_CATALOG.maps) for (const o of map.modes) { const id = `quiz:${map.store}:${o.id}`, w = !(id in m) && worth(map.store, o.id, sets); if (w && w.p) { m[id] = old && !quiet ? now : own.some(e => e.p === w.p && e.np === 1) ? w.p : 0; fresh.push(id); } }
    window.Cosmetics?.notice(m, own, old && !quiet ? now : 0); const t = tally(m); for (const k in m) if (k.startsWith("land:") && !(k in {...old})) fresh.push(k);
    for (const k in MARKS) for (const n of [...MARKS[k][0]].reverse()) if (n <= t[k] && !(k + ":" + n in m)) { m[k + ":" + n] = old && !quiet ? now : before[k]?.(n) || 0; fresh.push(k + ":" + n); }
    if (!old || Object.keys(m).length > Object.keys(old).length) try { localStorage.setItem("learn.marks", JSON.stringify(m)); if (fresh.length) window.Sync?.touch(); } catch {} return old ? fresh : [];
  }
  const markText = id => { const [k, a, b] = id.split(":"); if (k !== "quiz") return MARKS[k]?.[1](+a || a); const m = mapBy(a), o = m?.modes.find(o => String(o.id) === b); return o && `${nameOf(m)}${m.modes.length > 1 ? `, ${o.label}` : ""}`; };
  const MEDAL = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7.500 3l3 6M16.500 3l-3 6" fill="none" stroke="currentColor" stroke-width="2.600" stroke-linecap="round"/><circle cx="12" cy="15" r="6.500" fill="currentColor"/><path d="M12 11.400l1.100 2.300 2.500.3-1.800 1.700.4 2.500-2.200-1.200-2.200 1.200.4-2.500-1.800-1.700 2.500-.3z" fill="#fff"/></svg>';
  const markLine = () => { const fresh = marks(), id = fresh[0], badges = window.Cosmetics?.line(fresh); return badges ? badges : id ? `<p class="mark-new">${MEDAL}<span><small>Meilenstein</small><b>${esc(id.startsWith("quiz") ? `${markText(id)}: komplett` : markText(id))}</b></span></p>` : ""; }; // for the end of a round
  document.readyState === "loading" ? addEventListener("DOMContentLoaded", () => load("learn.marks", null) || marks()) : load("learn.marks", null) || marks();

  const good = () => { const s = setsNow(); return Object.entries(s).filter(([k, e]) => e.p && !(e.row && s[k.replace(/\.order$/, "")]?.p)).map(([, e]) => e); }; // perfect ones. In order says less than mixed, so it is only there on its own
  /* what is worth showing again. The whole map comes before its parts, never two of the same map */
  function kept() { // one entry for everything one knows: the last perfect round of it, with the options it was played with
    const m = new Map(); for (const e of Object.values(setsNow())) { if (!e.p) continue; const k = topic(e), o = m.get(k); if (!o || !e.row && o.row) m.set(k, {...e}); else if (!e.row === !o.row) m.set(k, {...(e.p > o.p ? e : o), due:Math.max(e.due, o.due)}); }
    return [...m.values()].filter(e => { const w = e.set !== "all" && m.get(topic(e, "all")); return !w || w.row && !e.row; });
  }
  const again = (store, mode) => { const t = dayOf(Date.now()); return kept().filter(e => e.due <= t && e.store === store && String(e.mode) === String(mode)); }; // all that is due on one map, for the signs in "Choose a quiz"
  function dueSign(b, on) { // the same sign on the button of a level, its tooltip says what it means
    b.dataset.say ??= b.title; b.classList.toggle("due", on); const key = / \([A-Z0-9]\)$/.exec(b.dataset.say)?.[0] || ""; b.title = on ? `Kannst du es noch fehlerfrei? Hier ist eine perfekte Runde wieder fällig${key}` : b.dataset.say;
  }
  const due = () => { const t = dayOf(Date.now()), seen = new Set(); return kept().filter(e => e.due <= t).sort((a, b) => (b.set === "all") - (a.set === "all") || a.p - b.p).filter(e => { const k = e.store; return !seen.has(k) && seen.add(k); }).sort((a, b) => a.p - b.p); };
  const optsOf = e => mapBy(e.store)?.country !== "Welt" ? "" : `&sv=${+!!e.sv}&terr=${+!!e.terr}`; // which countries were asked: exactly those again, not what is chosen now
  const link = (e, shared) => `?mode=${encodeURIComponent(e.mode)}&set=${encodeURIComponent(e.set)}${e.type ? "&type=" + e.type : ""}${e.row ? "&order" : ""}${e.rush ? "&rush=" + e.rush : ""}${e.some ? "&n=" + e.some : ""}${optsOf(e)}${shared && e.show !== undefined ? "&show=" + e.show : ""}&view=${e.road ? "road" : "code"}&quiz`; // the page shows what will be asked, the clock starts with the button
  const mapBy = store => window.LEARN_CATALOG?.maps.find(m => m.store === store), nameOf = m => `${m.country}: ${m.topic}`;

  /* ---- how hard a quiz is: the level of the quiz (lv in the catalog) is the scale. Beginner goes up to 4, Intermediate to 6, Advanced to 8, Pro to 10 (CAP), a normal mixed round is about the middle (BASE). What makes it harder fills the rest, so an easy quiz never gets a high number, and only hard choices reach the end. A part of a Pro quiz (part) is much easier than the whole. Always shown together with the level: "4/4" alone reads like 4 right answers ----
     o: {type, row, road, n, lv, part, off (helps on the map that are switched off), on (extra helps), rush (time limit: 1 easy to 3 hard)} */
  const TYPE = {shape:1, towns:1, split:1}, CAP = [10, 4, 6, 8, 10], BASE = [3, 2, 3, 4, 6], STEP = [1, .5, .75, 1, 1], within = (n, lv) => Math.max(1, Math.min(CAP[lv || 0], Math.floor(n))), lvOf = (store, mode) => mapBy(store)?.modes.find(o => String(o.id) === String(mode))?.lv || 0, hardness = o => { const lv = o.lv || 0, t = (o.type || "find").replace(/w$/, ""), written = /.w$/.test(o.type || "") && o.type !== "w";
    const more = (TYPE[t] || 0) + (written ? (t === "name" ? 3 : 2) : 0) + (o.road ? 2 : 0) + (o.n > 100 ? 2 : o.n > 30 ? 1 : 0) + (o.off || 0) + (o.rush || 0), less = (t === "name" ? 1 : 0) + (o.row ? lv > 3 ? 2 : 1 : 0) + (o.on || 0);
    return within((o.part ? Math.min(4, BASE[lv]) : BASE[lv]) + more * STEP[lv] - less, lv); };
  /* the options that make a round hard, the strongest first: they stand out in the shared picture. q: the round, lv: its level, name: its kind of question, rush: 1 to 3, how tight the time is */
  const hotOf = (q, lv, name, rush) => [q.road && "Straßenkarte", /.w$/.test(q.type || "") && q.type !== "w" && name, lv > 3 && !q.row && "Gemischt", rush > 1 && window.Round.tag(q.rush)].filter(Boolean);
  /* a saved round. e.of: it was counted on this scale. Older ones began at 3 on every level, before LEVELLED without the level of the quiz */
  const LEVELLED = Date.parse("2026-12-29T03:57Z"), hardBy = e => { const lv = lvOf(e.store, e.mode); if (!e.hard || e.of) return e.hard ? within(e.hard, lv) : 0; if (lv && lv < 3) return within(BASE[lv] + (e.hard - 3) * (e.hard > 3 ? STEP[lv] : 1), lv);
    return within(e.hard + (e.p > LEVELLED || lv < 3 ? 0 : (lv > 3 && counts({...e, row:0}) ? 3 : 1) - (e.row && lv > 3 ? 1 : 0)), lv); };
  const heat = i => `hsl(${Math.round(145 - i * 15.5)} 68% 45%)`, meter = (n, lv, word) => { const of = CAP[lv || 0], name = lv ? LEVELS[lv][0] : ""; return `<span class="diff" title="Schwierigkeit: ${name} ${n} von ${of}">${word ? "<i>Schwierigkeit</i>" : ""}${name ? `<em>${name}</em>` : ""}<b>${n}</b><small>/${of}</small><svg viewBox="0 0 ${of * 6 - 2} 16" width="${of * 6 - 2}" height="16" aria-hidden="true">${Array.from({length:of}, (_, i) => { const h = 5 + i * 9 / (of - 1); return `<rect x="${i * 6}" y="${(16 - h).toFixed(1)}" width="4" height="${h.toFixed(1)}" rx="1"${i < n ? ` fill="${heat(i)}"` : ""}/>`; }).join("")}</svg></span>`; };
  const meterText = (n, lv) => `${lv ? `${lv > 3 ? "👑 " : ""}${LEVELS[lv][0]} ` : ""}${n}/${CAP[lv || 0]} ${"🟩🟩🟩🟨🟨🟨🟧🟧🟥🟥".match(/./gu).slice(0, CAP[lv || 0]).map((c, i) => i < n ? c : "⬛").join("")}`; // the same in a message

  /* the helps of a shared quiz: ?show=keep,cities. What changes the questions has a short form of its own: ?sv=0. usual: how those are when the address says nothing, only for the page of a view */
  const shownBy = (ks, usual = {}) => { const q = asked(), v = q.get("show"), o = v === null ? EXACT ? {...usual} : {} : Object.fromEntries(ks.map(k => [k, v.split(",").includes(k)])); for (const k in usual) if (q.has(k)) o[k] = q.get(k) !== "0"; return o; };

  /* ---- the picture: 1200 x 630, always the same look, made in the browser ---- */
  const W = 1200, H = 630, FONT = 'Nunito,"Segoe UI",system-ui,-apple-system,Roboto,sans-serif', C = {bg:"#171235", card:"#2a2162", ink:"#f7f5ff", soft:"#bcb5ea", plain:"#4a4090", line:"#130f2d", good:"#7bd347", gold:"#ffc628", bad:"#ff7d8a"};
  function solid(css) { const p = document.createElement("i"); p.style.cssText = "display:none"; p.style.color = css; document.body.append(p); const c = getComputedStyle(p).color; p.remove(); return c; } // colors of the page may be written with variables
  function closer(paths, fit) { // a round about a small part: the picture shows that part
    const v = [1e9, 1e9, -1e9, -1e9]; for (const p of paths) { const q = p.match(/-?[\d.]+/g).map(Number); for (let i = 0; i + 1 < q.length; i += 2) { v[0] = Math.min(v[0], q[i]); v[1] = Math.min(v[1], q[i + 1]); v[2] = Math.max(v[2], q[i]); v[3] = Math.max(v[3], q[i + 1]); } }
    const w = v[2] - v[0], h = v[3] - v[1], W = fit[2] - fit[0], H = fit[3] - fit[1]; if (w > W * .6 || h > H * .6) return fit; return [v[0] - w * .2, v[1] - h * .2, v[2] + w * .2, v[3] + h * .2];
  }
  function pen(cv) {
    const g = cv.getContext("2d"); return {g,
      text(t, x, y, size, col, o = {}) { let s = size; do g.font = `${o.w > 650 ? "italic" : ""} ${o.w > 650 ? 900 : o.w || 500} ${s}px ${FONT}`; while (o.max && g.measureText(t).width > o.max && --s > 12); if (o.max && g.measureText(t).width > o.max) { while (t && g.measureText(t + "…").width > o.max) t = t.slice(0, -1); t = t.trimEnd() + "…"; } /* never over the edge */ g.fillStyle = col; g.textAlign = o.align || "left"; g.fillText(t, x, y); return g.measureText(t).width; },
      /* at most n lines of the width max, the last one takes what is left */
      lines(t, x, y, size, col, o, n = 2, high = size * 1.2) { g.font = `${o.w || 500} ${size}px ${FONT}`; const l = [""]; for (const w of t.split(" ")) { const s = l.at(-1) ? l.at(-1) + " " + w : w; if (l.at(-1) && l.length < n && g.measureText(s).width > o.max) l.push(w); else l[l.length - 1] = s; } l.forEach((s, i) => this.text(s, x, y + i * high, size, col, o)); },
      box(x, y, w, h, r, col) { g.beginPath(); g.roundRect(x, y, w, h, r); g.fillStyle = col; g.fill(); },
      star(x, y, r, col) { g.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, q = i % 2 ? r * .46 : r; g.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } g.closePath(); g.fillStyle = col; g.fill(); },
      /* m: {fit:[x0,y0,x1,y1], near:[paths of the round], land:"path", shapes:[[path, color or "", missed]], lines:true for roads, road: the round was on the road map} */
      map(m, x, y, w, h) {
        const [a, b, c, d] = m.near ? closer(m.near, m.fit) : m.fit, s = Math.min(w / (c - a), h / (d - b)); g.save(); g.beginPath(); g.roundRect(x - 12, y - 12, w + 24, h + 24, 14); g.clip(); g.translate(x + (w - (c - a) * s) / 2 - a * s, y + (h - (d - b) * s) / 2 - b * s); g.scale(s, s); g.lineJoin = g.lineCap = "round";
        if (m.road) { this.road(m, s, x + (w - (c - a) * s) / 2 - a * s, y + (h - (d - b) * s) / 2 - b * s, x, y, w, h); return g.restore(); }
        if (m.land) { const p = new Path2D(m.land); g.fillStyle = C.plain; g.fill(p, "evenodd"); }
        const draw = (p, col, miss) => { if (m.lines) { g.strokeStyle = miss ? C.bad : col || "#6d60c9"; g.lineWidth = (col || miss ? 4.5 : 1.6) / s; return g.stroke(p); } g.fillStyle = miss ? C.card : col || C.plain; g.fill(p, "evenodd"); g.strokeStyle = miss ? C.bad : C.line; g.lineWidth = (miss ? 3 : 1) / s; g.stroke(p); };
        const all = m.shapes.map(q => [new Path2D(q[0]), q[1], q[2]]); for (const q of all) if (!q[2]) draw(...q); for (const q of all) if (q[2]) draw(...q); g.restore(); // the missed ones on top, so that their outline is whole
      },
      /* the road map, small and without names. m.road: {land, own, lakes, rivers, lines, roads: paths, dots: the places are points} */
      road(m, s, X, Y, x, y, w, h) {
        const r = m.road, v = [x - 12, y - 12, x + w + 12, y + h + 12].map((q, i) => (q - (i % 2 ? Y : X)) / s), all = [...((r.land || "") + r.own).matchAll(/M[^M]+/g)].map(q => (q[0].match(/-?[\d.]+/g) || []).map(Number)), e = [1e9, 1e9, -1e9, -1e9], cut = [0, 0, 0, 0];
        for (const q of all) for (let i = 0; i + 1 < q.length; i += 2) for (const k of [0, 1]) { e[k] = Math.min(e[k], q[i + k]); e[k + 2] = Math.max(e[k + 2], q[i + k]); }
        for (const q of all) for (let i = 0; i + 3 < q.length; i += 2) for (let k = 0; k < 4; k++) { const n = k % 2; if (Math.abs(q[i + n] - e[k]) < .3 && Math.abs(q[i + 2 + n] - e[k]) < .3) cut[k] += Math.abs(q[i + 2 + 1 - n] - q[i + 1 - n]); }
        for (let k = 0; k < 4; k++) if (cut[k] > (k % 2 ? e[2] - e[0] : e[3] - e[1]) * .08) v[k] = k < 2 ? Math.max(v[k], e[k]) : Math.min(v[k], e[k]); // where the data ends in a straight line, the picture ends too
        g.beginPath(); g.roundRect(v[0], v[1], v[2] - v[0], v[3] - v[1], 14 / s); g.clip(); g.fillStyle = "#8fd8ea"; g.fillRect(v[0], v[1], v[2] - v[0], v[3] - v[1]);
        const fill = (d, col, rule = "evenodd") => { if (d) { g.fillStyle = col; g.fill(new Path2D(d), rule); } }, line = (d, col, n) => { if (d) { g.strokeStyle = col; g.lineWidth = n / s; g.stroke(new Path2D(d)); } };
        fill(r.land, "#e4dfd2"); line(r.land, "#8d9098", .7); fill(r.own, "#fbf8f0", "nonzero"); /* areas may overlap, that is no hole */ fill(r.lakes, "#8fd8ea"); line(r.rivers, "#7cc9de", .7); line(r.lines, "#b9bbc2", .7);
        if (r.dots || m.shapes.filter(q => q[1]).length < m.shapes.length * .7) { g.globalAlpha = r.dots ? 1 : .4; for (const [d, col, no] of m.shapes) if (col && !no) fill(d, col); g.globalAlpha = 1; } // a part of the map: which one
        line(r.roads, "#f2a93b", .9); for (const [d, , no] of m.shapes) if (no) { g.globalAlpha = .5; fill(d, "#ee5253"); g.globalAlpha = 1; line(d, "#d92f3e", 2.5); }
      }};
  }
  const sheet = () => { const cv = document.createElement("canvas"); cv.width = W; cv.height = H; const p = pen(cv); p.box(0, 0, W, H, 0, C.bg); return [cv, p]; };
  const foot = p => p.text(SITE.at.replace(/^https?:\/\/|\/$/g, ""), W - 48, H - 34, 19, C.soft, {align:"right"});
  const tiles = (p, l, x, y, w) => l.forEach(([v, t], i) => { const q = (w - (l.length - 1) * 14) / l.length, X = x + i * (q + 14); p.box(X, y, q, 104, 16, C.card); p.text(v, X + 20, y + 54, 40, C.ink, {w:700, max:q - 40}); p.text(t, X + 20, y + 84, 19, C.soft, {max:q - 40}); });
  const HUES = {ok:C.good, hint:C.gold, no:C.bad, late:"#ff9238"};
  function wheel(p, x, y, r, log) { // every question is a ray, as on the screen with the result (round.js)
    const g = p.g; g.save(); g.translate(x, y); g.scale(r / 100, r / 100); for (const [a, b, i, o, k] of window.Round.rays(log)) { g.beginPath(); g.arc(0, 0, o, a, b); g.arc(0, 0, i, b, a, true); g.closePath(); g.fillStyle = HUES[k]; g.fill(); } g.restore();
  }
  function level(p, lv, word, x, y) { // the sign of the level, as in the list of quizzes. Returns how much room it takes
    const g = p.g, col = ["#4bd6a0", "#5cb6ff", "#c09cff", C.gold][lv - 1], ink = "#17103a"; g.font = `italic 900 19px ${FONT}`; const w = g.measureText(word).width + 48; p.box(x, y, w, 31, 9, col);
    g.save(); g.translate(x + 9, y + 4); g.scale(.96, .96); g.lineWidth = 3; g.lineCap = g.lineJoin = "round"; g.strokeStyle = g.fillStyle = ink; const d = new Path2D(RANK[lv - 1].match(/ d="([^"]+)"/)[1]); lv > 3 ? g.fill(d) : g.stroke(d); g.restore();
    p.text(word, x + 37, y + 22, 19, ink, {w:800}); return w + 14;
  }
  /* one quiz. o: {title, lv: level 1 to 4, tags:[], hot: those of them that make it hard, n, missed, ms, note, log, map, duel: how it ended, from Duel.tale} */
  function quizCard(o) {
    const [cv, p] = sheet(), x = 560, w = W - x - 48, best = !o.missed; p.box(36, 36, 488, H - 72, 26, C.card); p.map(o.map, 60, 60, 440, H - 120);
    p.text(o.title, x, 92, 44, C.ink, {w:700, max:w}); const lv = o.lv && LEVELS[o.lv], at0 = lv ? level(p, o.lv, lv[0], x, 107) : 0; let at1 = at0; const hot = []; for (const t of o.hot || []) { p.g.font = `italic 900 19px ${FONT}`; const n = p.g.measureText(t).width + 28; if (at1 + n > w) break; hot.push(t); p.box(x + at1, 107, n, 31, 9, "#ff8a5c"); p.text(t, x + at1 + 14, 129, 19, "#17103a", {w:800}); at1 += n + 10; }
    const rest = o.tags.filter(t => t && !hot.includes(t)).join("  ·  "); if (hot.length) p.text(rest, x, 158, 17, C.soft, {max:w - (o.log?.length ? 170 : 0)}); else p.text(rest, x + at0, 130, 23, C.soft, {max:w - at0});
    const d = o.duel; if (d) { // the score stands where a round alone says how good it was
      p.text(d.head, x, hot.length ? 200 : 192, hot.length ? 36 : 42, d.w > 0 ? C.gold : C.ink, {w:800, max:w - (o.log?.length ? 190 : 0)}); let at = x; [["Ich", d.me, d.w > 0], [d.name, d.foe, d.w < 0]].forEach(([who, [n, t], on], i) => { if (i) at += p.text(":", at, 258, 50, C.soft, {w:600}) + 20; at += Math.max(p.text(String(n), at, 262, 66, on ? C.good : C.ink, {w:800}), p.text(`${who}  ${t}`, at, 294, 21, C.soft, {max:170})) + 20; });
    } else if (best) { p.star(x + 38, 236, 40, C.gold); p.text("Perfekte Runde", x + 96, 256, 58, C.gold, {w:800, max:w - (o.log?.length ? 280 : 96)}); } else p.text(`${Math.floor((o.n - o.missed) / o.n * 100)}%`, x, 246, 92, C.good, {w:800});
    if (!best && !d) p.text("beim ersten Versuch richtig", x, 288, 24, C.soft); if (o.log?.length) wheel(p, x + w - 82, 224, 80, o.log);
    tiles(p, [[`${o.n - o.missed} von ${o.n}`, "beim ersten Versuch"], ...(o.ms && !d ? [[time(o.ms), "Zeit"]] : []), ...(o.med ? [[window.Round.secs(o.med), "Median pro Frage"]] : []), ...(o.kept ? [[plural(o.kept, "Tag"), "gemerkt"]] : [])], x, 318, w);
    if (o.hard) { const Y = 486, of = CAP[o.lv || 0]; p.text(lv ? `Schwierigkeit: ${lv[0]}` : "Schwierigkeit", x, Y - 24, 19, C.soft, {max:270}); let X = x + p.text(String(o.hard), x, Y + 22, 44, C.ink, {w:800}) + 4; X += p.text(`/${of}`, X, Y + 22, 26, C.soft, {w:800}) + 12; for (let i = 0; i < of; i++) { const h = 14 + i * 21 / (of - 1); p.box(X + i * 15, Y + 22 - h, 11, h, 3, i < o.hard ? heat(i) : C.plain); } }
    p.text(o.note || d?.ask || (best ? "Schaffst du das auch?" : "Schaffst du mehr?"), o.hard ? x + 290 : x, o.hard ? 500 : 486, 27, C.ink, {w:600, max:o.hard ? w - 290 : w}); foot(p); return cv;
  }
  /* everything. o: {stats:[[value, text]], maps:[{fit, shapes, name, star}], week:[numbers]} */
  function profileCard(o) {
    const [cv, p] = sheet(); p.text("Mein Kartenwissen", 48, 94, 50, C.ink, {w:800}); p.text("Lernkarten für GeoGuessr", 48, 130, 23, C.soft); tiles(p, o.stats, 48, 166, W - 96); if (o.face) { p.g.save(); p.g.beginPath(); p.g.roundRect(W - 152, 38, 104, 104, 24); p.g.clip(); p.g.drawImage(o.face, W - 152, 38, 104, 104); p.g.restore(); }
    const l = o.maps.slice(0, 6), c = Math.max(4, l.length), q = (W - 96 - (c - 1) * 14) / c; l.forEach((m, i) => { const x = 48 + i * (q + 14); p.box(x, 296, q, 256, 16, C.card); p.map(m, x + 14, 310, q - 28, 134); if (m.star) p.star(x + q - 24, 322, 13, C.gold); p.text(m.name, x + q / 2, 476, 22, C.ink, {w:700, align:"center", max:q - 20}); p.lines(m.sub, x + q / 2, 500, 15, C.soft, {align:"center", max:q - 20}); p.text(m.of, x + q / 2, 538, 15, C.soft, {align:"center", max:q - 20}); });
    foot(p); return cv;
  }

  /* the quiz of the day: medal and points, nothing about the questions. o: {no, p: points, m: "3210…", medal: [least, id, name], row: days in a row, dare: the challenge} */
  function dailyCard(o) {
    const [cv, p] = sheet(), HUE = {platinum:"#bfe6ff", gold:C.gold, silver:"#cfd4e2", bronze:"#e0975a", none:C.plain}[o.medal[1]], g = p.g; p.box(36, 36, 488, H - 72, 26, C.card);
    g.save(); g.translate(280, 285); g.beginPath(); for (let i = 0; i < 6; i++) g.lineTo(Math.sin(i * Math.PI / 3) * 170, -Math.cos(i * Math.PI / 3) * 180); g.closePath(); g.fillStyle = HUE; g.fill(); g.restore(); p.star(280, 290, 96, C.bg); p.text(o.medal[2], 280, 534, 44, HUE === C.plain ? C.soft : HUE, {w:800, align:"center", max:440});
    p.text("Quiz des Tages", 560, 112, 54, C.ink, {w:800, max:592}); p.text(`Nr. ${o.no}`, 560, 156, 27, C.soft); const w = p.text(String(o.p), 560, 300, 130, C.good, {w:800}); p.text("von 30 Punkten", 560 + w + 22, 300, 34, C.soft);
    [...o.m].forEach((c, i) => p.box(560 + i * 59, 350, 48, 48, 11, c === "3" ? C.good : c === "0" ? C.bad : C.gold)); if (o.row > 1) p.text(`${o.row} Tage am Stück`, 560, 462, 32, C.gold, {w:700}); p.text(o.dare, 560, 518, 30, C.ink, {w:700, max:592}); foot(p); return cv;
  }

  /* what somebody knows, on a map of the world. o: {map, stats, face} */
  function journeyCard(o) {
    const [cv, p] = sheet(); p.box(36, 122, 780, 438, 26, C.card); p.map(o.map, 52, 138, 748, 406); p.text("Mein GeoGuessr-Weg", 48, 86, 46, C.ink, {w:800}); if (o.face) { p.g.save(); p.g.beginPath(); p.g.roundRect(W - 124, 22, 76, 76, 20); p.g.clip(); p.g.drawImage(o.face, W - 124, 22, 76, 76); p.g.restore(); }
    const h = (438 - (o.stats.length - 1) * 12) / o.stats.length, q = Math.min(h, 104); o.stats.forEach(([v, w], i) => { const y = 122 + i * (q + 12); p.box(838, y, W - 838 - 48, q, 16, C.card); const n = p.text(v, 858, y + q / 2 + 13, 38, C.ink, {w:800, max:130}); p.text(w, 858 + Math.max(n, 60) + 14, y + q / 2 + 9, 21, C.soft, {max:W - 48 - 872 - Math.max(n, 60) - 10}); });
    foot(p); return cv;
  }

  /* ---- the window with the picture ---- */
  /* the views of a page have a title each (`views` in window.LEARN). All of them stand in the headline on top of each other, so it always has the same size and nothing moves when the view changes */
  const headline = views => Object.entries(views).map(([k, v]) => `<span data-head="${esc(k)}" style="grid-area:1/1;visibility:hidden">${esc(v.title)}</span>`).join("");
  function headed(m) { for (const e of document.querySelectorAll("[data-head]")) { const on = e.dataset.head === String(m); e.style.visibility = on ? "" : "hidden"; if (on && !window.CRAWLER) document.title = e.textContent; } }
  /* ---- the address. Who makes a preview runs no script and gets the same file for every ?mode=, so every view has a page of its own beside the real one: world.html, world-side.html, de/world-side.html (tools/previews.js).
     It is a whole copy with other tags, <html data-page="learnable-world.html" data-view="side">. learnable-world.html opens with what the player used last, the page of a view is exact: what its address does not say is the default.
     asked()        what the address asks for, with the defaults of such a page
     address(link)  the short address for the full link of a quiz or a view, for everything that is shared and for the address bar
     follow(state)  a quiz page says once how to get the full link of what is open ("" = the address stays), and calls follow() after every choice. No new entry for the back button ---- */
  const EXACT = !!document.documentElement.dataset.view, asked = () => { const q = new URLSearchParams(location.search); if (EXACT) for (const [k, v] of [["mode", document.documentElement.dataset.view], ["set", document.documentElement.dataset.set || "all"], ["view", "code"]]) if (!q.has(k)) q.set(k, v); return q; };
  const short = q => { const s = String(q).replace(/=(?=&|$)/g, "").replace(/%2C/g, ","); return s && "?" + s; };
  function address(link) {
    const [page, rest] = link.split("?"), q = new URLSearchParams(rest), mode = q.get("mode"), m = window.LEARN_CATALOG?.maps.find(m => m.page === page), i = m ? m.modes.findIndex(o => String(o.id) === mode) : -1, lang = document.documentElement.lang, at = lang === "en" ? "" : lang + "/"; if (i < 0) return at + link.replace(/^learnable-overview\.html/, ""); /* the start page is the address itself */
    q.delete("mode"); for (const [k, v] of [["set", ["all"]], ["type", ["find", "two"]], ["view", ["code"]]]) if (v.includes(q.get(k))) q.delete(k); // two: such a view has no other kind of quiz
    const own = m.modes[i].parts, parts = own === "lands" ? m.lands.split(" ") : LEARN_CATALOG[own] || [], land = page === LEARN_PAGE && window.LEARN_DATA?.land; let part = ""; // parts that have a page of their own, too
    if (land && q.get("set") !== land) { if (parts.includes(land)) part = land; else q.set("land", land); } else if (parts.includes(q.get("set"))) { part = q.get("set"); q.delete("set"); } // one map for many countries: with "the 20 you know least" the country has to be said, too
    return at + page.replace(/^learnable-|\.html$/g, "") + (i ? "-" + mode : "") + (part && "-" + part.toLowerCase()) + ".html" + short(q);
  }
  let state = null, open = "", late = false; // open: the full link of what the address bar shows
  function follow(f) { if (f) state = f; if (late || !state || window.CRAWLER) return; late = true; queueMicrotask(write); }
  function named(link) { // the browser tab says the part, like the preview does. The headline stays as it is, so nothing moves
    const q = new URLSearchParams(link.split("?")[1]), v = window.LEARN?.views?.[q.get("mode")], n = v?.part && LEARN.layers?.find(l => l.id === q.get("mode"))?.groups[q.get("set")]?.n; if (v) document.title = n ? v.part.title.replace("{part}", n) : v.title;
  }
  function write() {
    late = false; const link = state(); if (!link || link === open) return; open = link; named(link); const to = address(link).split("/").pop(), at = u => history.replaceState(history.state, "", u + location.hash);
    try { if (to + location.hash !== location.pathname.split("/").pop() + location.search + location.hash) at(to); } catch { // file://: only the page itself can be in the address. It keeps what cannot be remembered
      const q = new URLSearchParams(to.split("?")[1]), k = new URLSearchParams(); for (const n of ["find", "land", "set"]) if (q.has(n) && (n !== "set" || window.LEARN_DATA?.land)) k.set(n, q.get(n)); const land = window.LEARN_DATA?.land; if (land && !k.has("land") && k.get("set") !== land) k.set(k.has("set") ? "land" : "set", land); if (k.has("set") && q.has("type")) k.set("type", q.get("type")); try { at(location.pathname + short(k)); } catch {} }
  }
  /* the button that copies the link of the open view, last of the buttons on the map. The same address as in the address bar, for phones and installed pages where that is hard to reach */
  const LINK = '<path d="M10 14a4.500 4.500 0 0 0 6.400 0l3.200-3.200a4.500 4.500 0 0 0-6.400-6.400L12 5.600M14 10a4.500 4.500 0 0 0-6.400 0l-3.200 3.200a4.500 4.500 0 0 0 6.400 6.400L12 18.400"/>', drawn = d => `<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.200" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
  const linkButton = `<button id="clink" aria-label="Link kopieren" title="Link kopieren">${drawn(LINK)}</button>`;
  const here = () => HOME + address(state?.() || open);
  let told = 0; document.addEventListener("click", e => {
    const b = e.target.closest?.("#clink"); if (!b) return; const url = state?.() || open; if (!document.body.matches(".teach") && window.Friends?.offer(url, () => navigator.clipboard ? navigator.clipboard.writeText(HOME + address(url)) : Promise.reject())) return; /* with friends: a window with them, the link is copied all the same */ const say = (t, d) => { b.innerHTML = drawn(d); NAV.move(b.firstChild, "m-yes"); b.setAttribute("aria-label", t); b.title = t; window.LEARN_TIP?.show(b.getBoundingClientRect(), t); clearTimeout(told); told = setTimeout(() => { b.innerHTML = drawn(LINK); b.setAttribute("aria-label", "Link kopieren"); b.title = "Link kopieren"; window.LEARN_TIP?.hide(); }, 1600); };
    (navigator.clipboard ? navigator.clipboard.writeText(here()) : Promise.reject()).then(() => say("Kopiert", '<path d="m5 12.500 4.500 4.500L19 7.500"/>'), () => say("Hier nicht möglich", LINK));
  });
  function share(cv, text, url, got, say2) { // got: what was reached, for a friend (send.js). say2: a line for computers, where picture and text cannot be handed over together
    $e("#share")?.remove(); const d = document.createElement("dialog"); d.id = "share"; d.setAttribute("aria-label", "Teilen"); const words = `${text}${/\s$/.test(text) ? "" : " "}${HOME}${address(url || "")}`;
    d.innerHTML = `<img alt="${esc(text)}"><div class="fmail"></div><p class="small soft">Das Bild entsteht in deinem Browser. Nichts wird hochgeladen.</p><div class="row"><button class="btn main" data-s="share" hidden>Teilen</button><button class="btn main" data-s="text">Text und Link kopieren</button><button class="btn" data-s="copy" hidden>Bild kopieren</button><button class="btn" data-s="save">Bild speichern</button><button class="btn" data-s="close">Schließen</button></div>`;
    document.body.append(d); const q = s => d.querySelector(`[data-s=${s}]`), say = (e, t) => { const w = e.textContent; e.textContent = t; NAV.move(e, "m-yes"); setTimeout(() => e.textContent = w, 1600); };
    const back = document.activeElement; d.onclose = () => { d.remove(); back?.focus?.({preventScroll:true}); }; d.onclick = e => { if (clickedBeside(d, e)) d.close(); }; d.onkeydown = e => e.stopPropagation(); q("close").onclick = () => d.close();
    q("text").onclick = e => navigator.clipboard?.writeText(words).then(() => say(e.target, "Kopiert"), () => say(e.target, "Hier nicht möglich"));
    window.Friends?.mail(d.querySelector(".fmail"), window.Send?.link(url, got)); d.showModal(); return new Promise(done => cv.toBlob(b => {
      const src = URL.createObjectURL(b), file = new File([b], "learnable-maps.png", {type:"image/png"}); d.querySelector("img").src = src; d.addEventListener("close", () => URL.revokeObjectURL(src));
      q("save").onclick = () => { const a = document.createElement("a"); a.href = src; a.download = file.name; a.click(); };
      if (navigator.canShare?.({files:[file]}) && matchMedia("(pointer:coarse)").matches) { q("share").hidden = false; q("text").classList.remove("main"); q("share").onclick = () => navigator.share({files:[file], text:words}).catch(() => {}); } // phones: straight into the messenger
      else if (say2) d.querySelector(":scope>.soft").textContent = say2;
      if (window.ClipboardItem && navigator.clipboard?.write) { q("copy").hidden = false; q("copy").onclick = e => navigator.clipboard.write([new ClipboardItem({"image/png":b})]).then(() => say(e.target, "Kopiert"), () => say(e.target, "Hier nicht möglich")); }
      done(d);
    }));
  }
  const ICON = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3v12M7.500 7.500 12 3l4.500 4.500M5 13v6.500h14V13" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  const button = (id, text = "Teilen") => `<button class="btn share" id="${id}">${ICON}${text}</button>`;
  /* the options as they were saved. Cities and names of states are on since version 2 */
  window.savedOptions = o => { o = {...o}; if (!(o.v >= 2)) { delete o.cities; delete o.states; } o.v = 2; return o; };
  /* What was right at the first try when it was last asked: {mixed, order, "mixed.road", "order.road"}, the road map has its own score.
     Before, both maps shared one: only a perfect round on the road map that is in the history is taken over. keysOf(entry) = what was asked */
  window.scoresOf = (saved, lv, id, keysOf) => { const s = saved || {mixed:Object.fromEntries(Object.keys(lv).filter(k => lv[k] > 0).map(k => [k, 1])), order:{}};
    if (!s["mixed.road"]) { s["mixed.road"] = {}; s["order.road"] = {}; for (const e of Object.values(load("learn.sets", {}))) if (e.store === id && e.road && e.p) for (const k of keysOf(e)) s[(e.row ? "order" : "mixed") + ".road"][k] = 1; } return topsOf(s, id, keysOf); };
  /* The best value stays: once a whole list was right, a later mistake does not take its number away, the item only has to be repeated ("14 of 14, 1 to repeat"). Only the numbers on the page, the points have their own rules.
     right.top: {"mixed": {id: length of the longest list that was all right when this item was lost}}, the same for the other scores, "known" for what counts as learned. has(id) = right at the moment */
  window.bestIn = (right, at, ids, has = k => right?.[at]?.[k]) => { const n = ids.length, again = ids.filter(k => !has(k)).length, t = right?.top?.[at] || {}; return again && ids.every(k => has(k) || t[k] >= n) ? {done:n, again} : {done:n - again, again:0}; };
  window.keepBest = (right, at, id, lists, has) => { const n = Math.max(0, ...lists.filter(l => l.includes(id) && bestIn(right, at, l, has).done === l.length).map(l => l.length)); if (n) { const t = (right.top ||= {})[at] ||= {}; t[id] = Math.max(t[id] || 0, n); } }; // before an answer is taken away
  window.topsOf = (right, id, keysOf) => { if (!right || right.top) return right; right.top = {}; /* once: perfect rounds from before are in the history */
    for (const e of Object.values(HIST.sets())) if (e.store === id && e.n && e.best >= e.n) { const ks = keysOf(e); if (e.n >= ks.length) for (const at of [scoreAt(e.row, e.road), ...e.row ? [] : ["known"]]) for (const k of ks) { const t = right.top[at] ||= {}, q = at === "known" ? k.replace(/^[a-z]+:/, "") : k; t[q] = Math.max(t[q] || 0, e.n); } } return right; };
  window.toRepeat = n => n ? `${n} wiederholen` : "";
  /* What somebody knows, over all kinds of quizzes: {"country/PL": 3}. 3 = learned: right at the first try when it was last asked in any of them, or level 3 there. 1 and 2 = on the way */
  window.overall = (lv, right) => { const o = {}, put = (k, v) => { const q = k.replace(/^[a-z]+:/, ""); o[q] = Math.max(o[q] || 0, v); }; for (const k in lv) put(k, right ? Math.min(3, lv[k]) : lv[k] > 0 ? 3 : 0); for (const s of ["mixed", "mixed.road"]) for (const k in right?.[s] || {}) put(k, 3); return o; };
  window.overallOf = store => overall(load(store + ".levels", {}), load(store + ".right", null));
  window.scoreAt = (row, road) => (row ? "order" : "mixed") + (road ? ".road" : "");
  /* is this a click beside a window? Its own edge counts as the window, and so does a press that began inside. The first click after coming back from another tab only wakes the page */
  let beside = false, woke = -1e9; const off = (d, e) => { const b = d.getBoundingClientRect(); return e.target === d && (e.clientX < b.left || e.clientX > b.right || e.clientY < b.top || e.clientY > b.bottom); };
  addEventListener("focus", () => { woke = performance.now(); }); document.addEventListener("visibilitychange", () => { woke = performance.now(); }); document.addEventListener("pointerdown", e => { beside = e.target.matches?.("dialog[open]") && off(e.target, e) && performance.now() - woke > 400; }, true);
  window.clickedBeside = (d, e) => beside && off(d, e);
  const BRAND = `<a class="brand" href="learnable-overview.html" title="Alle Karten"><i aria-hidden="true">←</i>${LEARN_LOGO}</a>`; // logo and name at the top left of every page, leads to the start page
  window.HIST = {BRAND, use:useOf, useMark, useful, byUse, starts, earn, week, weekOf, get last() { return last; }, marks, markText, markLine, tally, MARKS, MEDAL, journeyCard, likes, heart, likeButton, rate, LEVELS, SCHOOL, counts, lesson, renewed, learned, worth, badge, lvOf, hardBy, dueSign, rank, pts, num, shownBy, hardness, hotOf, meter, meterText, add, runsOf, logOf, stuck, due, again, kept, skill, link, mapBy, nameOf, good, ago, inDays, dayOf, plural, time, load, sets:setsNow, rounds:() => load("learn.rounds", []), GAP, STAGE, quizCard, dailyCard, profileCard, share, address, asked, follow, exact:EXACT, linkButton, headline, headed, button, solid, ICON, clear() { try { localStorage.removeItem("learn.week"); localStorage.removeItem("learn.sets"); localStorage.removeItem("learn.rounds"); localStorage.setItem("learn.runs", "{}"); localStorage.removeItem("learn.likes"); localStorage.setItem("learn.marks", "{}"); } catch {} }};
})();
