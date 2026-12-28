/* made by learn/tools/translate.js from learn/duel.js and learn/tools/de/, do not edit */
/* Playing against somebody. For quiz.js and map-quiz.js, loaded before both.
   Challenge   a link that carries a whole round: which questions in which order, how long each one took and whether it was right.
               Who opens it gets the same questions and plays against that round. No server: everything is behind the # of the address
   rival       {name, seed, ms, keys, log: [[id, ms, "ok" | "hint" | "hint2" | "no" | "late"]]}, the round to beat. Q.rival during a round against somebody
   Points      3 for a right answer at the first try, one less for each hint, 1 at least (hint: one was used, hint2: two or more). sync/worker.js counts the same way
   Who wins    more points, then the faster time */
"use strict";
/* chance: every random choice of a round comes from here. During a question it starts from the seed of the round, so both get the same phone number, the same four answers */
window.Duel = (() => {
  const $e = s => document.querySelector(s), esc = s => String(s).replace(/[&<>"]/g, c => `&#${c.charCodeAt(0)};`), WORTH = {ok:3, hint:2, hint2:1}, good = l => l[2] in WORTH, points = log => log.reduce((a, l) => a + (WORTH[l[2]] || 0), 0), fmt = ms => { const s = ms / 1000 | 0; return `${s / 60 | 0}:${String(s % 60).padStart(2, "0")}`; };
  const hash = s => { let h = 2166136261; for (const c of String(s)) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0; }, from = a => () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  window.chance = Math.random; let timer = 0, waiting = null, d = null;
  const free = () => { window.Round?.forget(); window.Live?.aside(); if (cur && !cur.over) cur.rival.quit?.(); cur = null; clearInterval(timer); timer = 0; window.chance = Math.random; }, seed = () => Math.random() * 1e9 | 0, take = () => { const r = waiting; waiting = null; return r; };
  function deal(Q, id) { const n = (Q.dealt ||= {})[id] = (Q.dealt?.[id] || 0) + 1; window.chance = from(hash(`${Q.seed} ${id} ${n}`)); Q.rival?.see?.(id); }

  /* ---- a round as text: 1 (or 2: five kinds of answers instead of four).<check>.<seed>.<ms>.<name>.<questions>, five letters for each question: three for which one and how it went, two for its time in tenths of a second ---- */
  const ABC = [[65, 26], [97, 26], [48, 10], [45, 1], [95, 1]].map(([c, n]) => String.fromCharCode(...[...Array(n).keys()].map(i => c + i))).join(""), KIND = ["ok", "hint", "no", "late", "hint2"], put = (v, n) => Array.from({length:n}, (_, i) => ABC[v >> 6 * (n - 1 - i) & 63]).join(""), get = s => [...s].reduce((a, c) => a * 64 + ABC.indexOf(c), 0);
  const check = all => (hash(all.join()) % 46656).toString(36); // the map has changed since: the numbers of the questions no longer fit
  const pack = (r, all) => { const at = new Map(all.map((k, i) => [k, i])), v = r.log.some(l => l[2] === "hint2") ? 2 : 1; return [v, check(all), r.seed.toString(36), Math.max(1, Math.round(r.ms / 100)).toString(36), encodeURIComponent(r.name || "").replace(/\./g, "%2E"), r.log.map(([k, t, w]) => put(at.get(k) * 4 * v + KIND.indexOf(w), 3) + put(Math.min(4095, Math.round(t / 100)), 2)).join("")].join("."); };
  function unpack(s, all) { // null: not a round, "old": it was made for another state of the map
    try {
      const [v, c, sd, ms, name, qs] = s.split("."); if (!/^[12]$/.test(v) || !qs || qs.length % 5 || /[^\w-]/.test(qs)) return null; if (c !== check(all)) return "old";
      const log = qs.match(/.{5}/g).map(q => { const n = get(q.slice(0, 3)); return [all[n >> +v + 1], get(q.slice(3)) * 100, KIND[n & 4 * v - 1]]; }), keys = log.map(l => l[0]); if (log.some(l => !l[2]) || keys.some(k => !k) || new Set(keys).size < keys.length) return null;
      const r = {name:clean(decodeURIComponent(name)), seed:parseInt(sd, 36), ms:parseInt(ms, 36) * 100, log, keys}; return r.seed >= 0 && r.ms > 0 ? timed(r) : null;
    } catch { return null; }
  }
  const clean = s => String(s || "").replace(/\s+/g, " ").trim().slice(0, 20);
  function timed(r) { // when each answer was there. What a round takes on top of its answers is spent on the missed ones
    const sum = r.log.reduce((a, l) => a + l[1], 0), bad = r.log.filter(l => !good(l)).length, more = Math.max(0, r.ms - sum) / (bad || r.log.length); let t = 0; r.at = r.log.map(l => t += l[1] + (bad && good(l) ? 0 : more)); r.right = r.log.length - bad; r.pts = points(r.log); return r;
  }
  let cur = null, last = null; const title = r => r.name || "Dein Gegner";

  /* ---- up to six in one round: r.foes [{no, seat, name, look, side, log, ms, gone}]. The rival is then the best of them, or the other team, so everything below works as with two. A team counts with the average of its players, so three can play against two ---- */
  const TEAM = ["Team Blau", "Team Rot"], avg = l => l.length ? l.reduce((a, b) => a + b, 0) / l.length : 0, num = v => v.toLocaleString(document.documentElement.lang, {maximumFractionDigits:1}), mine = (r, pts, ms) => r.mates?.length ? [avg([pts, ...r.mates.map(f => f.pts)]), avg([ms, ...r.mates.map(f => f.ms)])] : [pts, ms];
  function settle(r) { // after every answer
    for (const f of r.foes) f.pts = points(f.log); const on = r.foes.filter(f => !f.gone), sides = r.mode === "sides", them = sides ? on.filter(f => f.side !== r.side) : on, done = on.every(f => f.ms); r.mates = sides ? on.filter(f => f.side === r.side) : []; r.gone = !them.length; if (r.gone) return;
    const top = [...them].sort((a, b) => b.pts - a.pts || (a.ms || 1e12) - (b.ms || 1e12))[0]; if (sides) Object.assign(r, {name:TEAM[1 - r.side], pts:avg(them.map(f => f.pts)), part:avg(them.map(f => f.log.length)), ms:done ? avg(them.map(f => f.ms)) : 0}); else Object.assign(r, {name:top.name, look:top.look, log:top.log, pts:top.pts, part:top.log.length, ms:done ? top.ms : 0});
  }
  const best = (l, sides) => { // who has won, for who watches: [{name, side, pts, ms, out}]. "": a draw
    const on = l.filter(p => !p.out), of = (sides ? [0, 1].map(s => on.filter(p => p.side === s)).filter(l => l.length) : on.map(p => [p])).map(l => ({name:sides ? TEAM[l[0].side] : l[0].name, pts:avg(l.map(p => p.pts)), ms:avg(l.map(p => p.ms))})).sort((a, b) => b.pts - a.pts || a.ms - b.ms), [a, b] = of; return a && (!b || won(b, a.pts, a.ms) > 0) ? a.name : "";
  };

  /* ---- during the round: who has how many points, and how far the other one is ---- */
  const NOTE = '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 4.500h16a1.500 1.500 0 0 1 1.500 1.500v9.500A1.500 1.500 0 0 1 20 17h-8.500L7 21v-4H4a1.500 1.500 0 0 1-1.500-1.500V6A1.500 1.500 0 0 1 4 4.500z"/><path d="M7.500 9h9M7.500 12.500h5.500"/></svg>';
  const bar = Q => Q.rival ? `${Q.rival.team ? "" : '<div class="bar foe" aria-hidden="true"><i></i></div>'}<p id="foe"><span>${Cosmetics.small(Cosmetics.dressed())}${Q.rival.mode === "sides" ? "Dein Team" : "Du"} <b>0</b>${Q.rival.mode === "all" ? '<small class="place"></small>' : ""}</span>${Q.rival.live ? `<i class="emo1"><button type="button" class="emob" data-e="open" aria-label="Emotes"></button><button type="button" class="chatb" data-chat aria-label="Chat" aria-haspopup="dialog">${NOTE}<i hidden></i></button></i>` : ""}<span><b>0</b> <i class="cname${Cosmetics.tint(Q.rival.look)}">${esc(title(Q.rival))}</i>${Cosmetics.small(Q.rival.look)}</span></p>` : "";
  const part = Q => Q.solved.size - (Q.rival?.team ? Q.rival.got.size : 0); // together there is one bar for both: the own part grows from the left, the other one's from the right, until they meet
  function run(Q) {
    clearInterval(timer); if (!Q.rival) return; cur = Q; const r = Q.rival, n = r.keys.length; if (r.team && !$e(".bar .mate")) $e("#fillbar")?.insertAdjacentHTML("afterend", '<i class="mate"></i>'); const now = () => {
      const f = $e("#foe"); if (!f || Q.over) return clearInterval(timer); const t = performance.now() - Q.t0, k = r.foes ? r.part : r.live ? r.log.length : r.at.filter(a => a <= t).length, a = r.foes ? num(mine(r, points(Q.log), 0)[0]) : r.team ? part(Q) : points(Q.log), b = r.foes ? num(r.pts) : r.team ? r.got.size : points(r.log.slice(0, k));
      $e(".foe i")?.style.setProperty("--k", k / n); if (r.team) { $e(".bar .mate")?.style.setProperty("--k", b / n); const o = $e("#fillbar"); if (o) o.style.width = a / n * 100 + "%"; } const up = r.foes ? mine(r, points(Q.log), 0)[0] - r.pts : a - b, pl = f.querySelector(".place"), pt = pl && `${1 + r.foes.filter(o => !o.gone && o.pts > points(Q.log)).length} / ${1 + r.foes.filter(o => !o.gone).length}`; if (pl && pl.textContent !== pt) pl.textContent = pt; [[f.firstChild, a, up > 0], [f.lastChild, b, up < 0]].forEach(([e, v, up]) => { const s = e.querySelector("b"); if (s.textContent !== String(v)) { s.textContent = v; s.classList.remove("hop"); void s.offsetWidth; s.classList.add("hop"); } e.classList.toggle("up", up && !r.team); }); if (r.live) { f.lastChild.classList.toggle("far", !!r.away); f.lastChild.title = r.away === "tab" ? "In einem anderen Tab" : r.away ? "Offline" : ""; }
    }; now(); timer = setInterval(now, 100);
  }

  /* ---- together: every right answer counts for both. share: at each new question, what I have solved since. got: the other one has solved this ---- */
  function share(Q) { const r = Q.rival; if (!r?.team) return; const told = Q.shared ||= new Set(), ks = [...Q.solved].filter(k => !told.has(k) && !r.got.has(k)); ks.forEach(k => told.add(k)); if (ks.length) r.solved(ks); }
  const got = k => { const Q = cur; if (!Q || Q.over || Q.solved.has(k)) return; Q.solved.add(k); Q.queue = Q.queue.filter(q => q !== k); window.Duel.kit.got(k, title(Q.rival)); };
  const sets = () => cur ? [[...cur.solved].filter(k => !cur.missed.has(k)), [...cur.missed]] : [[], []]; // right and wrong at the first try, for who watches
  const own = Q => { if (Q.rival?.team) { Q.keys = Q.log.map(l => l[0]); return true; } return false; }; // the result is about the own part

  /* ---- after it ---- */
  const won = (r, pts, ms) => pts !== r.pts ? pts > r.pts ? 1 : -1 : Math.abs(ms - r.ms) < 100 ? 0 : ms < r.ms ? 1 : -1;
  const verdict = o => { const s = said(o), r = o.Q.rival; return s && r.live && !r.gone ? `<div class="vbox">${s}${Cosmetics.boast(r.look, title(r))}<p class="series"${Live.series(r) ? "" : " hidden"}>${Live.series(r)}</p>${window.Friends && !r.foes ? Friends.duel(Live.state?.you?.u, r.name) : ""}${Live.faces()}${Live.chat()}</div>` : s; };
  function said(o) { // o as in Round.result
    const r = o.Q.rival; last = o; if (!r) return ""; if (r.foes) return table(o, r); const half = (who, n, k) => `<div>${Cosmetics.small(k)}<small class="${Cosmetics.tint(k)}">${who}</small><b>${n}</b></div>`, me = r.live && Cosmetics.dressed(); if (r.team) return `<div class="versus win"><p><strong>Gemeinsam geschafft</strong><small>${r.list.length} in ${fmt(o.ms)}</small></p>${half("Du", r.list.length - r.got.size, me)}<i>+</i>${half(esc(title(r)), r.got.size, r.look)}</div>`; if (r.live && !r.ms) return r.gone ? `<div class="versus win"><p><strong>Du gewinnst</strong><small>${esc(title(r))} ist gegangen</small></p></div>` : `<div class="versus"><p><strong>${r.name ? `Warte auf ${esc(r.name)}` : "Warte auf deinen Gegner"}</strong><small>${r.away === "tab" ? "In einem anderen Tab" : r.away ? "Offline" : "Spielt noch"}</small></p><button class="btn" data-w="go">Zuschauen</button></div>`; const pts = points(o.Q.log), w = won(r, pts, o.ms), gap = Round.secs(Math.abs(o.ms - r.ms)), side = (who, n, log, ms, on, k) => `<div class="${on ? "won" : ""}">${Cosmetics.small(k)}<small class="${Cosmetics.tint(k)}">${who}</small><b>${n}</b><span>${n === 1 ? "Punkt" : "Punkte"}</span><span>${`${log.filter(good).length} richtig`}</span><span>${fmt(ms)}</span></div>`;
    const why = !w ? "Gleich viele richtig, gleiche Zeit" : pts !== r.pts ? "Mehr Punkte" : w > 0 ? `${gap} schneller` : `${gap} langsamer`, head = !w ? "Unentschieden" : w > 0 ? "Du gewinnst" : r.name ? `${esc(r.name)} gewinnt` : "Dein Gegner gewinnt";
    return `<div class="versus ${w > 0 ? "win" : w ? "loss" : ""}"><p><strong>${head}</strong><small>${w < 0 && pts !== r.pts ? `${HIST.pts(r.pts - pts)} Vorsprung` : why}</small></p>${side("Du", pts, o.Q.log, o.ms, w > 0, me)}<i>:</i>${side(esc(title(r)), r.pts, r.log, r.ms, w < 0, r.look)}</div>`;
  }
  function table(o, r) { // up to six: everybody in one list, or two teams
    const pts = points(o.Q.log), done = r.gone || r.ms, sides = r.mode === "sides", [a, ms] = mine(r, pts, o.ms), w = r.gone ? 1 : done ? won(r, a, ms) : 0, l = [{me:1, name:"Du", look:Cosmetics.dressed(), side:r.side, pts, log:o.Q.log, ms:o.ms}, ...r.foes].sort((a, b) => !!a.gone - !!b.gone || b.pts - a.pts || (a.ms || 1e12) - (b.ms || 1e12)), late = r.foes.filter(f => !f.gone && !f.ms), at = 1 + l.findIndex(f => f.me);
    const row = (f, i) => `<li${f.me ? ' class="me"' : ""}><i>${done && !f.gone ? i + 1 : ""}</i>${Cosmetics.small(f.look)}<b class="${Cosmetics.tint(f.look)}">${esc(f.name)}</b><span>${f.pts}</span>${f.gone || !f.ms ? `<small class="wide">${f.gone ? "Ausgestiegen" : "Spielt noch"}</small>` : `<span class="hits">${f.log.filter(good).length}</span><small>${fmt(f.ms)}</small>`}</li>`, team = s => { const t = l.filter(f => f.side === s), n = avg(t.filter(f => !f.gone).map(f => f.pts)); return `<ol class="t${s}"><li class="th"><b>${TEAM[s]}</b><span>${num(n)}</span></li>${t.map(row).join("")}</ol>`; };
    const head = !done ? late.length === 1 ? `Warte auf ${esc(late[0].name)}` : `Warten auf ${late.length} andere` : !w ? "Unentschieden" : w > 0 ? sides ? "Dein Team gewinnt" : "Du gewinnst" : `${esc(r.name)} gewinnt`, why = !done ? "Spielt noch" : r.gone ? "Die anderen sind gegangen" : sides ? "Punkte pro Kopf" : `Platz ${at} von ${l.length}`;
    return `<div class="versus six ${!done || !w ? "" : w > 0 ? "win" : "loss"}"><p><strong>${head}</strong><small>${why}</small></p>${done ? "" : '<button class="btn" data-w="go">Zuschauen</button>'}<div class="cols"><span>Punkte</span><span>Richtig</span><span>Zeit</span></div>${sides ? team(r.side) + team(1 - r.side) : `<ol>${l.map(row).join("")}</ol>`}</div>`;
  }
  const redo = () => { // the chat below stays as it is: somebody may be writing there
    const e = $e("#hud .vbox") || $e("#hud .versus"), r = last?.Q.rival; if (!e || !last) return; if (e.matches(".vbox") && !r.gone) { e.querySelector(".versus").outerHTML = said(last); const s = e.querySelector(".series"), t = Live.series(r); s.textContent = t; s.hidden = !t; } else e.outerHTML = verdict(last); if (beat(last)) confetti(1); Cosmetics.duel(last); Cosmetics.pop(HIST.marks());
  }; // a live duel: the other one has finished, too
  const beat = o => !!o.Q.rival && !o.Q.rival.team && (!o.Q.rival.live || o.Q.rival.ms > 0) && won(o.Q.rival, ...mine(o.Q.rival, points(o.Q.log), o.ms)) > 0;
  function tale(Q, ms) { // what a shared picture and its text say about a duel that is decided, as the one who shares it. null: played alone, as a team, or the other one is not done
    const r = Q.rival; if (!r || r.team || r.live && !r.ms) return null; const [x, y] = mine(r, points(Q.log), ms), a = Math.round(x * 10) / 10, w = won(r, x, y), b = Math.round(r.pts * 10) / 10, n = r.name || "jemanden", t = fmt(y), u = fmt(r.ms), even = a === b;
    return {w, name:r.name || "Gegner", me:[a, t], foe:[b, u], head:!w ? `Unentschieden gegen ${n}` : w > 0 ? `Gewonnen gegen ${n}` : `Verloren gegen ${n}`, ask:!w ? "Schlägst du uns beide?" : w > 0 ? "Schlägst du mich?" : r.name ? `Schlägst du ${r.name}?` : "Kannst du es besser?",
      say:!w ? `Unentschieden gegen ${n}, beide ${a} Punkte.` : w > 0 ? even ? `Ich habe gegen ${n} nach Zeit gewonnen, ${t} zu ${u}.` : `Ich habe gegen ${n} gewonnen, ${a} zu ${b} Punkte.` : even ? `Ich habe gegen ${n} nach Zeit verloren, ${t} zu ${u}.` : `Ich habe gegen ${n} verloren, ${a} zu ${b} Punkte.`};
  }
  const PARTY = '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3.500 20.500L8.500 8.500l7 7zM6.500 13.500l4 4M12.500 8.500c0-3 1.500-5 4-5M15.500 11.500c1.500-1.800 3.200-2 5-1M10 3.500v.01M20.500 5.500v.01M19 15.500v.01"/></svg>';
  const SWORDS = '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 4l11.500 11.500M12 18.500l6.500-6.500M16 16l4 4M20 4L8.500 15.500M12 18.500L5.500 12M8 16l-4 4"/></svg>';
  const fits = Q => !Q.rival?.live && !["retry", "due", "short"].includes(Q.set) && Q.log.length === Q.keys.length, button = Q => fits(Q) ? `<button class="btn share" id="dare">${SWORDS}${Q.rival ? "Zurück herausfordern" : "Jemanden herausfordern"}</button>` : ""; // what only this player has to repeat is nothing for others

  /* ---- the windows ---- */
  function box(html) {
    d?.close(); const back = document.activeElement, e = d = document.createElement("dialog"); e.id = "duel"; e.innerHTML = html; e.onclose = () => { e.remove(); if (d === e) d = null; back?.focus?.({preventScroll:true}); }; e.onclick = v => { if (clickedBeside(e, v) && !e.classList.contains("lobby")) e.close(); }; e.onkeydown = v => v.stopPropagation(); document.body.append(e); e.showModal(); return e;
  }
  const score = r => `<div class="dscore"><b>${HIST.pts(r.pts).replace(/^[\d.,]+/, "$&<small>")}</small></b><span>${fmt(r.ms)}</span></div>`, quizOf = (link, what, n) => { const [page, query] = link.split(/(?=\?)/); return {page, query, what, n}; };;
  /* your name: a field as long as it is still user#…, with a name of your own it is only changed in the profile */
  const who = () => User.name() ? `<b class="dme" title="Deinen Namen kannst du im Profil ändern">${esc(User.name())}</b>` : `<input id="dname" type="text" maxlength="20" autocomplete="nickname" aria-label="Dein Name" placeholder="Dein Name" value="${esc(User.shown())}">`;
  function named(e, say = () => {}) {
    const f = e.querySelector("#dname"); if (!f) return; let done = false; const take = () => { if (done) return; if (User.rename(f.value)) { done = true; f.outerHTML = who(); } else f.value = User.shown(); say(); };
    f.onfocus = () => f.select(); f.onchange = take; f.onkeydown = v => { if (v.key === "Enter") f.blur(); }; User.ensure().then(() => { if (!done && f.isConnected && !f.value) { f.value = User.shown(); say(); } });
  }
  /* o: {Q, ms, all: every question of the map, title, what: tags, link: address of this quiz} */
  function send(o) {
    const r = timed({seed:o.Q.seed, ms:o.ms, log:o.Q.log, keys:o.Q.keys}), root = location.protocol === "file:" ? SITE.at : new URL(document.documentElement.lang === "en" ? "." : "..", location.href).href;
    const e = box(`<button class="x" data-d="close" aria-label="Schließen">×</button><h2>${SWORDS}<span>Jemanden herausfordern</span></h2>${Chips.html(Chips.read(quizOf(o.link, o.what)), o.title)}${score(r)}<p>Wer den Link öffnet, bekommt dieselben Fragen und spielt gegen deine Runde.</p><label>Dein Name ${who()}</label>${window.Friends ? Friends.picks() : ""}<div class="row"><button class="btn main" data-d="send" hidden>Senden</button><button class="btn main" data-d="copy">Link kopieren</button></div>${navigator.onLine ? `<p class="dor">oder</p><div class="row"><button class="btn" data-d="live">Party</button></div><p class="small soft">Beide spielen gleichzeitig, auf zwei Geräten.</p>` : ""}`), q = s => e.querySelector(`[data-d=${s}]`); named(e);
    const words = () => { e.querySelector("#dname")?.onchange(); r.name = User.shown(); const url = `${root}${HIST.address(o.link)}#vs=${pack(r, o.all)}`; return {url, text:`Schlägst du mich? ${[o.title, ...o.what].filter(Boolean).join(", ")}: ${r.right} von ${r.log.length} richtig in ${fmt(r.ms)}.`}; };
    window.Friends?.sends(e, () => { words(); const [page, query] = o.link.split(/(?=\?)/); return {q:{page, query:query || "", title:o.title, what:o.what.filter(Boolean), n:r.log.length, check:check(o.all), lang:document.documentElement.lang}, v:pack(r, o.all), right:r.right, ms:Math.round(r.ms)}; });
    if (q("live")) q("live").onclick = () => { words(); e.close(); o.live(); }; q("close").onclick = () => e.close();
    q("copy").onclick = () => { const w = words(), b = q("copy"), t = b.textContent, say = s => { b.textContent = s; setTimeout(() => b.textContent = t, 1600); }; (navigator.clipboard ? navigator.clipboard.writeText(`${w.text} ${w.url}`) : Promise.reject()).then(() => say("Kopiert"), () => say("Hier nicht möglich")); };
    if (navigator.share && matchMedia("(pointer:coarse)").matches) { q("send").hidden = false; q("copy").classList.remove("main"); q("send").onclick = () => navigator.share(words()).then(() => e.close(), () => {}); }
    q("send").hidden ? q("copy").focus() : q("send").focus();
  }
  /* at the start of a page. o = Duel.kit, what a page can do for a duel: {title, all(): every question of the map, tags(): what is chosen, in words, keys(): its questions, row(): in order, inOrder(keys), link(): its address, start(), other(): the choice of a quiz}. True: the address had a challenge, its window is open */
  function invited(o) {
    const c = /^#(?:duel|lobby)=(\d{6})([wp]?)$/.exec(location.hash); if (c) { history.replaceState(null, "", location.pathname + location.search); Live.join(c[1], c[2]); return true; }
    const s = /^#vs=(.+)$/.exec(location.hash); if (!s) return false; history.replaceState(null, "", location.pathname + location.search); const r = unpack(s[1], o.all()); if (!r) return false;
    if (r === "old") { window.Friends?.began(s[1]); const e = box(`<h2>${SWORDS}<span>Diese Herausforderung ist zu alt</span></h2><p>Die Karte hat sich seitdem geändert. Du kannst sie trotzdem allein spielen.</p><div class="row"><button class="btn main">OK</button></div>`); e.querySelector("button").onclick = () => e.close(); e.addEventListener("close", o.other); return true; }
    let took = ""; try { took = JSON.parse(sessionStorage.getItem("learn.vs"))?.v; } catch {}
    if (took === s[1]) { const tell = () => window.Friends?.began(took); if (document.readyState === "loading") addEventListener("DOMContentLoaded", tell); else tell(); against(r); o.start(); return true; } // accepted in the profile: it starts at once
    const e = box(`<button class="x" data-d="no" aria-label="Schließen">×</button><h2>${SWORDS}<span>${r.name ? `${esc(r.name)} fordert dich heraus` : "Du wirst herausgefordert"}</span></h2>${Chips.html(Chips.read(quizOf(o.link(), o.tags())), o.title)}${score(r)}<p>Gleiche Fragen, gleiche Reihenfolge. Mehr Punkte gewinnen, dann die schnellere Zeit.</p><div class="row"><button class="btn main nudge" data-d="go">Starten</button></div>`);
    e.querySelector("[data-d=no]").onclick = () => e.close(); e.querySelector("[data-d=go]").onclick = () => { e.close(); window.Friends?.began(s[1]); against(r); o.start(); }; e.querySelector("[data-d=go]").focus(); return true;
  }
  const against = r => { waiting = r; }; // the next round is played against this one
  return {TEAM, settle, best, part, who, named, kit:null, sets, won, time:fmt, share, got, own, box, quizOf, clean, good, points, from, check, redo, free, seed, take, deal, bar, run, verdict, tale, beat, button, send, invited, against, pack, unpack, timed, SWORDS, PARTY};
})();
