'use strict';
globalThis.Store=(()=>{
  const version=1,rounds=600000;
  const databases=new Map();
  let kind='guest', key=null, salt=null, revision=0, epoch=0;
  const enc=new TextEncoder(),dec=new TextDecoder();
  const b64=bytes=>{let str='';for(let i=0;i<bytes.length;i+=16384)str+=String.fromCharCode(...bytes.subarray(i,i+16384));return btoa(str);};
  const bytes=text=>Uint8Array.from(atob(text),c=>c.charCodeAt(0));
  function connect(space){
    if(databases.has(space))return databases.get(space);
    const p=new Promise((resolve,reject)=>{const req=indexedDB.open('studyflow-v1-'+space,1);
      req.onupgradeneeded=()=>req.result.createObjectStore('workspace');
      req.onblocked=()=>reject(Error('Close other StudyFlow tabs, then try again.'));
      req.onsuccess=()=>{const db=req.result;db.onversionchange=()=>{db.close();databases.delete(space);};resolve(db);};
      req.onerror=()=>reject(req.error);
    });databases.set(space,p);p.catch(()=>databases.delete(space));return p;
  }
  async function read(space){const db=await connect(space);return new Promise((res,rej)=>{const r=db.transaction('workspace').objectStore('workspace').get('current');r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error);});}
  async function derive(password,saltBytes){
    const base=await crypto.subtle.importKey('raw',enc.encode(password),'PBKDF2',false,['deriveKey']);
    return crypto.subtle.deriveKey({name:'PBKDF2',salt:saltBytes,iterations:rounds,hash:'SHA-256'},base,{name:'AES-GCM',length:256},false,['encrypt','decrypt']);
  }
  async function seal(state,k,s){
    const iv=crypto.getRandomValues(new Uint8Array(12));
    const data=await crypto.subtle.encrypt({name:'AES-GCM',iv},k,enc.encode(JSON.stringify(state)));
    return {version,kind:'personal',salt:b64(s),iv:b64(iv),cipher:b64(new Uint8Array(data))};
  }
  async function decrypt(env,k){
    if(env?.version!==version||env.kind!=='personal'||typeof env.iv!=='string'||typeof env.cipher!=='string')throw Error('Unsupported private backup.');
    try{return JSON.parse(dec.decode(await crypto.subtle.decrypt({name:'AES-GCM',iv:bytes(env.iv)},k,bytes(env.cipher))));}
    catch{throw Error('The passphrase or private backup could not be verified.');}
  }
  function validate(s,space){
    const bad=()=>{throw Error('This file contains invalid or incompatible workspace data.');};
    if(!s||s.version!==1||s.kind!==space||!s.prefs)bad();
    const tables=['courses','chapters','topics','materials','items','exams','tasks','attempts','sessions'];
    const ids={};
    for(const t of tables){
      if(!Array.isArray(s[t])||s[t].length>100000)bad();
      ids[t]=new Set();
      for(const r of s[t]){if(!r||typeof r.id!=='string'||!/^[\w-]{1,100}$/.test(r.id)||ids[t].has(r.id))bad();ids[t].add(r.id);}
    }
    const str=v=>typeof v==='string', num=v=>Number.isFinite(v), range=(v,min,max)=>num(v)&&v>=min&&v<=max;
    for(const t of ['courses','chapters','topics','materials','exams','tasks'])if(s[t].some(r=>!str(r.name)||!r.name.trim()))bad();
    if(s.chapters.some(r=>!ids.courses.has(r.course))||s.topics.some(r=>!ids.chapters.has(r.chapter)))bad();
    for(const r of s.materials){
      if(!ids.topics.has(r.topic)||!['note','txt','png','jpg','jpeg','pdf','docx','pptx'].includes(r.type)||!str(r.body))bad();
      if(!['note','txt'].includes(r.type)&&(!/^[A-Za-z0-9+/]*={0,2}$/.test(r.body)||r.body.length>7100000))bad();
    }
    for(const i of s.items){
      if(!ids.topics.has(i.topic)||!str(i.prompt)||!i.prompt.trim()||!['card','short','number','journal'].includes(i.type)||!range(i.difficulty,1,3)||!Number.isInteger(i.revision)||i.material&&!ids.materials.has(i.material))bad();
      if(i.type==='number'?!num(i.answer):i.type==='journal'?!Array.isArray(i.answer)||i.answer.length<2||i.answer.some(row=>!Array.isArray(row)||row.length!==3||!str(row[0])||!['debit','credit'].includes(row[1])||!Number.isSafeInteger(row[2])||row[2]<=0):!str(i.answer))bad();
      if(i.type==='journal'&&i.answer.reduce((sum,r)=>sum+(r[1]==='debit'?r[2]:-r[2]),0)!==0)bad();
      if(i.schedule&&(!num(i.schedule.due)||!num(i.schedule.last)||!num(i.schedule.interval)||!num(i.schedule.streak)))bad();
    }
    for(const e of s.exams)if(!ids.courses.has(e.course)||!num(e.when)||!Array.isArray(e.topics)||e.topics.some(t=>!ids.topics.has(t)||Study.courseOf(s,t)!==e.course)||!range(e.weight,1,3)||e.grade!=null&&!range(e.grade,0,100))bad();
    const validDate=v=>str(v)&&/^\d{4}-\d\d-\d\d$/.test(v)&&Study.dateKey(new Date(v+'T12:00:00'))===v;
    for(const t of s.tasks)if(!ids.topics.has(t.topic)||!validDate(t.date)||!range(t.minutes,1,1440))bad();
    for(const a of s.attempts)if(!ids.topics.has(a.topic)||!str(a.item)||!str(a.prompt)||!str(a.session)||!num(a.now)||!range(a.seconds,0,86400)||![true,false,null].includes(a.correct)||!['string','number'].includes(typeof a.answer)&&!Array.isArray(a.answer))bad();
    for(const x of s.sessions)if(!num(x.end)||!range(x.minutes,0,1440)||!ids.topics.has(x.topic))bad();
    const p=s.prefs,clock=v=>str(v)&&/^([01]\d|2[0-3]):[0-5]\d$/.test(v);
    if(!Array.isArray(p.weekly)||p.weekly.length!==7||p.weekly.some(n=>!Number.isInteger(n)||!range(n,0,1440))||![p.start,p.end,p.bed].every(clock)||!p.overrides||typeof p.overrides!=='object'||Array.isArray(p.overrides)||!['system','dark','light'].includes(p.theme))bad();
    const periods=rows=>Array.isArray(rows)&&rows.length<=12&&rows.every(
      r=>Array.isArray(r)&&r.length===2&&r.every(clock)&&r[0]<r[1]
    );
    if(p.periods!==undefined&&(!Array.isArray(p.periods)||p.periods.length!==7||!p.periods.every(periods)))bad();
    if(p.defaultDuration!==undefined&&(!Number.isInteger(p.defaultDuration)||!range(p.defaultDuration,1,240)))bad();
    if(s.sessions.some(x=>x.activeSeconds!==undefined&&!range(x.activeSeconds,0,86400)))bad();
    for(const [d,o] of Object.entries(p.overrides))if(!validDate(d)||!o||!range(o.minutes,0,1440)||o.start&&!clock(o.start)||o.end&&!clock(o.end)||o.periods!==undefined&&!periods(o.periods))bad();
    return s;
  }
  async function write(state,expected=revision){
    validate(state,kind);const space=kind,turn=epoch,db=await connect(space);
    const payload=space==='personal'?await seal(state,key,salt):{version,kind:'guest',data:state};
    if(turn!==epoch)throw Error('This workspace was locked.');
    await new Promise((resolve,reject)=>{
      const tx=db.transaction('workspace','readwrite'),os=tx.objectStore('workspace'),get=os.get('current');let message='';
      get.onsuccess=()=>{if(turn!==epoch||(get.result?.rev||0)!==expected){message='This workspace changed in another tab. Reload and try again.';tx.abort();return;}os.put({...payload,rev:expected+1},'current');};
      tx.oncomplete=resolve;tx.onabort=()=>reject(Error(message||tx.error?.message||'Storage is full or unavailable. Your edit was not saved.'));
    });if(turn===epoch)revision=expected+1;
  }
  function lock(){epoch++;kind='guest';key=null;salt=null;revision=0;}
  async function guest(){lock();const r=await read('guest');revision=r?.rev||0;if(r)return validate(r.data,'guest');const s=Study.demo();
    try{await write(s,0);return s;}
    catch(error){
      const concurrent=await read('guest');
      if(!concurrent)throw error;
      revision=concurrent.rev;
      return validate(concurrent.data,'guest');
    }}
  async function personal(password){
    const turn=epoch,r=await read('personal');if(!r&&password.length<10)throw Error('Choose a passphrase of at least 10 characters.');
    const newSalt=r?bytes(r.salt):crypto.getRandomValues(new Uint8Array(16)),k=await derive(password,newSalt);
    const state=r?validate(await decrypt(r,k),'personal'):Study.fresh('personal');
    if(turn!==epoch)throw Error('Workspace changed. Try again.');
    epoch++;kind='personal';key=k;salt=newSalt;revision=r?.rev||0;
    if(!r){try{await write(state,0);}catch(e){lock();throw e;}}return state;
  }
  async function backup(s){return kind==='personal'?seal(s,key,salt):{version,kind:'guest',data:s};}
  async function restore(env,password){
    if(env?.kind!==kind||env.version!==version)throw Error('Choose a backup for the active workspace.');
    const state=kind==='guest'?env.data:await decrypt(env,await derive(password,bytes(env.salt)));
    return validate(state,kind);
  }
  return {guest,personal,write,lock,backup,restore,validate,b64,bytes,exists:async()=>!!await read('personal')};
})();
