/* made by learn/tools/translate.js from learn/daily-page.js and learn/tools/de/, do not edit */
/* The page of the quiz of the day (learnable-daily.html): before, the round itself with quiz.js, and the result. Days, streak and storage: daily.js. See QUIZ.md, "Quiz of the day"
   quiz.js calls LEARN.daily where this quiz is different: every question comes once, nothing counts for the levels of a map, and it can be left and goes on later. The map is only there during a round */
"use strict";
Daily.page = (() => {
  const D = Daily, esc = D.esc, asks = new URLSearchParams(location.search), $d = s => document.querySelector(s);
  const run = D.open(), day = run ? run.d : D.today(); // yesterday's open one comes first
  let Q0 = null, ms0 = 0, trial = null; // trial: practising, the numbers of the questions. ms0: what the round has taken
  const src = u => u.startsWith("data:") ? u : "../learn/" + u;

  /* ---- before quiz.js: the ten questions as items of its only layer ---- */
  const fetch = () => document.write(`<script src="${"../learn/" + "daily/" + D.file(day)}.js"><\/script>`); // while the page is read, so quiz.js finds them there
  const list = () => window.LEARN_DAILY?.[day]?.q || [];
  const put = q => { const o = {...q, ...D.lang === "de" ? q.de : {}}; if (q.at) o.at = {...q.at, ...o.at}; if (o.t) o.img = tile(o.t); return o; }, ten = () => QS ||= list().map(put); let QS = null, WORLD = null; // at: the names of all areas, for the result
  function fill(C, data) {
    const l = C.layers[0], items = data.layers.day.items; l.hints = {}; l.also = {}; for (const v of Object.values(items)) v.p = l.groups[v.g]?.n; WORLD = {fit:data.fit, base:{...data.base}, items};
    ten().forEach((o, i) => { if (o.hint) l.hints["q" + i] = o.hint; if (o.also) l.also["q" + i] = o.also; }); data.layers.day.items = withTen(items, "");
    C.daily = hooks; return C;
  }
  /* what is written in the box instead of a picture: a number, the part in [ ] decides and is marked, or a name. Drawn, so it is as large as there is room and the box never changes */
  const long = t => [...t].reduce((n, c) => n + (/\d/.test(c) ? .57 : /[ .,:;()'-]/.test(c) ? .32 : /[\u0e00-\u9fff]/.test(c) ? 1 : /[A-ZÄÖÜmwMW]/.test(c) ? .74 : .56), 0) * 40;
  function tile(t) {
    const lines = t.length > 15 && !/[[\d]/.test(t) && t.includes(" ") ? (w => { let n = 1; while (n < w.length - 1 && w.slice(0, n).join(" ").length < t.length / 2 - 2) n++; return [w.slice(0, n).join(" "), w.slice(n).join(" ")]; })(t.split(" ")) : [t], W = Math.max(210, ...lines.map(x => long(x.replace(/[[\]]/g, "")) + 44)), H = 56 + lines.length * 40;
    const text = lines.map((x, i) => { const parts = x.split(/[[\]]/), all = parts.reduce((n, p) => n + long(p), 0); let at = (W - all) / 2; const y = 63 + i * 44 - (lines.length > 1 ? 4 : 0); return parts.map((p, j) => { const w = long(p), a = at; at += w; return p ? `${j % 2 ? `<rect x="${a - 3}" y="${y - 37}" width="${w + 6}" height="46" rx="7" fill="#ffd84d"/>` : ""}<text x="${a}" y="${y}" textLength="${w}" lengthAdjust="spacingAndGlyphs" xml:space="preserve">${esc(p)}</text>` : ""; }).join(""); }).join("");
    return "data:image/svg+xml," + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="${W * 2 | 0}" height="${H * 2}" viewBox="0 0 ${W} ${H}"><rect x="1.500" y="1.500" width="${W - 3}" height="${H - 3}" rx="14" fill="#fff" stroke="#26303a" stroke-width="3"/><g font-family="Arial,Helvetica,sans-serif" font-weight="700" font-size="40" fill="#1a222b">${text}</g></svg>`);
  }

  /* where a question comes from: a view of the catalog, "france-phone/1". Days from before do not say it, but their questions are named after it */
  const viewOf = q => q.view || `world-${q.id.split("/").slice(0, 2).join("/")}`;
  function origin(q) { const [k, id] = viewOf(q).split("/"), m = window.LEARN_CATALOG?.maps.find(m => m.key === k), o = m?.modes.find(o => String(o.id) === id); return o && {name:`${m.country}: ${m.topic}${m.modes.length > 1 ? ` · ${o.label}` : ""}`, link:`${m.page}?mode=${encodeURIComponent(id)}&view=code`}; }

  /* ---- the maps: the world is there from the beginning, a country is loaded when its question is near. A map is all of the layer: its areas and the ten questions, those of another map without a place ---- */
  const inside = q => q?.at ? q.view : "", NONE = {on:[], d:" ", l:[[0, 0, 0]], b:[0, 0, 0, 0]}, PLACES = {}, LOADS = {}; let shown = ""; // shown: the view the map belongs to, "" = the world
  const withTen = (areas, view) => ({...areas, ...Object.fromEntries(ten().map((o, i) => ["q" + i, {n:o.n, img:o.img, k:o.k, but:o.but, id:o.id, view:o.view, g:"europe", ...inside(o) === view ? {on:o.on, g:areas[o.on[0]].g, ...o.vs ? {vs:o.vs} : {}} : NONE}]))});
  function mapOf(view) { // null: it is not here yet
    if (PLACES[view]) return PLACES[view]; if (!view) return PLACES[""] = {...WORLD, items:withTen(WORLD.items, "")}; const m = window.LEARN_PLACES?.[view]; if (!m) return null; const de = D.lang === "de" ? m.de : {};
    const items = Object.fromEntries(Object.entries(m.items).map(([k, v]) => [k, {...v, g:"europe", n:de.n?.[k] || v.n, p:de.p?.[k] || v.p}])); return PLACES[view] = {fit:m.fit, base:{...m.base, names:(m.base.names || []).map((v, i) => de.names?.[i] ? (PlaceNames.know(de.names[i], v[1], v[0]), [de.names[i], ...v.slice(1)]) : v)}, items:withTen(items, view)};
  }
  const need = view => mapOf(view) ? Promise.resolve() : LOADS[view] ||= new Promise((ok, no) => { const e = document.createElement("script"), bad = () => { clearTimeout(t); delete LOADS[view]; e.remove(); no(); }, t = setTimeout(bad, 15000); e.onload = () => { clearTimeout(t); mapOf(view) ? ok() : bad(); }; e.onerror = bad; e.src = "../learn/" + "daily-maps/" + view.replace("/", "-") + ".js"; document.head.append(e); });
  const early = i => { for (const q of [ten()[i]]) if (q) need(inside(q)).catch(() => {}); };
  /* before a question: is its map there? true: not yet, `go` is called when it is. The place that was just clicked stays green for a moment, then the map changes. The time stands still while it loads */
  const from = i => { const e = $d("#which"), o = origin(ten()[i]); if (e && o) { e.innerHTML = `<span>${esc(o.name)}</span>${window.Later?.button(viewOf(ten()[i])) || ""}`; e.firstChild.title = o.name; } }; // which quiz it is, above the clock, with the button of the watch list
  function hold(r, go) {
    const at = i => +r.queue[i]?.slice(5), view = inside(ten()[at(0)]); if (view === shown) { from(at(0)); early(at(1)); return false; }
    const change = () => { from(at(0)); shown = view; swapMap(mapOf(view)); early(at(1)); }; if (!r.begun && mapOf(view)) { change(); return false; }
    r.hold = true; r.hinted = 0; r.reveal = false; hooks.keep(r); let since = 0; const mine = () => Q === r && live(), done = () => { $d("#dload")?.remove(); if (!mine()) return; if (since) r.t0 += performance.now() - since; r.hold = false; change(); go(); };
    const box = html => { $d("#dload")?.remove(); const e = document.createElement("div"); e.id = "dload"; e.setAttribute("role", "alert"); e.innerHTML = html; $d("#stage").append(e); return e; }, load = () => { const slow = setTimeout(() => mine() && box("<p>Die Karte lädt …</p>"), 500); need(view).then(() => { clearTimeout(slow); done(); }, () => { clearTimeout(slow); if (!mine()) return; box('<p>Die Karte wurde nicht geladen. Deine Antworten sind gespeichert.</p><button type="button" class="btn main">Neuer Versuch</button>').querySelector("button").onclick = e => { e.currentTarget.disabled = true; load(); }; }); };
    setTimeout(() => { if (!mine()) return; if (mapOf(view)) return done(); since = performance.now(); load(); }, 650); return true;
  }

  /* ---- during the round ---- */
  const ASK = {bollards:"Welches Land hat diesen Leitpfosten?", poles:"Welches Land hat diesen Strommast?", lines:"Wo sieht die Straße so aus?", chevrons:"Wo sieht der Pfeil in der Kurve so aus?", plates:"Welches Land hat dieses Kennzeichen?", writing:"Wo steht das auf Schildern?", codes:"Welches Land hat dieses Kürzel?", pairs:"Wo gibt es das?"};
  const CAP = {bollards:"Leitpfosten", poles:"Strommast", lines:"Straßenlinie", chevrons:"Pfeil in der Kurve", plates:"Kennzeichen", writing:"Schrift auf Schildern", pairs:"Ähnliche Länder"}, cap = v => v.k === "codes" ? /^\+/.test(v.n) ? "Vorwahl" : "Internet-Endung" : CAP[(/world-(\w+)/.exec(v.img) || [])[1]] || CAP[v.k]; // above the picture: what it shows. Never the answer
  const ASKIN = {phone:"Woher kommt diese Nummer?", roads:"Wo ist die Straße? Die 1. Ziffer entscheidet.", signs:"Wo steht dieses Highway-Schild?", writing:"Wo sehen Schilder so aus?", poles:"Wo hängt dieses Schild an den Masten?", regions:"Wo liegt das? Klick es auf der Karte an."}, CAPIN = {phone:"Telefonnummer", roads:"Straßennummer", signs:"Highway-Schild", writing:"Schrift auf Schildern", poles:"Schild am Mast", regions:"Region"};
  const title = () => trial ? "Übung" : `Quiz des Tages #${D.number(day)}`;
  /* the picture of country q that is closest to the clue a, for "Mexico has this" after a miss: of the same kind, then with the most words in common, then the one found in the fewest places. LEARN_HAS: data/world-daily-has.js, [layer, picture, countries, words as numbers, the two countries of a pair or 0, name, German name] */
  function near(q, a) {
    if (shown) { const h = I[q]?.h, u = h && (h[0] === "[" ? tile(h) : h); return u && u !== a.img ? u : null; } // inside a country every area has one of its own
    const l = window.LEARN_HAS?.[a.k] || [], sort = u => /\/(letter|street|script)-/.exec(u)?.[1], at = a.id.split("/")[1], dir = u => u.slice(0, u.lastIndexOf("/")), said = l.find(x => x[0] === at && x[1] === a.img)?.[3] || [], alike = x => (x[0] === at ? 1.5 : 0) + (sort(a.img) && sort(x[1]) === sort(a.img) ? 2 : 0) + x[3].filter(w => said.includes(w)).length; // sort: the word for street stands beside the word for street, not beside letters
    const fits = x => a.vs ? x[4]?.join() === a.vs.join() && dir(x[1]) === dir(a.img) : !x[4] && (x[0] === at || /^(bollards|poles)$/.test(a.k)); // easy, middle and hard are the same thing
    return l.filter(x => x[2].includes(q) && x[1] !== a.img && fits(x)).sort((x, y) => alike(y) - alike(x) || x[2].length - y[2].length)[0]?.[1] || (window.LEARN_HAS?.usual?.[a.k]?.on.includes(q) ? LEARN_HAS.usual[a.k].img : undefined) || (a.vs || window.LEARN_HAS?.own?.[a.k]?.[q]?.[0] === a.img ? undefined : LEARN_HAS.own?.[a.k]?.[q]?.[0]); // nothing special: the ordinary one
  }
  const called = (q, a, u) => { const H = window.LEARN_HAS, o = H?.own?.[a.k]?.[q], n = shown ? [] : H?.[a.k]?.find(x => x[1] === u && x[2].includes(q))?.slice(5) || (o && o[0] === u ? o.slice(1) : []); return (D.lang === "de" && n[1] || n[0]) || ""; }; // what is in that picture
  const hooks = {
    near, called,
    hold, title, cap:v => shown ? CAPIN[v.k] : cap(v), task:v => shown ? ASKIN[v.k] : v.vs ? `${esc(I[v.vs[0]].n)} oder ${esc(I[v.vs[1]].n)}? Klick auf das richtige Land.` : v.on.length > 1 ? `${ASK[v.k]} Klick auf eins, das passt.` : `${ASK[v.k]} Klick auf das Land.`,
    said(Q, k) { (Q.said ||= [])[Q.log.length] = k ? I[k].t && Q.right.includes(I[k].t) ? I[k].t : k : ""; }, // Greenland counts for Denmark
    keep(Q) { // after every question and every hint. The tenth answer is the result, also when the page is closed before it is shown
      if (trial) return; const r = {d:day, log:Q.log.map(l => [l[0], Math.round(l[1]), l[2]]), a:Q.said || [], hinted:Q.reveal ? 0 : Q.hinted, ms:Math.max(0, Q.lead ? Q.ran || 0 : performance.now() - Q.t0)}; if (r.log.length < Q.keys.length) D.save(D.RUN, r); else if (!D.of(day)) D.settle(day, D.sum(r));
    },
    goOn(Q, r) { Q.log = r.log; Q.said = r.a; Q.queue = Q.keys.slice(r.log.length); for (const [f, , how] of r.log) (how === "no" ? Q.missed : Q.solved).add(f); Q.asked = r.log.length; Q.good = Q.solved.size; for (const l of [...r.log].reverse()) if (l[2] === "no") break; else Q.streak++; Q.cheered = Q.streak; Q.ran = r.ms; Q.t0 = performance.now() - r.ms; Q.shown = Duel.points(r.log); },
    finish(Q) { Q0 = Q; for (const e of document.querySelectorAll(".float")) e.remove(); /* what still floats up belongs to the round */ if (!trial) { this.keep(Q); if (D.points(D.of(day).m) >= 27) confetti(D.points(D.of(day).m) === 30 ? 1.5 : 1); } result(); if (!trial) news(); scrollTo(0, 0); },
    open:start
  };
  addEventListener("pagehide", () => { if (Q && !Q.over) hooks.keep(Q); }); document.addEventListener("visibilitychange", () => { if (document.hidden && Q && !Q.over) hooks.keep(Q); });
  const show = on => { document.body.classList.toggle("dlook", on); $d("#dpage").hidden = !on; }; // the page over the map, or the map
  function play(ks, r) { // ks: the numbers of the questions
    const first = inside(ten()[ks[r?.log.length || 0]]); if (!mapOf(first)) { // the first map has to be there before the clock runs
      const say = (h, t) => { show(true); $d("#dpage").innerHTML = `<div class="dbox">${D.CAL}<h2>${h}</h2>${t}</div>`; }; say("Die Karte lädt …", ""); return need(first).then(() => play(ks, r), () => { say("Die Karte wurde nicht geladen.", '<p>Prüf deine Verbindung und versuch es noch einmal. Deine Antworten sind gespeichert.</p><div class="dbtns"><button class="btn main" id="dagain">Neuer Versuch</button></div>'); $d("#dagain").onclick = () => play(ks, r); });
    }
    trial = r === undefined ? ks : null; show(false); const h = $d("#hud"); h.hidden = false; begin(ks.map(i => "day/q" + i), undefined, undefined, r || undefined); document.activeElement?.blur?.();
  }
  const TEN = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9];

  /* ---- before and after ---- */
  function start() {
    const e = document.createElement("section"); e.id = "dpage"; e.setAttribute("aria-label", "Quiz des Tages"); $d("main").after(e); const r = D.of(day);
    if (!r && list().length < 10) { show(true); e.innerHTML = `<div class="dbox">${D.CAL}<h2>Die Fragen wurden nicht geladen.</h2><p>Prüf deine Verbindung und versuch es noch einmal.</p><div class="dbtns"><button class="btn main" id="dagain">Neu laden</button></div></div>`; $d("#dagain").onclick = () => location.reload(); return; }
    D.clock(() => { if (Q && !Q.over) return; const w = document.querySelector("#dcalw"); if (w) w.addEventListener("close", () => location.reload()); else location.reload(); }); /* the calendar stays open */ addEventListener("daily", () => { if (!Q || Q.over) result(); });
    if (run) return play(TEN, run); if (!r) return asks.has("start") ? play(TEN, null) : before(); news(); if (list().length < 10) return result(); const no = D.missed(r); if (asks.has("practice") && no.length) play(no); else result();
  }
  function before() {
    early(0);
    show(true); $d("#dpage").innerHTML = `<div class="dbox">${D.CAL}<h2>Quiz des Tages #${D.number(day)}</h2><p>10 Fragen aus allen Quizzen, für alle gleich. Klick auf der Karte auf die richtige Stelle.</p><ul class="drules"><li><b>3</b> Punkte für eine richtige Antwort</li><li><b>−1</b> für jeden Tipp</li><li><b>1</b> Versuch zählt, danach kannst du üben</li></ul>${D.week()}<div class="dbtns"><button class="btn main dplay" id="dplay">Spielen</button></div><p>${D.next()}</p></div>`;
    $d("#dplay").onclick = () => play(TEN, null);
  }
  const landOf = (i, c) => esc(ten()[i].at?.[c] || WORLD.items[c]?.n || c), lands = (i, cs) => cs.length > 4 ? `${cs.slice(0, 4).map(c => landOf(i, c)).join(", ")} …` : cs.map(c => landOf(i, c)).join(", ");
  function row(i, c, said) { // one question: the clue, what was clicked, what is right, how to recognize it
    const v = ten()[i], tip = v.hint || v.but || "", ok = c > 0, o = origin(v); return `<li class="dq ${ok ? c > 2 ? "d3" : "d1" : "d0"}"><span class="dpic"><img src="${esc(src(v.img))}" alt="Hinweis ${i + 1}"></span><div><p class="dname"><small>${i + 1}</small><b>${esc(v.n)}</b><i>${c > 0 ? "+" + c : 0}</i></p>${ok ? `<p class="dyes">✓ ${lands(i, v.on)}</p>` : `<p class="dno">${said ? `✗ ${landOf(i, said)}` : "✗ Nicht beantwortet"}</p><p class="dyes">✓ ${lands(i, v.on)}</p>`}${tip ? `<p class="dtip">${esc(tip)}</p>` : ""}${o ? `<p class="dfrom"><a href="${esc(o.link)}">${esc(o.name)}</a>${window.Later?.button(viewOf(v)) || ""}</p>` : ""}</div></li>`;
  }
  /* ---- friends, only here after my own round: the store gives nothing out before. The place for them always has the same height, so nothing below moves when they come ---- */
  const wide = matchMedia("(min-width:721px)"), clock = ms => { const s = Math.round(ms / 1000); return `${s / 60 | 0}:${String(s % 60).padStart(2, "0")}`; }; let every = false; // every: "Show all" was pressed
  function pals() {
    const r = D.of(day), f = window.Friends?.daily(day, [D.points(r.m), r.s || 0, D.streak(D.all().d, day).n]); if (!f) return ""; if (!f.n) return `<div class="dask">${D.CAL}<h3>Freunde</h3><p>Wer weiß heute mehr? Lade Freunde ein und vergleicht euch.</p><button type="button" class="btn main" id="dinvite">Freunde einladen</button></div>`; if (!f.l) return `<h3>Freunde</h3><p>Die Ergebnisse deiner Freunde sind noch nicht da.</p>`;
    const at = f.l.findIndex(x => x.me), below = f.l.slice(at + 1), name = x => `<b>${esc(x.name)}</b>`, lead = below.length > 1 ? `Du liegst vor ${name(below[0])} und ${below.length - 1} weiteren` : below.length ? `Du liegst vor ${name(below[0])}` : at ? `${name(f.l[at - 1])} liegt vor dir` : "Du bist heute zuerst fertig", most = wide.matches ? 6 : 3, l = f.l.map((x, i) => [x, i]), some = every || l.length <= most ? l : at < most ? l.slice(0, most) : [...l.slice(0, most - 1), l[at]];
    const one = ([x, i]) => `<li${x.me ? ' class="me"' : ""}><i>${i + 1}</i><span class="fface">${Friends.face(x.card)}</span><span class="dwho"><b>${esc(x.name)}</b><small>${x.me && x.name !== "Du" ? "<span>Du</span>" : ""}<span>${clock(x.v[1])}</span>${x.v[2] ? `<span title="${D.inRow(x.v[2])}">${D.FIRE}${x.v[2]}</span>` : ""}</small></span>${D.badge(x.v[0])}<b class="dp">${x.v[0]}</b></li>`;
    return `<h3>Freunde</h3><p>${lead}</p><ol>${some.map(one).join("")}</ol><p class="dwait">${f.left ? f.left === 1 ? "1 Freund hat noch nicht gespielt" : `${f.left} Freunde haben noch nicht gespielt` : ""}${some.length < l.length ? `<button type="button" class="link" id="devery">Alle ${l.length} zeigen</button>` : ""}</p>`;
  }
  function paint() { const e = $d("#dpals"), h = e && pals(); if (!e || e.was === h) return; const at = e.contains(document.activeElement) && document.activeElement.id; e.firstChild.innerHTML = e.was = h; e.classList.toggle("all", every); if (at) $d("#" + at)?.focus({preventScroll:true}); const i = $d("#dinvite"), a = $d("#devery"); if (i) i.onclick = () => Friends.press({dataset:{f:"add"}}); if (a) a.onclick = () => { every = true; paint(); }; }
  addEventListener("friends", paint); wide.addEventListener("change", paint); const news = () => D.send().then(() => window.Friends?.day()); // what I have done goes to the store first
  const again = no => `${no.length ? `<button class="btn main" id="dmiss">Fehler üben (${no.length})</button>` : ""}<button class="btn" id="dall">Alle 10 üben</button>`;
  function wire(no) { const m = $d("#dmiss"); if (m) m.onclick = () => play(no); const a = $d("#dall"); if (a) a.onclick = () => play(TEN); }
  function result() {
    show(true); const e = $d("#dpage"), can = list().length > 9, r = D.of(day), old = day < D.today();
    if (trial) { // practice changes nothing
      const no = trial.filter((q, n) => !/^(ok|hint2?)$/.test(Q0.log[n][2])); e.innerHTML = `<div class="dbox">${D.CAL}<h2>Übung: ${trial.length - no.length} von ${trial.length} richtig</h2><p>Dein Ergebnis bleibt, wie es ist.</p><div class="dbtns">${again(no)}<button class="btn" id="dback">Zurück zum Ergebnis</button></div></div><ol class="dlist">${trial.map((q, n) => row(q, Duel.points([Q0.log[n]]), Q0.said[n])).join("")}</ol>`;
      wire(no); $d("#dback").onclick = () => { trial = null; result(); scrollTo(0, 0); }; return;
    }
    const p = D.points(r.m), no = D.missed(r), s = r.s ? Math.round(r.s / 1000) : 0;
    e.innerHTML = `<div class="dtop"><div class="dbox">${D.badge(p)}<h2>${D.medal(p)[2]}</h2><p class="dpts"><b>${p}</b> von 30 Punkten${s ? ` in ${s / 60 | 0}:${String(s % 60).padStart(2, "0")}` : ""}</p><p class="dsq" role="img" aria-label="Punkte je Frage: ${[...r.m].join(", ")}">${[...r.m].map(c => `<i class="${c === "3" ? "d3" : c === "0" ? "d0" : "d1"}"></i>`).join("")}</p>${D.week()}<div class="dbtns"><button class="btn" id="dshare">${D.ICON}Teilen</button>${can ? again(no) : ""}${old ? `<a class="btn main dplay" href="${D.PAGE}?start">Quiz von heute spielen</a>` : ""}</div>${old ? "" : `<p>${D.next()}</p>`}</div><section id="dpals" class="dpals" aria-label="Freunde"><div></div></section></div>${can ? `<ol class="dlist">${TEN.map(i => row(i, +r.m[i], r.a?.[i])).join("")}</ol>` : ""}`;
    wire(no); $d("#dshare").onclick = () => D.share(day); paint();
  }
  return {day, fetch, fill};
})();
