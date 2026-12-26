/* Makes sources.html, the list of all sources and licenses, from what is already there: the "about" text of every map, the photos in learn/data/*-photos.js, the credits below the photos in the introductions and the sources of the clues.
     node sources.js          writes sources.html
     node sources.js check    lists what has no license, exit 1 if the page is out of date (tests/data_check.js does this too)
   The German page is made by translate.js with the same function and the texts in tools/de/pages.txt, "## sources" */
const fs = require("fs"), path = require("path"), vm = require("vm"), G = path.join(__dirname, "../.."), FILE = path.join(G, "sources.html");
const read = f => fs.readFileSync(path.join(G, f), "utf8").replace(/\r\n/g, "\n"), PAGES = fs.readdirSync(G).filter(f => /^learnable-(?!overview).*\.html$/.test(f));
const esc = s => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;"), a = (url, t) => `<a href="${esc(url)}" target="_blank" rel="noopener">${t}</a>`;

/* the sources that many maps use. The number of maps is counted in their texts */
const BIG = [
  ["OpenStreetMap contributors", "https://www.openstreetmap.org/copyright", /openstreetmap\.org/i, "ODbL 1.0", "https://opendatacommons.org/licenses/odbl/1-0/", "roads, borders"],
  ["GeoNames", "https://www.geonames.org", /geonames\.org/, "CC BY 4.0", "https://creativecommons.org/licenses/by/4.0/", "towns"],
  ["geoBoundaries", "https://www.geoboundaries.org", /geoboundaries\.org/, "CC BY 4.0", "https://creativecommons.org/licenses/by/4.0/", "borders"],
  ["Natural Earth", "https://www.naturalearthdata.com", /naturalearthdata\.com/, "public domain", "https://www.naturalearthdata.com/about/terms-of-use/", "countries, rivers, lakes, roads"],
  ["Wikidata", "https://www.wikidata.org", /wikidata\.org/, "CC0", "https://creativecommons.org/publicdomain/zero/1.0/", "capitals, towns"]];

/* {page: {title, about, photos: [{by, url, lic, lu}], none: [picture without a credit], clues: {name: url}}} */
function gather(html = read) {
  return PAGES.map(f => { const h = html(f), w = {}; w.window = w; vm.createContext(w); const en = read(f);
    for (const m of en.matchAll(/<script src="(learn\/data\/[^"?]*)/g)) vm.runInContext(read(m[1]), w);
    const about = [...h.matchAll(/\babout:\s*(?:`([^`]*)`|"((?:[^"\\]|\\.)*)")/g)].map(m => m[1] ?? m[2]).filter(t => /<a |\. /.test(t))[0], photos = [], none = [], clues = {};
    for (const [fig] of en.matchAll(/<figure class="photo[^]*?<\/figure>/g)) { const s = /<small[^>]*>([^]*?)<\/small>/.exec(fig)?.[1], img = /src="([^"?]+)/.exec(fig)?.[1], L = [...(s || "").matchAll(/<a href="([^"]+)"[^>]*>([^<]+)<\/a>/g)].map(m => [m[1], m[2]]); let open = [];
      if (!L.length) { none.push(img); continue; }
      for (const [u, t] of L) if (/creativecommons\.org/.test(u)) { open.forEach(p => { p.lic = t; p.lu = u; }); open = []; } else { const p = {by:t, url:u}; photos.push(p); open.push(p); } // several photos can share the license behind them
      if (open.length && /public domain/i.test(s)) open.forEach(p => { p.lic = "public domain"; }); else open.forEach(p => none.push(p.url)); }
    for (const l of Object.values(w.LEARN_PHOTOS || {})) for (const v of Object.values(l)) for (const p of v) { if (!p.by || !p.lic || !p.url) none.push(p.f); photos.push({...p, by:esc(p.by)}); }
    for (const l of Object.values(w.LEARN_DATA?.layers || {})) for (const v of Object.values(l.items || {})) if (v.src?.[1]) clues[v.src[0].split(":")[0]] ??= v.src[1];
    return {f, title:/<title>([^<]*)/.exec(h)[1].replace(/^(Learnable|Lernkarte:) /, ""), about, photos, none, clues}; }).sort((x, y) => x.title.localeCompare(y.title, "en"));
}

function build(html = read, say = t => t) {
  const all = gather(html), clues = {}; for (const p of all) for (const k in p.clues) clues[k] ??= p.clues[k];
  const count = r => all.filter(p => r.test(p.about || "")).length, photos = all.filter(p => p.photos.length), total = photos.reduce((n, p) => n + p.photos.length, 0);
  const shots = p => { const by = new Map(); for (const x of p.photos) { const k = x.by + "\0" + x.lic; by.has(k) ? by.get(k).push(x) : by.set(k, [x]); }
    return [...by.values()].map(([x, ...more]) => `<li>${a(x.url, x.by)}${more.map((y, i) => " " + a(y.url, i + 2)).join("")}, ${x.lu ? a(x.lu.replace(/^http:/, "https:"), esc(x.lic)) : say("public domain")}</li>`).join("\n"); };
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<!-- made by learn/tools/sources.js, do not edit -->
<title>${say("Sources and licenses: learnable maps")}</title>
<meta name="description" content="${say("Where the maps, data and photos of the learnable maps come from.")}">
<link rel="alternate" hreflang="de" href="de/sources.html">
<script src="learn/lang.js${ver("learn/lang.js")}"></script>
<link rel="icon" href="learn/icon.svg" type="image/svg+xml">
<link rel="stylesheet" href="learn/theme.css${ver("learn/theme.css")}"><link rel="stylesheet" href="learn/overview.css${ver("learn/overview.css")}"><link rel="stylesheet" href="learn/legal.css${ver("learn/legal.css")}">
</head>
<body>
<header class="top"><div>
  <h1>${say("Sources and licenses")}</h1>
  <a class="back" href="learnable-overview.html">${say("← All maps")}</a>
</div></header>
<main class="legal">
<p>${say("Thank you to everybody who shares data and photos. Borders and lines are simplified. Photos are cropped and made smaller.")}</p>
<h2>${say("Used by many maps")}</h2>
<table>
<tr><th>${say("Source")}</th><th>${say("License")}</th><th>${say("Used for")}</th><th>${say("Maps")}</th></tr>
${BIG.map(([n, u, r, l, lu, what]) => `<tr><td>${n === "OpenStreetMap contributors" ? "© " : ""}${a(u, say(n))}</td><td>${a(lu, say(l))}</td><td>${say(what)}</td><td>${count(r)}</td></tr>`).join("\n")}
</table>
<p class="soft small">${say("Some borders in geoBoundaries have the license of the office they come from. It is named below at the map.")}</p>
<h2>${say("Map by map")}</h2>
<div class="list">
${all.filter(p => p.about).map(p => `<details><summary>${p.title}</summary><p>${p.about}</p></details>`).join("\n")}
</div>
<h2>${say("Photos")} (${total})</h2>
<div class="list">
${photos.map(p => `<details><summary>${p.title} (${p.photos.length})</summary><ul>\n${shots(p)}\n</ul></details>`).join("\n")}
</div>
<h2>${say("Clues")}</h2>
<p>${say("Facts about clues are compared with these guides. The exact page is linked below every clue.")}</p>
<p>${Object.keys(clues).sort((x, y) => x.localeCompare(y, "en")).map(k => a(clues[k], esc(k))).join(", ")}</p>
</main>
${foot(say)}
</body>
</html>
`;
}
const ver = f => new RegExp(f.replace(/\./g, "\\.") + "(\\?v=\\d+)").exec(read("imprint.html"))?.[1] || ""; // the numbers of bump.py, as in the other pages
const foot = say => /<footer class="foot">[^]*?<\/footer>/.exec(read("imprint.html"))[0].replace(/>([^<>]*\S[^<>]*)</g, (m, t) => `>${/^\s*/.exec(t)[0]}${say(t.trim())}${/\s*$/.exec(t)[0]}<`);
const check = () => [...gather().flatMap(p => p.about ? [] : [`${p.f}: no text about its sources`]), ...(fs.existsSync(FILE) && read("sources.html") === build() ? [] : ["sources.html is out of date, run learn/tools/sources.js"])];
const open = () => gather().flatMap(p => p.none.map(f => `${p.f}: no author or license for ${f}`));
module.exports = { build, check, open, gather };
if (require.main === module) { if (process.argv[2] === "check") { const bad = check(); console.log([...bad, ...open()].join("\n") || "sources: up to date"); process.exitCode = bad.length ? 1 : 0; } else { fs.writeFileSync(FILE, build()); console.log(`sources.html: ${gather().reduce((n, p) => n + p.photos.length, 0)} photos\n${open().join("\n")}`); } }
