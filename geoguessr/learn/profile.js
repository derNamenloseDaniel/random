/* The profile at the top right: the picture opens the profile, pointing at it lists what is worth doing now. Uses the functions of overview.js. */
"use strict";
window.Profile = (() => {
  const box = document.createElement("div"); box.className = "me"; $(".search").after(box);
  box.innerHTML = `<button id="me" aria-haspopup="dialog"></button><div id="notes" hidden></div>`; const icon = $("#me"), hang = $("#notes");
  const mine = () => load("learn.avatar", "none"), part = x => x.m.modes.length > 1 ? `, ${esc(x.o.label)}` : "", plus = p => p ? `, ${esc(p)}` : "";

  /* ---- what is worth doing: perfect scores to prove, codes to repeat. Only these count at the icon ---- */
  function notes() {
    const all = CAT.maps.flatMap(m => m.modes.map(o => ({m, o, p:progress(m, o.id)}))), last = load("learn.last", null), open = x => !nextOf(x.m, x.o).over, cur = last && all.find(x => x.m.key === last.map && x.o.id === last.mode), tried = all.some(x => x.p.tried);
    const list = [...HIST.due().filter(e => mapBy(e.store)).map(e => ({url:hrefOf(e), go:"Prove it", text:`<b>Still got it?</b> ${esc(nameOf(mapBy(e.store)))}${plus(partOf(e))}: perfect ${HIST.ago(e.p)}`})),
      ...all.filter(x => x.p.due).map(x => ({url:href(x.m, x.o.id, "&set=due&view=code&quiz"), go:"Review", text:`<b>${x.p.due} due for review</b> ${esc(nameOf(x.m))}${part(x)}`}))];
    const next = cur && open(cur) ? cur : all.find(x => x.m.key === last?.map && open(x)) || all.find(x => x.p.tried && open(x)), q = next && nextOf(next.m, next.o);
    const log = load("learn.log", {}), before = Object.keys(log).filter(d => log[d] && d < day(new Date())).sort().at(-1), away = before && !log[day(new Date())] ? HIST.dayOf(Date.now()) - HIST.dayOf(new Date(before + "T12:00").getTime()) : 0; // a break is nothing to be sorry about
    const soon = HIST.good().filter(e => mapBy(e.store)).sort((a, b) => a.due - b.due)[0], more = !tried ? CAT.start.map(mapOf).map(m => ({url:nextOf(m, m.modes[0]).url, go:"Explore", text:`<b>${esc(m.country)}</b> ${esc(m.topic)}`})) : q && !next.p.due ? [{url:q.url, go:q.word, text:`<b>${esc(nameOf(next.m))}</b>${part(next)}${q.text ? `. ${esc(q.text)}` : ""}`}] : [];
    return {list, more, title:!tried ? "New here? Try one of these" : away > 6 ? "Welcome back!" : list.length ? "Time to repeat" : "Nothing to review today", say:tried && !list.length && soon ? `All fresh. Next check: ${esc(nameOf(mapBy(soon.store)))}, ${HIST.inDays(soon.due - HIST.dayOf(Date.now()))}.` : ""};
  }
  const rows = l => l.map(x => `<li><a href="${x.url}"><span>${x.text}</span><span class="go">${x.go}</span></a></li>`).join("");
  const block = (n, max) => `<h2>${n.title}</h2>${n.say ? `<p class="soft small">${n.say}</p>` : ""}<ul>${rows(n.list.slice(0, max))}${rows(n.more)}</ul>${n.list.length > max ? `<button class="link" data-more>${n.list.length - max} more</button>` : ""}`;
  function draw() {
    const n = notes(), c = n.list.length; icon.innerHTML = `${AVATARS.svg(mine())}${c ? `<i>${c > 9 ? "9+" : c}</i>` : ""}`; icon.setAttribute("aria-label", c ? `Profile, ${c} to repeat` : "Profile"); hang.innerHTML = block(n, 4); if (dialog?.open) fill();
  }

  /* ---- hanging on the picture while the pointer is there. A tap opens the profile, which begins with the same list ---- */
  let wait; const show = on => { clearTimeout(wait); hang.hidden = !on; box.classList.toggle("open", on); }, later = (on, ms) => { clearTimeout(wait); wait = setTimeout(show, ms, on); };
  box.addEventListener("pointerenter", e => { if (e.pointerType !== "touch") later(true, 60); }); box.addEventListener("pointerleave", e => { if (e.pointerType !== "touch") later(false, 220); });
  icon.addEventListener("focus", () => { if (icon.matches(":focus-visible")) show(true); }); box.addEventListener("focusout", e => { if (!box.contains(e.relatedTarget) && !box.matches(":hover")) show(false); });
  box.addEventListener("keydown", e => { if (e.key === "Escape" && !hang.hidden) { show(false); icon.focus(); show(false); } }); icon.onclick = () => { show(false); profile(); }; hang.onclick = e => { if (e.target.closest("[data-more]")) { show(false); profile(); } };

  /* ---- the profile ---- */
  let dialog = null, allRows = false;
  function profile() { dialog?.remove(); dialog = document.createElement("dialog"); dialog.id = "profile"; dialog.setAttribute("aria-label", "Profile"); document.body.append(dialog); allRows = false; fill(); dialog.showModal(); dialog.onclick = e => { if (e.target === dialog) dialog.close(); }; dialog.onclose = () => { dialog.remove(); icon.focus({preventScroll:true}); show(false); }; }
  function fill() {
    const top = dialog.scrollTop, n = notes(), t = HIST.dayOf(Date.now()), all = HIST.good().filter(e => mapBy(e.store)).sort((a, b) => a.due - b.due || b.p - a.p), few = allRows ? all : all.slice(0, 5), last = HIST.rounds().filter(r => mapBy(r[1])).reverse().slice(0, 6), log = load("learn.log", {});
    const days = [...Array(7)].map((_, i) => { const d = new Date(); d.setDate(d.getDate() - 6 + i); return [d, log[day(d)] || 0]; }), max = Math.max(10, ...days.map(d => d[1])), tried = stats()[0][0] || Object.keys(log).length, sum = days.at(-1)[1];
    dialog.innerHTML = `<div class="ptop"><span class="big">${AVATARS.svg(mine())}</span><div class="nums">${stats().map(([v, w]) => `<div><b>${v}</b>${w}</div>`).join("")}</div><button class="x" data-x aria-label="Close">×</button></div>
      <div class="faces" role="radiogroup" aria-label="Your picture">${AVATARS.list.map(a => `<label title="${a.name}"><input type="radio" name="face" value="${a.id}" aria-label="${a.name}"${a.id === mine() ? " checked" : ""}><span>${AVATARS.svg(a.id)}</span></label>`).join("")}</div>
      <section class="synced">${Connect.line()}</section>
      <section class="todo">${block(n, 99)}</section>
      ${all.length ? `<section><h2>Perfect scores</h2><ul class="best">${few.map((e, i) => { const p = partOf(e), d = e.due - t; return `<li><span class="mem" role="img" aria-label="Memory: ${HIST.STAGE[e.lv]}, ${e.lv} of 6" title="${HIST.STAGE[e.lv]}: grows with every perfect round after a break">${[1, 2, 3, 4, 5, 6].map(n => `<i class="${n <= e.lv ? "on" : ""}"></i>`).join("")}</span><span class="what"><b>${esc(nameOf(mapBy(e.store)))}</b>${p ? ` ${esc(p)}` : ""}<br><span class="small soft">Perfect ${HIST.ago(e.p)}${d > 0 ? `, next check ${HIST.inDays(d)}` : ""}</span></span><button class="ic" data-share="${i}" aria-label="Share ${esc(nameOf(mapBy(e.store)))}" title="Share">${HIST.ICON}</button><a class="btn" href="${hrefOf(e)}">${d > 0 ? "Again" : "Prove it"}</a></li>`; }).join("")}</ul>${all.length > few.length ? `<button class="link" data-all>Show all ${all.length}</button>` : ""}</section>` : ""}
      ${last.length ? `<section><h2>Last rounds</h2><table>${last.map(([at, s, m, l, n, miss, ms]) => `<tr><td>${esc(nameOf(mapBy(s)))} <span class="soft">${esc(l)}</span></td><td>${miss ? `${n - miss} of ${n}` : `<i class="pstar">★</i> ${n} of ${n}`}</td><td class="soft">${ms ? HIST.time(ms) : ""}</td><td class="soft">${HIST.ago(at)}</td></tr>`).join("")}</table></section>` : ""}
      ${tried ? `<section class="weekly"><h2>Last 7 days</h2><div class="week" role="img" aria-label="Answers in the last 7 days: ${days.map(d => d[1]).join(", ")}" title="${sum} ${sum === 1 ? "answer" : "answers"} today">${days.map(([d, v]) => `<div title="${d.toLocaleDateString("en", {weekday:"long"})}: ${v}"><i class="${v ? "" : "no"}" style="height:${v ? Math.max(12, v / max * 100) : 6}%"></i><small>${d.toLocaleDateString("en", {weekday:"narrow"})}</small></div>`).join("")}</div></section>` : ""}
      <footer class="small soft">${tried ? HIST.button("hprofile", "Share my profile") : ""}<p>${Sync.me() ? "" : "Progress is saved in this browser only."}${tried ? ' <button class="link" id="reset">Delete my progress</button>' : ""}</p></footer>`;
    const q = s => dialog.querySelector(s); q("[data-x]").onclick = () => dialog.close(); q("[data-connect]").onclick = () => Connect.show(); if (q("[data-all]")) q("[data-all]").onclick = () => { allRows = true; fill(); }; dialog.querySelectorAll("[data-share]").forEach(b => b.onclick = () => shareScore(few[+b.dataset.share]));
    if (q("#hprofile")) q("#hprofile").onclick = shareProfile; if (q("#reset")) q("#reset").onclick = forget;
    q(".faces").onchange = e => { try { localStorage.setItem("learn.avatar", JSON.stringify(e.target.value)); } catch {} Sync.touch(true); q(".big").innerHTML = AVATARS.svg(mine()); icon.querySelector("svg").outerHTML = AVATARS.svg(mine()); }; dialog.scrollTop = top;
  }
  function forget() {
    if (!confirm(Sync.me() ? "Delete all progress, best times and the history of every map, on all connected devices? This cannot be undone." : "Delete all progress, best times and the history of every map? This cannot be undone.")) return;
    try { for (const m of CAT.maps) for (const k of ["levels", "seen", "best", "right"]) localStorage.removeItem(m.store + "." + k); localStorage.removeItem("learn.log"); localStorage.removeItem("learn.last"); } catch {} HIST.clear(); Sync.touch(true); render();
  }
  /* the picture as an image, to draw it on the card that is shared */
  const image = () => mine() === "none" ? Promise.resolve(null) : new Promise(r => { const i = new Image(); i.onload = () => r(i); i.onerror = () => r(null); i.src = "data:image/svg+xml," + encodeURIComponent(AVATARS.svg(mine(), 160)); });
  return {draw, notes, open:profile, image};
})();
