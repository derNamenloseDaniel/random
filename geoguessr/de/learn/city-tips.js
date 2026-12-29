/* made by learn/tools/translate.js from learn/city-tips.js and learn/tools/de/, do not edit */
/* What is worth knowing about a town, in the bubble of tips.js: population, phone code, what it is the capital of and what it is known for.
   Shown when the mouse rests on a town on the map or on its name in a text. Not during a quiz or an exercise: it would give the answer away.
   data-cities of the script tag: the file in learn/cities/, loaded with the first town. Built by tools/city_facts.py: name|x|y|population|phone code|capital of|known for */
"use strict";
(() => {
  const me = document.currentScript, file = me.src.replace(/\/\w\w\/learn\//, "/learn/").replace(/city-tips\.js.*/, "cities/") + me.dataset.cities, lang = document.documentElement.lang || "en", at = lang === "de" ? 1 : 0;
  /* what a town is the capital of, always with the kind of area: "Capital: Santa Fe" was read as the capital of the country */
  const OF = {country:n => `Hauptstadt des Landes ${n}`, province:n => `Hauptstadt der Provinz ${n}`, state:n => `Hauptstadt des Bundesstaats ${n}`, land:n => `Hauptstadt des Bundeslands ${n}`, canton:n => `Hauptstadt des Kantons ${n}`, prefecture:n => `Hauptstadt der Präfektur ${n}`, region:n => `Hauptstadt der Region ${n}`, department:n => `Hauptstadt des Départements ${n}`, territory:n => `Hauptstadt des Territoriums ${n}`, kabupaten:n => `Hauptstadt des Kabupaten ${n}`};
  const LANDS = /^((the )?(Peru|Argentina|Brazil|Mexico|Vietnam|USA|Canada|Germany|Austria|Switzerland|Indonesia|Philippines|India|Japan|Spain|Russia|Norway|Ireland|UK|Poland|Finland|Thailand|Turkey|France|Italy|Bangladesh|Nepal|Bhutan|Pakistan|Sri Lanka)$|South Africa)/, KINDS = [[/argentina|africa|vietnam|canada|spain|philippines|indonesia/, "province"], [/brazil|mexico|usa|india/, "state"], [/austria|germany/, "land"], [/switzerland/, "canton"], [/japan/, "prefecture"], [/france/, "department"], [/peru/, "region"]], KIND = KINDS.find(k => k[0].test(me.dataset.cities))?.[1] || "country";
  const CITY = /^(Distrito Federal|Mexico City|Hà Nội|Hải Phòng|Đà Nẵng|Cần Thơ|Hồ Chí Minh City|Rest of Assam|Barak Valley)$/, TERR = /^(Yukon|Northwest Territories|Nunavut|Andaman Islands)$/, REGION = /^(Metro Manila|Galicia|Extremadura|Canarias)$/, PERU = /^(Arequipa|Cajamarca|Callao|Cusco|Huancavelica|Huánuco|Ica|Pasco|Piura|Puno|Tacna|Tumbes)$/; // CITY: a city that is an area of its own, not the capital of one, and two parts of a state. PERU: regions without a province in the same line
  const caps = (en = "", de = en) => { // -> [[kind, name], ...], the names in the language of the page
    if (!en) return []; const parts = s => s.split(/, | and (?=South Africa)| und (?=Südafrika)/), E = parts(en), N = at ? parts(de) : E, own = E.filter(n => KIND !== "country" && !LANDS.test(n)).length; let i = 0;
    return E.flatMap((n, j) => { if (/ \(capital\)$/.test(n) && E.includes(n.slice(0, -10))) return []; if (KIND === "country" || LANDS.test(n)) return [["country", N[j]]]; const first = !i++; if (CITY.test(n)) return []; if (/ \(kabupaten\)$/.test(n)) return [["kabupaten", N[j].replace(/^Kabupaten | \(kabupaten\)$/gi, "")]];
      return [[TERR.test(n) ? "territory" : REGION.test(n) || own > 1 && first && !E.some(q => REGION.test(q)) && /spain|france/.test(file) ? "region" : KIND === "region" && (own > 1 ? !first : !PERU.test(n)) ? "province" : KIND, N[j].replace(/^State of /, "")]]; });
  };
  const REST = 260, safe = s => s.replace(/[&<>"]/g, c => `&#${c.charCodeAt(0)};`); let all = null, wait = 0, box = null, last = null, ref = null;
  const load = () => all ||= new Promise(done => {
    const s = document.createElement("script"); s.src = file; s.onerror = () => done(new Map()); s.onload = () => {
      const m = new Map(); for (const l of window.LEARN_CITIES.split("\n")) { const [n, x, y, pop, code, cap = "", known = ""] = l.split("|"), t = {n, x:+x, y:+y, pop:+pop, code, cap:caps(...cap.split("~")), known:known.split("~")[at]}; if (m.has(n)) m.get(n).push(t); else m.set(n, [t]); } done(m); }; if (window.LEARN_CITIES) s.onload(); else document.head.append(s); }); // a page with one file for each country has loaded it already
  const far = (t, p) => Math.hypot(t.x - p[0], t.y - p[1]), near = (l, p) => !l ? null : p ? l.reduce((a, b) => far(a, p) <= far(b, p) ? a : b) : l[0]; // the biggest one comes first
  const people = n => n >= 1e6 ? new Intl.NumberFormat(lang, {notation:"compact", compactDisplay:"long", maximumSignificantDigits:3}).format(n) : n.toLocaleString(lang);
  const html = (t, n = t.n) => [`<b>${safe(n)}</b>`, t.pop && `${people(t.pop)} Einwohner`, t.code && (t.code[0] === "+" ? `Ländervorwahl ${t.code}` : `Vorwahl ${t.code}`), ...t.cap.map(([k, n]) => OF[k](safe(n))), t.known && `Bekannt für: ${safe(t.known)}`].filter(Boolean).map(s => `<span>${s}</span>`).join("");
  const busy = () => document.body.classList.contains("quiz"), inside = (r, x, y, d = 2) => x > r.left - d && x < r.right + d && y > r.top - d && y < r.bottom + d;
  function under(svg, x, y) { // the town at this point of a map: its name or its dot
    const k = svg.querySelector("path[data-k],path.r,.areas path")?.getScreenCTM(); if (!k) return null; const map = r => [((r.left + r.right) / 2 - k.e) / k.a, ((r.top + r.bottom) / 2 - k.f) / k.d]; let hit = null;
    for (const e of svg.querySelectorAll("text.town,text.b-city")) { const r = e.getBoundingClientRect(); if (r.width && inside(r, x, y, 0) && e.checkVisibility()) hit = {r, name:e.dataset.n || e.textContent, p:map(r), reach:(r.width / 2 + 26) / k.a}; }
    const dots = [...svg.querySelectorAll("circle.dot,circle.b-dot")].map(e => [e, e.getBoundingClientRect()]).filter(([e, r]) => r.width && e.checkVisibility());
    if (hit) { for (const [, r] of dots) if (inside(hit.r, (r.left + r.right) / 2, (r.top + r.bottom) / 2, 18)) (hit.dots ||= []).push(map(r)); hit.near = 3 / k.a; } else for (const [, r] of dots) if (inside(r, x, y, 3)) hit = {r, p:map(r), reach:3 / k.a};
    return hit;
  }
  const find = (m, h) => { // same name: the nearest one. A dot, or a name that is written differently on the map: the town at this dot
    const t = h.name && near(m.get(h.name), h.p); if (t && (!h.reach || far(t, h.p) < h.reach)) return t; if (!h.reach) return t || null;
    let b = null, d = h.name ? h.near : h.reach; for (const p of h.name ? h.dots || [] : [h.p]) for (const l of m.values()) for (const t of l) { const q = far(t, p); if (q < d) { d = q; b = t; } } return b;
  };
  const off = () => { clearTimeout(wait); if (box) { box = null; LEARN_TIP.hide(); } };
  async function open(h) { const m = await load(), t = find(m, h); if (!t || h !== last || busy()) return; box = h.r; LEARN_TIP.show(h.r, html(t, h.name), "city"); }
  addEventListener("pointermove", e => {
    if (e.pointerType === "touch" || ref || box && inside(box, e.clientX, e.clientY)) return; off(); last = null;
    const svg = !e.buttons && !busy() && e.target.closest?.("svg"); if (!svg || !svg.querySelector("text.town,text.b-city,circle.dot")) return;
    wait = setTimeout(() => { const h = !busy() && under(svg, e.clientX, e.clientY); if (h) open(last = h); }, REST);
  }, {passive:true});
  addEventListener("pointerover", e => { // the name of a town in a text
    const r = e.pointerType !== "touch" && e.target.closest?.(".ref-c") || null; if (r === ref) return; off(); last = null; ref = r; if (!r || busy()) return;
    const v = r.dataset.ref, q = v.startsWith("c|") ? v.split("|") : null, n = q ? q[3] : v.slice(v.indexOf("@") + 1), p = q ? [+q[1], +q[2]] : window.LEARN_PLACES?.all[n];
    wait = setTimeout(() => { if (r.isConnected && ref === r) open(last = {r:r.getBoundingClientRect(), name:n, p:Array.isArray(p) ? p : null}); }, REST + 150);
  });
  for (const t of ["pointerdown", "wheel", "keydown"]) addEventListener(t, () => { clearTimeout(wait); box = last = null; }, {capture:true, passive:true}); // the bubble itself closes with these, see tips.js
})();
