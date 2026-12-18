from pathlib import Path
import openpyxl as x,json,collections as c
base=Path('outputs/Combined')
def read(f):
 s=x.load_workbook(f,read_only=True,data_only=True).active
 s.reset_dimensions()
 return list(s.values)[2:-1]
a=sum([read(p) for p in Path('outputs/MC/Artlab').glob('[01]*.xlsx')],[])
b=sum([read(p) for p in sorted(Path('.').glob('Мон*EФТ-20261214.18*.xlsx'))],[])
print(len(a),len(b))
assert (len(a),len(b))==(4931,16771)
def key(r):return (r[3],r[5],r[8],r[12],r[15],r[25],'POS' if r[4].startswith('pos.') else r[2])
seen=c.Counter(map(key,a));keep=a.copy();removed=[];extra=[]
for r in b:
 if seen[key(r)]:
  removed.append(r);seen[key(r)]-=1
 else:
  keep.append(r)
  if r[3].strftime('%Y-%m')=='2026-09':extra.append(r)
print(len(keep),len(extra),c.Counter(r[5] for r in removed))
assert len(removed)==191 and len(extra)==51
lookup={};groups={};lines=c.Counter()
for f in (base/'Brands').glob('*.xlsx'):
 g=f.stem;groups[g]={}
 for r in list(x.load_workbook(f,read_only=True,data_only=True)['Бараа'].values)[5:]:
  assert lookup.setdefault(r[1],g)==g
types=['Худалдан авалт','Борлуулалт','Худалдан авалтын буцаалт','Борлуулалтын буцаалт','','','','','Орлого','Хөдөлгөөн /орлого/','Буулгах','Хөрвүүлэлт /орлого/','Хөрвүүлэлт /зарлага/','Зарлага']
flags=[]
for r in keep:
 g=lookup[r[12]];lines[g]+=1
 k=types.index(r[5]);m=r[3].strftime('%Y-%m')
 row=groups[g].setdefault((m,r[12]),[r[12],r[13],m,r[14]]+[0]*14)
 row[4+k]+=r[15]
 if k<4:row[8+k]+=r[25]
 if r[15]>=1000:flags.append([g,str(r[3].date()),r[2],r[12],r[13],r[15],r[25]])
idx=x.load_workbook(base/'Index.xlsx',read_only=True,data_only=True)
data={g:[v[k] for k in sorted(v)] for g,v in sorted(groups.items())}
summary=[[g,len(set(r[0] for r in rows)),lines[g]]+[round(sum(r[j] for r in rows),2) for j in range(4,18)]for g,rows in data.items()]
changed=sorted(set(lookup[r[12]]for r in extra))
print(changed,len(lookup),len(data),sum(map(len,data.values())),lines['Шалгах'])
json.dump(dict(data=data,index=summary,flags=flags,head=list(idx['Брэнд'].values)[4][1:],changed=changed),open('.merge/d.json','w'),ensure_ascii=False)
