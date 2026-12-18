import json,collections as c,csv,openpyxl,zipfile,io,itertools,hashlib
from pathlib import Path
from decimal import Decimal as D
def raw(f):
 w=openpyxl.load_workbook(f,data_only=True,read_only=True);s=w.active;s.reset_dimensions()
 v=list(s.values);w.close()
 for i,r in enumerate(v[2:-1],3):
  assert len(r)==26 and r[3]
  yield (str(r[3].date()),r[2],r[5],r[8],r[12],r[15],r[25],r[4],r[13],r[9],r[14],r[17],f.name,i)
base=Path('outputs/MC/Artlab')
sources=[sorted(base.glob('[01]*xlsx')),sorted(Path('.').glob('Мон*EФТ-20261214.18*.xlsx'))]
sets=[list(itertools.chain.from_iterable(raw(f)for f in files))for files in sources]
print(list(map(len,sets)),flush=True)
def distinct(r):return(r[0],r[2],r[3],r[4],r[5],r[6],None if r[7].startswith('pos.')else r[1])
group=[c.defaultdict(list)for i in range(2)]
for j,s in enumerate(sets):
 for r in s:group[j][distinct(r)].append(r)
merged=[];duplicates=[]
for k in set(group[0])|set(group[1]):
 a,b=[v[k]for v in group]
 merged+=a+b[len(a):]
 if a and b:
  assert k[0].startswith('2026-09')
  for x,y in zip(a,b):duplicates.append([x[0],x[2],x[1],y[1],x[9],x[4],x[5],x[6],len(a),len(b)])
assert len(duplicates)==191
assert c.Counter(tuple(r[:8])for r in merged)==c.Counter(tuple(r)for r in json.load(open('.merge/details.json')))
stock=json.load(open('.merge/stock.json'));ref={r[1]:r[0]for r in stock['rows']+stock['absent']}
events=c.defaultdict(list);totals=c.defaultdict(lambda:[D(0)]*14)
types=['Худалдан авалт','Борлуулалт','Худалдан авалтын буцаалт','Борлуулалтын буцаалт','_','_','_','_','Орлого','Хөдөлгөөн /орлого/','Буулгах','Хөрвүүлэлт /орлого/','Хөрвүүлэлт /зарлага/','Зарлага']
for r in sorted(merged):
 g=ref[r[4]];j=types.index(r[2]);bucket=totals[g,r[4],r[0][:7]]
 bucket[j]+=D(str(r[5]))
 if j<4:bucket[j+4]+=D(str(r[6]))
 events[g].append([r[0],r[1],r[2],r[3],r[9],r[4],r[8],r[10],r[5],r[6]])
def csvbytes(rows):
 t=io.StringIO();w=csv.writer(t)
 for r in rows:w.writerow([("'"+u if isinstance(u,str)and u.startswith(('-','+','=','@'))else int(u)if isinstance(u,float)and u.is_integer()else u)for u in r])
 return t.getvalue().encode('utf-8-sig')
folder=Path('outputs/Review')
(folder/'September-matches.csv').write_bytes(csvbytes([['Огноо','Төрөл','Үлдээсэн','Давхардсан','Данс','Код','Тоо','Дүн ₮','Эхний тоо','Дараагийн тоо'],*sorted(duplicates)]))
(folder/'Large-quantities.csv').write_bytes(csvbytes([['Брэнд','Огноо','Баримт','Данс','Код','Нэр','Тоо','Дүн ₮'],*[[ref[r[4]],r[0],r[1],r[9],r[4],r[8],r[5],r[6]]for r in sorted(merged)if r[2]==types[1]and r[5]>=1000]]))
head=['Огноо','Баримт','Төрөл','Дансны код','Данс','Барааны код','Нэр','Нэгж','Тоо','Дүн ₮']
with zipfile.ZipFile('outputs/Transaction-lines.zip','w',8)as z:
 for g,rows in sorted(events.items()):
  z.writestr(g+'.csv',csvbytes([head,*rows]))
with zipfile.ZipFile('outputs/Transaction-lines.zip')as z:
 assert len(z.namelist())==65 and not z.testzip()
 assert sum(len(list(csv.reader(io.StringIO(z.read(n).decode('utf-8-sig')))))-1 for n in z.namelist())==21511
for g in events:
 f=Path('outputs/Integrated/Brands')/(g+'.xlsx');w=openpyxl.load_workbook(f,read_only=True,data_only=True)
 for r in list(w['Бараа'].values)[5:]:
  actual=totals.pop((g,r[1],r[3]))
  assert all(abs(x-D(str(y)))<D('.005')for x,y in zip(actual,r[5:],strict=True)),(g,r,actual)
 w.close()
assert not totals
print('verified',len(merged),len(events),len(duplicates),len(set(r[1]for r in merged)))
