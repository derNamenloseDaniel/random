/* made by learn/tools/translate.js from learn/quiz.js and learn/tools/de/, do not edit */
/* Click quiz: study view and timed quiz for areas or roads of one country.
   A page loads data/<key>.js, sets window.LEARN and then loads this file. Format of both: see QUIZ.md. */
"use strict";
let VIEW = window.LEARN_DATA.fit; // the part of the map that is shown at first, a layer can have its own
const C = window.LEARN, D = window.LEARN_DATA, B = D.base || {}, NS = "http://www.w3.org/2000/svg";
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const refs = {link:t => t, text:t => esc(t), row:(k, r, t) => esc(t), town:c => esc(c[0]), items:(fs, t) => esc(t), group:() => "", moved() {}, draw() {}}; // names in texts that show their place on the map: mentions.js
const esc = s => String(s).replace(/[&<>"]/g, c => ({"&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;"}[c]));
const fold = s => String(s).normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/ß/g, "ss").replace(/đ/g, "d").replace(/ø/g, "o").replace(/ł/g, "l").replace(/ı/g, "i");
const el = (n, a, p) => { const e = document.createElementNS(NS, n); for (const k in a) e.setAttribute(k, a[k]); if (p) p.append(e); return e; };
const andList = a => a.length < 2 ? a.join("") : a.slice(0, -1).join(", ") + " und " + a.at(-1);
const Cap = s => s[0].toUpperCase() + s.slice(1), an = s => (/^[aeio]/i.test(s) ? "an " : "a ") + s, clamp = (a, v, b) => Math.max(a, Math.min(b, v));
/* One page for many countries (LEARN_DATA.land = the chosen one, C.lands = all of them by continent, see "One map for many countries" in QUIZ.md): only its items are left, and "everything" is saved under its code */
const LAND = D.land || null, WHOLE = LAND || "all"; if (LAND) { for (const l of C.layers) { const o = D.layers[l.id].items; for (const k in o) if (o[k].g !== LAND) delete o[k]; l.groups = l.groups[LAND] ? {[LAND]:l.groups[LAND]} : {}; } C.layers = C.layers.filter(l => l.groups[LAND]); }
const LANDNAME = LAND ? C.layers[0].groups[LAND].n : "", landPick = () => `<label id="land" title="Land wählen"><span>${esc(LANDNAME)}</span><svg viewBox="0 0 12 8" aria-hidden="true"><path d="M1 1.500 6 6.500l5-5" fill="none" stroke="currentColor" stroke-width="2"/></svg><select aria-label="Land">${C.lands.map(([n, cs]) => `<optgroup label="${esc(n)}">${cs.sort((a, b) => a[1].localeCompare(b[1])).map(([c, n]) => `<option value="${c}"${c === LAND ? " selected" : ""}>${esc(n)}</option>`).join("")}</optgroup>`).join("")}</select></label>`;
/* the search on GeoGuessr. A layer can have words of its own, setLayer() changes them */
let PLAY = "", playBtn = ""; const playWith = words => { PLAY = `https://www.geoguessr.com/maps?search=${encodeURIComponent(words).replace(/%20/g, "+")}&sort=relevance`;
playBtn = `<a class="gg" href="${PLAY}" target="_blank" rel="noopener" title="Auf GeoGuessr nach passenden Karten suchen"><svg viewBox="0 0 24 30" aria-hidden="true"><path d="M12 1C5.900 1 1 5.800 1 11.800 1 19.600 12 29 12 29s11-9.400 11-17.200C23 5.800 18.100 1 12 1z" fill="#e8323c" stroke="#fff" stroke-width="2"/><circle cx="12" cy="11.500" r="4.200" fill="#fff"/></svg>Auf GeoGuessr spielen</a>`; const e = document.querySelector("#do .gg"); if (e) { e.href = PLAY; } }; playWith(C.search);

const filterHelp = () => { // what x means, explained with the example that has one
  const e = C.filter.examples, x = e.find(t => /\dx|x\d/i.test(t)); return `<div id="fhelp" class="small soft">${x ? `<b>x</b> steht für eine beliebige Ziffer: <b>${esc(x)}</b> zeigt ${esc(x.replace(/x/gi, "0")).replace(" ", "&nbsp;")} bis ${esc(x.replace(/x/gi, "9")).replace(" ", "&nbsp;")}.` : ""}</div><div id="fex" role="group" aria-label="Beispiele">${e.map(t => `<button data-t="${esc(t)}">${esc(t)}</button>`).join("")}</div>`;
};

document.body.innerHTML = `
<header>
  <div class="name">${HIST.BRAND}<div class="htop"><h1 style="display:grid">${HIST.headline(C.views)}</h1></div></div>
  ${focusTop}
  ${C.layers.length > 1 ? `<div class="seg" role="group" aria-label="Was lernen">${C.layers.map((l, i) => `<button data-layer="${l.id}" title="${esc(Cap(l.unit[1]))} (${i + 1})">${esc(l.label)}</button>`).join("")}${C.other ? `<a href="${C.other.page}" title="${esc(C.other.title)}"><span>${esc(C.other.label)}</span><span>${esc(C.other.short)}</span></a>` : ""}</div>` : ""}
  <button class="btn main" id="go">${goHTML}</button>
  ${HIST.linkButton}${window.NAV?.button || ""}
</header>
<main>
  <div id="stage">
    <svg id="map" role="group" aria-label="Karte: ${esc(LANDNAME || C.country)}"><g id="view"></g><g class="over"></g></svg>
    <div id="side-r"><div id="hud" hidden></div></div>${LAND ? landPick() : ""}
    <div id="lens" aria-hidden="true" hidden><svg><g></g><g class="over"></g></svg><b></b></div>
    <div id="style"${window.LEARN_GEO ? "" : " hidden"}>${window.LEARN_GEO ? `<button id="vMap" title="Karte umschalten (R)"><svg class="t-code" preserveAspectRatio="xMidYMid slice" aria-hidden="true"></svg><svg class="t-road" preserveAspectRatio="xMidYMid slice" aria-hidden="true"></svg><span></span></button>` : ""}</div>
    <p id="tip" hidden></p>
    <button id="part" title="Alles wieder zeigen (Esc)" hidden><span></span><b aria-hidden="true">×</b></button>
    <button id="unfold" aria-controls="panel" hidden><svg viewBox="0 0 10 16" aria-hidden="true"><path d="M8 2 2 8l6 6" fill="none" stroke="currentColor" stroke-width="2.400" stroke-linecap="round" stroke-linejoin="round"/></svg></button>
    <div id="zoom"><button id="zi" aria-label="Vergrößern">+</button><button id="zo" aria-label="Verkleinern">−</button><button id="zr" aria-label="Ganze Karte zeigen" title="Ganze Karte zeigen (0)">⤢</button></div>
  </div>
  <aside id="panel">
    <section id="prog"><div class="prow"><span id="plater"></span><b id="ph"></b><span class="soft" id="ptext"></span><span id="pruns"></span></div><div class="bar"><i id="pbar"></i></div></section>
    <section id="lookup">${C.filter ? `<label for="find">Straßen filtern</label>` : ""}<div id="fbox"><input id="find" type="search" autocomplete="off" spellcheck="false" role="combobox" aria-expanded="false" aria-controls="hits" aria-autocomplete="list" ${C.filter ? `aria-describedby="fhelp"` : `aria-label="Ort suchen"`} placeholder="${esc(C.placeholder)}">${C.filter ? `<button id="fx" aria-label="Filter löschen" title="Löschen (Esc)" hidden>×</button>` : ""}</div>${C.filter ? filterHelp() : ""}<ul id="hits" role="listbox" aria-label="Treffer" hidden></ul><p class="small soft" id="found" aria-live="polite"></p></section>
    ${C.layers.some(l => l.scope) ? `<div id="svsw" role="group" aria-label="Länder auf der Karte"><button type="button" data-sv="">Alle Länder</button><button type="button" data-sv="1">Nur in GeoGuessr</button></div>` : ""}
    <p id="say"></p><div id="gobox"></div>
    <section id="do">${playBtn}</section>
    <section id="info" aria-live="polite"></section>
    ${C.layers.some(l => l.mapFilter) ? `<section id="mfil"><details><summary><span>Kartenfilter<em></em></span></summary><div></div></details></section>` : ""}
    <section id="more">${/* what helps most comes first: how to read it, then the list, then more of the country */ ""}
      ${C.layers.some(l => l.intro ?? C.intro) ? `<details name="more" id="read"></details>` : ""}
      <details id="codes"><summary id="csum"></summary><div id="chips"></div><p class="small soft" id="cnote"></p><p class="small soft" id="shade" hidden>Je dunkler die Farbe, desto kleiner die letzte Ziffer. 0 ist am hellsten.</p></details>${window.relatedHTML?.(C.key) || ""}
      <details name="more" id="about"><summary>Über diese Karte</summary>${window.linksHTML?.(C.links) || ""}<p class="small soft">${C.about} ${C.layers.some(l => l.ask === "number") ? "Die Nummern im Quiz sind zufällig. " : ""}Der Fortschritt wird in diesem Browser gespeichert. Für weitere Geräte öffne das Profil auf der Startseite.</p></details>
    </section>
  </aside>
  ${/* every option of the map and of the quiz. They wait here until settings.js shows them in its window: a new one is a new line here */ ""}
  <div id="opts" hidden>
    <div id="barerow">${focusBtn}</div>
    ${C.altStyle ? `<label class="ck" id="altrow"><input type="checkbox" id="alt"> Grenzen der ${_de.pl((C.stateWord || (/germany|austria/.test(C.key) ? "Bundesland" : "Bundesstaat")))} hervorheben</label>` : ""}
    <label class="ck" id="blindrow" hidden><input type="checkbox" id="blind" checked> <span>Vorwahlgebiete zeigen</span></label></div>
  <div id="qopts" hidden>
    <label class="ck" id="photorow" hidden><input type="checkbox" id="oPhotos"> <span></span></label>
    <label class="ck" id="namesrow" hidden><input type="checkbox" id="oNames"> <span></span></label>
    <label class="ck" id="cityrow" hidden><input type="checkbox" id="oCities"> Große Städte zeigen</label>
    <label class="ck" id="staterow" hidden><input type="checkbox" id="oStates"> Namen der ${_de.pl((C.stateWord || (/germany|austria/.test(C.key) ? "Bundesland" : "Bundesstaat")))} zeigen</label>
    <label class="ck" id="onerow" hidden><input type="checkbox" id="oOne"> Nur eine Hauptstadt pro Land fragen</label>
    <label class="ck" id="terrrow" hidden><input type="checkbox" id="oTerr"> Auch Gebiete wie Grönland oder Puerto Rico</label>
    <label class="ck"><input type="checkbox" id="oKeep"> Gelöste auf der Karte lassen</label></div>
</main>`;

/* ---- the open layer. An item is named by its key on the map and by its full id <layer>/<key> in the progress and in the quiz ---- */
let tiny = {}, atolls = {}, tinyAt = 0; // the dots, and the zoom they were drawn for
function dots() { if (L.points) { const now = [V.s, shown, Q?.key, narrow()].join(); if (tinyAt === now) return; tinyAt = now; for (const k in tiny) tiny[k].setAttribute("r", ((k === shown && !live() || live() && marked(Q.type) && k === Q.key ? 8 : narrow() ? 4.5 : 5.5) / V.s).toFixed(3)); return; } // places are dots, always of the same size
  const ask = L.dots && live() && marked(Q.type) ? Q.right : [], now = V.s + ask.join(); if (!L.dots || tinyAt === now) return; tinyAt = now; // the asked one is never smaller than 14 px
  for (const k in tiny) { const b = I[k].b, px = I[k].l[0][2] * V.s, big = ask.includes(k) && !I[k].i && Math.max(b[2] - b[0], b[3] - b[1]) * V.s < 14, on = big || px < (narrow() ? 1.4 : 3); tiny[k].style.display = on ? "" : "none"; if (on) tiny[k].setAttribute("r", ((big ? 7 : narrow() ? 3.6 : 5) / V.s).toFixed(3)); }
  for (const k in atolls) { const own = atolls[k], gap = narrow() ? 9 : 13, put = [I[k].i[0]]; I[k].i.forEach((p, i) => { if (!i) return; const on = p[2] * V.s < (narrow() ? 1.4 : 3) && put.every(q => Math.hypot(p[0] - q[0], p[1] - q[1]) * V.s >= gap), e = own[i - 1]; e.style.display = on ? "" : "none"; if (on) { put.push(p); e.setAttribute("r", ((narrow() ? 3 : 4) / V.s).toFixed(3)); } }); } } // every group of islands has its dot, not only the largest island
let base = null /* the real map, drawn when it is opened */, Z = {}, L = null, mode = "", cur = "", I = {}, KS = [], ORD = [], roads = false; // settings and id of the layer; cur = the layer that is drawn; its items, keys, keys in the order of labeling, roads or areas
const full = k => cur + "/" + k, kindOf = f => f.slice(0, f.indexOf("/")), keyOf = f => f.slice(f.indexOf("/") + 1), itemsOf = f => D.layers[kindOf(f)].items, itemOf = f => itemsOf(f)[keyOf(f)];
const TYPES = {high:"Highlight", two:"Eins von zwei", find:"Finden", name:"Benennen", namew:"Benennen, schriftlich", flag:"Flagge", flagw:"Flagge, schriftlich", shape:"Umriss", shapew:"Umriss, geschrieben", abbr:"Kürzel", abbrw:"Kürzel, geschrieben", towns:"Orte"}; let type = "find"; // find: click it on the map, name: the reverse, towns: a road by the towns on it, flag: the country of a flag, shape: the name of an outline, abbr: the state of two letters. ...w: the answer is written (layer option `write`)
const written = t => /w$/.test(t || ""), picked = t => t === "name" || t === "shape" /* four answers to choose from */ || t === "high" /* all of them: the number of a marked area */ || t === "two" /* one of two answers, see `two` of the layer */, marked = t => t === "two" || t === "name" || t === "namew" || t === "high", byFlag = t => t === "flag" || t === "flagw", typed = () => written(Q?.type);
const typesOf = l => (l.modes || (l.ask === "number" ? ["find", "high"] : ["find"])).flatMap(t => l.write && TYPES[t + "w"] ? [t, t + "w"] : [t]).filter(t => TYPES[t] && (t !== "towns" || Object.values(D.layers[l.id].items).some(v => v.via?.length && !v.skip)));
/* Territories (t: the country they belong to) are asked only with the option for it, a click on one counts for its country. sv 2: official Street View, so it comes up in the game */
const never = (v, t = type) => v.t ? !opt.terr || !L?.terr || v.skip > 1 || byFlag(t) && !v.img : v.skip, scoped = l => opt.sv && !!C.layers.find(q => q.id === l).scope;
const idsOf = (l, t = type) => { const o = D.layers[l].items, sv = scoped(l); return Object.keys(o).filter(k => !never(o[k], t) && (!sv || o[k].sv === 2) && (t !== "towns" || o[k].via?.length) && !(opt.one && o[k].of && o[k].on)).map(k => l + "/" + k); }, all = () => idsOf(mode); // everything that can be asked
const ofGroup = g => all().filter(f => itemOf(f).g === g), units = () => L.unit, hintOf = k => byFlag(Q?.type) ? I[k].fh : L.hints?.[k], restOf = k => { const h = hintOf(k), n = I[k].on?.length === 1 && I[I[k].on[0]]?.n; return h && n && h.startsWith(n + ". ") ? h.slice(n.length + 2) : h; }; // where the place stands in front of it already: "Catalunya. Two digits …" without the place

/* ---- saved state: the same as in the other maps ---- */
const load = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } }, save = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} window.Sync?.touch(); };
const store = {get:(k, d) => load(C.id + "." + k, d), set:(k, v) => save(C.id + "." + k, v)};
const url = HIST.asked(), LV = store.get("levels", {}), SEEN = store.get("seen", {}), BEST = store.get("best", {}), opt = Object.assign({keep:true, names:false, photos:true, cities:true, states:true, one:false, sv:!!C.sv, terr:false}, savedOptions(store.get("opt", {})), HIST.shownBy(["keep", "names", "photos", "cities", "states", "one", "sv", "terr"], {sv:!!C.sv, terr:false, one:false})); if (C.daily) Object.assign(opt, {keep:false, names:false, sv:false, terr:false, one:false}); // the quiz of the day (daily-page.js) is the same for everybody
const DAY = 864e5, GAP = [0, 1, 3, 7, 16, 35]; // days until an item is due again, by level
const ownIn = (f, t) => !t || t === "find" || t === "two" ? f : t + ":" + f, own = f => ownIn(f, type); // every type has its own progress: "n/N1", "name:n/N1"
const lv = f => LV[own(f)] || 0, due = f => lv(f) > 0 && Date.now() - (SEEN[own(f)] || 0) >= GAP[Math.min(5, lv(f))] * DAY;
for (const f in LV) SEEN[f] ||= Date.now();
const askedIn = e => { const o = D.layers[e.mode]?.items || {}, l = C.layers.find(q => q.id === e.mode) || {}; return Object.keys(o).filter(k => { const v = o[k]; return (e.set === "all" || v.g === e.set) && !(v.t ? !e.terr || !l.terr || v.skip > 1 || byFlag(e.type) && !v.img : v.skip) && (!e.sv || !l.scope || v.sv === 2) && (e.type !== "towns" || v.via?.length); }).map(k => ownIn(e.mode + "/" + k, e.type)); }; // what a round in the history asked, with its own options
const scoresNow = () => scoresOf(store.get("right", null), LV, C.id, askedIn), RIGHT = scoresNow(); // what was right at the first try when it was last asked: in order and mixed, code map and road map, each on its own. The quiz and "Teach me" share it
const rightOf = (fs, row, road, t = type) => fs.filter(f => RIGHT[scoreAt(row, road)][ownIn(f, t)]).length;
const bestOf = (fs, row, road, t = type) => bestIn(RIGHT, scoreAt(row, road), fs.map(f => ownIn(f, t))); // for the page: once all right stays all right, see bestIn in history.js
function hold(f, row) { // a mistake: what was complete with this item is written down first
  const {sv, terr} = opt, lists = lesson?.test?.keys ? [lesson.test.keys] : []; for (const v of L.scope ? [true, false] : [sv]) for (const w of L.terr ? [true, false] : [terr]) { opt.sv = v; opt.terr = w; lists.push(all(), ofGroup(itemOf(f).g), ...(L.mapFilter || []).flatMap(q => q.options.map(inOption))); } Object.assign(opt, {sv, terr});
  for (const r of lesson ? [false, true] : [onRoad()]) keepBest(RIGHT, scoreAt(row, r), own(f), lists.map(l => l.map(own))); if (!row) { const ov = overall(LV, RIGHT); keepBest(RIGHT, "known", f, lists, k => ov[k] >= 3); }
}
function record(f, right, row, again) { // one answer: score, level, time, daily log. null = right, but with a hint. row: asked in order, which says nothing about the level. again: it was missed before in this round
  if (right === false && !C.daily) hold(f, row); if (!C.daily) for (const r of lesson ? [false, true] : [onRoad()]) if (!r || onRoad()) { const s = RIGHT[scoreAt(row, r)]; if (right === false) delete s[own(f)]; else if (right && !again) s[own(f)] = 1; } if (!C.daily) store.set("right", RIGHT); // a lesson has one score, on the real map it counts for that one too
  if (!row && !C.daily) { LV[own(f)] = right ? Math.min(5, lv(f) + 1) : right === false ? Math.max(0, Math.min(3, lv(f)) - 1) : lv(f); SEEN[own(f)] = Date.now(); store.set("levels", LV); store.set("seen", SEEN); }
  const log = load("learn.log", {}), d = new Date(), t = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; log[t] = (log[t] || 0) + 1; save("learn.log", log);
  if (!C.daily) save("learn.last", type === "find" ? {map:C.key, mode} : {map:C.key, mode, type});
}

/* ---- items: names, codes, pictures ---- */
/* Clue pages (layer option `clues`, see QUIZ.md): the areas are only the map (skip), what is asked are clues. A clue has no shape of its own but `on`, the areas it is found in: each of them is a right answer.
   two: a pair of clues that fit only one area together */
const vsOf = k => I[k]?.vs, rivals = () => live() && Q.type === "two" && vsOf(Q.key) || null, notHere = k => vsOf(k).find(c => c !== I[k].on[0]); // vs: a clue that decides between two countries, each question has its own two answers
const placesOf = ks => new Set([...ks].flatMap(k => I[k].on || [k])), cluesAt = a => Object.keys(I).filter(k => I[k].on && !I[k].two && (I[k].on.includes(a) || L.also?.[k]?.includes(a))).sort((a, b) => I[a].on.length - I[b].on.length), AREA = () => L.clues || L.areas || L.unit, spotOf = k => k && I[k]?.on && !L.clues ? I[k].on[0] : k; // on the map a clue stands for its areas, AREA: what the map consists of, [one, many]
function shapeClues() { for (const k in I) if (I[k].on && !I[k].d) { const a = I[k].on.map(q => I[q]); I[k].d = a.map(v => v.d).join(""); I[k].l = a.map(v => v.l[0]).sort((a, b) => b[2] - a[2]); I[k].b = [Math.min(...a.map(v => v.b[0])), Math.min(...a.map(v => v.b[1])), Math.max(...a.map(v => v.b[2])), Math.max(...a.map(v => v.b[3]))]; } }
/* Indonesian names: the last word says where it lies. In brackets behind it, not in a question and not on the map */
const LIES = {"Barat Daya":"(Südwest)", Barat:"(West)", Timur:"(Ost)", Utara:"(Nord)", Selatan:"(Süd)", Tengah:"(Mitte)", Tenggara:"(Südost)", Pegunungan:"(Hochland)"}, dirOf = n => { const m = LEARN_PAGE.endsWith("-indonesia.html") && /^(?!.*Nusa Tenggara$).+ (Barat Daya|Barat|Timur|Utara|Selatan|Tengah|Tenggara|Pegunungan)$/.exec(n); return m ? ` ${LIES[m[1]]}` : ""; };
const inText = n => !L.points && /^(The(?! (Hague|Gambia|Bahamas|Dalles|Woodlands|Villages)\b)|Around|All around|Both sides|Between|Along|From|((North|South)(east|west)?|East|West|Up|Down)( and (north|south|east|west))? of|D(er|ie|as)|Rund um|Zwischen|Entlang|Von|Vom|Im|Am|An der|Ganz im|Beide Seiten|(Nörd|Süd|(Nord|Süd)?[Öö]st|(Nord|Süd)?[Ww]est)lich( und (nörd|süd|öst|west)lich)?) /.test(n) ? n[0].toLowerCase() + n.slice(1) : n; // a name that is a description, in the middle of a sentence: "23 is the east", "03 ist rund um Celje". A real place keeps its letter: The Hague
const areaList = (ks, max = 6) => ks.length > max ? `<b>${refs.items(ks.map(full), `${ks.length} ${AREA()[1]}`)}</b>` : andList(ks.map(q => `<b>${refs.items([full(q)], inText(I[q].n))}</b>${ks.length < 3 ? dirOf(I[q].n) : ""}`));
const G = k => L.groups[I[k].g] || {n:"", h:210, s:10};
const digits = (k, items = I) => String(items[k].a || k).replace(/^(US|IS|I|N|R|PY)[- ]?(?=\d)/i, "");
const isShield = (l = L) => !!l.shield && (l.ask === "shield" || l.show === "shield"), src = u => !u ? "" : u.startsWith("data:") ? u : "../learn/" + u, pic = k => src(I[k].img), picsOf = k => L.icons && I[k].pics || [I[k].img, ...(I[k].pics || [])], THING = () => L.thing || "Schild", REL = () => L.rel || "von", alsoIn = (k, q) => cur === mode && !!L.also?.[k]?.includes(q); // pics: more pictures of the same item, each question shows one of them. With icons:true in the layer img is only the small picture on the map
const photosOf = k => (cur === mode && L.ask === "image" && window.LEARN_PHOTOS?.[mode]?.[k] || []).filter(p => !p.q), byPhoto = k => opt.photos && photosOf(k).length > 0; // real photos of the item, see learn/data/<key>-photos.js. The quiz asks with them, with the drawing where there is none
/* A photo in two versions, like a license plate: f with the name of the area on it, q without. q is the picture `img` of the item: map, quiz, whatever is asked. f is for what is no secret: the panel of an area, the viewer, the lesson, the introduction */
const named = k => cur === mode && window.LEARN_PHOTOS?.[mode]?.[k]?.find(p => p.q) || null, openPic = k => named(k) ? src(named(k).f) : pic(k), changed = (p, link) => p.q ? link ? ", zugeschnitten" : ", retuschiert" : p.ed ? ", teilweise unscharf gemacht" : "";
const credit = (p, link) => `<figcaption>Foto: ${link ? `<a href="${esc(p.url)}" target="_blank" rel="noopener">${esc(p.by)}</a>, <a href="${esc(p.lu)}" target="_blank" rel="noopener">${esc(p.lic)}</a>` : `${esc(p.by)}, ${esc(p.lic)}`}${changed(p, link)}</figcaption>`, shot = (p, alt, link) => `<figure class="shot${p.q ? " two" : ""}"><img src="../learn/${esc(p.q && !link ? p.q : p.f)}" alt="${esc(alt)}">${credit(p, link)}</figure>`;
const several = k => L.ask === "number" && /^\d+[/–]\d/.test(codeOf(k));
const codeOf = (k, items = I, l = L) => l.ask === "number" && l.show === "abbr" && items[k].a ? items[k].a : l.ask === "number" || l.show === "key" ? k : l.ask === "shield" || l.show === "shield" ? digits(k, items) : items[k].a || ""; // the short text of an item, "" if it has none
const saidCode = k => Q && Q.key === k && Q.code || codeOf(k); // the code that was asked, if an area has several
const label = k => L.ask === "number" ? `${saidCode(k)}, ${inText(I[k].n)}` : I[k].of ? `${I[k].n}, ${I[k].of}` : I[k].n; // how the quiz calls an item
const sameOf = k => I[k].on || (L.ask === "image" || byFlag(Q?.type) || !live()) && cur === mode && L.same?.find(s => s.includes(k))?.filter(q => I[q]) || [k]; // places that share one picture: each of them is a right answer
const sameNote = k => { if (L.clues || I[k].on) return ""; const s = sameOf(k).filter(q => q !== k); return s.length ? `${_de.Gleich((THING()))}: ${s.map(q => refs.items([full(q)], inText(I[q].n))).join(", ")}` : ""; };
/* Number plates of roads as pictures: the item has sign:[[color, text], ...], the first one is on the map and in lists, a question shows any of them */
const PLATE = {o:["#f39200", "#111"], g:["#0a7a3e", "#fff"], y:["#ffd500", "#111"], b:["#1257a8", "#fff"], r:["#c8102e", "#fff"], w:["#fff", "#111"], t:["#fff", "#c8102e"], v:["#7a3f98", "#fff"], d:["#132c6b", "#fff"]};
const plate = ([c, t]) => { const w = 26 + t.length * 21, [a, b] = PLATE[c]; return "data:image/svg+xml," + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="${w * 2}" height="112" viewBox="0 0 ${w} 56"><rect x=".7" y=".7" width="${w - 1.4}" height="54.6" rx="8" fill="${a}" stroke="#0006" stroke-width="1.400"/><rect x="4" y="4" width="${w - 8}" height="48" rx="5.500" fill="none" stroke="${b}" stroke-width="2.200"/><text x="${w / 2}" y="40" text-anchor="middle" textLength="${w - 26}" lengthAdjust="spacingAndGlyphs" font-family="Arial,Helvetica,sans-serif" font-weight="700" font-size="34" fill="${b}">${t}</text></svg>`); };
for (const l of Object.values(D.layers)) for (const v of Object.values(l.items)) if (v.sign) [v.img, ...v.pics] = v.sign.map(plate);
function shield(kind, t) { // road shield, 60 high, centered on 0,0
  const n = String(t).length, x = n > 2 ? 1.22 : 1, f = n > 3 ? 21 : n > 2 ? 25 : 28;
  if (kind === "zan") return `<path d="M0-29.500 30.500-8 20.500 28.500H-20.500L-30.500-8Z" fill="#fff" stroke="#1c2430" stroke-width="1.400" stroke-linejoin="round"/><path d="M0-25.500 26.800-6.600 18 25H-18L-26.800-6.600Z" fill="#0b57ad"/><text y="-13" font-size="12" fill="#ffd400">N</text><text y="8" font-size="${n > 2 ? 24 : 31}" fill="#ffd400">${esc(t)}</text>`; // South Africa: national route
  if (kind === "zar") return (n > 2 ? `<rect x="-36" y="-29" width="72" height="58" rx="7" fill="#fff" stroke="#1c2430" stroke-width="1.400"/><rect x="-32.500" y="-25.500" width="65" height="51" rx="4.500" fill="#00743a"/>` : `<path d="M0-31 39 0 0 31-39 0Z" fill="#fff" stroke="#1c2430" stroke-width="1.400" stroke-linejoin="round"/><path d="M0-27.200 34.200 0 0 27.200-34.200 0Z" fill="#00743a"/>`) + `<text y="-15" font-size="${n > 2 ? 13 : 10}" fill="#ffe000">R</text><text y="4" dy="${n > 2 ? 4 : 0}" font-size="${n > 3 ? 22 : n > 2 ? 29 : 28}" fill="#ffe000">${esc(t)}</text>`; // provincial route: a diamond, regional route with three digits: a rectangle
  if (kind === "no") { const g = /^e/i.test(t) || C.green?.includes(String(t)), w = 31 * broad(String(t), kind); return `<rect x="${-w + .5}" y="-30.500" width="${2 * w - 1}" height="61" rx="8" fill="${g ? "#fff" : "#111"}"/><rect x="${-w + 3}" y="-28" width="${2 * w - 6}" height="56" rx="6" fill="${g ? "#00704a" : "#fff"}"/><text y="1" font-size="34" fill="${g ? "#fff" : "#111"}">${esc(t)}</text>`; } // Norway: E roads and national roads green, county roads white
  if (kind === "ec") return `<g transform="scale(1.100 1) translate(-30 -30)"><path d="M9 1.500C15 6 23 6 30 2 37 6 45 6 51 1.500 57 9 60 18 59 28 57.500 43 45 53 30 59 15 53 2.500 43 1 28 0 18 3 9 9 1.500Z" fill="#fff" stroke="#111" stroke-width="1.200"/><path d="M5 18.500C4 21 3.800 25 4 28 5.500 41 16 50 30 55.600 44 50 54.500 41 56 28 56.200 25 56 21 55 18.500Z" fill="#003f87"/><path d="M5.700 15.500C6.800 11.600 8.200 8.300 10 5.600 16.500 9 23.500 8.900 30 5.500 36.500 8.900 43.500 9 50 5.600 51.800 8.300 53.200 11.600 54.300 15.500Z" fill="#af1e2d"/></g><text y="6" font-size="${n > 3 ? 17.500 : 22}" fill="#fff">${esc(t)}</text>`; // Ecuador: main road, blue below red. Side roads are green there
  if (kind === "py") return `<path d="M-24-30.500H24Q27.500-30.500 27.500-27V12.500L0 30.500-27.500 12.500V-27Q-27.500-30.500-24-30.500Z" fill="#fff" stroke="#111" stroke-width="2.400" stroke-linejoin="round"/><path d="M1.500-29.300H24Q26.300-29.300 26.300-27V-25H1.500Z" fill="#d52b1e"/><path d="M1.500-20.700H26.300V-16.500H1.500Z" fill="#0038a8"/><path d="M-27.500-15.500H27.500M.5-30V-15.500" stroke="#111" stroke-width="2"/><text x="-13" y="-22.500" font-size="13" fill="#111">PY</text><text y="3" font-size="27" fill="#111">${esc(t)}</text>`; // Paraguay: PY and the flag on top
  return kind === "us"
    ? `<g transform="scale(${x} 1) translate(-30 -30)"><path d="M30 5C24 9 15 8 10 3L3 11C7 17 6 22 4 29 0 42 9 51 20 53 25 54 28 55 30 58 32 55 35 54 40 53 51 51 60 42 56 29 54 22 53 17 57 11L50 3C45 8 36 9 30 5Z" fill="#fff" stroke="#111" stroke-width="3.500" stroke-linejoin="round"/></g><text y="1" font-size="${f}" fill="#111">${esc(t)}</text>`
    : `<g transform="scale(${x} 1) translate(-30 -30)"><path d="M9 1.500C15 6 23 6 30 2 37 6 45 6 51 1.500 57 9 60 18 59 28 57.500 43 45 53 30 59 15 53 2.500 43 1 28 0 18 3 9 9 1.500Z" fill="#fff" stroke="#1d2a44" stroke-width="1.200"/><path d="M5 18.500C4 21 3.800 25 4 28 5.500 41 16 50 30 55.600 44 50 54.500 41 56 28 56.200 25 56 21 55 18.500Z" fill="#1f4fa3"/><path d="M5.700 15.500C6.800 11.600 8.200 8.300 10 5.600 16.500 9 23.500 8.900 30 5.500 36.500 8.900 43.500 9 50 5.600 51.800 8.300 53.200 11.600 54.300 15.500Z" fill="#c4232f"/></g><text y="6" font-size="${f - 1}" fill="#fff">${esc(t)}</text>`;
}
const ROAD = {is:"Interstate ", us:"U.S. Route ", zan:"Route N", zar:"Route R", no:"Straße ", ec:"Straße ", py:"Straße PY"};
const broad = (t, kind = L.shield) => kind === "no" ? .5 + t.length * .33 : kind === "ec" ? 1.1 : kind === "py" ? .9 : t.length > 2 ? 1.22 : kind === "zar" ? 1.3 : 1; // width of a shield : its height
const shieldIcon = (kind, t, h) => { const w = kind === "no" ? 62 * broad(String(t), kind) : kind === "ec" ? 68 : kind === "py" ? 58 : String(t).length > 2 ? 76 : kind === "zar" ? 80 : 63; return `<svg class="shield" viewBox="${-w / 2} -31 ${w} 62" width="${(h * w / 62).toFixed(1)}" height="${h}" role="img" aria-label="${ROAD[kind]}${esc(t)}">${shield(kind, t)}</svg>`; };
const aspect = {}; let pictures = 0; // width / height of the pictures, known once they are loaded; pictures counts them
function loadPictures() { for (const k of KS) { const u = I[k].img; if (!u || aspect[u]) continue; const i = new Image(); i.onload = () => { aspect[u] = i.naturalWidth / i.naturalHeight || 1; pictures++; frame(); }; aspect[u] = 1; i.src = src(u); } }

/* ---- colors: hue and saturation of the group, the shade keeps neighbors apart ---- */
const dark = matchMedia("(prefers-color-scheme:dark)"), calm = {less:matchMedia("(prefers-reduced-motion:reduce)"), get matches() { return this.less.matches || document.body.classList.contains("still"); }}; // the map jumps instead of flying
const shade = (k, l) => { const g = L.tints?.[C.sv && scoped(mode) && I[k].sv !== 2 ? 0 : I[k][L.by] ?? 0] || G(k); return `hsl(${g.h} ${g.s}% ${Math.min(l + (g.l || 0), 92)}%)`; }, byDigit = d => (dark.matches ? 40 : 44) + (dark.matches ? 38 : 40) / 9 * ((+d + 9) % 10), area = k => L.shade === "digit" ? byDigit(String(k).at(-1)) : 61 + (I[k].c || 0) * 7 - (dark.matches ? 6 : 0); // shade "digit": the last digit, 1 is the darkest, then 9 and 0 the lightest
const tint = k => shade(k, roads ? (dark.matches ? 58 : 44) + (I[k].c || 0) * 5 : area(k)), paper = k => shade(k, roads ? 70 : area(k)), inkOn = k => roads || area(k) > 57 || light(paper(k)) > .2 ? "" : "#fff"; // paper: behind text, inkOn: the color of that text, whichever is easier to read
function light(hsl) { const [h, s, l] = hsl.match(/[\d.]+/g).map(Number), f = n => { const q = (n + h / 30) % 12, v = l / 100 - s / 100 * Math.min(l, 100 - l) / 100 * Math.max(-1, Math.min(q - 3, 9 - q, 1)); return v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }; return .2126 * f(0) + .7152 * f(8) + .0722 * f(4); }

/* ---- shapes ---- */
const ringsOf = d => (d || "").split("M").filter(Boolean).map(r => { const v = r.match(/-?[\d.]+/g).map(Number), o = []; for (let i = 0; i + 1 < v.length; i += 2) o.push([v[i], v[i + 1]]); return o; });
const memos = [], memo = f => { const m = new Map(); memos.push(m); return k => { const q = full(k); if (!m.has(q)) m.set(q, f(k)); return m.get(q); }; };
const boxOf = ps => ps.reduce((b, [x, y]) => [Math.min(b[0], x), Math.min(b[1], y), Math.max(b[2], x), Math.max(b[3], y)], [1e9, 1e9, -1e9, -1e9]);
const areaOf = r => { let a = 0; for (let i = 0, j = r.length - 1; i < r.length; j = i++) a += (r[j][0] - r[i][0]) * (r[j][1] + r[i][1]); return Math.abs(a / 2); };
const rings = memo(k => ringsOf(I[k].d || I[k].line));
const core = memo(k => { if (roads || I[k].vb || I[k].i) return I[k].vb || I[k].b; const a = rings(k).map(r => [areaOf(r), r]), m = Math.max(...a.map(q => q[0])); return boxOf(a.filter(q => q[0] >= m * .1).flatMap(q => q[1])); }); // bounds without small far-away islands
const STEP = [0, .2, .4, .6, .8, 1, 1.25, 1.5];
const chords = memo(k => { // free width to the left and right of the label point, for text up to 2 * STEP[i] * r high
  const [x, y, r] = I[k].l[0], o = []; let a = 1e9, b = 1e9;
  for (const q of STEP) {
    for (const yy of q ? [y - q * r, y + q * r] : [y]) {
      let l = 0, m = 0, left = 1e9, right = 1e9;
      for (const p of rings(k)) for (let i = 0, j = p.length - 1; i < p.length; j = i++) if ((p[i][1] > yy) !== (p[j][1] > yy)) { const c = p[j][0] + (yy - p[j][1]) / (p[i][1] - p[j][1]) * (p[i][0] - p[j][0]) - x; if (c < 0) { l++; left = Math.min(left, -c); } else { m++; right = Math.min(right, c); } }
      if (l % 2 && m % 2) { a = Math.min(a, left); b = Math.min(b, right); } else a = b = 0;
    }
    o.push([a, b]);
  }
  return o;
});
const spots = memo(k => { // where the shield of a road may stand: the label points first, then halves, quarters, ... of its longest line
  const line = rings(k).reduce((a, b) => b.length > a.length ? b : a), at = [0]; for (let i = 1; i < line.length; i++) at.push(at[i - 1] + Math.hypot(line[i][0] - line[i - 1][0], line[i][1] - line[i - 1][1]));
  const len = at.at(-1), o = I[k].l.map(p => [p[0], p[1]]);
  for (let n = 2; len / n > 6 && n <= 64; n *= 2) for (let j = 1; j < n; j += 2) { const t = len * j / n; let i = 1; while (i < at.length - 1 && at[i] < t) i++; const f = (t - at[i - 1]) / (at[i] - at[i - 1] || 1); o.push([line[i - 1][0] + (line[i][0] - line[i - 1][0]) * f, line[i - 1][1] + (line[i][1] - line[i - 1][1]) * f]); }
  return o;
});
const outer = () => { // the outer border of all areas together: the lines that belong to one area only
  const n = new Map(), name = (p, q) => { const a = p.join(), b = q.join(); return a < b ? a + " " + b : b + " " + a; }, each = f => { for (const k of KS) for (const r of rings(k)) f(r); }; let d = "";
  each(r => r.forEach((p, i) => { const q = name(p, r[(i + 1) % r.length]); n.set(q, (n.get(q) || 0) + 1); }));
  const parts = [], at = {}, root = i => { while (parts[i].up !== i) i = parts[i].up; return i; }; // lines that touch each other are one part. A tiny part that is no island is only a sliver between two areas
  each(r => { let l = null, one = r.every((p, i) => { const q = r[(i + 1) % r.length]; return p.join() === q.join() || n.get(name(p, q)) === 1; }); r.forEach((p, i) => { const q = r[(i + 1) % r.length]; if (p.join() === q.join()) return; if (n.get(name(p, q)) !== 1) { l = null; return; } if (!l) parts.push({l:l = [p], up:parts.length, one}); l.push(q); }); });
  parts.forEach((p, i) => { for (const e of p.l) { const k = e.join(); if (k in at) parts[root(i)].up = root(at[k]); else at[k] = i; } }); const all = {}; parts.forEach((p, i) => { const g = all[root(i)] ||= {pts:[], one:false}; g.pts.push(...p.l); g.one ||= p.one; });
  parts.forEach((p, i) => { const g = all[root(i)], b = g.b ||= boxOf(g.pts); if (g.one || Math.hypot(b[2] - b[0], b[3] - b[1]) > (VIEW[2] - VIEW[0]) * .03) d += "M" + p.l.join("L"); }); return d;
};
const longOf = memo(k => rings(k).reduce((s, r) => s + r.reduce((t, p, i) => i ? t + Math.hypot(p[0] - r[i - 1][0], p[1] - r[i - 1][1]) : 0, 0), 0));
const roadDist = (k, x, y, max) => distTo(I[k].b, rings(k), x, y, max);
function distTo(b, lines, x, y, max) { // distance from a point to a road in map units
  if (x < b[0] - max || x > b[2] + max || y < b[1] - max || y > b[3] + max) return 1e9; let m = 1e18;
  for (const r of lines) for (let i = 1; i < r.length; i++) { const p = r[i - 1], q = r[i], dx = q[0] - p[0], dy = q[1] - p[1], t = clamp(0, ((x - p[0]) * dx + (y - p[1]) * dy) / (dx * dx + dy * dy || 1), 1), u = p[0] + t * dx - x, v = p[1] + t * dy - y; m = Math.min(m, u * u + v * v); }
  return Math.sqrt(m);
}

/* ---- the map and the zoom window are drawn the same way: shapes in map units, on top of them everything with a constant size, in pixels ---- */
const map = $("#map"), view = $("#view"), glide = Glide(map, () => paint());
let V = {x:0, y:0, s:1}, E = {}, looks = 0; // the view, the path of every item, number of the last change of colors
const pane = (svg, view) => ({svg, view, over:svg.querySelector(".over"), pool:new Map(), boxes:[], t:{x:0, y:0, s:1}, w:1, h:1}), main = pane(map, view), lens = pane($("#lens svg"), $("#lens g"));
for (const p of [main, lens]) { p.gR = el("g", {}, p.over); /* rings: below the names, a ring must not cover one */ p.gL = el("g", {}, p.over); p.gT = el("g", {}, p.over); }
let picker = null; const picking = () => !!picker?.on; // choosing a quiz (picker.js): the map shows what a choice contains
let lesson = null; // an open lesson (teach.js): it decides what the map shows and what a click means
const live = () => !!Q && !Q.over, asking = () => live() || !!lesson?.test, isPure = () => bare && !live() && !onRoad() && !picking(); // focus mode: nothing happens when an area is pointed at, only a search shows its place
const GEO = window.LEARN_GEO; let street = !!GEO && (url.has("view") ? url.get("view") === "road" : store.get("road", false)), blind = false; // road map like in the game: roads, rivers, cities, borders of states. blind: without the areas, always so in the quiz
let hard = !!GEO && store.get("lessonroad", false); const onRoad = () => !roads && (lesson ? lesson.test ? hard : lesson.real : street); // hard: the exercises of the lesson use the real map, lesson.real: a slide shows it
const AREAMAP = C.areaMap ? C.areaMap : C.layers[0].clues ? Cap(C.layers[0].clues[0]) + "karte" : C.layers[0].ask === "name" ? Cap(C.layers[0].unit[0]).replace("Bundesstaat", "Staaten") + "karte" : C.layers[0].ask === "image" ? "Schilderkarte" : "Lernkarte";
function roadMap(g, small) { // what is under the areas
  const add = (d, c) => d && el("path", {d, class:c}, g), all = GEO.roads.map(r => r[1]).join(""); add((GEO.land || "") + (B.land || ""), "b-out"); add(B.borders || GEO.borders, "b-nb"); add(B.own || Object.values(D.layers[C.landLayer || C.layers[0].id].items).map(v => v.d).join(""), "b-in"); add(GEO.lakes, "b-lake"); add(GEO.rivers.map(r => r[1]).join(""), "b-riv"); add(GEO.lines || B.lines, "b-prov"); if (!small) add(all, "b-case"); add(all, "b-road");
}
let alt = !!C.altStyle && store.get("borders", true), bare = store.get("bare", false), folded = bare && !url.has("find"), hl = [], marks = null, landPath = null; // folded: the side panel is closed in focus mode

const size = k => (I[k].b[2] - I[k].b[0]) * (I[k].b[3] - I[k].b[1]);
function use(l) { // draws the data of a layer
  cur = l; I = D.layers[l].items; KS = Object.keys(I).filter(k => !I[k].on); shapeClues(); roads = KS.some(k => I[k].line); hov = null;
  ORD = roads ? [...KS].sort((a, b) => longOf(a) - longOf(b)) : [...KS].sort((a, b) => I[b].l[0][2] - I[a].l[0][2]); // roads: short ones have the fewest places for a shield. Areas: the big ones first
  solid = (L.points && B.own ? ringsOf(B.own).flat() : KS.flatMap(k => rings(k).flat())).filter(([x, y], i) => i % 3 === 0 && x >= VIEW[0] && x <= VIEW[2] && y >= VIEW[1] && y <= VIEW[3]);
  view.textContent = main.gR.textContent = main.gL.textContent = main.gT.textContent = lens.gL.textContent = lens.gT.textContent = ""; main.pool.clear(); lens.pool.clear(); main.sig = lens.sig = lens.drawn = main.top = lens.top = main.rings = ""; E = {}; Z = {};
  document.body.classList.toggle("roads", roads); document.body.classList.toggle("many", KS.length > 150); document.body.classList.toggle("points", !!L.points);
  { const d = B.land || GEO?.land; landPath = d ? el("path", {d, class:"land"}, view) : null; } if (B.own) { landPath = el("path", {d:B.own, class:"home"}, view); if (GEO?.lakes) el("path", {d:GEO.lakes, class:"pond"}, view); } /* own: the country itself, when its items are only places in it */ { const d = B.borders || GEO?.borders; if (d) el("path", {d, class:"nb"}, view); } if (roads && B.lines) el("path", {d:B.lines, class:"lines"}, view);
  base = GEO && !roads ? el("g", {class:"base"}, view) : null; if (!roads) { const g = el("g", {class:"zones"}, view); for (const k of KS) if (I[k].z) Z[k] = el("path", {d:I[k].z, "data-k":k}, g); } /* the sea around small islands belongs to them */ const g = el("g", {class:roads ? "net" : "areas"}, view); if (roads) el("path", {d:KS.map(k => I[k].line).join(""), class:"case"}, g);
  if (!L.points) for (const k of [...KS].sort((a, b) => size(b) - size(a))) E[k] = el("path", {d:I[k].d || I[k].line, class:"r", "data-k":k}, g); // small ones on top
  tiny = {}; atolls = {}; if (L.dots) for (const k of KS) if (I[k].i?.length > 1) atolls[k] = I[k].i.slice(1).map(([cx, cy]) => el("circle", {cx, cy, class:"r tiny", "data-k":k}, g)); if (L.dots) for (const k of KS) tiny[k] = el("circle", {cx:I[k].l[0][0], cy:I[k].l[0][1], class:"r tiny", "data-k":k}, g); if (L.points) Object.assign(E, tiny); tinyAt = 0; // layer option `dots`: what is too small to see is a dot of the same size at every zoom
  trace();
  if (!roads && B.lines) el("path", {d:B.lines, class:"lines top"}, view); if (C.altStyle && !roads) el("path", {d:outer(), class:"coast"}, view);
  marks = el("g", {}, view); drawFilter(); hl = ["back", "front", "core"].map(c => el("path", {class:"hl " + c}, view)); restyle(); frame();
  sizeNumbers();
}
function swapMap(m) { // quiz of the day: the next question is on another map. The areas and what lies under them are exchanged, everything around the map stays
  D.layers[mode].items = m.items; for (const o of [...memos, lines]) o.clear(); /* the same letters are another area there */ for (const k in B) delete B[k]; Object.assign(B, m.base); VIEW = m.fit; Object.assign(Q, {flash:null, wrong:null, right:[], at:null}); hov = pinned = shown = null; use(mode); lens.key = ""; loadPictures(); fit(undefined, true);
}
const wayRows = g => g.ways ? `<ul class="ways">${g.ways.map(w => `<li>${wayNums(w[0].split(" ").filter(k => I[k]), tint, (k, a) => `<button type="button" class="wn" data-peek="${k}" ${a}>${esc(codeOf(k))}</button>`)}${refs.text(w[1])}</li>`).join("")}</ul>` : "";
const waysOf = g => (L.groups[g]?.ways || []).map(w => w[0].split(" ").filter(k => I[k])); // how to walk through a group: [["42 43 44", "text"], ...]
/* the page was opened with a part (?set=europe): the map shows this part, all others step back, until the player closes it, opens a place outside of it or goes to another view */
let parted = false; const partOn = () => parted && !Q && !lesson && !picking() && !!L.groups[setId], partMemo = {}, partKeys = () => { if (partMemo.ks !== KS || partMemo.set !== setId) Object.assign(partMemo, {ks:KS, set:setId, keys:L.clues ? placesOf(ofGroup(setId).filter(f => kindOf(f) === mode).map(keyOf)) : new Set(KS.filter(k => I[k].g === setId))}); return partMemo.keys; }, partBox = () => partOn() ? nearBy(L.clues ? partKeys() : new Set(ofGroup(setId).map(keyOf))) : undefined;
function wholeMap(still) { if (!parted) return; parted = false; setId = "all"; HIST.follow(); restyle(); lens.key = ""; if (still) frame(); else fit(); }
let gameKeys = {}; const inGame = () => C.sv || L.clues || !scoped(mode) ? null : gameKeys[mode] ||= new Set(KS.filter(k => I[k].sv === 2)); // only the countries that come up in the game are to be seen
const only = () => live() ? null : picking() ? picker.keys : sel ? sel.keys : shown && I[shown]?.on ? new Set(I[shown].on) : partOn() ? partKeys() : inGame(), faint = k => !!only() && !only().has(k); // not one of the chosen items: map filter, or choosing a quiz
const dim = k => lesson ? lesson.out(k) : live() && !L.clues && !!(Q.group && I[k].g !== Q.group || Q.narrow && I[k].g !== Q.narrow);
const tapsOf = () => lesson?.test || Q; // `need`: tapped = {area: the questions it was clicked for}. An area gets greener with every one, and is all green when no question is left for it
const greenOf = k => { const t = tapsOf(); if (!L.need || C.daily || !t?.tapped) return 0; const got = t.tapped[k]?.length || 0; if (!got) return 0; t.ofArea ||= {}; return Math.min(1, got / (t.ofArea[k] ||= t.keys.filter(f => I[keyOf(f)]?.on?.includes(k)).length || 1)); };
const partCls = k => { const g = greenOf(k), hit = tapsOf()?.hits?.has(k) ? " hit" : ""; return g === 1 ? " done" + hit : g ? " part" + hit : hit && " good"; };
const solvedAt = k => { // is this place solved in the round? With clues: "done" = all clues it has here, "once" = some of them
  if (L.need && !C.daily && Q.type === "find") { const g = greenOf(k); return g === 1 ? "done" : g ? "once" : ""; }
  if (!L.clues) return Q.solved.has(full(k)) ? "done" : ""; if (Q.at?.n !== Q.solved.size) { const o = Q.at = {n:Q.solved.size, all:{}, got:{}}; for (const f of Q.keys) for (const a of I[keyOf(f)].on || []) { o.all[a] = (o.all[a] || 0) + 1; if (Q.solved.has(f)) o.got[a] = (o.got[a] || 0) + 1; } }
  return !Q.at.got[k] ? "" : Q.at.got[k] === Q.at.all[k] ? "done" : "once";
};
function partPill() { const e = $("#part"), on = partOn(); e.hidden = !on; if (on && e.dataset.part !== mode + setId) { e.dataset.part = mode + setId; e.querySelector("span").textContent = L.groups[setId].n; } }
/* a clue with `way`: the real course of the road, once it is no secret: pointed at, open, or just answered */
const wayNow = () => { const t = lesson?.test, k = lesson ? t ? t.reveal ? t.key : t.road !== t.key && t.road : lesson.at?.startsWith("i:") ? lesson.at.slice(2) : null : asking() ? Q.reveal ? Q.key : Q.road !== Q.key /* the same one again: a secret once more */ && Q.road : shown; return k && I[k]?.on ? k : null; };
/* the line of the road that was asked (`ways` in the data: number: line), of a clue its own; with an open area all roads of it */
const numAsked = () => { const t = D.ways && $("#num")?.textContent.replace(/\D/g, ""); return t && D.ways[t] ? t : null; };
const course = () => { if (!D.ways) return I[wayNow()]?.way; const t = lesson ? lesson.test : asking() && Q, n = t && (t.reveal ? t.num : t.road !== t.num && t.road), k = t ? null : lesson ? lesson.at?.startsWith("i:") && lesson.at.slice(2) : shown; return n ? D.ways[n] : k ? Object.keys(D.ways).filter(r => r.startsWith(k) || ` ${D.roads?.[k]} `.includes(` ${r} `)).map(r => D.ways[r]).join("") : ""; };
function restyle() { partPill(); // colors: full in the study view, neutral in the quiz, because they would give the answer away
  const q = asking(), w = !q && !lesson && window.Live?.seen || null, spots = fs => new Set([...fs].filter(f => f && kindOf(f) === mode && I[keyOf(f)]).flatMap(f => I[keyOf(f)].on || [keyOf(f)])), W = w && {ok:spots(w.ok), no:spots(w.no), now:spots([w.now]), bad:w.bad && spotOf(w.bad)}; // w: a round that is watched, see live.js
  const right = q && !lesson && Q.reveal ? Q.right.map(spotOf) : [], vs = !lesson && rivals(), asked = q && !lesson && marked(Q.type) && !Q.reveal && !vs ? spotOf(Q.key) : null, cls = k => lesson ? lesson.cls(k) : W ? W.bad === k ? " wbad" : W.now.has(k) ? " wnow" : W.no.has(k) ? " wno" : W.ok.has(k) ? " wok" : "" : !q ? faint(k) ? " off" : Q?.over && Q.missed.has(full(k)) ? " missed" : "" : k === asked || vs && !Q.reveal && Q.flash !== k && vs.includes(k) ? " asked" : right.includes(k) ? " target" : spotOf(Q.wrong) === k ? " bad" : spotOf(Q.flash) === k ? " good" : L.need && !C.daily && Q.type === "find" && (opt.keep || Q.hits?.has(k)) && partCls(k) ? partCls(k) : opt.keep && solvedAt(k) ? " " + solvedAt(k) : dim(k) && !onRoad() ? " dim" : ""; looks++; styles();
  for (const k of KS) { if (Z[k]) { Z[k].setAttribute("class", "zone" + cls(k) + (hov === k ? " hot" : "")); Z[k].style.color = q || W || faint(k) ? "" : lesson ? lesson.tint(k) : tint(k); } E[k].setAttribute("class", "r" + (I[k].t ? " own" : "") + cls(k) + (q && !roads && !onRoad() && hov === k ? " hot" : "")); const c = lesson ? lesson.tint(k) : q || W || faint(k) ? "" : tint(k); E[k].style[roads ? "stroke" : "fill"] = c; if (L.need) { const g = q ? greenOf(k) : 0; E[k].style.setProperty("--g", `${40 + g * 60}%`); E[k].style.setProperty("--go", .12 + g * .4); } if (!roads) E[k].style.stroke = edged() ? c : ""; if (tiny[k]) { tiny[k].setAttribute("class", E[k].getAttribute("class") + " tiny"); tiny[k].style.fill = c; } for (const e of atolls[k] || []) { e.setAttribute("class", tiny[k].getAttribute("class")); e.style.fill = c; } }
  paintFilter(); marks.textContent = ""; for (const ks of lesson ? lesson.route || [] : picking() && picker.line ? waysOf(setId) : []) if (ks.length > 1) drawWay(ks, k => I[k].l, wayVia(L.groups[I[ks[0]].g].ways, k => I[k].l), k => I[k].d, el, marks, waysOf(I[ks[0]].g).find(w => w.includes(ks[0]))); // the way through a group, one line after the other
  { const k = wayNow(), v = k && I[k], r = D.layers[mode].rings; if (r && (lesson?.rings || v && L.groups[v.g]?.rings)) el("path", {d:r, class:"kmring"}, marks); const way = course(); if (way) for (const c of ["trip back", "trip"]) el("path", {d:way, class:c}, marks); }
  if ((q || W) && roads) for (const [k, c] of lesson ? lesson.marks : W ? [...[...W.now].map(k => [k, "asked"]), [W.bad, "bad"]] : [[Q.flash, "good"], [Q.wrong, "bad"], ...right.map(k => [k, "target"]), [asked, "asked"]]) if (k && I[k]) { el("path", {d:I[k].line, class:"edge"}, marks); el("path", {d:I[k].line, class:"mark " + c}, marks); }
}
function outline(k) { // a strong outline, the others keep their colors
  if (L.points) k = null; // a dot is larger instead
  if (filt && fhov && !live()) { const d = itemOf(fhov).line; hl[2].style.stroke = as(fhov, tint); if (hl.d !== d) { hl.d = d; for (const p of hl) p.setAttribute("d", d); } return; }
  const d = k ? I[k].z || I[k].d || I[k].line : ""; if (roads) hl[2].style.stroke = !k ? "" : !live() ? tint(k) : Q.wrong === k ? "var(--bad)" : Q.reveal && Q.right.includes(k) ? "var(--mark)" : Q.flash === k ? "var(--good)" : ""; if (hl.d === d) return; hl.d = d; for (const p of hl) p.setAttribute("d", d);
}

/* ---- labels ---- */
const pen = document.createElement("canvas").getContext("2d"), widths = {}, FONT = 'Nunito,"Segoe UI",system-ui,-apple-system,Roboto,sans-serif';
const wide = (t, f, w = 700) => { const q = w + t; return (widths[q] ||= (pen.font = `${w} 100px ${FONT}`, pen.measureText(t).width / 100)) * f; };
document.fonts?.addEventListener("loadingdone", () => { for (const k in widths) delete widths[k]; looks++; plan = null; /* without it the names would stay where they are */ frame(); }); // names are measured with the font they are drawn in
function put(P, key, html, x, y, box, s = 1) { // elements are kept and only moved: nothing flickers and 400 of them stay fast
  if (P.ghost) { P.ghost.push([key, html, x, y, box, s]); P.boxes.push({n:{style:{}}, b:box}); return; } // only planned, see `plan`
  let n = P.pool.get(key); if (!n) { n = el("g", {}, P.gL); P.pool.set(key, n); } if (!n.faint !== !P.faint) n.classList.toggle("off", n.faint = P.faint); if (n.html !== html) { n.innerHTML = html; n.html = html; n.aside = false; }
  const at = `translate(${x.toFixed(1)} ${y.toFixed(1)})${s === 1 ? "" : ` scale(${s.toFixed(3)})`}`; if (n.at !== at) n.setAttribute("transform", n.at = at); if (n.off !== false) { n.style.display = ""; n.off = false; } n.put = [key, x, y]; P.used.add(key); P.boxes.push({n, b:box, town:key[0] === "c"});
}
const hits = (a, b) => a[0] < b[2] && a[2] > b[0] && a[1] < b[3] && a[3] > b[1];
const free = (P, b, list = P.boxes) => b[0] >= 3 && b[1] >= 3 && b[2] <= P.w - 3 && b[3] <= P.h - 3 && !list.some(q => hits(b, q.b)); // inside the map and not on top of another label
const textHTML = (lines, f, c = "lab") => lines.map((t, i) => `<text class="${c}" y="${((i - (lines.length - 1) / 2) * f * 1.12).toFixed(1)}" font-size="${f}">${esc(t)}</text>`).join("");
const inTwo = t => { let best = null; if (t.length > 8) for (let i = 2; i < t.length - 2; i++) if (/[ \-/]/.test(t[i])) { const a = t.slice(0, t[i] === " " ? i : i + 1), b = t.slice(i + 1), m = Math.max(a.length, b.length); if (!best || m < best[0]) best = [m, [a, b]]; } return best ? [[t], best[1]] : [[t]]; };
function nameAt(P, k, x, y, r) { // the full name, if it fits into the area; in two lines or a little smaller if it has to
  const px = r * P.t.s, big = Math.round(clamp(12, 11.5 + px * .06, 16) * 2) / 2; if (px < 4) return null;
  for (const f of big > 12 ? [big, 12] : [12]) for (const lines of inTwo(I[k].n)) {
    const w = Math.max(...lines.map(t => wide(t, f))), h = lines.length * f * 1.12, i = STEP.findIndex(q => q * px >= h / 2 - 1); if (i < 0) continue;
    const [a, b] = chords(k)[i].map(v => v * P.t.s); if (a + b < w + 2) continue; const cx = clamp(x - a + w / 2 + 1, x, x + b - w / 2 - 1), box = [cx - w / 2 - 2, y - h / 2, cx + w / 2 + 2, y + h / 2]; if (free(P, box)) return {html:textHTML(lines, f), x:cx, box};
  }
  return null;
}
const bareName = h => h.replace(/<circle[^>]*>/g, ""); // the name of a town without its dot
const picSize = (k, m) => { const a = aspect[I[k].img] || 1; return [m * Math.min(1, a) / 2, m / Math.max(1, a) / 2]; }, picHTML = k => { const [w, h] = picSize(k, 100).map(v => +v.toFixed(1)); return `<image href="${esc(pic(k))}" x="${-w}" y="${-h}" width="${2 * w}" height="${2 * h}"/>`; };
const ASIDE = [[0, -.8], [0, .8], [.5, 0], [-.5, 0], [.5, -.5], [-.5, -.5], [.5, .5], [-.5, .5], [0, -1.2], [0, 1.2], [.9, 0], [-.9, 0], [0, -1.7], [0, 1.7]];
let plan = null, planned = null; /* In a quiz nothing on the map may come or go with an answer, only the label of the answer itself. So every label has its place from the start: beside the towns, and only where that is impossible a town gives way, also from the start.
   {id, of: the items, at: {item: what put() needs}, spare: {item: boxes}, late: {item: what put() needs, for one without a place from the start}} for one view of the map */
function labelItem(P, k) {
  if (L.points) { const x = I[k].l[0][0] * P.t.s + P.t.x, y = I[k].l[0][1] * P.t.s + P.t.y; if (x < 0 || y < 0 || x > P.w || y > P.h) return; const c = cityAt(P, x, y, I[k].n, P.boxes.filter(b => b.k !== k), 12, live() && Q.reveal && Q.right.includes(k) ? SIDES.map(([u, v, a]) => [u + Math.sign(u) * 19, v + (u ? 0 : Math.sign(v) * 19), a]) /* outside of the yellow ring */ : SIDES, false, true); if (c) put(P, "n" + k, onRoad() ? c.html : bareName(c.html), x, y, c.box); return; }
  const {x:X, y:Y, s} = P.t, byName = L.show === "name" || L.show === "abbr" && !I[k].a;
  if (L.areas && I[k].t) return; if (L.areas && I[k].city) { // a capital is a dot where the city is, never a name in the middle of its area. Without room for the name the dot stays
    const [n, u, v] = I[k].city, x = u * s + X, y = v * s + Y; if (x < 0 || y < 0 || x > P.w || y > P.h) return; const c = cityAt(P, x, y, n, undefined, 12, SIDES, false, true) || {html:`<circle class="dot" r="2.6"/>`, box:[x - 4, y - 4, x + 4, y + 4]}; return free(P, c.box) ? put(P, "n" + k, c.html, x, y, c.box) : null;
  }
  if (L.show === "image" && P === main) { if (!I[k].img) return; // a picture of constant size, once its place is big enough to be seen next to it
    const [x, y, r] = I[k].l[0], px = r * s, m = Math.min((narrow() ? 28 : 38) + P.z * 5, 74), z = m * (L.size || 1) / 100, [w, h] = picSize(k, z * 100); if (px < m * .24) return;
    for (const d of [0, -.5, .5]) { const cx = x * s + X, cy = y * s + Y + d * px, box = [cx - w - 1.5, cy - h - 1.5, cx + w + 1.5, cy + h + 1.5]; if (free(P, box)) return put(P, "i" + k, picHTML(k), cx, cy, box, z); } return;
  }
  for (const [i, [x, y, r]] of I[k].l.entries()) {
    const px = r * s, sx = x * s + X, sy = y * s + Y; if (sx < 0 || sy < 0 || sx > P.w || sy > P.h || i && px < 15) continue;
    const aside = (lines, f, loose = P.aside === 2) => { if (!P.aside) return null; const w = Math.max(...lines.map(t => wide(t, f))), h = lines.length * f * 1.12, B = I[k].b; if (P.aside === 3) { for (const gap of [2, 10, 20]) for (const [u, v] of [[0, -1], [0, 1], [-1, 0], [1, 0], [-.8, -.8], [.8, -.8], [-.8, .8], [.8, .8]]) { const cx = sx + u * (px + w / 2 + gap), cy = sy + v * (px + h / 2 + gap), b = [cx - w / 2 - 2, cy - h / 2, cx + w / 2 + 2, cy + h / 2]; if (free(P, b)) return [cx, cy, b]; } return null; } if (w > (B[2] - B[0]) * s * (loose ? 1.3 : 1) || h > (B[3] - B[1]) * s * (loose ? 1.3 : 1)) return null; /* saves most of the work */ const inn = (u, v) => E[k].isPointInFill(new DOMPoint((u - X) / s, (v - Y) / s)); for (const [u, v] of ASIDE) { const cx = sx + u * px, cy = sy + v * px, b = [cx - w / 2 - 2, cy - h / 2, cx + w / 2 + 2, cy + h / 2]; if (free(P, b) && inn(cx, cy) && (loose || inn(b[0], b[1]) && inn(b[2], b[1]) && inn(b[0], b[3]) && inn(b[2], b[3]))) return [cx, cy, b]; } return null; }; // beside a town, but in its own area
    if (byName) { if (i) return; const q = nameAt(P, k, sx, sy, r); if (q) return put(P, "n" + k, q.html, q.x, sy, q.box); for (const ls of inTwo(I[k].n)) { const a = aside(ls, 12); if (a) return put(P, "n" + k, textHTML(ls, 12), ...a); } }
    const t = byName || L.show === "image" ? I[k].a : codeOf(k); if (!t) return;
    const f = Math.round(clamp(11.5, 10 + px * .3, 23) * 2) / 2, w = wide(t, f); if (w / 2 > px * 1.35 + 1 || px < 4.5) continue;
    let done = false; for (const d of [0, -.45, .45]) { const cy = sy + d * px, box = [sx - w / 2 - 2, cy - f / 2, sx + w / 2 + 2, cy + f / 2]; if (free(P, box)) { put(P, "t" + k + "." + i, textHTML([t], f), sx, cy, box); done = true; break; } }
    if (!done) for (const g of f > 13 ? [f, 12] : [f]) { const a = aside([t], g); if (a) { put(P, "t" + k + "." + i, textHTML([t], g), ...a); break; } }
  }
}
function labelBeside(P, ks) { // map filter: a chosen area without room for its picture has it nearby, with a thin line. Never on top of another chosen area
  const {x:X, y:Y, s} = P.t, m = narrow() ? 28 : 38, late = ks.filter(k => !P.used.has("i" + k)), on = (x, y) => { const u = (x - X) / s, v = (y - Y) / s, at = new DOMPoint(u, v); return ks.some(k => { const b = I[k].b; return u > b[0] && u < b[2] && v > b[1] && v < b[3] && E[k].isPointInFill(at); }); };
  for (const k of late.sort((a, b) => I[b].l[0][0] - I[a].l[0][0])) { const x = I[k].l[0][0] * s + X, y = I[k].l[0][1] * s + Y, [w, h] = picSize(k, m); if (x < 0 || y < 0 || x > P.w || y > P.h) continue; let done = false; // from the coast inwards: the sea has the most room
    for (const r of [.8, 1.1, 1.5, 2, 2.6, 3.3]) { for (let i = 0; i < 16 && !done; i++) { const a = i % 2 ? -(i + 1) / 2 : i / 2, u = x + r * m * Math.cos(a * Math.PI / 8), v = y + r * m * Math.sin(a * Math.PI / 8), box = [u - w - 1.5, v - h - 1.5, u + w + 1.5, v + h + 1.5]; if (!free(P, box) || [-1, 0, 1].some(i => [-1, 0, 1].some(j => on(u + i * w, v + j * h)))) continue;
      put(P, "l" + k, `<path class="lead" d="M0 0L${(x - u).toFixed(0)} ${(y - v).toFixed(0)}"/>`, u, v, box); const n = P.pool.get("l" + k); if (!n.low) { P.gL.prepend(n); n.low = true; } put(P, "i" + k, picHTML(k), u, v, box, m / 100); P.beside.push([k, box]); done = true; } if (done) break; } }
}
function nameBeside(P, ks, own) { // layer option `beside`: a name without room in its area stands next to it, with a thin line. A list instead of true: only these, tiny areas far away from the rest. own: other texts, [id, x, y, text]. Never on top of an area that is shown, never across another line
  const {x:X, y:Y, s} = P.t, f = narrow() ? 11.5 : 12, lines = [], cross = (a, b) => { const t = (p, q, r) => Math.sign((q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0])); return t(a[0], a[1], b[0]) !== t(a[0], a[1], b[1]) && t(b[0], b[1], a[0]) !== t(b[0], b[1], a[1]); };
  const on = (x, y) => { const at = new DOMPoint((x - X) / s, (y - Y) / s); return ks.some(k => { const b = I[k].b; return at.x > b[0] && at.x < b[2] && at.y > b[1] && at.y < b[3] && E[k].isPointInFill(at); }); };
  const list = own || ks.filter(k => (L.beside === true || L.beside.includes(k)) && !P.used.has("n" + k) && !P.used.has("t" + k + ".0")).map(k => [k, I[k].l[0][0], I[k].l[0][1], L.show === "key" ? codeOf(k) : L.show === "abbr" && I[k].a || I[k].n]).sort((a, b) => a[2] - b[2]);
  for (const [k, u0, v0, name] of list) { const x = u0 * s + X, y = v0 * s + Y, w = wide(name, f) / 2, h = f * .56; if (x < 0 || y < 0 || x > P.w || y > P.h) continue; let done = false;
    for (const r of [16, 26, 38, 52, 70, 92, 116, 140].slice(0, ks.length < 20 ? 8 : narrow() ? 2 : 3)) { /* many areas: only short lines, the rest when zoomed in */ for (let i = 0; i < 24 && !done; i++) { const a = (i % 2 ? -(i + 1) / 2 : i / 2) * Math.PI / 12, c = Math.cos(a), u = x + r * c + (Math.abs(c) > .3 ? Math.sign(c) * w : 0), v = y + r * Math.sin(a), box = [u - w - 3, v - h - 2, u + w + 3, v + h + 2], to = [Math.min(Math.max(x, u - w), u + w), v], line = [[x, y], to];
      if (!free(P, box) || lines.some(l => cross(l, line)) || P.boxes.some(q => [.25, .5, .75].some(t => { const m = x + (to[0] - x) * t, n = y + (to[1] - y) * t; return m > q.b[0] && m < q.b[2] && n > q.b[1] && n < q.b[3]; })) || [-1, -.5, 0, .5, 1].some(i => [-1, 1].some(j => on(u + i * w, v + j * h)))) continue;
      lines.push(line); put(P, "l" + k, `<path class="lead thin" d="M0 0L${(x - to[0]).toFixed(0)} ${(y - v).toFixed(0)}"/><circle class="tip" cx="${(x - to[0]).toFixed(0)}" cy="${(y - v).toFixed(0)}" r="2"/>`, to[0], v, box); const n = P.pool.get("l" + k); if (!n.low) { P.gL.prepend(n); n.low = true; } put(P, "n" + k, textHTML([name], f, own || L.show === "key" ? "lab on" : undefined), u, v, box); if (I[k]) P.beside.push([k, box]); done = true; } if (done) break; } }
}
function nameItem(P, k) { // quiz option: the name of an area, short if there is no room. An area that shows its picture has the name below or above it
  const {x:X, y:Y, s} = P.t, v = I[k], [x, y, r] = v.l[0], px = r * s, sx = x * s + X, sy = y * s + Y, f = 12, img = P.boxes.find(q => q.n === P.pool.get("i" + k)); if (px < 4.5) return;
  if (!img) { const q = nameAt(P, k, sx, sy, r); if (q) return put(P, "n" + k, q.html, q.x, sy, q.box); }
  for (const t of img ? [v.n, v.a || v.s] : [v.a || v.s || v.n]) { const w = t && wide(t, f); if (!t || w / 2 > px * 1.35 + 1) continue;
    for (const cy of img ? [img.b[3] + f * .6, img.b[1] - f * .6] : [sy, sy - .45 * px, sy + .45 * px]) { const box = [sx - w / 2 - 2, cy - f / 2, sx + w / 2 + 2, cy + f / 2]; if (free(P, box)) return put(P, "n" + k, textHTML([t], f), sx, cy, box); } }
}
function labelRoads(P, list) { // every road gets one shield before any gets a second one
  const {x:X, y:Y, s} = P.t, own = {}, h = narrow() ? 21 : 25, more = narrow() ? 190 : 260;
  for (let round = 0; round < 4; round++) for (const k of list) for (const [i, p] of spots(k).entries()) {
    const x = p[0] * s + X, y = p[1] * s + Y; if (x < 0 || y < 0 || x > P.w || y > P.h || own[k]?.some(q => Math.hypot(q[0] - x, q[1] - y) < more)) continue;
    const t = codeOf(k) || I[k].n, w = isShield() ? h * broad(t) : wide(t, 12.5), box = [x - w / 2 - 2, y - h / 2 - 2, x + w / 2 + 2, y + h / 2 + 2]; if (!free(P, box)) continue;
    (own[k] ||= []).push([x, y]); if (isShield()) put(P, "s" + k + "." + i, `<g class="sh">${shield(L.shield, t)}</g>`, x, y, box, h / 60); else put(P, "s" + k + "." + i, textHTML([t], 12.5), x, y, box); break;
  }
}
const SMALL = (window.LEARN_GEO?.towns || []).slice().sort((a, b) => b[4] - a[4]); // every other town, [name, x, y, thousands, distance to the next more important place], the loneliest first
const POP = Object.fromEntries([...SMALL, ...B.cities || GEO?.cities || []].map(c => [c[0], c[3]])), dotOf = t => townDot(t, POP[t]); // size by people, a second ring for capitals (towns.js)
const LINE = 1.12; // the second line of a name, see PlaceNames in towns.js
const cityBox = (x, y, n, f, [dx, dy, a], o = 5) => { const w = Math.max(...n.map(t => wide(t, f, 600))), l = x + dx - (a === "end" ? w : a === "middle" ? w / 2 : 0); return [Math.min(l, x - o), Math.min(y + dy - f * .8, y - o), Math.max(l + w, x + o), Math.max(y + dy + f * (.3 + LINE * (n.length - 1)), y + o)]; };
const SIDES = [[8, 4, "start"], [-8, 4, "end"], [0, 18, "middle"], [0, -10, "middle"], [8, 16, "start"], [-8, 16, "end"], [8, -8, "start"], [-8, -8, "end"]];
const WIDER = [...SIDES, ...[[27, -19], [24, -16]].flatMap(([u, v], i) => [u, v].flatMap(y => SIDES.slice(i ? 0 : 2, i ? 2 : 3).map(([x, , a]) => [x * 1.25, y, a]))), ...SIDES.slice(0, 2).map(([x, y, a]) => [2 * x, y, a])]; // also a bit further away
const FAR = [...WIDER, ...[34, -26, 48, -40, 62, -54].flatMap(v => [0, 30, -30, 60, -60].map(u => [u, v, "middle"]))]; // only where a name would cover an answer otherwise
const strong = h => h.replace('class="town"', 'class="town told"').replace(/class="dot/, 'class="told dot'); // a town the solution names
function cityAt(P, x, y, t, list, f = 12, sides = SIDES, near, own = !!lesson) { /* near: only the names stay apart, the dots may touch. own: asked or learned, see PlaceNames */ const d = dotOf(t), o = Math.max(0, d.out - 3.2), all = PlaceNames.of(t, (x - P.t.x) / P.t.s, own); for (const n of own && all[1] ? [all, [all[0]]] : [all]) /* asked or learned: better one line than none */ for (const [u, v, a] of C.left?.includes(t) ? [...sides].sort((a, b) => a[0] - b[0]) : sides) { const up = n[1] ? f * LINE : 0, q = [u + Math.sign(u) * o, v + (u ? 0 : Math.sign(v) * o) - (v < 0 ? up : v < 8 ? up * .3 : 0), a], b = cityBox(x, y, n, f, q, near ? -99 : Math.max(5, d.out + 1)); if (free(P, b, list)) return {html:`${d.cap ? `<circle class="cap" r="${d.out}"/>` : ""}<circle class="dot${d.cap ? " in" : ""}" r="${d.r}"/><text class="town"${PlaceNames.on ? ` data-n="${esc(t)}"` : ""} x="${q[0]}" y="${q[1]}" text-anchor="${q[2]}" font-size="${f}">${esc(n[0])}${n[1] ? `<tspan lang="${PlaceNames.lang}" x="${q[0]}" dy="${(f * LINE).toFixed(1)}">${esc(n[1])}</tspan>` : ""}</text>`, box:b}; } return null; }
const CITIES = (B.cities || GEO?.cities || []).slice().sort((a, b) => (b[3] || 0) - (a[3] || 0));
const stays = k => I[k].skip && C.always?.includes(I[k].n); // Abuja is no question among the capitals of the states: it is on the map like any other town
let told = null; const tells = t => { // this name would give an answer away: "Kansas City", "Huế" for Thừa Thiên Huế, "Kassel" for Kassel (Landkreis)
  if (L.ask === "number") return false; if (told?.of !== I) told = {of:I, names:Object.keys(I).filter(k => (L.areas || !I[k].on) && !stays(k)).map(k => plainly(I[k].n)), known:new Map()}; let r = told.known.get(t); if (r === undefined) { const cs = PlaceNames.all(t).map(plainly).filter(c => c.trim()); told.known.set(t, r = told.names.some(n => cs.some(c => c.includes(n) || n.includes(c)))); } return r;
};
const plainly = t => ` ${fold(t).replace(/\([^)]*\)/g, " ").replace(/[^a-z0-9]+/g, " ").trim()} `;
function together(P, ts, labels) { /* labels: boxes that are never covered as long as there is any other way */ // a few towns that must all be written: in the order and size in which none covers another, next to the other labels if there is room
  const orders = ts.length < 2 ? [ts] : ts.flatMap((t, i) => { const r = ts.filter((q, j) => j !== i); return r.length < 2 ? [[t, ...r]] : [[t, ...r], [t, ...r.slice().reverse()]]; });
  let tries = 4000; const side = (f, i, done, sides = SIDES) => { if (i === ts.length) return []; const [t, a, b] = ts[i]; for (const q of sides) { if (--tries < 0) return null; const c = cityAt(P, a, b, t, done, f, [q], true, true), r = c && side(f, i + 1, [...done, {b:c.box}], sides); if (r) return [[t, a, b, c], ...r]; } return null; }; // dots that nearly touch
  const seen = labels ? [P.boxes.filter(b => !b.spare), [...labels, ...P.boxes.filter(b => b.town)]] : [], beside = seen.flatMap(all => [[13, all, WIDER, true], [11.5, all, WIDER, true], [0, all]]); // never on a name that is there already: first beside everything that can be seen, then at least beside the numbers and the towns. The place kept for a number that comes later gives way
  for (const [f, all, sides, near = false] of [[13, P.boxes, SIDES], ...labels ? [[13, P.boxes, WIDER], [11.5, P.boxes, WIDER], ...beside, [13, labels, SIDES], [11.5, labels, WIDER], [13, labels, WIDER, true], [11.5, labels, WIDER, true], null] : [], [13, [], SIDES]].map(v => v || [])) { if (!f) { tries = 4000; if (all) { const got = side(13, 0, all, WIDER) || side(11.5, 0, all, WIDER) || side(11.5, 0, all, FAR); if (got) return got; continue; } const got = side(13, 0, labels) || side(11.5, 0, labels) || side(11.5, 0, labels, WIDER) || side(11.5, 0, labels, FAR); if (got) return got; continue; } for (const o of orders) { const done = [], got = []; for (const [t, a, b] of o) { const c = cityAt(P, a, b, t, [...all, ...done], f, sides, near, true); if (!c) break; done.push({b:c.box}); got.push([t, a, b, c]); } if (got.length === ts.length) return got; } }
  const dots = ts.map(([, a, b]) => ({b:[a - 4, b - 4, a + 4, b + 4]})); return side(13, 0, dots) || side(11, 0, dots) || side(13, 0, []) || side(11, 0, []) || ts.map(([t, a, b]) => [t, a, b, cityAt(P, a, b, t, [], 13, SIDES, false, true)]);
}
const offArea = (k, x, y) => { // how far a place is from an area, 0 = inside
  let on = false, m = 1e9; for (const p of rings(k)) for (let i = 0, j = p.length - 1; i < p.length; j = i++) { const [a, b] = p[i], [c, d] = p[j], q = Math.max(0, Math.min(1, ((x - a) * (c - a) + (y - b) * (d - b)) / ((c - a) ** 2 + (d - b) ** 2 || 1))); if ((b > y) !== (d > y) && x < (c - a) * (y - b) / (d - b) + a) on = !on; m = Math.min(m, Math.hypot(a + q * (c - a) - x, b + q * (d - b) - y)); }
  return on ? 0 : m;
};
const AT = {}, STATES = new Set((D.base?.states || []).map(s => s[0])); for (const c of CITIES) (AT[c[0]] ||= []).push(c); for (const c of SMALL) if (!STATES.has(c[0]) || c[3] > 50) (AT[c[0]] ||= []).push(c); // several towns can have the same name, and a village the name of a province far away
const placesIn = memo(k => I[k].n.split(", ").map(t => (AT[t] || []).find(c => offArea(k, c[1], c[2]) < 2) || (I[k].city?.[0] === t ? I[k].city : null)).filter(Boolean)); // the towns an area is named after, only those that are in it
const nameHTML = k => L.ask === "number" && !roads ? I[k].n.split(", ").map(t => { const c = placesIn(k).find(c => c[0] === t); return c ? refs.town(c) : refs.text(t, `${full(k)}/Name`); }).join(", ") : esc(I[k].n); // each of them can be pointed at
const withCities = () => CITIES.length > 0 && L.cities !== false && !C.roadCities && type !== "towns" && !onRoad(), withStates = () => !!B.states && L.ask === "number" && !onRoad(); // quiz options that fit this layer
function stateNames(P) { // full name, the short one where it is tight. Cities stay where they are, the names move aside
  const {x:X, y:Y, s} = P.t, f = narrow() ? 10 : 11.5; for (const [name, x, y, r, a] of B.states) { const n = PlaceNames.en(name, x), px = r * s; if (px < 5) continue;
    let done = false; for (const t of [n, a]) { const W = wide(t, f) * 1.12, two = t === n && t.includes(" ") && W > px * 2.1; if (done || !two && W / 2 > px * 1.5 + (t === a ? 6 : 0)) continue; const m = t.indexOf(" ", t.split(" ").length > 2 ? t.indexOf(" ") + 1 : 0), ls = two ? [t.slice(0, m), t.slice(m + 1)] : [t], w = Math.max(...ls.map(l => wide(l, f) * 1.12)) / 2 + 2, h = ls.length * f * .6; if (w > px * 1.7 + 6) continue;
      for (const [u, v] of [[0, 0], [0, .35], [0, -.35], [.3, 0], [-.3, 0], [0, .7], [0, -.7], [.5, .4], [-.5, .4], [.5, -.4], [-.5, -.4]]) { const cx = x * s + X + u * px, cy = y * s + Y + v * px, b = [cx - w, cy - h, cx + w, cy + h]; if (free(P, b)) { put(P, "q" + n, textHTML(ls, f, "lab st"), cx, cy, b); done = true; break; } } } }
}
let numbers = null;
function roadNumbers(P) { // one number per road, the long roads first
  const {x:X, y:Y, s} = P.t; let n = 0; numbers ||= GEO.roads.filter(r => r[0]).map(([t, d]) => [t, d.match(/[\d.-]+,[\d.-]+/g).map(q => q.split(",").map(Number))]);
  for (const [t, v] of numbers) for (let i = 1; i < 14 && n < (narrow() ? 7 : 16); i++) { const p = v[v.length * i * 5 / 14 % v.length | 0], x = p[0] * s + X, y = p[1] * s + Y, w = wide(t, 10.5) + 9, b = [x - w / 2 - 6, y - 14, x + w / 2 + 6, y + 14]; if (!free(P, b)) continue; put(P, "h" + t, `<rect class="b-sh" x="${-w / 2}" y="-7.500" width="${w}" height="15" rx="3.500"/><text class="b-shn" font-size="10.500">${esc(t)}</text>`, x, y, b); n++; break; }
}
function layout(P) { // everything that stays while the mouse moves. Order = importance
  const q = asking(), {x:X, y:Y, s} = P.t, z = P.z = zoomed(), here = (x, y) => x > 0 && y > 0 && x < P.w && y < P.h;
  const list = P === lens ? ORD.filter(k => k !== P.k || q) : q ? ORD.filter(k => !stays(k)) : ORD, open = lesson ? list.filter(k => lesson.labels.has(k)) : !q ? [...list] /* a copy, it can be emptied below */ : list.filter(k => opt.keep && solvedAt(k) === "done" || Q.flash === k || rivals()?.includes(k) || Q.reveal && (Q.right.includes(k) || Q.wrong === k)); P.used = new Set(); P.boxes = []; P.beside = [];
  if (L.points && !(onRoad() && P === main)) for (const k of KS) { const [a, b] = I[k].l[0], x = a * s + X, y = b * s + Y; P.boxes.push({n:{style:{}}, b:[x - 5, y - 5, x + 5, y + 5], k}); } // no name on top of another dot
  if (lesson && P === main) { for (const part of course()?.split("M") || []) for (let l = part.match(/-?[\d.]+/g) || [], i = 0, last = null; i < l.length; i += 2) { const a = l[i] * s + X, b = l[i + 1] * s + Y, n = last ? Math.ceil(Math.hypot(a - last[0], b - last[1]) / 6) : 1; for (let j = 1; j <= n; j++) { const u = last ? last[0] + (a - last[0]) * j / n : a, v = last ? last[1] + (b - last[1]) * j / n : b; P.boxes.push({n:{style:{}}, way:true, b:[u - 4, v - 4, u + 4, v + 4]}); } last = [a, b]; } } // no name in an area lies on the road that is shown, it stands beside the area then
  const map2 = onRoad() && P === main; if (map2 && blind && !q && !picking()) open.length = 0; view.classList.toggle("wide", V.s / fitted().s < 1.7);
  const hides = t => !(map2 && L.ask === "image" && q && !L.points) && tells(t); // road map, a picture asks: the name of a town gives nothing away
  const small = gap => { if (z > 1.2) for (const [t, x, y, w, r] of SMALL) { if (r * s < gap) break; if (!hides(t)) add(t, x, y, gap * .75, w > 20 ? 12 : 11); } }; // only big cities while the whole country is in view. A town is written as soon as the next more important place is far enough away: villages in empty regions, only the main towns in busy ones
  const seen = [], shut = [], add = (t, x, y, gap = 84, f = 12) => { const a = x * s + X, b = y * s + Y; if (!here(a, b) || !(POP[t] >= 500) && shut.some(c => Math.hypot(c[0] - a, c[1] - b) < c[2]) || seen.some(c => c[0] === t || Math.hypot(c[1] - a, c[2] - b) < (C.always?.includes(c[0]) && POP[t] > POP[c[0]] ? Math.min(gap, 30) /* a bigger town may stand closer to the capital: Manzini beside Mbabane */ : gap))) return; const c = cityAt(P, a, b, t, undefined, f); if (c) { seen.push([t, a, b]); put(P, "c" + t, c.html, a, b, c.box); } else if (POP[t] >= 1000) shut.push([a, b, 20]); }; /* shut: a very big city without room or hidden, no suburb in its place */
  const also = () => { for (const [t, x, y] of CITIES) if (C.also?.includes(t) && !hides(t)) add(t, x, y, 20); }; // cities the page wants although a bigger one is near: Mainz beside Frankfurt
  if (roads && P === main && !q && !bare && !filt) for (const [t, x, y] of CITIES.slice(0, narrow() ? 14 : 22)) if (seen.length < (narrow() ? 5 : 9)) add(t, x, y); // roads need places: the biggest cities come before the shields
  const towns = q && !lesson && Q.type === "towns" ? stops(Q.key) : []; if (towns.length && Q.reveal && P === main) { // the towns of the question, after the answer: they come before the shield, a short road would hide them
    const w = I[Q.key].b, m = 6 / s + 2, by = (x, y) => x > w[0] - m && x < w[2] + m && y > w[1] - m && y < w[3] + m, plain = towns.map(t => t.split(",")[0]); // "Portland, OR": the one at this road
    for (const [t, x, y] of CITIES) if (towns.includes(t) || plain.includes(t) && by(x, y)) { const a = x * s + X, b = y * s + Y, c = here(a, b) && cityAt(P, a, b, t, undefined, 12, SIDES, false, true); if (c) put(P, "c" + t, c.html, a, b, c.box); }
  }
  const calm = q && !lesson && P === main && !towns.length, said = q && !bare && P === main && !roads && L.ask === "number" && (lesson ? null : Q.reveal ? Q.key : Q.told);
  const tellsTowns = !bare && P === main && !roads && L.ask === "number", sayBoxes = (k, there) => tellsTowns && placesIn(k).length ? together(P, placesIn(k).map(([t, x, y]) => [t, x * s + X, y * s + Y]).filter(([t, a, b]) => here(a, b) && !there.has(t)), []).filter(q => q[3]).map(q => ({n:{style:{}}, b:q[3].box})) : []; // where the towns of a solution would stand
  const sayTowns = () => { if (said && I[said]) for (const [t, a, b, c] of together(P, placesIn(said).map(([t, x, y]) => [t, x * s + X, y * s + Y]).filter(([t, a, b]) => { if (!here(a, b)) return false; const n = calm && P.used.has("c" + t) && P.pool.get("c" + t); if (n) n.innerHTML = n.html = strong(n.html); /* it is there already */ return !n; }), calm && P.boxes.filter(b => b.n.label))) if (c) { seen.push([t, a, b]); put(P, "c" + t, strong(c.html), a, b, c.box); } }; // the towns the solution names are on the map
  if (!calm) sayTowns(); // before everything else
  if (lesson && P === main) for (const n of lesson.names) { if (n.keys.every(k => L.beside?.includes?.(k))) { nameBeside(P, KS, [["z" + n.id, n.at[0], n.at[1], n.n]]); continue; } const x = n.at[0] * s + X, y = n.at[1] * s + Y; for (const f of narrow() ? [12.5, 11] : [15, 13, 11.5]) for (const w of inTwo(n.n)) for (const d of [0, -1, 1]) { const m = Math.max(...w.map(t => wide(t, f))) / 2 + 3, h = w.length * f * .56 + 1, c = y + d * f * 1.6, b = [x - m, c - h, x + m, c + h]; if (!P.used.has("z" + n.id) && free(P, b)) put(P, "z" + n.id, textHTML(w, f, "lab on"), x, c, b); } } // names of whole parts
  const side = L.beside && !map2; let pushed = [], spotsOf = []; const capital = first => { if (!C.always || P !== main || bare) return; // the capital is always on the map, at every size and also in the quiz: it gets its place before all labels and towns, they move aside. What else is in `always` comes after the labels, with `beside` before them, too. first: before the labels
    const spots = spotsOf = first && !roads && !side && (L.ask === "number" || L.show === "abbr") ? list.flatMap(k => I[k].l.map(([u, v, r]) => { const f = clamp(11.5, 10 + r * s * .3, 23), w = wide((L.show === "abbr" ? I[k].a : codeOf(k)) || "", f) / 2 + 2, a = u * s + X, b = v * s + Y; return w > r * s * 1.35 + 3 ? null : {k, b:[a - w, b - f / 2, a + w, b + f / 2]}; }).filter(Boolean)) : []; // where the labels want to be: the name stands where it covers none of them, if there is such a place
    for (const t of first && !side ? C.always.slice(0, 1) : C.always) { const c = CITIES.find(c => c[0] === t); if (!c || P.used.has("c" + t) || seen.some(c => c[0] === t) || q && hides(t) || towns.includes(t) && !Q.reveal /* the towns of a road are asked for: it comes with the answer */) continue; const a = c[1] * s + X, b = c[2] * s + Y; if (!here(a, b)) continue;
      if (t !== C.always[0]) { add(t, c[1], c[2], 20); continue; } let got = null; for (const [sides, more] of [...spots.length ? [[SIDES, spots], [WIDER, spots]] : [], [SIDES, []], [WIDER, []], [FAR, []]]) if (got ||= cityAt(P, a, b, t, [...P.boxes, ...more], 12, sides, more.length || sides !== SIDES)) break; if (got) { const d = dotOf(t).out + 1, dot = [a - d, b - d, a + d, b + d]; seen.push([t, a, b]); put(P, "c" + t, got.html, a, b, got.box); P.boxes.at(-1).n.label = true; /* the towns of a solution do not cover it */ if (!side) P.boxes.push({n:{style:{}, label:true}, b:dot}); /* no label on its dot */ pushed = spots.filter(o => hits(o.b, got.box) || hits(o.b, dot)).map(o => o.k); } } };
  const mapTowns = () => { // the names of a real map: big cities first, more of them when zoomed in
    for (const [t, x, y] of CITIES.slice(0, (narrow() ? 14 : 26) * Math.max(1, z) ** 1.8 | 0)) if (!q && !L.points || !hides(t)) add(t, x, y); else if (POP[t] >= 1000) shut.push([x * s + X, y * s + Y, 40]); /* its place stays empty: no suburb in place of Madrid */ also(); if (B.states) stateNames(P); small(narrow() ? 50 : 54); if (z > 1.6) roadNumbers(P);
  }, quizTowns = () => { // quiz options: something to go by, not in focus mode
    const wants = (SMALL.length > 0 || opt.cities) && withCities(); if (wants) for (const [t, x, y] of CITIES.slice(0, (narrow() ? 14 : 30) * Math.max(1, z) ** 1.8 | 0)) if (!hides(t)) add(t, x, y); else if (POP[t] >= 1000) shut.push([x * s + X, y * s + Y, 40]); if (wants) also(); if (wants && z > 1.4) for (const k of ORD) { const c = I[k].city; if (c && seen.length < 8 && !hides(c[0])) add(...c); } // zoomed in: main cities where no big one is
    if (opt.states && withStates()) stateNames(P); if (wants) small(96);
  }, allTowns = () => { if (calm || map2) capital(true); if (map2) mapTowns(); else if (q && !lesson && !bare && P === main) quizTowns(); };
  const farNames = () => {
  if (P === main && !bare) for (const [t, x, y] of B.names || GEO?.names || []) { // names in the background, but never one that is asked for
    if (q && !roads && KS.some(k => I[k].n === t || I[k].a === t) || towns.includes(t)) continue; const f = roads ? 11 : 13, n = PlaceNames.en(t, x), w = wide(n, f) * 1.06, a = x * s + X, b = y * s + Y, box = [a - w / 2 - 2, b - f / 2 - 1, a + w / 2 + 2, b + f / 2 + 1]; if (free(P, box) && !(C.daily && edges.some(e => { const i = e[0] * s + X, j = e[1] * s + Y; return i > box[0] - 6 && i < box[2] + 6 && j > box[1] - 1 && j < box[3] + 1; })) /* small maps of the day: no neighbor on the country itself */) put(P, "b" + t, textHTML([n], f, "far"), a, b, box);
  }
  };
  if (calm) {
    const base = P.boxes, write = (ks, P) => roads ? labelRoads(P, ks) : ks.forEach(k => labelItem(P, k)), id = [X, Y, s, P.w, P.h, mode, type, map2, bare, opt.cities, opt.states, opt.names, narrow(), PlaceNames.on].join();
    if (plan?.id !== id || plan.of !== I) {
      plan = {id, of:I, at:{}, spare:{}, late:{}, shown:new Set()}; P.ghost = []; P.boxes = [...base]; allTowns(); const cities = P.boxes.slice(base.length), tops = L.ask === "number" && !roads ? CITIES.flatMap(c => P.ghost.filter(g => g[0] === "c" + c[0])).filter((g, i) => i < 2 || C.also?.includes(g[0].slice(1)) || C.always?.[0] === g[0].slice(1)).flatMap(g => [g[4], ...C.always?.[0] === g[0].slice(1) ? [[g[2] - 8, g[3] - 8, g[2] + 8, g[3] + 8]] : []]).map(b => ({n:{style:{}}, b})) : []; /* phone codes: the two biggest towns and the capital never give way */ farNames(); const there = P.boxes.slice(base.length), names = new Set(P.ghost.map(g => g[0].slice(1))); seen.length = shut.length = 0;
      const lay = (ks, walls) => { P.ghost = []; const all = P.boxes = [...base, ...walls, ...Object.values(plan.spare).flat()]; if (!tellsTowns) write(ks, P); else for (const k of ks) { P.boxes = all; const own = sayBoxes(k, names), n = all.length + own.length; P.boxes = [...all, ...own]; write([k], P); if (P.boxes.length === n && own.length) { /* no room beside the name of its town: at least not on the dot, better a bit over its border */ const was = P.aside, dots = placesIn(k).map(([, x, y]) => [x * s + X, y * s + Y]).map(([x, y]) => ({n:{style:{}}, b:[x - 6, y - 6, x + 6, y + 6]})); for (const [d, a] of [[dots, was], [dots, 2], ...placesIn(k).some(c => c[0] === C.always?.[0]) ? [] : [[[], was]]]) { P.boxes = [...all, ...d]; P.aside = a; const m = P.boxes.length; write([k], P); if (P.boxes.length > m) { all.push(...P.boxes.slice(m)); break; } } P.aside = was; } else all.push(...P.boxes.slice(n)); } /* beside the towns of its own solution, too */ for (const g of P.ghost) { const k = g[0].slice(1).split(".")[0]; (plan.at[k] ||= []).push(g); (plan.spare[k] ||= []).push({n:{style:{}}, b:g[4], spare:true, of:k}); } };
      P.aside = 1; lay(list, there); P.aside = 2; lay(list.filter(k => !plan.at[k]), there); /* a bit over its border */ P.aside = tops.length ? 2 : false; lay(list.filter(k => !plan.at[k]), roads ? cities : tops); if (tops.length) { P.aside = 3; lay(list.filter(k => !plan.at[k]), there); P.aside = false; } /* 30 has no room on Berlin: right beside the area */ /* a shield can stand anywhere on its road */
      if (opt.names && L.ask === "image") { plan.named = {}; const got = [...base, ...there]; for (const strict of [true, false]) for (const k of ORD) if (!plan.named[k]) { P.ghost = []; P.boxes = strict ? [...got, ...Object.keys(plan.spare).filter(j => j !== k).flatMap(j => plan.spare[j])] : got.slice(); nameItem(P, k); const g = P.ghost[0]; if (g) { plan.named[k] = g; got.push({n:{style:{}}, b:g[4]}); } } } /* names of the areas, a quiz option: first where no picture of a neighbor will come, otherwise it goes when that picture comes */ P.ghost = null;
    }
    const own = k => plan.at[k] && !(L.points && Q.reveal && Q.right.includes(k)) /* that one stands outside of the ring */, late = open.filter(k => !own(k)).sort((a, b) => !!plan.late[b] - !!plan.late[a]) /* what is there already comes first */;
    P.boxes = [...base, ...list.filter(k => !own(k) || !open.includes(k)).flatMap(k => plan.spare[k] || [])]; for (const k of open) if (own(k)) plan.shown.add(k); for (const k of open) if (own(k)) for (const g of plan.at[k]) { put(P, ...g); P.boxes.at(-1).n.label = true; }
    allTowns(); planned = () => { // after all other names: what has no place from the start, then the towns of the solution
      if (late.length) { const keeps = b => !b.spare || plan.shown.has(b.of) /* it was there before and may come again */, spare = P.boxes.filter(b => !keeps(b)); P.boxes = P.boxes.filter(keeps); for (const j in plan.late) if (!open.includes(j)) for (const g of plan.late[j]) P.boxes.push({n:{style:{}}, b:g[4]}); for (const k of late) { const ring = L.points && Q.reveal && Q.right.includes(k), old = ring ? null : plan.late[k]; if (old?.every(g => free(P, g[4], P.boxes.filter(b => b.k !== k)))) { for (const g of old) put(P, ...g); continue; } const n = P.boxes.length; P.ghost = []; write([k], P); const got = P.ghost; P.ghost = null; P.boxes.length = n; for (const g of got) { put(P, ...g); P.boxes.at(-1).n.label = true; } if (got.length && !ring) { plan.late[k] = got; for (const j in plan.at) if (!open.includes(j) && !plan.shown.has(j) && plan.at[j].some(g => got.some(h => hits(g[4], h[4])))) delete plan.at[j]; /* this one is there first: the other one looks for another place when its turn comes */ } } P.boxes.push(...spare); } sayTowns(); };
  } else if (filt && !q) labelFilter(P); else { capital(true); for (const off of only() && !q ? [false, true] : [false]) { const ks = only() && !q ? open.filter(k => faint(k) === off) : open; P.faint = off; if (roads) labelRoads(P, ks); else { const home = C.always && P === main && seen.find(c => c[0] === C.always[0]), near = home && !side ? ks.filter(k => pushed.includes(k) || offArea(k, (home[1] - X) / s, (home[2] - Y) / s) * s < 12) : [], has = k => P.used.has("n" + k) || P.used.has("i" + k) || P.used.has(`t${k}.0`); const others = spotsOf.filter(o => !near.includes(o.k)).map(o => ({n:{style:{}}, b:o.b})); for (const k of near) for (const walls of [others, []]) for (const how of L.show === "name" ? [false, 1] : [false, 1, 2, 3]) if (!has(k)) { const was = P.boxes, n = was.length + walls.length; P.boxes = [...was, ...walls]; P.aside = how; labelItem(P, k); P.aside = false; was.push(...P.boxes.slice(n)); P.boxes = was; } /* the capital takes the place of a label: that one comes next, beside the capital in its area or right beside the area, if possible not where a neighbor has its own */ for (const k of ks) if (!near.includes(k) || !has(k)) labelItem(P, k); } if (lesson && P === main) P.boxes = P.boxes.filter(b => !b.way); if (L.beside && P === main && !q && !picking()) nameBeside(P, ks); if ((sel || lesson) && !picking() && !q && !off && !roads && L.show === "image" && P === main) labelBeside(P, ks); } } P.faint = false; if (L.areas && !roads && !map2 && !q) for (const k in I) if (I[k].on && I[k].city && z > 2) { const [t, u, v] = I[k].city, x = u * s + X, y = v * s + Y; if (!here(x, y)) continue; const c = cityAt(P, x, y, t, undefined, 12, SIDES, true, true); put(P, "n" + k, c ? c.html : `<circle class="dot" r="2.6"/>`, x, y, c ? c.box : [x - 3, y - 3, x + 3, y + 3]); } /* the other capitals of a country */ // the chosen ones of the map filter come first
  if (P === main && !lesson && rivals()) nameBeside(P, rivals(), rivals().filter(k => !P.used.has("n" + k) && !P.used.has("i" + k) && !P.used.has(`t${k}.0`)).map(k => [k, I[k].l[0][0], I[k].l[0][1], I[k].n])); // too small for its name: it stands beside it, or the other one looks like the only answer
  if (!calm) allTowns();
  if (q && opt.names && L.ask === "image") if (calm && plan.named) { const real = P.boxes.filter(b => !b.spare), after = []; for (const k of ORD) if (P.used.has("i" + k)) after.push(k); else { const g = plan.named[k]; if (g && free(P, g[4], real)) put(P, ...g); } for (const k of after) nameItem(P, k); } else for (const k of ORD) if (P === main || !open.includes(k)) nameItem(P, k);
  if (P === main && !q && !bare && !map2 && z > 1.5) { // cities: more of them when zoomed in, never two close together
    if (!(C.roadCities && L.areas) && L.cities !== false) for (const [t, x, y] of CITIES.slice(0, 14 * z ** 1.8 | 0)) if (!L.points || !tells(t)) add(t, x, y); if (L.cities !== false) also(); // between capitals no other cities
    if (!roads) for (const k of ORD) { const v = I[k], c = v.city; if (c && v.l[0][2] * s > 34 && !(L.show === "name" && c[0] === v.n)) add(c[0], c[1], c[2]); }
    if (!roads && !lesson) small(96);
  }
  capital();
  if (GEO?.isles && P === main && !q && !lesson && !bare) for (const [name, x, y, w, h, group] of GEO.isles) { // names of islands, smaller and in a color of their own. The name of a group makes room for those of its islands
    const t = PlaceNames.en(name, x), m = Math.max(w, h) * s, f = m > 150 && !group ? 12.5 : 11, u = wide(t, f) / 2 + 3, a = x * s + X, b = y * s + Y; if (z < 1.6 || m < (group ? 36 : 9) || group && m > 420 || !here(a, b)) continue;
    for (const [i, j] of w * s > u * 1.7 || group ? [[a, b], [a, b + h * s * .28 + 6]] : [[a, b + h * s / 2 + 9], [a, b - h * s / 2 - 9], [a + w * s / 2 + u + 2, b], [a - w * s / 2 - u - 2, b]]) { const o = [i - u, j - 7, i + u, j + 7]; if (o[0] < 2 || o[2] > P.w - 2 || !free(P, o)) continue; put(P, "i" + name, textHTML([t], f, "isle"), i, j, o); break; }
  }
  farNames();
  planned?.(); planned = null;
  for (const [k, n] of P.pool) if (!P.used.has(k) && n.off !== true) { n.style.display = "none"; n.off = true; }
}
function overlay(P) { // what belongs to the item that is pointed at or open, and the ring around a small answer. Labels below it make room
  const {x:X, y:Y, s} = P.t, k = shown, used = []; let html = "", twin = false; /* twin: the item has its large label here, the small one goes, also when they do not touch */
  const add = (b, h, x, y, z = 1) => { used.push({b}); html += `<g transform="translate(${x.toFixed(1)} ${y.toFixed(1)})${z === 1 ? "" : ` scale(${z.toFixed(3)})`}">${h}</g>`; };
  if (filt && fhov && !live()) overFilter(P, add); else if (k && !live()) {
    const [px, py, r] = I[k].l[0], cx = px * s + X, cy = py * s + Y, inside = cx > 0 && cy > 0 && cx < P.w && cy < P.h;
    if (L.points) { const c = inside && cityAt(P, cx, cy, I[k].n, [], 14, SIDES, false, true); if (c) add(c.box, onRoad() ? c.html : bareName(c.html), cx, cy); }
    else if (P === main && roads && isShield()) { const h = narrow() ? 27 : 32, t = codeOf(k), w = h * broad(t), o = []; for (const p of spots(k)) { const x = p[0] * s + X, y = p[1] * s + Y, b = [x - w / 2, y - h / 2, x + w / 2, y + h / 2]; if (o.length < 3 && free(P, b, []) && !o.some(c => Math.hypot(c[0] - x, c[1] - y) < 260)) { o.push([x, y]); add(b, `<g class="sh">${shield(L.shield, t)}</g>`, x, y, h / 60); } } }
    else { // the label moves aside for the dot and the name of the city
      const c = I[k].city, x = c && c[1] * s + X, y = c && c[2] * s + Y, town = c && !roads && !bare && (P === lens) === lens.on && !(L.show === "name" && c[0] === I[k].n && !L.areas) && x > 0 && y > 0 && x < P.w && y < P.h, tag = P === lens ? [{b:[0, 0, lens.tag, 32]}] : [];
      let half = null, text = "", z = 1; if (P === main && !lens.on && inside && !I[k].on && !(L.areas && town)) {
        if (L.show === "image") { const old = P.boxes.find(q => q.n === P.pool.get("i" + k)), m = old ? (old.b[2] - old.b[0] - 3) / 2 / picSize(k, 1)[0] : Math.min(58, 34 + r * s * .5) * (L.size || 1); if (I[k].img && !P.used.has("l" + k) && (old || r * s > 9)) { half = picSize(k, m); text = picHTML(k); z = m / 100; } }
        else { const code = L.show !== "name" && codeOf(k), t = code || I[k].n, f = code ? clamp(15, 11 + r * s * .34, 25) : 14.5; half = [wide(t, f) / 2 + 3, f * .6]; text = textHTML([t], f, "lab on"); }
      }
      const px = r * s, ways = half ? [[0, 0], [0, -.4], [0, .4], [-.4, 0], [.4, 0], [0, -.75], [0, .75], [-.7, -.3], [.7, -.3], [-.7, .3], [.7, .3], [0, -1.15], [0, 1.15], [-1.15, 0], [1.15, 0]].map(([u, v]) => { const x = clamp(half[0] + 4, cx + u * px, P.w - half[0] - 4), y = cy + v * px; return [x, y, [x - half[0], y - half[1], x + half[0], y + half[1]]]; }) : [];
      let way = ways[0], name = null; if (town) for (const w of half ? ways : [null]) { name = cityAt(P, x, y, c[0], w ? [{b:w[2]}] : tag, 12.5); if (name) { way = w; break; } }
      if (way) { add(way[2], text, way[0], way[1], z); twin = true; } if (town && L.areas) for (const [, a, b, q] of together(P, [c, ...Object.keys(I).filter(q => I[q].on?.includes(k) && I[q].city).map(q => I[q].city)].map(([t, u, v]) => [t, u * s + X, v * s + Y]))) add(q.box, q.html, a, b); /* all capitals of the country */ else if (town && (name ||= cityAt(P, x, y, c[0], [], 12.5))) add(name.box, name.html, x, y);
    }
  }
  let rings = ""; if (P === main) for (const a of lesson ? lesson.ring : live() && (Q.reveal || marked(Q.type)) ? Q.right : []) if (small(a)) for (const b of flocks(isles(a), 44 / s)) { const cx = (b[0] + b[2]) / 2 * s + X, cy = (b[1] + b[3]) / 2 * s + Y, r = Math.max(24, Math.hypot(b[2] - b[0], b[3] - b[1]) * s / 2 + 10), e = Math.min(cx, cy, P.w - cx, P.h - cy) - 3, at = `cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="${(r > 24 || e < 8 ? r : clamp(12, e, r)).toFixed(1)}"`; rings += `<circle class="ring back" ${at}/><circle class="ring" ${at}/>`; } // one ring for each group of islands, smaller at the edge of the map
  if (P === main && P.rings !== rings) P.gR.innerHTML = P.rings = rings; if (P.top !== html) P.gT.innerHTML = P.top = html;
  for (const c of P.boxes) { const v = used.some(u => hits(u.b, c.b)) || k && !live() && P === main && (c.n === P.pool.get("i" + k) && used.length > 0 || twin && (c.n === P.pool.get("n" + k) || c.n === P.pool.get("t" + k + ".0"))); if (c.n.hid !== v) { c.n.hid = v; c.n.style.visibility = v ? "hidden" : ""; } }
}
const isles = k => I[k].i || I[k].l.slice(0, 1); // where all islands of a country are
function flocks(ps, gap) { // boxes around the points that are closer together than gap, the one with the first point comes first
  const o = []; for (const [x, y] of ps) { let b = [x, y, x, y], ps = [[x, y]]; const near = o.filter(g => g.ps.some(p => Math.hypot(p[0] - x, p[1] - y) < gap)); for (const g of near) { b = [Math.min(b[0], g.b[0]), Math.min(b[1], g.b[1]), Math.max(b[2], g.b[2]), Math.max(b[3], g.b[3])]; ps = ps.concat(g.ps); } const i = near.length ? o.indexOf(near[0]) : o.length; o[i] = {b, ps}; for (const g of near.slice(1)) o.splice(o.indexOf(g), 1); }
  return o.map(g => g.b);
}
const near = memo(k => { // Kiribati is spread over both edges of the map: only the islands around its capital, with their outlines
  const f = I[k].i ? flocks(I[k].i, 40) : []; if (f.length < 2) return core(k); const q = f[0];
  return boxOf([[q[0], q[1]], [q[2], q[3]], ...rings(k).filter(r => { const b = boxOf(r); return b[2] > q[0] - 9 && b[0] < q[2] + 9 && b[3] > q[1] - 9 && b[1] < q[3] + 9; }).flat()]);
});
const small = k => roads ? Math.max(I[k].b[2] - I[k].b[0], I[k].b[3] - I[k].b[1]) * V.s < 34 : I[k].l[0][2] * V.s < 16; // hard to see: it gets a ring in the quiz

/* ---- road filter: the matches of all layers are drawn on top of the faded map. A match is named by its full id, because it can belong to another layer ---- */
let filt = null, fhov = null, kept = ""; // filt: {list: full ids, box, ways: path of each one}, fhov: the match that is pointed at, kept: text of the filter while a quiz runs
const as = (f, fn) => { const a = [cur, I, L]; cur = kindOf(f); I = D.layers[cur].items; L = C.layers.find(l => l.id === cur) || L; try { return fn(keyOf(f)); } finally { [cur, I, L] = a; } }; // does something with an item as if its layer was open
const SIGN = ["is", "us", "zan", "zar", "no"], number = f => as(f, k => fold(digits(k)));
function readFilter(t) { // "N1, R56x" -> [{raw, sign, num}]. null: this is not a list of roads but a name, []: only the letter is there so far
  const q = fold(t).trim(), out = []; let i = 0; if (!q) return null; if (/^(interstate|is|i|u\.? ?s\.?|n|r|rv|fv|e|route|highway|hwy)[\s.-]*$/.test(q)) return [];
  while (i < q.length) {
    const m = q.slice(i).match(/^[\s,;]*(?:(?:(interstate|is|i)|(u\.? ?s\.?)|(n)|(r)|(rv|fv|riksvei|fylkesvei|(?=e\s?\d)))?[\s.-]*(?:(?:route|highway|hwy)[\s.-]*)?)((?:e\s?)?[\dx]{1,4}[a-z]?)(?=[\s,;]|$)/); if (!m) return out.length && /^[\s,;]*[a-z]{0,2}[\s,;.-]*$/.test(q.slice(i)) ? out : null; // the last one is still being typed
    const sign = SIGN[m.slice(1, 6).findIndex(Boolean)]; if (!sign && !/\d/.test(m[6]) && !/^xx/.test(m[6])) return null; i += m[0].length; out.push({raw:m[0].replace(/^[\s,;]+/, "").toUpperCase().replace(/X/g, "x"), sign, num:m[6].replace(/\s/, "")});
  }
  return out;
}
const ROADS = !C.filter ? [] : C.layers.filter(l => l.shield).flatMap(l => Object.keys(D.layers[l.id].items).map(k => ({f:l.id + "/" + k, sign:l.shield, n:fold(digits(k, D.layers[l.id].items))}))).map((r, i) => ({...r, i})); // every road of the page
function matches(terms) { // the roads in the order of the layers and numbers. Without any: those that start like this, because the number may not be complete yet
  const has = new Set(), none = [], rx = (t, end) => new RegExp("^" + t.num.replace(/x/g, "\\d") + end), get = (t, end) => ROADS.filter(r => (!t.sign || t.sign === r.sign) && rx(t, end).test(r.n)); let start = false;
  for (const t of terms) { const m = get(t, "[a-z]?$"); if (!m.length) none.push(t.raw); m.forEach(r => has.add(r)); } if (!has.size && terms.length === 1 && !terms[0].num.includes("x")) { get(terms[0], "").forEach(r => has.add(r)); start = has.size > 0; }
  const at = r => C.layers.findIndex(l => l.id === kindOf(r.f)); return {list:[...has].sort((a, b) => at(a) - at(b) || parseInt(a.n) - parseInt(b.n) || a.i - b.i).map(r => r.f), none, start};
}
const lines = new Map(), lineOf = f => { if (!lines.has(f)) lines.set(f, as(f, k => rings(k))); return lines.get(f); };
function drawFilter() { // above the roads of the layer, below the outline
  for (const e of view.querySelectorAll(".found")) e.remove(); document.body.classList.toggle("filter", !!filt); if (!filt) return; const g = el("g", {class:"found"}); view.insertBefore(g, marks);
  el("path", {d:filt.list.map(f => itemOf(f).line).join(""), class:"case"}, g); filt.ways = {}; for (const f of filt.list) filt.ways[f] = el("path", {d:itemOf(f).line, class:"way"}, g); paintFilter();
}
function paintFilter() { if (filt && !live()) for (const f of filt.list) filt.ways[f].style.stroke = as(f, tint); }
function labelFilter(P) { // every match has a shield: on the road, or beside it with a thin line if there is no room
  const {x:X, y:Y, s} = P.t, h = narrow() ? 22 : 26, own = {}, shown = (x, y) => x > 0 && y > 0 && x < P.w && y < P.h; filt.at = {};
  const set = (f, i, x, y, u, v) => { const t = number(f).toUpperCase(), w = h * broad(t, as(f, () => L.shield)), box = [u - w / 2 - 2, v - h / 2 - 2, u + w / 2 + 2, v + h / 2 + 2]; if (!free(P, box)) return false; const z = h / 60; put(P, "f" + f + "." + i, `<g class="sh">${shield(as(f, () => L.shield), t)}</g>`, u, v, box, z); if (u !== x || v !== y) { put(P, "l" + f, `<path class="lead" d="M0 0L${(x - u).toFixed(0)} ${(y - v).toFixed(0)}"/>`, u, v, box); const n = P.pool.get("l" + f); if (!n.low) { P.gL.prepend(n); n.low = true; } } (own[f] ||= []).push([x, y]); filt.at[f] ||= [u, v]; return true; };
  const list = filt.list.map(f => [f, as(f, k => spots(k)).slice(0, 32).map(p => [p[0] * s + X, p[1] * s + Y])]).sort((a, b) => as(a[0], longOf) - as(b[0], longOf)), late = [];
  for (const [f, ps] of list) { let i = 0; for (; i < ps.length; i++) if (shown(...ps[i]) && set(f, i, ...ps[i], ...ps[i])) break; if (i === ps.length) late.push([f, ps]); }
  for (const [f, ps] of late) { const p = ps.find(q => shown(...q)); if (!p) continue; let done = false; for (const r of [24, 34, 46, 60, 78, 98]) { for (let a = 0; a < 12 && !done; a++) done = set(f, "b", ...p, Math.round(p[0] + r * Math.cos(a * Math.PI / 6)), Math.round(p[1] + r * Math.sin(a * Math.PI / 6))); if (done) break; } }
  if (filt.list.length <= 40) for (const [f, ps] of list) for (const [i, p] of ps.entries()) if (own[f]?.length < 4 && shown(...p) && own[f].every(q => Math.hypot(q[0] - p[0], q[1] - p[1]) > (narrow() ? 190 : 280))) set(f, i, ...p, ...p); // long roads: more than one
}
function overFilter(P, add) { // the match that is pointed at: a larger shield
  const p = filt.at?.[fhov] || as(fhov, k => spots(k)).map(p => [p[0] * P.t.s + P.t.x, p[1] * P.t.s + P.t.y]).find(p => p[0] > 20 && p[1] > 20 && p[0] < P.w - 20 && p[1] < P.h - 20); if (!p) return; const h = narrow() ? 30 : 36, t = number(fhov).toUpperCase(), w = h * broad(t, as(fhov, () => L.shield));
  add([p[0] - w / 2, p[1] - h / 2, p[0] + w / 2, p[1] + h / 2], `<g class="sh">${shield(as(fhov, () => L.shield), t)}</g>`, p[0], p[1], h / 60);
}
function viewOf(b) { // all matches in the part of the map without buttons. Not closer than one can still see where it is
  const all = fitted(), w = map.clientWidth, h = map.clientHeight, a = narrow() ? [24, 66, w - 24, h - 90] : [80, 34, w - 44, h - 34], s = Math.min((a[2] - a[0]) / Math.max(.01, b[2] - b[0]), (a[3] - a[1]) / Math.max(.01, b[3] - b[1]), all.s * 5); return s <= all.s ? null : keep({s, x:(a[0] + a[2] - (b[0] + b[2]) * s) / 2, y:(a[1] + a[3] - (b[1] + b[3]) * s) / 2});
}
let before = null; // the view before the filter
function setFilter(list, quick) {
  const same = list && filt && list.join() === filt.list.join(); if (same || !list && !filt) return; if (list && !filt && !before) before = settled ? "all" : V; fhov = null; pinned = shown = null; hl.d = null; if (list) hideTip();
  filt = list ? {list, box:boxOf(list.flatMap(f => { const b = itemOf(f).b; return [[b[0], b[1]], [b[2], b[3]]]; }))} : null; looks++; drawFilter();
  if (filt) { const v = viewOf(filt.box); if (v) { settled = false; moveTo(v, quick); } else fit(undefined, quick); } else { if (before === "all") fit(undefined, quick); else if (before) { settled = false; moveTo(keep(before), quick); } before = null; }
  show(null);
}
let sought = ""; const address = t => { sought = t; HIST.follow(); }; // a road filter is part of the address, see openLink
function runFilter(t, quick) { // true: the text is a list of roads
  const terms = readFilter(t); $("#fx").hidden = !t; kept = ""; if (!terms) { setFilter(null); address(""); return false; }
  const {list, none, start} = matches(terms), n = list.length; found = []; listOpen(false); address(terms.length ? t.trim() : ""); setFilter(n ? list : null, quick);
  $("#found").innerHTML = [none.length ? `Keine Straße ${esc(none.join(", "))} auf dieser Karte.` : "", n ? `<b>${n} ${n === 1 ? "Straße" : "Straßen"}</b>${start ? ` ${n === 1 ? "beginnt" : "beginnen"} so` : ""}` : ""].filter(Boolean).join(" ");
  if (!n) pin(null); return true;
}
const listHTML = () => `<div id="matches">${filt.list.map(f => { const v = itemOf(f); return `<button data-f="${esc(f)}">${shieldIcon(as(f, () => L.shield), number(f).toUpperCase(), 30)}<span>${v.from && v.to ? `${esc(v.from)} – ${esc(v.to)}` : esc(v.n)}</span></button>`; }).join("")}</div>`;
function overMatch(f) { if (f === fhov || live()) return; fhov = f; for (const e of $$("#matches [data-f]")) e.classList.toggle("on", e.dataset.f === f); map.classList.toggle("hand", !!f && !isPure()); frame(); }
function openMatch(f) { const k = kindOf(f); fhov = null; if (k !== mode) setLayer(k); pin(keyOf(f)); if (!inView(pinned)) fit(); if (narrow()) toMapTop(); }
const back = () => { const f = pinned && full(pinned); pin(null); if (filt) { const e = $$("#matches [data-f]").find(e => e.dataset.f === f); e?.focus({preventScroll:true}); e?.scrollIntoView({block:"nearest"}); } }; // closes the open road, the list is there again
const noFilter = () => { if (C.filter) runFilter("", false); clearFind(true); };

let raf = 0; const frame = () => { raf ||= requestAnimationFrame(() => { raf = 0; paint(); }); }; // at most one repaint per frame
function paint() { glide.hold(repaint); } // a real function: picker.js calls window.paint
const slide = () => { if (!ptr.size || !glide.move(V)) frame(); }; // slide: the map only moves, nothing else has changed
function repaint() { if (!map.clientWidth) return; // the quiz of the day shows its result instead of the map
  glide.drawn(V); main.t = V; main.w = map.clientWidth; main.h = map.clientHeight; view.setAttribute("transform", `translate(${V.x} ${V.y}) scale(${V.s})`); dots(); document.body.classList.toggle("pure", bare);
  const q = live(); outline(!q ? shown : roads ? hov : null); $("#stage").classList.toggle("focus", q && !roads && KS.length <= 120 && !!hov && !dim(hov));
  const sig = [V.x, V.y, V.s, main.w, main.h, bare, looks, pictures].join(); if (sig !== main.sig) { main.sig = sig; layout(main); } placeLens(); /* after the names, it stands beside them */ overlay(main); if (lens.on) { if (lens.sig !== lens.drawn) { lens.drawn = lens.sig; layout(lens); } overlay(lens); }
  refs.draw();
}

/* ---- zoom window: beside a tiny area that is pointed at or open, or that has to be clicked in the quiz. It never covers the area ---- */
function placeLens() { lens.on = !roads && !L.points && !onRoad() && openLens(); $("#lens").hidden = !lens.on; if (!lens.on) lens.key = ""; else if (live()) dodge(); }
function dodge() { // no free place for the zoom window: the name of a town it covers moves to another side of its dot
  for (const c of main.boxes) if (c.town && c.n.parentNode && hits(c.b, lens.at.map((v, i) => i < 2 ? v - 2 : v + 2))) { const [key, x, y] = c.n.put, a = lens.at; if (x > a[0] - 6 && x < a[2] + 6 && y > a[1] - 6 && y < a[3] + 6) continue; /* its dot is below it, too */ const got = cityAt(main, x, y, key.slice(1), [...main.boxes.filter(b => b !== c && !b.spare), {b:[a[0] - 3, a[1] - 3, a[2] + 3, a[3] + 3]}], 12, FAR, true); if (got) { c.n.innerHTML = c.n.html = /town told/.test(c.n.html) ? strong(got.html) : got.html; c.n.aside = true; c.b = got.box; } }
}
function openLens() {
  const box = $("#lens"), ask = live() && Q.reveal && !marked(Q.type), k = lens.k = ask ? Q.key : !live() && !bare && shown; box.classList.toggle("ask", !!ask); if (!k) return false;
  const st = map.getBoundingClientRect(), o0 = $("#stage").getBoundingClientRect(), q = near(k), a = [q[0] * V.s + V.x, q[1] * V.s + V.y, q[2] * V.s + V.x, q[3] * V.s + V.y], W = st.width, H = st.height;
  if (a[2] < 0 || a[3] < 0 || a[0] > W || a[1] > H || Math.max(a[2] - a[0], a[3] - a[1]) > (ask ? 90 : 54) || ask && !Q.right.every(small)) return false; // out of view, or big enough already
  const things = $$("#hud:not([hidden]),#land,#zoom button,#vMap,#ver,#snd>button,#unfold:not([hidden])").map(e => { const b = e.getBoundingClientRect(); const m = e.id === "ver" ? 7 : 0 /* its tap area is larger than the drawing */; return [b.left - st.left - m, b.top - st.top - m, b.right - st.left + m, b.bottom - st.top + m]; });
  if (ask) for (const n of [Q.wrong, ...Q.right]) if (n) for (const [x, y] of n === k ? isles(k) : [I[n].l[0]]) { const u = x * V.s + V.x, v = y * V.s + V.y; things.push([u - 26, v - 26, u + 26, v + 26]); } // what was clicked stays visible
  const key = [full(k), ask, V.x, V.y, V.s, W, H].join(); if (key === lens.key && !(ask && things.some(t => hits(t, lens.at)))) return fillLens(); // it must not jump away from the mouse
  const r = ask ? [a[0] - 34, a[1] - 34, a[2] + 34, a[3] + 34] : a, bw = (q[2] - q[0]) * 1.9, bh = (q[3] - q[1]) * 1.9, ar = clamp(.8, bw / bh, 1.4), vw = Math.max(bw, bh * ar, 24 / V.s), at = ([x, y]) => [x * V.s + V.x, y * V.s + V.y], tap = leadTo.from && performance.now() - leadTo.from[2] < 2000 && [leadTo.from[0] - st.left, leadTo.from[1] - st.top];
  const from = ask && Q.type === "find" && Q.wrong ? tap || at(I[Q.wrong].l[0]) : null, line = from && [from, Q.right.flatMap(n => I[n].l.map(at)).sort((a, b) => Math.hypot(a[0] - from[0], a[1] - from[1]) - Math.hypot(b[0] - from[0], b[1] - from[1]))[0]];
  const best = lensPlace({W, H, ar, r, things, line, names:ask ? main.boxes.filter(c => c.n.parentNode).map(c => [c.b, c.town ? c.n.put.slice(1) : null, c.n.put[0][0] === "b" ? 1 : 4]) : [], sizes:narrow() ? ask ? [170, 135, 110, 90, 76] : [170, 135, 110] : W < 500 || H < 400 ? [170, 135, 110, 90, 72] : [280, 230, 180, ...ask ? [140] : []], all:ask ? 999 : 110, pts:KS.map(n => at(I[n].l[0])), each:Math.min(4, 200 / KS.length)}), {w, h} = best; // what was on the map before the answer stays visible: names, the answers, the line between them
  const s = w / vw, tag = box.lastElementChild; lens.w = w; lens.h = h; lens.t = {s, x:w / 2 - (q[0] + q[2]) / 2 * s, y:h / 2 - (q[1] + q[3]) / 2 * s}; lens.key = key; lens.at = [best.x, best.y, best.x + w + 4, best.y + h + 4];
  lens.svg.setAttribute("width", w); lens.svg.setAttribute("height", h); box.style.transform = `translate(${Math.round(best.x + st.left - o0.left)}px,${Math.round(best.y + st.top - o0.top)}px)`;
  tag.hidden = !!ask; tag.textContent = codeOf(k) || I[k].n; tag.style.background = paper(k); tag.style.color = inkOn(k); lens.tag = Math.min(w, wide(tag.textContent, 16) + 20); return fillLens();
}
function fillLens() { // the shapes in the zoom window look like those on the map
  const sig = [lens.key, looks].join(); if (sig === lens.sig) return true; lens.sig = sig; const {x, y, s} = lens.t, g = lens.view, b = [-x / s, -y / s, (lens.w - x) / s, (lens.h - y) / s];
  g.textContent = ""; g.setAttribute("transform", `translate(${x} ${y}) scale(${s})`); if (B.land) el("path", {d:B.land, class:"land"}, g); if (B.borders) el("path", {d:B.borders, class:"nb"}, g);
  for (const e of view.querySelectorAll(".areas .r:not(.tiny)")) if (hits(b, I[e.dataset.k].b)) { const c = e.cloneNode(); c.classList.remove("hot"); g.append(c); } for (const k of KS) for (const [x, y, r] of I[k].i || []) if (r * s < 4 && x > b[0] && x < b[2] && y > b[1] && y < b[3]) el("circle", {cx:x, cy:y, r:4 / s, class:E[k].getAttribute("class").replace(" hot", "") + " tiny", style:`fill:${E[k].style.fill}`}, g); if (alt) for (const e of view.querySelectorAll(".lines.top,.coast")) g.append(e.cloneNode()); if (!live()) for (const c of ["back", "front"]) el("path", {d:I[lens.k].d, class:"hl " + c}, g);
  return true;
}

/* ---- moving the map ---- */
let slim = null; addEventListener("resize", () => slim = null, true); const narrow = () => slim ??= innerWidth < 560 || innerWidth <= 820 && innerHeight > 500, zoomed = () => V.s / fitted().s; // 1 = the whole country is in view. narrow() is remembered until the window changes: innerWidth lays out the page after each change, and it is asked for every country
let anim = 0, goal = null, settled = true; // goal: the view the map is on its way to. settled: nobody has zoomed or moved it by hand
function moveTo(t, quick) {
  refs.moved(); cancelAnimationFrame(anim); goal = null; if (quick || calm.matches) { V = t; return slide(); } goal = t; const a = {...V}, t0 = performance.now();
  const step = n => { const p = clamp(0, (n - t0) / 350, 1), e = 1 - (1 - p) ** 3; if (p >= 1) { V = t; goal = null; } else { V = {x:a.x + (t.x - a.x) * e, y:a.y + (t.y - a.y) * e, s:a.s + (t.s - a.s) * e}; anim = requestAnimationFrame(step); if (glide.move(V)) return; } paint(); }; anim = requestAnimationFrame(step);
}
let edges = [], room = {}; // edges: points close together on all borders and roads, room: the last result of whole()
function trace() { // the points on the borders or roads of the layer, one for each small square
  const g = (VIEW[2] - VIEW[0]) / 400, seen = new Set(); edges = []; room = {}; if (L.dots) for (const k of KS) for (const l of I[k]?.l || []) edges.push([l[0], l[1]]); /* tiny countries are only a dot */ for (const k of KS) for (const r of rings(k)) for (let i = 1; i < r.length; i++) { const p = r[i - 1], q = r[i], n = Math.ceil(Math.hypot(q[0] - p[0], q[1] - p[1]) / g) || 1; for (let j = 0; j < n; j++) { const x = p[0] + (q[0] - p[0]) * j / n, y = p[1] + (q[1] - p[1]) * j / n, id = (x / g | 0) * 4096 + (y / g | 0); if (!seen.has(id)) { seen.add(id); edges.push([x, y]); } } }
}
function place([x0, y0, x1, y1], things) { // the largest view of the country inside this part of the map that keeps clear of the buttons: moved aside first, then smaller
  const b = VIEW, S = Math.min((x1 - x0) / (b[2] - b[0]), (y1 - y0) / (b[3] - b[1])), v = (s, i, j) => { const w = x1 - x0 - (b[2] - b[0]) * s, h = y1 - y0 - (b[3] - b[1]) * s; return {s, x:x0 + w * i - b[0] * s, y:y0 + h * j - b[1] * s, d:Math.hypot(w * (i - .5), h * (j - .5))}; };
  for (let f = 1; f > .45; f -= .02) { const o = []; for (let i = 0; i < 11; i++) for (let j = 0; j < 11; j++) o.push(v(S * f, i / 10, j / 10)); o.sort((a, b) => a.d - b.d); for (const t of o) if (!things.some(q => edges.some(([x, y]) => { const a = x * t.s + t.x, b = y * t.s + t.y; return a > q[0] && a < q[2] && b > q[1] && b < q[3]; }))) return t; }
  return v(S, .5, .5);
}
function things() { const st = map.getBoundingClientRect(); return $$("#zoom button,#vMap,#land,#ver,#snd>button" + (innerHeight <= 500 ? ",#tip:not([hidden])" : "")).map(e => e.getBoundingClientRect()).filter(r => r.width).map(r => [r.left - st.left - 7, r.top - st.top - 7, r.right - st.left + 7, r.bottom - st.top + 7]); } // the buttons on the map
function whole() {
  const w = map.clientWidth, h = map.clientHeight, pad = narrow() ? 12 : 22, all = things(), key = [cur, w, h, all].join(); if (key === room.key) return room.v;
  const beside = () => place([pad, pad, w - pad, h - pad], all); let v;
  v = beside();
  room = {key, v:{s:v.s, x:v.x, y:v.y}}; return room.v;
}
window.mapButtons = () => { if (settled) fit(home(), true); }; // the sound button comes after everything else (sound.js): the map makes room for it, too
function fitted(b) { // the view that shows box b in the free part of the map. Without a box: the whole country
  if (!b) return {...whole()};
  const w = map.clientWidth, h = map.clientHeight, pad = narrow() ? 12 : 22, max = fitted().s * (roads ? 16 : live() && marked(Q.type) ? 30 : 9) /* a tiny asked country has to be seen, too */, s = Math.min((w - 2 * pad) / (b[2] - b[0]), (h - 2 * pad) / (b[3] - b[1]), max);
  const at = (s, i, j) => ({s, x:pad + (w - 2 * pad - (b[2] - b[0]) * s) * i - b[0] * s, y:pad + (h - 2 * pad - (b[3] - b[1]) * s) * j - b[1] * s}); if (!lesson || !lesson.on.size) return at(s, .5, .5);
  const q = things(), p = [...lesson.on].filter(k => I[k]).map(k => I[k].l[0]), free = t => !p.some(([x, y]) => { const a = x * t.s + t.x, c = y * t.s + t.y; return q.some(r => a > r[0] && a < r[2] && c > r[1] && c < r[3]); });
  for (let f = 1; f > .5; f -= .05) for (const [i, j] of [[.5, .5], [1, .5], [.5, 0], [1, 0], [.5, 1], [0, .5]]) if (free(at(s * f, i, j))) return at(s * f, i, j); // an area of the lesson must not lie below a button
  return at(s, .5, .5);
}
const both = ks => { const b = boxOf(ks.flatMap(k => { const c = near(k); return [[c[0], c[1]], [c[2], c[3]]]; })), x = (b[2] - b[0]) * .35, y = (b[3] - b[1]) * .35; return [b[0] - x, b[1] - y, b[2] + x, b[3] + y]; }; // two countries and what is around them
function closeUp(k) { if (L.points) return undefined; // a small asked item is enlarged, but only so far that one still sees where it is
  const b = roads ? I[k].b : core(k), s0 = fitted().s, size = Math.max(b[2] - b[0], b[3] - b[1], .01) * s0, r = narrow() ? 60 : 110; if (size >= r) return undefined;
  const s = s0 * Math.max(Math.min(narrow() ? 6 : 4, r / size), 28 / size), pad = narrow() ? 24 : 44, w = (map.clientWidth - pad) / s / 2, h = (map.clientHeight - pad) / s / 2, x = (b[0] + b[2]) / 2, y = (b[1] + b[3]) / 2; return [x - w, y - h, x + w, y + h];
}
const home = () => lesson ? lesson.box() : rivals() ? both(rivals()) : live() && marked(Q.type) ? closeUp(Q.key) : live() && Q.group && !roads && !L.clues ? boxOf(KS.filter(k => I[k].g === Q.group).flatMap(k => { const b = near(k); return [[b[0], b[1]], [b[2], b[3]]]; })) : partBox(), fit = (b, quick) => { settled = true; moveTo(fitted(b), quick); };
let solid = []; // points of the country: some of them always stay in view
const deepest = () => Math.max(fitted().s * (L.dots ? 70 : 26), Math.min(120, 26 / Math.min(...KS.map(k => I[k].l[0][2] || 9)))); // as far in as it goes: the smallest area is easy to hit
function keep(v) { // never lose the country: some land always stays in view. There is always room to move, so that nothing is stuck at the edge
  const w = map.clientWidth, h = map.clientHeight, f = VIEW, edge = (pos, a, b, W) => { const S = (b - a) * v.s, m = W * (.2 + .2 * clamp(0, (S / W - 1) * 2, 1)); return clamp(Math.min(0, W - S) - m - a * v.s, pos, Math.max(0, W - S) + m - a * v.s); };
  v = {s:v.s, x:edge(v.x, f[0], f[2], w), y:edge(v.y, f[1], f[3], h)};
  const m = Math.min(80, w / 4, h / 4); let best = null; for (const [cx, cy] of solid) { const x = cx * v.s + v.x, y = cy * v.s + v.y, dx = Math.max(m - x, 0) + Math.min(w - m - x, 0), dy = Math.max(m - y, 0) + Math.min(h - m - y, 0), d = Math.hypot(dx, dy); if (!d) return v; if (!best || d < best[0]) best = [d, dx, dy]; }
  const mid = new DOMPoint((w / 2 - v.x) / v.s, (h / 2 - v.y) / v.s); if (roads || L.points ? landPath?.isPointInFill(mid) : KS.some(k => { const b = I[k].b; return mid.x > b[0] && mid.x < b[2] && mid.y > b[1] && mid.y < b[3] && E[k].isPointInFill(mid); })) return v; // in the middle of a big area
  return best ? {s:v.s, x:v.x + best[1], y:v.y + best[2]} : v;
}
function zoomAt(f, cx = map.clientWidth / 2, cy = map.clientHeight / 2, smooth) {
  const from = smooth && goal || V, whole = fitted(), s = Math.min(deepest(), from.s * f); settled = s <= whole.s; if (settled) return moveTo(whole, !smooth); // the whole country is as far out as it goes
  const k = s / from.s; moveTo(keep({s, x:cx - (cx - from.x) * k, y:cy - (cy - from.y) * k}), !smooth);
}
const inView = k => (roads ? spots(k) : [I[k].l[0]]).some(([x, y]) => { const a = x * V.s + V.x, b = y * V.s + V.y; return a > 12 && b > 12 && a < map.clientWidth - 12 && b < map.clientHeight - 12; });
const reach = k => { if (!inView(k)) fit(home()); else frame(); }, toMapTop = () => { if (narrow()) $("#stage").scrollIntoView({block:"start"}); };
let was = [0, 0];
function refit() { if (!map.clientWidth) return; // the map has another size: the whole country again, or the same place if the map was moved
  const n = [map.clientWidth, map.clientHeight]; if (n.join() === was.join()) return; const c = [(was[0] / 2 - V.x) / V.s, (was[1] / 2 - V.y) / V.s]; was = n;
  if (settled) fit(home(), true); else { cancelAnimationFrame(anim); goal = null; const s = Math.max(V.s, fitted().s); V = keep({s, x:n[0] / 2 - c[0] * s, y:n[1] / 2 - c[1] * s}); } paint();
}
map.addEventListener("wheel", e => { e.preventDefault(); const r = map.getBoundingClientRect(); zoomAt(Math.exp(-e.deltaY * .0016), e.clientX - r.left, e.clientY - r.top); }, {passive:false});
const ptr = new Map(); let dragged = false, start = null, down = null;
glide.pane.addEventListener("pointerdown", e => { down = [e.clientX, e.clientY]; ptr.set(e.pointerId, down); if (ptr.size === 1) { dragged = false; start = down; } });
addEventListener("pointermove", e => {
  const p = ptr.get(e.pointerId); if (!p) return; const r = map.getBoundingClientRect();
  if (ptr.size === 1) { if (!dragged && Math.hypot(e.clientX - start[0], e.clientY - start[1]) < 6) return; dragged = true; settled = false; refs.moved(); map.classList.add("drag"); cancelAnimationFrame(anim); goal = null; V = keep({s:V.s, x:V.x + e.clientX - p[0], y:V.y + e.clientY - p[1]}); slide(); }
  else { const o = [...ptr].find(([i]) => i !== e.pointerId)[1], f = Math.hypot(e.clientX - o[0], e.clientY - o[1]) / Math.max(1, Math.hypot(p[0] - o[0], p[1] - o[1])); dragged = true; zoomAt(f, (e.clientX + o[0]) / 2 - r.left, (e.clientY + o[1]) / 2 - r.top); }
  ptr.set(e.pointerId, [e.clientX, e.clientY]);
});
for (const n of ["pointerup", "pointercancel"]) addEventListener(n, e => { ptr.delete(e.pointerId); map.classList.remove("drag"); });
$("#zi").onclick = () => zoomAt(1.7, undefined, undefined, true); $("#zo").onclick = () => zoomAt(1 / 1.7, undefined, undefined, true); $("#zr").onclick = () => fit(); $("#part").onclick = () => wholeMap();

/* ---- what is under the pointer ---- */
const toMap = (x, y) => { const r = map.getBoundingClientRect(); return [(x - r.left - V.x) / V.s, (y - r.top - V.y) / V.s]; }, REACH = e => e.pointerType === "touch" ? 18 : 12;
function under(e) {
  if (!live() && !lesson?.test && main.beside.length && map.contains(e.target)) { const r = map.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top, c = main.beside.find(([, b]) => x > b[0] && x < b[2] && y > b[1] && y < b[3]); if (c) return c[0]; } // a picture or name beside its area stands for it
  if (L.points) { if (!map.contains(e.target)) return null; const [x, y] = toMap(e.clientX, e.clientY); let best = null, m = asking() && onRoad() ? 1e9 : (e.pointerType === "touch" ? 44 : asking() ? 34 : 16) / V.s; for (const k of KS) { const d = Math.hypot(I[k].l[0][0] - x, I[k].l[0][1] - y); if (d < m) { m = d; best = k; } } return best; } // the nearest one. On the road map no dot is shown: every click counts for the nearest one
  if (!roads) { const k = e.target.dataset?.k, own = k && I[k]?.t; return own && lesson && !lesson.on.has(k) && lesson.on.has(own) ? own : k; } /* in a lesson the Isle of Man stands for its country */ // roads: the nearest one, they are too thin and too close together to rely on the drawing
  const [x, y] = toMap(e.clientX, e.clientY), max = REACH(e) / V.s; let best = null, m = max; if (filt && !live()) { for (const f of filt.list) { const d = distTo(itemOf(f).b, lineOf(f), x, y, max); if (d < m - 1e-6) { m = d; best = f; } } return best; } // only the matches
  for (const k of KS) { if (dim(k)) continue; const d = roadDist(k, x, y, max); if (d < m - 1e-6) { m = d; best = k; } } return best;
}
const away = (k, x, y) => Math.min(...(I[k].i || I[k].l).map(p => Math.hypot(p[0] * V.s + V.x - x, p[1] * V.s + V.y - y))); // pixels to the nearest label point
function meant(k, e, R = Q.right, shows = Q.reveal) { // the answer a click stands for. Right next to a tiny asked area counts, unless the middle of the area that was really hit is closer
  if (R.includes(k)) return k; const b = map.getBoundingClientRect(), x = e.clientX - b.left, y = e.clientY - b.top, touch = e.pointerType === "touch";
  if (roads) { const [u, v] = toMap(e.clientX, e.clientY), max = REACH(e) / V.s; return R.find(q => roadDist(q, u, v, max) <= max) || k; } // roads share stretches
  return R.find(q => (I[q].i || I[q].l).some((p, i) => { const px = p[2] * V.s, ring = shows && (!i || I[q].i); return (ring ? px < 16 : px < (touch ? 10 : 7)) && Math.hypot(p[0] * V.s + V.x - x, p[1] * V.s + V.y - y) < (ring ? 26 : touch ? 16 : 10); }) && (shows || !k || away(q, x, y) < away(k, x, y))) || k;
}
const twice = e => e.detail > 1 && performance.now() - Q.at < 500; // second half of a double click on the last answer
map.addEventListener("click", e => {
  if (dragged) return; if (e.pointerType === "touch" && down) { const [clientX, clientY] = down, o = document.elementFromPoint(clientX, clientY); e = {clientX, clientY, target:o && map.contains(o) ? o : e.target, detail:e.detail, pointerType:"touch"}; } // phones move a tap a few pixels toward a neighbor: take the real place
  if (lesson) return lesson.click(under(e), e);
  if (picking()) return picker.take(under(e)); if (isPure()) { if (pinned) { clearFind(); pin(null); } return; }
  const k = under(e); if (rivals()) { if (rivals().includes(k) && !twice(e)) answer(k); return; } if (live()) { if (twice(e) || marked(Q.type) || picked(Q.type) || typed() && !Q.reveal) return; const a = meant(k, e); if (a && (Q.right.includes(a) || !dim(a) || !Q.reveal && sameOf(Q.key).includes(a))) answer(a); return; }
  if (filt) { if (k && k !== (pinned && full(pinned))) openMatch(k); else back(); return; }
  if (e.pointerType === "touch") hov = null; clearFind(); pin(k && k !== pinned ? k : null);
});
let hov = null, moved = null;
function point(k) { // the pointer is over another item
  if (lesson) return lesson.over(k || null, true);
  if (picking()) return picker.hover(k || null); if (filt && !live()) return overMatch(isPure() ? null : k || null); if (rivals()) { if (!rivals().includes(k)) k = null; } else if (live() && (marked(Q.type) || picked(Q.type) || typed())) k = null; if (k === hov) return; const old = hov; hov = k || null; map.classList.toggle("hand", !!k && !isPure());
  if (live()) { if (!roads) { E[old]?.classList.remove("hot"); if (k && !dim(k) && !onRoad()) E[k].classList.add("hot"); } frame(); } else if (!pinned && !isPure()) show(hov);
}
map.addEventListener("pointermove", e => { if (e.pointerType === "touch" || ptr.size) return; if (!moved) requestAnimationFrame(() => { const m = moved; moved = null; if (m && !ptr.size && (roads || m.target.isConnected)) point(under(m) || null); }); moved = {clientX:e.clientX, clientY:e.clientY, target:e.target, pointerType:e.pointerType}; });
map.addEventListener("pointerleave", () => { moved = null; point(null); });
$("#lens").onclick = e => { // the click has to hit the area, a few pixels beside it are fine
  if (!live() || !Q.reveal || twice(e)) return; const r = lens.svg.getBoundingClientRect(), {x, y, s} = lens.t, at = (dx, dy) => new DOMPoint((e.clientX - r.left + dx - x) / s, (e.clientY - r.top + dy - y) / s);
  answer(Q.right.find(k => [[0, 0], [7, 0], [-7, 0], [0, 7], [0, -7]].some(d => E[k].isPointInFill(at(...d)))) || KS.find(k => E[k].isPointInFill(at(0, 0))));
};

/* ---- side panel ---- */
let shown = null, pinned = null, openG = store.get("group", true); // shown: pointed at or open, pinned: stays open; openG: the sentence about the group is open until it is closed by hand
const hideTip = () => { if (!$("#tip").hidden) { $("#tip").hidden = true; save("learn.tip", 1); } };
const landsOf = k => KS.filter(q => I[q].t === k), ownerOf = k => I[I[k].t].of || I[I[k].t].n, whose = k => I[k].t ? `${I[k].n} (${ownerOf(k)})` : inText(I[k].of || I[k].n); // territories of a country, the country of a territory
const cityWord = () => L.cityLabel || (L.ask === "number" ? "Größte Stadt" : "Hauptstadt"), swatch = g => L.tints ? "" : `<i class="sw" style="background:hsl(${g.h} ${g.s}% ${roads ? 48 : 62}%)"></i>`;
/* one thing at a time in the panel: what is open or pointed at, or else the rest of it. The result of a round stands alone: it stays until it is closed, the map only lights up */
let scrolled = 0;
function details(on) {
  const b = document.body.classList, p = $("#panel"), alone = !!Q?.over, v = on && !alone, was = b.contains("detail"); b.toggle("result", alone); if (v && !was) scrolled = p.scrollTop;
  b.toggle("detail", v); if (v) p.scrollTop = 0; else if (was) p.scrollTop = scrolled;
}
function pin(k) { if (k && partOn() && !partKeys().has(k)) wholeMap(true); pinned = k || null; show(pinned); }
const open = f => { if (kindOf(f) !== cur) { shown = pinned = null; use(kindOf(f)); } pin(keyOf(f)); }; // shows an item by its full id, also one of the extra set
const clueRow = (k, a) => { const n = I[k].on.length, more = vsOf(k) ? a ? `nicht ${I[notHere(k)].n}` : I[I[k].on[0]].n : a && !I[k].on.includes(a) ? "manchmal hier" : n === 1 ? a ? L.also?.[k] || I[k].but && !I[k].like ? "fast nur hier" : "nur hier" : I[I[k].on[0]].n : a ? `hier und in ${n - 1} ${n > 2 ? "anderen" : "anderem"}` : n > 4 ? `${n} ${AREA()[1]}` : andList(I[k].on.map(q => I[q].n)); return `<button class="clue" data-clue="${k}"><img src="${esc(pic(k))}" alt="" loading="lazy"><span><strong>${esc(I[k].n)}</strong><br><span class="soft">${esc(more)}</span></span></button>`; };
const duo = k => `<div class="duo">${I[k].two.map(q => { const p = photosOf(q); return p.length ? shot(another(q, p), Cap(THING())) : `<img src="${esc(pic(q))}" alt="${esc(Cap(THING()))}">`; }).join("<b>+</b>")}</div>`;
const others = k => !C.together ? "" : C.layers.filter(l => l !== L && l.clues).map(l => { const o = D.layers[l.id].items, ks = Object.keys(o).filter(q => o[q].on && (!scoped(l.id) || o[q].sv === 2) && (o[q].on.includes(k) || l.also?.[q]?.includes(k))).sort((a, b) => o[a].on.length - o[b].on.length); return ks.length ? `<p class="small soft">${esc(l.label)}</p><div class="clues">${ks.map(q => `<button class="clue" data-other="${l.id}/${q}"><img src="${esc(src(o[q].img))}" alt="" loading="lazy"><span><strong>${esc(o[q].n)}</strong></span></button>`).join("")}</div>` : ""; }).join(""); // what the other parts of the page say about this country
function showClue(k, box) { // an open clue: what it looks like and where it is found. An area: its clues, the strongest first
  const v = I[k], hint = restOf(k), also = L.also?.[k] || []; let html = `<div id="code"><strong>${esc(v.n)}${dirOf(v.n)}</strong><button class="x" id="x" aria-label="Schließen" title="Schließen (Esc)">×</button></div>`;
  if (v.on) html += `${v.two ? `<div class="clues">${v.two.map(q => clueRow(q)).join("")}</div><p>Beides zusammen: nur in ${areaList(v.on)}.</p>` : `<div class="pic${v.sign?.length > 1 ? " plates" : photosOf(k).length > 1 ? " many" : ""}">${photosOf(k).slice(0, 4).map(p => shot(p, `Foto: ${v.n}`, true)).join("") || (v.sign ? picsOf(k).slice(0, 4) : [v.img]).map(u => typeof Look === "undefined" ? `<img src="${esc(src(u))}" alt="${esc(v.n)}">` : Look.drawing(k, src(u), v.n)).join("")}</div>${typeof Look === "undefined" || photosOf(k).length ? "" : Look.legend(Look.marksOf(k))}<p>${v.vs ? `Das ist ${areaList(v.on)}, nicht ${areaList([notHere(k)])}.</p><p>` : ""}${v.vs ? "" : also.length ? "Meist in" : v.but && !v.like ? "Typisch für" : v.on.length === 1 ? "Nur in" : "Zu finden in"}${v.vs ? "" : ` ${areaList(v.on, 40)}${also.length ? `, manchmal in ${areaList(also)}` : ""}.`}</p>`}${hint ? `<p class="hook">${refs.text(hint, full(k))}</p>` : ""}${v.but ? `<details class="but"${v.open ? " open" : ""}><summary>${v.like ? "Sieht ähnlich aus" : "Ausnahmen"}</summary><p>${refs.text(v.but, full(k))}</p></details>` : ""}${v.src ? `<p class="src">Quelle: <a href="${esc(v.src[1])}" target="_blank" rel="noopener">${esc(v.src[0])}</a></p>` : ""}${v.vs ? `<p class="small soft">Dagegen ${esc(I[notHere(k)].n)}:</p><div class="clues">${Object.keys(I).filter(q => I[q].vs?.join() === v.vs.join() && I[q].on[0] !== v.on[0]).map(q => clueRow(q)).join("")}</div>` : ""}`;
  else { const c = cluesAt(k), two = Object.keys(I).filter(q => I[q].two && I[q].on.includes(k)); html += c.length ? `<div class="clues">${c.map(q => clueRow(q, k)).join("")}</div>${two.length ? `<p class="small soft">Zusammen passt nur dieses Gebiet:</p><div class="clues">${two.map(q => `<button class="clue" data-clue="${q}"><img src="${esc(pic(q))}" alt="" loading="lazy"><span><strong>${esc(I[q].n)}</strong></span></button>`).join("")}</div>` : ""}` : `<p class="soft">${L.none || `Noch kein Hinweis für ${_de.diesen((esc(AREA()[0])))}.`}</p>`; html += others(k); }
  box.innerHTML = html; $("#x").onclick = () => { clearFind(); back(); };
  for (const e of box.querySelectorAll("[data-other]")) e.onclick = () => { const [l, q] = e.dataset.other.split("/"); setLayer(l); pin(q); if (!inView(pinned)) fit(); };
  for (const e of box.querySelectorAll("[data-clue]")) { e.onpointerenter = e.onfocus = () => peek(e.dataset.clue); e.onpointerleave = e.onblur = () => peek(null); e.onclick = () => { peek(null); pin(e.dataset.clue); if (!inView(pinned)) fit(); }; }
}
function peek(k) { marks.querySelectorAll(".peek").forEach(e => e.remove()); if (k && !roads) for (const c of ["peek back", "peek"]) el("path", {d:I[k].d, class:c}, marks); } // a number in the panel is pointed at
function show(k) {
  frame(); if (k === shown && k) return; const clue = L.clues && (I[shown]?.on || I[k]?.on); shown = k || null; if (clue) restyle(); details(!live() && !!k); const box = $("#info");
  box.setAttribute("aria-live", !k && filt ? "off" : "polite");
  if (!k) {
    if (filt && !live()) { details(true); box.innerHTML = listHTML(); return; }
    box.innerHTML = isPure() ? `<h2>Fokusmodus</h2><p>Nur die ${esc(AREA()[1])} und ihre Beschriftung. Keine Städte, keine anderen Namen, und nichts leuchtet auf.</p><p>Schau dir die Karte an und merk dir, was wo liegt. Dann teste dich mit <b>Quiz</b>.</p><button class="btn" id="unbare" title="F">Fokusmodus beenden</button>` : ""; if ($("#unbare")) $("#unbare").onclick = () => { setBare(false); $("#gear")?.focus(); }; else if (L.note && !live() && !lesson) box.innerHTML = noteNow(); return;
  }
  hideTip(); if (L.clues) return showClue(k, box); const v = I[k], g = G(k), t = codeOf(k), hint = hintOf(k), many = Object.keys(L.groups).length > 1, n = ofGroup(v.g).length;
  const two = v.of ? KS.concat(Object.keys(I).filter(q => I[q].on)).filter(q => I[q].of === v.of) : [], rows = [...(v.city && v.city[0] !== v.n ? [[cityWord(), v.city]] : []), ...(v.from && v.to ? [["From", v.from], ...(v.via?.length ? [["Via", v.via.join(", ")]] : []), ["To", v.to]] : []), ...(v.of ? [["Land", {h:refs.items([full(k)], v.of)}], ...(two.length > 1 ? [["Hauptstädte", {h:two.map(q => `${refs.town(I[q].city)}${I[q].role ? ` (${esc(I[q].role)})` : ""}`).join(", ")}]] : [])] : []), ...(v.aka ? [["Auch genannt", v.aka]] : []), ...(v.once ? [["Frühere Namen", v.once]] : []), ...(v.t ? [["Gehört zu", {h:refs.items([cur + "/" + v.t], ownerOf(k))}]] : []), ...(landsOf(k).length ? [[landsOf(k).length > 1 ? "Gebiete" : "Gebiet", {h:landsOf(k).length > 3 ? refs.items(landsOf(k).map(full), `Alle ${landsOf(k).length} Gebiete`) : landsOf(k).map(q => refs.items([full(q)], I[q].n)).join(", ")}]] : []), ...(L.facts?.(v) || []), ...(v.more || [])], image = v.img && (L.modes?.includes("flag") || L.ask === "image" || L.show === "image" || L.picture);
  box.innerHTML = `<div id="code">${isShield() ? shieldIcon(L.shield, t, 58) : t ? `<span style="background:${paper(k)}${inkOn(k) && ";color:" + inkOn(k)}">${esc(t)}</span>` : ""}<strong>${nameHTML(k)}${dirOf(v.n)}</strong><button class="x" id="x" aria-label="Schließen" title="Schließen (Esc)">×</button></div>
    ${image ? `<div class="pic${v.pics || photosOf(k).length ? " many" : ""}">${named(k) ? typeof Look === "undefined" ? shot(named(k), `${Cap(THING())}: ${v.n}`, true) : `<figure class="shot two">${Look.drawing(k, openPic(k), `${Cap(THING())}: ${v.n}`)}${credit(named(k), true)}</figure>` : photosOf(k).slice(0, 2).map(p => shot(p, `Foto: ${v.n}`, true)).join("") + picsOf(k).map(u => typeof Look === "undefined" ? `<img src="${esc(src(u))}" alt="${esc(Cap(THING()))}: ${esc(v.n)}">` : Look.drawing(k, src(u), `${Cap(THING())}: ${v.n}`)).join("")}</div>${typeof Look === "undefined" ? "" : Look.legend(Look.marksOf(k))}` : ""}${sameNote(k) ? `<p class="soft">${sameNote(k)}</p>` : ""}
    ${rows.length ? `<table>${rows.map(([a, b]) => `<tr><td>${esc(_de.label(a))}</td><td>${b.h ? b.h : b === v.aka || b === v.once ? esc(b) : b === v.city ? refs.town(b) : refs.row(k, a, b)}</td></tr>`).join("")}</table>` : ""}
    ${hint ? `<p class="hook">${refs.text(hint, full(k))}</p>` : ""}
    ${many && n > 1 ? `<button class="btn main" id="drill"${refs.group(ofGroup(v.g))}>${esc(g.n)} üben (${n})</button>` : ""}
    ${many ? g.k ? `<details id="gk"${openG ? " open" : ""}><summary><span${refs.group(ofGroup(v.g))}>${swatch(g)}${esc(g.n)}</span></summary><p>${refs.text(g.k)}</p>${wayRows(g)}</details>` : n > 1 || g.n === v.n ? "" : `<p class="where">${swatch(g)}${esc(g.n)}</p>` : ""}`;
  $("#x").onclick = () => { clearFind(); back(); }; if ($("#drill")) $("#drill").onclick = () => { fillSets(v.g); begin(); }; box.querySelectorAll("[data-peek]").forEach(e => { e.onpointerenter = e.onfocus = e.onclick = () => peek(e.dataset.peek); e.onpointerleave = e.onblur = () => peek(null); }); if ($("#gk")) $("#gk").ontoggle = e => { openG = e.target.open; store.set("group", openG); };
}

/* ---- map filter: options that show some of the items, the others are faded. One option at a time. Data: mapFilter of the layer ---- */
let sel = null, laid = null; // sel: {id: "<filter>:<option>", o: the option, keys}, laid: the id while a quiz runs
const optionOf = id => { for (const f of L.mapFilter || []) for (const o of f.options) if (f.id + ":" + o.id === id) return o; return null; }, inOption = o => idsOf(mode).filter(f => o.items.includes(keyOf(f)));
function choosable() { // the buttons of the open layer
  const box = $("#mfil"); sel = laid = null; if (!box) return; box.hidden = !L.mapFilter;
  box.querySelector("div").innerHTML = (L.mapFilter || []).map(f => `<div class="mhead small soft">${esc(f.label)}</div><div class="mopts" role="group" aria-label="${esc(f.label)}">${f.options.map(o => `<button data-o="${esc(f.id + ":" + o.id)}" aria-pressed="false"><svg viewBox="0 0 40 40" aria-hidden="true">${o.icon}</svg><span>${esc(o.label)}</span></button>`).join("")}</div><button class="btn" data-go="${esc(f.id)}" data-none="Wähle etwas zum Üben"></button>`).join(""); select(null);
}
function select(id) { // null: everything is shown again
  const o = id && optionOf(id), box = $("#mfil"); sel = o ? {id, o, keys:new Set(o.items)} : null; laid = null; if (!box) return;
  for (const b of box.querySelectorAll("[data-o]")) b.setAttribute("aria-pressed", !!sel && b.dataset.o === id); box.querySelector("em").textContent = o ? o.label : "";
  for (const b of box.querySelectorAll("[data-go]")) { const on = !!o && id.startsWith(b.dataset.go + ":"), n = on && inOption(o).length; b.disabled = !on; b.classList.toggle("main", on); b.textContent = on ? `Quiz: ${o.label} (${n})` : b.dataset.none; }
  if (o && pinned && !sel.keys.has(pinned)) { clearFind(); pin(null); } if (KS.length) restyle(); lens.key = ""; frame();
}
if ($("#mfil")) {
  const d = $("#mfil details"); d.open = store.get("mapfilter", false); d.ontoggle = () => store.set("mapfilter", d.open);
  $("#mfil").onclick = e => { const b = e.target.closest("[data-o]"); if (b) select(sel?.id === b.dataset.o ? null : b.dataset.o); else if (e.target.closest("[data-go]") && sel) { fillSets(sel.id); begin(); } };
}

/* ---- search ---- */
let found = [], at = 0;
function search(t) { // [{f, l, r, why}], best first; the open layer before the other ones. why = the line in the panel that matched
  const out = [], q = fold(t.trim()), num = t.replace(/\D/g, "").replace(/^0/, ""), road = q.match(/^(?:(interstate|is|i)|(u\.? ?s\.?(?: ?route| ?highway| ?hwy)?)|(n)|(r)|(rv|fv|riksvei|fylkesvei)|route|highway|hwy)?[\s.-]*((?:(?:e|py)\s?)?\d+\s?[a-z]?)$/), sign = road && SIGN[road.slice(1, 6).findIndex(Boolean)]; if (!q) return out;
  const forms = [...new Set([q, q.replace(/([aou])e/g, "$1")])], rank = s => { s = fold(s || ""); return Math.min(...forms.map((f, i) => i / 2 + (s === f ? 1 : s.startsWith(f) ? 2 : s.split(/[\s(,/-]+/).some((w, j, a) => w && a.slice(j).join(" ").startsWith(f)) ? 3 : f.length > 2 && s.includes(f) ? 6 : 99))); };
  const lists = C.layers.filter(l => l === L || !l.quiet).map(l => [l, l.id, l === L ? 0 : 20]);
  for (const [l, data, off] of lists) {
    const items = D.layers[data].items, add = (k, r, why) => out.push({f:data + "/" + k, l, r:r + off, why});
    if (l.ask === "number" && /\d/.test(t)) { const d = C.parse(t); if (d) { const hit = Object.keys(items).filter(k => d.startsWith(k)).sort((a, b) => b.length - a.length)[0]; if (hit) add(hit, 0); else for (const k in items) if (k.startsWith(d)) add(k, 1); continue; } } // no number: a name with digits in it ("Between E10 and E20")
    if (l.shield && road) { if (sign && l.shield !== sign) continue; const d = road[6].replace(/\s|^py\s?0?|^0(?=\d)/g, ""); for (const k in items) { const c = fold(digits(k, items)).replace(/^0/, ""); if (c === d || l.shield === "ec" && c === "e" + d) add(k, 0); else if (c.startsWith(d)) add(k, 1 + c.length / 100); } continue; }
    for (const k in items) {
      const v = items[k], r = Math.min(fold(v.a || "") === q || fold(k) === q ? 0 : 99, rank(v.n), v.sign && fold(v.n) === q ? -1 : 99, rank(v.city?.[0]) + 1, v.of ? rank(v.of) + 1 : 99, ...(v.alt || []).map(t => t.length > 3 || t === q ? rank(t) + .5 : 99), v.from ? Math.min(rank(v.from), rank(v.to), ...(v.via || []).map(rank)) + 2 : 99); if (r < 90) { add(k, r + v.n.length / 1000); continue; }
      let best = null; for (const [name, text] of v.more || []) for (const part of String(text).split(/\s*[,;]\s*|\s+and\s+/)) { const n = /^\+?[\d\s-]+$/.test(part) && part.replace(/\D/g, "").replace(/^0/, ""), r = n ? num && !/[a-z]/.test(q) && (n.startsWith(num) || n.length > 1 && num.startsWith(n)) ? 1 : 99 : rank(part); if (r < 90 && (!best || r < best[0])) best = [r, `${_de.label(name)}: ${part}`]; } if (best) add(k, best[0] + 2.5, best[1]);
    }
  }
  return out.sort((a, b) => a.r - b.r);
}
const listOpen = on => { $("#hits").hidden = !on; $("#find").setAttribute("aria-expanded", on); if (!on) $("#find").removeAttribute("aria-activedescendant"); };
function clearFind(all) { if (filt && !all) return; if (C.filter) $("#fx").hidden = true; $("#find").value = $("#found").textContent = ""; found = []; listOpen(false); }
const here = f => f.l === L; // a place of the open layer is shown at once, one of another layer when it is chosen
function choose(i, still) { // still: the mouse is on it, the list must not scroll away under it
  at = i; $$("#hits [role=option]").forEach((e, j) => { e.setAttribute("aria-selected", j === i); if (j === i && !still) e.scrollIntoView({block:"nearest"}); }); const f = found[i]; if (!$("#hits").hidden) $("#find").setAttribute("aria-activedescendant", "h" + i); else $("#found").textContent = f.why || "";
  if (here(f)) open(f.f); else pin(null); if (pinned && !inView(pinned)) fit();
}
function pick(i) { const f = found[i]; if (!f) return; if (!here(f)) setLayer(f.l.id); listOpen(false); $("#found").textContent = f.why || ""; open(f.f); if (!inView(pinned)) fit(); if (narrow()) { $("#find").blur(); toMapTop(); } } // take a match: close the list and show the place
$("#find").addEventListener("input", () => {
  const t = $("#find").value; if (C.filter && runFilter(t)) return; found = search(t).slice(0, 7); $("#found").textContent = t.trim() && !found.length ? /\d/.test(t) && C.parse ? "Keine Vorwahl beginnt so." : "Nichts gefunden." : ""; if (!found.length) { listOpen(false); return pin(null); }
  requestAnimationFrame(() => { const h = $("#hits"); if (!h.hidden && h.getBoundingClientRect().bottom > (window.visualViewport?.height || innerHeight)) $("#lookup").scrollIntoView({block:"start"}); }); // phones: the list lies above the keyboard
  $("#hits").innerHTML = found.map((f, i) => { const v = itemOf(f.f), c = codeOf(keyOf(f.f), itemsOf(f.f), f.l), sub = f.why || (v.city && v.city[0] !== v.n ? v.city[0] : ""), tag = here(f) || isShield(f.l) ? "" : f.l.label; return `<li role="option" id="h${i}">${isShield(f.l) ? shieldIcon(f.l.shield, c, 24) : c ? `<b class="code">${esc(c)}</b>` : ""}<span>${esc(v.n)}${sub ? ` <span class="soft">${esc(sub)}</span>` : ""}</span>${tag ? `<span class="small soft">${esc(tag)}</span>` : ""}</li>`; }).join("");
  listOpen(found.length > 1 || !here(found[0])); choose(0);
});
{ let was = ""; $("#hits").addEventListener("pointermove", e => { const p = e.screenX + "," + e.screenY, li = e.target.closest("[role=option]"); if (e.pointerType === "touch" || p === was) return; was = p; /* only a real move, not a list that scrolls or opens under a resting mouse */ const i = li ? +li.id.slice(1) : at; if (i !== at) choose(i, true); }); } // the mouse selects like the arrow keys: one entry stands out, not two
$("#find").addEventListener("keydown", e => { if (e.key === "Escape") { noFilter(); pin(null); $("#find").blur(); } else if (e.key === "Enter" && filt) { e.preventDefault(); if (filt.list.length === 1) openMatch(filt.list[0]); if (narrow()) { $("#find").blur(); toMapTop(); } } else if (e.key === "Enter") { e.preventDefault(); pick(at); } else if ((e.key === "ArrowDown" || e.key === "ArrowUp") && found.length && !$("#hits").hidden) { e.preventDefault(); choose((at + (e.key === "ArrowDown" ? 1 : -1) + found.length) % found.length); } });
if (C.filter) {
  $("#fx").onclick = () => { noFilter(); pin(null); $("#find").focus(); };
  $("#fex").onclick = e => { const b = e.target.closest("[data-t]"); if (!b) return; $("#find").value = b.dataset.t; runFilter(b.dataset.t); if (narrow()) toMapTop(); };
  const row = e => e.target.closest?.("#matches [data-f]")?.dataset.f || null, box = $("#info");
  box.addEventListener("pointerover", e => { if (filt && e.pointerType !== "touch") overMatch(row(e)); }); box.addEventListener("pointerleave", () => { if (filt) overMatch(null); });
  box.addEventListener("focusin", e => { if (filt && row(e) && e.target.matches(":focus-visible")) overMatch(row(e)); }); box.addEventListener("focusout", () => { if (filt) overMatch(null); }); box.addEventListener("click", e => { const f = filt && row(e); if (f) openMatch(f); });
}
$("#hits").addEventListener("click", e => { const li = e.target.closest("[role=option]"); if (li) pick(+li.id.slice(1)); });

/* ---- progress ---- */
const allText = () => LAND ? `${LANDNAME} (${idsOf(mode).length})` : `Alle ${idsOf(mode).length} ${L.unit[1]}`;
const chip = f => { const k = keyOf(f), items = itemsOf(f), t = isShield() || L.ask === "number" || (L.show === "abbr" || L.show === "image") && items[k].a ? codeOf(k, items) : ""; return t ? `<span class="code">${esc(t)}</span>` : (items[k].vs ? `<b>${items[k].on[0]}</b> ` : "") + esc(items[k].n); };
addEventListener("synced", () => { Sync.refill(LV, store.get("levels", {})); Sync.refill(SEEN, store.get("seen", {})); Sync.refill(BEST, store.get("best", {})); Sync.refill(RIGHT, scoresNow()); if (!live() && !lesson && !Q) progress(); }); // progress came from another device (sync.js)
const mixed = fs => { const ks = fs.map(keyOf); return ks.some(k => /^0\d/.test(k)) && ks.some(k => /^[1-9]\d*$/.test(k)); }; // an object lists keys like 10 before keys like 02, whatever the file says
function progress(missed = []) {
  const ov = overall(LV, RIGHT), lv = f => ov[f] || 0, fs = all(), best = bestIn(RIGHT, "known", fs, f => lv(f) >= 3), row = fs => fs.map(f => `<button data-c="${f}" class="${missed.includes(f) ? "miss" : ""}" style="--lv:${Math.min(3, lv(f))}" aria-label="${esc(itemOf(f).n)}, ${Math.min(3, lv(f))} von 3">${chip(f)}</button>`).join("");
  $("#pruns").innerHTML = Round.runsButton(); $("#ptext").textContent = [`${best.done} von ${fs.length} gelernt`, toRepeat(best.again)].filter(Boolean).join(" · "); $("#pbar").style.width = best.again ? "100%" : fs.reduce((s, f) => s + Math.min(3, lv(f)), 0) / fs.length / .03 + "%"; if (!C.daily) Later.seat($("#plater"), C.key + "/" + mode), seatNext(C.key, mode, best.done >= fs.length && !LAND); $("#csum").textContent = allText();
  $("#chips").innerHTML = row(mixed(idsOf(mode)) ? inOrder(idsOf(mode)) : idsOf(mode));
}
$("#chips").addEventListener("click", e => { const b = e.target.closest("[data-c]"); if (!b) return; open(b.dataset.c); reach(pinned); toMapTop(); });
$("#chips").addEventListener("pointerover", e => { const b = e.target.closest("[data-c]"); if (L.clues && !live()) peek(b ? keyOf(b.dataset.c) : null); }); $("#chips").addEventListener("pointerleave", () => { if (L.clues && !live()) peek(null); }); // where a clue is found

/* ---- what to practice ---- */
const groupList = () => { const g = Object.keys(L.groups).filter(g => ofGroup(g).length); return g.length > 1 ? g.filter(q => ofGroup(q).length > 1) : []; }, dueKeys = () => all().filter(due), SHORT = "Deine 20 schwächsten";
let setId = "all", least = null; // what the next quiz asks; least: the 20 of "short", the same ones on the map and in the quiz
function setList() { // everything there is to choose from: [id, text, ids of the items]
  const o = [["all", allText(), all()]], d = dueKeys().slice(0, 20), own = optionOf(setId); if (d.length) o.push(["due", "Zu wiederholen", d]); if (all().length > 40) o.push(["short", SHORT, keysFor("short")]); for (const g of groupList()) o.push([g, L.groups[g].n, ofGroup(g)]);
  if (own) o.push([setId, own.label, inOption(own)]); return o; // an option of the map filter is only in the list while it is used
}
function fillSets(want) { setId = "all"; if (want && (want === "short" ? all().length > 40 : want === "due" ? dueKeys().length : optionOf(want) || groupList().includes(want))) setId = want; } // everything, unless something else is picked
/* in order: codes and road numbers count up, names go from A to Z. Not for pictures: their order would say nothing */
const ORDER = (t = type) => t !== "find" ? "" : Object.values(L.groups).some(g => g.ways) ? "Entlang der Linien." : L.ask === "number" || L.ask === "shield" ? "1, 2, 3…" : L.ask === "name" ? "Von A bis Z." : "", sorter = new Intl.Collator("en", {numeric:true}), wordOf = f => { const k = keyOf(f), i = itemsOf(f); return L.ask === "number" ? i[k].o || codeOf(k, i) /* o: its place in the order, for a code that is no number (2A in France) */ : L.ask === "shield" ? digits(k, i) : i[k].n; }, rankOf = f => { const k = keyOf(f), g = itemOf(f).g, i = waysOf(g).flat().indexOf(k); return i < 0 ? -1 : Object.keys(L.groups).indexOf(g) * 100 + i; }, inOrder = fs => [...fs].sort((a, b) => rankOf(a) - rankOf(b) || sorter.compare(wordOf(a), wordOf(b)));
let ordered = store.get("order", false); const bestKey = (set, row) => own(mode + "." + (set === "all" ? WHOLE : set)) + (scoped(mode) ? ".sv" : "") + (opt.terr && L.terr ? ".terr" : "") + (onRoad() ? ".road" : "") + (row ? ".order" : "");
const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = chance() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
function keysFor(set) {
  if (set === "due") return dueKeys().slice(0, 20); if (set === "short") return least ||= shuffle(all()).sort((a, b) => Math.min(3, lv(a)) - Math.min(3, lv(b))).slice(0, 20); // the least known first
  const own = optionOf(set); return own ? inOption(own) : L.groups[set] ? ofGroup(set) : all();
}

/* ---- quiz ---- */
let Q = null, tick = 0, wait = 0;
const fmt = ms => { const s = ms / 1000 | 0; return `${s / 60 | 0}:${String(s % 60).padStart(2, "0")}`; }, rnd = (a, b) => a + chance() * (b - a + 1) | 0;
const stops = k => [I[k].from, ...(I[k].via || []), I[k].to].filter(Boolean); // the towns on a road, from one end to the other
const face = k => isShield() ? shieldIcon(L.shield, digits(k), 46) : L.ask === "image" ? `<img src="${esc(pic(k))}" alt="${esc(Cap(THING()))}">` : `<b>${esc(L.ask === "number" ? codeOf(k) : I[k].n)}</b>`; // an item as an answer button
function options(k) { // the right answer and three that could be right: close by or of the same group, never one with the same picture or name
  const pts = memo(k => { const p = roads ? rings(k).flat() : rings(k).flat().concat(I[k].l), n = Math.ceil(p.length / 14); return p.filter((q, i) => i % n === 0); }), mid = k => [(I[k].b[0] + I[k].b[2]) / 2, (I[k].b[1] + I[k].b[3]) / 2], twins = sameOf(k), text = q => L.ask === "image" ? I[q].img : isShield() ? digits(q) : L.ask === "number" ? codeOf(q) : I[q].n, a = pts(k), m = mid(k);
  const far = q => { const n = mid(q); return (Math.min(...pts(q).map(p => Math.min(...a.map(r => Math.hypot(p[0] - r[0], p[1] - r[1]))))) + Math.hypot(m[0] - n[0], m[1] - n[1]) * .5) * (I[q].g === I[k].g ? .6 : 1); }, used = new Set([text(k)]), near = KS.filter(q => q !== k && !never(I[q]) && !twins.includes(q) && !(I[k].on && I[k].on.includes(q))).map(q => [far(q), q]).sort((x, y) => x[0] - y[0]).map(q => q[1]).filter(q => !used.has(text(q)) && used.add(text(q)));
  return shuffle([k, ...shuffle(near.slice(0, 7)).slice(0, 3)]);
}
const inList = ks => { const gs = Object.keys(L.groups), last = k => +codeOf(k).at(-1) || 10, flat = new Set(ks.map(k => codeOf(k).length)).size === 1; /* then the blocks are the first digits, not the groups */ return [...ks].sort((a, b) => (flat ? 0 : gs.indexOf(I[a].g) - gs.indexOf(I[b].g)) || sorter.compare(codeOf(a).slice(0, -1), codeOf(b).slice(0, -1)) || last(a) - last(b)); };
const sideOf = k => vsOf(k) ? I[k].on[0] : String(I[k][L.by]), sayOf = id => L.two ? L.two.find(q => q[0] === id)[2] : `<b>${esc(I[id].n)}</b>`;
function showPicks() { // the answer buttons
  if (Q.type === "two") { const box = $("#picks"), had = box.contains(document.activeElement); box.className = "two"; box.innerHTML = (vsOf(Q.key)?.map(c => [c, esc(I[c].n)]) || L.two).map(([id, t]) => `<button data-p="${id}">${t}</button>`).join(""); if (had) box.firstChild.focus(); return; }
  if (Q.type === "high") { if (!Q.list) Q.list = codeList($("#nums"), Q.options.map((k, _, l) => ({k, ...several(k) ? {code:k, more:[...codeOf(k).split(/\D+/), ...D.roads?.[k]?.split(" ") || []]} : {code:codeOf(k)} /* 954/955: one of them is enough for the button */, g:l.every(q => codeOf(q).length === codeOf(k).length) ? codeOf(k).slice(0, -1) : I[k].g, c:paper(k)}))); return markPicks(); }
  const box = $("#picks"), had = box.contains(document.activeElement); box.innerHTML = Q.options.map((k, i) => `<button data-p="${esc(k)}"><i>${i + 1}</i>${face(k)}</button>`).join(""); if (had) box.firstChild.focus();
}
const markPicks = () => { if (Q.list) return Q.list.mark({done:new Set(opt.keep ? [...Q.solved].map(keyOf) : []), right:Q.reveal && Q.key, wrong:Q.reveal && Q.wrong, off:k => Q.narrow && I[k].g !== Q.narrow}); if (Q.type === "two") return $$("#picks [data-p]").forEach(b => b.className = Q.reveal ? b.dataset.p === sideOf(Q.key) ? "right" : "wrong" : ""); for (const b of $$("#picks [data-p]")) b.className = Q.reveal ? Q.right.includes(b.dataset.p) ? "right" : b.dataset.p === Q.wrong ? "wrong" : "" : ""; };
const lastPic = {}, another = (k, a) => { const b = a.filter(u => u !== lastPic[k]); return lastPic[k] = (b.length ? b : a)[rnd(0, (b.length || 1) - 1)]; }; // another one than last time
const photoBox = () => opt.photos && Object.keys(I).some(byPhoto) ? L.mixPhotos ? " photos wide" : " photos" : ""; // keeps the box as high as a photo
const anyPic = k => another(k, picsOf(k));
/* the ordinary plate of a country without a special one: white with a blue strip. The quiz of the day has it in near() */
const usual = q => D.usual?.on.includes(q) ? D.usual.img : null;
/* what was clicked instead has a picture of its own as well: [its key, the picture], null if there is none. A country with several clues shows the one closest to the question: of the same kind, then with the most words in common, then the one found in the fewest places */
function pictureOf(k, key) {
  const a = I[key], img = u => `<img src="${esc(src(u))}" alt="">`, own = q => I[q]?.img && I[q].img !== a.img && !sameOf(key).includes(q) && [q, img(I[q].img)], or = f => f(k) || I[k].t && f(I[k].t) || null; /* a territory without one: that of its country */ if (!k || k === key || !I[k]) return null; if (C.daily) return or(q => { const u = C.daily.near(q, a); return u && [q, img(u), C.daily.called(q, a, u)]; });
  if (Q?.type.startsWith("shape")) return [k, drawn(k)]; if (byFlag(Q?.type)) return or(own); if (L.ask !== "image" || !vsOf(key) && Q?.type === "two" || a.two) return null; if (!L.clues) return or(own);
  const whole = q => { const u = C.layers.map(l => l.picture && D.layers[l.id].items[q]?.img).find(Boolean); if (!u || u === a.img) return null; const like = u => u.replace(/(chevrons\/\w+?)[ik\d]+\.svg$/, "$1.svg"), all = C.layers.flatMap(l => Object.values(D.layers[l.id].items)).filter(v => v.on && v.img); return [q, img(u), PLAIN[u.split("/").pop().slice(0, -4)] || (all.find(v => v.img === u) || all.find(v => like(v.img) === like(u)))?.n]; };
  const normal = q => { const u = usual(q); return u && [q, img(u)]; }, words = v => fold(v.n).match(/\p{L}{4,}/gu)?.filter(w => w !== "with") || [], said = words(a), kind = u => u.slice(0, u.lastIndexOf("/")), sort = u => /\/(letter|street|script)-/.exec(u)?.[1], any = L.thing !== "clue", fits = (c, l) => vsOf(key) ? c.vs?.join() === a.vs.join() && kind(c.img) === kind(a.img) : any || c.g === a.g; // the levels of a page (easy, hard) are layers with the same thing
  return or(q => { const l = C.layers.filter(l => l === L || any && l.clues && l.thing === L.thing).flatMap(l => Object.values(D.layers[l.id].items).filter(c => c.on?.includes(q) && c.img && !c.two && c.img !== a.img && fits(c)).map(c => [(l === L && c.g === a.g ? 1.5 : 0) + (sort(a.img) && sort(c.img) === sort(a.img) ? 2 : 0) + words(c).filter(w => said.includes(w)).length, c])).sort((x, y) => y[0] - x[0] || x[1].on.length - y[1].on.length); return l.length ? [q, img(l[0][1].img), l[0][1].n] : normal(q) || (vsOf(key) ? null : whole(q)); });
}
/* a country with nothing special: its picture from the layer that has one for every country, and what it is called. The same in the quiz of the day: tools/daily.js */
const PLAIN = {white:"Weiße Mittellinie", yellow:"Gelbe Mittellinie", both:"Weiße oder gelbe Mittellinie"};

function wrongHas(k) { const p = pictureOf(k, Q.key), n = esc(I[p?.[0] || k].n); return p?.[1].includes("plate-usual") ? `${n} ${_de.hat(I[k].n)} weiße Kennzeichen mit blauem Streifen. ` : p?.[2] && p[2].length + I[p[0]].n.length < 62 ? `${n} hat: ${esc(p[2].replace(/\.$/, "" /* Cra. */))}. ` : `${esc(I[k].n)} stimmt nicht. `; }
function beside(k, key) { // it stands beside the question. The box keeps its height, so nothing moves
  const e = $("#num"), p = pictureOf(k, key); e.style.height ||= e.offsetHeight + "px"; e.querySelectorAll(":scope>.own").forEach(o => o.remove()); e.classList.toggle("mine", !!p); if (!p) return; const n = esc(I[p[0]].n);
  e.insertAdjacentHTML("beforeend", `<small class="own">Gefragt:</small><small class="own">${byFlag(Q?.type) ? `${n} ${_de.hat(I[p[0]].n)} diese Flagge:` : Q?.type.startsWith("shape") ? `${n} ${_de.hat(I[p[0]].n)} diesen Umriss:` : C.daily && I[p[0]].n.length > 24 ? "Angeklickt:" : L.thing === "clue" ? `${n} ${_de.hat(I[p[0]].n)} das hier:` : `${n} ${_de.hat(I[p[0]].n)} das hier:`}</small>${p[1].replace(" ", ' class="own" ')}`);
}
function compare(k, bad) { // after a miss: the drawing beside the photo, it shows the part that decides, and what the wrong one looks like
  drawingOf(k); beside(bad, k);
}
function drawingOf(k) {
  if (L.clues || named(k)) return; const e = $("#num"); if (e.querySelector(".shot") && !e.classList.contains("both")) { e.classList.add("both"); const alt = `Zeichnung`; e.insertAdjacentHTML("beforeend", typeof Look === "undefined" ? `<img src="${esc(pic(k))}" alt="${esc(alt)}">` : Look.drawing(k, pic(k), alt)); }
}
const drawn = k => { const [x0, y0, x1, y1] = I[k].b, e = Math.max(x1 - x0, y1 - y0) * .03; return `<svg viewBox="${x0 - e} ${y0 - e} ${x1 - x0 + 2 * e} ${y1 - y0 + 2 * e}" role="img" aria-label="Umriss"><path d="${I[k].d}"/></svg>`; }; // always as large as the box: the size says nothing
/* what a picture of a regional clue is about, above it (not for scripts or plates: there the name is the answer). Empty where the name would give the answer away */
const TELLS = /Batak|Nias|Banjar|Bugis|Minahasa|Tongkonan|Joglo/, capOf = k => C.daily ? (t => t ? `<small class="cap">${esc(t)}</small>` : "")(C.daily.cap(I[k])) : L.clues && LEARN_PAGE.startsWith("learnable-clues-") && !vsOf(k) ? `<small class="cap">${I[k].two /* empty: the box keeps its height */ || TELLS.test(I[k].n) ? "" : esc(I[k].n)}</small>` : "";
function question(k) { // what is shown. It never contains the name, unless the name is the question.
  if (Q?.type === "two" && !L.clues) return `<span>${esc(I[k].n)}</span>`; if (!vsOf(k) && marked(Q?.type)) return L.areas ? `<span>Wie heißt ${_de.der((units()[0]))}?${I[k].role && !opt.one ? `<br><small>${esc(I[k].role)}</small>` : ""}</span>` : `<span>${_de.Welcher((esc(units()[0])))} ist das?</span>`; if (byFlag(Q?.type)) return `<img src="../learn/${esc(I[k].img)}" alt="Flagge">`; if (Q?.type.startsWith("shape")) return drawn(k); if (Q?.type.startsWith("abbr")) return `<span>${esc(I[k].a)}</span>`; if (Q?.type === "towns") return `<span>${stops(k).map(t => `<span class="stop">${esc(t)}</span>`).join(" – ")}</span>`;
  if (I[k].two) return capOf(k) + duo(k); if (L.ask === "image" && byPhoto(k) && !(L.mixPhotos && chance() < .5)) return capOf(k) + shot(another(k, photosOf(k)), Cap(THING()));
  if (L.ask === "image" && named(k)) return capOf(k) + shot(named(k), Cap(THING()));
  if (L.ask === "image") return `${capOf(k)}<img src="${esc(src(anyPic(k)))}" alt="${esc(Cap(THING()))}">`; if (L.ask === "shield") return shieldIcon(L.shield, digits(k), narrow() ? 66 : 96);
  if (L.ask === "number") { const f = C.formats(k, rnd); const t = codeOf(k), front = t !== k && t.endsWith(k) ? t.slice(0, -k.length) : "", s = f[rnd(0, f.length - 1)], full = front && s.includes(front + "{}"), own = /\{(\d+)\}/.exec(s) /* another code of the same area */; if (Q) Q.code = own?.[1]; if (own) return `<span>${esc(s).replace(own[0], `<mark>${own[1]}</mark>`)}</span>`; return `<span>${esc(s).replace(full ? front + "{}" : /\{(\d*)\}/, (_, c) => `<mark>${esc(full ? t : c || k)}</mark>`)}</span>`; } return `<span>${esc(I[k].n)}</span>${[I[k].w, I[k].x].filter(Boolean).map(t => `<small class="aka">${esc(t)}</small>`).join("")}`; // w: the name in the local script, x: the name in the language of the page
}
const byKeys = () => matchMedia("(hover:hover)").matches ? " Die Tasten 1 bis 4 gehen auch." : "";
/* layer option `need`: so many areas of a clue have to be clicked, or all if it has fewer. One area would be too easy where most clues have the same one: every motorway from Madrid is in Madrid */
const needOf = k => L.need && !C.daily && I[k].on ? Math.min(L.need, I[k].on.length) : 1, moreOf = n => n > 1 ? `Klick noch ${n} ${AREA()[1]} an.` : `Klick noch 1 ${AREA()[0]} an.`, hitsSay = (k, n) => `<span class="yes">✓ ${n} von ${needOf(k)} für ${esc(inText(I[k].n))}</span>.`;
const needTask = k => { const n = tapsOf()?.hits?.size; return n ? `${hitsSay(k, n)} ${moreOf(needOf(k) - n)}` : `Wo gibt es das? Klick ${needOf(k)} ${AREA()[1]} an.`; }; // n: after a reload in the middle of a question
function hitOne(k, key, hits) { // a right click. Returns what to say while more of them are needed, "" when it was the last one
  const m = needOf(key), had = hits.has(k), at = (tapsOf().tapped ||= {})[k] ||= []; hits.add(k); if (!at.includes(key)) at.push(key); const left = m - hits.size; if (left < 1) return "";
  return `${had ? `<b>${esc(I[k].n)}</b> hast du hier schon.` : hitsSay(key, hits.size)} ${moreOf(left)}`;
}
const TASK = () => C.daily ? C.daily.task(I[Q.key]) : Q.type === "find" && needOf(Q.key) > 1 ? needTask(Q.key) : Q.type === "two" ? L.task : L.clues ? I[Q.key].two ? `Wo gibt es beides? Klick auf ${_de.den((AREA()[0]))}.` : `Wo gibt es das? Klick auf ${_de.ein(AREA()[0], "a")}${sameOf(Q.key).length > 1 ? ", wo es das gibt" : ""}.` : byFlag(Q.type) ? typed() ? `Schreib ${_de.den((units()[0]))} zu dieser Flagge.` : `Klick auf ${_de.den((units()[0]))} zu dieser Flagge.` : Q.type === "shapew" ? `Schreib ${_de.den((units()[0]))} mit diesem Umriss.` : Q.type === "shape" ? `${_de.Welcher((units()[0]))} hat diesen Umriss?${byKeys()}` : Q.type === "abbrw" ? `Schreib ${_de.den((units()[0]))} mit diesem Kürzel.` : Q.type === "abbr" ? `Klick auf ${_de.den((units()[0]))} mit diesem Kürzel.` : L.areas && Q.type === "find" ? `Klick auf ${_de.den((L.areas[0]))} mit ${_de.diesem((units()[0]))}.` : Q.type === "high" ? "Welche Nummer hat das markierte Gebiet? Klick sie an oder tipp sie ein." : typed() ? `${_de.Der((AREA()[0]))} ist auf der Karte markiert. Schreib den Namen${L.areas ? ` der ${units()[0]}` : ""}.` : Q.type === "name" ? `${L.areas ? _de.Der(L.areas[0]) : L.points ? _de.Der(L.unit[0]) : "Das Gebiet"} ist auf der Karte markiert.${byKeys()}` : Q.type === "towns" ? `Klick auf ${_de.den((units()[0]))}, ${_de.rel((units()[0]))} diese Orte verbindet.` : ({name:`Klick ${_de.diesen((units()[0]))} auf der Karte an.`, image:`Klick auf ${_de.den((units()[0]))} mit ${_de.diesem((THING()))}.`, shield:`Klick ${_de.diesen((units()[0]))} auf der Karte an.`, number:`Klick auf das Gebiet, aus dem diese Nummer kommt. ${opt.mark ? "Die gelben Ziffern entscheiden." : L.rule || "Die Vorwahl entscheidet."}`})[L.ask];
const wordsIn = t => ` ${fold(String(t).replace(/<[^>]*>/g, "")).replace(/[^\p{L}\d]+/gu, " ").trim()} `, tellsIt = (t, k) => (I[k].on || [k]).some(q => I[q]?.n && wordsIn(t).includes(wordsIn(I[q].n))); // the hint would hold the answer: Bali in "Bali and Nusa Tenggara"
const wayTo = k => { const at = I[k]?.l?.[0]; if (!at) return null; const [x, y] = at, [a, b, c, d] = VIEW, u = (x - a) / (c - a), v = (y - b) / (d - b); return {t:`schau hier: <b>${["Nordwesten", "Norden", "Nordosten", "Westen", "Mitte", "Osten", "Südwesten", "Süden", "Südosten"][(v < .36 ? 0 : v < .64 ? 1 : 2) * 3 + (u < .36 ? 0 : u < .64 ? 1 : 2)]}</b>.`}; };
function hintsFor(k) { // from general to exact, never with the answer itself (tests/hints_test.js). Nothing to say about a place on the map: at least where to look
  if (C.daily) { const o = hintsOf(k).filter(h => !tellsIt(h.t, k)), n = I[k].on.length, way = n < 2 && !vsOf(k) && wayTo(I[k].on[0]); return [...o.filter(h => h.part), ...o.filter(h => !h.part), ...way && !tellsIt(way.t, k) ? [way] : []].slice(0, 2); } // two at most: a right answer keeps a point
  const o = hintsOf(k).filter(h => Q.type === "high" || !tellsIt(h.t, k)), seek = !marked(Q.type) && !picked(Q.type), w = seek && !I[k].two && !o.some(h => h.g || h.part || h.way) && wayTo((I[k].on || [k])[0]); if (w && !tellsIt(w.t, k) && (!I[k].on || I[k].on.length === 1)) o.unshift(w); return o;
}
// "Highlight" asks for the code: does a text name it? 27x tells the 2, "often written 94" the 944. A code can be several numbers, 31/32 or 51–54. Letters count only as a word of their own
function namesCode(t, code) {
  const all = String(code).split("/").flatMap(c => { const [a, b] = c.split("–"); return b && b - a > 0 && b - a < 100 ? Array.from({length:b - a + 1}, (_, i) => String(+a + i).padStart(a.length, "0")) : [c]; }).filter(Boolean), text = t.replace(/<[^>]*>/g, ""), nums = text.split(/\D+/).filter(Boolean), words = text.split(/[^\p{L}\d]+/u).slice(1) /* "A valley" */;
  return all.some(c => /^\d+$/.test(c) ? nums.some(w => w.startsWith(c) || w.length > 1 && c.startsWith(w)) : words.includes(c));
}
function hintsOf(k) {
  if (L.clues) { const v = I[k], own = v.on.map(q => fold(I[q].n)), h = hintOf(k), parts = [...new Set(v.on.map(q => I[q].p).filter(Boolean))], o = [];
    if (v.two) return v.two.map((q, i) => ({t:`das ${i ? "zweite" : "erste"} ist <b>${esc(I[q].n)}</b>, zu finden in ${I[q].on.length} Gebieten.`})); if (h && !own.some(n => fold(h).includes(n))) o.push({t:esc(h)}); if (!v.vs && parts.length === 1 && KS.filter(q => I[q].p === parts[0] && !I[q].on).length !== 1) o.push({part:true, t:`es liegt in diesem Teil: <b>${esc(parts[0])}</b>.`}); return o; }
  if (L.points) return [marked(Q.type) ? {t:`sie ist Nummer <b>${I[k].r}</b> nach Einwohnern.`} : {...wayTo(k), way:true}, ...(typed() ? [{t:`es beginnt mit <b>${esc(I[k].n.slice(0, 2))}</b> und hat ${I[k].n.replace(/[^\p{L}]/gu, "").length} Buchstaben.`}] : [])];
  const v = I[k], o = [], n = fold(v.n), says = t => Q.type === "high" && namesCode(t, codeOf(k)), bad = t => fold(t).includes(n) || n.includes(fold(t)) || says(t), h = hintOf(k); if (!Q.group && groupList().length && KS.some(q => I[q].g !== v.g) && KS.filter(q => I[q].g === v.g).length > 1 /* alone in its part: that would be the answer */ && !says(L.groups[v.g].n)) o.push({g:v.g, t:`<b>${esc(L.groups[v.g].n)}</b>.`});
  if (v.from && v.to && Q.type !== "towns") o.push({t:`von <b>${esc(v.from)}</b> nach <b>${esc(v.to)}</b>.`}); if (h && !bad(h)) o.push({t:esc(h)}); if (v.of && marked(Q.type)) o.push({t:`sie gehört zu <b>${esc(v.of)}</b>.`}); if (typed()) o.push({t:`es beginnt mit <b>${esc(v.n.slice(0, 2))}</b> und hat ${v.n.replace(/[^\p{L}]/gu, "").length} Buchstaben.`}); if (v.city && !bad(v.city[0])) o.push({t:`${_de.der(cityWord())} ist <b>${esc(v.city[0])}</b>.`}); return o;
}
function seat() { // the question never covers the map: in the side panel, on phones above the map
  const h = $("#hud"), to = $(narrow() ? "#side-r" : "#panel"); if (h.parentNode !== to) if (narrow()) to.prepend(h); else $("#lookup").after(h); steady();
}
/* the longest number of a layer decides how large all of them are, so none is wider than its box and nothing jumps */
function sizeNumbers() {
  const all = sizeNumbers.all ||= {}, end = [(a, b) => a, (a, b) => b]; if (L.ask === "number" && C.formats) all[cur] ||= Math.max(...KS.flatMap(k => end.flatMap(rnd => C.formats(k, rnd).map(s => s.replace(/\{\d*\}/, "").length + k.length)))); document.body.style.setProperty("--chars", all[cur] || 1);
}
document.body.classList.toggle("vs", C.layers.some(l => l.clues && l.modes?.includes("two")));
/* the highest of several contents of a box: all of them are put in, then all are measured. One after the other the browser laid out the page for each one, five seconds for a large country on a phone */
const highest = (box, html, put, high) => { const l = [...new Set(html)].map(h => { const c = box.cloneNode(); c.innerHTML = h; return c; }); put(l); const max = Math.max(...l.map(high)); l.forEach(c => c.remove()); return max; };
function steady() { // the box is as high as the longest question of the round, so the buttons never move
  const box = $("#picks"); if (live() && box?.firstChild && (rivals() || L.ask === "name" && Q.type !== "two")) { // the same for the answers to choose from
    const b = box.firstChild.cloneNode(); b.style.cssText = `position:absolute;visibility:hidden;min-height:0;width:${Math.floor(box.firstChild.getBoundingClientRect().width) - 1}px`; const max = highest(b, (rivals() ? [...new Set(Q.keys.flatMap(f => vsOf(keyOf(f))))] : KS).map(k => rivals() ? esc(I[k].n) : `<b>${esc(I[k].n)}</b>`), l => box.append(...l), b => b.offsetHeight); box.style.setProperty("--ph", max + "px"); }
  const e = $("#num"); if (!live() || !e || marked(Q.type) && !L.areas && Q.type !== "two" || byFlag(Q.type) || Q.type.startsWith("shape") || !(Q.type === "towns" || L.ask === "name")) return; e.style.minHeight = ""; const c = e.cloneNode();
  c.style.cssText = `position:absolute;visibility:hidden;width:${e.offsetWidth}px`; const max = highest(c, Q.keys.map(f => as(f, k => question(k))), l => e.after(...l), c => Math.ceil(c.getBoundingClientRect().height)); e.style.minHeight = max + "px";
}
function layAside() { // filters make room for a quiz and come back after it
  if (filt) { const t = $("#find").value; before = null; setFilter(null, true); kept = t; } if (sel) { const id = sel.id; select(null); laid = id; } clearFind(true);
}
function putBack() { if (kept) { const t = kept; $("#find").value = t; runFilter(t); } if (laid) select(laid); }
const scopeText = () => [scoped(mode) && "Nur in GeoGuessr", opt.terr && L.terr && "mit Gebieten"].filter(Boolean);
const infoNow = () => ({map:HIST.mapBy(C.id), mode, type:Q.type, set:Q.set, label:Q.label, row:Q.row, road:onRoad(), scope:scopeText(), rush:Q.rush, some:Q.some}), chipsNow = () => Chips.list(infoNow()).map(Chips.chip).join(""), howNow = () => Chips.list(infoNow())[0].i; // what is running, in pictures
const tagsOf = q => [C.layers.length > 1 && L.label, q.label, ...scopeText(), typesOf(L).length > 1 && TYPES[q.type], q.row && "der Reihe nach", onRoad() && "Straßenkarte", Round.many(q.some), Round.tag(q.rush)].filter(Boolean), nowText = () => tagsOf(Q).map(t => esc(t === "Nur in GeoGuessr" ? "In GeoGuessr" : t)).join(" · "); // above the clock: which quiz is running
function begin(only, row, from, run) { // only: just these, row: in order, from: the set they were missed in, run: a round that goes on after a reload
  Duel.free(); const daily = C.daily, rival = daily ? null : Duel.take(), set = setId, seed = rival?.seed ?? Duel.seed(), full = only || keysFor(set), keys = run?.keys || rival?.keys || (only ? only : Round.cut(full, seed)), some = !only && keys.length < full.length ? keys.length : 0; if (!keys.length) return; least = null; row = !!row && !!ORDER(); picker?.close(true); clearTimeout(wait); clearInterval(tick); layAside(); pinned = hov = Q = null; folded = false; show(null); $("#panel").scrollTop = 0;
  const text = set === "all" ? allText() : (set === "due" ? "Wiederholen" : set === "short" ? SHORT : (L.groups[set] || {n:optionOf(set)?.label}).n) + (set === "short" ? "" : ` (${full.length})`); Q = {some, from:only && from, type, row, set:only ? "retry" : set, label:only ? `${keys.length} Fehler` : text, group:!only && L.groups[set] ? set : null, keys, rival, seed, queue:rival || daily ? [...keys] : row ? inOrder(keys) : mixUp(keys, inOrder(keys), mode + type + set), solved:new Set(), missed:new Set(), asked:0, good:0, streak:0, right:[], rush:daily ? 0 : Round.rush, log:[], t0:performance.now()}; if (run) (daily || Round).goOn(Q, run); // solved, missed, queue: full ids; key, right, wrong: keys on the map
  document.body.classList.add("quiz"); $("#info").innerHTML = ""; HIST.follow(); hideTip(); $("#go").textContent = "Beenden"; $("#go").classList.remove("main"); $("#lookup").hidden = true; const h = $("#hud"); h.hidden = false; seat(); $("#panel").scrollTop = 0;
  h.innerHTML = `<p id="which">${daily ? daily.title() : howNow() + nowText()}</p><div class="top"><span id="clock" role="timer">0:00</span><span id="score"></span></div><div class="bar"><i id="fillbar"></i></div>${Duel.bar(Q)}${Round.bar(Q)}
    <div id="num"${type === "high" ? " hidden" : ""} class="${type === "two" && !L.clues ? "name" : type === "find" || type === "two" ? L.ask + photoBox() : type.replace(/w$/, "")}"></div>${written(type) ? `<form id="write"><input id="wr" type="text" autocomplete="off" autocapitalize="words" autocorrect="off" spellcheck="false" enterkeyhint="go" aria-label="Deine Antwort" placeholder="Name"><button class="btn main">OK</button></form>` : ""}${type === "high" ? `<div id="nums" role="group" aria-label="Antworten"></div>` : picked(type) ? `<div id="picks" role="group" aria-label="Antworten"></div>` : ""}<div class="row"><button class="btn" id="hint" title="H. Kostet 1 Punkt">Tipp</button><button class="btn" id="skip" title="S">Zeigen</button>${daily ? "" : Round.rest(Q)}</div><p id="msg" aria-live="polite"></p>`;
  if (picked(type)) $("#picks,#nums").onclick = e => { const b = e.target.closest("[data-p]"); if (b && live() && !twice(e)) answer(b.dataset.p); };
  if (written(type)) $("#write").onsubmit = e => { e.preventDefault(); if (live()) wrote($("#wr").value); };
  $("#hint").onclick = () => { hint(); toWrite(); }; $("#skip").onclick = () => { answer(null); toWrite(); }; tick = setInterval(() => { if (!Q.hold) $("#clock").textContent = fmt(Math.max(0, performance.now() - Q.t0)); }, 200); Round.lead(Q); ask(); if (run) for (let i = 0; i < run.hinted; i++) hint(); Duel.run(Q); steady(); Q.begun = true; if (!daily) Round.keep(Q); foldSide(); if (opt.photos) for (const f of keys) for (const p of kindOf(f) === mode ? photosOf(keyOf(f)) : []) new Image().src = "../learn/" + p.f;
  if (narrow()) mapRoom(); fit(home()); Round.start(Q, daily ? `<p>${daily.title()}</p>` : `<div class="which chips">${chipsNow()}</div>`); // phones: question and whole map on one screen
}
function next() { if (Q.cur) { const f = Q.cur; Q.cur = null; return f; } if (Q.row && Q.queue.length) return Q.queue.shift(); // not the same again, and not two places with the same picture one after the other
  const twins = f => kindOf(f) === mode && (L.ask === "image" || byFlag(Q.type)) && L.same?.find(s => s.includes(keyOf(f))) || [keyOf(f)], q = Q.queue, last = Q.f ? twins(Q.f) : [], big = L.same?.find(s => q.filter(f => s.includes(keyOf(f))).length > q.length / 2); // big: so many of one picture are left that one of them has to be next
  let i = big && !big.includes(last[0]) ? q.findIndex(f => big.includes(keyOf(f))) : -1; if (i < 0) i = q.findIndex(f => !last.includes(keyOf(f))); return q.splice(Math.max(0, i), 1)[0];
}
function later(f) { // a missed one comes back a few questions later. In order: at the end
  if (C.daily) return; // here every question comes once
  if (Q.row) Q.queue.push(f); else Q.queue.splice(3, 0, f);
}
function ask(done) {
  Duel.share(Q); if (!Q.queue.length && !Q.cur) return finish(); if (C.daily?.hold(Q, () => ask(done))) { if (done) $("#msg").innerHTML = `<span class="yes">✓ ${done}</span>`; $("#msg").className = ""; $("#hint").disabled = $("#skip").disabled = true; score(); restyle(); frame(); return; } Q.f = next(); Duel.deal(Q, Q.f); Q.key = keyOf(Q.f); Q.reveal = false; Q.hits = new Set(Object.keys(Q.tapped || {}).filter(a => Q.tapped[a].includes(Q.key))); /* after a reload the open question has some already */ Q.hinted = 0; $("#hint").classList.remove("free"); Q.wrong = Q.narrow = null; const was = Q.type; if (C.daily) Q.type = vsOf(Q.key) ? "two" : "find"; Q.right = marked(Q.type) && !vsOf(Q.key) ? [Q.key] : askedOf(Q.key); Q.hints = hintsFor(Q.key); if (picked(Q.type) && !C.daily) { Q.options = Q.type === "two" ? rivals() || L.two.map(q => q[0]) : Q.type === "high" ? Q.options || inList([...new Set((Q.set === "retry" || Q.some ? keysFor(setId) : Q.keys).map(keyOf))]) : options(Q.key); showPicks(); } if ((marked(Q.type) || was !== Q.type) && Q.begun) fit(home()); if (typed()) { $("#wr").value = ""; if (!Q.begun) toWrite(); }
  $("#num").classList.remove("both", "mine"); $("#num").style.height = ""; $("#num").innerHTML = question(Q.key); Q.num = numAsked(); $("#msg").className = ""; $("#msg").innerHTML = done ? `${C.daily || Q.type === "find" && needOf(Q.key) > 1 ? `${TASK()}<br>` : ""}<span class="yes">✓ ${done}</span>` : TASK(); $("#hint").disabled = !Q.hints.length; $("#skip").disabled = false; score(); restyle(); frame(); Round.ask(Q, () => answer(null)); C.daily?.keep(Q);
}
const clueSay = (k, b) => { const c = I[k]; if (c.only) return `${b}: ${areaList(c.on)} (${esc(c.only)})`; return c.on.length < 2 && I[c.on[0]]?.n === c.n ? b : `${b}: ${areaList(c.on)}`; }; // "Bavaria", not "Bavaria: Bavaria"
const PICTURE = '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4.500" width="18" height="15" rx="3"/><path d="m4 16.500 5-5 4 4 3-2.500 4.500 4"/><circle cx="15.500" cy="9" r="1.300"/></svg>'; // the picture that was just answered, large again: to remember it
const cluesOf = k => { const c = I[k], names = c.n.split(" + "); return c.two?.length === names.length ? c.two.map((q, i) => I[q]?.on ? `<b>${refs.items(I[q].on.map(full), names[i])}</b>` : `<b>${esc(names[i])}</b>`).join(" + ") : ""; }; // both clues of a combination: each one shows its areas on the map, where they meet is the answer
function goOn(k, land) { // right: the next question is there at once, the place stays green for a moment
  const note = land ? `Das war ${esc(inText(I[land].n))}. Es gehört zu ${esc(ownerOf(land))}, also ist die Antwort richtig.` : sameNote(k), c = I[Q.key], name = label(c.on ? Q.key : k), im = L.ask === "image" && !C.daily && !c.two && typeof Look !== "undefined" && $("#num img")?.getAttribute("src"), bold = t => im ? `<span role="button" tabindex="0" class="seen" data-seen="${esc(im)}" aria-label="${esc(t)}. Bild noch einmal ansehen">${PICTURE}<b>${esc(t)}</b></span>` : `<b>${esc(t)}</b>`; Q.at = performance.now(); Q.flash = land || k; Q.told = k; Q.road = c.way ? Q.key : Q.num || null; ask(L.clues ? clueSay(Q.key, cluesOf(Q.key) || bold(c.n)) : `${bold(name)}${dirOf(name)}${note ? `. <span class="small soft">${note}</span>` : ""}`); if (live()) wait = setTimeout(() => { if (!live()) return; Q.flash = null; restyle(); frame(); }, 700);
}
function score() { const n = Duel.points(Q.log), more = n - (Q.shown || 0); Q.shown = n; $("#score").innerHTML = `${flame(Q.streak)}${Q.rival ? "" : `<span class="pts${n > 999 ? " big" : ""}">${HIST.pts(n).replace(/^[\d.,]+/, "$&<i>")}</i></span>`}${C.daily ? Q.log.length : Q.solved.size} / ${Q.keys.length}`; if (more > 0) plusOne($("#score"), "afterend", more); /* now it is as wide as it will be */ $("#fillbar").style.width = (C.daily ? Q.log.length : Duel.part(Q)) / Q.keys.length * 100 + "%"; streakUp(Q); }
function hint() { if (!live() || Q.reveal || !Q.hints.length) return; Q.hinted++; $("#hint").classList.toggle("free", Q.hinted > 1); const h = Q.hints.shift(); if (h.g) Q.narrow = h.g; $("#msg").className = ""; $("#msg").innerHTML = "Tipp: " + h.t; $("#hint").disabled = !Q.hints.length; if (Q.list) markPicks(); restyle(); frame(); C.daily?.keep(Q); }
function answer(k) {
  if (Q.hold) return; // the next map is on its way
  Q.road = null;
  if (k && !/^(two|name|shape)$/.test(Q.type) /* these buttons do not show what is solved */ && !typed() && opt.keep && !Q.right.includes(k) && !Q.right.includes(I[k]?.t || k) && I[k] && solvedAt(I[k].t || k) === "done") return; // it is green already: a slip, no answer
  if (C.daily) { if (!Q.reveal && !(k && Q.type === "find" && !Q.right.includes(I[k].t || k) && !Q.right.includes(k) && alsoIn(Q.key, k))) C.daily.said(Q, k); answerTo(k); if (Q?.reveal) C.daily.keep(Q); return; }
  answerTo(k); if (live() && picked(Q.type)) markPicks();
}
function askedOf(k) { // which of the places with one picture are right: in a part (Europe) only those of this part
  const s = Q.set === "retry" ? Q.from : Q.set, part = !I[k].on && (L.groups[s] || optionOf(s)) && keysFor(s).map(keyOf); return part ? sameOf(k).filter(q => q === k || part.includes(q)) : sameOf(k);
}
function take(k) { // several places have this sign: the one that was clicked is solved, the one that was meant is asked later instead. Returns whose progress counts
  const f = full(k), i = Q.queue.indexOf(f); if (f === Q.f || I[Q.key].on) return Q.f;
  if (i >= 0) { Q.queue[i] = Q.f; return f; } Q.keys = Q.keys.map(q => q === Q.f ? f : q); return Q.f; // not part of this round: it takes the place of the one that was meant
}
const alsoText = k => `Das gibt es auch in <b>${esc(inText(I[k].n))}</b>, aber seltener. Wo ist es typisch?`;
function answerTwo(id) { // one of two answers
  const c = I[Q.key], ok = id === sideOf(Q.key), say = `<b>${esc(c.n)}</b>: ${sayOf(sideOf(Q.key))}`, on = () => { Q.at = performance.now(); Q.flash = c.vs ? null /* the next question may have the same two countries */ : Q.key; ask(say); if (live()) wait = setTimeout(() => { if (!live()) return; Q.flash = null; restyle(); frame(); }, 700); };
  if (Q.reveal) return ok ? on() : undefined; Q.asked++; Round.note(Q, Q.f, ok);
  if (ok) { Q.good++; Q.streak++; record(Q.f, Q.hinted ? null : true, Q.row, Q.missed.has(Q.f)); Q.solved.add(Q.f); return on(); }
  Q.rival?.see?.(Q.f, id || ""); Q.reveal = true; Q.streak = 0; if (c.vs) { Q.wrong = id; beside(id, Q.key); } Q.missed.add(Q.f); record(Q.f, false, Q.row); later(Q.f); $("#hint").disabled = $("#skip").disabled = true; $("#msg").className = id ? "bad" : ""; $("#msg").innerHTML = `${c.vs && id ? wrongHas(id) : ""}${say}. ${C.daily ? "Klick auf das gelbe Land, dann geht es weiter." : "Klick auf die grüne Antwort, dann geht es weiter."}${c.vs && hintOf(Q.key) ? `<br><span class="small soft">${refs.text(hintOf(Q.key), full(Q.key))}</span>` : ""}`; score(); restyle(); reach(c.vs ? c.on[0] : Q.key);
}
function answerTo(k) {
  clearTimeout(wait); Q.flash = null; if (Q.type === "two") return answerTwo(k); const land = k && I[k].t && !Q.right.includes(k) && Q.right.includes(I[k].t) ? k : null; if (land) k = I[k].t; // Greenland counts for Denmark
  if (Q.reveal) { // after a miss only a click on the right place goes on
    if (!k) return; if (Q.right.includes(k)) return goOn(k, land); Q.wrong = k; beside(k, Q.key); if (picked(Q.type)) { $("#msg").className = "bad"; $("#msg").innerHTML = `${esc(label(k))} ist rot markiert. Klick auf <b>${esc(inText(label(Q.key)))}</b> , um weiterzumachen.`; restyle(); return frame(); } $("#msg").className = "bad"; $("#msg").innerHTML = `Das ist ${esc(I[k].t ? whose(k) : inText(label(k)))}. Klick auf <b>${esc(Q.right.length > 1 ? "einen der Orte" : L.ask === "number" ? codeOf(Q.key) : inText(I[Q.key].n))}</b>${Q.right.length > 1 ? "" : ","} gelb markiert, um weiterzumachen.`; restyle(); return frame();
  }
  if (k && !Q.reveal && !Q.right.includes(k) && !I[Q.key].on && !marked(Q.type) && sameOf(Q.key).includes(k)) { $("#msg").className = ""; $("#msg").innerHTML = `<b>${esc(I[k].n)}</b> ${_de.hat(I[k].n)} ${_de.diesen(THING())} auch, ist hier aber nicht gefragt. Wo gibt es das noch?`; return; }
  if (k && k !== Q.key && !I[Q.key].on && Q.right.includes(k) && Q.solved.has(full(k))) { $("#msg").className = ""; $("#msg").innerHTML = `Stimmt, aber <b>${esc(label(k))}</b> ist schon gelöst. Wo gibt es das noch?`; return; }
  if (k && Q.type === "find" && !Q.right.includes(k) && alsoIn(Q.key, k)) { $("#msg").className = ""; $("#msg").innerHTML = alsoText(k); return; } // no mistake, but not the typical place either
  if (Q.type === "find" && Q.right.includes(k) && needOf(Q.key) > 1) { const n = Q.hits.size, more = hitOne(k, Q.key, Q.hits); if (more) { $("#msg").className = ""; $("#msg").innerHTML = more; if (Q.rush && Q.hits.size > n) { Q.past = 0; Round.ask(Q, () => answer(null)); } /* each click has the whole time */ restyle(); return frame(); } }
  Q.asked++; Q.narrow = null;
  if (Q.right.includes(k)) { Q.good++; Q.streak++; record(Q.f = take(k), Q.hinted ? null : true, Q.row, Q.missed.has(Q.f)); Q.solved.add(I[Q.key].on ? Q.f : full(k)); Round.note(Q, Q.f, true); return goOn(k, land); }
  Round.note(Q, Q.f, false); Q.rival?.see?.(Q.f, k || ""); for (const a of Q.hits || []) Q.tapped[a] = Q.tapped[a].filter(q => q !== Q.key); /* it comes again as a whole */ Q.hits?.clear(); Q.reveal = true; Q.streak = 0; Q.wrong = k; Q.missed.add(Q.f); record(Q.f, false, Q.row); later(Q.f); $("#hint").disabled = $("#skip").disabled = true;
  const n = `<b>${esc(L.ask === "number" ? `${saidCode(Q.key)} ist ${inText(I[Q.key].n)}` : I[Q.key].n)}</b>${dirOf(I[Q.key].n)}`, plainName = `<b>${esc(inText(I[Q.key].n))}</b>${dirOf(I[Q.key].n)}`, tip = restOf(Q.key), s = Q.right.length > 1;
  if (typed() || byFlag(Q.type) || L.areas) {
    const c = I[Q.key], on = Q.type === "find", go = typed() ? "Schreib es, um weiterzumachen." : Q.type === "name" ? tip ? "" /* the fact needs the room */ : "Klick auf die richtige Antwort, um weiterzumachen." : `Klick ${s ? "eines davon" : "es"} an, um weiterzumachen.`, no = !k ? "" : Q.text ? typedNo(Q.text, k, I[k].n) : on ? `Das war ${esc(whose(k))}. ` : byFlag(Q.type) ? `Nicht ${esc(whose(k))}. ` : I[k].n.length > 30 ? "" /* it is red, and a name this long would move what is below */ : `Nicht ${esc(inText(I[k].n))}. `;
    $("#msg").className = k ? "bad" : ""; $("#msg").innerHTML = `${no}${byFlag(Q.type) ? s ? `Das sind <b>${esc(andList(Q.right.map(q => inText(I[q].n))))}</b>, gelb markiert.` : `Das ist <b>${esc(inText(c.n))}</b>, gelb markiert.` : L.areas ? `<b>${esc(c.n)}</b> ist ${c.role ? "eine" : "die"} Hauptstadt von <b>${esc(inText(c.of))}</b>${on ? ", gelb markiert" : ""}.` : `Das ist <b>${esc(inText(c.n))}</b>.`} ${go}${tip ? `<br><span class="small soft">${refs.text(tip, full(Q.key))}</span>` : ""}`;
  } else if (L.clues) { $("#msg").className = k ? "bad" : ""; $("#msg").innerHTML = `${k && I[k].n.length < 40 /* it is red, and a list this long would move what is below */ ? wrongHas(k) : ""}${clueSay(Q.key, cluesOf(Q.key) || `<b>${esc(I[Q.key].n)}</b>`)}. Klick auf ${s ? "ein gelbes Gebiet" : "das gelbe Gebiet"}, um weiterzumachen.${tip ? `<br><span class="small soft">${refs.text(tip, full(Q.key))}</span>` : ""}`; }
  else { $("#msg").className = k ? "bad" : ""; $("#msg").innerHTML = `${picked(Q.type) ? `Das ist <b>${esc(inText(label(Q.key)))}</b>${dirOf(label(Q.key))}${k ? `, nicht ${esc(Q.type === "high" ? codeOf(k) : inText(label(k)))} (rot)` : ""}. Klick auf die richtige Antwort, um weiterzumachen.` : k ? `Das war ${esc(I[k].t ? whose(k) : inText(label(k)))}. ` : ""}${picked(Q.type) ? "" : L.ask === "image" ? `Das gehört zu ${s ? Q.right.length > 3 ? `<b>${Q.right.length} ${L.unit[1]}</b>` : `<b>${esc(andList(Q.right.map(q => inText(I[q].n))))}</b>` : plainName}. Klick auf ${s ? "ein gelbes Gebiet" : "das gelbe Gebiet"}, um weiterzumachen.` : `${n}${L.ask === "number" ? "," : " ist"} gelb markiert. Klick darauf, um weiterzumachen.`}${tip ? `<br><span class="small soft">${refs.text(tip, full(Q.key))}</span>` : ""}`; }
  compare(Q.key, k); score(); restyle(); reach(Q.key); if (k && Q.type === "find") leadTo(Q.right.flatMap(q => I[q].l || []));
}
/* a written answer. Capitals, accents and other names of the place (alt) do not matter, one wrong letter in a longer name is fine (two from nine letters on), as long as no other name is just as close */
const plain = t => fold(t).replace(/[\u2019\u02bb'`.]/g, "").replace(/[^\p{L}\p{N}]+/gu, " ").trim().replace(/^the /, "").replace(/\bst\b/g, "saint");
function apart(a, b) { let p = [...Array(b.length + 1).keys()], o = p; for (let i = 1; i <= a.length; i++) { const n = [i]; for (let j = 1; j <= b.length; j++) n[j] = Math.min(p[j] + 1, n[j - 1] + 1, p[j - 1] + (a[i - 1] !== b[j - 1]), i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1] ? o[j - 2] + 1 : 99); o = p; p = n; } return p[b.length]; } // letters that differ, two swapped ones count once
function meantBy(t) { // the keys a text stands for: several if places share the name
  t = plain(t); if (!t) return []; const all = Object.keys(I).filter(k => !never(I[k])).map(k => [k, Math.min(...[I[k].n, ...(L.alt !== false && I[k].alt || []) /* towns in it are only for the search */].map(plain).map(n => n === t ? 0 : n.length > 4 && apart(n, t) <= (n.length > 8 ? 2 : 1) ? apart(n, t) : 9))]), best = Math.min(...all.map(a => a[1]));
  return best < 9 ? all.filter(a => a[1] === best).map(a => a[0]) : [];
}
/* a written answer that is wrong: what was typed, word for word, then what it was taken for. "That is ..." would be about a place somebody clicked. (red) only where its mark can be seen. text: what was typed, k: the place, name: as it is called here */
const typedNo = (text, k, name) => { const red = !!I[k].l && inView(k), n = esc(name), same = plain(text) === plain(name) || L.ask === "number"; return `<span class="wrote">Du hast eingegeben: ${esc(text)}</span>${same ? red ? `${n} (rot) ist falsch.` : `${n} ist falsch.` : red ? `Du meinst ${esc(inText(name))} (rot), das ist falsch.` : `Du meinst ${esc(inText(name))}, das ist falsch.`} `; };
const snug = e => { const t = e.querySelector(".no"); t?.classList.remove("tight"); if (e.offsetHeight > parseFloat(getComputedStyle(e).minHeight) + 1) t?.classList.add("tight"); }; // two long names: smaller letters, so that the field below stays in its place
const toWrite = () => { const e = $("#wr"); if (live() && e && !(narrow() && Q.reveal)) e.focus({preventScroll:true}); };
function wrote(t) {
  if (!t.trim()) return toWrite(); const ks = meantBy(t), hit = Q.right.find(q => ks.includes(q)) || opt.one && L.areas && ks.some(q => I[q].of === I[Q.key].of) && Q.key, say = h => { $("#msg").className = ""; $("#msg").innerHTML = h; $("#wr").select(); };
  if (hit) { answer(hit); return toWrite(); } if (Q.reveal) return say(`Noch nicht. Schreib <b>${esc(I[Q.key].n)}</b> , um weiterzumachen.`);
  if (!ks.length) return say(`„${esc(t.trim())}“ gibt es hier nicht. Prüf die Schreibweise oder schreib etwas anderes.`); // no mistake: probably a typo
  const other = L.areas && ks.find(q => I[q].of === I[Q.key].of); if (other) return say(`<b>${esc(I[other].n)}</b> ist auch eine Hauptstadt dieses Landes${I[other].role ? ` (${esc(I[other].role)})` : ""}. Gesucht ist: ${esc(I[Q.key].role || "die Hauptstadt")}.`);
  Q.text = t.trim(); answer(ks[0]); Q.text = null; toWrite(); $("#wr")?.select();
}
Round.kit = {at:() => [C.id, mode, C.id + "|" + bestKey("all", false) + "|" + type + (Round.rush ? ".r" + Round.rush : "")], title:() => C.views[mode].title, pre:() => mode + "/", name:f => itemOf(f)?.n || keyOf(f), begin:ids => { if (typeof lesson !== "undefined" && lesson) return; begin(ids, false, "all"); }};
function finish() {
  if (C.daily) { clearInterval(tick); clearTimeout(wait); Round.stop(); Q.over = true; Q.reveal = false; Q.flash = null; document.body.classList.remove("quiz"); return C.daily.finish(Q); }
  clearInterval(tick); const ms = performance.now() - Q.t0, miss = [...Q.missed], key = bestKey(Q.set, Q.row) + Round.key(Q.rush) + Round.manyKey(Q.some), team = Duel.own(Q), fixed = !team && !["retry", "due"].includes(Q.set), old = BEST[key], rec = fixed && (!old || ms < old); if (rec) { BEST[key] = Math.round(ms); store.set("best", BEST); }
  const name0 = Q.label.replace(/ \(\d+\)$/, ""), times = Round.facts(Q, {type:Q.type, road:onRoad(), all:KS.length}), h = team || Q.set === "retry" ? null : HIST.add({some:Q.some, med:times.med, rate:times.rate, id:C.id + "|" + bestKey(Q.set, Q.row), rush:Q.rush, store:C.id, mode, set:Q.set === "all" ? WHOLE : Q.set, type:Q.type, row:Q.row, sv:L.scope ? +!!opt.sv : undefined, terr:L.terr ? +!!opt.terr : undefined, road:onRoad(), label:[name0, ...scopeText()].join(", "), n:Q.keys.length, missed:miss.length, ms, log:Q.log, pre:Round.kit.pre(), old, live:!!Q.rival?.live, hard:hardOf(Q.keys.length, Q.row, Q.type), show:showOf()}), over = {...Q, road:onRoad()};
  const fin = Q.set === "due"; Q.over = true; Q.reveal = false; idle(); $("#hud").hidden = false; fillSets(Q.set === "retry" ? setId : fin ? "all" : Q.set);
  const name = f => { const k = keyOf(f), v = itemOf(f), t = isShield() ? shieldIcon(L.shield, codeOf(k), 26) : L.ask === "image" ? `<img src="${esc(src(v.img))}" alt="">${esc(v.a || v.n)}` : L.ask === "number" ? `<span class="code">${esc(codeOf(k))}</span>` : esc(v.n); return t; };
  const plain = isShield() || L.ask === "image" || L.show === "image" || !!L.clues; // a sign or a picture speaks for itself, all others have the color of the map
  // a result is often shared as a picture: it says which quiz it was
  dueSigns(); const hard = over.hard = hardOf(Q.keys.length, Q.row, Q.type); over.show = showOf();
  const ways = picker.ways(over, miss, begin); const card = {rec:h?.run ? !!h.run.best && !!h.run.was : rec && !!old, Q, ms, times, miss:miss.length, tags:`<b>${esc(C.views[mode].title)}</b><div class="qrow">${chipsNow()}</div>${HIST.badge(C.id, mode)}${HIST.meter(hard, HIST.lvOf(C.id, mode), true)}`, words:h?.say, gain:h?.gain, best:Round.bestLine(h) || (fixed ? `${rec ? (old ? `Neue Bestzeit. Vorher: ${fmt(old)}.` : "Erste Bestzeit gespeichert.") : `Bestzeit: ${fmt(old)}.`}` : ""), again:miss.length ? `<p class="small">Schau dir diese noch mal an:</p><div class="row again">${miss.map(f => `<button class="btn${plain ? "" : " hue"}" data-m="${f}"${refs.group([f])}${plain ? "" : ` style="--c:${paper(keyOf(f))};--i:${inkOn(keyOf(f)) || "#141a22"}"`}>${name(f)}</button>`).join("")}</div>` : "",
    buttons:ways.html, after:`${h ? HIST.button("hshare") + Duel.button(Q) : ""}${playBtn}`, name:f => itemOf(f).n, ref:f => refs.group([f]), like:Later.button(C.key + "/" + mode) + HIST.rate(C.id, mode, Q.type)};
  $("#hud").innerHTML = Round.result(card); Round.wire(card);
  if (h) $("#hshare").onclick = () => shareRound(over, miss, ms, h, name0); if ($("#dare")) $("#dare").onclick = () => Duel.send({Q:over, ms, all:everything(), title:Duel.kit.title, what:tagsOf({...over, label:name0}), link:linkTo(over), live() { setId = over.set; Live.host(); }});
  $$("#hud [data-m]").forEach(e => e.onclick = () => { open(e.dataset.m); reach(pinned); }); ways.wire(); $("#close").onclick = stop;
  progress(miss); shown = null; show(null); $("#panel").scrollTop = 0; fit(); restyle(); Live.watch() || Round.replay(Q.log.filter(l => kindOf(l[0]) === mode).flatMap(l => I[keyOf(l[0])]?.on || [spotOf(keyOf(l[0]))])); if (!miss.length && Q.set !== "retry") confetti(Q.set === "all" ? 1.5 : .85);
}
function shareRound(q, miss, ms, h, what) { // the map with everything of this round in color, what was missed as an outline
  const mine = new Set(q.keys.filter(f => kindOf(f) === mode).map(keyOf)), no = new Set(miss.filter(f => kindOf(f) === mode).map(keyOf)), items = D.layers[mode].items, pathOf = k => { const v = items[k]; if (!L.points) return v.d || v.line; const [x, y] = v.l[0], r = (VIEW[2] - VIEW[0] + VIEW[3] - VIEW[1]) / 130; return `M${[0, 1, 2, 3, 4, 5, 6, 7].map(i => `${(x + r * Math.cos(i * Math.PI / 4)).toFixed(1)},${(y + r * Math.sin(i * Math.PI / 4)).toFixed(1)}`).join("L")}Z`; }, ks = Object.keys(items).filter(k => pathOf(k) && !items[k].on), at = ks => new Set([...ks].flatMap(k => items[k].on || [k])), asked = at(mine), wrong = at(no), title = HIST.nameOf(HIST.mapBy(C.id));
  const lv = HIST.lvOf(C.id, mode), kind = [...scopeText(), typesOf(L).length > 1 && TYPES[q.type], q.row ? "Der Reihe nach" : ORDER(q.type) && "Gemischt", q.road && "Straßenkarte", Round.many(q.some)].filter(Boolean), hot = HIST.hotOf(q, lv, TYPES[q.type], Round.level(q.rush, {type:q.type, road:q.road, all:KS.length})).filter(t => kind.includes(t) || t === Round.tag(q.rush)), duel = Duel.tale(q, ms), say = duel ? `${duel.say} ${title}, ${what}. ${duel.ask}` : `${title}, ${what} (${[...hot.filter(t => kind.includes(t)), C.layers.length > 1 && L.label, ...kind.filter(t => !hot.includes(t))].filter(Boolean).join(", ") || "Gemischt"}): ${miss.length ? `${q.keys.length - miss.length} von ${q.keys.length} beim ersten Versuch richtig` : `perfekte Runde, alle ${q.keys.length} richtig`} in ${fmt(ms) + (q.rush ? ", " + Round.tag(q.rush) : "")}. Schwierigkeit: ${HIST.meterText(q.hard, lv)} ${miss.length ? "Schaffst du mehr?" : "Schaffst du das auch?"}`;
  return HIST.share(HIST.quizCard({title, lv, hot, tags:[C.layers.length > 1 && L.label, what, ...kind, Round.tag(q.rush)], n:q.keys.length, missed:miss.length, ms, kept:h.kept, hard:q.hard, duel, med:h.med, log:q.log, map:{fit:VIEW, road:q.road && !roads && !!GEO && {land:(GEO.land || "") + (B.land || ""), own:B.own || Object.values(D.layers[C.landLayer || C.layers[0].id].items).map(v => v.d || "").join(""), lakes:GEO.lakes, rivers:GEO.rivers.map(v => v[1]).join(""), lines:GEO.lines || B.lines, roads:GEO.roads.map(v => v[1]).join(""), dots:!!L.points}, land:(B.land || "") + (B.own || "") || undefined, lines:roads, near:[...asked].map(pathOf), shapes:ks.map(k => [pathOf(k), asked.has(k) ? HIST.solid(roads ? paper(k) : tint(k)) : "", wrong.has(k)])}}), say,
    linkTo(q), {right:q.keys.length - miss.length, n:q.keys.length, ms});
}
const linkTo = q => LEARN_PAGE + HIST.link({mode, set:q.set === "all" ? WHOLE : q.set, type:q.type, row:q.row, road:q.road, rush:q.rush, some:q.some, show:q.show}, true), everything = () => C.layers.flatMap(l => Object.keys(D.layers[l.id].items).map(k => l.id + "/" + k)); // everything: what a challenge counts its questions by
/* the full link of what is open, for the address (history.js). In a quiz: what was started, whatever is switched on the map meanwhile. In a lesson, and when only the missed ones are asked again, the address stays as it was */
function openLink() {
  if (C.daily) return LEARN_PAGE;
  if (lesson || Q?.set === "retry") return ""; if (Q?.link) return Q.link; const q = Q || {set:setId, type, row:ordered && !!ORDER(), rush:Round.rush, some:Round.part(keysFor(setId).length)}, on = [["sv", !!C.sv, L.scope], ["terr", false, L.terr], ["one", false, !$("#onerow").hidden]].filter(([k, d, there]) => there && opt[k] !== d).map(([k]) => `&${k}=${+opt[k]}`).join("");
  const s = linkTo({...q, road:onRoad(), show:undefined}).replace(/&quiz$/, "") + on + (!Q && !picking() && sought && sought === $("#find").value.trim() ? "&find=" + encodeURIComponent(sought) : "") + (Live.code ? "" : Q || picking() ? "&quiz" : ""); if (Q) Q.link = s; return s; // a duel comes back by itself after a reload
}
const goText = () => { const p = picking(); $("#go").innerHTML = goHTML; $("#go").classList.add("main"); $("#go").setAttribute("aria-expanded", p); HIST.follow(); };
function idle() { Round.stop(); Duel.free(); clearTimeout(wait); clearInterval(tick); hov = null; document.body.classList.remove("quiz"); $("#hud").hidden = true; $("#lookup").hidden = false; goText(); restyle(); foldSide(); }
function stop() { if (C.daily) return; /* it is played to the end, or goes on later */ Q = null; idle(); shown = pinned = null; show(null); fillSets(setId); progress(); fit(home()); putBack(); }
seatGo(); $("#go").onclick = () => live() ? stop() : picking() ? picker.close() : picker.open();
const nearBy = ks => { // phones: a small part comes closer, with some land around it
  if (ks.size >= KS.length * .6) return undefined; const b = boxOf([...ks].flatMap(k => { const c = roads ? I[k].b : core(k); return [[c[0], c[1]], [c[2], c[3]]]; })), x = (b[2] - b[0]) * .3, y = (b[3] - b[1]) * .3, f = VIEW; return b[2] - b[0] > (f[2] - f[0]) * .6 || b[3] - b[1] > (f[3] - f[1]) * .6 ? undefined : [b[0] - x, b[1] - y, b[2] + x, b[3] + y]; };
/* what makes a round harder or easier, see hardness in history.js. show: the helps that are on, a shared link brings them along */
const MAP = window.LEARN_CATALOG?.maps.find(q => q.page === window.LEARN_PAGE), newDots = () => $$("[data-layer]").forEach(b => { b.querySelector(".udot")?.remove(); if (MAP && window.Unseen?.view(MAP, b.dataset.layer)) b.insertAdjacentHTML("beforeend", Unseen.dot(true)); }); // views that came later and were not opened yet
function dueSigns() { $$("[data-layer]").forEach(b => HIST.dueSign(b, !!HIST.again(C.id, b.dataset.layer).length)); } // also after a round: it may just have been proved
const helpsOf = () => [["keep", true], ["cities", !$("#cityrow").hidden && !onRoad()], ["states", !$("#staterow").hidden && !onRoad()]].filter(h => h[1]).map(h => h[0]), hardOf = (n, row, t = type, helps = helpsOf()) => HIST.hardness({type:t, row, road:onRoad(), n, lv:HIST.lvOf(C.id, mode), part:n < KS.length / 2, off:helps.filter(k => !opt[k]).length, on:!$("#namesrow").hidden && opt.names ? 1 : 0, rush:Round.level(Round.rush, {type:t, road:onRoad(), all:KS.length})}), showOf = () => ["keep", "names", "photos", "cities", "states", "one", "sv", "terr"].filter(k => opt[k]).join();
let lifted = false; // the side panel was closed (focus mode)
picker = quizPicker({
  here:() => [C.id, mode], whole:WHOLE, hard:s => hardOf(s.n, ordered && !!ORDER()), badge:() => HIST.badge(C.id, mode), rush:() => ({type, road:onRoad(), all:KS.length}),
  opened() { lifted = folded; folded = false; hov = pinned = null; if (Q?.over) { Q = null; $("#hud").hidden = true; } layAside(); show(null); hideTip(); goText(); foldSide(); if (narrow()) scrollTo(0, 0); fit(); },
  closed() { folded = lifted; goText(); shown = undefined; show(null); restyle(); foldSide(); fit(home()); putBack(); },
  show(chosen) { restyle(); frame(); if (chosen && narrow()) fit(nearBy(picker.keys)); },
  maps:() => !!GEO, areaMap:AREAMAP, road:() => onRoad(), setRoad(v) { setRoad(v); }, types:() => typesOf(L), type:() => type, setType, part(t, row, road) { const fs = idsOf(mode, t), b = bestOf(fs, row, road, t); return [b.done, fs.length, b.again]; }, order:ORDER, ordered:() => ordered && !!ORDER(), setOrdered(v) { ordered = v; store.set("order", v); HIST.follow(); },
  scope:() => L.scope ? [opt.sv, setSv, v => { const o = opt.sv; opt.sv = v; const fs = all(), b = bestOf(fs, ordered && !!ORDER(), onRoad()), r = [b.done, fs.length, b.again]; opt.sv = o; return r; }] : null,
  set:() => setId, setSet(id) { setId = id; HIST.follow(); }, count:n => `${n} ${n === 1 ? L.unit[0] : L.unit[1]}`, start() { begin(undefined, ordered); },
  sets:() => setList().map(([id, t, fs]) => { const g = L.groups[id], b = BEST[bestKey(id, ordered && !!ORDER()) + Round.key(Round.rush) + Round.manyKey(Round.part(fs.length))], pics = L.ask === "image" ? [...new Set(fs.filter(f => kindOf(f) === mode).map(f => pic(keyOf(f))))] : [], n = Math.ceil(pics.length / 5);
    return {id, label:id === "all" ? LANDNAME || `Alle ${L.unit[1]}` : g && L.ask === "number" && fs.every(f => keyOf(f).startsWith(id)) ? `${id}x ${t}` : t, n:fs.length, ...id === "due" || id === "short" ? {done:0} : bestOf(fs, ordered && !!ORDER(), onRoad()), group:!!g, icon:g ? swatch(g) : "", best:b ? fmt(b) : "", pics:pics.filter((u, i) => i % n === 0), note:g ? g.k || "" : id === "due" ? "Schon gelernt. Frisch sie auf, bevor du sie vergisst." : id === "short" ? "Eine schnelle Runde." : "", keys:() => placesOf(fs.filter(f => kindOf(f) === cur).map(keyOf)), has:k => L.clues ? fs.some(f => itemOf(f).on.includes(k)) : fs.includes(full(k))}; })
});

/* ---- how to read it: the text of the layer (`intro`, `introTitle`), else that of the page. `gallery`: below it the picture of every item, with its name and hint ---- */
function introOf(l = L) { return {title:l.introTitle || C.introTitle || "Gut zu wissen", html:l.intro ?? C.intro ?? "", gallery:!!l.gallery}; }
function gallery(l = L, short) { // short: only the names
  const I = D.layers[l.id].items, P = window.LEARN_PHOTOS?.[l.id] || {}, ks = Object.keys(l.groups).flatMap(g => Object.keys(I).filter(k => I[k].g === g && I[k].img && !I[k].skip)), order = l.hints ? Object.keys(l.hints) : [], by = new Map(); ks.sort((a, b) => order.indexOf(a) - order.indexOf(b)); for (const k of ks) for (const p of (P[k] || []).slice(0, 1)) { const id = p.by + p.lic; by.has(id) ? by.get(id).push(p) : by.set(id, [p]); }
  const a = (u, t) => `<a href="${esc(u)}" target="_blank" rel="noopener">${esc(t)}</a>`; return `<div class="gal">${ks.map(k => `<figure data-cmp="${esc(k)}"><img src="${esc(src(P[k]?.[0].f || I[k].img))}"${P[k]?.[0].w ? ` width="${P[k][0].w}" height="${P[k][0].h}"` : ""} alt="" loading="lazy"><figcaption><strong>${refs.items([l.id + "/" + k], I[k].n)}</strong>${!short && l.hints?.[k] ? `<span>${refs.text(l.hints[k], l.id + "/" + k)}</span>` : ""}</figcaption></figure>`).join("")}</div>${by.size ? `<p class="small soft">Fotos: ${[...by.values()].map(([p, ...more]) => `${a(p.url, p.by)}${more.map((q, i) => " " + a(q.url, i + 2)).join("")}, ${a(p.lu, p.lic)}`).join("; ")}${Object.values(P).some(v => v[0].q) ? ", zugeschnitten" : ""}</p>` : ""}`;
}
function fillRead() { const e = $("#read"); if (!e) return; const i = introOf(), id = L.intro || L.gallery ? mode : ""; if (e.dataset.of === id) return; e.dataset.of = id; e.hidden = !i.html; e.innerHTML = `<summary>${esc(i.title)}</summary>${refs.link(i.html, "/")}${i.gallery ? gallery() : ""}`; }

/* ---- switches ---- */
const tall = () => document.body.style.setProperty("--tall", Math.max(...C.layers.map(l => D.layers[l.id].fit || D.fit).map(v => (v[3] - v[1]) / (v[2] - v[0]))).toFixed(3)); // phones: the map is as high as the tallest view needs, so the button below stays where it is
let wanted = url.get("type") || (url.has("set") ? "find" : store.get("type", "find")); // the type that was picked last. A layer without it uses its first one
function setLayer(m) {
  if (m === mode) return; const on = live(), row = Q?.row; if (Q) stop(); mode = m; store.set("mode", m); HIST.headed(m); pitchAt(m); least = null; L = C.layers.find(l => l.id === m); playWith(L.search || C.search); const was = VIEW; VIEW = D.layers[m].fit || D.fit; tall(); shown = pinned = null; type = wanted; showTypes(); use(m); choosable();
  $$("[data-layer]").forEach(b => { b.setAttribute("aria-pressed", b.dataset.layer === m); }); window.Unseen?.here(m); newDots(); dueSigns(); $("#ph").textContent = Cap(L.unit[1]); $("#cnote").textContent = `Gelernt ist, was du einmal richtig hattest, egal in welcher Art von Quiz.`; $("#namesrow").hidden = L.ask !== "image"; helpers(); { const a = idsOf(m).map(keyOf), n = a.filter(k => window.LEARN_PHOTOS?.[m]?.[k]?.some(p => !p.q)).length; $("#photorow").hidden = !n || !!L.clues; $("#photorow span").textContent = `Mit echten Fotos fragen${n < a.length ? ` (${n} von ${a.length} haben eines)` : ""}`; } $("#blindrow span").textContent = `${L.ask === "number" ? "Vorwahlgebiete" : AREA()[1]} zeigen`; $("#namesrow span").textContent = `Namen auf der Karte zeigen`;
  $("#barerow").title = `Nur die ${AREA()[1]} und ihre Beschriftung`; $("#tip").textContent = matchMedia("(hover:hover)").matches ? `Zeig auf ${_de.ein(AREA()[0], "a")}, um ${L.clues ? "die Hinweise" : "mehr"} zu sehen. Ein Klick hält es offen.` : `Tipp auf ${_de.ein(AREA()[0], "a")}, um ${L.clues ? "die Hinweise" : "mehr"} zu sehen.`;
  loadPictures(); fillRead(); $("#shade").hidden = L.shade !== "digit"; showSv(); fillSets(); show(null); progress(); if (was !== VIEW) fit(undefined, true); if (on) begin(undefined, row); picker?.refresh(); HIST.follow();
}
$$("[data-layer]").forEach(b => b.onclick = () => { if (!live()) clearFind(); setLayer(b.dataset.layer); dispatchEvent(new CustomEvent("level", {detail:b.dataset.layer})); }); // the user chose it: the lesson follows
/* all countries, or only those in GeoGuessr: the same choice in the panel and among the quizzes */
function setSv(v) { opt.sv = v; store.set("opt", opt); const set = setId; least = null; fillSets(set); progress(); HIST.follow(); showSv(); restyle(); if (!live() && !shown) { shown = undefined; show(null); } lens.key = ""; frame(); }
function showSv() { const e = $("#svsw"); if (e) for (const b of e.children) { b.disabled = !L.scope; b.setAttribute("aria-pressed", !!b.dataset.sv === (!!L.scope && opt.sv)); } }
if ($("#svsw")) $("#svsw").onclick = e => { const b = e.target.closest("[data-sv]"); if (b && !!b.dataset.sv !== opt.sv) setSv(!!b.dataset.sv); };
const noteNow = () => { let i = 0; return L.two && scoped(mode) ? L.note.replace(/: \d+/g, () => `: ${all().filter(f => String(itemOf(f)[L.by]) === L.two[i][0]).length + 0 * i++}`) : L.note; }; // the numbers of the legend follow the choice
function showTypes() { // the choice is only there if the layer has more than one type
  const t = typesOf(L); if (!t.includes(type)) type = t[0] || "find"; helpers();
}
function helpers() { $("#onerow").hidden = !Object.values(D.layers[mode].items).some(v => v.on && v.of); $("#terrrow").hidden = !L.terr; $("#cityrow").hidden = !withCities() || SMALL.length > 0; $("#staterow").hidden = !withStates(); document.body.classList.toggle("states", opt.states && withStates()); } // the options that show names
function setType(t) { if (t === type || !typesOf(L).includes(t)) return; const set = setId; if (Q) stop(); type = wanted = t; store.set("type", t); least = null; showTypes(); fillSets(set); progress(); HIST.follow(); }
function setBare(v, open) { // focus mode: the map alone. The side panel closes with it and can be opened again at the edge of the map
  bare = v; folded = v && !open && !Q; store.set("bare", v); $("#bare").setAttribute("aria-pressed", v); if (v) hideTip(); if (!live() && !(open && shown)) { clearFind(); hov = pinned = null; show(null); } foldSide(); if (C.altStyle && L) restyle(); frame();
}
function foldSide() {
  const f = isPure() && folded, u = $("#unfold"); u.hidden = !isPure(); u.setAttribute("aria-expanded", !f); u.setAttribute("aria-label", u.title = f ? "Seitenleiste zeigen" : "Seitenleiste ausblenden"); if ($("#panel").hidden === f) return;
  $("#panel").hidden = f; document.body.classList.toggle("folded", f); refit(); // hidden, so nothing in it can be reached with the keyboard
}
$("#unfold").onclick = () => { folded = !folded; if (folded && pinned) { clearFind(); pin(null); } foldSide(); };
$("#bare").onclick = () => setBare(!bare); $("#focus").onclick = () => setBare(false);
const edged = () => alt && !onRoad() && !isPure() && !L.whole; // whole: one zone over several states, its own outline counts. Focus mode is about the areas alone
function styles() { // which map, and which tiles belong to it
  const r = onRoad(); if (r && base && !base.firstChild) roadMap(base); document.body.classList.toggle("road", r); document.body.classList.toggle("blind", r && (live() || !!lesson || blind && !picking())); document.body.classList.toggle("alt", edged()); document.body.classList.toggle("whole", !!L.whole); $("#barerow").hidden = r; for (const id of ["bare", "blind", "oOne", "oTerr"]) $("#" + id).disabled = live(); /* not in the middle of a round */ if (!GEO) return;
  $("#vMap").hidden = roads; $("#vMap span").textContent = r ? AREAMAP : "Straßenkarte"; if ($("#alt")) $("#altrow").hidden = r || !!L.whole; $("#blindrow").hidden = !r; $("#blind").checked = !blind;
}
function setRoad(v) { street = v; store.set("road", v); HIST.follow(); hl.d = null; helpers(); setBare(bare, !folded); restyle(); if (!live() && !shown) { shown = undefined; show(null); } lens.key = ""; refit(); frame(); picker?.refresh(); }
if (GEO) {
  $("#vMap").onclick = () => lesson ? lesson.flip() : live() || setRoad(!street); $("#blind").onclick = () => { blind = !blind; restyle(); frame(); };
  const [x, y, x1, y1] = D.fit, vb = [x + (x1 - x) * .3, y + (y1 - y) * .3, (x1 - x) * .5, (y1 - y) * .5].join(" "), a = $(".t-code"), r = $(".t-road"), l = C.layers[0]; a.setAttribute("viewBox", vb); r.setAttribute("viewBox", vb); // small pictures of both maps
  if (B.own) { el("path", {d:B.own, style:"fill:var(--plain);stroke:var(--stroke)"}, a); for (const v of Object.values(D.layers[l.id].items)) el("circle", {cx:v.l[0][0], cy:v.l[0][1], r:(x1 - x) * .022, fill:"#5b8fd6"}, a); } else for (const v of Object.values(D.layers[l.id].items)) if (v.d && v.b[0] < x1 - (x1 - x) * .2 && v.b[2] > x + (x1 - x) * .3) el("path", {d:v.d, fill:`hsl(${l.groups[v.g].h} ${l.groups[v.g].s}% 70%)`}, a); roadMap(el("g", {class:"base"}, r), true);
}
function setAlt(v) { alt = v; store.set("borders", v); $("#alt").checked = v; if (L) { restyle(); frame(); } } // only the real borders are drawn, the areas are told apart by color
if (LAND) $("#land select").onchange = e => { const q = new URLSearchParams({set:e.target.value, mode, type}); if (picking()) q.set("quiz", ""); const to = `${LEARN_PAGE}?${q}`.replace(/=(?=&|$)/g, ""); if (Live.pick) Live.map(to); else location.assign(to); }; // another country is another map: the page opens again with it
if (C.altStyle) { $("#alt").onclick = () => setAlt(!alt); setAlt(alt); }
addEventListener("placenames", () => { told = null; main.sig = lens.key = lens.drawn = ""; frame(); }); // other names of places: written again
dark.addEventListener("change", () => { restyle(); hl.d = null; lens.key = ""; frame(); });
for (const [b, k] of [["oKeep", "keep"], ["oNames", "names"], ["oPhotos", "photos"], ["oCities", "cities"], ["oStates", "states"], ["oOne", "one"], ["oTerr", "terr"]]) { $("#" + b).checked = opt[k]; $("#" + b).onchange = e => { opt[k] = e.target.checked; store.set("opt", opt); helpers(); if (k === "one" || k === "terr") { least = null; fillSets(setId); progress(); picker?.refresh(); HIST.follow(); } restyle(); frame(); }; }
addEventListener("keydown", e => {
  if (e.ctrlKey || e.metaKey || e.altKey || e.target.id === "find" || e.target.id === "wr" && e.key !== "Escape" || e.target.tagName === "SELECT") return; const k = e.key.toLowerCase(); if (C.daily && !(live() && /^[hs0]$/.test(k))) return; if (lesson) return lesson.key(e, k); if (picking() && k !== "r" && k !== "0") { if (k === "enter" && e.target === document.body) $("#pgo").click(); return; }
  if (live() && Q.list) { if (/^[1-9]$/.test(k) || k === "0" && Q.list.zero || k === "backspace" || Q.list.letters && Q.list.fits(k) || Q.list.typed && (k === "0" || /^[a-z]$/.test(k) && Q.list.fits(k) || k === "enter" && (e.target === document.body || e.target.closest?.("#nums")))) { if (e.repeat) return; if (k === "enter") e.preventDefault(); /* a number clicked before still has the focus */ const hit = Q.list.key(k); if (hit) answer(hit); return; } }
  else if (live() && Q.type === "two" && /^arrow(left|right|down)$/.test(k)) { const o = Q.options[["arrowleft", "arrowright", "arrowdown"].indexOf(k)]; if (o) { e.preventDefault(); if (!e.repeat) answer(o); } return; }
  else if (live() && picked(Q.type) && Q.options[k - 1]) { if (!e.repeat) answer(Q.options[k - 1]); return; }
  if (k === "escape") { if (Q) stop(); else if (pinned) { clearFind(); back(); } else if (filt) noFilter(); else if (sel) select(null); else if (partOn()) wholeMap(); } else if (k === "h") hint(); else if (k === "p" && live() && !e.repeat) Round.pause(); else if (k === "s" && live() && !Q.reveal) answer(null); else if (k === "f" && !onRoad()) setBare(!bare); else if (k === "a" && C.altStyle && !onRoad()) setAlt(!alt); else if (k === "r" && GEO && (lesson || !live())) setRoad(!street); else if (k === "0") fit(); else if (!Q && C.layers.length > 1 && C.layers[k - 1]) setLayer(C.layers[k - 1].id);
});
setLayer([url.get("mode"), store.get("mode", ""), C.layers[0].id].find(m => C.layers.some(l => l.id === m))); if (!load("learn.tip", 0) && !bare) $("#tip").hidden = false; setBare(bare, !folded); refit();
addEventListener("resize", seat); let rs = 0; new ResizeObserver(() => { clearTimeout(rs); rs = setTimeout(refit, 80); }).observe(map);
Duel.kit = {at:() => [mode, type].join(), again(run) { if (setList().some(o => o[0] === run.set)) fillSets(run.set); if (run.foe) Duel.against(run.foe); begin(run.set === "retry" ? run.keys : undefined, run.row, run.from, run); }, seat, look() { restyle(); frame(); }, what:f => { const k = keyOf(f), v = itemOf(f); return !v ? "" : isShield() || L.ask === "number" ? codeOf(k) : v.a && L.ask === "image" ? v.a : v.n; }, spot:k => Object.hasOwn(I, k) ? isShield() || L.ask === "number" ? codeOf(k) : I[k].n : "", title:C.daily ? C.views[mode].title : HIST.nameOf(HIST.mapBy(C.id)), all:everything, keys:() => keysFor(setId), row:() => ordered && !!ORDER(), inOrder, tags:() => tagsOf({label:setId === "all" ? allText() : setList().find(o => o[0] === setId)?.[1], type, row:Duel.kit.row(), rush:Round.rush, some:Round.part(keysFor(setId).length)}), link:() => linkTo({set:setId, type, row:Duel.kit.row(), road:onRoad(), rush:Round.rush, some:Round.part(keysFor(setId).length), show:showOf()}), start() { begin(undefined, Duel.kit.row()); }, other() { picker.open(); }, got(f, who) { if (Q.f === f) { clearTimeout(wait); Q.flash = null; const n = I[keyOf(f)].n; return ask(`<b>${esc(n)}</b>: ${esc(who)}`); } score(); restyle(); frame(); }};
/* links from the overview: ?mode=<layer>&type=<find|name|towns>&set=<group|all|due>&start or ?find=<text>. A road filter stays in the address, so that it can be shared */
if (url.get("set")) fillSets(url.get("set")); if (location.hash && url.has("quiz") || HIST.exact) ordered = url.has("order"); const run = C.daily ? null : Round.saved(); if (C.daily) C.daily.open(); else if (run) Duel.kit.again(run); else if (Duel.invited(Duel.kit)) ; else if (url.has("quiz")) { ordered = url.has("order"); picker.open(); } else if (url.has("start")) begin(undefined, url.has("order")); else if (url.get("find")) { $("#find").value = url.get("find"); if (!C.filter || !runFilter(url.get("find"), true)) $("#find").dispatchEvent(new Event("input")); if (found.length) { if (!here(found[0])) pick(0); else listOpen(false); } }
if (setId !== "all" && groupList().includes(setId)) { parted = true; restyle(); lens.key = ""; if (partOn() && !pinned) fit(home(), true); }
HIST.follow(openLink);
