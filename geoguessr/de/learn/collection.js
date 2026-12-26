/* made by learn/tools/translate.js from learn/collection.js and learn/tools/de/, do not edit */
/* "Collection": everything that can be earned, and the choice of what others see. A window for every page, opened from the profile or from a new badge after a round. What there is comes from cosmetics.js */
"use strict";
window.Collection = (() => {
  const {DEFS, GROUPS, GIFTS, LANDS} = Cosmetics, num = HIST.num, esc = s => String(s).replace(/[&<>"]/g, c => `&#${c.charCodeAt(0)};`), svg = (d, c = "i") => `<svg class="${c}" viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`, GO = "M9 5l7 7-7 7", OK = "M5 12.500l4.500 4.500L19 7.500";
  let e = null, tab = "badges", tally = {}, marks = {}; const picture = () => HIST.load("learn.avatar", "none"), name = () => window.User?.shown() || "Du";

  const bar = (v, n) => `<span class="cbar" role="img" aria-label="${num(v)} von ${num(n)}"><i style="transform:scaleX(${Math.max(.02, Math.min(1, v / n)).toFixed(3)})"></i></span>`, count = (v, n) => `<em>${num(Math.min(v, n))} / ${num(n)}</em>`;
  /* one badge: a tap shows it to others or takes it back. The arrow leads to the next quiz for it */
  function tile(id, name, g, say, v, n, url, best) {
    const on = Cosmetics.own().badges.includes(id), body = `${Cosmetics.badge(id, g)}<b>${esc(name)}</b><small>${say}</small>`;
    return `<li class="${g ? "got" : "open"}${on ? " on" : ""}">${g ? `<button type="button" data-wear="${id}" aria-pressed="${on}" title="${on ? "Andere sehen dieses Abzeichen" : "Dieses Abzeichen anderen zeigen"}">${body}${svg(OK, "i cok")}</button>` : `<div>${body}</div>`}${best ? "" : `<div class="cway">${bar(v, n)}${count(v, n)}${url ? `<a class="cgo" href="${url}" aria-label="Für ${esc(name)} spielen" title="Dafür spielen">${svg(GO)}</a>` : ""}</div>`}</li>`;
  }
  function badges() {
    const x = DEFS.map(Cosmetics.value(tally)), group = k => x.filter(x => x.d.group === k), land = l => { const left = l.l.filter(q => !(`quiz:${q.m.store}:${q.o.id}` in marks)), got = "land:" + l.iso in marks; return tile("l-" + l.iso, l.n, got ? 3 : 0, "Alle Quiz perfekt", l.l.length - left.length, l.l.length, left[0] ? Cosmetics.urlOf(left[0]) : "", got); };
    const one = x => { const {d, g} = x, i = Math.min(g, d.steps.length - 1), n = d.steps[i], hide = d.secret && !g; return tile(d.id, hide ? "Geheim" : d.name, g, hide ? "Finde es heraus" : d.say(n), x.v, n, !hide && d.to ? Cosmetics.urlOf(d.to()) : "", hide || g === d.steps.length); };
    return `<p class="soft small">Tippe bis zu 3 Abzeichen an, um sie anderen zu zeigen. Ein Quiz zählt, wenn es im Ganzen perfekt ist.</p>${Object.entries(GROUPS).map(([k, t]) => `<h3>${t} <em>${group(k).filter(x => x.g).length} / ${group(k).length}</em></h3><ul class="cgrid">${group(k).map(one).join("")}</ul>${k === "places" ? `<h3>Länder <em>${LANDS.filter(l => "land:" + l.iso in marks).length} / ${LANDS.length}</em></h3><ul class="cgrid">${[...LANDS].sort((a, b) => ("land:" + b.iso in marks) - ("land:" + a.iso in marks)).map(land).join("")}</ul>` : ""}`).join("")}`;
  }
  /* frames, titles, name colors, emotes: the own ones first, then what is closest */
  function way(g) { if (g.honor) return {v:1, n:1, say:"Hast nur du"}; if (g.land) { const n = g.land.l.length, v = g.land.l.filter(q => `quiz:${q.m.store}:${q.o.id}` in marks).length; return {v, n, say:`Alle Quiz perfekt: ${g.land.n}`}; } const {d} = g, n = d.steps[g.g - 1]; return {v:tally[d.id] || 0, n, say:d.secret ? "Geheim" : `${esc(d.name)}: ${d.say(n)}`}; }
  const sorted = t => Object.entries(GIFTS).filter(([id, g]) => g.t === t && (!g.honor || Cosmetics.owns(id))).map(([id, g]) => ({...g, key:id, has:Cosmetics.owns(id, marks), ...way(g)})).sort((a, b) => b.has - a.has || (a.has ? 0 : Math.min(1, b.v / b.n) - Math.min(1, a.v / a.n)));
  function choice(t, draw, none) {
    const now = Cosmetics.own()[t], one = g => { const on = now === g.id; return `<li class="${g.has ? "got" : "open"} r${g.rare}${on ? " on" : ""}">${g.has ? `<button type="button" data-pick="${t}" data-id="${g.id}" aria-pressed="${on}">${draw(g)}${svg(OK, "i cok")}</button>` : `<div>${draw(g)}<small>${g.say}</small></div>${g.d?.secret ? "" : `<div class="cway">${bar(g.v, g.n)}${count(g.v, g.n)}</div>`}`}</li>`; };
    return `<ul class="${{frame:"cframes", title:"ctitles", color:"ccolor"}[t]}">${none ? `<li class="got${now ? "" : " on"}"><button type="button" data-pick="${t}" data-id="" aria-pressed="${!now}">${none}${svg(OK, "i cok")}</button></li>` : ""}${sorted(t).map(one).join("")}</ul>`;
  }
  const TABS = {badges:["Abzeichen", badges], frames:["Rahmen", () => choice("frame", g => `${Cosmetics.framed(AVATARS.svg(picture()), g.id)}<b>${esc(g.name)}</b>`, `${AVATARS.svg(picture())}<b>Kein Rahmen</b>`)], titles:["Titel", () => choice("title", g => `<span class="ctitle r${g.rare}">${g.d?.secret && !g.has ? "Geheim" : esc(g.name)}</span>`, "<b>Kein Titel</b>")],
    more:["Mehr", () => `<h3>Namensfarbe</h3>${choice("color", g => `<b class="c-${g.id}">${esc(g.name)}</b>`, "<b>Normal</b>")}<h3>Emotes für Live-Duelle</h3><ul class="cemote">${sorted("emote").map(g => `<li class="${g.has ? "got" : "open"}"><div>${Cosmetics.emote(g.id)}<b>${esc(g.name)}</b>${g.has ? "" : `<small>${g.say}</small>`}</div>${g.has ? "" : `<div class="cway">${bar(g.v, g.n)}${count(g.v, g.n)}</div>`}</li>`).join("")}</ul>`]};
  const show = () => { const k = Cosmetics.mine(); return `<span class="cface">${Cosmetics.framed(AVATARS.svg(picture()), k?.f)}</span><span class="cwho"><b class="${Cosmetics.tint(k)}">${esc(name())}</b>${Cosmetics.titleOf(k)}${Cosmetics.pins(k)}</span>`; }; // as the others see me

  function fill(keep) {
    tally = HIST.tally(); marks = HIST.load("learn.marks", {}); const b = e.querySelector(".cbody"), top = b?.scrollTop, at = document.activeElement?.dataset, sel = at?.wear ? `[data-wear="${at.wear}"]` : at?.pick ? `[data-pick="${at.pick}"][data-id="${at.id}"]` : at?.tab ? `[data-tab="${at.tab}"]` : "", got = {badges:DEFS.filter(d => Cosmetics.gradeOf(d, marks)).length + LANDS.filter(l => "land:" + l.iso in marks).length};
    e.innerHTML = `<header><h2>Sammlung</h2><button type="button" class="x" data-x="1" aria-label="Schließen">×</button></header><div class="cshow">${show()}</div><div class="ctabs">${Object.entries(TABS).map(([k, [t]]) => `<button type="button" data-tab="${k}" aria-pressed="${k === tab}">${t}${got[k] ? ` <em>${got[k]}</em>` : ""}</button>`).join("")}</div><div class="cbody" tabindex="-1">${TABS[tab][1]()}</div>`;
    if (keep) e.querySelector(".cbody").scrollTop = top; else window.NAV?.move([...e.querySelectorAll(".cbody ul")].slice(0, 3), "m-list"); if (sel) e.querySelector(sel)?.focus({preventScroll:true});
  }
  function press(v) {
    if (clickedBeside(e, v)) return e.close(); const b = v.target.closest("button"), d = b?.dataset; if (!b) return; if (d.x) return e.close(); if (d.tab) { tab = d.tab; return fill(); }
    if (d.pick) { Cosmetics.pick(d.pick, d.id); return fill(true); }
    if (d.wear) { const l = Cosmetics.own().badges, on = l.includes(d.wear); Cosmetics.pick("badges", (on ? l.filter(x => x !== d.wear) : [...l.slice(-2), d.wear]).join(",")); fill(true); } // the fourth one takes the place of the first
  }
  function box(id, label) { const back = document.activeElement, x = document.createElement("dialog"); x.id = id; x.className = "cwin"; x.setAttribute("aria-label", label); x.onclose = () => { x.remove(); if (e === x) e = null; back?.focus?.({preventScroll:true}); if (document.body.dataset.ready) window.Profile?.draw(); }; x.onkeydown = v => v.stopPropagation(); document.body.append(x); return x; }
  async function open(t) { await Cosmetics.pictures(); if (!window.AVATARS) return; if (e) return; tab = TABS[t] ? t : "badges"; const x = box("collection", "Sammlung"); e = x; x.onclick = press; fill(); x.showModal(); x.querySelector(".cbody").focus({preventScroll:true}); }

  /* once, on the start page: what was there before there were badges */
  function first() {
    if (!Cosmetics.first || Cosmetics.told() || document.querySelector("dialog[open]") || location.hash || navigator.webdriver && !window.COLLECT) return; const m = HIST.load("learn.marks", {}), all = [...DEFS.map(d => [d.id, Cosmetics.gradeOf(d, m), Cosmetics.rarity(d, Cosmetics.gradeOf(d, m))]).filter(x => x[1]), ...LANDS.filter(l => "land:" + l.iso in m).map(l => ["l-" + l.iso, 3, 3])].sort((a, b) => b[2] - a[2]), n = Object.keys(GIFTS).filter(id => Cosmetics.owns(id, m)).length; if (!all.length) return; Cosmetics.told(true); Cosmetics.first = false;
    const x = box("cfirst", "Deine Abzeichen"); x.innerHTML = `<h2>${all.length === 1 ? "Du hast schon 1 Abzeichen" : `Du hast schon ${num(all.length)} Abzeichen`}</h2><p>Alles, was du bisher gelernt hast, zählt.${n ? ` ${n === 1 ? "1 Belohnung wartet" : `${num(n)} Belohnungen warten`} auch auf dich.` : ""}</p><div class="call">${all.slice(0, 24).map(([id, g], i) => `<i style="--i:${i}" title="${esc(Cosmetics.nameOf(id))}">${Cosmetics.badge(id, g)}</i>`).join("")}${all.length > 24 ? `<b>+${all.length - 24}</b>` : ""}</div><div class="row"><button type="button" class="btn main" data-go="1" autofocus>Sammlung öffnen</button><button type="button" class="btn">Später</button></div>`;
    x.onclick = v => { const b = v.target.closest("button"); if (!b && !clickedBeside(x, v)) return; x.close(); if (b?.dataset.go) open(); }; x.showModal(); window.Sound?.play?.("milestone");
  }
  /* the part in the profile: what I show, what is there, the next one */
  function html() {
    const m = HIST.load("learn.marks", {}), got = DEFS.filter(d => Cosmetics.gradeOf(d, m)), l = got.map(d => [d.id, Cosmetics.gradeOf(d, m), Math.max(...d.steps.map(n => m[`${d.id}:${n}`] || 0))]).concat(LANDS.filter(l => "land:" + l.iso in m).map(l => ["l-" + l.iso, 3, m["land:" + l.iso]])).sort((a, b) => b[2] - a[2] || b[1] - a[1]), n = Cosmetics.next();
    return `<section class="csec"><h2>Sammlung<button type="button" class="btn" data-collect>Alle ansehen</button></h2>${l.length ? `<button type="button" class="clast" data-collect aria-label="Sammlung: ${l.length} Abzeichen"><span>${l.slice(0, 12).map(([id, g]) => Cosmetics.badge(id, g)).join("")}</span><em>${num(l.length)} / ${num(DEFS.length + LANDS.length)}</em></button>` : ""}${n ? `<a class="cnext" href="${n.url}">${Cosmetics.badge(n.d.id, 0)}<span><small>Nächstes Abzeichen</small><b>${Cosmetics.nextText(n)}</b>${bar(n.v, n.n)}</span>${svg(GO)}</a>` : ""}</section>`;
  }
  document.addEventListener("click", v => { if (v.target.closest?.("[data-collect]")) { v.stopPropagation(); open(); } });
  return {open, first, html};
})();
