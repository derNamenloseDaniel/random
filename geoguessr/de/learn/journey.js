/* made by learn/tools/translate.js from learn/journey.js and learn/tools/de/, do not edit */
/* "My journey" in the profile: the world map with everything one knows, the next milestone and the ones already reached (HIST.marks in history.js). Uses the functions of overview.js and the outlines of atlas-data.js. */
"use strict";
window.Journey = (() => {
  const A = window.LEARN_ATLAS, num = HIST.num, FEW = 4;
  /* how much light a country gets, 0 to 1: known in the world quiz, or something learned on its own maps */
  function light() {
    const world = load("world.levels", {}), o = {};
    for (const k in A.items) {
      const p = CAT.maps.filter(m => m.iso === k).flatMap(m => m.modes.map(q => progress(m, q.id))), n = p.reduce((s, x) => s + x.n, 0), own = n ? p.reduce((s, x) => s + x.done + x.part / 3, 0) / n : 0, known = ["country", "flag", "capital"].filter(q => world[q + "/" + k] > 0).length;
      const v = Math.max(own ? .35 + .65 * own : 0, known * .15); if (v) o[k] = v;
    }
    return o;
  }
  const lit = l => Object.keys(l).length, places = n => n === 1 ? "Land leuchtet" : "Länder leuchten";
  const [x0, y0, x1, y1] = A.fit, map = l => `<svg class="jmap" viewBox="${x0} ${y0} ${x1 - x0} ${y1 - y0}" aria-hidden="true">${[false, true].map(on => Object.keys(A.items).filter(k => !!l[k] === on).map(k => `<path d="${A.items[k][0]}"${on ? ` class="on" style="--v:${Math.round(l[k] * 100)}%"` : ""}/>`).join("")).join("")}</svg>`;

  function next() { // the milestone that is closest
    const t = HIST.tally(); return Object.entries(HIST.MARKS).filter(([k]) => k !== "memory").map(([k, [steps, say]]) => { const n = steps.find(n => n > t[k]), was = steps.filter(n => n <= t[k]).at(-1) || 0; return n && {k, n, v:t[k], part:(t[k] - was) / (n - was), say:say(n)}; }).filter(Boolean).sort((a, b) => b.part - a.part)[0];
  }
  function list() { // the latest first. Of those without a date only the highest of each kind
    const all = Object.entries(HIST.load("learn.marks", {})).filter(([id]) => HIST.markText(id)), top = {}; for (const [id, at] of all) { const [k, n] = id.split(":"); if (!at && k !== "quiz") top[k] = Math.max(top[k] || 0, +n); }
    const size = id => id.startsWith("quiz") ? 1e9 : +id.split(":")[1]; return all.filter(([id, at]) => at || id.startsWith("quiz") || +id.split(":")[1] === top[id.split(":")[0]]).sort((a, b) => b[1] - a[1] || size(b[0]) - size(a[0]));
  }
  const date = at => at ? new Date(at).toLocaleDateString(document.documentElement.lang || "en", {day:"numeric", month:"short", year:"numeric"}) : "früher";
  function entry([id, at]) { const m = id.startsWith("quiz") && mapBy(id.split(":")[1]), w = m && HIST.worth(m.store, id.split(":")[2]); return `<li${m ? ` class="quiz l${w?.lv || 1}"` : ""}><i>${m ? HIST.rank(w?.lv || 1) : HIST.MEDAL}</i><b>${esc(HIST.markText(id))}</b><small>${date(at)}</small></li>`; }

  function html(open) {
    const l = light(), n = lit(l), q = next(), all = list(), show = open ? all : all.slice(0, FEW);
    return `<section class="way"><h2>Meine Reise<button class="ic" id="jshare" aria-label="Meine Reise teilen" title="Meine Reise teilen">${HIST.ICON}</button></h2><div class="jrow"><figure title="Je mehr du über ein Land weißt, desto heller leuchtet es">${map(l)}<figcaption><b>${num(n)}</b> ${places(n)}</figcaption></figure>
      <div class="jside">${q ? `<div class="jnext"><small>Nächster Meilenstein</small><b>${q.say}</b><span class="bar"><i style="width:${Math.max(2, q.v / q.n * 100)}%"></i></span><small>${num(q.v)} von ${num(q.n)}</small></div>` : ""}${all.length ? `<ol class="jlist">${show.map(entry).join("")}</ol>${all.length > FEW ? `<button class="link" id="jall" aria-expanded="${!!open}">${open ? "Weniger zeigen" : `Alle ${all.length} zeigen`}</button>` : ""}` : ""}</div></div></section>`;
  }
  async function share() {
    const l = light(), t = HIST.tally(), n = lit(l), stats = [[n, places(n)], [t.areas, "Gebiete gelernt"], [t.perfect, t.perfect === 1 ? "perfekte Runde" : "perfekte Runden"], [t.stars, "Sterne"], [t.points, "Punkte"]].filter(s => s[0]).map(([v, w]) => [num(v), w]), tone = v => `hsl(146 ${Math.round(34 + 30 * v)}% ${Math.round(30 + 28 * v)}%)`;
    HIST.share(HIST.journeyCard({face:await Profile.image(), stats, map:{fit:A.fit, shapes:Object.keys(A.items).map(k => [A.items[k][0], l[k] ? tone(l[k]) : ""])}}), `Meine GeoGuessr-Reise: ${stats.map(([v, w]) => `${v} ${w}`).join(", ")}.`, "learnable-overview.html");
  }
  return {html, share, light, map};
})();
