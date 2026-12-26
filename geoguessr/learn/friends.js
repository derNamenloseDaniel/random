/* Friends: who they are, where they are right now, what they have reached. Loaded on every page after history.js; the list is in the profile on the start page.
   Two become friends when both agree: by a link or its QR code (who opens it says yes there, so it holds at once), by the number of the other one, or from the result of a live duel (both then have to say yes).
   The store in the cloud (sync/worker.js, class Store, "friends") has the list and the card of each one: name, picture, points, stars, completed quizzes, the countries that are lit. The progress itself stays encrypted.
   A finished round can go straight to a friend ("vs", it waits in the profile), and a friend can be invited into the lobby of a live duel ("duel"). That one depends on what the friend does right now, see "the notice".
   Nothing here asks again and again: who has friends or an open request keeps one WebSocket per page, and the store tells it what has changed. All the others ask once, when the start page opens.
   learn.friends  {me, pals, off, inbox, sent}: what the store said last, so that nothing jumps when a page opens   learn.card  the card the friends have */
"use strict";
window.Friends = (() => {
  const {load, save} = Sync, $e = s => document.querySelector(s), esc = s => String(s).replace(/[&<>"]/g, c => `&#${c.charCodeAt(0)};`), quiet = navigator.webdriver && !window.SYNC_API; // robots have no friends
  const root = location.protocol === "file:" ? "https://dernamenlosedaniel.github.io/random/geoguessr/" : new URL(document.documentElement.lang === "en" ? "." : "..", location.href).href, home = /^learnable-overview/.test(LEARN_PAGE);
  const mine = () => load("learn.user", [])[0] || "", fresh = () => { const c = load("learn.friends", null); return {pals:[], off:{}, inbox:[], sent:{}, ...(c && c.me === mine() ? c : {me:mine()})}; };
  let st = fresh(), ws = null, tries = 0, again = 0, beat = 0, told = "", spotT = 0, note = "", all = false; const list = s => st.pals.filter(p => p.s === s), pal = no => st.pals.find(p => p.no === String(no)), box = t => st.inbox.filter(x => x.t === t && pal(x.no)?.s === "ok"), count = () => list("in").length + box("vs").length;
  const nameOf = p => p.card?.n || `user#${p.no}`, face = c => window.AVATARS ? Cosmetics.face(c?.f, c?.k) : (pictures(), ""), named = p => `<b class="${Cosmetics.tint(p.card?.k)}">${esc(nameOf(p))}</b>`, num = n => HIST.num(n || 0), icon = d => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`, PLUS = "M12 5v14M5 12h14";

  let asked = null; const pictures = () => asked ||= Cosmetics.pictures().then(paint); // only the start page has them from the beginning

  /* ---- my card. The light of the countries is only known on the start page, elsewhere it stays as it was. ---- */
  function card() {
    const t = HIST.tally(), sets = HIST.sets(), l = [0, 0, 0, 0]; for (const m of window.LEARN_CATALOG.maps) for (const o of m.modes) { const w = HIST.worth(m.store, o.id, sets); if (w?.p) l[w.lv - 1]++; }
    return {n:User.name(), f:load("learn.avatar", "none"), p:Math.round(t.points), s:t.stars, l, c:window.Journey && document.body.dataset.ready ? Object.entries(Journey.light()).map(([k, v]) => k.toUpperCase() + Math.max(1, Math.min(9, Math.round(v * 9)))).join("") : load("learn.card", {}).c || "",
      w:[HIST.weekOf(), Math.round(HIST.week())], ...(Cosmetics.mine() ? {k:Cosmetics.mine()} : {}), b:Object.fromEntries(Object.entries(sets).filter(([k, e]) => HIST.counts(e) && e.best > 0 && e.best <= e.n && e.n <= 5000 && /^[a-z]+\|[\w:.-]{1,60}$/.test(k)).sort((a, b) => b[1].at - a[1].at).slice(0, 500).map(([k, e]) => [k, [e.best, e.n]]))};
  }
  const weekly = c => c.w?.[0] === HIST.weekOf() ? c.w[1] : 0; // every Monday all start again
  let cardT = 0; const touched = () => { clearTimeout(cardT); cardT = setTimeout(() => { if (["quiz", "learn", "play"].includes(Live.where()[0])) return touched(); /* one message after the round, not one per answer. Who leaves before: the next page sends it */ if (list("ok").length && JSON.stringify(card()) !== JSON.stringify(load("learn.card", null))) act("card"); }, 1500); }; addEventListener("touched", touched);

  /* ---- the store ---- */
  async function act(t, o = {}) { // everything that shows me to somebody brings my card along
    if (quiet) return {error:"net"}; const no = await User.ensure(), pass = load("learn.user", [])[1]; if (!no) return {error:"net"}; const c = /^(add|yes|link|card)$/.test(t) ? card() : null;
    let r; try { r = await Sync.call("POST", "/u/" + no, pass, {t, ...o, ...(c ? {card:c} : {})}); } catch { r = {error:"net"}; } if (c && !r.error) save("learn.card", c); if (r.t === "all") take(r); return r;
  }
  const WHY = {gone:"This number does not exist.", self:"This is your own number.", full:"One of you already has too many friends or open requests.", wait:"Too many wrong numbers. Please wait 15 minutes.", net:"No connection. Please try again."}, why = r => WHY[r.error] || WHY.net;
  function take(m) { const real = () => st.pals.filter(p => p.s === "ok").length, had = real(); st = {me:mine(), pals:m.pals, off:m.off, inbox:m.inbox || [], sent:m.sent || {}, ...(m.honor ? {honor:m.honor} : {})}; keep(); if (m.honor) { Cosmetics.honored(m.honor); touched(); } if (st.pals.length) connect(); paint(); if (home && real() > had) Cosmetics.pop(HIST.marks()); } // a new friend can be a badge. On the other pages the next round tells it
  const keep = () => save("learn.friends", {...st, pals:st.pals.map(({on, ...p}) => p)});
  function connect() { // the password goes along as a "protocol": an address would end up in logs
    if (ws || quiet || !mine()) return; clearTimeout(again); clearInterval(beat); let heard = Date.now(); const s = ws = new WebSocket(`${Sync.API.replace(/^http/, "ws")}/u/${mine()}/ws`, ["learn", load("learn.user", [])[1]]), gone = () => { if (ws !== s) return; ws = null; clearInterval(beat); s.close(); };
    s.onopen = () => { tries = 0; told = ""; spot(300); touched(); beat = setInterval(() => { if (Date.now() - heard > 100000) { gone(); return connect(); } if (s.readyState === 1) s.send("ping"); }, 45000); };
    s.onmessage = e => { heard = Date.now(); if (e.data === "pong" || ws !== s) return; const m = JSON.parse(e.data), p = m.no && pal(m.no); if (m.t === "all") return take(m); if (!p) return; if (m.t === "on") { if (m.at) p.on = m.at; else delete p.on; } else if (m.t === "card") { p.card = m.card; keep(); } paint(); };
    s.onclose = e => { if (ws !== s) return; gone(); for (const p of st.pals) delete p.on; paint(); if (e.code < 4000 && ++tries < 12) again = setTimeout(connect, Math.min(60000, 1000 * 2 ** tries)); }; // 4403: not my number, 4004: it was deleted
  }
  /* how good my friends are on this map, for the line in the result. Asked for before the round is over, so the result does not move */
  let bests = {}, bestsAt = 0; const ahead = () => { const s = typeof C === "undefined" ? "" : C.id; if (!s || !list("ok").length || Date.now() - bestsAt < 60000) return; bestsAt = Date.now(); act("bests", {s}).then(r => { if (r.b) bests = r.b; else bestsAt = 0; }); };
  function here() {
    const r = HIST.last; if (!r || !HIST.counts(r)) return ""; const l = list("ok").map(p => [p, bests[p.no]?.[r.id]]).filter(([, b]) => b && b[1] === r.n).sort((a, b) => b[1][0] - a[1][0] || nameOf(a[0]).localeCompare(nameOf(b[0]))); if (!l.length) return "";
    const [[p, b], ...more] = l; return `<p class="fhere">${icon("M16 20v-1.500a4 4 0 0 0-4-4H7a4 4 0 0 0-4 4V20M9.500 10.500a3.500 3.500 0 1 0 0-7 3.500 3.500 0 0 0 0 7M21 20v-1.500a4 4 0 0 0-3-3.850M15.500 3.650a3.500 3.500 0 0 1 0 6.700")}<span><b>${esc(nameOf(p))}</b> has ${b[0]} of ${b[1]} here${more.slice(0, 2).map(([p, b]) => `, <b>${esc(nameOf(p))}</b> ${b[0]}`).join("")}</span></p>`;
  }
  const spot = (ms = 1500) => { ring(); if (ws?.readyState === 1) ahead(); clearTimeout(spotT); spotT = setTimeout(() => { if (ws?.readyState !== 1) return; const [v, p] = Live.where(), s = v + (p || ""); if (s === told) return; told = s; ws.send(JSON.stringify({t:"at", v, ...(/^learnable-/.test(p) ? {p} : {})})); }, ms); }; // where I am, for the friends
  const begin = () => { if (mine() !== st.me) { st = fresh(); const s = ws; ws = null; s?.close(); } if (st.pals.length) connect(); else if (home && mine() && !quiet) act("get"); };
  addEventListener("online", () => { tries = 0; begin(); }); addEventListener("pageshow", e => { if (e.persisted) begin(); }); document.addEventListener("visibilitychange", () => { if (!document.hidden && !ws && st.pals.length) { tries = 0; connect(); } }); addEventListener("synced", () => { if (mine() !== st.me) begin(); });
  addEventListener("storage", e => { if (e.key === "learn.friends" && !ws) { st = fresh(); begin(); paint(); } });

  /* ---- the list in the profile ---- */
  const at = p => { const [v] = p.on || []; return !v ? "Offline" : v === "tab" ? "In another tab" : v === "home" ? "Online" : v === "lobby" ? "In the lobby of a duel" : v === "watch" ? "Watching a duel" : Live.doing({on:true, at:p.on}); }, dot = p => `<i class="fdot${!p.on ? "" : p.on[0] === "tab" ? " far" : " on"}"></i>`, who = (p, small) => `<span class="fface">${face(p.card)}${p.s === "ok" ? dot(p) : ""}</span><span class="what">${named(p)}<small>${small}${p.s === "ok" ? Cosmetics.titleOf(p.card?.k) : ""}</small></span>`;
  const btn = (f, t, no, more = "") => `<button type="button" class="btn${more}" data-f="${f}"${no ? ` data-no="${no}"` : ""}>${t}</button>`, cross = (f, no, t) => `<button type="button" class="fx" data-f="${f}" data-no="${no}" aria-label="${t}" title="${t}">×</button>`;
  const row = p => p.s === "in" ? `<li class="fask">${who(p, "wants to be your friend")}${btn("yes", "Accept", p.no, " main")}${cross("no", p.no, "Decline")}</li>` : p.s === "out" ? `<li class="fout">${who(p, "Has been asked")}${cross("no", p.no, "Take back")}</li>` : rung(p);
  const rung = p => { const n = p.w, t = `<span class="fno">${p.nth || ""}</span>${p.me ? `<span class="fface">${face(p.card)}</span><span class="what"><b class="${Cosmetics.tint(p.card.k)}">${esc(p.card.n || "You")}</b><small>${p.card.n ? "<span>You</span>" : ""}${Cosmetics.titleOf(p.card.k)}</small></span>` : who(p, at(p))}<span class="fpts"><b>${num(n)}</b><small>${n === 1 ? "Point" : "Points"}</small></span>`; return p.me ? `<li><div class="frow fself">${t}</div></li>` : `<li><button type="button" class="frow" data-f="show" data-no="${p.no}">${t}</button></li>`; };
  function ranking() { // me and my friends, by the points of this week. The same points: the same place, without points no place
    const ok = list("ok"); if (!ok.length) return []; const l = [...ok.map(p => ({...p, w:weekly(p.card)})), {me:true, s:"ok", w:Math.round(HIST.week()), card:{n:User.name(), f:load("learn.avatar", "none"), k:Cosmetics.mine()}}].sort((a, b) => b.w - a.w || !!b.me - !!a.me || (b.card.p || 0) - (a.card.p || 0) || (a.card.n || "").localeCompare(b.card.n || "")); l.forEach((p, i) => { p.nth = !p.w ? 0 : i && l[i - 1].w === p.w ? l[i - 1].nth : i + 1; }); return l;
  }
  const score = x => `${esc(nameOf(pal(x.no)))}: ${x.right} of ${x.q.n} in ${Duel.time(x.ms)}`, quizOf = q => Live.nameQ(q).filter(Boolean).map(esc).join(", ");
  const dare = x => `<li class="fask fvs"><span class="fface">${face(pal(x.no).card)}</span><span class="what"><b>${score(x)}</b><small>${quizOf(x.q)}</small></span><button type="button" class="btn main" data-f="play" data-no="${x.id}">Play</button>${cross("away", x.id, "Put away")}</li>`;
  function inner() {
    const vs = box("vs"), asks = list("in"), rank = ranking(), out = list("out"), full = all || rank.length + out.length <= 7, five = full ? rank : rank.filter((p, i) => i < 5 || p.me), n = count();
    return `<h2>Friends${n ? `<i class="hot" aria-hidden="true">${n}</i>` : ""}${btn("add", icon(PLUS) + "Add")}</h2>${note ? `<p class="fnote" role="status">${note}</p>` : ""}${st.pals.length ? `${vs.length || asks.length ? `<ul>${vs.map(dare).join("")}${asks.map(row).join("")}</ul>` : ""}${rank.length ? `<p class="fweek" title="Starts again every Monday">This week</p><ol>${five.map(row).join("")}</ol>` : ""}${full && out.length ? `<ul>${out.map(row).join("")}</ul>` : ""}${full ? "" : `<button type="button" class="link" data-f="all">Show all ${rank.length + out.length}</button>`}` : '<p class="soft small">See how far your friends are and challenge them.</p>'}`;
  }
  const html = () => quiet && !st.pals.length ? "" : `<section class="friends">${inner()}</section>`, hints = () => list("in").slice(0, 3).map(p => `<li><button type="button" class="fhint" data-more>${who(p, "wants to be your friend")}</button></li>`).join("") + box("vs").slice(0, 3).map(x => `<li><button type="button" class="fhint" data-more><span class="fface">${face(pal(x.no).card)}</span><span class="what"><b>${esc(nameOf(pal(x.no)))} challenges you</b><small>${quizOf(x.q)}</small></span></button></li>`).join("");
  function put(e, h) { // only what is different, and the focus stays
    if (!e || e.was === h) return; const f = document.activeElement, k = e.contains(f) && f.dataset.f && `[data-f="${f.dataset.f}"]${f.dataset.no ? `[data-no="${f.dataset.no}"]` : ""}`; e.innerHTML = e.was = h; if (k) (e.querySelector(k) || e.querySelector("[data-f=add]"))?.focus({preventScroll:true});
  }
  function paint() { put($e("#profile .friends"), inner()); for (const e of document.querySelectorAll(".fduel")) put(e, duelIn(e.dataset.no, e.dataset.name)); if (d?.no && !pal(d.no)) d.close(); else if (d?.no) put(d.querySelector(".fhead"), top(pal(d.no))); if (window.Profile && document.body.dataset.ready) Profile.draw(true); put($e("#duel .fpick .fchips"), send()); lobby(); ring(); }

  /* ---- after a live duel: the one who was there can become a friend ---- */
  const duelIn = (no, name) => { const p = pal(no); return p?.s === "ok" ? p.fresh ? "You are friends now" : "" : p?.s === "out" ? `${esc(name || nameOf(p))} has been asked` : p?.s === "in" ? btn("yes", "Accept as a friend", no) : btn("add", "Add as a friend", no); };
  const duel = (no, name) => !no || quiet || no === mine() || pal(no)?.s === "ok" ? "" : `<p class="fduel" data-no="${no}" data-name="${esc(name || "")}">${duelIn(no, name)}</p>`;

  /* ---- friends to choose from: under "Challenge a friend", and in the lobby of a live duel while the second seat is free ---- */
  const chip = (p, say, off, more = "") => `<button type="button" class="fchip${more}" data-f="to" data-no="${p.no}"${off ? " disabled" : ""}><span class="fface">${face(p.card)}${dot(p)}</span><span>${named(p)}<small>${say}</small></span></button>`, near = () => list("ok").sort((a, b) => !!b.on - !!a.on || nameOf(a).localeCompare(nameOf(b)));
  let gave = {}; const send = () => near().map(p => chip(p, gave[p.no]?.[0] || at(p), gave[p.no]?.[2], gave[p.no]?.[1])).join(""), picks = () => { gave = {}; return list("ok").length ? `<div class="fpick"><p>Send it straight to a friend</p><div class="fchips">${send()}</div></div>` : ""; };
  function sends(e, round) { // round(): {q, v, right, ms}
    const l = e.querySelector(".fpick .fchips"); if (l) l.onclick = async v => { const b = v.target.closest("[data-no]"), no = b?.dataset.no; if (!b) return; b.disabled = true; const r = await act("send", {no, ...round()}); gave[no] = r.error === "many" ? ["Has enough challenges", " no", true] : r.error ? ["Not possible right now", " no", false] : ["Sent", " yes", true]; put(l, send()); };
  }
  const inv = v => { try { if (v === undefined) return sessionStorage.getItem("learn.inv"); v ? sessionStorage.setItem("learn.inv", v) : sessionStorage.removeItem("learn.inv"); } catch {} }; // this tab has invited somebody, into this lobby
  function lobby() { // the state of an invitation comes from the store, where a friend is, too
    const e = $e("#duel.lobby .dinv"), code = Live.code, {me:i, you} = Live.state || {}, open = !!code && !!i?.host && !you && !Live.state.lock; if (inv() && (you || inv() !== code) && !Live.waiting) { inv(""); if (Object.values(st.sent).some(x => x.s === "sent" || x.s === "later")) act("undo"); } if (!e) return; // the seat is taken, or the lobby is gone
    let l = e.nextElementSibling; if (!l.matches(".finv")) { l = document.createElement("div"); l.className = "finv"; e.after(l); l.onclick = v => { const b = v.target.closest("[data-no]"); if (!b || !Live.state) return; b.disabled = true; inv(Live.code); act("invite", {no:b.dataset.no, code:Live.code, q:{...Live.state.quiz, lang:document.documentElement.lang}}).then(r => { if (r.error) b.querySelector("small").textContent = "Not possible right now"; }); }; }
    const SAY = {sent:"Invited", later:"After the round", yes:"Is coming", no:"Not now"}; put(l, open && list("ok").length ? `<p>Invite a friend</p><div class="fchips">${near().map(p => { const x = st.sent[p.no], s = x?.code === code ? x.s : ""; return chip(p, s ? SAY[s] : at(p), s && s !== "no", s ? " " + s : ""); }).join("")}</div>` : "");
  }

  /* ---- the notice: a friend invites me into a lobby. Outside a quiz or lesson large and at once, over whatever window is open. Inside one only small, in a gap of the page that is free, so it covers and moves nothing; the large one comes after the round ---- */
  let bell = null, bellT = 0, checking = ""; const sure = new Set(), inside = () => document.body.matches(".quiz,.teach"); let calm = 0;
  function ring() {
    const x = box("duel").at(-1); if (!x) return hush(); if (Live.code === x.code) { hush(); if (checking !== x.id) { checking = x.id; act("reply", {id:x.id, s:"yes"}); } return; }
    if (!sure.has(x.id)) { if (checking === x.id) return; checking = x.id; Sync.call("GET", `/d/${x.code}?id=${Sync.random(16)}`).then(r => { if (r.watch || r.error === "gone" || r.error === "busy") act("done", {id:x.id}); else { sure.add(x.id); ring(); } }, () => {}).finally(() => { if (checking === x.id) checking = ""; }); return; } // does the lobby still exist, is the seat free?
    const small = inside(), sig = [x.id, small, x.s, pal(x.no).card.f, !!window.AVATARS].join(); if (small) calm = performance.now() + 1500; else if (calm > performance.now()) { hush(); clearTimeout(bellT); bellT = setTimeout(ring, calm - performance.now() + 20); return; } if (bell?.sig === sig) return place(); const p = pal(x.no), n = esc(nameOf(p)), first = bell?.id !== x.id || bell.small !== small; bell?.remove();
    bell = document.createElement("div"); Object.assign(bell, {sig, small, id:x.id}); bell.className = small ? "fring" : "fbell"; bell.setAttribute("role", "status"); bell.innerHTML = small ? `<button type="button" data-f="later" data-no="${x.id}"${x.s ? " disabled" : ""} title="${n} invites you to a duel. The answer can wait until after the round" aria-label="${n} invites you to a duel. After the round">${Duel.SWORDS}${x.s ? "" : `<b>${n}</b>`}<small>${x.s ? "After the round" : "invites you"}</small></button>` : `<span class="fface">${face(p.card)}</span><span class="what"><b>${n} invites you to a duel</b><small>${quizOf(x.q)}</small></span><div>${`<button type="button" class="btn main" data-f="join" data-no="${x.id}">Join</button>`}<button type="button" class="btn" data-f="nope" data-no="${x.id}">Not now</button></div>`;
    bell.onclick = e => { e.stopPropagation(); const b = e.target.closest("[data-f]"); if (b) press(b); }; if (first) { bell.classList.add("new"); Live.nudge(`${nameOf(p)} invites you to a duel`); if (!small || document.hidden) call(x.id); } place(); clearInterval(bellT); bellT = setInterval(place, 400);
  }
  function call(id) { try { if (localStorage.getItem("learn.rung") !== id && window.Sound?.play("invite")) localStorage.setItem("learn.rung", id); } catch {} } // every invitation sounds once, in one of the open pages. Not while I play or learn: then with the large notice after it
  const hush = () => { clearInterval(bellT); bell?.remove(); bell = null; };
  function place() { // a window that opens lies above the page, so the notice moves into it
    if (!bell) return; if (bell.small !== inside()) return ring(); const host = bell.small ? document.body : [...document.querySelectorAll("dialog[open]")].at(-1) || document.body; if (bell.parentNode !== host) host.append(bell); if (!bell.small) return;
    const row = [...document.querySelectorAll(".teach .tfoot,.quiz #hud .top")].find(e => e.offsetWidth), l = row ? [...row.children].filter(e => e.offsetWidth).map(e => { const r = document.createRange(); r.selectNodeContents(e); return e.matches("button") ? e.getBoundingClientRect() : r.getBoundingClientRect(); }).sort((a, b) => a.left - b.left) : [], r = row?.getBoundingClientRect(); let g = null; l.forEach((b, i) => { const n = l[i + 1]; if (n && (!g || n.left - b.right > g[1] - g[0])) g = [b.right, n.left, Math.min(b.top, n.top), Math.max(b.bottom, n.bottom)]; });
    const w = g ? g[1] - g[0] - 16 : 0, ok = w > 40 && g[2] >= 0 && g[3] <= innerHeight; bell.style.visibility = ok ? "" : "hidden"; if (ok) { bell.style.maxWidth = "none"; bell.classList.remove("mid", "tiny"); for (const c of ["mid", "tiny"]) if (bell.offsetWidth > w) bell.classList.add(c); bell.style.maxWidth = `${w}px`; bell.style.transform = `translate(${Math.round((g[0] + g[1]) / 2 - bell.offsetWidth / 2)}px,${Math.round((g[2] + g[3]) / 2 - bell.offsetHeight / 2)}px)`; }
  }
  for (const t of ["scroll", "resize"]) addEventListener(t, () => { if (bell?.small) place(); }, {passive:true, capture:true});
  function join(x) { const to = new URL(x.q.page + x.q.query, location.href); if (Duel.kit && to.pathname + to.search === location.pathname + location.search) Live.join(x.code); else location.assign(`${x.q.page}${x.q.query}#duel=${x.code}`); }
  /* a challenge is put away as soon as it is played: Start was pressed, or the map has changed since */
  const began = v => { let w = null; try { w = JSON.parse(sessionStorage.getItem("learn.vs")); sessionStorage.removeItem("learn.vs"); } catch {} if (w?.v === v) act("done", {id:w.id}); };

  /* ---- the windows: one friend, and how to add one ---- */
  let d = null, link = null, from = null, typed = ""; const WEB = () => `${root}learnable-overview.html#friend=${mine()}.${link.k}`;
  function open(cls, label) { d?.close(); const e = d = document.createElement("dialog"), back = document.activeElement; e.className = "fwin " + cls; e.setAttribute("aria-label", label); document.body.append(e); e.onclose = () => { e.remove(); if (d === e) d = null; note = ""; paint(); back?.focus?.({preventScroll:true}); }; e.onkeydown = v => v.stopPropagation(); e.onclick = v => { if (clickedBeside(e, v)) return e.close(); const b = v.target.closest("[data-f]"); if (b) press(b); }; return e; }
  const head = t => `<header><h2>${t}</h2><button type="button" class="x" data-f="close" aria-label="Close">×</button></header>`;
  const top = p => `<span class="fface">${face(p.card)}${dot(p)}</span><span class="what">${named(p)}${Cosmetics.titleOf(p.card?.k)}<small>${at(p)}</small><small>user#${p.no}</small></span>${Cosmetics.pins(p.card?.k)}`;
  function show(no) {
    const p = pal(no); if (p?.s !== "ok") return; const c = p.card, e = open("fcard", nameOf(p)), lit = Object.fromEntries((c.c.match(/.{3}/g) || []).map(x => [x.slice(0, 2), x[2] / 9])), n = Object.keys(lit).length; e.no = p.no;
    e.innerHTML = `<button type="button" class="x" data-f="close" aria-label="Close">×</button><div class="fhead">${top(p)}</div><div class="fnums"><div><b>${num(c.p)}</b><span>${c.p === 1 ? "Point" : "Points"}</span></div><div><b>${num(c.s)}</b><span>${c.s === 1 ? "Star" : "Stars"}</span></div><div><b>${num(weekly(c))}</b><span>This week</span></div></div>
      <div class="flevs">${c.l.map((v, i) => { const [name] = HIST.LEVELS[i + 1], say = `${name}: ${v} completed`; return `<div class="l${i + 1}${v ? " got" : ""}" title="${say}" role="img" aria-label="${say}"><span class="medal">${HIST.rank(i + 1)}</span><b>${num(v)}</b></div>`; }).join("")}</div>
      <figure>${Journey.map(lit)}<figcaption><b>${num(n)}</b> ${n === 1 ? "country lit up" : "countries lit up"}</figcaption></figure>
      <footer>${btn("no", "Remove", p.no)}${btn("block", "Block", p.no)}</footer>`; e.showModal(); e.focus();
  }
  function add() {
    const e = open("fadd", "Add a friend"), send = navigator.share && matchMedia("(pointer:coarse)").matches; typed = "";
    e.innerHTML = `${head("Add a friend")}<div class="fme">Your name ${Duel.who()}</div><div class="fshow"><div class="fqr"></div><div><p>Your friend scans this code or opens your link.</p>${btn("send", send ? "Send link" : "Copy link", "", " main")}<p class="soft small">It works for 7 days, for several friends. <button type="button" class="link" data-f="renew">New link</button></p></div></div>
      <form><label for="fno">Or type the number of your friend</label><div class="frow2"><input id="fno" inputmode="numeric" autocomplete="off" maxlength="24" placeholder="482913"><button class="btn">Ask</button></div><p class="fsay" role="status"></p></form><p class="fown">Your number: <b>${mine()}</b></p>
      <details><summary>More</summary><div class="foff"></div><button type="button" class="btn" data-f="erase">Delete my number and all friends</button></details>`;
    e.showModal(); Duel.named(e, () => touched()); off(); const f = e.querySelector("form"), i = f.querySelector("input"); i.oninput = () => say(""); f.onsubmit = v => { v.preventDefault(); const no = i.value.replace(/\D/g, ""); if (no.length < 6) return i.focus(); ask(no, f.querySelector("button")).then(r => { if (!r.error) i.value = ""; }); }; linked();
  }
  const say = (t, bad) => { const e = d?.querySelector(".fsay"); if (e) { e.textContent = t; e.classList.toggle("bad", !!bad); } }, busy = async (b, f) => { if (b) b.disabled = true; try { return await f(); } finally { if (b) b.disabled = false; } };
  const off = () => { const e = d?.querySelector(".foff"), l = Object.entries(st.off); if (e) e.innerHTML = l.length ? `<b>Blocked</b><ul>${l.map(([no, n]) => `<li><span>${esc(n || `user#${no}`)}</span>${btn("free", "Unblock", no)}</li>`).join("")}</ul>` : ""; };
  const ask = (no, b) => busy(b, async () => { const r = await act("add", {no}); say(r.error ? why(r) : r.s === "ok" ? "You are friends now." : `user#${no} has been asked.`, r.error); return r; });
  async function linked(more) { const e = d, q = e.querySelector(".fqr"); if (!link || more) { const r = await act("link", more); if (d !== e) return; if (!r.link) { q.innerHTML = `<p>${why(r)}</p>`; return; } link = r.link; } connect(); /* somebody may scan it right now */ q.innerHTML = Connect.QR(WEB()); e.querySelector(".fown b").textContent = mine(); }
  async function shared(b) { if (!link) return; const text = "Be my friend on the learnable maps.", url = WEB(), t = b.textContent, said = s => { b.textContent = s; setTimeout(() => b.textContent = t, 1600); }; if (navigator.share && matchMedia("(pointer:coarse)").matches) return navigator.share({text, url}).catch(() => {}); try { await navigator.clipboard.writeText(url); said("Copied"); } catch { prompt("Copy this link:", url); } }

  /* ---- a link was opened: #friend=<number>.<key>. It is asked first ---- */
  async function came() {
    const {no, k} = from; from = null; if (no === mine()) return add(); if (pal(no)?.s === "ok") return show(no); const e = open("fadd", "Add a friend"); e.innerHTML = `${head("Add a friend")}<p class="soft">One moment…</p>`; e.showModal();
    let r; try { r = await Sync.call("POST", `/u/${no}/link`, "", {k}); } catch { r = {error:"net"}; } if (d !== e) return;
    if (!r.card) { e.innerHTML = `${head("Add a friend")}<p>${r.error === "gone" ? "This link is no longer valid. Ask your friend for a new one." : r.error === "wait" ? "Too many wrong links. Please wait 15 minutes." : WHY.net}</p><div class="frow2">${btn("close", "OK", "", " main")}</div>`; return; }
    const n = r.card.n || `user#${no}`; e.innerHTML = `${head("Add a friend")}<div class="fhead"><span class="fface">${face(r.card)}</span><span class="what"><b>${esc(n)}</b><small>wants to be your friend</small></span></div><p class="soft">You then see each other’s points, stars and countries, and where the other one is playing.</p><div class="fme">Your name ${Duel.who()}</div><p class="fsay" role="status"></p><div class="frow2">${btn("take", "Accept", no, " main")}${btn("close", "Decline")}</div>`; Duel.named(e, () => {}); const b = e.querySelector("[data-f=take]"); b.k = k; b.focus();
  }
  const h = home && /^#friend=([1-9]\d{5,30})\.([0-9a-f]{24})$/.exec(location.hash); if (h) from = {no:h[1], k:h[2]};

  /* ---- all buttons ---- */
  async function press(b) {
    const f = b.dataset.f, no = b.dataset.no, p = pal(no), name = p && nameOf(p); note = "";
    if (f === "close") return d?.close(); if (f === "all") { all = true; return paint(); } if (f === "show") return show(no); if (f === "send") return shared(b); if (f === "add" && !no) return add();
    if (f === "renew") return busy(b, () => linked({fresh:1})); if (f === "free") return busy(b, async () => { await act("free", {no}); off(); });
    if (["later", "join", "nope"].includes(f)) { const x = st.inbox.find(x => x.id === no); if (!x) return hush(); if (f !== "later") hush(); else b.disabled = true; const r = await act("reply", {id:no, s:{later:"later", join:"yes", nope:"no"}[f]}); if (f === "join") r.error === "gone" ? paint() : join(x); return; }
    if (f === "away") return busy(b, () => act("done", {id:no})); if (f === "play") return busy(b, async () => { const x = st.inbox.find(x => x.id === no), r = await act("read", {id:no}); if (!r.v || !x) return act("get"); try { sessionStorage.setItem("learn.vs", JSON.stringify({id:no, v:r.v})); } catch {} location.assign(`${x.q.page}${x.q.query}#vs=${r.v}`); });
    if (f === "no" && p?.s === "ok" && !confirm(`Remove ${name} from your friends?`) || f === "block" && !confirm(`Block ${name}? You are no longer friends then, and requests from this number do not reach you.`)) return;
    if (f === "erase") { if (!confirm("Delete your number, your card and all friends? Your progress stays. This cannot be undone.")) return; const r = await busy(b, () => act("erase")); if (r.error && r.error !== "denied") return alert(why(r)); const s = ws; ws = null; s?.close(); for (const k of ["friends", "card", "user"]) localStorage.removeItem("learn." + k); link = null; st = fresh(); Sync.touch(true); d?.close(); window.Profile?.draw(); return; }
    const t = f === "take" ? "add" : f, r = await busy(b, () => act(t, {no, ...(b.k ? {k:b.k} : {})})); if (r.error) { if (d) say(r.error === "gone" && f === "take" ? "This link is no longer valid. Ask your friend for a new one." : why(r), true); else { note = why(r); paint(); if (b.closest(".fduel")) b.closest(".fduel").textContent = note; } return; }
    if (pal(no)?.s === "ok" && b.closest(".fduel")) pal(no).fresh = true; if (f === "take") { d?.close(); Profile.open(); }
  }
  document.addEventListener("click", e => { const b = e.target.closest?.(".fduel [data-f]"); if (b) press(b); });

  const clean = () => history.replaceState(null, "", location.pathname + location.search), start = () => { if (from) came(); begin(); touched(); }; if (from) document.readyState === "loading" ? addEventListener("DOMContentLoaded", clean) : clean(); /* before overview.js looks for it on the page */ if (document.readyState === "complete") setTimeout(start); else addEventListener("load", start); // all indexes are there then
  addEventListener("hashchange", () => { const h = home && /^#friend=([1-9]\d{5,30})\.([0-9a-f]{24})$/.exec(location.hash); if (h) { from = {no:h[1], k:h[2]}; clean(); came(); } });
  return {html, hints, here, press, spot, duel, picks, sends, lobby, began, get count() { return count(); }, get pals() { return st.pals; }, get socket() { return ws; }};
})();
