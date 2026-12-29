// Percent coordinates within each section, in the order shown on the shop sketch.
const sections=[
  {id:'A',title:'Зүүн дээд',blocks:[[6,7,85,16],[6,29,20,38],[36,29,52,38],[6,79,85,16]]},
  {id:'B',title:'Дунд',blocks:[[13,17,33,54],[57,21,26,45]]},
  {id:'C',title:'Баруун',blocks:[[11,7,77,12],[88,19,12,63],[11,83,78,12]]},
  {id:'D',title:'Зүүн доод',blocks:[[10,6,81,15],[7,28,10,49],[44,46,41,31],[8,80,81,15]]}
];

const boxes=[[0,0,32,48],[37,3,26,37],[68,0,32,48],[0,52,32,48]];
export const originalPlan=sections.map(({id,title,blocks},i)=>({
  id,title,box:boxes[i],items:blocks.map((box,j)=>({id:id+(j+1),title:id+(j+1),box}))
}));
export const modes={floor:'Шал угаах',dust:'Тоос арчих'};
export const targets=(plan,mode)=>mode==='floor'?plan:plan.flatMap(s=>s.items);
export function movement(before,after){
  const sections=[];
  let count=0;
  const changed=(item,old)=>!old||item.box.some((v,i)=>v!==old.box[i]);
  for(const s of after){
    const previous=before.find(p=>p.id===s.id);
    const n=Number(changed(s,previous))+s.items.filter(t=>changed(t,previous?.items.find(p=>p.id===t.id))).length;
    if(n){sections.push(s.id);count+=n}
  }
  return {sections,count};
}
export function changeBox(box,index,value){
  const next=box.slice();
  const min=index<2?0:8;
  const max=100-box[(index+2)%4];
  next[index]=Math.max(min,Math.min(max,Math.round(value)));
  return next;
}
export function freeBox(items){
  for(const size of [22,14,8]){
    for(let y=1;y<=100-size;y++)for(let x=1;x<=100-size;x++){
      if(items.every(({box:[l,t,w,h]})=>x>=l+w||y>=t+h||x+size<=l||y+size<=t))return [x,y,size,size];
    }
  }
  return null;
}
export function overlaps(items){
  return items.some(({box:[x,y,w,h]},i)=>items.slice(i+1).some(({box:[a,b,c,d]})=>
    x<a+c&&a<x+w&&y<b+d&&b<y+h));
}

export const canEditPlan=p=>p.active===true && p.uid==='VgnRZxP4VATwL7tbHH7bhNTzOKC2';
