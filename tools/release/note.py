# note.py <version> <file with lines: kind | English | German>
import sys,json,datetime
import os
ROOT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '../..')) + '/'
V,F=sys.argv[1:3]; L=ROOT+'geoguessr/learn/'
assert all(l.split('|')[0].strip() in ('new','better','fixed') for l in open(F,encoding='utf-8').read().splitlines() if l.strip()), 'kind must be new, better or fixed'
R=[[c.strip() for c in l.split('|')] for l in open(F,encoding='utf-8').read().splitlines() if l.strip()]
at=datetime.datetime.now(datetime.timezone(datetime.timedelta(hours=1))).isoformat(timespec='minutes')
t=open(L+'version.js',encoding='utf-8').read(); assert f'v:"{V}"' not in t
t=t.replace('  const NOTES = [\n','  const NOTES = [\n    {v:"%s", at:"%s", list:[%s]},\n'%(V,at,', '.join(json.dumps([k,e],ensure_ascii=False) for k,e,g in R)),1)
open(L+'version.js','w',encoding='utf-8',newline='').write(t)
u=open(L+'tools/de/ui.txt',encoding='utf-8').read(); HEAD='\n## *\n'; assert u.count(HEAD)==1; old,u=u,'' # the new sentences go into the part for all files, the end of the file can belong to a single one
for k,e,g in R:
    if f'\n{e}\n= ' not in old: u+=f'{e}\n= {g}\n'
open(L+'tools/de/ui.txt','w',encoding='utf-8',newline='').write(old.replace(HEAD,HEAD+u)); print(V,at)
