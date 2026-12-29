const {JSDOM}=require('jsdom');
const w=new JSDOM('<div id="root"></div>',{url:'https://localhost/#manager',runScripts:'outside-only',pretendToBeVisual:true}).window;
Object.assign(w,{TextEncoder,TextDecoder,fetch,Headers,Response,Request,ReadableStream,ResizeObserver:class{observe(){}unobserve(){}disconnect(){}}});
const bundle=require('fs').readFileSync('dist/staff/staff.js','utf8');
w.staffFirebase={apiKey:'test',appId:'test',projectId:'test',authDomain:'test.firebaseapp.com'};
w.eval(bundle);
setTimeout(()=>{
  const assert=require('node:assert');
  assert.match(w.document.body.textContent,/Google-ээр нэвтрэх/);
  assert(!w.document.querySelector('input[type=password]'));
  w.close();
},750);
