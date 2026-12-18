from pathlib import Path
import json,openpyxl as xl,sys,subprocess as sp,concurrent.futures as cf,zipfile,shutil
root=Path('outputs/Combined');tmp=Path('.merge')
d=json.loads((tmp/'d.json').read_text())
html=(tmp/'template.html').read_text().replace('DATAHERE',json.dumps(d,ensure_ascii=False).replace('</','<\\/'))
(root/'Monthly.html').write_text(html)
(tmp/'view.js').write_text(html.split('<script>')[1].split('</script>')[0])
def eq(a,b):
 assert len(a)==len(b),(len(a),len(b))
 for x,y in zip(a,b):
  assert x==y or (isinstance(y,(float,int)) and isinstance(x,(float,int)) and abs(x-y)<.005),(x,y,a,b)
def check(g):
 f=root/'Brands'/(g+'.xlsx') if g else root/'Index.xlsx'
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
 rows=d['data'][g]
 for x,y in zip(list(w['Бараа'].values)[5:],rows,strict=True):eq(x[1:],y)
 for r in list(w['Сараар'].values)[5:30]:
  eq(r[2:],[sum(x[j]for x in rows if r[1]=='Нийт' or x[2]==r[1])for j in range(4,18)])
 w.close()
with cf.ThreadPoolExecutor(5) as pool:list(pool.map(check,[None]+list(d['data'])))
print('verified',len(d['data']),sum(r[2] for r in d['index']))
for p in root.rglob('*.ndjson'):shutil.move(p,tmp/p.name)
with zipfile.ZipFile('outputs/Combined.zip','w',8) as z:
 for f in sorted(root.rglob('*')):
  if f.suffix in ('.xlsx','.html'):z.write(f,f.relative_to(root))
with zipfile.ZipFile('outputs/Combined.zip') as z:assert len(z.namelist())==67 and z.testzip() is None
