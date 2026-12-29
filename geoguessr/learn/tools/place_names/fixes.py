"""fixes.txt over the lines of a label file. `python -X utf8 fixes.py` writes them into the files of learn/labels that are there, without the other steps"""
import os,re
H=os.path.dirname(os.path.abspath(__file__))
def fix(b,L):
    d={l.split('|')[0]:l for l in L}
    for l in open(os.path.join(H,'fixes.txt'),encoding='utf-8'):
        l=l.rstrip('\n')
        if not l or l[0]=='#': continue
        f,n,x,en,lo=l.split('|')
        if f==b: k=n+('@'+x if x else ''); d[k]=k+'|'+en+('|'+lo if lo else '')
    return list(d.values())
if __name__=='__main__':
    D=os.path.join(H,'..','..','labels')
    for f in sorted(os.listdir(D)):
        t=open(os.path.join(D,f),encoding='utf-8').read(); a,z=t.index('`')+1,t.rindex('`'); L=t[a:z].split('\n'); N=fix(f[:-3],L)
        open(os.path.join(D,f),'w',encoding='utf-8',newline='\n').write(t[:a]+'\n'.join(N)+t[z:]); print(f,len(L),'->',len(N))
