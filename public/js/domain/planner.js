'use strict';
globalThis.Planner=(()=>{
  const {dateKey,plusDays,itemsOf,courseOf,topicExams,topicStatus}=Study;
  function at(date,clock){const d=new Date(date);const [h,m]=clock.split(':').map(Number);d.setHours(h,m,0,0);return d.getTime();}
  function build(s,now=Date.now()){
    const work=[];
    for(const t of s.topics){
      const items=itemsOf(s,t.id),exam=topicExams(s,t.id).filter(e=>e.when>now).sort((a,b)=>a.when-b.when)[0];
      if(!items.length)continue;
      const group=items.filter(i=>!i.schedule||i.schedule.due<=now+7*Study.day||exam);
      if(!group.length)continue;
      const missed=group.filter(i=>i.schedule?.streak===0).length;
      const overdue=group.filter(i=>i.schedule?.due<=now).length;
      const unseen=group.filter(i=>!i.schedule).length,course=s.courses.find(c=>c.id===courseOf(s,t.id));
      const urgency=exam?Math.max(0,22-(exam.when-now)/Study.day)*exam.weight:0;
      const eligible=group.filter(i=>!i.schedule||i.schedule.due<=now||exam&&i.schedule.due>=exam.when);
      const available=eligible.length?now:Math.min(...group.map(i=>i.schedule.due));
      const mins=Math.max(5,group.length*4);
      work.push({id:'review-'+t.id,topic:t.id,name:t.name,minutes:mins,left:mins,available,deadline:exam?.when??Infinity,
        priority:urgency+(course?.priority||1)*2+(t.priority||2)*3+missed*12+overdue*3+Math.min(unseen,4),
        reason:missed?'Revisit a question you found difficult.':overdue?'A spaced review is due.':exam?'Prepare for '+exam.name+'.':unseen?'Try this topic for the first time.':'Your next spaced review.'});
    }
    for(const t of s.tasks.filter(t=>!t.done)){
      const exam=topicExams(s,t.topic).filter(e=>e.when>now).sort((a,b)=>a.when-b.when)[0];
      work.push({id:t.id,name:t.name,topic:t.topic,minutes:t.minutes,left:t.minutes,available:at(t.date+'T12:00:00','00:00'),deadline:exam?.when??Infinity,priority:60+(t.priority||1)*10,reason:'An activity you added.'});
    }
    work.sort((a,b)=>b.priority-a.priority||a.deadline-b.deadline||a.id.localeCompare(b.id));
    const days=[];
    for(let j=0;j<7;j++){
      const date=plusDays(now,j),key=dateKey(date),pref=s.prefs,override=pref.overrides[key]||{};
      const max=override.minutes??pref.weekly[date.getDay()];
      const used=s.sessions.filter(x=>dateKey(x.end)===key).reduce((n,x)=>n+x.minutes,0);
      const start=Math.max(now,at(date,override.start||pref.start)),end=Math.min(at(date,override.end||pref.end),at(date,pref.bed));
      let cursor=Math.ceil(start/60000)*60000,budget=Math.max(0,Math.floor(max-used));
      const blocks=[];
      const available=Math.min(budget,Math.max(0,Math.floor((end-cursor)/60000)));
      while(budget>0&&cursor<end){
        const task=work.find(t=>t.left>0&&t.available<=cursor&&t.deadline>=cursor+60000);
        if(!task){
          const next=Math.min(...work.filter(t=>t.left>0&&t.available>cursor&&t.available<t.deadline).map(t=>t.available));
          if(!Number.isFinite(next))break;
          cursor=Math.ceil(next/60000)*60000;continue;
        }
        const mins=Math.min(budget,task.left,Math.floor((Math.min(end,task.deadline)-cursor)/60000));
        if(mins<=0)break;
        blocks.push({...task,minutes:mins,start:cursor});budget-=mins;task.left-=mins;cursor+=mins*60000;
      }
      days.push({key,date,available,limit:max,used,blocks,total:blocks.reduce((a,b)=>a+b.minutes,0)});
    }
    return {days,unfinished:work.filter(t=>t.left>0),topics:s.topics.map(t=>({...t,status:topicStatus(s,t.id,now)}))};
  }
  return {build};
})();
