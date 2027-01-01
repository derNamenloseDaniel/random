/* made by learn/tools/translate.js from learn/round.js and learn/tools/de/, do not edit */
/* What every quiz shares about a round, for quiz.js and map-quiz.js:
   Time rush   a time limit for each question. Three times that fit the quiz, or a time of your own (picker.js draws the choice)
   Result      the screen after a round. Every question is a ray of the wheel: its color says how it went, its length how long it took */
"use strict";
window.Round = (() => {
  const $e = s => document.querySelector(s), esc = s => String(s).replace(/[&<>"]/g, c => `&#${c.charCodeAt(0)};`), url = new URLSearchParams(location.search), PAGE = window.LEARN_PAGE, KEY = "learn.rush", lang = document.documentElement.lang || "en";
  const all = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } }, clean = v => { v = Math.round(+String(v).replace(",", ".") * 2) / 2; return v > 0 ? Math.max(1, Math.min(120, v)) : 0; };
  let cur = url.has("quiz") || url.has("start") || document.documentElement.dataset.view ? clean(url.get("rush")) : clean(all()[PAGE]); // a shared quiz brings its own limit along, or none
  /* how many questions: 0 = all of them, or fewer (10 at least). Remembered for the page, a part that is smaller than that is asked as a whole. Which ones: drawn from the seed of the round, so both in a duel get the same */
  const LEAST = 10, KEYN = "learn.some", few = () => { try { return JSON.parse(localStorage.getItem(KEYN)) || {}; } catch { return {}; } }, whole = v => { v = Math.round(+v); return v > 0 ? Math.max(LEAST, Math.min(5000, v)) : 0; };
  let some = url.has("quiz") || url.has("start") || document.documentElement.dataset.view ? whole(url.get("n")) : whole(few()[PAGE]);
  const part = n => some && some < n ? some : 0, amounts = n => n <= LEAST ? [] : (n > 120 ? [20, 50, 100] : n > 60 ? [10, 25, 50] : [10, 20, 30]).filter(c => c < n);
  const cut = (keys, seed) => { const n = part(keys.length); if (!n) return keys; const r = Duel.from(seed ^ 0x2F6E2B1), a = [...keys]; for (let i = 0; i < n; i++) { const j = i + (r() * (a.length - i) | 0); [a[i], a[j]] = [a[j], a[i]]; } const on = new Set(a.slice(0, n)); return keys.filter(k => on.has(k)); };
  const say = s => `${s.toLocaleString(lang, {maximumFractionDigits:1})} s`, still = () => matchMedia("(prefers-reduced-motion:reduce)").matches;

  /* ---- the countdown: 3, 2, 1 over the whole page. Each number turns in twice on a spring, the next one pushes it out. o: {ms: all of it, sub: a line below, quiz: chips below, skip: a click or a key ends it, done}.
     A browser that is driven by a test starts at once, unless window.COUNT is set ---- */
  const K = 230, C = 23, LONG = 700, A = C / 2, W = Math.sqrt(K - A * A), spring = t => 1 - Math.exp(-A * t) * (Math.cos(W * t) + A / W * Math.sin(W * t));
  const turn = into => Array.from({length:36}, (_, i) => { const x = i === 35 ? 1 : spring(i / 35 * LONG / 1000), s = Math.max(0, into ? x : 1 - x); return {scale:s.toFixed(3), rotate:(into ? -720 * (1 - x) : 720 * x).toFixed(1) + "deg", opacity:Math.min(1, s)}; }); let IN, OUT, off = null;
  const calm = () => still() || document.body.classList.contains("still"), SHORT = 2100, leads = () => !navigator.webdriver || !!window.COUNT;
  function count(o) {
    off?.(); const e = document.createElement("div"), end = performance.now() + o.ms, step = o.ms > 2500 ? 1000 : o.ms / 3; let was = 0, old = null, t = 0; e.id = "count"; e.innerHTML = `<div class="cnum" role="timer" aria-live="assertive"></div><p>${o.sub || ""}</p>${o.quiz || ""}`; document.body.append(e); IN ||= turn(true); OUT ||= turn(false);
    const go = n => { const last = old; if (last) { if (calm()) last.remove(); else last.animate(OUT, {duration:LONG, fill:"forwards"}).onfinish = () => last.remove(); } old = document.createElement("b"); old.textContent = n; e.firstChild.append(old); if (!calm()) old.animate(IN, {duration:LONG}); window.Sound?.play?.("count", {left:n}); };
    const key = v => { if (/^(Shift|Control|Alt|Meta|Tab)$/.test(v.key) || v.ctrlKey || v.metaKey || v.altKey) return; if (v.repeat && v.key !== "Escape") return v.preventDefault(); if (v.key !== "Escape" || !o.skip) { v.preventDefault(); v.stopImmediatePropagation(); } if (o.skip) over(); };
    const gone = off = () => { clearInterval(t); removeEventListener("keydown", key, true); if (off === gone) off = null; e.classList.add("cout"); setTimeout(() => e.remove(), calm() ? 0 : 260); }, over = () => { if (off !== gone) return; gone(); window.Sound?.play?.("go"); o.done(); };
    const look = () => { const left = end - performance.now(), n = Math.min(3, Math.ceil(left / step)); if (left <= 0) return over(); if (n !== was) go(was = n); }; addEventListener("keydown", key, true); if (o.skip) e.onclick = () => { if (end - performance.now() < o.ms - 250) over(); }; else /* not the second half of a double click */ e.classList.add("cfix"); look(); t = setInterval(look, 30);
  }
  /* ---- a round goes on after the page was loaded again. The state is written down with every question and when the page goes, in this tab only (learn.run), and forgotten as soon as the round ends.
     keep: a round has begun. saved: the round this page was in, if it was loaded again. A live one only with its lobby (at: [code, round]), for it the time went on. goOn: puts what is saved into a new round. cur: the question that was open, unless it was answered wrong: that one comes again anyway ---- */
  const RUN = "learn.run"; let run = null, sum = "";
  const forget = () => { run = null; try { sessionStorage.removeItem(RUN); } catch {} };
  function write() {
    const Q = run; if (!Q || Q.over || !Q.keys?.length) return; const now = held || performance.now(), id = Q.f || Q.id, open = !Q.reveal && id && !Q.solved.has(id), r = Q.rival, live = r?.live ? r.keep() : null, dealt = {...Q.dealt}; if (open && dealt[id]) dealt[id]--;
    const o = {page:PAGE, lang, kit:Duel.kit.at(), sum, when:Date.now(), ms:Math.max(0, Q.lead ? Q.ran || 0 : now - Q.t0), past:open && !Q.lead ? Math.max(0, now - Q.at0) : 0, cur:open ? id : null, queue:Q.queue, solved:[...Q.solved], missed:[...Q.missed], hinted:open ? Q.hinted || 0 : 0, dealt, live, foe:r && !r.live ? r : null};
    for (const k of ["some", "from", "row", "set", "label", "group", "keys", "seed", "asked", "good", "streak", "cheered", "rush", "log", "link", "tapped"]) o[k] = Q[k]; if (typeof Q.right === "number") o.right = Q.right; try { sessionStorage.setItem(RUN, JSON.stringify(o)); } catch {}
  }
  const keep = Q => { run = Q; sum = Duel.check(Duel.kit.all()); write(); };
  addEventListener("pagehide", write); document.addEventListener("visibilitychange", () => { if (document.hidden) write(); });
  const again = (() => { let o = null; try { o = JSON.parse(sessionStorage.getItem(RUN)); } catch {} const n = performance.getEntriesByType?.("navigation")[0]; return o && o.page === PAGE && o.lang === lang && Date.now() - o.when < 12 * 3600e3 && (n?.type === "reload" || document.wasDiscarded) ? o : (forget(), null); /* another page, or here again by a link: a new start */ })();
  function saved(at) { const o = again; if (!o || !Duel.kit || o.kit !== Duel.kit.at() || o.sum !== Duel.check(Duel.kit.all())) return null; return at ? o.live?.code === at[0] && o.live.round === at[1] ? o : null : o.live ? null : o; }
  function goOn(Q, o) {
    for (const k of ["some", "from", "row", "set", "label", "group", "seed", "asked", "good", "right", "streak", "cheered", "rush", "log", "link", "queue", "dealt", "cur", "past", "tapped"]) if (o[k] !== undefined) Q[k] = o[k]; Q.solved = new Set(o.solved); Q.missed = new Set(o.missed); Q.ran = o.ms + (o.live ? Date.now() - o.when : 0); if (o.live) Q.past += o.cur ? Date.now() - o.when : 0; Q.t0 = performance.now() - Q.ran; Q.shown = Duel.points(Q.log);
  }

  const lead = Q => { Q.lead = 0; if (Q.rival?.live || !leads()) return; Q.lead = SHORT; Q.t0 = performance.now() + SHORT - (Q.ran || 0); }; // before the first question: the clock of the round starts after the countdown
  const start = (Q, quiz) => { if (Q.lead) count({ms:SHORT, quiz, skip:true, done() { Q.lead = 0; Q.t0 = performance.now() - (Q.ran || 0); if ((!Q.log.length || Q.ran) && Q.late0) { Q.at0 = 0; window.Round.ask(Q, Q.late0); /* not only ask(): sound.js listens there */ } }}); };

  /* ---- time rush. o: {type, road, all: places on the map} ---- */
  const choices = o => /.w$/.test(o.type || "") ? [8, 12, 20] : o.type === "two" ? [2, 3, 5] : o.road || o.type === "towns" ? [5, 10, 20] : o.all > 60 ? [4, 8, 15] : o.all > 15 ? [3, 5, 10] : [2, 5, 10];
  const level = (s, o) => s ? 1 + choices(o).slice(0, 2).filter(c => s <= c).length : 0; // how much harder: 1 to 3
  let timer = 0, tick = 0, end = 0, q = null, held = 0, tooLate = null; // held: since when the round rests, see pause()
  function stop() { clearTimeout(timer); clearInterval(tick); timer = tick = 0; $e("#rush")?.classList.add("held"); }
  function ask(Q, late) { // a new question: its clock starts. The first one gets a second more, to look at the map
    stop(); q = Q; tooLate = late; const first = !Q.log.length && !Q.at0; if (Q.lead) { Q.late0 = late; Q.at0 = Q.t0; const e = $e("#rush"); if (e && Q.rush) { e.innerHTML = `<i></i><b>${Q.rush.toLocaleString(lang, {minimumFractionDigits:1})}</b>`; e.classList.add("held"); } return; } const past = Math.min(Q.past || 0, Q.rush ? Q.rush * 1000 - 1000 : Infinity); /* after a reload: what this question has taken already */ Q.past = 0; Q.at0 = performance.now() + (first && Q.rush && !past ? 1000 : 0) - past; if (run === Q) write(); const e = $e("#rush"); if (!Q.rush || !e) return;
    e.innerHTML = `<i style="animation-duration:${Q.rush}s;animation-delay:${past ? -past / 1000 : first ? 1 : 0}s"></i><b></b>`; e.classList.remove("held"); end = Q.at0 + Q.rush * 1000;
    const b = e.lastChild, show = () => { const s = Math.min(Q.rush, Math.max(0, (end - performance.now()) / 1000)); b.textContent = s.toLocaleString(lang, {minimumFractionDigits:1, maximumFractionDigits:1}); }; show(); tick = setInterval(show, 100);
    timer = setTimeout(() => { if (q !== Q || Q.over || Q.reveal) return; stop(); b.textContent = "0"; Q.late = true; late(); Q.late = false; const m = $e("#msg"); if (m) { m.classList.add("bad"); m.insertAdjacentHTML("afterbegin", "<b>Die Zeit ist um.</b> "); } }, end - performance.now());
  }
  const note = (Q, id, ok) => { stop(); if (Q.log.some(l => l[0] === id)) return; Q.log.push([id, Math.max(0, performance.now() - Q.at0), ok ? Q.hinted > 1 ? "hint2" : Q.hinted ? "hint" : "ok" : Q.late ? "late" : "no"]); Q.rival?.tell?.(Q.log.at(-1)); }; // the first answer to a question

  /* ---- the pause: both clocks stand still, and a window without a gap lies over everything: nobody can use it to think. Not against others who play at the same time, and not in the quiz of the day ---- */
  const rest = Q => Q.rival?.live ? "" : `<button type="button" class="btn" id="rest" title="Pause (P)" aria-label="Pause" aria-keyshortcuts="P"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M5 3v10M11 3v10"/></svg></button>`;
  function pause() {
    const Q = q; if (held || !Q || Q.over || Q.lead || Q.hold || Q.rival?.live || !$e("#rest")) return; held = performance.now(); stop(); const x = document.createElement("dialog"); x.id = "paused"; x.setAttribute("aria-label", "Pause");
    x.innerHTML = `<h2>Pause</h2><p><b>${time(Math.max(0, held - Q.t0))}</b> ${Q.solved.size} / ${Q.keys.length}</p><button type="button" class="btn main" autofocus>Weitermachen</button><button type="button" class="btn" data-quit>Quiz beenden</button>`;
    const over = quit => {
      if (!held) return; const now = performance.now(), past = held - Q.at0; Q.t0 += now - held; held = 0; if (quit) window.stop(); else { const c = $e("#clock"); if (c) c.textContent = time(Math.max(0, now - Q.t0)); if (Q.reveal) Q.at0 = now - past; else { Q.past = past; window.Round.ask(Q, tooLate); /* not only ask(): sound.js listens there */ } }
      x.close(); x.remove(); document.activeElement?.blur?.(); if (!quit && matchMedia("(pointer:fine)").matches) $e("#wr")?.focus();
    };
    x.onclick = e => { const b = e.target.closest("button"); if (b) over("quit" in b.dataset); }; x.oncancel = e => { e.preventDefault(); over(); }; x.onclose = () => over(); x.addEventListener("keydown", e => { e.stopPropagation(); if (e.key.toLowerCase() === "p" && !e.repeat && !e.ctrlKey && !e.metaKey && !e.altKey) over(); }); document.body.append(x); x.showModal();
  }
  document.addEventListener("click", e => { if (e.target.closest?.("#rest")) pause(); });

  /* ---- the wheel: [[x, y, x, y, x, y, x, y], kind] for each question, inside a circle of 100 around 0/0 ---- */
  function rays(log) {
    const n = Math.max(log.length, 1), top = Math.max(...log.map(l => l[1]), 1), mid = [...log].map(l => l[1]).sort((a, b) => a - b)[n >> 1] || 1, max = Math.min(top, mid * 4), gap = n > 90 ? .06 : .16, IN = 46;
    return log.map((l, i) => { const r = IN + 8 + 46 * Math.sqrt(Math.min(1, l[1] / max)), a = (i + gap / 2) / n * 2 * Math.PI - Math.PI / 2, b = (i + 1 - gap / 2) / n * 2 * Math.PI - Math.PI / 2; return [a, b, IN, r, l[2]]; });
  }
  const ray = ([a, b, r, R]) => { const p = (t, d) => `${(Math.cos(t) * d).toFixed(2)} ${(Math.sin(t) * d).toFixed(2)}`, big = b - a > Math.PI ? 1 : 0; return `M${p(a, r)}L${p(a, R)}A${R.toFixed(2)} ${R.toFixed(2)} 0 ${big} 1 ${p(b, R)}L${p(b, r)}A${r} ${r} 0 ${big} 0 ${p(a, r)}Z`; };
  const secs = ms => { const s = ms / 1000; return s < 100 ? say(Math.max(.1, s > 10 ? Math.round(s) : s)) : s < 5400 ? `${Math.round(s / 60)} min` : `${Math.round(s / 3600)} h`; }, time = ms => { const s = ms / 1000 | 0; return `${s / 60 | 0}:${String(s % 60).padStart(2, "0")}`; };

  /* ---- the times of a round. The median counts for the rating: somebody who takes a break in between is not slow. Only for the statistics, no points ---- */
  const PACE = ["", "Gemütlich", "Solide", "Flott", "Schnell", "Blitzschnell"], bolt = '<svg viewBox="0 0 12 16" aria-hidden="true"><path d="M7.500 0L1 9h4l-1 7 7-10H6.500z"/></svg>', pace = r => `<span class="pace" title="${PACE[r]}: nach dem Median der Zeit pro Frage. Nur für die Statistik"><i>${[1, 2, 3, 4, 5].map(i => i <= r ? bolt : bolt.replace("<svg", '<svg class="no"')).join("")}</i> <b>${PACE[r]}</b></span>`;
  function facts(Q, kind) { // kind as in choices(): what is fast depends on the quiz
    const t = Q.log.map(l => l[1]), s = [...t].sort((a, b) => a - b), h = s.length >> 1, med = s.length % 2 ? s[h] : (s[h - 1] + s[h]) / 2 || 0, [a, b, c] = choices(kind).map(x => x * 1000);
    return {avg:t.reduce((x, y) => x + y, 0) / (t.length || 1), med, slow:Q.log.find(l => l[1] === s.at(-1)), rate:med <= a / 2 ? 5 : med <= a ? 4 : med <= b ? 3 : med <= c ? 2 : 1};
  }

  /* o: {Q, ms, times: facts(), miss: number missed, tags: html, words: what is said about it, gain: points, best: a line about the best time, again: html of the missed ones, buttons, after, name(id), ref(id): attributes that light it up on the map} */
  function result(o) {
    const {Q} = o, log = Q.log || [], n = Q.keys.length, right = n - o.miss, late = log.filter(l => l[2] === "late").length, f = o.times, w = f.slow;
    const R = rays(log), step = Math.min(28, 900 / Math.max(1, n));
    return `<div class="rtop"><h2>Ergebnis</h2>${o.like || ""}<button class="btn" id="close" title="Schließen (Esc)">Schließen</button></div><div class="which">${o.tags}</div>
      <div class="rsum${o.miss ? "" : " best"}"><div class="wheel"><svg viewBox="-102 -102 204 204" role="img" aria-label="${right} von ${n} beim ersten Versuch">${log.map((l, i) => `<path class="${l[2]}" d="${ray(R[i])}" data-i="${i}" ${o.ref(l[0])} style="--d:${Math.round(i * step)}ms"/>`).join("")}</svg><div class="hub"><b>${right}</b><small>von ${n}</small></div></div>
      <div class="rsay"><strong>${o.miss ? "Runde beendet" : `<i class="pstar">★</i> Perfekte Runde`}</strong>${o.words ? `<p class="hsay">${o.words}</p>` : ""}${o.gain ? `<p class="gain">+${HIST.pts(o.gain)}</p>` : ""}${pace(f.rate)}</div></div>${Duel.verdict(o)}${Cosmetics.duel(o)}${HIST.markLine()}
      <div class="stats"><div title="3 für eine richtige Antwort, 1 weniger je Tipp. Höchstens ${3 * n}"><b>${Duel.points(log)}</b>Punkte</div><div><b>${time(o.ms)}</b>Zeit</div><div title="Durchschnittliche Zeit pro Frage"><b>${secs(f.avg)}</b>Schnitt</div><div title="Die Hälfte der Fragen ging schneller. Eine Pause ändert daran nichts"><b>${secs(f.med)}</b>Median</div></div>
      ${w && n > 1 ? `<p class="slow small">Am längsten: <button class="link" ${o.ref(w[0])}>${esc(o.name(w[0]))}</button> ${secs(w[1])}${late ? `<span class="late">${late} zu langsam</span>` : ""}</p>` : ""}
      ${o.best ? `<p class="small soft">${o.best}</p>` : ""}${o.words && !Q.rival && window.Friends ? Friends.here() : ""}${o.again}<div class="row">${o.buttons}</div><div class="after">${o.after}</div>${Q.rival ? "" : Cosmetics.hint()}`;
  }
  function wire(o) { // pointing at a ray: which question it was and how long it took. refs.js or quiz.js light it up on the map
    o.Q.rival?.done?.(o); if (Duel.beat(o) && o.miss) confetti(1); const w = $e("#hud .wheel"), hub = w?.querySelector(".hub"); if (!w) return; const home = hub.innerHTML; let on = null;
    const to = e => { const p = e?.closest?.("path[data-i]") || null; if (p === on) return; on?.classList.remove("on"); on = p; if (!p) { hub.classList.remove("told"); hub.innerHTML = home; return; } p.classList.add("on"); const l = o.Q.log[p.dataset.i]; hub.classList.add("told"); hub.innerHTML = `<span>${esc(o.name(l[0]))}</span><small class="${l[2]}">${l[2] === "late" ? "zu langsam" : secs(l[1])}</small>`; };
    const g = $e("#hud .gain"), big = hub.querySelector("b"); document.querySelectorAll(".float").forEach(e => e.remove()); /* what the last questions said would lie over the result */ if (!o.miss) NAV.sayAll([[big, "Perfekt!", "good", true], [big, g?.textContent, "points", true], o.rec ? [big, "Bestzeit", "good", true] : null]); /* from the wheel, each when the last one is gone. Only after a perfect round: there is room above the wheel then, otherwise a text would be covered. The result says all of it anyway, and a new badge has its card */ countUp(g); w.addEventListener("pointerover", e => to(e.target)); w.addEventListener("pointerleave", () => to(null)); w.addEventListener("click", e => to(e.target));
  }
  /* ---- the rounds before (learn.runs in history.js): a small window with both best times, the last 5 rounds and what still gets stuck. A click on a round opens its wheel again.
     The page says in Round.kit: at() = [store, mode, id of what is chosen], title() = the quiz in words, pre = what every question starts with, name(id), begin(ids) ---- */
  const CLOCK = '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.200" stroke-linecap="round" stroke-linejoin="round"><path d="M3.500 12a8.500 8.500 0 1 0 2.600-6.100M3.500 4v4.500H8M12 7.500V12l3 2"/></svg>';
  const wheel = (log, big) => { const R = rays(log); return `<svg viewBox="-102 -102 204 204" aria-hidden="true">${log.map((l, i) => `<path class="${l[2]}" d="${ray(R[i])}"${big ? ` data-i="${i}"` : ""}/>`).join("")}</svg>`; }, plainWheel = x => { const p = x[2] === null ? 0 : x[2] / x[1], c = 2 * Math.PI * 74; return `<svg viewBox="-102 -102 204 204" aria-hidden="true"><circle class="all" r="74"/>${p ? `<circle class="bad" r="74" stroke-dasharray="${p * c} ${c}"/>` : ""}</svg>`; };
  const setIn = id => /\.(all|[A-Z]{2})(?=[.|])/.exec(id)?.[1]; // all, or the country whose cities are asked
  const entry = id => { const [store, mode, now] = window.Round.kit?.at() || [], l = store ? HIST.runsOf(store, mode) : []; return l.find(e => e.id === (id || now)) || (id ? undefined : l.find(e => setIn(e.id) === setIn(now))); }, chosen = () => window.Round.kit?.at()[2]; // without an id: what is chosen, or else what was played last
  const runsButton = (text, id) => entry(id) ? `<button type="button" class="${text ? "link runsl" : "runsb"}" data-runs="${esc(id || "")}" title="Deine Runden" aria-label="Deine Runden">${CLOCK}${text ? "<span>Deine Runden</span>" : ""}</button>` : "";
  const rightIn = x => x[2] === null ? "" : `${x[1] - x[2]} von ${x[1]}`, wayOf = e => { const [t, road] = e.k.split("."), T = window.Chips?.TYPE[t.replace(/w$/, "")]?.[0]; return [window.Round.kit.title(), /\.sv[.|]/.test(e.id) && "Nur in GeoGuessr", /\.terr[.|]/.test(e.id) && "mit Gebieten", t !== "find" && T, /.w$/.test(t) && "geschrieben", road && "Straßenkarte", e.q && `${say(e.q)} pro Frage`].filter(Boolean).join(" · "); };
  function past(id, open) { // open: the round that is shown, "c", "w" or its number
    const e = entry(id); if (!e) return; const kit = window.Round.kit; let d = $e("#runs"); if (!d) { d = document.createElement("dialog"); d.id = "runs"; d.setAttribute("aria-labelledby", "runt"); document.body.append(d); d.onclose = () => d.remove(); d.addEventListener("keydown", v => v.stopPropagation()); }
    const x = open === undefined ? null : typeof open === "number" ? e.r[open] : e[open], head = t => `<button type="button" class="x" data-r="x" aria-label="Schließen" title="Schließen (Esc)">×</button><h2 id="runt">${t}</h2><p class="soft small">${esc(wayOf(e))}</p>`;
    if (x) {
      const log = HIST.logOf(x, kit.pre()), bad = log.filter(l => l[2] === "no" || l[2] === "late"); d.innerHTML = `${head(`Runde: ${HIST.ago(x[0])}`)}<div class="wheel">${wheel(log, true)}<div class="hub"><b>${x[1] - x[2]}</b><small>von ${x[1]}</small></div></div><div class="stats"><div><b>${time(x[3])}</b>Zeit</div><div><b>${secs(x[3] / x[1])}</b>Schnitt</div></div>${bad.length ? `<h3>Falsch</h3><ul class="rbad">${[...new Set(bad.map(l => kit.name(l[0])))].map(n => `<li>${esc(n)}</li>`).join("")}</ul>` : ""}<div class="row"><button type="button" class="btn" data-r="back">Zurück</button>${bad.length ? `<button type="button" class="btn main" data-r="bad">Diese üben</button>` : ""}</div>`;
      d.act = {bad:() => kit.begin(bad.map(l => l[0]))}; const hub = d.querySelector(".hub"), home = hub.innerHTML; d.querySelector(".wheel").onpointerover = d.querySelector(".wheel").onclick = v => { const p = v.target.closest("path[data-i]"), l = p && log[p.dataset.i]; hub.classList.toggle("told", !!l); hub.innerHTML = l ? `<span>${esc(kit.name(l[0]))}</span><small class="${l[2]}">${l[2] === "late" ? "zu langsam" : secs(l[1])}</small>` : home; };
    } else {
      const tile = (k, icon, t, none) => { const b = e[k], tag = b?.[4] ? "button" : "div"; return `<${tag} class="rb${b ? "" : " none"}"${b?.[4] ? ` type="button" data-run="${k}"` : ""}><i aria-hidden="true">${icon}</i><span><small>${t}</small><b>${b ? time(b[3]) : "–"}</b><small>${b ? [b[2] ? `${b[2]} Fehler` : "", b[0] ? HIST.ago(b[0]) : ""].filter(Boolean).join(" · ") : none}</small></span></${tag}>`; };
      const list = e.r.map((q, i) => ({q, i, was:e.r[i - 1]})).reverse(), first = e.f, now = e.r.at(-1), up = first && first[0] !== now[0] && first[1] === now[1] ? [now[2] < first[2] ? `${first[2] - now[2]} mehr richtig` : "", first[3] - now[3] > 99 * now[1] ? `${secs((first[3] - now[3]) / now[1])} schneller pro Frage` : ""].filter(Boolean) : [], weak = HIST.stuck(e, kit.pre());
      const diff = (q, was) => { if (!was || was[1] !== q[1]) return ""; const n = was[2] - q[2], t = was[3] - q[3]; return [n ? `${n > 0 ? "+" : "−"}${Math.abs(n)}` : "", Math.abs(t) > 999 ? `${time(Math.abs(t))} ${t > 0 ? "schneller" : "langsamer"}` : ""].filter(Boolean).join(", "); };
      d.innerHTML = `${head("Deine Runden")}<div class="rbs">${tile("c", "★", "Bestzeit ohne Fehler", e.b ? `Am nächsten dran: ${rightIn(e.b)}` : "Noch keine")}${tile("w", bolt, "Bestzeit mit Fehlern", "Keine")}</div>${e.o && ![e.c, e.w].some(b => b && b[3] <= e.o) ? `<p class="soft small">Bestzeit von früher: ${time(e.o)}</p>` : ""}
        <ol class="rlist">${list.map(({q, i, was}) => { const log = q[4] ? HIST.logOf(q, "") : null, tag = log ? "button" : "div"; return `<li><${tag}${log ? ` type="button" data-run="${i}"` : ""}>${log ? wheel(log) : plainWheel(q)}<span><b>${rightIn(q)}</b><small>${HIST.ago(q[0])}</small></span><span class="rt"><b>${time(q[3])}</b><small>${diff(q, was)}</small></span></${tag}></li>`; }).join("")}</ol>${up.length ? `<p class="rup">Seit deiner ersten Runde: <b>${up.map(t => `<span>${t}</span>`).join(", ")}</b></p>` : ""}
        ${weak.length ? `<h3>Hier hakt es noch</h3><ul class="rbad">${[...weak.reduce((m, o) => { const n = kit.name(o.k); return m.set(n, {n, bad:(m.get(n)?.bad || 0) + o.bad}); }, new Map()).values()].map(o => `<li>${esc(o.n)} <small>${o.bad ? `${o.bad}× falsch` : "langsam"}</small></li>`).join("")}</ul><div class="row"><button type="button" class="btn main" data-r="bad">Diese üben</button></div>` : ""}`; d.act = {bad:() => kit.begin(weak.map(o => o.k))};
    }
    d.onclick = v => { if (clickedBeside(d, v)) return d.close(); const b = v.target.closest("button"); if (!b) return; if (b.dataset.run) return past(e.id, /^\d+$/.test(b.dataset.run) ? +b.dataset.run : b.dataset.run); if (b.dataset.r === "back") return past(e.id); if (b.dataset.r === "x") d.close(); if (b.dataset.r === "bad") { const go = d.act.bad; d.close(); go(); } };
    if (!d.open) d.showModal(); d.scrollTop = 0; d.querySelector(x ? "[data-r=back]" : ".x").focus({preventScroll:true});
  }
  document.addEventListener("click", v => { const b = v.target.closest?.("[data-runs]"); if (b) past(b.dataset.runs); });
  /* the line about the best times in the result. h: what HIST.add gave back */
  const bestLine = h => { const r = h?.run, e = r && entry(r.id); if (!e) return ""; const both = [e.c && `Bestzeit ohne Fehler: <b>${time(e.c[3])}</b>.`, e.w && `Bestzeit mit Fehlern: <b>${time(e.w[3])}</b>.`].filter(Boolean).join(" "); return `${r.best && r.was ? `Neue Bestzeit. Vorher: ${time(r.was)}. ` : ""}${both} ${runsButton(true, r.id)}`; };
  /* the map plays the round again: one area after the other gets its color back. ks: their keys, in the order of the questions */
  function replay(ks) {
    ks = [...new Set(ks)]; if (calm() || ks.length > 80) return; const step = Math.min(45, 900 / ks.length);
    ks.forEach((k, i) => { for (const e of document.querySelectorAll(`#map .r[data-k="${CSS.escape(k)}"]`)) e.animate?.([{opacity:.12}, {opacity:1}], {duration:320, delay:150 + i * step, fill:"backwards", easing:"ease-out"}); });
  }
  return {keep, forget, saved, goOn, pause, rest, get held() { return held; },
    count, lead, start, choices, level, facts, secs, PACE, ask, stop, note, result, wire, replay, rays, say, past, runsButton, bestLine, kit:null, /* in the choice of the quiz, only of exactly what is chosen */ bests() { const id = chosen(), e = entry(id); return e ? [e.c && `★ ${time(e.c[3])}`, e.w && `${bolt} ${time(e.w[3])}`].filter(Boolean).join(" ") + (window.Live?.pick ? "" : runsButton(false, id)) : ""; },
    get rush() { return cur; }, set rush(v) { cur = clean(v); HIST.follow(); const a = all(); if (cur) a[PAGE] = cur; else delete a[PAGE]; try { localStorage.setItem(KEY, JSON.stringify(a)); } catch {} },
    part, amounts, cut, LEAST, manyKey:n => n ? ".n" + n : "", many:n => n ? `${n} Fragen` : "",
    get some() { return some; }, set some(v) { some = whole(v); HIST.follow(); const a = few(); if (some) a[PAGE] = some; else delete a[PAGE]; try { localStorage.setItem(KEYN, JSON.stringify(a)); } catch {} },
    bar:Q => Q.rush ? '<div id="rush" aria-hidden="true"></div>' : "", key:s => s ? ".r" + s : "", tag:s => s ? `${say(s)} pro Frage` : ""
  };
})();
