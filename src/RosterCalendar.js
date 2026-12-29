import React,{useEffect,useState} from 'react';
import {View,Text,Pressable,TextInput} from 'react-native';
import {collection,doc,documentId,onSnapshot,query,runTransaction,where} from 'firebase/firestore';
import {db} from './firebase';
import {dateKey} from './theme';
import {hours,defaults,assign,parts,conflict,splitAt} from './roster';

const green='#10604d', ink='#172d28', muted='#556e65';
const row={flexDirection:'row',alignItems:'center',justifyContent:'space-between'};
const strong={fontWeight:'700',color:ink,fontSize:16};
const box={backgroundColor:'#f1f6f3',padding:12,borderRadius:14,gap:10};
const weekdays=['Да','Мя','Лх','Пү','Ба','Бя','Ня'];

export function useRoster(from,to,demo) {
  const [data,setData]=useState({});
  const range=from+'/'+to;
  useEffect(()=>{
    if(demo)return;
    const ref=query(collection(db,'rosters'),where(documentId(),'>=',from),where(documentId(),'<=',to));
    return onSnapshot(ref,snap=>setData({range,records:Object.fromEntries(snap.docs.map(d=>[d.id,d.data().slots]))}),
      ()=>setData({range,error:true}));
  },[range,demo]);
  return data.range===range ? data : {};
}

function Action({children,onPress,disabled,primary=false}) {
  return <Pressable accessibilityRole="button" disabled={disabled} onPress={onPress}
    style={{paddingVertical:10,paddingHorizontal:13,borderRadius:12,opacity:disabled?.45:1,backgroundColor:primary?green:'#e4efe9'}}>
    <Text style={{color:primary?'white':green,fontWeight:'700',textAlign:'center'}}>{children}</Text>
  </Pressable>;
}

export default function RosterCalendar({initial,employees,manager,employee,demo}) {
  const [selected,select]=useState(initial);
  const [picker,pick]=useState(-1), [extra,type]=useState('');
  const [handoff,setHandoff]=useState('15:00');
  const [busy,wait]=useState(false), [message,notify]=useState('');
  const y=selected.getFullYear(), m=selected.getMonth(), key=dateKey(selected);
  const first=new Date(y,m,1), last=new Date(y,m+1,0);
  const {records,error}=useRoster(dateKey(first),dateKey(last),demo);
  const [local,setLocal]=useState({});
  const data=demo?local:records;
  const slots=data?.[key] || defaults(key);
  function replace(i,next){
    if(conflict(key,slots,i,next))return notify('Ажилтны ээлж давхцаж байна.');
    return save(slots.map((s,j)=>j===i?next:s));
  }
  const offset=(first.getDay()+6)%7;
  const staff=employees.map(p=>({...p,uid:p.uid||p.id}));
  const names=new Map(staff.map(p=>[p.uid,p.name]));
  const today=dateKey(new Date());
  function move(d){select(d);pick(-1);type('');notify('')}
  async function save(next){
    if(!manager||busy||!data)return;
    wait(true);notify('');
    try{
      if(demo)setLocal({...local,[key]:next});
      else await runTransaction(db,async tx=>{
        const ref=doc(db,'rosters',key);
        const previous=(await tx.get(ref)).data()?.slots || defaults(key);
        if(previous.length!==slots.length || previous.some((s,i)=>
          ['role','uid','split','secondUid'].some(k=>s[k]!==slots[i][k])))
          throw Error('conflict');
        tx.set(ref,{slots:next});
      });
      pick(-1);type('');notify('Хадгаллаа');
    }catch(e){notify(e.message==='conflict'?'Хуваарь өөрчлөгдсөн байна. Дахин сонгоно уу.':'Хадгалж чадсангүй. Дахин оролдоно уу.')}
    finally{wait(false)}
  }
  return <>
    <View style={row}>
      <Action disabled={busy} onPress={()=>move(new Date(y,m-1,1))}>‹</Action>
      <Text style={strong}>{y} он · {m+1} сар</Text>
      <Action disabled={busy} onPress={()=>move(new Date())}>Өнөөдөр</Action>
      <Action disabled={busy} onPress={()=>move(new Date(y,m+1,1))}>›</Action>
    </View>
    <View style={{flexDirection:'row',flexWrap:'wrap'}}>
      {weekdays.map((w,i)=><Text key={w} style={{width:'14.28%',textAlign:'center',paddingBottom:7,color:i>4?'#a55329':muted}}>{w}</Text>)}
      {Array.from({length:offset+last.getDate()},(_,i)=>{
        if(i<offset)return <View key={i} style={{width:'14.28%'}}/>;
        const d=new Date(y,m,i-offset+1), day=dateKey(d), active=day===key;
        const list=(data?.[day]||defaults(day)).flatMap(s=>parts(day,s));
        const mine=list.some(s=>s.uid===employee.uid);
        return <Pressable key={i} disabled={busy} accessibilityRole="button" accessibilityLabel={day}
          onPress={()=>move(d)} style={{width:'14.28%',padding:1}}>
          <View style={{alignItems:'center',paddingVertical:5,borderRadius:10,borderWidth:1,
            borderColor:day===today?green:'transparent',backgroundColor:active?green:mine?'#d7eee3':i%7>4?'#fbf2e9':'#f4f7f5'}}>
            <Text style={{fontWeight:'700',color:active?'white':ink}}>{d.getDate()}</Text>
            <Text style={{fontSize:11,color:active?'white':muted}}>{!data?'…':manager?list.filter(s=>s.uid).length+'/'+list.length:mine?'●':'·'}</Text>
          </View>
        </Pressable>
      })}
    </View>
    <Text style={{fontSize:12,color:muted}}>{manager?'Томилсон / нийт ээлж':'●  Миний ажиллах өдөр'}</Text>
    <View style={row}><Text style={strong}>{key.slice(5).replace('-','.')} · {weekdays[(selected.getDay()+6)%7]}</Text>
      <Text style={{...strong,color:green}}>{hours(key)}</Text></View>
    {!data?<Text>{error?'Хуваарь уншиж чадсангүй.':'Ачаалж байна…'}</Text>:<>
      {slots.map((s,i)=><View key={key+i} style={box}>
        <View style={row}>
          <Text style={{...strong,flex:1}}>{s.role}</Text>
          {manager&&i>=defaults(key).length&&!s.uid&&!s.secondUid&&<Action disabled={busy} onPress={()=>save(slots.filter((_,j)=>j!==i))}>Хасах</Action>}
          {manager&&<Action disabled={busy} onPress={()=>{setHandoff(s.split||'15:00');pick(picker===i?-1:i);notify('')}}>{s.split?'Цаг засах':'Ээлж хуваах'}</Action>}
        </View>
        {manager&&picker===i&&<>
          <Text style={{color:muted}}>Ээлж солих цаг (ЦЦ:ММ)</Text>
          <TextInput accessibilityLabel="Ээлж солих цаг" value={handoff} onChangeText={setHandoff} maxLength={5}
            editable={!busy} style={{backgroundColor:'white',padding:12,borderRadius:10,fontSize:17}}/>
          {splitAt(key,s,handoff)?<>
            <Text>{parts(key,splitAt(key,s,handoff)).map(p=>p.start+' – '+p.end).join('   /   ')}</Text>
            <Action primary disabled={busy||conflict(key,slots,i,splitAt(key,s,handoff))}
              onPress={()=>replace(i,splitAt(key,s,handoff))}>Хадгалах</Action>
            {conflict(key,slots,i,splitAt(key,s,handoff))&&<Text>Өөр ээлжтэй давхцаж байна.</Text>}
          </>:<Text style={{color:'#a33424'}}>{hours(key)} хооронд цаг оруулна уу.</Text>}
          {s.split&&(!s.secondUid&&!s.uid?
            <Action disabled={busy} onPress={()=>replace(i,{role:s.role,uid:''})}>Нэг ээлж болгох</Action>:
            <Text style={{color:muted}}>Нэг ээлж болгохын тулд хоёр томилгоог цуцална уу.</Text>)}
        </>}
        {parts(key,s).map(p=>{
          const token=i+p.field;
          const label=p.uid?names.get(p.uid)||'Ажилтан':'Товлоогүй';
          return <View key={token} style={{gap:7}}>
            <View style={row}>
              <Text style={{color:ink,fontWeight:'600'}}>{p.start} – {p.end}</Text>
              <View style={{maxWidth:'53%'}}>{manager?
                <Action disabled={busy} onPress={()=>{pick(picker===token?-1:token);notify('')}}>{(p.uid?label:'Сонгох')+' ▾'}</Action>:
                <Text>{label}</Text>}</View>
            </View>
            {manager&&picker===token&&<>
              {staff.map(person=>{
                const taken=conflict(key,slots,i,{...s,[p.field]:person.uid});
                return <Action key={person.uid} disabled={busy||taken} primary={person.uid===p.uid}
                  onPress={()=>save(assign(slots,i,person.uid,p.field))}>{person.name+(taken?' · Цаг давхцана':'')}</Action>
              })}
              {!!p.uid&&<Action disabled={busy} onPress={()=>save(assign(slots,i,'',p.field))}>Томилгоог цуцлах</Action>}
            </>}
          </View>
        })}
      </View>)}
      {manager&&<View style={{gap:8}}>
        <TextInput style={{borderWidth:1,borderColor:'#aac7bd',padding:12,borderRadius:12}} value={extra}
          placeholder="Нэмэлт ажлын байр" maxLength={40} editable={!busy} onChangeText={type}/>
        <Action primary disabled={busy||!extra.trim()} onPress={()=>save([...slots,{role:extra.trim(),uid:''}])}>＋ Зөвхөн энэ өдөр нэмэх</Action>
      </View>}
      {manager&&<Text accessibilityRole="alert" style={{color:muted}}>{busy?'Хадгалж байна…':message||'Сонголт автоматаар хадгалагдана.'}</Text>}
    </>}
  </>;
}
