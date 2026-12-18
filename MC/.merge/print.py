import json,collections,os,math,csv
from reportlab.pdfgen.canvas import Canvas
from reportlab.pdfbase import pdfmetrics as pm
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.lib.pagesizes import A4
from reportlab.lib.utils import simpleSplit
from pathlib import Path
for name,extra in [('R',''),('B',' Bold')]:pm.registerFont(TTFont(name,'/System/Library/Fonts/Supplemental/Arial'+extra+'.ttf'))
W,H=A4;out=Path('outputs/Review')
navy='#18394B';teal='#10655F';grey='#526B78';red='#A54019';pale='#EAF3F3'
def line(x,y,X,Y):
 c.setStrokeColor('#B7C9CE');c.setLineWidth(.45);c.line(x,H-y,X,H-Y)
def box(x,y,w,h,col):
 c.setFillColor(col);c.rect(x,H-y-h,w,h,stroke=0,fill=1)
def t(x,y,s,size=9,font='R',col=navy,right=False,maxw=None):
 s=str(s).replace('\n',' ')
 if maxw:size=min(size,maxw/max(.01,pm.stringWidth(s,font,1)))
 assert size>=6.5,(s,size)
 c.setFont(font,size);c.setFillColor(col);(c.drawRightString if right else c.drawString)(x,H-y,s)
def start(title,subtitle):
 t(30,34,'MM     /     140114     /     0013',10,'B',teal);t(564,34,'2026.11.29',10,'B',grey,True)
 t(30,67,title,21,'B');t(30,87,subtitle,9,'R',grey,maxw=531);line(30,100,564,100)
def end():
 line(30,797,564,797);t(30,815,'MM   /   Шинэ агуулах     •     Ариуг оруулаагүй',8,'R',grey);t(564,815,str(c.getPageNumber()).zfill(2),9,'B',teal,True);c.showPage()
items=json.load(open('.merge/items.json'))
groups=collections.defaultdict(list)
for r in items:
 if r['net'] or r['a']==None:groups[r['g']].append(r)
rank=sorted(groups,key=lambda g:-sum(r['loss']for r in groups[g]))
pages=[]
for g in rank:
 rows=sorted(groups[g],key=lambda r:r['k'])
 n=math.ceil(len(rows)/23)
 for i in range(n):pages.append((g,rows[round(i*len(rows)/n):round((i+1)*len(rows)/n)]))
c=Canvas(str(out/'Recount.pdf'),pagesize=A4);c.setTitle('MM | Давтан тооллого')
start('Давтан тоолох хуудас','Зөрүүтэй 713 код, тоо оруулаагүй 1 код. Тоолж дуусаад гарын үсэг зурна уу.')
for j,s in enumerate(['1   Тоолох агуулах, огноо, цагийг бичнэ. Тухайн код олдоогүй бол 0 гэж тэмдэглэнэ.','2   Тоолоогүй нүдийг хоосон үлдээнэ. Өөр код эсвэл байршил илэрвэл тайлбарт бичнэ.','3   Өнөөдрийн тоог 11.29-ний үлдэгдэлтэй тулгахдаа завсрын хөдөлгөөнийг буцааж тооцно.']):
 t(30,124+j*18,s,10)
for i,g in enumerate(rank):
 x=30+270*(i//20);y=205+27*(i%20);pp=[j+2 for j,p in enumerate(pages)if p[0]==g]
 if i%20==0:box(x,173,257,20,navy);t(x+6,187,'Брэнд',9,'B','white');t(x+249,187,'Хуудас',9,'B','white',True)
 c.bookmarkPage('home') if not i else None
 c.linkAbsolute('',g,(x,H-y-12,x+256,H-y+10),thickness=0)
 t(x+5,y+4,g,10,'B');t(x+249,y+4,str(pp[0])if len(pp)==1 else f'{pp[0]} - {pp[-1]}',10,'R',teal,True);line(x,y+12,x+256,y+12)
assert len(rank)<=40
end()
for i,(g,rows)in enumerate(pages):
 if i==0 or pages[i-1][0]!=g:c.bookmarkPage(g);c.addOutlineEntry(g,g)
 start(g,'Огноо ______________    Цаг ____________    Байршил ___________________________________')
 x=[30,145,377,437,564];box(30,111,534,23,navy)
 for col,head in enumerate(['Код','Барааны нэр','Тоо','Тайлбар']):t(x[col]+5,126,head,9,'B','white')
 for j,r in enumerate(rows):
  y=134+j*26
  if j%2==0:box(30,y,347,26,'#F0F5F5')
  t(34,y+16,r['k'],8.4,'B',maxw=107)
  name=' '.join(r['name'].split());size=8.7
  while len(simpleSplit(name,'R',size,221))>2:size-=.25
  lines=simpleSplit(name,'R',size,221)
  for k,l in enumerate(lines):t(150,y+(11 if len(lines)>1 else 16)+k*10,l,size,maxw=222)
  line(30,y+26,564,y+26)
 for a in x:line(a,134,a,134+26*len(rows))
 t(30,769,'Тоолсон ____________________________        Хянасан ______________________________',10)
 end()
c.save()
print(len(pages),len(rank),sum(len(r)for g,r in pages))
