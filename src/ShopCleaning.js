import React,{useEffect,useState,useRef} from 'react';
import {View,Text,Pressable,TextInput,Platform} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {collection,doc,onSnapshot,query,orderBy,limit,serverTimestamp,arrayUnion,writeBatch,runTransaction} from 'firebase/firestore';
import {db} from './firebase';
import {dateKey,formatDate} from './theme';
import {originalPlan,changeBox,freeBox,overlaps,modes,movement,targets,canEditPlan} from './shopPlan';

const storageKey='mc-local-floorplan-v1';
const green='#10604d',ink='#173931',gold='#ffcf42',pale='#e7efea';
const row={flexDirection:'row',alignItems:'center',gap:6,flexWrap:'wrap'};
const title={color:ink,fontWeight:'700',fontSize:16};
const hint={color:'#50645d',fontSize:13,lineHeight:19};
const stamp=t=>t?.toDate?dateKey(t.toDate())+' '+formatDate(t.toDate(),'time'):'…';
const rect=([x,y,w,h])=>({position:'absolute',left:x+'%',top:y+'%',width:w+'%',height:h+'%'});

function Btn({children,active,onPress,disabled}){
  return <Pressable accessibilityRole="button" onPress={onPress} disabled={disabled}
    style={{flexGrow:1,borderRadius:10,paddingVertical:11,paddingHorizontal:8,backgroundColor:active?green:pale,opacity:disabled?.5:1}}>
    <Text style={{fontWeight:'600',fontSize:14,color:active?'white':green,textAlign:'center'}}>{children}</Text>
  </Pressable>
}

function MapView({items,focus,onPick,marks,edit,onMove,mode,section}){
  const drag=useRef(null);
  return <View style={{width:'100%',aspectRatio:section?1.2:1.5,backgroundColor:section?'#e3e8e6':'#f6f8f7',borderRadius:12}}>
    {items.map(item=>{
      const list=section?[item]:targets([item],mode);
      const complete=list.length>0&&list.every(t=>marks[t.id]);
      const selected=focus===item.id;
      const style={...rect(item.box),backgroundColor:complete&&!edit?green:section?gold:'#d5dedb',
        borderRadius:5,borderWidth:selected?3:1,borderColor:selected?'#126bc4':'#ffffff',zIndex:selected?2:1,
        alignItems:'center',justifyContent:'center'};
      const label=<>
        {!section&&item.items.map(t=><View key={t.id} style={{...rect(t.box),borderRadius:2,
          backgroundColor:!edit&&mode!=='floor'&&marks[t.id]?'#209c75':gold}}/>)}
        <Text style={{color:ink,fontSize:12,fontWeight:'800',paddingHorizontal:3,borderRadius:4,
          backgroundColor:section?(complete&&!edit?'#d6f7e7':'transparent'):'white'}}>{complete&&!edit?'✓':''}{item.id}</Text>
      </>;
      if(edit&&Platform.OS==='web')return <div key={item.id} role="button" tabIndex={0} aria-label={item.id+' '+item.title}
        style={{...style,borderStyle:'solid',boxSizing:'border-box',display:'flex',touchAction:'none',cursor:'grab',userSelect:'none'}}
        onKeyDown={e=>{if(['Enter',' '].includes(e.key))onPick(item)}}
        onPointerDown={e=>{
          const el=e.currentTarget;
          el.setPointerCapture(e.pointerId);
          drag.current={x:e.clientX,y:e.clientY,box:item.box,bounds:el.parentElement.getBoundingClientRect()};
          onPick(item);
        }}
        onLostPointerCapture={()=>{drag.current=null}}
        onPointerMove={e=>{
          const d=drag.current;
          if(!d||!e.currentTarget.hasPointerCapture(e.pointerId))return;
          const box=changeBox(d.box,0,d.box[0]+100*(e.clientX-d.x)/d.bounds.width);
          onMove(item,changeBox(box,1,d.box[1]+100*(e.clientY-d.y)/d.bounds.height));
        }}>{label}</div>;
      return <Pressable key={item.id} accessibilityRole="button" accessibilityLabel={item.id+' '+item.title}
        style={style} onPress={()=>onPick(item)}>{label}</Pressable>
    })}
  </View>
}

function Editor({plan,commit,close,busy}){
  const [draft,set]=useState(plan),[inside,zoom]=useState(''),[focus,pick]=useState('A');
  const section=draft.find(s=>s.id===inside);
  const items=section?section.items:draft;
  const chosen=items.find(t=>t.id===focus);
  const replace=next=>set(section?draft.map(s=>s===section?{...s,items:next}:s):next);
  const patch=(item,props)=>replace(items.map(t=>t.id===item.id?{...t,...props}:t));
  const move=(item,box)=>patch(item,{box});
  const collision=overlaps(draft)||draft.some(s=>overlaps(s.items));
  const room=freeBox(items);
  function add(){
    const id=section?inside+(items.length+1):String.fromCharCode(65+items.length);
    replace([...items,{id,title:id,box:room,...(section?{}:{items:[]})}]);pick(id);
  }
  const summary=movement(plan,draft);
  return <>
    <Text style={title}>{section?section.id+' · '+section.title:'Дэлгүүрийн зураг'}</Text>
    <Text style={hint}>Чирж зөөнө үү. Зураг зөвхөн энэ төхөөрөмжид хадгалагдана. Өөрчлөлтийн түүхийг зөвхөн та харна.</Text>
    <MapView {...{items,focus,section}} marks={{}} edit onPick={t=>pick(t.id)} onMove={move}/>
    <View style={row}>{items.map(t=><Btn key={t.id} active={focus===t.id} onPress={()=>pick(t.id)}>{t.id}</Btn>)}</View>
    {chosen&&<>
      <TextInput accessibilityLabel="Нэр" style={{borderWidth:1,borderColor:'#aac1b7',borderRadius:10,padding:10}} value={chosen.title}
        maxLength={32} onChangeText={v=>patch(chosen,{title:v})}/>
      {['Зүүнээс','Дээрээс','Өргөн','Өндөр'].map((label,i)=><View style={row} key={i}>
        <Text style={{width:118}}>{label} · {chosen.box[i]}%</Text>
        {[-1,1].map(n=><Btn key={n} onPress={()=>move(chosen,changeBox(chosen.box,i,chosen.box[i]+n))}>{n<0?'−':'＋'}</Btn>)}
      </View>)}
      {!section&&<Btn disabled={collision} onPress={()=>{zoom(chosen.id);pick(chosen.items[0]?.id||'')}}>Доторх тавилгыг засах ›</Btn>}
    </>}
    {collision&&<Text style={{color:'#a13520'}}>Давхцсан хэсгүүдийг салгана уу.</Text>}
    {!room&&<Text style={hint}>Сул зай гаргахын тулд хэмжээг багасгана уу.</Text>}
    <Btn disabled={!room||(!section&&items.length>=26)} onPress={add}>{section?'＋ Тавилга нэмэх':'＋ Хэсэг нэмэх'}</Btn>
    {!!section&&<Btn disabled={collision} onPress={()=>{pick(inside);zoom('')}}>‹ Бүх хэсэг</Btn>}
    <Text style={hint}>{summary.count?'Байршил өөрчилсөн · '+summary.sections.join(', ')+' · '+summary.count:'Байршил өөрчлөгдөөгүй'}</Text>
    <View style={row}><Btn disabled={busy} onPress={close}>Болих</Btn>
      <Btn active disabled={busy||collision||JSON.stringify(plan)===JSON.stringify(draft)} onPress={()=>commit(draft)}>Хадгалах</Btn></View>
  </>
}

export default function ShopCleaning({employee,employees,manager,demoMode,close}){
  const owner=canEditPlan(employee);
  const [plan,setPlan]=useState(null),[page,show]=useState('map'),[mode,choose]=useState('dust');
  const [sectionId,zoom]=useState(''),[round,setRound]=useState(''),[result,update]=useState(null);
  const [busy,wait]=useState(false),[error,fail]=useState(''),[confirm,ask]=useState('');
  const [logs,history]=useState([]);
  const failed=()=>fail('Синк хийж чадсангүй. Холболтоо шалгаад дахин нээнэ үү.');
  useEffect(()=>{
    AsyncStorage.getItem(storageKey).then(raw=>setPlan(raw?JSON.parse(raw):originalPlan)).catch(failed);
  },[]);
  useEffect(()=>{
    if(demoMode||page!=='map')return;
    return onSnapshot(doc(db,'cleaning',mode),snap=>setRound(snap.data()?.round||'first'),failed);
  },[mode,page]);
  useEffect(()=>{
    if(!round||demoMode||page!=='map')return;
    return onSnapshot(collection(db,'cleaning',mode,'rounds',round,'marks'),snap=>{
      update({mode,round,marks:Object.fromEntries(snap.docs.map(d=>[d.id,d.data()]))});
    },failed);
  },[round,mode,page]);
  useEffect(()=>{
    if(!owner||page!=='log'||demoMode)return;
    return onSnapshot(query(collection(db,'layoutChanges'),orderBy('at','desc'),limit(30)),
      snap=>history(snap.docs.map(d=>({id:d.id,...d.data()}))),failed);
  },[page,owner]);
  if(!plan)return <Text>{error||'Ачаалж байна…'}</Text>;
  const marks=result?.mode===mode&&result.round===round?result.marks:null;
  const section=plan.find(s=>s.id===sectionId);
  const list=targets(plan,mode);
  const count=list.filter(t=>marks?.[t.id]).length;
  function navigate(next){show(owner?next:'map');ask('');fail('');zoom('')}
  async function run(fn){
    if(busy)return;
    wait(true);fail('');
    try{await fn();ask('')}catch{failed()}finally{wait(false)}
  }
  function commit(next){
    if(!owner)return;
    run(async()=>{
      const summary=movement(plan,next);
      await AsyncStorage.setItem(storageKey,JSON.stringify(next));
      if(summary.count&&!demoMode){
        const batch=writeBatch(db);
        batch.set(doc(collection(db,'layoutChanges')),{...summary,uid:employee.uid,at:serverTimestamp()});
        batch.set(doc(db,'employees',employee.uid,'dailyTasks',dateKey(new Date())),{done:arrayUnion('LayoutChanged')},{merge:true});
        try{await batch.commit()}catch(e){await AsyncStorage.setItem(storageKey,JSON.stringify(plan));throw e}
      }
      setPlan(next);navigate('map');
    });
  }
  function mark(item){
    const prior=marks[item.id];
    if(prior&&!(manager||prior.uid===employee.uid))return;
    if(prior&&confirm!==item.id){ask(item.id);return}
    run(()=>runTransaction(db,async tx=>{
      const ref=doc(db,'cleaning',mode,'rounds',round,'marks',item.id);
      const current=(await tx.get(ref)).data();
      if(prior){
        if(current?.at?.isEqual(prior.at))tx.delete(ref);
      }else if(!current)tx.set(ref,{uid:employee.uid,name:employee.name,at:serverTimestamp()});
    }));
  }
  function restart(){
    if(confirm!=='new'){ask('new');return}
    run(()=>runTransaction(db,async tx=>{
      const ref=doc(db,'cleaning',mode);
      if(((await tx.get(ref)).data()?.round||'first')!==round)return;
      tx.set(ref,{round:doc(collection(db,'cleaning')).id,startedAt:serverTimestamp()});
    }));
  }
  const status=item=>{
    const m=marks?.[item.id];
    return <Pressable key={item.id} disabled={busy||!marks||!!m&&m.uid!==employee.uid&&!manager}
      onPress={()=>mark(item)} style={{padding:12,gap:4,backgroundColor:m?'#d9f0e5':'#fff5d4',borderRadius:12}}>
      <Text style={title}>{m?'✓ ':'○ '}{item.id}{item.title!==item.id?' · '+item.title:''}</Text>
      <Text style={hint}>{m?m.name+' · '+stamp(m.at):'Хийсэн бол дарна уу'}</Text>
      {confirm===item.id&&<Text>Буцаах бол дахин дарна уу.</Text>}
    </Pressable>
  };
  return <>
    <View style={row}><Btn disabled={busy} onPress={close}>‹ Хийсэн ажил</Btn>
      {owner&&(page==='map'?<><Btn disabled={busy} onPress={()=>navigate('edit')}>Зураг засах</Btn>
        <Btn disabled={busy} onPress={()=>navigate('log')}>Түүх</Btn></>:page==='log'&&<Btn onPress={()=>navigate('map')}>Зураг</Btn>)}
    </View>
    {!!error&&<Text accessibilityRole="alert" style={{color:'#aa3821'}}>{error}</Text>}
    {owner&&page==='edit'?<Editor {...{plan,commit,busy}} close={()=>navigate('map')}/>:owner&&page==='log'?<>
      <Text style={title}>Байршлын өөрчлөлт · сүүлийн 30</Text>
      {!logs.length&&<Text>Бүртгэл алга</Text>}
      {logs.map(m=><View key={m.id} style={{padding:12,backgroundColor:pale,borderRadius:10}}>
        <Text style={title}>{employees.find(p=>(p.uid||p.id)===m.uid)?.name||'Ажилтан'} · {m.count} өөрчлөлт</Text>
        <Text>{m.sections.join(', ')} · {stamp(m.at)}</Text>
      </View>)}
    </>:<>
      <View style={row}>{Object.entries(modes).map(([k,label])=><Btn key={k} active={k===mode} disabled={busy}
        onPress={()=>{if(mode!==k){setRound('');update(null);choose(k);ask('');fail('')}}}>{label}</Btn>)}</View>
      <Text style={title}>{modes[mode]} · {marks?count+'/'+list.length:'…'}</Text>
      <View style={{height:6,backgroundColor:pale,borderRadius:4}}><View style={{height:6,width:(100*count/(list.length||1))+'%',backgroundColor:green,borderRadius:4}}/></View>
      <Text style={hint}>Багийн нийт явц · Ногоон ✓ хийсэн · Өдөр солигдоход хэвээр үлдэнэ.</Text>
      {section&&mode!=='floor'?<>
        <Btn onPress={()=>{zoom('');ask('')}}>‹ Бүх хэсэг · {section.title}</Btn>
        <MapView items={section.items} {...{section,mode}} marks={marks||{}} onPick={t=>marks&&mark(t)}/>
        {owner&&!section.items.length&&<Text>Зураг засах → Доторх тавилгыг засах → Тавилга нэмэх</Text>}
        {section.items.map(status)}
      </>:<>
        <Text style={hint}>{mode==='floor'?'Шалыг нь угаасан хэсгийг дарна уу.':'Хэсгээ сонгоод цэвэрлэсэн шар тавилга дээр дарна уу.'}</Text>
        <MapView items={plan} mode={mode} marks={marks||{}} onPick={s=>mode==='floor'?marks&&mark(s):zoom(s.id)}/>
        {plan.map(s=>mode==='floor'?status(s):<Btn key={s.id} onPress={()=>zoom(s.id)}>{s.id+' · '+s.title+'   '+s.items.filter(t=>marks?.[t.id]).length+'/'+s.items.length+'   ›'}</Btn>)}
      </>}
      {manager&&marks&&count===list.length&&count>0&&<Btn active disabled={busy} onPress={restart}>{confirm==='new'?'Шинэ цэвэрлэгээ эхлүүлэхийг батлах':'Шинэ цэвэрлэгээ эхлүүлэх'}</Btn>}
    </>}
  </>
}
