'use strict';
globalThis.Study = (() => {
  const day = 86400000;
  const uid = () => crypto.randomUUID();
  const dateKey = (value = new Date()) => {
    const d = new Date(value);
    return [d.getFullYear(), String(d.getMonth()+1).padStart(2,'0'), String(d.getDate()).padStart(2,'0')].join('-');
  };
  const plusDays = (date, n) => { const d = new Date(date); d.setDate(d.getDate()+n); return d; };
  const fresh = (kind) => ({
    version:1, kind, courses:[], chapters:[], topics:[], materials:[], items:[], exams:[], tasks:[], attempts:[], sessions:[],
    prefs:{weekly:[35,45,45,45,45,40,35],start:'08:00',end:'22:00',bed:'23:00',overrides:{},theme:'system'}
  });
  const record = (fields) => ({id:uid(),created:Date.now(),...fields});
  function demo() {
    const s=fresh('guest');
    s.courses.push(record({id:'acct',name:'Financial Accounting',code:'ACCT 260',priority:2}));
    s.chapters.push(record({id:'basics',course:'acct',name:'Recording transactions'}),record({id:'reporting',course:'acct',name:'Measuring performance'}));
    s.topics.push(...[['entries','basics','Journal entries'],['accrual','basics','Adjusting entries'],['margin','reporting','Gross profit']].map(([id,chapter,name])=>record({id,chapter,name})));
    const sources=[
      ['m-entries','entries','Journal entry reference','Cash and supplies are assets. Debits increase assets. A credit to Service Revenue records earned service income. A cash purchase of supplies increases Supplies and decreases Cash. A cash service sale increases Cash and Service Revenue.'],
      ['m-accrual','accrual','Adjustments reference','When previously paid insurance expires, debit Insurance Expense and credit Prepaid Insurance. Under straight-line allocation, monthly expense equals the premium divided by the number of covered months.'],
      ['m-margin','margin','Gross profit reference','Gross profit equals net sales less cost of goods sold. Gross profit percentage equals gross profit divided by net sales, multiplied by 100.']
    ];
    s.materials=sources.map(([id,topic,name,body])=>record({id,topic,name,body,type:'note',source:'Sample reference',revision:1}));
    const add=(id,topic,type,prompt,answer,hint,explain,extra={})=>s.items.push(record({id,topic,type,prompt,answer,hint,explain,material:'m-'+topic,locator:'Sample reference',revision:1,difficulty:2,bookmarked:false,...extra}));
    add('cash-service','entries','journal','A studio earns $125 for a service and receives cash today. Record the journal entry.',[['Cash','debit',12500],['Service Revenue','credit',12500]],'Which asset increased when the studio was paid?','Cash increases on the debit side. Earned service revenue increases on the credit side.');
    add('supplies','entries','journal','A studio buys $80 of unused supplies with cash. Record the journal entry.',[['Supplies','debit',8000],['Cash','credit',8000]],'Both accounts are assets. Which one decreased?','Supplies increase by $80, while Cash decreases by $80.');
    add('insurance','accrual','number','A $1,200 policy covers 12 equal months. How much insurance expense belongs to one month?',100,'Divide the premium by the coverage period.','$1,200 ÷ 12 = $100 per month.',{unit:'USD'});
    add('expired','accrual','journal','One month of prepaid insurance worth $100 has expired. Record the adjustment.',[['Insurance Expense','debit',10000],['Prepaid Insurance','credit',10000]],'One account records the cost used this month.','Debit Insurance Expense and credit the prepaid asset.');
    add('gross','margin','number','Net sales are $8,000 and cost of goods sold is $5,200. What is gross profit in dollars?',2800,'Subtract the cost of goods sold from net sales.','$8,000 − $5,200 = $2,800.',{unit:'USD'});
    add('percent','margin','number','Net sales are $10,000 and gross profit is $3,500. Enter the gross profit percentage.',35,'Divide gross profit by net sales, then multiply by 100.','3,500 ÷ 10,000 × 100 = 35%.',{unit:'%'});
    add('rule','entries','short','Which side increases an asset account?', 'debit|debits|debit side|the debit side','Think about the cash side of a cash sale.','A debit increases an asset account.');
    add('formula','margin','card','Recall the formula for gross profit.','Gross profit = net sales − cost of goods sold.','Start with net sales.','Compare your answer with the sample reference.');
    const exam=plusDays(new Date(),6); exam.setHours(10,0,0,0);
    s.exams.push(record({name:'Accounting practice exam',course:'acct',when:exam.getTime(),topics:[],weight:2,grade:null}));
    return s;
  }
  const courseOf=(s,topic)=>s.chapters.find(c=>c.id===s.topics.find(t=>t.id===topic)?.chapter)?.course;
  const itemsOf=(s,topic)=>s.items.filter(i=>i.topic===topic);
  const topicExams=(s,topic)=>s.exams.filter(e=>e.course===courseOf(s,topic)&&(!e.topics.length||e.topics.includes(topic)));
  const due=(i,now=Date.now())=>!i.schedule||i.schedule.due<=now;
  const norm=(v)=>String(v??'').trim().toLowerCase().replace(/[.!?]+$/,'').replace(/\s+/g,' ');
  function numeric(raw,unit='') {
    let val=String(raw??'').trim();
    if(unit==='USD') val=val.replace(/^\$\s*/, '');
    if(unit==='%') val=val.replace(/\s*%$/, '');
    if(!/^[+-]?(?:\d{1,3}(?:,\d{3})+|\d+)(?:\.\d+)?$/.test(val)) return NaN;
    const n=Number(val.replaceAll(',','')); return Number.isFinite(n)?n:NaN;
  }
  function money(raw) {
    const str=String(raw??'').trim();
    if(!str||/\.\d{3}/.test(str))return NaN;
    const n=Math.round(numeric(str,'USD')*100);
    return Number.isSafeInteger(n)&&n>=0?n:NaN;
  }
  const dollars=cents=>'$'+(cents/100).toFixed(2);
  function journalFeedback(key,input) {
    const expected=new Map(),entered=new Map();
    const sides=()=>({debit:0,credit:0});
    function add(map,account,side,amount){
      const id=norm(account);
      if(!map.has(id))map.set(id,{account:account.trim(),...sides()});
      map.get(id)[side]+=amount;
    }
    for(const [account,side,amount] of key)add(expected,account,side,amount);
    let debit=0,credit=0;
    for(const row of input){
      const account=String(row.account??'').trim();
      const d=String(row.debit??'').trim(),c=String(row.credit??'').trim();
      if(!account&&!d&&!c)continue;
      const dr=d?money(d):0,cr=c?money(c):0;
      if(!account||!Number.isSafeInteger(dr)||!Number.isSafeInteger(cr)||Number(dr>0)+Number(cr>0)!==1)
        return {invalid:'Each used row needs an account and one positive amount with at most two decimal places.'};
      add(entered,account,dr?'debit':'credit',dr||cr);debit+=dr;credit+=cr;
    }
    if(!entered.size)return {invalid:'Enter at least one journal line to compare with the answer.'};
    if(!Number.isSafeInteger(debit)||!Number.isSafeInteger(credit))return {invalid:'The entry total is too large.'};
    const comparison=[...new Set([...expected.keys(),...entered.keys()])].map(id=>{
      const e=expected.get(id),a=entered.get(id),wanted=e||sides(),got=a||sides();
      const errors=[];
      if(!a)errors.push('Missing account');
      else if(!e)errors.push('Unnecessary account');
      else {
        const wrongSide=['debit','credit'].some(side=>Boolean(wanted[side])!==Boolean(got[side]));
        if(wrongSide)errors.push('Incorrect debit or credit side');
        const wrongAmount=wrongSide
          ? wanted.debit+wanted.credit!==got.debit+got.credit
          : wanted.debit!==got.debit||wanted.credit!==got.credit;
        if(wrongAmount)errors.push('Incorrect amount');
      }
      return {account:e?.account||a.account,wanted:{debit:wanted.debit,credit:wanted.credit},entered:{debit:got.debit,credit:got.credit},errors};
    });
    const findings=[...new Set(comparison.flatMap(row=>row.errors))];
    const balanced=debit===credit;
    if(!balanced)findings.push('Unbalanced entry');
    const correct=balanced&&!findings.length;
    let detail='Compare each account with the key below.';
    if(correct)detail='The accounts, sides and amounts match.';
    else if(!balanced)detail='Total debits and credits must match. Debits are '+dollars(debit)+' and credits are '+dollars(credit)+'.';
    else if(findings.length===1&&findings[0]==='Incorrect amount')
      detail='The entry balances. The accounts and their debit or credit sides are correct. The amounts need adjustment.';
    return {correct,detail,findings,comparison,debit,credit};
  }
  function mistakeResolved(s,miss){
    const later=s.attempts.filter(row=>row.item===miss.item&&row.revision===miss.revision&&row.now>miss.now)
      .sort((a,b)=>a.now-b.now);
    const lastMiss=later.findLastIndex(row=>row.correct===false);
    const wins=later.slice(lastMiss+1).filter(row=>row.correct===true&&row.first&&!row.hinted&&row.session!==miss.session);
    return wins.some(row=>row.delayed)||new Set(wins.map(row=>row.session)).size>=2;
  }
  const duration=value=>{
    const seconds=Math.max(0,Math.round(value||0));
    const minutes=Math.floor(seconds/60),rest=seconds%60;
    return minutes?minutes+' min'+(rest?' '+rest+' sec':''):rest+' sec';
  };
  const colors={teal:'Teal',blue:'Blue',gold:'Gold',berry:'Berry',slate:'Slate'};
  const colorOf=course=>Object.hasOwn(colors,course?.color)?course.color:'teal';
  const sessionSeconds=session=>Number.isFinite(session.activeSeconds)?session.activeSeconds:Math.round(session.minutes*60);
  function dateRange(key,from,to,now=Date.now()){
    const today=new Date(now);today.setHours(0,0,0,0);
    const monday=plusDays(today,-((today.getDay()+6)%7));
    let start=today,end=plusDays(today,1);
    if(key==='7'||key==='30')start=plusDays(today,1-Number(key));
    if(key==='week')start=monday;
    if(key==='last'){start=plusDays(monday,-7);end=monday;}
    if(key==='custom'){
      if(from)start=new Date(from+'T00:00:00');
      if(to)end=plusDays(new Date(to+'T00:00:00'),1);
    }
    if(!(start<end)){start=today;end=plusDays(today,1);}
    const count=Math.round((Date.UTC(end.getFullYear(),end.getMonth(),end.getDate())-Date.UTC(start.getFullYear(),start.getMonth(),start.getDate()))/day);
    return {start:+start,end:+end,previous:+plusDays(start,-count),count};
  }
  function hasTemplate(item){
    return item?.revision===1&&((item.id==='cash-service'&&item.type==='journal')||(item.id==='insurance'&&item.type==='number'));
  }
  function similarQuestion(item,sequence=0){
    if(!hasTemplate(item))return null;
    const n=95+(sequence%12)*15;
    let fields;
    if(item.id==='cash-service'&&item.type==='journal'){
      fields={prompt:'A studio earns $'+n+' for a service and receives cash today. Record the journal entry.',
        answer:[['Cash','debit',n*100],['Service Revenue','credit',n*100]]};
      if(n===125)return similarQuestion(item,sequence+1);
    }else if(item.id==='insurance'&&item.type==='number'){
      const monthly=n+5;
      if(monthly===100)return similarQuestion(item,sequence+1);
      fields={prompt:'A $'+monthly*12+' policy covers 12 equal months. How much insurance expense belongs to one month?',
        answer:monthly,explain:'$'+monthly*12+' ÷ 12 = $'+monthly+' per month.'};
    }else return null;
    const copy={...item,...record(fields),bookmarked:false,generatedFrom:item.id,schedule:null,locator:'Sample practice variation'};
    return copy;
  }
  const sessionBudget=s=>s.prefs.defaultDuration??15;
  function grade(item,input) {
    if(item.type==='card')return {correct:null,detail:'Compare your recall with the answer and choose a rating.'};
    if(item.type==='journal')return journalFeedback(item.answer,input);
    if(item.type==='number'){
      const n=numeric(input,item.unit);if(!Number.isFinite(n))return {invalid:'Enter a number using the unit shown.'};
      return {correct:Math.abs(n-item.answer)<1e-8,detail:'Compare your calculation with the worked answer.'};
    }
    if(!norm(input))return {invalid:'Write an answer first.'};
    return {correct:String(item.answer).split('|').some(a=>norm(a)===norm(input)),detail:'Check the accepted wording and the source.'};
  }
  function nextReview(previous,correct,hinted,rating,difficulty,now,exam){
    const streak=previous?.streak||0, elapsed=previous?Math.max(0,(now-previous.last)/day):0;
    const miss=correct===false||rating==='Again'; let interval,reason;
    if(miss){interval=10/1440;reason='A miss or an Again rating calls for another try soon.';}
    else if(hinted||rating==='Hard'){interval=0.5;reason='A hint or a Hard rating keeps the interval short.';}
    else {const base=Math.max(1,previous?.interval||0,Math.min(elapsed,10));interval=Math.min(90,Math.max(1,Math.round(base*(rating==='Easy'?3:2)*(difficulty===3?.8:1)+(streak>2?1:0))));reason='Independent recall and your rating set the next interval.';}
    let when=now+interval*day;
    if(exam&&exam>now+60000&&when>=exam){when=Math.max(now+60000,exam-3600000);reason+=' The upcoming exam moves it earlier.';}
    return {last:now,due:when,interval:(when-now)/day,streak:miss||hinted?0:streak+1,reason};
  }
  function stats(s,topic=null) {
    const rows=s.attempts.filter(a=>!topic||a.topic===topic);
    const scored=rows.filter(a=>a.correct!==null),first=scored.filter(a=>a.first),delayed=first.filter(a=>a.delayed&&!a.hinted);
    const count=arr=>({right:arr.filter(a=>a.correct).length,total:arr.length});
    return {first:count(first),delayed:count(delayed),misses:scored.filter(a=>!a.correct).length,attempts:rows.length,seconds:rows.reduce((n,a)=>n+a.seconds,0)};
  }
  function topicStatus(s,t,now=Date.now()){
    const a=s.attempts.filter(x=>x.topic===t),items=itemsOf(s,t);
    if(!a.length)return s.sessions.some(x=>x.topic===t&&x.minutes>0)?'Learning':'Not studied';
    if(items.some(i=>i.schedule&&(i.schedule.due<=now||i.schedule.streak===0))||a.some(row=>row.correct===false&&items.some(i=>i.id===row.item&&i.revision===row.revision)&&!mistakeResolved(s,row)))return 'Review needed';
    const independent=a.filter(x=>x.correct===true&&!x.hinted&&x.first);
    const scored=a.filter(x=>x.first&&!x.hinted&&x.correct!==null);
    const types=new Set(items.map(i=>i.type));
    const correctTypes=new Set(independent.map(x=>items.find(i=>i.id===x.item)?.type).filter(Boolean));
    if(scored.length>=3&&independent.length/scored.length>=.75&&new Set(independent.map(x=>x.item)).size>=2&&
      new Set(independent.map(x=>x.session)).size>=2&&independent.some(x=>x.delayed)&&(types.size<2||correctTypes.size>=2))return 'Strong';
    return independent.length?'Practicing':'Learning';
  }
  function recordAttempt(s,item,input,result,options){
    const {id,session,now,hinted,seconds}=options;
    const existing=s.attempts.find(a=>a.id===id);if(existing)return existing;
    const prior=item.schedule||null,exam=topicExams(s,item.topic).filter(e=>e.when>now).sort((a,b)=>a.when-b.when)[0];
    const first=!s.attempts.some(a=>a.session===session&&a.item===item.id);
    const attempt=record({id,item:item.id,topic:item.topic,course:courseOf(s,item.topic),session,now,seconds,first,hinted,correct:result.correct,
      delayed:!!(first&&prior&&now>=prior.due&&dateKey(now)!==dateKey(prior.last)),rating:null,cause:'Unclassified',input,detail:result.detail,
      prompt:item.prompt,answer:structuredClone(item.answer),revision:item.revision,findings:result.findings,prior,exam:exam?.when||null,difficulty:item.difficulty});
    s.attempts.push(attempt);
    item.schedule=nextReview(prior,result.correct,hinted,result.correct===false?'Again':'Good',item.difficulty,now,attempt.exam);
    return attempt;
  }
  function rate(s,id,rating){
    const a=s.attempts.find(row=>row.id===id),i=s.items.find(row=>row.id===a?.item);
    if(!a||!i||!['Again','Hard','Good','Easy'].includes(rating))throw Error('This review is no longer available.');
    if(s.attempts.filter(x=>x.item===i.id).at(-1)?.id!==id)throw Error('A newer answer has already been recorded.');
    a.rating=rating;i.schedule=nextReview(a.prior,a.correct,a.hinted,rating,a.difficulty,a.now,a.exam);
  }
  return {uid,day,dateKey,plusDays,fresh,record,demo,courseOf,itemsOf,topicExams,due,numeric,money,dollars,journalFeedback,mistakeResolved,duration,colors,colorOf,sessionSeconds,dateRange,hasTemplate,similarQuestion,sessionBudget,grade,nextReview,stats,topicStatus,recordAttempt,rate};
})();
