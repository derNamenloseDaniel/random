/* made by learn/tools/translate.js from learn/overview.js and learn/tools/de/, do not edit */
/* Builds the overview from catalog.js, the small learn/index/*.js files and the progress saved by the maps. */
"use strict";
const CAT = window.LEARN_CATALOG, $ = s => document.querySelector(s), DAY = 864e5, GAP = [0, 1, 3, 7, 16, 35];
const esc = s => String(s).replace(/[&<>"]/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const fold = s => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/đ/gi, "d").toLowerCase();
const load = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } };
const day = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const index = m => (window.LEARN_INDEX || {})[m.key];
/* keys of the saved progress: phone maps of map-quiz.js save "351", quiz.js saves "<layer>/<key>" */
const keysOf = (m, mode, g) => m.quiz ? (index(m)?.items[mode] || []).filter(x => !g || x[3] === g).map(x => mode + "/" + x[0]) : [...new Set((index(m)?.codes || []).map(c => c[0].slice(0, mode)))];

function progress(m, mode) {
  const lv = load(m.store + ".levels", {}), seen = load(m.store + ".seen", {}), ks = keysOf(m, mode), now = Date.now();
  return {n:ks.length, done:ks.filter(k => lv[k] >= 3).length, part:ks.filter(k => lv[k] > 0 && lv[k] < 3).length, tried:ks.filter(k => k in lv).length,
    due:ks.filter(k => lv[k] > 0 && seen[k] && now - seen[k] >= GAP[Math.min(5, lv[k])] * DAY).length};
}
const href = (m, mode, extra) => `${m.page}?mode=${mode}${extra || ""}`;
const mapOf = k => CAT.maps.find(m => m.key === k);

/* ---- what to do next ---- */
const {mapBy, nameOf} = HIST;
/* "Continue": the part that is worth doing now. Due ones first, then parts that were started, then new ones, then everything together.
   A part is done when all of it was right the last time it was asked, the same as the ticks in "Choose a quiz" */
function nextOf(m, o) {
  const p = progress(m, o.id), info = (window.LEARN_PARTS || {})[m.key] || {parts:{}}, all = keysOf(m, o.id), lv = load(m.store + ".levels", {}), right = load(m.store + ".right", null)?.mixed || Object.fromEntries(Object.keys(lv).filter(k => lv[k] > 0).map(k => [k, 1]));
  const to = (set, extra = "") => `${m.page}?mode=${o.id}&set=${set}${m.quiz ? "&type=find" : ""}&view=code${extra}&quiz`, ok = ks => ks.filter(k => right[k]).length;
  if (p.due) return {p, word:"Wiederholen", url:to("due"), text:`${p.due} zu wiederholen`};
  if (!p.tried) return {p, word:"Entdecken", url:`${m.page}?mode=${o.id}&view=code`, text:""}; // never tried: only the map, nothing starts. "Teach me" and "Quiz me" are there
  const parts = all.length > 15 ? (info.parts[o.id] || []).map(([id, name]) => { const ks = m.quiz ? keysOf(m, o.id, id) : all.filter(k => k.startsWith(id)); return {id, name, n:ks.length, ok:ok(ks)}; }).filter(x => x.n > 1) : [], open = parts.filter(x => x.ok < x.n);
  const x = parts.length > 1 && open.length && (open.filter(x => x.ok).sort((a, b) => b.ok / b.n - a.ok / a.n)[0] || open[0]); if (x) return {p, word:"Weiter", part:x.name, url:to(x.id), text:`Als Nächstes: ${x.name}${x.ok ? `, ${x.ok} von ${x.n} richtig` : ""}`};
  const done = ok(all), perfect = known().some(e => e.p && !e.row && e.store === m.store && String(e.mode) === String(o.id) && e.set === "all"); if (perfect && done === all.length) return {p, word:"Noch mal", url:to("all"), text:"", over:true};
  return {p, word:"Weiter", part:`alle ${all.length}`, url:to("all"), text:`Als Nächstes: alle ${all.length} zusammen${done && done < all.length ? `, bisher ${done} richtig` : ""}`};
}
const setName = (m, mode, set) => m.quiz && (window.LEARN_PARTS || {})[m.key]?.parts[mode]?.find(p => p[0] === set)?.[1]; // in the language of the page, not of the round
const partOf = e => { const m = mapBy(e.store), o = m.modes.find(o => String(o.id) === String(e.mode)); return [m.modes.length > 1 && o?.label, e.set === "all" ? "" : setName(m, e.mode, e.set) || e.l, e.type?.startsWith("name") && "benennen", e.type?.startsWith("flag") && "flags", e.type?.startsWith("shape") && "outlines", e.type?.startsWith("abbr") && "letters", /w$/.test(e.type || "") && "geschrieben", e.type === "towns" && "Orte", e.row && "der Reihe nach", e.road && "Straßenkarte"].filter(Boolean).join(", "); };
const known = () => Object.values(HIST.sets()).filter(e => mapBy(e.store)), hrefOf = e => mapBy(e.store).page + HIST.link(e);
let openH = load("learn.history", false);
function today() {
  const log = load("learn.log", {}), last = load("learn.last", null), t = new Date(), days = [...Array(7)].map((_, i) => { const d = new Date(t); d.setDate(d.getDate() - 6 + i); return [d, log[day(d)] || 0]; });
  const all = CAT.maps.flatMap(m => m.modes.map(o => ({m, o, p:progress(m, o.id)}))), due = all.filter(x => x.p.due), n = due.reduce((s, x) => s + x.p.due, 0), tried = all.some(x => x.p.tried), proofs = HIST.due().filter(e => mapBy(e.store));
  const cur = last && all.find(x => x.m.key === last.map && x.o.id === last.mode), open = x => !nextOf(x.m, x.o).over, next = cur && open(cur) ? cur : all.find(x => x.m.key === last?.map && open(x)) || all.find(x => x.p.tried && open(x)) || all.find(open);
  const go = (x, cls) => { const q = nextOf(x.m, x.o); return `<a class="btn ${cls}" href="${q.url}">${q.word} ${esc(x.m.country)}, ${esc(q.part && q.part.length < 26 ? q.part : x.o.label)}</a>`; };
  const before = Object.keys(log).filter(d => log[d] && d < day(t)).sort().at(-1), away = before && !log[day(t)] ? HIST.dayOf(Date.now()) - HIST.dayOf(new Date(before + "T12:00").getTime()) : 0, hello = away > 6 ? "Willkommen zurück! " : ""; // a break is nothing to be sorry about
  let say, act;
  if (!tried) { say = `<h2>Neu hier?</h2><p class="soft">Lern die Hinweise, die dir in GeoGuessr verraten, wo du bist. Eine Runde dauert ein paar Minuten.</p>`; act = CAT.start.map(mapOf).map((m, i) => `<a class="btn ${i ? "" : "main"}" href="${nextOf(m, m.modes[0]).url}">${esc(nameOf(m))}</a>`).join(""); }
  else if (proofs.length) { // a perfect score that is old enough to be shown again
    const e = proofs[0], p = partOf(e); say = `<h2>${hello}Kannst du es noch?</h2><p class="soft"><b>${esc(nameOf(mapBy(e.store)))}${p ? `, ${esc(p)}` : ""}</b>: ${HIST.ago(e.p)} perfekt. Eine Runde zeigt es.</p>`;
    act = `<a class="btn main" href="${hrefOf(e)}">Beweis es</a>` + (proofs[1] ? `<a class="btn" href="${hrefOf(proofs[1])}">Oder ${esc(nameOf(mapBy(proofs[1].store)))}</a>` : due[0] ? `<a class="btn" href="${href(due[0].m, due[0].o.id, "&set=due&view=code&quiz")}">${esc(due[0].m.country)}, ${due[0].o.label} wiederholen (${due[0].p.due})</a>` : next ? go(next, "") : "");
  }
  else {
    const soon = HIST.good().filter(e => mapBy(e.store)).sort((a, b) => a.due - b.due)[0], k = soon && soon.due - HIST.dayOf(Date.now());
    say = n ? `<h2>${hello}${n} zu wiederholen</h2><p class="soft">Was du kurz vor dem Vergessen wiederholst, bleibt hängen.</p>` : `<h2>${hello}${next ? "Heute nichts zu wiederholen" : "Alles gelernt"}</h2><p class="soft">${soon ? `Alles frisch. Nächste Prüfung: ${esc(nameOf(mapBy(soon.store)))}, ${HIST.inDays(k)}.` : next ? "Ein guter Moment, um etwas Neues zu lernen." : "Hier steht, wenn etwas zu wiederholen ist."}</p>`;
    act = due.slice(0, 2).map((x, i) => `<a class="btn ${i ? "" : "main"}" href="${href(x.m, x.o.id, "&set=due&view=code&quiz")}">${esc(x.m.country)}, ${x.o.label} wiederholen (${x.p.due})</a>`).join("") + (next && due.length < 2 ? go(next, n ? "" : "main") : "");
  }
  const max = Math.max(10, ...days.map(d => d[1])), sum = days.at(-1)[1];
  $("#today").innerHTML = `<div class="say">${say}</div>${tried ? `<div role="img" aria-label="Antworten in den letzten 7 Tagen: ${days.map(d => d[1]).join(", ")}" title="${sum} ${sum === 1 ? "Antwort" : "Antworten"} heute"><div class="week">${days.map(([d, v]) => `<i class="${v ? "" : "no"}" style="height:${v ? Math.max(12, v / max * 100) : 9}%" title="${d.toLocaleDateString("de", {weekday:"long"})}: ${v}"></i>`).join("")}</div></div>` : ""}<div class="do">${act}${tried ? `<button class="btn" id="hopen" aria-expanded="${openH}" aria-controls="history">Verlauf</button>` : ""}</div>`;
  if ($("#hopen")) $("#hopen").onclick = () => { openH = !openH; try { localStorage.setItem("learn.history", openH); } catch {} $("#hopen").setAttribute("aria-expanded", openH); history(); };
  history();
}

/* ---- what was done so far. No streaks: a day off takes nothing away ---- */
let allRows = false;
const stats = () => {
  const log = load("learn.log", {}), sets = known(), learned = CAT.maps.reduce((s, m) => s + m.modes.reduce((s, o) => s + progress(m, o.id).done, 0), 0), days = Object.values(log).filter(Boolean).length, perfect = sets.reduce((s, e) => s + e.np, 0), keep = Math.max(0, ...sets.map(e => e.keep));
  return [[learned, "learned"], [perfect, perfect === 1 ? "perfekte Runde" : "perfekte Runden"], [days, days === 1 ? "Tag geübt" : "Tage geübt"], ...(keep ? [[HIST.plural(keep, "Tag"), "längstes Gedächtnis"]] : [])];
};
function history() {
  const box = $("#history"); box.hidden = !openH || !$("#hopen"); if (box.hidden) return;
  const t = HIST.dayOf(Date.now()), rows = HIST.good().filter(e => mapBy(e.store)).sort((a, b) => a.due - b.due || b.p - a.p), few = allRows ? rows : rows.slice(0, 5), last = HIST.rounds().filter(r => mapBy(r[1])).reverse().slice(0, 6);
  box.innerHTML = `<div class="nums">${stats().map(([v, w]) => `<div><b>${v}</b>${w}</div>`).join("")}${HIST.button("hprofile", "Mein Profil teilen")}</div>
    <div class="two"><div><h3>Perfekte Runden</h3>${rows.length ? `<ul>${few.map((e, i) => { const p = partOf(e), d = e.due - t; return `<li><span class="mem" role="img" aria-label="Gedächtnis: ${HIST.STAGE[e.lv]}, ${e.lv} von 6" title="${HIST.STAGE[e.lv]}: wächst mit jeder perfekten Runde nach einer Pause">${[1, 2, 3, 4, 5, 6].map(n => `<i class="${n <= e.lv ? "on" : ""}"></i>`).join("")}</span><span class="what"><b>${esc(nameOf(mapBy(e.store)))}</b>${p ? ` ${esc(p)}` : ""}<br><span class="small soft">Perfekt ${HIST.ago(e.p)}${d > 0 ? `, nächste Prüfung ${HIST.inDays(d)}` : ""}</span></span><button class="ic" data-share="${i}" aria-label="${esc(nameOf(mapBy(e.store)))} teilen" title="Teilen">${HIST.ICON}</button><a class="btn${d > 0 ? "" : " main"}" href="${hrefOf(e)}">${d > 0 ? "Noch mal" : "Beweis es"}</a></li>`; }).join("")}</ul>${rows.length > few.length ? `<button class="link" id="hall">Alle ${rows.length} zeigen</button>` : ""}` : `<p class="soft">Schaff ein Quiz ohne Fehler, dann steht es hier. Nach einer Weile wirst du gefragt, ob du es noch kannst.</p>`}</div>
    ${last.length ? `<div><h3>Letzte Runden</h3><table>${last.map(([at, s, m, l, n, miss, ms]) => `<tr><td>${esc(nameOf(mapBy(s)))} <span class="soft">${esc(l)}</span></td><td>${miss ? `${n - miss} von ${n}` : `<i class="pstar">★</i> ${n} von ${n}`}</td><td class="soft">${ms ? HIST.time(ms) : ""}</td><td class="soft">${HIST.ago(at)}</td></tr>`).join("")}</table></div>` : ""}</div>`;
  if ($("#hall")) $("#hall").onclick = () => { allRows = true; history(); };
  $("#hprofile").onclick = shareProfile; box.querySelectorAll("[data-share]").forEach(b => b.onclick = () => shareScore(few[+b.dataset.share]));
}
const thumb = (m, full) => { const ix = index(m), lv = load(m.store + ".levels", {}); return {fit:[0, 0, ix.w, ix.h], shapes:Object.entries(ix.thumb).map(([g, d]) => { const c = m.colours[g] || [214, 60], v = full ? 1 : shareOf(m, lv, g); return [d, v ? `hsl(${c[0]} ${Math.round(c[1] * (.3 + .7 * v))}% ${Math.round(34 + 26 * v)}%)` : "", false]; })}; };
function shareScore(e) {
  const m = mapBy(e.store), p = partOf(e); HIST.share(HIST.quizCard({title:nameOf(m), tags:[p || `Alle ${e.n}`], n:e.n, missed:0, ms:e.ms, kept:e.keep, map:thumb(m, true)}), `${nameOf(m)}${p ? `, ${p}` : ""}: perfekte Runde, alle ${e.n} richtig${e.ms ? ` in ${HIST.time(e.ms)}` : ""}. Schaffst du das auch?`, hrefOf(e));
}
function shareProfile() {
  const sets = known(), list = CAT.maps.filter(index).map(m => { const p = m.modes.map(o => progress(m, o.id)), n = p.reduce((s, x) => s + x.n, 0), d = p.reduce((s, x) => s + x.done, 0), q = p.reduce((s, x) => s + x.part, 0); return {m, d, n, v:(d + q / 3) / n, star:sets.some(e => e.p && e.store === m.store && e.set === "all")}; }).sort((a, b) => b.v - a.v || b.d - a.d).filter(x => x.v), s = stats();
  HIST.share(HIST.profileCard({stats:s.map(([v, w]) => [String(v), w]), maps:list.map(x => ({...thumb(x.m), name:x.m.country, sub:`${nameOf(x.m).slice(x.m.country.length + 1)}, ${x.d} von ${x.n}`, star:x.star}))}), `Mein Kartenwissen für GeoGuessr: ${s.map(([v, w]) => `${v} ${w}`).join(", ")}.`, "learnable-overview.html");
}

/* ---- categories and cards ---- */
function shareOf(m, lv, g) { // 0 to 1: how much of region g is learned
  if (m.quiz) return Math.max(...m.modes.map(o => { const ks = keysOf(m, o.id, g); return ks.length ? ks.reduce((s, k) => s + Math.min(3, lv[k] || 0) / 3, 0) / ks.length : 0; }));
  const ks = new Set([g, ...keysOf(m, 3).filter(k => k.startsWith(g))]); let s = 0; ks.forEach(k => s += Math.min(3, lv[k] || 0) / 3); return Math.max(Math.min(3, lv[g] || 0) / 3 * .6, s / ks.size);
}
function picture(m) { // regions light up in color as their codes are learned
  const ix = index(m); if (!ix) return ""; const lv = load(m.store + ".levels", {});
  return `<svg viewBox="0 0 ${ix.w} ${ix.h}" aria-hidden="true">${Object.entries(ix.thumb).map(([g, d]) => { const v = shareOf(m, lv, g), c = m.colours[g] || [214, 60]; return `<path d="${d}"${v ? ` style="fill:color-mix(in srgb,hsl(${c[0]} ${c[1]}% 62%) ${Math.round(25 + v * 75)}%,var(--plain))"` : ""}/>`; }).join("")}</svg>`;
}
const when = (m, o) => { // last practiced, last perfect
  const p = Math.max(0, ...known().filter(e => e.p && e.store === m.store && String(e.mode) === String(o.id) && e.set === "all").map(e => e.p)), seen = load(m.store + ".seen", {}), at = Math.max(0, ...keysOf(m, o.id).map(k => seen[k] || 0));
  return p ? `<span class="small soft"><i class="pstar">★</i> Perfekt ${HIST.ago(p)}</span>` : at ? `<span class="small soft">Geübt ${HIST.ago(at)}</span>` : "";
};
function card(m) {
  return `<article class="card" id="${m.key}"><a class="pic" href="${m.page}" tabindex="-1" aria-hidden="true">${picture(m)}</a><div class="txt"><h3><a href="${m.page}" title="${esc(m.note)}">${esc(m.country)}</a>${CAT.maps.some(x => x !== m && x.cat === m.cat && x.country === m.country) ? ` <span class="small soft">${esc(m.topic)}</span>` : ""}</h3>
    ${m.modes.map(o => { const q = nextOf(m, o), {p, word:w} = q; return `<div class="lvl"><span>${m.modes.length > 1 ? `<b>${o.label}</b> ` : ""}<span class="small soft">${p.done} von ${p.n} gelernt</span></span><a class="btn" href="${q.url}" aria-label="${w} ${esc(m.country)}, ${o.label}${q.part ? `, ${esc(q.part)}` : ""}">${w}</a><span class="bar"><i style="width:${p.done / p.n * 100}%"></i><i class="part" style="width:${p.part / p.n * 100}%"></i></span>${q.text ? `<span class="small soft">${esc(q.text)}</span>` : when(m, o)}</div>`; }).join("")}</div></article>`;
}
let place = "";
function sections() {
  const cats = CAT.categories.filter(c => CAT.maps.some(m => m.cat === c.id)), places = [...new Set(CAT.maps.map(m => m.place))].sort(), filter = CAT.maps.length > 8 && places.length > 1;
  $("#cats").hidden = cats.length < 2 && !filter;
  $("#cats").innerHTML = (cats.length > 1 ? cats.map(c => `<a href="#${c.id}">${esc(c.title)}</a>`).join("") : "") + (filter ? `<select id="place" aria-label="Teil der Welt">${["", ...places].map(p => `<option value="${esc(p)}"${p === place ? " selected" : ""}>${esc(p || "Überall")}</option>`).join("")}</select>` : "");
  $("#sections").innerHTML = cats.map(c => { const ms = CAT.maps.filter(m => m.cat === c.id && (!place || m.place === place)); return ms.length ? `<section class="cat" id="${c.id}"><h2>${esc(c.title)} <span class="what">${esc(c.what)}</span></h2>
    <details class="about"><summary>So lernst du das</summary><p>${esc(c.why)}</p><ol>${c.steps.map(s => `<li>${esc(s)}</li>`).join("")}</ol></details><div class="cards">${ms.map(card).join("")}</div></section>` : ""; }).join("");
  $("#refs").innerHTML = CAT.references.length ? `<h2>Zum Nachschlagen</h2><ul>${CAT.references.map(r => `<li><a href="${r.page}">${esc(r.title)}</a><br><span class="soft">${esc(r.text)}</span></li>`).join("")}</ul>` : "";
}
$("#cats").addEventListener("change", e => { place = e.target.value; sections(); $("#place").focus({preventScroll:true}); });

/* ---- search over all maps ---- */
/* every searchable thing of a map: mode, key, shown code, name, second name */
const things = m => { const ix = index(m); return !ix ? [] : m.quiz ? m.modes.flatMap(o => (ix.items[o.id] || []).map(([k, n, a]) => ({mode:o.id, k, code:m.cc ? m.trunk + k : a && a.length < 6 ? a : /^\d+$/.test(k) ? k : "", name:n, city:a && a.length > 5 ? a : ""}))) : ix.codes.map(([k, n, c]) => ({mode:k.length > 2 ? 3 : 2, k, code:m.trunk + k, name:n, city:c})); };
const hit = (m, x, r) => ({m, code:x.code, name:x.name, city:x.city, url:href(m, x.mode, "&find=" + encodeURIComponent(m.cc ? m.trunk + x.k : x.name)), r});
/* "phone", "cod", "phone vietnam", "vietnam phone": the maps of a category, of a country or continent in it. Every word has to be the beginning of a known one */
const wordsOf = m => fold(`${CAT.categories.find(c => c.id === m.cat).words} ${m.topic}`).split(/\s+/).filter(w => w !== "and"), begins = (list, w, n) => w.length >= n && list.some(x => x.startsWith(w));
function byTopic(t) {
  const ws = fold(t).split(/[\s,:]+/).filter(Boolean), found = CAT.maps.filter(m => { const own = wordsOf(m), at = fold(`${m.country} ${m.place}`).split(/\s+/); return ws.some(w => begins(own, w, 3)) && ws.every(w => begins(own, w, 3) || begins(at, w, 2)); });
  const whole = ws.some(w => found.some(m => wordsOf(m).includes(w))); let rest = []; // "phone nha trang": the place, only in maps of this category
  if (!found.length && ws.length > 1) for (let n = ws.length - 1; n && !rest.length; n--) { const ms = CAT.maps.filter(m => ws.slice(0, n).every(w => begins(wordsOf(m), w, 3))); if (ms.length) rest = search(t.trim().split(/[\s,:]+/).slice(n).join(" "), ms) || []; }
  return {found:found.map(m => ({m, code:m.cc ? "+" + m.cc : "", name:`${m.country}: ${m.topic.toLowerCase()}`, url:m.page})), whole, rest};
}
function find(t) { // a whole word of a category comes first, a beginning after the best places
  const all = search(t); if (!all) return null; const {found, whole, rest} = byTopic(t); if (rest.length) return rest; if (!found.length) return all;
  const others = all.filter(x => !found.some(f => f.url === x.url)); return whole ? [...found, ...others.slice(0, Math.max(0, 8 - found.length))] : [...others.slice(0, 4), ...found];
}
function search(t, maps = CAT.maps) {
  const out = []; t = t.trim(); if (!t) return null;
  const road = /^(i|is|interstate|us|n|r|route|hwy|highway)?[\s-]*(\d{1,3})$/i.exec(t), kind = road && {i:"is", is:"is", interstate:"is", us:"us", n:"n", r:"r"}[(road[1] || "").toLowerCase()]; // I-80, US 50, N1, R62
  if (road) for (const m of maps) if (m.cat === "highways") for (const x of things(m)) if (x.k === road[2] && (!kind || x.mode === kind || kind === "r" && x.mode === "r3")) out.push(hit(m, x, road[1] ? -1 : 2));
  if (/\d/.test(t) && !/[a-z]/i.test(t)) {
    let d = t.replace(/\D/g, ""); const intl = /^\s*(\+|00)/.test(t); if (/^\s*00/.test(t)) d = d.slice(2);
    for (const m of maps.filter(m => m.cc)) {
      let x = d; if (intl) { if (!d.startsWith(m.cc)) { if (m.cc.startsWith(d)) out.push({m, code:"+" + m.cc, name:"Alle Vorwahlen", url:m.page}); continue; } x = d.slice(m.cc.length); if (m.cc === "54") x = x.replace(/^9/, ""); if (!x) { out.push({m, code:"+" + m.cc, name:"Alle Vorwahlen", url:m.page}); continue; } }
      x = x.replace(/^0/, ""); if (!x) continue; const cs = things(m);
      const full = cs.filter(c => x.startsWith(c.k)).sort((a, b) => b.k.length - a.k.length).slice(0, 1), part = full.length ? [] : cs.filter(c => c.k.startsWith(x)).slice(0, 5);
      for (const c of [...full, ...part]) out.push(hit(m, c, full.length ? 0 : 1));
    }
  } else if (!road) {
    const f = fold(t), rank = s => { s = fold(s || ""); return s.startsWith(f) ? 0 : s.split(/[\s(,-]+/).some((w, i, a) => a.slice(i).join(" ").startsWith(f)) ? 1 : 9; };
    for (const m of maps) {
      if (rank(m.country) < 9) out.push({m, code:m.cc ? "+" + m.cc : "", name:`${m.country}: ${m.topic.toLowerCase()}`, url:m.page, r:-1});
      for (const x of things(m)) { const abbr = !m.cc && x.code && fold(x.code) === f, r = abbr ? -.5 : Math.min(rank(x.name), rank(x.city)); if (r < 9) out.push(hit(m, x, r + x.k.length / 10 * !!m.cc)); }
    }
  }
  return out.sort((a, b) => (a.r || 0) - (b.r || 0)).slice(0, 8); // a complete code before one that only starts the same
}
let at = -1;
function hits() {
  const r = find($("#q").value), ul = $("#hits"); at = r?.length ? 0 : -1; ul.hidden = !r; $("#q").setAttribute("aria-expanded", !!r); $("#q").removeAttribute("aria-activedescendant"); if (!r) return;
  ul.innerHTML = r.length ? r.map((x, i) => `<li role="option" id="h${i}" aria-selected="${!i}"><a href="${x.url}" tabindex="-1"><span class="code">${x.code}</span><span>${esc(x.name)}${x.city && x.city !== x.name ? ` <span class="soft">${esc(x.city)}</span>` : ""}</span><span class="small soft">${esc(x.m.country)}</span></a></li>`).join("") : `<li><p class="soft">Nichts gefunden. Versuch es mit einem Bundesstaat, einer größeren Stadt, den ersten Ziffern einer Nummer oder einem Thema wie „Vorwahl“.</p></li>`;
  if (r.length) $("#q").setAttribute("aria-activedescendant", "h0");
}
$("#q").addEventListener("input", hits); $("#q").addEventListener("focus", hits);
$("#q").addEventListener("keydown", e => {
  const li = [...document.querySelectorAll("#hits [role=option]")]; if (e.key === "Escape") { $("#hits").hidden = true; $("#q").setAttribute("aria-expanded", false); return; } if (!li.length || $("#hits").hidden) return;
  if (e.key === "Enter") { e.preventDefault(); li[at].querySelector("a").click(); return; } const d = {ArrowDown:1, ArrowUp:-1}[e.key]; if (!d) return; e.preventDefault(); choose((at + d + li.length) % li.length); li[at].scrollIntoView({block:"nearest"});
});
function choose(n) { at = n; document.querySelectorAll("#hits [role=option]").forEach((x, i) => x.setAttribute("aria-selected", i === at)); $("#q").setAttribute("aria-activedescendant", "h" + at); }
let was = ""; $("#hits").addEventListener("pointermove", e => { const p = e.screenX + "," + e.screenY, li = e.target.closest("[role=option]"); if (e.pointerType === "touch" || p === was) return; was = p; if (li && +li.id.slice(1) !== at) choose(+li.id.slice(1)); }); // the mouse selects like the arrow keys, but only when it really moves
addEventListener("click", e => { if (!e.target.closest(".search")) { $("#hits").hidden = true; $("#q").setAttribute("aria-expanded", false); } });

$("#reset").onclick = () => {
  if (!confirm("Den ganzen Fortschritt, alle Bestzeiten und den Verlauf jeder Karte löschen? Das lässt sich nicht rückgängig machen.")) return;
  try { for (const m of CAT.maps) for (const k of ["levels", "seen", "best", "right"]) localStorage.removeItem(m.store + "." + k); localStorage.removeItem("learn.log"); localStorage.removeItem("learn.last"); } catch {} HIST.clear(); render();
};
function render() { today(); sections(); }
Promise.all(CAT.maps.map(m => new Promise(r => { const s = document.createElement("script"); s.src = `${["india-clues","india-languages","indonesia-clues","indonesia-poles","japan-poles","south-africa-phone","world"].includes(m.key) ? "" : "../"}learn/index/${m.key}.js?v=5`; s.onload = s.onerror = r; document.head.append(s); }))).then(() => { render(); if ($("#q").value) hits(); if (location.hash) document.querySelector(location.hash)?.scrollIntoView(); document.body.dataset.ready = 1; });
addEventListener("pageshow", e => e.persisted && render()); addEventListener("storage", render);
