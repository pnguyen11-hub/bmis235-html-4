'use strict';
(()=>{
  const {esc,btn,link,heading,empty,select,option,save,modal,actions,views}=UI;
  const pct=r=>r.total?Math.round(100*r.right/r.total)+'%':'—';
  const metric=(label,value,note)=>'<article class="stat"><p class="eyebrow">'+esc(label)+'</p><strong>'+esc(value)+'</strong><p class="muted">'+esc(note)+'</p></article>';
  const name=(s,id)=>s.topics.find(t=>t.id===id)?.name||'Archived topic';
  let chartDay=Study.dateKey(),analyticsCourse='';
  function weekChart(s){
    const now=Date.now(),days=Array.from({length:7},(_,i)=>Study.plusDays(now,i-6));
    if(!days.some(d=>Study.dateKey(d)===chartDay))chartDay=Study.dateKey();
    const counts=days.map(d=>s.attempts.filter(a=>Study.dateKey(a.now)===Study.dateKey(d)));
    const peak=Math.max(1,...counts.map(a=>a.length));
    const bars=days.map((d,i)=>{const key=Study.dateKey(d),day=d.toLocaleDateString([],{weekday:'short'});return '<button class="chart-day '+(key===chartDay?'active':'')+'" aria-pressed="'+(key===chartDay)+'" aria-label="'+esc(day)+', '+counts[i].length+' attempts" data-act="chart-day" data-id="'+key+'"><span class="chart-track"><span class="chart-ink" style="height:'+Math.round(100*counts[i].length/peak)+'%"></span></span><small>'+day+'</small></button>';}).join('');
    const d=counts[days.findIndex(d=>Study.dateKey(d)===chartDay)];
    return '<div class="chart-bars">'+bars+'</div><p class="muted">'+UI.date(chartDay+'T12:00:00')+' · '+d.length+' attempts · '+d.filter(a=>a.correct===true).length+' correct</p>';
  }
  actions['chart-day']=id=>{chartDay=id;UI.render();};
  function topicRows(s){
    return s.topics.map(t=>{const a=Study.stats(s,t.id),status=Study.topicStatus(s,t.id);
      return '<div class="list-row"><div><strong>'+esc(t.name)+'</strong><p class="muted">'+esc(status)+' · '+a.first.right+'/'+a.first.total+' first attempts correct</p></div>'+btn('Practice','practice-topic',t.id)+'</div>';}).join('')||'<p class="muted">Add a course and topic to track your progress.</p>';
  }
  views.dashboard=s=>{
    const plan=Planner.build(s),today=plan.days[0],next=today.blocks[0],due=s.items.filter(i=>Study.due(i)).length,stats=Study.stats(s);
    const heroAction=next?btn('Start practice','dashboard-practice',next.topic,'primary'):due?btn('Start review','dashboard-review','','primary'):link('Open planner','planner','primary');
    const title=next?next.name:due?'Your review is ready':'Plan your next session';
    let html=heading('Study workspace','Dashboard',new Date().toLocaleDateString([],{weekday:'long',month:'long',day:'numeric'}));
    html+='<section class="hero"><div class="hero-body"><p class="eyebrow">Next study session</p><h2>'+esc(title)+'</h2><p>'+esc(next?next.reason+' Allow '+next.minutes+' minutes.':due?'Practice from memory with questions from your courses.':'Add a topic and set your study time to get a recommendation.')+'</p><div class="actions">'+heroAction+link('View planner','planner','ghost')+'</div></div><img class="art" src="assets/study-desk.svg" alt=""></section>';
    html+='<div class="grid three">'+metric('Review queue',due,'New or due questions')+metric('Today’s plan',today.total+' min',Math.floor(today.available)+' minutes available')+metric('First-try accuracy',pct(stats.first),stats.first.right+' of '+stats.first.total+' correct')+'</div>';
    html+='<div class="grid two"><section class="panel"><div class="section-head"><h2>Upcoming exams</h2>'+btn('Add exam','edit-exam')+'</div>'+UI.examList(s)+'</section><section class="panel"><div class="section-head"><h2>This week</h2>'+link('Analytics','analytics','ghost')+'</div>'+weekChart(s)+'</section></div>';
    html+='<div class="grid two"><section class="panel"><h2>Topic progress</h2>'+topicRows(s)+'</section><section class="panel"><h2>Recent practice</h2>'+
      (s.attempts.slice(-4).reverse().map(a=>'<div class="list-row"><div><strong>'+esc(name(s,a.topic))+'</strong><p class="muted">'+UI.stamp(a.now)+' · '+(a.correct===null?'Self-check':a.correct?'Correct':'Needs review')+'</p></div></div>').join('')||'<p class="muted">Your attempts will appear here after your first review.</p>')+'</section></div>';
    if(plan.unfinished.length)html+='<p class="notice">Some work does not fit in the next seven days. '+link('See planner','planner','ghost')+'</p>';
    if(s.kind==='guest')html+='<p class="muted">Guest demo · Accounting examples are sample material. Your practice results on this device are recorded separately from personal study.</p>';return html;
  };
  actions['dashboard-practice']=id=>{const b=Planner.build(UI.s).days[0].blocks[0];return UI.practiceBlock(id,b?.minutes||10,b?.id);};
  actions['dashboard-review']=()=>{location.hash='review';};
  views.mistakes=s=>{
    const rows=s.attempts.filter(a=>a.correct===false).slice().reverse();
    return heading('Practice history','Mistake notebook','Revisit a missed answer and record what happened.')+(rows.length?rows.map(a=>{
      const answer=Array.isArray(a.input)?a.input.filter(r=>r.account).map(r=>r.account+' · debit '+(r.debit||0)+' / credit '+(r.credit||0)).join(', '):String(a.input);
      const key=Array.isArray(a.answer)?a.answer.map(r=>r[0]+' · '+r[1]+' '+(r[2]/100).toFixed(2)).join(', '):String(a.answer).replaceAll('|',' / ');
      const current=s.items.find(i=>i.id===a.item),count=rows.filter(x=>x.item===a.item).length;
      return '<article class="panel"><p class="eyebrow">'+esc(name(s,a.topic))+' · '+UI.date(a.now)+'</p><h2>'+esc(a.prompt)+'</h2><p><strong>Your answer</strong> '+esc(answer)+'</p><p><strong>Saved key</strong> '+esc(key)+'</p><p>'+esc(a.detail)+'</p><p class="muted">'+count+' missed attempt'+(count===1?'':'s')+' · '+(a.hinted?'Hint used':'No hint used')+' · '+a.seconds+' seconds'+(current?.schedule?' · Next review '+UI.stamp(current.schedule.due):'')+'</p><div class="actions">'+btn('Reason · '+a.cause,'mistake-cause',a.id)+(current?btn('Practice topic','practice-topic',a.topic):'')+'</div></article>';}).join(''):empty('No missed answers yet','Missed answers and their saved keys will appear here.',link('Open Smart Review','review','primary')));
  };
  const causes=['Unclassified','Concept misunderstanding','Incorrect formula','Calculation error','Incorrect procedure','Misread the question','Memory lapse','Other'];
  actions['mistake-cause']=id=>modal('What happened?',select('cause','Your assessment',causes.map(c=>option(c,c,UI.s.attempts.find(a=>a.id===id)?.cause)).join('')),f=>save(s=>{s.attempts.find(a=>a.id===id).cause=f.cause;}));
  UI.changes['analytics-course']=el=>{analyticsCourse=el.value;UI.render();};
  views.analytics=s=>{
    if(!s.courses.some(c=>c.id===analyticsCourse))analyticsCourse='';
    const topics=s.topics.filter(t=>!analyticsCourse||Study.courseOf(s,t.id)===analyticsCourse),ids=new Set(topics.map(t=>t.id));
    const data={...s,topics,attempts:s.attempts.filter(a=>ids.has(a.topic)),tasks:s.tasks.filter(t=>ids.has(t.topic)),sessions:s.sessions.filter(x=>ids.has(x.topic))};
    const a=Study.stats(data),focus=data.sessions.reduce((n,x)=>n+x.minutes,0);
    const exams=s.exams.filter(e=>!analyticsCourse||e.course===analyticsCourse);
    return heading('Learning history','Learning analytics','See the evidence behind your progress.')+
      select('course','Course',option('','All courses',analyticsCourse)+s.courses.map(c=>option(c.id,c.name,analyticsCourse)).join(''),'data-change="analytics-course"')+
      '<div class="grid three">'+metric('First-try accuracy',pct(a.first),a.first.right+' / '+a.first.total+' scored first attempts')+metric('Delayed recall',pct(a.delayed),a.delayed.right+' / '+a.delayed.total+' due, independent first attempts')+metric('Study time',Math.round(focus)+' min',data.sessions.length+' recorded sessions')+'</div>'+
      '<div class="grid two"><section class="panel"><h2>Practice this week</h2>'+weekChart(data)+'</section><section class="panel"><h2>Practice record</h2><p>'+a.attempts+' attempts · '+a.misses+' wrong answers</p><p>'+data.tasks.filter(t=>t.done).length+' of '+data.tasks.length+' manual activities completed</p><p>'+data.attempts.filter(x=>x.hinted).length+' attempts used a hint.</p>'+link('Open mistake notebook','mistakes')+'</section></div>'+
      '<section class="panel"><h2>By topic</h2>'+topicRows(data)+topics.map(t=>'<p class="muted">'+esc(t.name)+' · '+Math.round(data.attempts.filter(a=>a.topic===t.id).reduce((n,a)=>n+a.seconds,0)/60)+' minutes answering</p>').join('')+'</section>'+
      '<section class="panel"><h2>Exam preparation</h2>'+(exams.map(e=>{
        const covered=topics.filter(t=>Study.courseOf(s,t.id)===e.course&&(!e.topics.length||e.topics.includes(t.id))),scope=new Set(covered.map(t=>t.id));
        const attempts=data.attempts.filter(a=>scope.has(a.topic)&&a.now<=e.when),seen=new Set(attempts.map(a=>a.topic));
        return '<div class="list-row"><div><strong>'+esc(e.name)+'</strong><p>'+seen.size+' of '+covered.length+' covered topics practiced · '+(attempts.length?'First practice '+UI.date(Math.min(...attempts.map(a=>a.now))):'No practice recorded')+' · '+(e.grade==null?'Grade unrecorded':'Entered grade '+e.grade+'%')+'</p></div>'+btn('Edit','edit-exam',e.id)+'</div>';}).join('')||'<p class="muted">Add an exam in the planner to track preparation.</p>')+'</section>';
  };
})();
