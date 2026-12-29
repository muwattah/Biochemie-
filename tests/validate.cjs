const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),path=require('node:path');
const root=path.join(__dirname,'../dist');const nodes=new Map();
const el=()=>({innerHTML:'',textContent:'',value:'',classList:{remove(){},toggle(){}},addEventListener(){},showModal(){},close(){},focus(){},scrollIntoView(){}});
const document={querySelector:s=>{if(!nodes.has(s))nodes.set(s,el());return nodes.get(s)},querySelectorAll:()=>[],addEventListener(){}};
const context=vm.createContext({document,location:{hash:''},window:{addEventListener(){},scrollTo(){},scrollY:0},localStorage:{getItem(){return null},setItem(){}},setTimeout(){},console});
for(const f of ['course.js','source-files.js','sources.js','source-ui.js','anchors.js','app.js'])vm.runInContext(fs.readFileSync(path.join(root,f),'utf8'),context,{filename:f});
const run=code=>vm.runInContext(code,context);
const result=run('({chapters:COURSE.length,lessons:flat.length,pages:COURSE.reduce((a,c)=>a+c.pages,0),anchors:Object.keys(ANCHORS).length,bad:flat.filter(l=>!l.title||!l.body||!l.question||!l.answer||l.wrong.length!==2||new Set([l.answer,...l.wrong]).size!==3||!l.pages).length,keys:new Set(flat.map(l=>l.key)).size})');
assert.equal(result.chapters,20);assert.equal(result.lessons,81);assert.equal(result.pages,875);assert.equal(result.keys,81);assert.equal(result.anchors,20);assert.equal(result.bad,0);
for(const id of run('COURSE.map(c=>c.id)')){run('location.hash="#ch/'+id+'";render()');let html=nodes.get('#main').innerHTML;assert(html.includes('Examenanker'));assert(html.includes('Cursusbron'));assert(html.includes('Kennischeck'));}
for(const r of ['overview','map','flash','exam','cases','sources']){run('location.hash="#'+r+'";render()');assert(nodes.get('#main').innerHTML.length>100);}
run('location.hash="#flash";flipped=true;render()');assert(nodes.get('#main').innerHTML.includes('Antwoord'));
run('exam={list:flat.slice(0,10),options:flat.slice(0,10).map(opts),responses:flat.slice(0,10).map(l=>l.answer),i:10};location.hash="#exam";render()');assert(nodes.get('#main').innerHTML.includes('10/10'));
run('completed.add(flat[0].key);location.hash="#ch/01";render()');assert(nodes.get('#main').innerHTML.includes('✓ Afgerond'));
document.querySelector('#query').value='glutathion';run('search()');assert(nodes.get('#results').innerHTML.includes('glutathion')||nodes.get('#results').innerHTML.includes('Bescherming'));
console.log('PASS',result,'— alle 20 hoofdstukroutes, 6 navigatiemodi, flashcard, toetsresultaat, voortgang, zoeken');
assert.equal(run('pathways.length'),9);
assert.equal(run('caseRefs.length'),run('cases.length'));
assert.equal(run('pathways.every(p=>p.length===4&&p[3].includes("dia")&&p[2].every(n=>COURSE.some(ch=>"ch/"+ch.id===n[1])))'),true);
run('location.hash="#map";render()');assert.equal((nodes.get('#main').innerHTML.match(/Cursusbron • H/g)||[]).length,10);
run('location.hash="#cases";render()');assert.equal((nodes.get('#main').innerHTML.match(/Cursusbron • H/g)||[]).length,8);
run('location.hash="#sources";render()');assert(nodes.get('#main').innerHTML.includes('Inhoudelijke controle'));
for(const l of run('flat.map(({pages,ch})=>({pages,id:ch.id,max:ch.pages}))')){
  for(const part of l.pages.split(',').map(p=>p.trim())){
    const m=part.match(/^(\d+)(?:–(\d+))?$/);assert(m,'Ongeldige dia-verwijzing: '+l.id+' '+part);
    const lo=Number(m[1]),hi=Number(m[2]||m[1]);assert(lo>=1&&lo<=hi&&hi<=l.max,'Dia buiten document: '+l.id+' '+part);
  }
}
console.log('PASS — geldige lesverwijzingen, 9 schema’s + geïntegreerde tabel, 8 casussen met bronverwijzing');
for(const id of run('COURSE.map(c=>c.id)')){
  run('location.hash="#ch/'+id+'";render()');
  const html=nodes.get('#main').innerHTML;
  assert(html.includes('data-slide-id="'+id+'" data-slide-page="1"'));
  for(const l of run('COURSE.find(c=>c.id==="'+id+'").lessons')){
    for(const segment of l.pages.split(',').map(x=>x.trim())){
      const n=Number(segment.match(/^\d+/)[0]);
      assert(html.includes('data-slide-id="'+id+'" data-slide-page="'+n+'"'),'Missing slide link H'+id+' dia '+n);
    }
  }
}
run('location.hash="#sources";render()');assert(nodes.get('#main').innerHTML.includes('PDF’s of ZIP koppelen'));assert.equal((nodes.get('#main').innerHTML.match(/data-slide-id=/g)||[]).length,20);
console.log('PASS — hoofdstukknoppen, alle lesverwijzingen en 20 bronknoppen');
