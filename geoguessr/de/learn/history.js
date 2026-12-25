/* made by learn/tools/translate.js from learn/history.js and learn/tools/de/, do not edit */
/* Finished rounds: when something was last perfect, when it is time to try again, kind words about it, and pictures to share.
   Used by every map and the overview. Everything stays in this browser:
   learn.sets    what was practiced, one entry per quiz: "<store>|<mode>.<set>" as in the best times
   learn.rounds  the last 40 finished rounds
   learn.likes   {store: {"<mode>.<type>": [first result seen, liked 0 or 1, changed]}}, only what was played since there are likes */
"use strict";
(() => {
  const $e = s => document.querySelector(s), KEEP = 40, SITE = "https://dernamenlosedaniel.github.io/random/geoguessr/de/";
  const load = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } }, save = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} window.Sync?.touch(); };
  const esc = s => String(s).replace(/[&<>"]/g, c => ({"&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;"}[c]));
  /* a perfect round after a break makes the next break longer. Days are calendar days: evening and next morning are one day apart */
  const GAP = [0, 1, 3, 7, 16, 35, 90], STAGE = ["", "Neu", "Wächst", "Sitzt", "Fest", "Langzeit", "Für immer"];
  const dayOf = t => { const d = new Date(t); return Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5; }, plural = (n, w) => `${n} ${w}${n === 1 ? "" : "e"}`;
  const ago = t => { const n = dayOf(Date.now()) - dayOf(t); return n < 1 ? "heute" : n === 1 ? "gestern" : n < 14 ? `vor ${n} Tagen` : n < 60 ? `vor ${Math.round(n / 7)} Wochen` : `vor ${Math.round(n / 30)} Monaten`; };
  const inDays = n => n < 1 ? "heute" : n === 1 ? "morgen" : `in ${n} Tagen`;
  const time = ms => { const s = ms / 1000 | 0; return `${s / 60 | 0}:${String(s % 60).padStart(2, "0")}`; };

  /* r: {store, mode, set, type, row, road, label, n, missed, ms, med: median ms per question, rate: 1 to 5, see round.js}. "due" and "short" ask something else each time, they are only kept in the list of rounds. Gives back {say, kept, gain: points} */
  function add(r) {
    const now = Date.now(), today = dayOf(now), rounds = load("learn.rounds", []); rounds.push([now, r.store, r.mode, r.label, r.n, r.missed, Math.round(r.ms || 0), r.set, Math.round(r.med || 0), r.rate || 0]); save("learn.rounds", rounds.slice(-KEEP));
    if (r.set === "due" || r.set === "short") return {say:r.missed ? "Gut, dass du es geprüft hast. Was falsch war, kommt bald wieder." : "Alles richtig! Durch Wiederholen bleibt es hängen.", kept:0, med:r.med};
    const had = worth(r.store, r.mode)?.now || 0, sets = load("learn.sets", {}), e = sets[r.id] ||= {store:r.store, mode:r.mode, set:r.set, c:0, np:0, lv:0, best:0, keep:0}, before = e.p, was = e.best;
    Object.assign(e, {l:r.label, n:r.n, at:now}); if (r.type && r.type !== "find") e.type = r.type; if (r.row) e.row = 1; if (r.road) e.road = 1; if (r.rush) e.rush = r.rush; else delete e.rush; e.c++; e.best = Math.max(e.best, r.n - r.missed);
    const gone = before ? today - dayOf(before) : 0; let say;
    if (!r.missed) {
      e.np++; e.p = now; e.hard = r.hard; e.show = r.show; e.keep = Math.max(e.keep, gone); if (r.ms && (!e.ms || r.ms < e.ms)) e.ms = Math.round(r.ms);
      if (!e.lv) { e.lv = 1; e.s = today; } else if (today - e.s >= GAP[e.lv]) { e.lv = Math.min(GAP.length - 1, e.lv + 1); e.s = today; }
      e.due = today + GAP[e.lv];
      if (r.set === "all") for (const q in sets) { const o = sets[q]; if (o !== e && o.p && o.store === e.store && o.mode === e.mode && o.type === e.type && !o.row === !e.row) o.due = Math.max(o.due, e.due); } // the whole map includes its parts
      say = !before ? `Deine erste perfekte Runde hier. Schaffst du es ${inDays(GAP[1])} noch mal?` : gone ? `Nach ${gone === 1 ? "einem Tag" : gone + " Tagen"} immer noch perfekt! Nächste Prüfung ${inDays(GAP[e.lv])}.` : `Wieder perfekt. Am besten bleibt es hängen, wenn du ${inDays(GAP[e.lv])} wiederkommst.`;
    } else {
      if (e.p) { e.lv = Math.max(1, e.lv - 1); e.s = today; e.due = today + 1; }
      say = before && gone ? `${r.missed} vergessen nach ${gone === 1 ? "einem Tag" : gone + " Tagen"}. Das ist normal, und beim zweiten Mal geht es schneller.` : r.missed < 4 && r.n > 4 ? `Ganz knapp: Nur ${r.missed} ${r.missed === 1 ? "fehlte" : "fehlten"} zur perfekten Runde.` : was && e.best > was ? `Dein bisher bestes Ergebnis: ${e.best} von ${r.n} beim ersten Versuch.` : `${r.n - r.missed} von ${r.n} beim ersten Versuch. Mit jeder Runde werden es mehr.`;
    }
    save("learn.sets", sets); window.Sync?.touch(true); const w = worth(r.store, r.mode); return {say, kept:r.missed ? 0 : gone, gain:(w?.now || 0) - had, med:r.med};
  }

  /* ---- points: a perfect round with everything (not in order, not only a part) earns them. Without another one they lose value, the harder the sooner. [name, points, what is left of them, days] ---- */
  const LEVELS = [null, ["Einsteiger", 1, .5, 7], ["Fortgeschritten", 3, 1.5, 5], ["Könner", 5, 2.5, 4], ["Profi", 15, 5, 2]], num = n => n.toLocaleString(document.documentElement.lang || "en");
  function worth(store, mode, sets = load("learn.sets", {})) {
    const lv = mapBy(store)?.modes.find(o => String(o.id) === String(mode))?.lv; if (!lv) return null; const [name, max, low, days] = LEVELS[lv], own = Object.entries(sets).filter(([k, e]) => e.store === store && String(e.mode) === String(mode) && e.set === "all" && !e.row && !/\.sv(\.|$)/.test(k));
    const p = Math.max(0, ...own.map(([, e]) => e.p || 0)), left = days - (Date.now() - p) / 864e5; return {lv, name, max, days, p, total:p ? max : 0, now:!p ? 0 : left > 0 ? max : low, left:Math.ceil(left)};
  }
  const RANK = ['<path d="M5 15l7-6 7 6"/>', '<path d="M5 11l7-6 7 6M5 19l7-6 7 6"/>', '<path d="M5 9l7-5.500 7 5.500M5 15l7-5.500 7 5.500M5 21l7-5.500 7 5.500"/>', '<path class="f" d="M3 7l4.500 4L12 4l4.500 7L21 7l-2 12H5z"/>'], rank = lv => `<svg viewBox="0 0 24 24" aria-hidden="true">${RANK[lv - 1]}</svg>`;
  const pts = n => n === 1 ? "1 Punkt" : `${num(n)} Punkte`;
  function badge(store, mode) { // the label of a quiz: how hard, how many points, whether they are earned. The words are in the tooltip
    const w = worth(store, mode); if (!w) return ""; const say = !w.p ? `${w.name}: ${pts(w.max)} für eine perfekte Runde mit allem` : w.left > 0 ? `${w.name}: ${pts(w.max)} verdient. Voller Wert noch für ${plural(w.left, "day")}` : `${w.name}: Jetzt noch ${num(w.now)} von ${num(w.max)} Punkten wert. Eine perfekte Runde holt sie zurück`;
    return `<span class="lvb l${w.lv}${w.p ? " got" : ""}${w.p && w.left <= 0 ? " low" : ""}" role="img" title="${say}" aria-label="${say}">${rank(w.lv)}<b>${w.max}</b></span>`;
  }

  /* ---- likes. Each map can be played in several ways (3 digits, Name it, ...), each has a like of its own. The heart of the map is as strong as the part of them that is liked. What was never played does not count ---- */
  const HEART = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20.500C5.500 15.800 2.800 12.400 2.800 8.900a4.900 4.900 0 0 1 9.200-2.400 4.900 4.900 0 0 1 9.200 2.400c0 3.500-2.700 6.900-9.200 11.600z"/></svg>', likes = () => load("learn.likes", {});
  function like(store, way, on) { const all = likes(), m = all[store] ||= {}, now = Date.now(), e = m[way]; if (e && on === undefined) return; m[way] = [e?.[0] || now, on ? 1 : 0, now]; save("learn.likes", all); }
  const liked = store => { const a = Object.values(likes()[store] || {}), n = a.filter(e => e[1]).length; return {n, of:a.length, share:n ? n / a.length : 0}; };
  function heart(store) { const {n, of, share} = liked(store); if (!n) return ""; const say = n === of ? "Gefällt dir" : `Dir gefallen ${n} von ${of} Spielarten, die du gespielt hast`; return `<span class="heart" role="img" title="${say}" aria-label="${say}" style="--l:${share.toFixed(2)}">${HEART}</span>`; }
  const likeButton = (store, way) => { const on = !!likes()[store]?.[way]?.[1]; return `<button class="like" data-like="${esc(store)}|${esc(way)}" aria-pressed="${on}" aria-label="Gefällt mir" title="${on ? "Gefällt mir nicht mehr" : "Gefällt mir"}">${HEART}</button>`; };
  const wayOf = (mode, type) => `${mode}.${type || "find"}`, rate = (store, mode, type) => { const w = wayOf(mode, type); like(store, w); return likeButton(store, w); }; // for the result: from now on this way counts as played
  document.addEventListener("click", e => { const b = e.target.closest?.("[data-like]"); if (!b) return; const i = b.dataset.like.indexOf("|"), on = b.getAttribute("aria-pressed") !== "true"; like(b.dataset.like.slice(0, i), b.dataset.like.slice(i + 1), on); b.setAttribute("aria-pressed", on); b.title = on ? "Gefällt mir nicht mehr" : "Gefällt mir"; if (on) b.classList.add("pop"); document.dispatchEvent(new Event("liked")); });

  const good = () => { const s = load("learn.sets", {}); return Object.entries(s).filter(([k, e]) => e.p && !(e.row && s[k.replace(/\.order$/, "")]?.p)).map(([, e]) => e); }; // perfect ones. In order says less than mixed, so it is only there on its own
  /* what is worth showing again. The whole map comes before its parts, never two of the same map */
  const due = () => { const t = dayOf(Date.now()), seen = new Set(); return good().filter(e => e.due <= t).sort((a, b) => (b.set === "all") - (a.set === "all") || a.p - b.p).filter(e => { const k = e.store; return !seen.has(k) && seen.add(k); }).sort((a, b) => a.p - b.p); };
  const link = (e, shared) => `?mode=${encodeURIComponent(e.mode)}&set=${encodeURIComponent(e.set)}${e.type ? "&type=" + e.type : ""}${e.row ? "&order" : ""}${e.rush ? "&rush=" + e.rush : ""}${shared && e.show !== undefined ? "&show=" + e.show : ""}&view=${e.road ? "road" : "code"}&quiz`; // the page shows what will be asked, the clock starts with the button
  const mapBy = store => window.LEARN_CATALOG?.maps.find(m => m.store === store), nameOf = m => `${m.country}: ${m.topic}`;

  /* ---- how hard a quiz is, 1 to 10: everything that can be chosen counts. A code map in mixed order is a 3 ----
     o: {type, row, road, n, off (helps on the map that are switched off), on (extra helps), rush (time limit: 1 easy to 3 hard)} */
  const TYPE = {name:-1, shape:1, towns:1, split:1}, hardness = o => { const t = (o.type || "find").replace(/w$/, ""), written = /.w$/.test(o.type || "") && o.type !== "w";
    return Math.max(1, Math.min(10, 3 + (TYPE[t] || 0) + (written ? (t === "name" ? 3 : 2) : 0) - (o.row ? 1 : 0) + (o.road ? 2 : 0) + (o.n > 100 ? 2 : o.n > 30 ? 1 : 0) + (o.off || 0) - (o.on || 0) + (o.rush || 0))); };
  const heat = i => `hsl(${Math.round(145 - i * 15.5)} 68% 45%)`, meter = (n, word) => `<span class="diff" title="Schwierigkeit ${n} von 10">${word ? "<i>Schwierigkeit</i>" : ""}<b>${n}</b><svg viewBox="0 0 58 16" width="58" height="16" aria-hidden="true">${Array.from({length:10}, (_, i) => `<rect x="${i * 6}" y="${11 - i}" width="4" height="${5 + i}" rx="1"${i < n ? ` fill="${heat(i)}"` : ""}/>`).join("")}</svg></span>`;
  const meterText = n => "🟩🟩🟩🟨🟨🟨🟧🟧🟥🟥".match(/./gu).map((c, i) => i < n ? c : "⬛").join(""); // the same in a message

  const shownBy = ks => { const v = new URLSearchParams(location.search).get("show"); return v === null ? {} : Object.fromEntries(ks.map(k => [k, v.split(",").includes(k)])); }; // the helps of a shared quiz

  /* ---- the picture: 1200 x 630, always the same look, made in the browser ---- */
  const W = 1200, H = 630, FONT = '"Segoe UI",system-ui,-apple-system,Roboto,sans-serif', C = {bg:"#141b25", card:"#1e2835", ink:"#f4f6f9", soft:"#a9b4c2", plain:"#3a4656", line:"#0d1219", good:"#46cf82", gold:"#ffd24a", bad:"#ff7377"};
  function solid(css) { const p = document.createElement("i"); p.style.cssText = "display:none"; p.style.color = css; document.body.append(p); const c = getComputedStyle(p).color; p.remove(); return c; } // colors of the page may be written with variables
  function closer(paths, fit) { // a round about a small part: the picture shows that part
    const v = [1e9, 1e9, -1e9, -1e9]; for (const p of paths) { const q = p.match(/-?[\d.]+/g).map(Number); for (let i = 0; i + 1 < q.length; i += 2) { v[0] = Math.min(v[0], q[i]); v[1] = Math.min(v[1], q[i + 1]); v[2] = Math.max(v[2], q[i]); v[3] = Math.max(v[3], q[i + 1]); } }
    const w = v[2] - v[0], h = v[3] - v[1], W = fit[2] - fit[0], H = fit[3] - fit[1]; if (w > W * .6 || h > H * .6) return fit; return [v[0] - w * .2, v[1] - h * .2, v[2] + w * .2, v[3] + h * .2];
  }
  function pen(cv) {
    const g = cv.getContext("2d"); return {g,
      text(t, x, y, size, col, o = {}) { let s = size; do g.font = `${o.w || 400} ${s}px ${FONT}`; while (o.max && g.measureText(t).width > o.max && --s > 12); g.fillStyle = col; g.textAlign = o.align || "left"; g.fillText(t, x, y); return g.measureText(t).width; },
      box(x, y, w, h, r, col) { g.beginPath(); g.roundRect(x, y, w, h, r); g.fillStyle = col; g.fill(); },
      star(x, y, r, col) { g.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, q = i % 2 ? r * .46 : r; g.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } g.closePath(); g.fillStyle = col; g.fill(); },
      /* m: {fit:[x0,y0,x1,y1], near:[paths of the round], land:"path", shapes:[[path, color or "", missed]], lines:true for roads} */
      map(m, x, y, w, h) {
        const [a, b, c, d] = m.near ? closer(m.near, m.fit) : m.fit, s = Math.min(w / (c - a), h / (d - b)); g.save(); g.beginPath(); g.roundRect(x - 12, y - 12, w + 24, h + 24, 14); g.clip(); g.translate(x + (w - (c - a) * s) / 2 - a * s, y + (h - (d - b) * s) / 2 - b * s); g.scale(s, s); g.lineJoin = g.lineCap = "round";
        if (m.land) { const p = new Path2D(m.land); g.fillStyle = C.plain; g.fill(p, "evenodd"); }
        const draw = (p, col, miss) => { if (m.lines) { g.strokeStyle = miss ? C.bad : col || "#5a687b"; g.lineWidth = (col || miss ? 4.5 : 1.6) / s; return g.stroke(p); } g.fillStyle = miss ? C.card : col || C.plain; g.fill(p, "evenodd"); g.strokeStyle = miss ? C.bad : C.line; g.lineWidth = (miss ? 3 : 1) / s; g.stroke(p); };
        const all = m.shapes.map(q => [new Path2D(q[0]), q[1], q[2]]); for (const q of all) if (!q[2]) draw(...q); for (const q of all) if (q[2]) draw(...q); g.restore(); // the missed ones on top, so that their outline is whole
      }};
  }
  const sheet = () => { const cv = document.createElement("canvas"); cv.width = W; cv.height = H; const p = pen(cv); p.box(0, 0, W, H, 0, C.bg); return [cv, p]; };
  const foot = p => p.text("dernamenlosedaniel.github.io/random/geoguessr", W - 48, H - 34, 19, C.soft, {align:"right"});
  const tiles = (p, l, x, y, w) => l.forEach(([v, t], i) => { const q = (w - (l.length - 1) * 14) / l.length, X = x + i * (q + 14); p.box(X, y, q, 104, 16, C.card); p.text(v, X + 20, y + 54, 40, C.ink, {w:700, max:q - 40}); p.text(t, X + 20, y + 84, 19, C.soft, {max:q - 40}); });
  const HUES = {ok:C.good, hint:C.gold, no:C.bad, late:"#ff9238"};
  function wheel(p, x, y, r, log) { // every question is a ray, as on the screen with the result (round.js)
    const g = p.g; g.save(); g.translate(x, y); g.scale(r / 100, r / 100); for (const [a, b, i, o, k] of window.Round.rays(log)) { g.beginPath(); g.arc(0, 0, o, a, b); g.arc(0, 0, i, b, a, true); g.closePath(); g.fillStyle = HUES[k]; g.fill(); } g.restore();
  }
  /* one quiz. o: {title, tags:[], n, missed, ms, note, log, map} */
  function quizCard(o) {
    const [cv, p] = sheet(), x = 560, w = W - x - 48, best = !o.missed; p.box(36, 36, 488, H - 72, 26, C.card); p.map(o.map, 60, 60, 440, H - 120);
    p.text(o.title, x, 92, 44, C.ink, {w:700, max:w}); p.text(o.tags.filter(Boolean).join("  ·  "), x, 130, 23, C.soft, {max:w});
    if (best) { p.star(x + 38, 236, 40, C.gold); p.text("Perfekte Runde", x + 96, 256, 58, C.gold, {w:800, max:w - (o.log?.length ? 280 : 96)}); } else p.text(`${Math.floor((o.n - o.missed) / o.n * 100)}%`, x, 246, 92, C.good, {w:800});
    if (!best) p.text("beim ersten Versuch richtig", x, 288, 24, C.soft); if (o.log?.length) wheel(p, x + w - 82, 224, 80, o.log);
    tiles(p, [[`${o.n - o.missed} von ${o.n}`, "beim ersten Versuch"], ...(o.ms ? [[time(o.ms), "Zeit"]] : []), ...(o.med ? [[window.Round.secs(o.med), "Median pro Frage"]] : []), ...(o.kept ? [[plural(o.kept, "Tag"), "gemerkt"]] : [])], x, 318, w);
    if (o.hard) { const X = x, Y = 486; p.text("Schwierigkeit", X, Y - 24, 19, C.soft); p.text(String(o.hard), X, Y + 22, 44, C.ink, {w:800}); const w0 = o.hard > 9 ? 66 : 42; for (let i = 0; i < 10; i++) p.box(X + w0 + i * 17, Y + 22 - 14 - i * 2.4, 12, 14 + i * 2.4, 3, i < o.hard ? heat(i) : C.plain); }
    p.text(o.note || (best ? "Schaffst du das auch?" : "Schaffst du mehr?"), o.hard ? x + 290 : x, o.hard ? 500 : 486, 27, C.ink, {w:600, max:o.hard ? w - 290 : w}); foot(p); return cv;
  }
  /* everything. o: {stats:[[value, text]], maps:[{fit, shapes, name, star}], week:[numbers]} */
  function profileCard(o) {
    const [cv, p] = sheet(); p.text("Mein Kartenwissen", 48, 94, 50, C.ink, {w:800}); p.text("Lernkarten für GeoGuessr", 48, 130, 23, C.soft); tiles(p, o.stats, 48, 166, W - 96); if (o.face) { p.g.save(); p.g.beginPath(); p.g.roundRect(W - 152, 38, 104, 104, 24); p.g.clip(); p.g.drawImage(o.face, W - 152, 38, 104, 104); p.g.restore(); }
    const l = o.maps.slice(0, 6), c = Math.max(4, l.length), q = (W - 96 - (c - 1) * 14) / c; l.forEach((m, i) => { const x = 48 + i * (q + 14); p.box(x, 296, q, 256, 16, C.card); p.map(m, x + 14, 310, q - 28, 158); if (m.star) p.star(x + q - 24, 322, 13, C.gold); p.text(m.name, x + q / 2, 500, 22, C.ink, {w:700, align:"center", max:q - 20}); p.text(m.sub, x + q / 2, 529, 17, C.soft, {align:"center", max:q - 20}); });
    foot(p); return cv;
  }

  /* ---- the window with the picture ---- */
  function share(cv, text, url) {
    $e("#share")?.remove(); const d = document.createElement("dialog"); d.id = "share"; d.setAttribute("aria-label", "Teilen"); const words = `${text} ${SITE}${url || ""}`;
    d.innerHTML = `<img alt="${esc(text)}"><p class="small soft">Das Bild entsteht in deinem Browser. Nichts wird hochgeladen.</p><div class="row"><button class="btn main" data-s="share" hidden>Teilen</button><button class="btn main" data-s="save">Bild speichern</button><button class="btn" data-s="copy" hidden>Bild kopieren</button><button class="btn" data-s="text">Text und Link kopieren</button><button class="btn" data-s="close">Schließen</button></div>`;
    document.body.append(d); const q = s => d.querySelector(`[data-s=${s}]`), say = (e, t) => { const w = e.textContent; e.textContent = t; setTimeout(() => e.textContent = w, 1600); };
    const back = document.activeElement; d.onclose = () => { d.remove(); back?.focus?.({preventScroll:true}); }; d.onclick = e => { if (e.target === d) d.close(); }; d.onkeydown = e => e.stopPropagation(); q("close").onclick = () => d.close();
    q("text").onclick = e => navigator.clipboard?.writeText(words).then(() => say(e.target, "Kopiert"), () => say(e.target, "Hier nicht möglich"));
    d.showModal(); return new Promise(done => cv.toBlob(b => {
      const src = URL.createObjectURL(b), file = new File([b], "learnable-maps.png", {type:"image/png"}); d.querySelector("img").src = src; d.addEventListener("close", () => URL.revokeObjectURL(src));
      q("save").onclick = () => { const a = document.createElement("a"); a.href = src; a.download = file.name; a.click(); };
      if (navigator.canShare?.({files:[file]}) && matchMedia("(pointer:coarse)").matches) { q("share").hidden = false; q("save").classList.remove("main"); q("share").onclick = () => navigator.share({files:[file], text:words}).catch(() => {}); } // phones: straight into the messenger
      if (window.ClipboardItem && navigator.clipboard?.write) { q("copy").hidden = false; q("copy").onclick = e => navigator.clipboard.write([new ClipboardItem({"image/png":b})]).then(() => say(e.target, "Kopiert"), () => say(e.target, "Hier nicht möglich")); }
      done(d);
    }));
  }
  const ICON = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3v12M7.500 7.500 12 3l4.500 4.500M5 13v6.500h14V13" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  const button = (id, text = "Teilen") => `<button class="btn share" id="${id}">${ICON}${text}</button>`;
  /* the options as they were saved. Cities and names of states are on since version 2 */
  window.savedOptions = o => { o = {...o}; if (!(o.v >= 2)) { delete o.cities; delete o.states; } o.v = 2; return o; };
  /* What was right at the first try when it was last asked: {mixed, order, "mixed.road", "order.road"}, the road map has its own score.
     Before, both maps shared one: only a perfect round on the road map that is in the history is taken over. keysOf(entry) = what was asked */
  window.scoresOf = (saved, lv, id, keysOf) => { const s = saved || {mixed:Object.fromEntries(Object.keys(lv).filter(k => lv[k] > 0).map(k => [k, 1])), order:{}};
    if (!s["mixed.road"]) { s["mixed.road"] = {}; s["order.road"] = {}; for (const e of Object.values(load("learn.sets", {}))) if (e.store === id && e.road && e.p) for (const k of keysOf(e)) s[(e.row ? "order" : "mixed") + ".road"][k] = 1; } return s; };
  window.scoreAt = (row, road) => (row ? "order" : "mixed") + (road ? ".road" : "");
  window.HIST = {likes, heart, likeButton, rate, LEVELS, worth, badge, rank, pts, num, shownBy, hardness, meter, meterText, add, due, link, mapBy, nameOf, good, ago, inDays, dayOf, plural, time, load, sets:() => load("learn.sets", {}), rounds:() => load("learn.rounds", []), GAP, STAGE, quizCard, profileCard, share, button, solid, ICON, clear() { try { localStorage.removeItem("learn.sets"); localStorage.removeItem("learn.rounds"); localStorage.removeItem("learn.likes"); } catch {} }};
})();
