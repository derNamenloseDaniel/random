# Sync of the learnable maps

The same progress on several devices, without an account. `worker.js` is a small store at Cloudflare (Worker with Durable Objects, stored in the EU, free plan). The rest happens in the browser: `geoguessr/learn/sync.js` (encrypting, merging, when to sync) and `geoguessr/learn/connect.js` (the window in the profile).

## What the store knows

- Encrypted progress, and when it was last changed. The key is in the browsers, the QR code and the links, always behind the `#` of an address, which browsers never send.
- One user = one room. Its address, its password and the key for the progress are all derived from one random key of 256 bits.
- A room that nobody uses for two years is deleted. So is a room when its last device leaves.
- For every user: a number and a hash of its password, nothing else. The number is random with 6 digits; if it is taken after a few tries, it gets one digit more, so there is no limit (`POST /u`, `window.User` in `geoguessr/learn/sync.js`). Name and number are part of the encrypted progress; in a live duel the store sees the name while the lobby is open.
- For wrong codes: a hash of the IP address, for 15 minutes.

## Connecting a device

A window is open for 30 minutes and for one device. Then it is closed, the next device needs a new one.

- **QR code or link:** `#join=<code>.<ticket>`. The ticket (128 bits) opens a box with the key, once.
- **Six digits:** too short to protect a key. The new device sends its public key, the first one asks "Allow this device?" and then hands over the key, encrypted for the new device alone (ECDH P-256). Five wrong codes from one address: a break of 15 minutes.
- **Rescue link:** `#key=<key>`, valid until a device is removed.
- **Removing a device:** the progress moves to a new room with a new key. The old room keeps one box per remaining device with the new key in it. The removed one finds none.

## Merging

`learn.base` is the progress as it was at the last sync. What only one side changed since then counts, deleting too. If both changed the same thing: the higher level, the better time, the sum of the answers of a day, the last 40 rounds of both. How a map looks (road map, options) is not synced.

Every change has an id, sent along with it (`w`) and listed in the encrypted progress. If the answer gets lost, the browser finds its id there and knows that the change has arrived, so nothing is counted twice (`learn.sent`).

## Live duels

`Match` in `worker.js` is a lobby for two players and has nothing to do with the progress. It knows which quiz is played, the names the players typed, and for each question how long it took and whether it was right. It is gone half an hour after the last start. Nothing here is encrypted, there is nothing to protect.

- `POST /d` opens a lobby and gives back six digits, `GET /d/<code>?id=<player>` tells which quiz it is, `/d/<code>/ws` is the WebSocket (hibernating, so waiting costs nothing).
- Players send `ready`, `name`, `a` (one answer), `log` (all answers, at the end or after a lost connection) and `quit`. They get `state` (everything, from their own side) or `a` (an answer of the other one). Together: `team` and `got` (what is solved).
- Only the host is listened to for `team`, `lock`, `kick`, `swap` and `pick` (another quiz, first as a preview, then `done`). If the host leaves, the other player is host. Nobody left: the lobby is gone.
- `chat` is passed on to everybody and not stored. The host can hide a message (`hide`, by its number) and show it again.
- A locked lobby: with `asks` on, others may ask to join. The host gets `wait` and answers with `let` (yes, no, ignore) and takes an "ignore" or a removal back with `back`. At most five requests at once, two per address.
- `at` says where a player is (lobby, another tab, choosing, playing, learning, looking at a map; with the page). It is kept in the connection only.
- `tip` is a quiz a guest suggests. An empty one takes it back or declines it, a new quiz clears it.
- While somebody is connected the lobby stays for up to 12 hours, otherwise 30 minutes.
- Who comes when both seats are taken watches (`watch: true`, up to 20). `see` (the question, what was clicked instead) is only passed on, never stored. `tell` asks a player to send everything once. `emo` is an emote, for everybody.
- When both are ready, the store picks a seed and the start in 3.4 seconds. From the seed both pages make the same order and the same questions (`geoguessr/learn/live.js`, `duel.js`).

## Work on it

    npx wrangler dev --var LOCAL:1      on this computer
    npx wrangler deploy                 publish worker.js
    node tests/run.js live              a live duel in two browsers
    node tests/run.js sync              several devices in one browser, starts the store by itself

Limits of the free plan: https://developers.cloudflare.com/durable-objects/platform/pricing/
