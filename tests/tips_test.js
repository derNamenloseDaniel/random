// Tooltips: our own bubble instead of the one of the browser, on free space, never on text or buttons. node tips_test.js <puppeteer> <base url> <outdir>
const pp = require(process.argv[2]), base = process.argv[3], out = process.argv[4], z = ms => new Promise(r => setTimeout(r, ms)); let fails = 0; const ok = (c, m) => { console.log((c ? "ok   " : "FAIL ") + m); if (!c) fails++; };
const AR = "learnable-phone-codes-argentina.html", US = "learnable-states-usa.html", OV = "learnable-overview.html";
(async () => {
  const br = await pp.launch(require("./browser.js"));
  const look = p => p.evaluate(() => { // the bubble and what is below it
    const t = document.querySelector("#bubble"); if (!t?.matches(":popover-open") || t.style.visibility) return null;
    const b = t.getBoundingClientRect(), hit = [], cut = r => Math.min(b.right, r.right) - Math.max(b.left, r.left) > 1 && Math.min(b.bottom, r.bottom) - Math.max(b.top, r.top) > 1;
    const seen = e => { const r = e.getBoundingClientRect(), x = Math.max(r.left, Math.min(r.right - 1, (b.left + b.right) / 2)), y = Math.max(r.top, Math.min(r.bottom - 1, (b.top + b.bottom) / 2)), top = document.elementFromPoint(x, y); return !!top && (e.contains(top) || top.contains(e)); };
    for (const e of document.querySelectorAll("a,button,input,summary,select")) if (e.checkVisibility() && cut(e.getBoundingClientRect()) && seen(e)) hit.push(e.tagName + " " + (e.innerText || e.title || e.id).slice(0, 24));
    const w = document.createTreeWalker(document.body, 4);
    for (let n; n = w.nextNode();) { const e = n.parentElement; if (!n.data.trim() || e.closest("#bubble,svg,script,style") || !e.checkVisibility({visibilityProperty:true, opacityProperty:true})) continue; const r = document.createRange(); r.selectNodeContents(n); if ([...r.getClientRects()].some(cut) && seen(e)) hit.push("text " + n.data.trim().slice(0, 24)); }
    return {x:b.left, y:b.top, w:b.width, text:t.innerText.replace(/\s+/g, " ").trim(), hit:[...new Set(hit)], inside:b.left >= 0 && b.top >= 0 && b.right <= innerWidth && b.bottom <= innerHeight};
  });
  const page = async (f, name, before, w = 1366, h = 860) => {
    const p = await (await br.createBrowserContext()).newPage(), er = [], bad = [], seen = new Set(); let n = 0;
    p.on("pageerror", e => er.push(e.message)); await p.setViewport({width:w, height:h}); await p.goto(base + f); await z(450); if (before) { await p.evaluate(before); await z(450); }
    for (const e of await p.$$("[title]")) {
      if (await e.evaluate(e => { if (!e.isConnected || !e.checkVisibility()) return false; const r = e.getBoundingClientRect(); if (r.top >= 0 && r.bottom <= innerHeight) return false; e.scrollIntoView({block:"nearest"}); return true; })) await z(120);
      const i = await e.evaluate(e => {
        if (!e.isConnected || !e.checkVisibility()) return null; const r = e.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2, t = document.elementFromPoint(x, y);
        return t && t.closest("[title]") === e ? {x, y, end:r.bottom, up:!!e.closest("body>header") && r.bottom <= e.closest("body>header").getBoundingClientRect().bottom + 2, title:e.title, same:e.innerText?.trim() === e.title, kind:e.className + e.tagName} : null; });
      if (!i || n > 22 || seen.has(i.kind) && seen.has(i.kind + Math.round(i.y / 40))) continue; seen.add(i.kind).add(i.kind + Math.round(i.y / 40)); n++;
      await p.mouse.move(i.x, i.y); await z(620); const b = await look(p); if (await e.evaluate(e => e.hasAttribute("title"))) bad.push(`${i.title}: the browser shows its own`);
      if (i.same) { if (b) bad.push(i.title + ": says what is there already"); } else if (!b) bad.push(i.title + ": no bubble"); else {
        if (b.text !== i.title.replace(/ \((\w+)\)$/, " $1")) bad.push(`${i.title}: says ${b.text}`); if (i.up) { const mid = Math.max(6, Math.min(w - 6 - b.w, i.x - b.w / 2)); if (Math.abs(b.y - i.end - 9) > 2 || Math.abs(b.x - mid) > 20) bad.push(`${i.title}: not right below its button ${Math.round(b.x - mid)},${Math.round(b.y - i.end)}`); if (b.hit.some(t => !t.startsWith("text") && !/Save for later|^[AB]\w* Play$/.test(t) /* right below the header, clicks go through */)) bad.push(`${i.title}: covers ${b.hit}`); } else if (b.hit.length) bad.push(`${i.title}: covers ${b.hit.slice(0, 3)}`); if (!b.inside) bad.push(i.title + ": cut off"); }
      if (n === 3) await p.screenshot({path:`${out}/tips_${name}.png`});
      await p.mouse.move(w / 2, h - 3); await z(60); if (await look(p)) bad.push(i.title + ": stays"); if (!await e.evaluate((e, t) => !e.isConnected || e.title === t, i.title)) bad.push(i.title + ": title is not back");
    }
    ok(n && !bad.length, `${name}: ${n} tooltips on free space ${bad.slice(0, 6).join(" | ")}`); ok(!er.length, `${name}: no errors ${er.slice(0, 2)}`); await p.close();
  };
  const click = async () => { // a click takes it away
    const p = await (await br.createBrowserContext()).newPage(); await p.setViewport({width:1366, height:860}); await p.goto(base + AR + "?mode=3"); await z(450);
    const e = await p.$("#vMap"), at = await e.evaluate(e => { const r = e.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; });
    await p.mouse.move(...at); await z(200); await p.mouse.down(); await p.mouse.up(); await z(900); ok(!await look(p), "no tooltip after a click"); ok(!await p.evaluate(at => document.elementFromPoint(...at).closest("[title]")?.title, at), "and none of the browser");
    await p.mouse.move(at[0] + 500, at[1] - 200); await z(80); await p.mouse.move(...at); await z(700); const b = await look(p); ok(b && !b.hit.length, "back on it: on free space " + JSON.stringify(b)); await p.screenshot({path:out + "/tips_click.png"});
    await p.keyboard.press("Shift"); await z(80); ok(!await look(p), "a key takes it away"); await p.close();
  };
  const jobs = [
    () => page(AR + "?mode=3", "argentina", () => [...document.querySelectorAll("#panel button")].find(e => e.innerText.trim() === "33").click()), () => page(AR + "?mode=3", "argentina_lesson", () => document.querySelector("#learn").click()),
    () => page(US, "usa", () => { document.querySelectorAll("#panel details").forEach(e => { e.open = true; }); pin("TX"); }), () => page(US, "usa_lesson", () => document.querySelector("#learn").click()),
    () => page(OV, "overview"), () => page(OV, "profile", () => document.querySelector("#me").click()), () => page("learnable-highways-usa.html", "narrow", null, 1000, 640), click];
  await Promise.all([0, 1, 2, 3].map(async () => { for (let j; j = jobs.shift();) await j().catch(e => ok(false, "stopped: " + e.message.slice(0, 300))); }));
  await br.close(); console.log(fails ? fails + " FAILED" : "ALL PASSED"); process.exit(fails ? 1 : 0);
})();
