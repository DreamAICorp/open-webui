// A chat keeps its CLI session unless the server says it no longer exists: a network error or a failed restore used to open a blank
// session, so the agent lost the whole context without a word.
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const source=fs.readFileSync(path.join(__dirname,'../static/harness/harness-ui.js'),'utf8');
const pick=name=>{const start=source.indexOf('  async function '+name+'(');assert.ok(start>0,name);return source.slice(start,source.indexOf('\n  }\n',start)+5);};
function setup(status){
  const store={k:'old'},toasts=[];
  const reply=(code,body)=>({ok:code<400,status:code,json:async()=>body});
  const context={AUTH:()=>({}),key:()=>'k',toast:m=>toasts.push(m),selectedAgent:()=>'',selectedEffort:()=>'',selectedExecution:()=>'host',PROFILE:'',projectWorkdir:()=>undefined,
    localStorage:{getItem:k=>store[k]??null,setItem:(k,v)=>{store[k]=v;},removeItem:k=>{delete store[k];}},
    fetch:async(url,o={})=>o.method==='POST'?reply(201,{id:'new'}):status===0?Promise.reject(Error('network')):reply(status,status<400?{id:'old'}:{detail:'d'})};
  vm.createContext(context);vm.runInContext(pick('json')+pick('createOrGetSession')+';globalThis.go=()=>createOrGetSession("c","opencode",{});',context);
  return {go:context.go,store,toasts};
}
test('an existing session is reused',async()=>{assert.equal(await setup(200).go(),'old');});
for(const status of [0,401,502])test('error '+(status||'network')+' keeps the session and is shown',async()=>{const s=setup(status);await assert.rejects(s.go());assert.equal(s.store.k,'old');});
test('a session that no longer exists is replaced, with a notice',async()=>{const s=setup(404);assert.equal(await s.go(),'new');assert.equal(s.toasts.length,1);});
