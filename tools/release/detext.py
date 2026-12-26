"""detext.py <file with lines EN == DE>: fills the German texts that missing.txt names (german.sh writes it), drops texts no longer used"""
import collections, re, sys
import os
ROOT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '../..')) + '/'
S = ROOT
L = S + 'geoguessr/learn/'
def put(f, sec, d):  # replaces the section
    p = L + 'tools/de/' + f; t = open(p, encoding='utf-8', newline='').read(); nl = '\r\n' if '\r\n' in t else '\n'; t = t.replace('\r\n', '\n')
    head = f'## {sec}\n'; body = ''.join(f'{a}\n= {b}\n' for a, b in d.items())
    if '\n' + head in t: a = t.index('\n' + head) + 1; e = t.find('\n## ', a); e = len(t) if e < 0 else e + 1; t = t[:a] + head + body + t[e:]
    else: t = t.rstrip('\n') + '\n' + head + body
    open(p, 'w', encoding='utf-8', newline='').write(t.replace('\n', nl))
DE = dict(x.split(' == ') for x in open(sys.argv[1], encoding='utf-8').read().strip().split('\n') if x.strip())
# texts that an earlier page has already in German
OLD = {}
for f in ('pages', 'data'):
    ls = open(L + f'tools/de/{f}.txt', encoding='utf-8').read().replace('\r\n', '\n').split('\n')
    for a, b in zip(ls, ls[1:]):
        if b.startswith('= ') and not a.startswith(('= ', '## ')): OLD.setdefault(a, b[2:])
miss, gone, left = collections.defaultdict(list), [], []
for l in open(S + 'tests/shots/missing.txt', encoding='utf-8'):
    m = re.match(r'(\w+)\.txt: missing, ([\w.-]+): (.*)', l.rstrip('\n'))
    if m: miss[m[1], m[2]].append(m[3]); continue
    m = re.match(r'(\w+)\.txt: no longer used(?:, ([\w.-]+))?: (.*)', l.rstrip('\n'))
    if m: gone.append((m[1], m[2], m[3]))
    elif l.strip() and not re.match(r'\d+ problems', l): print('?', l[:200].rstrip())
reused = []
for (f, p), v in miss.items():
    if f == 'ui': continue
    t = open(L + f'tools/de/{f}.txt', encoding='utf-8').read().replace('\r\n', '\n'); D = {}
    if f'\n## {p}\n' in t: b = t.split(f'\n## {p}\n', 1)[1].split('\n## ', 1)[0].rstrip('\n').split('\n'); D = {a: c[2:] for a, c in zip(b[::2], b[1::2])}
    for x in v:
        if x in DE: D[x] = DE[x]
        elif x in OLD: D[x] = OLD[x]; reused.append(f'{x} -> {OLD[x]}')
        else: left.append((f, p, x))
    if D: put(f + '.txt', p, D)
u = open(L + 'tools/de/ui.txt', encoding='utf-8', newline='').read().rstrip(); n = '\r\n' if '\r\n' in u else '\n'
for f, p, x in gone:
    if f != 'ui': print('gone, by hand:', f, p, x); continue
    a = n + x + n + '= '; assert u.count(a) == 1, x; i = u.index(a); j = u.find(n, i + len(a)); u = u[:i] + (u[j:] if j > 0 else '')
for (f, _), v in miss.items():
    if f == 'ui':
        for x in v:
            if x in DE: u += f'{n}{x}{n}= {DE[x]}'
            else: left.append(('ui', '', x))
open(L + 'tools/de/ui.txt', 'w', encoding='utf-8', newline='').write(u + n)
print('taken from other pages:', ' | '.join(sorted(set(reused)))[:3000]); print(len(left), 'left'); print('\n'.join(map(str, left[:60])))
