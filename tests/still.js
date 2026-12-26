/* Waits at least ms, then until the page is still: two frames have been drawn and no transition or animation runs any more (those without an end do not count).
   A slow machine is late with frames, so a fixed time alone catches a color or a size half way. After 4 seconds it goes on anyway, the check then says what is wrong. */
module.exports = async (p, ms = 0) => {
  await new Promise(r => setTimeout(r, ms));
  await p.evaluate(() => new Promise(done => {
    const end = performance.now() + 4000, runs = a => a.playState === "running" && Number.isFinite(a.effect?.getComputedTiming().endTime ?? 0); let calm = 0;
    const look = () => { calm = document.getAnimations().some(runs) ? 0 : calm + 1; if (calm > 1 || performance.now() > end) done(); else requestAnimationFrame(look); }; requestAnimationFrame(look); setTimeout(done, 4500);
  })).catch(e => { if (!/context was destroyed|detached/i.test(e.message)) throw e; }); // the page has gone on to another address
};
