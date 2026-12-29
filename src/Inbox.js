import React,{useEffect,useState} from 'react';
import {View,Text,TextInput,Pressable} from 'react-native';
import {collection,doc,onSnapshot,orderBy,query,serverTimestamp,updateDoc,writeBatch} from 'firebase/firestore';
import {db} from './firebase';
import {PushSettings,deliverPush} from './Push';

const green='#10604d',dark='#19392f';
const card={padding:15,borderRadius:16,backgroundColor:'white',gap:10};
const heading={fontWeight:'700',color:dark,fontSize:17};
const row={flexDirection:'row',gap:8};
const uid=p=>p.uid||p.id;
function Button({children,onPress,active=false,disabled=false}){
  return <Pressable accessibilityRole="button" disabled={disabled} onPress={onPress}
    style={{flexGrow:1,padding:12,borderRadius:14,backgroundColor:active?green:'#e6efeb',opacity:disabled?.5:1}}>
    <Text style={{textAlign:'center',color:active?'white':green,fontWeight:'700'}}>{children}</Text>
  </Pressable>;
}

export function useInbox(id,demo){
  const [items,set]=useState([]);
  useEffect(()=>{
    if(demo)return;
    const ref=query(collection(db,'employees',id,'inbox'),orderBy('sentAt','desc'));
    return onSnapshot(ref,snap=>set(snap.docs.map(d=>({...d.data(),ref:d.ref}))),()=>set(null));
  },[id,demo]);
  return items;
}

function Composer({employees,employee}){
  const [open,expand]=useState(false),[all,broadcast]=useState(false),[selected,choose]=useState([]);
  const [text,edit]=useState(''),[review,preview]=useState(null),[busy,wait]=useState(false),[status,report]=useState('');
  const recipients=employees.filter(p=>all||selected.includes(uid(p)));
  async function send(){
    if(!review||busy)return;
    wait(true);report('');
    try{
      const batch=writeBatch(db);
      for(const person of review){
        const ref=doc(collection(db,'employees',uid(person),'inbox'));
        batch.set(ref,{body:text.trim(),sender:employee.uid,sentAt:serverTimestamp(),read:false});
      }
      await batch.commit();
      report(review.length+' ажилтанд илгээлээ.');
      edit('');preview(null);choose([]);broadcast(false);expand(false);
      try{
        const result=await deliverPush(review.map(uid));
        report(previous=>previous+' '+result);
      }catch{report(previous=>previous+' Төхөөрөмжийн мэдэгдэл илгээгдсэн эсэхийг баталгаажуулж чадсангүй.')}
    }catch{report('Илгээж чадсангүй. Хүлээн авагч болон холболтоо шалгана уу.')}
    finally{wait(false)}
  }
  return <View style={card}>
    {!!status&&<Text accessibilityRole="alert">{status}</Text>}
    {!open?<Button active onPress={()=>{expand(true);report('')}}>＋ Мэдэгдэл илгээх</Button>:
      review?<>
        <Text style={heading}>Илгээхийн өмнө шалгах ({review.length})</Text>
        {review.map(p=><Text key={uid(p)}>{p.name} {p.email||''}</Text>)}
        <Text style={{...card,backgroundColor:'#eff5f2'}}>{text.trim()}</Text>
        <View style={row}>
          <Button disabled={busy} onPress={()=>preview(null)}>Засах</Button>
          <Button active disabled={busy} onPress={send}>{busy?'Илгээж байна…':'Илгээх'}</Button>
        </View>
      </>:<>
        <Text style={heading}>Хүлээн авагч</Text>
        <View style={row}><Button active={all} onPress={()=>broadcast(true)}>Бүгд ({employees.length})</Button>
          <Button active={!all} onPress={()=>broadcast(false)}>Сонгох</Button></View>
        {!all&&employees.map(p=>{
          const id=uid(p),checked=selected.includes(id);
          return <Pressable key={id} accessibilityRole="checkbox" accessibilityState={{checked}}
            onPress={()=>choose(checked?selected.filter(v=>v!==id):[...selected,id])}
            style={{...row,padding:10,borderRadius:10,backgroundColor:checked?'#ddf3e7':'#f4f6f5'}}>
            <Text style={{color:green}}>{checked?'☑':'☐'}</Text>
            <View style={{flex:1}}><Text>{p.name}{id===employee.uid?' (би)':''}</Text>
              {!!p.email&&<Text style={{fontSize:12,color:'#586c64'}}>{p.email}</Text>}</View>
          </Pressable>
        })}
        <TextInput value={text} onChangeText={edit} multiline maxLength={1000} placeholder="Мэдэгдлээ бичнэ үү"
          style={{borderColor:'#abc5bb',borderWidth:1,padding:12,borderRadius:12,minHeight:95,textAlignVertical:'top'}}/>
        <View style={row}><Button onPress={()=>expand(false)}>Болих</Button>
          <Button active disabled={!text.trim()||!recipients.length} onPress={()=>preview(recipients)}>Шалгах ({recipients.length})</Button></View>
      </>}
  </View>;
}

export default function Inbox({items,manager,employees,employee}){
  const [error,fail]=useState('');
  return <>
    <PushSettings uid={employee.uid}/>
    {manager&&<Composer {...{employees,employee}}/>}
    <Text style={heading}>Мэдэгдэл</Text>
    {(!items||!!error)&&<Text>{error||'Мэдэгдэл уншиж чадсангүй.'}</Text>}
    {items?.length===0&&<Text>Мэдэгдэл алга</Text>}
    {items?.map(m=><View key={m.ref.id} style={{...card,borderLeftWidth:4,borderLeftColor:m.read?'#cedbd5':green}}>
      <Text style={{color:green,fontWeight:'600'}}>{employees.find(p=>uid(p)===m.sender)?.name||'Менежер'} · {m.sentAt?.toDate().toLocaleString('mn-MN')}</Text>
      <Text selectable style={{color:dark,fontSize:16,lineHeight:23}}>{m.body}</Text>
      {!m.read&&<Button onPress={()=>updateDoc(m.ref,{read:true}).then(()=>fail('')).catch(()=>fail('Хадгалж чадсангүй.'))}>Уншсан</Button>}
    </View>)}
  </>;
}
