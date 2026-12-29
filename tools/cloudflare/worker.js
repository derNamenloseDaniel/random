/* learnablemaps.com on Cloudflare. Files are sent by Cloudflare itself, this only answers what is no file: the same as GitHub Pages did.
   /        index.html        /world   world.html        everything else   404.html
   The start page has one address in each language: /learnable-overview.html, /index.html -> /        /de/learnable-overview.html, /de -> /de/ */
const HEAD = { "Access-Control-Allow-Origin": "*", "Cache-Control": "public, max-age=600" };
/* A shared result of the quiz of the day, ?day=2026-12-28&got=12: the preview shows these points (learn/tools/daily_previews.py). Everything else about the page stays */
const DAILY = /^\/((?:[a-z]{2}\/)?)(?:learnable-)?daily\.html$/;
const result = (r, lang, got, origin) => new HTMLRewriter().on('meta[property="og:image"],meta[name="twitter:image"]', { element: e => { e.setAttribute("content", `${origin}/learn/preview/${lang}/daily-${got}.jpg`); } })
  .on('meta[property="og:title"],meta[property="og:image:alt"],meta[name="twitter:title"]', { element: e => { e.setAttribute("content", lang === "de" ? `Quiz des Tages: ${got} von 30 Punkten` : `Quiz of the day: ${got} of 30 points`); } }).transform(r);
export default {
  async fetch(request, env) {
    const u = new URL(request.url), path = u.pathname, get = p => env.ASSETS.fetch(new URL(p, u)); // only the file: the answer to a request for a part of it would be another one
    if (!/^(GET|HEAD)$/.test(request.method)) return new Response("", { status: 405, headers: { Allow: "GET, HEAD" } });
    const home = /^\/((?:[a-z]{2}\/)?)(?:learnable-overview|index)(?:\.html)?$/.exec(path)?.[1] ?? (/^\/[a-z]{2}$/.test(path) && (await get(path + "/index.html")).status === 200 ? path.slice(1) + "/" : null);
    if (home !== null) return new Response(null, { status: 301, headers: { ...HEAD, Location: `${u.origin}/${home}${u.search}` } }); // what stands behind # the browser keeps by itself
    const file = path.endsWith("/") ? path + "index.html" : /\.[a-z0-9]+$/i.test(path) ? "" : path + ".html", r = file && await get(file), found = r && r.status === 200;
    const day = DAILY.exec(path); if (day) { // the only files that come here first, see run_worker_first in publish.sh
      const got = u.searchParams.get("got") || "", lang = day[1].slice(0, 2) || "en", p = await get(path), page = new Response(request.method === "HEAD" ? null : p.body, { status: p.status, headers: { ...HEAD, "Content-Type": "text/html; charset=utf-8" } });
      return p.status === 200 && /^(en|de)$/.test(lang) && /^([12]?\d|30)$/.test(got) ? result(page, lang, got, u.origin) : page;
    }
    return new Response(request.method === "HEAD" ? null : (found ? r : await get("/404.html")).body, { status: found ? 200 : 404, headers: { ...HEAD, "Content-Type": "text/html; charset=utf-8" } });
  },
};
