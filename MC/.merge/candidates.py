import json,re,difflib,csv,collections,unicodedata
from pathlib import Path
D=Path('outputs/Review')
a=json.load(open('.merge/items.json'))
def norm(s):return re.sub(r'[^\w]','',unicodedata.normalize('NFKC',s.lower()))
def price(r):return r['price']
def cmp(x,y):
 n,m=map(lambda r:norm(r['name']),(x,y))
 exact=n==m
 eq=bool(price(x)and abs(price(x)-(price(y)or 0))<.01)
 ratio=difflib.SequenceMatcher(None,n,m).ratio()
 model=set(re.findall('[a-z]*[0-9]{4,}',n))&set(re.findall('[a-z]*[0-9]{4,}',m))
 if not (exact or eq and ratio>=.69 or ratio>=.91 or model and ratio>=.65):return
 return (2*exact+eq+.2*bool(model)+ratio,'Нэр ижил'if exact else 'Загвар төстэй' if model else 'Нэр төстэй','Ижил' if eq else 'Тодорхойгүй' if not price(x) or not price(y) else 'Өөр')
pairs=[]
for x in a:
 if not x['o']:continue
 for y in a:
  if y['g']!=x['g'] or not y['u']:continue
  s=cmp(x,y)
  if s:pairs.append((s[0],[x['g'],x['k'],x['name'],x['o'],x['price'],y['k'],y['name'],y['u'],y['price'],s[1],s[2],min(x['o'],y['u'])]))
seen=set();allpairs=[]
for score,r in sorted(pairs,reverse=True):
 if not {r[1],r[5]}&seen:seen.update([r[1],r[5]]);allpairs.append(r)
with open(D/'Code-pairs.csv','w',encoding='utf-8-sig')as f:
 w=csv.writer(f);w.writerow(['Брэнд','Илүү код','Нэр','Илүү','Нэгж өртөг','Дутуу код','Барааны нэр','Дутуу','Нэгж өртөг ₮','Шалтгаан','Өртөг','Шалгах тоо']);w.writerows(allpairs)
print(len(allpairs),sum(r[-1]for r in allpairs));print([(r[1],r[5],r[-1])for r in allpairs][:12])
miss=list(csv.reader(open('outputs/MM-0013-unmatched.csv',encoding='utf-8-sig')))[1:]
old=json.load(open('.merge/stock.json'))
def dist(a,b):
 v=list(range(len(b)+1))
 for i,x in enumerate(a):
  u=[i+1]
  for j,y in enumerate(b):u.append(min(v[j+1]+1,u[j]+1,v[j]+(x!=y)))
  v=u
 return v[-1]
with open(D/'Scan-review.csv','w',encoding='utf-8-sig')as f:
 w=csv.writer(f);w.writerow(['Уншсан код','Тоо','Нүд','Байршил','1 тэмдэгтийн зөрүүтэй код','Дутагдалтай код','Анхаарах зүйл'])
 for k,count in collections.Counter(r[-1]for r in miss).most_common():
  rows=[r for r in miss if r[-1]==k]
  close=[r for r in a if len(k)>4 and abs(len(k)-len(r['k']))<=1 and dist(k.lower(),r['k'].lower())==1]
  w.writerow([k,count,', '.join(r[0]for r in rows),', '.join(dict.fromkeys(r[1]for r in rows)),', '.join(r['k']for r in close),', '.join(r['k']for r in close if r['u']),'Mogol / идэвхгүй. Эх баримт шалгах' if k.startswith('400')else 'Шошго, зураг шалгах'if len(close)!=1 else 'Кодыг шошготой тулгах'])
  print(k,len(close))
with open(D/'Outside-count.csv','w',encoding='utf-8-sig')as f:
 w=csv.writer(f);w.writerow(['Брэнд','Код','Барааны нэр','Нэгж']);w.writerows(json.load(open('.merge/mmstock.json'))['absent'])
