# One page that stays: how the sound survives a change of page

Every map stays a real file with its own address and preview. Only a click inside the site no longer leaves: the page that was opened first stays as a **shell** and shows the next page in a frame over itself. The code is `learn/spa.js`, first script of every page. The sound machine is the only thing that lives in the shell (`learn/sound.js`).

## Why this way
| Way | Why not |
| --- | --- |
| Put the next page into the same document | 60 pages with classic scripts and the same global names (`Q`, `C`, `begin`). A `const` cannot be declared twice, so it needs a rewrite of both engines |
| One shell file for all addresses | A preview is read from the file of the address, and a direct visit would load two pages |
| Remember the position, go on after the load | One to three seconds of silence, and a browser may refuse sound until the next click |
| **Frame over the first page** | Pages and engines stay as they are, a direct visit costs nothing, and every page also works without it |

## How a change goes
1. A click on a link, or `location.assign()` in a script (seen with the Navigation API), goes to the shell. New tabs, downloads and other sites are left to the browser.
2. The next page loads in a **second, invisible frame**. The old page stays visible, so nothing flashes.
3. The first script of the new page says hello: only then the old page stops (timers, listeners, observers, sockets, answers still on their way). Two pages never run at once, a duel would otherwise think it is open in two tabs.
4. When the new page is built it is shown, the old one is removed, and the shell sets address, title, icon and language. From the first page only the machine of the sound is left.
5. Back and forward open the address of that entry the same way, and the start page gets its scroll position back.

Sound: `Sound` of a framed page has the same functions and hands them on. What it wants to hear is told when it is ready. Same mood, same song: nothing happens to the music. Else it crossfades. The start page has no song of its own: what is playing goes on there, but nothing begins.

## When it is an ordinary page load
- a page without `spa.js` (legal pages, `move.html`, `vietnam-provinces.html`) and pages that only lead on (`go/`), see `ALONE`
- an address that hands something over: `#p=`, `#join=`, `#key=`, `#friend=`, `#duel=`, see `HAND`. So joining a duel by link or invitation interrupts the sound
- the old address after the move: its small pages say no hello, and `tools/move/leave.js` does nothing in the frame. The whole page then hands the progress over
- no hello: not found, no network
- another version than the shell (`LEARN_VERSION`), so shell and page always belong together. The shell is stopped then. If "back" takes it out of the cache of the browser, it loads again (`pageshow`): stopped, it looks alive, but its menu stays shut
- `file://`, a page inside somebody else's frame, a first page without `Sound` (patch notes)
- a browser without the Navigation API (before Chrome 102, Safari 26.2, Firefox 147): links work as above, only scripts that go to another page load it the ordinary way

## Switching it off
Set `FRAME = false` in `learn/spa.js`, run `bash tools/release/build.sh` (it gives the file a new `?v=`) and publish as usual. Every page then loads the ordinary way, as before. Nothing else has to change, and tabs that are still open with the old file go over with their next page.

## Duel and friends
Their connections stay **in the page**. They already come back by themselves, and their state is woven into the page in hundreds of places. Moving them would be a risk with nothing to hear for it.

## Tests
A page that a test drives (`navigator.webdriver`) loads the ordinary way, because the suites look into the page itself. `window.LEARN_SPA = true` before the first script turns it on: `tests/spa_test.js`.
