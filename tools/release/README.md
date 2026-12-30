# Publishing a new version

GitHub Pages serves `main`. Every push to `main` is a release, so each one gets a number and a note.

1. **Texts:** English in the pages and scripts, German in `geoguessr/learn/tools/de/*.txt`. `geoguessr/de/` is built, never edited by hand.
   - `bash tools/release/german.sh` builds it and writes what is missing to `tests/shots/missing.txt`.
   - Put the missing texts into a file, one per line as `English == German`, and run `python tools/release/detext.py <file>`. Then `german.sh` again: it must say `0 problems`.
   - Texts used on every page: `python tools/release/deall.py <file>`.
2. **Link previews:** after a new quiz, a new layer or a changed title, `node geoguessr/learn/tools/previews.js` makes pictures and tags. The data check says when that is needed. Shapes or colors changed: name the page, see "Link previews" in `geoguessr/learn/QUIZ.md`.
3. **Place names:** if a text on a map page has changed, its place names have to be found again, see `geoguessr/learn/tools/mentions.py`. The data check says which ones (`texts have changed since ...`). The inputs are free downloads, listed at the top of that file.
   **Does it change a score?** New points rules, new required content, another number of items, another difficulty: then the same version must announce it. One yellow notification ("New content affects your score!") leads to the section in the profile with what changed, why, the effect on the points, and links to what is open. Never change a score silently.
4. **Note:** a file with lines `new|better|fixed | English | German`, at most two short lines per version, no double quotes. `python tools/release/note.py <version> <file>`.
5. **Build and check:** `bash tools/release/build.sh`. It raises `?v=` of changed files, makes the list of sources, builds German and must end with `ALL PASSED`.
6. **Tests:** the suites that touch the change, `cd tests && npm ci && node run.js <suite ...>`. Everything runs on GitHub after the push, or by hand on a branch (`Tests` workflow, `workflow_dispatch`). A new push to `main` stops the run before it.
7. **Store:** if `sync/worker.js` has changed, it has to be deployed before the pages (`sync/README.md`). That needs access to the Cloudflare account. Never commit a token.

Open and cached pages renew themselves: `learn/version.js` asks for the newest version when a page is loaded or its tab comes to the front, and compares it with the note its own `?v=` belongs to. So every release needs a new version number and `build.sh`.
GitHub Pages lets browsers keep a page for 10 minutes: the page is fetched past that cache and loaded again, then once more with `?fresh=<version>`, never more than these two times. A running quiz, lesson or duel is not interrupted (`fresh` suite).

Before a commit, look at the diff for private data: this repository is public.
