'use strict';
(()=>{
  const {esc,btn,link,heading,empty,select,option,input,save,modal,actions,views}=UI;
  const pct=r=>r.total?Math.round(100*r.right/r.total)+'%':'—';
  const ratio=r=>r.right+' of '+r.total;
  const metric=(label,value,note)=>'<article class="stat"><p class="eyebrow">'+esc(label)+'</p><strong>'+esc(value)+'</strong><p class="muted">'+esc(note)+'</p></article>';
  const name=(s,id)=>s.topics.find(t=>t.id===id)?.name||'Archived topic';
  const forCourse=(s,id)=>s.topics.filter(t=>Study.courseOf(s,t.id)===id);
  const percent=r=>r.total?100*r.right/r.total:0;
  const charts={activity:'Study activity',accuracy:'First-attempt accuracy',recall:'Delayed recall',time:'Study time by course',mistakes:'Mistake frequency',topics:'Topic progress'};
  const searchBox=(form,fields,label='Apply filters')=>'<form class="toolbar" id="'+form+'">'+fields+'<button class="button secondary">'+label+'</button></form>';
  let metricType='activity',selectedChart='',chartScope='',analyticsCourse='',rangeKey='7',from='',to='';
  let mistakeCourse='',mistakeChapter='',mistakeTopic='',mistakeSearch='',mistakeStatus='';
  UI.resetInsightFilters=()=>{
    metricType='activity';selectedChart=chartScope=analyticsCourse=from=to='';rangeKey='7';
    mistakeCourse=mistakeChapter=mistakeTopic=mistakeSearch=mistakeStatus='';
  };
  const itemSearch=(s,course,chapter,topic,change)=>'<div class="fields">'+
    select('course','Course',option('','All courses',course)+s.courses.map(c=>option(c.id,c.name,course)).join(''),'data-change="'+change+'"')+
    select('chapter','Chapter',option('','All chapters',chapter)+s.chapters.filter(c=>!course||c.course===course).map(c=>option(c.id,c.name,chapter)).join(''),'data-change="'+change+'"')+
    select('topic','Topic',option('','All topics',topic)+s.topics.filter(t=>(!course||Study.courseOf(s,t.id)===course)&&(!chapter||t.chapter===chapter)).map(t=>option(t.id,t.name,topic)).join(''),'')+'</div>';
  const courseSelect=(s,id)=>select('course','Course',option('','All courses',id)+s.courses.map(c=>option(c.id,c.name,id)).join(''),'');
  const attemptCount=arr=>new Set(arr.map(a=>a.item)).size;
  const activeSeconds=arr=>arr.reduce((n,x)=>n+Study.sessionSeconds(x),0);
  const scoped=(rows,from,to,read)=>rows.filter(row=>read(row)>=from&&read(row)<to);

  function chart(bars,scope){
    if(!bars.length)return '<p class="muted">No data in this range.</p>';
    const chosen=(scope===chartScope&&bars.find(b=>b.key===selectedChart))||bars.at(-1);
    const max=Math.max(1,...bars.map(b=>b.value));
    return '<div class="chart-scroll"><div class="chart-bars" style="--bars:'+bars.length+'">'+bars.map(b=>
      '<button class="chart-day '+(b.key===chosen.key?'active':'')+'" aria-pressed="'+(b.key===chosen.key)+'" aria-label="'+esc(b.detail)+'" data-act="chart-bar" data-id="'+esc(scope+'|'+b.key)+'">'+
      '<span class="chart-track"><span class="chart-ink" style="height:'+Math.round(100*b.value/max)+'%"></span></span><small>'+esc(b.label)+'</small></button>'
    ).join('')+'</div></div><p class="muted" aria-live="polite">'+esc(chosen.detail)+'</p>';
  }
  actions['chart-bar']=id=>{[chartScope,selectedChart]=id.split('|');UI.render();};
  function periodBars(attempts,start,end,days,mode){
    const chunk=Math.max(1,Math.ceil(days/9)),bars=[];
    for(let n=0;n<days;n+=chunk){
      const day=Study.plusDays(start,n),last=Math.min(+Study.plusDays(day,chunk),end);
      const rows=scoped(attempts,+day,last,r=>r.now),stats=Study.stats({attempts:rows});
      const value=mode==='accuracy'?percent(stats.first):mode==='recall'?percent(stats.delayed):mode==='mistakes'?stats.misses:rows.length;
      const evidence=mode==='accuracy'?pct(stats.first)+' ('+ratio(stats.first)+')':mode==='recall'?pct(stats.delayed)+' ('+ratio(stats.delayed)+')':
        mode==='mistakes'?stats.misses+' mistakes':rows.length+' attempts';
      const date=UI.date(day);
      bars.push({key:Study.dateKey(day),label:date,value,detail:date+(chunk>1?'–'+UI.date(last-1):'')+' · '+evidence});
    }
    return bars;
  }
  function topicRows(s,topics=s.topics){
    return topics.map(t=>{
      const a=Study.stats(s,t.id),status=Study.topicStatus(s,t.id),items=Study.itemsOf(s,t.id);
      return '<div class="list-row"><div><strong>'+esc(t.name)+'</strong><p class="muted">'+esc(status)+' · '+ratio(a.first)+' first attempts correct</p></div>'+
        (items.length?btn('Practice','practice-topic',t.id):btn('Open topic','open-topic',t.id))+'</div>';
    }).join('')||'<p class="muted">Add a course and topic to track progress.</p>';
  }
  actions['open-topic']=id=>UI.openCourseTopic(id);

  views.dashboard=s=>{
    const plan=Planner.build(s),today=plan.days[0],next=plan.days.flatMap(day=>day.blocks)[0];
    const nextWindow=plan.days.find(day=>day.available>0);
    const date=new Date().toLocaleDateString([],{weekday:'long',month:'long',day:'numeric'});
    const course=s.courses.find(c=>c.id===next?.course);
    const week=Study.dateRange('7'),recent=scoped(s.attempts,week.start,week.end,a=>a.now),recentStats=Study.stats({attempts:recent});
    const weak=s.topics.filter(t=>Study.topicStatus(s,t.id)==='Review needed');
    const reviews=s.items.filter(i=>i.schedule).sort((a,b)=>a.schedule.due-b.schedule.due).slice(0,4);
    const nextTitle=next?next.name:'Plan your next study session';
    const timing=next?(Study.dateKey(next.start)===today.key?'Today · '+UI.time(next.start):UI.stamp(next.start)):
      nextWindow?UI.stamp(nextWindow.slots[0][0]):'No study time set in the next seven days';
    const action=next&&next.start<=Date.now()+60000?btn(next.kind==='learn'?'Open study topic':'Start session','dashboard-practice',next.id,'primary'):link('Open planner','planner','primary');
    return heading('Study workspace','Dashboard',date)+
      '<section class="panel recommendation color-'+Study.colorOf(course)+'"><div><p class="eyebrow">Next study session</p><h2>'+esc(nextTitle)+'</h2><p>'+
      esc(next?(course?.name||'')+' · '+next.minutes+' min · '+timing:timing)+'</p><p class="muted">'+
      esc(next?next.reason:'Adjust availability or add a topic to get a recommendation.')+'</p></div>'+action+'</section>'+
      '<div class="grid three">'+metric('Today’s plan',today.total+' min',Study.duration(today.used*60)+' logged · '+today.available+' min available')+
      metric('Review queue',s.items.filter(i=>Study.due(i)).length,'New or due now')+metric('First-try accuracy',pct(recentStats.first),ratio(recentStats.first)+' this week')+'</div>'+
      '<div class="grid two"><section class="panel"><h2>Today’s agenda</h2>'+
      (today.blocks.map(block=>UI.planRow(s,block)).join('')||'<p class="muted">'+(today.available===0?'No study time remains today.':'No activities are scheduled for today.')+'</p>')+
      '</section><section class="panel"><div class="section-head"><h2>Upcoming exams</h2>'+btn('Add exam','edit-exam')+'</div>'+UI.examList(s)+'</section></div>'+
      '<div class="grid two"><section class="panel"><h2>Topics to revisit</h2>'+(weak.length?topicRows(s,weak):'<p class="muted">Weak topics appear here after you start practice.</p>')+
      '</section><section class="panel"><h2>Upcoming reviews</h2>'+(reviews.map(i=>'<div class="list-row"><div><strong>'+esc(name(s,i.topic))+
      '</strong><p>Due '+UI.stamp(i.schedule.due)+'</p></div></div>').join('')||'<p class="muted">Answer a question to set its next review date.</p>')+'</section></div>'+
      '<div class="grid two"><section class="panel"><h2>Course progress</h2>'+(s.courses.map(c=>{
        const topics=forCourse(s,c.id),studied=topics.filter(t=>Study.topicStatus(s,t.id)!=='Not studied').length;
        return '<div class="list-row"><strong>'+esc(c.name)+'</strong><span>'+studied+' of '+topics.length+' topics studied</span></div>';
      }).join('')||'<p class="muted">Add a course to track study progress.</p>')+link('My courses','courses','ghost')+
      '</section><section class="panel"><h2>Last seven days</h2>'+chart(periodBars(recent,week.start,week.end,week.count,'activity'),'dashboard')+
      link('Learning analytics','analytics','ghost')+'</section></div>'+
      (plan.unfinished.length?'<p class="notice">Some work is outside the current plan. '+link('See planner','planner','ghost')+'</p>':'')+
      (s.kind==='guest'?'<p class="muted">Guest demo · Accounting questions are sample material.</p>':'');
  };
  actions['dashboard-practice']=id=>{
    const b=Planner.build(UI.s).days.flatMap(d=>d.blocks).find(b=>b.id===id);if(b)return UI.startPlanned(b);
  };

  const causes=['Unclassified','Concept misunderstanding','Incorrect formula','Incorrect account','Incorrect debit or credit side','Incorrect transaction amount','Calculation error','Incorrect procedure','Misread the question','Memory lapse','Other'];
  function setMistakeFilters(form){
    const f=new FormData(form);
    mistakeCourse=f.get('course');mistakeChapter=f.get('chapter');mistakeTopic=f.get('topic');
    mistakeSearch=f.get('search');mistakeStatus=f.get('status');
    const s=UI.s;
    if(mistakeChapter&&mistakeCourse&&s.chapters.find(c=>c.id===mistakeChapter)?.course!==mistakeCourse)mistakeChapter='';
    if(mistakeTopic&&((mistakeCourse&&Study.courseOf(s,mistakeTopic)!==mistakeCourse)||(mistakeChapter&&s.topics.find(t=>t.id===mistakeTopic)?.chapter!==mistakeChapter)))mistakeTopic='';
    UI.render();
  }
  UI.changes['mistake-scope']=el=>setMistakeFilters(el.form);
  document.addEventListener('submit',event=>{
    if(event.target.id==='mistake-filters'){event.preventDefault();setMistakeFilters(event.target);}
  });
  views.mistakes=s=>{
    const all=s.attempts.filter(a=>a.correct===false),search=mistakeSearch.trim().toLowerCase();
    const rows=all.filter(a=>(!mistakeCourse||Study.courseOf(s,a.topic)===mistakeCourse)&&
      (!mistakeChapter||s.topics.find(t=>t.id===a.topic)?.chapter===mistakeChapter)&&(!mistakeTopic||a.topic===mistakeTopic)&&
      (!search||(a.prompt+' '+a.cause+' '+(a.findings||[]).join(' ')).toLowerCase().includes(search))&&
      (!mistakeStatus||Study.mistakeResolved(s,a)===(mistakeStatus==='resolved'))).reverse();
    return heading('Practice history','Mistake notebook','Review wrong answers, check the cause and practice again.')+
      searchBox('mistake-filters',itemSearch(s,mistakeCourse,mistakeChapter,mistakeTopic,'mistake-scope')+
        input('search','Search mistakes',mistakeSearch,'search','maxlength="180"')+
        select('status','Status',option('','All statuses',mistakeStatus)+option('open','Unresolved',mistakeStatus)+option('resolved','Resolved',mistakeStatus),''))+
      (rows.length?rows.map(a=>{
        const journal=Array.isArray(a.answer)&&Array.isArray(a.input)?Study.journalFeedback(a.answer,a.input):null;
        const errors=journal?.findings||a.findings||[],resolved=Study.mistakeResolved(s,a),current=s.items.find(i=>i.id===a.item);
        const history=s.attempts.filter(x=>x.item===a.item).slice(-5).reverse();
        return '<article class="panel"><div class="section-head"><div><p class="eyebrow">'+esc(name(s,a.topic))+' · '+UI.date(a.now)+'</p><h2>'+esc(a.prompt)+'</h2></div>'+
          '<span class="badge">'+(resolved?'Resolved':'Unresolved')+'</span></div>'+
          (journal?UI.comparison(journal):'<p><strong>Your answer</strong> '+esc(a.input)+'</p><p><strong>Saved key</strong> '+esc(String(a.answer).replaceAll('|',' / '))+'</p>')+
          '<p>'+esc(journal?.detail||a.detail)+'</p>'+(errors.length?'<p class="muted">Detected · '+esc(errors.join(' · '))+'</p>':'')+
          '<p class="muted">'+all.filter(x=>x.item===a.item).length+' misses · '+Study.duration(a.seconds)+' answering'+
          (current?.schedule?' · Next review due '+UI.stamp(current.schedule.due):'')+'</p>'+
          '<details><summary>Recent answer history</summary>'+history.map(x=>'<p>'+UI.stamp(x.now)+' · '+(x.correct===true?'Correct':x.correct===false?'Incorrect':'Self-check')+
            (x.hinted?' · Hint used':'')+(x.delayed?' · Delayed recall':'')+'</p>').join('')+'</details>'+
          '<div class="actions">'+btn('Category · '+a.cause,'mistake-cause',a.id)+(current?btn('Practice question','practice-item',a.item):'')+
          (current&&UI.canPracticeSimilar(s,current)?btn('Similar question','similar-question',current.id):'')+'</div></article>';
      }).join(''):empty('No matching mistakes',all.length?'Change the search or filters.':'Wrong answers and their saved keys appear after practice.',link('Open Smart Review','review','primary')));
  };
  actions['mistake-cause']=id=>modal('Mistake category',select('cause','Your assessment',causes.map(c=>option(c,c,UI.s.attempts.find(a=>a.id===id)?.cause)).join('')),
    f=>save(s=>{s.attempts.find(a=>a.id===id).cause=f.cause;}));

  function analyticsFilters(form){
    const f=new FormData(form),start=f.get('from'),end=f.get('to');
    if(start&&end&&start>end){UI.toast('Choose an end date on or after the start date.');return;}
    analyticsCourse=f.get('course');rangeKey=f.get('range');from=start||'';to=end||'';metricType=f.get('metric');UI.render();
  }
  UI.changes['analytics-range']=el=>analyticsFilters(el.form);
  document.addEventListener('submit',event=>{
    if(event.target.id==='analytics-filters'){event.preventDefault();analyticsFilters(event.target);}
  });
  function insights(s,topics,stats,previous,focus,lastFocus,repeats,lastRepeats){
    const lines=[];
    if(stats.first.total>=5&&previous.first.total>=5){
      const change=Math.round(percent(stats.first)-percent(previous.first));
      lines.push('First-attempt accuracy '+(change===0?'held steady':(change>0?'rose':'fell')+' by '+Math.abs(change)+' percentage points')+
        ' compared with the preceding period ('+stats.first.total+' vs. '+previous.first.total+' scored first attempts).');
    }else lines.push('Record at least five scored first attempts in each period to compare accuracy.');
    if(focus&&lastFocus)lines.push('Study time was '+Study.duration(focus)+' versus '+Study.duration(lastFocus)+' in the preceding period.');
    if(repeats||lastRepeats)lines.push('Repeated misses · '+repeats+' this period · '+lastRepeats+' in the preceding period.');
    const candidates=topics.map(t=>({t,stat:Study.stats(s,t.id)})).filter(x=>x.stat.first.total>=5).sort((a,b)=>percent(a.stat.first)-percent(b.stat.first));
    if(candidates.length>1)lines.push(candidates[0].t.name+' had the lowest first-attempt accuracy among topics with five or more scored first attempts.');
    return lines.map(line=>'<p>'+esc(line)+'</p>').join('');
  }
  views.analytics=s=>{
    const range=Study.dateRange(rangeKey,from,to);
    const topics=analyticsCourse?forCourse(s,analyticsCourse):s.topics,ids=new Set(topics.map(t=>t.id));
    const base=s.attempts.filter(a=>ids.has(a.topic)),sessions=s.sessions.filter(x=>ids.has(x.topic));
    const attempts=scoped(base,range.start,range.end,a=>a.now),before=scoped(base,range.previous,range.start,a=>a.now);
    const active=scoped(sessions,range.start,range.end,x=>x.end),prevSessions=scoped(sessions,range.previous,range.start,x=>x.end);
    const stats=Study.stats({attempts}),focus=activeSeconds(active);
    const repeated=rows=>rows.filter(a=>a.correct===false&&base.some(x=>x.item===a.item&&x.correct===false&&x.now<a.now)).length;
    const studied=new Set([...active.filter(x=>Study.sessionSeconds(x)>0),...attempts].map(x=>x.topic)).size;
    const planned=s.tasks.filter(t=>ids.has(t.topic)&&t.date>=Study.dateKey(range.start)&&t.date<=Study.dateKey(range.end-1));
    let bars=periodBars(attempts,range.start,range.end,range.count,metricType);
    if(metricType==='time')bars=s.courses.filter(c=>!analyticsCourse||analyticsCourse===c.id).map(c=>{
      const value=activeSeconds(active.filter(x=>Study.courseOf(s,x.topic)===c.id));
      return {key:c.id,label:c.code||c.name,value,detail:c.name+' · '+Study.duration(value)};
    });
    if(metricType==='topics')bars=topics.map(t=>{
      const rows=attempts.filter(a=>a.topic===t.id),value=attemptCount(rows);
      return {key:t.id,label:t.name,value,detail:t.name+' · '+value+' questions attempted · '+Study.topicStatus(s,t.id)};
    });
    const data={...s,attempts};
    const done=planned.filter(t=>t.done&&(!t.completedAt||t.completedAt<range.end&&t.completedAt>=range.start)).length;
    const exams=s.exams.filter(e=>!analyticsCourse||e.course===analyticsCourse);
    const plan=Planner.build(s);
    const now=Date.now();
    return heading('Learning history','Learning analytics','Compare study time and practice across date ranges.')+
      searchBox('analytics-filters',courseSelect(s,analyticsCourse)+select('range','Date range',Object.entries({today:'Today',7:'Last 7 days',30:'Last 30 days',week:'This week',last:'Last week',custom:'Custom range'}).map(([k,v])=>option(k,v,rangeKey)).join(''),'data-change="analytics-range"')+
        (rangeKey==='custom'?input('from','From',from,'date','')+input('to','Through',to,'date',''):'')+
        select('metric','Chart',Object.entries(charts).map(([k,v])=>option(k,v,metricType)).join(''),'data-change="analytics-range"'))+
      '<p class="muted">'+UI.date(range.start)+'–'+UI.date(range.end-1)+'</p>'+
      '<div class="grid three">'+metric('First-try accuracy',pct(stats.first),ratio(stats.first)+' scored first attempts')+
      metric('Delayed recall',pct(stats.delayed),ratio(stats.delayed)+' delayed independent attempts')+
      metric('Study time',Study.duration(focus),Study.duration(stats.seconds)+' spent answering')+
      metric('Questions attempted',attemptCount(attempts),attempts.length+' total attempts')+
      metric('Repeated mistakes',repeated(attempts),stats.misses+' misses in this period')+
      metric('Topic coverage',studied+' / '+topics.length,done+' of '+planned.length+' planned activities completed')+'</div>'+
      '<div class="grid two"><section class="panel"><h2>'+charts[metricType]+'</h2>'+chart(bars,'analytics')+
      '</section><section class="panel"><h2>Period comparison</h2>'+insights(data,topics,stats,Study.stats({attempts:before}),focus,activeSeconds(prevSessions),repeated(attempts),repeated(before))+'</section></div>'+
      '<section class="panel"><h2>By topic</h2>'+topicRows(data,topics)+'</section>'+
      '<section class="panel"><h2>Exam preparation</h2>'+(exams.map(e=>{
        const evidence=UI.examEvidence(s,e),scope=new Set(evidence.topics.map(t=>t.id)),practice=base.filter(a=>scope.has(a.topic)&&a.now<=e.when);
        const remaining=plan.unfinished.filter(b=>b.exam===e.id);
        const scheduled=plan.days.flatMap(d=>d.blocks).filter(b=>b.exam===e.id);
        const until=Math.ceil((e.when-now)/Study.day);
        const date=e.when<=now?'Past exam':until<=1?'Within 24 hours':until+' days left';
        return '<div class="list-row"><div><strong>'+esc(e.name)+'</strong> <span class="badge">'+date+'</span><p>'+evidence.practiced.length+' of '+evidence.topics.length+' topics practiced · '+
          evidence.weak.length+' need review · '+evidence.unstudied.length+' unstudied</p><p>'+
          (practice.length?'First practice '+UI.date(practice.reduce((min,a)=>Math.min(min,a.now),Infinity)):'No practice recorded')+
          (e.grade==null?'':' · Entered grade '+e.grade+'%')+'</p><details><summary>Covered topics and remaining work</summary>'+
          (evidence.topics.map(t=>'<p>'+esc(t.name)+' · '+esc(Study.topicStatus(s,t.id))+'</p>').join('')||'<p>No topics added.</p>')+
          (scheduled.length?'<p>'+scheduled.reduce((n,b)=>n+b.minutes,0)+' min in the current plan.</p>':'')+
          remaining.map(b=>'<p>'+esc(b.name)+' · '+b.left+' min outside the current plan</p>').join('')+'</details></div>'+btn('Edit','edit-exam',e.id)+'</div>';
      }).join('')||'<p class="muted">Add an exam in the planner to track preparation.</p>')+'</section>';
  };
})();
