"""deall.py <file with EN == DE; EN == (nothing) stays the same>: German texts for all pages, under "## *" in pages.txt"""
import sys
import os
ROOT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '../..')) + '/'
f=ROOT+'geoguessr/learn/tools/de/pages.txt'
t=open(f,encoding='utf-8',newline='').read(); n='\r\n' if '\r\n' in t else '\n'; a=n+'## *'+n; assert t.count(a)==1; o=''
for l in open(sys.argv[1],encoding='utf-8').read().splitlines():
    if not l.strip(): continue
    e,_,d=l.partition(' =='); d=d.strip(); o+=e+n+('= '+d if d else '=')+n
t=t.replace(a,a+o)
for g in sys.argv[2:]:
    i=t.find(n+g+n+'='); assert i>=0,g; j=t.index(n,i+len(n+g+n)); t=t[:i]+t[j:]
open(f,'w',encoding='utf-8',newline='').write(t)
