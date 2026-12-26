"""Raises ?v= of every file below learn/ that differs from the published commit, in all pages and scripts. Safe to repeat: counts from the published number. The pictures of the link previews have a code of their own there (letters and digits), it stays"""
import subprocess, re, glob, sys
import os
ROOT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '../..')) + '/'
S = ROOT.rstrip("/"); git = lambda *a: subprocess.run(["git", "-c", "core.safecrlf=false", *a], cwd=S, capture_output=True, encoding="utf-8").stdout
ch = {l.split("geoguessr/learn/", 1)[1] for l in git("diff", "--name-only", "origin/main").splitlines() if l.startswith("geoguessr/learn/")}
old = {}
for f in git("ls-tree", "-r", "--name-only", "origin/main", "geoguessr").splitlines():
    if f.startswith("geoguessr/de/"): continue
    if f.endswith(".html") or re.match(r"geoguessr/learn/[\w-]+\.js$", f):
        for p, v in re.findall(r"learn/([\w/.-]+)\?v=(\d+)\b", git("show", "origin/main:" + f)): old[p] = max(old.get(p, 0), int(v))
n = 0
for f in glob.glob(S + "/geoguessr/*.html") + glob.glob(S + "/geoguessr/learn/*.js"):
    t = open(f, encoding="utf-8", newline="").read(); u = re.sub(r"(learn/([\w/.-]+)\?v=)(\d+)\b", lambda m: m[1] + str(old.get(m[2], 0) + (m[2] in ch or m[2] not in old)) , t)
    if u != t: n += 1; open(f, "w", encoding="utf-8", newline="").write(u)
print(n, "files;", {p: old[p] + 1 for p in sorted(ch) if p in old})
