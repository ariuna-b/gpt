exec(open('.merge/data.py').read().split('lookup={}')[0])
print(c.Counter((r[8],r[9]) for r in keep).most_common(20))
json.dump([[str(r[3].date()),r[2],r[5],r[8],r[12],r[15],r[25],r[4]] for r in keep],open('.merge/details.json','w'),ensure_ascii=False)
