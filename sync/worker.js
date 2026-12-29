/* Sync of the learnable maps: a small store at Cloudflare, see README.md.
   It only ever sees encrypted progress. The key stays in the browsers of the user, their links and QR codes.
   Every thing is a Durable Object of its own: "r:<room>" the progress of one user, "p:<code>" an open window to connect a device, "i:<ip>" wrong codes, "u:<number>" a user with the friends.
   Live duels are something else, see class Match: two players, a lobby, what each of them has answered, and who watches. Gone after half an hour */
import { DurableObject } from "cloudflare:workers";

const MIN = 60e3, WINDOW = 30 * MIN, YEAR = 365 * 864e5, MAX = 600000; // MAX: characters of one progress
const HEAD = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Methods": "GET,PUT,POST,DELETE", "Access-Control-Allow-Headers": "Authorization,Content-Type", "Access-Control-Max-Age": "86400", "Cache-Control": "no-store" };
const say = (o, status = 200) => new Response(JSON.stringify(o), { status, headers: { ...HEAD, "Content-Type": "application/json" } });
const ONE = /\p{Regional_Indicator}{2}|[^](?:[\p{M}\u{1f3fb}-\u{1f3ff}\u{e0020}-\u{e007f}]|\u200d[^])*/gu, spoken = (v, max = 160) => text(v, max * 4) && v.match(ONE).length <= max; // a message in the chat: an emoji counts as one character, also a family or a flag (the same in geoguessr/learn/emoji.js)
const text = (v, max, min = 1) => typeof v === "string" && v.length >= min && v.length <= max;
const plain = v => typeof v === "string" ? v.replace(/[\u0000-\u001f\u007f-\u009f\u061c\u200b\u200e\u200f\u2028-\u202e\u2060-\u206f\ufeff]+/g, " ").trim() : ""; // what somebody writes: without control characters and without those that turn the direction of the text
const hash = async s => [...new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s)))].map(b => b.toString(16).padStart(2, "0")).join("");
const same = (a, b) => typeof a === "string" && typeof b === "string" && a.length === b.length && crypto.subtle.timingSafeEqual(new TextEncoder().encode(a), new TextEncoder().encode(b));

/* What a friend sees, short: n name, f picture, p points, s stars, l completed quizzes of the four levels, c the countries with their light 1 to 9 ("DE9FR3"), w [week, points in it], k the look that was chosen, b the best round of every whole quiz {"store|quiz": [right, of]}. b is only given out for one map at a time, see "bests" */
const NO = /^[1-9]\d{5,30}$/, WEEK = 7 * 864e5, OPEN = 30 * 6e4, MONTH = 30 * 864e5, PARTY = 13 * 36e5 /* no party gets older, see alarm */, TALK = 100, SAY = 200, FRIENDS = 50, ASKED = 20, num = (v, max) => Number.isInteger(v) && v >= 0 && v <= max;
const pairOk = (v, max) => Array.isArray(v) && v.length === 2 && v.every(n => num(n, max)), bestOk = b => typeof b === "object" && !Array.isArray(b) && Object.keys(b).length <= 500 && Object.entries(b).every(([k, v]) => /^[a-z]+\|[\w:.-]{1,60}$/.test(k) && pairOk(v, 5000));
const cardOk = c => !!c && typeof c === "object" && text(c.n, 20, 0) && /^[a-z-]{1,20}$/.test(c.f) && num(c.p, 1e6) && num(c.s, 1e6) && Array.isArray(c.l) && c.l.length === 4 && c.l.every(v => num(v, 9999)) && typeof c.c === "string" && /^([A-Z]{2}[1-9]){0,300}$/.test(c.c) && pairOk(c.w || [0, 0], 1e5) && bestOk(c.b || {}), cardOf = ({ n, f, p, s, l, c, w = [0, 0], b = {}, k }, me) => ({ n, f, p, s, l, c, w, b, ...(lookOf(k, false, me) ? { k: lookOf(k, false, me) } : {}) }), short = ({ b, ...c }) => c;
/* The look of a player (geoguessr/learn/cosmetics.js): f frame, t title, n name color, b up to three badges as "id.grade", a title or badge "l-JP" is for a country. In a duel also p, the picture. Only what is on this list gets through, everything else is left out and the rest still holds */
const LOOK = { f: "ring1 ring2 ring3 pencil contour stars crown compass globe city bollard road dial amber laurel flame bolt swords links".split(" "),
  t: "professor explorer atlas stars pro daredevil written africa asia europe northam southam oceania world cities bollards poles plates lines roads phone writing pairs memory proofs days run rush duel wins friend tough close trip slow".split(" "),
  n: "sea leaf fire royal gold".split(" "),
  b: "perfect school areas stars quizzes pro hard written lands world cities bollards poles plates lines roads phone writing pairs memory proofs evergreen days run rush duel wins team friend tough close trip slow africa asia europe northam southam oceania daily platinum".split(" ") }, LAND = /^l-[A-Z]{2}$/;
/* Titles that only one person has. Who: the secret HONORS, "<number>=founder,<number>=chief" (npx wrangler secret put HONORS). It is not in here, because this repository is public */
const HONOR = "founder chief".split(" "), honorOf = (env, no) => { const t = no && String(env.HONORS || "").split(",").map(s => s.trim().split("=")).find(([n]) => n === no)?.[1]; return HONOR.includes(t) ? t : ""; };
/* Quiz of the day (geoguessr/learn/daily.js): the right answers come from the file of the day on the site itself, so the store needs no list of its own. SITE: for tests, an address on this computer */
const SITES = ["https://learnablemaps.com/", "https://dernamenlosedaniel.github.io/random/geoguessr/"], DAYS = new Map(), dayAt = ms => Date.parse(new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Berlin", year: "numeric", month: "2-digit", day: "2-digit" }).format(ms) + "T00:00Z") / 864e5, today = () => dayAt(Date.now()), begins = d => [2, 1].map(h => d * 864e5 - h * 36e5).find(t => dayAt(t) === d && dayAt(t - 1) === d - 1);
/* days in a row, as in daily.js: every seven give a protection, at most two are kept, a missed day uses one up. What arrived later than the day after (l) does not count, so nobody can hand in a week at once */
function rowOf(all, now) { const l = Object.keys(all).filter(d => !all[d].l).map(Number); let n = 0, extra = 0, best = 0; if (l.length) for (let d = Math.min(...l); d <= now; d++) if (all[d] && !all[d].l) { best = Math.max(best, ++n); if (n % 7 === 0) extra = Math.min(2, extra + 1); } else if (d < now) { if (extra) extra--; else n = 0; } return { n, best }; }
const sumOf = m => [...m].reduce((s, c) => s + +c, 0), before = (a, b) => a[0] > b[0] || a[0] === b[0] && a[1] < b[1]; // [points, ms, days in a row]: more points first, then less time
const PROVED = { daily: (g, me) => me.best >= [7, 30, 100][g - 1], platinum: (g, me) => me.plat && g === "1" }; // badges only the store can give: it has counted the days itself
async function answersOf(d, env) { // ten lists of countries. null: this day is not there, or not reachable now
  if (!DAYS.has(d)) for (const site of env.SITE ? [env.SITE] : env.LOCAL ? [] : SITES) try {
    const r = await fetch(`${site}learn/daily/${new Date(d * 864e5).toISOString().slice(0, 10)}.js`, { signal: AbortSignal.timeout(5000) }), t = r.ok ? await r.text() : "", at = t.indexOf(`[${d}] = {`); if (at < 0) continue;
    const l = JSON.parse(t.slice(t.indexOf("{", at), t.lastIndexOf("}") + 1)).q.map(q => q.on); if (l.length !== 10) continue; DAYS.set(d, l); if (DAYS.size > 9) DAYS.delete(DAYS.keys().next().value); break;
  } catch {}
  return DAYS.get(d) || null;
}
function lookOf(k, pic, me = {}) { // me: what the store knows about this player, see "proof"
  if (!k || typeof k !== "object") return; const o = {}; if (pic && typeof k.p === "string" && /^[a-z-]{1,20}$/.test(k.p)) o.p = k.p; for (const x of ["f", "t", "n"]) if (typeof k[x] === "string" && (LOOK[x].includes(k[x]) || x === "t" && (LAND.test(k.t) || me.honor && k.t === me.honor))) o[x] = k[x];
  const b = (Array.isArray(k.b) ? k.b.slice(0, 9) : []).filter((v, i, a) => { const [id, g, more] = typeof v === "string" ? v.split(".") : []; return more === undefined && /^[123]$/.test(g) && (LOOK.b.includes(id) || LAND.test(id)) && (!PROVED[id] || PROVED[id](g, me)) && a.indexOf(v) === i; }).slice(0, 3); if (b.length) o.b = b; return Object.keys(o).length ? o : undefined;
}
const faceOf = c => ({ n: c?.n || "", f: c?.f || "none" }); // for somebody who is no friend yet

export class Store extends DurableObject {
  constructor(ctx, env) { super(ctx, env); ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair("ping", "pong")); }
  get kv() { return this.ctx.storage.kv; }
  async keep(ms) { await this.ctx.storage.setAlarm(Date.now() + ms); }
  async alarm() { if (!this.kv.get("user")) return this.ctx.storage.deleteAll(); this.sweep(); await this.away(); await this.rest(); } // a user stays for good

  /* ---- a room ---- */
  async read(auth, v) {
    const r = this.kv.get("room"); if (!r || !same(r.auth, auth)) return { error: "gone" };
    if (r.moved) return { moved: r.moved }; return r.v === v ? { v } : { v: r.v, data: this.kv.get("data") };
  }
  async write(auth, v, data, moved, w) { // v: the version the sender knows, 0 = new. moved: a device was removed, the others find the new key here, each one only its own. w: the id of this change, sent again if the answer got lost
    const r = this.kv.get("room"); if (r && w && r.w === w && same(r.auth, auth)) return { v: r.v }; if (r ? !same(r.auth, auth) : v !== 0) return { error: "gone" }; if (r?.moved) return { moved: r.moved }; if (r && r.v !== v) return { error: "newer" };
    if (moved) { this.kv.put("room", { auth, v: v + 1, w, moved }); this.kv.delete("data"); } else { this.kv.put("data", data); this.kv.put("room", { auth, v: v + 1, w }); }
    await this.keep(2 * YEAR); return { v: v + 1 };
  }
  async drop(auth) { const r = this.kv.get("room"); if (r && same(r.auth, auth) && !r.moved) { await this.ctx.storage.deleteAlarm(); await this.ctx.storage.deleteAll(); } return {}; }

  /* ---- a window to connect one device: open, asked, done. The first device that gets the key closes it.
     An answer can get lost on the way: the same device may ask again and gets the same answer ---- */
  pair() { const p = this.kv.get("pair"); return p && p.until > Date.now() ? p : null; }
  async open(p) { if (this.pair()) return 0; const until = Date.now() + WINDOW; this.kv.put("pair", { ...p, state: "open", until }); await this.keep(WINDOW); return until; }
  async look(host) { const p = this.pair(); return p && same(p.host, host) ? { state: p.state, until: p.until, ask: p.state === "asked" ? { name: p.name, pub: p.pub } : undefined } : { error: "gone" }; }
  async shut(host) { const p = this.pair(); if (p && same(p.host, host)) { await this.ctx.storage.deleteAlarm(); await this.ctx.storage.deleteAll(); } return {}; }
  async claim(tid, who) { const p = this.pair(); if (!p || !same(p.tid, tid) || p.state === "done" && !same(p.who, who)) return { error: "gone" }; this.kv.put("pair", { ...p, state: "done", who }); return { box: p.box }; }
  async ask(pub, name) { const p = this.pair(); if (p?.id && p.pub === pub) return { id: p.id, until: p.until }; if (!p || p.state === "done") return { error: "gone" }; if (p.state === "asked") return { error: "busy" }; const id = crypto.randomUUID(); this.kv.put("pair", { ...p, state: "asked", id, pub, name }); return { id, until: p.until }; }
  async answer(host, a) { // no: this code is used up, the first device opens a new window
    const p = this.pair(); if (p?.answer && same(p.host, host)) return {}; if (!p || !same(p.host, host) || p.state !== "asked") return { error: "gone" }; this.kv.put("pair", { ...p, state: "done", box: null, answer: a }); return {};
  }
  async result(id) { const p = this.pair(); if (!p || !p.id || !same(p.id, id)) return { error: "gone" }; return p.answer || (p.state === "done" ? { error: "gone" } : { wait: 1 }); }

  /* ---- a user: the number belongs to whoever has the password, for good ---- */
  async born(auth) { if (this.kv.get("user")) return false; this.kv.put("user", { auth, at: Date.now() }); return true; }

  /* ---- friends. All of it is with the user:
     card   what friends see of me            "c:<number>"  a copy of the card of a friend, so that one request shows all of them. Who only asks: name and picture
     pals   {number: [state, since]}, state: "in" asks me, "out" asked by me, "ok" friends
     off    {number: name} blocked            link  {k, until} whoever has k becomes a friend at once
     inbox  [{id, no, t: "vs" a round to beat | "duel" a lobby, at, q: the quiz, ...}], the round itself is in "v:<id>"     sent  {number: {id, code, at, s}} my open invitations and what came back
     here   where I am, as long as a page is open      on  {number: where that friend is}
     day    {number: {day: [points, ms, days in a row]}} how friends did in the quiz of the day, today and the two days before. Only given out for days I have finished myself, see "quiz"
     t:<number>  the messages with a friend, see "messages"      chats  {number: {n: unread, r: read until, m: 1 muted}}      mute  1: friends may not write to me
     i:<number>  the invitations to a party between us, for the conversation, see "lines"
     A change is told to the objects of the friends, and each one tells its open pages. Nobody has to ask again and again ---- */
  other(no) { const e = this.env.LOCAL ? this.env.STORE : this.env.STORE.jurisdiction("eu"); return e.get(e.idFromName("u:" + no)); }
  pals() { return this.kv.get("pals") || {}; }
  pal(no, state, card) { // no state: not any more. Always read again: something else may have happened while another object was asked
    const l = this.pals(), on = this.kv.get("on") || {}; if (state) { if (l[no]?.[0] !== state) l[no] = [state, Date.now()]; if (card) this.kv.put("c:" + no, card); } else { delete l[no]; this.kv.delete("c:" + no); this.unday(no); if (no in on) { delete on[no]; this.kv.put("on", on); } for (const x of this.inbox()) if (x.no === no) this.lose(x.id); this.kv.put("sent", { ...this.sent(), [no]: undefined }); const c = this.chats(); this.kv.delete("t:" + no); this.kv.delete("i:" + no); if (c[no]) { delete c[no]; this.kv.put("chats", c); } } this.kv.put("pals", l);
  }
  inbox() { return (this.kv.get("inbox") || []).filter(x => x.t !== "duel" || Date.now() - x.at < OPEN); } // an invitation is valid as long as a lobby
  sent() { return Object.fromEntries(Object.entries(this.kv.get("sent") || {}).filter(([, x]) => x && Date.now() - x.at < OPEN)); }
  lose(id) { this.kv.put("inbox", this.inbox().filter(x => x.id !== id)); this.kv.delete("v:" + id); }
  friends() { return Object.entries(this.pals()).filter(([, p]) => p[0] === "ok").map(([no]) => no); }
  each(list, f) { this.ctx.waitUntil(Promise.allSettled(list.map(no => f(this.other(no), no)))); }
  tell(o) { const s = JSON.stringify(o); for (const ws of this.ctx.getWebSockets()) try { ws.send(s); } catch {} }
  proven() { return { honor: honorOf(this.env, this.kv.get("user")?.no), ...(this.kv.get("proof") || {}) }; }
  proof(auth) { const u = this.kv.get("user"); return u && same(u.auth, auth) ? this.proven() : {}; } // for a duel: is it really this player, and what may they wear
  all() { const on = this.kv.get("on") || {}, honor = honorOf(this.env, this.kv.get("user")?.no); return { t: "all", ...(honor ? { honor } : {}), pals: Object.entries(this.pals()).map(([no, [s, at]]) => ({ no, s, at, card: short(this.kv.get("c:" + no) || {}), ...(on[no] ? { on: on[no] } : {}) })), off: this.kv.get("off") || {}, inbox: this.inbox(), sent: this.sent(), chat: this.news(), quiz: this.quiz() }; }
  done(o) { const a = this.all(); this.tell(a); return { ...a, ...o }; } // what I asked for has changed something: all my pages show it

  async mine(no, auth, b) { // what the owner of the number wants. b.t: what. Everything that shows me to somebody brings my card along
    const u = this.kv.get("user"); if (!u || !same(u.auth, auth)) return { error: "denied" }; if (!u.no) this.kv.put("user", { ...u, no });
    if (b.card !== undefined) { if (!cardOk(b.card)) return { error: "bad" }; const c = cardOf(b.card, this.proven()), changed = JSON.stringify(c) !== JSON.stringify(this.kv.get("card")); if (changed) { this.kv.put("card", c); this.each(this.friends(), o => o.carded(no, c)); } }
    const { t } = b, to = b.no, card = this.kv.get("card"), p = this.pals()[to]?.[0], open = this.friends().length < FRIENDS;
    if (t === "get" || t === "card") return this.all();
    if (t === "bests") return { b: Object.fromEntries(this.friends().map(n => [n, Object.fromEntries(Object.entries(this.kv.get("c:" + n)?.b || {}).filter(([k]) => k.split("|")[0] === b.s))]).filter(([, v]) => Object.keys(v).length)) }; // how good my friends are on one map
    if (t === "link") { let l = this.kv.get("link"); if (!card) return { error: "bad" }; if (b.fresh || !l || l.until - Date.now() < WEEK / 7) this.kv.put("link", l = { k: Array.from(crypto.getRandomValues(new Uint8Array(12)), x => x.toString(16).padStart(2, "0")).join(""), until: Date.now() + WEEK }); return { link: l }; }
    if (t === "daily") return this.daily(no, b); if (t === "day") return this.opened(no);
    if (t === "erase") { const l = Object.keys(this.pals()); await Promise.allSettled(l.map(n => this.other(n).parted(no, true))); for (const ws of this.ctx.getWebSockets()) try { ws.close(4004, "erased"); } catch {} await this.ctx.storage.deleteAlarm(); await this.ctx.storage.deleteAll(); return {}; }
    if (t === "read") { const v = text(b.id, 20) && this.kv.get("v:" + b.id); return v ? { v } : { error: "gone" }; }
    if (t === "reply" || t === "done") { // s: "yes" coming, "later" after this round, "no". done: a challenge was begun or put away
      const x = this.inbox().find(x => x.id === b.id), s = t === "done" ? "no" : b.s; if (!["yes", "later", "no"].includes(s)) return { error: x ? "bad" : "gone" };
      if (!x) { const n = t === "reply" && s === "yes" && this.friends().find(n => this.lines(n).some(y => !y.o && y.code && y.i === b.id)); if (!n) return { error: "gone" }; this.answered(n, b.id, s); this.each([n], o => o.heard(no, b.id, s)); return this.done(); } // "Not now", and then Join in the conversation
      if (s === "later") this.kv.put("inbox", this.inbox().map(y => y.id === x.id ? { ...y, s } : y)); else this.lose(x.id); if (x.t === "duel") { if (t === "reply") this.answered(x.no, x.id, s); this.each([x.no], o => o.heard(no, x.id, s, t === "done")); } return this.done(); // done: nobody has seen it, the party was over or full
    }
    if (t === "undo") { const l = Object.entries(this.sent()).filter(([n]) => !b.no || n === b.no); this.kv.put("sent", b.no ? { ...this.sent(), [b.no]: undefined } : {}); for (const [n, x] of l) this.each([n], o => o.undone(no, x.id)); return this.done(); } // the lobby is gone, or its second seat is taken
    if (t === "mail") { if (b.v === false) this.kv.put("mute", 1); else this.kv.delete("mute"); return this.done(); } // may friends write to me?
    if (!NO.test(to)) return { error: "bad" }; if (to === no) return { error: "self" };
    if (["talk", "write", "unwrite", "clear", "mute", "over"].includes(t)) return p === "ok" ? this.chat(no, to, b) : { error: "gone" };
    if (t === "add" || t === "yes") { // by number: the other one has to agree. With the k of a link: at once
      if (!card) return { error: "bad" }; if (p === "ok") return this.done({ s: "ok" }); if (t === "yes" && p !== "in") return { error: "gone" }; if (!open || !p && Object.values(this.pals()).filter(q => q[0] === "out").length >= ASKED) return { error: "full" };
      const off = this.kv.get("off") || {}; if (off[to] !== undefined) { delete off[to]; this.kv.put("off", off); }
      this.pal(to, "out"); // before the question: if both ask at the same moment, both find it
      const r = await this.other(to).wished(no, card, this.at(), text(b.k, 40) ? b.k : "", this.recent()); if (r.error) { if (this.pals()[to]?.[0] === "out") this.pal(to, r.error === "gone" && !b.k ? "" : p); if (p) this.done(); return r; }
      if (this.pals()[to]?.[0] !== "ok") this.pal(to, r.s, r.card); if (r.s === "ok") { this.seen(to, r.at); this.put(to, r.day); } return this.done({ s: r.s });
    }
    if (t === "no") { this.pal(to); if (p === "ok" || p === "out") this.each([to], o => o.parted(no)); return this.done(); } // removed, taken back, or declined: who asked is not told
    if (t === "block") { const off = this.kv.get("off") || {}, name = this.kv.get("c:" + to)?.n || ""; if (Object.keys(off).length >= 200) return { error: "full" }; this.kv.put("off", { ...off, [to]: name }); this.pal(to); this.each([to], o => o.parted(no)); return this.done(); }
    if (t === "send") { // a finished round, for a friend to beat. v: as it is in the link of a challenge
      if (p !== "ok") return { error: "gone" }; if (!quizOk(b.q) || !text(b.v, 9000) || !/^[\w.%~!*'()-]+$/.test(b.v) || !num(b.right, b.q.n) || !num(b.ms, 1e8)) return { error: "bad" }; return this.other(to).given(no, { t: "vs", q: { ...quizOf(b.q), lang: text(b.q.lang, 5) ? b.q.lang : "" }, right: b.right, of: num(b.of, 5000) ? b.of : b.q.n, ms: b.ms }, b.v);
    }
    if (t === "invite") { // into my lobby. Another one to the same friend replaces it
      if (p !== "ok") return { error: "gone" }; if (!quizOk(b.q) || !/^\d{6}$/.test(b.code)) return { error: "bad" }; const q = { ...quizOf(b.q), lang: text(b.q.lang, 5) ? b.q.lang : "" }, r = await this.other(to).given(no, { t: "duel", q, code: b.code }); if (r.error) return r; if (this.pals()[to]?.[0] === "ok") await this.line(to, { i: r.id, q, code: b.code, o: 1 });
      this.kv.put("sent", { ...this.sent(), [to]: { id: r.id, code: b.code, at: Date.now(), s: "sent" } }); return this.done();
    }
    if (t === "free") { const off = this.kv.get("off") || {}; delete off[to]; this.kv.put("off", off); return this.done(); }
    return { error: "bad" };
  }
  /* the quiz of the day. The first attempt that arrives stays, and every later one gets it back. daily: {day: {m: points of each question, t: when, s: ms, a: the clicked countries, two weeks}}, the last 400 days.
     The points are counted here: a wrong country is worth nothing, whatever the page says. Only how many hints it took is the word of the page. l: it came later than the day after, so it does not count as a day in a row */
  async daily(no, { d, a, m, s, right }) {
    const all = this.kv.get("daily") || {}, now = today(); if (!num(d, 1e5) || d < now - 7) return { error: "bad" }; if (all[d]) return { daily: all[d], quiz: this.quiz() }; if (d > now) return { error: "later" };
    if (!Array.isArray(a) || a.length !== 10 || !a.every(c => c === "" || typeof c === "string" && /^[A-Z]{2}$/.test(c)) || typeof m !== "string" || !/^[0-3]{10}$/.test(m)) return { error: "bad" }; if (!right) return { error: "later" };
    all[d] = { m: a.map((c, i) => right[i].includes(c) ? Math.max(1, +m[i]) : 0).join(""), t: Date.now(), s: num(s, 1e8) ? s : 0, a, ...(d < now - 1 ? { l: 1 } : {}) }; for (const k in all) { if (k < d - 14) delete all[k].a; if (k < d - 400) delete all[k]; } this.kv.put("daily", all);
    const was = this.kv.get("proof") || {}, best = Math.max(was.best || 0, rowOf(all, now).best), plat = was.plat || sumOf(all[d].m) === 30 ? 1 : 0; if (best !== was.best || plat !== was.plat) this.kv.put("proof", { best, plat }); if (d >= now - 1) await this.swap(no, this.friends()); this.tell({ t: "day", quiz: this.quiz() }); return { daily: all[d], quiz: this.quiz() };
  }
  /* how friends did. Every result is told to all friends once, and theirs come back with it. It waits in "day" until I have finished that day myself: before that nobody gets to see anything */
  recent() { const all = this.kv.get("daily") || {}, now = today(); return Object.fromEntries([now - 1, now].filter(d => all[d]).map(d => [d, [sumOf(all[d].m), all[d].s, rowOf(all, d).n]])); }
  put(no, l) { const day = this.kv.get("day") || {}; if (!l || !Object.keys(l).length) return; day[no] = { ...day[no], ...l }; this.kv.put("day", this.fresh(day)); this.later(Date.now() + 3 * 864e5); }
  fresh(day) { const now = today(); for (const n in day) { for (const d in day[n]) if (d < now - 2) delete day[n][d]; if (!Object.keys(day[n]).length) delete day[n]; } return day; }
  async later(t) { const s = this.kv.get("sweep"); if (!s || s > t) this.kv.put("sweep", t); const a = await this.ctx.storage.getAlarm(); if (a === null || a > t) await this.ctx.storage.setAlarm(t); } // results of friends are thrown away after some days, also when nobody comes any more
  unday(no) { const day = this.kv.get("day"), o = this.kv.get("over"); if (day?.[no]) { delete day[no]; this.kv.put("day", day); } if (o?.no === no) this.kv.put("over", { ...o, no: "" }); }
  async swap(no, list) { const mine = this.recent(), r = await Promise.allSettled(list.map(n => this.other(n).dayed(no, mine))); list.forEach((n, i) => { if (this.pals()[n]?.[0] === "ok") this.put(n, r[i].value); }); }
  async dayed(from, l) { // a friend has finished. Who is ahead of me now is told, once a day and without a sound
    if (this.pals()[from]?.[0] !== "ok") return null; const now = today(), knew = this.kv.get("day")?.[from]?.[now]; this.put(from, l); const all = this.kv.get("daily") || {}, mine = this.recent()[now];
    if (mine && l[now] && !knew && before(l[now], mine) && this.kv.get("over")?.d !== now && !this.chats()[from]?.m) this.kv.put("over", { d: now, no: from, p: l[now][0] });
    if (l[now] && !knew && all[now] || l[now - 1] && all[now - 1]) this.tell({ t: "day", quiz: this.quiz() }); return this.recent();
  }
  quiz() { // for my pages. days: {day: {number: [points, ms, days in a row]}}, only those I have finished
    const all = this.kv.get("daily") || {}, day = this.kv.get("day") || {}, now = today(), o = this.kv.get("over"), ok = this.friends(); return { ...(this.kv.get("proof") || { best: 0, plat: 0 }), days: Object.fromEntries([now - 1, now].filter(d => all[d]).map(d => [d, Object.fromEntries(ok.filter(n => day[n]?.[d]).map(n => [n, day[n][d]]))])), ...(o?.d === now && o.no ? { over: { no: o.no, p: o.p, till: begins(now + 1) } } : {}) };
  }
  async opened(no) { // the result is in front of me: the message is read. Friends whose result is missing are asked, at most every ten minutes: they may have finished before their store could tell
    const o = this.kv.get("over"), now = today(), day = this.kv.get("day") || {}; if (o?.no) this.kv.put("over", { ...o, no: "" }); const l = this.recent()[now] ? this.friends().filter(n => !day[n]?.[now]) : []; if (l.length && !(Date.now() - this.kv.get("dayask") < 6e5)) { this.kv.put("dayask", Date.now()); await this.swap(no, l); } this.tell({ t: "day", quiz: this.quiz() }); return { quiz: this.quiz() };
  }
  /* what the objects of other users say. from: their number, it was checked over there */
  async wished(from, card, at, k, day) { // wants to be a friend
    if (!this.kv.get("user")) return { error: "gone" }; const p = this.pals()[from]?.[0], l = this.kv.get("link"), off = (this.kv.get("off") || {})[from] !== undefined, mine = this.kv.get("card");
    if (k && (off || !l || !same(l.k, k) || l.until < Date.now())) return { error: "gone" }; if (off) return { s: "out" }; // blocked: that is not told
    if (p === "ok" || k || p === "out") { if (p !== "ok" && this.friends().length >= FRIENDS) return { error: "full" }; this.pal(from, "ok", card); this.seen(from, at); this.put(from, day); this.tell(this.all()); return { s: "ok", card: mine, at: this.at(), day: this.recent() }; }
    if (!p && Object.values(this.pals()).filter(q => q[0] === "in").length >= ASKED) return { error: "full" }; this.pal(from, "in", faceOf(card)); this.tell(this.all()); return { s: "out", card: {} };
  }
  async given(from, x, v) {
    if (this.pals()[from]?.[0] !== "ok") return { error: "gone" }; let l = this.inbox(); if (x.t === "duel") l = l.filter(y => y.t !== "duel" || y.no !== from); else if (l.filter(y => y.t === "vs" && y.no === from).length >= 5) return { error: "many" }; if (l.length >= 30) return { error: "many" };
    const id = crypto.randomUUID().slice(0, 13); if (v) this.kv.put("v:" + id, v); this.kv.put("inbox", [...l, { id, no: from, at: Date.now(), ...x }]); if (x.t === "duel") await this.line(from, { i: id, q: x.q, code: x.code }); this.tell(this.all()); return { id };
  }
  async heard(from, id, s, unseen) { if (!unseen) this.answered(from, id, s); const l = this.sent(); if (l[from]?.id !== id) return; l[from].s = s; this.kv.put("sent", l); this.tell(this.all()); } // the answer to an invitation
  async undone(from, id) { const x = this.inbox().find(x => x.id === id); if (x?.no === from && x.t === "duel") { this.lose(id); this.tell(this.all()); } }
  async parted(from, gone) { const p = this.pals()[from]?.[0]; if (p && (p !== "out" || gone)) { this.pal(from); this.tell(this.all()); } } // gone: the number does not exist any more
  async carded(from, card) { if (this.pals()[from]?.[0] !== "ok") return; this.kv.put("c:" + from, card); this.tell({ t: "card", no: from, card: short(card) }); }
  async known(k) { const l = this.kv.get("link"); return l && text(k, 40) && same(l.k, k) && l.until > Date.now() ? { card: faceOf(this.kv.get("card")) } : { error: "gone" }; } // whose link is this?

  /* ---- messages. Both have a copy of the conversation, a list of {i: id, v: text, at, o: 1 my own}: the last hundred, for 30 days, only while they are friends. Never in a log.
     The pages are told {t: "talk", no, n: unread, m: a new message | x: the id of one that is gone, "all" for all of them} ---- */
  chats() { return this.kv.get("chats") || {}; }
  news() { const c = Object.entries(this.chats()); return { n: Object.fromEntries(c.filter(([, x]) => x.n).map(([no, x]) => [no, x.n])), m: c.filter(([, x]) => x.m).map(([no]) => no), ...(this.kv.get("mute") ? { off: 1 } : {}) }; }
  talk(no) { return (this.kv.get("t:" + no) || []).filter(m => m.at > Date.now() - MONTH); }
  hold(no, list, read) { // this is the conversation now. Gives back how many are unread
    const c = this.chats(), l = list.slice(-TALK), r = read ? l.at(-1)?.at || 0 : c[no]?.r || 0, n = l.filter(m => !m.o && m.at > r).length, m = c[no]?.m; if (l.length) this.kv.put("t:" + no, l); else this.kv.delete("t:" + no);
    if (l.length || m) c[no] = { r, n, ...(m ? { m } : {}) }; else delete c[no]; this.kv.put("chats", c); return n;
  }
  noted(no) { if (this.chats()[no]?.n) this.tell({ t: "talk", no, n: this.hold(no, this.talk(no), true) }); }
  async add(no, m) { // the first message starts the clock that throws old ones away
    const l = this.talk(no); m = { ...m, at: Math.max(m.at, (l.at(-1)?.at || 0) + 1) }; const n = this.hold(no, [...l, m]); this.tell({ t: "talk", no, n, m }); await this.clock(m.at); return m;
  }
  async clock(at) { if (!this.kv.get("sweep")) { this.kv.put("sweep", at + MONTH); if (await this.ctx.storage.getAlarm() === null) await this.rest(); } }
  /* the invitations to a party in a conversation: {i: id, at, q: the quiz, code: as long as the party may be open, o: 1 I have invited, s: the answer}. Apart from the messages: they are never unread, take no place of a message, and pages from before do not know them.
     Both have a copy, the last twenty, for 30 days, only while they are friends. The pages are told {t: "inv", no, p: all of them} */
  lines(no) { return (this.kv.get("i:" + no) || []).filter(x => x.at > Date.now() - MONTH).map(({ code, ...x }) => code && x.at > Date.now() - PARTY ? { ...x, code } : x); }
  drawn(no, l) { if (l.length) this.kv.put("i:" + no, l); else this.kv.delete("i:" + no); this.tell({ t: "inv", no, p: l }); }
  async line(no, x) { x = { ...x, at: Date.now() }; this.drawn(no, [...this.lines(no).filter(y => !y.code || y.code !== x.code || !!y.o !== !!x.o), x].slice(-20)); await this.clock(x.at); } // again into the same party: still one line, at the new time
  answered(no, i, s) { const l = this.lines(no), x = l.find(x => x.i === i); if (x && x.s !== s) { x.s = s; this.drawn(no, l); } }
  async rest() { const t = this.kv.get("sweep"); if (t) await this.ctx.storage.setAlarm(Math.max(t, Date.now() + 1000)); else await this.ctx.storage.deleteAlarm(); } // nobody is here: the next thing to do is to throw old messages away
  sweep() {
    if (!(this.kv.get("sweep") <= Date.now())) return; let first = 0; for (const no of this.friends()) { if (this.kv.get("i:" + no)) { const l = this.lines(no); this.drawn(no, l); if (l.length) first = Math.min(first || Infinity, l[0].at); } const was = this.kv.get("t:" + no); if (!was) continue; const l = this.talk(no); if (l.length < was.length) this.tell({ t: "talk", no, n: this.hold(no, l), x: "old" }); if (l.length) first = Math.min(first || Infinity, l[0].at); }
    const day = this.fresh(this.kv.get("day") || {}), some = Object.keys(day).length; if (some) this.kv.put("day", day); else { this.kv.delete("day"); this.kv.delete("over"); }
    if (first || some) this.kv.put("sweep", Math.max(Math.min(first ? first + MONTH : Infinity, some ? 0 : Infinity), Date.now() + 864e5)); else this.kv.delete("sweep");
  }
  flood() { // fifteen in a minute, three hundred a day, to all friends together
    const t = Date.now(), f = this.kv.get("said") || {}, m = t - f.m > MIN || !f.m ? { m: t, a: 0 } : { m: f.m, a: f.a }, d = t - f.d > 864e5 || !f.d ? { d: t, b: 0 } : { d: f.d, b: f.b }; if (m.a >= 15) return "many"; if (d.b >= 300) return "day"; this.kv.put("said", { ...m, ...d, a: m.a + 1, b: d.b + 1 }); return "";
  }
  async chat(no, to, b) { // with a friend, that is checked already
    const { t, i } = b;
    if (t === "talk") { this.noted(to); return { l: this.talk(to), p: this.lines(to) }; }
    if (t === "over") { const l = this.lines(to), x = l.find(x => x.i === i && x.code); if (x) { delete x.code; this.drawn(to, l); } return {}; } // my page has asked: this party does not exist any more
    if (t === "mute") { const c = this.chats(), { m, ...x } = c[to] || { r: 0, n: 0 }; c[to] = b.v === false ? x : { ...x, m: 1 }; this.kv.put("chats", c); return this.done(); } // the friend is not told
    if (t === "clear") { this.hold(to, []); this.kv.delete("i:" + to); this.tell({ t: "talk", no: to, n: 0, x: "all" }); return {}; } // only for me
    if (typeof i !== "string" || !/^[0-9a-f]{12}$/.test(i)) return { error: "bad" }; const old = this.talk(to).find(m => m.o && m.i === i);
    if (t === "unwrite") { if (!old) return {}; await this.other(to).unsaid(no, i); this.tell({ t: "talk", no: to, n: this.hold(to, this.talk(to).filter(m => !m.o || m.i !== i)), x: i }); return {}; }
    const v = plain(b.v); if (!spoken(v, SAY)) return { error: "bad" }; if (old) return { m: old }; if (this.kv.get("mute")) return { error: "off" }; const f = this.flood(); if (f) return { error: f }; // the answer got lost and the page asks again: old
    const m = { i, v, at: Date.now() }, r = await this.other(to).said(no, m); if (r.error) return r; if (this.pals()[to]?.[0] !== "ok") return { error: "gone" }; return { m: this.talk(to).find(m => m.o && m.i === i) || await this.add(to, { ...m, o: 1 }) };
  }
  async said(from, m) { if (this.pals()[from]?.[0] !== "ok") return { error: "gone" }; if (this.kv.get("mute")) return { error: "shut" }; if (!this.talk(from).some(x => !x.o && x.i === m.i)) await this.add(from, m); return {}; }
  async unsaid(from, i) { const l = this.talk(from), rest = l.filter(m => m.o || m.i !== i); if (this.pals()[from]?.[0] === "ok" && rest.length < l.length) this.tell({ t: "talk", no: from, n: this.hold(from, rest), x: i }); }

  /* ---- where everybody is. Only friends who have a page open themselves are told ---- */
  at() { return this.kv.get("here") || null; } // also for the moment between two pages, see webSocketClose
  seen(no, at) { const on = this.kv.get("on") || {}; if (JSON.stringify(on[no]) === JSON.stringify(at || undefined)) return; if (at) on[no] = at; else delete on[no]; this.kv.put("on", on); this.tell({ t: "on", no, at: at || null }); }
  async hello(from, at) { if (this.pals()[from]?.[0] !== "ok" || !this.at()) return null; this.seen(from, at); return this.at(); }
  async spot(gone) { // several pages can be open: what somebody does counts more than a page in the background
    const no = this.kv.get("user")?.no, l = this.ctx.getWebSockets().filter(s => s !== gone && s.readyState === 1).map(s => s.deserializeAttachment()).filter(a => a?.at).sort((a, b) => (a.at[0] === "tab") - (b.at[0] === "tab") || b.t - a.t), at = l[0]?.at, was = this.kv.get("here"); if (!at || !no || JSON.stringify(at) === JSON.stringify(was)) return;
    this.kv.put("here", at); if (was) return this.each(Object.keys(this.kv.get("on") || {}), o => o.hello(no, at));
    const l1 = this.friends(), r = await Promise.allSettled(l1.map(n => this.other(n).hello(no, at))); l1.forEach((n, i) => { if (this.pals()[n]) this.seen(n, r[i].value || null); }); // just arrived: who else is there?
  }
  async away() { if (this.ctx.getWebSockets().some(s => s.readyState === 1)) return; const no = this.kv.get("user").no, l = Object.keys(this.kv.get("on") || {}); this.kv.delete("here"); this.kv.delete("on"); this.each(l, o => o.hello(no, null)); }
  async fetch(req) { // one WebSocket per page. The first message says where I am
    const u = this.kv.get("user"), no = req.headers.get("X-No"), [client, server] = Object.values(new WebSocketPair()), res = () => new Response(null, { status: 101, webSocket: client, headers: { "Sec-WebSocket-Protocol": "learn" } });
    if (!u || !same(u.auth, req.headers.get("X-Auth"))) { server.accept(); server.close(4403, "denied"); return res(); } if (!u.no) this.kv.put("user", { ...u, no });
    this.ctx.acceptWebSocket(server); await this.rest(); server.send(JSON.stringify(this.all())); return res();
  }
  async webSocketMessage(ws, msg) {
    let v; try { if (typeof msg !== "string" || msg.length > 400) return; v = JSON.parse(msg); } catch { return; } const t = Date.now(), a = ws.deserializeAttachment() || { m: t, n: 0 };
    if (v?.t === "saw") { if (NO.test(v.no) && this.pals()[v.no]?.[0] === "ok") this.noted(v.no); return; } // the conversation is open in front of me
    if (v?.t !== "at" || !AT.includes(v.v) || v.p !== undefined && !/^learnable-[a-z-]{1,60}\.html$/.test(v.p)) return; if (t - a.m > 60000) { a.m = t; a.n = 0; } if (++a.n > 40) return ws.serializeAttachment(a);
    ws.serializeAttachment({ ...a, t, at: v.p ? [v.v, v.p] : [v.v] }); await this.spot();
  }
  async webSocketClose(ws) { try { ws.close(1000, "bye"); } catch {} if (!this.kv.get("user")) return; if (this.ctx.getWebSockets().some(s => s !== ws && s.readyState === 1)) return this.spot(ws); await this.keep(9000); } // the next page is on its way: only who does not come back is offline
  async webSocketError(ws) { return this.webSocketClose(ws); }

  /* ---- five wrong codes, then a break ---- */
  async tries() { return this.kv.get("n") || 0; }
  async wrong() { const n = (this.kv.get("n") || 0) + 1; this.kv.put("n", n); await this.keep(15 * MIN); return n; }
}

/* A live duel, "d:<code>". Both connect with a WebSocket. Lobby until both are ready, three seconds, then everybody plays the same questions and hears what the other one has answered.
   m: {quiz, phase: lobby | play | over, round, seed, start, who: [{id, name, ready, on, out, log: [[question, ms, how]], got: [places in the list], ms, left}], team, host: id of who opened it, lock, no: ids that were removed, know: ids that have watched or were let in, asks: may others ask to join a locked lobby?, wait: who asks right now [{id, ip, name, no, at}], turned: who was turned down just now, off: who is ignored or was removed [{no, id, ip, name}], the host can take that back}. Only the host chooses the quiz, how to play, who stays and who plays. ms: 0 until all questions are answered. team: both solve one round together, got tells the other one what is solved.
   Who comes when both seats are taken watches: a socket with the tag "w", not in m. see: what somebody is asked and clicks, only passed on, to who watches */
const HALL = "learnable-party.html"; // the "quiz" of a party that has not chosen one yet
const SIX = 6, LATE = 15000, any = () => crypto.getRandomValues(new Uint32Array(1))[0] % 1e6, many = m => m.mode === "all" || m.mode === "sides", sum = p => p.log.reduce((s, l) => s + (WORTH[l[2]] || 0), 0); // many: up to six play, everybody against everybody or two teams
const AT = ["lobby", "tab", "pick", "learn", "quiz", "map", "home", "over", "play", "watch"], HOW = ["ok", "hint", "hint2", "no", "late"], WORTH = { ok: 3, hint: 2, hint2: 1 }, LEFT = 3400, whole = (v, max) => Number.isInteger(v) && v >= 0 && v <= max;
const fling = (a, t) => { // snowballs of one connection: five, each one is back after 5 seconds (4.7 here, messages arrive unevenly), 200 ms apart (150 here). a.g, a.h: as a.e, a.f below
  const l = [0, ...(a.h || [])].map(d => (a.g || 0) - d).filter(x => t - x < 4700); if (l.length >= 5 || t - (a.g || 0) < 150) return false; a.g = t; a.h = l.map(x => t - x); return true; };
const quick = (a, t) => { // emotes of one connection: 200 ms apart (160 here, messages arrive unevenly), at most 10 in 5 seconds. a.e: when the newest one was, a.f: how much older the ones before are
  const l = [0, ...(a.f || [])].map(d => (a.e || 0) - d).filter(x => t - x < 5000); if (l.length >= 10 || t - (a.e || 0) < 160) return false; a.e = t; a.f = l.map(x => t - x); return true; };
const quizOk = q => !!q && /^learnable-[a-z-]{1,60}\.html$/.test(q.page) && text(q.query, 400, 0) && text(q.title, 80) && Array.isArray(q.what) && q.what.length <= 8 && q.what.every(t => text(t, 80)) && whole(q.n, 5000) && q.n > 0 && text(q.check, 12), quizOf = ({ page, query, title, what, n, check }) => ({ page, query, title, what, n, check }), fresh = (id, name, u) => ({ id, name, no: any(), ...(u ? { u } : {}), ready: false, on: true, out: false, log: [], got: [], ms: 0 });
const right = l => Array.isArray(l) && l.length === 3 && whole(l[0], 5000) && whole(l[1], 1e8) && HOW.includes(l[2]);
export class Match extends DurableObject {
  constructor(ctx, env) { super(ctx, env); ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair("ping", "pong")); }
  get m() { return this.ctx.storage.kv.get("m"); }
  set m(v) { this.ctx.storage.kv.put("m", v); }
  async stay() { this.ctx.storage.kv.put("end", Date.now() + WINDOW); await this.ctx.storage.setAlarm(Date.now() + WINDOW); }
  async alarm() {
    const m = this.m, end = this.ctx.storage.kv.get("end") || 0; if (m && this.stuck(m)) { for (const p of m.who) if (!p.on && !p.ms) p.out = true; this.after(m); } if (m && many(m) && m.phase !== "play" && this.begin(m)) { await this.stay(); this.m = m; return this.tell(m); } if (m && end - Date.now() > 1000) return this.ctx.storage.setAlarm(end); // only woken for the round
    if (this.m && this.ctx.getWebSockets().some(s => s.readyState === 1) && Date.now() - (this.m.born || 0) < 12 * 3600e3) return this.stay(); /* somebody is still there, only somewhere else on the site */ await this.end();
  }
  stuck(m, ms = 40000) { const off = m.who.filter(p => !p.on && !p.ms && !p.out); return many(m) && m.phase === "play" && off.length > 0 && m.who.every(p => p.ms || p.out || !p.on) && off.every(p => Date.now() - (p.left || 0) > ms); } // six are not kept waiting by one who has lost the connection
  async wake(m) { if (this.stuck(m, -1)) await this.ctx.storage.setAlarm(Date.now() + 45000); else if (many(m) && m.phase !== "play" && m.who.some(p => p.ready)) await this.ctx.storage.setAlarm(Date.now() + LATE + 500); }
  async end() { for (const ws of this.ctx.getWebSockets()) try { ws.close(4000, "over"); } catch {} await this.ctx.storage.deleteAlarm(); await this.ctx.storage.deleteAll(); }
  async open(quiz, host) { if (this.m) return false; this.m = { born: Date.now(), quiz, host, lock: false, no: [], know: [], phase: "lobby", round: 0, seed: 0, start: 0, who: [] }; await this.stay(); return true; }
  shut(m, id) { return m.no?.includes(id) ? "kicked" : m.lock && !m.who.some(p => p.id === id) && !m.know?.includes(id) ? "locked" : ""; } // may this one come in?
  waits(m) { return (m.wait || []).filter(a => Date.now() - a.at < 12000); } // who still asks. They look again every few seconds
  off(m, id, ip) { return (m.off || []).some(o => o.ip && (o.ip === ip || o.id === id)); }
  own(m, id, u) { return u && m?.phase !== "play" && !m?.who.some(p => p.id === id) && m?.who.find(p => p.u === u && !p.on) || null; } // the empty seat of the same user, who comes back in another tab or on another device
  async look(id, ip, more, u) {
    if (this.own(this.m, id, u)) return { quiz: this.m.quiz };
    const m = this.m, no = m && this.shut(m, id); if (no === "locked") { const a = m.wait?.find(a => a.id === id); if (a) { a.at = Date.now(); this.m = m; } return { error: no, asks: !!m.asks && !this.off(m, id, ip), wait: !!a }; }
    return !m ? { error: "gone" } : no ? { error: no } : this.seat(m, id, more) < 0 ? this.eyes().length < 20 ? { quiz: m.quiz, watch: true } : { error: "busy" } : { quiz: m.quiz };
  }
  async knock(id, ip, name) { // somebody asks to join a locked lobby. Only the name gets through, and only to the host
    const m = this.m; if (!m) return { error: "gone" }; const no = this.shut(m, id); if (no !== "locked") return no ? { error: no } : {}; if (!m.asks || this.off(m, id, ip)) return { error: "locked" };
    const l = this.waits(m); if (l.some(a => a.id === id)) return {}; if (l.length >= 5 || l.filter(a => a.ip === ip).length >= 2 || m.turned?.some(x => x.id === id && Date.now() - x.at < 15000)) return { error: "busy" };
    m.wait = [...l, { id, ip, name, no: crypto.getRandomValues(new Uint32Array(1))[0] % 1e6, at: Date.now() }]; this.m = m; this.tell(m); return {};
  }
  async still(id) { const m = this.m; if (m?.wait?.some(a => a.id === id)) { m.wait = m.wait.filter(a => a.id !== id); this.m = m; this.tell(m); } return {}; } // does not want to any more
  eyes(gone) { return this.ctx.getWebSockets("w").filter(s => s !== gone && s.readyState === 1); }
  pass(o, m, i, all) { // to everybody who watches player i. all: to the other players, too, "done": only to those who have finished
    const to = [...this.eyes(), ...(all ? this.rest(m, i).filter(p => all === true || p.ms || p.out).flatMap(p => this.ctx.getWebSockets(p.id)) : [])], s = JSON.stringify({ ...o, s: i }); for (const ws of to) try { ws.send(s); } catch {}
  }
  ask(m, not) { for (const p of m.who) if (m.phase === "play" && p.id !== not && !p.ms && !p.out) for (const s of this.ctx.getWebSockets(p.id)) try { s.send('{"t":"tell"}'); } catch {} } // somebody has begun to watch: tell everything once
  rest(m, i) { return m.who.filter((_, j) => j !== i); }
  seat(m, id, more) { // who has left makes room for somebody else, but not during a duel
    const i = m.who.findIndex(p => p.id === id); if (many(m) && i < 0 && (!more || m.phase === "play")) return -1; /* a page of an older version knows only two players: it watches */ return i >= 0 ? i : m.who.length < (many(m) ? SIX : 2) ? m.who.length : m.phase === "play" ? -1 : m.who.findIndex(p => !p.on && Date.now() - (p.left || 0) > 20000); // not at once: another quiz means another page
  }
  tell(m, gone) { // each one gets the whole state from the own side. The ids stay here
    const at = s => s?.deserializeAttachment()?.at, live = p => this.ctx.getWebSockets(p.id).find(s => s !== gone && s.readyState === 1), side = p => p && { no: p.no, side: p.side, at: at(live(p)), tip: p.tip, name: p.name, k: p.k, s: p.s, u: p.u, ready: p.ready, on: p.on, out: p.out, log: p.log, got: p.got || [], ms: p.ms, wins: p.wins || 0, host: p.id === m.host }, seen = this.eyes(gone), eyes = seen.length, crowd = seen.map(s => { const a = s.deserializeAttachment() || {}; return { no: a.no, name: a.name, k: a.k, s: a.s, u: a.u, at: a.at, old: a.v ? undefined : 1 }; }), six = many(m);
    for (const ws of this.ctx.getWebSockets()) {
      const [id, watch] = this.ctx.getTags(ws), i = watch ? -1 : m.who.findIndex(p => p.id === id); if (ws === gone || i < 0 && !watch) continue;
      try { ws.send(JSON.stringify({ t: "state", multi: 1, mode: m.mode || (m.team ? "team" : "duel"), look: 1, chat: 640, emo: 200, emos: m.plain ? 0 : 1, fun: m.calm ? 0 : 1, talk: m.mute ? 0 : 1, said: m.said ? { ...m.said, at: undefined, ago: Date.now() - m.said.at } : null, quiz: m.quiz, team: !!m.team, phase: m.phase, round: m.round, seed: m.seed, in: Math.max(0, m.start - Date.now()), lock: !!m.lock, asks: !!m.asks, eyes, crowd, ...(!watch && id === m.host ? { wait: this.waits(m).map(a => ({ no: a.no, name: a.name })), off: (m.off || []).map(o => ({ no: o.no, name: o.name, u: o.u })) } : {}), ...(watch ? { watch: true, who: m.who.map(side) } : { seat: i, me: side(m.who[i]), ...(six ? { seats: m.who.map((p, j) => j === i ? { ...side(p), log: [] } : side(p)) } : { you: side(m.who[1 - i]) }) }) })); } catch {}
    }
  }
  /* ---- up to six: who sits where ---- */
  free(m) { const n = [0, 1].map(s => m.who.filter(p => p.side === s).length); return n[1] < n[0] ? 1 : 0; } // the team with fewer players
  sit(m, s) { // who watches gets a seat. The page connects again then
    const id = this.ctx.getTags(s)[0], a = s.deserializeAttachment() || {}; if (m.who.length >= SIX || m.who.some(p => p.id === id)) return; m.who.push({ ...fresh(id, a.name, a.u), k: a.k, s: a.s, v: 1, side: this.free(m), on: false, left: Date.now() }); m.know = [...(m.know || []), id].slice(-60); try { s.send('{"t":"role"}'); } catch {}
  }
  stand(m, p) { m.who = m.who.filter(x => x !== p); m.know = [...(m.know || []), p.id].slice(-60); for (const o of this.ctx.getWebSockets(p.id)) try { o.send('{"t":"role","watch":true}'); } catch {} }
  play(m, to) { // another way to play. From two to six: who is in the lobby takes a seat, and back: the host and the first one stay
    const was = many(m); m.mode = to; m.team = to === "team"; for (const w of m.who) w.ready = false; if (m.phase === "over") m.phase = "lobby";
    if (many(m) && !was) { for (const p of m.who.filter(p => !p.v)) this.stand(m, p); m.who.forEach((p, i) => { p.side = i % 2; p.wins = 0; p.no ??= any(); }); for (const s of this.eyes()) { const a = s.deserializeAttachment() || {}; if (a.v && (!a.at || ["lobby", "watch"].includes(a.at[0]))) this.sit(m, s); } }
    if (!many(m) && was) { m.who.sort((a, b) => (b.id === m.host) - (a.id === m.host) || !!b.on - !!a.on); for (const p of m.who.slice(2)) this.stand(m, p); for (const p of m.who) p.wins = 0; }
  }
  begin(m) { // everybody is ready: a seed, and off. Of six, those who are not there right now stay behind
    const on = m.who.filter(p => p.on), go = on.length > 1 && on.every(p => p.ready) && m.quiz.page !== HALL && (m.mode !== "sides" || [0, 1].every(s => on.some(p => p.side === s))) && (many(m) || on.length === m.who.length); if (!go || m.phase === "play" || m.who.some(p => !p.on && Date.now() - (p.left || 0) < LATE) /* only on the way to another page */) return false; m.who = on; if (!on.some(p => p.id === m.host)) m.host = on[0].id;
    Object.assign(m, { phase: "play", round: m.round + 1, seed: crypto.getRandomValues(new Uint32Array(1))[0] % 1e9, start: Date.now() + LEFT }); for (const w of m.who) Object.assign(w, { ready: false, out: false, log: [], got: [], ms: 0 }); return true;
  }
  said(m, p, v) { m.said = { no: (m.said?.no || 0) + 1, v, s: m.who.indexOf(p), name: p.name, q: p.tip, at: Date.now() }; } // what has become of the last suggestion: new, yes, no, back. In the state, so that a page that is just loading hears it, too
  async fetch(req) {
    const q = new URL(req.url).searchParams, id = q.get("id"), u = q.get("u"), more = q.get("many") === "1", name = q.get("name").slice(0, 20), m = this.m, old1 = this.own(m, id, u); if (old1) { if (m.host === old1.id) m.host = id; old1.id = id; } // so nobody is there twice
    const i = !m || q.get("watch") ? -1 : this.seat(m, id, more); if (!m || i < 0 && this.eyes().length >= 20) return say({ error: m ? "busy" : "gone" }, 409);
    const no = this.shut(m, id); if (no) return say({ error: no }, 409);
    for (const ws of this.ctx.getWebSockets(id)) try { ws.close(4001, "again"); } catch {}
    const [client, server] = Object.values(new WebSocketPair()); this.ctx.acceptWebSocket(server, i < 0 ? [id, "w"] : [id]); server.serializeAttachment({ name, no: any(), ...(u ? { u } : {}), ...(more ? { v: 1 } : {}) });
    if (i < 0) { if (!m.know?.includes(id)) { m.know = [...(m.know || []), id].slice(-60); this.m = m; } this.tell(m); this.ask(m); return new Response(null, { status: 101, webSocket: client }); }
    const old = m.who[i], same = old?.id === id, side = many(m) ? old?.side ?? this.free(m) : undefined; m.who[i] = same ? { ...old, on: true, name, ...(u ? { u } : {}) } : { ...fresh(id, name, u), side }; if (more) m.who[i].v = 1; else delete m.who[i].v; if (!same && !many(m) && m.who[1 - i]) m.who[1 - i].wins = 0; if (!m.host || !same && old?.id === m.host) m.host = (this.rest(m, i).find(p => p.on) || this.rest(m, i)[0] || m.who[i]).id; if (!same && m.phase === "over") m.phase = "lobby";
    this.m = m; await this.stay(); await this.wake(m); this.tell(m); if (m.who[i].ms) this.ask(m, id); return new Response(null, { status: 101, webSocket: client });
  }
  user(no) { const e = this.env.LOCAL ? this.env.STORE : this.env.STORE.jurisdiction("eu"); return e.get(e.idFromName("u:" + no)); }
  looks(ws, v, me) { const m = this.m, i = m ? m.who.findIndex(p => p.id === this.ctx.getTags(ws)[0]) : -1; if (!m) return; const k = lookOf(v.k, true, me), n = pairOk(v.s, 1e6) ? v.s : undefined /* points and stars, for the card */, a = ws.deserializeAttachment() || {}, was = i < 0 ? a : m.who[i]; if (JSON.stringify([k, n]) === JSON.stringify([was.k, was.s])) return; if (i < 0) ws.serializeAttachment({ ...a, k, s: n }); else { m.who[i].k = k; m.who[i].s = n; this.m = m; } return this.tell(m); }
  async webSocketMessage(ws, msg) {
    let v; try { if (typeof msg !== "string" || msg.length > 60000) return; v = JSON.parse(msg); } catch { return; }
    const m = this.m, i = m ? m.who.findIndex(p => p.id === this.ctx.getTags(ws)[0]) : -1; if (!m || !v) return;
    if (v.t === "emo") { if (m.plain) return; const a = ws.deserializeAttachment() || {}, t = Date.now(); if (!whole(v.v, 9) /* six for everybody, the others are earned */ || !quick(a, t)) return; ws.serializeAttachment(a); const s = JSON.stringify({ t: "emo", v: v.v, s: i, name: i < 0 ? a.name : m.who[i].name }); for (const o of this.ctx.getWebSockets()) if (o !== ws) try { o.send(s); } catch {} return; }
    if (v.t === "toss") { // a snowball at w, only for fun and only in the lobby. The host can turn it off
      const a = ws.deserializeAttachment() || {}, no = i < 0 ? a.no : m.who[i].no; if (m.calm || m.phase === "play" || !whole(v.w, 1e6) || v.w === no || !m.who.some(p => p.no === v.w) && !this.eyes().some(s => s.deserializeAttachment()?.no === v.w) || !fling(a, Date.now())) return;
      ws.serializeAttachment(a); const s = JSON.stringify({ t: "toss", n: no, w: v.w }); for (const o of this.ctx.getWebSockets()) if (o !== ws) try { o.send(s); } catch {} return;
    }
    if (v.t === "chat") { // only passed on, never stored
      if (m.mute) return; const a = ws.deserializeAttachment() || {}, t = Date.now(), v1 = plain(v.v); if (!spoken(v1) || t - (a.c || 0) < 400) return; ws.serializeAttachment({ ...a, c: t });
      const s = JSON.stringify({ t: "chat", v: v1, s: i, name: i < 0 ? a.name : m.who[i].name, ...(text(v.n, 12) ? { n: v.n } : {}) }); for (const o of this.ctx.getWebSockets()) if (o !== ws) try { o.send(s); } catch {} return;
    }
    if (v.t === "at") { // where somebody is right now. p: the page. Kept with the connection only
      if (!AT.includes(v.v) || v.p !== undefined && !/^learnable-[a-z-]{1,60}\.html$/.test(v.p)) return; ws.serializeAttachment({ ...(ws.deserializeAttachment() || {}), at: v.p ? [v.v, v.p] : [v.v] }); return this.tell(m);
    }
    if (v.t === "look") { // how I look: only if I have chosen something, else without k
      const [no, pass] = Array.isArray(v.u) ? v.u : [], asks = (HONOR.includes(v.k?.t) || Array.isArray(v.k?.b) && v.k.b.some(x => PROVED[String(x).split(".")[0]])) && NO.test(no) && text(pass, 200), me = asks ? await this.user(no).proof(await hash(pass)) : {}; if (asks) { const { u, ...o } = v; return this.looks(ws, o, me); }
      return this.looks(ws, v); }
    if (v.t === "sit") { if (i >= 0 || !many(m) || m.phase === "play" || !(ws.deserializeAttachment() || {}).v) return; this.sit(m, ws); this.m = m; return this.tell(m); } // who watches wants to play
    if (i < 0) return; const p = m.who[i], you = many(m) ? undefined : m.who[1 - i], now = m.phase === "play" && v.r === m.round && !p.ms && !p.out;
    if (v.t === "name") { p.name = String(v.v).slice(0, 20); if (NO.test(v.u)) p.u = v.u; this.m = m; return this.tell(m); }
    if (["team", "mode", "stand", "set", "lock", "kick", "swap", "pick", "asks", "let", "back", "hide"].includes(v.t)) { if (p.id !== m.host) return; } // only who opened the lobby
    if (v.t === "tip") { // a guest suggests a quiz, without q: taken back. The host says no: v 0. Yes is "pick"
      if (p.id === m.host) { const o = m.who.find(o => o !== p && o.tip && (v.w === undefined || o.no === v.w)); if (!o) return; this.said(m, o, "no"); delete o.tip; } else if (v.q) { if (!quizOk(v.q)) return; p.tip = { ...quizOf(v.q), lang: text(v.q.lang, 5) ? v.q.lang : "" }; this.said(m, p, "new"); } else { if (!p.tip) return; this.said(m, p, "back"); delete p.tip; } this.m = m; return this.tell(m);
    }
    if (v.t === "lock") { m.lock = !!v.v; if (!m.lock) { m.asks = false; m.wait = []; } this.m = m; return this.tell(m); }
    if (v.t === "set") { if (v.k === "fun") m.calm = !v.v; else if (v.k === "emos") m.plain = !v.v; else if (v.k === "chat") m.mute = !v.v; else if (v.k === "wins" && m.phase !== "play") for (const w of m.who) w.wins = 0; else return; this.m = m; return this.tell(m); } // the settings of the party
    if (v.t === "asks") { m.asks = !!v.v && m.lock; if (!m.asks) m.wait = []; this.m = m; return this.tell(m); }
    if (v.t === "back") { const o = m.off?.find(o => o.no === v.w); if (!o) return; m.off = m.off.filter(x => x !== o); m.no = (m.no || []).filter(x => x !== o.id); this.m = m; return this.tell(m); } // ignored or removed: taken back
    if (v.t === "let") { // v: 1 may come in, 0 not now, -1 ignored: this one and its address cannot ask here again
      const a = m.wait?.find(a => a.no === v.w); if (!a) return; m.wait = m.wait.filter(x => x !== a); if (v.v === 1) m.know = [...(m.know || []), a.id].slice(-60); else if (v.v === -1) m.off = [...(m.off || []), { no: a.no, id: a.id, ip: a.ip, name: a.name }].slice(-60); else m.turned = [...(m.turned || []), { id: a.id, at: Date.now() }].slice(-20); this.m = m; return this.tell(m);
    }
    if (v.t === "hide") { if (!text(v.n, 12)) return; const s = JSON.stringify({ t: "hide", n: v.n, v: !!v.v }); for (const o of this.ctx.getWebSockets()) try { o.send(s); } catch {} return; } // a message is hidden for everybody, or shown again
    if (v.t === "kick" && (v.w !== undefined || m.phase !== "play")) { // w: somebody who watches, else the other player
      const s = v.w !== undefined ? this.eyes().find(s => s.deserializeAttachment()?.no === v.w) : null, o = s ? null : v.w === undefined ? you : m.who.find(o => o !== p && o.no === v.w), id = s ? this.ctx.getTags(s)[0] : o?.id; if (!id || o && !many(m) && m.phase === "play") return; m.no = [...(m.no || []), id].slice(-60); m.off = [...(m.off || []), { no: crypto.getRandomValues(new Uint32Array(1))[0] % 1e6, id, ...((u => u ? { u } : {})(s ? s.deserializeAttachment().u : o.u)), name: s ? s.deserializeAttachment().name : o.name }].slice(-60);
      if (o && many(m)) { if (m.phase === "play") { o.out = o.gone = true; this.after(m); } else { m.who = m.who.filter(x => x !== o); this.begin(m); } } else if (o) { m.who = [p]; p.ready = false; p.wins = 0; if (m.phase === "over") m.phase = "lobby"; } this.m = m; for (const o of this.ctx.getWebSockets(id)) try { o.close(4003, "kicked"); } catch {} return this.tell(m, s);
    }
    if (v.t === "swap" && m.phase !== "play") { // who watches takes the seat of the other player, who watches then
      const s = this.eyes().find(s => s.deserializeAttachment()?.no === v.w); if (!s) return; if (many(m)) { if (!(s.deserializeAttachment() || {}).v) return; this.sit(m, s); this.m = m; return this.tell(m); } m.who[1 - i] = { ...fresh(this.ctx.getTags(s)[0], s.deserializeAttachment().name), on: false, left: Date.now() }; p.ready = false; p.wins = 0; if (m.phase === "over") m.phase = "lobby"; if (you) m.know = [...(m.know || []), you.id].slice(-60); this.m = m;
      try { s.send('{"t":"role"}'); } catch {} if (you) for (const o of this.ctx.getWebSockets(you.id)) try { o.send('{"t":"role","watch":true}'); } catch {} return this.tell(m);
    }
    if (v.t === "pick" && m.phase !== "play") { // the quiz: q while the host is still looking around, done: this one
      if (v.q && !quizOk(v.q)) return; if (v.done && v.q) { m.quiz = quizOf(v.q); m.phase = "lobby"; for (const w of m.who) { w.ready = false; if (w.tip) this.said(m, w, w.tip.page === m.quiz.page && w.tip.query === m.quiz.query ? "yes" : "no"); delete w.tip; } this.m = m; await this.stay(); }
      const s = JSON.stringify({ t: "pick", q: v.q && !v.done ? { ...quizOf(v.q), lang: text(v.q.lang, 5) ? v.q.lang : "" } : null }); for (const o of this.ctx.getWebSockets()) if (o !== ws) try { o.send(s); } catch {} return v.done && this.tell(m);
    }
    if ((v.t === "team" || v.t === "mode" && ["duel", "team", "all", "sides"].includes(v.v)) && m.phase !== "play") { this.play(m, v.t === "mode" ? v.v : v.v ? "team" : "duel"); this.m = m; return this.tell(m); }
    if (v.t === "stand" && many(m) && m.phase !== "play") { const o = m.who.find(o => o !== p && o.no === v.w); if (!o) return; this.stand(m, o); if (this.begin(m)) await this.stay(); this.m = m; return this.tell(m); } // the host lets somebody watch
    if (v.t === "side" && m.mode === "sides" && m.phase !== "play") { // to the other team: oneself, or the host somebody else (w)
      const o = v.w === undefined ? p : p.id === m.host && m.who.find(o => o.no === v.w); if (!o || !whole(v.v, 1) || o.side === v.v || m.who.filter(x => x.side === v.v).length >= SIX / 2) return; o.side = v.v; o.ready = false; this.m = m; return this.tell(m);
    }
    if (v.t === "got" && now && m.team && Array.isArray(v.i) && v.i.length <= m.quiz.n && v.i.every(x => whole(x, m.quiz.n - 1))) {
      p.got = [...new Set([...(p.got || []), ...v.i])]; this.m = m; if (you) for (const s of this.ctx.getWebSockets(you.id)) try { s.send(JSON.stringify({ t: "got", r: m.round, i: v.i })); } catch {} return this.pass({ t: "got", r: m.round, i: v.i }, m, i);
    }
    if (v.t === "ready" && m.phase !== "play") {
      p.ready = !!v.v && m.quiz.page !== HALL; /* a party without a quiz cannot begin */ if (p.ready && this.begin(m)) await this.stay(); else await this.wake(m);
      this.m = m; return this.tell(m);
    }
    if (v.t === "a" && now && right(v.l) && p.log.length < m.quiz.n && !p.log.some(l => l[0] === v.l[0])) {
      p.log.push(v.l); this.m = m; return this.pass({ t: "a", r: m.round, l: v.l }, m, i, true);
    }
    if (v.t === "see" && now) { // k: place in the list, w: what was clicked instead, ok and no: everything so far
      const n = m.quiz.n, l = x => Array.isArray(x) && x.length <= n && x.every(y => whole(y, n - 1)), all = l(v.ok) && l(v.no); if (whole(v.k, n - 1) && (v.w === undefined || text(v.w, 60, 0))) this.pass({ t: "see", r: m.round, k: v.k, w: v.w, ...(all ? { ok: v.ok, no: v.no } : {}) }, m, i, "done"); return;
    }
    if (v.t === "log" && now && Array.isArray(v.l) && v.l.length <= m.quiz.n && v.l.length >= p.log.length && v.l.every(right)) { p.log = v.l; if (whole(v.ms, 1e8)) p.ms = v.ms; this.after(m); if (p.ms) this.ask(m, p.id); return; } // everything at once: at the end, and when the connection was lost
    if (v.t === "quit") {
      if (m.phase === "play") { p.out = true; return this.after(m); } m.who.splice(i, 1); if (!m.who.length) return this.end(); if (p.id === m.host) m.host = (m.who.find(o => o.on) || m.who[0]).id; if (many(m)) { if (this.begin(m)) await this.stay(); } else { for (const w of m.who) { w.ready = false; w.wins = 0; } if (m.phase === "over") m.phase = "lobby"; } this.m = m; this.tell(m); try { ws.close(4002, "bye"); } catch {}
    }
  }
  after(m) {
    if (m.phase === "play" && m.who.every(p => p.ms || p.out)) { // wins: of the duels these two had, the same rule as in duel.js
      m.phase = "over"; if (many(m)) { for (const p of this.best(m)) p.wins = (p.wins || 0) + 1; m.who = m.who.filter(p => !p.gone); this.m = m; return this.tell(m); }
      const [a, b] = m.who, n = sum, won = !b || m.team || a.out && b.out ? 0 : a.out ? -1 : b.out ? 1 : n(a) - n(b) || (Math.abs(a.ms - b.ms) < 100 ? 0 : b.ms - a.ms); if (won) { const p = won > 0 ? a : b; p.wins = (p.wins || 0) + 1; }
    }
    this.m = m; this.tell(m); this.wake(m);
  }
  best(m) { // who has won, of up to six: more points, then the faster time. A team counts with the average of its players. Nobody: a draw. The same rule as in duel.js
    const in1 = m.who.filter(p => !p.out), of = m.mode === "sides" ? [0, 1].map(s => in1.filter(p => p.side === s)).filter(l => l.length) : in1.map(p => [p]), avg = (l, f) => l.reduce((s, p) => s + f(p), 0) / l.length, l = of.map(l => ({ l, n: avg(l, sum), ms: avg(l, p => p.ms) })).sort((a, b) => b.n - a.n || a.ms - b.ms), [a, b] = l;
    return a && (!b || a.n !== b.n || b.ms - a.ms >= 100) ? a.l : [];
  }
  async webSocketClose(ws) { this.gone(ws); try { ws.close(1000, "bye"); } catch {} }
  async webSocketError(ws) { this.gone(ws); }
  gone(ws) {
    const m = this.m, id = this.ctx.getTags(ws)[0], p = m?.who.find(p => p.id === id); if (m && this.ctx.getTags(ws)[1]) return this.tell(m, ws); if (!p || !p.on || this.ctx.getWebSockets(id).some(s => s !== ws && s.readyState === 1)) return; p.on = p.ready = false; p.left = Date.now(); this.m = m; this.tell(m); this.wake(m);
  }
}

export default {
  async fetch(req, env) {
    if (req.method === "OPTIONS") return new Response(null, { headers: HEAD });
    try {
      const url = new URL(req.url), q = url.searchParams, [kind, id, what] = url.pathname.split("/").slice(1), m = req.method, ip = req.headers.get("CF-Connecting-IP") || "local";
      if (env.LIMIT && !env.LOCAL && !(await env.LIMIT.limit({ key: ip })).success) return say({ error: "slow" }, 429);
      if (+req.headers.get("Content-Length") > MAX + 9000) return say({ error: "large" }, 413);
      const store = env.LOCAL ? env.STORE : env.STORE.jurisdiction("eu"), at = n => store.get(store.idFromName(n)); // stored in the EU
      const auth = await hash((req.headers.get("Authorization") || "").replace(/^Bearer /, "")), body = m === "PUT" || m === "POST" ? await req.json() : {}, out = r => say(r, r.error ? { gone: 404, newer: 409, busy: 409, locked: 409, kicked: 409, full: 409, many: 409, denied: 403 }[r.error] || 400 : 200);

      if (kind === "r" && /^[0-9a-f]{32}$/.test(id)) {
        if (m === "GET") return out(await at("r:" + id).read(auth, +q.get("v") || 0));
        if (m === "PUT") {
          const { v, data, moved, w } = body; if (!Number.isInteger(v) || v < 0 || !(moved ? typeof moved === "object" && JSON.stringify(moved).length < 40000 : text(data, MAX))) return say({ error: "bad" }, 400);
          return out(await at("r:" + id).write(auth, v, data, moved, text(w, 40) ? w : ""));
        }
        if (m === "DELETE") return out(await at("r:" + id).drop(auth));
      }
      if (kind === "p" && !id && m === "POST") {
        if (!/^[0-9a-f]{32}$/.test(body.tid) || !text(body.box, 400)) return say({ error: "bad" }, 400);
        for (let i = 0; i < 8; i++) {
          const code = String(crypto.getRandomValues(new Uint32Array(1))[0] % 1e6).padStart(6, "0"), until = await at("p:" + code).open({ tid: body.tid, box: body.box, host: auth }); if (until) return say({ code, until });
        }
        return say({ error: "full" }, 503);
      }
      if (kind === "p" && /^\d{6}$/.test(id)) {
        const p = at("p:" + id);
        if (m === "GET" && !what) return out(await p.look(auth));
        if (m === "GET" && what === "answer") return out(await p.result(q.get("id") || ""));
        if (m === "DELETE") return out(await p.shut(auth));
        if (m === "POST" && what === "answer") { const { no, pub, box } = body; if (!no && !(text(pub, 200) && text(box, 400))) return say({ error: "bad" }, 400); return out(await p.answer(auth, no ? { no: 1 } : { pub, box })); }
        if (m === "POST" && (what === "ask" || what === "claim")) {
          if (what === "ask" ? !(text(body.pub, 200) && text(body.name, 60)) : !(text(body.tid, 32, 32) && text(body.who, 40))) return say({ error: "bad" }, 400);
          const guard = at("i:" + await hash("learnable " + ip)); if (await guard.tries() >= 5) return say({ error: "wait" }, 429);
          const r = what === "ask" ? await p.ask(body.pub, body.name) : await p.claim(body.tid, body.who); if (r.error === "gone") await guard.wrong(); return out(r);
        }
      }
      if (kind === "u" && !id && m === "POST") { // a number at random. Taken: one digit more after a few tries, so there is always room
        if (!text((req.headers.get("Authorization") || "").replace(/^Bearer /, ""), 80, 20)) return say({ error: "bad" }, 400);
        for (let i = 0; i < 24; i++) { const n = 6 + Math.floor(i / 3), [a, ...b] = crypto.getRandomValues(new Uint32Array(3)), no = 1 + a % 9 + b.map(x => String(x % 1e9).padStart(9, "0")).join("").slice(0, n - 1); if (await at("u:" + no).born(auth)) return say({ id: no }); }
        return say({ error: "full" }, 503);
      }
      if (kind === "u" && NO.test(id)) {
        const me = at("u:" + id), guard = at("i:" + await hash("learnable friend " + ip)), counts = r => r.error === "gone" ? guard.wrong() : 0;
        if (m === "GET" && what === "ws") { // the password as a subprotocol: an address would end up in logs
          const [p, pass] = (req.headers.get("Sec-WebSocket-Protocol") || "").split(/,\s*/); if (req.headers.get("Upgrade") !== "websocket" || p !== "learn" || !text(pass, 80, 20)) return say({ error: "bad" }, 400);
          return me.fetch("https://user/", { headers: { Upgrade: "websocket", "X-No": id, "X-Auth": await hash(pass) } });
        }
        if (m === "POST" && what === "link") { if (await guard.tries() >= 10) return say({ error: "wait" }, 429); const r = await me.known(body.k); await counts(r); return out(r); }
        if (m === "POST" && !what) { const asks = body.t === "add"; if (asks && await guard.tries() >= 10) return say({ error: "wait" }, 429); if (body.t === "daily") body.right = num(body.d, 1e5) && body.d >= today() - 7 && body.d <= today() ? await answersOf(body.d, env) : null; const r = await me.mine(id, auth, body); if (asks) await counts(r); return out(r); }
      }
      if (kind === "d") {
        const duel = n => { const e = env.LOCAL ? env.MATCH : env.MATCH.jurisdiction("eu"); return e.get(e.idFromName("d:" + n)); }, me = q.get("id") || "";
        if (!id && m === "POST") {
          if (!quizOk(body)) return say({ error: "bad" }, 400); const host = /^[\w-]{16,40}$/.test(body.me) ? body.me : "";
          for (let i = 0; i < 8; i++) { const code = String(crypto.getRandomValues(new Uint32Array(1))[0] % 1e6).padStart(6, "0"); if (await duel(code).open(quizOf(body), host)) return say({ code }); }
          return say({ error: "full" }, 503);
        }
        if (/^\d{6}$/.test(id) && what === "ask" && /^[\w-]{16,40}$/.test(me)) { if (m === "DELETE") return out(await duel(id).still(me)); const name = body.name || ""; if (m === "POST") return text(name, 20, 0) ? out(await duel(id).knock(me, await hash("learnable ask " + id + ip), name)) : say({ error: "bad" }, 400); }
        if (/^\d{6}$/.test(id) && m === "GET" && /^[\w-]{16,40}$/.test(me)) {
          const guard = at("i:" + await hash("learnable duel " + ip)), name = q.get("name") || ""; if (await guard.tries() >= 10) return say({ error: "wait" }, 429);
          if (what === "ws") return req.headers.get("Upgrade") === "websocket" && text(name, 80, 0) ? duel(id).fetch(`https://duel/?id=${me}&name=${encodeURIComponent(name)}${q.get("watch") ? "&watch=1" : ""}${q.get("many") === "1" ? "&many=1" : ""}${NO.test(q.get("u")) ? "&u=" + q.get("u") : ""}`, { headers: { Upgrade: "websocket" } }) : say({ error: "bad" }, 400);
          const r = await duel(id).look(me, await hash("learnable ask " + id + ip), q.get("many") === "1", q.get("u")); if (r.error === "gone") await guard.wrong(); return out(r);
        }
      }
      return say({ error: "unknown" }, 404);
    } catch (e) { const bad = e instanceof SyntaxError; return say({ error: bad ? "bad" : "broken" }, bad ? 400 : 500); }
  }
};
