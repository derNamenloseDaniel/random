// Search results: the mouse selects like the arrow keys, only one entry stands out, and a resting mouse changes nothing. node pointer_test.js <puppeteer> <base url> <outdir>
const pp = require(process.argv[2]), base = process.argv[3], out = process.argv[4], sleep = ms => new Promise(r => setTimeout(r, ms));
let fails = 0; const ok = (c, m) => { console.log((c ? "ok   " : "FAIL ") + m); if (!c) fails++; };
(async () => {
  const br = await pp.launch(require("./browser.js"));
  const one = async (page, input, text) => {
    const p = await br.newPage(), errs = [], n = page.replace(/learnable-|\.html/g, ""); p.on("pageerror", e => errs.push(e.message)); await p.setViewport({width:1366, height:840}); await p.goto(base + page); await sleep(400);
    const at = i => p.evaluate(i => { const r = document.querySelectorAll("#hits [role=option]")[i].getBoundingClientRect(); return [r.x + 60, r.y + r.height / 2]; }, i), look = () => p.evaluate(() => { const l = [...document.querySelectorAll("#hits [role=option]")], bg = e => getComputedStyle(e).backgroundColor, on = l.map((e, i) => [bg(e), bg(e.firstElementChild)].some(c => c === getComputedStyle(document.body).getPropertyValue("--probe") || c !== "rgba(0, 0, 0, 0)" && !/^b$/i.test(e.firstElementChild.tagName) || bg(e) !== "rgba(0, 0, 0, 0)") ? i : -1).filter(i => i >= 0); return {sel:l.findIndex(e => e.getAttribute("aria-selected") === "true"), on:on.join(), act:document.activeElement.getAttribute("aria-activedescendant"), info:document.querySelector("#info")?.innerText.slice(0, 40) || ""}; });
    await p.click(input); await p.type(input, text); await sleep(150); const a = await look(), k = await p.$$eval("#hits [role=option]", l => l.length); ok(k >= 3 && a.sel === 0 && a.on === "0", `${n}: ${k} results, the first is selected ${JSON.stringify(a)}`);
    await p.mouse.move(...await at(2)); await sleep(120); const b = await look(); ok(b.sel === 2 && b.on === "2" && b.act === "h2", `${n}: the mouse selects, only one stands out ${JSON.stringify(b)}`); await p.screenshot({path:`${out}/pointer_${n}.png`});
    await p.keyboard.press("ArrowUp"); await sleep(250); const c = await look(); ok(c.sel === 1 && c.on === "1", `${n}: the arrows go on from there, the resting mouse does not take it back ${JSON.stringify(c)}`);
    await p.mouse.move(...await at(0)); await sleep(120); const d = await look(); ok(d.sel === 0 && d.on === "0" && (!a.info || d.info === a.info && b.info !== a.info), `${n}: the place below follows ${JSON.stringify([b.info, d.info])}`);
    await p.mouse.move(700, 700); await sleep(80); ok((await look()).sel === 0, n + ": it stays selected when the mouse leaves"); ok(!errs.length, `${n}: no errors ${errs}`); await p.close();
  };
  await Promise.all([one("learnable-provinces-vietnam.html", "#find", "vinh"), one("learnable-overview.html", "#q", "phone"), one("learnable-states-usa.html", "#find", "new")].map(j => j.catch(e => ok(false, "stopped: " + e.message.slice(0, 300)))));
  await br.close(); console.log(fails ? fails + " FAILED" : "ALL PASSED"); process.exit(fails ? 1 : 0);
})();
