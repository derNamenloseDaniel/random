/* made by learn/tools/translate.js from learn/atlas.js and learn/tools/de/, do not edit */
/* The start page as a world map: countries with maps to learn are colored by progress, a click lists their maps at the name of the country.
   Uses the functions of overview.js, the outlines of atlas-data.js (made by tools/atlas.py) and the names of learn/index/world.js. */
"use strict";
window.Atlas = (() => {
  const box = $("#atlas"), A = window.LEARN_ATLAS, NS = "http://www.w3.org/2000/svg", clamp = (a, v, b) => Math.max(a, Math.min(v, b)), narrow = () => innerWidth < 821 || innerHeight <= 500; // also a phone on its side
  box.innerHTML = `<div id="amap"><svg aria-hidden="true"><g></g></svg><div id="alabels"></div></div><div id="abar"><p id="akey" class="small"></p>
    <div id="azoom"><button id="ain" aria-label="Vergrößern">+</button><button id="aout" aria-label="Verkleinern">−</button></div></div><div id="wquiz"></div><ul id="alist"></ul><div id="acard" role="dialog" hidden></div>`;
  const map = $("#amap"), svg = map.querySelector("svg"), g = svg.firstChild, labels = $("#alabels"), card = $("#acard"), E = {}, B = {}; let V = {s:1, x:0, y:0}, settled = true, open = null, hover = null, found = [], now = null, tags = {};
  for (const k in A.items) { const e = document.createElementNS(NS, "path"); e.setAttribute("d", A.items[k][0]); e.dataset.k = k; g.append(e); E[k] = e; }

  /* ---- progress of a country: everything that can be learned there ---- */
  const mine = k => CAT.maps.filter(m => m.iso === k), withMaps = [...new Set(CAT.maps.map(m => m.iso).filter(Boolean))].filter(k => E[k]);
  const isNew = k => Unseen.any(m => m.iso === k);
  const sum = ms => { const p = ms.flatMap(m => m.modes.map(o => progress(m, o.id))), t = f => p.reduce((s, x) => s + x[f], 0); return {n:t("n"), done:t("done"), part:t("part"), again:t("again"), tried:t("tried")}; };
  const state = p => !p.tried ? "new" : p.done === p.n ? "done" : "some", percent = p => Math.min(p.done === p.n ? 100 : 99, Math.max(p.tried ? 1 : 0, Math.round((p.done + p.part / 3) / p.n * 100)));
  const nameIn = k => mine(k)[0]?.country || (window.LEARN_INDEX?.world?.items.country || []).find(x => x[0] === k)?.[1] || k;
  const color = p => state(p) === "some" ? `color-mix(in oklab,var(--full) ${percent(p)}%,var(--some))` : "";

  /* ---- where the map stands ---- */
  let north = null; const whole = () => { if (!narrow()) return A.fit; const [a, b, c, d] = A.fit; north ??= Math.min(b, g.getBBox().y - 6); return [a, north, c, d]; }; // on a phone the map has the shape of the earth (overview.css), with all of Canada and Greenland
  const fitted = () => { const [a, b, c, d] = whole(), w = map.clientWidth, h = map.clientHeight, s = Math.min(w / (c - a), h / (d - b)); return {s, x:(w - (a + c) * s) / 2, y:(h - (b + d) * s) / 2}; };
  function keep(v) { const w = map.clientWidth, h = map.clientHeight, [a, b, c, d] = whole(), e = (p, lo, hi, W) => { const S = (hi - lo) * v.s; return S <= W ? (W - S) / 2 - lo * v.s : clamp(W - hi * v.s, p, -lo * v.s); }; return {s:v.s, x:e(v.x, a, c, w), y:e(v.y, b, d, h)}; }
  function zoom(f, x = map.clientWidth / 2, y = map.clientHeight / 2) { const whole = fitted(), s = Math.min(whole.s * (narrow() ? 14 : 8), V.s * f), q = s / V.s; settled = s <= whole.s * 1.001; V = settled ? whole : keep({s, x:x - (x - V.x) * q, y:y - (y - V.y) * q}); frame(); }
  function bring(k) { // a country that is looked for is in view
    const b = B[k], x = (b[0] + b[2]) / 2 * V.s + V.x, y = (b[1] + b[3]) / 2 * V.s + V.y; if (x > 20 && y > 20 && x < map.clientWidth - 20 && y < map.clientHeight - 20) return; V = keep({s:V.s, x:V.x + map.clientWidth / 2 - x, y:V.y + map.clientHeight / 2 - y}); frame();
  }
  for (const k in A.items) B[k] = A.items[k][3];

  /* ---- the names: small countries choose their place first, a name without room is left out.
     Is a big country without one (India, between its small neighbors), it chooses first and the others again ---- */
  function place(before = []) {
    const W = map.clientWidth, H = map.clientHeight, own = map.getBoundingClientRect(), hit = (a, b) => a[0] < b[2] && a[2] > b[0] && a[1] < b[3] && a[3] > b[1];
    const taken = ["#wquiz", "#akey", "#azoom"].map(s => $(s).getBoundingClientRect()).filter(r => r.width).map(r => [r.left - own.left - 4, r.top - own.top - 4, r.right - own.left + 4, r.bottom - own.top + 4]);
    const at = k => { const b = B[k]; return [b[0] * V.s + V.x, b[1] * V.s + V.y, b[2] * V.s + V.x, b[3] * V.s + V.y]; }, size = k => (B[k][2] - B[k][0]) * (B[k][3] - B[k][1]), all = Object.keys(tags), first = k => (k === open ? 0 : k === now ? 1 : found.includes(k) ? 2 : /some|done/.test(tags[k].className) ? 2.5 /* started: the name with its percent comes before the new ones */ : 3), rank = k => before.includes(k) ? Math.min(first(k), 2.4) : first(k), lost = [];
    for (const k of all.sort((a, b) => rank(a) - rank(b) || size(a) - size(b))) {
      const t = tags[k], w = t.offsetWidth, h = t.offsetHeight, b = at(k), cx = (b[0] + b[2]) / 2, cy = (b[1] + b[3]) / 2, big = b[2] - b[0] > w * .7 && b[3] - b[1] > h * .9;
      const q = (x, y) => [x, y, x + w, y + h], tries = [...big ? [q(cx - w / 2, cy - h / 2), q(cx - w / 2, cy + 4), q(cx - w / 2, cy - h - 4)] : [], q(b[2] + 5, cy - h / 2), q(b[0] - w - 5, cy - h / 2), q(cx - w / 2, b[1] - h - 4), q(cx - w / 2, b[3] + 4), q(b[2] + 3, b[1] - h), q(b[0] - w - 3, b[1] - h), q(b[2] + 3, b[3]), q(b[0] - w - 3, b[3])];
      const small = withMaps.filter(o => o !== k && size(o) < 9000).map(at), bare = narrow() && settled && first(k) > 2 /* a small map as a whole: names would cover the countries, the list below has them all. They come when one zooms in */, free = r => r[0] > 2 && r[1] > 2 && r[2] < W - 2 && r[3] < H - 2 && !taken.some(o => hit(r, o)) && !small.some(o => hit(r, o)), spot = !bare && tries.find(free), r = bare ? null : spot || k === open && q(clamp(4, cx - w / 2, W - w - 4), clamp(4, cy - h / 2, H - h - 4)) || k === hover && q(clamp(4, cx - w / 2, W - w - 4), clamp(4, b[1] - h - 6, H - h - 4)); t.tight = !spot; // no room, as for Austria: the name comes when you zoom in or point at the country
      t.style.visibility = r ? "" : "hidden"; if (r) { t.style.transform = `translate(${Math.round(r[0])}px,${Math.round(r[1])}px)`; t.at = r; if (spot || k === open) taken.push([r[0] - 3, r[1] - 3, r[2] + 3, r[3] + 3]); }
      if (!spot && !bare && b[2] - b[0] > w * 1.2 && b[3] - b[1] > h * 3) lost.push(k);
    }
    if (lost.length && !before.length) place(lost);
  }
  function frame() { g.setAttribute("transform", `translate(${V.x} ${V.y}) scale(${V.s})`); map.classList.toggle("near", !settled); $("#aout").disabled = settled; place(); hang(); }

  /* ---- the maps of one country hang on its name, on phones they come up from below ---- */
  function hang() {
    if (!open || narrow()) { card.removeAttribute("style"); card.classList.remove("up", "left"); return; } const t = tags[open], r = t.at, H = map.clientHeight, W = map.clientWidth, w = card.offsetWidth, h = card.offsetHeight;
    const up = r[3] + h > H - 6 && r[1] > H - r[3], left = r[0] + w > W - 6; card.classList.toggle("up", up); t.classList.toggle("up", up); card.classList.toggle("left", left);
    card.style.left = `${left ? r[2] - w : r[0]}px`; card.style.top = up ? "" : `${r[3] - 2}px`; card.style.bottom = up ? `${box.clientHeight - r[1] - 2}px` : ""; card.style.maxHeight = `${(up ? r[1] : H - r[3]) - 4}px`;
  }
  function row(m) {
    const p = sum([m]), qs = m.modes.map(o => nextOf(m, o)), q = qs.find(q => q.p.due) || qs.find(q => q.p.tried && !q.over) || (p.tried ? qs.find(q => !q.over) || qs[0] : null);
    return `<li><div class="arow"><a class="amain" href="${m.page}"><b>${esc(m.topic)}${HIST.heart(m.store)}${Unseen.flag(Unseen.of(m))}</b><span class="lvbs">${m.modes.map(o => HIST.badge(m.store, o.id)).join("")}</span><span class="small soft">${[`${p.done} von ${p.n} gelernt`, toRepeat(p.again)].filter(Boolean).join(" · ")}</span><span class="bar"><i style="width:${p.done / p.n * 100}%"></i><i class="part" style="width:${p.part / p.n * 100}%"></i></span></a>${HIST.useMark(m)}</div>${q ? `<a class="btn" href="${q.url}" title="${esc(q.text)}" aria-label="${q.word} ${esc(m.topic)}${q.text ? `, ${esc(q.text)}` : ""}">${q.word}</a>` : ""}</li>`;
  }
  function show(k, focus) {
    const old = open; open = k; card.hidden = !k; if (old && old !== k) { E[old].classList.remove("open"); } if (!k) { draw(); return; }
    const ms = HIST.byUse(mine(k)), n = nameIn(k), many = CAT.maps.find(m => m.lands?.includes(k)); /* one map for many countries, opened at this one */ card.setAttribute("aria-label", n); try { sessionStorage.setItem("learn.country", k); } catch {}
    card.innerHTML = `<div class="ahead"><b>${esc(n)}</b><button id="aclose" aria-label="Schließen">×</button></div>${ms.length || many ? `<ul>${ms.map(row).join("")}${many ? `<li><a class="amain" href="${many.page}?set=${k}"><b>${esc(many.topic)}${Unseen.flag(Unseen.of(many))}</b></a>${HIST.useMark(many)}</li>` : ""}</ul>` : ""}${ms.length ? "" : `<p>Noch keine eigene Karte. <a href="learnable-world.html?mode=country&find=${encodeURIComponent(n)}">Im Welt-Quiz zeigen</a></p>`}`;
    $("#aclose").onclick = () => shut(); card.style.setProperty("--c", ms.length ? getComputedStyle(E[k]).fill : "var(--soft)"); draw(); if (focus) card.querySelector("a").focus({preventScroll:true});
  }
  function shut() { const k = open; if (!k) return; const inside = card.contains(document.activeElement); try { sessionStorage.removeItem("learn.country"); } catch {} show(null); if (inside) (narrow() ? $(`#alist [data-k="${k}"]`) : tags[k])?.focus({preventScroll:true}); }

  /* ---- drawing ---- */
  /* what was learned since this page was open last lights up once, with how much it is */
  let gained = null; const cls = k => gained?.[k] ? " fresh" : "", gain = k => gained?.[k] ? ` data-gain="${gained[k] > 0 ? "+" + gained[k] : ""}"` : "";
  function compareNow() {
    if (gained) return; gained = {}; const was = load("learn.shown", null), now = Object.fromEntries(withMaps.map(k => { const p = sum(mine(k)); return [k, [p.done, p.part]]; }));
    if (was) for (const k in now) { const [d, p] = now[k], [d0, p0] = was[k] || [0, 0]; if (d > d0) gained[k] = d - d0; else if (d === d0 && p > p0) gained[k] = -1; } try { localStorage.setItem("learn.shown", JSON.stringify(now)); } catch {}
    if (Object.keys(gained).length) setTimeout(() => { gained = {}; document.querySelectorAll("#atlas .fresh").forEach(e => e.classList.remove("fresh")); }, 3200);
  }
  function draw() {
    compareNow();
    const shown = [...new Set([...withMaps, ...found, ...open ? [open] : []])], tried = CAT.maps.some(m => sum([m]).tried);
    for (const k in E) { const own = withMaps.includes(k), p = own && sum(mine(k)); E[k].setAttribute("class", [own ? "own " + state(p) : "", found.includes(k) && "found", k === now && "now", k === open && "open", k === hover && "hot", gained[k] && "fresh"].filter(Boolean).join(" ")); E[k].style.fill = own && !found.includes(k) ? color(p) : ""; }
    svg.classList.toggle("seek", !!found.length); const had = document.activeElement?.parentNode === labels && document.activeElement.dataset.k;
    labels.innerHTML = shown.map(k => { const own = withMaps.includes(k), p = own && sum(mine(k)), st = p ? state(p) : "", n = nameIn(k); return `<button data-k="${k}" class="${[st, found.includes(k) && "found", k === open && "open", found.length && !found.includes(k) && "off"].filter(Boolean).join(" ")}${cls(k)}"${gain(k)} aria-expanded="${k === open}"${own ? ` aria-label="${esc(n)}, ${p.done} von ${p.n} gelernt${Unseen.text(isNew(k))}"` : ""}>${Unseen.dot(isNew(k))}${esc(n)}${st === "some" ? `<small>${percent(p)}%</small>` : st === "done" ? "<small>✓</small>" : ""}</button>`; }).join("");
    tags = Object.fromEntries([...labels.children].map(e => [e.dataset.k, e])); if (had) tags[had]?.focus({preventScroll:true});
    // the panel on the map: one suggestion, the world quiz, the watch list while something is on it, and the way to all the others. The kinds of world quizzes are in the menu "Solo" (nav.js) and in the list
    const w = sum([mapOf("world")].filter(Boolean)), kept = Later.list().length; $("#wquiz").innerHTML = `${onwardHTML()}<button class="djoin" data-join>${Duel.PARTY}<span>Party</span></button><a href="learnable-world.html"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.500a9.500 9.500 0 1 0 0 19 9.500 9.500 0 0 0 0-19M2.500 12h19M12 2.500c-6 5.500-6 13.500 0 19M12 2.500c6 5.500 6 13.500 0 19" fill="none" stroke="currentColor" stroke-width="1.800"/></svg><span><b><span>Welt-Quiz</span>${Unseen.flag(Unseen.of(mapOf("world")))}</b><span class="small">${w.tried ? `${w.done} von ${w.n} gelernt` : "Länder, Flaggen, Hauptstädte"}</span></span><i class="bar"><i style="width:${w.done / w.n * 100}%"></i><i class="part" style="width:${w.part / w.n * 100}%"></i></i></a>${kept ? `<button type="button" class="wmore" data-watch>${NAV.pic("later")}<b>Merkliste</b><span class="small">${kept === 1 ? "1 Quiz" : `${kept} Quizze`}</span></button>` : ""}<button type="button" class="wmore" id="wall" data-v="list"><svg class="npic" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 4h6.500v6.500H4zM13.500 4H20v6.500h-6.500zM4 13.500h6.500V20H4zM13.500 13.500H20V20h-6.500z" fill="none" stroke="currentColor" stroke-width="1.800" stroke-linejoin="round"/></svg><b><span>Weitere Quizze</span>${Unseen.flag(Unseen.any())}</b><span class="small">Alle Länder und Themen</span></button>`;
    $("#akey").innerHTML = tried ? `<span class="new">Nicht begonnen</span><span class="some">Begonnen</span><span class="done">Gelernt</span>` : "Klick auf ein farbiges Land und sieh, was du dort lernen kannst.";
    // &shy;: "Nordmazedonien 88%" is wider than half of a phone, so the word may break there
    $("#alist").innerHTML = withMaps.map(k => [k, nameIn(k), sum(mine(k))]).sort((a, b) => a[1].localeCompare(b[1])).map(([k, n, p]) => `<li><button data-k="${k}" class="${state(p)}${cls(k)}"${gain(k)}${state(p) === "some" ? ` style="--c:${color(p)}"` : ""}>${esc(n).replace(/^Nord(?=[a-z])/, "$&&shy;")}${Unseen.flag(isNew(k))}${p.tried ? `<small>${p.done === p.n ? "✓" : percent(p) + "%"}</small>` : ""}</button></li>`).join("");
    frame();
  }
  /* what the search found: [country], and the one that is chosen in the list */
  function mark(list, one) { list = list.filter(k => E[k]); one = E[one] ? one : null; if (list.join() === found.join() && one === now) return; found = list; now = one; if (found.length && open) { open = null; card.hidden = true; } if (now) bring(now); draw(); }

  /* ---- pointer ---- */
  const isoOf = e => { // a tap right beside a small country is meant for it
    const k = e.target.dataset?.k, r = map.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top, max = e.pointerType === "touch" ? 16 : 5; if (withMaps.includes(k)) return k; let best = null, d0 = max;
    for (const q of withMaps) { const b = B[q], d = Math.hypot(Math.max(b[0] * V.s + V.x - x, 0, x - b[2] * V.s - V.x), Math.max(b[1] * V.s + V.y - y, 0, y - b[3] * V.s - V.y)); if (d < d0 && (b[2] - b[0]) * V.s < 40) { d0 = d; best = q; } } return best || k || null;
  };
  const ptr = new Map(); let dragged = false, start = null;
  map.addEventListener("wheel", e => { if (e.target.closest("#acard")) return; e.preventDefault(); const r = map.getBoundingClientRect(); zoom(Math.exp(-e.deltaY * .0016), e.clientX - r.left, e.clientY - r.top); }, {passive:false});
  map.addEventListener("pointerdown", e => { ptr.set(e.pointerId, [e.clientX, e.clientY]); if (ptr.size === 1) { dragged = false; start = [e.clientX, e.clientY]; } });
  addEventListener("pointermove", e => { const p = ptr.get(e.pointerId); if (!p) return;
    if (ptr.size === 1) { if (!dragged && Math.hypot(e.clientX - start[0], e.clientY - start[1]) < 6) return; dragged = true; if (!settled) { V = keep({s:V.s, x:V.x + e.clientX - p[0], y:V.y + e.clientY - p[1]}); frame(); } }
    else { const o = [...ptr].find(([i]) => i !== e.pointerId)[1], r = map.getBoundingClientRect(); dragged = true; zoom(Math.hypot(e.clientX - o[0], e.clientY - o[1]) / Math.max(1, Math.hypot(p[0] - o[0], p[1] - o[1])), (e.clientX + o[0]) / 2 - r.left, (e.clientY + o[1]) / 2 - r.top); } ptr.set(e.pointerId, [e.clientX, e.clientY]); });
  for (const n of ["pointerup", "pointercancel"]) addEventListener(n, e => ptr.delete(e.pointerId));
  const point = k => { if (k === hover) return; const tight = tags[hover]?.tight; E[hover]?.classList.remove("hot"); tags[hover]?.classList.remove("hot"); hover = k; E[k]?.classList.add("hot"); tags[k]?.classList.add("hot"); map.classList.toggle("hand", !!k); if (tags[k]?.tight || tight) place(); };
  map.addEventListener("pointermove", e => { if (e.pointerType !== "touch" && !ptr.size) point(e.target.closest("a,#azoom") ? null : isoOf(e)); }); map.addEventListener("pointerleave", () => point(null));
  map.addEventListener("click", e => { if (dragged && e.detail) { dragged = false; return; } if (e.target.closest("a,#azoom")) return; if (e.pointerType === "touch" && start) { const [clientX, clientY] = start; e = {clientX, clientY, detail:e.detail, pointerType:"touch", target:document.elementFromPoint(clientX, clientY) || e.target}; } // phones move a tap to the next button: take the real place
    const b = e.target.closest("#alabels button"), k = b ? b.dataset.k : isoOf(e); if (!k || k === open) shut(); else show(k, b && !e.detail); });
  $("#alist").onclick = e => { const b = e.target.closest("button"); if (b) show(b.dataset.k, true); };
  $("#ain").onclick = () => zoom(1.7); $("#aout").onclick = () => zoom(1 / 1.7);
  addEventListener("pointerdown", e => { if (open && !box.contains(e.target) && !e.target.closest(".search")) shut(); }); addEventListener("keydown", e => { if (e.key === "Escape" && open && !document.querySelector("dialog[open]")) shut(); });
  new ResizeObserver(() => { if (!map.clientWidth) return; V = settled ? fitted() : keep(V); frame(); }).observe(map);
  return {draw, mark, show, get open() { return open; }, withMaps, back() { let k = null; try { k = sessionStorage.getItem("learn.country"); } catch {} if (E[k] && !narrow()) show(k); }}; // coming back from a map: the same country is open
})();
