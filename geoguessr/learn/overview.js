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
function today() {
  const log = load("learn.log", {}), last = load("learn.last", null), t = new Date(), days = [...Array(7)].map((_, i) => { const d = new Date(t); d.setDate(d.getDate() - 6 + i); return [d, log[day(d)] || 0]; });
  const all = CAT.maps.flatMap(m => m.modes.map(o => ({m, o, p:progress(m, o.id)}))), due = all.filter(x => x.p.due), n = due.reduce((s, x) => s + x.p.due, 0), tried = all.some(x => x.p.tried);
  const cur = last && all.find(x => x.m.key === last.map && x.o.id === last.mode), next = cur && cur.p.done < cur.p.n ? cur : all.find(x => x.m.key === (last?.map) && x.p.done < x.p.n) || all.find(x => x.p.done < x.p.n);
  const go = (x, cls) => `<a class="btn ${cls}" href="${href(x.m, x.o.id, `&set=${x.o.first}&start`)}">${x.p.tried ? "Continue" : "Start"} ${esc(x.m.country)}, ${x.o.label}</a>`;
  let say, act;
  if (!tried) { say = `<h2>New here?</h2><p class="soft">Pick a map and click your way through it. One round takes a few minutes.</p>`; act = CAT.start.map(mapOf).map((m, i) => `<a class="btn ${i ? "" : "main"}" href="${href(m, m.modes[0].id, `&set=${m.modes[0].first}&start`)}">Start ${esc(m.country)}, ${m.modes[0].label}</a>`).join(""); }
  else {
    say = n ? `<h2>${n} due for review</h2><p class="soft">Repeating something just before you forget it makes it stick.</p>` : next ? `<h2>Nothing to review today</h2><p class="soft">A good moment to learn something new.</p>` : `<h2>Everything learned</h2><p class="soft">Reviews show up here when something is due.</p>`;
    act = due.slice(0, 3).map((x, i) => `<a class="btn ${i ? "" : "main"}" href="${href(x.m, x.o.id, "&set=due&start")}">Review ${esc(x.m.country)}, ${x.o.label} (${x.p.due})</a>`).join("") + (next ? go(next, n ? "" : "main") : "");
  }
  const max = Math.max(10, ...days.map(d => d[1])), sum = days.at(-1)[1];
  $("#today").innerHTML = `<div class="say">${say}</div>${tried ? `<div role="img" aria-label="Answers in the last 7 days: ${days.map(d => d[1]).join(", ")}"><div class="week">${days.map(([d, v]) => `<i class="${v ? "" : "no"}" style="height:${v ? Math.max(12, v / max * 100) : 9}%" title="${d.toLocaleDateString("en", {weekday:"long"})}: ${v}"></i>`).join("")}</div><span class="small soft">${sum} ${sum === 1 ? "answer" : "answers"} today</span></div>` : ""}<div class="do">${act}</div>`;
}

/* ---- categories and cards ---- */
function picture(m) { // regions light up in colour as their codes are learned
  const ix = index(m); if (!ix) return ""; const lv = load(m.store + ".levels", {});
  if (m.quiz) return `<svg viewBox="0 0 ${ix.w} ${ix.h}" aria-hidden="true">${Object.entries(ix.thumb).map(([g, d]) => { const v = Math.max(...m.modes.map(o => { const ks = keysOf(m, o.id, g); return ks.length ? ks.reduce((s, k) => s + Math.min(3, lv[k] || 0) / 3, 0) / ks.length : 0; })), c = m.colours[g] || [214, 60];
    return `<path d="${d}"${v ? ` style="fill:color-mix(in srgb,hsl(${c[0]} ${c[1]}% 62%) ${Math.round(25 + v * 75)}%,var(--plain))"` : ""}/>`; }).join("")}</svg>`;
  return `<svg viewBox="0 0 ${ix.w} ${ix.h}" aria-hidden="true">${Object.entries(ix.thumb).map(([f, d]) => { const ks = new Set([f, ...keysOf(m, 3).filter(k => k.startsWith(f))]); let s = 0; ks.forEach(k => s += Math.min(3, lv[k] || 0) / 3); const own = Math.min(3, lv[f] || 0) / 3, v = Math.max(own * .6, s / ks.size);
    return `<path d="${d}"${v ? ` style="fill:color-mix(in srgb,hsl(${m.colours[f][0]} ${m.colours[f][1]}% 62%) ${Math.round(25 + v * 75)}%,var(--plain))"` : ""}/>`; }).join("")}</svg>`;
}
function card(m) {
  return `<article class="card" id="${m.key}"><a class="pic" href="${m.page}" tabindex="-1" aria-hidden="true">${picture(m)}</a><div class="txt"><h3><a href="${m.page}">${esc(m.country)}</a></h3><p class="soft">${esc(m.note)}</p>
    ${m.modes.map(o => { const p = progress(m, o.id); return `<div class="lvl"><span><b>${o.label}</b> <span class="small soft">${p.done} of ${p.n} learned${p.due ? `, ${p.due} due` : ""}</span></span><a class="btn" href="${href(m, o.id, `&set=${p.due ? "due" : o.first}&start`)}" aria-label="${p.due ? "Review" : p.tried ? "Continue" : "Start"} ${esc(m.country)}, ${o.label}">${p.due ? "Review" : p.tried ? "Continue" : "Start"}</a><span class="bar"><i style="width:${p.done / p.n * 100}%"></i><i class="part" style="width:${p.part / p.n * 100}%"></i></span></div>`; }).join("")}
    <p class="more small"><a href="${m.page}">Open the map</a></p></div></article>`;
}
let place = "";
function sections() {
  const cats = CAT.categories.filter(c => CAT.maps.some(m => m.cat === c.id)), places = [...new Set(CAT.maps.map(m => m.place))].sort(), filter = CAT.maps.length > 8 && places.length > 1;
  $("#cats").hidden = cats.length < 2 && !filter;
  $("#cats").innerHTML = (cats.length > 1 ? cats.map(c => `<a class="btn" href="#${c.id}">${esc(c.title)}</a>`).join("") : "") + (filter ? ["", ...places].map(p => `<button class="btn" data-place="${esc(p)}" aria-pressed="${p === place}">${esc(p || "Everywhere")}</button>`).join("") : "");
  $("#sections").innerHTML = cats.map(c => { const ms = CAT.maps.filter(m => m.cat === c.id && (!place || m.place === place)); return ms.length ? `<section class="cat" id="${c.id}"><h2>${esc(c.title)}</h2><p class="what">${esc(c.what)}</p>
    <div class="about"><p>${esc(c.why)}</p><ol>${c.steps.map(s => `<li>${esc(s)}</li>`).join("")}</ol></div><div class="cards">${ms.map(card).join("")}</div></section>` : ""; }).join("");
  $("#refs").innerHTML = CAT.references.length ? `<h2>For looking things up</h2><ul>${CAT.references.map(r => `<li><a href="${r.page}">${esc(r.title)}</a><br><span class="soft">${esc(r.text)}</span></li>`).join("")}</ul>` : "";
}
$("#cats").addEventListener("click", e => { if ("place" in e.target.dataset) { place = e.target.dataset.place; sections(); } });

/* ---- search over all maps ---- */
/* every searchable thing of a map: mode, key, shown code, name, second name */
const things = m => { const ix = index(m); return !ix ? [] : m.quiz ? m.modes.flatMap(o => (ix.items[o.id] || []).map(([k, n, a]) => ({mode:o.id, k, code:m.cc ? m.trunk + k : a && a.length < 6 ? a : /^\d+$/.test(k) ? k : "", name:n, city:a && a.length > 5 ? a : ""}))) : ix.codes.map(([k, n, c]) => ({mode:k.length > 2 ? 3 : 2, k, code:m.trunk + k, name:n, city:c})); };
const hit = (m, x, r) => ({m, code:x.code, name:x.name, city:x.city, url:href(m, x.mode, "&find=" + encodeURIComponent(m.cc ? m.trunk + x.k : x.name)), r});
function search(t) {
  const out = []; t = t.trim(); if (!t) return null;
  const road = /^(i|is|interstate|us|n|r|route|hwy|highway)?[\s-]*(\d{1,3})$/i.exec(t), kind = road && {i:"is", is:"is", interstate:"is", us:"us", n:"n", r:"r"}[(road[1] || "").toLowerCase()]; // I-80, US 50, N1, R62
  if (road) for (const m of CAT.maps) if (m.cat === "highways") for (const x of things(m)) if (x.k === road[2] && (!kind || x.mode === kind || kind === "r" && x.mode === "r3")) out.push(hit(m, x, road[1] ? -1 : 2));
  if (/\d/.test(t) && !/[a-z]/i.test(t)) {
    let d = t.replace(/\D/g, ""); const intl = /^\s*(\+|00)/.test(t); if (/^\s*00/.test(t)) d = d.slice(2);
    for (const m of CAT.maps.filter(m => m.cc)) {
      let x = d; if (intl) { if (!d.startsWith(m.cc)) { if (m.cc.startsWith(d)) out.push({m, code:"+" + m.cc, name:"All codes", url:m.page}); continue; } x = d.slice(m.cc.length); if (m.cc === "54") x = x.replace(/^9/, ""); if (!x) { out.push({m, code:"+" + m.cc, name:"All codes", url:m.page}); continue; } }
      x = x.replace(/^0/, ""); if (!x) continue; const cs = things(m);
      const full = cs.filter(c => x.startsWith(c.k)).sort((a, b) => b.k.length - a.k.length).slice(0, 1), part = full.length ? [] : cs.filter(c => c.k.startsWith(x)).slice(0, 5);
      for (const c of [...full, ...part]) out.push(hit(m, c, full.length ? 0 : 1));
    }
  } else if (!road) {
    const f = fold(t), rank = s => { s = fold(s || ""); return s.startsWith(f) ? 0 : s.split(/[\s(,-]+/).some((w, i, a) => a.slice(i).join(" ").startsWith(f)) ? 1 : 9; };
    for (const m of CAT.maps) {
      if (rank(m.country) < 9) out.push({m, code:m.cc ? "+" + m.cc : "", name:`${m.country}: ${m.topic.toLowerCase()}`, url:m.page, r:-1});
      for (const x of things(m)) { const abbr = !m.cc && x.code && fold(x.code) === f, r = abbr ? -.5 : Math.min(rank(x.name), rank(x.city)); if (r < 9) out.push(hit(m, x, r + x.k.length / 10 * !!m.cc)); }
    }
  }
  return out.sort((a, b) => (a.r || 0) - (b.r || 0)).slice(0, 8); // a complete code before one that only starts the same
}
let at = -1;
function hits() {
  const r = search($("#q").value), ul = $("#hits"); at = r?.length ? 0 : -1; ul.hidden = !r; $("#q").setAttribute("aria-expanded", !!r); $("#q").removeAttribute("aria-activedescendant"); if (!r) return;
  ul.innerHTML = r.length ? r.map((x, i) => `<li role="option" id="h${i}" aria-selected="${!i}"><a href="${x.url}" tabindex="-1"><span class="code">${x.code}</span><span>${esc(x.name)}${x.city && x.city !== x.name ? ` <span class="soft">${esc(x.city)}</span>` : ""}</span><span class="small soft">${esc(x.m.country)}</span></a></li>`).join("") : `<li><p class="soft">Nothing found. Try a state, a bigger town or the first digits of a number.</p></li>`;
  if (r.length) $("#q").setAttribute("aria-activedescendant", "h0");
}
$("#q").addEventListener("input", hits); $("#q").addEventListener("focus", hits);
$("#q").addEventListener("keydown", e => {
  const li = [...document.querySelectorAll("#hits [role=option]")]; if (e.key === "Escape") { $("#hits").hidden = true; $("#q").setAttribute("aria-expanded", false); return; } if (!li.length || $("#hits").hidden) return;
  if (e.key === "Enter") { e.preventDefault(); li[at].querySelector("a").click(); return; } const d = {ArrowDown:1, ArrowUp:-1}[e.key]; if (!d) return; e.preventDefault(); at = (at + d + li.length) % li.length; li.forEach((x, i) => x.setAttribute("aria-selected", i === at)); $("#q").setAttribute("aria-activedescendant", "h" + at); li[at].scrollIntoView({block:"nearest"});
});
addEventListener("click", e => { if (!e.target.closest(".search")) { $("#hits").hidden = true; $("#q").setAttribute("aria-expanded", false); } });

$("#reset").onclick = () => {
  if (!confirm("Delete all progress and best times of every map? This cannot be undone.")) return;
  try { for (const m of CAT.maps) for (const k of ["levels", "seen", "best", "right"]) localStorage.removeItem(m.store + "." + k); localStorage.removeItem("learn.log"); localStorage.removeItem("learn.last"); } catch {} render();
};
function render() { today(); sections(); }
Promise.all(CAT.maps.map(m => new Promise(r => { const s = document.createElement("script"); s.src = `learn/index/${m.key}.js?v=3`; s.onload = s.onerror = r; document.head.append(s); }))).then(() => { render(); if ($("#q").value) hits(); if (location.hash) document.querySelector(location.hash)?.scrollIntoView(); document.body.dataset.ready = 1; });
addEventListener("pageshow", e => e.persisted && render()); addEventListener("storage", render);
