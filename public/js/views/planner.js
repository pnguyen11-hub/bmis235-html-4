'use strict';
(()=>{
  const {esc,btn,link,option,input,label,select,area,topicOptions,heading,empty,modal,save,actions,views}=UI;
  const weekday=['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'];
  let selected=Study.dateKey(),snapshot;
  const mins=n=>Math.round(n)+' min';
  const topic=(s,id)=>s.topics.find(t=>t.id===id)?.name||'';
  const fieldMinutes=(name,title,value)=>input(name,title,value,'number','required min="0" max="1440" step="1"');
  const dateTimeValue=v=>Study.dateKey(v)+'T'+new Date(v).toTimeString().slice(0,5);
  const periodText=periods=>periods.map(p=>p.join('–')).join(', ');
  function parsePeriods(text){
    const slots=text.trim()?text.split(',').map(slot=>slot.trim().split(/\s*[-–]\s*/)):[];
    const valid=clock=>/^([01]\d|2[0-3]):[0-5]\d$/.test(clock);
    if(slots.length>12||slots.some(row=>row.length!==2||!row.every(valid)||row[0]>=row[1]))throw Error('Use time ranges such as 08:00–09:00, 16:00–17:30.');
    return slots;
  }
  function availability(s){
    const p=s.prefs;
    const rows=weekday.map((day,i)=>'<div class="availability-row"><strong>'+day+'</strong>'+
      fieldMinutes('d'+i,'Minutes',p.weekly[i])+input('w'+i,'Study periods',periodText(p.periods?.[i]??[[p.start,p.end]]),'text','maxlength="250"')+'</div>').join('');
    modal('Weekly availability',rows+input('bed','Bedtime',p.bed,'time')+
      '<p class="muted">Enter time ranges such as 08:00–09:00, 16:00–17:30. Use 0 minutes for a rest day.</p>',f=>save(d=>{
      Object.assign(d.prefs,{bed:f.bed,weekly:weekday.map((_,i)=>Number(f['d'+i])),periods:weekday.map((_,i)=>parsePeriods(f['w'+i]))});
    }));
  }
  actions.weekly=()=>availability(UI.s);
  actions['day-budget']=()=>{
    const d=snapshot.days.find(d=>d.key===selected)||snapshot.days[0];
    modal('Adjust '+UI.date(d.date),fieldMinutes('minutes','Available minutes',d.limit)+
      input('periods','Study periods',periodText(Planner.periods(UI.s.prefs,d.date)),'text','maxlength="250"')+
      '<p class="muted">Separate time ranges with commas. Changes apply to this date.</p>',f=>save(s=>{
      s.prefs.overrides[d.key]={minutes:Number(f.minutes),periods:parsePeriods(f.periods)};
    }));
  };
  actions['select-day']=id=>{selected=id;UI.render();};
  actions['edit-task']=id=>{
    const s=UI.s,t=s.tasks.find(t=>t.id===id);if(!s.topics.length)throw Error('Add a course topic before adding an activity.');
    modal(t?'Edit activity':'Add activity',input('name','Activity',t?.name||'')+select('topic','Topic',topicOptions(s,t?.topic))+input('date','Earliest day',t?.date||selected,'date')+
      select('kind','Activity type',Object.entries(Planner.kinds).map(([k,v])=>option(k,v,t?.kind||'learn')).join(''))+input('minutes','Minutes remaining',t?.minutes||Study.sessionBudget(s),'number','required min="1" max="1440"')+select('priority','Priority',[1,2,3].map((n,i)=>option(n,['Low','Normal','High'][i],t?.priority||2)).join(''))+(t?btn('Delete activity','delete-task',id,'danger'):''),
      f=>save(d=>{const a=d.tasks.find(t=>t.id===id)||Study.record({done:false});Object.assign(a,{name:f.name.trim(),topic:f.topic,date:f.date,minutes:Number(f.minutes),priority:Number(f.priority),kind:f.kind});if(!t)d.tasks.push(a);}));
  };
  actions['delete-task']=id=>UI.confirm('Delete this activity?','Completed study sessions will stay in history.',()=>save(s=>{s.tasks=s.tasks.filter(t=>t.id!==id);}));
  actions['complete-task']=id=>{
    const t=UI.s.tasks.find(t=>t.id===id);
    modal('Log activity',input('used','Minutes studied',t.minutes,'number','required min="0" max="1440"')+input('remaining','Minutes still needed',0,'number','required min="0" max="1440"')+'<p class="muted">Enter only time you have not already recorded in Smart Review.</p>',f=>save(s=>{
      const task=s.tasks.find(t=>t.id===id);task.done=Number(f.remaining)===0;if(task.done)task.completedAt=Date.now();if(!task.done)task.minutes=Number(f.remaining);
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
  function examEvidence(s,e,now=Date.now()){
    const topics=s.topics.filter(t=>Study.courseOf(s,t.id)===e.course&&(!e.topics.length||e.topics.includes(t.id)));
    const practiced=topics.filter(t=>s.attempts.some(a=>a.topic===t.id&&a.now<=Math.min(now,e.when)));
    const weak=topics.filter(t=>Study.topicStatus(s,t.id,now)==='Review needed');
    const unstudied=topics.filter(t=>Study.topicStatus(s,t.id,now)==='Not studied');
    return {topics,practiced,weak,unstudied};
  }
  function exams(s,all=false){
    const now=Date.now(),list=[...s.exams].filter(e=>all||e.when>=now).sort((a,b)=>a.when-b.when);
    return list.map(e=>{
      const c=s.courses.find(c=>c.id===e.course),evidence=examEvidence(s,e);
      const days=Math.ceil((e.when-now)/Study.day),countdown=e.when<=now?'Past exam':days<=1?'Within 24 hours':days+' days left';
      return '<div class="list-row"><div><strong>'+esc(e.name)+'</strong> <span class="badge">'+countdown+'</span>'+
        '<p class="muted">'+esc(c?.name)+' · '+UI.stamp(e.when)+(e.grade!=null?' · Grade '+e.grade+'%':'')+'</p>'+
        '<p>'+evidence.practiced.length+' of '+evidence.topics.length+' topics practiced · '+evidence.unstudied.length+' unstudied · '+evidence.weak.length+' need review</p></div>'+btn('Edit','edit-exam',e.id)+'</div>';
    }).join('')||'<p class="muted">No upcoming exams.</p>';
  }
  UI.examList=exams;UI.examEvidence=examEvidence;
  UI.startPlanned=block=>{
    if(block.start>Date.now()+60000){toast('This activity is planned for '+UI.stamp(block.start)+'.');return;}
    if(block.manual&&block.kind==='learn')return actions['complete-task'](block.id);
    if(block.kind==='learn'||!Study.itemsOf(UI.s,block.topic).length)return UI.openCourseTopic(block.topic);
    return UI.practiceBlock(block.topic,block.minutes,block.id,block.kind);
  };
  actions['start-block']=id=>{
    const plan=Planner.build(UI.s);
    const day=location.hash==='#planner'?plan.days.find(d=>d.key===selected):plan.days[0];
    const block=day?.blocks.find(b=>b.id===id);
    if(block)return UI.startPlanned(block);
  };
  actions['log-learning']=id=>{
    modal('Log learning',input('minutes','Minutes studied',Study.sessionBudget(UI.s),'number','required min="1" max="1440"'),f=>save(s=>{
      s.sessions.push(Study.record({topic:id,end:Date.now(),minutes:Number(f.minutes),closed:true}));
    }),'Save study time');
  };
  function blockRow(s,b){
    const color=Study.colorOf(s.courses.find(c=>c.id===b.course));
    const available=b.start<Date.now()+60000;
    return '<div class="list-row plan-block color-'+color+'"><div><p class="eyebrow">'+UI.time(b.start)+'–'+UI.time(b.start+b.minutes*60000)+' · '+mins(b.minutes)+
      ' · '+Planner.kinds[b.kind]+'</p><strong>'+esc(b.name)+'</strong><p class="muted">'+esc(b.reason)+
      (Number.isFinite(b.due)?' Review due '+UI.stamp(b.due)+'.':'')+'</p></div><div class="actions">'+
      (available?btn(b.kind==='learn'?'Open activity':'Practice','start-block',b.id):'')+(b.manual?btn('Adjust','edit-task',b.id):'')+'</div></div>';
  }
  UI.planRow=blockRow;
  views.planner=s=>{
    snapshot=Planner.build(s);const d=snapshot.days.find(d=>d.key===selected)||snapshot.days[0];selected=d.key;
    const rows=d.blocks.map(b=>blockRow(s,b)).join('');
    const completed=d.completed.map(x=>'<p>Completed · '+esc(topic(s,x.topic))+' · '+Study.duration(Study.sessionSeconds(x))+'</p>').join('');
    return heading('Schedule','Smart Study Planner','Plan around your exams, available time and bedtime.',btn('Add activity','edit-task','','primary'))+
      '<section class="panel"><div class="section-head"><div><p class="eyebrow">Next seven days</p><h2>Your study week</h2></div>'+btn('Weekly availability','weekly')+'</div><div class="week">'+snapshot.days.map(day=>'<button class="day '+(day.key===selected?'active':'')+'" data-act="select-day" data-id="'+day.key+'" aria-pressed="'+(day.key===selected)+'"><span>'+weekday[day.date.getDay()].slice(0,3)+'</span><strong>'+day.date.getDate()+'</strong><small>'+mins(day.total)+' planned</small>'+(day.exams.length?'<small>'+day.exams.length+' exam'+(day.exams.length===1?'':'s')+'</small>':'')+'</button>').join('')+'</div></section>'+
      '<section class="panel"><div class="section-head"><div><p class="eyebrow">'+esc(UI.date(d.date))+'</p><h2>'+mins(d.total)+' scheduled</h2><p class="muted">'+mins(d.available)+' available · Bedtime '+esc(s.prefs.bed)+'</p></div>'+btn('Adjust day','day-budget')+'</div>'+(d.slots.length?'<p class="muted">Open periods · '+d.slots.map(([a,b])=>UI.time(a)+'–'+UI.time(b)).join(', ')+'</p>':'')+(rows||empty('No study blocks','Adjust your availability or select another day.'))+completed+'</section>'+
      (snapshot.unfinished.length?'<section class="panel notice"><h3>Work that could not fit</h3><p>Try adding a daytime study period or moving a lower-priority activity.</p>'+snapshot.unfinished.map(t=>'<p>'+esc(t.name)+' · '+mins(t.left)+(Number.isFinite(t.deadline)?' before '+UI.stamp(t.deadline):' outside the seven-day plan')+'</p>').join('')+'</section>':'')+
      '<div class="grid two"><section class="panel"><div class="section-head"><h2>Exams</h2>'+btn('Add exam','edit-exam')+'</div>'+exams(s,true)+'</section><section class="panel"><h2>My activities</h2>'+
      (s.tasks.map(t=>'<div class="list-row"><div><strong>'+esc(t.name)+'</strong><p>'+esc(topic(s,t.topic))+' · '+(t.done?'Completed':mins(t.minutes)+' · '+Planner.kinds[t.kind||'learn'])+'</p></div><div class="actions">'+btn('Edit','edit-task',t.id)+(!t.done?btn('Log work','complete-task',t.id):'')+'</div></div>').join('')||'<p class="muted">Your manually added study activities appear here.</p>')+'</section></div>';
  };
})();
