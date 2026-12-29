import React,{useEffect,useState} from 'react';
import {Platform,Pressable,Text,View} from 'react-native';
import {doc,setDoc,deleteDoc} from 'firebase/firestore';
import {auth,db} from './firebase';
import publicKey from './pushKey';

const enabled=Platform.OS==='web' && 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
const setting='mc-push-owner';
const device=uid=>doc(db,'employees',uid,'pushDevices',localStorage.getItem('mc-push-id'));
export async function disablePush(uid){
  if(!enabled||localStorage.getItem(setting)!==uid)return;
  const reg=await navigator.serviceWorker.getRegistration('/');
  const sub=await reg?.pushManager.getSubscription();
  if(sub)await sub.unsubscribe();
  localStorage.removeItem(setting);
  await deleteDoc(device(uid));
}

export async function deliverPush(ids){
  const token=await auth.currentUser.getIdToken();
  let accepted=0,devices=0;
  for(let i=0;i<ids.length;i+=10){
    const r=await fetch('https://mctime-alerts.arrrrrriun.workers.dev',{
      method:'POST',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},
      body:JSON.stringify({ids:ids.slice(i,i+10)}),signal:AbortSignal.timeout(15000)
    });
    if(!r.ok)throw Error('Push failed');
    const result=await r.json();
    accepted+=result.accepted;devices+=result.devices;
  }
  return devices?'Төхөөрөмжийн мэдэгдэл: '+accepted+'/'+devices:'Мэдэгдэл зөвшөөрсөн төхөөрөмж алга.';
}

export function PushSettings({uid}){
  const [active,set]=useState(false),[busy,wait]=useState(false),[error,fail]=useState('');
  useEffect(()=>{
    if(!enabled||localStorage.getItem(setting)!==uid)return;
    navigator.serviceWorker.getRegistration('/').then(reg=>reg?.pushManager.getSubscription())
      .then(sub=>set(!!sub&&Notification.permission==='granted')).catch(()=>set(false));
  },[uid]);
  async function toggle(){
    wait(true);fail('');
    try{
      if(active){await disablePush(uid);set(false);return}
      if(await Notification.requestPermission()!=='granted'){
        fail('Хөтчийн тохиргооноос мэдэгдэл авахыг зөвшөөрнө үү.');return;
      }
      await navigator.serviceWorker.register('/push-sw.js');
      const reg=await navigator.serviceWorker.ready;
      let sub=await reg.pushManager.getSubscription();
      if(sub&&localStorage.getItem(setting)!==uid){await sub.unsubscribe();sub=null}
      if(!sub)sub=await reg.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:publicKey});
      if(!localStorage.getItem('mc-push-id'))localStorage.setItem('mc-push-id',crypto.randomUUID());
      await setDoc(device(uid),{endpoint:sub.endpoint});
      localStorage.setItem(setting,uid);set(true);
    }catch{fail('Төхөөрөмжийн мэдэгдлийг тохируулж чадсангүй. Хөтчийн зөвшөөрлөө шалгана уу.')}
    finally{wait(false)}
  }
  return <View style={{gap:8}}>
    {enabled?<Pressable accessibilityRole="button" disabled={busy} onPress={toggle} style={{padding:13,backgroundColor:'#e0efe9',borderRadius:12}}>
      <Text style={{textAlign:'center',fontWeight:'700',color:'#10604d'}}>{busy?'Түр хүлээнэ үү…':active?'Энэ төхөөрөмжийн мэдэгдлийг хаах':'Энэ төхөөрөмж дээр мэдэгдэл авах'}</Text>
    </Pressable>:<Text>Мэдэгдэл авахын тулд дэмждэг хөтөч ашиглана уу. iPhone дээр Safari → Share → Add to Home Screen гэж сонгоод нүүр дэлгэцээс нээнэ үү.</Text>}
    {!!error&&<Text>{error}</Text>}
  </View>;
}
