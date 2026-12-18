exec(open('.merge/print.py').read().split('groups=')[0])
from reportlab.lib.pagesizes import landscape
import zipfile,io
from pypdf import PdfReader
groups=collections.defaultdict(list)
for r in items:
 if r['hist']or r['a']or r['a']==None:groups[r['g']].append(r)
W,H=landscape(A4)
def num(v):return '...'if v==None else f'{v:,.0f}'
def vals(r):
 m=r['m']
 return [m[1],m[0],m[4],m[5],m[3],m[6],m[2]-m[7]-m[8],r['e'],r['a'],r['o'],r['u']]
titles=['Авсан','Шилж. +','Зарсан','Нийл. б.','Бор. б.','Шилж. -','Бусад ±','Данс','Тоолсон','Илүү','Дутуу']
x=[358,404,449,495,539,585,631,677,723,765,807]
pages=0
with zipfile.ZipFile('outputs/MM-by-brand.zip','w',8)as z:
 for g,rows in sorted(groups.items()):
  rows.sort(key=lambda r:(-r['loss'],-r['gain'],r['k']))
  mem=io.BytesIO();c=Canvas(mem,pagesize=(W,H));c.setTitle(g+' / MM 2026.11.29')
  n=math.ceil(len(rows)/18)
  for j in range(n):
   t(28,26,'MM     /     140114     /     0013',9,'B',teal);t(812,26,'2026.06.22 - 2026.11.29',10,'B',grey,True)
   t(28,53,g,20,'B');t(812,52,'Агуулахын хөдөлгөөн ба тооллого     /     ширхэг',10,'R',grey,True)
   box(28,67,786,22,navy)
   t(34,82,'Код',9,'B','white');t(133,82,'Нэр',9,'B','white')
   for col,h in zip(x,titles):t(col,82,h,8.5,'B','white',True)
   box(28,89,786,22,pale);t(34,103,'Брэндийн нийт дүн',9,'B',teal)
   for col,s in zip(x,zip(*(vals(r)for r in rows))):t(col,103,num(sum(y or 0 for y in s) if any(y!=None for y in s)else None),9,'B',teal,True)
   for i,r in enumerate(rows[j*18:j*18+18]):
    y=111+i*22
    if i%2:box(28,y,786,22,'#F5F7F7')
    t(34,y+14,r['k'],8.1,'B',maxw=95)
    name=' '.join(r['name'].split());sz=8.1
    while len(simpleSplit(name,'R',sz,186))>2 and sz>6.6:sz-=.2
    ls=simpleSplit(name,'R',sz,186)
    if len(ls)>2:print('long',r['k'],name);raise SystemExit(1)
    for b,l in enumerate(ls):t(133,y+(14 if len(ls)==1 else 9)+b*9,l,sz,maxw=186)
    v=vals(r);assert v[0]+v[1]-v[2]-v[3]+v[4]-v[5]+v[6]==v[7]
    for idx,(col,u) in enumerate(zip(x,v)):
     if idx<7 and not u:continue
     t(col,y+14,num(u),8.5,'B'if idx>=9 and u else 'R',red if idx==10 and u else teal if idx==9 and u else navy,True)
    line(28,y+22,814,y+22)
   t(28,527,'Шилж. + / -  агуулах хоорондын орлого, зарлага      •      Нийл. б.  нийлүүлэгчид буцаасан      •      Бор. б.  борлуулалтын буцаалт',8.5,'R',grey)
   t(28,542,'Бусад ±  хөрвүүлэлтийн цэвэр өөрчлөлтөөс бусад зарлагыг хассан дүн. Гүйлгээтэй, тоологдсон эсвэл тоо хоосон кодуудыг харуулав.',8.5,'R',grey)
   line(28,554,814,554);t(28,572,'MM шинэ агуулах     /     Ариуг оруулаагүй     /     17 уншилтыг кодод оноогоогүй     /     ...  тоолоогүй',8.5,'R',grey)
   t(812,572,str(j+1)+' / '+str(n),9,'B',teal,True);c.showPage()
  c.save();pages+=n
  content=mem.getvalue();pdf=PdfReader(io.BytesIO(content));assert len(pdf.pages)==n
  txt=' '.join(p.extract_text()for p in pdf.pages)
  assert all(r['k']in txt for r in rows)
  z.writestr(g+'.pdf',content)
  if g=='Mood':Path('.merge/mood-sample.pdf').write_bytes(content)
print(len(groups),pages,sum(map(len,groups.values())))
