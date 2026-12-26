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
- **Imprint and privacy** are linked only at the new address, so only with the move.
- **Notice** at the old address: shortly before, without a date.
- **New repository:** `learnable-maps`.
- **Learnable Meta** is not asked about the name. The line in the footer stays: both are separate projects.
- **Discord:** https://discord.gg/FCsgAk5pZg, in the footer of the new address and in the privacy page.

- **Legal check:** no lawyer. The privacy page was compared with what German generators ask for, see "The privacy page" below.
- **User numbers** are kept, deleted on request or by the player. The privacy page says so.

Done after that:
- **Photo of the German town sign:** replaced, Nordengrün, CC BY-SA 4.0.
- **Outlines of Vietnam:** now geoBoundaries (OCHA, CC BY 3.0 IGO), put together from the districts by `learn/tools/vietnam_outlines.py`. The old source had no clear license.
- **ODbL:** `sources.html` says that what we made from OpenStreetMap is under the ODbL, too.

## The privacy page

Compared point by point on December 26, 2026. **How sure this is:** the pages of the generators, of the law and of GitHub, Cloudflare and Discord could not be opened from the container. Only excerpts from web searches were read. No generator was filled in. The text is our own, the texts of the generators are protected by copyright.

| Point | Source | In `privacy.html` |
|---|---|---|
| Name and contact of who is responsible | Art. 13 (1) a GDPR | yes, placeholders until the move |
| Hosting and server logs: IP address, time, browser | e-recht24 "Server-Log-Dateien", texts made with datenschutz-generator.de, GitHub Docs "What is GitHub Pages?" | time and browser added |
| Cloudflare by name, contract for data processing | e-recht24 "Cloudflare", Cloudflare "GDPR FAQs" and DPA 6.4 | contract added |
| Storage in the browser | § 25 (2) no. 2 TDDDG | yes, "local storage" added |
| User number, connected devices, wrong codes, duels and chat | `sync/worker.js` | yes, how to delete the number added |
| Friends | `sync/worker.js`, `sync/README.md` | new |
| Legal basis for every purpose | e-recht24, Art. 13 (1) c | friends and messages added, user number is now (1) (b) |
| How long | Art. 13 (2) a | yes, at every function |
| Messages by email | usual in generators (from memory) | new |
| Rights, Art. 15 to 20 | Art. 13 (2) b (from memory) | articles added |
| Right to object, separate from the rest | Art. 21 (4) | own section, in bold |
| Complaint to an authority | Art. 77 (from memory), list of the BfDI | link to the list added |
| Must data be given? Automatic decisions? | Art. 13 (2) e, f (f from memory) | new |
| USA: Data Privacy Framework, standard contractual clauses | GitHub Trust Center and DPA, Cloudflare "GDPR FAQs" | own section |
| Links, Discord | Discord privacy policy | Discord Netherlands B.V. for the EEA |

Links: [e-recht24, server logs](https://www.e-recht24.de/dsg/12725-server-log-dateien.html), [e-recht24, Cloudflare](https://www.e-recht24.de/dsg/12626-cloudflare.html), [datenschutz-generator.de](https://datenschutz-generator.de/), [Art. 21 GDPR](https://openlex.de/dsgvo/21), [§ 25 TDDDG](https://www.gesetze-im-internet.de/ttdsg/__25.html), [GitHub Pages](https://docs.github.com/en/pages/getting-started-with-github-pages/what-is-github-pages), [GitHub Trust Center](https://github.com/trust-center/privacy), [Cloudflare GDPR FAQs](https://www.cloudflare.com/trust-hub/gdpr/), [Discord](https://discord.com/privacy).

What stays uncertain:
- **GitHub and the contract:** GitHub logs visitors for its own purposes. If a free account needs a contract for data processing with GitHub, and has one, was not found.
- **How long GitHub keeps IP addresses:** not found. The page says so.
- **Data Privacy Framework:** valid, but an appeal is waiting at the European Court of Justice (C-703/25 P). If it falls, take that half of the sentence out.
- **Cloudflare contract:** part of the terms for free accounts, too, says Cloudflare. **Owner:** look once in the dashboard whether it has to be accepted there (Manage Account, Configurations).
- **Deleting a number by hand:** the player can do it. The owner can not do it with one click: the store only deletes with the password of the player. A request by email is answered with the way through the profile. If the browser is lost, too, it needs a small addition to the worker.
- **Children:** nothing about age on the page. No consent is asked for, so no age limit was added.
- **Responsible authority:** follows from the state in the imprint. The page links to the list instead of naming one.

**Before the move, 10 minutes for the owner:** fill in one generator (e-recht24 or datenschutz-generator.de) with GitHub Pages, Cloudflare and Discord link, and see whether it has a section that is not in the table.

## The order

### 1. Before
1. **Owner:** give the OK for the move. Read imprint and privacy once (see "The privacy page").
2. Merge all branches, `bash tools/release/build.sh`, release as always. The version from then on is the one that moves.
3. **Owner:** verify the domain for the account: GitHub, your picture, Settings, Pages, Add a domain. It asks for a TXT entry, to be made at Cloudflare (DNS, Records). This moves nothing. It stops others from using the domain at GitHub.
4. Shortly before: in the old repository set `notice:true` in `learn/lang.js` and release. The notice shows on the start page until it is closed.

### 2. The new repository
1. **Owner:** create a new public, empty repository `learnable-maps`. Push `main` of the old one into it. The folders stay as they are.
2. In the **new** repository only, in one commit:
   - `geoguessr/learn/lang.js`: `at:"https://learnablemaps.com/"` and `notice:false`
   - `tools/move/publish-new.yml` replaces `.github/workflows/pages.yml`
   - `node geoguessr/learn/tools/previews.js`: the address is in every page. No picture is made again
   - `bash tools/release/build.sh`
3. **Orchestrating session or owner:** Settings, Secrets and variables, Actions: `OWNER_NAME`, `OWNER_STREET`, `OWNER_CITY`, `OWNER_EMAIL`. Without them nothing gets published. They are in no commit, but on the page everybody can read them.
4. **Owner:** in the **new** repository: Settings, Pages, Source "GitHub Actions", Custom domain `learnablemaps.com`. Look twice at the name of the repository.
5. **Owner:** at Cloudflare, `learnablemaps.com`, DNS, Records. Every entry with **"DNS only"** (gray cloud), never "Proxied" (orange). Delete other A, AAAA or CNAME entries for `@` and `www`:

   | Name | Type | Value |
   |---|---|---|
   | `@` | A | `185.199.108.153`, `185.199.109.153`, `185.199.110.153`, `185.199.111.153` |
   | `@` | AAAA | `2606:50c0:8000::153`, `2606:50c0:8001::153`, `2606:50c0:8002::153`, `2606:50c0:8003::153` |
   | `www` | CNAME | `<user>.github.io` |

   Compare them with the GitHub docs ("Managing a custom domain") on that day. No wildcard entry.

   With "Proxied", GitHub sees the addresses of Cloudflare instead of its own and may give no certificate. Leave it at "DNS only" afterwards, too: GitHub renews the certificate every few months, and the privacy page names only GitHub for the pages.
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
| Certificate not ready | Browsers warn | Do not switch yet. At Cloudflare: is every entry "DNS only"? |
| Pop-ups blocked with much progress | The old page offers a file | Open it at the new address in the profile |
| A live duel is running at the switch | It goes on until a page is loaded. Room and chat belong to the tab at the old address, they do not come along | Open a new duel |
| No connection during the move of connected devices | A copy goes over, the devices follow later | Nothing |
| Safari deletes data of sites that were not visited for 7 days | That progress was gone before the move | Nothing. Connected devices or a rescue link help |
| A player finds an empty new site | They came directly, not over the old address | Profile, "Get my progress from the old address" |

## For the merge

`main` with version 1.65 is merged into this branch.
- **Build German after the merge.** This branch has only the German files of `main` in it, so its `data` suite stays red until then (only lines with `de:`).
- **Friends and special titles** come along as the browser knew them last, the start page then asks the server. Friend links (`#friend=`) arrive like every link.
- **Views** (`world-side-europe.html`, `data-view`) and old shared links (`go/`) stay out of the sitemap, their `canonical` is the page in `data-page`. The old site has a page for each of them.
- **The secret `HONORS`** belongs to the worker, which stays. Nothing to do for the special titles.
- **New files with an address:** use `SITE.at`, in tools `require("./site.js").at`. `node geoguessr/learn/tools/site.js check` finds the others, the suite `moving` does this, too.
- **New photos, sources or music:** `node geoguessr/learn/tools/sources.js` (part of `build.sh`). `sources.js check` lists pictures and music without an author. Music comes from `TRACKS` in `learn/sound.js`.
- **New things on the server or in the browser:** they belong in `privacy.html`.
- **Messages between friends** (`claude/eloquent-pascal-ehxkyl`, not in `main` yet): put this at the end of "Friends" in `privacy.html` and in `learn/tools/de/pages.txt`, but only in the merge that brings the messages, not before:

  > Messages between friends are stored on the server, the last 100 with each friend. Each is deleted after 30 days. They are not encrypted end to end: the server could read them. A message you take back is deleted for both of you. If you remove or block a friend, or delete your number, the whole conversation is deleted for both.

  > Nachrichten zwischen Freunden liegen auf dem Server, die letzten 100 mit jedem Freund. Jede wird nach 30 Tagen gelöscht. Sie sind nicht Ende-zu-Ende-verschlüsselt: Der Server könnte sie lesen. Eine Nachricht, die du zurücknimmst, wird für euch beide gelöscht. Wenn du einen Freund entfernst oder blockierst oder deine Nummer löschst, wird das ganze Gespräch für beide gelöscht.
- `learn/legal.css`: the class `own` is only styled inside `.foot`, the world map uses the same word.
