# Moving to learnablemaps.com

Nothing of this is switched on. Everything here is prepared and tested with two sites on one computer (`tests/moving_test.js`).

## The biggest danger

The progress of every player is stored in their browser **under the old address**. Only a page at the old address can read it.

**Never do this with the old repository (`random`):**
- set a custom domain, in the settings or with a `CNAME` file
- rename it, delete it, make it private, or switch GitHub Pages off
- archive it: its workflow could not run any more

**And never** set a custom domain on a repository named `<user>.github.io`, and never rename the account. That moves all project pages of the account at once.

GitHub then redirects before our page can run. Nobody reaches their old progress any more.

**Keep the domain.** The old pages hand progress and keys of connected devices to whoever owns `learnablemaps.com`. Switch on automatic renewal. If the domain is ever given up, first go back (below).

## How it works

- **One address:** `window.SITE` at the end of `geoguessr/learn/lang.js`. `at` is where the site is now, `old` and `next` never change. Tools and tests read it with `learn/tools/site.js`. `node geoguessr/learn/tools/site.js check` lists files that have the old address written into them.
- **Old address, after the move:** `tools/move/old-site.js` makes one small page per old page. It hands the progress over in the `#` part of the address and leads to the same page at the new address, with its `?` and `#`. Nothing is deleted there. `moved.html` offers "Transfer again".
- **New address:** `move.html` takes it over. It accepts only the old address as sender. When the browser names no sender, it asks the player. The better value counts, so a second transfer changes nothing.
- **Connected devices:** the old page syncs first, then hands over only the key.
- **More than 30,000 characters:** a button opens a window, and the progress goes from window to window.
- **What gets published:** `tools/move/new-site.js` copies `geoguessr/`, adds `canonical`, `sitemap.xml` and `robots.txt`, and fills in the imprint.

## Decisions

Passed on by the orchestrating session on December 26, 2026:
- **Imprint:** own name with the address of an imprint service. The values are entered as secrets at the move, never in the repository.
- **Legal check** of imprint and privacy: goes to the owner separately.
- **Imprint and privacy** are linked only at the new address, so only with the move.
- **Notice** at the old address: one week before.
- **New repository:** `learnable-maps`.
- **Learnable Meta** is not asked about the name. The line in the footer stays: both are separate projects.
- **Discord:** https://discord.gg/FCsgAk5pZg, in the footer of the new address and in the privacy page.

Still open, with the recommendation:
- **Photo of the German town sign** (`learn/img/de-town-sign.webp`): the only one without author and license. Name them, or replace it with a free photo.
- **Outlines of Vietnam** (GitHub "Free-GIS-Data"): no clear license. Replace them with geoBoundaries or OpenStreetMap.
- **Files made from OpenStreetMap:** the ODbL asks for the same license for derived databases. Add a sentence that says so to `sources.html`.
- **User numbers** are never deleted. Keep it like that and delete on request, or delete after some years without use (needs a change in the worker).

## The order

### 1. Before
1. **Owner:** give the OK for the move. Have imprint and privacy checked (see "Decisions").
2. Merge all branches, `bash tools/release/build.sh`, release as always. The version from then on is the one that moves.
3. **Owner:** verify the domain for the account: GitHub, your picture, Settings, Pages, Add a domain. It asks for a TXT entry at the domain provider. This moves nothing. It stops others from using the domain at GitHub.
4. One week before: in the old repository set `notice:true` in `learn/lang.js` and release. The notice shows on the start page until it is closed.

### 2. The new repository
1. **Owner:** create a new public, empty repository `learnable-maps`. Push `main` of the old one into it. The folders stay as they are.
2. In the **new** repository only, in one commit:
   - `geoguessr/learn/lang.js`: `at:"https://learnablemaps.com/"` and `notice:false`
   - `tools/move/publish-new.yml` replaces `.github/workflows/pages.yml`
   - with link previews merged: run `node geoguessr/learn/tools/previews.js`, the address is in every page
   - `bash tools/release/build.sh`
3. **Orchestrating session or owner:** Settings, Secrets and variables, Actions: `OWNER_NAME`, `OWNER_STREET`, `OWNER_CITY`, `OWNER_EMAIL`. Without them nothing gets published. They are in no commit, but on the page everybody can read them.
4. **Owner:** in the **new** repository: Settings, Pages, Source "GitHub Actions", Custom domain `learnablemaps.com`. Look twice at the name of the repository.
5. **Owner:** at the domain provider:

   | Name | Type | Value |
   |---|---|---|
   | `@` | A | `185.199.108.153`, `185.199.109.153`, `185.199.110.153`, `185.199.111.153` |
   | `@` | AAAA | `2606:50c0:8000::153`, `2606:50c0:8001::153`, `2606:50c0:8002::153`, `2606:50c0:8003::153` |
   | `www` | CNAME | `<user>.github.io` |

   Compare them with the GitHub docs ("Managing a custom domain") on that day. No wildcard entry.
6. Wait for the certificate (minutes to a day). **Owner:** tick "Enforce HTTPS".
7. Run the workflow "Publish pages", then "Tests" with `live`.
8. Look at it: start page, one quiz, German, imprint with the right name, `sitemap.xml`, `move.html`.

Until step 3 is done, tell nobody the new address: "Get my progress from the old address" needs the new pages of the old one.

### 3. The switch
1. Old repository: `tools/move/publish-old.yml` replaces `.github/workflows/pages.yml`. **Change nothing else there**, `at` stays the old address. The workflow stops if the new address does not answer.
2. At once, with a browser that has progress at the old address, open:
   - the old start page: progress, user number, language and view are there
   - an old link with `?` and `#` (a duel, an invitation, a rescue link)
   - a German page, and an address that does not exist
   - the old start page again: it goes straight on
   - with two connected devices: the list shows both once, today's number is right
3. **iPhone with Safari, and a site saved on its Home Screen.** Both are not tested yet, do this first.
4. Google Search Console: add the new domain, hand in `sitemap.xml`. Both addresses in it, then "Change of address" if it is offered.
5. Discord, profiles, posts: change the links.

### 4. After
- All work goes on in the new repository only. `sync/` is deployed from there, name and address of the worker stay.
- The old repository stays public and unchanged, for good.

## Going back

| When | What to do | What is lost |
|---|---|---|
| Before the switch | Nothing. Remove the custom domain from the new repository if you like | Nothing |
| After the switch | Old repository: put the old `pages.yml` back and push. A few minutes later the old site is there as before | What was played at the new address since then stays there. Connected devices have it at both addresses |

Leave the new site online when you go back, so that its progress can still be saved: profile, "In case the browser data gets deleted", save as file, then open the file at the old address.

## What can go wrong

| What | What happens | What to do |
|---|---|---|
| Custom domain on the old repository | Old progress out of reach | Remove it at once. Browsers can remember the redirect for a while, the progress is still there |
| Certificate not ready | Browsers warn | Do not switch yet |
| Pop-ups blocked with much progress | The old page offers a file | Open it at the new address in the profile |
| No connection during the move of connected devices | A copy goes over, the devices follow later | Nothing |
| Safari deletes data of sites that were not visited for 7 days | That progress was gone before the move | Nothing. Connected devices or a rescue link help |
| A player finds an empty new site | They came directly, not over the old address | Profile, "Get my progress from the old address" |

## For the merge of the other branches

- **All:** build German after the merge. This branch has none in it, so its `data` suite stays red until then.
- **feat/friends:** `learn/friends.js` has the old address in it: use `SITE.at`, as in `duel.js`. The suite `moving` fails until then. In `duel.js` take their line, with `SITE.at`. The keys `learn.friends` and `learn.card` count as private: check in `sync.js`, `settings()`, that they are part of the progress or left out on purpose. Add to `privacy.html`:
  > **Friends.** Only if you add friends or open a friend link, the server keeps your name, picture, points, stars, finished quizzes, best rounds, the countries you have learned, who your friends are, whom you have blocked, and challenges and invitations until they are answered. While a page is open, your friends see where on this site you are. This part is not encrypted. The server shows it to your friends only. Whoever you ask sees your name and picture.

  This is what `sync/README.md` of that branch says today. Compare it once more at the merge, add how long it is kept, and change "It keeps no name with it" at the user number and "a hash of your IP address" at the wrong codes (wrong friend links and numbers count, too).
- **feat/link-previews:** `previews.js` and `history.js` have the address in them: use `require("./site.js").at` and `SITE.at`. Keep only one place that adds `de/` for German: their `address()`, or `HOME` in `tools/de/code.js`. With both, German links get `de/de/`.
- **feat/redesign:** `learn/legal.css` belongs to this branch and is small. The class `own` in the footer is only styled inside `.foot`, the world map uses the same word.
- **New photos or sources:** `node geoguessr/learn/tools/sources.js` (part of `build.sh`). `sources.js check` lists pictures without an author.
