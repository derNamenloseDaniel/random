/* made by learn/tools/translate.js from learn/duel.js and learn/tools/de/, do not edit */
/* Playing against somebody. For quiz.js and map-quiz.js, loaded before both.
   Challenge   a link that carries a whole round: which questions in which order, how long each one took and whether it was right.
               Who opens it gets the same questions and plays against that round. No server: everything is behind the # of the address
   rival       {name, seed, ms, keys, log: [[id, ms, "ok" | "hint" | "no" | "late"]]}, the round to beat. Q.rival during a round against somebody
   Who wins    more right answers at the first try, then the faster time */
"use strict";
/* chance: every random choice of a round comes from here. During a question it starts from the seed of the round, so both get the same phone number, the same four answers */
window.Duel = (() => {
  const $e = s => document.querySelector(s), esc = s => String(s).replace(/[&<>"]/g, c => `&#${c.charCodeAt(0)};`), good = l => l[2] === "ok" || l[2] === "hint", fmt = ms => { const s = ms / 1000 | 0; return `${s / 60 | 0}:${String(s % 60).padStart(2, "0")}`; };
  const hash = s => { let h = 2166136261; for (const c of String(s)) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0; }, from = a => () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  window.chance = Math.random; let timer = 0, waiting = null, d = null;
  const free = () => { window.Live?.aside(); if (cur && !cur.over) cur.rival.quit?.(); cur = null; clearInterval(timer); timer = 0; window.chance = Math.random; }, seed = () => Math.random() * 1e9 | 0, take = () => { const r = waiting; waiting = null; return r; };
  function deal(Q, id) { const n = (Q.dealt ||= {})[id] = (Q.dealt?.[id] || 0) + 1; window.chance = from(hash(`${Q.seed} ${id} ${n}`)); Q.rival?.see?.(id); }

  /* ---- a round as text: 1.<check>.<seed>.<ms>.<name>.<questions>, five letters for each question: three for which one and how it went, two for its time in tenths of a second ---- */
  const ABC = [[65, 26], [97, 26], [48, 10], [45, 1], [95, 1]].map(([c, n]) => String.fromCharCode(...[...Array(n).keys()].map(i => c + i))).join(""), KIND = ["ok", "hint", "no", "late"], put = (v, n) => Array.from({length:n}, (_, i) => ABC[v >> 6 * (n - 1 - i) & 63]).join(""), get = s => [...s].reduce((a, c) => a * 64 + ABC.indexOf(c), 0);
  const check = all => (hash(all.join()) % 46656).toString(36); // the map has changed since: the numbers of the questions no longer fit
  const pack = (r, all) => { const at = new Map(all.map((k, i) => [k, i])); return ["1", check(all), r.seed.toString(36), Math.max(1, Math.round(r.ms / 100)).toString(36), encodeURIComponent(r.name || "").replace(/\./g, "%2E"), r.log.map(([k, t, w]) => put(at.get(k) * 4 + KIND.indexOf(w), 3) + put(Math.min(4095, Math.round(t / 100)), 2)).join("")].join("."); };
  function unpack(s, all) { // null: not a round, "old": it was made for another state of the map
    try {
      const [v, c, sd, ms, name, qs] = s.split("."); if (v !== "1" || !qs || qs.length % 5 || /[^\w-]/.test(qs)) return null; if (c !== check(all)) return "old";
      const log = qs.match(/.{5}/g).map(q => { const n = get(q.slice(0, 3)); return [all[n >> 2], get(q.slice(3)) * 100, KIND[n & 3]]; }), keys = log.map(l => l[0]); if (keys.some(k => !k) || new Set(keys).size < keys.length) return null;
      const r = {name:clean(decodeURIComponent(name)), seed:parseInt(sd, 36), ms:parseInt(ms, 36) * 100, log, keys}; return r.seed >= 0 && r.ms > 0 ? timed(r) : null;
    } catch { return null; }
  }
  const clean = s => String(s || "").replace(/\s+/g, " ").trim().slice(0, 20);
  function timed(r) { // when each answer was there. What a round takes on top of its answers is spent on the missed ones
    const sum = r.log.reduce((a, l) => a + l[1], 0), bad = r.log.filter(l => !good(l)).length, more = Math.max(0, r.ms - sum) / (bad || r.log.length); let t = 0; r.at = r.log.map(l => t += l[1] + (bad && good(l) ? 0 : more)); r.right = r.log.length - bad; return r;
  }
  let cur = null, last = null; const mine = Q => Q.log.filter(good).length, title = r => r.name || "Dein Gegner";

  /* ---- during the round: who has how many right, and how far the other one is ---- */
  const bar = Q => Q.rival ? `${Q.rival.team ? "" : '<div class="bar foe" aria-hidden="true"><i></i></div>'}<p id="foe"><span>Du <b>0</b></span>${Q.rival.live ? '<i class="emo1"><button type="button" class="emob" data-e="open" aria-label="Emotes"></button></i>' : ""}<span><b>0</b> ${esc(title(Q.rival))}</span></p>` : "";
  function run(Q) {
    clearInterval(timer); if (!Q.rival) return; cur = Q; const r = Q.rival, n = r.keys.length, now = () => {
      const f = $e("#foe"); if (!f || Q.over) return clearInterval(timer); const t = performance.now() - Q.t0, k = r.live ? r.log.length : r.at.filter(a => a <= t).length, a = r.team ? Q.solved.size - r.got.size : mine(Q), b = r.team ? r.got.size : r.log.slice(0, k).filter(good).length;
      $e(".foe i")?.style.setProperty("--k", k / n); [[f.firstChild, a, a > b], [f.lastChild, b, b > a]].forEach(([e, v, up]) => { const s = e.querySelector("b"); if (s.textContent !== String(v)) { s.textContent = v; s.classList.remove("hop"); void s.offsetWidth; s.classList.add("hop"); } e.classList.toggle("up", up && !r.team); }); if (r.live) { f.lastChild.classList.toggle("far", !!r.away); f.lastChild.title = r.away === "tab" ? "In einem anderen Tab" : r.away ? "Offline" : ""; }
    }; now(); timer = setInterval(now, 100);
  }

  /* ---- together: every right answer counts for both. share: at each new question, what I have solved since. got: the other one has solved this ---- */
  function share(Q) { const r = Q.rival; if (!r?.team) return; const told = Q.shared ||= new Set(), ks = [...Q.solved].filter(k => !told.has(k) && !r.got.has(k)); ks.forEach(k => told.add(k)); if (ks.length) r.solved(ks); }
  const got = k => { const Q = cur; if (!Q || Q.over || Q.solved.has(k)) return; Q.solved.add(k); Q.queue = Q.queue.filter(q => q !== k); window.Duel.kit.got(k, title(Q.rival)); };
  const sets = () => cur ? [[...cur.solved].filter(k => !cur.missed.has(k)), [...cur.missed]] : [[], []]; // right and wrong at the first try, for who watches
  const own = Q => { if (Q.rival?.team) { Q.keys = Q.log.map(l => l[0]); return true; } return false; }; // the result is about the own part

  /* ---- after it ---- */
  const won = (r, right, ms) => right !== r.right ? right > r.right ? 1 : -1 : Math.abs(ms - r.ms) < 100 ? 0 : ms < r.ms ? 1 : -1;
  const verdict = o => { const s = said(o), r = o.Q.rival; return s && r.live && !r.gone ? `<div class="vbox">${s}<p class="series"${Live.series(r) ? "" : " hidden"}>${Live.series(r)}</p>${window.Friends ? Friends.duel(Live.state?.you?.u, r.name) : ""}${Live.faces()}${Live.chat()}</div>` : s; };
  function said(o) { // o as in Round.result
    const r = o.Q.rival; last = o; if (!r) return ""; const half = (who, n) => `<div><small>${who}</small><b>${n}</b></div>`; if (r.team) return `<div class="versus win"><p><strong>Gemeinsam geschafft</strong><small>${r.list.length} in ${fmt(o.ms)}</small></p>${half("Du", r.list.length - r.got.size)}<i>+</i>${half(esc(title(r)), r.got.size)}</div>`; if (r.live && !r.ms) return r.gone ? `<div class="versus win"><p><strong>Du gewinnst</strong><small>${esc(title(r))} ist gegangen</small></p></div>` : `<div class="versus"><p><strong>${r.name ? `Warte auf ${esc(r.name)}` : "Warte auf deinen Gegner"}</strong><small>${r.away === "tab" ? "In einem anderen Tab" : r.away ? "Offline" : "Spielt noch"}</small></p><button class="btn" data-w="go">Zuschauen</button></div>`; const right = o.Q.keys.length - o.miss, w = won(r, right, o.ms), gap = Round.secs(Math.abs(o.ms - r.ms)), side = (who, n, ms, on) => `<div class="${on ? "won" : ""}"><small>${who}</small><b>${n}</b><span>${fmt(ms)}</span></div>`;
    const why = !w ? "Gleich viele richtig, gleiche Zeit" : right !== r.right ? "Mehr richtige Antworten" : w > 0 ? `${gap} schneller` : `${gap} langsamer`, head = !w ? "Unentschieden" : w > 0 ? "Du gewinnst" : r.name ? `${esc(r.name)} gewinnt` : "Dein Gegner gewinnt";
    return `<div class="versus ${w > 0 ? "win" : w ? "loss" : ""}"><p><strong>${head}</strong><small>${w < 0 && right !== r.right ? `${r.right - right} mehr richtig` : why}</small></p>${side("Du", right, o.ms, w > 0)}<i>:</i>${side(esc(title(r)), r.right, r.ms, w < 0)}</div>`;
  }
  const redo = () => { // the chat below stays as it is: somebody may be writing there
    const e = $e("#hud .vbox") || $e("#hud .versus"), r = last?.Q.rival; if (!e || !last) return; if (e.matches(".vbox") && !r.gone) { e.querySelector(".versus").outerHTML = said(last); const s = e.querySelector(".series"), t = Live.series(r); s.textContent = t; s.hidden = !t; } else e.outerHTML = verdict(last); if (beat(last)) confetti(1);
  }; // a live duel: the other one has finished, too
  const beat = o => !!o.Q.rival && !o.Q.rival.team && (!o.Q.rival.live || o.Q.rival.ms > 0) && won(o.Q.rival, o.Q.keys.length - o.miss, o.ms) > 0;
  const SWORDS = '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 4l11.500 11.500M12 18.500l6.500-6.500M16 16l4 4M20 4L8.500 15.500M12 18.500L5.500 12M8 16l-4 4"/></svg>';
  const fits = Q => !Q.rival?.live && !["retry", "due", "short"].includes(Q.set) && Q.log.length === Q.keys.length, button = Q => fits(Q) ? `<button class="btn share" id="dare">${SWORDS}${Q.rival ? "Zurück herausfordern" : "Jemanden herausfordern"}</button>` : ""; // what only this player has to repeat is nothing for others

  /* ---- the windows ---- */
  function box(html) {
    d?.close(); const back = document.activeElement, e = d = document.createElement("dialog"); e.id = "duel"; e.innerHTML = html; e.onclose = () => { e.remove(); if (d === e) d = null; back?.focus?.({preventScroll:true}); }; e.onclick = v => { if (clickedBeside(e, v) && !e.classList.contains("lobby")) e.close(); }; e.onkeydown = v => v.stopPropagation(); document.body.append(e); e.showModal(); return e;
  }
  const score = r => `<div class="dscore"><b>${r.right}<small> von ${r.log.length}</small></b><span>${fmt(r.ms)}</span></div>`, tags = a => `<div class="which">${a.filter(Boolean).map((t, i) => i ? `<span>${esc(t)}</span>` : `<b>${esc(t)}</b>`).join("")}</div>`;
  /* your name: a field as long as it is still user#…, with a name of your own it is only changed in the profile */
  const who = () => User.name() ? `<b class="dme" title="Deinen Namen kannst du im Profil ändern">${esc(User.name())}</b>` : `<input id="dname" type="text" maxlength="20" autocomplete="nickname" aria-label="Dein Name" placeholder="Dein Name" value="${esc(User.shown())}">`;
  function named(e, say = () => {}) {
    const f = e.querySelector("#dname"); if (!f) return; let done = false; const take = () => { if (done) return; if (User.rename(f.value)) { done = true; f.outerHTML = who(); } else f.value = User.shown(); say(); };
    f.onfocus = () => f.select(); f.onchange = take; f.onkeydown = v => { if (v.key === "Enter") f.blur(); }; User.ensure().then(() => { if (!done && f.isConnected && !f.value) { f.value = User.shown(); say(); } });
  }
  /* o: {Q, ms, all: every question of the map, title, what: tags, link: address of this quiz} */
  function send(o) {
    const r = timed({seed:o.Q.seed, ms:o.ms, log:o.Q.log, keys:o.Q.keys}), root = location.protocol === "file:" ? "https://dernamenlosedaniel.github.io/random/geoguessr/" : new URL(document.documentElement.lang === "en" ? "." : "..", location.href).href;
<<<<<<< HEAD
    const e = box(`<button class="x" data-d="close" aria-label="Schließen">×</button><h2>${SWORDS}<span>Jemanden herausfordern</span></h2>${tags([o.title, ...o.what])}${score(r)}<p>Wer den Link öffnet, bekommt dieselben Fragen und spielt gegen deine Runde.</p><label>Dein Name ${who()}</label><div class="row"><button class="btn main" data-d="send" hidden>Senden</button><button class="btn main" data-d="copy">Link kopieren</button></div>${navigator.onLine ? `<p class="dor">or</p><div class="row"><button class="btn" data-d="live">Live-Duell</button></div><p class="small soft">Beide spielen gleichzeitig, auf zwei Geräten.</p>` : ""}`), q = s => e.querySelector(`[data-d=${s}]`); named(e);
    const words = () => { e.querySelector("#dname")?.onchange(); r.name = User.shown(); const url = `${root}${HIST.address(o.link)}#vs=${pack(r, o.all)}`; return {url, text:`Schlägst du mich? ${[o.title, ...o.what].filter(Boolean).join(", ")}: ${r.right} von ${r.log.length} richtig in ${fmt(r.ms)}.`}; };
||||||| 9e50ac7
    const e = box(`<button class="x" data-d="close" aria-label="Schließen">×</button><h2>${SWORDS}<span>Jemanden herausfordern</span></h2>${tags([o.title, ...o.what])}${score(r)}<p>Wer den Link öffnet, bekommt dieselben Fragen und spielt gegen deine Runde.</p><label>Dein Name ${who()}</label><div class="row"><button class="btn main" data-d="send" hidden>Senden</button><button class="btn main" data-d="copy">Link kopieren</button></div>${navigator.onLine ? `<p class="dor">or</p><div class="row"><button class="btn" data-d="live">Live-Duell</button></div><p class="small soft">Beide spielen gleichzeitig, auf zwei Geräten.</p>` : ""}`), q = s => e.querySelector(`[data-d=${s}]`); named(e);
    const words = () => { e.querySelector("#dname")?.onchange(); r.name = User.shown(); const url = `${root}${o.link}#vs=${pack(r, o.all)}`; return {url, text:`Schlägst du mich? ${[o.title, ...o.what].filter(Boolean).join(", ")}: ${r.right} von ${r.log.length} richtig in ${fmt(r.ms)}.`}; };
=======
    const e = box(`<button class="x" data-d="close" aria-label="Schließen">×</button><h2>${SWORDS}<span>Jemanden herausfordern</span></h2>${tags([o.title, ...o.what])}${score(r)}<p>Wer den Link öffnet, bekommt dieselben Fragen und spielt gegen deine Runde.</p><label>Dein Name ${who()}</label>${window.Friends ? Friends.picks() : ""}<div class="row"><button class="btn main" data-d="send" hidden>Senden</button><button class="btn main" data-d="copy">Link kopieren</button></div>${navigator.onLine ? `<p class="dor">or</p><div class="row"><button class="btn" data-d="live">Live-Duell</button></div><p class="small soft">Beide spielen gleichzeitig, auf zwei Geräten.</p>` : ""}`), q = s => e.querySelector(`[data-d=${s}]`); named(e);
    const words = () => { e.querySelector("#dname")?.onchange(); r.name = User.shown(); const url = `${root}${o.link}#vs=${pack(r, o.all)}`; return {url, text:`Schlägst du mich? ${[o.title, ...o.what].filter(Boolean).join(", ")}: ${r.right} von ${r.log.length} richtig in ${fmt(r.ms)}.`}; };
    window.Friends?.sends(e, () => { words(); const [page, query] = o.link.split(/(?=\?)/); return {q:{page, query:query || "", title:o.title, what:o.what.filter(Boolean), n:r.log.length, check:check(o.all), lang:document.documentElement.lang}, v:pack(r, o.all), right:r.right, ms:Math.round(r.ms)}; });
>>>>>>> origin/feat/friends
    if (q("live")) q("live").onclick = () => { words(); e.close(); o.live(); }; q("close").onclick = () => e.close();
    q("copy").onclick = () => { const w = words(), b = q("copy"), t = b.textContent, say = s => { b.textContent = s; setTimeout(() => b.textContent = t, 1600); }; (navigator.clipboard ? navigator.clipboard.writeText(`${w.text} ${w.url}`) : Promise.reject()).then(() => say("Kopiert"), () => say("Hier nicht möglich")); };
    if (navigator.share && matchMedia("(pointer:coarse)").matches) { q("send").hidden = false; q("copy").classList.remove("main"); q("send").onclick = () => navigator.share(words()).then(() => e.close(), () => {}); }
    q("send").hidden ? q("copy").focus() : q("send").focus();
  }
  /* at the start of a page. o = Duel.kit, what a page can do for a duel: {title, all(): every question of the map, tags(): what is chosen, in words, keys(): its questions, row(): in order, inOrder(keys), link(): its address, start(), other(): the choice of a quiz}. True: the address had a challenge, its window is open */
  function invited(o) {
    const c = /^#duel=(\d{6})([wp]?)$/.exec(location.hash); if (c) { history.replaceState(null, "", location.pathname + location.search); Live.join(c[1], c[2]); return true; }
    const s = /^#vs=(.+)$/.exec(location.hash); if (!s) return false; history.replaceState(null, "", location.pathname + location.search); const r = unpack(s[1], o.all()); if (!r) return false;
    if (r === "old") { window.Friends?.began(s[1]); const e = box(`<h2>${SWORDS}<span>Diese Herausforderung ist zu alt</span></h2><p>Die Karte hat sich seitdem geändert. Du kannst sie trotzdem allein spielen.</p><div class="row"><button class="btn main">OK</button></div>`); e.querySelector("button").onclick = () => e.close(); e.addEventListener("close", o.other); return true; }
    const e = box(`<button class="x" data-d="no" aria-label="Schließen">×</button><h2>${SWORDS}<span>${r.name ? `${esc(r.name)} fordert dich heraus` : "Du wirst herausgefordert"}</span></h2>${tags([o.title, ...o.tags()])}${score(r)}<p>Gleiche Fragen, gleiche Reihenfolge. Mehr richtige Antworten gewinnen, dann die schnellere Zeit.</p><div class="row"><button class="btn main nudge" data-d="go">Starten</button></div>`);
    e.querySelector("[data-d=no]").onclick = () => e.close(); e.querySelector("[data-d=go]").onclick = () => { e.close(); window.Friends?.began(s[1]); against(r); o.start(); }; e.querySelector("[data-d=go]").focus(); return true;
  }
  const against = r => { waiting = r; }; // the next round is played against this one
  return {who, named, kit:null, sets, won, time:fmt, share, got, own, box, tags, clean, good, from, check, redo, free, seed, take, deal, bar, run, verdict, beat, button, send, invited, against, pack, unpack, timed, SWORDS};
})();
