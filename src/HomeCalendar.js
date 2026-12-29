import React,{useState} from 'react';
import {View,Text,Pressable} from 'react-native';
import {dateKey,formatDate} from './theme';
import {parts,hours,defaults} from './roster';

const forest='#10604d', accent='#087454', ink='#173931', quiet='#576963';
const row={flexDirection:'row',alignItems:'center',justifyContent:'space-between'};
const short=d=>dateKey(d).slice(5).replace('-','.');

export default function HomeCalendar({days,today,employee,employees,records,loading,error,calendar,manager}) {
  const [chosen,select]=useState('');
  const current=dateKey(today);
  const selected=days.find(d=>dateKey(d)===chosen)||today;
  const key=dateKey(selected);
  const names=new Map(employees.map(p=>[p.uid||p.id,p.name]));
  const name=p=>names.get(p.uid)||'Ажилтан';
  const mine=p=>p.uid===employee.uid;
  const shifts=day=>(records[day]||defaults(day)).flatMap(s=>parts(day,s))
    .filter(p=>p.uid).sort((a,b)=>Number(mine(b))-Number(mine(a))||a.start.localeCompare(b.start));
  const detail=shifts(key);
  const start=days[0],end=days[34];
  return <View style={{backgroundColor:forest,paddingHorizontal:12,paddingBottom:28}}>
    <Pressable accessibilityRole="button" onPress={()=>calendar(selected)} style={{...row,padding:6,paddingBottom:12}}>
      <View>
        <Text style={{fontWeight:'700',fontSize:19,color:'white'}}>Ажлын хуваарь</Text>
        <Text style={{color:'#d5eee4',fontSize:13,marginTop:4}}>{start.getFullYear()}.{short(start)} – {start.getFullYear()!==end.getFullYear()?end.getFullYear()+'.':''}{short(end)}</Text>
      </View>
      <Text style={{color:'white',fontWeight:'600'}}>{manager?'Тохируулах':'Сараар'}  ›</Text>
    </Pressable>
    <View style={{backgroundColor:'white',borderRadius:18,padding:9,gap:4}}>
      <View style={{...row,paddingVertical:5}}>
        {['Да','Мя','Лх','Пү','Ба','Бя','Ня'].map((w,i)=><Text key={w} style={{flex:1,textAlign:'center',fontWeight:'700',fontSize:13,color:i>4?'#96582e':quiet}}>{w}</Text>)}
      </View>
      {[0,1,2,3,4].map(week=><View key={week} style={{flexDirection:'row',gap:3}}>
        {days.slice(week*7,week*7+7).map((d,i)=>{
          const day=dateKey(d),list=shifts(day),own=list.filter(mine),others=list.filter(p=>!mine(p));
          const active=own.length>0;
          return <Pressable key={day} accessibilityRole="button" accessibilityState={{selected:day===key}}
            accessibilityLabel={[day,...list.map(p=>[mine(p)?'Миний ээлж':name(p),p.role,p.start,p.end].join(' '))].join(', ')}
            onPress={()=>select(day)} style={{flex:1,minWidth:0,minHeight:53,borderRadius:9,paddingVertical:4,
              borderWidth:2,borderColor:day===key?'#d28b36':'transparent',
              backgroundColor:active?'#d3f2e5':others.length?'#e8edeb':i>4?'#faf5ee':'#f5f7f6'}}>
            <Text style={{textAlign:'center',fontSize:d.getDate()===1?12:14,fontWeight:'700',color:active?forest:ink,
              textDecorationLine:day===current?'underline':'none'}}>{d.getDate()===1?short(d):d.getDate()}</Text>
            {own.map((p,j)=><Text key={j} numberOfLines={1} style={{backgroundColor:accent,borderRadius:5,color:'white',textAlign:'center',fontWeight:'700',fontSize:11,lineHeight:18,marginTop:2}}>{p.role}</Text>)}
            {!!others.length&&<Text numberOfLines={1} style={{textAlign:'center',fontSize:11,lineHeight:17,color:quiet}}>{active?'+'+others.length:others.length===1?name(others[0]):others.length+' хүн'}</Text>}
          </Pressable>
        })}
      </View>)}
      <View style={{...row,padding:6}}>
        <Text style={{color:accent,fontWeight:'700',fontSize:12}}>● Миний ээлж</Text>
        <Text style={{color:quiet,fontSize:12}}>● Бусад</Text>
        <Pressable onPress={()=>select('')} hitSlop={6}><Text style={{color:forest,fontWeight:'700',fontSize:12}}>Өнөөдөр ↩</Text></Pressable>
      </View>
      <Pressable accessibilityRole="button" onPress={()=>calendar(selected)} style={{...row,borderTopWidth:1,borderColor:'#e1e9e5',padding:7}}>
        <Text style={{fontWeight:'700',color:ink}}>{short(selected)} · {key===current?'Өнөөдөр':formatDate(selected,'weekday')}</Text>
        <Text style={{fontSize:13,color:quiet}}>{hours(key)}   ›</Text>
      </Pressable>
      {!detail.length&&<Text style={{padding:7,color:quiet}}>{error?'Хуваарь уншиж чадсангүй.':loading?'Ачаалж байна…':'Ээлж товлоогүй'}</Text>}
      {detail.map((p,i)=><View key={i} style={{...row,gap:6,padding:10,borderRadius:10,backgroundColor:mine(p)?accent:'#f1f4f3'}}>
        <View style={{flex:1}}>
          <Text style={{fontWeight:'700',fontSize:15,color:mine(p)?'white':ink}}>{p.role}</Text>
          <Text style={{fontSize:13,color:mine(p)?'#ddfff2':quiet}}>{mine(p)?'Миний ээлж':name(p)}</Text>
        </View>
        <Text style={{color:mine(p)?'white':quiet,fontWeight:'600'}}>{p.start} – {p.end}</Text>
      </View>)}
    </View>
  </View>;
}
