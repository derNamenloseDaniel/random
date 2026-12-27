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
  function add(r) {
    last = r; window.User?.ensure(); const now = Date.now(), today = dayOf(now), rounds = load("learn.rounds", []); rounds.push([now, r.store, r.mode, r.label, r.n, r.missed, Math.round(r.ms || 0), r.set, Math.round(r.med || 0), r.rate || 0, [r.type || "find", r.row && "order", r.road && "road"].filter(Boolean).join(".")]); save("learn.rounds", rounds.slice(-KEEP));
    if (r.set === "due" || r.set === "short") return {say:r.missed ? "Gut, dass du es geprüft hast. Was falsch war, kommt bald wieder." : "Alles richtig! Durch Wiederholen bleibt es hängen.", kept:0, med:r.med};
    if (r.some) return {say:`${r.missed ? `${r.n - r.missed} von ${r.n} beim ersten Versuch.` : "Alles richtig!"} Punkte gibt es mit allen Fragen.`, kept:0, med:r.med}; // only some of the questions
    const was0 = worth(r.store, r.mode), had = was0?.now || 0, sets = load("learn.sets", {}), e = sets[r.id] ||= {store:r.store, mode:r.mode, set:r.set, c:0, np:0, lv:0, best:0, keep:0}, before = e.p, was = e.best;
    Object.assign(e, {l:r.label, n:r.n, at:now}); if (r.type && r.type !== "find") e.type = r.type; if (r.row) e.row = 1; if (r.road) e.road = 1; if (r.rush) e.rush = r.rush; else delete e.rush; e.c++; e.best = Math.max(e.best, r.n - r.missed);
    const gone = before ? today - dayOf(before) : 0; let say; const proof = !r.missed && was0?.p && was0.left <= 0 && counts(e); // it was due and still known: full points, and one day more until the next time
    if (proof) e.x = was0.extra + 1;
    if (!r.missed) {
      e.np++; e.p = now; e.hard = r.hard; e.show = r.show; e.keep = Math.max(e.keep, gone); if (r.ms && (!e.ms || r.ms < e.ms)) e.ms = Math.round(r.ms);
      if (!e.lv) { e.lv = 1; e.s = today; } else if (today - e.s >= GAP[e.lv]) { e.lv = Math.min(GAP.length - 1, e.lv + 1); e.s = today; }
      e.due = today + GAP[e.lv];
      if (r.set === "all") for (const q in sets) { const o = sets[q]; if (o !== e && o.p && o.store === e.store && o.mode === e.mode && o.type === e.type && !o.row === !e.row) o.due = Math.max(o.due, e.due); } // the whole map includes its parts
      say = !before ? `Deine erste perfekte Runde hier. Schaffst du es ${inDays(GAP[1])} noch mal?` : proof ? `Nach ${gone === 1 ? "einem Tag" : gone + " Tagen"} immer noch perfekt! Wieder volle Punkte, jetzt für ${was0.days + 1} ${was0.days ? "Tage" : "Tag"}.` : gone ? `Nach ${gone === 1 ? "einem Tag" : gone + " Tagen"} immer noch perfekt! Nächste Prüfung ${inDays(GAP[e.lv])}.` : `Wieder perfekt. Am besten bleibt es hängen, wenn du ${inDays(GAP[e.lv])} wiederkommst.`;
    } else {
      if (e.p) { e.lv = Math.max(1, e.lv - 1); e.s = today; e.due = today + 1; }
      say = before && gone ? `${r.missed} vergessen nach ${gone === 1 ? "einem Tag" : gone + " Tagen"}. Das ist normal, und beim zweiten Mal geht es schneller.` : r.missed < 4 && r.n > 4 ? `Ganz knapp: Nur ${r.missed} ${r.missed === 1 ? "fehlte" : "fehlten"} zur perfekten Runde.` : was && e.best > was ? `Dein bisher bestes Ergebnis: ${e.best} von ${r.n} beim ersten Versuch.` : `${r.n - r.missed} von ${r.n} beim ersten Versuch. Mit jeder Runde werden es mehr.`;
    }
    save("learn.sets", sets); window.Sync?.touch(true); const w = worth(r.store, r.mode); return {say, kept:r.missed ? 0 : gone, gain:earn((w?.now || 0) - had), med:r.med};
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
  function lesson(m) { const lv = Math.max(...m.modes.map(o => o.lv)), path = load("learn.path", null), p = load(m.store + ".lesson", {}).done || load(m.store + ".steps", {}).done || (path?.map === m.key && path.of && path.got === path.of ? path.at : 0); return {lv, max:SCHOOL[lv], p, total:p ? SCHOOL[lv] : 0}; }
  function learned(store, kind, [got, of]) { // writes down that the lesson is complete, gives back the points. kind: where the page keeps its lesson
    const m = mapBy(store), o = load(store + "." + kind, {}); if (!m || !of || got < of || o.done) return 0; o.done = Date.now(); save(store + "." + kind, o); window.Sync?.touch(true); return lesson(m).max;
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

  const good = () => { const s = load("learn.sets", {}); return Object.entries(s).filter(([k, e]) => e.p && !(e.row && s[k.replace(/\.order$/, "")]?.p)).map(([, e]) => e); }; // perfect ones. In order says less than mixed, so it is only there on its own
  /* what is worth showing again. The whole map comes before its parts, never two of the same map */
  const again = (store, mode) => { const t = dayOf(Date.now()); return good().filter(e => e.due <= t && e.store === store && String(e.mode) === String(mode)); }; // all that is due on one map, for the signs in "Choose a quiz"
  const due = () => { const t = dayOf(Date.now()), seen = new Set(); return good().filter(e => e.due <= t).sort((a, b) => (b.set === "all") - (a.set === "all") || a.p - b.p).filter(e => { const k = e.store; return !seen.has(k) && seen.add(k); }).sort((a, b) => a.p - b.p); };
  const link = (e, shared) => `?mode=${encodeURIComponent(e.mode)}&set=${encodeURIComponent(e.set)}${e.type ? "&type=" + e.type : ""}${e.row ? "&order" : ""}${e.rush ? "&rush=" + e.rush : ""}${e.some ? "&n=" + e.some : ""}${shared && e.show !== undefined ? "&show=" + e.show : ""}&view=${e.road ? "road" : "code"}&quiz`; // the page shows what will be asked, the clock starts with the button
  const mapBy = store => window.LEARN_CATALOG?.maps.find(m => m.store === store), nameOf = m => `${m.country}: ${m.topic}`;

  /* ---- how hard a quiz is, 1 to 10: everything that can be chosen counts. A code map in mixed order is a 3 ----
     o: {type, row, road, n, off (helps on the map that are switched off), on (extra helps), rush (time limit: 1 easy to 3 hard)} */
  const TYPE = {name:-1, shape:1, towns:1, split:1}, hardness = o => { const t = (o.type || "find").replace(/w$/, ""), written = /.w$/.test(o.type || "") && o.type !== "w";
    return Math.max(1, Math.min(10, 3 + (TYPE[t] || 0) + (written ? (t === "name" ? 3 : 2) : 0) - (o.row ? 1 : 0) + (o.road ? 2 : 0) + (o.n > 100 ? 2 : o.n > 30 ? 1 : 0) + (o.off || 0) - (o.on || 0) + (o.rush || 0))); };
  const heat = i => `hsl(${Math.round(145 - i * 15.5)} 68% 45%)`, meter = (n, word) => `<span class="diff" title="Schwierigkeit ${n} von 10">${word ? "<i>Schwierigkeit</i>" : ""}<b>${n}</b><svg viewBox="0 0 58 16" width="58" height="16" aria-hidden="true">${Array.from({length:10}, (_, i) => `<rect x="${i * 6}" y="${11 - i}" width="4" height="${5 + i}" rx="1"${i < n ? ` fill="${heat(i)}"` : ""}/>`).join("")}</svg></span>`;
  const meterText = n => "🟩🟩🟩🟨🟨🟨🟧🟧🟥🟥".match(/./gu).map((c, i) => i < n ? c : "⬛").join(""); // the same in a message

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
      text(t, x, y, size, col, o = {}) { let s = size; do g.font = `${o.w > 650 ? "italic" : ""} ${o.w > 650 ? 900 : o.w || 500} ${s}px ${FONT}`; while (o.max && g.measureText(t).width > o.max && --s > 12); g.fillStyle = col; g.textAlign = o.align || "left"; g.fillText(t, x, y); return g.measureText(t).width; },
      box(x, y, w, h, r, col) { g.beginPath(); g.roundRect(x, y, w, h, r); g.fillStyle = col; g.fill(); },
      star(x, y, r, col) { g.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, q = i % 2 ? r * .46 : r; g.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } g.closePath(); g.fillStyle = col; g.fill(); },
      /* m: {fit:[x0,y0,x1,y1], near:[paths of the round], land:"path", shapes:[[path, color or "", missed]], lines:true for roads} */
      map(m, x, y, w, h) {
        const [a, b, c, d] = m.near ? closer(m.near, m.fit) : m.fit, s = Math.min(w / (c - a), h / (d - b)); g.save(); g.beginPath(); g.roundRect(x - 12, y - 12, w + 24, h + 24, 14); g.clip(); g.translate(x + (w - (c - a) * s) / 2 - a * s, y + (h - (d - b) * s) / 2 - b * s); g.scale(s, s); g.lineJoin = g.lineCap = "round";
        if (m.land) { const p = new Path2D(m.land); g.fillStyle = C.plain; g.fill(p, "evenodd"); }
        const draw = (p, col, miss) => { if (m.lines) { g.strokeStyle = miss ? C.bad : col || "#6d60c9"; g.lineWidth = (col || miss ? 4.5 : 1.6) / s; return g.stroke(p); } g.fillStyle = miss ? C.card : col || C.plain; g.fill(p, "evenodd"); g.strokeStyle = miss ? C.bad : C.line; g.lineWidth = (miss ? 3 : 1) / s; g.stroke(p); };
        const all = m.shapes.map(q => [new Path2D(q[0]), q[1], q[2]]); for (const q of all) if (!q[2]) draw(...q); for (const q of all) if (q[2]) draw(...q); g.restore(); // the missed ones on top, so that their outline is whole
      }};
  }
  const sheet = () => { const cv = document.createElement("canvas"); cv.width = W; cv.height = H; const p = pen(cv); p.box(0, 0, W, H, 0, C.bg); return [cv, p]; };
  const foot = p => p.text(SITE.at.replace(/^https?:\/\/|\/$/g, ""), W - 48, H - 34, 19, C.soft, {align:"right"});
  const tiles = (p, l, x, y, w) => l.forEach(([v, t], i) => { const q = (w - (l.length - 1) * 14) / l.length, X = x + i * (q + 14); p.box(X, y, q, 104, 16, C.card); p.text(v, X + 20, y + 54, 40, C.ink, {w:700, max:q - 40}); p.text(t, X + 20, y + 84, 19, C.soft, {max:q - 40}); });
  const HUES = {ok:C.good, hint:C.gold, no:C.bad, late:"#ff9238"};
  function wheel(p, x, y, r, log) { // every question is a ray, as on the screen with the result (round.js)
    const g = p.g; g.save(); g.translate(x, y); g.scale(r / 100, r / 100); for (const [a, b, i, o, k] of window.Round.rays(log)) { g.beginPath(); g.arc(0, 0, o, a, b); g.arc(0, 0, i, b, a, true); g.closePath(); g.fillStyle = HUES[k]; g.fill(); } g.restore();
  }
  /* one quiz. o: {title, tags:[], n, missed, ms, note, log, map, duel: how it ended, from Duel.tale} */
  function quizCard(o) {
    const [cv, p] = sheet(), x = 560, w = W - x - 48, best = !o.missed; p.box(36, 36, 488, H - 72, 26, C.card); p.map(o.map, 60, 60, 440, H - 120);
    p.text(o.title, x, 92, 44, C.ink, {w:700, max:w}); p.text(o.tags.filter(Boolean).join("  ·  "), x, 130, 23, C.soft, {max:w});
    const d = o.duel; if (d) { // the score stands where a round alone says how good it was
      p.text(d.head, x, 192, 42, d.w > 0 ? C.gold : C.ink, {w:800, max:w - (o.log?.length ? 190 : 0)}); let at = x; [["Ich", d.me, d.w > 0], [d.name, d.foe, d.w < 0]].forEach(([who, [n, t], on], i) => { if (i) at += p.text(":", at, 258, 50, C.soft, {w:600}) + 20; at += Math.max(p.text(String(n), at, 262, 66, on ? C.good : C.ink, {w:800}), p.text(`${who}  ${t}`, at, 294, 21, C.soft, {max:170})) + 20; });
    } else if (best) { p.star(x + 38, 236, 40, C.gold); p.text("Perfekte Runde", x + 96, 256, 58, C.gold, {w:800, max:w - (o.log?.length ? 280 : 96)}); } else p.text(`${Math.floor((o.n - o.missed) / o.n * 100)}%`, x, 246, 92, C.good, {w:800});
    if (!best && !d) p.text("beim ersten Versuch richtig", x, 288, 24, C.soft); if (o.log?.length) wheel(p, x + w - 82, 224, 80, o.log);
    tiles(p, [[`${o.n - o.missed} von ${o.n}`, "beim ersten Versuch"], ...(o.ms && !d ? [[time(o.ms), "Zeit"]] : []), ...(o.med ? [[window.Round.secs(o.med), "Median pro Frage"]] : []), ...(o.kept ? [[plural(o.kept, "Tag"), "gemerkt"]] : [])], x, 318, w);
    if (o.hard) { const X = x, Y = 486; p.text("Schwierigkeit", X, Y - 24, 19, C.soft); p.text(String(o.hard), X, Y + 22, 44, C.ink, {w:800}); const w0 = o.hard > 9 ? 66 : 42; for (let i = 0; i < 10; i++) p.box(X + w0 + i * 17, Y + 22 - 14 - i * 2.4, 12, 14 + i * 2.4, 3, i < o.hard ? heat(i) : C.plain); }
    p.text(o.note || d?.ask || (best ? "Schaffst du das auch?" : "Schaffst du mehr?"), o.hard ? x + 290 : x, o.hard ? 500 : 486, 27, C.ink, {w:600, max:o.hard ? w - 290 : w}); foot(p); return cv;
  }
  /* everything. o: {stats:[[value, text]], maps:[{fit, shapes, name, star}], week:[numbers]} */
  function profileCard(o) {
    const [cv, p] = sheet(); p.text("Mein Kartenwissen", 48, 94, 50, C.ink, {w:800}); p.text("Lernkarten für GeoGuessr", 48, 130, 23, C.soft); tiles(p, o.stats, 48, 166, W - 96); if (o.face) { p.g.save(); p.g.beginPath(); p.g.roundRect(W - 152, 38, 104, 104, 24); p.g.clip(); p.g.drawImage(o.face, W - 152, 38, 104, 104); p.g.restore(); }
    const l = o.maps.slice(0, 6), c = Math.max(4, l.length), q = (W - 96 - (c - 1) * 14) / c; l.forEach((m, i) => { const x = 48 + i * (q + 14); p.box(x, 296, q, 256, 16, C.card); p.map(m, x + 14, 310, q - 28, 158); if (m.star) p.star(x + q - 24, 322, 13, C.gold); p.text(m.name, x + q / 2, 500, 22, C.ink, {w:700, align:"center", max:q - 20}); p.text(m.sub, x + q / 2, 529, 17, C.soft, {align:"center", max:q - 20}); });
    foot(p); return cv;
  }

  /* the quiz of the day: medal and points, nothing about the questions. o: {no, p: points, m: "3210…", medal: [least, id, name], row: days in a row} */
  function dailyCard(o) {
    const [cv, p] = sheet(), HUE = {platinum:"#bfe6ff", gold:C.gold, silver:"#cfd4e2", bronze:"#e0975a", none:C.plain}[o.medal[1]], g = p.g; p.box(36, 36, 488, H - 72, 26, C.card);
    g.save(); g.translate(280, 285); g.beginPath(); for (let i = 0; i < 6; i++) g.lineTo(Math.sin(i * Math.PI / 3) * 170, -Math.cos(i * Math.PI / 3) * 180); g.closePath(); g.fillStyle = HUE; g.fill(); g.restore(); p.star(280, 290, 96, C.bg); p.text(o.medal[2], 280, 534, 44, HUE === C.plain ? C.soft : HUE, {w:800, align:"center", max:440});
    p.text("Quiz des Tages", 560, 112, 54, C.ink, {w:800, max:592}); p.text(`Nr. ${o.no}`, 560, 156, 27, C.soft); const w = p.text(String(o.p), 560, 300, 130, C.good, {w:800}); p.text("von 30 Punkten", 560 + w + 22, 300, 34, C.soft);
    [...o.m].forEach((c, i) => p.box(560 + i * 59, 350, 48, 48, 11, c === "3" ? C.good : c === "0" ? C.bad : C.gold)); if (o.row > 1) p.text(`${o.row} Tage am Stück`, 560, 462, 32, C.gold, {w:700}); p.text("Schaffst du mehr?", 560, 518, 27, C.ink, {w:600}); foot(p); return cv;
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
  function headed(m) { for (const e of document.querySelectorAll("[data-head]")) { const on = e.dataset.head === String(m); e.style.visibility = on ? "" : "hidden"; if (on) document.title = e.textContent; } }
  /* ---- the address. Who makes a preview runs no script and gets the same file for every ?mode=, so every view has a page of its own beside the real one: world.html, world-side.html, de/world-side.html (tools/previews.js).
     It is a whole copy with other tags, <html data-page="learnable-world.html" data-view="side">. learnable-world.html opens with what the player used last, the page of a view is exact: what its address does not say is the default.
     asked()        what the address asks for, with the defaults of such a page
     address(link)  the short address for the full link of a quiz or a view, for everything that is shared and for the address bar
     follow(state)  a quiz page says once how to get the full link of what is open ("" = the address stays), and calls follow() after every choice. No new entry for the back button ---- */
  const EXACT = !!document.documentElement.dataset.view, asked = () => { const q = new URLSearchParams(location.search); if (EXACT) for (const [k, v] of [["mode", document.documentElement.dataset.view], ["set", document.documentElement.dataset.set || "all"], ["view", "code"]]) if (!q.has(k)) q.set(k, v); return q; };
  const short = q => { const s = String(q).replace(/=(?=&|$)/g, "").replace(/%2C/g, ","); return s && "?" + s; };
  function address(link) {
    const [page, rest] = link.split("?"), q = new URLSearchParams(rest), mode = q.get("mode"), m = window.LEARN_CATALOG?.maps.find(m => m.page === page), i = m ? m.modes.findIndex(o => String(o.id) === mode) : -1, lang = document.documentElement.lang, at = lang === "en" ? "" : lang + "/"; if (i < 0) return at + link;
    q.delete("mode"); for (const [k, v] of [["set", ["all"]], ["type", ["find", "two"]], ["view", ["code"]]]) if (v.includes(q.get(k))) q.delete(k); // two: such a view has no other kind of quiz
    const own = m.modes[i].parts, parts = own === "lands" ? m.lands.split(" ") : LEARN_CATALOG[own] || [], land = page === LEARN_PAGE && window.LEARN_DATA?.land; let part = ""; // parts that have a page of their own, too
    if (land && q.get("set") !== land) { if (parts.includes(land)) part = land; else q.set("land", land); } else if (parts.includes(q.get("set"))) { part = q.get("set"); q.delete("set"); } // one map for many countries: with "the 20 you know least" the country has to be said, too
    return at + page.replace(/^learnable-|\.html$/g, "") + (i ? "-" + mode : "") + (part && "-" + part.toLowerCase()) + ".html" + short(q);
  }
  let state = null, open = "", late = false; // open: the full link of what the address bar shows
  function follow(f) { if (f) state = f; if (late || !state) return; late = true; queueMicrotask(write); }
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
    const b = e.target.closest?.("#clink"); if (!b) return; const say = (t, d) => { b.innerHTML = drawn(d); NAV.move(b.firstChild, "m-yes"); b.setAttribute("aria-label", t); b.title = t; window.LEARN_TIP?.show(b.getBoundingClientRect(), t); clearTimeout(told); told = setTimeout(() => { b.innerHTML = drawn(LINK); b.setAttribute("aria-label", "Link kopieren"); b.title = "Link kopieren"; window.LEARN_TIP?.hide(); }, 1600); };
    (navigator.clipboard ? navigator.clipboard.writeText(here()) : Promise.reject()).then(() => say("Kopiert", '<path d="m5 12.500 4.500 4.500L19 7.500"/>'), () => say("Hier nicht möglich", LINK));
  });
  function share(cv, text, url) {
    $e("#share")?.remove(); const d = document.createElement("dialog"); d.id = "share"; d.setAttribute("aria-label", "Teilen"); const words = `${text}${/\s$/.test(text) ? "" : " "}${HOME}${address(url || "")}`;
    d.innerHTML = `<img alt="${esc(text)}"><p class="small soft">Das Bild entsteht in deinem Browser. Nichts wird hochgeladen.</p><div class="row"><button class="btn main" data-s="share" hidden>Teilen</button><button class="btn main" data-s="save">Bild speichern</button><button class="btn" data-s="copy" hidden>Bild kopieren</button><button class="btn" data-s="text">Text und Link kopieren</button><button class="btn" data-s="close">Schließen</button></div>`;
    document.body.append(d); const q = s => d.querySelector(`[data-s=${s}]`), say = (e, t) => { const w = e.textContent; e.textContent = t; NAV.move(e, "m-yes"); setTimeout(() => e.textContent = w, 1600); };
    const back = document.activeElement; d.onclose = () => { d.remove(); back?.focus?.({preventScroll:true}); }; d.onclick = e => { if (clickedBeside(d, e)) d.close(); }; d.onkeydown = e => e.stopPropagation(); q("close").onclick = () => d.close();
    q("text").onclick = e => navigator.clipboard?.writeText(words).then(() => say(e.target, "Kopiert"), () => say(e.target, "Hier nicht möglich"));
    d.showModal(); return new Promise(done => cv.toBlob(b => {
      const src = URL.createObjectURL(b), file = new File([b], "learnable-maps.png", {type:"image/png"}); d.querySelector("img").src = src; d.addEventListener("close", () => URL.revokeObjectURL(src));
      q("save").onclick = () => { const a = document.createElement("a"); a.href = src; a.download = file.name; a.click(); };
      if (navigator.canShare?.({files:[file]}) && matchMedia("(pointer:coarse)").matches) { q("share").hidden = false; q("save").classList.remove("main"); q("share").onclick = () => navigator.share({files:[file], text:words}).catch(() => {}); } // phones: straight into the messenger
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
    if (!s["mixed.road"]) { s["mixed.road"] = {}; s["order.road"] = {}; for (const e of Object.values(load("learn.sets", {}))) if (e.store === id && e.road && e.p) for (const k of keysOf(e)) s[(e.row ? "order" : "mixed") + ".road"][k] = 1; } return s; };
  /* What somebody knows, over all kinds of quizzes: {"country/PL": 3}. 3 = learned: right at the first try when it was last asked in any of them, or level 3 there. 1 and 2 = on the way */
  window.overall = (lv, right) => { const o = {}, put = (k, v) => { const q = k.replace(/^[a-z]+:/, ""); o[q] = Math.max(o[q] || 0, v); }; for (const k in lv) put(k, right ? Math.min(3, lv[k]) : lv[k] > 0 ? 3 : 0); for (const s of ["mixed", "mixed.road"]) for (const k in right?.[s] || {}) put(k, 3); return o; };
  window.overallOf = store => overall(load(store + ".levels", {}), load(store + ".right", null));
  window.scoreAt = (row, road) => (row ? "order" : "mixed") + (road ? ".road" : "");
  /* is this a click beside a window? Its own edge counts as the window, and so does a press that began inside. The first click after coming back from another tab only wakes the page */
  let beside = false, woke = -1e9; const off = (d, e) => { const b = d.getBoundingClientRect(); return e.target === d && (e.clientX < b.left || e.clientX > b.right || e.clientY < b.top || e.clientY > b.bottom); };
  addEventListener("focus", () => { woke = performance.now(); }); document.addEventListener("visibilitychange", () => { woke = performance.now(); }); document.addEventListener("pointerdown", e => { beside = e.target.matches?.("dialog[open]") && off(e.target, e) && performance.now() - woke > 400; }, true);
  window.clickedBeside = (d, e) => beside && off(d, e);
  const BRAND = `<a class="brand" href="learnable-overview.html" title="Alle Karten"><i aria-hidden="true">←</i>${LEARN_LOGO}</a>`; // logo and name at the top left of every page, leads to the start page
  window.HIST = {BRAND, use:useOf, useMark, useful, byUse, starts, earn, week, weekOf, get last() { return last; }, marks, markText, markLine, tally, MARKS, MEDAL, journeyCard, likes, heart, likeButton, rate, LEVELS, SCHOOL, counts, lesson, learned, worth, badge, rank, pts, num, shownBy, hardness, meter, meterText, add, due, again, link, mapBy, nameOf, good, ago, inDays, dayOf, plural, time, load, sets:() => load("learn.sets", {}), rounds:() => load("learn.rounds", []), GAP, STAGE, quizCard, dailyCard, profileCard, share, address, asked, follow, exact:EXACT, linkButton, headline, headed, button, solid, ICON, clear() { try { localStorage.removeItem("learn.week"); localStorage.removeItem("learn.sets"); localStorage.removeItem("learn.rounds"); localStorage.removeItem("learn.likes"); localStorage.setItem("learn.marks", "{}"); } catch {} }};
})();
