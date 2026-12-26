/* The address of the site for the tools and the tests: {at, old, next, notice} as it stands in learn/lang.js, the one place for it.
     node site.js check     lists every other file that has the old address written into it (tests/moving_test.js does this too) */
const fs = require("fs"), path = require("path"), G = path.join(__dirname, "../.."), LINE = /^window\.SITE = (\{.*\});$/m;
const read = (dir = G) => { const m = LINE.exec(fs.readFileSync(path.join(dir, "learn/lang.js"), "utf8")); if (!m) throw Error("learn/lang.js: no line window.SITE = {...};"); return Function(`return ${m[1]}`)(); };
const write = (dir, o) => { const f = path.join(dir, "learn/lang.js"); fs.writeFileSync(f, fs.readFileSync(f, "utf8").replace(LINE, () => `window.SITE = ${JSON.stringify({ ...read(dir), ...o })};`)); }; // for a copy: another address
const PREVIEW = /<meta property="og:(?:url|image)"[^>]*>/g; // made by previews.js, which reads the address here
function check() { // files of the site that still name the old address themselves
  const old = read().old, bare = old.replace(/^https:\/\/|\/$/g, ""), out = [], walk = d => { for (const e of fs.readdirSync(path.join(G, d), { withFileTypes: true })) { const f = d ? `${d}/${e.name}` : e.name; if (e.isDirectory()) { if (!/^(de|notes|learn\/img)$/.test(f)) walk(f); } else if (/\.(html|js|css|py|txt)$/.test(f) && f !== "learn/lang.js" && fs.readFileSync(path.join(G, f), "utf8").replace(PREVIEW, "").includes(bare)) out.push(f); } }; walk(""); return out;
}
module.exports = { ...read(), read, write, check };
if (require.main === module) { const l = check(); console.log(l.join("\n") || "no other file has the address in it"); process.exitCode = l.length ? 1 : 0; }
