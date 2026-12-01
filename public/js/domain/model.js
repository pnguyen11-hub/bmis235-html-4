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
  function grade(item,input) {
    if(item.type==='card')return {correct:null,detail:'Compare your recall with the answer and choose a rating.'};
    if(item.type==='journal'){
      const totals=new Map(); let debits=0,credits=0,count=0;
      for(const row of input){
        const a=norm(row.account),d=String(row.debit??'').trim(),c=String(row.credit??'').trim();
        if(!a&&!d&&!c)continue;
        const dr=d?money(d):0,cr=c?money(c):0;
        if(!a||!Number.isFinite(dr+cr)||Number(dr>0)+Number(cr>0)!==1)return {invalid:'Each used row needs an account and one positive amount with at most two decimal places.'};
        const key=a+'|'+(dr?'debit':'credit');totals.set(key,(totals.get(key)||0)+dr+cr);debits+=dr;credits+=cr;count++;
      }
      if(count<2)return {invalid:'Enter at least two journal rows.'};
      if(debits!==credits)return {correct:false,detail:'Total debits and credits must match. Recheck the amounts.'};
      const expected=new Map();for(const [a,side,n] of item.answer){const k=norm(a)+'|'+side;expected.set(k,(expected.get(k)||0)+n);}
      const ok=expected.size===totals.size&&[...expected].every(([k,v])=>totals.get(k)===v);
      return {correct:ok,detail:ok?'The accounts, sides and amounts match.':'The entry balances. Check which accounts changed, their sides and their amounts.'};
    }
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
    if(!a.length)return 'Not studied';
    if(items.some(i=>i.schedule&&(i.schedule.due<=now||i.schedule.streak===0)))return 'Review needed';
    const independent=a.filter(x=>x.correct===true&&!x.hinted&&x.first);
    if(new Set(independent.map(x=>x.item)).size>=2&&new Set(independent.map(x=>x.session)).size>=2&&independent.some(x=>x.delayed))return 'Strong';
    return independent.length?'Practicing':'Learning';
  }
  function recordAttempt(s,item,input,result,options){
    const {id,session,now,hinted,seconds}=options;
    const existing=s.attempts.find(a=>a.id===id);if(existing)return existing;
    const prior=item.schedule||null,exam=topicExams(s,item.topic).filter(e=>e.when>now).sort((a,b)=>a.when-b.when)[0];
    const first=!s.attempts.some(a=>a.session===session&&a.item===item.id);
    const attempt=record({id,item:item.id,topic:item.topic,course:courseOf(s,item.topic),session,now,seconds,first,hinted,correct:result.correct,
      delayed:!!(first&&prior&&now>=prior.due&&dateKey(now)!==dateKey(prior.last)),rating:null,cause:'Unclassified',input,detail:result.detail,
      prompt:item.prompt,answer:structuredClone(item.answer),revision:item.revision,prior,exam:exam?.when||null,difficulty:item.difficulty});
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
  return {uid,day,dateKey,plusDays,fresh,record,demo,courseOf,itemsOf,topicExams,due,numeric,money,grade,nextReview,stats,topicStatus,recordAttempt,rate};
})();
