from pathlib import Path
import json,collections as c,openpyxl as xl,csv,sys
tmp=Path('.merge')
def read(f):
 s=xl.load_workbook(f,read_only=True,data_only=True).active;s.reset_dimensions();return list(s.values)[2:]
template=next(Path('.').glob('Тооллогын баримт (4).xlsx'))
t=read(template);codes={r[1].lower():r[1] for r in t}
assert len(codes)==len(t)==3569
w=xl.load_workbook(tmp/'scans.xlsx',data_only=True)
s=w['Corrected scans'];u=w['Urikhan'];counts=c.Counter();excluded=[];ariu=c.Counter()
fmt=lambda v:str(int(v)) if isinstance(v,(float,int)) and v==int(v) else str(v).strip()
for row in s.iter_rows(min_row=7,min_col=2):
 for cell in row:
  if cell.value==None:continue
  val=fmt(cell.value);k=codes.get(val.lower())
  if val.lower().replace('+','').startswith('ariu') or val=='24020':
   ariu[k or val]+=1;continue
  if k:counts[k]+=1
  else:excluded.append([cell.coordinate,s.cell(2,cell.column).value,val])
assert sum(counts.values())+len(excluded)+sum(ariu.values())==3108
assert {k:v for k,v in ariu.items() if k in codes.values()}=={r[1]:r[4] for r in t if r[4]}
print('scans',sum(counts.values()),'excluded',len(excluded),'ariu',sum(ariu.values()))
uri=c.Counter(fmt(r[6]) for r in u.values if r[6]!=None)
assert uri==c.Counter({fmt(r[0]):int(r[3] or 0) for r in list(u.values)[:89]})
assert all(k in codes and k not in counts for k in uri)
counts.update(uri)
assert all(not k.lower().startswith('ariu') for k in counts)
with open('outputs/MM-0013-unmatched.csv','w',encoding='utf-8-sig') as f:
 wr=csv.writer(f);wr.writerow(['Corrected scans','Байршил','Уншсан код']);wr.writerows(excluded)
col=[[counts[r[1]] if r[4]!='' else None]for r in t]
assert sum(q[0]or 0 for q in col)==sum(counts.values())
json.dump(col,open(tmp/'col.json','w'))
orig=json.load(open(tmp/'MM.json'));assert [r[2] for r in orig]==[r[1]for r in t]
book={r[2]:r[8] or 0 for r in orig}
print('total',sum(counts.values()),'codes',len(counts),'uri',sum(uri.values()),'over',sum(max(0,counts[k]-v) for k,v in book.items()),'short',sum(max(0,v-counts[k]) for k,v in book.items()),'retail',sum((r[5]or 0)*counts[r[1]]for r in t))
if len(sys.argv)>1:
 check=read(sys.argv[1]);assert len(check)==len(t)
 for r,v,q in zip(t,check,col):
  assert v[1:4]==r[1:4] and (v[5]or 0)==(r[5]or 0) and (v[4] if v[4]!='' else None)==q[0],(r,v,q)
 print('verified')
