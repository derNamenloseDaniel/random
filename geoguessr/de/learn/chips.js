/* made by learn/tools/translate.js from learn/chips.js and learn/tools/de/, do not edit */
/* What a quiz is about, in pictures: one icon for each kind of information, the same on every page. Loaded after catalog.js, needs nothing else.
     Chips.html(q)   a row of chips: how you answer (first, big), what is asked, which part, then only what is special (in order, road map, time ...)
     Chips.line(q)   the same as small icons inside a line of text
     Chips.read(o)   makes q from what a link or an invitation says: {page, query, what: [texts], n, lang}, or only from an address "learnable-world.html?mode=..."
   q: {map: entry of catalog.js, mode, type, set, label: name of the part, n, row, road, scope: [texts], rush, team: true | false (undefined = not said)}
   Without q.map there are no icons of the subject, everything else works. A new icon belongs in here, never into the page that shows it */
"use strict";
window.Chips = (() => {
  const esc = t => String(t).replace(/[&<>"]/g, c => ({"&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;"})[c]), svg = d => `<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
  /* how you answer: name, what it means, icon */
  const TYPE = {
    find:["Finden", "Du siehst die Frage und klickst den Ort an.", svg('<path d="M12 21s-6.500-6-6.500-11a6.500 6.500 0 0 1 13 0c0 5-6.500 11-6.500 11z"/><circle cx="12" cy="10" r="2.200"/>')],
    name:["Benennen", "Ein Ort ist markiert und du wählst seinen Namen.", svg('<path d="M4 6h16M4 12h10M4 18h7"/><path d="m16 17 2 2 4-4"/>')],
    flag:["Flagge", "Du siehst eine Flagge und findest, wohin sie gehört.", svg('<path d="M5 21V4M5 5c5-3 9 3 14 0v9c-5 3-9-3-14 0"/>')],
    shape:["Umriss", "Du siehst einen Umriss und wählst den Namen.", svg('<path d="M4 5h9l2 2 5-1-1 6 1 4-6 3-3-2-7 1z"/>')],
    abbr:["Kürzel", "Du siehst das Kürzel und findest den Ort dazu.", svg('<path d="M3 7h8M7 7v11M14 7l7 11M21 7l-7 11"/>')],
    high:["Highlight", "Ein Gebiet leuchtet auf und du wählst seine Nummer.", svg('<path d="M4 6l7-3 9 4-2 11-8 3-6-5z" fill="currentColor" fill-opacity=".35"/><path d="M10 13h4M12 11v4"/>')],
    split:["Split", "Schwerer: Jedes einzelne Stück eines Gebiets kommt für sich dran.", svg('<path d="M4 5l7-2 2 7-7 4z" fill="currentColor" fill-opacity=".35"/><path d="M16 9l4 1-1 5-4-1zM9 17l5 0 1 4-5 0z"/>')],
    towns:["Orte", "Du siehst Orte und klickst die Straße an, die sie verbindet.", svg('<circle cx="5" cy="17" r="2"/><circle cx="12" cy="8" r="2"/><circle cx="19" cy="14" r="2"/><path d="m6.300 15.400 4.400-5.700M13.800 9.400l3.500 3"/>')],
    two:["Eins von zwei", "Zwei Antworten, eine davon stimmt.", svg('<rect x="3" y="6" width="8" height="12" rx="2" fill="currentColor" fill-opacity=".35"/><rect x="13" y="6" width="8" height="12" rx="2"/>')]};
  const ICON = {
    click:svg('<path d="m9 9 11 4-5 2-2 5z"/><path d="M5 5 3.500 3.500M9 4V2M4 9H2"/>'), write:svg('<rect x="2" y="6" width="20" height="12" rx="2"/><path d="M6 10h.01M10 10h.01M14 10h.01M18 10h.01M8 14h8"/>'),
    mix:svg('<path d="M3 7h3.500c4 0 6 10 10 10H21M3 17h3.500c1.600 0 2.900-1.600 4-3.600M13.500 9.600C14.500 8 15.500 7 16.500 7H21M18 4l3 3-3 3M18 14l3 3-3 3"/>'), row:svg('<circle cx="4" cy="12" r="1.800"/><circle cx="11" cy="12" r="1.800"/><path d="M14.500 12H21M18 9l3 3-3 3"/>'),
    areas:svg('<path d="M4 5h7v6H4zM11 5h9v9h-9zM4 11h7v8H4zM11 14h9v5h-9z"/>'), road:svg('<path d="M7 3 4 21M17 3l3 18M12 4v3M12 10.500v3M12 17v3"/>'), view:svg('<circle cx="12" cy="6" r="3"/><path d="M8.500 11h7l-1 6h-1l-.5 4h-2l-.5-4h-1zM5 17.500c-4 2.500 2 4 7 4s11-1.500 7-4"/>'),
    num:svg('<path d="M9.500 4 7.500 20M16.500 4l-2 16M4.500 9h16M3.500 15h16"/>'), time:svg('<circle cx="12" cy="13.500" r="7.500"/><path d="M12 9.500v4l2.500 2M9.500 2.500h5M12 2.500V6"/>'), versus:svg('<path d="M4 4l11.500 11.500M12 18.500l6.500-6.500M16 16l4 4M20 4L8.500 15.500M12 18.500L5.500 12M8 16l-4 4"/>'), team:svg('<circle cx="8.500" cy="8" r="3"/><circle cx="16.500" cy="9" r="2.500"/><path d="M3 19c0-3.500 2.300-5.500 5.500-5.500S14 15.500 14 19M16 14c3 0 5 1.700 5 5"/>'),
    /* which part */
    all:svg('<rect x="4" y="4" width="6.500" height="6.500" rx="1.500"/><rect x="13.500" y="4" width="6.500" height="6.500" rx="1.500"/><rect x="4" y="13.500" width="6.500" height="6.500" rx="1.500"/><rect x="13.500" y="13.500" width="6.500" height="6.500" rx="1.500"/>'), part:svg('<rect x="4" y="4" width="6.500" height="6.500" rx="1.500" fill="currentColor"/><rect x="13.500" y="4" width="6.500" height="6.500" rx="1.500" opacity=".5"/><rect x="4" y="13.500" width="6.500" height="6.500" rx="1.500" opacity=".5"/><rect x="13.500" y="13.500" width="6.500" height="6.500" rx="1.500" opacity=".5"/>'),
    due:svg('<circle cx="12" cy="12" r="8"/><path d="M12 7.500V12l3 2"/>'), short:svg('<path d="M13 3 5 14h6l-1 7 8-11h-6z"/>'), top:svg('<path d="M4 20V10h5v10M9 20V5h6v15M15 20v-7h5v7M3 20h18"/>'), retry:svg('<path d="M4.500 14a8 8 0 1 0 1.700-7.200M5 3v4.500h4.500"/>'),
    /* what is asked */
    country:svg('<circle cx="12" cy="12" r="8.500"/><path d="M3.500 12h17M12 3.500c5 5 5 12 0 17M12 3.500c-5 5-5 12 0 17"/>'), capital:svg('<path d="m12 3.500 2.600 5.500 6 .8-4.400 4.200 1.100 6L12 17.100 6.700 20l1.100-6-4.400-4.200 6-.8z"/>'), region:svg('<path d="M4 6l6-2 5 2 5-1v12l-5 3-6-2-5 1zM10 4v6l-6 3M10 10l5 2v8M15 12l5-2"/>'),
    island:svg('<path d="M4 17c2-4 14-4 16 0M12 14c0-4 .5-6 1.500-8M13.500 6c-2-2-5-1.500-6 .5 2-.5 4-.5 6-.5zM13.500 6c2-2 5-1 5.500 1.500-1.800-1-3.500-1.500-5.500-1.500zM3 20.500c2 1 4 1 6 0s4-1 6 0 4 1 6 0"/>'), phone:svg('<path d="M6 3h3l2 5-2.500 1.500a11 11 0 0 0 6 6L16 13l5 2v3.500c0 1.500-1 2.500-2.500 2.500C10.500 21 3 13.500 3 5.500 3 4 4.500 3 6 3z"/>'),
    shield:svg('<path d="M5 4c2.500 1.300 4.500 1.300 7 0 2.500 1.300 4.500 1.300 7 0 2 6 1.500 13-7 17C3.500 17 3 10 5 4z"/><path d="M9.500 11h5"/>'), pole:svg('<path d="M12 3v18M5 7h14M7 11.500h10M6 7V4.500M18 7V4.500M8.500 21h7"/>'), plate:svg('<rect x="2.500" y="7" width="19" height="10" rx="2"/><path d="M7 10.500v3M10.500 10.500v3M14 12h3.500"/>'),
    lines:svg('<path d="M5 3v18M19 3v18M12 3v4M12 10v4M12 17v4"/>'), post:svg('<path d="M9 21V6l3-3 3 3v15zM9 9.500l6-2M9 13l6-2M6 21h12"/>'), pairs:svg('<circle cx="9" cy="12" r="6"/><circle cx="15" cy="12" r="6"/>'), letters:svg('<path d="M3.500 19 9 5l5.500 14M5.500 14.500h7M17 9.500c3-1.500 4.500 0 4.500 2.500v5.500M21.500 13.500c-3 0-5 .8-5 2.500s3.500 2 5-.5"/>'), clue:svg('<circle cx="10.500" cy="10.500" r="6.500"/><path d="m15.500 15.500 5 5"/>'), wheel:svg('<circle cx="12" cy="12" r="8.500"/><circle cx="12" cy="12" r="2"/><path d="M3.700 11h6.500M13.800 11h6.500M12 14v6.500"/>')};
  const BY_MODE = {country:"country", capital:"capital", side:"wheel", view:"view", island:"island", kanji:"letters", plate:"plate", both:"plate"}, BY_MAP = {"world-lines":"lines", "world-bollards":"post", "world-pairs":"pairs", "world-plates":"plate", "japan-poles":"pole"}, BY_CAT = {"phone-codes":"phone", "road-signs":"shield", highways:"shield", poles:"pole", writing:"letters", clues:"clue", regions:"region", "on-the-road":"lines"};
  const subject = (m, mode) => ICON[!m ? "" : BY_MAP[m.key] || m.cat === "regions" && BY_MODE[mode] || BY_CAT[m.cat]] || "", part = set => ICON[set in {all:1, due:1, short:1, top:1, retry:1} ? set : "part"];
  const stem = t => String(t).toLowerCase().normalize("NFD").replace(/[^a-z0-9 ]/g, "").split(" ").map(w => w.slice(0, 5)), said = (t, by) => { const has = stem(by); return stem(t).every(w => has.includes(w)); }; // "Countries" beside "All 197 countries"
  /* the parts of q: {k: kind, i: icon, t: word, say: what it means, low: the word may go when there is no room} */
  function list(q) {
    const kind = (q.type || "find").replace(/w$/, ""), T = TYPE[kind] || TYPE.find, w = /.w$/.test(q.type || "") && q.type !== "w", mode = q.map?.modes.length > 1 && q.map.modes.find(o => String(o.id) === String(q.mode))?.label, l = q.label || "", icon = subject(q.map, q.mode), out = [];
    out.push({k:"how", i:T[2] + (w ? ICON.write : ""), t:T[0], say:w ? `${T[1]} Die Antwort schreibst du.` : T[1]});
    const once = mode && l && said(mode, l); if (mode && !once) out.push({k:"what", i:icon, t:mode}); if (l) out.push({k:"part", i:(!mode || once) && q.set === "all" && icon || part(q.set || "all"), t:l});
    for (const t of q.scope || []) out.push({k:"scope", i:ICON[/street view/i.test(t) ? "view" : "island"], t, low:true});
    if (q.some) out.push({k:"num", i:ICON.num, t:Round.many(q.some)}); if (q.row) out.push({k:"row", i:ICON.row, t:"Der Reihe nach", low:true}); if (q.road) out.push({k:"road", i:ICON.road, t:"Straßenkarte", low:true}); if (q.rush) out.push({k:"time", i:ICON.time, t:`${String(q.rush).replace(".", document.documentElement.lang === "de" ? "," : ".")} s`, say:"Zeit für jede Frage"});
    if (q.team !== undefined) out.push({k:"team", i:ICON[q.team ? "team" : "versus"], t:q.team ? "Gemeinsam" : "Gegeneinander", low:true}); return out;
  }
  const chip = c => `<span class="qc ${c.k}${c.low ? " low" : ""}" title="${esc(c.say || c.t)}">${c.i}<em>${esc(c.t)}</em></span>`;
  const html = (q, title) => `<div class="which chips">${title ? `<b>${esc(title)}</b>` : ""}<div>${list(q).map(chip).join("")}</div></div>`;
  const line = (q, o = {}) => `<span class="qline">${list(q).filter(c => !(o.skip || []).includes(c.k)).map(c => c.k === "what" || c.k === "part" || c.k === "num" || c.k === "time" ? `<span title="${esc(c.say || c.t)}">${c.k === "time" ? c.i : ""}${esc(c.t)}</span>` : `<span class="qi" role="img" aria-label="${esc(c.t)}" title="${esc(c.t)}${c.say && c.k === "how" ? ": " + esc(c.say) : ""}">${c.i}</span>`).join("")}</span>`;
  function read(o) {
    if (typeof o === "string") { const [page, query] = o.split(/(?=\?)/); o = {page, query}; } const u = new URLSearchParams(o.query || ""), map = window.LEARN_CATALOG?.maps.find(m => m.page === o.page), mode = u.get("mode") || String(map?.modes[0].id ?? ""), set = u.get("set") || "all", mine = !o.lang || o.lang === document.documentElement.lang, own = window.LEARN_PARTS?.[map?.key]?.parts[mode]?.find(p => p[0] === set)?.[1];
    const what = o.what || [], label = own || (mine && what.length ? what[map?.modes.length > 1 ? 1 : 0] : u.get("n") ? "" : set === "all" && o.n ? `Alle ${o.n}` : o.n ? String(o.n) : "");
    return {map, mode, set, label, n:o.n, type:u.get("type") || "find", row:u.has("order"), road:u.get("view") === "road", rush:+u.get("rush") || 0, some:+u.get("n") || 0, scope:mine ? what.filter(t => /street view|with territories|mit gebieten/i.test(t)) : [], team:o.team};
  }
  return {TYPE, ICON, list, html, line, read, subject, part, chip};
})();
