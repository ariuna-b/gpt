const {JSDOM,VirtualConsole}=require('jsdom'),assert=require('node:assert');
const html=require('fs').readFileSync(process.argv[2],'utf8');
async function test(manager){
const vc=new VirtualConsole();vc.on('jsdomError',e=>console.error(e.message,e.cause?.stack?.slice(0,400)));
const dom=new JSDOM(html,{virtualConsole:vc,url:'http://localhost/'+(manager?'#manager':''),runScripts:'dangerously',pretendToBeVisual:true,beforeParse(w){Object.assign(w,{TextEncoder,TextDecoder,fetch,Headers,Response,Request,ReadableStream,ResizeObserver:class{observe(){}unobserve(){}disconnect(){}}})}});
const d=dom.window.document,wait=()=>new Promise(r=>setTimeout(r,170));
async function click(label){const node=[...d.querySelectorAll('div')].find(n=>n.textContent===label&&!n.childElementCount);assert(node,label);node.click();await wait()}
await wait();console.log(d.body.firstElementChild.textContent.slice(0,180));
await click('Ирц');console.log(d.body.firstElementChild.textContent.slice(0,180));assert(!d.body.textContent.includes('Радиус (м)'));
assert(!d.body.firstElementChild.textContent.includes('радиус'));
await click('Ирлээ');assert(d.body.firstElementChild.textContent.includes('Явлаа'));
await click('Явлаа');await click('Цаг бүртгэл ↑');assert(d.body.firstElementChild.textContent.includes('Долоо хоногийн ирц'));
await click('Байгууллага');assert.equal(d.body.firstElementChild.textContent.includes('Дэлгүүрийн тохиргоо'),manager);
if(manager){await click('Дэлгүүрийн тохиргоо');assert(d.body.innerHTML.includes('Зөвшөөрөгдсөн радиус'))}
dom.window.close()
}
test(false).then(()=>test(true)).then(()=>process.exit(0)).catch(e=>{console.error(e.message);process.exit(1)})
