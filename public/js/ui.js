'use strict';
globalThis.UI=(()=>{
  const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const icons={dashboard:'M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z',courses:'M3 5c3-1 6 0 9 2 3-2 6-3 9-2v13c-3-1-6 0-9 2-3-2-6-3-9-2z M12 7v13',planner:'M4 5h16v16H4z M4 10h16 M8 3v4 M16 3v4 M8 14h3',review:'M4 8h14v12H4z M7 5h14v12 M8 14h6',mistakes:'M5 4h14v17H5z M9 4v17 M12 9h4 M12 13h4',analytics:'M3 20h18 M6 17v-5 M11 17V6 M16 17V9',settings:'M4 7h16 M4 17h16 M8 4v6 M16 14v6'};
  const icon=name=>'<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path d="'+(icons[name]||icons.courses)+'"/></svg>';
  const btn=(label,act,id='',cls='secondary')=>'<button type="button" class="button '+cls+'" data-act="'+esc(act)+'" data-id="'+esc(id)+'">'+esc(label)+'</button>';
  const link=(label,page,cls='secondary')=>'<a class="button '+cls+'" href="#'+esc(page)+'">'+esc(label)+'</a>';
  const option=(value,label,sel)=>'<option value="'+esc(value)+'"'+(String(value)===String(sel)?' selected':'')+'>'+esc(label)+'</option>';
  const label=(title,control)=>'<label class="field"><span>'+esc(title)+'</span>'+control+'</label>';
  const input=(name,title,value='',type='text',attr='required maxlength="400"')=>label(title,'<input name="'+name+'" type="'+type+'" value="'+esc(value)+'" '+attr+'>');
  const area=(name,title,value='',attr='required maxlength="30000"')=>label(title,'<textarea name="'+name+'" '+attr+'>'+esc(value)+'</textarea>');
  const select=(name,title,options,attr='required')=>label(title,'<select name="'+name+'" '+attr+'>'+options+'</select>');
  const topicOptions=(s,selected)=>s.topics.map(t=>option(t.id,(s.courses.find(c=>c.id===Study.courseOf(s,t.id))?.name||'')+' / '+t.name,selected)).join('');
  const heading=(k,title,desc='',action='')=>'<div class="section-head"><div><p class="eyebrow">'+esc(k)+'</p><h1>'+esc(title)+'</h1>'+(desc?'<p class="lead">'+esc(desc)+'</p>':'')+'</div>'+action+'</div>';
  const empty=(h,p,action='')=>'<div class="empty"><h3>'+esc(h)+'</h3><p>'+esc(p)+'</p>'+action+'</div>';
  const time=v=>new Date(v).toLocaleTimeString([],{hour:'numeric',minute:'2-digit'}),date=v=>new Date(v).toLocaleDateString([],{month:'short',day:'numeric'}),stamp=v=>date(v)+' · '+time(v);
  function comparison(result){
    if(!result?.comparison)return '';
    const amounts=row=>['debit','credit'].filter(side=>row[side]).map(side=>side+' '+Study.dollars(row[side])).join(' / ')||'—';
    return '<div class="table-wrap"><table class="answer-comparison"><thead><tr><th scope="col">Account</th><th scope="col">Your entry</th><th scope="col">Expected</th><th scope="col">Check</th></tr></thead><tbody>'+
      result.comparison.map(r=>'<tr><th scope="row">'+esc(r.account)+'</th><td>'+esc(amounts(r.entered))+'</td><td>'+esc(amounts(r.wanted))+'</td><td>'+esc(r.errors.join(', ')||'Correct')+'</td></tr>').join('')+
      '</tbody></table></div>';
  }
  let appState=null,busy=false,formCallback=null,toastTimer,activeRoute='',changeHandler=null;
  const actions={},views={},changes={};
  function toast(msg){const el=document.querySelector('#toast');el.textContent=msg;el.hidden=false;clearTimeout(toastTimer);toastTimer=setTimeout(()=>el.hidden=true,4600);}
  function modal(title,body,callback,submit='Save',cls='primary'){
    const d=document.querySelector('#modal');if(d.open)d.close();
    d.innerHTML='<form id="dialog-form"><div class="section-head"><h2 id="dialog-title">'+esc(title)+'</h2><button type="button" class="ghost" data-act="close" aria-label="Close dialog">✕</button></div><div class="stack">'+body+'</div><p class="error" id="form-error" role="alert"></p><div class="actions">'+(callback?btn('Cancel','close')+'<button class="button '+cls+'" type="submit">'+esc(submit)+'</button>':btn('Close','close'))+'</div></form>';formCallback=callback;d.showModal();
  }
  function close(){const d=document.querySelector('#modal');if(d.open)d.close();formCallback=null;}
  function confirmAction(title,body,callback){modal(title,'<p>'+esc(body)+'</p>',callback,'Confirm','danger');}
  async function save(edit){const next=structuredClone(appState);await edit(next);await Store.write(next);appState=next;return next;}
  function render(){
    if(!appState)return;
    const hash=location.hash.slice(1),page=views[hash]?hash:'dashboard';
    if(activeRoute!==page)changeHandler?.(activeRoute,page);
    activeRoute=page;const el=document.querySelector('#content');el.innerHTML=views[page](appState);
    document.querySelectorAll('#nav a').forEach(a=>{const on=a.hash==='#'+page;a.classList.toggle('active',on);if(on)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current');});
    const name=document.querySelector('#nav a.active')?.innerText||'Dashboard';document.title=name+' · StudyFlow';document.querySelector('#crumb').textContent=name;
    const guest=appState.kind==='guest';document.querySelector('#access').textContent=guest?'Guest workspace':'Lock personal workspace';document.querySelector('#profile').textContent=guest?'Guest demo':'Personal';
  }
  async function guard(fn){if(busy)return;busy=true;try{await fn();}catch(e){const el=document.querySelector('#modal[open] #form-error');if(el)el.textContent=e.message;else toast(e.message||'Unable to save. Try again.');}finally{busy=false;}}
  document.addEventListener('click',ev=>{const b=ev.target.closest('[data-act]');if(!b)return;ev.preventDefault();guard(async()=>{if(b.dataset.act==='close'){close();return;}await actions[b.dataset.act]?.(b.dataset.id,b);});});
  document.addEventListener('submit',ev=>{if(ev.target.id!=='dialog-form')return;ev.preventDefault();guard(async()=>{const cb=formCallback;if(!cb)return;const form=ev.target;const f=Object.fromEntries(new FormData(form));const result=await cb(f,form);if(result!==false){close();render();}});});
  document.addEventListener('change',ev=>{const action=ev.target.dataset.change;if(action&&changes[action])guard(()=>changes[action](ev.target));});
  return {esc,icon,comparison,btn,link,option,label,input,area,select,topicOptions,heading,empty,time,date,stamp,actions,views,changes,toast,modal,close,confirm:confirmAction,save,render,guard,get s(){return appState;},setState:s=>appState=s,onRouteChange:fn=>changeHandler=fn};
})();
