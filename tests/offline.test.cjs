const {test}=require('node:test');
const assert=require('node:assert/strict');
const vm=require('node:vm');
const fs=require('node:fs');
const source=fs.readFileSync('public/sw.js','utf8');
function worker({missing}={}){
  const handlers={},db=new Map(),calls=[];
  const scope='https://example.test/';
  let offline=false;
  const self={registration:{scope},location:{origin:'https://example.test'},clients:{claim:async()=>calls.push('claim')},
    addEventListener:(name,fn)=>handlers[name]=fn};
  const caches={
    async open(key){
      if(!db.has(key))db.set(key,new Map());
      const m=db.get(key);
      return {put:async(url,response)=>m.set(String(url),response),match:async url=>m.get(String(url))?.clone()};
    },
    keys:async()=>[...db.keys()],
    delete:async key=>db.delete(key)
  };
  vm.runInNewContext(source,{self,caches,URL,Response,fetch:async(url)=>{
    if(offline)throw Error('offline');
    const path=new URL(url).pathname;
    if(path===missing)return new Response('missing',{status:404});
    const response=new Response(path);
    if(path.endsWith('.html'))Object.defineProperty(response,'redirected',{value:true});
    return response;
  }});
  const event=(name,request)=>{let promise;handlers[name]({request,data:request,waitUntil:p=>promise=p,respondWith:p=>promise=p});return promise;};
  const navigate=path=>event('fetch',{method:'GET',mode:'navigate',url:scope+path});
  return {event,navigate,db,calls,goOffline:()=>offline=true};
}
test('offline navigation serves the home, clean routes and a deep link',async()=>{
  const w=worker();
  w.db.set('studyflow-shell-older',new Map());
  w.db.set('other-project',new Map());
  await w.event('install');
  await w.event('activate');
  assert.equal(w.db.has('studyflow-shell-older'),false);
  assert.equal(w.db.has('other-project'),true);
  assert.deepEqual(w.calls,[]);
  await w.event('message','studyflow-claim');
  assert.deepEqual(w.calls,['claim']);
  w.goOffline();
  assert.equal(await (await w.navigate('')).text(),'/index.html');
  assert.equal(await (await w.navigate('app#review')).text(),'/app.html');
  const html=await w.navigate('app.html#planner');
  assert.equal(html.redirected,false);
  assert.equal(await html.text(),'/app.html');
  const css=await w.event('fetch',{method:'GET',mode:'cors',url:'https://example.test/style.css'});
  assert.equal(await css.text(),'/style.css');
});
test('an incomplete install keeps the prior shell',async()=>{
  const w=worker({missing:'/style.css'});
  w.db.set('studyflow-shell-older',new Map());
  await assert.rejects(w.event('install'));
  assert.deepEqual([...w.db.keys()],['studyflow-shell-older']);
});
test('private or third-party requests bypass the shell cache',()=>{
  const w=worker();
  assert.equal(w.navigate('private/notes'),undefined);
  assert.equal(w.event('fetch',{method:'POST',mode:'cors',url:'https://example.test/app.html'}),undefined);
  assert.equal(w.event('fetch',{method:'GET',mode:'cors',url:'https://other.test/app.html'}),undefined);
});
