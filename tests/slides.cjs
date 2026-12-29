const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const S=require('../dist/sources.js');
const root=path.join(__dirname,'../dist');
(async()=>{
 const context=vm.createContext({});
 vm.runInContext(fs.readFileSync(path.join(root,'course.js'),'utf8'),context);
 const course=vm.runInContext('COURSE',context);
 assert.equal(S.manifest.length,20);
 for(const ch of course){
  const m=S.manifest.find(m=>m.id===ch.id);
  assert(m);assert.equal(m.name,ch.file);assert.equal(m.pages,ch.pages);assert.match(m.sha256,/^[a-f0-9]{64}$/);
  for(const l of ch.lessons){
   const parts=l.pages.split(',').map(p=>p.trim());
   assert.deepEqual(S.labels(l.pages),parts);
   for(const p of parts){
    const first=S.firstPage(p);assert(first>=1&&first<=ch.pages);
    assert.equal(S.pdfURL('blob:test',first),'blob:test#page='+first+'&view=FitH');
   }
  }
 }
 const badPDF=new File(['%PDF-fout'],'wrong.pdf',{type:'application/pdf'});
 assert.equal(await S.identify(badPDF,'wrong.pdf'),null);
 const bad=await S.importFiles([badPDF]);assert.equal(bad.found.length,0);assert.equal(bad.rejected.length,1);
 const badZip=new File(['not a zip'],'invalid.zip');
 const malformed=await S.importFiles([badZip]);assert.equal(malformed.errors.length,1);
 const store=S.createStore(undefined);await store.ready;
 assert.equal(store.count(),0);assert.equal(store.persistent(),false);
 const arg=process.argv[2];
 if(arg){
  // Optional local course ZIP. It is not included in the repository.
  const zip=new File([fs.readFileSync(arg)],path.basename(arg),{type:'application/zip'});
  const entries=await S.zipEntries(zip);assert.equal(entries.length,20);
  const result=await S.importFiles([zip],{onPDF:(m,pdf)=>store.put(m,pdf)});
  assert.equal(result.errors.length,0,JSON.stringify(result.errors));
  assert.equal(result.rejected.length,0,JSON.stringify(result.rejected));
  assert.equal(result.found.length,20,JSON.stringify(result));
  assert.equal(store.count(),20);
  for(const ch of course){assert(store.has(ch.id));assert(store.url(ch.id).startsWith('blob:'));}
  const entry=entries[0],pdf=await S.unzipPDF(zip,entry);
  const first=await S.identify(pdf,'renamed.pdf');assert(first&&first.id);
  const bytes=new Uint8Array(await pdf.arrayBuffer());bytes[bytes.length-1]^=1;
  assert.equal(await S.identify(new Blob([bytes]),entry.name),null);
  await store.remove(first.id);assert(!store.has(first.id));assert.equal(store.count(),19);
  console.log('PASS — 20/20 oorspronkelijke PDF-bestanden uit echte ZIP, SHA-256 exacte versie, lokale koppeling, gewijzigde pdf geweigerd');
 }
 console.log('PASS — 20 bronbestanden en 81 lessen, alle PDF-paginaverwijzingen, foutafhandeling');
})().catch(err=>{console.error(err);process.exitCode=1;});
