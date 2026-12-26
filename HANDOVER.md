# Handover: friends for the learnable maps

State on 2026-12-26, based on version 1.51. Steps 1 to 3 and the small checks from 1.50 are done, step 4 (cosmetics) is open. Remove this file before the branch is merged.

Before the pages are published: deploy `sync/worker.js`. When merging: `?v=` for the changed files (`friends.js` loads `avatars.js?v=1` by itself, keep that number the same as in `learnable-overview.html`), a note in `version.js`, then `tools/release/german.sh`.

## Goal
Friends see what the other one has reached and challenge each other with one click. No account, no email. Everybody already has a number and a name (`window.User` in `geoguessr/learn/sync.js`, `POST /u` in `sync/worker.js`): `user#482913` until it is changed. The number has no upper limit and stays the same for good.

## What the site owner has decided
- Names may exist twice, the number is shown small beside them.
- The other one always has to agree. No search by name. Friends can be removed and blocked.
- Friends see: name, picture, points, stars, levels, the lit up countries of "My journey". Nothing else; the progress itself stays encrypted.
- **Duel invitations appear on the page itself**, as a notice of their own, NOT among the notifications of the profile. They depend on what the player does: outside a quiz or lesson large and at once; inside one only small, covering nothing, moving nothing, with the answer calmly after the round.
- Challenges (play against my finished round) are put into the profile of the friend and count for the red number there.
- States of the others are shown wherever it helps (online, in another tab, playing, learning, offline).
- Weekly ranking among friends, starts again every Monday. "Bo has 14 of 16 here" in the result.
- After that: badges, borders and other cosmetics for the player, earned through achievements.
- No text messages between friends, no push notifications.

## Steps, each one can be published on its own
1. **Friends:** (done) add (link or QR code, number, button after a live duel), accept, remove, block, list in the profile, a card with points, levels and journey.
2. **Challenges and invitations:** (done) send a finished round straight to a friend (window "Challenge a friend"), "Invite" in the lobby, the notice on the page.
3. **Week:** (done) ranking, comparison in the result.
4. **Cosmetics.** (open)

## Technical plan
**Store.** The user objects `u:<number>` are in the class `Store` (field `user: {auth, at}`, no alarm, so they are never deleted). Extend them, no new class needed:
- `card`: name, picture, points, stars, levels, countries as short strings, points of the week. Checked for size and shape.
- `friends`: `{number: in | out | ok}`, at most 50, open requests limited. `off`: blocked numbers. `inbox`: challenges and invitations, at most 30, few per friend; an invitation runs out after 30 minutes.
- Every call has the password as `Authorization: Bearer`, checked against the stored hash. Reading a card: only confirmed friends.
- A link carries a random token of the user, valid for some days and renewable: who opens it and agrees is a friend at once, because the owner of the link gave it away. By number: the other one has to accept.
- A blocked player is not told so. Wrong numbers count with the existing guard per address.
- "Delete my data" in the profile removes card, friendships on both sides and the number.
- One WebSocket per page (hibernating) only for players who have friends or open requests, the others ask once when the start page opens. The password must not be part of an address (it ends up in logs): send it as WebSocket subprotocol. An invitation that was answered in one tab disappears in all of them.
- Before an invitation is shown: ask `GET /d/<code>` whether the lobby still exists.
- The inviter sees the answer in the lobby: invited, is in a round, comes after the round, not now.
- Free plan of Cloudflare: 100,000 requests a day, so nothing may poll.

**Pages.** New file `geoguessr/learn/friends.js` with `friends.css`, loaded on every page next to `live.js`. `Live` knows where the player is (`where()`, `doing()` in `live.js`), the lobby is `lobby()`/`draw()` there, the challenge window is `Duel.send` in `duel.js`, the profile is `profile.js` (`fill()`, `notes()` for the red number). Live duels: let both sides tell their number (query of the WebSocket), so "Add as friend" works in the result.

**Points of the week:** `HIST.add` and `HIST.learned` in `history.js` give back the points gained; keep them per week in a key of its own that is synced (`OWN` and `merge` in `sync.js`).

## Rules for all work here
- The goal of the site is preparing for GeoGuessr. Little text, short and precise. Nothing in header or sidebar may move. Same look and behavior on all quizzes. Phone (320 to 430 px) and desktop.
- It should feel like a game: the page recognizes what the player does and answers to it. Animations only with transform and opacity, off with reduced motion and with `body.still`.
- American English, and everything in German, too, see `tools/release/README.md`.
- Tests: a suite `tests/friends_test.js` that starts the store on its own like `live_test.js` (wrangler dev), in `tests/run.js` and the workflow. The free account for the store is not available in the cloud: say in the report that `sync/worker.js` has to be deployed before the pages are published.
- Other branches in progress: `feat/sounds`, `feat/france-departments`, `feat/biggest-cities`, `feat/link-previews`, and a redesign (`feat/redesign`) that restyles all css. Keep new styles in `friends.css` and use the variables of the page.

## Also open from 1.50 (small, first; done)
On the slow machines of GitHub four checks failed that pass elsewhere:
- `tests/duel_test.js`, "ahead" and "behind": the rival answers once a second by the clock, a slow machine is too late. Give the rival more time there.
- `tests/live_test.js`, "highways-usa watching: the result": `came()` waits 3 s without the factor `SLOW`.
- `tests/live_test.js`, "chat: chat below the result", at 1366 and 390 px, in two runs: find out whether a message typed while the result is drawn again gets lost. That would be a real bug (`redo()` in `duel.js`, `draft` in `live.js`). Processor throttling in the browser helps to repeat it.
