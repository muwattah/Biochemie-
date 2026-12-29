/* The slides dialog uses only PDFs verified and stored in this browser. */
const SlideUI=(()=>{
  'use strict';
  const store=AtlasSources.createStore();
  const html=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const q=s=>document.querySelector(s);
  let current=null,page=1,busy=false,report='',refresh=()=>{};
  const get=id=>COURSE.find(c=>c.id===id);
  function openButton(ch,label='Bekijk originele dia’s',at=1,style='source-open'){
    return '<button type="button" class="'+style+'" data-slide-id="'+ch.id+'" data-slide-page="'+at+'" title="Open '+html(ch.file)+' op dia '+at+'">'+html(label)+'</button>';
  }
  function refButtons(ch,ref){
    const labels=AtlasSources.labels(ref);
    return labels.length?'<div class="slide-links">'+labels.map(r=>openButton(ch,'Bekijk dia '+r,AtlasSources.firstPage(r),'slide-ref')).join('')+'</div>':'';
  }
  function multiRefs(refs){
    const groups=String(refs).split(';').map(s=>s.trim().match(/^H(\d{2})\s+dia\s+(.+)$/)).filter(Boolean);
    return groups.length?'<div class="slide-links">'+groups.flatMap(([,id,pages])=>{
      const ch=get(id);return ch?AtlasSources.labels(pages).map(r=>openButton(ch,'H'+id+' · dia '+r,AtlasSources.firstPage(r),'slide-ref')):[];
    }).join('')+'</div>':'';
  }
  const status=ch=>store.has(ch.id)?'<span class="slide-state loaded">✓ Gekoppeld</span>':'<span class="slide-state">Nog niet gekoppeld</span>';
  function libraryCard(){
    return '<section class="widecard slide-library"><div><p class="eyebrow">Origineel cursusmateriaal</p><h2>Jouw cursusdia’s</h2><p>Koppel één keer de originele ZIP of de afzonderlijke cursus-pdf’s. Daarna open je bij iedere les direct de passende dia. De bestanden blijven in deze browser en worden nergens geüpload.</p><p class="slide-count"><strong>'+store.count()+' / 20</strong> documenten gekoppeld</p></div><button type="button" class="btn" data-slide-import>PDF’s of ZIP koppelen</button></section>';
  }
  function setPage(value){
    const ch=get(current);
    if(!ch)return;
    page=Math.max(1,Math.min(ch.pages,Math.trunc(Number(value)||1)));
    const input=q('#slideNumber'),frame=q('#slideFrame'),link=q('#slideExternal');
    if(!frame||!link)return;
    const url=store.url(ch.id);
    if(!url)return;
    const href=AtlasSources.pdfURL(url,page);
    input.value=page;frame.src=href;link.href=href;
    q('#slidePrev').disabled=page===1;q('#slideNext').disabled=page===ch.pages;
    q('#slidePageStatus').textContent='Dia '+page+' van '+ch.pages;
  }
  function renderDialog(){
    const dialog=q('#slidesDialog');
    if(!dialog||!dialog.open)return;
    const ch=current?get(current):null,valid=ch&&store.has(ch.id);
    q('#slideTitle').textContent=ch?'Originele dia’s · H'+ch.id:'Cursusdia’s koppelen';
    const message=report?'<p class="slide-message" role="status">'+html(report)+'</p>':'';
    const picker='<button type="button" class="btn '+(valid?'ghost':'')+'" id="slidePick" '+(busy?'disabled':'')+'>'+(busy?'Bestanden controleren…':valid?'Meer pdf’s koppelen':'Kies ZIP of pdf’s')+'</button>';
    if(!valid){
      q('#slideContent').innerHTML='<div class="slide-import-panel">'+(ch?'<h3>'+html(ch.title)+'</h3><p>Gezocht bestand: <strong>'+html(ch.file)+'</strong><br>Dia '+page+' van '+ch.pages+'</p>':'<h3>Eenmalige koppeling</h3>')+'<p>Gebruik de oorspronkelijke cursus-ZIP of kies de pdf’s afzonderlijk. De bestandsversie wordt gecontroleerd zodat je op de juiste dia terechtkomt.</p><p class="slide-count"><strong>'+store.count()+' / 20</strong> documenten gekoppeld</p>'+picker+message+'<p class="slide-help">Je bestanden blijven lokaal in je browser. Ze worden niet naar GitHub of een server gestuurd.</p></div>';
      return;
    }
    const href=AtlasSources.pdfURL(store.url(ch.id),page);
    q('#slideContent').innerHTML='<div class="slide-view-meta"><div><h3>'+html(ch.title)+'</h3><p class="slide-file">'+html(ch.file)+'</p></div><span class="slide-state loaded">✓ Originele versie</span></div><div class="slide-controls"><button type="button" class="btn ghost" id="slidePrev" '+(page===1?'disabled':'')+'>Vorige</button><form id="slideJump"><label for="slideNumber">Dia</label><input id="slideNumber" type="number" min="1" max="'+ch.pages+'" value="'+page+'" inputmode="numeric" required><span>/ '+ch.pages+'</span><button class="btn ghost" type="submit">Ga</button></form><button type="button" class="btn ghost" id="slideNext" '+(page===ch.pages?'disabled':'')+'>Volgende</button><a class="btn" id="slideExternal" href="'+html(href)+'" target="_blank" rel="noopener">Open pdf in nieuw tabblad</a></div><p id="slidePageStatus" class="slide-help" aria-live="polite">Dia '+page+' van '+ch.pages+'</p><iframe class="slide-frame" id="slideFrame" src="'+html(href)+'" title="Originele cursus-pdf: '+html(ch.title)+'"></iframe><p class="slide-help">Toont je browser geen pdf of opent hij op de eerste pagina? Gebruik ‘Open pdf in nieuw tabblad’ en ga naar het aangegeven dianummer.</p><div class="slide-footer">'+picker+'<button type="button" class="slide-ref" id="slideRemove" '+(busy?'disabled':'')+'>Lokale koppeling verwijderen</button></div>'+message;
  }
  async function open(id,at=1){
    const dialog=q('#slidesDialog');
    const ch=id?get(id):null;if(id&&!ch)return;
    current=ch?ch.id:null;
    page=ch?Math.max(1,Math.min(ch.pages,Math.trunc(Number(at)||1))):1;
    if(!busy)report='';
    if(!dialog.open)dialog.showModal();
    renderDialog();
    await store.ready;
    renderDialog();
  }
  async function importSelection(files){
    if(busy||!files.length)return;
    busy=true;report='De bestanden worden gecontroleerd…';renderDialog();
    try{
      const result=await AtlasSources.importFiles(files,{onPDF:(m,pdf)=>store.put(m,pdf)});
      const messages=[];
      if(result.found.length)messages.push(result.found.length+' originele cursus-pdf’s gekoppeld.');
      else messages.push('Geen passende originele cursus-pdf gevonden.');
      if(result.rejected.length)messages.push(result.rejected.length+' bestand(en) komen niet overeen met de gecontroleerde cursusversie.');
      if(result.errors.length)messages.push(result.errors[0].message);
      if(result.found.length&&!store.persistent())messages.push('Vaste browseropslag is niet beschikbaar; bij herladen moet je opnieuw koppelen.');
      if(result.found.length&&current&&!store.has(current))messages.push('Het bestand voor dit hoofdstuk ontbreekt nog.');
      report=messages.join(' ');
    }catch{report='Koppelen is niet gelukt. Kies de uitgepakte cursus-pdf’s afzonderlijk.';}
    finally{busy=false;renderDialog();refresh();}
  }
  function click(b){
    const d=b.dataset;
    if(d.slideId){open(d.slideId,d.slidePage);return true;}
    if(d.slideImport!==undefined){open(null);return true;}
    switch(b.id){
      case 'slideClose':q('#slidesDialog').close();return true;
      case 'slidePick':q('#slideFileInput').click();return true;
      case 'slidePrev':setPage(page-1);return true;
      case 'slideNext':setPage(page+1);return true;
      case 'slideRemove':if(!busy&&current){store.remove(current).then(()=>{report='De lokale koppeling is verwijderd.';renderDialog();refresh();},()=>{report='Verwijderen is niet gelukt.';renderDialog();});}return true;
      default:return false;
    }
  }
  function init(onChange){
    refresh=onChange;
    const input=q('#slideFileInput');
    input.addEventListener('change',()=>{const files=Array.from(input.files||[]);input.value='';importSelection(files);});
    q('#slidesDialog').addEventListener('submit',e=>{if(e.target.id==='slideJump'){e.preventDefault();setPage(q('#slideNumber').value);}});
    q('#slidesDialog').addEventListener('close',()=>{q('#slideContent').innerHTML='';});
    store.ready.then(()=>{if(store.count())refresh();});
  }
  return {openButton,refButtons,multiRefs,status,libraryCard,click,init,store};
})();
