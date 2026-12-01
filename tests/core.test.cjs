const {test}=require('node:test');
const assert=require('node:assert/strict');
require('../public/js/domain/model.js');
require('../public/js/domain/planner.js');
require('../public/js/data/store.js');
const G=globalThis.Study;
const at=s=>new Date(s).getTime();
const now=at('2026-11-30T20:30:00');
const one=(s,type)=>s.items.find(i=>i.type===type);
const row=(account,debit='',credit='')=>({account,debit,credit});
function attempt(s,i,correct,id,session='s1',timestamp=now,hinted=false){
  return G.recordAttempt(s,i,'answer',{correct,detail:'checked'},{id,session,now:timestamp,hinted,seconds:8});
}
test('sample records and empty personal workspace pass validation',()=>{assert.equal(Store.validate(G.demo(),'guest').items.length,8);assert.equal(Store.validate(G.fresh('personal'),'personal').courses.length,0);});
test('guest rejects personal backup and unsupported version',()=>{assert.throws(()=>Store.validate(G.demo(),'personal'));const d=G.demo();d.version=8;assert.throws(()=>Store.validate(d,'guest'));});
test('corrupt links and duplicate IDs are rejected',()=>{const s=G.demo();s.topics[0].chapter='missing';assert.throws(()=>Store.validate(s,'guest'));const d=G.demo();d.items.push(d.items[0]);assert.throws(()=>Store.validate(d,'guest'));});
test('journal accepts reordered rows and split lines',()=>{const i=one(G.demo(),'journal');assert.equal(G.grade(i,[row('Service Revenue','','125'),row('Cash','50'),row('cash','75')]).correct,true);});
test('balanced entry with reversed accounts fails',()=>{assert.equal(G.grade(one(G.demo(),'journal'),[row('Cash','','125'),row('Service Revenue','125')]).correct,false);});
test('unbalanced entry gives balance feedback',()=>{const r=G.grade(one(G.demo(),'journal'),[row('Cash','100'),row('Service Revenue','','125')]);assert.equal(r.correct,false);assert.match(r.detail,/match/);});
test('journal rejects two sides, missing account and fractional cents',()=>{for(const r of [row('Cash','1','1'),row('','5'),row('Cash','1.123')])assert.ok(G.grade(one(G.demo(),'journal'),[r,row('Supplies','','1')]).invalid);});
test('amount and unit handling',()=>{const s=G.demo();const cash=s.items.find(i=>i.id==='gross'),percent=s.items.find(i=>i.id==='percent');assert.equal(G.grade(cash,'$2,800.00').correct,true);assert.equal(G.grade(percent,'35%').correct,true);for(const v of ['','1e3','2,80','Infinity','35%'])assert.ok(G.grade(cash,v).invalid);assert.equal(G.grade(cash,'0').correct,false);});
test('short answer alternatives and self-graded cards stay distinct',()=>{const s=G.demo();assert.equal(G.grade(one(s,'short'),' The DEBIT side. ').correct,true);assert.equal(G.grade(one(s,'card'),'abc').correct,null);});
test('ratings, hints and an approaching exam affect review times',()=>{const f=(c,h,r,e)=>G.nextReview(null,c,h,r,2,now,e).due;assert.ok(f(false,false,'Easy')<f(true,false,'Good'));assert.ok(f(true,true,'Good')<f(true,false,'Good'));assert.ok(f(true,false,'Easy')>f(true,false,'Good'));assert.ok(f(true,false,'Easy',now+7200000)<now+7200000);});
test('a retry preserves the first attempt and one submission ID writes once',()=>{const s=G.demo(),i=s.items[0];attempt(s,i,false,'a');attempt(s,i,false,'a');attempt(s,i,true,'b');assert.equal(s.attempts.length,2);assert.deepEqual(G.stats(s).first,{right:0,total:1});G.rate(s,'b','Easy');assert.equal(s.attempts[1].rating,'Easy');assert.throws(()=>G.rate(s,'a','Easy'));});
test('delayed recall excludes immediate retry and hinted attempts',()=>{const s=G.demo(),i=s.items[0];attempt(s,i,true,'a');attempt(s,i,true,'b');attempt(s,i,true,'c','s2',now+4*G.day);attempt(s,i,true,'d','s3',now+50*G.day,true);assert.deepEqual(G.stats(s).delayed,{right:1,total:1});});
test('one correct question cannot mark a topic Strong',()=>{const s=G.demo();attempt(s,s.items[0],true,'a');assert.notEqual(G.topicStatus(s,s.items[0].topic,now),'Strong');});
function limited(){
  const s=G.demo();s.prefs.weekly.fill(0);s.prefs.overrides[G.dateKey(now)]={minutes:20,start:'20:45',end:'22:00'};s.prefs.bed='21:00';
  s.exams[0].when=at('2026-12-01T09:00:00');s.tasks.push(G.record({id:'task',name:'Read',topic:'entries',minutes:30,date:G.dateKey(now),priority:3,done:false}));return s;
}
test('bedtime caps a 20-minute budget at 15 minutes and exposes remaining work',()=>{const p=Planner.build(limited(),now);assert.equal(p.days[0].total,15);assert.ok(p.unfinished.find(t=>t.id==='task').left>=15);assert.equal(p.days[0].blocks[0].start,at('2026-11-30T20:45:00'));});
test('zero budget and prior sessions affect remaining capacity',()=>{const s=limited();s.prefs.overrides={};assert.ok(Planner.build(s,now).days.every(d=>d.total===0));s.prefs.weekly.fill(20);s.sessions.push(G.record({topic:'entries',end:now,minutes:18}));assert.equal(Planner.build(s,now).days[0].total,2);});
test('missed tasks remain outstanding, completed tasks disappear',()=>{const s=limited();s.tasks[0].date='2026-11-28';assert.ok(Planner.build(s,now).days[0].blocks.some(b=>b.id==='task'));s.tasks[0].done=true;assert.ok(Planner.build(s,now).days.every(d=>d.blocks.every(b=>b.id!=='task')));});
test('exam capacity uses earliest relevant deadline and skips passed exams',()=>{const s=limited();s.exams.push({...s.exams[0],id:'earlier',when:at('2026-11-30T20:50:00')});const plan=Planner.build(s,now);assert.equal(plan.days[0].total,5);s.exams.at(-1).when=now-3600000;assert.equal(Planner.build(s,now).days[0].total,15);});
test('a missed question influences a planner recommendation',()=>{const s=G.demo();s.prefs.bed='23:59';s.prefs.end='23:59';attempt(s,s.items[0],false,'attempt');const p=Planner.build(s,now);assert.match(p.days[0].blocks.find(b=>b.topic==='entries').reason,/difficult/);});
test('updating availability recomputes the plan without changing the original data',()=>{const s=limited();const snap=structuredClone(s);Planner.build(s,now);assert.deepEqual(s,snap);s.prefs.overrides[G.dateKey(now)].minutes=3;assert.equal(Planner.build(s,now).days[0].total,3);});
test('seven local dates remain distinct across daylight-saving transitions',()=>{for(const stamp of ['2026-03-07T12:00:00','2026-10-31T12:00:00']){const p=Planner.build(G.demo(),at(stamp));assert.equal(new Set(p.days.map(x=>x.key)).size,7);for(const d of p.days)assert.ok(d.total>=0&&d.total<=d.limit);}});

test('journal reports correct sides and the exact mismatched amounts',()=>{
  const item=one(G.demo(),'journal');
  const result=G.grade(item,[row('Cash','150'),row('Service Revenue','','150')]);
  assert.equal(result.correct,false);
  assert.deepEqual(result.findings,['Incorrect amount']);
  assert.match(result.detail,/sides are correct/);
  assert.deepEqual(result.comparison.map(x=>[x.account,x.entered.debit+x.entered.credit,x.wanted.debit+x.wanted.credit]),[
    ['Cash',15000,12500],['Service Revenue',15000,12500]
  ]);
});
test('journal distinguishes side, missing account, extra account and balance',()=>{
  const item=one(G.demo(),'journal');
  const result=G.grade(item,[row('Cash','','125'),row('Supplies','100')]);
  assert.deepEqual(result.findings,['Incorrect debit or credit side','Missing account','Unnecessary account','Unbalanced entry']);
  assert.equal(G.grade(item,[row('Cash','125')]).findings.includes('Missing account'),true);
});
test('mistake requires a later independent review or practice in two sessions',()=>{
  const s=G.demo(),item=s.items[0],miss=attempt(s,item,false,'miss');
  attempt(s,item,true,'retry');
  assert.equal(G.mistakeResolved(s,miss),false);
  attempt(s,item,true,'hinted','s2',now+3*G.day,true);
  assert.equal(G.mistakeResolved(s,miss),false);
  attempt(s,item,true,'independent','s3',now+4*G.day);
  assert.equal(G.mistakeResolved(s,miss),true);
  attempt(s,item,false,'again','s4',now+5*G.day);
  assert.equal(G.mistakeResolved(s,miss),false);
});
test('similar sample practice has a changed amount and a valid answer key',()=>{
  const s=G.demo();
  for(const id of ['cash-service','insurance']){
    const base=s.items.find(x=>x.id===id);
    for(let i=0;i<30;i++){
      const variant=G.similarQuestion(base,i);
      assert.notEqual(variant.prompt,base.prompt);
      assert.equal(variant.generatedFrom,id);
      const response=Array.isArray(variant.answer)
        ?variant.answer.map(([name,side,value])=>row(name,side==='debit'?String(value/100):'',side==='credit'?String(value/100):''))
        :String(variant.answer);
      assert.equal(G.grade(variant,response).correct,true);
      Store.validate({...s,items:[...s.items,variant]},'guest');
    }
  }
});
test('planner schedules material and unstudied topics without questions',()=>{
  const s=G.demo();s.items=[];
  const plan=Planner.build(s,at('2026-11-30T08:10:00'));
  assert.ok(plan.days[0].blocks.some(b=>b.kind==='learn'&&b.reason.includes('saved material')));
  s.materials=[];assert.ok(Planner.build(s,at('2026-11-30T08:10:00')).days[0].blocks.some(b=>b.reason.includes('create a practice question')));
});
test('planner merges overlapping windows, respects gaps and trims at bedtime',()=>{
  const s=limited();const date=G.dateKey(now);
  s.prefs.overrides[date]={minutes:20,periods:[['20:34','20:40'],['20:37','20:43'],['20:55','22:00']]};
  const d=Planner.build(s,now).days[0];
  assert.equal(d.available,14);
  assert.deepEqual(d.blocks.map(x=>x.minutes),[9,5]);
  assert.equal(d.blocks[1].start,at('2026-11-30T20:55:00'));
  assert.equal(Planner.periods(s.prefs,now).length,3);
});
test('legacy study times retain seconds and active session time stays separate',()=>{
  assert.equal(G.duration(G.sessionSeconds({minutes:11/60})),'11 sec');
  assert.equal(G.duration(G.sessionSeconds({minutes:11/60,activeSeconds:65})),'1 min 5 sec');
});
test('legacy records accept optional settings without changing existing history',()=>{
  const s=G.demo();attempt(s,s.items[0],false,'legacy');
  const old=s.attempts[0];
  delete old.findings;
  assert.equal(Store.validate(s,'guest').attempts[0].id,'legacy');
  s.prefs.defaultDuration=25;s.prefs.periods=Array.from({length:7},()=>[['07:00','09:00'],['13:00','14:20']]);
  assert.equal(Store.validate(s,'guest').attempts[0].input,'answer');
  s.prefs.periods[0]=[['14:00','08:00']];
  assert.throws(()=>Store.validate(s,'guest'));
});
test('analytics date intervals use local day boundaries and an equal comparison period',()=>{
  const range=G.dateRange('custom','2026-03-07','2026-03-09',now);
  assert.equal(range.count,3);
  assert.equal(G.dateKey(range.previous),'2026-03-04');
  assert.equal(G.dateKey(range.end),'2026-03-10');
  assert.equal(G.dateKey(G.dateRange('last','','',now).start),'2026-11-23');
});
