const assert = require('node:assert/strict');
const {buildSync} = require('esbuild');
const firestore = require('firebase/firestore');
function load(file, api) {
  const result = buildSync({entryPoints:[file],bundle:true,write:false,platform:'node',
    external:['firebase/firestore'],format:'cjs'});
  const mod = {};
  new Function('module','require',result.outputFiles[0].text)(mod,()=>api);
  return mod.exports;
}
const {hours,defaults,personal,assign,splitAt,conflict} = load('src/roster.js');
const {fiveWeeks}=load('src/roster.js');
const {paySummary:calculate,payPeriod}=load('src/pay.js');
const paySummary=entries=>calculate(entries,new Date(2026,11,30));
const paid=(hours,workDate='2026-12-30T12:00:00',status='approved')=>({hours,workDate,status});
assert.equal(paySummary([paid(5)]).total,40909);
assert.equal(paySummary([paid(6)]).total,49091);
assert.equal(paySummary([paid(5),paid(6),paid(2,undefined,'pending')]).total,90000);
assert.equal(paySummary([paid(8,'2026-12-31T12:00:00')]).total,90000);
const boundary=[paid(11,'2026-12-15T12:00:00'),paid(5,'2026-12-16T12:00:00')];
assert.equal(calculate(boundary,new Date(2026,11,15)).total,90000);
assert.equal(calculate(boundary,new Date(2026,11,16)).total,40909);
assert.equal(payPeriod(new Date(2024,1,16)).end,'2024-02-29');
assert.equal(payPeriod(new Date(2025,1,16)).end,'2025-02-28');
assert.equal(payPeriod(new Date(2026,3,30)).end,'2026-04-30');
const {dateKey}=load('src/theme.js');
for(const [current,start,end] of [
  ['2026-12-30','2026-12-28','2027-01-31'],
  ['2024-03-03','2024-02-26','2024-03-31'],
  ['2025-03-31','2025-03-31','2025-05-04']
]){
  const days=fiveWeeks(new Date(current+'T12:00:00'));
  assert.equal(new Set(days.map(dateKey)).size,35);
  assert.equal(dateKey(days[0]),start);
  assert.equal(dateKey(days[34]),end);
  days.forEach((d,i)=>assert.equal(d.getDay(),(i+1)%7));
}
const day='2027-01-02';
const split=splitAt(day,{role:'Cashier',uid:'a'},'15:00');
const shifts=assign([split],0,'b','secondUid');
assert.equal(personal(day,'a',{[day]:shifts}),'10:00 – 15:00');
assert.equal(personal(day,'b',{[day]:shifts}),'15:00 – 21:00');
assert.equal(personal('2027-12-31','b',{'2027-12-31':shifts}),'15:00 – 18:00');
assert(conflict(day,shifts,1,{role:'MM',uid:'b'}));
assert(!conflict(day,shifts,1,{role:'MM',uid:'b',split:'15:00',secondUid:'a'}));
assert(conflict(day,shifts,1,{role:'MM',uid:'b',split:'15:01',secondUid:'a'}));
for(const t of ['10:00','15:75','18:00','20:00','abc'])assert.equal(splitAt('2027-12-31',split,t),null);
for(const day of ['2026-12-31','2027-12-31','2028-12-31'])assert.equal(hours(day),'10:00 – 18:00');
assert.equal(hours('2027-01-01'),'10:00 – 21:00');
assert.deepEqual(defaults('2027-01-01').map(s=>s.role),['Cashier','MM']);
for(const d of ['2027-01-02','2027-01-03'])assert.deepEqual(defaults(d).map(s=>s.role),['Cashier','MM','Ariu']);
const key='2026-12-31';
const slots=assign([...defaults(key),{role:'Extra',uid:''}],2,'test');
assert.equal(personal(key,'test',{[key]:slots}),hours(key));
assert.equal(personal(key,'other',{[key]:slots}),'Амралт');
assert.equal(defaults(key).length,2);
const clockedInAt=new firestore.Timestamp(Math.floor(Date.now()/1000)-3600,123456000);
const shift={clockedInAt,task:'Labels'};
let saved,removed;
const {stopShift}=load('src/data.js',{...firestore,doc:()=>({}),collection:()=>({}),
  runTransaction:(_,fn)=>fn({get:()=>({exists:()=>true,data:()=>shift}),
    set:(_,entry)=>saved=entry,delete:()=>removed=true})});
(async()=>{
  const employee={uid:'test',name:'Test'};
  await stopShift({},employee,shift);
  assert.equal(saved.status,undefined);
  assert.equal(saved.startedAt.nanoseconds,123456000);
  removed=false;
  const end=new Date();
  await stopShift({},employee,shift,{end,reason:'Outside'});
  assert.equal(saved.status,'pending');
  assert.equal(saved.note,'Outside');
  assert.equal(saved.endedAt.toMillis(),+end);
  assert(removed);
  console.log('Schedule and clock-out tests passed');
})();
