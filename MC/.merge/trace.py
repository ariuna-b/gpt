import json,collections as c
def load(k):return json.load(open('.merge/'+k+'.json'))
d=load('details');mm=load('MMnew');stock=load('mmstock')['rows'];by={x[1]:x for x in stock}
types=['Хөдөлгөөн /орлого/','Худалдан авалт','Хөрвүүлэлт /орлого/','Борлуулалтын буцаалт','Борлуулалт','Худалдан авалтын буцаалт','Буулгах','Хөрвүүлэлт /зарлага/','Зарлага']
tx=c.defaultdict(list)
for r in sorted(d):
 if r[3]=='140114':tx[r[4]].append(r)
def moves(k):return [sum(r[5]for r in tx[k]if r[2]==t)for t in types]
def net(k):
 m=moves(k);return sum(m[:4])-sum(m[4:])
if __name__=='__main__':
 print('unmapped',set(tx)-set(by))
 x=[(k,r[3],net(k))for k,r in by.items() if net(k)!=r[3]];print(len(x),x[:12],sum(net(k)for k in by))
 print([(r[4],r[5],by.get(r[4],['']*7)[6])for r in d if 'япон' in r[7].lower() and r[3]=='140114'][:18])
