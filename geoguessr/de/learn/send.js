/* made by learn/tools/translate.js from learn/send.js and learn/tools/de/, do not edit */
/* A quiz or a result as a message to a friend. The message is an ordinary one with nothing but a link of this site, so the store needs to know nothing about it and a page from before shows the link.
     https://learnablemaps.com/learnable-world.html?mode=flag&set=europe&view=code&quiz&got=18.18.42     18 of 18 right in 42 seconds
     https://learnablemaps.com/learnable-daily.html?day=2026-12-28&got=25                                the quiz of the day, 25 of 30 points, no word about the questions
     Send.link(url, got)   the message for the full link of a quiz (history.js), "" if there is nothing a friend could play. got: {right, n, ms} or {day, p} for the quiz of the day, or nothing
     Send.read(text)       what a message says, null if it is not such a link. Somebody else has written it: only names of the catalog, only settings and numbers that are possible, and the address of the button is made anew
     Send.line(text)       the same in a few words, for the notice (friends.js)
     Send.chips(x)         which part, which way of asking, as small icons and words (chips.js)
     Send.parts()          the names of the parts (parts.js), only loaded when a message is about a part
   The friends to choose from: mail() in friends.js. The card: chat.js */
"use strict";
window.Send = (() => {
  const DAY = "learnable-daily.html", MAX = 160 + SITE.at.length - SITE.next.length /* the store takes 200 */, HOMES = [SITE.at, SITE.next], lang = document.documentElement.lang || "en", self = document.currentScript.src, berlin = (t = Date.now()) => new Date(t).toLocaleDateString("en-CA", {timeZone:"Europe/Berlin"});
  const KEYS = {set:/^[\w:.-]{1,40}$/, type:/^[a-z]{1,6}$/, order:/^$/, rush:/^\d{1,3}(\.\d)?$/, n:/^[1-9]\d{0,2}$/, land:/^[\w-]{2,20}$/, show:/^[a-z,]{0,60}$/, sv:/^[01]$/, terr:/^[01]$/, one:/^[01]$/, view:/^(code|road)$/}, OWN = {due:1, short:1, retry:1}; // these ask everybody something else
  const known = page => window.LEARN_CATALOG.maps.find(m => m.page === page);
  function clean(page, u) { // the settings of a quiz, null if there is no such view
    const m = known(page), o = m?.modes.find(o => String(o.id) === (u.get("mode") || String(m.modes[0].id))); if (!o) return null; const q = {mode:String(o.id)};
    for (const k in KEYS) if (u.has(k) && KEYS[k].test(u.get(k)) && !(k === "type" && !Chips.TYPE[u.get(k).replace(/(.)w$/, "$1")])) q[k] = u.get(k); if (!q.set || OWN[q.set]) q.set = "all"; q.view ||= "code"; return {m, o, q};
  }
  const query = q => "?" + new URLSearchParams(q).toString().replace(/=(?=&|$)/g, "").replace(/%2C/g, ",").replace(/%3A/g, ":");
  function link(url, got) {
    const home = SITE.at + (lang === "en" ? "" : lang + "/"), [page, rest] = String(url || "").split("?"); if (page === DAY) return `${home}${DAY}?day=${got ? `${new Date(got.day * 864e5).toISOString().slice(0, 10)}&got=${got.p}` : berlin()}`;
    const u = new URLSearchParams(rest), c = clean(page, u); if (!c) return ""; const s = Math.floor(got?.ms / 1000), end = `&quiz${got && !OWN[u.get("set")] ? `&got=${got.right}.${got.n}${s < 6000 ? "." + s : ""}` : ""}`;
    let v = home + page + query(c.q) + end; if (v.length > MAX) { delete c.q.show; v = home + page + query(c.q) + end; } return v.length > MAX ? "" : v;
  }
  function read(text) {
    const home = HOMES.find(h => String(text).startsWith(h)), t = home && /^(?:[a-z]{2}\/)?(learnable-[a-z0-9-]+\.html)\?([\w=&.,:%-]+)$/.exec(text.slice(home.length)); if (!t || text.length > 200) return null; const page = t[1], u = new URLSearchParams(t[2]), got = u.get("got") || "";
    if (page === DAY) {
      const day = u.get("day") || "", at = /^\d{4}-\d\d-\d\d$/.test(day) ? Date.parse(day) : NaN, now = berlin(); if (!(at >= Date.UTC(2026, 11, 27)) /* the first one, daily.js */ || day > berlin(Date.now() + 36e5)) return null;
      let mine; try { mine = JSON.parse(localStorage.getItem("learn.daily"))?.d?.[at / 864e5]; } catch {} const p = /^\d\d?$/.test(got) && +got <= 30 ? +got : null; return {day:at, p, played:!!mine, today:day === now, href:day === now ? DAY + (mine ? "" : "?start") : ""};
    }
    const c = clean(page, u); if (!c) return null; const g = /^(\d{1,4})\.([1-9]\d{0,3})(?:\.(\d{1,4}))?$/.exec(got), [right, n, s] = g ? [+g[1], +g[2], g[3] === undefined ? null : +g[3]] : [], fair = g && right <= n && n <= 2 * c.o.n && !(s >= 6000); // 2: some kinds of quiz ask for every piece of an area
    return {...c, page, name:HIST.nameOf(c.m), href:page + query(c.q) + "&start", won:fair ? {right, n, s} : null};
  }
  const partOf = x => x.q.set === "all" ? "" : [...window.LEARN_PARTS?.[x.m.key]?.parts[x.q.mode] || [], ...window.LEARN_PARTS?.[x.m.key]?.opts || []].find(p => p[0] === x.q.set)?.[1] || "Ein Teil der Karte";
  const about = x => ({...Chips.read({page:x.page, query:query(x.q), what:[], lang:"", n:x.won && !x.q.n ? x.won.n : 0}), ...(x.q.set === "all" ? {} : {label:partOf(x)})}); // for chips.js
  const chips = x => { const q = about(x); return Chips.list(q).length > 1 || q.type !== "find" ? Chips.line(q) : ""; }; // a whole map in the ordinary way: the name says it all
  const line = text => { const x = read(text); if (!x) return ""; if (x.day) return x.p === null ? "Quiz des Tages" : `Quiz des Tages: ${x.p} von 30 Punkten`; const t = x.m.modes.length > 1 ? `${x.name}, ${x.o.label}` : x.name; return x.won ? `${t}: ${x.won.right} von ${x.won.n} richtig` : `Quiz: ${t}`; };
  let asked = null; const parts = () => asked ||= new Promise((r, no) => { if (window.LEARN_PARTS) return r(); const s = document.createElement("script"); s.src = self.replace(/learn\/send\.js.*/, "learn/parts.js?v=27"); s.onload = r; s.onerror = () => { asked = null; s.remove(); no(); }; document.head.append(s); });
  return {link, read, line, chips, parts};
})();
