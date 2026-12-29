import {paySummary,money,dailyRate} from './pay';
import DailyTasks from './DailyTasks';
import RosterCalendar,{useRoster} from './RosterCalendar';
import {personal,fiveWeeks} from './roster';
import HomeCalendar from './HomeCalendar';
import Inbox,{useInbox} from './Inbox';
import React,{useState,useEffect} from 'react';
import {View,Text,Pressable,TextInput,ScrollView,Platform,StyleSheet,Modal} from 'react-native';
import ShopMap from './ShopMap';
import {Icon} from './Art';
import {C,areaLabel,dateKey,addDays,formatDate,formatHours,formatTimer,startOfWeek} from './theme';
import {validZone,distance} from './zone';
import {auth,db} from './firebase';
import {collection,doc,onSnapshot,runTransaction,deleteDoc} from 'firebase/firestore';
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
function AccessRequests({items}) {
 const [confirm,setConfirm]=useState(null),[busy,setBusy]=useState(false),[message,show]=useState('');
 async function decideAccess(person,approve){
   if(busy)return;
   setBusy(true);show('');
   try{
     await runTransaction(db,async tx=>{
       const request=doc(db,'accessRequests',person.uid);
       const current=(await tx.get(request)).data();
       if(!current || current.email!==person.email || current.name!==person.name)throw Error('changed');
       const profile=doc(db,'employees',person.uid);
       const invite=current.email.endsWith('@gmail.com')?doc(db,'staffInvites',current.email):null;
       const invited=invite && (await tx.get(invite)).exists();
       if(approve){
         if((await tx.get(profile)).exists())throw Error('changed');
         tx.set(profile,{name:current.name,email:current.email,active:true,role:'employee'});
       }
       if(invited)tx.delete(invite);
       tx.delete(request);
     });
     show(approve?'Зөвшөөрлөө. Ажилтан Google-ээр дахин нэвтэрнэ үү.':'Хүсэлтийг татгалзлаа.');
     setConfirm(null);
   }catch{show('Хүсэлтийг шинэчилж чадсангүй. Жагсаалтыг шалгана уу.')}
   finally{setBusy(false)}
 }
 return <>
   <Text style={muted}>Ажилтны имэйл хаягийг шалгаж, зөвхөн таньдаг ажилтандаа эрх олгоно уу.</Text>
   {!!message&&<Text accessibilityRole="alert">{message}</Text>}
   {!items.length&&<Text style={title}>Шинэ хүсэлт алга</Text>}
   {items.map(p=><View key={p.uid} style={{...card,backgroundColor:'#f3f7f5'}}>
     <Text style={title}>{p.name}</Text><Text selectable>{p.email}</Text>
     {confirm?.uid===p.uid?<><Text>{confirm.approve?'Энэ хаягт ажилтны эрх олгох уу?':'Хүсэлт болон энэ хаягийн урьдчилсан зөвшөөрлийг цуцлах уу?'}</Text>
       <View style={{...row,gap:8}}><Btn disabled={busy} active={false} onPress={()=>setConfirm(null)}>Болих</Btn>
       <Btn disabled={busy} onPress={()=>decideAccess(p,confirm.approve)}>Батлах</Btn></View></>:
       <View style={{...row,gap:8}}><Btn disabled={busy} active={false} onPress={()=>setConfirm({uid:p.uid,approve:false})}>Татгалзах</Btn>
       <Btn disabled={busy} onPress={()=>setConfirm({uid:p.uid,approve:true})}>Зөвшөөрөх</Btn></View>}
   </View>)}
 </>
}
function StaffInvites({employees}) {
 const [email,setEmail]=useState(''), [label,setLabel]=useState('');
 const [pending,setPending]=useState([]), [busy,setBusy]=useState(false);
 const [message,setMessage]=useState(''), [cancel,setCancel]=useState('');
 useEffect(()=>onSnapshot(collection(db,'staffInvites'),
   snapshot=>setPending(snapshot.docs.map(d=>({email:d.id,name:d.data().name}))),
   ()=>setMessage('Хүлээгдэж буй жагсаалтыг уншиж чадсангүй.')),[]);

 async function add() {
   const address=email.trim().toLowerCase();
   if(address.length>73 || !/^[a-z0-9]+(?:[.][a-z0-9]+)*@gmail[.]com$/.test(address))
     return setMessage('Зөв Gmail хаяг оруулна уу.');
   if(address===auth.currentUser?.email || employees.some(p=>p.email===address))
     return setMessage('Энэ хаяг бүртгэлтэй байна.');
   setBusy(true);
   try {
     const ref=doc(db,'staffInvites',address);
     const added=await runTransaction(db,async tx=>{
       if((await tx.get(ref)).exists()) return false;
       tx.set(ref,{name:label.trim() || address.split('@')[0]});
       return true;
     });
     if(added){setEmail('');setLabel('')}
     setMessage(added ? 'Хаягийг нэмлээ. Ажилтанд сайтын холбоосыг өгнө үү.' : 'Энэ хаяг нэвтрэхийг хүлээж байна.');
   } catch {setMessage('Хадгалж чадсангүй. Дахин оролдоно уу.')}
   finally {setBusy(false)}
 }
 async function withdraw(address) {
   setBusy(true);
   try {
     await deleteDoc(doc(db,'staffInvites',address));
     setCancel('');setMessage('Хүлээгдэж байсан хаягийг хаслаа.');
   } catch {setMessage('Хасаж чадсангүй. Жагсаалтыг шалгана уу.')}
   finally {setBusy(false)}
 }
 return <>
   <Text style={muted}>Ажилтан энэ Gmail хаягаараа Google-ээр анх нэвтрэхэд багт нэмэгдэнэ. Имэйл автоматаар илгээхгүй.</Text>
   <TextInput style={input} editable={!busy} value={email} onChangeText={v=>{setEmail(v);setMessage('')}} autoCapitalize="none" autoCorrect={false} keyboardType="email-address" placeholder="Gmail хаяг" accessibilityLabel="Gmail хаяг"/>
   <TextInput style={input} editable={!busy} value={label} onChangeText={setLabel} maxLength={80} placeholder="Нэр (заавал биш)" accessibilityLabel="Нэр"/>
   <Btn disabled={busy||!email.trim()} onPress={add}>Нэмэх</Btn>
   {!!message&&<Text accessibilityRole="alert" style={{color:ink}}>{message}</Text>}
   <Text selectable style={{color:green}}>https://mctime.web.app</Text>
   <Text style={title}>Нэвтрэхийг хүлээж байна ({pending.length})</Text>
   {pending.map(p=><View key={p.email} style={{...card,backgroundColor:'#f2f7f5'}}>
     <Text style={{fontWeight:'700'}}>{p.name}</Text><Text selectable>{p.email}</Text>
     {cancel===p.email ? <View style={{...row,gap:8}}>
       <Btn active={false} disabled={busy} onPress={()=>setCancel('')}>Болих</Btn>
       <Btn disabled={busy} onPress={()=>withdraw(p.email)}>Хасах</Btn>
     </View> : <Btn active={false} disabled={busy} onPress={()=>setCancel(p.email)}>Цуцлах</Btn>}
   </View>)}
 </>
}
function Avatar({p}){return <View style={{width:46,height:46,borderRadius:24,backgroundColor:'#dceee5',alignItems:'center',justifyContent:'center'}}><Text style={{color:green,fontWeight:'800'}}>{initials(p)}</Text></View>}
export default function Store({requests,decide,monthEntries,employee,employees,shifts,shop,point,manager,saveShop,locate,clockAction,clockBusy,activeShift,week,setWeek,ownEntries,weekTotal,now,activeTab,switchTab,demoMode,handleSignOut,setNotice,initial,onAdd,onDelete,weekControl}){
 const [panel,open]=useState(''),[news,setNews]=useState(false),[query,search]=useState(''),[list,toggle]=useState(false);
 const [access,setAccess]=useState([]);
 const items=useInbox(employee.uid,demoMode);
 const unread=items?.filter(m=>!m.read).length||0;
 useEffect(()=>{
   if(!manager||demoMode)return;
   return onSnapshot(collection(db,'accessRequests'),snap=>setAccess(snap.docs.map(d=>({...d.data(),uid:d.id}))),
     ()=>setAccess(null));
 },[manager,demoMode]);
 const accessButton=manager&&!demoMode&&<Btn disabled={!access} onPress={()=>open('Нэвтрэх хүсэлт')}>
   {access?'Нэвтрэх хүсэлт ('+access.length+')':'Хүсэлт уншиж чадсангүй'}
 </Btn>;
 const [expanded,expand]=useState(false),[person,select]=useState(employee),[draft,edit]=useState(null),[error,fail]=useState('');
 const home=activeTab==='home',time=activeTab==='time',today=new Date(),configured=validZone(shop);
 const meters=distance(shop,point),inside=configured&&meters<=shop.radiusMeters;
 const timer=activeShift?formatTimer(date(activeShift.clockedInAt),now):'';
 const people=employees.filter(p=>[name(p),p.department,p.phone,p.email,areaLabel(p.role)].join(' ').toLowerCase().includes(query.trim().toLowerCase()));
 const [calendarDate,setCalendarDate]=useState(today);
 const calendar=d=>{setCalendarDate(d);open('Ажлын хуваарь')};
 const days=fiveWeeks(today);
 const roster=useRoster(dateKey(days[0]),dateKey(days[34]),demoMode);
 const records=roster.records||{};
 const schedule=(p,d)=>personal(dateKey(d),id(p),records,shop?.schedule?.[id(p)+'_'+dateKey(d)]);
 const refresh=()=>locate().catch(e=>setNotice(e.message||'Байршил олдсонгүй'));
 useEffect(()=>{if(time){expand(false);if(configured)refresh()}},[time,configured]);
 const go=(tab,n=false)=>{setNews(n);switchTab(tab)};
 useEffect(()=>{
   if(Platform.OS!=='web'||demoMode)return;
   const inbox=()=>{open('');go('team',true)};
   if(window.location.hash==='#inbox'){history.replaceState(null,'',location.pathname);inbox()}
   const listener=e=>{if(e.data==='inbox')inbox()};
   navigator.serviceWorker?.addEventListener('message',listener);
   return ()=>navigator.serviceWorker?.removeEventListener('message',listener);
 },[demoMode]);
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
 <Pressable accessibilityLabel={'Мэдээ · '+unread} hitSlop={10} onPress={()=>go('team',true)}><Icon name="bell" color={home?white:ink} size={24}/>
 {!!unread&&<Text style={{position:'absolute',right:-8,top:-7,backgroundColor:'#b43721',borderRadius:12,color:white,fontSize:12,minWidth:18,textAlign:'center',lineHeight:18}}>{unread}</Text>}
 </Pressable></View>;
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
 const salary=paySummary(monthEntries,today);
 const panelTitle='Ажлын тайлан';
 return <View style={{flex:1,backgroundColor:'#f3f6f5'}}>
 {!time&&header}
 {home&&<ScrollView>
 <HomeCalendar {...{days,today,employee,employees,records,calendar,manager}} loading={!demoMode&&!roster.records} error={roster.error}/>
 <View style={{padding:16,gap:16,borderTopLeftRadius:22,borderTopRightRadius:22,marginTop:-14,backgroundColor:'#f3f6f5'}}>
 {!!access?.length&&accessButton}
 <Text style={title}>Энэ сард</Text>
 <View style={grid}>{[['calendar','Цаг бүртгэл',formatHours(monthTotal),green,()=>go('time')],['send','Цагийн хүсэлт',requests.length+' хүлээгдэж байна','#a56712',()=>open('Цагийн хүсэлт')],['report',panelTitle,monthEntries.length+' бүртгэл','#6355ae',()=>open("Сарын тайлан")],['salary','Цалин',money(salary.total),'#208253',()=>open('Цалин')]].map(([icon,label,value,color,action])=>
 <Pressable key={label} onPress={action} style={{...card,width:'48%',minHeight:114}}><View style={row}><Icon name={icon} color={color}/><Text style={{color,fontSize:20}}>›</Text></View><Text style={{fontWeight:'600',fontSize:15,color:ink}}>{label}</Text>{icon==='salary'&&<Text style={muted}>{salary.period.label}</Text>}<Text style={{color,fontWeight:'700'}}>{value}</Text></Pressable>)}</View>
 <Btn onPress={()=>go('time')}>{timer||'Ирц бүртгэх'}  ›</Btn></View></ScrollView>}
 {time&&<>
 {!expanded&&<View style={{flex:1,minHeight:260}}>
 {configured?<ShopMap zone={shop} point={point}/>:<Text style={{...title,margin:40}}>Дэлгүүрийн байршлыг менежер тохируулна.</Text>}
 <View style={{position:'absolute',top:14,alignSelf:'center',alignItems:'center',gap:8}}>
 <Text style={{...title,...badge}}>Mongolian Cashmere</Text>
 {configured&&<Text style={{...badge,color:!point?gray:inside?green:'#b44635'}}>{demoMode&&Platform.OS==='web'?'Жишээ · ':''}{!point?'Байршил шалгах':(inside?'Бүс дотор':'Бүсээс гадна')+' · '+Math.round(meters)+' м'}</Text>}</View>
 <Pressable onPress={refresh} accessibilityLabel="Байршил шинэчлэх" style={{position:'absolute',right:14,bottom:50,...badge}}><Text style={{fontSize:24,color:green}}>◎</Text></Pressable>
 <Pressable accessibilityRole="button" onPress={()=>clockAction()} disabled={clockBusy||(!activeShift&&!configured)} style={{position:'absolute',bottom:23,alignSelf:'center',width:136,height:136,borderRadius:70,borderWidth:6,borderColor:activeShift||inside?green:'#99aea5',backgroundColor:white,alignItems:'center',justifyContent:'center',gap:6}}>
 <Icon name="time" color={green}/><Text style={title}>{clockBusy?'…':activeShift?'Явлаа':'Ирлээ'}</Text><Text style={muted}>{timer||'Цаг бүртгэх'}</Text></Pressable></View>}
 <View style={{backgroundColor:white,borderTopLeftRadius:26,borderTopRightRadius:26,paddingHorizontal:15,paddingBottom:12,...(expanded?{flex:1}:{})}}>
 <Pressable accessibilityLabel="Ирц дэлгэх" onPress={()=>expand(!expanded)} style={{padding:12,alignItems:'center'}}><View style={{width:46,height:5,borderRadius:4,backgroundColor:'#cedad5'}}/></Pressable>
 <View style={{...row,gap:8}}><Btn onPress={()=>expand(!expanded)}>{expanded?'Газрын зураг ↓':'Цаг бүртгэл ↑'}</Btn><Btn active={false} onPress={()=>open('Цагийн хүсэлт')}>Хүсэлт</Btn></View>
 {!expanded?<Pressable onPress={()=>open('Хийсэн ажил')} style={{...row,paddingVertical:17}}><Text style={muted}>Хийсэн ажил</Text><Text style={{color:green,fontWeight:'700'}}>Тэмдэглэх ›</Text></Pressable>:
 <ScrollView contentContainerStyle={{gap:13,paddingVertical:20}}>
 {+week===+startOfWeek()&&<><Text style={title}>Өнөөдөр · {schedule(employee,today)}</Text>{['Ирсэн цаг','Явсан цаг','Ажилласан цаг'].map((l,i)=><View key={l} style={row}><Text style={muted}>{l}</Text><Text>{current[i+1]}</Text></View>)}</>}
 <Text style={title}>Долоо хоногийн ирц</Text>{weekControl}
 {[['Өдөр','Ирсэн','Явсан','А/цаг','Төлөв'],...rows].map((r,i)=><View key={i} style={{...row,paddingVertical:10,backgroundColor:i?white:C.mint}}>{r.map((v,j)=><Text key={j} style={{flex:j===4?1.5:1,fontSize:12,color:j===4?green:ink,textAlign:'center'}}>{v}</Text>)}</View>)}
 <Btn onPress={()=>open(panelTitle)}>Дэлгэрэнгүй · {formatHours(weekTotal)}</Btn>
 </ScrollView>}</View></>}

 {activeTab==='team'&&<>
 <View style={{...row,backgroundColor:white}}>{['Манайхан','Мэдээ'].map((l,i)=><Pressable key={l} onPress={()=>setNews(!!i)} style={{flex:1,padding:15,borderBottomWidth:2,borderColor:news===!!i?green:white}}><Text style={{textAlign:'center',fontWeight:'700',fontSize:16,color:news===!!i?green:gray}}>{l}</Text></Pressable>)}</View>
 <ScrollView contentContainerStyle={{padding:15,gap:14}}>
 {manager&&<Btn onPress={()=>calendar(today)}>Ажлын хуваарь</Btn>}
 {manager&&<Btn onPress={()=>settings(employee)}>Дэлгүүрийн тохиргоо</Btn>}
 {news?<>{!!shop?.news&&<View style={card}><Text style={title}>{shop.news}</Text></View>}
 {!demoMode&&<Inbox {...{items,manager,employees,employee}}/>}</>:<>
 {accessButton}
 {manager&&!demoMode&&<Btn active={false} onPress={()=>open('Ажилтан нэмэх')}>＋ Ажилтан нэмэх</Btn>}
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
 {manager&&!demoMode&&panel==='Ажилтан нэмэх'&&<StaffInvites employees={employees}/>}
 {manager&&!demoMode&&panel==='Нэвтрэх хүсэлт'&&<AccessRequests items={access||[]}/>}
 {panel==='Хийсэн ажил'&&<DailyTasks {...{employee,employees,manager,demoMode}}/>}
 {panel==='Ажилтан'&&<><Avatar p={person}/><Text style={title}>{name(person)}</Text><Text>{[person.phone,person.email].filter(Boolean).join(' · ')||'Холбоо барих мэдээлэл алга'}</Text>{manager&&<Btn onPress={()=>calendar(today)}>Ажлын хуваарь</Btn>}</>}
 {panel==='Ажлын хуваарь'&&<RosterCalendar initial={calendarDate} employees={employees} manager={manager} employee={employee} demo={demoMode}/>}
 {(panel===panelTitle||panel==='Сарын тайлан')&&<><Text>{formatHours(panel===panelTitle?weekTotal:monthTotal)}</Text>{(panel===panelTitle?ownEntries:monthEntries).map(e=><View key={e.id} style={row}><View style={{flex:1}}><Text>{areaLabel(e.task)}</Text><Text style={muted}>{dateKey(date(e.workDate))} · {formatHours(e.hours)} {e.note}</Text></View><Pressable onPress={()=>onDelete(e)}><Icon name="trash" color={gray}/></Pressable></View>)}</>}
 {panel==='Цалин'&&<>
 <Text style={title}>{salary.period.label} · {money(salary.total)}</Text>
 <Text>Бүтэн өдөр {money(dailyRate)}. Ердийн өдөр 11 цаг, 12-р сарын 31-нд 8 цаг.</Text>
 <Text style={muted}>Баталгаажсан цагийг тухайн өдрийн ажлын цагт харьцуулж тооцно.</Text>
 {salary.days.map(d=><View key={d.day} style={row}><View><Text>{d.day}</Text><Text style={muted}>{formatHours(d.worked)} / {d.duration} цаг</Text></View><Text style={title}>{money(d.pay)}</Text></View>)}
 </>}
 {panel==='Цагийн хүсэлт'&&<><Text>Менежер зөвшөөрсний дараа нийт цагт нэмэгдэнэ.</Text>{requests.map(e=><View key={e.id} style={card}><Text>{e.employeeName} · {dateKey(date(e.workDate))} · {formatHours(e.hours)}</Text><Text>{areaLabel(e.task)} {e.note}</Text>{manager&&<View style={{...row,gap:6}}><Btn onPress={()=>decide(e,'approved')}>Зөвшөөрөх</Btn><Btn active={false} onPress={()=>decide(e,'rejected')}>Татгалзах</Btn></View>}</View>)}<Btn onPress={()=>{open('');onAdd()}}>Цаг нэмэх</Btn></>}
 {manager&&panel==='Дэлгүүрийн тохиргоо'&&draft&&<>
 <Text>Газрын зураг дээр дэлгүүрээ сонгоно уу.</Text>
 <View style={{height:245}}><ShopMap zone={{...draft,radiusMeters:Number(draft.radiusMeters)||100}} pick={p=>edit({...draft,...p,picked:true})}/></View>
 <Text style={muted}>{draft.latitude.toFixed(6)}, {draft.longitude.toFixed(6)}</Text>
 <Btn active={false} onPress={async()=>{try{edit({...draft,...await locate(),picked:true})}catch(e){fail(e.message)}}}>Одоогийн байршлыг сонгох</Btn>
 <Text>Зөвшөөрөгдсөн радиус (м)</Text><TextInput style={input} keyboardType="number-pad" value={String(draft.radiusMeters)} onChangeText={radiusMeters=>edit({...draft,radiusMeters})}/>
 <Text>Мэдээ</Text><TextInput style={input} multiline value={draft.news} onChangeText={news=>edit({...draft,news})}/>
 {!!error&&<Text style={{color:'#ac452c'}}>{error}</Text>}<Btn onPress={save}>Хадгалах</Btn></>}
 </ScrollView></View></View></Modal>
 </View>
}
const badge={backgroundColor:'white',paddingVertical:9,paddingHorizontal:16,borderRadius:24,fontWeight:'600',color:ink};
