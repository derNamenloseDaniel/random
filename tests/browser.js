/* Which browser the tests start. The normal Chrome and Edge open a real, empty window per page even when headless: on Windows
   they all show up in Alt+Tab. chrome-headless-shell has no windows at all, so it is taken if it is there:
   npx @puppeteer/browsers install chrome-headless-shell@stable --path <home>/.cache/puppeteer
   CHROME=<path> chooses another browser (GitHub does that). */
const fs = require("fs"), path = require("path"), os = require("os");
const root = path.join(os.homedir(), ".cache", "puppeteer", "chrome-headless-shell"), exe = process.platform === "win32" ? "chrome-headless-shell.exe" : "chrome-headless-shell";
function shell() {
  const found = !fs.existsSync(root) ? [] : fs.readdirSync(root).flatMap(v => fs.readdirSync(path.join(root, v)).map(d => path.join(root, v, d, exe))).filter(f => fs.existsSync(f));
  return found.sort((a, b) => a.localeCompare(b, "en", {numeric:true})).at(-1);
}
const own = process.env.CHROME ? null : shell();
module.exports = {executablePath:process.env.CHROME || own || "C:/Program Files/Google/Chrome/Application/chrome.exe", headless:own ? "shell" : true, args:["--host-resolver-rules=MAP learnable-maps-sync.animekalender.workers.dev ~NOTFOUND" /* no test ever reaches the real store: each starts its own, see window.SYNC_API */, "--lang=en-US", "--accept-lang=en-US,en", ...(process.env.CHROME_ARGS || "").split(" ").filter(Boolean), ...(process.platform === "linux" ? ["--blink-settings=primaryHoverType=2,availableHoverTypes=2,primaryPointerType=4,availablePointerTypes=4"] : []), /* a server has no mouse, so (hover:hover) would be false there and nothing would open when it is pointed at. A page that is opened as a phone still has none */ ...own ? [] : ["--disable-features=CalculateNativeWinOcclusion"]]}; // the pages open in the language of the browser
require("./language.js"); // reads every page: nothing English on a German one
