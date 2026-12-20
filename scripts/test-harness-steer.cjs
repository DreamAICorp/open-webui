const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const source=fs.readFileSync(path.join(__dirname,'../static/harness/harness-ui.js'),'utf8');

function makeStream(){
 let closed=false; const queue=[],waiters=[];
 return {
  push(value){ if(closed)return; const done=waiters.shift(); if(done)done({value:new TextEncoder().encode(value),done:false}); else queue.push(value); },
  end(){ closed=true; while(waiters.length)waiters.shift()({done:true}); },
  getReader(){ return { read(){ if(queue.length)return Promise.resolve({value:new TextEncoder().encode(queue.shift()),done:false}); if(closed)return Promise.resolve({done:true}); return new Promise(resolve=>waiters.push(resolve)); }, cancel(){ closed=true; while(waiters.length)waiters.shift()({done:true}); return Promise.resolve(); } }; }
 };
}
function storage(initial={}){
 const map=new Map(Object.entries(initial));
 return {getItem:k=>map.has(k)?map.get(k):null,setItem:(k,v)=>map.set(k,String(v)),removeItem:k=>map.delete(k),get length(){return map.size},key:i=>Array.from(map.keys())[i]??null};
}
const flush=()=>new Promise(r=>setImmediate(r));
async function waitFor(fn,label='condition',tries=200){ for(let i=0;i<tries;i++){ if(fn())return; await new Promise(r=>setTimeout(r,2)); } throw Error('timeout waiting for '+label); }
function harness(){
 const toasts=[],turns=[],eventFetches=[],eventStreams=[],bridgeCalls={begin:[],followUp:[],remove:[]};const state={turnHandler:null};
 const store=storage({
  token:'test-token',
  'owv:harness:dev:chat-1':'codex',
  'owv:harness:dev:last':'codex',
  'owv:connection:dev:chat-1:codex':'conn',
  'owv:connection:dev:last:codex':'conn',
  'owv:model:dev:chat-1:codex':'gpt-test',
  'owv:model:dev:last:codex':'gpt-test',
  'owv:model-source:dev:chat-1:codex':'free',
  'owv:model-source:dev:last:codex':'free',
  'owv:session:routing-v4:dev:chat-1:codex:conn':'sid-1',
 });
 const sessionStorage=storage();
 let finishCount=0;
 const bridge={
  version:1,
  async begin(request){
   bridgeCalls.begin.push(request);
   return {messageId:'assistant-'+bridgeCalls.begin.length,update(){},status(){},activity(){},async finish(){finishCount++;}};
  },
  async followUp(request){ bridgeCalls.followUp.push(request); return {userMessageId:'user-2',assistantMessageId:'assistant-1'}; },
  async removeFollowUp(request){ bridgeCalls.remove.push(request); },
  async resume(){}, async resumeLatest(){}
 };
 const frame={src:'https://open-webui-dev.dev.4u-corp.com/c/chat-1',contentDocument:null,contentWindow:{owvHarnessChat:bridge}};
 const runtime={frame,controls:null,disposed:false,notify:message=>toasts.push(message)};
 const document={currentScript:{__owvNativeRuntime:runtime},head:{append(){}},body:{append(){},addEventListener(){}},createElement(){return {style:{},dataset:{},classList:{add(){},remove(){}},addEventListener(){},removeAttribute(){},setAttribute(){},querySelector(){return null},querySelectorAll(){return []},remove(){}};},querySelector(){return null},querySelectorAll(){return []},getElementById(){return null},addEventListener(){}};
 async function fetch(url,options={}){
  const u=String(url);
  if(u.includes('/events')){ eventFetches.push({url:u,options}); const stream=makeStream(); eventStreams.push(stream); return {ok:true,body:{getReader:()=>stream.getReader()}}; }
  if(u.includes('/turn')){ const body=JSON.parse(options.body); if(state.turnHandler){const r=await state.turnHandler({url:u,options,body});if(r)return r;} turns.push({url:u,options,body}); return {ok:true,json:async()=>({turnId:'turn-'+turns.length})}; }
  if(u.includes('/attachments')){ return {ok:true,json:async()=>({items:[]})}; }
  if(u.startsWith('/api/v1/files/')){ return {ok:true,json:async()=>({id:'file-1',path:'/data/uploads/file-1_doc.html'}),text:async()=>'<html>doc</html>'}; }
  if(u.includes('/sessions/sid-1')){ return {ok:true,json:async()=>({id:'sid-1'})}; }
  if(u.includes('/sessions')){ return {ok:true,json:async()=>({id:'sid-1'})}; }
  throw Error('unexpected fetch '+u);
 }
 class InputEvent{constructor(type,init){this.type=type;this.init=init;}}
 class MutationObserver{observe(){}disconnect(){}}
 const sandbox={window:null,document,location:{href:'https://open-webui-dev.dev.4u-corp.com/?cockpitHost=dev',origin:'https://open-webui-dev.dev.4u-corp.com',hostname:'open-webui-dev.dev.4u-corp.com',search:'?cockpitHost=dev',port:''},localStorage:store,sessionStorage,fetch,InputEvent,MutationObserver,TextEncoder,TextDecoder,URL,URLSearchParams,console,setTimeout,clearTimeout,setInterval:()=>0,clearInterval(){},CustomEvent:class{constructor(type,detail){this.type=type;this.detail=detail;}}};
 sandbox.window=sandbox; sandbox.globalThis=sandbox; sandbox.self=sandbox; sandbox.owvNativeHarness=runtime;
 sandbox.addEventListener=()=>{};
 vm.createContext(sandbox); vm.runInContext(source,sandbox);
 return {sandbox,runtime,bridge,state,bridgeCalls,turns,eventFetches,eventStreams,toasts,store,getFinishCount:()=>finishCount};
}
function submit(h,prompt,files=[]){ let accepted=0; const input={innerText:prompt,files,dispatchEvent(){accepted++;}}; return {accepted:()=>accepted,input,promise:h.runtime.controls.submit('chat-1',prompt,()=>{},files)}; }

test('a message sent while a CLI turn is active steers the same session immediately',async()=>{
 const h=harness();
 const first=h.runtime.controls.submit('chat-1','first prompt',()=>{},[]);
 await waitFor(()=>h.turns.length===1,'first turn');
 assert.equal(h.bridgeCalls.begin.length,1);
 assert.equal(h.eventFetches.length,1);
 let accepted2=0;
 await h.runtime.controls.submit('chat-1','second prompt',()=>{accepted2++;},[{id:'file-1',name:'doc.html',content_type:'text/html'}]);
 await waitFor(()=>h.bridgeCalls.followUp.length===1,'followUp');
 assert.equal(h.bridgeCalls.begin.length,1,'must not create a second assistant turn');
 assert.equal(h.eventFetches.length,1,'must not open a second event stream');
 assert.equal(h.bridgeCalls.followUp[0].chatId,'chat-1');
 assert.equal(h.bridgeCalls.followUp[0].prompt,'second prompt');
 assert.equal(h.bridgeCalls.followUp[0].files.length,1);
 assert.equal(h.turns.length,2,'must post the steer to /turn');
 const body=h.turns[1].body;
 assert.match(body.text,/second prompt/);
 assert.match(body.text,/\/data\/uploads\/file-1_doc\.html/);
 assert.equal(body.model,'gpt-test');
 assert.deepEqual(Array.from(body.attachments),[]);
 assert.equal(accepted2,1,'composer cleared after injection');
 first.catch(()=>{}); if(typeof second!=='undefined') second.catch(()=>{});
});

test('a refused steer reports the error and keeps the composer for retry',async()=>{
 const h=harness();
 h.bridge.followUp=async()=>{throw Error('tour non pilotable');};
 const first=h.runtime.controls.submit('chat-1','first prompt',()=>{},[]);
 await waitFor(()=>h.turns.length===1,'first turn');
 let accepted2=0;
 const second=h.runtime.controls.submit('chat-1','retry me',()=>{accepted2++;},[]);
 await second;
 assert.equal(h.turns.length,1,'no extra /turn when followUp refuses');
 assert.equal(accepted2,0,'composer must stay populated');
 assert.ok(h.toasts.includes('tour non pilotable'));
 first.catch(()=>{}); if(typeof second!=='undefined') second.catch(()=>{});
});

test('a message whose CLI turn finished first starts a fresh turn and stream',async()=>{
 const h=harness();
 const first=h.runtime.controls.submit('chat-1','first prompt',()=>{},[]);
 await waitFor(()=>h.turns.length===1,'first turn');
 h.eventStreams[0].push('data: {"method":"turn/completed","params":{"turnId":"turn-1","turn":{"status":"completed"}}}\n\n');
 await waitFor(()=>h.getFinishCount()===1,'first finish');
 await flush();
 const second=h.runtime.controls.submit('chat-1','next turn',()=>{},[]);
 await waitFor(()=>h.turns.length===2,'second turn');
 assert.equal(h.bridgeCalls.begin.length,2,'fresh assistant placeholder');
 assert.equal(h.bridgeCalls.followUp.length,0,'not a steer after completion');
 assert.equal(h.eventFetches.length,2,'fresh event stream');
 assert.equal(h.turns[1].body.text,'next turn');
 first.catch(()=>{}); if(typeof second!=='undefined') second.catch(()=>{});
});

test('a refused /turn rolls the inserted follow-up back and keeps the composer',async()=>{
 const h=harness();
 const first=h.runtime.controls.submit('chat-1','first prompt',()=>{},[]);
 await waitFor(()=>h.turns.length===1,'first turn');
 h.state.turnHandler=async()=>({ok:false,json:async()=>({detail:'tour non pilotable'})});
 let accepted2=0;
 await h.runtime.controls.submit('chat-1','retry me',()=>{accepted2++;},[]);
 assert.equal(h.bridgeCalls.followUp.length,1);
 assert.equal(h.bridgeCalls.remove.length,1);
 assert.equal(h.bridgeCalls.remove[0].userMessageId,'user-2');
 assert.equal(accepted2,0,'composer must stay populated');
 assert.ok(h.toasts.includes('tour non pilotable'));
 first.catch(()=>{});
});
