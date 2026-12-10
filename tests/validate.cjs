const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),path=require('node:path');
const root=path.join(__dirname,'../dist');const nodes=new Map();
const el=()=>({innerHTML:'',textContent:'',value:'',classList:{remove(){},toggle(){}},addEventListener(){},showModal(){},close(){},focus(){},scrollIntoView(){}});
const document={querySelector:s=>{if(!nodes.has(s))nodes.set(s,el());return nodes.get(s)},querySelectorAll:()=>[],addEventListener(){}};
const context=vm.createContext({document,location:{hash:''},window:{addEventListener(){},scrollTo(){},scrollY:0},localStorage:{getItem(){return null},setItem(){}},setTimeout(){},console});
for(const f of ['course.js','anchors.js','app.js'])vm.runInContext(fs.readFileSync(path.join(root,f),'utf8'),context,{filename:f});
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
