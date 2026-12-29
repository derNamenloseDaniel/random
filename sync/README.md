# Sync of the learnable maps

The same progress on several devices, without an account. `worker.js` is a small store at Cloudflare (Worker with Durable Objects, stored in the EU, free plan). The rest happens in the browser: `geoguessr/learn/sync.js` (encrypting, merging, when to sync) and `geoguessr/learn/connect.js` (the window in the profile).

## What the store knows

- Encrypted progress, and when it was last changed. The key is in the browsers, the QR code and the links, always behind the `#` of an address, which browsers never send.
- One user = one room. Its address, its password and the key for the progress are all derived from one random key of 256 bits.
- A room that nobody uses for two years is deleted. So is a room when its last device leaves.
- For every user: a number and a hash of its password. Only who has friends or opens a link for them has more there, see "Friends": name, picture, points, stars, completed quizzes per level, the lit countries, points of the week, the best round of every whole quiz, where that player is while a page is open, and the messages with each friend, see "Messages". This part is not encrypted, the store hands it to the friends. The number is random with 6 digits; if it is taken after a few tries, it gets one digit more, so there is no limit (`POST /u`, `window.User` in `geoguessr/learn/sync.js`). Name and number are part of the encrypted progress; in a live duel the store sees the name while the lobby is open.
- For wrong codes, wrong friend links and wrong numbers: a hash of the IP address, for 15 minutes.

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
- `mode` (host): `duel`, `team`, `all` (everybody against everybody) or `sides` (two teams). In `all` and `sides` up to six play, the state has `seats` (all of them, each with a random `no`) in place of `you`. The state has `multi: 1`, so a page knows that this store can do it; with an older store the two buttons are not there.
- Only pages that say `many=1` in the address of the WebSocket get a seat among six. An older page watches then (`old: 1` in `crowd`, the host is told why), in a duel it plays as before. `team` from an older host still works.
- Six: `sit` (who watches takes a free seat), `stand` (the host lets somebody watch), `side` (to the other team, the host also for others). `role` tells a page that it plays or watches now, it connects again.
- A round of six starts when everybody who is there is ready. Who has been offline for more than 15 seconds stays behind. Who loses the connection during the round is out after 40 seconds, if all others are done. A team counts with the average of its players (`best()`, the same rule in `duel.js`).
- `toss` with `w` (the random `no` of somebody who is here): a snowball, only passed on, not to oneself, only in the lobby. One connection has five, each one is back after 5 seconds, and throws at most one in 150 ms (`fling()`). `set` with `k: "fun"` (host) turns it off, `fun` in the state says so. `k: "emos"` does the same for the emotes (`emos` in the state). Without `fun` in the state (older store) there is no ball.
- `set` (host only): `k: "chat"` turns the chat off (`talk: 0` in the state, the store then passes no message on), `k: "wins"` sets all wins back to 0.
- `look` also carries `s: [points, stars]`, for the card somebody opens. `u` (the public number, if there is one) is with everybody in the state, so that they can be asked to be a friend.
- A party without a quiz has the page `learnable-party.html` as its quiz. Nobody can be ready there, until the host picks one.
- Players send `ready`, `name`, `a` (one answer), `log` (all answers, at the end or after a lost connection) and `quit`. They get `state` (everything, from their own side) or `a` (an answer of the other one). Together: `team` and `got` (what is solved).
- Only the host is listened to for `team`, `lock`, `kick`, `swap` and `pick` (another quiz, first as a preview, then `done`). If the host leaves, the other player is host. Nobody left: the lobby is gone.
- `emo` is an emote (0 to 9), passed on to everybody: 200 ms apart and at most 10 in 5 seconds for each connection, more is dropped without a word. `emo: 200` in the state tells the page, a store without it takes one every 500 ms.
- `chat` is passed on to everybody and not stored. `s` is the seat it comes from, -1 for somebody who watches. At most 160 characters, an emoji counts as one (and 640 UTF-16 units): `chat: 640` in the state tells the page that this store counts like that. The host can hide a message (`hide`, by its number) and show it again.
- A locked lobby: with `asks` on, others may ask to join. The host gets `wait` and answers with `let` (yes, no, ignore) and takes an "ignore" or a removal back with `back`. At most five requests at once, two per address.
- `at` says where a player is (lobby, another tab, choosing, playing, learning, looking at a map; with the page). It is kept in the connection only.
- `tip` is a quiz a guest suggests. An empty one takes it back or declines it, a new quiz clears it. `said` in the state is what became of the last one: `v` is `new`, `yes`, `no` or `back`, with a running number, the seat, the name, the quiz and how long ago (`ago`, ms). A store that has nothing to tell sends `null`, an older one leaves it out.
- While somebody is connected the lobby stays for up to 12 hours, otherwise 30 minutes.
- Who comes when both seats are taken watches (`watch: true`, up to 20). `see` (the question, what was clicked instead) is only passed on, never stored. `tell` asks a player to send everything once. `emo` is an emote, for everybody: 0 to 5 are free, 6 to 9 are earned (the page only offers those a player has).
- `look` tells how a player looks: `k` with the picture `p`, frame `f`, title `t`, name color `n` and up to three badges `b`. It is sent by everybody who has chosen a picture or something in the collection, all others are just a name. `lookOf()` lets known ids through and leaves out everything else. The state has `look: 1`, so a page knows that this store can do it. An older store ignores the message, an older page ignores the field.
- When both are ready, the store picks a seed and the start in 3.4 seconds. From the seed both pages make the same order and the same questions (`geoguessr/learn/live.js`, `duel.js`).

## Friends

The object `u:<number>` in `worker.js` (class `Store`, "friends") keeps, next to the password: `card` (what friends see), `pals` (`in` asks me, `out` asked by me, `ok` friends), `c:<number>` (a copy of the card of each friend, so one request shows them all), `off` (blocked), `link`, `inbox` (challenges and invitations, a round to beat is in `v:<id>`), `sent` (own open invitations and what came back) and `here`/`on` (where this player and the friends are). The browser part is `geoguessr/learn/friends.js`.

- `POST /u/<number>` with the password and `t`: `get`, `card`, `link` (a link for 7 days, `fresh` ends the old one), `add`, `yes`, `no` (declined, taken back, removed), `block`, `free`, `erase`. Everything that shows a player to somebody brings the own card along.
- **Both have to agree.** By number the other one is asked and sees only name and picture until the answer. With a link (`#friend=<number>.<key>`, 96 bits) the one who made it has said yes already.
- `POST /u/<number>/link` tells whose link it is: name and picture. Ten wrong links or numbers from one address: a break of 15 minutes.
- `send`: a finished round (`v`, the text of a challenge link) for a friend, who fetches it with `read` and puts it away with `done`. At most five waiting per friend.
- `invite`: into the lobby `code` of a live duel, valid for 30 minutes, one per friend. The friend answers with `reply` (`yes`, `later`, `no`), the inviter sees it in the lobby. `undo` takes all of them back: the lobby is gone, or its second seat is taken. Before the notice is shown, the page asks `GET /d/<code>` whether there is still a seat.
- In the card: `w` `[week, points]`, a week that is over counts as 0, and `b` `{"store|quiz": [right, of]}`, the best round of every whole quiz. `b` never goes along with the lists: `bests` with `s` (the store of a map) gives back what the friends have on this one, for the line in the result.
- In the card, too: `k`, the look (as in a live duel, without `p`). Unknown values are left out, the card stays valid. Who only asks to be a friend shows name and picture, without it.
- At most 30 challenges and invitations at once. Removing a friend removes theirs, too.
- Declined or blocked: who asked is not told. Blocked requests do not arrive.
- `erase` deletes the number, the card and the friendships on both sides. "Delete my progress" does not touch friends.
- `/u/<number>/ws` is one hibernating WebSocket per page, only for players with friends or open requests. The password goes along as a subprotocol, not in the address. The page sends `at` (where it is), it gets `all` (also after every change of the inbox, so what was answered in one tab is gone in all of them), `card` and `on`. Several pages: what somebody does counts more than a page in the background. Offline is told nine seconds after the last page has closed, so changing pages is not seen.
- The object of a player tells the objects of the friends what has changed, and these tell their pages. Nobody polls.
- Limits: 50 friends, 20 open requests in each direction, 200 blocked, 40 `at` a minute.

## Quiz of the day

`POST /u/<number>` with `t: "daily"`, `d` (days since 1970 by the date in Berlin), `a` (ten countries, `""` for none), `m` (points of each question, `"3210323330"`) and `s` (ms) keeps the first attempt of that day and gives it back: `{daily: {m, a, s, t}}`. Every later one gets the first one back. The browser part is `geoguessr/learn/daily.js`.

- The store counts itself: it fetches the file of the day (`learn/daily/<date>.js`) from the site (`SITES`, the new address first) and gives 0 for a wrong country. How many hints it took is the word of the page. Nothing to deploy when new questions come.
- `later`: the file was not reachable, or the day has not begun. The page tries again. Older than seven days: `bad`.
- Kept in the object of the player as `daily`: the clicked countries for two weeks after the last day played, the rest for 400 days. `erase` deletes it.
- A store without it answers `bad`, the page keeps the result and asks again later. Pages that do not know it send nothing.
- `--var SITE:<address>` for tests. On this computer (`LOCAL`) without `SITE` the store never asks the real site.
- **Friends:** a stored attempt is told to all friends once, `[points, ms, days in a row]` without the answers, and theirs come back (`swap`, `dayed`). They wait in `day` for three days at most (`sweep`). `quiz()` gives them out only for days this player has finished: with the answer to `daily`, in `all` as `quiz`, and live as `{t: "day", quiz}`. Whoever becomes a friend later brings today and yesterday along. Removed, blocked or erased: gone on both sides.
- **"Mia is ahead of you":** `over`, set when a friend passes me after I have finished, one a day, not from somebody whose messages are muted. `t: "day"` (the page shows the result) marks it as read and asks friends whose result is missing, every ten minutes at most.
- **Badges** `daily` and `platinum`: `proof` holds the most days in a row and the first platinum, counted from `daily`. A day that came in later than the day after (`l`) does not count. `lookOf()` throws these two away when the store has not counted them, also in a duel.
- An older page ignores `quiz`, `day` and `over`. A newer page with an older store shows no friends and gives no badges.

## Messages

Friends can write to each other without a duel. The browser part is `geoguessr/learn/chat.js` (the window) and `friends.js` (numbers, notice, button). The messages are **not encrypted end to end**: the store can read them, so they are never logged and are thrown away early.

- Each of the two has a copy, `t:<number>`: `{i: id, v: text, at, o: 1 my own}`. `chats` has for each friend `n` (unread), `r` (read until) and `m` (muted), `mute` is set when friends may not write, `said` counts against flooding, `sweep` is when the next old message has to go.
- Only between accepted friends, at most 200 characters (an emoji is one, as in the lobby), the last 100 per pair, 30 days. An alarm deletes old ones even if nobody comes back; it is the same alarm that tells the friends "offline" (`rest`, `sweep`).
- Removing, blocking and `erase` delete the conversation on both sides at once.
- `talk` with `no` gives the conversation (and marks it as read), `write` (`v`, `i`: 12 hex digits made by the page, so a repeated request is not a second message), `unwrite` (`i`, an own message, gone for both), `clear` (the conversation, only for oneself), `mute` (`v: false` takes it back; the friend is not told), `mail` (`v: false`: friends may not write to me; they get the error `shut`).
- At most 15 messages a minute (`many`) and 300 a day (`day`), to all friends together. Control characters and those that turn the direction of a text are replaced by spaces, as in the chat of the lobby.
- **Invitations to a party** are lines of the conversation, in `i:<number>`, apart from the messages: `{i, at, q, code, o: 1 I have invited, s: yes | later | no}`. So they are never unread, take no place of a message, and older pages do not see them. The last 20 with each friend, for 30 days; `clear`, and the end of the friendship, delete them. `talk` gives them back as `p`, a change is told as `{t: "inv", no, p}`. Again into the same party (same `code`): the line moves to the new time, there is no second one.
- `reply` with `yes` also works for a line whose notice was answered with "Not now". Whether there is room is asked by the page (`GET /d/<code>`), only while the conversation is in sight. The party is gone: `over` with the `i` of the line deletes the `code`, a line without one is over. After 13 hours no code is given out any more.
- `all` has `chat`: `{n: {number: unread}, m: [muted], off: 1}`. A store without it is older than the messages, the pages then show nothing of them. Older pages ignore `chat` and `talk`.
- Over the WebSocket: the store sends `talk` (`no`, `n` unread, `m` a new message, `x` the id of one that is gone, `all` or `old`), the page sends `saw` (`no`) when the conversation is open in front of somebody. Nobody polls: a message costs one request and two objects, opening a conversation one of each.

## Work on it

    npx wrangler dev --var LOCAL:1      on this computer
    npx wrangler deploy                 publish worker.js
    node tests/run.js live              a live duel in two browsers
    node tests/run.js friends_1 friends_2   friends in several browsers
    node tests/run.js chat              messages between friends
    node tests/run.js daily_1 daily_2 daily_3   the quiz of the day, 3 is about friends
    node tests/run.js sync              several devices in one browser, starts the store by itself

Limits of the free plan: https://developers.cloudflare.com/durable-objects/platform/pricing/
