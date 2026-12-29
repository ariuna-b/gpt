const assert=require('node:assert/strict');
const {buildSync}=require('esbuild');
const out=buildSync({entryPoints:['src/shopPlan.js'],bundle:true,write:false,format:'cjs'});
const mod={};
new Function('module',out.outputFiles[0].text)(mod);
const {originalPlan:plan,changeBox,targets,overlaps,freeBox,movement}=mod.exports;
assert.equal(targets(plan,'floor').length,4);
assert.equal(targets(plan,'dust').length,13);
assert.deepEqual(Object.keys(mod.exports.modes),['floor','dust']);
assert(!mod.exports.canEditPlan({uid:'another',active:true,role:'manager'}));
assert(mod.exports.canEditPlan({uid:'VgnRZxP4VATwL7tbHH7bhNTzOKC2',active:true}));
for(const group of [plan,...plan.map(s=>s.items)]){
  assert(!overlaps(group));
  const box=freeBox(group);
  if(box)assert(!overlaps([...group,{box}]));
}
const moved=structuredClone(plan);
moved[0].title='Rename';
assert.deepEqual(movement(plan,moved),{count:0,sections:[]});
moved[0].items[0].box=[1,2,3,4];
moved[0].items[1].box=[7,8,9,10];
moved[3].box=changeBox(moved[3].box,0,999);
assert.equal(moved[3].box[0],68);
assert.deepEqual(movement(plan,moved),{count:3,sections:['A','D']});
assert.deepEqual(movement(plan,[...plan,{id:'E',box:freeBox(plan),items:[]}]),{sections:['E'],count:1});
console.log('Floor plan and movement checks passed');
