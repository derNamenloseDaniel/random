# Handover: more real photos of Japan's pole plates

State on 2026-12-26, version 1.51. The photos are in `new-plates/` with `picks.json` (author, license, source, place, marked details). Nothing is built into the site yet. Remove this file and `new-plates/` before the branch is merged.

## Goal
`geoguessr/learnable-pole-plates-japan.html`: players tell the regions of Japan apart by the plates on utility poles. One has to look at fine details, and plates of the same region can look different. So every region should have several real photos, large enough to read, with the telling details marked and explained in a few words.

## Open
1. Add the new photos (`already_on_site: false`) to `geoguessr/learn/img/japan-poles/photo/` and `geoguessr/learn/data/japan-poles-photos.js`, with marks (`m`) and what is different (`d`), like the ones already there. The view with zoom and rings is `learn/look.js`. The five others are only larger versions of photos that are on the site: replace those where the larger one is clearer.
2. Correct the drawings and hints where the photos contradict them, see below. Check each against a second source first.
3. Look for more: Hokkaido, Chugoku and Shikoku have none, Tokyo, Hokuriku, Kansai, Kyushu and Okinawa only one, all of Chubu is from Aichi. Only free licenses (CC BY, CC BY-SA, CC0, public domain), with author and link. Commons limits fast requests: slowly, one at a time, generic user agent. No Street View pictures. If nothing usable is found, leave the region without and say so.
4. German texts, lesson and quiz checks for this page: `tools/release/README.md`, `tests/lessons_test.js`, `tests/look_test.js`, `tests/lang_test.js` with `pole-plates-japan`.

## What is known
12 pictures. 5 are the photos already on the site
(`already_on_site: true`: tokyo-1, hokuriku-1, kansai-1, kyushu-1, okinawa-1), cropped the same, only enlarged and with boxes added.
tohoku-1 is the earlier unused `plate-tohoku-1.jpg`. New from this search: tohoku-2 and chubu-1 to chubu-5.

| Region | Pictures | State |
|---|---|---|
| hokkaido | 0 | MISSING. One tall plate seen from far away (about 85 px), too small |
| tohoku | 2 | below the goal of 3 |
| tokyo | 1 | no new one yet |
| chubu | 5 | goal reached, but all from Aichi (Nagoya, Toyohashi) and one photographer |
| hokuriku | 1 | no new one yet |
| kansai | 1 | no new one yet |
| chugoku | 0 | MISSING |
| shikoku | 0 | MISSING |
| kyushu | 1 | no new one yet |
| okinawa | 1 | no new one yet |

"Seen" = in the photos here. "Guide" = read in public guides, not confirmed by a photo of ours.

## Per region
- **Tohoku.** Seen: wide plate, line name on top, number below. Yellow with company logo (Aomori), white without a visible logo and with a two-part number 64-5 (Morioka). tohoku-1 was fine all along; it was only passed over for its yellow color. Its Commons category names the company. tohoku-2 is `likely`: the wide plate decides, but no logo can be seen. In Morioka the same poles often also carry a tall narrow NTT plate; that one says nothing about the region. Closest: Hokuriku (also wide), but there the plates are smaller, several, and show codes instead of a name.
- **Chubu.** Seen: always round ends and the fan-shaped logo on top, then a small line, then large characters from top to bottom. Cream or white, clean, dirty, only outlines left, almost blank. Closest: Kyushu and Kansai (also tall), but those have square corners. Tall plates with square corners in Aichi are NTT (example not saved: Commons "Aichi Toyohashi c20250822 1717", 新牟呂灯幹).
- **Hokuriku.** Seen: three small wide plates with gaps; the middle one decides (1100 / カ411 19), top one yellow. Each plate is only 50 to 70 px high in the crop, under the 150 px asked for; the source has no more detail.
- **Tokyo.** Seen: tall white plate, kanji from left to right (山王), number below, no date.
- **Kansai.** Seen: tall white plate, kanji from top to bottom (矢橋), number, two small numbers at the bottom. Closest: Tokyo; the direction of the name decides.
- **Kyushu.** Seen: large katakana from top to bottom with numbers, small numbers around it. The NTT plate on the same pole (青井幹) is outside the crop.
- **Okinawa.** Seen: upper plate with short lines between the numbers decides, lower plate has the place name.
- **Hokkaido, Chugoku, Shikoku.** Nothing of our own seen, so no statement about variety.

## Contradictions to our drawings and hints
1. **Chubu drawing** shows large katakana first. On chubu-1 the katakana is small and only digits are large; chubu-2 and chubu-4 also show large digits. Suggest: "Round ends and a logo on top. Below it large digits, sometimes a katakana letter." Color is often cream, not white.
2. **Tokyo hint** promises "a date at the bottom": tokyo-1 has none. Suggest "often a date".
3. **Tohoku**: the plate can be yellow; the hint does not say so.
4. **Kansai and Kyushu** both can have two small numbers at the bottom (91 14 / 91 12), so that is not a clue for one of them.
