const origin='https://mc-time-mn-4826.web.app';
const headers={'Access-Control-Allow-Origin':origin,'Access-Control-Allow-Headers':'Authorization, Content-Type','Access-Control-Allow-Methods':'POST, OPTIONS'};
const reply=(body,status=200)=>Response.json(body,{status,headers});
const encode=bytes=>btoa(String.fromCharCode(...bytes)).replaceAll('+','-').replaceAll('/','_').replace(/=+$/,'');
const utf8=s=>new TextEncoder().encode(s);
const json64=data=>encode(utf8(JSON.stringify(data)));

async function deliver(endpoint,env){
  const url=new URL(endpoint);
  if(url.protocol!=='https:'||url.port||url.username||url.password||
    !/^(fcm\.googleapis\.com|updates\.push\.services\.mozilla\.com|([a-z0-9-]+\.)*push\.apple\.com|([a-z0-9-]+\.)*notify\.windows\.com)$/.test(url.hostname))return false;
  const jwk=JSON.parse(env.VAPID_PRIVATE);
  const key=await crypto.subtle.importKey('jwk',jwk,{name:'ECDSA',namedCurve:'P-256'},false,['sign']);
  const unsigned=json64({typ:'JWT',alg:'ES256'})+'.'+json64({aud:url.origin,exp:Math.floor(Date.now()/1000)+3600,sub:origin});
  const signature=await crypto.subtle.sign({name:'ECDSA',hash:'SHA-256'},key,utf8(unsigned));
  const jwt=unsigned+'.'+encode(new Uint8Array(signature));
  const response=await fetch(url,{method:'POST',redirect:'error',headers:{TTL:'3600',
    Authorization:'vapid t='+jwt+', k='+env.VAPID_PUBLIC}});
  return response.ok;
}

export default {
  async fetch(req,env){
    if(req.method==='OPTIONS')return new Response(null,{headers});
    if(req.method!=='POST'||req.headers.get('Origin')!==origin)return reply({},403);
    const token=req.headers.get('Authorization');
    if(!token?.startsWith('Bearer '))return reply({},401);
    const ids=(await req.json().catch(()=>null))?.ids;
    if(!Array.isArray(ids)||!ids.length||ids.length>10||!ids.every(id=>typeof id==='string'&&/^[a-zA-Z0-9_-]{1,128}$/.test(id)))return reply({},400);
    // Firestore checks the caller's manager status before returning any device URLs.
    const root='https://firestore.googleapis.com/v1/projects/mc-time-mn-4826/databases/(default)/documents/employees/';
    const lists=await Promise.all(ids.map(async id=>{
      const res=await fetch(root+id+'/pushDevices?pageSize=100',{headers:{Authorization:token}});
      if(!res.ok)return null;
      return (await res.json()).documents?.map(d=>d.fields.endpoint.stringValue)||[];
    }));
    if(lists.includes(null))return reply({},403);
    const devices=[...new Set(lists.flat())];
    const results=await Promise.allSettled(devices.map(d=>deliver(d,env)));
    return reply({accepted:results.filter(r=>r.value).length,devices:devices.length});
  }
};
