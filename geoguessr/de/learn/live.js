/* made by learn/tools/translate.js from learn/live.js and learn/tools/de/, do not edit */
/* Live duel on two devices: a lobby, both press Ready, three seconds, then both play the same questions at the same time and see how far the other one is.
   One opens the lobby, the other one comes by QR code, link or by typing the six digits on the start page. The store in the cloud (sync/worker.js, class Match) only passes on what was answered.
   Who has finished first watches the other one at once, and so does everybody who comes to a duel that is full (see "watching"). Emotes: six of them, in the lobby, during and after the round.
   Who opens the lobby is the host: only the host chooses the quiz and how to play, locks the lobby, removes somebody or lets somebody who watches play. The others see all of it, also while the host is still looking for a quiz.
   #duel=<code>  on the start page: goes on to the quiz of that lobby. On a quiz: its lobby opens. With w behind the code: to watch, with p: the host chooses a quiz on this page. The round itself is in duel.js, Q.rival has live: true */
"use strict";
window.Live = (() => {
  const API = window.Sync.API, esc = s => String(s).replace(/[&<>"]/g, c => `&#${c.charCodeAt(0)};`), root = location.protocol === "file:" ? "https://dernamenlosedaniel.github.io/random/geoguessr/" : new URL(document.documentElement.lang === "en" ? "." : "..", location.href).href;
  const name = () => User.shown();
  const me = () => { let v = null; try { v = sessionStorage.getItem("learn.me"); if (!v) sessionStorage.setItem("learn.me", v = Sync.random(16)); } catch {} return v || (me.v ||= Sync.random(16)); }; // stays when the page is loaded again
  let ws = null, code = "", st = null, d = null, round = 0, rival = null, mine = [], sent = [], ms = 0, tries = 0, again = 0, beat = 0, clock = 0; const q = s => d?.querySelector(s), kit = () => Duel.kit, $e = s => document.querySelector(s); let eye = null, list = [], at = null, pick = false, peek = null, told = "", joined = ""; // pick: I choose another quiz, peek: what the host is looking at, joined: the quiz this page was opened for

  /* ---- the connection. It comes back by itself, the store tells everything once more ---- */
  const send = o => { if (ws?.readyState === 1) ws.send(JSON.stringify(o)); };
  function connect() {
    clearTimeout(again); clearInterval(beat); const s = ws = new WebSocket(`${API.replace(/^http/, "ws")}/d/${code}/ws?id=${me()}&name=${encodeURIComponent(name())}${eye && !eye.own ? "&watch=1" : ""}`); let heard = Date.now();
    s.onopen = () => { tries = 0; if (sent.length) send({t:"got", r:round, i:sent}); if (mine.length || ms) send({t:"log", r:round, l:mine, ...(ms ? {ms} : {})}); if (rival && !ms) all(); beat = setInterval(() => { if (Date.now() - heard > 45000) { s.close(); return lost({}); } if (s.readyState === 1) s.send("ping"); }, 20000); };
    s.onmessage = e => { heard = Date.now(); if (e.data === "pong" || s !== ws) return; const m = JSON.parse(e.data); if (m.t === "tell") all(); else if (m.t === "see") saw(m); else if (m.t === "emo") fly(m); else if (m.t === "pick") { peek = m.q; if (d) draw(); else if (eye && !eye.own) look(true); } else if (m.t === "role") role(!!m.watch); else if (eye && !eye.own && m.t !== "state") heardOf(m); else if (m.t === "a") { if (rival && m.r === round) { rival.log.push(m.l); if (eye) look(); } } else if (m.t === "got") { if (rival && m.r === round) theirs(m.i); } else if (m.t === "state") news(m); };
    const lost = s.onclose = e => { if (s !== ws || !code) return; ws = null; clearInterval(beat); if (e.code === 4003) return fail(WHY.kicked); if (e.code === 4000 || ++tries > 12) return fail(e.code === 4000 ? "Dieses Duell ist vorbei. Eröffne ein neues." : "Keine Verbindung. Bitte versuch es noch einmal."); st = st && {...st, lost:true}; draw(); again = setTimeout(connect, Math.min(4000, 400 * tries)); };
  }
  addEventListener("online", () => { if (code && !(ws?.readyState < 2)) connect(); }); document.addEventListener("visibilitychange", () => { if (!document.hidden && code && !(ws?.readyState < 2)) connect(); });
  function drop() { if (eye) leave(true); at = peek = null; joined = ""; const s = ws; ws = null; code = ""; st = null; round = 0; clearTimeout(again); clearInterval(beat); clearInterval(clock); s?.close(); }
  async function ask(method, path, body) { try { const r = await fetch(API + path, {method, ...(body ? {body:JSON.stringify(body)} : {})}); return await r.json(); } catch { return {error:"net"}; } }
  const WHY = {gone:"Dieser Code gilt nicht. Eine Lobby ist 30 Minuten offen.", busy:"Dieses Duell ist voll.", locked:"Diese Lobby ist gesperrt.", kicked:"Du wurdest aus dieser Lobby entfernt.", wait:"Zu viele falsche Codes. Bitte warte 15 Minuten.", net:"Keine Verbindung. Bitte versuch es noch einmal."};

  /* ---- the host has chosen another quiz: everybody goes to its page and comes back into the same lobby ---- */
  const quizOf = () => { const k = kit(), keys = k.keys(), [page, query] = k.link().split(/(?=\?)/); return {page, query, title:k.title, what:k.tags(), n:keys.length, check:Duel.check(keys)}; }, linkOf = q => q.page + q.query;
  function go(q, how = "") { const u = new URL(q, location.href); if (u.pathname + u.search === location.pathname + location.search) { location.hash = `duel=${code}${how}`; location.reload(); } else location.assign(`${q}#duel=${code}${how}`); }
  function moved(m) { const q = linkOf(m.quiz); if (!joined || q === joined || m.phase === "play" || m.me?.host || document.body.classList.contains("quiz")) return false; joined = q; st = m; if (kit().link() === q) return false; go(q, m.watch ? "w" : ""); return true; }
  function role(watch) { // the host lets somebody else play
    if (watch) { shut(); eye = {own:false, off:false, at:0, p:[]}; } else { leave(true); st = null; } round = 0; rival = null; connect(); if (!watch) lobby();
  }
  function choose() { send({t:"ready", v:false}); shut(); pick = true; told = ""; kit().other(); peeked(); }
  let slow = 0; const peeked = () => { clearTimeout(slow); slow = setTimeout(() => { if (!pick) return; const q = {...quizOf(), lang:document.documentElement.lang}, s = JSON.stringify(q); if (s !== told) { told = s; send({t:"pick", q}); } }, 150); }; // the others see what I look at
  function picked(yes) { // yes: this quiz, else back to the one before
    if (!pick) return; pick = false; clearTimeout(slow); const q = quizOf(); send(yes ? {t:"pick", q, done:true} : {t:"pick"}); if (yes) { st = {...st, quiz:q, phase:"lobby"}; joined = linkOf(q); picker.close(); } else if (linkOf(q) !== linkOf(st.quiz)) return setTimeout(go, 60, linkOf(st.quiz)); lobby();
  }
  const maps = () => { const page = location.pathname.split("/").pop(), {maps, categories} = window.LEARN_CATALOG, by = {}; for (const m of maps) if (/^learnable-/.test(m.page)) (by[categories.find(c => c.id === m.cat)?.title || m.topic] ||= []).push(m); return `<label class="lmap"><span>Karte</span><select name="lmap">${Object.entries(by).map(([t, ms]) => `<optgroup label="${esc(t)}">${ms.map(m => `<option value="${m.page}"${m.page === page ? " selected" : ""}>${esc(HIST.nameOf(m))}</option>`).join("")}</optgroup>`).join("")}</select></label>`; };

  /* ---- what the store says ---- */
  function news(m) {
    if (moved(m)) return; if (m.watch) return crowd(m); const first = !st, was = st?.you; st = m; const {you} = m; if (!first && you && m.phase !== "play") { if (!was) nudge(`${you.name || "Dein Gegner"} ist da`); else if (you.ready && !was.ready) nudge(`${you.name || "Dein Gegner"} ist bereit`); }
    if (m.phase === "play" && m.round !== round) { if (m.in <= 0) { round = m.round; send({t:"quit"}); return draw(); } return count(m); } // the page was loaded again in the middle of a duel: that one is lost
    if (rival && m.round === round && you) { if (you.log.length >= rival.log.length) rival.log = you.log; rival.name = you.name; if (rival.team) theirs(you.got); rival.right = rival.log.filter(Duel.good).length; rival.out = you.out; const over = !rival.ms && !rival.gone && (you.ms || you.out); rival.ms = you.ms; if (you.out) rival.gone = true; if (eye && (rival.ms || rival.gone)) leave(); if (over && ms) Duel.redo(); if (m.phase === "over" && !rival.team) { rival.wins = [m.me.wins, you.wins]; const e = $e(".vbox .series"); if (e) { e.textContent = series(rival); e.hidden = !e.textContent; } } }
    if (!d && !pick && !first && you?.ready && m.phase !== "play" && !document.body.classList.contains("quiz") && kit().link() === m.quiz.page + m.quiz.query) lobby(); else draw(); // the other one wants a rematch
  }
  const theirs = is => { let n = 0; for (const i of is) { const k = rival.list[i], both = rival.mine.has(k); if (!k || rival.got.has(k) || both && rival.first) continue; rival.got.add(k); n++; if (!both) Duel.got(k); } if (n && ms) Duel.redo(); }; // together: what the other one has solved is solved here, too. Both at the same moment: it counts for the first player, on both sides
  const order = seed => { const k = kit(), keys = k.keys(), r = Duel.from(seed), mix = [...keys]; for (let i = mix.length - 1; i > 0; i--) { const j = r() * (i + 1) | 0; [mix[i], mix[j]] = [mix[j], mix[i]]; } return k.row() ? k.inOrder(keys) : mix; };
  const series = r => r.wins && r.wins[0] + r.wins[1] > 1 ? `Duelle bisher: ${r.wins[0]} : ${r.wins[1]}` : "";
  let title = ""; function nudge(t) { if (!document.hidden) return; title ||= document.title; document.title = `● ${t}`; } document.addEventListener("visibilitychange", () => { if (!document.hidden && title) { document.title = title; title = ""; } }); // in another tab: the name of this one says what has happened

  /* ---- leaving asks first when somebody is there: the lobby, and a round that is running ---- */
  function sure(t, why, yes, go) {
    if ($e("#leave")) return; const e = document.createElement("dialog"); e.id = "leave"; e.innerHTML = `<h2>${t}</h2><p>${why}</p><div class="row"><button class="btn main" data-s="">Bleiben</button><button class="btn" data-s="1">${yes}</button></div>`; document.body.append(e);
    e.onclose = () => e.remove(); e.onkeydown = v => v.stopPropagation(); e.onclick = v => { const b = v.target.closest("[data-s]"); if (!b) return; e.close(); if (b.dataset.s) go(); }; e.showModal(); e.querySelector("button").focus();
  }
  const others = () => !!st?.you || !!st?.crowd?.length, away = () => { if (!d) return; if (!others()) return d.close(); const e = d; sure("Lobby verlassen?", st.me?.host && st.you ? `${esc(st.you.name || "Dein Gegner")} ist dann Gastgeber.` : "Mit der Nummer kannst du zurückkommen.", "Verlassen", () => { if (d === e) e.close(); }); };
  const busy = () => !!rival && !ms && !rival.gone && !rival.left && document.body.classList.contains("quiz"), give = go => sure("Aufgeben?", `Das Duell läuft. ${rival.team || !rival.name ? "Für dich ist es dann vorbei." : `Dann gewinnt ${esc(rival.name)}.`}`, "Aufgeben", go); let free = false;
  document.addEventListener("click", e => { const b = !free && busy() && e.target.closest?.("header a,header button"); if (!b) return; e.preventDefault(); e.stopImmediatePropagation(); give(() => { free = true; if (b.id !== "go") $e("#go").click(); b.click(); free = false; }); }, true);
  addEventListener("keydown", e => { if (e.key === "Escape" && busy() && !$e("dialog[open]")) { e.preventDefault(); e.stopImmediatePropagation(); give(() => { free = true; $e("#go").click(); free = false; }); } }, true); addEventListener("beforeunload", e => { if (busy()) e.preventDefault(); });
  function count(m) { // both are ready
    nudge("Das Duell beginnt");
    round = m.round; mine = []; sent = []; ms = 0; at = null; const end = performance.now() + m.in, k = kit(); list = order(m.seed); rival = {live:true, team:m.team, first:!m.seat, list, got:new Set(), mine:new Set(), name:m.you?.name || "", seed:m.seed, keys:m.team && m.seat ? [...list].reverse() : list, /* together: one starts from the end */ solved(ks) { ks.forEach(k => rival.mine.add(k)); const is = ks.map(k => list.indexOf(k)).filter(i => i >= 0); if (is.length) { sent.push(...is); send({t:"got", r:round, i:is}); } }, log:[], right:0, ms:0, tell(l) { mine.push([mine.length, Math.round(l[1]), l[2]]); send({t:"a", r:round, l:mine.at(-1)}); }, done(o) { ms = Math.max(1, Math.round(o.ms)); send({t:"log", r:round, l:mine, ms}); }, quit() { rival.left = true; send({t:"quit"}); }, see(f, w) { const k = list.indexOf(f); if (k >= 0) send({t:"see", r:round, ...(at = {k, w})}); /* what I am asked, and what I clicked instead */ }};
    if (!d) open(); let was = 0; clearInterval(clock); const step = () => { const left = end - performance.now(), n = Math.min(3, Math.ceil(left / 1000)); if (left <= 0) { clearInterval(clock); shut(); Duel.against(rival); return k.start(); } if (n !== was) { was = n; d.innerHTML = `<div class="count" role="timer" aria-live="assertive"><b>${n}</b><p>${!rival.name ? "Mach dich bereit" : rival.team ? `Zusammen mit ${esc(rival.name)}` : `Gegen ${esc(rival.name)}`}</p></div>`; } }; step(); clock = setInterval(step, 40);
  }

  /* ---- watching. eye: {own: I have finished and watch the other one, off: stopped, still connected, at: which player, p: [{name, log, ms, out, now: the question, bad: what was clicked instead, ok, no: right and wrong at the first try}]} ---- */
  const EYE = '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M2 12s3.600-6.500 10-6.500S22 12 22 12s-3.600 6.500-10 6.500S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></svg>', blank = () => ({name:"", log:[], ms:0, out:false, now:null, bad:null, ok:new Set(), no:new Set()}), good = p => st?.team ? p.ok.size : p.log.filter(Duel.good).length;
  function all() { if (!at || !rival || ms) return; const [ok, no] = Duel.sets(), is = ks => ks.map(k => list.indexOf(k)).filter(i => i >= 0); send({t:"see", r:round, ...at, ok:is(ok), no:is(no)}); } // for somebody who has begun to watch
  function saw(m) {
    const p = eye?.p[eye.own ? 0 : m.s], k = list[m.k]; if (!p || !k || m.r !== round) return; if (m.ok) { p.ok = new Set(m.ok.map(i => list[i])); p.no = new Set(m.no.map(i => list[i])); p.now = null; }
    if (p.now && !p.no.has(p.now) && m.w === undefined && !st.team /* there "got" tells it */) p.ok.add(p.now); p.now = k; p.bad = m.w ?? null; if (p.bad !== null) p.no.add(k); look();
  }
  function heardOf(m) { const p = eye.p[m.s]; if (!p || m.r !== round) return; if (m.t === "a") { if (!p.log.some(l => l[0] === m.l[0])) p.log.push(m.l); } else for (const i of m.i) if (!p.no.has(list[i])) p.ok.add(list[i]); look(); }
  function crowd(m) { // the duel was full: I watch
    if (!eye || eye.own) { shut(); rival = null; eye = {own:false, off:false, at:0, p:[]}; } st = m; if (m.round !== round) { round = m.round; list = order(m.seed); eye.p = []; }
    eye.p = m.who.map((w, i) => Object.assign(eye.p[i] || blank(), {name:w.name || `Spieler ${i + 1}`, log:w.log, ms:w.ms, out:w.out, ready:w.ready, on:w.on, host:w.host})); for (const p of eye.p) if (p.ms && p.now && !p.no.has(p.now)) { p.ok.add(p.now); p.now = null; } if (!eye.p[eye.at]) eye.at = 0;
    clearInterval(clock); if (m.in > 0) { eye.from = performance.now() + m.in; clock = setInterval(() => { if (performance.now() > eye?.from) clearInterval(clock); if (eye) look(true); }, 200); } look();
  }
  function watch() { if (!rival || rival.team || rival.ms || rival.gone || !ms || !code) return false; eye = {own:true, off:false, at:0, p:[{...blank(), name:rival.name || "Dein Gegner", get log() { return rival.log; }, set log(v) {}}]}; look(); return true; } // at the end of a round
  function leave(still) { if (!eye) return; const {own} = eye; eye = null; look(); if (!own) { const h = $e("#hud"); h.hidden = true; h.innerHTML = ""; if (!still) drop(); } } // for good: another quiz begins, or the duel is over
  const boss = () => [st?.me, st?.you, ...(eye?.p || [])].find(p => p?.host), shown = () => { const k = kit(), q = peek, m = q && window.LEARN_CATALOG?.maps.find(m => m.page === q.page); return q ? [m ? HIST.nameOf(m) : q.title, ...(q.lang === document.documentElement.lang ? q.what : [q.n])] : [k.title, ...k.tags()]; };
  function look(quiet) {
    const h = $e("#hud"), k = kit(), on = !!eye && !eye.off; let b = h.querySelector(":scope>.watch"); document.body.classList.toggle("watching", on); if (!eye || eye.own && eye.off) { b?.remove(); return k.look(); }
    const {phase} = st, p = eye.p[eye.at], n = st.quiz.n, sig = [on, phase, eye.p.length].join(); if (b?.dataset.sig !== sig) {
      b?.remove(); b = document.createElement("div"); b.className = "watch"; b.dataset.sig = sig; if (!eye.own) { k.seat(); h.innerHTML = ""; h.hidden = false; } h.prepend(b);
      b.innerHTML = `<div class="rtop"><h2>${EYE}<span>${on ? "Zuschauen" : "Live-Duell"}</span></h2>${on ? '<button class="btn" data-w="stop">Zuschauen beenden</button>' : ""}</div>${eye.own ? "" : Duel.tags([k.title, ...k.tags()])}<div class="wwho">${eye.own ? "<span></span><span></span>" : eye.p.map((_, i) => `<button type="button" data-w="${i}"></button>`).join("")}</div>${on ? `<div class="bar foe"><i></i></div><p class="wn"></p><p class="wq"></p>${faces()}` : '<div class="row"><button class="btn main" data-w="go">Zuschauen</button><button class="btn" data-w="leave">Verlassen</button></div>'}`;
    }
    const set = (e, t) => { if (e && e.innerHTML !== t) e.innerHTML = t; }, w = b.querySelectorAll(".wwho>*"); if (eye.own) { set(w[0], `Du <b>${mine.filter(Duel.good).length}</b>`); set(w[1], `<b>${good(p)}</b> ${esc(p.name)}`); } else eye.p.forEach((o, i) => { set(w[i], `<span>${esc(o.name)}</span><b>${phase === "lobby" ? !o.on ? "Offline" : o.ready ? "Bereit" : "…" : good(o)}</b>`); w[i].setAttribute("aria-pressed", on && i === eye.at); w[i].disabled = !on; });
    if (!eye.own) { const q = Duel.tags(shown()); if (b.querySelector(".which").outerHTML !== q) b.querySelector(".which").outerHTML = q; }
    if (on) {
      const wait = Math.ceil((eye.from - performance.now()) / 1000), T = Duel.time, [x, y] = eye.p, r = o => o.log.filter(Duel.good).length, won = x && y && (x.out ? -1 : y.out ? 1 : Duel.won({right:r(y), ms:y.ms}, r(x), x.ms));
      set(b.querySelector(".wn"), phase === "lobby" || !p ? peek ? `${esc(boss()?.name || "Spieler 1")} wählt das Quiz aus` : "Es geht los, sobald beide bereit sind." : wait > 0 && phase === "play" ? `Start in ${wait}` : phase === "over" && !eye.own ? st.team ? "Gemeinsam geschafft" : !won ? "Unentschieden" : `${esc((won > 0 ? x : y).name)} gewinnt` : p.out ? "Hat das Duell verlassen" : p.ms ? `Fertig in ${T(p.ms)}` : p.log.length >= n || st.team ? "Fast fertig" : `Frage ${p.log.length + 1} von ${n}`);
      set(b.querySelector(".wq"), phase === "play" && p?.now && !p.ms && !p.out && !(wait > 0) ? `<b>${esc(k.what(p.now))}</b>${p.bad === null ? "" : `<span class="bad">✗ ${p.bad ? esc(k.spot(p.bad)) : "Keine Antwort"}</span>`}` : ""); b.querySelector(".foe i").style.setProperty("--k", p && phase !== "lobby" ? Math.min(1, (st.team ? p.ok.size : p.log.length) / n) : 0);
    }
    if (!quiet) k.look();
  }

  /* ---- emotes ---- */
  const FACES = ["👍", "😂", "😮", "😭", "🔥", "👋"], faces = () => `<div class="emos" role="group" aria-label="Emotes">${FACES.map((f, i) => `<button type="button" data-e="${i}" aria-label="${f}">${f}</button>`).join("")}</div>`; let last = 0;
  function fly(m) { // above the name it comes from. s: the seat, -1: somebody who watches, "me"
    const own = m.s === "me", left = own || eye && !eye.own && m.s === 0, el = own && eye && !eye.own ? $e(".watch .emos") : m.s === -1 ? $e("#duel .seats") || $e(".watch .wn") || $e("#foe") || $e(".versus") : d ? d.querySelectorAll(".seat")[left ? 0 : 1] : $e("body.watching .watch") ? document.querySelectorAll(".wwho>*")[left ? 0 : 1] : $e("#foe") ? $e(`#foe>span:${left ? "first" : "last"}-child`) : document.querySelectorAll(".versus>div")[left ? 0 : 1] || $e(".versus") || $e("#hud"); if (!el) return;
    const b = el.getBoundingClientRect(), e = document.createElement("div"); e.className = "emofly"; e.textContent = FACES[m.v] || ""; if (m.s === -1 && m.name) { const s = document.createElement("small"); s.textContent = m.name; e.append(s); } e.style.left = Math.max(34, Math.min(innerWidth - 34, b.left + b.width / 2)) + "px"; e.style.top = Math.max(60, b.top + b.height / 2) + "px"; (d || document.body).append(e); setTimeout(() => e.remove(), 1900);
  }
  document.addEventListener("click", e => {
    const b = e.target.closest?.("[data-w],[data-e]"), pop = $e("#foe .emos"); if (pop && !e.target.closest(".emob")) pop.remove(); if (!b) return; const {w, e:v} = b.dataset;
    if (v === "open") { if (pop) pop.remove(); else b.insertAdjacentHTML("afterend", faces()); return; } if (v) { const t = Date.now(); if (t - last < 600) return; last = t; send({t:"emo", v:+v}); return fly({v:+v, s:"me"}); }
    if (w === "leave") return leave(); if (w === "go" && !eye) watch(); if (!eye) return; if (w === "stop") eye.off = true; else if (w === "go") eye.off = false; else eye.at = +w; look(); $e(eye.off ? "[data-w=go]" : "[data-w=stop]")?.focus({preventScroll:true});
  });
  document.addEventListener("pointerdown", e => { if (e.target.closest?.("#foe [data-e]")) e.preventDefault(); }); // the cursor stays in the field

  /* ---- the lobby ---- */
  const address = () => `${root}learnable-overview.html#duel=${code}`, shut = () => { const e = d; d = null; e?.close(); };
  function open() { shut(); const e = Duel.box(""); e.classList.add("lobby"); e.addEventListener("close", () => { if (d !== e) return; d = null; if (!st || st.phase !== "play") { send({t:"quit"}); drop(); } else clearInterval(clock); }); d = e; return e; }
  function lobby() {
    const k = kit(); if (st && k.link() !== linkOf(st.quiz)) return go(linkOf(st.quiz)); // something else was played in between: back to the quiz of this duel
    open().innerHTML = `<button class="x" data-l="close" aria-label="Schließen">×</button><h2>${Duel.SWORDS}<span>Live-Duell</span></h2><div class="lquiz"><div><small></small><p class="which"></p></div><button class="btn" data-l="quiz" hidden>Ändern</button></div><div class="dinv" hidden></div>
      <div class="seats"><div class="seat"><i class="crown" hidden title="Gastgeber">${CROWN}</i>${Duel.who()}<span></span><em title="Gewonnene Duelle" hidden></em></div><div class="seat"><i class="crown" hidden title="Gastgeber">${CROWN}</i><b></b><span></span><em title="Gewonnene Duelle" hidden></em><button class="kick" data-kick="" hidden></button></div></div><div class="lcrowd"></div>
      <div class="dteam" role="group" aria-label="Wie ihr spielt"><button data-t="">Gegeneinander</button><button data-t="1">Gemeinsam</button></div><div class="lset"><button class="btn" data-l="lock"></button><span class="lcode" hidden></span><button class="btn" data-l="link" hidden>Link kopieren</button></div><div class="lface" hidden>${faces()}</div><button class="btn main" data-l="ready">Bereit</button><p class="small soft dhint"></p>`;
    q("[data-l=close]").onclick = away; d.addEventListener("cancel", e => { if (others()) { e.preventDefault(); away(); } }); d.addEventListener("keydown", e => { if (e.key === "Escape" && others()) { e.preventDefault(); away(); } }); Duel.named(d, () => send({t:"name", v:name()})); q("[data-l=quiz]").onclick = choose; q("[data-l=lock]").onclick = () => send({t:"lock", v:!st.lock}); copies(q("[data-l=link]"));
    d.querySelectorAll("[data-t]").forEach(e => e.onclick = () => { if (st && !!e.dataset.t !== st.team) send({t:"team", v:!!e.dataset.t}); }); q("[data-l=ready]").onclick = () => { if (st) send({t:"ready", v:!st.me.ready}); };
    d.addEventListener("click", e => { const b = e.target.closest("[data-kick],[data-swap]"); if (!b) return; if (b.dataset.swap) return send({t:"swap", w:+b.dataset.swap}); if (!b.classList.contains("sure")) { b.classList.add("sure"); b.textContent = "Entfernen?"; return setTimeout(() => { if (b.isConnected) { b.classList.remove("sure"); b.textContent = ""; } }, 2600); } send({t:"kick", ...(b.dataset.kick ? {w:+b.dataset.kick} : {})}); b.classList.remove("sure"); b.textContent = ""; }); draw();
  }
  const CROWN = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 18h18l1.500-11-6 4L12 4 7.500 11l-6-4z" fill="#f2b01e" stroke="#a86f00" stroke-width="1.300" stroke-linejoin="round"/></svg>', LOCK = on => `<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.200" stroke-linejoin="round" stroke-linecap="round"><rect x="4.500" y="11" width="15" height="9.500" rx="2"/><path d="${on ? "M8 11V8a4 4 0 0 1 8 0v3" : "M8 11V7a4 4 0 0 1 7.600-1.700"}"/></svg>`;
  function copies(c) { // the button that sends the invitation
    const words = `Live-Duell: ${[kit().title, ...kit().tags()].join(", ")}.`; if (navigator.share && matchMedia("(pointer:coarse)").matches) { c.textContent = "Link senden"; c.onclick = () => navigator.share({text:words, url:address()}).catch(() => {}); return; }
    c.onclick = () => { const say = t => { c.textContent = t; setTimeout(() => c.textContent = "Link kopieren", 1600); }; (navigator.clipboard ? navigator.clipboard.writeText(`${words} ${address()}`) : Promise.reject()).then(() => say("Kopiert"), () => say("Hier nicht möglich")); };
  }
  function draw() {
    if (!q(".seats")) return; const [a, b] = d.querySelectorAll(".seat"), {me:i, you} = st || {}, inv = q(".dinv"), go = q("[data-l=ready]"), host = i ? !!i.host : !code || null, chip = (e, p, none) => { const s = e.querySelector("span"); s.className = p?.ready ? "yes" : ""; s.textContent = p ? p.on ? p.ready ? "Bereit" : "Nicht bereit" : "Offline" : none; e.querySelector(".crown").hidden = !p?.host; const w = e.querySelector("em"); w.hidden = !((i?.wins || 0) + (you?.wins || 0)) || !p; w.textContent = p?.wins || 0; };
    const w = q(".which"), tags = Duel.tags(shown()); if (w.outerHTML !== tags) w.outerHTML = tags; q(".lquiz").classList.toggle("live", !!peek); q(".lquiz small").textContent = peek ? `${boss()?.name || "Spieler 1"} wählt das Quiz aus` : ""; q("[data-l=quiz]").hidden = !i?.host;
    for (const e of d.querySelectorAll("[data-t]")) { e.setAttribute("aria-pressed", !!e.dataset.t === !!st?.team); e.disabled = !host; } chip(a, i, "…"); b.classList.toggle("none", !you); b.querySelector("b").textContent = you ? you.name || "Dein Gegner" : st?.lock ? "Gesperrt, niemand kann beitreten" : "Warte auf den zweiten Spieler"; chip(b, you, ""); q(".seat .kick").hidden = !host || !you; q(".seat .kick").title = "Aus der Lobby entfernen"; go.disabled = !i || !!st.lost; go.textContent = i?.ready ? "Nicht bereit" : "Bereit"; go.classList.toggle("main", !i?.ready); go.classList.toggle("nudge", !!you?.ready && !i?.ready);
    const lock = q("[data-l=lock]"), face = `${LOCK(st?.lock)}<span>${st?.lock ? "Gesperrt" : "Offen"}</span>`; if (lock.dataset.on !== String(!!st?.lock)) { lock.dataset.on = !!st?.lock; lock.innerHTML = face; } lock.disabled = !i?.host; lock.title = st?.lock ? "Niemand sonst kann beitreten" : "Mit der Nummer kann jeder beitreten"; lock.setAttribute("aria-pressed", !!st?.lock); q(".lcode").hidden = q("[data-l=link]").hidden = !you || !!st?.lock; q(".lcode").textContent = `${code.slice(0, 3)} ${code.slice(3)}`;
    const crowd = (st?.crowd || []).map(c => `<span class="wchip">${EYE}<b>${esc(c.name || "Gast")}</b>${i?.host ? `<button data-swap="${c.no}" title="Mitspielen lassen">Mitspielen</button><button class="kick" data-kick="${c.no}" title="Aus der Lobby entfernen"></button>` : ""}</span>`).join(""); if (q(".lcrowd").dataset.was !== crowd) { q(".lcrowd").dataset.was = crowd; q(".lcrowd").innerHTML = crowd; }
    q(".lface").hidden = !you; q(".dhint").textContent = st?.lost ? "Verbinde neu …" : i?.ready ? you ? "Es geht los, sobald beide bereit sind." : "Du bist bereit." : st?.team ? "Ihr löst das Quiz im Team, jeder von einem Ende aus." : "Gleiche Fragen für beide. Mehr richtige Antworten gewinnen."; inv.hidden = !code || !!you || !!st?.lock; if (code && inv.dataset.code !== code) {
      inv.dataset.code = code; inv.innerHTML = `<div class="cqr">${QR(address())}</div><div><p>Scanne den Code mit dem anderen Gerät oder tippe ihn auf der Startseite ein:</p><p class="ccode">${code.slice(0, 3)} ${code.slice(3)}</p><button class="btn" data-l="copy">Link kopieren</button></div>`; copies(q("[data-l=copy]"));
    }
  }
  function fail(t) { drop(); shut(); const e = Duel.box(`<h2>${Duel.SWORDS}<span>Live-Duell</span></h2><p>${t}</p><div class="row"><button class="btn main">OK</button></div>`); e.querySelector("button").onclick = () => e.close(); }
  const reset = () => { pick = false; drop(); rival = null; mine = []; sent = []; ms = 0; };
  async function host() { // for the quiz that is chosen right now
    reset(); lobby(); const e = d, o = quizOf(), [r] = await Promise.all([ask("POST", "/d", {...o, me:me()}), User.soon(900)]); if (d !== e) return; if (!r.code) return fail(WHY[r.error] || WHY.net); code = r.code; joined = linkOf(o); connect(); draw();
  }
  async function join(c, how = "") { // on a quiz, by its address
    reset(); if (!how) lobby(); const e = d, [r] = await Promise.all([ask("GET", `/d/${c}?id=${me()}`), User.soon(900)]); if (d !== e) return; if (!r.quiz) return fail(WHY[r.error] || WHY.net); if (how !== "p" && r.quiz.check !== Duel.check(kit().keys())) return fail("Die beiden Geräte haben verschiedene Versionen dieser Karte. Bitte lade die Seite auf beiden neu.");
    code = c; joined = linkOf(r.quiz); if (how === "p") { st = {quiz:r.quiz, phase:"lobby", me:{host:true}}; pick = true; told = ""; kit().other(); } else if (how === "w" || r.watch) { shut(); eye = {own:false, off:false, at:0, p:[]}; } connect(); if (how === "p") ws.addEventListener("open", peeked);
  }
  async function find(c) { // on the start page: which quiz is it?
    const r = await ask("GET", `/d/${c}?id=${me()}`); if (r.quiz && CAT.maps.some(m => m.page === r.quiz.page)) { location.assign(`${r.quiz.page}${r.quiz.query}#duel=${c}`); return ""; } return WHY[r.error] || WHY.net;
  }
  function enter(c) { // the window on the start page
    const e = Duel.box(`<button class="x" aria-label="Schließen">×</button><h2>${Duel.SWORDS}<span>Einem Duell beitreten</span></h2><p>Tippe die sechs Ziffern vom anderen Gerät ein.</p><form><input id="dcode" type="text" inputmode="numeric" autocomplete="off" maxlength="7" placeholder="000 000" aria-label="Code"><p class="small bad" role="status"></p><button class="btn main">Beitreten</button></form><p class="small soft">Duell eröffnen: Quiz wählen und „Duell“ drücken.</p>`), f = e.querySelector("#dcode"), say = e.querySelector("[role=status]");
    const go = async () => { const v = f.value.replace(/\D/g, ""); if (v.length !== 6 || f.disabled) return; f.disabled = true; say.textContent = ""; const t = await find(v); if (!e.isConnected) return; say.textContent = t; if (t) { f.disabled = false; f.select(); } };
    e.querySelector(".x").onclick = () => e.close(); e.querySelector("form").onsubmit = v => { v.preventDefault(); go(); }; f.oninput = go; if (c) { f.value = c; go(); } else f.focus();
  }
  const begin = () => { const c = /^#duel=(\d{6})[wp]?$/.exec(location.hash); if (c && !Duel.kit) { history.replaceState(null, "", location.pathname + location.search); enter(c[1]); } }; // a quiz asks for it itself, see Duel.invited
  if (document.readyState === "loading") addEventListener("DOMContentLoaded", begin); else setTimeout(begin); addEventListener("hashchange", begin);
  return {series, host, join, lobby, enter, reset, watch, leave, faces, maps, peeked, picked, map(page) { pick = false; go(page, "p"); }, get pick() { return pick; }, get eyes() { return st?.eyes || 0; }, get seen() { return eye && !eye.off && st?.phase !== "lobby" ? eye.p[eye.at] || null : null; }, get socket() { return ws; }, get state() { return st; }, get code() { return code; }};
})();
