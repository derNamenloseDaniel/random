/* The pages from a small server instead of file://. A browser on Linux sometimes loses with file:// what a page has saved right before it goes on to the next one,
   over http it never does. For tests about what is remembered. Another address, for example the published pages, stays as it is. */
const fs = require("fs"), path = require("path"), { fileURLToPath } = require("url");
const TYPE = { html: "text/html; charset=utf-8", js: "text/javascript; charset=utf-8", css: "text/css; charset=utf-8", svg: "image/svg+xml", json: "application/json", webmanifest: "application/manifest+json", png: "image/png", jpg: "image/jpeg", webp: "image/webp", mp3: "audio/mpeg" };
module.exports = from => new Promise(done => {
  if (!/^file:/.test(from)) return done(from); const dir = path.normalize(fileURLToPath(from));
  const s = require("http").createServer((q, r) => { const f = path.join(dir, path.normalize(decodeURIComponent(q.url.split("?")[0]))); if (!f.startsWith(dir)) return r.writeHead(403).end(); fs.readFile(f, (e, d) => e ? r.writeHead(404).end() : r.writeHead(200, { "Content-Type": TYPE[f.split(".").pop()] || "application/octet-stream" }).end(d)); });
  s.listen(0, "127.0.0.1", () => { s.unref(); done(`http://127.0.0.1:${s.address().port}/`); });
});
