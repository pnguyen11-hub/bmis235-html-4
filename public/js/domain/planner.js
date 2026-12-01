'use strict';
globalThis.Planner=(()=>{
  const {dateKey,plusDays,itemsOf,courseOf,topicExams,topicStatus}=Study;
  const kinds={learn:'Learn material',practice:'Practice',review:'Review',exam:'Exam prep'};
  function at(date,clock){
    const d=new Date(date),[h,m]=clock.split(':').map(Number);
    d.setHours(h,m,0,0);return d.getTime();
  }
  function periods(pref,date){
    const override=pref.overrides[dateKey(date)];
    if(override?.periods)return override.periods;
    if(override?.start||override?.end)return [[override.start||pref.start,override.end||pref.end]];
    return pref.periods?.[new Date(date).getDay()]??[[pref.start,pref.end]];
  }
  function windows(pref,date,now){
    const bedtime=at(date,pref.bed);
    const intervals=periods(pref,date).map(([start,end])=>[
      Math.ceil(Math.max(now,at(date,start))/60000)*60000,Math.min(bedtime,at(date,end))
    ]).filter(([a,b])=>a+60000<=b).sort((a,b)=>a[0]-b[0]);
    const merged=[];
    for(const next of intervals){
      const last=merged.at(-1);
      if(last&&last[1]>=next[0])last[1]=Math.max(last[1],next[1]);
      else merged.push(next);
    }
    return merged;
  }
  function build(s,now=Date.now()){
    const work=[],examsByTopic=new Map(),horizon=+plusDays(now,7);
    for(const t of s.topics){
      const upcoming=topicExams(s,t.id).filter(e=>e.when>now).sort((a,b)=>a.when-b.when);
      const exam=upcoming[0],course=s.courses.find(c=>c.id===courseOf(s,t.id)),items=itemsOf(s,t.id);
      examsByTopic.set(t.id,exam);
      const unfinished=s.attempts.filter(a=>a.topic===t.id&&a.correct===false&&!Study.mistakeResolved(s,a));
      const group=items.filter(i=>!i.schedule||i.schedule.due<horizon||exam&&i.schedule.due>=exam.when);
      if(!group.length&&items.length)continue;
      if(!items.length&&s.sessions.some(x=>x.topic===t.id&&x.closed&&x.minutes>0))continue;
      const manual=s.tasks.some(task=>task.topic===t.id&&!task.done&&task.kind==='learn');
      if(!items.length&&manual)continue;
      const overdue=group.filter(i=>i.schedule?.due<=now).length;
      const unseen=group.filter(i=>!i.schedule).length;
      const remaining=exam?Math.max(0,22-(exam.when-now)/Study.day)*exam.weight:0;
      const needsReview=group.some(i=>i.schedule?.streak===0||i.schedule?.due<=now)||unfinished.length>0;
      const eligible=group.filter(i=>!i.schedule||i.schedule.due<=now||exam&&i.schedule.due>=exam.when);
      const available=!group.length||eligible.length?now:Math.min(...group.map(i=>i.schedule.due));
      const materials=s.materials.some(m=>m.topic===t.id);
      const mins=group.length?Math.max(5,group.length*4):Math.min(15,Study.sessionBudget(s));
      const kind=!items.length?'learn':exam?'exam':needsReview?'review':'practice';
      const reason=!items.length?(materials?'Study the saved material for this topic.':'Find or add a source, then create a practice question.'):
        unfinished.length?'Revisit a question you found difficult.':overdue?'A spaced review is due.':exam?'Prepare for '+exam.name+'.':
          unseen?'Try this topic for the first time.':'Your next spaced review.';
      work.push({id:'review-'+t.id,topic:t.id,course:course?.id,name:t.name,kind,minutes:mins,left:mins,available,
        due:Math.min(...group.map(i=>i.schedule?.due??Infinity)),deadline:exam?.when??Infinity,exam:exam?.id,
        priority:remaining+(course?.priority||1)*2+(t.priority||2)*3+Math.min(unfinished.length,4)*12+overdue*3+Math.min(unseen,4),reason});
    }
    for(const t of s.tasks.filter(t=>!t.done)){
      const exam=examsByTopic.get(t.topic);
      work.push({id:t.id,name:t.name,topic:t.topic,course:courseOf(s,t.topic),kind:t.kind||'learn',manual:true,minutes:t.minutes,left:t.minutes,
        available:at(t.date+'T12:00:00','00:00'),deadline:exam?.when??Infinity,exam:exam?.id,
        priority:60+(t.priority||1)*10,reason:'An activity you added.'});
    }
    work.sort((a,b)=>b.priority-a.priority||a.deadline-b.deadline||a.id.localeCompare(b.id));
    const days=[];
    for(let j=0;j<7;j++){
      const date=plusDays(now,j),key=dateKey(date),pref=s.prefs,override=pref.overrides[key]||{};
      const max=override.minutes??pref.weekly[date.getDay()];
      const sessions=s.sessions.filter(x=>dateKey(x.end)===key);
      const used=sessions.reduce((n,x)=>n+Study.sessionSeconds(x)/60,0);
      const slots=windows(pref,date,now);
      let budget=Math.max(0,Math.floor(max-used));
      const blocks=[],available=Math.min(budget,slots.reduce((n,[a,b])=>n+Math.floor((b-a)/60000),0));
      for(const [start,end] of slots){
        let cursor=start;
        while(budget>0&&cursor+60000<=end){
          const task=work.find(t=>t.left>0&&t.available<=cursor&&t.deadline>=cursor+60000);
          if(!task){
            const next=Math.min(...work.filter(t=>t.left>0&&t.available>cursor&&t.available<t.deadline).map(t=>t.available));
            if(!Number.isFinite(next))break;
            cursor=Math.ceil(next/60000)*60000;continue;
          }
          const mins=Math.min(budget,task.left,Math.floor((Math.min(end,task.deadline)-cursor)/60000));
          blocks.push({...task,minutes:mins,start:cursor});
          budget-=mins;task.left-=mins;cursor+=mins*60000;
        }
      }
      days.push({key,date,available,limit:max,used,slots,blocks,completed:sessions.filter(x=>x.closed),
        exams:s.exams.filter(e=>dateKey(e.when)===key),total:blocks.reduce((a,b)=>a+b.minutes,0)});
    }
    return {days,unfinished:work.filter(t=>t.left>0),topics:s.topics.map(t=>({...t,status:topicStatus(s,t.id,now)}))};
  }
  return {build,periods,windows,kinds};
})();
