from pathlib import Path
import re,json
p=Path('.merge')
s=(p/'stock.py').read_text().replace("'Ar','MM'","'Ar','MMnew'").replace('assert not mm or dup','assert not (mm and g=="Ariu");dup=False')
for mm in (False,True):
 name='mmstock' if mm else 'stock'
 z=s.replace('stock.json',name+'.json')
 if mm:z=z.replace(' t=summary',' if g=="Ariu":continue\n t=summary').replace(' vals=[]',' x=x.copy();x[5:10]=[0,0,0,0,""];vals=[]').replace("(x,'140112')","(x,'omit')").replace("'Ариу хоосон' if ar==None","'' if ar==None")
 exec(z,{})
 note='MM 0013 · Corrected scans 2,637 + Urikhan 622. Код нь таараагүй 17 уншилтыг оруулаагүй.'
 html=re.sub('<aside>.*?</aside>','<aside>'+note+'</aside>',(p/'stock.html').read_text()).replace('DATAHERE',(p/(name+'.json')).read_text().replace('</','<\\/'))
 if mm:html=html.replace('<h1>','<h1>MM 0013 · ').replace(",'Ариу үлдэгдэл','MM үлдэгдэл'",'').replace('r.slice(0,11)','r.slice(0,9)').replace(':summary\n',':summary.map(r=>[...r.slice(0,6),...r.slice(8)])\n')
 Path('outputs/'+('MM-' if mm else '')+'Stock-2026-11-29.html').write_text(html)
js=(p/'stock.mjs').read_text()
js=re.sub('MM-ийн 5,283.*?уу[.]',note,js).replace('Ариугийн давхардсан тоог нэг удаа тооцов.','MM 0013 болон Ариу 0014 баримтыг тус тусад нь харуулав.').replace('Давхардал','Тооллого').replace('Ариугийн 127 кодын 453 ширхэгийг нэг удаа тооцов.','MM 3,259 болон Ариу 453 ширхэг.')
js=js.replace("""IF(J'+i+'="Ариу давхардсан",M'+i+',SUM(M'+i+':N'+i+'))""","""SUM(M'+i+':N'+i+')""")
(p/'revised.mjs').write_text(js)
