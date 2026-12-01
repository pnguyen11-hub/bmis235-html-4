'use strict';
(()=>{
  const {heading,esc,btn,link,select,input,area,label,option,topicOptions,empty,save,toast,modal,actions,views}=UI;
  const labels={card:'Flashcard',short:'Short answer',number:'Calculation',journal:'Journal entry'};
  let session=null,filter='due',topicFilter='',courseFilter='',kindFilter='',mode='regular',limit=null,difficulty='',summary=null;
  let clock=Date.now(),lastActive=clock,seconds=0,active=0;
  const resetClock=()=>{clock=Date.now();lastActive=clock;seconds=0;};
  function tick(){
    const now=Date.now();
    if(session&&!document.hidden&&!session.paused&&now-lastActive<90000){
      const elapsed=Math.min(5,(now-clock)/1000);
      active+=elapsed;
      if(!session.feedback)seconds+=elapsed;
    }
    clock=now;
  }
  setInterval(tick,1000);
  ['keydown','pointerdown','input'].forEach(event=>document.addEventListener(event,()=>{tick();lastActive=Date.now();}));
  document.addEventListener('visibilitychange',()=>{clock=Date.now();lastActive=clock;});
  const source=(s,i)=>[s.materials.find(m=>m.id===i.material)?.name,i.locator].filter(Boolean).join(' · ')||'Manual entry';
  const missed=(s,id)=>s.attempts.some(a=>a.item===id&&a.correct===false);
  function queue(s){
    const byTopic=new Map();
    const selected=s.items.filter(i=>(!topicFilter||i.topic===topicFilter)&&(!courseFilter||Study.courseOf(s,i.topic)===courseFilter)&&(!kindFilter||i.type===kindFilter)&&(!difficulty||String(i.difficulty)===difficulty)&&
      (filter==='due'?Study.due(i):filter==='new'?!i.schedule:filter==='scheduled'?i.schedule&&Study.due(i):filter==='missed'?missed(s,i.id):filter==='weak'?Study.topicStatus(s,i.topic)==='Review needed':filter==='bookmarks'?i.bookmarked:true));
    selected.sort((a,b)=>(mode==='exam'?(Number(missed(s,b.id))-Number(missed(s,a.id))):0)||(a.schedule?.due||0)-(b.schedule?.due||0)||a.created-b.created);
    for(const i of selected){if(!byTopic.has(i.topic))byTopic.set(i.topic,[]);byTopic.get(i.topic).push(i.id);}
    const mixed=[];while([...byTopic.values()].some(list=>list.length)){for(const list of byTopic.values())if(list.length)mixed.push(list.shift());}
    return mixed;
  }
  function key(i){
    if(i.type==='journal')return '<ul>'+i.answer.map(([a,side,v])=>'<li>'+esc(a)+' · '+esc(side)+' $'+(v/100).toFixed(2)+'</li>').join('')+'</ul>';
    return '<p>'+esc(i.type==='short'?String(i.answer).split('|').join(' / '):i.answer)+(i.type==='number'?' '+esc(i.unit):'')+'</p>';
  }
  function row(value={}){
    return '<tr><td><input aria-label="Account" list="account-list" class="jr-account" maxlength="120" value="'+esc(value.account)+'"></td>'+
      '<td><input aria-label="Debit" inputmode="decimal" class="jr-debit" value="'+esc(value.debit)+'"></td>'+
      '<td><input aria-label="Credit" inputmode="decimal" class="jr-credit" value="'+esc(value.credit)+'"></td></tr>';
  }
  const journal=s=>'<div class="table-wrap"><table class="journal"><thead><tr><th>Account</th><th>Debit ($)</th><th>Credit ($)</th></tr></thead><tbody id="journal-rows">'+(Array.isArray(session.draft)?session.draft.map(row).join(''):row()+row())+'</tbody></table></div><datalist id="account-list">'+[...new Set(s.items.filter(i=>i.type==='journal').flatMap(i=>i.answer.map(r=>r[0])))].sort().map(a=>option(a,a)).join('')+'</datalist>'+btn('Add row','journal-row');
  function practice(s){
    const i=s.items.find(i=>i.id===session.ids[session.index]);if(!i){session=null;return views.review(s);}
    let html=heading('Smart Review',session.paused?'Session paused':'Recall practice','Question '+(session.index+1)+' of '+session.ids.length+' · '+(mode==='exam'?'Exam preparation':'Regular study'),btn('End session','finish-review'));
    html+='<progress class="review-progress" aria-label="Session progress" max="'+session.ids.length+'" value="'+(session.index+Number(!!session.feedback))+'"></progress>';
    if(session.paused)return html+empty('Take a break','Your recorded answers are saved.',btn('Resume','pause-review','','primary'));
    html+='<section class="panel"><div class="section-head"><p class="eyebrow">'+esc(labels[i.type])+' · '+esc(s.topics.find(t=>t.id===i.topic)?.name)+'</p><div class="actions">'+btn(i.bookmarked?'Bookmarked':'Bookmark','bookmark',i.id)+btn('Pause','pause-review')+'</div></div><h2>'+esc(i.prompt)+'</h2>';
    if(i.stale)html+='<p class="notice">The source changed. Check this question’s key in My courses.</p>';
    const a=session.feedback&&s.attempts.find(a=>a.id===session.feedback);
    if(a){
      html+='<div class="feedback"><p class="eyebrow">'+(a.correct===true?'Correct':a.correct===false?'Review this answer':'Self-check')+'</p><p>'+esc(a.detail)+'</p>'+UI.comparison(i.type==='journal'?Study.journalFeedback(a.answer,a.input):null)+'<h3>Answer key</h3>'+key({...i,answer:a.answer})+'<p>'+esc(i.explain)+'</p><small>Source · '+esc(source(s,i))+'</small></div>'+
        '<p><strong>How well did you recall it?</strong></p><div class="actions">'+['Again','Hard','Good','Easy'].map(v=>btn(v,'rate',v,a.rating===v?'primary':'secondary')).join('')+'</div><p class="muted">Next review · '+UI.stamp(i.schedule.due)+'. '+esc(i.schedule.reason)+'</p><div class="actions">'+
        btn(session.index===session.ids.length-1?'Finish session':'Next question','next-item','','primary')+(a.correct===false?btn('Try again','retry-item'):'')+(similarAvailable(s,i)?btn('Similar question','similar-question',i.id):'')+'</div>';
    }else{
      html+='<div id="response">'+(i.type==='journal'?journal(s):i.type==='card'?area('response','Your recall (optional)',session.draft||'','maxlength="5000"'):input('response',i.type==='number'?'Your answer ('+i.unit+')':'Your answer',session.draft||'','text','maxlength="1000" autocomplete="off"'))+'</div>'+
        '<p id="answer-error" role="alert"></p><div class="actions">'+btn(i.type==='card'?'Reveal answer':'Check answer','answer-item','','primary')+
        (i.hint?btn('Show hint','hint-item'):'')+'</div><p id="hint" class="notice" '+(session.hinted?'':'hidden')+'>'+esc(i.hint)+'</p>';
    }
    return html+'</section>';
  }
  views.review=s=>{
    if(session)return practice(s);
    if(summary)return recap(s);
    const ids=queue(s);
    let html=heading('Practice','Smart Review','Recall what you know, then check your answer.',btn('Create question','edit-item'));
    const available=Math.min(ids.length,Math.max(1,Math.floor(getLimit(s)/2)));
    const ready=s.items.filter(i=>Study.due(i)).length;
    html+='<section class="panel recommendation"><div><h2>Set up a review</h2><p>'+ids.length+' matching questions · Estimated '+available*2+' min</p></div><div class="actions">'+
      (ids.length?btn('Start review','start-review','','primary'):link('Open courses','courses'))+(ready?btn('Start recommended review','recommended-review'):'')+'</div></section>';
    return html+'<section class="panel"><h2>Session setup</h2><div class="fields">'+
      select('pool','Question pool',Object.entries({due:'Due and new',new:'New questions',scheduled:'Due reviews',all:'All questions',missed:'Previously missed',weak:'Weak topics',bookmarks:'Bookmarked'}).map(([k,v])=>option(k,v,filter)).join(''),'data-change="rv-pool"')+
      select('course','Course',option('','All courses',courseFilter)+s.courses.map(c=>option(c.id,c.name,courseFilter)).join(''),'data-change="rv-course"')+
      select('topic','Topic',option('','Mixed topics',topicFilter)+s.topics.filter(t=>!courseFilter||Study.courseOf(s,t.id)===courseFilter).map(t=>option(t.id,t.name,topicFilter)).join(''),'data-change="rv-topic"')+
      select('kind','Question type',option('','All types',kindFilter)+Object.entries(labels).map(([k,v])=>option(k,v,kindFilter)).join(''),'data-change="rv-type"')+
      select('mode','Study mode',option('regular','Regular study',mode)+option('exam','Exam preparation',mode),'data-change="rv-mode"')+
      select('difficulty','Difficulty',option('','Any difficulty',difficulty)+[1,2,3].map((n,i)=>option(n,['Easy','Standard','Challenging'][i],difficulty)).join(''),'data-change="rv-difficulty"')+
      input('limit','Session budget (minutes)',getLimit(s),'number','min="1" max="240" data-change="rv-limit"')+'</div></section>';
  };
  const onFilter=(key,set)=>UI.changes['rv-'+key]=el=>{set(el.value);UI.render();};
  onFilter('pool',v=>filter=v);onFilter('course',v=>{courseFilter=v;topicFilter='';});onFilter('topic',v=>topicFilter=v);onFilter('type',v=>kindFilter=v);onFilter('mode',v=>mode=v);onFilter('limit',v=>limit=Math.min(240,Math.max(1,Number(v)||15)));
  onFilter('difficulty',v=>difficulty=v);
  const getLimit=s=>limit??Study.sessionBudget(s);
  function recap(s){
    const attempts=s.attempts.filter(a=>a.session===summary),record=s.sessions.find(x=>x.id===summary);
    const first=Study.stats({attempts}).first,correct=attempts.filter(a=>a.correct===true).length,wrong=attempts.filter(a=>a.correct===false).length;
    const items=s.items.filter(i=>attempts.some(a=>a.item===i.id)).sort((a,b)=>(a.schedule?.due||0)-(b.schedule?.due||0));
    const topics=[...new Set(attempts.map(a=>s.topics.find(t=>t.id===a.topic)?.name).filter(Boolean))];
    return heading('Smart Review','Session summary',topics.join(' · '),btn('New session','new-session','','primary'))+
      '<section class="panel"><h2>Practice results</h2><p>'+new Set(attempts.map(a=>a.item)).size+' questions attempted · '+correct+' correct · '+wrong+' incorrect</p>'+
      '<p>First attempts · '+first.right+' of '+first.total+' correct</p><p>'+Study.duration(Study.sessionSeconds(record))+' in session · '+
      Study.duration(attempts.reduce((n,a)=>n+a.seconds,0))+' answering</p><p>'+wrong+' mistakes recorded</p>'+
      (items.length?'<h3>Upcoming reviews</h3>'+items.filter(i=>i.schedule).map(i=>'<div class="list-row"><span>'+esc(i.prompt)+'</span><time>'+UI.stamp(i.schedule.due)+'</time></div>').join(''):'')+
      '<div class="actions">'+(wrong?link('Revisit mistakes','mistakes'):link('See progress','analytics'))+link('Open planner','planner')+'</div></section>';
  }
  actions['new-session']=()=>{summary=null;UI.render();};
  async function start(ids,budget=getLimit(UI.s),task=null){
    if(!ids.length){toast('Add a question for this topic first.');return;}
    const chosen=ids.slice(0,Math.max(1,Math.floor(budget/2))),s=UI.s,id=Study.uid();
    await save(d=>d.sessions.push(Study.record({id,topic:s.items.find(q=>q.id===chosen[0]).topic,end:Date.now(),minutes:0,task:task||'',closed:false,activeSeconds:0})));
    active=0;summary=null;session={id,ids:chosen,index:0,event:Study.uid(),feedback:'',hinted:false,draft:'',budget};resetClock();location.hash='review';UI.render();
  }
  actions['start-review']=()=>start(queue(UI.s));actions['practice-topic']=id=>{topicFilter=id;courseFilter='';kindFilter='';difficulty='';filter='all';return start(queue(UI.s));};
  UI.practiceBlock=(topic,minutes,task,kind)=>{topicFilter=topic;courseFilter='';kindFilter='';difficulty='';filter='all';if(kind==='exam')mode='exam';return start(queue(UI.s),minutes,task);};
  actions['recommended-review']=()=>{topicFilter='';courseFilter='';kindFilter='';difficulty='';filter='due';return start(queue(UI.s));};
  function similarAvailable(s,i){return s.kind==='guest'&&['cash-service','insurance'].includes(i.generatedFrom||i.id)&&s.items.some(q=>q.id===(i.generatedFrom||i.id)&&Study.hasTemplate(q));}
  actions['similar-question']=async id=>{
    const s=UI.s,current=s.items.find(i=>i.id===id);
    if(!current||!similarAvailable(s,current))return;
    const base=s.items.find(i=>i.id===(current.generatedFrom||current.id));
    const next=Study.similarQuestion(base,s.items.filter(i=>i.generatedFrom===base.id).length);
    if(!next)return;
    await save(d=>d.items.push(next));
    if(session){session.ids.splice(session.index+1,0,next.id);session.index++;clearQuestion();UI.render();}
    else await start([next.id]);
  };
  UI.canPracticeSimilar=similarAvailable;
  actions['practice-item']=id=>start([id]);
  actions['journal-row']=()=>document.querySelector('#journal-rows').insertAdjacentHTML('beforeend',row());
  actions['hint-item']=()=>{session.hinted=true;document.querySelector('#hint').hidden=false;};
  actions['bookmark']=async id=>{await save(s=>{const i=s.items.find(i=>i.id===id);i.bookmarked=!i.bookmarked;});const b=document.querySelector('[data-act="bookmark"]');b.textContent=UI.s.items.find(i=>i.id===id).bookmarked?'Bookmarked':'Bookmark';};
  function pause(){
    if(!session||session.paused)return;
    tick();
    const item=UI.s.items.find(q=>q.id===session.ids[session.index]);
    if(item&&!session.feedback&&document.querySelector('#response'))session.draft=readResponse(item);
    session.paused=true;
  }
  actions['pause-review']=()=>{
    if(session.paused)session.paused=false;
    else pause();
    clock=Date.now();lastActive=clock;UI.render();
  };
  function readResponse(i){
    if(i.type==='journal')return [...document.querySelectorAll('#journal-rows tr')].map(tr=>({account:tr.querySelector('.jr-account').value,debit:tr.querySelector('.jr-debit').value,credit:tr.querySelector('.jr-credit').value}));
    return document.querySelector('[name="response"]').value;
  }
  actions['answer-item']=async()=>{
    const i=UI.s.items.find(i=>i.id===session.ids[session.index]),input=readResponse(i),result=Study.grade(i,input);
    if(result.invalid){document.querySelector('#answer-error').textContent=result.invalid;return;}
    tick();const now=Date.now(),spent=Math.round(seconds);
    await save(s=>{
      const q=s.items.find(q=>q.id===i.id);Study.recordAttempt(s,q,input,result,{id:session.event,session:session.id,now,hinted:session.hinted,seconds:spent});
      const row=s.sessions.find(x=>x.id===session.id);row.end=now;row.activeSeconds=Math.round(active);row.minutes=s.attempts.filter(a=>a.session===row.id).reduce((sum,a)=>sum+a.seconds,0)/60;
    });session.feedback=session.event;UI.render();
  };
  actions.rate=async rating=>{await save(s=>Study.rate(s,session.feedback,rating));UI.render();};
  function clearQuestion(){Object.assign(session,{event:Study.uid(),feedback:'',hinted:false,draft:''});resetClock();}
  actions['retry-item']=()=>{clearQuestion();UI.render();};
  async function finish(){
    if(!session)return;tick();const id=session.id;
    await save(s=>{const r=s.sessions.find(r=>r.id===id);if(!r||r.closed)return;
      r.end=Date.now();r.closed=true;r.activeSeconds=Math.round(active);
      const task=s.tasks.find(t=>t.id===r.task&&!t.done);
      if(task&&r.activeSeconds>0){
        const remaining=Math.max(0,task.minutes-Math.ceil(r.activeSeconds/60));
        task.done=remaining===0;if(task.done)task.completedAt=r.end;
        if(!task.done)task.minutes=remaining;
      }});
    session=null;summary=id;UI.render();toast('Session saved.');
  }
  actions['finish-review']=finish;actions['next-item']=async()=>{if(session.index+1>=session.ids.length)return finish();session.index++;clearQuestion();UI.render();};
  UI.resetReview=()=>{session=null;filter='due';topicFilter='';courseFilter='';kindFilter='';mode='regular';limit=null;difficulty='';summary=null;active=0;resetClock();};
  UI.onRouteChange((from,to)=>{if(from==='review'&&to!=='review')pause();});
})();
