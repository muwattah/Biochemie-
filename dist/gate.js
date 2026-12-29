/* Lightweight client-side study access gate. Static Pages is not private hosting. */
(function(root){
  'use strict';
  const VERSION='2026-27-v1';
  const RELEASE='access-20261230';
  const SALT='36f4f008a7f9eb55b2e0fd28454038d3';
  const EXPECTED='0c69dd48639e76a88d07eb5df8b3f6e78255155be05ddfa4b39deb493f71086e';
  const ITERATIONS=210000;
  const SESSION_KEY='biochemie-atlas-open-'+VERSION;
  const ATTEMPT_KEY='biochemie-atlas-attempts-'+VERSION;
  const MAX_ATTEMPTS=5,WAIT_MS=30000;
  const unhex=hex=>Uint8Array.from(hex.match(/../g),x=>parseInt(x,16));
  async function verifyCode(code,cryptoProvider=root.crypto){
    if(typeof code!=='string'||code.length>128||!cryptoProvider?.subtle)return false;
    const key=await cryptoProvider.subtle.importKey('raw',new TextEncoder().encode(code),'PBKDF2',false,['deriveBits']);
    const bits=new Uint8Array(await cryptoProvider.subtle.deriveBits({name:'PBKDF2',hash:'SHA-256',salt:unhex(SALT),iterations:ITERATIONS},key,256));
    const expected=unhex(EXPECTED);let different=0;
    for(let i=0;i<expected.length;i++)different|=bits[i]^expected[i];
    return different===0;
  }
  function newAttempt(state,now=Date.now()){
    const n=(state.until&&state.until<=now)?0:(Number(state.count)||0);
    const count=Math.max(0,n)+1;
    return count>=MAX_ATTEMPTS?{count,until:now+WAIT_MS}:{count,until:0};
  }
  if(typeof module!=='undefined')module.exports={verifyCode,newAttempt,MAX_ATTEMPTS,WAIT_MS};
  if(typeof document==='undefined')return;
  const q=id=>document.getElementById(id);
  const gate=q('accessGate'),app=q('atlasApp'),form=q('accessForm'),input=q('accessCode'),submit=q('accessSubmit'),message=q('accessMessage'),toggle=q('accessToggle');
  if(!gate||!app||!form)return;
  // Resolve the asset path relative to gate.js, so both root and dist/index.html work.
  const base=new URL('.',document.currentScript.src);
  const loaded=new Set();
  let ready=false,busy=false,timer=null,attemptMemory={count:0,until:0},sessionMemory=false;
  function readSession(){
    try{return sessionStorage.getItem(SESSION_KEY)==='yes';}catch{return sessionMemory;}
  }
  function setSession(value){
    sessionMemory=value;
    try{if(value)sessionStorage.setItem(SESSION_KEY,'yes');else sessionStorage.removeItem(SESSION_KEY);}catch{}
  }
  function readAttempts(){
    try{
      const data=JSON.parse(sessionStorage.getItem(ATTEMPT_KEY)||'null');
      return data&&Number.isFinite(data.count)&&Number.isFinite(data.until)?data:attemptMemory;
    }catch{return attemptMemory;}
  }
  function saveAttempts(state){
    attemptMemory=state;
    try{sessionStorage.setItem(ATTEMPT_KEY,JSON.stringify(state));}catch{}
  }
  function resetAttempts(){saveAttempts({count:0,until:0});}
  function showMessage(text,error=false){
    message.textContent=text;message.classList.toggle('access-error',error);
    input.setAttribute('aria-invalid',error?'true':'false');
  }
  function updateWait(){
    clearTimeout(timer);
    const state=readAttempts(),left=Math.ceil((state.until-Date.now())/1000);
    if(left>0){
      submit.disabled=true;
      showMessage('Te veel pogingen. Probeer over '+left+' seconden opnieuw.',true);
      timer=setTimeout(updateWait,1000);
      return true;
    }
    if(state.until){resetAttempts();showMessage('Je kunt het opnieuw proberen.');}
    submit.disabled=busy;
    return false;
  }
  async function loadStudyScripts(){
    for(const name of ['course.js','anchors.js','app.js']){
      if(loaded.has(name))continue;
      await new Promise((resolve,reject)=>{
        const el=document.createElement('script');
        el.src=new URL(name+'?v='+RELEASE,base).href;
        el.async=false;
        el.onload=()=>{loaded.add(name);resolve();};
        el.onerror=()=>{el.remove();reject(new Error('Cursusbestand kon niet laden.'));};
        document.body.appendChild(el);
      });
    }
    ready=true;
  }
  async function enter(){
    setSession(true);busy=true;submit.disabled=true;
    showMessage('De cursus wordt geladen…');
    try{
      // The course DOM stays hidden until all scripts are available.
      if(!ready)await loadStudyScripts();
      input.value='';
      gate.hidden=true;gate.inert=true;app.hidden=false;app.inert=false;
      document.body.classList.remove('access-locked');
      showMessage('');
      window.scrollTo(0,0);
      // Restore deep-link positioning after the previously hidden DOM becomes visible.
      const part=location.hash.match(/^#ch\/\d{2}\/(\d+)$/);
      if(part)document.getElementById('lesson-'+part[1])?.scrollIntoView({block:'start'});
    }catch{
      setSession(false);showMessage('De cursus kon niet laden. Probeer opnieuw.',true);
      input.focus();
    }finally{busy=false;updateWait();}
  }
  function lock(){
    setSession(false);app.hidden=true;app.inert=true;
    const search=q('searchDialog');if(search?.open)search.close();
    q('sidebar')?.classList.remove('open');
    gate.hidden=false;gate.inert=false;
    document.body.classList.add('access-locked');
    input.type='password';input.value='';toggle.textContent='Tonen';toggle.setAttribute('aria-pressed','false');
    showMessage('');updateWait();window.scrollTo(0,0);input.focus();
    // Discard the loaded course on lock, while keeping study progress in localStorage.
    window.location.reload();
  }
  toggle.addEventListener('click',()=>{
    const reveal=input.type==='password';input.type=reveal?'text':'password';
    toggle.textContent=reveal?'Verbergen':'Tonen';toggle.setAttribute('aria-pressed',String(reveal));input.focus();
  });
  form.addEventListener('submit',async e=>{
    e.preventDefault();if(busy||updateWait())return;
    if(!input.value){showMessage('Vul de toegangscode in.',true);input.focus();return;}
    busy=true;submit.disabled=true;showMessage('Code controleren…');
    try{
      const correct=await verifyCode(input.value);
      if(correct){resetAttempts();await enter();}
      else{
        const state=newAttempt(readAttempts());saveAttempts(state);input.value='';
        if(!state.until)showMessage('Onjuiste code. Probeer opnieuw.',true);
        input.focus();
      }
    }catch{showMessage('Codecontrole niet beschikbaar. Open de website via HTTPS in een recente browser.',true);}
    finally{busy=false;updateWait();}
  });
  q('accessLock').addEventListener('click',lock);
  if(readSession())enter();else updateWait();
})(typeof globalThis!=='undefined'?globalThis:this);
