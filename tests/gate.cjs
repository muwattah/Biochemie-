const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const {webcrypto}=require('node:crypto');
const root=path.join(__dirname,'../dist');
const gateSource=fs.readFileSync(path.join(root,'gate.js'),'utf8');
const html=fs.readFileSync(path.join(root,'index.html'),'utf8');
const G=require('../dist/gate.js');
(async()=>{
 assert(html.includes('id="accessGate"'));assert(html.includes('id="atlasApp" hidden inert'));
 assert(html.includes('id="accessCode" name="accessCode" type="password"'));
 assert(html.includes('src="gate.js?'));assert(!/<script[^>]+src="(?:course|anchors|app)\.js/.test(html));
 assert.equal(await G.verifyCode(''),false);assert.equal(await G.verifyCode('wrong'),false);
 assert.equal(await G.verifyCode('x'.repeat(129)),false);
 const n=G.newAttempt({count:G.MAX_ATTEMPTS-1,until:0},100);
 assert.equal(n.until,100+G.WAIT_MS);assert.equal(G.newAttempt(n,n.until+1).count,1);
 const correct=process.env.ATLAS_TEST_CODE;
 if(correct){
  assert(!gateSource.includes(correct));assert.equal(await G.verifyCode(correct,webcrypto),true);
  assert.equal(await G.verifyCode(correct.toLowerCase(),webcrypto),false);
  assert.equal(await G.verifyCode(correct+' ',webcrypto),false);
  // Real form handler in a lightweight DOM, with the actual cryptographic check.
  const nodes=new Map(),storage=new Map(),added=[];
  const el=id=>({id,hidden:id==='atlasApp',inert:id==='atlasApp',value:'',type:'password',textContent:'',disabled:false,attrs:{},events:{},classList:{add(){},remove(){},toggle(){}},addEventListener(type,fn){this.events[type]=fn},setAttribute(k,v){this.attrs[k]=v},focus(){},scrollIntoView(){},remove(){}});
  const get=id=>{if(!nodes.has(id))nodes.set(id,el(id));return nodes.get(id)};
  let reloads=0;
  const document={getElementById:get,currentScript:{src:'https://example.test/dist/gate.js?v=test'},createElement:()=>el('script'),
   body:{classList:{add(){},remove(){}},appendChild(e){added.push(e.src);e.onload();}}};
  const context=vm.createContext({document,URL,TextEncoder,Uint8Array,crypto:webcrypto,Date,
    sessionStorage:{getItem:k=>storage.get(k)||null,setItem:(k,v)=>storage.set(k,v),removeItem:k=>storage.delete(k)},
    setTimeout:()=>0,clearTimeout(){},window:{scrollTo(){},location:{reload(){reloads++}}},location:{hash:''}});
  vm.runInContext(gateSource,context);
  assert.equal(get('atlasApp').hidden,true);assert.equal(added.length,0);
  get('accessCode').value='wrong';
  await get('accessForm').events.submit({preventDefault(){}});
  assert.equal(get('atlasApp').hidden,true);assert.match(get('accessMessage').textContent,/Onjuiste code/);assert.equal(added.length,0);
  get('accessCode').value=correct;
  await get('accessForm').events.submit({preventDefault(){}});
  assert.equal(get('atlasApp').hidden,false);assert.equal(get('accessGate').hidden,true);
  assert.equal(added.length,3);assert(added[0].includes('course.js'));assert(added[1].includes('anchors.js'));assert(added[2].includes('app.js'));
  assert.equal(get('accessCode').value,'');
  assert(!Array.from(storage.values()).includes(correct));
  get('accessLock').events.click();
  assert.equal(get('atlasApp').hidden,true);assert.equal(get('accessGate').hidden,false);assert.equal(reloads,1);
  console.log('PASS — onjuiste code afgewezen, juiste code opent cursus, scripts pas geladen na toegang, vergrendeling herlaadt');
 }
 console.log('PASS — toegangsscherm, wachtwoordveld, foutpogingen en tijdelijke blokkade');
})().catch(err=>{console.error(err);process.exitCode=1;});
