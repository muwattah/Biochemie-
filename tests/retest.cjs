const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),path=require('node:path');
const root=path.join(__dirname,'../dist');
const nodes=new Map(), listeners={}, windowListeners={}, storage=new Map();
const el=()=>({innerHTML:'',textContent:'',value:'',classList:{remove(){},toggle(){}},addEventListener(){},showModal(){this.open=true},close(){this.open=false},focus(){},scrollIntoView(){}});
const document={querySelector:s=>{if(!nodes.has(s))nodes.set(s,el());return nodes.get(s)},querySelectorAll:()=>[],addEventListener:(type,fn)=>listeners[type]=fn};
function setup(){
 const context=vm.createContext({document,location:{hash:''},window:{addEventListener:(type,fn)=>windowListeners[type]=fn,scrollTo(){},scrollY:0},
  localStorage:{getItem:k=>storage.get(k)??null,setItem:(k,v)=>storage.set(k,v)},setTimeout(){},console});
 for(const f of ['course.js','source-files.js','sources.js','source-ui.js','anchors.js','app.js'])vm.runInContext(fs.readFileSync(path.join(root,f),'utf8'),context,{filename:f});
 return code=>vm.runInContext(code,context);
}
let run=setup(), main=()=>nodes.get('#main').innerHTML;
const click=(dataset={},id='')=>listeners.click({target:{closest:()=>({dataset,id})}});
const navigate=route=>{run('location.hash='+JSON.stringify('#'+route));windowListeners.hashchange()};
const chapters=run('COURSE.map(c=>({id:c.id,lessons:c.lessons.map((l,i)=>({key:c.id+"-"+i,question:l.question,answer:l.answer,wrong:l.wrong}))}))');
const all=chapters.flatMap(c=>c.lessons);
let checked=0,tableRows=0;
for(const ch of chapters){
 navigate('ch/'+ch.id);
 const table=main().split('<tbody>')[1].split('</tbody>')[0];
 const rows=(table.match(/<tr>/g)||[]).length;
 assert.equal(rows,run('ANCHORS['+JSON.stringify(ch.id)+'].rows.length'));
 tableRows+=rows;
 for(const l of ch.lessons){
  const block=()=>main().split('id="quiz-'+l.key+'"')[1].split('</div>')[0];
  assert.equal((block().match(/class="option /g)||[]).length,3);
  assert(block().includes(run('esc('+JSON.stringify(l.question)+')')));
  for(const [a,correct] of [[l.answer,true],...l.wrong.map(w=>[w,false])]){
   click({answer:a,lesson:l.key});
   assert(block().includes(correct?'✓ Correct!':'Nog niet juist.'));
   assert(block().includes('Antwoord: '+run('esc('+JSON.stringify(l.answer)+')')));
   assert.equal((block().match(/class="option correct"/g)||[]).length,1);
   if(!correct)assert.equal((block().match(/class="option wrong"/g)||[]).length,1);
   click({retry:l.key});
   assert(!block().includes('class="feedback'));
   checked++;
  }
 }
}
assert.equal(checked,243);
navigate('ch/01');
click({complete:all[0].key});
click({answer:all[0].answer,lesson:all[0].key});
assert(main().includes('✓ Afgerond'));
run=setup();navigate('ch/01');assert(main().includes('✓ Afgerond'));assert(main().includes('✓ Correct!'));
click({retry:all[0].key});
navigate('flash');
const flashFilter=nodes.get('#flashFilter')||document.querySelector('#flashFilter');
for(const c of chapters){
 flashFilter.value=c.id;listeners.change({target:{id:'flashFilter',value:c.id}});
 assert.equal(run('cardFilter'),c.id);
 for(const l of c.lessons){
  assert(main().includes(run('esc('+JSON.stringify(l.question)+')')));
  click({},'flipBtn');assert(main().includes(run('esc('+JSON.stringify(l.answer)+')')));
  click({},'nextCard');
 }
}
navigate('exam');
document.querySelector('#examGroup').value='Alle';document.querySelector('#examN').value='40';
click({},'startExam');
for(let i=0;i<40;i++){const a=run('exam.list[exam.i].answer');click({examans:a});}
assert(main().includes('40/40'));
click({},'resetExam');document.querySelector('#examN').value='10';click({},'startExam');
for(let i=0;i<10;i++){const a=run('exam.list[exam.i].wrong[0]');click({examans:a});}
assert(main().includes('0/10'));
navigate('map');assert.equal((main().match(/class="widecard pathcard"/g)||[]).length,9);
const mapNodes=run('pathways.flatMap(p=>p[2]).length');assert.equal((main().match(/class="node"/g)||[]).length,mapNodes);
navigate('cases');assert.equal((main().match(/class="widecard casecard"/g)||[]).length,8);
navigate('sources');assert.equal((main().match(/class="sourceitem"/g)||[]).length,20);
click({},'searchBtn');document.querySelector('#query').value='glutathion';run('search()');assert(nodes.get('#results').innerHTML.includes('data-searchgo'));
console.log('PASS', {chapters:chapters.length,quizzes:all.length,answerInteractions:checked,tableRows,flashcards:all.length,examAllCorrect:'40/40',examAllWrong:'0/10',mapNodes,cases:8,persistence:true,search:true});
