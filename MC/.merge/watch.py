import time,hashlib,json,zipfile,os
from pathlib import Path
end=time.monotonic()+1390
sources=[*Path('outputs/MC/Artlab').glob('*.xlsx'),*Path('.').glob('Мон*EФТ-20261214.18*.xlsx'),Path('.merge/scans.xlsx'),Path('outputs/MM-0013-saved.xlsx'),Path('outputs/Stock-2026-11-29.xlsx'),Path('outputs/Integrated.zip'),*Path('outputs/Integrated').rglob('*.xlsx')]
def digest(p):return hashlib.sha256(p.read_bytes()).hexdigest()if p.is_file()else None
sign={str(p):digest(p)for p in sources}
Path('.merge/input-hashes.json').write_text(json.dumps(sign,ensure_ascii=False))
mod={p:p.stat().st_mtime_ns for p in sources}
while True:
 for p in sources:
  if not p.exists() or p.stat().st_mtime_ns!=mod[p]:
   if digest(p)!=sign[str(p)]:print('CHANGED',p,flush=True)
   if p.exists():mod[p]=p.stat().st_mtime_ns
 if time.monotonic()>=end:break
 time.sleep(min(45,max(0,end-time.monotonic())))
for p in sources:
 assert digest(p)==sign[str(p)],p
print('Verified',len(sources),'inputs and completed workbooks unchanged')
