'use strict';
(()=>{
  const {esc,btn,link,option,input,label,select,area,topicOptions,heading,empty,modal,save,actions,views}=UI;
  const weekday=['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'];
  let selected=Study.dateKey(),snapshot;
  const mins=n=>Math.round(n)+' min';
  const topic=(s,id)=>s.topics.find(t=>t.id===id)?.name||'';
  const fieldMinutes=(name,title,value)=>input(name,title,value,'number','required min="0" max="1440" step="1"');
  const dateTimeValue=v=>Study.dateKey(v)+'T'+new Date(v).toTimeString().slice(0,5);
  function availability(s){
    const p=s.prefs;
    modal('Weekly availability','<div class="fields">'+weekday.map((d,i)=>fieldMinutes('d'+i,d+' (minutes)',p.weekly[i])).join('')+input('start','Preferred start',p.start,'time')+input('end','Preferred end',p.end,'time')+input('bed','Bedtime',p.bed,'time')+'</div><p class="muted">Enter 0 for a rest day. All times use this device’s timezone.</p>',f=>save(d=>{
      if(f.end<=f.start)throw Error('Choose an end time after the start time.');
      Object.assign(d.prefs,{start:f.start,end:f.end,bed:f.bed,weekly:weekday.map((_,i)=>Number(f['d'+i]))});
    }));
  }
  actions['weekly']=()=>availability(UI.s);
  actions['day-budget']=()=>{
    const d=snapshot.days.find(d=>d.key===selected)||snapshot.days[0],o=UI.s.prefs.overrides[d.key]||{};
    modal('Adjust '+UI.date(d.date),fieldMinutes('minutes','Available minutes',d.limit)+input('start','Start',o.start||UI.s.prefs.start,'time')+input('end','End',o.end||UI.s.prefs.end,'time'),f=>save(s=>{
      if(f.end<=f.start)throw Error('Choose an end time after the start time.');
      s.prefs.overrides[d.key]={minutes:Number(f.minutes),start:f.start,end:f.end};
    }));
  };
  actions['select-day']=id=>{selected=id;UI.render();};
  actions['edit-task']=id=>{
    const s=UI.s,t=s.tasks.find(t=>t.id===id);if(!s.topics.length)throw Error('Add a course topic before adding an activity.');
    modal(t?'Edit activity':'Add activity',input('name','Activity',t?.name||'')+select('topic','Topic',topicOptions(s,t?.topic))+input('date','Earliest day',t?.date||selected,'date')+
      input('minutes','Minutes remaining',t?.minutes||15,'number','required min="1" max="1440"')+select('priority','Priority',[1,2,3].map((n,i)=>option(n,['Low','Normal','High'][i],t?.priority||2)).join(''))+(t?btn('Delete activity','delete-task',id,'danger'):''),
      f=>save(d=>{const a=d.tasks.find(t=>t.id===id)||Study.record({done:false});Object.assign(a,{name:f.name.trim(),topic:f.topic,date:f.date,minutes:Number(f.minutes),priority:Number(f.priority)});if(!t)d.tasks.push(a);}));
  };
  actions['delete-task']=id=>UI.confirm('Delete this activity?','Completed study sessions will stay in history.',()=>save(s=>{s.tasks=s.tasks.filter(t=>t.id!==id);}));
  actions['complete-task']=id=>{
    const t=UI.s.tasks.find(t=>t.id===id);
    modal('Log activity',input('used','Minutes studied',t.minutes,'number','required min="0" max="1440"')+input('remaining','Minutes still needed',0,'number','required min="0" max="1440"')+'<p class="muted">Enter only time you have not already recorded in Smart Review.</p>',f=>save(s=>{
      const task=s.tasks.find(t=>t.id===id);task.done=Number(f.remaining)===0;if(!task.done)task.minutes=Number(f.remaining);
      s.sessions.push(Study.record({topic:t.topic,end:Date.now(),minutes:Number(f.used),task:t.id,closed:true}));
    }),'Save progress');
  };
  const topicChecks=(s,course,selected)=>s.topics.filter(t=>Study.courseOf(s,t.id)===course).map(t=>'<label><input type="checkbox" name="scope" value="'+esc(t.id)+'" '+(selected.includes(t.id)?'checked':'')+'> '+esc(t.name)+'</label>').join(' ');
  UI.changes['exam-course']=el=>document.querySelector('#exam-scope').innerHTML=topicChecks(UI.s,el.value,[]);
  actions['edit-exam']=id=>{
    const s=UI.s,e=s.exams.find(e=>e.id===id);if(!s.courses.length)throw Error('Add a course before adding an exam.');
    const course=e?.course||s.courses[0].id;
    modal(e?'Edit exam':'Add an exam',input('name','Exam name',e?.name||'')+select('course','Course',s.courses.map(c=>option(c.id,c.name,course)).join(''),'data-change="exam-course" required')+
      input('when','Exam date and time',dateTimeValue(e?.when||Study.plusDays(Date.now(),7)),'datetime-local')+select('weight','Importance',[1,2,3].map((n,i)=>option(n,['Low','Normal','High'][i],e?.weight||2)).join(''))+
      '<fieldset><legend>Covered topics · leave empty for all</legend><div id="exam-scope">'+topicChecks(s,course,e?.topics||[])+'</div></fieldset>'+
      input('grade','Your exam grade (%) · optional',e?.grade??'','number','min="0" max="100" step="any"')+(e?btn('Delete exam','delete-exam',id,'danger'):''),
      (f,form)=>save(d=>{const exam=d.exams.find(e=>e.id===id)||Study.record({});Object.assign(exam,{name:f.name.trim(),course:f.course,when:new Date(f.when).getTime(),topics:new FormData(form).getAll('scope'),weight:Number(f.weight),grade:f.grade===''?null:Number(f.grade)});if(!e)d.exams.push(exam);}));
  };
  actions['delete-exam']=id=>UI.confirm('Delete exam?','The planner will update to use the remaining deadlines.',()=>save(s=>{s.exams=s.exams.filter(e=>e.id!==id);}));
  function exams(s,all=false){
    const list=[...s.exams].filter(e=>all||e.when>=Date.now()).sort((a,b)=>a.when-b.when);
    return list.map(e=>'<div class="list-row"><div><strong>'+esc(e.name)+'</strong><p class="muted">'+esc(s.courses.find(c=>c.id===e.course)?.name)+' · '+UI.stamp(e.when)+(e.grade!=null?' · Grade '+e.grade+'%':'')+'</p></div>'+btn('Edit','edit-exam',e.id)+'</div>').join('')||'<p class="muted">No upcoming exams.</p>';
  }
  UI.examList=exams;
  actions['start-block']=id=>{
    const block=snapshot.days.flatMap(d=>d.blocks).find(b=>b.id===id&&dKey(b)===selected);
    if(block) return UI.practiceBlock(block.topic,block.minutes,block.id);
  };
  const dKey=b=>Study.dateKey(b.start);
  views.planner=s=>{
    snapshot=Planner.build(s);const d=snapshot.days.find(d=>d.key===selected)||snapshot.days[0];selected=d.key;
    const rows=d.blocks.map(b=>'<div class="list-row"><div><p class="eyebrow">'+UI.time(b.start)+' · '+mins(b.minutes)+'</p><strong>'+esc(b.name)+'</strong><p class="muted">'+esc(b.reason)+'</p></div>'+(!s.tasks.some(t=>t.id===b.id)?btn('Practice','start-block',b.id):btn('Log work','complete-task',b.id))+'</div>').join('');
    return heading('Schedule','Smart Study Planner','Plan around your exams, available time and bedtime.',btn('Add activity','edit-task','','primary'))+
      '<section class="panel"><div class="section-head"><div><p class="eyebrow">Next seven days</p><h2>Your study week</h2></div>'+btn('Weekly availability','weekly')+'</div><div class="week">'+snapshot.days.map(day=>'<button class="day '+(day.key===selected?'active':'')+'" data-act="select-day" data-id="'+day.key+'" aria-pressed="'+(day.key===selected)+'"><span>'+weekday[day.date.getDay()].slice(0,3)+'</span><strong>'+day.date.getDate()+'</strong><small>'+mins(day.total)+'</small></button>').join('')+'</div></section>'+
      '<section class="panel"><div class="section-head"><div><p class="eyebrow">'+esc(UI.date(d.date))+'</p><h2>'+mins(d.total)+' scheduled</h2><p class="muted">'+mins(d.available)+' available · Bedtime '+esc(s.prefs.bed)+'</p></div>'+btn('Adjust day','day-budget')+'</div>'+(rows||empty('This day is clear','Add an activity, adjust your available time or choose a different day.'))+'</section>'+
      (snapshot.unfinished.length?'<section class="panel notice"><h3>Work that could not fit</h3>'+snapshot.unfinished.map(t=>'<p>'+esc(t.name)+' · '+mins(t.left)+(Number.isFinite(t.deadline)?' before '+UI.stamp(t.deadline):' outside the seven-day plan')+'</p>').join('')+'</section>':'')+
      '<div class="grid two"><section class="panel"><div class="section-head"><h2>Exams</h2>'+btn('Add exam','edit-exam')+'</div>'+exams(s,true)+'</section><section class="panel"><h2>My activities</h2>'+
      (s.tasks.map(t=>'<div class="list-row"><div><strong>'+esc(t.name)+'</strong><p>'+esc(topic(s,t.topic))+' · '+(t.done?'Completed':mins(t.minutes))+'</p></div><div class="actions">'+btn('Edit','edit-task',t.id)+(!t.done?btn('Log work','complete-task',t.id):'')+'</div></div>').join('')||'<p class="muted">Your manually added study activities appear here.</p>')+'</section></div>';
  };
})();
