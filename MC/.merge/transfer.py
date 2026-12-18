from trace import *
import csv,os,itertools
from pathlib import Path
out=Path('outputs/Review')
def save(name,h,rows):
 with open(out/(name+'.csv'),'w',encoding='utf-8-sig')as f:
  w=csv.writer(f);w.writerow(h)
  for row in rows:w.writerow([int(v)if isinstance(v,float)and v.is_integer()else "'"+v if isinstance(v,str) and v.startswith(('=','-','+','@'))else v for v in row])
names={'140102':'Mongolian made','140104':'Соёолж молл','140114':'MM шинэ агуулах','140112':'АРИУ-Тасаг','140110':'Хөх хот','140109':'GOTO market','140111':'Харбин','140106':'Шанхай','140105':'Лондон','140115':'Эрхүү','140118':'Шенян','140107':'Ariu Cashmere','140108':'Бээжин','140117':'Солонгос-Мандах','140116':'Парис'}
master=load('stock')
refs={r[1]:[r[0],r[2]]for r in master['rows']+master['absent']}
ab={r[1]for r in master['absent']}
assert not {r[4] for r in d}-refs.keys()
legs=c.defaultdict(lambda:[[],[]])
for day,num,typ,acc,k,n,v,note in d:
 if typ in (types[0],types[6]):legs[day,num,k,n][int(typ==types[0])].append([acc,note,v])
rows=[];route=c.Counter()
for (day,num,k,n),(a,b)in sorted(legs.items()):
 assert len(a)==len(b)and len(set(v[0]for v in a))==len(set(v[0]for v in b))==1
 for (x,note,cost),(y,note2,cost2)in zip(sorted(a),sorted(b)):
  rows.append([day,num,*refs[k],k,n,names[x],names[y],note])
  route[names[x],names[y]]+=n
assert len(rows)==2660 and sum(r[5]for r in rows)==10778
print('same',sum(1 for r in rows if r[6]==r[7]),'routes',len(route))
save('Transfers',['Огноо','Баримт','Брэнд','Барааны нэр','Код','Тоо','Гарсан газар','Очсон газар','Утга'],rows)
save('Transfer-totals',['Гарсан газар','Очсон газар','Тоо'],[[*k,v]for k,v in route.most_common()])
print([(k,v)for k,v in route.most_common()if 'MM шинэ агуулах' in k])
z=c.Counter()
for day,num,typ,acc,k,n,v,note in d:
 if k in ab:z[refs[k][0],k,refs[k][1],names[acc],typ]+=n
save('Nonstock-totals',['Брэнд','Код','Нэр','Байршил','Төрөл','Бүртгэсэн тоо'],[[*k,v]for k,v in sorted(z.items())])
print([r for r in d if r[4]in ab and r[3]!='140104'][:2])
track=c.defaultdict(list)
for day,num,typ,acc,k,n,v,note in d:
 if acc!='140114' or k not in by:continue
 track[day,num,typ,refs[k][0],note].append([k,n,v])
docs=[]
for (day,num,typ,g,note),values in sorted(track.items()):
 docs.append([day,num,typ,g,len(set(r[0] for r in values)),sum(r[1]for r in values)*(1 if typ in types[:4]else -1),round(sum(r[2] for r in values),2),note])
save('MM-documents',['Огноо','Баримт','Төрөл','Брэнд','Кодын тоо','Өөрчлөлт','Баримтын дүн ₮','Утга'],docs)
assert sum(r[5]for r in docs)==5283
def basket(key):return c.Counter((k,n,round(v,2))for k,n,v in track[key])
baskets=c.defaultdict(list)
for key in track:
 if key[2]==types[1]:baskets[key[3],tuple(sorted(basket(key).items()))].append(key)
duplicates=[[g,k[0],k[1],len(track[k]),sum(x[1]for x in track[k]),sum(x[2]for x in track[k]),k[-1]]for (g,b),keys in baskets.items()if len(keys)>1 for k in keys]
print('matched purchases',len(duplicates),[r[:4]for r in duplicates][:8])
save('Matching-purchases',['Брэнд','Огноо','Баримт','Мөр','Тоо','Дүн ₮','Утга'],duplicates)
