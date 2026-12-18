const fs=require('fs'),vm=require('vm'),assert=require('assert')
const controls={},document={getElementById:id=>controls[id]??={value:'',selectedIndex:0,children:[],add(){},showModal(){}}}
vm.runInNewContext(fs.readFileSync('.merge/desk.js','utf8')+`
assert.equal(shown.length,54)
assert.equal(shown.reduce((s,v)=>s+v[5],0),2282)
for(let [t,total]of Object.entries({'Шенян':319,'Япон':207,Mood:86,Zaya:165})){reset(t);assert.equal(shown.reduce((s,v)=>s+v.at(-1),0),total)}
reset();$('query').value='NF-0107';$('query').oninput();assert.equal(shown.length,1);openItem('NF-0107');assert($('detail').innerHTML.includes('26-0099'))
reset();$('mode').selectedIndex=5;$('mode').oninput();assert.equal(shown[0][1],'Utas-0001')
reset();$('brand').value='Mood';$('brand').oninput();assert.equal(shown.reduce((s,v)=>s+v[6],0),199)
for(let r of data)openItem(r.k)
`,{document,Option:function(){},assert})
