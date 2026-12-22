import React,{useState,useEffect} from 'react';
import {View,Text,Pressable,TextInput,ScrollView,Platform,StyleSheet,Modal} from 'react-native';
import ShopMap from './ShopMap';
import {Icon,Threads} from './Art';
import {C,TASKS,areaLabel,dateKey,addDays,formatDate,formatHours,formatTimer,startOfWeek} from './theme';
import {validZone,distance} from './zone';
const date=v=>v?.toDate?.()||new Date(v);
const name=p=>p.name||'Ажилтан';
const id=p=>p.uid||p.id;
const initials=p=>name(p).split(' ').map(x=>x[0]).join('').slice(0,2);
const green='#10604d',white='#fff',ink='#172d28',gray='#60736d';
const row={flexDirection:'row',alignItems:'center',justifyContent:'space-between'};
const grid={flexDirection:'row',flexWrap:'wrap',justifyContent:'space-between',gap:12};
const card={padding:16,backgroundColor:white,borderRadius:15,gap:10};
const title={color:ink,fontWeight:'700',fontSize:18};
const muted={fontSize:13,color:gray};
const input={padding:13,borderRadius:12,borderColor:'#a8c5b9',borderWidth:1,fontSize:15,color:ink,backgroundColor:white};
function Btn({children,onPress,active=true,disabled=false}){
 return <Pressable accessibilityRole="button" disabled={disabled} onPress={onPress} style={{flexGrow:1,borderRadius:24,padding:13,backgroundColor:active?green:'#e9f3ee',opacity:disabled?.45:1}}><Text style={{fontWeight:'700',textAlign:'center',color:active?white:green}}>{children}</Text></Pressable>
}
function Avatar({p}){return <View style={{width:46,height:46,borderRadius:24,backgroundColor:'#dceee5',alignItems:'center',justifyContent:'center'}}><Text style={{color:green,fontWeight:'800'}}>{initials(p)}</Text></View>}
export default function Store({requests,decide,monthEntries,employee,employees,shifts,selectedTask,setSelectedTask,shop,point,manager,saveShop,locate,clockAction,clockBusy,activeShift,week,setWeek,ownEntries,weekTotal,now,activeTab,switchTab,demoMode,handleSignOut,setNotice,initial,onAdd,onDelete,weekControl}){
 const [panel,open]=useState(''),[news,setNews]=useState(false),[query,search]=useState(''),[list,toggle]=useState(false);
 const [expanded,expand]=useState(false),[person,select]=useState(employee),[draft,edit]=useState(null),[error,fail]=useState('');
 const home=activeTab==='home',time=activeTab==='time',today=new Date(),configured=validZone(shop);
 const meters=distance(shop,point),inside=configured&&meters<=shop.radiusMeters;
 const timer=activeShift?formatTimer(date(activeShift.clockedInAt),now):'';
 const people=employees.filter(p=>[name(p),p.department,p.phone,p.email,areaLabel(p.role)].join(' ').toLowerCase().includes(query.trim().toLowerCase()));
 const schedule=(p,d)=>shop?.schedule?.[id(p)+'_'+dateKey(d)]??(demoMode?(d.getDay()%6?'09:00 – 16:00':'Амралт'):'Товлоогүй');
 const days=Array.from({length:7},(_,i)=>addDays(today,i));
 const refresh=()=>locate().catch(e=>setNotice(e.message||'Байршил олдсонгүй'));
 useEffect(()=>{if(time){expand(false);if(configured)refresh()}},[time,configured]);
 const go=(tab,n=false)=>{setNews(n);switchTab(tab)};
 const settings=p=>{if(!manager)return;select(p);fail('');edit(shop||{...initial,schedule:{},news:''});open('Дэлгүүрийн тохиргоо')};
 const save=async()=>{try{
 const next={...draft,radiusMeters:Number(draft.radiusMeters)};
 if(!configured&&!draft.picked)throw Error('Газрын зураг дээр дэлгүүрээ сонгоно уу.');
 delete next.picked;
 await saveShop(next);open('');
 }catch(e){fail(e.message)}};
 const header=<View style={{...row,padding:17,backgroundColor:home?green:white}}>
 <Pressable onPress={handleSignOut} style={{...row,gap:10}}><Avatar p={employee}/><View><Text style={{color:home?'#d7eee5':gray,fontSize:13}}>{today.getHours()<12?'Өглөөний':today.getHours()<18?'Өдрийн':'Оройн'} мэнд</Text><Text style={{...title,color:home?white:ink}}>{name(employee)}</Text></View></Pressable>
 {demoMode&&<Text style={{color:home?white:green,fontSize:11}}>Туршилт</Text>}
 <Pressable accessibilityLabel="Мэдээ" hitSlop={10} onPress={()=>go('team',true)}><Icon name="bell" color={home?white:ink} size={24}/></Pressable></View>;
 const rows=Array.from({length:7},(_,i)=>{
 const d=addDays(week,i),key=dateKey(d),items=ownEntries.filter(e=>dateKey(date(e.workDate))===key);
 const running=activeShift&&dateKey(date(activeShift.clockedInAt))===key;
 const starts=items.filter(e=>e.startedAt).map(e=>+date(e.startedAt)),ends=items.filter(e=>e.endedAt).map(e=>+date(e.endedAt));
 if(running)starts.push(+date(activeShift.clockedInAt));
 const hours=items.reduce((sum,e)=>sum+e.hours,0)+(running?Math.max(0,now-date(activeShift.clockedInAt))/3600000:0);
 return [key.slice(5).replace('-','.'),starts.length?formatDate(Math.min(...starts),'time'):'—',!running&&ends.length?formatDate(Math.max(...ends),'time'):'—',hours?formatHours(hours,false):'—',running?'Ажиллаж буй':items.length?'Бүртгэсэн':schedule(employee,d)==='Амралт'?'Амралт':'—'];
 });
 const current=rows[(today.getDay()+6)%7];
 const monthTotal=monthEntries.reduce((sum,e)=>sum+e.hours,0);
 const panelTitle='Ажлын тайлан';
 return <View style={{flex:1,backgroundColor:'#f3f6f5'}}>
 {!time&&header}
 {home&&<ScrollView>
 <View style={{backgroundColor:green,paddingBottom:30}}>
 <Pressable onPress={()=>open('Ажлын хуваарь')} style={{...row,padding:17}}><Text style={{...title,color:white}}>Ажлын хуваарь</Text><Text style={{color:white,fontSize:24}}>›</Text></Pressable>
 <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{paddingHorizontal:16,gap:12}}>
 {days.map((d,i)=><Pressable key={i} onPress={()=>open('Ажлын хуваарь')} style={{...card,width:144,padding:12}}>
 <Text style={{fontWeight:'700',fontSize:15,color:ink}}>{i?dateKey(d).slice(5).replace('-','.'):'Өнөөдөр'}   {formatDate(d,'short')}</Text>
 <View style={{backgroundColor:'#e5f4ed',borderRadius:9,paddingVertical:12,gap:5}}><Text style={{color:green,fontWeight:'700',textAlign:'center'}}>{schedule(employee,d)}</Text><Text style={{...muted,textAlign:'center'}}>Ажлын цаг</Text></View></Pressable>)}</ScrollView></View>
 <View style={{padding:16,gap:16,borderTopLeftRadius:22,borderTopRightRadius:22,marginTop:-14,backgroundColor:'#f3f6f5'}}>
 <Text style={title}>Энэ сард</Text>
 <View style={grid}>{[['calendar','Цаг бүртгэл',formatHours(monthTotal),green,()=>go('time')],['send','Цагийн хүсэлт',requests.length+' хүлээгдэж байна','#a56712',()=>open('Цагийн хүсэлт')],['report',panelTitle,monthEntries.length+' бүртгэл','#6355ae',()=>open("Сарын тайлан")],['salary','Цалин','Дэлгэрэнгүй','#208253',()=>open('Цалин')]].map(([icon,label,value,color,action])=>
 <Pressable key={label} onPress={action} style={{...card,width:'48%',minHeight:114}}><View style={row}><Icon name={icon} color={color}/><Text style={{color,fontSize:20}}>›</Text></View><Text style={{fontWeight:'600',fontSize:15,color:ink}}>{label}</Text><Text style={{color,fontWeight:'700'}}>{value}</Text></Pressable>)}</View>
 <Pressable onPress={()=>go('team',true)} style={{...card,overflow:'hidden',backgroundColor:'#173d32',minHeight:112,justifyContent:'center'}}><Threads/><Text style={{color:'#e6c39a',fontWeight:'600'}}>МОНГОЛ НООЛУУР</Text><Text style={{...title,color:white}}>{shop?.news||'Байгууллагын мэдээ  ›'}</Text></Pressable>
 <Btn onPress={()=>go('time')}>{timer||'Ирц бүртгэх'}  ›</Btn></View></ScrollView>}
 {time&&<>
 {!expanded&&<View style={{flex:1,minHeight:260}}>
 {configured?<ShopMap zone={shop} point={point}/>:<Text style={{...title,margin:40}}>Дэлгүүрийн байршлыг менежер тохируулна.</Text>}
 <View style={{position:'absolute',top:14,alignSelf:'center',alignItems:'center',gap:8}}>
 <Text style={{...title,...badge}}>Монгол ноолуур</Text>
 {configured&&<Text style={{...badge,color:!point?gray:inside?green:'#b44635'}}>{demoMode&&Platform.OS==='web'?'Жишээ · ':''}{!point?'Байршил шалгах':(inside?'Бүс дотор':'Бүсээс гадна')+' · '+Math.round(meters)+' м'}</Text>}</View>
 <Pressable onPress={refresh} accessibilityLabel="Байршил шинэчлэх" style={{position:'absolute',right:14,bottom:50,...badge}}><Text style={{fontSize:24,color:green}}>◎</Text></Pressable>
 <Pressable accessibilityRole="button" onPress={clockAction} disabled={clockBusy||(!activeShift&&!configured)} style={{position:'absolute',bottom:23,alignSelf:'center',width:136,height:136,borderRadius:70,borderWidth:6,borderColor:activeShift||inside?green:'#99aea5',backgroundColor:white,alignItems:'center',justifyContent:'center',gap:6}}>
 <Icon name="time" color={green}/><Text style={title}>{clockBusy?'…':activeShift?'Явлаа':'Ирлээ'}</Text><Text style={muted}>{timer||'Цаг бүртгэх'}</Text></Pressable></View>}
 <View style={{backgroundColor:white,borderTopLeftRadius:26,borderTopRightRadius:26,paddingHorizontal:15,paddingBottom:12,...(expanded?{flex:1}:{})}}>
 <Pressable accessibilityLabel="Ирц дэлгэх" onPress={()=>expand(!expanded)} style={{padding:12,alignItems:'center'}}><View style={{width:46,height:5,borderRadius:4,backgroundColor:'#cedad5'}}/></Pressable>
 <View style={{...row,gap:8}}><Btn onPress={()=>expand(!expanded)}>{expanded?'Газрын зураг ↓':'Цаг бүртгэл ↑'}</Btn><Btn active={false} onPress={()=>open('Цагийн хүсэлт')}>Хүсэлт</Btn></View>
 {!expanded?<Pressable disabled={!!activeShift} onPress={()=>open('Ажлын төрөл')} style={{...row,paddingVertical:17}}><Text style={muted}>Ажлын төрөл</Text><Text style={{color:green,fontWeight:'700'}}>{areaLabel(activeShift?.task||selectedTask)} {activeShift?'':'›'}</Text></Pressable>:
 <ScrollView contentContainerStyle={{gap:13,paddingVertical:20}}>
 {+week===+startOfWeek()&&<><Text style={title}>Өнөөдөр · {schedule(employee,today)}</Text>{['Ирсэн цаг','Явсан цаг','Ажилласан цаг'].map((l,i)=><View key={l} style={row}><Text style={muted}>{l}</Text><Text>{current[i+1]}</Text></View>)}</>}
 <Text style={title}>Долоо хоногийн ирц</Text>{weekControl}
 {[['Өдөр','Ирсэн','Явсан','А/цаг','Төлөв'],...rows].map((r,i)=><View key={i} style={{...row,paddingVertical:10,backgroundColor:i?white:C.mint}}>{r.map((v,j)=><Text key={j} style={{flex:j===4?1.5:1,fontSize:12,color:j===4?green:ink,textAlign:'center'}}>{v}</Text>)}</View>)}
 <Btn onPress={()=>open(panelTitle)}>Дэлгэрэнгүй · {formatHours(weekTotal)}</Btn>
 </ScrollView>}</View></>}

 {activeTab==='team'&&<>
 <View style={{...row,backgroundColor:white}}>{['Манайхан','Мэдээ'].map((l,i)=><Pressable key={l} onPress={()=>setNews(!!i)} style={{flex:1,padding:15,borderBottomWidth:2,borderColor:news===!!i?green:white}}><Text style={{textAlign:'center',fontWeight:'700',fontSize:16,color:news===!!i?green:gray}}>{l}</Text></Pressable>)}</View>
 <ScrollView contentContainerStyle={{padding:15,gap:14}}>
 {manager&&<Btn onPress={()=>settings(employee)}>Дэлгүүрийн тохиргоо</Btn>}
 {news?<View style={{...card,minHeight:240,justifyContent:'center'}}><Text style={{...title,textAlign:'center'}}>{shop?.news||'Мэдээ алга'}</Text></View>:<>
 <TextInput style={input} value={query} onChangeText={search} placeholder="Нэр, хэлтэс, мэйл, дугаараар хайх"/>
 <View style={row}><Text style={muted}>Нийт {people.length} гишүүн</Text><Pressable hitSlop={10} onPress={()=>toggle(!list)}><Text style={{color:green}}>{list?'▦  Карт':'☰  Жагсаалт'}</Text></Pressable></View>
 <View style={grid}>{people.map(p=><Pressable key={id(p)} onPress={()=>{select(p);open('Ажилтан')}} style={{...card,width:list?'100%':'48%',padding:13}}>
 <View style={row}><Avatar p={p}/><Text>•••</Text></View><Text style={{...title,fontSize:16}}>{name(p)}</Text>
 <Text style={muted}>{['manager','Manager'].includes(p.role)?'Менежер':'Ажилтан'}</Text>
 <Text style={{color:green,fontSize:12}}>{shifts.some(s=>s.employeeId===id(p))?'● Ажиллаж байна':'○ Ээлжгүй'}</Text>
 {p.phone&&<Text style={muted}>{p.phone}</Text>}{p.email&&<Text numberOfLines={1} style={muted}>{p.email}</Text>}</Pressable>)}</View></>}
 </ScrollView></>}
 <Modal visible={!!panel} transparent animationType="slide" onRequestClose={()=>open('')}>
 <View style={{flex:1,backgroundColor:'#10251e66',justifyContent:'flex-end'}}>
 <Pressable style={{flex:1}} onPress={()=>open('')}/>
 <View style={{backgroundColor:white,maxHeight:'91%',borderTopLeftRadius:26,borderTopRightRadius:26,padding:19}}>
 <View style={{...row,marginBottom:16}}><Text style={title}>{panel}</Text><Pressable hitSlop={12} onPress={()=>open('')}><Text style={{fontSize:26}}>×</Text></Pressable></View>
 <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{gap:13,paddingBottom:24}}>
 {panel==='Ажлын төрөл'&&TASKS.map(t=><Btn key={t} active={t===selectedTask} onPress={()=>{setSelectedTask(t);open('')}}>{areaLabel(t)}</Btn>)}
 {panel==='Ажилтан'&&<><Avatar p={person}/><Text style={title}>{name(person)}</Text><Text>{[person.phone,person.email].filter(Boolean).join(' · ')||'Холбоо барих мэдээлэл алга'}</Text>{manager&&<Btn onPress={()=>settings(person)}>Хуваарь тохируулах</Btn>}</>}
 {panel==='Ажлын хуваарь'&&days.map(d=><View key={dateKey(d)} style={row}><Text>{formatDate(d,'row')}</Text><Text>{schedule(employee,d)}</Text></View>)}
 {(panel===panelTitle||panel==='Сарын тайлан')&&<><Text>{formatHours(panel===panelTitle?weekTotal:monthTotal)}</Text>{(panel===panelTitle?ownEntries:monthEntries).map(e=><View key={e.id} style={row}><View style={{flex:1}}><Text>{areaLabel(e.task)}</Text><Text style={muted}>{dateKey(date(e.workDate))} · {formatHours(e.hours)} {e.note}</Text></View><Pressable onPress={()=>onDelete(e)}><Icon name="trash" color={gray}/></Pressable></View>)}</>}
 {panel==='Цалин'&&<Text>{employee.hourlyRate?Math.round(monthTotal*employee.hourlyRate)+' ₮ · Сарын тооцоо':'Цагийн үнэлгээ оруулаагүй байна.'}</Text>}
 {panel==='Цагийн хүсэлт'&&<><Text>Менежер зөвшөөрсний дараа нийт цагт нэмэгдэнэ.</Text>{requests.map(e=><View key={e.id} style={card}><Text>{e.employeeName} · {dateKey(date(e.workDate))} · {formatHours(e.hours)}</Text><Text>{areaLabel(e.task)} {e.note}</Text>{manager&&<View style={{...row,gap:6}}><Btn onPress={()=>decide(e,'approved')}>Зөвшөөрөх</Btn><Btn active={false} onPress={()=>decide(e,'rejected')}>Татгалзах</Btn></View>}</View>)}<Btn onPress={()=>{open('');onAdd()}}>Цаг нэмэх</Btn></>}
 {manager&&panel==='Дэлгүүрийн тохиргоо'&&draft&&<>
 <Text>Газрын зураг дээр дэлгүүрээ сонгоно уу.</Text>
 <View style={{height:245}}><ShopMap zone={{...draft,radiusMeters:Number(draft.radiusMeters)||100}} pick={p=>edit({...draft,...p,picked:true})}/></View>
 <Text style={muted}>{draft.latitude.toFixed(6)}, {draft.longitude.toFixed(6)}</Text>
 <Btn active={false} onPress={async()=>{try{edit({...draft,...await locate(),picked:true})}catch(e){fail(e.message)}}}>Одоогийн байршлыг сонгох</Btn>
 <Text>Зөвшөөрөгдсөн радиус (м)</Text><TextInput style={input} keyboardType="number-pad" value={String(draft.radiusMeters)} onChangeText={radiusMeters=>edit({...draft,radiusMeters})}/>
 <Text>Мэдээ</Text><TextInput style={input} multiline value={draft.news} onChangeText={news=>edit({...draft,news})}/>
 <Text>{name(person)} · Ажлын хуваарь</Text>
 {days.map(d=>{const k=id(person)+'_'+dateKey(d);return <View key={k} style={row}><Text>{formatDate(d,'row')}</Text><TextInput style={{...input,width:'50%'}} placeholder="09:00 – 16:00" value={draft.schedule[k]??schedule(person,d)} onChangeText={v=>edit({...draft,schedule:{...draft.schedule,[k]:v}})}/></View>})}
 {!!error&&<Text style={{color:'#ac452c'}}>{error}</Text>}<Btn onPress={save}>Хадгалах</Btn></>}
 </ScrollView></View></View></Modal>
 </View>
}
const badge={backgroundColor:'white',paddingVertical:9,paddingHorizontal:16,borderRadius:24,fontWeight:'600',color:ink};
