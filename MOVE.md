# Moving to learnablemaps.com

The new site runs beside the old one. At the old address nothing is switched on. Everything here is tested with two sites on one computer (`tests/moving_test.js`).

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
- **Connected devices:** the old page syncs first, then hands over only the key. This can happen as often as you like, also while both sites are in use.
- **More than 30,000 characters:** a button opens a window, and the progress goes from window to window.
- **Only the hand-over page:** `old-site.js <folder> --page` makes just `moved.html`, for the time when both sites are online, and for later.
- **What gets published:** `tools/move/new-site.js` copies `geoguessr/`, adds `canonical`, titles and lists for search engines (checked by `tests/search_test.js`), `sitemap.xml` and `robots.txt`, and fills in the imprint.

## Decisions

Passed on by the orchestrating session on December 26, 2026:
- **Imprint:** own name with the address of an imprint service. The values are entered as secrets at the move, never in the repository.
- **Imprint and privacy** are linked only at the new address, so only with the move.
- **Notice** at the old address: shortly before, without a date.
- **Both sites run at the same time** first. The forwarding at the old address is temporary, the owner switches it off later.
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
| Hosting (Cloudflare since 2026-12-27, the old address at GitHub) and server logs: IP address, time, browser | e-recht24 "Server-Log-Dateien", texts made with datenschutz-generator.de, GitHub Docs "What is GitHub Pages?" | time and browser added |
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

The new site comes first and runs beside the old one. Nobody is sent anywhere until the hand-over has been tested there with real browsers.

### 1. The new site goes online
Done by the orchestrating session on December 26, 2026, for the most part. Check what is missing:
1. New public repository `learnable-maps` with `main` of the old one. The folders stay as they are.
2. In the **new** repository only, in one commit:
   - `geoguessr/learn/lang.js`: `at:"https://learnablemaps.com/"` and `notice:false`
   - `tools/move/publish-new.yml` replaces `.github/workflows/pages.yml`
   - `node geoguessr/learn/tools/previews.js`: the address is in every page. No picture is made again
   - `bash tools/release/build.sh`
3. Settings, Secrets and variables, Actions: `OWNER_NAME`, `OWNER_STREET`, `OWNER_CITY`, `OWNER_EMAIL`. Without them nothing gets published. They are in no commit, but on the page everybody can read them.
4. **Owner:** verify the domain for the account: GitHub, your picture, Settings, Pages, Add a domain. It asks for a TXT entry, to be made at Cloudflare (DNS, Records). It stops others from using the domain at GitHub.
5. **Owner:** in the **new** repository: Settings, Pages, Source "GitHub Actions", Custom domain `learnablemaps.com`. Look twice at the name of the repository.
6. **Owner:** at Cloudflare, `learnablemaps.com`, DNS, Records. Every entry with **"DNS only"** (gray cloud), never "Proxied" (orange). Delete other A, AAAA or CNAME entries for `@` and `www`:

   | Name | Type | Value |
   |---|---|---|
   | `@` | A | `185.199.108.153`, `185.199.109.153`, `185.199.110.153`, `185.199.111.153` |
   | `@` | AAAA | `2606:50c0:8000::153`, `2606:50c0:8001::153`, `2606:50c0:8002::153`, `2606:50c0:8003::153` |
   | `www` | CNAME | `<user>.github.io` |

   Compare them with the GitHub docs ("Managing a custom domain") on that day. No wildcard entry.

   With "Proxied", GitHub sees the addresses of Cloudflare instead of its own and may give no certificate. Leave it at "DNS only" afterwards, too: GitHub renews the certificate every few months, and the privacy page names only GitHub for the pages.
7. Wait for the certificate (minutes to a day). **Owner:** tick "Enforce HTTPS".
8. Run "Publish pages", then "Tests" with `live`. Look at it: start page, one quiz, German, imprint with the right name, `sitemap.xml`, `move.html`.

### 2. Both sites at the same time
1. **At once:** in the old repository `tools/move/publish-parallel.yml` replaces `.github/workflows/pages.yml`. The old site stays as it is and gets one more page, `moved.html`. **Without it, "Get my progress from the old address" on the new site leads to an error page.**
2. **Owner: test the hand-over with real browsers.** Play a little at the old address, then at the new one: profile, "Get my progress from the old address". Best with an iPhone (Safari, and a site saved on the Home Screen), Android and a computer.
   - progress, user number, name, friends, language and view are there
   - with two connected devices: the list shows each once, today's number is right
   - play on at the old address and fetch it again: nothing is lost, nothing counts twice
3. Every release goes to both repositories. In the new one keep its `at` and its workflow.

Good to know while both are online:
- Each address has its own progress. Only connected devices stay the same on both by themselves.
- Not connected and played at both addresses on the same day: the larger number of answers counts for that day, not the sum. Levels and best times are not affected.

### 3. The notice
1. **Owner:** give the OK for the switch. Read imprint and privacy once (see "The privacy page").
2. In the old repository set `notice:true` in `learn/lang.js` and release. The notice names no date and shows on the start page until it is closed.

### 4. The switch
1. Old repository: `tools/move/publish-old.yml` replaces `.github/workflows/pages.yml`. **Change nothing else there**, `at` stays the old address. The workflow stops if the new address does not answer.
2. At once, with a browser that has progress at the old address, open:
   - the old start page: everything comes along
   - an old link with `?` and `#` (a duel, an invitation, a rescue link), a view (`world-side-europe.html`) and an old shared link (`go/`)
   - a German page, and an address that does not exist
   - the old start page again: it goes straight on
3. Google Search Console: add the new domain, hand in `sitemap.xml`. Both addresses in it, then "Change of address" if it is offered.
4. Discord, profiles, posts: change the links.
5. From now on all work goes on in the new repository only. `sync/` is deployed from there, name and address of the worker stay.

**Done on 2026-12-27.** Beside the forwarding pages the old address keeps every file the old pages load (`FILES` in `tools/move/old-site.js`): tabs that were open at the switch go on, and another site of the owner reads the data files. Without them a running quiz lost its pictures.

### 5. Later: the forwarding is switched off
The forwarding is temporary, the owner decides when it ends. It costs nothing and needs no care, so the recommendation is a year or longer. There are two ways:

| | Only the hand-over page stays | Everything off |
|---|---|---|
| How | Old repository: `tools/move/publish-page.yml` replaces `.github/workflows/pages.yml` | Switch GitHub Pages off in the old repository, or delete it |
| Old links, bookmarks, sites on a Home Screen, search results | lead to an error page of GitHub | the same |
| Links and invitations shared before the switch, with their previews | broken | the same |
| Progress of players who have not come by since the switch | can still be fetched: new site, profile, "Get my progress from the old address" | **out of reach**, with user number and friends. The button leads to an error page |
| Connected devices, rescue links | work, they are in the store | work, if another device or the rescue link is there |

**Recommendation:** only the hand-over page, not everything off. Before "everything off", take the button out of `learn/connect.js` in the new repository.

Everything off can be taken back as long as the repository is there: the progress stays in the browsers, and is in reach again when a page answers at the old address. But browsers clean up, too: Safari deletes the data of a site after 7 days of use without a visit to it.

"The biggest danger" above counts as long as the forwarding or the hand-over page is wanted.

## Cloudflare instead of GitHub Pages (2026-12-27)

learnablemaps.com is sent by Cloudflare (Workers static assets), the code stays at GitHub. `bash tools/cloudflare/publish.sh <folder>` in the repository `learnable-maps` builds and publishes it, with `trial` only at a workers.dev address of its own.
- `worker.js` answers what is no file, as GitHub did: `/`, addresses without `.html`, 404. `www.js` leads www to the address without www.
- Every file allows other sites to read it (`Access-Control-Allow-Origin`): the portfolio reads the catalog.
- "Publish pages" in `learnable-maps` keeps running: GitHub Pages is the way back.
- The DNS entries are still those of GitHub, only switched to "Proxied": the routes `learnablemaps.com/*` and `www.learnablemaps.com/*` answer before GitHub is asked.
- Back to GitHub: switch the nine entries to "DNS only". Takes effect within minutes.

## Going back

| When | What to do | What is lost |
|---|---|---|
| Both sites online | Nothing. Remove the custom domain from the new repository if you like | What was played only at the new address |
| After the switch | Old repository: put `publish-parallel.yml` in the place of `pages.yml` again and push. A few minutes later the old site is there as before | What was played at the new address since then stays there. Connected devices have it at both addresses |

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
| "Get my progress from the old address" leads to an error page | `moved.html` is not at the old address | Old repository: `publish-parallel.yml`, see 2.1 |
| A player finds an empty new site | They came directly, not over the old address | Profile, "Get my progress from the old address" |

## For the merge

`main` with version 1.67 is merged into this branch.
- **Build German after the merge.** This branch has only the German files of `main` in it, so its `data` suite stays red until then (only lines with `de:`).
- **Friends and special titles** come along as the browser knew them last, the start page then asks the server. Friend links (`#friend=`) arrive like every link.
- **Views** (`world-side-europe.html`, `data-view`) and old shared links (`go/`) stay out of the sitemap, their `canonical` is the page in `data-page`. The old site has a page for each of them.
- **The secret `HONORS`** belongs to the worker, which stays. Nothing to do for the special titles.
- **New files with an address:** use `SITE.at`, in tools `require("./site.js").at`. `node geoguessr/learn/tools/site.js check` finds the others, the suite `moving` does this, too.
- **New photos, sources or music:** `node geoguessr/learn/tools/sources.js` (part of `build.sh`). `sources.js check` lists pictures and music without an author. Music comes from `TRACKS` in `learn/sound.js`.
- **New things on the server or in the browser:** they belong in `privacy.html`.
- **Messages between friends** are in `main` since 1.66 and in `privacy.html`.
- `learn/legal.css`: the class `own` is only styled inside `.foot`, the world map uses the same word.
