'use strict';
(()=>{
  const {esc,btn,option,select,input,label,heading,actions,views,modal,save,toast}=UI;
  const nav=[['dashboard','Dashboard'],['courses','My courses'],['planner','Study planner'],['review','Smart review'],['mistakes','Mistake notebook'],['analytics','Analytics'],['settings','Settings']];
  document.querySelector('#nav').innerHTML=nav.map(([id,title])=>'<a href="#'+id+'" title="'+title+'" aria-label="'+title+'">'+UI.icon(id)+'<span>'+title+'</span></a>').join('');
  const rail=document.querySelector('#rail'),menu=document.querySelector('#menu');
  function hideMenu(){rail.classList.remove('open');menu.setAttribute('aria-expanded','false');}
  menu.addEventListener('click',()=>{menu.setAttribute('aria-expanded',String(rail.classList.toggle('open')));});
  document.addEventListener('keydown',e=>{if(e.key==='Escape')hideMenu();});
  window.addEventListener('hashchange',()=>{hideMenu();UI.close();UI.render();document.querySelector('#content').focus();window.scrollTo(0,0);});
  document.querySelector('.skip').addEventListener('click',e=>{e.preventDefault();document.querySelector('#content').focus();});
  document.querySelector('#nav').addEventListener('click',hideMenu);
  const collapse=document.querySelector('#collapse-nav'),shell=document.querySelector('.shell');
  function sidebarMode(compact){
    shell.classList.toggle('rail-compact',compact);
    collapse.setAttribute('aria-expanded',String(!compact));
    collapse.setAttribute('aria-label',compact?'Expand sidebar':'Collapse sidebar');
  }
  try{sidebarMode(localStorage.getItem('studyflow-compact-nav')==='yes');}catch{}
  collapse.addEventListener('click',()=>{
    const compact=!shell.classList.contains('rail-compact');sidebarMode(compact);
    try{localStorage.setItem('studyflow-compact-nav',compact?'yes':'no');}catch{}
  });
  document.addEventListener('pointerdown',e=>{if(!rail.contains(e.target)&&!menu.contains(e.target))hideMenu();});
  const system=matchMedia('(prefers-color-scheme: dark)');
  const displayDark=theme=>theme==='dark'||theme==='system'&&system.matches;
  function applyTheme(theme){
    document.documentElement.dataset.theme=theme;
    const control=document.querySelector('#quick-theme'),dark=displayDark(theme);
    control.textContent=dark?'☀':'☾';control.setAttribute('aria-label',dark?'Switch to light mode':'Switch to dark mode');
    try{localStorage.setItem('studyflow-appearance',theme);}catch{}
  }
  system.addEventListener?.('change',()=>{if(UI.s?.prefs.theme==='system')applyTheme('system');});
  actions['toggle-theme']=async()=>{
    if(!UI.s)return;
    const theme=displayDark(UI.s.prefs.theme)?'light':'dark';await save(s=>s.prefs.theme=theme);applyTheme(theme);
    if(location.hash==='#settings')UI.render();
  };
  let channel;try{channel=new BroadcastChannel('studyflow-lock-v1');}catch{}
  function signalLock(){channel?.postMessage('lock');try{localStorage.setItem('studyflow-lock-event',crypto.randomUUID());}catch{}}
  function resetViewState(){UI.resetReview();UI.resetCourseFilters();UI.resetInsightFilters();}
  function clearView(){UI.close();Store.lock();UI.setState(null);resetViewState();document.querySelector('#content').textContent='Opening guest workspace…';document.querySelector('#toast').hidden=true;hideMenu();}
  async function openGuest(signal=false){clearView();if(signal)signalLock();const state=await Store.guest();UI.setState(state);applyTheme(state.prefs.theme);UI.render();}
  const lockFromTab=()=>{if(UI.s?.kind==='personal')openGuest(false).catch(e=>{document.querySelector('#content').textContent=e.message;});};
  if(channel)channel.onmessage=lockFromTab;window.addEventListener('storage',e=>{if(e.key==='studyflow-lock-event')lockFromTab();});
  window.addEventListener('pagehide',()=>{if(UI.s?.kind==='personal')clearView();});window.addEventListener('pageshow',e=>{if(e.persisted&&!UI.s)openGuest(false).catch(e=>toast(e.message));});
  actions.workspace=async()=>{
    if(UI.s.kind==='personal'){await openGuest(true);location.hash='dashboard';toast('Personal workspace locked.');return;}
    const exists=await Store.exists();
    modal(exists?'Unlock personal workspace':'Create personal workspace',
      '<p>Your personal courses stay encrypted in this browser. Keep your passphrase and export backups. There is no password recovery.</p>'+
      input('pass','Passphrase','','password','required '+(exists?'autocomplete="current-password"':'minlength="10" autocomplete="new-password"'))+
      (exists?'':input('confirm','Confirm passphrase','','password','required minlength="10" autocomplete="new-password"')),async f=>{
        if(!exists&&f.pass!==f.confirm)throw Error('The passphrases must match.');
        const state=await Store.personal(f.pass);resetViewState();UI.setState(state);applyTheme(state.prefs.theme);hideMenu();location.hash='dashboard';if(!exists)window.setTimeout(()=>UI.guard(actions.setup),350);
      },exists?'Unlock':'Create workspace');
  };
  views.settings=s=>heading('Workspace','Settings','Manage appearance, study time and saved data.')+
    '<div class="grid two"><section class="panel"><h2>Appearance</h2>'+select('theme','Color mode',['system','light','dark'].map(v=>option(v,v[0].toUpperCase()+v.slice(1),s.prefs.theme)).join(''),'data-change="theme"')+'</section>'+
    '<section class="panel"><h2>Study preferences</h2><p>'+Study.sessionBudget(s)+' minute default session · Bedtime '+esc(s.prefs.bed)+'</p>'+btn('Edit weekly availability','weekly')+btn('Change session duration','duration')+'</section></div>'+
    '<section class="panel"><h2>'+ (s.kind==='guest'?'Guest workspace':'Personal workspace')+'</h2><p>'+(s.kind==='guest'?'Sample Accounting material and practice on this device are kept in a separate workspace.':'Courses, files, answers and backups are encrypted with your local passphrase.')+'</p>'+btn(s.kind==='guest'?'Open personal workspace':'Lock and open guest demo','workspace','','primary')+'</section>'+
    '<section class="panel"><h2>First-time setup</h2><p>Set up a course, exam and your usual study time.</p>'+btn('Open setup','setup')+'</section>'+
    '<section class="panel"><h2>Backups and storage</h2><p>Back up your '+esc(s.kind)+' workspace before clearing browser data or changing devices. Imports replace the active workspace after you confirm.</p><p class="muted">'+s.materials.length+' materials · '+new Intl.NumberFormat(undefined,{notation:'compact'}).format(new Blob([JSON.stringify(s.materials)]).size)+' stored bytes · '+s.items.length+' questions · '+s.attempts.length+' answers</p><div class="actions">'+btn('Export backup','export')+btn('Import backup','import')+btn('Clear workspace data','reset','','danger')+'</div></section>';
  const appearance=(theme,name='theme')=>select(name,'Appearance',['system','light','dark'].map(v=>option(v,v[0].toUpperCase()+v.slice(1),theme)).join(''));
  const budgetField=s=>input('duration','Default session minutes',Study.sessionBudget(s),'number','required min="1" max="240"');
  actions.duration=()=>modal('Default review session',budgetField(UI.s),f=>save(s=>s.prefs.defaultDuration=Number(f.duration)));
  actions.setup=()=>{
    const s=UI.s;
    const week=['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'];
    modal('Set up StudyFlow',input('course','First course · optional','','text','maxlength="160"')+
      input('exam','First exam · optional','','text','maxlength="160"')+input('examTime','Exam date and time','','datetime-local','')+
      '<p class="muted">Add an exam with your new course. You can edit or add other courses and exams later.</p>'+
      input('bed','Bedtime',s.prefs.bed,'time')+budgetField(s)+appearance(s.prefs.theme)+
      '<div class="fields">'+week.map((day,i)=>input('day'+i,day+' minutes',s.prefs.weekly[i],'number','required min="0" max="1440"')).join('')+'</div>',
      async f=>{
        if((f.exam||f.examTime)&&!(f.course.trim()&&f.exam.trim()&&f.examTime))throw Error('Enter a course, exam name, and date to add the exam.');
        await save(d=>{
          Object.assign(d.prefs,{bed:f.bed,defaultDuration:Number(f.duration),theme:f.theme,weekly:week.map((_,i)=>Number(f['day'+i]))});
          if(f.course.trim()){
            const course=Study.record({name:f.course.trim(),priority:2});d.courses.push(course);
            if(f.exam)d.exams.push(Study.record({course:course.id,name:f.exam.trim(),when:new Date(f.examTime).getTime(),weight:2,topics:[],grade:null}));
          }
        });
        applyTheme(f.theme);
      },'Save setup');
  };
  UI.changes.theme=async el=>{const theme=el.value;await save(s=>s.prefs.theme=theme);applyTheme(theme);UI.render();};
  actions.export=async()=>{const b=await Store.backup(UI.s);UI.download(new Blob([JSON.stringify(b)],{type:'application/json'}),'studyflow-'+UI.s.kind+'-'+Study.dateKey()+'.json');toast('Backup ready to save.');};
  actions.import=()=>modal('Choose a backup',label('StudyFlow JSON backup','<input type="file" accept=".json,application/json" name="file" required>')+(UI.s.kind==='personal'?input('pass','Passphrase used for this backup','','password','required autocomplete="off"'):''),
    async(f,form)=>{const file=form.elements.file.files[0];if(file.size>80*1024*1024)throw Error('Choose a backup under 80 MB.');
      let env;try{env=JSON.parse(await file.text());}catch{throw Error('Choose a valid StudyFlow JSON backup.');}
      const d=await Store.restore(env,f.pass);UI.confirm('Replace workspace data?','The backup has '+d.courses.length+' courses, '+d.items.length+' questions and '+d.attempts.length+' answers. This replaces your current '+d.kind+' data.',async()=>{await Store.write(d);resetViewState();UI.setState(d);applyTheme(d.prefs.theme);});return false;
    },'Review backup');
  actions.reset=()=>UI.confirm('Clear '+UI.s.kind+' workspace data?',UI.s.kind==='guest'?'This removes guest activity and restores the original sample Accounting course.':'This permanently removes all courses, notes, files and history from this workspace. Export a backup first.',async()=>{
    const data=UI.s.kind==='guest'?Study.demo():Study.fresh('personal');await Store.write(data);resetViewState();UI.setState(data);applyTheme(data.prefs.theme);
  });
  openGuest().catch(e=>{const m=document.querySelector('#content');m.innerHTML='<h1>Workspace could not open</h1><p>'+esc(e.message)+'</p><p>Allow browser storage and reload the page. Use the local server or Cloudflare URL if this browser restricts local files.</p>';});
})();
