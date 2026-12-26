/* made by learn/tools/translate.js from learn/related.js and learn/tools/de/, do not edit */
/* "Related maps" in the side panel of every map: other maps of the same country first, then the same topic in other countries. Needs catalog.js. */
"use strict";
/* Links to other sites: small buttons under "Play on GeoGuessr", never among the sections that open. links = [[address, text, what it offers], ...] */
window.linksHTML = links => (links || []).map(([u, t, d]) => { const out = /^http/.test(u); return `<a class="guide" href="${u}" title="${d}"${out ? ' target="_blank" rel="noopener"' : ""}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 6C9.500 4.300 6.300 4 3 4.500v14c3.300-.500 6.500-.200 9 1.500 2.500-1.700 5.700-2 9-1.500v-14C17.700 4 14.500 4.300 12 6zm0 0v14" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/></svg><span>${t}</span>${out ? '<span class="out" aria-hidden="true">↗</span>' : ""}</a>`; }).join("");
window.relatedHTML = key => {
  const C = window.LEARN_CATALOG, me = C?.maps.find(m => m.key === key); if (!me) return "";
  const learned = m => { try { return Object.entries(JSON.parse(localStorage.getItem(m.store + ".levels")) || {}).filter(([k, v]) => v >= 3 && !k.includes(":")).length; } catch { return 0; } };
  const row = (m, t) => { const n = learned(m); return `<a href="${m.page}"><span>${t}${window.HIST?.heart(m.store) || ""}</span><span class="small soft">${n ? n + " gelernt " : ""}→</span></a>`; };
  const own = C.maps.filter(m => m !== me && m.country === me.country).map(m => row(m, m.topic)), refs = C.references.filter(r => r.country === me.country).map(r => `<a href="${r.page}"><span>${r.title}</span><span class="small soft">→</span></a>`);
  const cat = C.categories.find(c => c.id === me.cat), same = C.maps.filter(m => m !== me && m.cat === me.cat && m.country !== me.country).map(m => row(m, m.cat === "regions" ? `${m.country}: ${m.topic}` : m.country));
  const many = C.maps.find(m => m.lands), big = me.iso && many?.lands.includes(me.iso) ? [`<a href="${many.page}?set=${me.iso}"><span>${many.topic}</span><span class="small soft">→</span></a>`] : []; // the map with many countries, opened at this one
  const there = me.lands ? C.maps.filter(m => m.iso === window.LEARN_DATA?.land) : []; // and back: the maps of the chosen country
  const part = (t, a) => a.length ? `<h4>${t}</h4>${a.join("")}` : "";
  return own.length + refs.length + same.length + big.length ? `<details name="more" id="related"><summary>${there.length ? `Mehr zu: ${there[0].country}` : own.length + refs.length + big.length ? `Mehr zu: ${me.country === "Welt" ? "die Welt" : me.country}` : "Verwandte Karten"}</summary><div class="rel">${part(there[0]?.country, there.map(m => row(m, m.topic)))}${part(me.country, [...own, ...big, ...refs])}${part(cat.title + " anderswo", same)}</div></details>` : "";
};
