/* The old site says that it is going to move. Loaded by lang.js on every page while SITE.notice is true there, shown on the start page only, until somebody closes it. At the bottom and above the page: nothing moves because of it */
"use strict";
(() => {
  let seen = 0; try { seen = localStorage.getItem("learn.notice"); } catch {} if (seen || !/^learnable-overview/.test(location.pathname.split("/").pop())) return;
  if (!document.querySelector('link[href*="legal.css"]')) { const l = document.createElement("link"); l.rel = "stylesheet"; l.href = "learn/legal.css"; document.head.append(l); }
  const e = document.createElement("div"); e.id = "moving"; e.setAttribute("role", "status"); e.innerHTML = `<span><b>We are moving to ${new URL(SITE.next).host}.</b> Your progress comes along.</span><button type="button" aria-label="Close">×</button>`;
  e.querySelector("button").onclick = () => { e.remove(); try { localStorage.setItem("learn.notice", "1"); } catch {} }; document.body.append(e);
})();
