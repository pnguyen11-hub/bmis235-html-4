'use strict';
(()=>{
  const {esc,btn,option,select,input,label,heading,actions,views,modal,save,toast}=UI;
  const nav=[['dashboard','Dashboard'],['courses','My courses'],['planner','Study planner'],['review','Smart review'],['mistakes','Mistake notebook'],['analytics','Analytics'],['settings','Settings']];
  document.querySelector('#nav').innerHTML=nav.map(([id,title])=>'<a href="#'+id+'">'+UI.icon(id)+'<span>'+title+'</span></a>').join('');
  const rail=document.querySelector('#rail'),menu=document.querySelector('#menu');
  function hideMenu(){rail.classList.remove('open');menu.setAttribute('aria-expanded','false');}
  menu.addEventListener('click',()=>{menu.setAttribute('aria-expanded',String(rail.classList.toggle('open')));});
  document.addEventListener('keydown',e=>{if(e.key==='Escape')hideMenu();});
  window.addEventListener('hashchange',()=>{hideMenu();UI.close();UI.render();document.querySelector('#content').focus();window.scrollTo(0,0);});
  document.querySelector('.skip').addEventListener('click',e=>{e.preventDefault();document.querySelector('#content').focus();});
  document.querySelector('#nav').addEventListener('click',hideMenu);
  function applyTheme(theme){document.documentElement.dataset.theme=theme;try{localStorage.setItem('studyflow-appearance',theme);}catch{}}
  let channel;try{channel=new BroadcastChannel('studyflow-lock-v1');}catch{}
  function signalLock(){channel?.postMessage('lock');try{localStorage.setItem('studyflow-lock-event',crypto.randomUUID());}catch{}}
  function clearView(){UI.close();Store.lock();UI.setState(null);UI.resetReview();document.querySelector('#content').textContent='Opening guest workspace…';document.querySelector('#toast').hidden=true;hideMenu();}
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
        const state=await Store.personal(f.pass);UI.resetReview();UI.setState(state);applyTheme(state.prefs.theme);hideMenu();location.hash='dashboard';
      },exists?'Unlock':'Create workspace');
  };
  views.settings=s=>heading('Workspace','Settings','Manage appearance, study time and saved data.')+
    '<div class="grid two"><section class="panel"><h2>Appearance</h2>'+select('theme','Color mode',['system','light','dark'].map(v=>option(v,v[0].toUpperCase()+v.slice(1),s.prefs.theme)).join(''),'data-change="theme"')+'</section>'+
    '<section class="panel"><h2>Study preferences</h2><p>Study window '+esc(s.prefs.start)+'–'+esc(s.prefs.end)+' · Bedtime '+esc(s.prefs.bed)+'</p>'+btn('Edit weekly availability','weekly')+'</section></div>'+
    '<section class="panel"><h2>'+ (s.kind==='guest'?'Guest workspace':'Personal workspace')+'</h2><p>'+(s.kind==='guest'?'Sample Accounting material and practice on this device are kept in a separate workspace.':'Courses, files, answers and backups are encrypted with your local passphrase.')+'</p>'+btn(s.kind==='guest'?'Open personal workspace':'Lock and open guest demo','workspace','','primary')+'</section>'+
    '<section class="panel"><h2>Backups and storage</h2><p>Back up your '+esc(s.kind)+' workspace before clearing browser data or changing devices. Imports replace the active workspace after you confirm.</p><p class="muted">'+s.materials.length+' materials · '+s.items.length+' questions · '+s.attempts.length+' answers</p><div class="actions">'+btn('Export backup','export')+btn('Import backup','import')+btn('Clear workspace data','reset','','danger')+'</div></section>';
  UI.changes.theme=async el=>{const theme=el.value;await save(s=>s.prefs.theme=theme);applyTheme(theme);UI.render();};
  actions.export=async()=>{const b=await Store.backup(UI.s);UI.download(new Blob([JSON.stringify(b)],{type:'application/json'}),'studyflow-'+UI.s.kind+'-'+Study.dateKey()+'.json');toast('Backup ready to save.');};
  actions.import=()=>modal('Choose a backup',label('StudyFlow JSON backup','<input type="file" accept=".json,application/json" name="file" required>')+(UI.s.kind==='personal'?input('pass','Passphrase used for this backup','','password','required autocomplete="off"'):''),
    async(f,form)=>{const file=form.elements.file.files[0];if(file.size>80*1024*1024)throw Error('Choose a backup under 80 MB.');
      let env;try{env=JSON.parse(await file.text());}catch{throw Error('Choose a valid StudyFlow JSON backup.');}
      const d=await Store.restore(env,f.pass);UI.confirm('Replace workspace data?','The backup has '+d.courses.length+' courses, '+d.items.length+' questions and '+d.attempts.length+' answers. This replaces your current '+d.kind+' data.',async()=>{await Store.write(d);UI.resetReview();UI.setState(d);applyTheme(d.prefs.theme);});return false;
    },'Review backup');
  actions.reset=()=>UI.confirm('Clear '+UI.s.kind+' workspace data?',UI.s.kind==='guest'?'This removes guest activity and restores the original sample Accounting course.':'This permanently removes all courses, notes, files and history from this workspace. Export a backup first.',async()=>{
    const data=UI.s.kind==='guest'?Study.demo():Study.fresh('personal');await Store.write(data);UI.resetReview();UI.setState(data);applyTheme(data.prefs.theme);
  });
  openGuest().catch(e=>{const m=document.querySelector('#content');m.innerHTML='<h1>Workspace could not open</h1><p>'+esc(e.message)+'</p><p>Allow browser storage and reload the page. Use the local server or Cloudflare URL if this browser restricts local files.</p>';});
})();
