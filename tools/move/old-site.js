/* Makes what the old address serves after the move: one small page for every page there is today, English and German, the pages behind shared links (go/) too. Each hands the progress over and leads to the same page at the new address.
     node tools/move/old-site.js <folder> --page   only moved.html, the page that hands the progress over, and its script. Beside the whole old site while both are online (tools/move/publish-parallel.yml), or alone once nothing else is wanted there (publish-page.yml)
     node tools/move/old-site.js <folder>          run on the last state of the old repository, by its publish workflow (tools/move/publish-old.yml)
   The folder is what gets published. It is never committed. Nothing in the browser of a visitor is deleted, see leave.js */
const fs = require("fs"), path = require("path"), crypto = require("crypto"), ROOT = path.join(__dirname, "../.."), G = path.join(ROOT, "geoguessr"), site = require("../../geoguessr/learn/tools/site.js");
const SKIP = /^(learn\/|notes\/|move\.html$)/; // no pages for visitors

function build(out, addresses = {}, only = false) { // addresses: other ones for a test, only: just the page that hands the progress over
  const S = { ...site.read(), ...addresses }, NEW = S.next, base = new URL(S.old).pathname, read = f => fs.readFileSync(path.join(G, f), "utf8"), esc = s => s.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");
  const walk = d => fs.readdirSync(path.join(G, d), { withFileTypes: true }).flatMap(e => { const f = d ? `${d}/${e.name}` : e.name; return SKIP.test(f + (e.isDirectory() ? "/" : "")) ? [] : e.isDirectory() ? walk(f) : /\.html$/.test(f) ? [f] : []; });
  const put = (f, t) => { f = path.join(out, f); fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, t); };
  const box = { window: {} }; require("vm").runInNewContext(read("learn/catalog.js"), box); const stores = box.window.LEARN_CATALOG.maps.map(m => ({ store: m.store }));
  const js = `/* made by tools/move/old-site.js */\nwindow.SITE = ${JSON.stringify({ old: S.old, next: NEW })}; window.LEARN_CATALOG = ${JSON.stringify({ maps: stores })};\nfunction withSync() {\n${read("learn/sync.js")}\n}\n${fs.readFileSync(path.join(__dirname, "leave.js"), "utf8")}`, v = crypto.createHash("sha1").update(js).digest("hex").slice(0, 8);
  const T = { en: { h: "The learnable maps have moved", a: "Go to the new address" }, de: { h: "Die Lernkarten sind umgezogen", a: "Zur neuen Adresse" } };
  function page(to, lang, o = {}) { // to: the page on the new site
    const url = NEW + to, t = T[lang], src = `${base}leave.js?v=${v}`;
    return `<!DOCTYPE html>\n<html lang="${lang}"><head>\n<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">\n<title>${o.title || t.h}</title>\n${o.head || ""}<link rel="canonical" href="${esc(url)}">\n`
      + `${o.hub ? "" : `<noscript><meta http-equiv="refresh" content="0;url=${esc(url)}"></noscript>\n`}<style>:root{color-scheme:light dark}body{font:16px/1.5 system-ui,sans-serif;max-width:460px;margin:18vh auto 0;padding:0 20px}h1{font-size:25px;line-height:1.2;margin:0 0 8px}button{font:inherit;font-weight:600;padding:8px 14px;border-radius:9px;border:0;background:#1f5fbf;color:#fff;cursor:pointer}[hidden]{display:none}</style>\n`
      + `<script>window.PAGE = ${JSON.stringify({ to, lang, ...(o.hub ? { hub: 1 } : {}), ...(o.lost ? { lost: 1 } : {}) })};</script>\n<script src="${src}"${o.hub ? "" : ` onerror="location.replace('${esc(url)}'${o.lost ? "" : " + location.search + location.hash"})"`}></script>\n`
      + `</head><body>\n<h1>${t.h}</h1>\n<p id="say" role="status"></p>\n<p><button id="do" type="button" hidden></button></p>\n<p><a href="${esc(url)}">${t.a}: ${new URL(NEW).host}</a></p>\n</body></html>\n`;
  }
  const keep = html => (html.match(/<meta (?:name="description"|property="og:[^"]*"|name="twitter:[^"]*")[^>]*>/g) || []).map(m => m.replaceAll(S.old, NEW) + "\n").join(""); // what messengers show for links that are out there already
  const german = h => h.replace("</script>\n<script src", ' try { if (/^de/.test(localStorage.getItem("learn.lang") || navigator.language)) PAGE.lang = document.documentElement.lang = "de"; } catch {}</script>\n<script src'); // one page for both languages
  const pages = only ? [] : walk(""), sub = base.replace(/^\//, "").split("/").slice(1).join("/"); // the repository is the first part of the address, the rest are folders in it
  for (const f of pages) { const html = read(f), lang = /<html lang="(\w+)"/.exec(html)?.[1] === "de" ? "de" : "en"; put(sub + f, page(f === "index.html" ? "learnable-overview.html" : f, lang, { title: /<title>(.*?)<\/title>/.exec(html)?.[1], head: keep(html) })); }
  put(sub + "moved.html", german(page("", "en", { hub: 1, head: '<meta name="robots" content="noindex">\n' })));
  if (!only) put("404.html", german(page("learnable-overview.html", "en", { lost: 1 }))); put(sub + "leave.js", js); put(".nojekyll", ""); return pages;
}
module.exports = { build };
if (require.main === module) { const a = process.argv.slice(2), page = a.includes("--page"), out = a.find(x => !x.startsWith("--")); if (!out) { console.error("node tools/move/old-site.js <folder>"); process.exit(2); } const n = build(path.resolve(out), {}, page).length; console.log(page ? `moved.html hands the progress over to ${site.read().next}` : `${n} pages lead to ${site.read().next}`); }
