from pathlib import Path
import json,openpyxl as xl,sys,subprocess as sp,concurrent.futures as cf,zipfile,shutil
root=Path('outputs/Integrated');tmp=Path('.merge')
d=json.loads((tmp/'d.json').read_text())
html=(tmp/'template.html').read_text().replace('DATAHERE',json.dumps(d,ensure_ascii=False).replace('</','<\\/'))
(root/'Monthly.html').write_text(html)
(tmp/'view.js').write_text(html.split('<script>')[1].split('</script>')[0])
def eq(a,b):
 assert len(a)==len(b),(len(a),len(b))
 for x,y in zip(a,b):
  assert x==y or (isinstance(y,(float,int)) and isinstance(x,(float,int)) and abs(x-y)<.005),(x,y,a,b)
st=json.load(open('.merge/stock.json'))
def check(g):
 f=root/'Brands'/(g+'.xlsx') if g else root/'Index.xlsx'
 import time
 for i in range(1200):
  if Path(str(f)+'.inspect.ndjson').exists():break
  time.sleep(.5)
 w=xl.load_workbook(f,read_only=True,data_only=True)
 args=['--middle'];opts=[]
 for s in w:
  args+=['--print-support',s.title];opts+=['--title',s.title+'!B2:'+xl.utils.get_column_letter(len(list(next(s.iter_rows(min_row=5,max_row=5,values_only=True)))))+'2','--gutter',s.title+'!A']
 w.close()
 for tool,flags in [('set_default_font',args),('check_style',args+opts),('check_formulas',[])]:
  res=sp.run([sys.executable,sys.argv[1]+'/'+tool+'.py',str(f)]+flags,capture_output=True,text=True)
  if res.returncode:print(tool,g,(res.stdout+res.stderr)[-300:],flush=True)
 w=xl.load_workbook(f,data_only=True,read_only=True)
 if not g:
  for x,y in zip(list(w['Брэнд'].values)[5:],d['index'],strict=True):eq(x[1:],y)
  return
 v=list(w['Тооллого'].values)
 eq(v[3][3:8],next(t[1:6] for t in st['summary'] if t[0]==g))
 src=[r for r in st['rows'] if r[0]==g]
 assert len(v)==5+len(src)+sum(r[0]==g for r in st['absent'])
 for a,b in zip(v[5:],src):eq([None if x=='' else x for x in a[1:8]],b[1:8])
 print(g,'OK',flush=True)
 if g=='Utas':return
 rows=d['data'][g]
 for x,y in zip(list(w['Бараа'].values)[5:],rows,strict=True):eq(x[1:],y)
 for r in list(w['Сараар'].values)[5:30]:
  eq(r[2:],[sum(x[j]for x in rows if r[1]=='Нийт' or x[2]==r[1])for j in range(4,18)])
 w.close()
with cf.ThreadPoolExecutor(5) as pool:list(pool.map(check,list(d['data'])+['Utas',None]))
print('verified',len(d['data']),sum(r[2] for r in d['index']))
for p in root.rglob('*.ndjson'):shutil.move(p,tmp/p.name)
with zipfile.ZipFile('outputs/Integrated.zip','w',8) as z:
 for f in sorted(root.rglob('*')):
  if f.suffix in ('.xlsx','.html'):z.write(f,f.relative_to(root))
with zipfile.ZipFile('outputs/Integrated.zip') as z:assert len(z.namelist())==68 and z.testzip() is None
