/* Version and patch notes: a small icon in a corner of every page. Pointing at it: version, date and what changed in the last 24 hours. A click opens patch-notes.html in a new tab.
   Every publish that people can see gets an entry at the top: {v, at, list:[[kind, text], ...]}, kind: new, better or fixed. Short texts, the most important one first. German: tools/de/ui.txt */
"use strict";
(() => {
  const NOTES = [
    {v:"1.11", at:"2026-12-25T04:40+01:00", list:[["better", "Quiz buttons in lessons: the border shows what is done"]]},
    {v:"1.10", at:"2026-12-25T04:35+01:00", list:[["new", "Point at a town: people, phone code, what it is known for"], ["new", "Patch notes, right here"], ["new", "Every quiz shows how hard it is, 1 to 10"], ["better", "A shared link opens the same quiz"], ["better", "Focus mode: a button, and an icon to end it"], ["better", "Easier on tablets: nothing on the maps moves forever"], ["better", "Argentina: 23 in three groups instead of four"], ["fixed", "Argentina: the hints for 230 and 233"]]},
    {v:"1.9", at:"2026-12-25T03:55+01:00", list:[["new", "Argentina: 4-digit codes in an open area"], ["new", "Argentina: switch for a simple view"], ["better", "The result of a quiz has its own screen"], ["better", "Tooltips never cover text or buttons"], ["better", "Codes and towns below photos show on the map"], ["better", "South Africa: new town names, the older ones for reference"], ["fixed", "Right answers stay green in German, too"], ["fixed", "South Africa: Mpumalanga was written in the wrong place"]]},
    {v:"1.8", at:"2026-12-25T02:52+01:00", list:[["new", "Start page is a world map"], ["new", "German, with a flag to switch"], ["new", "World quiz: countries, flags and capitals"], ["new", "Indonesia: provinces and all kabupaten"], ["new", "Regional clues for Indonesia and India"], ["new", "USA: states by flag, outline and letters, and capitals"], ["new", "Philippines: regions, provinces and islands"], ["new", "Profile with avatars and reminders"]]},
    {v:"1.7", at:"2026-12-24T17:32+01:00", list:[["new", "Road maps for states, provinces and districts"], ["new", "Vietnam: provinces and phone codes from before the reforms"], ["new", "The search finds categories: phone Vietnam"], ["new", "Argentina: what the 4th digit tells"], ["better", "Every place in a text shows on the map"], ["better", "The zoom decides which towns appear"]]},
    {v:"1.6", at:"2026-12-24T02:44+01:00", list:[["fixed", "Argentina: areas checked against other listings"], ["better", "Argentina: 29 in small steps"], ["better", "Every quiz button shows its progress"], ["better", "More towns on the road maps"], ["new", "Argentina: 4-digit codes on the map"]]},
    {v:"1.5", at:"2026-12-23T23:05+01:00", list:[["new", "History, reminders and results to share"], ["new", "The road map on every step of a lesson"], ["better", "Lines follow the real areas"], ["better", "One score for quiz and lesson"]]},
    {v:"1.4", at:"2026-12-23T19:50+01:00", list:[["new", "Quizzes in order, along a line"], ["new", "Lessons in chapters"], ["better", "Choose a quiz beside the map"], ["better", "Real photos of signs and poles"]]},
    {v:"1.3", at:"2026-12-23T16:09+01:00", list:[["new", "Poles of Japan, Indonesia and India"], ["new", "Languages of India"], ["new", "Lessons on 14 more maps"], ["new", "USA: filter highways by the shape of the sign"], ["better", "The question never covers the map"]]},
    {v:"1.2", at:"2026-12-22T23:49+01:00", list:[["new", "States, highways and phone codes of ten countries"], ["new", "Highway signs of the USA and Canada"], ["better", "Every code has a hint of its own"]]},
    {v:"1.1", at:"2026-12-22T18:43+01:00", list:[["new", "Phone codes of Argentina and Vietnam"], ["new", "Lessons that teach a map step by step"], ["new", "Overview of all maps"], ["new", "Road map to switch to"]]},
    {v:"1.0", at:"2026-12-20T20:23+01:00", list:[["new", "Vietnam: map of the provinces with a search"]]}
  ];
  const KINDS = [["new", "M8 2v12M2 8h12", "New"], ["better", "M8 14V3M3 8l5-5 5 5", "Better"], ["fixed", "M2.500 8.500 6.500 12.500 13.500 4", "Fixed"]], lang = document.documentElement.lang || "en", all = document.currentScript.src.includes("/" + lang + "/learn/") || lang === "en" ? "patch-notes.html" : "../patch-notes.html";
  const day = t => new Date(t).toLocaleDateString(lang, {year:"numeric", month:"short", day:"numeric"}), icon = k => `<svg class="nk ${k}" viewBox="0 0 16 16" aria-hidden="true"><path d="${KINDS.find(q => q[0] === k)[1]}"/></svg>`;
  const bars = list => `<span class="nbars">${KINDS.map(([k, , t]) => [k, t, list.filter(q => q[0] === k).length]).filter(q => q[2]).map(([k, t, n]) => `<span class="${k}" style="flex-grow:${n}">${icon(k)}<b>${n}</b> ${t}</span>`).join("")}</span>`;
  const rows = list => `<ul class="nlist">${list.map(([k, t]) => `<li>${icon(k)}${t}</li>`).join("")}</ul>`;
  function short() { // the bubble: only the last 24 hours, the first ones of every version
    const now = Date.now(), vs = NOTES.filter(n => now - new Date(n.at) < 864e5), list = vs.flatMap(n => n.list), top = []; for (let i = 0; top.length < Math.min(5, list.length); i++) for (const n of vs) if (n.list[i] && top.length < 5) top.push(n.list[i]);
    return `<b>Version ${NOTES[0].v}</b><span class="nday">Last update: ${day(NOTES[0].at)}</span>${list.length ? `<span class="nday">The last 24 hours:</span>${bars(list)}${rows(top)}${list.length > top.length ? `<span class="nday">and ${list.length - top.length} more, click to read</span>` : ""}` : `<span class="nday">Nothing new in the last 24 hours</span>`}`;
  }
  function start() {
    const page = document.querySelector("#patches"); if (page) { page.innerHTML = NOTES.map((n, i) => `<section><h2>${`Version ${n.v}`}${i ? "" : ` <em>current</em>`}</h2><time datetime="${n.at}">${day(n.at)}</time>${bars(n.list)}${rows(n.list)}</section>`).join(""); return; }
    const at = document.querySelector("#stage") || document.body, a = document.createElement("a"); a.id = "ver"; a.href = all; a.target = "_blank"; a.rel = "noopener"; a.setAttribute("aria-label", `Version ${NOTES[0].v}, patch notes`); if (at === document.body) a.className = "left";
    a.innerHTML = `<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M10 2.500 11.800 8.200 17.500 10l-5.700 1.800L10 17.500 8.200 11.800 2.500 10l5.700-1.800z"/></svg>`; at.append(a);
    let wait = 0; const show = () => { clearTimeout(wait); wait = setTimeout(() => LEARN_TIP.show(a.getBoundingClientRect(), short(), "notes"), 150); }, hide = () => { clearTimeout(wait); LEARN_TIP.hide(); };
    a.addEventListener("pointerenter", e => { if (e.pointerType !== "touch") show(); }); a.addEventListener("pointerleave", hide); a.addEventListener("focus", () => { if (a.matches(":focus-visible")) show(); }); a.addEventListener("blur", hide);
  }
  if (document.readyState === "complete") start(); else addEventListener("load", start); // the pages build themselves first
})();
