'use strict';
(()=>{
  const {esc,btn,link,option,label,input,area,select,topicOptions,heading,empty,modal,save,toast,actions,views}=UI;
  let courseId='',topicId='';
  const types={card:'Flashcard',short:'Short answer',number:'Calculation',journal:'Journal entry'};
  const mime={pdf:'application/pdf',png:'image/png',jpg:'image/jpeg',jpeg:'image/jpeg',docx:'application/vnd.openxmlformats-officedocument.wordprocessingml.document',pptx:'application/vnd.openxmlformats-officedocument.presentationml.presentation'};
  const find=(list,id)=>list.find(r=>r.id===id);
  const buttonRow=(body,tools)=>'<div class="list-row"><div>'+body+'</div><div class="actions">'+tools+'</div></div>';
  const nameOf=(s,id)=>find(s.topics,id)?.name||'';
  function view(s){
    const course=find(s.courses,courseId)||s.courses[0];courseId=course?.id||'';
    const chapters=s.chapters.filter(c=>c.course===courseId);
    const topics=s.topics.filter(t=>chapters.some(c=>c.id===t.chapter));
    const topic=find(topics,topicId)||topics[0];topicId=topic?.id||'';
    let html=heading('Library','My courses','Keep your notes, source files and practice questions together.',btn('Add course','edit-course','','primary'));
    if(!course)return html+empty('Your course library is empty','Add a course, then create a chapter and a topic.');
    html+='<div class="tabs">'+s.courses.map(c=>btn(c.name,'choose-course',c.id,c.id===courseId?'primary':'secondary')).join('')+'</div>';
    html+='<section class="panel"><div class="section-head"><div><p class="eyebrow">'+esc(course.code||'Course')+'</p><h2>'+esc(course.name)+'</h2></div><div class="actions">'+btn('Edit course','edit-course',courseId)+btn('Add chapter','edit-chapter')+'</div></div>';
    html+=chapters.map(c=>'<div class="list-row"><div><strong>'+esc(c.name)+'</strong><div class="actions">'+topics.filter(t=>t.chapter===c.id).map(t=>btn(t.name,'choose-topic',t.id,t.id===topicId?'primary':'ghost')).join('')+'</div></div><div class="actions">'+btn('Add topic','add-topic',c.id)+btn('Edit chapter','edit-chapter',c.id)+'</div></div>').join('')||'<p class="muted">Add a chapter to organize this course.</p>';html+='</section>';
    if(!topic)return html;
    const materials=s.materials.filter(m=>m.topic===topicId),items=Study.itemsOf(s,topicId);
    html+='<section class="panel"><div class="section-head"><div><p class="eyebrow">Selected topic</p><h2>'+esc(topic.name)+'</h2></div><div class="actions">'+btn('Practice topic','practice-topic',topicId,'primary')+btn('Edit topic','edit-topic',topicId)+'</div></div><h3>Learning materials</h3>';
    html+=materials.map(m=>buttonRow('<strong>'+esc(m.name)+'</strong><p class="muted">'+esc(m.source)+' · '+esc(m.type.toUpperCase())+' · Revision '+esc(m.revision)+'</p>',btn('Open','open-material',m.id)+btn('Edit','edit-material',m.id))).join('')||'<p class="muted">Save notes or add a file for this topic.</p>';
    html+='<div class="actions">'+btn('Add note','edit-material')+btn('Add file','upload-material')+'</div><hr><div class="section-head"><h3>Practice questions</h3>'+btn('Add question','edit-item')+'</div>';
    html+=items.map(i=>buttonRow('<strong>'+esc(i.prompt)+'</strong><p class="muted">'+types[i.type]+(i.stale?' · Source changed — check the key':'')+'</p>',btn('Edit','edit-item',i.id))).join('')||'<p class="muted">Create your first recall question or flashcard.</p>';
    return html+'</section>';
  }
  views.courses=view;
  actions['choose-course']=id=>{courseId=id;topicId='';UI.render();};actions['choose-topic']=id=>{topicId=id;UI.render();};
  function entity(table,id,parent){
    const s=UI.s,r=find(s[table],id),singular={courses:'course',chapters:'chapter',topics:'topic'}[table];
    let fields=input('name','Name',r?.name||'');
    if(table==='courses')fields+=input('code','Course code',r?.code||'','text','maxlength="30"')+select('priority','Course priority',[1,2,3].map((n,i)=>option(n,['Low','Normal','High'][i],r?.priority||2)).join(''));
    if(table==='topics')fields+=select('chapter','Chapter',s.chapters.map(c=>option(c.id,(find(s.courses,c.course)?.name||'')+' / '+c.name,r?.chapter||parent)).join(''))+select('priority','Topic importance',[1,2,3].map((n,i)=>option(n,['Low','Normal','High'][i],r?.priority||2)).join(''));
    if(r){fields+='<div class="actions">'+btn('Delete '+singular,'delete-'+table,id,'danger')+(table==='topics'?btn('Merge into another topic','merge-topic',id)+btn('Split topic','split-topic',id):'')+'</div>';}
    modal((r?'Edit ':'Add ')+singular,fields,async f=>{
      await save(d=>{const row=find(d[table],id)||Study.record({});row.name=f.name.trim();if(!row.name)throw Error('Enter a name.');
        if(table==='courses'){row.code=f.code.trim();row.priority=Number(f.priority);courseId=row.id;}
        if(table==='chapters')row.course=courseId;
        if(table==='topics'){if(r&&Study.courseOf(d,r.id)!==find(d.chapters,f.chapter)?.course){for(const e of d.exams)e.topics=e.topics.filter(t=>t!==r.id);}row.chapter=f.chapter;row.priority=Number(f.priority);topicId=row.id;}
        if(!r)d[table].push(row);
      });
    });
  }
  actions['edit-course']=id=>entity('courses',id);actions['edit-chapter']=id=>entity('chapters',id);actions['edit-topic']=id=>entity('topics',id);actions['add-topic']=id=>entity('topics','',id);
  function removeBranch(s,table,id){
    const courses=new Set(table==='courses'?[id]:[]),chapters=new Set(s.chapters.filter(c=>courses.has(c.course)||table==='chapters'&&c.id===id).map(c=>c.id));
    const topics=new Set(s.topics.filter(t=>chapters.has(t.chapter)||table==='topics'&&t.id===id).map(t=>t.id));
    for(const t of ['topics','materials','items','tasks','attempts','sessions'])s[t]=s[t].filter(r=>!topics.has(t==='topics'?r.id:r.topic));
    s.chapters=s.chapters.filter(c=>!chapters.has(c.id));s.courses=s.courses.filter(c=>!courses.has(c.id));s.exams=s.exams.filter(e=>!courses.has(e.course));for(const e of s.exams)e.topics=e.topics.filter(t=>!topics.has(t));
  }
  for(const table of ['courses','chapters','topics'])actions['delete-'+table]=id=>{
    const preview=structuredClone(UI.s);removeBranch(preview,table,id);
    const counts=Object.keys(preview).filter(k=>Array.isArray(preview[k])&&preview[k].length<UI.s[k].length).map(k=>(UI.s[k].length-preview[k].length)+' '+k).join(', ');
    UI.confirm('Delete '+find(UI.s[table],id).name+'?','This removes '+counts+'. You can export a backup in Settings first.',()=>save(s=>removeBranch(s,table,id)));
  };
  actions['merge-topic']=id=>{
    const s=UI.s,targets=s.topics.filter(t=>t.id!==id&&Study.courseOf(s,t.id)===Study.courseOf(s,id));
    if(!targets.length)throw Error('Add another topic to this course first.');
    modal('Merge topic',select('target','Move all records to',targets.map(t=>option(t.id,t.name)).join(''))+'<p>The original topic will be removed. Practice history follows the records.</p>',f=>save(d=>{
      for(const table of ['materials','items','tasks','attempts','sessions'])for(const r of d[table])if(r.topic===id)r.topic=f.target;
      for(const e of d.exams)e.topics=[...new Set(e.topics.map(t=>t===id?f.target:t))];d.topics=d.topics.filter(t=>t.id!==id);topicId=f.target;
    }),'Merge topics');
  };
  actions['split-topic']=id=>{
    const s=UI.s,original=find(s.topics,id),materials=s.materials.filter(m=>m.topic===id),questions=Study.itemsOf(s,id);
    if(!materials.length&&!questions.length)throw Error('Add a material or question before splitting this topic.');
    const check=(type,rec,text)=>'<label><input type="checkbox" name="'+type+'" value="'+esc(rec.id)+'"> '+esc(text)+'</label>';
    modal('Split topic',input('name','New topic name')+
      '<fieldset><legend>Move materials</legend><div class="stack">'+materials.map(r=>check('materials',r,r.name)).join('')+'</div></fieldset>'+
      '<fieldset><legend>Move questions</legend><div class="stack">'+questions.map(r=>check('questions',r,r.prompt)).join('')+'</div></fieldset>'+
      '<p>Question history follows the selected questions. Both topics remain in the same chapter.</p>',(f,form)=>save(d=>{
        const data=new FormData(form);
        const materials=new Set(data.getAll('materials')),questions=new Set(data.getAll('questions'));
        if(!materials.size&&!questions.size)throw Error('Select at least one material or question to move.');
        const next=Study.record({chapter:original.chapter,name:f.name.trim()});
        d.topics.push(next);
        for(const m of d.materials)if(materials.has(m.id))m.topic=next.id;
        for(const i of d.items)if(questions.has(i.id))i.topic=next.id;
        for(const a of d.attempts)if(questions.has(a.item))a.topic=next.id;
        for(const e of d.exams)if(e.topics.includes(id))e.topics.push(next.id);
        topicId=next.id;
      }),'Split topic');
  };
  function commonMaterial(r){return input('name','Title',r?.name||'')+select('topic','Topic',topicOptions(UI.s,r?.topic||topicId))+select('source','Source',['Personal note','Professor material','Professor answer key','Homework','Practice exam','Study guide','Sample reference'].map(a=>option(a,a,r?.source)).join(''));}
  actions['edit-material']=id=>{
    const r=find(UI.s.materials,id),note=!r||['note','txt'].includes(r.type);
    modal(r?'Edit material':'Add note',commonMaterial(r)+(note?area('body','Text',r?.body||'','required maxlength="100000"'):'')+(r?btn('Delete material','delete-material',id,'danger'):''),f=>save(s=>{
      const m=find(s.materials,id)||Study.record({type:'note',revision:0});
      if(r){for(const i of s.items.filter(i=>i.material===id))i.stale=true;}
      Object.assign(m,{name:f.name.trim(),topic:f.topic,source:f.source,revision:m.revision+1});if(note)m.body=f.body;if(!r)s.materials.push(m);
    }));
  };
  actions['delete-material']=id=>UI.confirm('Delete this material?','Questions keep their source label and are flagged for review.',()=>save(s=>{s.materials=s.materials.filter(r=>r.id!==id);for(const i of s.items.filter(r=>r.material===id)){i.material='';i.stale=true;}}));
  actions['upload-material']=()=>modal('Add a source file',label('File · up to 5 MB','<input name="file" type="file" accept=".txt,.png,.jpg,.jpeg,.pdf,.docx,.pptx" required>')+select('source','Source',['Professor material','Professor answer key','Personal note','Homework','Study guide','Practice exam'].map(a=>option(a,a)).join(''))+'<p class="muted">Text opens here. Images can be viewed, and PDF or Office files can be saved to open on your device. Link questions to pages or slides yourself.</p>',async(f,form)=>{
    const file=form.elements.file.files[0],type=file.name.split('.').pop().toLowerCase();if(file.size>5*1024*1024||!['txt',...Object.keys(mime)].includes(type))throw Error('Choose a supported file up to 5 MB.');
    const raw=new Uint8Array(await file.arrayBuffer());
    const sig={png:[137,80,78,71,13,10,26,10],jpg:[255,216,255],jpeg:[255,216,255],pdf:[37,80,68,70,45],docx:[80,75,3,4],pptx:[80,75,3,4]};
    if(sig[type]&&!sig[type].every((v,i)=>raw[i]===v))throw Error('The file contents do not match its extension.');
    let body;if(type==='txt'){try{body=new TextDecoder('utf-8',{fatal:true}).decode(raw);}catch{throw Error('Choose a UTF-8 text file.');}}else body=Store.b64(raw);
    await save(s=>s.materials.push(Study.record({topic:topicId,name:file.name,source:f.source,revision:1,type,body})));
  },'Save file');
  function download(blob,name){const u=URL.createObjectURL(blob),a=document.createElement('a');a.href=u;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(u),60000);}
  UI.download=download;
  actions['open-material']=id=>{
    const r=find(UI.s.materials,id);
    let body;if(['note','txt'].includes(r.type))body='<p class="note-text">'+esc(r.body)+'</p>';
    else if(['png','jpg','jpeg'].includes(r.type))body='<img class="material-image" alt="'+esc(r.name)+'" src="data:'+mime[r.type]+';base64,'+esc(r.body)+'">'+btn('Save original file','download-file',id);
    else body='<p>Open the saved original in a compatible app on this device.</p>'+btn('Save original file','download-file',id);
    modal(r.name,body);
  };
  actions['download-file']=id=>{const r=find(UI.s.materials,id);download(new Blob([Store.bytes(r.body)],{type:mime[r.type]}),r.name);};
  function keyEditor(type,r){
    if(type==='journal')return area('answer','Answer key · one line per account',r?.answer?.map?.(row=>row[0]+' | '+row[1]+' | '+(row[2]/100).toFixed(2)).join('\n')||'')+'<small>Example format: Cash | debit | 125.00</small>';
    if(type==='number')return input('answer','Expected number',r?.answer??'','number','required step="any"')+select('unit','Unit',['USD','%','units'].map(v=>option(v,v,r?.unit)).join(''));
    return area('answer',type==='short'?'Accepted answers · separate alternatives with |':'Back of card',r?.answer||'');
  }
  actions['edit-item']=id=>{
    const s=UI.s,r=find(s.items,id);if(!s.topics.length){throw Error('Create a course, chapter and topic first.');}
    const type=r?.type||'card',topic=r?.topic||topicId||s.topics[0].id;
    const fields=select('topic','Topic',topicOptions(s,topic))+select('type','Question type',Object.entries(types).map(([v,n])=>option(v,n,type)).join(''),'data-change="item-type"')+
      area('prompt','Question',r?.prompt||'')+'<div id="key-fields">'+keyEditor(type,r)+'</div>'+area('hint','Hint',r?.hint||'','maxlength="3000"')+area('explain','Explanation',r?.explain||'','maxlength="3000"')+
      select('material','Source',option('','Manual entry',r?.material)+s.materials.map(m=>option(m.id,nameOf(s,m.topic)+' / '+m.name,r?.material)).join(''),'')+
      input('locator','Page, slide or source label',r?.locator||'','text','maxlength="250"')+select('difficulty','Difficulty',[1,2,3].map((n,i)=>option(n,['Easy','Standard','Challenging'][i],r?.difficulty||2)).join(''))+(r?btn('Delete question','delete-item',id,'danger'):'');
    modal(r?'Edit question':'Create question',fields,f=>save(d=>{
      let answer=f.answer.trim();if(f.type==='number')answer=Study.numeric(answer);if(f.type==='journal'){
        answer=answer.split('\n').filter(l=>l.trim()).map(l=>{const [a,side,v]=l.split('|').map(x=>x.trim());return [a,side?.toLowerCase(),Study.money(v)];});
        if(answer.length<2||answer.some(([a,side,v])=>!a||!['credit','debit'].includes(side)||!Number.isFinite(v)||v<=0)||answer.reduce((a,[,side,n])=>a+(side==='debit'?n:-n),0)!==0)throw Error('Enter a balanced key using account | debit or credit | amount.');
      }
      const item=find(d.items,id)||Study.record({bookmarked:false,revision:0});
      Object.assign(item,{topic:f.topic,type:f.type,prompt:f.prompt.trim(),answer,hint:f.hint,explain:f.explain,material:f.material,locator:f.locator,
        unit:f.unit||'',difficulty:Number(f.difficulty),revision:item.revision+1,sourceRevision:find(d.materials,f.material)?.revision||0,stale:false});
      if(!r)d.items.push(item);else delete item.schedule;
    }));
  };
  UI.changes['item-type']=el=>document.querySelector('#key-fields').innerHTML=keyEditor(el.value,null);
  actions['delete-item']=id=>UI.confirm('Delete this question?','Past answers stay in your study history.',()=>save(s=>{s.items=s.items.filter(i=>i.id!==id);}));
})();
