from zipfile import ZipFile
from pathlib import Path
import re,openpyxl as xl
path=Path('outputs/MM-0013-import.xlsx')
s=xl.load_workbook(path,read_only=True,data_only=True).active
vals={i:r[4] for i,r in enumerate(s.iter_rows(min_row=3,values_only=True),3)}
assert len(vals)==3569
def patch(m):
 v=vals[int(m[2])]
 assert type(v) in [int,float] and v>=0 and v==int(v)
 return m[1]+str(int(v)).encode()+b'.0</v>'
with ZipFile(next(Path('.').glob('Тооллогын баримт (4).xlsx'))) as src,ZipFile('.merge/import.xlsx','w') as z:
 for info in src.infolist():
  data=src.read(info)
  if info.filename=='xl/worksheets/sheet1.xml':
   data,n=re.subn(rb'(<c r="E([0-9]+)" t="n"[^>]*><v>)[^<]*</v>',patch,data)
   assert n==3568,n
  z.writestr(info,data)
Path('.merge/import.xlsx').replace(path)
