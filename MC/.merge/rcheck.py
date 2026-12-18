exec(open('.merge/check.py').read().split('def check(g):')[0].replace('outputs/Combined','outputs/Integrated').split('html=')[0])
f=Path('outputs/Review/Review.xlsx')
args=['--middle'];opts=[]
w=xl.load_workbook(f,read_only=True,data_only=True)
for s in w:
 args+=['--print-support',s.title];opts+=['--title',s.title+'!B2:'+xl.utils.get_column_letter(len(list(next(s.iter_rows(min_row=5,max_row=5,values_only=True)))))+'2','--gutter',s.title+'!A']
w.close()
for tool,flags in [('set_default_font',args),('check_style',args+opts),('check_formulas',['--business-rule','Давтан тоолох!K6:L719','Reconstruct counted stock only when all three numeric inputs are provided.'])]:
 res=sp.run([sys.executable,sys.argv[1]+'/'+tool+'.py',str(f)]+flags,capture_output=True,text=True)
 if res.returncode:print(tool,(res.stdout+res.stderr)[-600:])
w=xl.load_workbook(f,read_only=True,data_only=True)
for row in list(w['Давтан тоолох'].values)[5:]:
 assert row[10]in (None,'') and row[11]in(None,'')
for row in list(w['Mood'].values)[5:]:
 assert row[11]==row[7]-row[4] and row[12]-row[13]==row[8]-row[11]
print(list(w['Брэнд'].values)[-1])
