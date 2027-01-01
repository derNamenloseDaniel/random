/* made by learn/tools/translate.js from learn/daily.js and learn/tools/de/, do not edit */
/* Quiz of the day: which day it is, what was played, the streak, the card on the start page, and what the store hears of it. The quiz itself: daily-page.js. The questions: tools/daily.js. All of it: QUIZ.md, "Quiz of the day"
   A day is a number, days since 1970 by the date in Berlin. Loaded in the head, before the first picture: it needs nothing else until something is clicked
     learn.daily     {d:{day: {m:"3210321032" points of each question, t: when it was finished, s: milliseconds, a:["LV", ""] the clicked countries (two weeks), k:1 the store has it}}, x: when all was deleted}. Part of the synced progress, see `days` in sync.js
     learn.dailyrun  the attempt that is open, only on this device: {d: day, log, a, hinted, ms} */
"use strict";
window.Daily = (() => {
  const FIRST = 20814, KEY = "learn.daily", RUN = "learn.dailyrun", ZONE = "Europe/Berlin", KEEP = 14, PAGE = "learnable-daily.html", H = 36e5, lang = document.documentElement.lang || "en", esc = s => String(s).replace(/[&<>"]/g, c => `&#${c.charCodeAt(0)};`);
  const load = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } }, save = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} };

  /* ---- days ---- */
  const date = new Intl.DateTimeFormat("en-CA", {timeZone:ZONE, year:"numeric", month:"2-digit", day:"2-digit"}), dayAt = ms => { const o = Object.fromEntries(date.formatToParts(ms).map(p => [p.type, p.value])); return Date.UTC(o.year, o.month - 1, o.day) / 864e5; };
  const today = () => dayAt(Date.now()), begins = d => [2, 1].map(h => d * 864e5 - h * H).find(t => dayAt(t) === d && dayAt(t - 1) === d - 1); // midnight in Berlin: one hour before UTC in winter, two in summer
  const file = d => new Date(d * 864e5).toISOString().slice(0, 10), number = d => d - FIRST + 1, left = () => { const s = Math.max(0, Math.ceil((begins(today() + 1) - Date.now()) / 1000)); return [s / 3600 | 0, s / 60 % 60 | 0, s % 60].map(n => String(n).padStart(2, "0")).join(":"); };

  /* ---- what was played ---- */
  const all = () => { const o = load(KEY, {}); return {...o, d:o.d || {}}; }, of = d => all().d[d], points = m => [...m || ""].reduce((s, c) => s + +c, 0), MEDALS = [[30, "platinum", "Platin"], [27, "gold", "Gold"], [21, "silver", "Silber"], [12, "bronze", "Bronze"]], medal = p => MEDALS.find(m => p >= m[0]) || [0, "none", "Keine Medaille"];
  const missed = r => [...r.m].flatMap((c, i) => c === "0" ? [i] : []);
  function settle(d, r) { // the first attempt counts, whatever comes later
    const o = all(); if (!o.d[d]) { o.d[d] = r; for (const k in o.d) if (k < d - KEEP) { delete o.d[k].a; delete o.d[k].s; } save(KEY, o); window.Sync?.touch?.(true); } if (load(RUN, null)?.d === d) try { localStorage.removeItem(RUN); } catch {} send(true); return all().d[d];
  }
  /* the attempt that is open. It can be finished until the end of the next day. After that it is closed as it is: who has answered something has played */
  function open() {
    const r = load(RUN, null); if (!r) return null; if (of(r.d) || !(r.d >= today() - 1 && r.d <= today()) || !Array.isArray(r.log)) { if (!of(r.d) && r.log?.length && r.d < today()) settle(r.d, sum(r)); else try { localStorage.removeItem(RUN); } catch {} return null; } return r;
  }
  const WORTH = {ok:3, hint:2, hint2:1}, sum = r => { const a = r.log.map((l, i) => r.a[i] || ""), m = r.log.map(l => WORTH[l[2]] || 0); while (m.length < 10) { m.push(0); a.push(""); } return {m:m.join(""), t:Date.now(), s:Math.round(r.ms), a}; };

  /* ---- days in a row. Every seven of them give a protection, at most two are kept, and a missed day uses one up by itself. Today is still open ---- */
  function streak(o = all().d, now = today()) {
    const run = open(), on = d => !!o[d] || run?.d === d, days = Object.keys(o).map(Number).concat(run ? run.d : []), safe = new Set(); let n = 0, extra = 0, best = 0;
    if (days.length) for (let d = Math.min(...days); d <= now; d++) if (on(d)) { n++; best = Math.max(best, n); if (n % 7 === 0) extra = Math.min(2, extra + 1); } else if (d < now) { if (extra) { extra--; safe.add(d); } else n = 0; }
    return {n, extra, best, safe, on};
  }

  /* ---- the store remembers the first attempt of who has a number, and counts the points itself. A store that does not know this yet answers "bad", and it is asked again another day. Nobody gets a number for this. Its answer brings the results of the friends along, see friends.js ---- */
  const WAIT = "learn.dailywait"; let job = null; const send = now => job ||= sends(now).finally(() => { job = null; }); async function sends(now) { // now: something was just finished. Else not again and again when the store could not take it
    if (!window.Sync?.call || !window.User?.id?.() || navigator.webdriver && !window.SYNC_API || !now && load(WAIT, 0) > Date.now()) return;
    try { for (const [d, r] of Object.entries(all().d)) if (!r.k && r.a && d >= today() - 7) {
      let got; try { got = await Sync.call("POST", "/u/" + User.id(), load("learn.user", [])[1], {t:"daily", d:+d, a:r.a, m:r.m, s:r.s}); } catch { got = {error:"net"}; } if (!got.daily) { save(WAIT, Date.now() + (got.error === "bad" ? 6 : .2) * H); break; } const o = all(); if (!o.d[d]) continue;
      const same = got.daily.m === r.m; o.d[d] = {...r, ...got.daily, k:1}; save(KEY, o); Sync.touch(true); window.Friends?.quiz(got.quiz); if (!same) dispatchEvent(new Event("daily")); // another device was earlier
    } } catch {}
  }
  const forget = () => { try { localStorage.removeItem(RUN); } catch {} save(KEY, {d:{}, x:Date.now()}); };

  /* ---- pictures and small parts ---- */
  const badge = p => `<span class="dmedal ${medal(p)[1]}" role="img" aria-label="${medal(p)[2]}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3.500l2.600 5.400 5.900.8-4.300 4.100 1 5.900-5.200-2.800-5.200 2.800 1-5.900-4.300-4.100 5.900-.8z"/></svg></span>`;
  const CAL = '<svg class="dcal" viewBox="0 0 48 48" aria-hidden="true"><rect x="4" y="8" width="40" height="36" rx="8" fill="#e4deff"/><path d="M12 8h24a8 8 0 0 1 8 8v4H4v-4a8 8 0 0 1 8-8z" fill="#ff7d8a"/><rect x="12" y="3" width="5" height="10" rx="2.500" fill="#bcb5ea"/><rect x="31" y="3" width="5" height="10" rx="2.500" fill="#bcb5ea"/><path d="M24 22.500l2.500 5.100 5.600.8-4 3.900 1 5.600-5.100-2.600-5 2.600.9-5.600-4-3.900 5.600-.8z" fill="#ffb02e"/></svg>';
  const FIRE = '<svg class="dfire" viewBox="0 0 24 24" aria-hidden="true"><path d="M12.500 1.500c.6 4.300 6.500 6.300 6.500 13a7 7 0 0 1-14 0c0-3.300 2-4.800 2.700-7.500 1 .8 1.600 1.700 1.900 3 1.700-2.300 2.700-5 2.900-8.500z" fill="#ff8a1e"/><path d="M12.300 12c.4 2 2.700 2.800 2.700 5.300a3 3 0 0 1-6 0c0-1.500.9-2.200 1.300-3.300.4.400.7.700.9 1.200.6-.9 1-1.900 1.100-3.200z" fill="#ffd45c"/></svg>';
  const SHIELD = '<svg class="dshield" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2l8 3v6c0 5.500-3.300 9-8 11-4.700-2-8-5.500-8-11V5z" fill="#42c0ff"/><path d="M8 11.500l3 3 5-5.500" fill="none" stroke="#fff" stroke-width="2.600" stroke-linecap="round" stroke-linejoin="round"/></svg>', TICK = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.500l4.500 4.500L19 7.500" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  const inRow = n => n === 1 ? "1 Tag am Stück" : `${n} Tage am Stück`, kept = n => n === 1 ? "1 Schutz: Ein verpasster Tag zählt nicht" : `${n}-mal Schutz: Ein verpasster Tag zählt nicht`;
  function week() { // Monday to Sunday, with what happened on each day, and the days in a row
    const s = streak(), now = today(), from = now - (now + 3) % 7, name = (d, w) => new Date(d * 864e5).toLocaleDateString(lang, {weekday:w, timeZone:"UTC"});
    return `<div class="dstreak"><p title="Spiel jeden Tag. Das Ergebnis ist egal.">${FIRE}<b>${s.n}</b><span>${s.n === 1 ? "Tag am Stück" : "Tage am Stück"}</span>${s.extra ? `<i title="${kept(s.extra)}">${SHIELD.repeat(s.extra)}</i>` : ""}</p><ol>${[0, 1, 2, 3, 4, 5, 6].map(i => { const d = from + i, st = s.on(d) ? "on" : s.safe.has(d) ? "safe" : d === now ? "now" : d < now ? "gone" : ""; return `<li class="${st}${d === now ? " today" : ""}"><small>${esc(name(d, "short").replace(".", "").slice(0, 2))}</small><span role="img" aria-label="${esc(name(d, "long"))}: ${st === "on" ? "Gespielt" : st === "safe" ? "Geschützt" : "Nicht gespielt"}">${st === "on" ? TICK : st === "safe" ? SHIELD : ""}</span></li>`; }).join("")}</ol><button type="button" class="btn dopen" data-dcal>${LEAF}Kalender</button></div>`;
  }
  /* ---- the calendar: month by month with the medal of each day, days in a row are one band. Below it the day that was clicked, its place is always there, and every month has six lines, so nothing moves ---- */
  const LEAF = '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M4 9.500h16M8 3v4M16 3v4M6 5h12a2 2 0 0 1 2 2v11a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2z" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>', arrow = d => `<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="${d}" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
  const monthOf = d => { const t = new Date(d * 864e5); return t.getUTCFullYear() * 12 + t.getUTCMonth(); }, firstOf = m => Date.UTC(Math.floor(m / 12), m % 12) / 864e5, say = (d, o) => new Date(d * 864e5).toLocaleDateString(lang, {timeZone:"UTC", ...o}); let win = null, month = 0, picked = 0;
  function calendar() {
    if (win) return; const back = document.activeElement, e = win = document.createElement("dialog"); e.id = "dcalw"; e.className = "notebox"; e.setAttribute("aria-labelledby", "dcalt"); picked = today(); month = monthOf(picked);
    e.onclose = () => { e.remove(); win = null; (back?.isConnected && back !== document.body ? back : document.querySelector("[data-dcal]"))?.focus({preventScroll:true}); }; /* what opened it may be drawn again meanwhile */ e.onkeydown = v => v.stopPropagation(); document.body.append(e);
    e.onclick = v => { const b = v.target.closest("button"); if (!b) { if (window.clickedBeside?.(e, v)) e.close(); return; } if (b.dataset.c === "x") return e.close(); if (b.dataset.to) { month += +b.dataset.to; const l = Object.keys(all().d).map(Number).filter(d => monthOf(d) === month); picked = month === monthOf(today()) ? today() : l.length ? Math.max(...l) : 0; } else if (b.dataset.day) picked = +b.dataset.day; sheet(); };
    sheet(); e.showModal(); e.querySelector(".x").focus({preventScroll:true});
  }
  function sheet() {
    if (!win) return; const run = open()?.d, /* first: it may close an old attempt */ o = all().d, s = streak(o), now = today(), y = win.querySelector(".dcb")?.scrollTop || 0, from = firstOf(month), end = firstOf(month + 1), lead = (from + 3) % 7, held = d => d >= FIRST && d <= now && (s.on(d) || s.safe.has(d)), had = document.activeElement?.dataset || {}, sel = had.to ? `[data-to="${had.to}"]` : had.day ? `[data-day="${had.day}"]` : ".x";
    const what = d => o[d] ? `${medal(points(o[d].m))[2]}, ${points(o[d].m)} von 30 Punkten` : d === run ? "Noch nicht fertig" : s.safe.has(d) ? "Geschützt, deine Serie geht weiter" : d === now ? "Heute noch offen" : "Nicht gespielt";
    const cell = d => {
      if (d < from || d >= end) return "<li></li>"; const n = `<small>${d - from + 1}</small>`, h = held(d); if (d < FIRST || d > now) return `<li class="off">${n}</li>`;
      return `<li class="${h ? "run" : ""}${h && !held(d - 1) ? " first" : ""}${h && !held(d + 1) ? " last" : ""}${d === now ? " today" : ""}"><button type="button" data-day="${d}" aria-pressed="${d === picked}" aria-label="${esc(say(d, {day:"numeric", month:"long"}))}: ${what(d)}">${n}${o[d] ? badge(points(o[d].m)) : s.safe.has(d) ? SHIELD : "<i></i>"}</button></li>`;
    };
    const mine = Object.keys(o).map(Number).filter(d => d >= from && d < end), r = o[picked];
    win.innerHTML = `<header><h2 id="dcalt">Kalender</h2><button type="button" class="x" data-c="x" aria-label="Schließen" title="Schließen (Esc)">×</button></header><div class="dcb"><ul class="dcs"><li>${FIRE}<b>${s.n}</b><small>Am Stück</small></li><li><b>${s.best}</b><small>Längste Serie</small></li><li><b>${Object.keys(o).length}</b><small>Tage gespielt</small></li></ul>
      <div class="dcm"><button type="button" data-to="-1" aria-label="Voriger Monat"${month <= monthOf(FIRST) ? " disabled" : ""}>${arrow("M15 5l-7 7 7 7")}</button><h3 aria-live="polite">${esc(say(from, {month:"long", year:"numeric"}))}</h3><button type="button" data-to="1" aria-label="Nächster Monat"${month >= monthOf(now) ? " disabled" : ""}>${arrow("M9 5l7 7-7 7")}</button></div>
      <ol class="dcw" aria-hidden="true">${[0, 1, 2, 3, 4, 5, 6].map(i => `<li>${esc(say(4 + i, {weekday:"short"}).replace(".", "").slice(0, 2))}</li>`).join("")}</ol><ol class="dcd">${Array.from({length:42}, (_, i) => cell(from - lead + i)).join("")}</ol>
      <div class="dct" role="status">${picked ? `<p><b>${esc(say(picked, {weekday:"long", day:"numeric", month:"long"}))}</b><span>${what(picked)}</span></p>${r ? `<p class="dsq" aria-hidden="true">${[...r.m].map(c => `<i class="${c === "3" ? "d3" : c === "0" ? "d0" : "d1"}"></i>`).join("")}</p>` : ""}` : ""}</div>
      <ul class="dcl">${MEDALS.map(([p, , n]) => `<li>${badge(p)}<b>${mine.filter(d => medal(points(o[d].m))[0] === p).length}</b><small>${n}</small></li>`).join("")}</ul></div>`;
    win.querySelector(".dcb").scrollTop = y; if (win.open) (win.querySelector(`${sel}:not([disabled])`) || had.to && win.querySelector("[data-to]:not([disabled])") || win.querySelector(".x")).focus({preventScroll:true});
  }
  document.addEventListener("click", v => { if (v.target.closest?.("[data-dcal]")) calendar(); }); for (const t of ["daily", "synced"]) addEventListener(t, sheet);
  /* among the friends who have finished, too. What the store said last is in learn.friends (friends.js), so it is there at once. Before I have finished it says nothing */
  function place(d, r) { const f = load("learn.friends", null), q = f && f.me === load("learn.user", [])[0] && f.quiz?.days?.[d]; if (!q) return ""; const p = points(r.m), l = (f.pals || []).filter(x => x.s === "ok" && q[x.no]).map(x => q[x.no]), n = l.filter(v => v[0] > p || v[0] === p && v[1] < (r.s || 0)).length + 1; return l.length ? `Freunde: Platz ${n} von ${l.length + 1}` : ""; }
  const next = () => `<span class="dnext">Das nächste in <b role="timer">${left()}</b></span>`;
  /* the time runs, and at midnight what shows it is drawn again */
  function clock(again) { let d = today(); const t = setInterval(() => { if (today() !== d) { d = today(); again(); sheet(); } const s = left(); for (const e of document.querySelectorAll(".dnext b")) if (e.textContent !== s) e.textContent = s; }, 500); return t; }

  /* ---- share: how it went, without a word about the questions ---- */
  const ICON = {platinum:"🏆", gold:"🥇", silver:"🥈", bronze:"🥉", none:"🌍"}, squares = m => [...m].map(c => c === "3" ? "🟩" : c === "0" ? "🟥" : "🟨").join("");
  /* a challenge, not a report: [what I did, what I dare you to do]. The second one stands in the picture, too */
  const BOAST = {
    platinum:() => ["Perfekt! 30 von 30 im Quiz des Tages, kein einziger Fehler.", "Kommst du da ran?"],
    gold:p => [`${p} von 30 im Quiz des Tages, das ist Gold!`, "Holst du auch Gold?"],
    silver:p => [`${p} von 30 im Quiz des Tages, das ist Silber!`, "Holst du Gold?"],
    bronze:p => [`${p} von 30 im Quiz des Tages, das war knifflig.`, "Schaffst du mehr?"],
    none:p => [`Nur ${p} von 30 im Quiz des Tages, das hat mich kalt erwischt.`, "Rettest du meine Ehre?"]
  };
  const boast = p => BOAST[medal(p)[1]](p), words = (d, m) => { const p = points(m); return [ICON[medal(p)[1]], ...boast(p)].join(" ") + `\n#${number(d)} ${squares(m)}\n`; };
  const share = d => { const r = of(d), p = points(r.m); return HIST.share(HIST.dailyCard({no:number(d), p, m:r.m, medal:medal(p), row:streak().n, dare:boast(p)[1]}), words(d, r.m), `${PAGE}?day=${new Date(d * 864e5).toISOString().slice(0, 10)}&got=${p}`, {day:d, p}, "Das Bild kommt mit dem Link."); };

  /* ---- the card at the top of the start page: one line, after the round even lower, the words lead to the result. Its two heights are fixed in daily.css, so nothing moves when it is drawn. The week is on the page of the quiz ---- */
  const row = () => { const n = streak().n; return n > 1 ? `<button type="button" class="drow" data-dcal title="${inRow(n)}" aria-label="${inRow(n)}. Kalender">${FIRE}<b>${n}</b></button>` : ""; };
  function card(e) {
    let rank = () => {}; const draw = () => {
      const run = open(), d = run ? run.d : today(), r = of(d), p = r && points(r.m), old = d < today(), go = `${PAGE}?start`; e.className = r ? `done${(load("learn.friends", {}).pals || []).some(x => x.s === "ok") ? " pals" : ""}` : ""; /* with friends their line has its place from the beginning */
      e.innerHTML = `<div class="dcard">${r ? badge(p) : CAL}<${r ? `a href="${PAGE}"` : "div"} class="dsay"><h2>${r ? `${p >= 12 ? `<span class="dmn">${medal(p)[2]}: </span>` : ""}${p} von 30 Punkten` : "Quiz des Tages"}</h2><p>${r ? `<span class="dnext">${next()}</span> <span class="drank"></span>` : run ? `<span>${old ? "Das Quiz von gestern ist noch offen." : `Frage ${Math.min(10, run.log.length + 1)} von 10 wartet.`}</span>` : `<span>10 Fragen, für alle gleich.</span> ${next()}`}</p></${r ? "a" : "div"}>${row()}<div class="dbtns">${r ? `<button class="btn" id="dshare" aria-label="Teilen" title="Teilen">${HIST_ICON}</button>${missed(r).length ? `<a class="btn dmore" href="${PAGE}?practice">Fehler üben</a>` : ""}` : `<a class="btn main dplay" href="${go}">${run ? "Weiter" : "Spielen"}</a>`}</div></div>`;
      rank = () => { const a = e.querySelector(".drank"), t = r ? place(d, r) : ""; if (a && a.textContent !== t) a.textContent = t; }; rank(); const b = e.querySelector("#dshare"); if (b) b.onclick = () => share(d);
    };
    draw(); clock(draw); for (const t of ["daily", "synced"]) addEventListener(t, draw); addEventListener("friends", () => rank()); addEventListener("storage", v => { if (v.key === KEY || v.key === RUN) draw(); }); addEventListener("pageshow", v => { if (v.persisted) draw(); }); addEventListener("load", () => { window.Sync?.on?.(draw); send(); }); return draw;
  }
  const HIST_ICON = '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M12 3v12M7.500 7.500 12 3l4.500 4.500M5 13v6.500h14V13" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';

  return {FIRST, RUN, PAGE, KEEP, today, begins, file, number, left, all, of, points, medal, missed, settle, open, sum, streak, send, forget, badge, week, next, clock, squares, words, share, card, inRow, load, save, esc, lang, CAL, FIRE, ICON:HIST_ICON};
})();
