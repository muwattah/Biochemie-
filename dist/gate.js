/* Password-encrypted course bundle for static hosting. Earlier public commits remain public. */
(function(root){
  'use strict';
  const RELEASE='protected-20261230-v2';
  const AAD='BiochemieAtlas:2026-2027:protected:v2';
  const ITERATIONS=1200000,MAX_ATTEMPTS=5,WAIT_MS=60000,MAX_WAIT_MS=300000,IDLE_MS=20*60*1000;
  const ATTEMPT_KEY='biochemie-atlas-attempts-encrypted-v2';
  const NAMES=['course.js','anchors.js','app.js'];
  const b64=value=>Uint8Array.from(atob(value),c=>c.charCodeAt(0));
  function checkManifest(value){
    if(!value||value.version!==2||value.algorithm!=='AES-256-GCM'||value.kdf!=='PBKDF2-SHA-256'||value.iterations!==ITERATIONS||
       typeof value.salt!=='string'||value.salt.length!==44||typeof value.iv!=='string'||value.iv.length!==16||
       typeof value.ciphertext!=='string'||value.ciphertext.length>2e6)throw new Error('Ongeldig cursusbestand.');
    const salt=b64(value.salt),iv=b64(value.iv),ciphertext=b64(value.ciphertext);
    if(salt.length!==32||iv.length!==12||ciphertext.length<16)throw new Error('Ongeldig cursusbestand.');
    return {salt,iv,ciphertext};
  }
  async function decryptBundle(code,manifest,cryptoProvider=root.crypto){
    if(typeof code!=='string'||!code||code.length>128)return null;
    if(!cryptoProvider?.subtle)throw new Error('WebCrypto ontbreekt.');
    const {salt,iv,ciphertext}=checkManifest(manifest);
    const enc=new TextEncoder(),passwordBytes=enc.encode(code);
    let imported;
    try{imported=await cryptoProvider.subtle.importKey('raw',passwordBytes,'PBKDF2',false,['deriveKey']);}
    finally{passwordBytes.fill(0);}
    const key=await cryptoProvider.subtle.deriveKey({name:'PBKDF2',hash:'SHA-256',salt,iterations:ITERATIONS},imported,{name:'AES-GCM',length:256},false,['decrypt']);
    let clear;
    try{
      clear=new Uint8Array(await cryptoProvider.subtle.decrypt({name:'AES-GCM',iv,additionalData:enc.encode(AAD),tagLength:128},key,ciphertext));
    }catch(error){if(error?.name==='OperationError')return null;throw error;}
    try{
      const payload=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(clear));
      if(payload.version!==2||!Array.isArray(payload.scripts)||payload.scripts.length!==NAMES.length||payload.scripts.some((s,i)=>s.name!==NAMES[i]||typeof s.source!=='string'))throw new Error('Ongeldige cursusinhoud.');
      return payload.scripts;
    }finally{clear.fill(0);}
  }
  function newAttempt(state,now=Date.now()){
    const n=(state.until&&state.until<=now)?0:(Number(state.count)||0);
    const level=Math.min(4,Math.max(0,Number(state.level)||0));
    const count=Math.max(0,n)+1;
    return count>=MAX_ATTEMPTS?{count,level:Math.min(level+1,4),until:now+Math.min(MAX_WAIT_MS,WAIT_MS*2**level)}:{count,level,until:0};
  }
  if(typeof module!=='undefined')module.exports={decryptBundle,checkManifest,newAttempt,MAX_ATTEMPTS,WAIT_MS,MAX_WAIT_MS,ITERATIONS,IDLE_MS};
  if(typeof document==='undefined')return;
  const q=id=>document.getElementById(id);
  const gate=q('accessGate'),app=q('atlasApp'),form=q('accessForm'),input=q('accessCode'),submit=q('accessSubmit'),message=q('accessMessage'),toggle=q('accessToggle');
  if(!gate||!app||!form)return;
  const base=new URL('.',document.currentScript.src);
  let ready=false,busy=false,loadFailed=false,timer=null,idleTimer=null,lastActivity=0,attemptMemory={count:0,level:0,until:0},encrypted=null;
  function readAttempts(){
    try{
      const state=JSON.parse(localStorage.getItem(ATTEMPT_KEY)||'null');
      if(state&&Number.isFinite(state.count)&&Number.isFinite(state.level)&&Number.isFinite(state.until))
        return {count:Math.max(0,Math.min(MAX_ATTEMPTS,state.count)),level:Math.max(0,Math.min(4,state.level)),until:Math.min(Date.now()+MAX_WAIT_MS,Math.max(0,state.until))};
    }catch{}
    return attemptMemory;
  }
  function saveAttempts(state){
    attemptMemory=state;try{localStorage.setItem(ATTEMPT_KEY,JSON.stringify(state));}catch{}
  }
  function resetAttempts(){saveAttempts({count:0,level:0,until:0});}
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
      timer=setTimeout(updateWait,1000);return true;
    }
    if(state.until){saveAttempts({count:0,level:state.level,until:0});showMessage('Je kunt het opnieuw proberen.');}
    submit.disabled=busy||loadFailed;return false;
  }
  async function fetchBundle(){
    if(encrypted)return encrypted;
    const response=await fetch(new URL('protected-course-v2.json?v='+RELEASE,base),{cache:'no-store',credentials:'omit',referrerPolicy:'no-referrer'});
    if(!response.ok)throw new Error('Cursusbestand is niet beschikbaar.');
    const value=await response.json();checkManifest(value);
    encrypted=value;return value;
  }
  async function runScripts(scripts){
    for(const entry of scripts){
      const url=URL.createObjectURL(new Blob([entry.source],{type:'text/javascript'}));
      try{
        await new Promise((resolve,reject)=>{
          const el=document.createElement('script');
          el.src=url;el.async=false;
          el.onload=()=>{el.remove();resolve();};
          el.onerror=()=>{el.remove();reject(new Error('Cursusbestand kon niet laden.'));};
          document.body.appendChild(el);
        });
      }finally{URL.revokeObjectURL(url);entry.source='';}
    }
    if(!q('main')?.innerHTML.trim())throw new Error('Cursus kon niet worden weergegeven.');
    ready=true;
  }
  function scheduleLock(){
    if(!ready)return;
    clearTimeout(idleTimer);
    const left=IDLE_MS-(Date.now()-lastActivity);
    if(left<=0){lock();return;}
    idleTimer=setTimeout(scheduleLock,left);
  }
  function activity(){
    if(!ready)return;
    const now=Date.now();if(now-lastActivity>=IDLE_MS){lock();return;}
    // Update the timer at most once per second during continuous scrolling.
    if(now-lastActivity>=1000){lastActivity=now;scheduleLock();}
  }
  function lock(){
    ready=false;clearTimeout(idleTimer);
    app.hidden=true;app.inert=true;
    const search=q('searchDialog');if(search?.open)search.close();
    q('sidebar')?.classList.remove('open');
    gate.hidden=false;gate.inert=false;
    document.body.classList.add('access-locked');
    input.type='password';input.value='';
    // A reload discards decrypted content. Study progress remains in localStorage.
    window.location.reload();
  }
  async function enter(scripts){
    showMessage('De cursus wordt geopend…');
    try{
      await runScripts(scripts);
      input.value='';
      gate.hidden=true;gate.inert=true;app.hidden=false;app.inert=false;
      document.body.classList.remove('access-locked');showMessage('');
      window.scrollTo(0,0);
      const part=location.hash.match(/^#ch\/\d{2}\/(\d+)$/);
      if(part)document.getElementById('lesson-'+part[1])?.scrollIntoView({block:'start'});
      lastActivity=Date.now();scheduleLock();
    }catch{
      // Do not retry partially executed scripts in the same JavaScript context.
      loadFailed=true;app.hidden=true;app.inert=true;showMessage('De cursus kon niet volledig openen. Vernieuw de pagina en probeer opnieuw.',true);
    }finally{for(const entry of scripts)entry.source='';}
  }
  toggle.addEventListener('click',()=>{
    const reveal=input.type==='password';input.type=reveal?'text':'password';
    toggle.textContent=reveal?'Verbergen':'Tonen';toggle.setAttribute('aria-pressed',String(reveal));input.focus();
  });
  form.addEventListener('submit',async e=>{
    e.preventDefault();if(busy||loadFailed||updateWait())return;
    if(!input.value){showMessage('Vul de toegangscode in.',true);input.focus();return;}
    busy=true;submit.disabled=true;showMessage('Beveiligde cursus ontgrendelen…');
    let code=input.value;
    input.value='';input.type='password';toggle.textContent='Tonen';toggle.setAttribute('aria-pressed','false');
    try{
      const manifest=await fetchBundle();
      const scripts=await decryptBundle(code,manifest);
      code='';
      if(scripts){resetAttempts();await enter(scripts);}
      else{
        const state=newAttempt(readAttempts());saveAttempts(state);
        if(!state.until)showMessage('Onjuiste code. Probeer opnieuw.',true);
        input.focus();
      }
    }catch{showMessage('De beveiligde cursus is niet bereikbaar. Gebruik HTTPS in een recente browser en probeer opnieuw.',true);}
    finally{code='';busy=false;updateWait();}
  });
  q('accessLock').addEventListener('click',lock);
  for(const name of ['pointerdown','keydown','scroll','touchstart'])document.addEventListener(name,activity,{capture:true,passive:true});
  document.addEventListener('visibilitychange',()=>{if(ready)scheduleLock();});
  window.addEventListener('pagehide',()=>{if(ready){app.hidden=true;app.inert=true;}});
  window.addEventListener('pageshow',e=>{if(e.persisted&&ready)lock();});
  window.addEventListener('storage',e=>{if(e.key===ATTEMPT_KEY&&!ready)updateWait();});
  // Old versions cached a boolean session flag; never trust it, and remove it.
  try{sessionStorage.removeItem('biochemie-atlas-open-2026-27-v1');}catch{}
  updateWait();
})(typeof globalThis!=='undefined'?globalThis:this);
