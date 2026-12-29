/* Local-only course slide access. No uploads, APIs, telemetry or network requests. */
(function(root){
  'use strict';
  const manifest=typeof SOURCE_FILES!=='undefined'?SOURCE_FILES:typeof require==='function'?require('./source-files.js'):[];
  const bySize=new Map(manifest.map(m=>[m.bytes,m]));
  const byHash=new Map(manifest.map(m=>[m.sha256,m]));
  const maxPDF=Math.max(...manifest.map(m=>m.bytes));
  const maxZip=150*1024*1024;
  const normalize=s=>String(s).normalize('NFC').replace(/\\/g,'/').split('/').pop().toLowerCase();
  const byName=new Map(manifest.map(m=>[normalize(m.name),m]));
  const labels=ref=>String(ref??'').split(';')[0].split(',').map(p=>p.trim()).filter(p=>/^\d+(?:[–-]\d+)?$/.test(p));
  const firstPage=ref=>Number(String(ref).match(/^\d+/)?.[0]||1);
  function pdfURL(url,page){return url+'#page='+Math.max(1,Number(page)||1)+'&view=FitH';}
  async function digest(blob){
    const value=await crypto.subtle.digest('SHA-256',await blob.arrayBuffer());
    return Array.from(new Uint8Array(value),x=>x.toString(16).padStart(2,'0')).join('');
  }
  async function identify(blob,name){
    if(blob.size>maxPDF||!bySize.has(blob.size))return null;
    const header=await blob.slice(0,5).text();
    if(header!=='%PDF-')return null;
    const match=byHash.get(await digest(blob));
    return match&&match.bytes===blob.size?match:null;
  }
  async function zipEntries(blob){
    if(blob.size>maxZip)throw new Error('ZIP is te groot (maximaal 150 MB). Kies de pdf’s afzonderlijk.');
    const tailOffset=Math.max(0,blob.size-65557);
    const tail=new DataView(await blob.slice(tailOffset).arrayBuffer());
    let eocd=-1;
    for(let i=tail.byteLength-22;i>=0;i--){
      if(tail.getUint32(i,true)===0x06054b50&&i+22+tail.getUint16(i+20,true)===tail.byteLength){eocd=i;break;}
    }
    if(eocd<0)throw new Error('Dit is geen leesbaar ZIP-bestand.');
    if(tail.getUint16(eocd+4,true)!==0||tail.getUint16(eocd+6,true)!==0)throw new Error('Meerledige ZIP-bestanden worden niet ondersteund.');
    const n=tail.getUint16(eocd+10,true),length=tail.getUint32(eocd+12,true),offset=tail.getUint32(eocd+16,true);
    if(n===65535||n>3000||length>8*1024*1024||offset+length>tailOffset+eocd)throw new Error('Deze ZIP-indeling wordt niet ondersteund. Kies de uitgepakte pdf’s.');
    const buffer=await blob.slice(offset,offset+length).arrayBuffer(),dv=new DataView(buffer);
    const entries=[];
    for(let i=0,pos=0;i<n;i++){
      if(pos+46>dv.byteLength||dv.getUint32(pos,true)!==0x02014b50)throw new Error('ZIP-inhoud is beschadigd.');
      const flags=dv.getUint16(pos+8,true),method=dv.getUint16(pos+10,true),compressed=dv.getUint32(pos+20,true),size=dv.getUint32(pos+24,true);
      const nl=dv.getUint16(pos+28,true),xl=dv.getUint16(pos+30,true),cl=dv.getUint16(pos+32,true),entryOffset=dv.getUint32(pos+42,true);
      if(pos+46+nl+xl+cl>dv.byteLength)throw new Error('ZIP-inhoud is onvolledig.');
      const name=new TextDecoder('utf-8').decode(new Uint8Array(buffer,pos+46,nl));
      pos+=46+nl+xl+cl;
      if(!/\.pdf$/i.test(name)||name.startsWith('__MACOSX/')||normalize(name).startsWith('._'))continue;
      entries.push({name,flags,method,compressed,size,offset:entryOffset});
    }
    return entries;
  }
  async function unzipPDF(zip,entry){
    if(!bySize.has(entry.size)||entry.size>maxPDF)return null;
    if(entry.flags&1)throw new Error('Een pdf in deze ZIP is beveiligd. Kies het uitgepakte bestand.');
    if(entry.offset+30>zip.size)throw new Error('ZIP-inhoud is beschadigd.');
    const header=new DataView(await zip.slice(entry.offset,entry.offset+30).arrayBuffer());
    if(header.getUint32(0,true)!==0x04034b50)throw new Error('ZIP-inhoud is beschadigd.');
    const start=entry.offset+30+header.getUint16(26,true)+header.getUint16(28,true);
    if(start+entry.compressed>zip.size)throw new Error('ZIP-inhoud is onvolledig.');
    const data=zip.slice(start,start+entry.compressed);
    if(entry.method===0){
      if(data.size!==entry.size)throw new Error('Onjuiste bestandsgrootte in ZIP.');
      return new Blob([data],{type:'application/pdf'});
    }
    if(entry.method!==8||typeof DecompressionStream!=='function')throw new Error('Deze browser kan de ZIP niet uitpakken. Kies de uitgepakte pdf’s.');
    let decompressor;
    try{decompressor=new DecompressionStream('deflate-raw');}
    catch{throw new Error('Deze browser kan de ZIP niet uitpakken. Kies de uitgepakte pdf’s.');}
    const reader=data.stream().pipeThrough(decompressor).getReader();
    const parts=[];let total=0;
    try{
      while(true){
        const {done,value}=await reader.read();if(done)break;
        total+=value.byteLength;
        if(total>entry.size){await reader.cancel();throw new Error('ZIP-inhoud heeft een onjuiste bestandsgrootte.');}
        parts.push(value);
      }
    }finally{reader.releaseLock();}
    if(total!==entry.size)throw new Error('ZIP-inhoud is onvolledig.');
    return new Blob(parts,{type:'application/pdf'});
  }
  async function importFiles(files,{onPDF=async()=>{},onProgress=()=>{}}={}){
    const found=new Set(), rejected=[], errors=[];
    async function process(pdf,name){
      onProgress(name);
      const m=await identify(pdf,name);
      if(!m){rejected.push(name);return false}
      if(found.has(m.id))return true;
      // Use fixed, expected manifest names. The uploaded filename is never injected into markup.
      await onPDF(m,new Blob([pdf],{type:'application/pdf'}));found.add(m.id);return true;
    }
    for(const file of files){
      try{
        if(/\.zip$/i.test(file.name)){
          const entries=await zipEntries(file);
          for(const e of entries){
            try{
              const pdf=await unzipPDF(file,e);
              if(pdf)await process(pdf,e.name);else if(byName.has(normalize(e.name)))rejected.push(e.name);
            }catch(err){errors.push({file:e.name,message:err.message});}
          }
        }else if(/\.pdf$/i.test(file.name)){
          if(bySize.has(file.size))await process(file,file.name);else rejected.push(file.name);
        }else rejected.push(file.name);
      }catch(err){errors.push({file:file.name,message:err.message});}
    }
    return {found:[...found],rejected,errors};
  }
  function createStore(indexedDBProvider){
    if(arguments.length===0)try{indexedDBProvider=root.indexedDB;}catch{}
    const memory=new Map(),urls=new Map();
    let db=null,persistent=false;
    const ready=(async()=>{
      if(!indexedDBProvider)return;
      try{
        db=await new Promise((resolve,reject)=>{
          const request=indexedDBProvider.open('biochemie-atlas-slides-v1',1);
          request.onupgradeneeded=()=>request.result.createObjectStore('pdfs',{keyPath:'id'});
          request.onsuccess=()=>resolve(request.result);request.onerror=()=>reject(request.error);request.onblocked=()=>reject(new Error('Opslag geblokkeerd.'));
        });
        const rows=await request('readonly',s=>s.getAll());
        for(const row of rows){
          const m=manifest.find(x=>x.id===row.id);
          if(m&&m.sha256===row.sha256&&row.pdf instanceof Blob&&row.pdf.size===m.bytes)memory.set(m.id,row.pdf);
        }
        persistent=true;
        db.onversionchange=()=>{db.close();db=null;persistent=false;};
      }catch{if(db)db.close();db=null;persistent=false;}
    })();
    function request(mode,make){
      return new Promise((resolve,reject)=>{
        const tx=db.transaction('pdfs',mode);let value;
        const req=make(tx.objectStore('pdfs'));
        req.onsuccess=()=>{value=req.result};
        tx.oncomplete=()=>resolve(value);tx.onerror=()=>reject(tx.error);tx.onabort=()=>reject(tx.error||new Error('Opslag onderbroken.'));
      });
    }
    async function put(m,pdf){
      await ready;
      if(urls.has(m.id)){URL.revokeObjectURL(urls.get(m.id));urls.delete(m.id);}
      memory.set(m.id,pdf);
      if(db)try{await request('readwrite',s=>s.put({id:m.id,sha256:m.sha256,pdf}));}catch{persistent=false}
    }
    async function remove(id){
      await ready;
      if(db)await request('readwrite',s=>s.delete(id));
      memory.delete(id);
      if(urls.has(id)){URL.revokeObjectURL(urls.get(id));urls.delete(id);}
    }
    function url(id){
      if(!memory.has(id))return null;
      if(!urls.has(id))urls.set(id,URL.createObjectURL(memory.get(id)));
      return urls.get(id);
    }
    return {ready,has:id=>memory.has(id),count:()=>memory.size,persistent:()=>persistent,put,remove,url};
  }
  const api={manifest,labels,firstPage,pdfURL,identify,zipEntries,unzipPDF,importFiles,createStore};
  if(typeof module!=='undefined')module.exports=api;
  root.AtlasSources=api;
})(typeof globalThis!=='undefined'?globalThis:this);
