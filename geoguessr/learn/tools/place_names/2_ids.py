"""names_need.json + cities500 -> names_ids.json: file -> name -> [GeoNames ids, best first]"""
import json,collections,unicodedata
S=__import__('os').environ['WORK']+'/'
need=json.load(open(S+'work/names_need.json',encoding='utf-8'))
CC={'india':'IN BD','argentina':'AR UY PY CL BO BR','australia':'AU','austria':'AT','brazil':'BR','britain':'GB','canada':'CA','finland':'FI','france':'FR','germany':'DE','indonesia':'ID','ireland':'IE GB','italy':'IT SM VA','japan':'JP','mexico':'MX','norway':'NO SE FI','peru':'PE','philippines':'PH','poland':'PL','russia':'RU UA','south-africa':'ZA','spain':'ES','switzerland':'CH','thailand':'TH','turkey':'TR','usa':'US','vietnam':'VN'}
fold=lambda s:''.join(c for c in unicodedata.normalize('NFD',s.replace('đ','d').replace('Đ','D')) if not unicodedata.combining(c)).lower().replace('-',' ').replace("'",'').replace('’','').strip()
by=collections.defaultdict(lambda:collections.defaultdict(list)); rows={}
for l in open(S+'gn_dl/c500/cities500.txt',encoding='utf-8'):
    f=l.rstrip('\n').split('\t'); r=(int(f[0]),f[1],f[8],f[10],int(f[14] or 0),float(f[4]),float(f[5])); rows[r[0]]=r
    main={fold(f[1]),fold(f[2])}
    for n in main: by[r[2]][n].append((0,r))
    for n in {fold(x) for x in f[3].split(',') if x}-main: by[r[2]][n].append((1,r))
out={}; miss=collections.Counter(); ex=collections.defaultdict(list)
for b,names in need.items():
    k=next((c for c in CC if b.startswith(c)),None); ccs=CC[k].split() if k else list(by); o=out[b]={}
    for n,w in names.items():
        q=fold(n.split(',')[0]); c=[]
        for i,cc in enumerate(ccs): c+=[(kind,i if k else 0,r) for kind,r in by[cc].get(q,[])]
        if not c: miss[b]+=1; ex[b].append(n); continue
        P=w*1000; c.sort(key=lambda x:(x[0] if not P else 0,x[1],abs(x[2][4]-P)/max(P,x[2][4],1)+x[0]*.6 if P else -x[2][4])); seen=[]
        for _,_,r in c:
            if r[0] not in seen: seen.append(r[0])
        o[n]=seen[:6]
print('ids',len({i for o in out.values() for v in o.values() for i in v[:1]}),'missing',dict(miss)); 
for b in ex: print(b,ex[b][:6])
json.dump({'ids':out,'rows':{i:rows[i] for o in out.values() for v in o.values() for i in v}},open(S+'work/names_ids.json','w',encoding='utf-8'),ensure_ascii=False)
