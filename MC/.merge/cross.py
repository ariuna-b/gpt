from transfer import *
import openpyxl as xl
w=xl.load_workbook('outputs/MC/Artlab/Register.xlsx',read_only=True,data_only=True);s=w.active;s.reset_dimensions();reg=list(s.values)[2:-1]
modified=[[str(r[5].date()),r[4],r[7],r[16],str(r[27].date()),str(r[29].date())]for r in reg if r[10]=='140114' and str(r[27].date())<='2026-11-29'<str(r[29].date())]
save('Later-edits',['Огноо','Баримт','Төрөл','Тоо','Үүсгэсэн','Өөрчилсөн'],modified)
assert len(modified)==5
two=[r for r in master['rows'] if r[0]!='Ariu'and r[9]]
save('Other-account',['Брэнд','Код','Нэр','Ариу данс','Ариу тоолсон','MM данс','MM тоолсон','Нийт зөрүү'],[[*r[:3],r[9],r[11],r[10],r[12],r[7]] for r in two])
save('Route-0114',['Огноо','Баримт','Брэнд','Барааны нэр','Код','Тоо','Гарсан газар','Очсон газар','Утга'],[r for r in rows if r[1]=='БМ-ХӨ/26-0114'])
a=load('items');z=[x for x in a if x['o']and not x['price']]
save('Zero-cost',['Брэнд','Код','Нэр','Данс','Тоолсон','Илүү'],[[x['g'],x['k'],x['name'],x['e'],x['a'],x['o']]for x in z])
assert sum(x['o']for x in z)==10
proof=[]
for row in list(csv.reader(open(out/'Code-pairs.csv',encoding='utf-8-sig')))[1:]:
 x,y=row[1],row[5]
 for r in d:
  if r[4]!=x or r[2]!=types[2]:continue
  for v in d:
   if v[1]==r[1]and v[4]==y and v[2]==types[7]and r[5]==v[5]:proof.append([r[0],r[1],names[r[3]],x,y,r[5],row[3],row[7]])
print(proof)
save('Earlier-conversions',['Огноо','Баримт','Данс','Орсон код','Гарсан код','Тоо','Одоо илүү','Одоо дутуу'],proof)
