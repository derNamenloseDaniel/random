/* made by learn/tools/translate.js from learn/look.js and learn/tools/de/, do not edit */
/* Pictures from close up, for every map that asks with pictures.
   A mouse over a small picture shows it large beside it, a click or a tap opens the viewer: zoom, real photos, and the others of its group to compare.
   Rings mark the parts that decide. They come from the page: marks:{<item> or <item>/2 for its second picture:[[x, y, width, height, "what it is"], …]} in percent of the drawing, and from the
   photos: m:[…] in learn/data/<key>-photos.js. An open question is shown without rings and names. */
const Look = (() => {
  const marksOf = (k, n = 0) => cur === mode && L.marks?.[n ? `${k}/${n + 1}` : k] || [];
  /* a ring around each part, its number beside the picture and a line between them, so nothing is covered */
  function rings(m) {
    if (!m.length) return ""; const at = [[], []], put = m.map(([x, y, w, h], n) => { const c = x + w / 2, s = c < 44 ? 0 : c > 56 ? 1 : at[0].length > at[1].length ? 1 : 0, o = {n, s, y:y + h / 2, cy:y + h / 2, x:s ? x + w : x}; at[s].push(o); return o; });
    for (const l of at) { l.sort((a, b) => a.y - b.y); for (let i = 1; i < l.length; i++) l[i].y = Math.max(l[i].y, l[i - 1].y + 19); const over = l.length ? l[l.length - 1].y - 94 : 0; if (over > 0) l.forEach(o => { o.y -= over; }); }
    return `<svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">${put.map(o => `<path class="k${o.n + 1}" d="M${o.s ? 100 : 0} ${o.y}L${o.x} ${o.cy}"/>`).join("")}</svg>${m.map(([x, y, w, h], n) => `<i class="k${n + 1}" style="left:${x}%;top:${y}%;width:${w}%;height:${h}%"></i>`).join("")}${put.map(o => `<b class="k${o.n + 1}${o.s ? " r" : ""}" style="top:${o.y}%">${o.n + 1}</b>`).join("")}`;
  }
  const framed = (u, alt, m = []) => `<span class="lk${m.length ? " has" : ""}"><img src="${esc(u)}" alt="${esc(alt)}">${rings(m)}</span>`;
  const legend = m => m.length ? `<ol class="lklist">${m.map(x => `<li>${refs.text(x[4])}</li>`).join("")}</ol>` : "";
  const nth = (k, u) => Math.max(0, picsOf(k).findIndex(p => src(p) === u)), drawing = (k, u = pic(k), alt = "") => framed(u, alt, marksOf(k, nth(k, u)));

  /* ---- what is under the pointer ---- */
  const PICS = ".gal img,.trow img,.clue img,#info .pic img,#num img,.shots img,.lkcmp img";
  const small = (k, u = pic(k)) => u.includes("/thumb/") && u === pic(k) && photosOf(k).length > 0; // only a small copy of the first photo
  function about(e) { // {src, k, m, plain, photo}
    if (e.dataset.seen) return {src:e.dataset.seen, k:null, plain:true, m:[], cap:e.textContent}; // the picture of the question before, without the others of its group: they are still asked
    const u = e.getAttribute("src"), row = e.closest("[data-row]")?.dataset.row, k = row?.startsWith("i:") ? row.slice(2) : e.closest("[data-clue]")?.dataset.clue || (c => c && (!e.closest(".gal") || openPic(c) === u) ? c : null)(e.closest("[data-cmp]")?.dataset.cmp) /* a gallery can belong to another layer */ || (e.closest("#info") ? shown || pinned : null);
    const plain = !!e.closest("#num"), q = plain ? null : k && I[k] ? k : null, p = q && (named(q) || photosOf(q).find(p => "../learn/" + p.f === u) || small(q, u) && photosOf(q)[0]);
    return {src:p ? "../learn/" + p.f : u, k:q, plain, p, m:p ? p.q ? marksOf(q) : p.m || [] : q && picsOf(q).some(p => src(p) === u) ? marksOf(q, nth(q, u)) : [], cap:e.closest(".shots figure,.gal figure")?.querySelector("figcaption strong,figcaption")?.textContent || ""};
  }

  /* the box of a picture gets exactly its shape (--r in look.css), so the rings lie where they belong on wide ones too */
  const shaped = (img, then) => { const f = () => { img.style.setProperty("--r", img.naturalWidth / img.naturalHeight || 1); then?.(); }; img.complete && img.naturalWidth ? f() : img.onload = f; };

  /* ---- mouse: large beside the small one ---- */
  let tip = null, timer = 0;
  function hide() { clearTimeout(timer); tip?.remove(); tip = null; }
  function hover(e) {
    const a = about(e), r = e.getBoundingClientRect(); hide(); tip = document.createElement("div"); tip.id = "lktip"; tip.setAttribute("aria-hidden", true);
    tip.innerHTML = `${framed(a.src, "", a.m)}${a.k ? `<strong>${esc(I[a.k].n)}</strong>` : a.cap ? `<strong>${esc(a.cap)}</strong>` : ""}${legend(a.m)}`; document.body.append(tip);
    const img = tip.querySelector("img"), put = () => { if (!tip) return; const W = innerWidth, H = innerHeight, w = tip.offsetWidth, h = tip.offsetHeight, x = r.left - w - 14 > 6 ? r.left - w - 14 : Math.min(W - w - 6, r.right + 14), y = Math.max(6, Math.min(H - h - 6, r.top + r.height / 2 - h / 2)); tip.style.transform = `translate(${Math.round(x)}px,${Math.round(y)}px)`; tip.classList.add("on"); };
    shaped(img, put);
  }
  document.addEventListener("pointerover", e => {
    const t = e.target; if (e.pointerType !== "mouse" || !t.matches?.(PICS)) return; clearTimeout(timer); const r = t.getBoundingClientRect(); if (r.height > 260 || document.querySelector("#look")) return;
    timer = setTimeout(() => t.isConnected && hover(t), 120);
  });
  document.addEventListener("pointerover", e => { const t = e.pointerType === "mouse" && e.target.closest?.("[data-seen]"); if (t && !tip) hover(t); });
  document.addEventListener("pointerout", e => { const t = e.target.closest?.("[data-seen]"); if (e.target.matches?.(PICS) || t && !t.contains(e.relatedTarget)) hide(); });
  document.addEventListener("keydown", e => { if (e.key === "Enter" && e.target.matches?.("[data-seen]")) { e.preventDefault(); e.stopPropagation(); open(about(e.target)); } }, true); // no real button: as text it can break between two lines
  document.addEventListener("click", e => { const t = e.target.closest?.("[data-seen]"); if (t) { e.stopPropagation(); open(about(t)); } }, true);
  for (const n of ["pointerdown", "keydown", "wheel"]) addEventListener(n, hide, {capture:true, passive:true});

  /* ---- click or tap: the viewer ---- */
  const groupOf = k => { const l = lesson?.now?.items; return (l?.includes(k) ? l : I[k].on ? [] : ofGroup(I[k].g).map(f => String(f).includes("/") ? keyOf(f) : f)).filter(q => I[q]?.img).slice(0, 12); };
  function open(a) {
    hide(); document.querySelector("#look")?.close(); const d = document.createElement("dialog"), from = document.activeElement; d.id = "look"; d.setAttribute("aria-label", "Bild von nahem");
    document.body.append(d); let k = a.k, at = 0, pics = [];
    const list = () => { pics = k && named(k) ? [{src:openPic(k), m:marksOf(k), p:named(k)}] : k ? [...(small(k) ? [] : picsOf(k)).map((u, n) => ({src:src(u), m:marksOf(k, n)})), ...photosOf(k).map(p => ({src:"../learn/" + p.f, m:p.m || [], p}))] : [{src:a.src, m:a.m, cap:a.cap}]; };
    function draw(first) {
      const x = pics[at], v = k && I[k], g = k ? groupOf(k) : [], alone = !(x.m?.length || x.p || pics.length > 1 || g.length > 1 || v && hintOf(k) && !(L.clues && !v.on)); // alone: nothing to say beside the picture, it gets the whole width
      d.innerHTML = `<header><h2>${v ? nameHTML(k) : esc(x.cap || "Bild von nahem")}</h2><button class="x" data-look="x" aria-label="Schließen" title="Schließen (Esc)">×</button></header>
        <div class="lkmain${alone ? " alone" : ""}"><div class="lkstage" tabindex="0" aria-label="Bild. Ein Klick zoomt hinein, ein Rechtsklick heraus">${framed(x.src, v ? v.n : x.cap || Cap(THING()), x.m)}<div class="lkzoom"><button data-look="in" aria-label="Vergrößern" title="Vergrößern">+</button><button data-look="out" aria-label="Verkleinern" title="Verkleinern">−</button></div></div>
        <div class="lkside">${legend(x.m)}${v && hintOf(k) && !(L.clues && !v.on) ? `<p class="hook">${refs.text(hintOf(k), full(k))}</p>` : ""}${x.p?.d ? `<p>${refs.text(x.p.d)}</p>` : ""}${x.p ? `<p class="small soft">Foto: <a href="${esc(x.p.url)}" target="_blank" rel="noopener">${esc(x.p.by)}</a>, <a href="${esc(x.p.lu)}" target="_blank" rel="noopener">${esc(x.p.lic)}</a>${changed(x.p, true)}</p>` : ""}
        ${pics.length > 1 ? `<h3>${pics.every(p => p.p) ? "Echte Fotos" : pics.some(p => p.p) ? "Zeichnung und echte Fotos" : "Weitere Bilder"}</h3><div class="lkpics">${pics.map((p, n) => `<button data-pic="${n}" aria-pressed="${n === at}" aria-label="Bild ${n + 1} von ${pics.length}"><img src="${esc(p.src)}" alt=""></button>`).join("")}</div>` : ""}
        ${g.length > 1 ? `<h3>Vergleichen</h3><div class="lkcmp">${g.map(q => `<button data-cmp="${esc(q)}" aria-pressed="${q === k}"><img src="${esc(openPic(q))}" alt=""><span>${esc(I[q].n)}</span></button>`).join("")}</div>` : ""}</div></div>`;
      shaped(d.querySelector(".lkstage img")); zoomable(d.querySelector(".lkstage")); if (first) d.querySelector(".x").focus();
      for (const li of d.querySelectorAll(".lklist li")) { const n = [...li.parentNode.children].indexOf(li), r = d.querySelectorAll(".lkstage i")[n]; li.onpointerenter = () => r.classList.add("on"); li.onpointerleave = () => r.classList.remove("on"); }
    }
    d.onclick = e => {
      if (clickedBeside(d, e)) return d.close(); const b = e.target.closest("button"); if (!b) return; const n = b.dataset;
      if (n.look === "x") d.close(); else if (n.look) d.querySelector(".lkstage").zoom(n.look === "in" ? 1.6 : 1 / 1.6); else if (n.pic) { at = +n.pic; draw(); d.querySelector(`[data-pic="${at}"]`)?.focus({preventScroll:true}); } else if (n.cmp) { const real = !!pics[at].p; k = n.cmp; list(); at = real ? Math.max(0, pics.findIndex(p => p.p)) : 0; draw(); d.querySelector(`[data-cmp="${CSS.escape(k)}"]`)?.focus({preventScroll:true}); }
    };
    d.onkeydown = e => { e.stopPropagation(); if (e.key === "ArrowRight" || e.key === "ArrowLeft") { if (pics.length < 2) return; at = (at + (e.key === "ArrowRight" ? 1 : pics.length - 1)) % pics.length; draw(); d.querySelector(`[data-pic="${at}"]`)?.focus({preventScroll:true}); } };
    d.onclose = () => { d.remove(); from?.focus?.({preventScroll:true}); };
    list(); at = Math.max(0, pics.findIndex(p => p.src === a.src)); draw(true); d.showModal();
  }

  /* ---- zoom of the viewer: click = in, right click = out, wheel, buttons, two fingers. A tap goes in and out again ---- */
  function zoomable(box) {
    const pic = box.querySelector(".lk"), P = new Map(); let s = 1, x = 0, y = 0, far = null, tap = null, by = "";
    const set = () => { const w = pic.offsetWidth, h = pic.offsetHeight, X = Math.max(0, (w * s - box.clientWidth) / 2), Y = Math.max(0, (h * s - box.clientHeight) / 2); x = Math.max(-X, Math.min(X, x)); y = Math.max(-Y, Math.min(Y, y)); pic.style.transform = `translate(${x}px,${y}px) scale(${s})`; pic.style.setProperty("--k", 1 / s); box.classList.toggle("in", s > 1); };
    const zoom = box.zoom = (f, cx, cy) => { const r = box.getBoundingClientRect(), px = (cx ?? r.left + r.width / 2) - r.left - r.width / 2, py = (cy ?? r.top + r.height / 2) - r.top - r.height / 2, n = Math.max(1, Math.min(6, s * f)); x = px - (px - x) * n / s; y = py - (py - y) * n / s; s = n; set(); };
    box.addEventListener("wheel", e => { e.preventDefault(); zoom(e.deltaY < 0 ? 1.25 : .8, e.clientX, e.clientY); }, {passive:false});
    box.onpointerdown = e => { if (e.target.closest("button")) return; e.preventDefault(); by = e.pointerType; box.setPointerCapture(e.pointerId); P.set(e.pointerId, [e.clientX, e.clientY]); far = null; tap = P.size === 1 && !e.button ? [e.clientX, e.clientY] : null; }; box.oncontextmenu = e => { e.preventDefault(); if (by !== "touch" || !P.size /* not a finger that rests. On a Mac the menu comes before the button is let go */) zoom(1 / 1.8, e.clientX, e.clientY); };
    box.onpointermove = e => { const o = P.get(e.pointerId); if (!o) return; if (tap && Math.hypot(e.clientX - tap[0], e.clientY - tap[1]) > 6) tap = null; P.set(e.pointerId, [e.clientX, e.clientY]); const l = [...P.values()]; if (l.length === 1) { x += e.clientX - o[0]; y += e.clientY - o[1]; return set(); } const g = Math.hypot(l[0][0] - l[1][0], l[0][1] - l[1][1]); if (far) zoom(g / far, (l[0][0] + l[1][0]) / 2, (l[0][1] + l[1][1]) / 2); far = g; };
    box.onpointerup = box.onpointercancel = e => { const t = tap; P.delete(e.pointerId); far = tap = null; if (t && e.type === "pointerup") zoom(e.pointerType !== "touch" ? 1.8 : s > 1 ? 1 / s : 2.5, ...t); };
  }

  /* a picture in a row, in the panel, in a question or in an introduction opens the viewer. In a list of clues a click opens the clue itself */
  document.addEventListener("click", e => { const t = e.target.closest?.(".lk")?.querySelector("img") || e.target; if (!t.matches?.(".gal img,.trow img,#info .pic img,#num img,.shots img") || t.closest("a,#look")) return; e.stopPropagation(); e.preventDefault(); open(about(t)); }, true);
  return {framed, drawing, legend, marksOf, open, hide};
})();
