/* The store of sync/ on this computer, for tests with several devices. start(given): the address, end(): stops it and deletes what it has kept */
const path = require("path"), fs = require("fs"), os = require("os"), { spawn, execSync } = require("child_process"), sleep = ms => new Promise(r => setTimeout(r, ms)); let server = null, dir = null;
async function start() {
  const port = 8700 + Math.floor(Math.random() * 90), at = `http://127.0.0.1:${port}`; dir = fs.mkdtempSync(path.join(os.tmpdir(), "sync-"));
  server = spawn(`npx -y wrangler@4.177.0 dev --config "${path.join(__dirname, "../sync/wrangler.jsonc")}" --ip 127.0.0.1 --port ${port} --inspector-port ${port + 200} --persist-to "${dir}" --var LOCAL:1 --show-interactive-dev-session=false`, { shell: true, cwd: dir, detached: process.platform !== "win32", env: { ...process.env, WRANGLER_SEND_METRICS: "false", WRANGLER_HIDE_BANNER: "true", CI: "1" } });
  let log = ""; server.stdout.on("data", d => log += d); server.stderr.on("data", d => log += d);
  for (let i = 0; i < 180; i++) { try { if ((await (await fetch(at + "/x")).json()).error) return at; } catch {} await sleep(500); } throw Error("the store did not start: " + log.slice(-600));
}
function end() { if (server) try { if (process.platform === "win32") execSync(`powershell -NoProfile -Command "function K($i){Get-CimInstance Win32_Process -Filter \\"ParentProcessId=$i\\"|%{K $_.ProcessId};Stop-Process -Id $i -Force -ErrorAction SilentlyContinue};K ${server.pid}"`, { stdio: "ignore" }); else process.kill(-server.pid); } catch {} try { if (dir) fs.rmSync(dir, { recursive: true, force: true, maxRetries: 5 }); } catch {} }
module.exports = { start, end };
