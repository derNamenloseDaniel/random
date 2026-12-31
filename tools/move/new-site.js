/* Makes what the new address serves: a copy of geoguessr/ with everything that needs the address of the site. Run by the publish workflow of the new repository (tools/move/publish-new.yml).
     node tools/move/new-site.js <folder>            stops when the imprint has no name and address
     node tools/move/new-site.js <folder> --draft    does not
   It adds the canonical address and the addresses of the other languages to every page, sitemap.xml and robots.txt. All of it follows the one address in geoguessr/learn/lang.js.
   Name, address and email of the imprint come from OWNER_NAME, OWNER_STREET, OWNER_CITY and OWNER_EMAIL (secrets of the repository), so they are in no commit. */
const fs = require("fs"), path = require("path"), G = path.join(__dirname, "../../geoguessr"), site = require("../../geoguessr/learn/tools/site.js");
const AWAY = /^(learn\/tools|notes|README\.md|.*\.md)$/, HIDDEN = /^(move|vietnam-provinces)\.html$|^go\//, HOME = /(^|\/)learnable-overview\.html$/, SAME = { "vietnam-provinces.html": "learnable-provinces-vietnam.html" }; // not published; not in the sitemap; the page that counts instead
const NOINDEX = /<meta name="robots" content="[^"]*noindex/; // never in the sitemap: Google reports it as a mistake
/* What search engines read before any script has run: a title that says what the page is, the name of the site, the way to every quiz. The scripts replace the list on the start page with the cards, so visitors never see it. Only for pages that count themselves */
const SAY = { en: { for: "map and quiz for GeoGuessr", home: "Learnable maps for GeoGuessr", all: "All maps" }, de: { for: "Karte und Quiz für GeoGuessr", home: "Learnable maps für GeoGuessr", all: "Alle Karten" } };
const TITLE = { en: { "learnable-highways-norway.html": "Road numbers of Norway", "learnable-highways-south-africa.html": "Road numbers of South Africa" }, de: { "learnable-highways-norway.html": "Straßennummern Norwegen", "learnable-highways-south-africa.html": "Straßennummern Südafrika" } }; // where the part before the colon is only the country
const catalog = file => { const window = {}; new Function("window", fs.readFileSync(file, "utf8"))(window); return window.LEARN_CATALOG; };
const plainText = s => s.replace(/&quot;/g, '"').replace(/&lt;/g, "<").replace(/&#39;/g, "'").replace(/&amp;/g, "&"), meta = (h, k) => plainText(new RegExp(`<meta (?:name|property)="${k}" content="([^"]*)"`).exec(h)?.[1] || "");
const ld = o => `<script type="application/ld+json">${JSON.stringify(o).replace(/</g, "\\u003c")}</script>\n`;
function found(h, { page, lang, C, url, esc, start }) {
  const S = SAY[lang], m = C.maps.find(m => m.page === page), text = meta(h, "description"), link = m => `<a href="${esc(m.page)}">${esc(m.country)}: ${esc(m.topic)}</a>`; if (!S || !start && !m) return h;
  if (start) {
    h = h.replace(/(<a class="brand" id="home"[^>]*>)<\/a>/, (_, a) => `${a}${esc(S.home)}</a>`).replace(/<div id="sections">/, a => `${a}<nav hidden>${C.categories.map(c => { const l = C.maps.filter(m => m.cat === c.id); return l.length ? `<h2>${esc(c.title)}</h2><p>${esc(c.what)}</p><ul>${l.map(m => `<li>${link(m)}</li>`).join("")}</ul>` : ""; }).join("")}</nav>`);
    return h.replace("</head>", () => ld({ "@context": "https://schema.org", "@type": "WebSite", name: "Learnable maps", alternateName: [S.home, "learnablemaps.com"].filter((x, i, a) => a.indexOf(x) === i), url, description: text, inLanguage: lang }) + "</head>");
  }
  const old = plainText(/<title>([^<]*)/.exec(h)[1]), name = TITLE[lang][page] || (m.modes.length > 1 ? old.replace(/: .*$/, "") : old), home = url.replace(/[^/]*$/, ""), more = C.maps.filter(x => x !== m && (x.country === m.country || x.cat === m.cat));
  h = h.replace(/<title>[^<]*/, () => `<title>${esc(`${name}: ${S.for}`)}`).replace(/<noscript>([^<]*)<\/noscript>/, (_, a) => `<noscript><h1>${esc(name)}</h1><p>${esc(text)}</p><p>${a}</p><p><a href="./">${esc(S.all)}</a></p><ul>${more.map(x => `<li>${link(x)}</li>`).join("")}</ul></noscript>`);
  return h.replace("</head>", () => ld({ "@context": "https://schema.org", "@graph": [{ "@type": "LearningResource", name, description: text, url, inLanguage: lang, image: meta(h, "og:image"), learningResourceType: "Quiz", isAccessibleForFree: true, isPartOf: { "@type": "WebSite", name: "Learnable maps", url: home } }, { "@type": "BreadcrumbList", itemListElement: [{ "@type": "ListItem", position: 1, name: S.home, item: home }, { "@type": "ListItem", position: 2, name }] }] }) + "</head>");
}

/* the page that counts for one that only repeats it: a view (world-side.html, made by previews.js, says it in data-page) and an old shared link (go/world-side.html leads to a view). Read before anything is changed */
const original = (f, read) => { const h = read(f), dir = path.posix.dirname(f), page = /<html[^>]* data-page="([^"]+)" data-view=/.exec(h)?.[1] || NOINDEX.test(h) && /<html[^>]* data-page="([^"]+)"/.exec(h)?.[1] /* daily.html, party.html: short addresses */, to = /^go\//.test(f) && /location\.replace\("([^"]+)"/.exec(h)?.[1]; return page ? path.posix.join(dir, page) : to ? original(path.posix.join(dir, to), read) : SAME[f] || f.replace(HOME, "$1index.html"); };
const OWNER = { "[NAME]": "OWNER_NAME", "[STREET AND NUMBER]": "OWNER_STREET", "[POSTAL CODE AND CITY]": "OWNER_CITY", "[EMAIL]": "OWNER_EMAIL" };

const lost = (at, esc) => `<!DOCTYPE html>
<html lang="en"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex">
<title>Page not found · Learnable maps</title>
<link rel="icon" href="${esc(at)}learn/icon.svg" type="image/svg+xml">
<style>body{margin:0;min-height:100vh;display:grid;place-items:center;background:#1a1333;color:#fff;font:17px/1.5 system-ui,sans-serif;text-align:center}main{padding:24px}h1{margin:0 0 20px;font-size:30px;font-style:italic;line-height:1.2}a{display:inline-block;padding:12px 26px;border-radius:99px;background:#6cb928;color:#10240a;font-weight:800;text-decoration:none}a:focus-visible{outline:3px solid #ffd84d;outline-offset:3px}</style>
</head><body><main><h1>This page does not exist</h1><p><a href="${esc(at)}">All maps</a></p></main>
<script>try { if (/^\\/de\\//.test(location.pathname) || /^de/.test(localStorage.getItem("learn.lang") || navigator.language)) { document.documentElement.lang = "de"; document.title = "Seite nicht gefunden · Learnable maps"; document.querySelector("h1").textContent = "Diese Seite gibt es nicht"; const a = document.querySelector("a"); a.textContent = "Alle Karten"; a.href = "${esc(at)}de/"; } } catch {}</script>
</body></html>
`;
function build(out, { at, old, draft, files = {}, env = process.env } = {}) { // for a test: at, old: other addresses, files: {path: text} instead of what is in geoguessr/
  const esc = s => String(s).replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;"), rel = p => path.relative(G, p).split(path.sep).join("/");
  fs.cpSync(G, out, { recursive: true, filter: p => !AWAY.test(rel(p)) }); if (at || old) site.write(out, { ...(at ? { at } : {}), ...(old ? { old } : {}) });
  for (const f in files) { const p = path.join(out, f); fs.mkdirSync(path.dirname(p), { recursive: true }); fs.writeFileSync(p, files[f]); }
  const S = site.read(out), pages = [], bad = []; if (S.at === S.old) throw Error("this is still the old address, change `at` in learn/lang.js");
  const walk = d => { for (const e of fs.readdirSync(path.join(out, d), { withFileTypes: true })) { const f = d ? `${d}/${e.name}` : e.name; if (e.isDirectory()) { if (!/^learn$|^de\/learn$/.test(f)) walk(f); } else if (/\.html$/.test(f)) pages.push(f); } }; walk("");
  const LANGS = ["en", ...fs.readdirSync(out, { withFileTypes: true }).filter(e => e.isDirectory() && /^[a-z]{2}$/.test(e.name) && fs.existsSync(path.join(out, e.name, "learnable-overview.html"))).map(e => e.name)].filter((l, i, a) => a.indexOf(l) === i && l !== "go"), at2 = (l, f) => (l === "en" ? "" : l + "/") + f;
  /* the start page has the shortest address: / and /de/. The same page once more as index.html, data-page says its name to the scripts (LEARN_PAGE). On Cloudflare the long address leads there (tools/cloudflare/) */
  for (const l of LANGS) { const f = at2(l, "index.html"), h = fs.readFileSync(path.join(out, at2(l, "learnable-overview.html")), "utf8"); fs.writeFileSync(path.join(out, f), h.replace("<html", '<html data-page="learnable-overview.html"').replaceAll('href="learnable-overview.html"', 'href="./"')); if (!pages.includes(f)) pages.push(f); }
  const url = f => S.at + f.replace(/(^|\/)index\.html$/, "$1");
  const plain = f => f.replace(/^[a-z]{2}\/(?=[^/]+$)/, m => LANGS.includes(m.slice(0, 2)) ? "" : m), others = f => { const p = plain(f); return LANGS.filter(l => pages.includes(at2(l, p))).map(l => [l, url(at2(l, p))]); };
  const counts = Object.fromEntries(pages.map(f => [f, original(f, f => fs.readFileSync(path.join(out, f), "utf8"))])); for (const f in counts) if (!pages.includes(counts[f])) throw Error(`${f}: ${counts[f]} is not there`);
  const catalogs = {}, closed = new Set();
  for (const f of pages) {
    const file = path.join(out, f); let h = fs.readFileSync(file, "utf8"); if (f === "move.html") continue; const l = others(f), hide = HIDDEN.test(f) || counts[f] !== f;
    const tags = `<link rel="canonical" href="${esc(url(counts[f]))}">` + (hide || l.length < 2 ? "" : [...l, ["x-default", l[0][1]]].map(([a, u]) => `<link rel="alternate" hreflang="${a}" href="${esc(u)}">`).join(""));
    h = h.replace(/<link rel="(?:canonical|alternate" hreflang="[^"]*)"[^>]*>\n?/g, ""); h = h.replace(/<title>/, () => tags + "\n<title>").replace(/(property="og:url" content="[^"]*)learnable-overview\.html"/, '$1"');
    if (hide && counts[f] !== f && !/^go\//.test(f)) h = h.replace(/<meta name="robots" content="noindex">\n?/, ""); // the canonical address says it all. With noindex what links to a view would count for nothing
    if (!hide && !NOINDEX.test(h)) { const p = plain(f), lang = f === p ? "en" : f.slice(0, 2); h = found(h, { page: p, lang, C: catalogs[lang] ||= catalog(path.join(out, lang === "en" ? "" : lang, "learn", "catalog.js")), url: url(f), esc, start: p === "index.html" }); }
    for (const [k, v] of Object.entries(OWNER)) if (h.includes(k)) { if (env[v]) h = h.replaceAll(k, () => esc(env[v]).replace("@", "&#64;")); else bad.push(`${f}: ${k} is empty, set ${v}`); }
    if (NOINDEX.test(h)) closed.add(f); if (h.includes(S.old)) bad.push(`${f}: still names the old address`); fs.writeFileSync(file, h);
  }
  const listed = pages.filter(f => !HIDDEN.test(f) && counts[f] === f && !closed.has(f)).sort();
  fs.writeFileSync(path.join(out, "sitemap.xml"), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n${listed.map(f => `<url><loc>${esc(url(f))}</loc>${others(f).map(([l, u]) => `<xhtml:link rel="alternate" hreflang="${l}" href="${esc(u)}"/>`).join("")}</url>`).join("\n")}\n</urlset>\n`);
  fs.writeFileSync(path.join(out, "robots.txt"), `User-agent: *\nAllow: /\n\nSitemap: ${S.at}sitemap.xml\n`); fs.writeFileSync(path.join(out, ".nojekyll"), "");
  fs.writeFileSync(path.join(out, "404.html"), lost(S.at, esc)); // a wrong address
  if (bad.length && !draft) throw Error(bad.join("\n")); return { pages, listed, bad };
}
module.exports = { build };
if (require.main === module) try { const a = process.argv.slice(2), out = a.find(x => !x.startsWith("--")); if (!out) throw Error("node tools/move/new-site.js <folder>"); const r = build(path.resolve(out), { draft: a.includes("--draft") }); console.log(`${r.pages.length} pages for ${site.read().at}, ${r.listed.length} in the sitemap${r.bad.length ? "\n" + r.bad.join("\n") : ""}`); } catch (e) { console.error(e.message); process.exit(1); }
