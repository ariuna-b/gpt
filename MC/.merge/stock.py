import json,collections as c,openpyxl as xl,re
from pathlib import Path
tmp=Path('.merge')
def load(f):return json.loads((tmp/(f+'.json')).read_text())
a,b=[{r[2]:r for r in load(f)}for f in ['Ar','MM']]
assert a.keys()==b.keys()
groups=load('d')['data']
lookup={r[0]:(g,r[1],r[3])for g,v in groups.items()for r in v}
for k,r in a.items():
 if k in lookup:continue
 p=re.sub('[0-9]','',k.split('-')[0])
 g={'20020':'Tabuk','710002':'Bajuna'}.get(k) or ('Mogol - идэвхгүй' if k.startswith('400') else {'Zayaw':'Zaya','NF':'Nomads Fiber'}.get(p,p or 'Шалгах'))
 lookup[k]=(g,r[3],'')
s=xl.load_workbook('outputs/MC/Artlab/11-01_11-29.xlsx',data_only=True,read_only=True).active;s.reset_dimensions()
events=[r for r in list(s.values)[2:-1] if r[3].day==29 and r[8] in ['140112','140114']]
rows=[];absent=[];summary={}
for k,(g,name,u) in sorted(lookup.items(),key=lambda x:(x[1][0],x[0])):
 t=summary.setdefault(g,[0]*9)
 if k not in a:
  absent.append([g,k,name,u]);t[8]+=1;continue
 x,y=a[k],b[k];num=lambda n:n if n!='' else None
 vals=[]
 for src,acc in [(x,'140112'),(y,'140114')]:
  v=[src[5]or 0]+[sum(r[15]for r in events if r[12]==k and r[8]==acc and r[5]==typ) for typ in ['Худалдан авалт','Борлуулалт','Буулгах']]
  assert v[0]+v[1]-v[2]-v[3]==(src[8]or 0)
  vals+=v
 ar,mm=num(x[9]),num(y[9]);dup=bool(mm) and mm==ar
 assert not mm or dup
 exp=(x[8] or 0)+(y[8]or 0)
 cnt=None if ar==mm==None else (ar or 0)+(0 if dup else mm or 0)
 diff=cnt-exp if cnt!=None else 0
 flag='Ариу давхардсан' if dup else 'Тоолоогүй' if cnt==None else 'MM 0 · шалгах' if y[8] and mm==0 else 'Ариу хоосон' if ar==None else 'Ариу 0' if x[8] and ar==0 else ''
 flag=flag.replace(' · ', ' / ')
 for j,q in enumerate([exp,cnt or 0,max(diff,0),max(-diff,0),diff,x[8]or 0,y[8]or 0,(y[8]or 0)if mm==0 else 0,int(cnt==None)]):t[j]+=q
 rows.append([g,k,name,exp,cnt,max(diff,0) if cnt!=None else None,max(-diff,0) if cnt!=None else None,diff if cnt!=None else None,flag,x[8]or 0,y[8]or 0,ar,mm,*vals])
rows.sort(key=lambda r:(r[0],-(r[6]or 0),-(r[5]or 0),r[1]))
summary=sorted([[g,*t] for g,t in summary.items()],key=lambda r:(-r[4],-r[3],r[0]))
print(len(rows),len(absent),len(summary),[sum(v[i]for v in summary)for i in range(1,10)],summary[:6],c.Counter(r[8] for r in rows))
json.dump(dict(rows=rows,absent=absent,summary=summary),open(tmp/'stock.json','w'),ensure_ascii=False)
