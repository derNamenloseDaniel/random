#!/usr/bin/env bash
# Publishes the site on Cloudflare: bash tools/cloudflare/publish.sh <empty folder> [trial]
#   trial   only at https://learnable-maps-trial.<account>.workers.dev, visitors notice nothing
# Needs a login (npx wrangler login) and OWNER_NAME, OWNER_STREET, OWNER_CITY and OWNER_EMAIL for the imprint. In the repository learnable-maps, there lang.js names the new address.
set -euo pipefail
cd "$(dirname "$0")/../.."; out=$1; rm -rf "$out/site"; mkdir -p "$out/site"
node tools/move/new-site.js "$out/site"; rm -f "$out/site/.nojekyll"; find "$out/site" -name learnable-overview.html -delete # what is no file is answered by worker.js: it leads to / and /de/
 node -e 'const fs=require("fs"),p=require("path"),go=d=>{for(const e of fs.readdirSync(d,{withFileTypes:true})){const f=p.join(d,e.name);if(e.isDirectory())go(f);else if(/\.(html|js|css|svg|json|txt|xml|webmanifest)$/.test(f)){const b=fs.readFileSync(f);if(b.includes("\r\n"))fs.writeFileSync(f,b.toString("latin1").replace(/\r\n/g,"\n"),"latin1")}}};go(process.argv[1])' "$out/site" # a checkout on Windows has other line ends
cp tools/cloudflare/worker.js "$out/worker.js"
printf '/*\n  Access-Control-Allow-Origin: *\n  Cache-Control: public, max-age=600\n' > "$out/site/_headers"
if [ "${2:-}" = trial ]; then name=learnable-maps-trial; where='"workers_dev": true'; else name=learnable-maps; where='"workers_dev": false, "routes": [{ "pattern": "learnablemaps.com/*", "zone_name": "learnablemaps.com" }]'; fi # one address only: progress lies in the browser, for each address apart
cat > "$out/wrangler.jsonc" <<J
{ "name": "$name", "main": "worker.js", "compatibility_date": "2026-12-01", "preview_urls": false, $where,
  "assets": { "directory": "site", "binding": "ASSETS", "html_handling": "none", "not_found_handling": "none", "run_worker_first": ["/daily.html", "/learnable-daily.html", "/de/daily.html", "/de/learnable-daily.html"] } }
J
cd "$out"; WRANGLER_SEND_METRICS=false npx -y wrangler@4.177.0 deploy
