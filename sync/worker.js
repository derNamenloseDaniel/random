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
const NO = /^[1-9]\d{5,30}$/, WEEK = 7 * 864e5, OPEN = 30 * 6e4, MONTH = 30 * 864e5, TALK = 100, SAY = 200, FRIENDS = 50, ASKED = 20, num = (v, max) => Number.isInteger(v) && v >= 0 && v <= max;
const pairOk = (v, max) => Array.isArray(v) && v.length === 2 && v.every(n => num(n, max)), bestOk = b => typeof b === "object" && !Array.isArray(b) && Object.keys(b).length <= 500 && Object.entries(b).every(([k, v]) => /^[a-z]+\|[\w:.-]{1,60}$/.test(k) && pairOk(v, 5000));
const cardOk = c => !!c && typeof c === "object" && text(c.n, 20, 0) && /^[a-z-]{1,20}$/.test(c.f) && num(c.p, 1e6) && num(c.s, 1e6) && Array.isArray(c.l) && c.l.length === 4 && c.l.every(v => num(v, 9999)) && typeof c.c === "string" && /^([A-Z]{2}[1-9]){0,300}$/.test(c.c) && pairOk(c.w || [0, 0], 1e5) && bestOk(c.b || {}), cardOf = ({ n, f, p, s, l, c, w = [0, 0], b = {}, k }, honor) => ({ n, f, p, s, l, c, w, b, ...(lookOf(k, false, honor) ? { k: lookOf(k, false, honor) } : {}) }), short = ({ b, ...c }) => c;
/* The look of a player (geoguessr/learn/cosmetics.js): f frame, t title, n name color, b up to three badges as "id.grade", a title or badge "l-JP" is for a country. In a duel also p, the picture. Only what is on this list gets through, everything else is left out and the rest still holds */
const LOOK = { f: "ring1 ring2 ring3 pencil contour stars crown compass globe city bollard road dial amber laurel flame bolt swords links".split(" "),
  t: "professor explorer atlas stars pro daredevil written africa asia europe northam southam oceania world cities bollards poles plates lines roads phone writing pairs memory proofs days run rush duel wins friend tough close trip slow".split(" "),
  n: "sea leaf fire royal gold".split(" "),
  b: "perfect school areas stars quizzes pro hard written lands world cities bollards poles plates lines roads phone writing pairs memory proofs evergreen days run rush duel wins team friend tough close trip slow africa asia europe northam southam oceania".split(" ") }, LAND = /^l-[A-Z]{2}$/;
/* Titles that only one person has. Who: the secret HONORS, "<number>=founder,<number>=chief" (npx wrangler secret put HONORS). It is not in here, because this repository is public */
const HONOR = "founder chief".split(" "), honorOf = (env, no) => { const t = no && String(env.HONORS || "").split(",").map(s => s.trim().split("=")).find(([n]) => n === no)?.[1]; return HONOR.includes(t) ? t : ""; };
function lookOf(k, pic, honor) {
  if (!k || typeof k !== "object") return; const o = {}; if (pic && typeof k.p === "string" && /^[a-z-]{1,20}$/.test(k.p)) o.p = k.p; for (const x of ["f", "t", "n"]) if (typeof k[x] === "string" && (LOOK[x].includes(k[x]) || x === "t" && (LAND.test(k.t) || honor && k.t === honor))) o[x] = k[x];
  const b = (Array.isArray(k.b) ? k.b.slice(0, 9) : []).filter((v, i, a) => { const [id, g, more] = typeof v === "string" ? v.split(".") : []; return more === undefined && /^[123]$/.test(g) && (LOOK.b.includes(id) || LAND.test(id)) && a.indexOf(v) === i; }).slice(0, 3); if (b.length) o.b = b; return Object.keys(o).length ? o : undefined;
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
     t:<number>  the messages with a friend, see "messages"      chats  {number: {n: unread, r: read until, m: 1 muted}}      mute  1: friends may not write to me
     A change is told to the objects of the friends, and each one tells its open pages. Nobody has to ask again and again ---- */
  other(no) { const e = this.env.LOCAL ? this.env.STORE : this.env.STORE.jurisdiction("eu"); return e.get(e.idFromName("u:" + no)); }
  pals() { return this.kv.get("pals") || {}; }
  pal(no, state, card) { // no state: not any more. Always read again: something else may have happened while another object was asked
    const l = this.pals(), on = this.kv.get("on") || {}; if (state) { if (l[no]?.[0] !== state) l[no] = [state, Date.now()]; if (card) this.kv.put("c:" + no, card); } else { delete l[no]; this.kv.delete("c:" + no); if (no in on) { delete on[no]; this.kv.put("on", on); } for (const x of this.inbox()) if (x.no === no) this.drop(x.id); this.kv.put("sent", { ...this.sent(), [no]: undefined }); const c = this.chats(); this.kv.delete("t:" + no); if (c[no]) { delete c[no]; this.kv.put("chats", c); } } this.kv.put("pals", l);
  }
  inbox() { return (this.kv.get("inbox") || []).filter(x => x.t !== "duel" || Date.now() - x.at < OPEN); } // an invitation is valid as long as a lobby
  sent() { return Object.fromEntries(Object.entries(this.kv.get("sent") || {}).filter(([, x]) => x && Date.now() - x.at < OPEN)); }
  drop(id) { this.kv.put("inbox", this.inbox().filter(x => x.id !== id)); this.kv.delete("v:" + id); }
  friends() { return Object.entries(this.pals()).filter(([, p]) => p[0] === "ok").map(([no]) => no); }
  each(list, f) { this.ctx.waitUntil(Promise.allSettled(list.map(no => f(this.other(no), no)))); }
  tell(o) { const s = JSON.stringify(o); for (const ws of this.ctx.getWebSockets()) try { ws.send(s); } catch {} }
  honor(auth) { const u = this.kv.get("user"); return u && same(u.auth, auth) ? honorOf(this.env, u.no) : ""; } // for a duel: is it really this player
  all() { const on = this.kv.get("on") || {}, honor = honorOf(this.env, this.kv.get("user")?.no); return { t: "all", ...(honor ? { honor } : {}), pals: Object.entries(this.pals()).map(([no, [s, at]]) => ({ no, s, at, card: short(this.kv.get("c:" + no) || {}), ...(on[no] ? { on: on[no] } : {}) })), off: this.kv.get("off") || {}, inbox: this.inbox(), sent: this.sent(), chat: this.news() }; }
  done(o) { const a = this.all(); this.tell(a); return { ...a, ...o }; } // what I asked for has changed something: all my pages show it

  async mine(no, auth, b) { // what the owner of the number wants. b.t: what. Everything that shows me to somebody brings my card along
    const u = this.kv.get("user"); if (!u || !same(u.auth, auth)) return { error: "denied" }; if (!u.no) this.kv.put("user", { ...u, no });
    if (b.card !== undefined) { if (!cardOk(b.card)) return { error: "bad" }; const c = cardOf(b.card, honorOf(this.env, no)), changed = JSON.stringify(c) !== JSON.stringify(this.kv.get("card")); if (changed) { this.kv.put("card", c); this.each(this.friends(), o => o.carded(no, c)); } }
    const { t } = b, to = b.no, card = this.kv.get("card"), p = this.pals()[to]?.[0], open = this.friends().length < FRIENDS;
    if (t === "get" || t === "card") return this.all();
    if (t === "bests") return { b: Object.fromEntries(this.friends().map(n => [n, Object.fromEntries(Object.entries(this.kv.get("c:" + n)?.b || {}).filter(([k]) => k.split("|")[0] === b.s))]).filter(([, v]) => Object.keys(v).length)) }; // how good my friends are on one map
    if (t === "link") { let l = this.kv.get("link"); if (!card) return { error: "bad" }; if (b.fresh || !l || l.until - Date.now() < WEEK / 7) this.kv.put("link", l = { k: Array.from(crypto.getRandomValues(new Uint8Array(12)), x => x.toString(16).padStart(2, "0")).join(""), until: Date.now() + WEEK }); return { link: l }; }
    if (t === "erase") { const l = Object.keys(this.pals()); await Promise.allSettled(l.map(n => this.other(n).parted(no, true))); for (const ws of this.ctx.getWebSockets()) try { ws.close(4004, "erased"); } catch {} await this.ctx.storage.deleteAlarm(); await this.ctx.storage.deleteAll(); return {}; }
    if (t === "read") { const v = text(b.id, 20) && this.kv.get("v:" + b.id); return v ? { v } : { error: "gone" }; }
    if (t === "reply" || t === "done") { // s: "yes" coming, "later" after this round, "no". done: a challenge was begun or put away
      const x = this.inbox().find(x => x.id === b.id), s = t === "done" ? "no" : b.s; if (!x) return { error: "gone" }; if (!["yes", "later", "no"].includes(s)) return { error: "bad" };
      if (s === "later") this.kv.put("inbox", this.inbox().map(y => y.id === x.id ? { ...y, s } : y)); else this.drop(x.id); if (x.t === "duel") this.each([x.no], o => o.heard(no, x.id, s)); return this.done();
    }
    if (t === "undo") { const l = Object.entries(this.sent()).filter(([n]) => !b.no || n === b.no); this.kv.put("sent", b.no ? { ...this.sent(), [b.no]: undefined } : {}); for (const [n, x] of l) this.each([n], o => o.undone(no, x.id)); return this.done(); } // the lobby is gone, or its second seat is taken
    if (t === "mail") { if (b.v === false) this.kv.put("mute", 1); else this.kv.delete("mute"); return this.done(); } // may friends write to me?
    if (!NO.test(to)) return { error: "bad" }; if (to === no) return { error: "self" };
    if (["talk", "write", "unwrite", "clear", "mute"].includes(t)) return p === "ok" ? this.chat(no, to, b) : { error: "gone" };
    if (t === "add" || t === "yes") { // by number: the other one has to agree. With the k of a link: at once
      if (!card) return { error: "bad" }; if (p === "ok") return this.done({ s: "ok" }); if (t === "yes" && p !== "in") return { error: "gone" }; if (!open || !p && Object.values(this.pals()).filter(q => q[0] === "out").length >= ASKED) return { error: "full" };
      const off = this.kv.get("off") || {}; if (off[to] !== undefined) { delete off[to]; this.kv.put("off", off); }
      this.pal(to, "out"); // before the question: if both ask at the same moment, both find it
      const r = await this.other(to).wished(no, card, this.at(), text(b.k, 40) ? b.k : ""); if (r.error) { if (this.pals()[to]?.[0] === "out") this.pal(to, r.error === "gone" && !b.k ? "" : p); if (p) this.done(); return r; }
      if (this.pals()[to]?.[0] !== "ok") this.pal(to, r.s, r.card); if (r.s === "ok") this.seen(to, r.at); return this.done({ s: r.s });
    }
    if (t === "no") { this.pal(to); if (p === "ok" || p === "out") this.each([to], o => o.parted(no)); return this.done(); } // removed, taken back, or declined: who asked is not told
    if (t === "block") { const off = this.kv.get("off") || {}, name = this.kv.get("c:" + to)?.n || ""; if (Object.keys(off).length >= 200) return { error: "full" }; this.kv.put("off", { ...off, [to]: name }); this.pal(to); this.each([to], o => o.parted(no)); return this.done(); }
    if (t === "send") { // a finished round, for a friend to beat. v: as it is in the link of a challenge
      if (p !== "ok") return { error: "gone" }; if (!quizOk(b.q) || !text(b.v, 9000) || !/^[\w.%~!*'()-]+$/.test(b.v) || !num(b.right, b.q.n) || !num(b.ms, 1e8)) return { error: "bad" }; return this.other(to).given(no, { t: "vs", q: { ...quizOf(b.q), lang: text(b.q.lang, 5) ? b.q.lang : "" }, right: b.right, of: num(b.of, 5000) ? b.of : b.q.n, ms: b.ms }, b.v);
    }
    if (t === "invite") { // into my lobby. Another one to the same friend replaces it
      if (p !== "ok") return { error: "gone" }; if (!quizOk(b.q) || !/^\d{6}$/.test(b.code)) return { error: "bad" }; const r = await this.other(to).given(no, { t: "duel", q: { ...quizOf(b.q), lang: text(b.q.lang, 5) ? b.q.lang : "" }, code: b.code }); if (r.error) return r;
      this.kv.put("sent", { ...this.sent(), [to]: { id: r.id, code: b.code, at: Date.now(), s: "sent" } }); return this.done();
    }
    if (t === "free") { const off = this.kv.get("off") || {}; delete off[to]; this.kv.put("off", off); return this.done(); }
    return { error: "bad" };
  }
  /* what the objects of other users say. from: their number, it was checked over there */
  async wished(from, card, at, k) { // wants to be a friend
    if (!this.kv.get("user")) return { error: "gone" }; const p = this.pals()[from]?.[0], l = this.kv.get("link"), off = (this.kv.get("off") || {})[from] !== undefined, mine = this.kv.get("card");
    if (k && (off || !l || !same(l.k, k) || l.until < Date.now())) return { error: "gone" }; if (off) return { s: "out" }; // blocked: that is not told
    if (p === "ok" || k || p === "out") { if (p !== "ok" && this.friends().length >= FRIENDS) return { error: "full" }; this.pal(from, "ok", card); this.seen(from, at); this.tell(this.all()); return { s: "ok", card: mine, at: this.at() }; }
    if (!p && Object.values(this.pals()).filter(q => q[0] === "in").length >= ASKED) return { error: "full" }; this.pal(from, "in", faceOf(card)); this.tell(this.all()); return { s: "out", card: {} };
  }
  async given(from, x, v) {
    if (this.pals()[from]?.[0] !== "ok") return { error: "gone" }; let l = this.inbox(); if (x.t === "duel") l = l.filter(y => y.t !== "duel" || y.no !== from); else if (l.filter(y => y.t === "vs" && y.no === from).length >= 5) return { error: "many" }; if (l.length >= 30) return { error: "many" };
    const id = crypto.randomUUID().slice(0, 13); if (v) this.kv.put("v:" + id, v); this.kv.put("inbox", [...l, { id, no: from, at: Date.now(), ...x }]); this.tell(this.all()); return { id };
  }
  async heard(from, id, s) { const l = this.sent(); if (l[from]?.id !== id) return; l[from].s = s; this.kv.put("sent", l); this.tell(this.all()); } // the answer to an invitation
  async undone(from, id) { const x = this.inbox().find(x => x.id === id); if (x?.no === from && x.t === "duel") { this.drop(id); this.tell(this.all()); } }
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
    const l = this.talk(no); m = { ...m, at: Math.max(m.at, (l.at(-1)?.at || 0) + 1) }; const n = this.hold(no, [...l, m]); this.tell({ t: "talk", no, n, m }); if (!this.kv.get("sweep")) { this.kv.put("sweep", m.at + MONTH); if (await this.ctx.storage.getAlarm() === null) await this.rest(); } return m;
  }
  async rest() { const t = this.kv.get("sweep"); if (t) await this.ctx.storage.setAlarm(Math.max(t, Date.now() + 1000)); else await this.ctx.storage.deleteAlarm(); } // nobody is here: the next thing to do is to throw old messages away
  sweep() {
    if (!(this.kv.get("sweep") <= Date.now())) return; let first = 0; for (const no of this.friends()) { const was = this.kv.get("t:" + no); if (!was) continue; const l = this.talk(no); if (l.length < was.length) this.tell({ t: "talk", no, n: this.hold(no, l), x: "old" }); if (l.length) first = Math.min(first || Infinity, l[0].at); }
    if (first) this.kv.put("sweep", Math.max(first + MONTH, Date.now() + 864e5)); else this.kv.delete("sweep");
  }
  flood() { // fifteen in a minute, three hundred a day, to all friends together
    const t = Date.now(), f = this.kv.get("said") || {}, m = t - f.m > MIN || !f.m ? { m: t, a: 0 } : { m: f.m, a: f.a }, d = t - f.d > 864e5 || !f.d ? { d: t, b: 0 } : { d: f.d, b: f.b }; if (m.a >= 15) return "many"; if (d.b >= 300) return "day"; this.kv.put("said", { ...m, ...d, a: m.a + 1, b: d.b + 1 }); return "";
  }
  async chat(no, to, b) { // with a friend, that is checked already
    const { t, i } = b;
    if (t === "talk") { this.noted(to); return { l: this.talk(to) }; }
    if (t === "mute") { const c = this.chats(), { m, ...x } = c[to] || { r: 0, n: 0 }; c[to] = b.v === false ? x : { ...x, m: 1 }; this.kv.put("chats", c); return this.done(); } // the friend is not told
    if (t === "clear") { this.hold(to, []); this.tell({ t: "talk", no: to, n: 0, x: "all" }); return {}; } // only for me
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
const AT = ["lobby", "tab", "pick", "learn", "quiz", "map", "home", "over", "play", "watch"], HOW = ["ok", "hint", "no", "late"], LEFT = 3400, whole = (v, max) => Number.isInteger(v) && v >= 0 && v <= max;
const quick = (a, t) => { // emotes of one connection: 150 ms apart (120 here, messages arrive unevenly), at most 20 in 5 seconds. a.e: when the newest one was, a.f: how much older the ones before are
  const l = [0, ...(a.f || [])].map(d => (a.e || 0) - d).filter(x => t - x < 5000); if (l.length >= 20 || t - (a.e || 0) < 120) return false; a.e = t; a.f = l.map(x => t - x); return true; };
const quizOk = q => !!q && /^learnable-[a-z-]{1,60}\.html$/.test(q.page) && text(q.query, 400, 0) && text(q.title, 80) && Array.isArray(q.what) && q.what.length <= 8 && q.what.every(t => text(t, 80)) && whole(q.n, 5000) && q.n > 0 && text(q.check, 12), quizOf = ({ page, query, title, what, n, check }) => ({ page, query, title, what, n, check }), fresh = (id, name, u) => ({ id, name, ...(u ? { u } : {}), ready: false, on: true, out: false, log: [], got: [], ms: 0 });
const right = l => Array.isArray(l) && l.length === 3 && whole(l[0], 5000) && whole(l[1], 1e8) && HOW.includes(l[2]);
export class Match extends DurableObject {
  constructor(ctx, env) { super(ctx, env); ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair("ping", "pong")); }
  get m() { return this.ctx.storage.kv.get("m"); }
  set m(v) { this.ctx.storage.kv.put("m", v); }
  async stay() { await this.ctx.storage.setAlarm(Date.now() + WINDOW); }
  async alarm() { if (this.m && this.ctx.getWebSockets().some(s => s.readyState === 1) && Date.now() - (this.m.born || 0) < 12 * 3600e3) return this.stay(); /* somebody is still there, only somewhere else on the site */ await this.end(); }
  async end() { for (const ws of this.ctx.getWebSockets()) try { ws.close(4000, "over"); } catch {} await this.ctx.storage.deleteAlarm(); await this.ctx.storage.deleteAll(); }
  async open(quiz, host) { if (this.m) return false; this.m = { born: Date.now(), quiz, host, lock: false, no: [], know: [], phase: "lobby", round: 0, seed: 0, start: 0, who: [] }; await this.stay(); return true; }
  shut(m, id) { return m.no?.includes(id) ? "kicked" : m.lock && !m.who.some(p => p.id === id) && !m.know?.includes(id) ? "locked" : ""; } // may this one come in?
  waits(m) { return (m.wait || []).filter(a => Date.now() - a.at < 12000); } // who still asks. They look again every few seconds
  off(m, id, ip) { return (m.off || []).some(o => o.ip && (o.ip === ip || o.id === id)); }
  async look(id, ip) {
    const m = this.m, no = m && this.shut(m, id); if (no === "locked") { const a = m.wait?.find(a => a.id === id); if (a) { a.at = Date.now(); this.m = m; } return { error: no, asks: !!m.asks && !this.off(m, id, ip), wait: !!a }; }
    return !m ? { error: "gone" } : no ? { error: no } : this.seat(m, id) < 0 ? this.eyes().length < 20 ? { quiz: m.quiz, watch: true } : { error: "busy" } : { quiz: m.quiz };
  }
  async knock(id, ip, name) { // somebody asks to join a locked lobby. Only the name gets through, and only to the host
    const m = this.m; if (!m) return { error: "gone" }; const no = this.shut(m, id); if (no !== "locked") return no ? { error: no } : {}; if (!m.asks || this.off(m, id, ip)) return { error: "locked" };
    const l = this.waits(m); if (l.some(a => a.id === id)) return {}; if (l.length >= 5 || l.filter(a => a.ip === ip).length >= 2 || m.turned?.some(x => x.id === id && Date.now() - x.at < 15000)) return { error: "busy" };
    m.wait = [...l, { id, ip, name, no: crypto.getRandomValues(new Uint32Array(1))[0] % 1e6, at: Date.now() }]; this.m = m; this.tell(m); return {};
  }
  async still(id) { const m = this.m; if (m?.wait?.some(a => a.id === id)) { m.wait = m.wait.filter(a => a.id !== id); this.m = m; this.tell(m); } return {}; } // does not want to any more
  eyes(gone) { return this.ctx.getWebSockets("w").filter(s => s !== gone && s.readyState === 1); }
  pass(o, m, i, all) { // to everybody who watches player i. all: to the other player, too
    const you = m.who[1 - i], to = [...this.eyes(), ...(you && all ? this.ctx.getWebSockets(you.id) : [])], s = JSON.stringify({ ...o, s: i }); for (const ws of to) try { ws.send(s); } catch {}
  }
  ask(m, not) { for (const p of m.who) if (m.phase === "play" && p.id !== not && !p.ms && !p.out) for (const s of this.ctx.getWebSockets(p.id)) try { s.send('{"t":"tell"}'); } catch {} } // somebody has begun to watch: tell everything once
  seat(m, id) { // who has left makes room for somebody else, but not during a duel
    const i = m.who.findIndex(p => p.id === id); return i >= 0 ? i : m.who.length < 2 ? m.who.length : m.phase === "play" ? -1 : m.who.findIndex(p => !p.on && Date.now() - (p.left || 0) > 20000); // not at once: another quiz means another page
  }
  tell(m, gone) { // each one gets the whole state from the own side. The ids stay here
    const at = s => s?.deserializeAttachment()?.at, live = p => this.ctx.getWebSockets(p.id).find(s => s !== gone && s.readyState === 1), side = p => p && { at: at(live(p)), tip: p.tip, name: p.name, k: p.k, ready: p.ready, on: p.on, out: p.out, log: p.log, got: p.got || [], ms: p.ms, wins: p.wins || 0, host: p.id === m.host }, seen = this.eyes(gone), eyes = seen.length, crowd = seen.map(s => { const a = s.deserializeAttachment() || {}; return { no: a.no, name: a.name, k: a.k, at: a.at }; });
    for (const ws of this.ctx.getWebSockets()) {
      const [id, watch] = this.ctx.getTags(ws), i = watch ? -1 : m.who.findIndex(p => p.id === id); if (ws === gone || i < 0 && !watch) continue;
      try { ws.send(JSON.stringify({ t: "state", look: 1, chat: 640, emo: 150, said: m.said ? { ...m.said, at: undefined, ago: Date.now() - m.said.at } : null, quiz: m.quiz, team: !!m.team, phase: m.phase, round: m.round, seed: m.seed, in: Math.max(0, m.start - Date.now()), lock: !!m.lock, asks: !!m.asks, eyes, crowd, ...(!watch && id === m.host ? { wait: this.waits(m).map(a => ({ no: a.no, name: a.name })), off: (m.off || []).map(o => ({ no: o.no, name: o.name })) } : {}), ...(watch ? { watch: true, who: m.who.map(side) } : { seat: i, me: side(m.who[i]), you: m.who[1 - i] && { ...side(m.who[1 - i]), u: m.who[1 - i].u } }) })); } catch {}
    }
  }
  said(m, p, v) { m.said = { no: (m.said?.no || 0) + 1, v, s: m.who.indexOf(p), name: p.name, q: p.tip, at: Date.now() }; } // what has become of the last suggestion: new, yes, no, back. In the state, so that a page that is just loading hears it, too
  async fetch(req) {
    const q = new URL(req.url).searchParams, id = q.get("id"), u = q.get("u"), name = q.get("name").slice(0, 20), m = this.m, i = !m || q.get("watch") ? -1 : this.seat(m, id); if (!m || i < 0 && this.eyes().length >= 20) return say({ error: m ? "busy" : "gone" }, 409);
    const no = this.shut(m, id); if (no) return say({ error: no }, 409);
    for (const ws of this.ctx.getWebSockets(id)) try { ws.close(4001, "again"); } catch {}
    const [client, server] = Object.values(new WebSocketPair()); this.ctx.acceptWebSocket(server, i < 0 ? [id, "w"] : [id]); server.serializeAttachment({ name, no: crypto.getRandomValues(new Uint32Array(1))[0] % 1e6 });
    if (i < 0) { if (!m.know?.includes(id)) { m.know = [...(m.know || []), id].slice(-60); this.m = m; } this.tell(m); this.ask(m); return new Response(null, { status: 101, webSocket: client }); }
    const old = m.who[i], same = old?.id === id; m.who[i] = same ? { ...old, on: true, name, ...(u ? { u } : {}) } : fresh(id, name, u); if (!same && m.who[1 - i]) m.who[1 - i].wins = 0; if (!m.host || !same && old?.id === m.host) m.host = (m.who[1 - i] || m.who[i]).id; if (!same && m.phase === "over") m.phase = "lobby";
    this.m = m; await this.stay(); this.tell(m); if (m.who[i].ms) this.ask(m, id); return new Response(null, { status: 101, webSocket: client });
  }
  user(no) { const e = this.env.LOCAL ? this.env.STORE : this.env.STORE.jurisdiction("eu"); return e.get(e.idFromName("u:" + no)); }
  looks(ws, v, honor) { const m = this.m, i = m ? m.who.findIndex(p => p.id === this.ctx.getTags(ws)[0]) : -1; if (!m) return; const k = lookOf(v.k, true, honor), a = ws.deserializeAttachment() || {}, was = i < 0 ? a.k : m.who[i].k; if (JSON.stringify(k) === JSON.stringify(was)) return; if (i < 0) ws.serializeAttachment({ ...a, k }); else { m.who[i].k = k; this.m = m; } return this.tell(m); }
  async webSocketMessage(ws, msg) {
    let v; try { if (typeof msg !== "string" || msg.length > 60000) return; v = JSON.parse(msg); } catch { return; }
    const m = this.m, i = m ? m.who.findIndex(p => p.id === this.ctx.getTags(ws)[0]) : -1; if (!m || !v) return;
    if (v.t === "emo") { const a = ws.deserializeAttachment() || {}, t = Date.now(); if (!whole(v.v, 9) /* six for everybody, the others are earned */ || !quick(a, t)) return; ws.serializeAttachment(a); const s = JSON.stringify({ t: "emo", v: v.v, s: i, name: i < 0 ? a.name : m.who[i].name }); for (const o of this.ctx.getWebSockets()) if (o !== ws) try { o.send(s); } catch {} return; }
    if (v.t === "chat") { // only passed on, never stored
      const a = ws.deserializeAttachment() || {}, t = Date.now(), v1 = plain(v.v); if (!spoken(v1) || t - (a.c || 0) < 400) return; ws.serializeAttachment({ ...a, c: t });
      const s = JSON.stringify({ t: "chat", v: v1, s: i, name: i < 0 ? a.name : m.who[i].name, ...(text(v.n, 12) ? { n: v.n } : {}) }); for (const o of this.ctx.getWebSockets()) if (o !== ws) try { o.send(s); } catch {} return;
    }
    if (v.t === "at") { // where somebody is right now. p: the page. Kept with the connection only
      if (!AT.includes(v.v) || v.p !== undefined && !/^learnable-[a-z-]{1,60}\.html$/.test(v.p)) return; ws.serializeAttachment({ ...(ws.deserializeAttachment() || {}), at: v.p ? [v.v, v.p] : [v.v] }); return this.tell(m);
    }
    if (v.t === "look") { // how I look: only if I have chosen something, else without k
      const [no, pass] = Array.isArray(v.u) ? v.u : [], asks = HONOR.includes(v.k?.t) && NO.test(no) && text(pass, 200), honor = asks ? await this.user(no).honor(await hash(pass)) : ""; if (asks) { const { u, ...o } = v; return this.looks(ws, o, honor); }
      return this.looks(ws, v, ""); }
    if (i < 0) return; const p = m.who[i], you = m.who[1 - i], now = m.phase === "play" && v.r === m.round && !p.ms && !p.out;
    if (v.t === "name") { p.name = String(v.v).slice(0, 20); this.m = m; return this.tell(m); }
    if (["team", "lock", "kick", "swap", "pick", "asks", "let", "back", "hide"].includes(v.t)) { if (p.id !== m.host) return; } // only who opened the lobby
    if (v.t === "tip") { // a guest suggests a quiz, without q: taken back. The host says no: v 0. Yes is "pick"
      if (p.id === m.host) { if (!you?.tip) return; this.said(m, you, "no"); delete you.tip; } else if (v.q) { if (!quizOk(v.q)) return; p.tip = { ...quizOf(v.q), lang: text(v.q.lang, 5) ? v.q.lang : "" }; this.said(m, p, "new"); } else { if (!p.tip) return; this.said(m, p, "back"); delete p.tip; } this.m = m; return this.tell(m);
    }
    if (v.t === "lock") { m.lock = !!v.v; if (!m.lock) { m.asks = false; m.wait = []; } this.m = m; return this.tell(m); }
    if (v.t === "asks") { m.asks = !!v.v && m.lock; if (!m.asks) m.wait = []; this.m = m; return this.tell(m); }
    if (v.t === "back") { const o = m.off?.find(o => o.no === v.w); if (!o) return; m.off = m.off.filter(x => x !== o); m.no = (m.no || []).filter(x => x !== o.id); this.m = m; return this.tell(m); } // ignored or removed: taken back
    if (v.t === "let") { // v: 1 may come in, 0 not now, -1 ignored: this one and its address cannot ask here again
      const a = m.wait?.find(a => a.no === v.w); if (!a) return; m.wait = m.wait.filter(x => x !== a); if (v.v === 1) m.know = [...(m.know || []), a.id].slice(-60); else if (v.v === -1) m.off = [...(m.off || []), { no: a.no, id: a.id, ip: a.ip, name: a.name }].slice(-60); else m.turned = [...(m.turned || []), { id: a.id, at: Date.now() }].slice(-20); this.m = m; return this.tell(m);
    }
    if (v.t === "hide") { if (!text(v.n, 12)) return; const s = JSON.stringify({ t: "hide", n: v.n, v: !!v.v }); for (const o of this.ctx.getWebSockets()) try { o.send(s); } catch {} return; } // a message is hidden for everybody, or shown again
    if (v.t === "kick" && (v.w !== undefined || m.phase !== "play")) { // w: somebody who watches, else the other player
      const s = v.w !== undefined ? this.eyes().find(s => s.deserializeAttachment()?.no === v.w) : null, id = v.w !== undefined ? s && this.ctx.getTags(s)[0] : you?.id; if (!id) return; m.no = [...(m.no || []), id].slice(-60); m.off = [...(m.off || []), { no: crypto.getRandomValues(new Uint32Array(1))[0] % 1e6, id, name: s ? s.deserializeAttachment().name : you.name }].slice(-60);
      if (v.w === undefined) { m.who.splice(1 - i, 1); p.ready = false; p.wins = 0; if (m.phase === "over") m.phase = "lobby"; } this.m = m; for (const o of this.ctx.getWebSockets(id)) try { o.close(4003, "kicked"); } catch {} return this.tell(m, s);
    }
    if (v.t === "swap" && m.phase !== "play") { // who watches takes the seat of the other player, who watches then
      const s = this.eyes().find(s => s.deserializeAttachment()?.no === v.w); if (!s) return; m.who[1 - i] = { ...fresh(this.ctx.getTags(s)[0], s.deserializeAttachment().name), on: false, left: Date.now() }; p.ready = false; p.wins = 0; if (m.phase === "over") m.phase = "lobby"; if (you) m.know = [...(m.know || []), you.id].slice(-60); this.m = m;
      try { s.send('{"t":"role"}'); } catch {} if (you) for (const o of this.ctx.getWebSockets(you.id)) try { o.send('{"t":"role","watch":true}'); } catch {} return this.tell(m);
    }
    if (v.t === "pick" && m.phase !== "play") { // the quiz: q while the host is still looking around, done: this one
      if (v.q && !quizOk(v.q)) return; if (v.done && v.q) { m.quiz = quizOf(v.q); m.phase = "lobby"; for (const w of m.who) { w.ready = false; if (w.tip) this.said(m, w, w.tip.page === m.quiz.page && w.tip.query === m.quiz.query ? "yes" : "no"); delete w.tip; } this.m = m; await this.stay(); }
      const s = JSON.stringify({ t: "pick", q: v.q && !v.done ? { ...quizOf(v.q), lang: text(v.q.lang, 5) ? v.q.lang : "" } : null }); for (const o of this.ctx.getWebSockets()) if (o !== ws) try { o.send(s); } catch {} return v.done && this.tell(m);
    }
    if (v.t === "team" && m.phase !== "play") { m.team = !!v.v; for (const w of m.who) w.ready = false; this.m = m; return this.tell(m); }
    if (v.t === "got" && now && m.team && Array.isArray(v.i) && v.i.length <= m.quiz.n && v.i.every(x => whole(x, m.quiz.n - 1))) {
      p.got = [...new Set([...(p.got || []), ...v.i])]; this.m = m; if (you) for (const s of this.ctx.getWebSockets(you.id)) try { s.send(JSON.stringify({ t: "got", r: m.round, i: v.i })); } catch {} return this.pass({ t: "got", r: m.round, i: v.i }, m, i);
    }
    if (v.t === "ready" && m.phase !== "play") {
      p.ready = !!v.v; if (p.ready && you?.ready && you.on) { Object.assign(m, { phase: "play", round: m.round + 1, seed: crypto.getRandomValues(new Uint32Array(1))[0] % 1e9, start: Date.now() + LEFT }); for (const w of m.who) Object.assign(w, { ready: false, out: false, log: [], got: [], ms: 0 }); await this.stay(); }
      this.m = m; return this.tell(m);
    }
    if (v.t === "a" && now && right(v.l) && p.log.length < m.quiz.n && !p.log.some(l => l[0] === v.l[0])) {
      p.log.push(v.l); this.m = m; if (you) for (const s of this.ctx.getWebSockets(you.id)) try { s.send(JSON.stringify({ t: "a", r: m.round, l: v.l })); } catch {} return this.pass({ t: "a", r: m.round, l: v.l }, m, i);
    }
    if (v.t === "see" && now) { // k: place in the list, w: what was clicked instead, ok and no: everything so far
      const n = m.quiz.n, l = x => Array.isArray(x) && x.length <= n && x.every(y => whole(y, n - 1)), all = l(v.ok) && l(v.no); if (whole(v.k, n - 1) && (v.w === undefined || text(v.w, 60, 0))) this.pass({ t: "see", r: m.round, k: v.k, w: v.w, ...(all ? { ok: v.ok, no: v.no } : {}) }, m, i, !!you?.ms); return;
    }
    if (v.t === "log" && now && Array.isArray(v.l) && v.l.length <= m.quiz.n && v.l.length >= p.log.length && v.l.every(right)) { p.log = v.l; if (whole(v.ms, 1e8)) p.ms = v.ms; this.after(m); if (p.ms) this.ask(m, p.id); return; } // everything at once: at the end, and when the connection was lost
    if (v.t === "quit") {
      if (m.phase === "play") { p.out = true; return this.after(m); } m.who.splice(i, 1); if (!m.who.length) return this.end(); if (p.id === m.host) m.host = m.who[0].id; for (const w of m.who) { w.ready = false; w.wins = 0; } if (m.phase === "over") m.phase = "lobby"; this.m = m; this.tell(m); try { ws.close(4002, "bye"); } catch {}
    }
  }
  after(m) {
    if (m.phase === "play" && m.who.every(p => p.ms || p.out)) { // wins: of the duels these two had, the same rule as in duel.js
      m.phase = "over"; const [a, b] = m.who, n = p => p.log.filter(l => l[2] === "ok" || l[2] === "hint").length, won = !b || m.team || a.out && b.out ? 0 : a.out ? -1 : b.out ? 1 : n(a) - n(b) || (Math.abs(a.ms - b.ms) < 100 ? 0 : b.ms - a.ms); if (won) { const p = won > 0 ? a : b; p.wins = (p.wins || 0) + 1; }
    }
    this.m = m; this.tell(m);
  }
  async webSocketClose(ws) { this.gone(ws); try { ws.close(1000, "bye"); } catch {} }
  async webSocketError(ws) { this.gone(ws); }
  gone(ws) {
    const m = this.m, id = this.ctx.getTags(ws)[0], p = m?.who.find(p => p.id === id); if (m && this.ctx.getTags(ws)[1]) return this.tell(m, ws); if (!p || !p.on || this.ctx.getWebSockets(id).some(s => s !== ws && s.readyState === 1)) return; p.on = p.ready = false; p.left = Date.now(); this.m = m; this.tell(m);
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
        if (m === "POST" && !what) { const asks = body.t === "add"; if (asks && await guard.tries() >= 10) return say({ error: "wait" }, 429); const r = await me.mine(id, auth, body); if (asks) await counts(r); return out(r); }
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
          if (what === "ws") return req.headers.get("Upgrade") === "websocket" && text(name, 80, 0) ? duel(id).fetch(`https://duel/?id=${me}&name=${encodeURIComponent(name)}${q.get("watch") ? "&watch=1" : ""}${NO.test(q.get("u")) ? "&u=" + q.get("u") : ""}`, { headers: { Upgrade: "websocket" } }) : say({ error: "bad" }, 400);
          const r = await duel(id).look(me, await hash("learnable ask " + id + ip)); if (r.error === "gone") await guard.wrong(); return out(r);
        }
      }
      return say({ error: "unknown" }, 404);
    } catch (e) { const bad = e instanceof SyntaxError; return say({ error: bad ? "bad" : "broken" }, bad ? 400 : 500); }
  }
};
