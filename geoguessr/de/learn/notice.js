/* made by learn/tools/translate.js from learn/notice.js and learn/tools/de/, do not edit */
/* The old site says that it is going to move. Loaded by lang.js on every page while SITE.notice is true there, shown on the start page only, until somebody closes it. At the bottom and above the page: nothing moves because of it */
"use strict";
(() => {
  let seen = 0; try { seen = localStorage.getItem("learn.notice"); } catch {} if (seen || !/^learnable-overview/.test(location.pathname.split("/").pop())) return;
  const e = document.createElement("div"); e.id = "moving"; e.setAttribute("role", "status"); e.innerHTML = `<span><b>Wir ziehen bald um: ${new URL(SITE.next).host}.</b> Dein Fortschritt zieht mit um.</span><button type="button" aria-label="Schließen">×</button>`;
  e.querySelector("button").onclick = () => { e.remove(); try { localStorage.setItem("learn.notice", "1"); } catch {} }; document.body.append(e);
})();
