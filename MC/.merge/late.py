from transfer import *
import openpyxl as xl
s=xl.load_workbook('outputs/MC/Artlab/Register.xlsx',read_only=True,data_only=True).active;s.reset_dimensions();a=list(s.values)[2:-1]
q=[r for r in a if r[10]=='140114'and str(r[27].date())>'2026-11-29']
z=c.Counter();records=[]
for r in q:
 day=str(r[5].date());num=r[4]
 entries=[t for t in d if t[1]==num and t[0]==day and t[3]=='140114']
 assert sum(v[5]for v in entries)==r[16],(num,r[16])
 signed=0
 for v in entries:
  assert v[4]in by
  change=v[5]*(1 if v[2]in types[:4]else -1);signed+=change;z[v[4]]+=change
 records.append([day,str(r[27].date()),num,r[7],signed,', '.join(sorted(set(by[v[4]][0]for v in entries))),r[6]])
save('Late-documents',['Гүйлгээний огноо','Оруулсан огноо','Баримт','Төрөл','Тоо ±','Брэнд','Утга'],sorted(records))
print('Net',sum(z.values()),sum(r[4]for r in records if r[4]>0),sum(r[4]for r in records if r[4]<0))
diffs=[]
for k,n in z.items():
 v=by[k]
 if not n:continue
 diffs.append([*v[:3],n,v[3]-n,v[3],v[4],v[7]+n,v[7]])
save('Late-codes',['Брэнд','Код','Нэр','Хожим бүртгэсэн ±','22 баримтгүй хувилбар','Одоогийн данс','11.29 тоолсон','Хувилбарын зөрүү','Бүртгэлийн зөрүү'],sorted(diffs))
print(len(diffs),sum(r[4]<0 for r in diffs),sum(max(0,-r[7])for r in diffs)-sum(max(0,-r[8])for r in diffs))
print('modified',len([r for r in a if r[10]=='140114'and str(r[29].date())>'2026-11-29'and r not in q]))
