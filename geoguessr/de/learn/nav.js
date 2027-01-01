/* made by learn/tools/translate.js from learn/nav.js and learn/tools/de/, do not edit */
/* The menu, the same on every page: short, only what leads somewhere. How it looks and moves: STYLE.md
     start page and pages with a wide bar at the top (from 821 px)   the groups stand in the bar, each opens a card below it
     everywhere else                                                 one button (NAV.button). It opens one small window with all of it, on a phone a sheet from below
   Every row is a link to something that exists. New: a line in GROUPS, a picture in PIC, the German text in tools/de/ui.txt. Before that: does it have to be here? What is an option belongs into the settings (settings.js), a way to play into the choice of the quiz.
   What only the start page can do (open the profile ...) is a link with #open=<name>, see DO. It works from every page.
   On a map page the buttons are part of the header from the start (quiz.js, map-quiz.js), so nothing moves. The menu rests while a round or a lesson runs, the settings only during a lesson. */
"use strict";
window.NAV = (() => {
  const HOME = "learnable-overview.html", DISCORD = "https://discord.gg/FCsgAk5pZg", root = document.documentElement, $e = (s, e = document) => e.querySelector(s), page = () => root.dataset.page || location.pathname.split("/").pop();

  /* ================ small pictures, 48 x 48, drawn for this menu. A few colors, areas instead of lines, light from above left ================ */
  const V = "#7a58ee", L = "#c3b3ff", W = "#fff", Y = "#ffc628", G = "#6cc444", R = "#ff5d73", B = "#45b4f0", D = "#1c1640", S = "#8f86bd";
  const p = (fill, d, more = "") => `<path fill="${fill}" d="${d}"${more}/>`, c = (fill, x, y, r) => `<circle fill="${fill}" cx="${x}" cy="${y}" r="${r}"/>`, b = (fill, x, y, w, h, r = 0, more = "") => `<rect fill="${fill}" x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}"${more}/>`, l = (color, w, d) => `<path fill="none" stroke="${color}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" d="${d}"/>`;
  const PIC = {
    world:c(B, 24, 24, 20) + p(G, "M10 14c4-5 9-7 13-6l2 4-5 3 1 5-6 2-2 5-7-3c0-4 1-7 4-10zM28 24l8-3 6 3c0 6-3 11-7 14l-5-5 1-4zM18 33l6 2 1 7c-4 0-7-1-10-3z") + p(W, "M12 13c5-6 12-8 18-6-7 0-13 3-17 9z", ' opacity=".5"'),
    daily:b(W, 4, 8, 40, 36, 8) + p(R, "M12 8h24a8 8 0 0 1 8 8v4H4v-4a8 8 0 0 1 8-8z") + b(L, 12, 3, 5, 10, 2.5) + b(L, 31, 3, 5, 10, 2.5) + p(Y, "M24 22.5l2.5 5.1 5.6.8-4 3.9 1 5.6-5.1-2.6-5 2.6.9-5.6-4-3.9 5.6-.8z"),
    maps:p(G, "M5 11l12-5v31L5 42z") + p(Y, "M17 6l14 5v31l-14-5z") + p(B, "M31 11l12-5v31l-12 5z") + p(R, "M24 12a7 7 0 0 1 7 7c0 5-7 11-7 11s-7-6-7-11a7 7 0 0 1 7-7z") + c(W, 24, 19, 2.6),
    next:c("#3f8f24", 24, 26, 19) + c(G, 24, 23, 19) + p(W, "M19 13.5c0-1.5 1.6-2.4 2.9-1.6l13.4 9.2c1.2.8 1.2 2.5 0 3.3l-13.4 9.2c-1.3.8-2.9-.1-2.9-1.6z"),
    due:c(D, 24, 25, 15) + l(L, 5, "M41 24a17 17 0 1 1-6-13") + p(L, "M41 4v13H28z") + l(Y, 4, "M24 16v9l6 4"),
    bollard:p(W, "M17 12c0-4 3-7 7-7s7 3 7 7v31H17z") + p("#d9d4ee", "M27 5.5c2.5 1 4 3.5 4 6.5v31h-4z") + b(R, 17, 16, 14, 8) + b(S, 12, 41, 24, 4, 2),
    chevron:b(Y, 4, 8, 40, 30, 5) + p(D, "M11 13h9l9 10-9 10h-9l9-10zM26 13h9l6 6.5V27l-6 6h-9l9-10z") + b(S, 21, 38, 6, 7),
    lines:p("#4d4680", "M17 5h14l12 38H5z") + p(Y, "M22.5 8h3l.5 7h-4zM21.7 20h4.6l.7 8h-6zM20.7 33h6.6l.7 10h-8z") + p(W, "M17 5h2L9.5 43H5zM29 5h2l12 38h-4.5z"),
    pole:p("#b9803f", "M21 4h6v41h-6z") + p("#8d5c26", "M25 4h2v41h-2zM8 12h32v4H8zM12 21h24v3.5H12z") + [9, 17, 28, 36].map(x => b(B, x, 7, 4, 6, 1.5)).join("") + l(L, 1.2, "M0 9c5 3 8 3 11 0M37 9c4 3 7 3 11 0"),
    plate:b(D, 1, 13, 46, 24, 5) + b(W, 3, 15, 42, 20, 3) + p("#2f63d8", "M6 15h4v20H6a3 3 0 0 1-3-3V18a3 3 0 0 1 3-3z") + p(D, "M14 21h3v9h-3zM19 21h6v3h-3v6h-3zM28 24h3v2.5h-3zM34 21h3v9h-3zM39 21h3v9h-3z"),
    script:b(V, 3, 5, 27, 27, 6) + b(Y, 19, 17, 26, 26, 6) + l(W, 3, "M10 25l6-14 6 14M12.5 20h7") + l(D, 2.8, "M25 25h14M32 21v4M27 37c5-2 8-6 9-12M28 28c1 4 5 8 9 9"),
    code:p(V, "M9 6h30a6 6 0 0 1 6 6v17a6 6 0 0 1-6 6H22l-9 8v-8H9a6 6 0 0 1-6-6V12a6 6 0 0 1 6-6z") + c(Y, 12, 26, 2.6) + l(W, 3.2, "M27 12v16M27 22a4.5 4.5 0 1 0-9 1 4.5 4.5 0 0 0 9-1M32 22h7a3.6 3.6 0 1 0-1.5 4.5"),
    pairs:p(B, "M4 12l12-7 12 6-2 12 3 10-12 7-11-6 1-10z") + p(R, "M20 18l12-7 12 6-2 12 3 10-12 7-11-6 1-10z", ' opacity=".9"') + p(V, "M22.5 24l3.8-9.1 1.7-3.9-2 12 2.6 9.5-5.1-5z"),
    city:p(L, "M4 24h9V12h10v31H4z") + p(V, "M19 20h12V6l5-3 5 3v37H19z") + p(Y, "M7 28h3v4H7zM16 17h3v4h-3zM23 25h3v4h-3zM30 25h3v4h-3zM23 33h3v4h-3zM30 33h3v4h-3zM35 11h3v4h-3zM35 19h3v4h-3z") + b(S, 2, 42, 44, 3, 1.5),
    duel:p(W, "M5 4l6 1 24 24-4 4L6 10zM43 4l-6 1L13 29l4 4L42 10z") + p(L, "M37 5L13 29l2 2L43 4z") + l(Y, 4.5, "M27 36l9-9M21 36l-9-9") + l(V, 5, "M33 33l8 8M15 33l-8 8"),
    join:b(D, 3, 8, 42, 32, 7) + [9, 19.5, 30].map((x, i) => b([V, V, Y][i], x, 14, 9, 20, 3)).join("") + l(W, 2.5, "M13.5 19v10M24 19v10") + l(D, 2.5, "M34.5 19v10"),
    party:p(V, "M4 44l11-29 18 18z") + p(Y, "M10.5 27l6-8 12 12-8 6zM6 39l3-7 7 7-7 3z") + c(R, 29, 9, 3) + c(G, 40, 24, 3) + c(B, 19, 6, 2.4) + p(Y, "M41 6l1.5 4 4 1.5-4 1.5L41 17l-1.5-4-4-1.5 4-1.5z") + l(L, 3, "M26 22c0-5 3-7 8-8M31 28c3-2 6-2 9 1"),
    friends:c(B, 32, 15, 8) + p(B, "M20 40c0-9 5-14 12-14s13 5 13 14z") + c(Y, 17, 18, 9) + p(Y, "M2 43c0-10 6-15 15-15s15 5 15 15z") + c(D, 14, 17, 1.5) + c(D, 20, 17, 1.5) + l(D, 1.8, "M13.5 21.5c2 2 5 2 7 0"),
    news:p(Y, "M22 5l4.5 12.5L39 22l-12.5 4.5L22 39l-4.5-12.5L5 22l12.5-4.5z") + p(L, "M38 30l2 5.5 5.5 2-5.5 2L38 45l-2-5.5-5.5-2 5.5-2z") + c(R, 39, 9, 3.5),
    discord:`<path transform="scale(2)" fill="#7983f5" d="M20.317 4.3698a19.7913 19.7913 0 00-4.8851-1.5152.0741.0741 0 00-.0785.0371c-.211.3753-.4447.8648-.6083 1.2495-1.8447-.2762-3.68-.2762-5.4868 0-.1636-.3933-.4058-.8742-.6177-1.2495a.077.077 0 00-.0785-.037 19.7363 19.7363 0 00-4.8852 1.515.0699.0699 0 00-.0321.0277C.5334 9.0458-.319 13.5799.0992 18.0578a.0824.0824 0 00.0312.0561c2.0528 1.5076 4.0413 2.4228 5.9929 3.0294a.0777.0777 0 00.0842-.0276c.4616-.6304.8731-1.2952 1.226-1.9942a.076.076 0 00-.0416-.1057c-.6528-.2476-1.2743-.5495-1.8722-.8923a.077.077 0 01-.0076-.1277c.1258-.0943.2517-.1923.3718-.2914a.0743.0743 0 01.0776-.0105c3.9278 1.7933 8.18 1.7933 12.0614 0a.0739.0739 0 01.0785.0095c.1202.099.246.1981.3728.2924a.077.077 0 01-.0066.1276 12.2986 12.2986 0 01-1.873.8914.0766.0766 0 00-.0407.1067c.3604.698.7719 1.3628 1.225 1.9932a.076.076 0 00.0842.0286c1.961-.6067 3.9495-1.5219 6.0023-3.0294a.077.077 0 00.0313-.0552c.5004-5.177-.8382-9.6739-3.5485-13.6604a.061.061 0 00-.0312-.0286zM8.02 15.3312c-1.1825 0-2.1569-1.0857-2.1569-2.419 0-1.3332.9555-2.4189 2.157-2.4189 1.2108 0 2.1757 1.0952 2.1568 2.419 0 1.3332-.9555 2.4189-2.1569 2.4189zm7.9748 0c-1.1825 0-2.1569-1.0857-2.1569-2.419 0-1.3332.9554-2.4189 2.1569-2.4189 1.2108 0 2.1757 1.0952 2.1568 2.419 0 1.3332-.946 2.4189-2.1568 2.4189Z"/>`, // the logo of Discord (simple-icons, CC0), a little lighter than its #5865f2: it stands on dark
    me:c(V, 24, 24, 21) + c("#ffd9a8", 24, 19, 8.5) + p(Y, "M9 38.5C11 32 16 29.5 24 29.5S37 32 39 38.5A21 21 0 0 1 9 38.5z") + p(D, "M15.5 18c0-6 4-9.5 8.5-9.5s8.5 3.5 8.5 9.5c-3-1-5-2.5-6-4.5-2 3-6 4.5-11 4.5z"),
    later:p(V, "M13 3h22a4 4 0 0 1 4 4v38L24 34.5 9 45V7a4 4 0 0 1 4-4z") + p("#9c80ff", "M13 3h11v31.500L9 45V7a4 4 0 0 1 4-4z") + l(W, 4, "M24 12v13M17.500 18.500h13"),
    app:b(D, 11, 2, 26, 44, 6) + b(L, 14, 7, 20, 32, 2) + p(G, "M20.500 12h7v11h6L24 33l-9.500-10h6z") + b(W, 20, 41, 8, 2, 1),
    sound:p(V, "M4 18h8L24 7v34L12 30H4z") + p("#9c80ff", "M4 18h8L24 7v8L6 22z") + l(Y, 4, "M31 17c4 4 4 10 0 14M37 11c7 7 7 19 0 26"),
    seen:p(W, "M2 24C8 14 15 10 24 10s16 4 22 14c-6 10-13 14-22 14S8 34 2 24z") + c(B, 24, 24, 10) + c(D, 24, 24, 5) + c(W, 28, 20, 2.5),
    gear:p(L, "M19.7 8.6L20.4 2.8L27.6 2.8L28.3 8.6L31.9 10.1L36.4 6.4L41.6 11.6L37.9 16.1L39.4 19.7L45.2 20.4L45.2 27.6L39.4 28.3L37.9 31.9L41.6 36.4L36.4 41.6L31.9 37.9L28.3 39.4L27.6 45.2L20.4 45.2L19.7 39.4L16.1 37.9L11.6 41.6L6.4 36.4L10.1 31.9L8.6 28.3L2.8 27.6L2.8 20.4L8.6 19.7L10.1 16.1L6.4 11.6L11.6 6.4L16.1 10.1zM17 24a7 7 0 1 0 14 0a7 7 0 1 0-14 0z", ' fill-rule="evenodd"') + `<circle fill="none" stroke="${V}" stroke-width="4" cx="24" cy="24" r="9"/>`
  };
  const pic = k => `<svg class="npic" viewBox="0 0 48 48" aria-hidden="true">${PIC[k]}</svg>`;

  /* ================ what there is. [picture, title, one line or "", address, o]. o.act: a name in DO, o.own: only on the new address of the site, o.in: as with the groups ================ */
  const last = () => { for (const k of ["learn.last", "learn.path"]) try { if (JSON.parse(localStorage.getItem(k))) return true; } catch {} return false; };
  const act = (k, more) => ({act:k, ...more}), at = k => `${HOME}#open=${k}`, other = () => $e("#langs a:not([aria-current])");
  /* Party: is there on every page. live.js opens it (Live.party, Live.join without a number); where that is not loaded, or not yet, the row leads to the start page */
  const party = () => typeof window.Live?.party === "function";
  /* The site as an app, only on phones. The browser says once that it can install it (beforeinstallprompt), and it says so to the window of the shell: kept there as INSTALL. The iPhone never says it, there the way goes through "Share". The window for it: app.js on the start page
     learn.app: "got" it is installed, "no" the question was answered with no. The row in the menu stays */
  const TOP = window.SPA?.host || window, UA = navigator.userAgent, APP = {
    phone:matchMedia("(pointer:coarse)").matches && Math.min(screen.width, screen.height) < 600, iphone:/iPhone|iPod/.test(UA),
    inside:TOP.matchMedia("(display-mode:standalone)").matches || TOP.navigator.standalone === true, // this is the app
    get offer() { return TOP.INSTALL || null; }, get said() { try { return localStorage.getItem("learn.app"); } catch { return "no"; } }, say(v) { try { localStorage.setItem("learn.app", v); } catch {} },
    get can() { return APP.phone && !APP.inside && (APP.offer ? "click" : APP.said === "got" || /; wv\)/.test(UA) || !/Safari\/|Firefox\//.test(UA) ? "" : "steps"); } // a browser inside another app cannot do it
  };
  if (TOP === window && APP.phone) {
    const on = window.SPA?.own?.addEventListener || addEventListener.bind(window); // also when the page of the shell is stopped
    on("beforeinstallprompt", e => { e.preventDefault(); window.INSTALL = e; }); on("appinstalled", () => { window.INSTALL = null; APP.say("got"); });
    const de = root.lang === "de", up = de ? "../" : ""; for (const [rel, href] of [["manifest", de ? "../app-de.webmanifest" : "app.webmanifest"], ["apple-touch-icon", up + "learn/app/180.png"]]) { const l = document.createElement("link"); l.rel = rel; l.href = href; document.head.append(l); }
  }
  const GROUPS = () => [ // in: only in the "bar" or only in the "menu" of the button
    {id:"play", name:"Solo", full:"Spielen" /* the menu has the party in it */, rows:[
      ["daily", "Quiz des Tages", "10 Fragen, jeden Tag neu", "learnable-daily.html"],
      ["world", "Welt-Quiz", "Alle Länder auf einer Karte", "learnable-world.html"],
      ["maps", "Alle Karten", "Nach Thema und Land", at("maps"), act("maps")],
      last() ? ["next", "Weiter", "Da, wo du aufgehört hast", at("next"), act("next")] : ["next", "Erste Karte", "Gut für den Anfang", at("next"), act("next")],
      ["due", "Wiederholen", "Was verblasst, kommt wieder", at("due"), act("due", {hot:1})],
      ["party", "Party", "Eröffnen oder Code eingeben", "learnable-party.html", {in:"menu"}]]},
    {id:"party", name:"Party", in:"bar", rows:[
      ["party", "Party erstellen", "Ein Link für alle deine Freunde", at("party"), act("party")],
      ["join", "Code eingeben", "Bei einer Party mitmachen", at("code"), act("code")],
      ["friends", "Freunde", "Sehen, wer spielt, zuschauen, chatten", at("friends"), act("friends")]]},
    {id:"clues", name:"Hinweise", in:"bar", tight:true, rows:[
      ["bollard", "Leitpfosten", "", "learnable-bollards-world.html"], ["chevron", "Pfeiltafeln", "", "learnable-chevrons-world.html"], ["lines", "Straßenlinien", "", "learnable-road-lines-world.html"], ["pole", "Strommasten", "", "learnable-poles-world.html"], ["plate", "Kennzeichen", "", "learnable-plates-world.html"],
      ["script", "Schriften", "", "learnable-writing-world.html"], ["code", "Internet-Endungen", "", "learnable-country-codes-world.html"], ["pairs", "Ähnliche Länder", "", "learnable-pairs-world.html"], ["city", "Größte Städte", "", "learnable-cities-world.html"]]},
    {id:"you", name:"Du", small:true, in:"menu", rows:[ // in the bar this is the picture on the right
      ["me", "Profil", "", at("me"), act("me")], ["later", "Merkliste", "", at("later"), act("later", {count:1})], ["friends", "Freunde", "", at("friends"), act("friends")]]},
    {id:"more", name:"Mehr", small:true, rows:[
      ...APP.can ? [["app", "App installieren", "", at("app"), act("app", {in:"menu"})]] : [],
      ["gear", "Einstellungen", "", "", act("settings")], ["news", "Versionshinweise", "", "patch-notes.html", act("news")], ["discord", "Discord", "", DISCORD, {out:1}]],
      foot:[["Quellen und Lizenzen", "sources.html"], ["Impressum", "imprint.html", {own:1}], ["Datenschutz", "privacy.html", {own:1}]]}
  ];

  /* ================ what a row does if this page can do it. false: follow the link ================ */
  const home = () => !!$e("#views"), ready = f => { if (document.body.dataset.ready) return f(); const t = setInterval(() => { if (document.body.dataset.ready) { clearInterval(t); f(); } }, 50); }, here = f => () => home() && (ready(f), true);
  /* movement: on or off for the whole site, the same switch as "Animations" in the options of a quiz (picker.js) */
  const moves = () => { try { return localStorage.getItem("learn.lively") !== "0"; } catch { return true; } }, still = () => document.body.classList.toggle("still", !moves());
  const move = (list, c, ms = 900) => { for (const e of !list ? [] : list.nodeType ? [list] : list) { if (e.classList.contains(c)) { e.classList.remove(c); void e.offsetWidth; } e.classList.add(c); clearTimeout(e.moved); e.moved = setTimeout(() => e.classList.remove(c), ms); } }; // once: the class goes away again, so drawing the same thing later is calm
  /* a short text that floats up from a place: drawn by float.js, nothing where that is not loaded. where: an element, kind: good, no, info or points, mute: the page says it anyway, so it is not read aloud a second time. A list of them comes one after another, only as long as the place is still there */
  const say = (where, text, kind, mute = false) => { const e = typeof where === "string" ? $e(where) : where; if (e?.isConnected && text && window.Float?.say) Float.say(e, text, kind, {mute}); }, sayAll = l => l.filter(x => x && x[0]).forEach((x, i) => setTimeout(say, 450 + i * 650, ...x));
  const DO = {
    maps:here(() => { setView("list", true); scrollTo(0, 0); }), next:here(() => { const x = onward(); if (x) location.assign(x.url); }), due:here(() => Profile.open()), me:here(() => Profile.open()), collection:here(() => Collection.open()), devices:here(() => Connect.show()), later:here(() => openLater()),
    friends:here(() => { Profile.open(); $e("#profile .friends")?.scrollIntoView({block:"start"}); }),
    code:() => { const f = party() ? window.Live.join : window.Live?.enter; if (!f || !home() && !party()) return false; f(); return true; }, party:() => party() && (window.Live.party(), true),
    news:() => { const v = $e("#ver"); if (!v || !v.checkVisibility()) return false; v.click(); return true; },
    app:here(() => App.open()),
    settings:() => (Settings.open(), true), sound:() => (Settings.open("sound"), true)
  };
  const OPEN = /^#open=(\w+)$/, asked = () => { const h = OPEN.exec(location.hash); if (!h) return; history.replaceState(history.state, "", location.pathname + location.search); const go = () => DO[h[1]]?.(); if (document.readyState === "loading") addEventListener("DOMContentLoaded", go); else go(); };
  asked(); addEventListener("hashchange", asked); // before anything else of the page reads the address

  /* ================ rows ================ */
  const old = () => root.dataset.site === "old", where = () => page().replace(/^learnable-/, "").replace(/\.html$/, ""), isHere = u => !!u && !u.includes("?") && !u.includes("#") && u.replace(/^learnable-/, "").replace(/\.html$/, "") === where();
  const hot = () => { try { return document.body.dataset.ready && window.Profile ? Profile.notes().list.length : 0; } catch { return 0; } };
  /* something new behind this row, this group (unseen.js). Pages without the list of maps know nothing of it */
  const isNew = (k, url) => !!window.Unseen && (k === "maps" ? Unseen.any() : !!url && Unseen.page(url)), newIn = g => g.rows.some(r => isNew(r[0], r[3]));
  function row([k, name, say, url, o = {}]) {
    if (o.own && old()) return ""; const n = o.hot && hot(), c = o.count && window.Later?.list().length, t = `${pic(k)}<span><b>${name}${isNew(k, url) ? Unseen.flag(true) : ""}</b>${say ? `<small>${say}</small>` : ""}</span>${n ? `<i class="hot" aria-hidden="true">${n > 9 ? "9+" : n}</i>` : ""}${c ? `<i class="ncount">${c}</i>` : ""}`;
    return `<li>${url ? `<a class="nrow" href="${url}"${o.act ? ` data-nav="${o.act}"` : ""}${o.out ? ' target="_blank" rel="noopener"' : ""}${isHere(url) ? ' aria-current="page"' : ""}>${t}</a>` : `<button type="button" class="nrow" data-nav="${o.act}">${t}</button>`}</li>`;
  }
  const fits = (l, w) => l.filter(x => !(x.in || x[4]?.in) || (x.in || x[4].in) === w), words = () => `<ul class="nlist nwords">${GROUPS().find(g => g.id === "you").rows.map(row).join("")}</ul>`; // below the picture on the right, only the words
  const foot = g => g.foot ? `<p class="nfoot">${g.foot.filter(x => !(x[2]?.own && old())).map(([t, u]) => `<a href="${u}"${isHere(u) ? ' aria-current="page"' : ""}>${t}</a>`).join("")}</p>` : "", list = (g, w) => `<ul class="nlist m-list${g.tight ? " tight" : ""}${g.small ? " small" : ""}">${fits(g.rows, w).map(row).join("")}</ul>`;
  const areaOf = gs => gs.find(g => g.rows.some(r => isHere(r[3])))?.id || (where() === "party" ? "party" : /^learnable-/.test(page()) ? "play" : "more"); // where I am

  /* ================ the bar: a name for each group, its card below. It opens with a click, with the pointer and with the arrow keys ================ */
  let bar = null, now = null, timer = 0, byHand = false; const hover = matchMedia("(hover:hover)");
  const TIP = '<svg class="ntip" viewBox="0 0 10 7" aria-hidden="true"><path d="M5 6.5L.5.5h9z"/></svg>';
  function put(g, hand) { // g: the group whose card is open, null: none
    clearTimeout(timer); if (hand !== undefined) byHand = hand; if (now === g) return; const was = now; now = g;
    for (const e of bar.children) { const on = e.dataset.g === g; if (!on && e.dataset.g !== was) continue; const b = e.firstElementChild; b.setAttribute("aria-expanded", on); e.lastElementChild.hidden = !on; if (on) { const x = GROUPS().find(x => x.id === g), more = g === "more" ? GROUPS().filter(o => away.includes(o.id)) : []; e.lastElementChild.innerHTML = more.map(o => `<h3>${o.name}</h3>${list(o, "bar")}`).join("") + (more.length ? "<hr>" : "") + list(x, "bar") + foot(x); { const c = e.lastElementChild; c.style.left = ""; const o = c.getBoundingClientRect().left + c.offsetWidth - (root.clientWidth - 12); if (c.offsetWidth && c.getBoundingClientRect().left + c.offsetWidth > root.clientWidth - 12) c.style.left = -6 - Math.ceil(o) + "px"; } /* never beyond the edge */ e.lastElementChild.classList.toggle("m-pop", !was); } } // from one to the next: at once, without growing again
    if (!g) byHand = false;
  }
  const later = (g, ms) => { clearTimeout(timer); timer = setTimeout(put, ms, g); }, rows = e => [...e.querySelectorAll(".nrow")].filter(x => x.checkVisibility()), step = (l, d) => { const i = l.indexOf(document.activeElement); l[(i + d + l.length) % l.length]?.focus(); };
  function makeBar(head) {
    const gs = fits(GROUPS(), "bar"), a = areaOf(gs); bar = document.createElement("nav"); bar.id = "nbar"; bar.setAttribute("aria-label", "Menü");
    bar.innerHTML = gs.map(g => `<div class="nent${g.small ? " less" : ""}${g.id === a ? " here" : ""}" data-g="${g.id}"><button type="button" aria-expanded="false" aria-controls="nc-${g.id}">${g.name}${TIP}</button><div class="ncard" id="nc-${g.id}" hidden></div></div>`).join(""); head.after(bar);
    for (const e of bar.children) {
      e.addEventListener("pointerenter", v => { if (v.pointerType === "mouse" && hover.matches) { if (now && !byHand) put(e.dataset.g); else if (!now) later(e.dataset.g, 90); else clearTimeout(timer); } });
      e.addEventListener("pointerleave", v => { if (v.pointerType === "mouse" && !byHand) later(null, 200); });
      e.firstElementChild.onclick = () => { if (now === e.dataset.g && byHand) put(null); else put(e.dataset.g, true); };
    }
    bar.addEventListener("focusout", v => { if (now && v.relatedTarget && !bar.contains(v.relatedTarget)) put(null); });
    bar.addEventListener("keydown", v => {
      const e = v.target.closest(".nent"), top = v.target === e?.firstElementChild, tabs = [...bar.children].filter(x => !x.hidden), i = tabs.indexOf(e), n = tabs.length; if (!e || v.ctrlKey || v.metaKey || v.altKey) return; let done = true;
      if (v.key === "ArrowRight" || v.key === "ArrowLeft") { const open = !!now, t = tabs[(i + (v.key === "ArrowRight" ? 1 : n - 1)) % n]; t.firstElementChild.focus(); if (open) put(t.dataset.g, true); }
      else if (v.key === "ArrowDown" || v.key === "ArrowUp") { const d = v.key === "ArrowDown" ? 1 : -1; if (top) { put(e.dataset.g, true); rows(e).at(d > 0 ? 0 : -1)?.focus(); } else if (d < 0 && document.activeElement === rows(e)[0]) e.firstElementChild.focus(); else step(rows(e), d); }
      else if (!top && /^(Home|End)$/.test(v.key)) rows(e).at(/^H/.test(v.key) ? 0 : -1).focus(); else if (v.key === "Escape" && now) { put(null); e.firstElementChild.focus(); } else done = false;
      if (done) { v.preventDefault(); v.stopPropagation(); }
    });
    addEventListener("pointerdown", v => { if (now && !bar.contains(v.target)) put(null); }, true);
  }

  /* ---- does all of it fit? If not, the search becomes a magnifier, and a click stretches it out again. If that is not enough, the last tabs move into "More", as headings in its card. The widths decide, not the size of the window, so it is right in every language ---- */
  const FOLD = ["clues", "party", "play"]; let away = [];
  function fit(row) {
    if (narrow.matches) return; const h1 = $e("h1", row), s = $e(".search", row), top = row.parentNode, late = s && !$e(".me", row) ? 64 : 0, right = row.getBoundingClientRect().right - late; // the picture comes a moment later: its place is kept
    const set = (fold, n) => { top.classList.toggle("sfold", !!s && fold); for (const e of bar.children) e.hidden = FOLD.slice(0, n).includes(e.dataset.g); }, fits = () => Math.max(...[...row.children].filter(e => e.offsetWidth && getComputedStyle(e).position !== "absolute").map(e => e.getBoundingClientRect().right)) <= right + .5;
    let n = 0; set(false, 0); if (!fits()) for (set(true, 0); n < FOLD.length && !fits();) set(true, ++n);
    if (away.length !== n) { away = FOLD.slice(0, n); if (now) put(null); const a = areaOf(GROUPS().filter(g => !g.sheet)); for (const e of bar.children) e.classList.toggle("here", e.dataset.g === (away.includes(a) ? "more" : a)); dots(); }
    if (s) top.style.setProperty("--sw", Math.min(520, Math.round(s.getBoundingClientRect().right - h1.getBoundingClientRect().right - 34)) + "px");
  }
  function finder(top, s) { // the magnifier. The field itself stays reachable with the keyboard: whoever gets there opens it
    const q = $e("input", s), b = document.createElement("button"); b.type = "button"; b.id = "sopen"; b.tabIndex = -1; b.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.5 15.5L21 21"/></svg><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 5l14 14M19 5L5 19"/></svg>'; s.append(b);
    const name = on => { b.title = on ? "Schließen" : "Suchen"; b.setAttribute("aria-label", b.title); }, seek = on => { if (top.classList.contains("seeking") !== on) { top.classList.toggle("seeking", on); name(on); if (on) put(null); } }, off = () => { if (q.value) { q.value = ""; q.dispatchEvent(new Event("input", {bubbles:true})); } q.blur(); seek(false); }; name(false);
    q.addEventListener("focus", () => seek(true)); b.onclick = () => { if (top.classList.contains("seeking")) off(); else q.focus(); }; // what was found stays marked on the map, so a field with words in it stays open
    q.addEventListener("keydown", v => { if (v.key === "Escape" && top.classList.contains("sfold")) off(); }); s.addEventListener("focusout", v => { if (!q.value && !s.contains(v.relatedTarget)) seek(false); });
    b.addEventListener("pointerdown", v => v.preventDefault()); b.addEventListener("mousedown", v => v.preventDefault()); // the field keeps the focus until the click
  }

  /* ================ the button and its window. narrow: a sheet from below with one group at a time, the names of the groups where the thumb is ================ */
  const GEAR = "M10.1 5.3L10.4 2.5L13.6 2.5L13.9 5.3L15.5 5.9L17.5 4.2L19.8 6.5L18.1 8.5L18.7 10.1L21.5 10.4L21.5 13.6L18.7 13.9L18.1 15.5L19.8 17.5L17.5 19.8L15.5 18.1L13.9 18.7L13.6 21.5L10.4 21.5L10.1 18.7L8.5 18.1L6.5 19.8L4.2 17.5L5.9 15.5L5.3 13.9L2.5 13.6L2.5 10.4L5.3 10.1L5.9 8.5L4.2 6.5L6.5 4.2L8.5 5.9zM9 12a3 3 0 1 0 6 0a3 3 0 1 0-6 0z";
  const button = `<button type="button" class="navb" id="gear" aria-haspopup="dialog" aria-label="Einstellungen" title="Einstellungen"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${GEAR}"/></svg></button><button type="button" class="navb" id="navb" aria-haspopup="dialog" aria-label="Menü" title="Menü"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 6.5h16M4 12h16M4 17.5h16"/></svg></button>`;
  const narrow = matchMedia("(max-width:820px),(max-height:500px)"); let win = null, kept = null, after = null, shutter = null, lag = 0; // kept: the window whose history has one entry more, so that "back" closes the sheet
  function open() {
    if (win?.open || resting()) return; const b = $e("#navb"), sheet = narrow.matches; win?.remove(); win = document.createElement("dialog"); win.id = "nmenu"; win.setAttribute("aria-label", "Menü"); win.className = sheet ? "m-sheet" : "m-pop";
    win.innerHTML = `<div class="nbody">${fits(GROUPS(), "menu").map(g => `<section data-g="${g.id}"><h2>${g.full || g.name}</h2>${list(g, "menu")}</section>`).join("")}${GROUPS().map(foot).join("")}</div><button type="button" class="nx" aria-label="Schließen" title="Schließen">×</button>`;
    b.closest("header").append(win); b.setAttribute("aria-expanded", true); win.onclose = closed; win.onclick = v => { if (v.target.closest(".nx") || v.target === win && beside(v)) shut(); }; win.onkeydown = keys; swipe(win);
    win.showModal(); if (sheet) keep(() => win?.close()); rows(win)[0]?.focus({preventScroll:true}); if (!b.matches(":focus-visible")) win.classList.add("quiet");
  }
  const beside = v => { const r = win.getBoundingClientRect(); return v.clientX < r.left || v.clientX > r.right || v.clientY < r.top || v.clientY > r.bottom; };
  const shut = () => { if (win?.open) win.close(); };
  function closed() { win.remove(); const b = $e("#navb"); b?.removeAttribute("aria-expanded"); b?.focus({preventScroll:true}); leave(); }
  /* one entry of the history for a sheet (the menu, the settings on a phone), so that "back" closes it: keep(close) when it opens, leave() when it is closed. It has the same name as the page, so spa.js sees nothing new when it goes away. What is to come next stands in `after` */
  function keep(close) { shutter = close; try { kept = window.SPA?.host || window; History.prototype.pushState.call(kept.history, kept.history.state, "", kept.location.href); (kept.SPA?.own || kept).addEventListener("popstate", back); /* own: the shell itself is stopped */ } catch { kept = null; } }
  function leave(then) { if (then) after = then; if (kept) { const w = kept; w.history.back(); lag = setTimeout(gone, 400); } else gone(); }
  function back() { const f = shutter; gone(); f?.(); }
  function gone() { clearTimeout(lag); if (kept) { kept.removeEventListener("popstate", back); kept = null; } shutter = null; const f = after; after = null; f?.(); }
  function keys(v) {
    v.stopPropagation(); /* the keys of the map below */ const l = rows(win), up = v.key === "ArrowUp", down = v.key === "ArrowDown", side = v.key === "ArrowRight" ? 1 : v.key === "ArrowLeft" ? -1 : 0; if (win) win.classList.remove("quiet");
    if (up || down) step(l, down ? 1 : l.includes(document.activeElement) ? -1 : 0); else if (/^(Home|End)$/.test(v.key)) l.at(/^H/.test(v.key) ? 0 : -1).focus();
    else if (side) { const s = [...win.querySelectorAll("section")], i = s.findIndex(t => t.contains(document.activeElement)); rows(s[(i + side + s.length) % s.length])[0].focus(); } else return; v.preventDefault();
  }
  function swipe(e) { // down with the finger: the sheet follows and is gone
    let y = 0, d = 0, on = false; const body = $e(".nbody", e);
    e.addEventListener("touchstart", v => { on = narrow.matches && v.touches.length === 1 && !(body.contains(v.target) && body.scrollTop > 0); y = v.touches[0].clientY; d = 0; }, {passive:true});
    e.addEventListener("touchmove", v => { if (!on) return; d = Math.max(0, v.touches[0].clientY - y); e.style.animation = "none"; e.style.translate = ["0", d + "px"].join(" "); if (d > 6) v.preventDefault(); }, {passive:false});
    e.addEventListener("touchend", () => { if (on && d > 70) shut(); else e.style.translate = ""; on = false; });
  }
  /* a click on a row, in a card or in the window */
  addEventListener("click", v => {
    const a = v.target.closest?.(".nrow,.nfoot a"); if (!a) return; if (v.button || v.ctrlKey || v.metaKey || v.shiftKey || v.altKey) return; const k = a.dataset.nav, inWin = win?.contains(a), run = f => { if (inWin) { after = f; shut(); } else { put(null); f(); } };
    if (k) { v.preventDefault(); const u = a.getAttribute("href"); run(() => { if (!DO[k]?.() && u) location.assign(u); }); } else if (inWin && kept && !a.target) { v.preventDefault(); const u = a.href; run(() => location.assign(u)); } else if (a.target) run(() => {}); else if (!inWin) put(null);
  }, true);

  /* ================ into the page ================ */
  const resting = () => document.body.classList.contains("quiz") || document.body.classList.contains("teach"); // a round or a lesson runs: nothing may lead away by accident. The logo is still the way back
  function dots() { // on the button of the menu and on the names in the bar
    const put = (e, on) => { if (!e) return; e.querySelector(".udot")?.remove(); if (on) e.insertAdjacentHTML("beforeend", Unseen.dot(true)); }, gs = GROUPS(); if (!window.Unseen) return; put($e("#navb"), fits(gs, "menu").some(newIn));
    if (bar) for (const e of bar.children) put(e.firstElementChild, gs.some(g => (g.id === e.dataset.g || e.dataset.g === "more" && away.includes(g.id)) && newIn(g)));
  }
  addEventListener("unseen", dots); if (document.readyState === "complete") dots(); else addEventListener("load", dots);
  function start() {
    const h = $e("body>header"); if (!h || h.dataset.nav) return; h.dataset.nav = 1; still(); const row = $e(":scope>div", h), top = h.classList.contains("top");
    if (!$e("#navb", h)) { const t = document.createElement("template"); t.innerHTML = button; (top && row || h).append(t.content); } const b = $e("#navb", h), gear = $e("#gear", h); b.onclick = open; gear.onclick = () => Settings.open();
    if (top) { h.classList.add("hasbar"); makeBar($e("h1", h)); const s = $e(".search", row), again = () => fit(row); if (s) finder(h, s); again(); new ResizeObserver(again).observe(row); new MutationObserver(again).observe(row, {childList:true}); document.fonts?.ready.then(again); } const look = () => { b.disabled = resting(); gear.disabled = document.body.classList.contains("teach"); }; look(); new MutationObserver(look).observe(document.body, {attributes:true, attributeFilter:["class"]});
  }
  if (document.readyState === "loading") addEventListener("DOMContentLoaded", start); else start();
  return {app:APP, button, move, say, sayAll, start, open, shut, words, groups:GROUPS, pic, keep, leave, still, lively:moves};
})();
