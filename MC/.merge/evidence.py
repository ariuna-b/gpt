from trace import *
from pathlib import Path
import csv,re,openpyxl as x,difflib
out=Path('outputs/Review');out.mkdir(exist_ok=True)
def save(name,h,rows):
 with open(out/(name+'.csv'),'w',encoding='utf-8-sig') as f:
  w=csv.writer(f);w.writerow(h)
  for row in rows:w.writerow([int(v) if isinstance(v,float) and v.is_integer() else "'"+v if isinstance(v,str) and v.startswith(('=','+','-','@'))else v for v in row])
cost={r[2]:r for r in mm}
w=x.load_workbook('.merge/scans.xlsx',data_only=True);s=w['Corrected scans']
loc=c.defaultdict(list);keys={k.lower():k for k in by}
for row in s.iter_rows(min_row=7,min_col=2):
 for cell in row:
  v=cell.value
  if not v:continue
  k=keys.get((str(int(v))if isinstance(v,float) else str(v)).strip().lower())
  if k:loc[k].append([cell.coordinate,s.cell(2,cell.column).value or cell.column_letter])
for i,row in enumerate(w['Urikhan'].values,1):
 if row[6]!=None:loc[str(int(row[6])) if isinstance(row[6],float) else str(row[6])].append(['G'+str(i),'Urikhan'])
assert sum(map(len,loc.values()))==3259
special={'0138':'Шенян','0139':'Шенян','0140':'Шенян','0099':'Япон','0132':'Zaya','0119':'Mood'}
def lines(end):return [r for r in d if r[1]=='БМ-ХА/26-'+end and r[3]=='140114']
def basket(end):
 a=c.Counter()
 for r in lines(end):a[r[4]]+=r[5]
 return a
assert c.Counter(tuple(r[4:7])for r in lines('0115'))==c.Counter(tuple(r[4:7])for r in lines('0119'))
mood=[]
for k,v in sorted(basket('0115').items()):
 r=by[k];mood.append([k,r[2],v,basket('0119')[k],sum(x[6]for x in lines('0115')if x[4]==k),sum(x[6]for x in lines('0119')if x[4]==k),*r[3:7],r[3]-v,max(0,r[7]+v),max(0,-r[7]-v)])
save('Mood-0115-0119',['Код','Нэр','10.23 №0115','10.29 №0119','0115 ₮','0119 ₮','Үлдэгдэл','Тоолсон','Илүүдэл','Дутагдал','Нэг авалттай бол','Тооцоот илүүдэл','Тооцоот дутагдал'],mood)
tags={};case=[]
for end,label in special.items():
 for k,v in basket(end).items():
  assert k not in tags
  tags[k]=[label,v];r=by[k];case.append([label,lines(end)[0][0],lines(end)[0][1],r[0],k,r[2],v,*r[3:7],min(v,r[6]),round(min(v,r[6])*cost[k][16],2)if cost[k][16]else None])
save('Documents',['Шалгах','Огноо','Баримт','Брэнд','Код','Нэр','Авалт','Үлдэгдэл','Тоолсон','Илүүдэл','Дутагдал','Давхцах тоо','Давхцах өртөг ₮'],case)
for g in set(special.values()):
 a=[r for r in case if r[0]==g];print(g,len(a),sum(r[11]for r in a),round(sum(r[12]or 0 for r in a)))
items=[];ledger=[];scan=[]
for k,r in by.items():
 assert net(k)==r[3] and len(loc[k])==(r[4]or 0),k
 bal=0;hist=[]
 for day,num,typ,acc,key,n,amount,note in tx[k]:
  signed=n if typ in types[:4] else -n
  bal+=signed;hist.append([day,num,typ,signed,bal,amount,note]);ledger.append([r[0],k,r[2],*hist[-1]])
 for cell,zone in loc[k]:scan.append([r[0],k,r[2],zone,cell])
 unit=cost[k][16]or None
 items.append(dict(g=r[0],k=k,name=r[2],e=r[3],a=r[4],o=r[5],u=r[6],net=r[7],price=unit,loss=round(cost[k][19]or 0,2),gain=round(cost[k][18]or 0,2),zone=loc[k],hist=hist,tag=tags.get(k,['',0])[0],n=tags.get(k,['',0])[1],m=moves(k)))
save('MM-ledger',['Брэнд','Код','Нэр','Огноо','Баримт','Төрөл','Өөрчлөлт','Тооцоот үлдэгдэл','Баримтын дүн ₮','Утга'],ledger)
save('MM-scans',['Брэнд','Код','Нэр','Байршил','Нүд'],scan)
items.sort(key=lambda r:(-r['loss'],-r['gain'],r['g'],r['k']))
save('MM-recount',['Брэнд','Код','Нэр','Дахин тоолсон','Байршил','Тэмдэглэл'],[[r['g'],r['k'],r['name'],None,', '.join(dict.fromkeys(str(y)for x,y in r['zone'])),None]for r in items if r['net'] or r['a']==None])
save('MM-stock',['Брэнд','Код','Нэр',*types,'Үлдэгдэл','Тоолсон','Илүүдэл','Дутагдал','Өртөг ₮','Илүүдэл ₮','Дутагдал ₮','Шалгах'],[[r['g'],r['k'],r['name'],*r['m'],r['e'],r['a'],r['o'],r['u'],r['price'],r['gain'],r['loss'],r['tag']]for r in items])
json.dump(items,open('.merge/items.json','w'),ensure_ascii=False)
print(len(ledger),len(scan),len(items))
