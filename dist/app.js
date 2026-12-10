'use strict';
const $=s=>document.querySelector(s), all=s=>[...document.querySelectorAll(s)];
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const flat=COURSE.flatMap(ch=>ch.lessons.map((l,i)=>({...l,ch,key:ch.id+'-'+i,index:i})));
const getStore=(k,f)=>{try{return JSON.parse(localStorage.getItem('atlas-'+k))??f}catch{return f}};
const save=(k,v)=>{try{localStorage.setItem('atlas-'+k,JSON.stringify(v))}catch{}};
let completed=new Set(getStore('done',[])), recalled=new Set(getStore('recall',[])), answers=getStore('answers',{}), filter='Alle', cardFilter='Alle', cardIndex=0, flipped=false, exam=null;
const nav=[['overview','▦','Overzicht'],['map','⌘','Metabole kaart'],['flash','▤','Flashcards'],['exam','◉','Proefexamen'],['cases','◇','Integratiecasussen'],['sources','▧','Bronnen']];
const groups=['Alle',...new Set(COURSE.map(c=>c.group))];
const opts=l=>{const a=[l.answer,...l.wrong],n=(Number(l.ch.id)+l.index)%3;return a.slice(n).concat(a.slice(0,n))};
const count=c=>c.lessons.filter((l,i)=>completed.has(c.id+'-'+i)).length;
const pct=(n,d)=>d?Math.round(n/d*100):0;
const progress=(n,d)=>'<div class="progress" role="progressbar" aria-valuenow="'+pct(n,d)+'" aria-valuemin="0" aria-valuemax="100"><span style="width:'+pct(n,d)+'%"></span></div>';
const route=()=>location.hash.slice(1)||'overview';
const go=(r)=>{if(route()===r)render();else location.hash=r;$('#sidebar').classList.remove('open')};
const button=(text,action,style='ghost')=>'<button class="btn '+style+'" data-go="'+esc(action)+'">'+esc(text)+'</button>';
const heading=(eyebrow,title,desc)=>'<div class="page-title"><p class="eyebrow">'+esc(eyebrow)+'</p><h1>'+esc(title)+'</h1><p class="intro">'+esc(desc)+'</p></div>';
const notice='<div class="notice"><strong>Studiecontext.</strong> Deze lessenreeks vat de aangeleverde cursusdia’s samen voor onderwijs. De dia’s bepalen de leerstof; interne verschillen zijn als bronnotitie vermeld. Oefenvragen en fictieve casussen zijn didactische toepassingen, geen letterlijke dia’s. Het is geen klinisch protocol; diagnostische criteria, behandelingen en patiëntgebonden beslissingen horen bij actuele professionele richtlijnen. De oorspronkelijke dia’s blijven de referentie.</div>';
const groupChips=(value,attr)=>'<div class="filters">'+groups.map(g=>'<button class="chip '+(g===value?'active':'')+'" '+attr+'="'+esc(g)+'">'+esc(g)+'</button>').join('')+'</div>';
function renderNav(r){
 $('#primary').innerHTML=nav.map(([key,icon,label])=>'<button data-go="'+key+'" class="navbtn '+(r===key?'active':'')+'"><span class="num">'+icon+'</span>'+label+'</button>').join('');
 $('#chapters').innerHTML=COURSE.map(c=>'<button class="navbtn '+(r.startsWith('ch/'+c.id)?'active':'')+'" data-go="ch/'+c.id+'"><span class="num">'+c.id+'</span>'+esc(c.title)+(count(c)===c.lessons.length?'<span class="check">✓</span>':'')+'</button>').join('');
}
const art='<svg class="hero-art" viewBox="0 0 310 235" role="img" aria-label="Metabole knooppunten: glucose, pyruvaat, acetyl-CoA en ATP"><defs><pattern id="dots" width="17" height="17" patternUnits="userSpaceOnUse"><circle cx="2" cy="2" r="1" fill="#85b5a0" opacity=".3"/></pattern></defs><rect width="310" height="235" rx="20" fill="url(#dots)"/><g stroke="#82bba4" stroke-width="1.7" fill="none"><path d="M155 42 V83 M155 115 V152 M155 180 L64 200 M155 180 L253 200 M155 35 H52 M155 35 H258"/><circle cx="155" cy="165" r="31" stroke-dasharray="4 5"/><path d="M52 35 V99 M258 35 V99"/></g><g fill="#d8f09e"><circle cx="155" cy="35" r="24"/><circle cx="155" cy="99" r="18"/><circle cx="155" cy="165" r="23"/><circle cx="52" cy="99" r="12"/><circle cx="258" cy="99" r="12"/><circle cx="64" cy="200" r="10"/><circle cx="253" cy="200" r="10"/></g><g fill="#17443c" font-weight="800" text-anchor="middle" font-size="12"><text x="155" y="39" style="fill:#17443c">G6P</text><text x="155" y="103" style="fill:#17443c">Pyr</text><text x="155" y="169" style="fill:#17443c">CoA</text></g><text x="36" y="34">HMS</text><text x="225" y="34">Glycogeen</text><text x="27" y="223">Lipiden</text><text x="228" y="223">ATP</text></svg>';
function overview(){
 const next=flat.find(l=>!completed.has(l.key))||flat[0], done=COURSE.filter(c=>count(c)===c.lessons.length).length;
 return '<div class="container"><div class="hero"><div><p class="eyebrow">Jouw persoonlijke studieruimte</p><h1>Biochemie.<br>Leren met inzicht.</h1><p>Van de werking van één enzym tot het geïntegreerde metabolisme van het volledige lichaam. Studeer stap voor stap, oefen actief en verbind de pathways.</p>'+button('Verder studeren','ch/'+next.ch.id+'/'+next.index,'lime')+'</div>'+art+'</div><div class="statgrid"><div class="stat"><div class="value">'+COURSE.length+'</div><div class="caption">Hoofdstukken</div></div><div class="stat"><div class="value">'+flat.length+'</div><div class="caption">Interactieve lessen</div></div><div class="stat"><div class="value">875</div><div class="caption">Dia’s als cursusbron</div></div><div class="stat"><div class="value">'+pct(completed.size,flat.length)+'%</div><div class="caption">'+done+' / 20 hoofdstukken afgerond</div>'+progress(completed.size,flat.length)+'</div></div><div class="sectionhead"><div><h2>De volledige cursus</h2><p>Kies een hoofdstuk of volg het leerpad in volgorde.</p></div>'+button('Oefen kennis','exam')+'</div>'+groupChips(filter,'data-filter')+'<div class="chaptergrid">'+COURSE.filter(c=>filter==='Alle'||c.group===filter).map(c=>'<button class="chaptercard" data-go="ch/'+c.id+'"><span class="index">HOOFDSTUK '+c.id+'</span><span class="badge">'+c.group+'</span><h3>'+esc(c.title)+'</h3><div class="bottom"><span>'+c.lessons.length+' lessen · '+c.pages+' dia’s</span><span>'+count(c)+'/'+c.lessons.length+'</span></div>'+progress(count(c),c.lessons.length)+'</button>').join('')+'</div>'+notice+'</div>';
}
function quizBlock(l){
 const sel=answers[l.key]; return '<div class="checkblock" id="quiz-'+l.key+'"><p class="eyebrow">Kennischeck</p><h3>'+esc(l.question)+'</h3>'+opts(l).map(o=>'<button class="option '+(sel!==undefined?(o===l.answer?'correct':o===sel?'wrong':''):'')+'" data-answer="'+esc(o)+'" data-lesson="'+l.key+'" '+(sel!==undefined?'disabled':'')+'>'+esc(o)+'</button>').join('')+(sel!==undefined?'<p class="feedback">'+(sel===l.answer?'Correct!':'Nog niet juist.')+' Antwoord: '+esc(l.answer)+'. Herlees dia '+esc(l.pages)+'.</p><button class="chip" data-retry="'+l.key+'">Opnieuw oefenen</button>':'')+'</div>';
}
function anchorTable(ch){const a=ANCHORS[ch.id];return '<article class="widecard anchor"><p class="eyebrow">Examenanker · kernoverzicht</p><h2>'+esc(a.title)+'</h2><div class="tablewrap"><table><thead><tr>'+a.cols.map(x=>'<th scope="col">'+esc(x)+'</th>').join('')+'</tr></thead><tbody>'+a.rows.map(r=>'<tr>'+r.map(x=>'<td>'+esc(x)+'</td>').join('')+'</tr>').join('')+'</tbody></table></div><p class="source" style="margin-top:12px">Cursusbron • dia '+esc(a.source)+'</p></article>'}
function chapter(ch){
 const idx=COURSE.indexOf(ch), n=count(ch);
 return '<div class="container"><div class="chapterhead"><p class="eyebrow">Hoofdstuk '+ch.id+' · '+esc(ch.group)+'</p><h1>'+esc(ch.title)+'</h1><p class="intro">'+ch.lessons.length+' lessen · '+ch.pages+' cursusdia’s · '+n+' afgerond</p><p class="source">Bron: '+esc(ch.file)+'</p>'+progress(n,ch.lessons.length)+'</div><div class="lessonlayout"><div>'+ch.lessons.map((l,i)=>{const item={...l,ch,index:i,key:ch.id+'-'+i};return '<article class="lesson" id="lesson-'+i+'"><div class="lesson-meta"><p class="eyebrow">Deel '+(i+1)+' van '+ch.lessons.length+'</p><button data-complete="'+item.key+'" class="complete '+(completed.has(item.key)?'done':'')+'">'+(completed.has(item.key)?'✓ Afgerond':'Markeer als geleerd')+'</button></div><h2>'+esc(l.title)+'</h2><p class="body">'+esc(l.body)+'</p><p class="source">Cursusbron • dia '+esc(l.pages)+'</p>'+quizBlock(item)+'</article>'}).join('')+anchorTable(ch)+'<div class="rowbtns">'+(idx>0?button('Vorig hoofdstuk','ch/'+COURSE[idx-1].id):'')+(idx<COURSE.length-1?button('Volgend hoofdstuk','ch/'+COURSE[idx+1].id,'') :button('Start proefexamen','exam',''))+'</div>'+notice+'</div><aside class="toc" aria-label="In dit hoofdstuk"><h3>In dit hoofdstuk</h3>'+ch.lessons.map((l,i)=>'<button data-scroll="'+i+'">'+(completed.has(ch.id+'-'+i)?'✓ ':'')+(i+1)+'. '+esc(l.title)+'</button>').join('')+'<button class="btn" data-chflash="'+ch.id+'">Oefen flashcards</button></aside></div></div>';
}
const pathways=[
 ['Glucose als kruispunt','Glucose-6-fosfaat kan naar glycolyse, glycogeen of de HMS.',[['Glucose','ch/03'],['G6P','ch/03'],['Pyruvaat','ch/03'],['Acetyl-CoA','ch/04'],['Krebs / ATP','ch/04']]],
 ['Glucoseopslag & vrijstelling','Glycogeen wordt opgebouwd na de maaltijd en mobiliseert glucose bij vasten.',[['Glucose','ch/07'],['G6P','ch/07'],['G1P','ch/07'],['UDP-glucose','ch/07'],['Glycogeen','ch/07']]],
 ['De pentosefosfaatweg','NADPH voor reductieve biosynthese en glutathion; ribose voor nucleotiden.',[['G6P','ch/06'],['Ribulose-5-P + NADPH','ch/06'],['Ribose-5-P','ch/15'],['Nucleotiden','ch/15']]],
 ['Vasten en glucoseproductie','Lactaat, alanine en glycerol voeden de gluconeogenese.',[['Lactaat / alanine','ch/05'],['Pyruvaat','ch/05'],['Oxaloacetaat','ch/05'],['PEP','ch/05'],['Glucose','ch/05']]],
 ['Vetzuurafbraak en ketonen','Acetyl-CoA uit β-oxidatie voedt de Krebscyclus of in de lever de ketogenese.',[['TAG','ch/09'],['Vetzuren','ch/09'],['Acyl-CoA','ch/09'],['Acetyl-CoA','ch/09'],['Ketonen','ch/09']]],
 ['Vetzuur- en cholesterolsynthese','Citraat brengt acetylgroepen naar het cytosol; acetyl-CoA is een gemeenschappelijke voorloper.',[['Citraat','ch/10'],['Acetyl-CoA','ch/10'],['Malonyl-CoA → vetzuren','ch/10']]], 
 ['Cholesterolbaan','HMG-CoA-reductase vormt mevalonaat.',[['Acetyl-CoA','ch/11'],['HMG-CoA','ch/11'],['Mevalonaat','ch/11'],['Cholesterol','ch/11']]],
 ['Stikstofafvoer','De aminogroep wordt getransporteerd en in lever via de ureumcyclus verwerkt.',[['Aminozuren','ch/14'],['Glutamaat','ch/14'],['Ammonium','ch/14'],['Carbamoylfosfaat','ch/14'],['Ureum','ch/14']]],
 ['Lipoproteïnen','Na afgifte van vetzuren worden chylomicronrestanten opgenomen door de lever; leverlipiden gaan via VLDL en LDL.',[['Chylomicronrestant','ch/11'],['Lever','ch/11'],['VLDL','ch/11'],['IDL','ch/11'],['LDL','ch/11']]]
];
function mapPage(){return '<div class="container">'+heading('Verbanden','Metabole kaart','Interactieve stroomschema’s als aanvulling op de originele metabole kaart. Klik op een metaboliet om het hoofdstuk te openen.')+pathways.map(([title,desc,nodes])=>'<article class="widecard pathcard"><h2>'+esc(title)+'</h2><p>'+esc(desc)+'</p><div class="pathway">'+nodes.map(([name,r],i)=>(i?'<span class="connector" aria-hidden="true">→</span>':'')+'<button class="node" data-go="'+r+'">'+esc(name)+'</button>').join('')+'</div></article>').join('')+'<div class="widecard"><h2>Metabole toestand vergelijken</h2><div style="overflow:auto"><table style="width:100%;border-collapse:collapse;line-height:1.55;text-align:left"><thead><tr><th>Route</th><th>Na voeding</th><th>Vasten</th></tr></thead><tbody>'+[['Insuline / glucagon','Hoog / laag','Laag / hoog'],['Lever','Glycolyse, glycogenese','Glycogenolyse, gluconeogenese'],['Vetweefsel','TAG-opslag','Lipolyse'],['Ketogenese','Laag','Stijgt'],['Spier','Glucoseopname en opslag','Meer vetzuurverbruik']].map(x=>'<tr>'+x.map(y=>'<td style="padding:12px 8px;border-top:1px solid #dce4df">'+esc(y)+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>'+button('Geïntegreerd metabolisme','ch/20')+'</div>'+notice+'</div>'}
function flashPage(){
 const list=flat.filter(l=>cardFilter==='Alle'||l.ch.id===cardFilter||l.ch.group===cardFilter);
 const l=list[cardIndex%list.length], known=recalled.has(l.key);
 return '<div class="container">'+heading('Actief ophalen','Flashcards','Test jezelf zonder eerst de uitleg te lezen. Draai de kaart om en markeer wat je beheerst.')+'<div class="widecard"><label for="flashFilter">Oefenmateriaal</label><br><select class="select" id="flashFilter"><option value="Alle">Alle '+flat.length+' kaarten</option>'+COURSE.map(c=>'<option value="'+c.id+'" '+(cardFilter===c.id?'selected':'')+'>'+c.id+' · '+esc(c.title)+'</option>').join('')+'</select><p class="intro">Kaart '+(cardIndex%list.length+1)+' van '+list.length+' · '+recalled.size+' beheerst</p>'+progress(list.filter(l=>recalled.has(l.key)).length,list.length)+'<button class="flash" style="width:100%;margin-top:16px" id="flip" aria-label="Flashcard omdraaien"><span class="badge">'+(flipped?'Antwoord':'Vraag')+' · '+esc(l.ch.title)+'</span><h2>'+esc(flipped?l.answer:l.question)+'</h2>'+(flipped?'<p>'+esc(l.body)+'</p><p>Dia '+esc(l.pages)+'</p>':'<p>Klik om het antwoord te tonen</p>')+'</button><div class="rowbtns"><button class="btn ghost" id="prevCard">Vorige</button><button class="btn ghost" id="flipBtn">'+(flipped?'Toon vraag':'Toon antwoord')+'</button><button class="btn '+(known?'subtle':'')+'" id="know" data-key="'+l.key+'">'+(known?'✓ Beheerst':'Ik ken dit')+'</button><button class="btn ghost" id="nextCard">Volgende</button>'+button('Open les','ch/'+l.ch.id+'/'+l.index)+'</div></div></div>';
}
function shuffle(a){a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
function examPage(){
 if(!exam)return '<div class="container">'+heading('Oefenmodus','Proefexamen','Oefen met originele meerkeuzevragen op basis van de aangeleverde cursus. Iedere vraag heeft één juist antwoord.')+'<div class="widecard"><h2>Stel je toets samen</h2><p class="intro">De oefentoets volgt de eenrichtingsnavigatie van het beschreven cursus-examen. De resultaten verschijnen aan het einde.</p><label for="examGroup">Onderwerp</label><br><select class="select" id="examGroup"><option>Alle</option>'+groups.slice(1).map(g=>'<option>'+esc(g)+'</option>').join('')+'</select><p class="intro">Aantal vragen</p><select class="select" id="examN"><option>10</option><option>20</option><option>40</option></select><div class="rowbtns"><button class="btn" id="startExam">Start toets</button></div></div>'+notice+'</div>';
 if(exam.i>=exam.list.length){
 const n=exam.list.length,score=exam.list.filter((l,i)=>exam.responses[i]===l.answer).length;
 return '<div class="container">'+heading('Resultaat','Proefexamen afgerond','Bekijk je antwoorden en herhaal de relevante cursusdelen.')+'<div class="widecard"><div class="resultScore">'+score+'/'+n+'</div><p class="intro">'+pct(score,n)+'% juist • cursuscesuur: 62,5% (geen officiële examenuitslag).</p>'+progress(score,n)+'<div class="rowbtns"><button class="btn" id="resetExam">Nieuwe toets</button></div></div>'+exam.list.map((l,i)=>'<article class="widecard"><span class="badge">'+(exam.responses[i]===l.answer?'Correct':'Opnieuw studeren')+'</span><h3 style="margin-top:10px">'+esc(l.question)+'</h3><p class="intro">Jouw antwoord: '+esc(exam.responses[i])+'<br>Correct antwoord: <strong>'+esc(l.answer)+'</strong></p><p class="source">'+esc(l.ch.file)+' · dia '+esc(l.pages)+'</p><div class="rowbtns">'+button('Naar de les','ch/'+l.ch.id+'/'+l.index)+'</div></article>').join('')+'</div>';
 }
 const l=exam.list[exam.i];return '<div class="container">'+heading('Proefexamen','Vraag '+(exam.i+1)+' van '+exam.list.length,'Kies het juiste antwoord. Je kunt niet terug naar een vorige vraag.')+progress(exam.i,exam.list.length)+'<div class="widecard" style="margin-top:18px"><h2>'+esc(l.question)+'</h2><div style="margin-top:25px">'+exam.options[exam.i].map(o=>'<button class="option" data-examans="'+esc(o)+'">'+esc(o)+'</button>').join('')+'</div><p class="source">De uitleg en dia-verwijzing verschijnen bij je resultaten.</p></div></div>'
}
const cases=[
 ['Energiecrisis in een erytrocyt','Een denkbeeldige erytrocyt kan onvoldoende ATP vormen. Welke twee banen zijn belangrijk om ATP-tekort te onderscheiden van oxidatieve schade?','Glycolyse levert ATP; de HMS levert NADPH voor antioxidantbescherming. Een defect in een van beide verloopt dus via een verschillend mechanisme.',['03','06']],
 ['Vasten en ketonen','Een hypothetische casus combineert lage glucosespiegel met opvallend weinig ketonen in een katabole toestand. Welke baan zou je biochemisch onderzoeken?','Onderzoek het verband tussen vetzuuroxidatie, acetyl-CoA en ketogenese. Het beschreven patroon is een aanwijzing, geen diagnose.',['09','05','20']],
 ['Insulinetekort','Hoe kan iemand in het cursusmodel tegelijkertijd hyperglykemie en verhoogde ketonenproductie hebben?','Insulinetekort leidt tot minder glucosebenutting door insulinegevoelige weefsels en meer leverglucoseproductie, tegelijk mobilisatie van vetzuren en ketogenese.',['17','09','20']],
 ['Stikstofbalans','Waarom is de ureumcyclus onmisbaar wanneer aminozuren worden afgebroken?','De aminogroepen moeten veilig verwerkt worden. Glutamine draagt stikstof, de lever verwerkt stikstof uit glutamaat (via ammonium) en aspartaat tot ureum. Een ureumcyclusblok kan hyperammoniëmie veroorzaken.',['14','13']],
 ['Ethanol en glucosehomeostase','Verklaar hoe een hoge NADH/NAD+-verhouding de vorming van glucose uit lactaat kan bemoeilijken.','De redoxbalans verschuift richting lactaat en malaat, waardoor minder pyruvaat en oxaloacetaat beschikbaar blijven voor gluconeogenese.',['18','05']],
 ['Na de maaltijd','Volg glucose en vetzuren vanaf een maaltijd doorheen lever, spier en vetweefsel.','Insuline bevordert opname in gevoelige weefsels, glycogeenopbouw en TAG-opslag; lever gebruikt glucose voor energie en opslag.',['20','07','10','11']],
 ['Collageen en vitamine C','Hoe verandert onvoldoende hydroxylatie de kwaliteit van collageen?','Hydroxylatie van proline en lysine ondersteunt stabiliteit en verwerking van collageen, waardoor het tekort structurele problemen kan geven.',['16','13']],
 ['Een kruispunt in nucleotidevorming','Waarom kan folaattekort vooral snel delende cellen treffen?','Folaat levert éénkoolstofgroepen voor purinevorming en dTMP-synthese. Minder nucleotideproductie belemmert DNA-synthese, relevant voor snel delende cellen.',['14','15','06']]
];
function casesPage(){return '<div class="container">'+heading('Toepassen','Integratiecasussen','Kleine fictieve denkoefeningen. Formuleer zelf eerst een mechanistische verklaring; open daarna de uitwerking.')+cases.map(([t,q,a,cs],i)=>'<article class="widecard"><p class="eyebrow">Casus '+(i+1)+'</p><h2>'+esc(t)+'</h2><p class="intro">'+esc(q)+'</p><details><summary style="cursor:pointer;font-weight:700;color:#196d59;padding:10px 0">Bekijk de uitwerking</summary><p class="intro">'+esc(a)+'</p><div class="rowbtns">'+cs.map(id=>button(COURSE.find(c=>c.id===id).title,'ch/'+id)).join('')+'</div></details></article>').join('')+notice+'</div>'}
function sourcePage(){return '<div class="container">'+heading('Cursusreferenties','Bronnen','Alle twintig oorspronkelijke documenten zijn gekoppeld aan de lessen met bestandsnaam en dia-verwijzing. De website verspreidt geen originele patiëntfoto’s of identificeerbare casusdetails.')+'<div class="sourcelist">'+COURSE.map(c=>'<button class="sourceitem" data-go="ch/'+c.id+'"><span class="badge">'+c.id+'</span><div><strong>'+esc(c.title)+'</strong><p class="source">'+esc(c.file)+'</p></div><span>'+c.pages+' dia’s</span></button>').join('')+'</div>'+notice+'</div>'}
function render(){
 const r=route(),ch=r.startsWith('ch/')?COURSE.find(c=>c.id===r.split('/')[1]):null;
 const content=ch?chapter(ch):({overview,map:mapPage,flash:flashPage,exam:examPage,cases:casesPage,sources:sourcePage}[r]||overview)();
 $('#main').innerHTML=content;$('#crumb').textContent=ch?'H'+ch.id+' · '+ch.title:nav.find(n=>n[0]===r)?.[2]||'Overzicht';
 renderNav(r);
}
function refreshKeep(){const y=window.scrollY;render();window.scrollTo(0,y)}
function search(){
 const q=$('#query').value.trim().toLowerCase();
 const found=q?flat.filter(l=>[l.title,l.body,l.question,l.answer,l.ch.title,l.ch.file].join(' ').toLowerCase().includes(q)):flat.slice(0,7);
 $('#results').innerHTML=found.length?found.slice(0,50).map(l=>'<button class="result" data-searchgo="ch/'+l.ch.id+'/'+l.index+'"><strong>'+esc(l.title)+'</strong><small>H'+l.ch.id+' · '+esc(l.ch.title)+' · dia '+esc(l.pages)+'</small></button>').join(''):'<p class="empty">Geen treffers. Probeer een kortere zoekterm.</p>';
}
function openSearch(){$('#searchDialog').showModal();$('#query').value='';search();$('#query').focus()}
document.addEventListener('click',e=>{
 const b=e.target.closest('button');if(!b)return;
 const d=b.dataset;
 if(d.go){go(d.go);return}
 if(d.searchgo){$('#searchDialog').close();go(d.searchgo);return}
 if(d.filter!==undefined){filter=d.filter;refreshKeep();return}
 if(d.scroll!==undefined){$('#lesson-'+d.scroll)?.scrollIntoView({behavior:'smooth'});return}
 if(d.complete){completed.has(d.complete)?completed.delete(d.complete):completed.add(d.complete);save('done',[...completed]);refreshKeep();return}
 if(d.answer!==undefined){answers[d.lesson]=d.answer;save('answers',answers);refreshKeep();return}
 if(d.retry){delete answers[d.retry];save('answers',answers);refreshKeep();return}
 if(d.chflash){cardFilter=d.chflash;cardIndex=0;flipped=false;go('flash');return}
 if(d.examans!==undefined&&exam){exam.responses.push(d.examans);exam.i++;render();window.scrollTo(0,0);return}
 switch(b.id){
 case 'menu':$('#sidebar').classList.toggle('open');break;
 case 'home':go('overview');break;
 case 'searchBtn':openSearch();break;
 case 'closeSearch':$('#searchDialog').close();break;
 case 'flip':case 'flipBtn':flipped=!flipped;refreshKeep();break;
 case 'prevCard':{let len=flat.filter(l=>cardFilter==='Alle'||l.ch.id===cardFilter).length;cardIndex=(cardIndex-1+len)%len;flipped=false;refreshKeep();break}
 case 'nextCard':{let len=flat.filter(l=>cardFilter==='Alle'||l.ch.id===cardFilter).length;cardIndex=(cardIndex+1)%len;flipped=false;refreshKeep();break}
 case 'know':recalled.has(d.key)?recalled.delete(d.key):recalled.add(d.key);save('recall',[...recalled]);refreshKeep();break;
 case 'startExam':{const g=$('#examGroup').value,n=Number($('#examN').value),pool=flat.filter(l=>g==='Alle'||l.ch.group===g);const list=shuffle(pool).slice(0,n);exam={list,options:list.map(l=>shuffle([l.answer,...l.wrong])),i:0,responses:[]};render();break}
 case 'resetExam':exam=null;render();break;
 }
});
document.addEventListener('change',e=>{if(e.target.id==='flashFilter'){cardFilter=e.target.value;cardIndex=0;flipped=false;refreshKeep()}});
$('#query').addEventListener('input',search);
document.addEventListener('keydown',e=>{if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'){e.preventDefault();openSearch()}if(e.key==='Escape')$('#sidebar').classList.remove('open')});
window.addEventListener('hashchange',()=>{render();window.scrollTo(0,0);const part=route().split('/')[2];if(part!==undefined)setTimeout(()=>$('#lesson-'+part)?.scrollIntoView({block:'start'}),50)});
render(); if(route().split('/')[2]!==undefined)setTimeout(()=>$('#lesson-'+route().split('/')[2])?.scrollIntoView(),50);
