/* made by learn/tools/translate.js from learn/related.js and learn/tools/de/, do not edit */
/* "Related maps" in the side panel of every map: other maps of the same country first, then the same topic in other countries. Needs catalog.js. */
"use strict";
/* Links to other sites, in "About this map". links = [[address, text, what it offers], ...] */
window.linksHTML = links => (links || []).map(([u, t, d]) => { const out = /^http/.test(u); return `<p class="small soft"><a class="guide" href="${u}"${out ? ' target="_blank" rel="noopener"' : ""}>${t}${out ? ' <span aria-hidden="true">↗</span>' : ""}</a> ${d}</p>`; }).join("");
/* Everything on this map is learned, in every view: a button under "Play a quiz" leads on. The first row with something open wins, in it what is most useful for GeoGuessr (use.js), then the nearest country, then the easiest. Nothing open: what has faded, in the same order. Else no button */
{
  const AT = {HU:[47.2, 19.4], BG:[42.7, 25.3], RO:[45.9, 25], TW:[23.7, 121], AR:[-34, -64], AU:[-25, 134], AT:[47, 14], BE:[50.6, 4.6], BR:[-10, -52], CA:[56, -100], CH:[47, 8], CZ:[49.8, 15.5], DE:[51, 10], DK:[56, 10], CL:[-33.5, -70.7], ES:[40, -4], FI:[64, 26], FR:[47, 2], GB:[54, -2], GR:[39, 22], HR:[45.2, 15.5], ID:[-3, 117], IE:[53, -8], IN:[22, 79], IS:[65, -19], IT:[43, 12], JP:[36, 138], MX:[23, -102], KR:[36, 128], MY:[4, 109], NL:[52.2, 5.5], NO:[62, 9], NZ:[-41, 173], PE:[-10, -75], PH:[12, 122], PL:[52, 19], PT:[39.5, -8], RU:[58, 60], SE:[62, 15], SK:[48.7, 19.5], TH:[15, 101], TR:[39, 35], US:[40, -98], VN:[16, 107], ZA:[-29, 25]}; // where a country is, roughly
  const far = (a, b) => { const p = AT[a], q = AT[b]; if (!p || !q) return a === b ? 0 : 999; const r = Math.PI / 180; return Math.acos(Math.min(1, Math.sin(p[0] * r) * Math.sin(q[0] * r) + Math.cos(p[0] * r) * Math.cos(q[0] * r) * Math.cos((p[1] - q[1]) * r))); };
  const openIn = m => { const ov = Object.entries(overallOf(m.store)).filter(e => e[1] >= 3).map(e => e[0]); return m.modes.find(o => ov.filter(k => m.quiz ? k.startsWith(o.id + "/") : k.length === +o.id).length < o.n); };
  window.nextView = (key, mode) => { // the next view of the same map that is not learned yet: they go from easy to hard, so first the harder ones. {o: view, name} or null
    const me = window.LEARN_CATALOG?.maps.find(m => m.key === key), at = me ? me.modes.findIndex(o => String(o.id) === String(mode)) : -1, o = at < 0 ? null : [...me.modes.slice(at + 1), ...me.modes.slice(0, at)].find(o => openIn({...me, modes:[o]})); return o ? {o, name:`${me.country}: ${o.label}`} : null;
  };
  window.nextMap = (key, mode, full) => { // full: this view is learned, as the page counts it (its options can leave some out)
    const C = window.LEARN_CATALOG, me = C?.maps.find(m => m.key === key), low = t => document.documentElement.lang === "en" && /^[A-Z][a-z]/.test(t) ? t[0].toLowerCase() + t.slice(1) : t; if (!me || !full) return null; const mine = openIn({...me, modes:me.modes.filter(o => String(o.id) !== String(mode))}); if (mine) return null;
    const ROWS = [[m => m.country === me.country, () => `Mehr zu: ${me.country === "Welt" ? "die Welt" : me.country}`, m => m.topic], [m => m.cat === me.cat, () => `Mehr: ${C.categories.find(c => c.id === me.cat).title}`, m => m.cat === "regions" ? `${m.country}: ${low(m.topic)}` : m.country], [m => me.place && m.place === me.place, () => `Weiter in ${me.place}`, m => `${m.country}: ${low(m.topic)}`]];
    const others = C.maps.filter(m => m !== me), first = (l, o) => l.map(m => [m, o(m)]).filter(x => x[1]).sort((a, b) => (HIST.use(b[0], b[1].id ?? b[1].e.mode)?.u || 0) - (HIST.use(a[0], a[1].id ?? a[1].e.mode)?.u || 0) || far(me.iso, a[0].iso) - far(me.iso, b[0].iso) || (a[1].lv || 0) - (b[1].lv || 0))[0];
    for (const [fits, why, name] of ROWS) { const x = first(others.filter(fits), openIn); if (x) return {href:`${x[0].page}?mode=${x[1].id}`, why:why(), name:name(x[0]), say:x[1].say}; }
    for (const [fits] of ROWS) { const x = first(others.filter(fits), m => { const e = m.modes.flatMap(o => HIST.again(m.store, o.id))[0]; return e && {e, lv:m.modes.find(o => String(o.id) === String(e.mode)).lv, say:m.modes.find(o => String(o.id) === String(e.mode)).say}; }); if (x) return {href:x[0].page + HIST.link(x[1].e), why:"Kannst du es noch fehlerfrei?", name:`${x[0].country}: ${low(x[0].topic)}`, say:x[1].say}; }
    return null;
  };
  window.seatNext = (key, mode, full) => {
    const x = nextMap(key, mode, full), old = document.querySelector("#nextq"); if (!x) return old?.remove(); const esc = t => String(t).replace(/[&<>"]/g, c => `&#${c.charCodeAt(0)};`), a = old || document.createElement("a"); a.id = "nextq"; a.href = x.href; a.title = x.say || ""; a.innerHTML = `<span><small>${esc(x.why)}</small><b>${esc(x.name)}</b></span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>`; if (!old) document.querySelector("#do").append(a) /* below, so the button to GeoGuessr stays where it is */;
  };
}
window.relatedHTML = key => {
  const C = window.LEARN_CATALOG, me = C?.maps.find(m => m.key === key); if (!me) return "";
  const learned = m => { try { return Object.values(overallOf(m.store)).filter(v => v >= 3).length; } catch { return 0; } };
  const row = (m, t) => { const n = learned(m); return `<a href="${m.page}"><span>${t}${window.HIST?.heart(m.store) || ""}${Unseen.flag(Unseen.of(m))}</span><span class="small soft">${n ? n + " gelernt " : ""}→</span></a>`; };
  const own = HIST.byUse(C.maps.filter(m => m !== me && m.country === me.country)).map(m => row(m, m.topic)), refs = C.references.filter(r => r.country === me.country).map(r => `<a href="${r.page}"><span>${r.title}</span><span class="small soft">→</span></a>`);
  const cat = C.categories.find(c => c.id === me.cat), same = C.maps.filter(m => m !== me && m.cat === me.cat && m.country !== me.country).map(m => row(m, m.cat === "regions" ? `${m.country}: ${m.topic}` : m.country));
  const many = C.maps.find(m => m.lands), big = me.iso && many?.lands.includes(me.iso) ? [`<a href="${many.page}?set=${me.iso}"><span>${many.topic}${Unseen.flag(Unseen.of(many))}</span><span class="small soft">→</span></a>`] : []; // the map with many countries, opened at this one
  const there = me.lands ? C.maps.filter(m => m.iso === window.LEARN_DATA?.land) : []; // and back: the maps of the chosen country
  const part = (t, a) => a.length ? `<h4>${t}</h4>${a.join("")}` : "";
  return own.length + refs.length + same.length + big.length ? `<details name="more" id="related"><summary>${there.length ? `Mehr zu: ${there[0].country}` : own.length + refs.length + big.length ? `Mehr zu: ${me.country === "Welt" ? "die Welt" : me.country}` : "Verwandte Karten"}${Unseen.flag(Unseen.any(m => m !== me && (m.country === me.country || m.cat === me.cat || big.length && m === many || there.includes(m))))}</summary><div class="rel">${part(there[0]?.country, there.map(m => row(m, m.topic)))}${part(me.country, [...own, ...big, ...refs])}${part(cat.title + " anderswo", same)}</div></details>` : "";
};
