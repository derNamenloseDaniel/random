/* made by learn/tools/translate.js from learn/unseen.js and learn/tools/de/, do not edit */
/* What is new: a quiz nobody has opened here yet says "New", and so does everything that leads to it: the country, the topic, the list, the menu. It goes away once the quiz was opened, above it once nothing below is new any more.
     Unseen.of(map): is this map new, or something in it?  Unseen.view(map, id): a view that came later than its map  Unseen.any(test)  Unseen.page(address)
     Unseen.flag(on)  the word "New" as HTML, Unseen.dot(on)  a dot where there is no room for it, Unseen.text(on)  for the lists of the browser. Nothing if on is false
     Unseen.here(id)  the page shows this view now. After every change: the event "unseen" on window
   learn.unseen  {at: first time on this site, o: {map or map/view: 1 opened}}, synced. New is what came after somebody began to play. For a newcomer everything would be new, so there it is only what came in the two weeks before */
"use strict";
window.Unseen = (() => {
  const BORN = {"sweden-phone":"2027-01-01","colombia-phone":"2027-01-01","lithuania-phone":"2027-01-01","romania-phone":"2027-01-01","serbia-phone":"2027-01-01","slovenia-phone":"2027-01-01","bosnia-phone":"2027-01-01","montenegro-phone":"2027-01-01","macedonia-phone":"2027-01-01","ghana-phone":"2027-01-01","greece-phone":"2027-01-01","portugal-phone":"2027-01-01","croatia-phone":"2027-01-01","czechia-phone":"2027-01-01","slovakia-phone":"2027-01-01","kazakhstan-phone":"2027-01-01","kyrgyzstan-phone":"2027-01-01","south-korea-phone":"2027-01-01","taiwan-poles":"2027-01-01","iceland-roads":"2027-01-01","estonia-roads":"2027-01-01","latvia-roads":"2027-01-01","denmark-roads":"2027-01-01","netherlands-roads":"2027-01-01","belgium-roads":"2027-01-01","hungary-roads":"2027-01-01","bulgaria-roads":"2027-01-01","ukraine-roads":"2027-01-01","ecuador-roads":"2027-01-01","malaysia-roads":"2026-12-31","chile-roads":"2027-01-01","new-zealand-roads":"2027-01-01","kenya-postal":"2027-01-01","nigeria-states":"2027-01-01"}; // made by tools/release/unseen.js with every build: since when a map or a later view of a map is there
  const KEY = "learn.unseen", DAY = 864e5, maps = window.LEARN_CATALOG?.maps || [], read = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } };
  let S = null; const load = () => { const s = read(KEY, null), ok = s && typeof s === "object"; S = {at:ok && s.at || Date.now(), o:ok && s.o || {}}; return ok; }, save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch {} };
  if (!load()) save();
  const since = () => Math.min(S.at - 14 * DAY, ...Object.keys(read("learn.log", {})).map(d => Date.parse(d + "T00:00")).filter(Boolean)), fresh = v => !!BORN[v] && !S.o[v] && Date.parse(BORN[v] + "T00:00") >= since();
  const played = (m, id) => ["seen", "levels"].some(k => Object.keys(read(`${m.store}.${k}`, {})).some(x => !id || x.startsWith(id + "/"))); // on a device that does not know this list yet
  const view = (m, id) => fresh(`${m.key}/${id}`) && !played(m, id), of = m => !!m && (fresh(m.key) && !played(m) || m.modes.some(o => view(m, o.id))), any = (f = () => true) => maps.some(m => f(m) && of(m)), page = u => any(m => m.page === u);
  const tell = () => dispatchEvent(new Event("unseen"));
  const mine = maps.find(m => m.page === window.LEARN_PAGE);
  function here(id) { if (!mine) return; load(); const l = [mine.key, id !== undefined && `${mine.key}/${id}`].filter(v => v && BORN[v] && !S.o[v]); if (!l.length) return; for (const v of l) S.o[v] = 1; save(); window.Sync?.touch?.(true); tell(); }
  here(); for (const n of ["synced", "storage", "pageshow"]) addEventListener(n, () => { const was = JSON.stringify(S.o); load(); if (JSON.stringify(S.o) !== was) tell(); });
  return {of, view, any, page, here, flag:on => on ? '<i class="unew">Neu</i>' : "", dot:on => on ? '<i class="udot" aria-hidden="true"></i>' : "", text:on => on ? " · " + "Neu" : ""};
})();
