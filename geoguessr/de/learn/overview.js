/* made by learn/tools/translate.js from learn/overview.js and learn/tools/de/, do not edit */
/* Builds the overview from catalog.js, the small learn/index/*.js files and the progress saved by the maps. */
"use strict";
const CAT = window.LEARN_CATALOG, $ = s => document.querySelector(s), DAY = 864e5, GAP = [0, 1, 3, 7, 16, 35];
const esc = s => String(s).replace(/[&<>"]/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const fold = s => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/đ/gi, "d").replace(/ı/g, "i").toLowerCase();
const load = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } };
const day = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const index = m => (window.LEARN_INDEX || {})[m.key];
/* keys of the saved progress: phone maps of map-quiz.js save "351", quiz.js saves "<layer>/<key>" */
const keysOf = (m, mode, g) => m.quiz ? (index(m)?.items[m.modes.find(o => o.id === mode)?.same || mode] || []).filter(x => (!g || x[3] === g) && !index(m).skip?.[mode]?.includes(x[0])).map(x => mode + "/" + x[0]) : [...new Set((index(m)?.codes || []).map(c => c[0].slice(0, mode)))];

function rightIn(m) { // the scores of a map. Perfect rounds from before 2.41 are written down once, see topsOf in history.js
  const r = load(m.store + ".right", null); if (!r || r.top) return r; let sure = true; topsOf(r, m.store, e => { const g = e.set === "all" ? undefined : e.set, o = m.modes.find(o => String(o.id) === String(e.mode)), t = e.type && !["find", "two"].includes(e.type) ? e.type + ":" : "";
    const ks = !o ? [] : m.quiz ? keysOf(m, o.id, g).map(k => t + k) : t ? [] : keysOf(m, o.id).filter(k => !g || k.startsWith(g)); if (ks.length !== e.n) sure = false; return ks; });
  if (sure) try { localStorage.setItem(m.store + ".right", JSON.stringify(r)); } catch {} return r; // else a round asked only the countries in the game or something else that only the page of the map knows: it writes that down
}
function progress(m, mode) {
  const lv = load(m.store + ".levels", {}), seen = load(m.store + ".seen", {}), right = rightIn(m), ov = overall(lv, right), ks = keysOf(m, mode), now = Date.now(), best = bestIn(right, "known", ks, k => ov[k] >= 3); // once all learned stays all learned
  return {n:ks.length, ...best, part:best.again ? 0 : ks.filter(k => ov[k] > 0 && ov[k] < 3).length, tried:ks.filter(k => k in ov).length,
    due:ks.filter(k => lv[k] > 0 && seen[k] && now - seen[k] >= GAP[Math.min(5, lv[k])] * DAY).length};
}
const href = (m, mode, extra) => `${m.page}?mode=${mode}${extra || ""}`;
const mapOf = k => CAT.maps.find(m => m.key === k);

/* ---- what to do next ---- */
const {mapBy, nameOf} = HIST;
/* "Continue": the part that is worth doing now. Due ones first, then parts that were started, then new ones, then everything together.
   A part is done when all of it was right the last time it was asked, the same as the ticks in "Choose a quiz" */
function nextOf(m, o) {
  const p = progress(m, o.id), info = (window.LEARN_PARTS || {})[m.key] || {parts:{}}, all = keysOf(m, o.id), lv = load(m.store + ".levels", {}), right = rightIn(m) || {mixed:Object.fromEntries(Object.keys(lv).filter(k => lv[k] > 0).map(k => [k, 1]))};
  const to = (set, extra = "") => `${m.page}?mode=${o.id}&set=${set}${m.quiz ? "&type=find" : ""}&view=code${extra}&quiz`, ok = ks => bestIn(right, "mixed", ks);
  if (p.due) return {p, word:"Wiederholen", url:to("due"), text:`${p.due} zu wiederholen`};
  if (!p.tried) return {p, word:"Entdecken", url:`${m.page}?mode=${o.id}&view=code`, text:""}; // never tried: only the map, nothing starts. "Teach me" and "Quiz me" are there
  const parts = all.length > 15 ? (info.parts[o.id] || []).map(([id, name]) => { const ks = m.quiz ? keysOf(m, o.id, id) : all.filter(k => k.startsWith(id)); return {id, name, n:ks.length, ok:ok(ks).done}; }).filter(x => x.n > 1) : [], open = parts.filter(x => x.ok < x.n);
  const x = parts.length > 1 && open.length && (open.filter(x => x.ok).sort((a, b) => b.ok / b.n - a.ok / a.n)[0] || open[0]); if (x) return {p, word:"Weiter", part:x.name, url:to(x.id), text:`Als Nächstes: ${x.name}${x.ok ? `, ${x.ok} von ${x.n} richtig` : ""}`};
  const {done, again} = ok(all), whole = parts.length < 2 || known().some(e => !e.row && e.store === m.store && String(e.mode) === String(o.id) && e.set === "all"); if (whole && done === all.length) /* the tick in "Choose a quiz" says the same. In several parts: once all together, too */ return {p, word:"Noch mal", url:to("all"), text:toRepeat(again || p.again), over:true};
  return {p, word:"Weiter", part:`alle ${all.length}`, url:to("all"), text:`Als Nächstes: alle ${all.length} zusammen${done && done < all.length ? `, bisher ${done} richtig` : ""}`};
}
const setName = (m, mode, set) => { const x = (window.LEARN_PARTS || {})[m.key]; return [...x?.parts[mode] || [], ...x?.opts || []].find(p => p[0] === String(set))?.[1]; }; // in the language of the page, not of the round
const howOf = t => t && t !== "find" && Chips.TYPE[t.replace(/w$/, "")]?.[0]; // "Flag": how you answer, unless it is the usual way
const partOf = e => { const m = mapBy(e.store), o = m.modes.find(o => String(o.id) === String(e.mode)); return [m.modes.length > 1 && o?.label, e.set === "all" ? "" : setName(m, e.mode, e.set) || e.l, howOf(e.type), e.rush && `${e.rush} s pro Frage`, /w$/.test(e.type || "") && "geschrieben", e.row && "der Reihe nach", e.road && "Straßenkarte", e.sv ? "nur in GeoGuessr" : e.sv === 0 && "alle Länder", e.terr && "mit Gebieten"].filter(Boolean).join(", "); };
const infoOf = e => ({map:mapBy(e.store), mode:e.mode, type:e.type, set:e.set, label:e.set === "all" ? "" : setName(mapBy(e.store), e.mode, e.set) || e.l, row:e.row, road:e.road, rush:e.rush, scope:[e.sv ? "Nur in GeoGuessr" : e.sv === 0 && "Alle Länder", e.terr && "mit Gebieten"].filter(Boolean)}); // for chips.js
const known = () => Object.values(HIST.sets()).filter(e => mapBy(e.store)), hrefOf = e => mapBy(e.store).page + HIST.link(e);

/* points of all quizzes: earned in all (total), worth today (now), quizzes that lost value (low), and per level how many are there (n), completed (done), started (open) */
const score = () => { const sets = HIST.sets(), all = CAT.maps.flatMap(m => m.modes.map(o => { const w = HIST.worth(m.store, o.id, sets); return {m, o, w, tried:!!progress(m, o.id).tried || Object.values(sets).some(e => e.store === m.store && String(e.mode) === String(o.id))}; })), sum = (l, k) => l.reduce((s, x) => s + x.w[k], 0), les = CAT.maps.map(HIST.lesson).filter(x => x.p), of = (k, l) => les.filter(x => !l || x.lv === l).reduce((s, x) => s + x[k], 0); // lessons never fade, but one with something new counts half until that is done
  return {total:sum(all, "total") + of("total"), now:sum(all, "now") + of("now"), low:all.filter(x => x.w.p && x.w.left <= 0).sort((a, b) => b.w.max - b.w.now - a.w.max + a.w.now), levels:[1, 2, 3, 4].map(l => { const q = all.filter(x => x.w.lv === l); return {l, n:q.length, done:q.filter(x => x.w.p).length, open:q.filter(x => !x.w.p && x.tried).length, total:sum(q, "total") + of("total", l), now:sum(q, "now") + of("now", l)}; })}; };

/* ---- what was done so far. No streaks: a day off takes nothing away ---- */
const stats = () => {
  const log = load("learn.log", {}), sets = known(), learned = CAT.maps.reduce((s, m) => s + m.modes.reduce((s, o) => s + progress(m, o.id).done, 0), 0), days = Object.values(log).filter(Boolean).length, rounds = f => sets.filter(f).reduce((s, e) => s + (e.np || 0), 0), perfect = rounds(HIST.counts), parts = rounds(e => !HIST.counts(e)), lessons = CAT.maps.filter(m => HIST.lesson(m).p).length, keep = Math.max(0, ...sets.map(e => e.keep));
  return [[learned, "gelernt", "Gelernt"], [perfect, perfect === 1 ? "perfekte Runde" : "perfekte Runden", "Perfekt"], ...(parts ? [[parts, parts === 1 ? "perfekte Teilrunde" : "perfekte Teilrunden", "Teile", 1]] : []), ...(lessons ? [[lessons, lessons === 1 ? "Lektion geschafft" : "Lektionen geschafft", "Lektionen"]] : []), [days, days === 1 ? "Tag geübt" : "Tage geübt", "Tage", 2], ...(keep ? [[HIST.plural(keep, "Tag"), "längstes Gedächtnis", "Gedächtnis", 3]] : [])];
};
const thumb = (m, full) => { const ix = index(m), lv = overallOf(m.store); return {fit:[0, 0, ix.w, ix.h], shapes:Object.entries(ix.thumb).map(([g, d]) => { const c = m.colours[g] || [214, 60], v = full ? 1 : shareOf(m, lv, g); return [d, v ? `hsl(${c[0]} ${Math.round(c[1] * (.3 + .7 * v))}% ${Math.round(34 + 26 * v)}%)` : "", false]; })}; };
const playedOn = (e, t) => { if (e.road) { const own = t.shapes.map(q => q[0]).join(""); t.road = {own, lines:own}; } return t; }; // there are no roads to draw here, but it looks like the map that was played
function shareScore(e) {
  const m = mapBy(e.store), p = partOf(e), short = partOf({...e, road:0, row:0}), hard = HIST.hardBy(e); HIST.share(HIST.quizCard({title:nameOf(m), lv:HIST.lvOf(e.store, e.mode), hot:HIST.hotOf(e, 0), tags:[short || `Alle ${e.n}`, e.row && "Der Reihe nach", e.road && "Straßenkarte"], n:e.n, missed:0, ms:e.ms, kept:e.keep, hard, map:playedOn(e, thumb(m, true))}), `${nameOf(m)}${p ? `, ${p}` : ""}: perfekte Runde, alle ${e.n} richtig${e.ms ? ` in ${HIST.time(e.ms)}` : ""}.${hard ? ` Schwierigkeit: ${HIST.meterText(hard, HIST.lvOf(e.store, e.mode))}` : ""} Schaffst du das auch?`, mapBy(e.store).page + HIST.link(e, true), {right:e.n, n:e.n, ms:e.ms || NaN});
}
async function shareProfile() {
  const sets = known(), list = CAT.maps.filter(index).map(m => { const p = m.modes.map(o => progress(m, o.id)), n = p.reduce((s, x) => s + x.n, 0), d = p.reduce((s, x) => s + x.done, 0), q = p.reduce((s, x) => s + x.part, 0); return {m, d, n, v:(d + q / 3) / n, star:sets.some(e => e.p && e.store === m.store && e.set === "all")}; }).sort((a, b) => b.v - a.v || b.d - a.d).filter(x => x.v), s = stats();
  const face = await Profile.image(); HIST.share(HIST.profileCard({face, stats:[[HIST.num(score().total), "Punkte"], ...s.filter(x => !(x[3] < 3))].map(([v, w]) => [String(v), w]), maps:list.map(x => ({...thumb(x.m), name:x.m.country, sub:nameOf(x.m).slice(x.m.country.length + 1), of:`${x.d} von ${x.n}`, star:x.star}))}), `Mein Kartenwissen für GeoGuessr: ${HIST.pts(score().total)}, ${s.filter(x => x[3] !== 1).map(([v, w]) => `${v} ${w}`).join(", ")}.`, "learnable-overview.html");
}

/* ---- categories and cards ---- */
function shareOf(m, lv, g) { // 0 to 1: how much of region g is learned
  if (m.quiz) return Math.max(...m.modes.map(o => { const ks = keysOf(m, o.id, g); return ks.length ? ks.reduce((s, k) => s + Math.min(3, lv[k] || 0) / 3, 0) / ks.length : 0; }));
  const ks = new Set([g, ...keysOf(m, 3).filter(k => k.startsWith(g))]); let s = 0; ks.forEach(k => s += Math.min(3, lv[k] || 0) / 3); return Math.max(Math.min(3, lv[g] || 0) / 3 * .6, s / ks.size);
}
function picture(m) { // regions light up in color as their codes are learned
  const ix = index(m); if (!ix) return ""; const lv = overallOf(m.store);
  return `<svg viewBox="0 0 ${ix.w} ${ix.h}" aria-hidden="true">${Object.entries(ix.thumb).map(([g, d]) => { const v = shareOf(m, lv, g), c = m.colours[g] || [214, 60]; return `<path d="${d}"${v ? ` style="fill:color-mix(in srgb,hsl(${c[0]} ${c[1]}% 62%) ${Math.round(25 + v * 75)}%,var(--plain))"` : ""}/>`; }).join("")}</svg>`;
}
const when = (m, o) => { // last practiced, last perfect
  const p = Math.max(0, ...known().filter(e => e.p && e.store === m.store && String(e.mode) === String(o.id) && e.set === "all").map(e => e.p)), seen = load(m.store + ".seen", {}), at = Math.max(0, ...keysOf(m, o.id).map(k => seen[k] || 0));
  return p ? `<span class="small soft"><i class="pstar">★</i> Perfekt ${HIST.ago(p)}</span>` : at ? `<span class="small soft">Geübt ${HIST.ago(at)}</span>` : "";
};
const sayAt = m => { const l = m.modes.filter(o => !level || o.lv === level), o = l.find(o => { const {p} = nextOf(m, o); return p.done < p.n; }) || l[0]; return o?.say ? `<p class="say">${esc(o.say)}</p>` : ""; }; // of the first view that is not learned yet
const lvl = (m, o, name = m.modes.length > 1) => { const q = nextOf(m, o), {p, word:w} = q; return `<div class="lvl"><span class="lvw">${HIST.badge(m.store, o.id)} ${new Set(m.modes.map(o => Chips.subject(m, o.id))).size > 1 ? `<i class="qs" aria-hidden="true">${Chips.subject(m, o.id)}</i> ` : ""}${name ? `<b>${o.label}</b> ` : ""}${Unseen.flag(Unseen.view(m, o.id))}</span><span class="lvn small soft" title="${p.done} von ${p.n} gelernt" aria-label="${p.done} von ${p.n} gelernt" role="img">${p.done}/${p.n}</span><a class="btn" href="${q.url}" aria-label="${w} ${esc(m.country)}, ${o.label}${q.part ? `, ${esc(q.part)}` : ""}">${w}</a><span class="lvu">${HIST.useMark(m, o.id)}<span class="bar"><i style="width:${p.done / p.n * 100}%"></i><i class="part" style="width:${p.part / p.n * 100}%"></i></span></span>${q.text ? `<span class="small soft">${esc(q.text)}</span>` : when(m, o)}</div>`; };
function card(m) {
  return `<article class="card" id="${m.key}"><a class="pic" href="${m.page}" tabindex="-1" aria-hidden="true">${picture(m)}</a><div class="txt"><h3><a href="${m.page}" title="${esc(m.note)}">${esc(m.country)}</a>${CAT.maps.some(x => x !== m && x.cat === m.cat && x.country === m.country) ? ` <span class="small soft">${esc(m.topic)}</span>` : ""}${HIST.heart(m.store)}${Unseen.flag(Unseen.of(m))}${HIST.lesson(m).again ? ` <a class="renew" href="${m.page}?teach" title="Neu in der Lektion. Sie zählt nur halb, bis du das Neue gemacht hast">Neue Inhalte</a>` : ""}</h3>${sayAt(m)}
    ${m.modes.filter(o => !level || o.lv === level).map(o => lvl(m, o)).join("")}</div></article>`;
}
/* the watch list (later.js), above the topics: there as soon as something is on it, or when the menu asks for it. What is learned completely stays until it is taken off */
let wanted = false, allLater = false; const FEW = () => innerWidth < 700 ? 3 : 6;
function laterCard(v) {
  const {m, o} = Later.of(v), p = progress(m, o.id), name = `${nameOf(m)}${m.modes.length > 1 ? `, ${o.label}` : ""}`, url = href(m, o.id);
  return `<article class="card" data-v="${esc(v)}"><a class="pic" href="${url}" tabindex="-1" aria-hidden="true">${picture(m)}</a><div class="txt"><h3><a href="${url}">${esc(m.country)}</a> <span class="small soft">${esc(m.topic)}</span></h3>${p.n && p.done === p.n ? `<p class="ldone">✓ Gelernt</p>` : ""}${lvl(m, o)}</div><button type="button" class="lrem" data-off="${esc(v)}" title="Von der Merkliste nehmen" aria-label="Von der Merkliste nehmen: ${esc(name)}">×</button></article>`;
}
function drawLater() {
  let e = $("#later"); if (!e) { e = document.createElement("section"); e.id = "later"; e.tabIndex = -1; e.setAttribute("aria-label", "Merkliste"); $("#cont").after(e); } const l = Later.list(), n = allLater || l.length <= FEW() + 1 ? l.length : FEW(); wanted ||= !!l.length && !e.hidden && !!e.firstChild; /* the last one was just taken off: the place stays and says how to fill it */
  e.hidden = !l.length && !wanted; e.innerHTML = e.hidden ? "" : `<h2>Merkliste <span class="what">Quizze für später</span></h2>${l.length ? `<div class="cards">${l.slice(0, n).map(laterCard).join("")}</div>${n < l.length ? `<button type="button" class="link" data-all>${l.length - n} weitere</button>` : ""}` : `<p class="soft">Noch leer. Mit „Merken“ auf der Seite eines Quiz kommt es auf diese Liste.</p>`}`;
}
function openLater() { wanted = true; setView("list"); drawLater(); const e = $("#later"); e.scrollIntoView(); e.focus({preventScroll:true}); }
addEventListener("later", () => { if (document.body.dataset.ready) { drawLater(); Atlas.draw(); Profile.draw(); } });
addEventListener("click", e => {
  if (e.target.closest("[data-watch]")) return openLater(); const b = e.target.closest("#later [data-off],#later [data-all]"); if (!b) return; const off = [...document.querySelectorAll("#later [data-off]")], i = off.indexOf(b);
  if (b.dataset.off) Later.toggle(b.dataset.off); else { allLater = true; drawLater(); } const now = document.querySelectorAll("#later [data-off]"); (now[b.dataset.off ? Math.min(i, now.length - 1) : off.length] || $("#later")).focus({preventScroll:true}); // the keyboard stays in the list
});
let place = "", level = 0; // what the list shows
const fits = m => (!place || m.place === place) && (!level || m.modes.some(o => o.lv === level));
function sections(asked) { // asked: somebody chose something, so the cards come in one after another
  const cats = CAT.categories.filter(c => CAT.maps.some(m => m.cat === c.id && fits(m))), places = [...new Set(CAT.maps.map(m => m.place))].sort(), filter = CAT.maps.length > 8 && places.length > 1;
  $("#cats").hidden = false; $("#cats").innerHTML = `<span class="lvf" role="group" aria-label="Wie schwer">${[1, 2, 3, 4].map(l => `<button class="l${l}" data-lv="${l}" aria-pressed="${l === level}" title="${HIST.LEVELS[l][0]}" aria-label="${HIST.LEVELS[l][0]}">${HIST.rank(l)}</button>`).join("")}</span>` + `<div class="topics">${cats.length > 1 ? cats.map(c => `<a href="#${c.id}">${esc(c.title)}${Unseen.flag(Unseen.any(m => m.cat === c.id))}</a>`).join("") : ""}</div>` + (filter ? `<select id="place" aria-label="Teil der Welt">${["", ...places].map(p => `<option value="${esc(p)}"${p === place ? " selected" : ""}>${esc(p || "Überall")}${Unseen.text(p && Unseen.any(m => m.place === p))}</option>`).join("")}</select>` : "");
  $("#sections").innerHTML = cats.map((c, i) => { const ms = HIST.byUse(CAT.maps.filter(m => m.cat === c.id && fits(m))); return ms.length ? `<section class="cat" id="${c.id}"><h2>${esc(c.title)}${Unseen.flag(Unseen.any(m => m.cat === c.id))} <span class="what">${esc(c.what)}</span></h2>
    <details class="about"><summary>So lernst du das</summary><p>${esc(c.why)}</p><ol>${c.steps.map(s => `<li>${esc(s)}</li>`).join("")}</ol></details><div class="cards${asked && i < 1 ? " m-list" : ""}">${ms.map(card).join("")}</div></section>` : ""; }).join("") || `<p class="soft">Hier gibt es noch kein solches Quiz.</p>`;
  $("#refs").innerHTML = CAT.references.length ? `<h2>Zum Nachschlagen</h2><ul>${CAT.references.map(r => `<li><a href="${r.page}">${esc(r.title)}</a><br><span class="soft">${esc(r.text)}</span></li>`).join("")}</ul>` : "";
}
$("#cats").addEventListener("click", e => { const b = e.target.closest("[data-lv]"); if (!b) return; level = +b.dataset.lv === level ? 0 : +b.dataset.lv; sections(true); $(`[data-lv="${b.dataset.lv}"]`).focus({preventScroll:true}); });
$("#cats").addEventListener("change", e => { place = e.target.value; sections(true); $("#place").focus({preventScroll:true}); });

/* ---- search over all maps ---- */
/* every searchable thing of a map: mode, key, shown code, name, second name */
const things = m => { const ix = index(m); return !ix ? [] : m.quiz ? m.modes.filter(o => !o.same && !o.quiet).flatMap(o => (ix.items[o.id] || []).map(([k, n, a, , old, also]) => ({mode:o.id, k, old, also, code:m.cc ? m.trunk + k : a && a.length < 6 ? a : /^\d+$/.test(k) ? k : "", name:n, city:a && a.length > 5 ? a : ""}))) : ix.codes.map(([k, n, c]) => ({mode:k.length > 2 ? 3 : 2, k, code:m.trunk + k, name:n, city:c})); };
const hit = (m, x, r) => ({m, code:x.code, name:x.name, city:x.city, url:href(m, x.mode, "&find=" + encodeURIComponent(m.cc ? m.trunk + x.k : x.name)), iso:m.iso || x.k.slice(0, 2), r}); // iso: the country on the world map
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
      x = x.replace(m.trunk === "02" ? /^0?[23](?=\d)/ : m.trunk === "60" ? /^60(?=\d)/ : /^0/, ""); /* Romania: 02 or 03, then the county. Colombia: 604 or (4) */ if (!x) continue; const cs = things(m);
      const full = cs.filter(c => x.startsWith(c.k) || c.also?.split(" ").some(o => x.startsWith(o))).sort((a, b) => b.k.length - a.k.length).slice(0, 1), part = full.length ? [] : cs.filter(c => c.k.startsWith(x)).slice(0, 5);
      for (const c of [...full, ...part]) out.push(hit(m, c, full.length ? 0 : 1));
    }
  } else if (!road) {
    const f = fold(t), rank = s => { s = fold(s || ""); return s.startsWith(f) ? 0 : s.split(/[\s(,-]+/).some((w, i, a) => a.slice(i).join(" ").startsWith(f)) ? 1 : 9; };
    for (const m of maps) {
      if (rank(m.country) < 9) out.push({m, code:m.cc ? "+" + m.cc : "", name:`${m.country}: ${m.topic.toLowerCase()}`, url:m.page, r:-1});
      for (const x of things(m)) { const abbr = !m.cc && x.code && fold(x.code) === f, now = Math.min(rank(x.name), rank(x.city)), was = rank(x.old), r = abbr ? -.5 : Math.min(now, was); if (r < 9) out.push(hit(m, was < now ? {...x, city:x.old} : x, r + x.k.length / 10 * !!m.cc + .9 * !!m.lands /* the maps of its own country come first */)); }
    }
  }
  return out.sort((a, b) => (a.r || 0) - (b.r || 0)).slice(0, 8); // a complete code before one that only starts the same
}
let at = -1, res = null;
const onMap = () => Atlas.mark((res || []).map(x => x.iso || x.m.iso).filter((k, i, a) => k && a.indexOf(k) === i), res?.[at] && (res[at].iso || res[at].m.iso));
function hits() {
  const r = find($("#q").value), ul = $("#hits"); at = r?.length ? 0 : -1; res = r; onMap(); ul.hidden = !r; $("#q").setAttribute("aria-expanded", !!r); $("#q").removeAttribute("aria-activedescendant"); if (!r) return;
  ul.innerHTML = r.length ? r.map((x, i) => `<li role="option" id="h${i}" aria-selected="${!i}"><a href="${x.url}" tabindex="-1"><span class="code">${x.code}</span><span>${esc(x.name)}${x.city && x.city !== x.name ? ` <span class="soft">${esc(x.city)}</span>` : ""}</span><span class="small soft">${esc(x.m.country)}${Unseen.flag(Unseen.of(x.m))}</span></a></li>`).join("") : `<li><p class="soft">Nichts gefunden. Versuch es mit einem Bundesstaat, einer größeren Stadt, den ersten Ziffern einer Nummer oder einem Thema wie „Vorwahl“.</p></li>`;
  if (r.length) $("#q").setAttribute("aria-activedescendant", "h0");
}
$("#q").addEventListener("input", hits); $("#atlas").addEventListener("pointerdown", () => { if (!$("#hits").hidden) { $("#hits").hidden = true; $("#q").setAttribute("aria-expanded", false); } }); // the countries that were found stay marked
 $("#q").addEventListener("focus", hits);
$("#q").addEventListener("keydown", e => {
  const li = [...document.querySelectorAll("#hits [role=option]")]; if (e.key === "Escape") { $("#hits").hidden = true; $("#q").setAttribute("aria-expanded", false); return; } if (!li.length || $("#hits").hidden) return;
  if (e.key === "Enter") { e.preventDefault(); li[at].querySelector("a").click(); return; } const d = {ArrowDown:1, ArrowUp:-1}[e.key]; if (!d) return; e.preventDefault(); choose((at + d + li.length) % li.length); li[at].scrollIntoView({block:"nearest"});
});
function choose(n) { at = n; document.querySelectorAll("#hits [role=option]").forEach((x, i) => x.setAttribute("aria-selected", i === at)); $("#q").setAttribute("aria-activedescendant", "h" + at); onMap(); }
const newDot = () => { for (const b of document.querySelectorAll("#views button")) { b.querySelector(".udot")?.remove(); if (b.dataset.v === "list") b.insertAdjacentHTML("beforeend", Unseen.dot(Unseen.any())); } }; // the list has everything
let was = ""; $("#hits").addEventListener("pointermove", e => { const p = e.screenX + "," + e.screenY, li = e.target.closest("[role=option]"); if (e.pointerType === "touch" || p === was) return; was = p; if (li && +li.id.slice(1) !== at) choose(+li.id.slice(1)); }); // the mouse selects like the arrow keys, but only when it really moves
addEventListener("click", e => { if (!e.target.closest(".search,#atlas")) { $("#hits").hidden = true; $("#q").setAttribute("aria-expanded", false); } });

/* ---- the world map or the list. The choice is remembered, an address with a place in the list opens the list ---- */
let view = location.hash ? "list" : load("learn.view", "map");
function setView(v, kept) {
  view = v; document.body.classList.toggle("list", v === "list"); for (const b of document.querySelectorAll("#views button")) b.setAttribute("aria-pressed", b.dataset.v === v);
  $("#atlas").hidden = v === "list"; $("main").hidden = v !== "list"; if (kept) try { localStorage.setItem("learn.view", JSON.stringify(v)); } catch {}
}
function goTo(b, kept) { if (b.dataset.v !== view) NAV.move(b.dataset.v === "list" ? [...document.querySelectorAll("#cont,.cards")].slice(0, 2) : $("#atlas"), b.dataset.v === "list" ? "m-list" : "m-rise"); setView(b.dataset.v, kept); scrollTo(0, 0); }
$("#views").onclick = e => { const b = e.target.closest("button"); if (b) goTo(b, true); };
addEventListener("click", e => { const b = e.target.closest("#wall"); if (b) { goTo(b); $("#views").lastElementChild.focus({preventScroll:true}); } }); // "More quizzes" on the map: the list, only for now, the next visit starts with the map again
/* one suggestion: the lesson that was open last, what is due at the first visit of a day, else the quiz that was played last. New here: a good first map */
function onward() {
  const path = load("learn.path", null), m = path && mapOf(path.map), last = HIST.rounds().at(-1), n = Profile.notes(), today = !!load("learn.log", {})[day(new Date())];
  if (m && path.got < path.of && !(last && last[0] > path.at)) return {m, url:m.page + "?teach", kind:"next", head:"Lektion fortsetzen", say:`${path.got} von ${path.of} Sternen`, part:path.got / path.of};
  const x = today ? n.more[0] || n.list[0] : n.list[0] || n.more[0]; return x && {m:x.m, sub:x.sub, name:x.name, set:x.e?.set, url:x.url, ...n.list.includes(x) ? {kind:"due", head:x.e ? "Kannst du es noch fehlerfrei?" : "Wiederholen"} : x.go === "Entdecken" ? {kind:"news", head:"Ein guter Einstieg"} : {kind:"next", head:"Weiter mit"}, say:x.tip || ""};
}
/* short: the word, a picture for its kind (new, repeat, go on) and the country with its topic. All the rest stands in the tooltip */
const shortOf = m => `${m.country} - ${/^(phone-codes|highways|poles)$/.test(m.cat) || m.topic.length > 22 ? CAT.categories.find(c => c.id === m.cat).title : m.topic}`;
const onwardHTML = () => { const x = onward(), all = x && [`${x.head}${/\?$/.test(x.head) ? "" : ":"} ${x.name || nameOf(x.m)}${x.sub ? `, ${x.sub}` : ""}`, x.say].filter(Boolean).join(". "); return x ? `<a class="cont" href="${x.url}" data-kind="${x.kind}" title="${esc(all)}"><span class="th">${Profile.pic(x.m, x.set)}</span><span><b>${NAV.pic(x.kind)}<span>Empfohlen</span></b><small>${esc(shortOf(x.m))}</small></span><svg class="go" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg></a>` : ""; };
function render() { const fresh = HIST.marks(); if (fresh.length) setTimeout(() => Cosmetics.pop(fresh)); Profile.draw(); Atlas.draw(); sections(); newDot(); let e = $("#cont"); if (!e) { e = document.createElement("div"); e.id = "cont"; $("main").prepend(e); } e.innerHTML = `${onwardHTML()}<button class="btn djoin" data-join>${Duel.PARTY}<span>Party</span></button>`; drawLater(); }
addEventListener("click", e => { if (e.target.closest("[data-join]")) { if (Live.code) Live.party(); else location.assign(Party.HALL); } });
const again = () => { if (document.body.dataset.ready) render(); }; /* another tab can save something while this page still loads */ addEventListener("synced", again); Sync.on(() => { if (document.body.dataset.ready) Profile.draw(); }); // progress came from another device
Promise.all(CAT.maps.map(m => new Promise(r => { const s = document.createElement("script"); s.src = `${["australia-clues","bangladesh-phone","belgium-roads","bhutan-phone","bolivia-phone","botswana-phone","botswana-roads","britain-roads","bulgaria-roads","cambodia-roads","canada-provinces","canada-signs","chile-roads","colombia-phone","croatia-phone","cyprus-phone","czechia-phone","denmark-roads","ecuador-roads","emirates-phone","eswatini-phone","finland-roads","france-phone","georgia-phone","germany-phone","greece-phone","guatemala-phone","hungary-roads","iceland-roads","india-clues","india-languages","india-poles","indonesia-clues","indonesia-poles","ireland-roads","israel-roads","italy-phone","japan-phone","japan-poles","japan-prefectures","jordan-phone","kazakhstan-phone","kenya-postal","kyrgyzstan-phone","laos-phone","latvia-roads","lebanon-phone","lithuania-phone","malaysia-roads","mexico-phone","mexico-states","namibia-phone","namibia-roads","nepal-phone","netherlands-roads","new-zealand-roads","oman-phone","panama-phone","philippines-provinces","poland-roads","portugal-phone","puerto-rico-roads","romania-phone","russia-phone","serbia-phone","slovakia-phone","slovenia-phone","south-africa-phone","south-korea-phone","spain-phone","spain-roads","sweden-phone","taiwan-poles","thailand-phone","thailand-roads","turkey-phone","ukraine-roads","uruguay-phone","world-bollards","world-chevrons","world-lines","world-pairs","world-plates","world-poles","world-writing","world"].includes(m.key) ? "" : "../"}learn/index/${m.key}.js?v=5`; s.onload = s.onerror = r; document.head.append(s); })).concat(new Promise(r => { if (document.readyState === "loading") addEventListener("DOMContentLoaded", r); else r(); }))).then(() => { setView(view); render(); Atlas.back(); if ($("#q").value) hits(); if (location.hash) document.querySelector(location.hash)?.scrollIntoView(); document.body.dataset.ready = 1; Collection.first(); });
addEventListener("pageshow", e => e.persisted && again()); addEventListener("storage", again);
