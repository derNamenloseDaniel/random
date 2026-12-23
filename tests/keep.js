/* The test browser on GitHub sometimes loses its localStorage on a reload, or comes back with an older one. This is told apart from a page that forgets something:
   the storage is already different from before the reload when the new document starts, before any script of the page has run.
   Only then the old content is put back and the page is loaded once more, with a note in the output. */
module.exports = async p => {
  await p.evaluateOnNewDocument(() => { try { window.keptAtStart = {...localStorage}; } catch { /* no storage here */ } });
  const reload = p.reload.bind(p);
  p.reload = async (...a) => {
    const before = await p.evaluate(() => { try { return {...localStorage}; } catch { return {}; } }), r = await reload(...a);
    if (!Object.keys(before).length || await p.evaluate(b => { const a = window.keptAtStart; return !a || Object.keys(b).every(k => a[k] === b[k]); }, before)) return r;
    console.log("note: the test browser lost its storage on the reload, put back and loaded again");
    const s = await p.evaluateOnNewDocument(o => { for (const k in o) localStorage.setItem(k, o[k]); }, before);
    try { return await reload(...a); } finally { await p.removeScriptToEvaluateOnNewDocument(s.identifier); }
  };
};
