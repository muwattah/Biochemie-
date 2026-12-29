const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),os=require('node:os'),vm=require('node:vm');
const {webcrypto}=require('node:crypto'),{spawnSync}=require('node:child_process');
const root=path.join(__dirname,'../dist');
const gateSource=fs.readFileSync(path.join(root,'gate.js'),'utf8');
const html=fs.readFileSync(path.join(root,'index.html'),'utf8');
const manifest=JSON.parse(fs.readFileSync(path.join(root,'protected-course-v2.json'),'utf8'));
const G=require('../dist/gate.js');
(async()=>{
 assert(html.includes('id="accessGate"'));assert(html.includes('id="atlasApp" hidden inert'));
 assert(html.includes('id="accessCode" name="accessCode" type="password"'));
 assert(html.includes('src="gate.js?'));assert(!/<script[^>]+src="(?:course|anchors|app)\.js/.test(html));
 assert(html.includes('Content-Security-Policy'));assert(html.includes('noindex, nofollow, noarchive'));
 for(const f of ['course.js','anchors.js','app.js'])assert(!fs.existsSync(path.join(root,f)));
 G.checkManifest(manifest);assert.equal(manifest.iterations,1200000);
 assert.throws(()=>G.checkManifest({...manifest,iterations:1}));
 assert.equal(await G.decryptBundle('',manifest,webcrypto),null);
 assert.equal(await G.decryptBundle('wrong',manifest,webcrypto),null);
 let n={count:0,level:0,until:0};
 for(let i=0;i<5;i++)n=G.newAttempt(n,100);
 assert.equal(n.until,100+G.WAIT_MS);assert.equal(G.newAttempt(n,n.until+1).count,1);
 for(let i=0;i<5;i++)n=G.newAttempt({...n,until:0,count:i},100000);
 assert(n.until<=100000+G.MAX_WAIT_MS);
 const correct=process.env.ATLAS_TEST_CODE;
 if(correct){
  assert(!gateSource.includes(correct));assert(!JSON.stringify(manifest).includes(correct));
  const result=await G.decryptBundle(correct,manifest,webcrypto);
  assert(result);assert.deepEqual(result.map(x=>x.name),['course.js','anchors.js','app.js']);
  const tampered=Buffer.from(manifest.ciphertext,'base64');tampered[tampered.length-1]^=1;
  assert.equal(await G.decryptBundle(correct,{...manifest,ciphertext:tampered.toString('base64')},webcrypto),null);
  const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'atlas-gate-'));
  try{
   for(const s of result){
    fs.writeFileSync(path.join(tmp,s.name),s.source);
    if(process.env.ATLAS_ORIGINAL_SOURCE_DIR)assert.equal(s.source,fs.readFileSync(path.join(process.env.ATLAS_ORIGINAL_SOURCE_DIR,s.name),'utf8'));
   }
   for(const file of ['validate.cjs','retest.cjs']){
    const test=spawnSync(process.execPath,[path.join(__dirname,file)],{env:{...process.env,ATLAS_TEST_SOURCE_DIR:tmp},encoding:'utf8'});
    assert.equal(test.status,0,test.stderr);console.log(test.stdout.trim());
   }
  }finally{fs.rmSync(tmp,{recursive:true,force:true});}
  // Real form handler in a lightweight DOM, actual crypto and decrypted script execution.
  const nodes=new Map(),storage=new Map(),blobs=new Map(),added=[],listeners={},windowListeners={};
  const el=id=>({id,hidden:id==='atlasApp',inert:id==='atlasApp',value:'',type:'password',textContent:'',innerHTML:'',disabled:false,attrs:{},events:{},classList:{add(){},remove(){},toggle(){}},addEventListener(type,fn){this.events[type]=fn},setAttribute(k,v){this.attrs[k]=v},focus(){},scrollIntoView(){},remove(){},close(){}});
  const get=id=>{if(!nodes.has(id))nodes.set(id,el(id));return nodes.get(id)};
  let reloads=0,now=1000000,timerCount=0;
  class Clock extends Date{static now(){return now;}}
  class MockURL extends URL{
   static createObjectURL(blob){const url='blob:mock/'+blobs.size+'-'+added.length;blobs.set(url,blob);return url;}
   static revokeObjectURL(url){blobs.delete(url);}
  }
  const bucket={getItem:k=>storage.get(k)||null,setItem:(k,v)=>storage.set(k,v),removeItem:k=>storage.delete(k)};
  storage.set('biochemie-atlas-open-2026-27-v1','true');
  const document={getElementById:get,querySelector:s=>get(s.slice(1)),querySelectorAll:()=>[],addEventListener:(type,fn)=>listeners[type]=fn,
   currentScript:{src:'https://example.test/dist/gate.js?v=test'},createElement:()=>el('script'),
   body:{classList:{add(){},remove(){}},async appendChild(e){
    try{const source=await blobs.get(e.src).text();added.push(source);vm.runInContext(source,context);e.onload();}catch(err){console.error(err);e.onerror();}
   }}};
  const context=vm.createContext({document,URL:MockURL,Blob,TextEncoder,TextDecoder,Uint8Array,atob,crypto:webcrypto,Date:Clock,
    sessionStorage:bucket,localStorage:bucket,fetch:async()=>({ok:true,json:async()=>manifest}),
    setTimeout:()=>++timerCount,clearTimeout(){},window:{addEventListener:(k,fn)=>windowListeners[k]=fn,scrollTo(){},location:{reload(){reloads++}}},location:{hash:''},console});
  vm.runInContext(gateSource,context);
  assert.equal(get('atlasApp').hidden,true);assert.equal(added.length,0);
  assert(!storage.has('biochemie-atlas-open-2026-27-v1'));
  get('accessCode').value='wrong';
  await get('accessForm').events.submit({preventDefault(){}});
  assert.equal(get('atlasApp').hidden,true);assert.match(get('accessMessage').textContent,/Onjuiste code/);assert.equal(added.length,0);
  get('accessCode').value=correct;
  await get('accessForm').events.submit({preventDefault(){}});
  assert.equal(get('atlasApp').hidden,false);assert.equal(get('accessGate').hidden,true);
  assert.equal(added.length,3);assert.equal(get('main').innerHTML.length>100,true);
  assert.equal(get('accessCode').value,'');
  assert(!Array.from(storage.values()).some(s=>s.includes(correct)));
  now+=G.IDLE_MS+1;listeners.pointerdown();
  assert.equal(get('atlasApp').hidden,true);assert.equal(get('accessGate').hidden,false);assert.equal(reloads,1);
  console.log('PASS — onjuiste code en manipulatie afgewezen, correcte code opent echte cursus, inactiviteit vergrendelt');
 }
 console.log('PASS — toegangsscherm, versleutelde bundel, foutpogingen en tijdelijke blokkade');
})().catch(err=>{console.error(err);process.exitCode=1;});
