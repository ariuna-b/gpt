import {canEditPlan} from './shopPlan';
import React,{useState,useEffect} from 'react';
import {View,Text,Pressable} from 'react-native';
import {doc,onSnapshot,setDoc,arrayUnion,arrayRemove} from 'firebase/firestore';
import {db} from './firebase';
import {TASKS,areaLabel,dateKey,addDays} from './theme';
import ShopCleaning from './ShopCleaning';

export default function DailyTasks({employee,employees,manager,demoMode}){
  const [map,open]=useState(false);
  const [day,setDay]=useState(new Date()),[record,setRecord]=useState({});
  const [error,fail]=useState(''),[local,save]=useState({});
  const key=dateKey(day),today=dateKey(new Date());
  const ref=()=>doc(db,'employees',employee.uid,'dailyTasks',key);
  useEffect(()=>{
    fail('');
    if(demoMode)return;
    return onSnapshot(ref(),s=>setRecord({key,done:s.data()?.done||[]}),()=>fail('Ажлын жагсаалтыг уншиж чадсангүй.'));
  },[key,employee.uid,demoMode]);
  const done=demoMode?local[key]||[]:record.key===key?record.done:null;
  async function toggle(t){
    fail('');
    const checked=done.includes(t);
    if(demoMode)return save({...local,[key]:checked?done.filter(x=>x!==t):[...done,t]});
    try{await setDoc(ref(),{done:checked?arrayRemove(t):arrayUnion(t)},{merge:true})}
    catch{fail('Хадгалж чадсангүй. Дахин оролдоно уу.')}
  }
  if(map)return <ShopCleaning {...{employee,employees,manager,demoMode}} close={()=>open(false)}/>;
  return <>
    {!demoMode&&<Pressable accessibilityRole="button" onPress={()=>open(true)} style={{padding:15,borderRadius:12,backgroundColor:'#10604d'}}>
      <Text style={{color:'white',fontWeight:'700',fontSize:16}}>Цэвэрлэгээ ба байршил  ›</Text>
      <Text style={{color:'#def6eb',marginTop:4}}>Дэлгүүрийн зураг · Багийн явц</Text>
    </Pressable>}
    <View style={{flexDirection:'row',alignItems:'center',justifyContent:'space-between'}}>
      <Pressable onPress={()=>setDay(addDays(day,-1))}><Text style={{padding:10}}>‹ Өмнөх</Text></Pressable>
      <Text style={{fontWeight:'700'}}>{key}</Text>
      <Pressable disabled={key>=today} onPress={()=>setDay(addDays(day,1))}><Text style={{padding:10,opacity:key>=today?.4:1}}>Дараах ›</Text></Pressable>
    </View>
    <Text>Хийсэн ажлаа сонгоно уу. Ажлын цаг, цалинд нөлөөлөхгүй.</Text>
    {!!error&&<Text accessibilityRole="alert">{error}</Text>}
    {done&&TASKS.filter(t=>canEditPlan(employee)||!['LayoutChanged','RearrangeShop'].includes(t)).filter(t=>demoMode||!['CleanFloor','Dusting'].includes(t)||done.includes(t)).map(t=><Pressable key={t} accessibilityRole="checkbox" accessibilityState={{checked:done.includes(t)}}
      onPress={()=>toggle(t)} style={{padding:12,borderRadius:12,backgroundColor:done.includes(t)?'#d4f2df':'#eff3f1'}}>
      <Text style={{color:'#12563e',fontSize:16}}>{done.includes(t)?'☑  ':'☐  '}{areaLabel(t)}</Text>
    </Pressable>)}
  </>;
}
