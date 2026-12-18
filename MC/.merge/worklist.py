import json,csv
from pathlib import Path
out=Path('outputs/Review')
def csvrows(n):return list(csv.reader(open(out/(n+'.csv'),encoding='utf-8-sig')))
a=json.load(open('.merge/items.json'))
names=['e','a','o','u','net','gain','loss']
def sums(z):return [round(sum(r[k] or 0 for r in z),2)for k in names]
groups=[]
for g in set(r['g']for r in a):
 z=[r for r in a if r['g']==g];s=sums(z)
 groups.append([g,*s,len([r for r in z if r['net']]),'Байршил шалгах' if s[0]>0 and not s[1] else 'Тоолоогүй'if g=='Utas'else 'Зөрүүтэй'if s[2]+s[3]else 'Таарсан'])
groups.sort(key=lambda x:-x[7])
p=csvrows('Code-pairs');m=csvrows('Mood-0115-0119');q=csvrows('Documents');u=csvrows('Scan-review')
def convert(x,idxs):return [x[0],[[float(z)if z else None if i in idxs else '' for i,z in enumerate(row)]for row in []]]if False else [x[0],[[float(z)if z and i in idxs else z or None for i,z in enumerate(row)]for row in x[1:]]]
order={g[0]:i for i,g in enumerate(groups)}
entries=sorted([r for r in a if r['net']or r['a']==None],key=lambda x:(order[x['g']],x['k']))
json.dump(dict(groups=groups,p=convert(p,[3,4,7,8,11]),m=convert(m,range(2,13)),q=convert(q,range(6,13)),u=convert(u,[1]),entries=[[r['g'],r['k'],r['name'],r['e'],r['a'],r['net'],None,None,None,None,None,None,None,None]for r in entries]),open('.merge/worklist.json','w'),ensure_ascii=False)
