// 2026-12-22, seen in a browser: the session service restarted during a reply, the restored engine sent its command list, and the page
// showed "En attente du moteur…" for good. After a reconnect the page must ask the server whether its turn is still running.
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const source=fs.readFileSync(path.join(process.env.OWUI_ROOT||path.join(__dirname,'..'),'static/harness/harness-ui.js'),'utf8');
const start=source.indexOf('  async function events(');const code=source.slice(start,source.indexOf('\n  }\n',start)+5);
const enc=new TextEncoder(),sse=(id,e)=>enc.encode(`id: ${id}\ndata: ${JSON.stringify(e)}\n\n`);
const chunk=t=>({method:'session/update',params:{update:{sessionUpdate:'agent_message_chunk',content:{text:t}}}}),noise={method:'session/update',params:{update:{sessionUpdate:'available_commands_update'}}};
// streams: one list of events per connection; the last connection stays open. state: what the server answers about the session.
async function play({streams,state,turn={id:'t1'},replay=false,initial=''}){
 const shown=[];let n=0,asked=0;
 const c={TextDecoder,AbortController,console,idOf:()=>'A',AUTH:()=>({}),toast(){},activityLabel:()=>'',clearInterval,clearTimeout,setInterval:()=>0,setTimeout:(f,ms)=>setTimeout(f,Math.min(ms/50,60)),
  json:async()=>{asked++;const s=Array.isArray(state)?state[Math.min(asked,state.length)-1]:state;if(s instanceof Error)throw s;return s;},
  fetch:async()=>{const list=streams[Math.min(n,streams.length-1)],last=n>=streams.length-1;n++;let ctl;const body=new ReadableStream({start(x){ctl=x;list.forEach((e,i)=>x.enqueue(sse(i+1,e)));if(!last)setTimeout(()=>{try{x.close();}catch{}},5);}});return {ok:true,body};}};
 vm.createContext(c);vm.runInContext(code+';this.events=events;',c);
 const pending={get textContent(){return shown.at(-1)||'';},set textContent(v){shown.push(v);},setStatus(){},scrollIntoView(){}};
 const ended=await Promise.race([c.events(null,'sid',pending,turn,()=>{},replay,initial).then(()=>true),new Promise(r=>setTimeout(()=>r(false),900))]);
 return {ended,text:pending.textContent,asked};
}
const idle=(status,text)=>({busy:false,activeTurnId:null,lastTurn:{turnId:'t1',status,text}});
test('a turn cut by a service restart ends on screen although the restored engine sends other events',async()=>{
 const r=await play({streams:[[noise],[noise]],state:idle('interrupted','Réponse interrompue avant la fin.')});
 assert.deepEqual([r.ended,r.text],[true,'Réponse interrompue avant la fin.']);
});
test('a turn that finished while the page was disconnected shows its full reply',async()=>{
 const r=await play({streams:[[chunk('Hel')],[noise]],state:idle('completed','Hello world')});
 assert.deepEqual([r.ended,r.text],[true,'Hello world']);
});
test('text already on screen is kept when the server saved less, and is marked as cut',async()=>{
 const r=await play({streams:[[chunk('a long partial reply')],[noise]],state:idle('interrupted','a')});
 assert.equal(r.ended,true);assert.match(r.text,/^a long partial reply\n\n.*interrompue/s);
});
test('the server is asked again when it cannot answer yet (the engine takes seconds to restart)',async()=>{
 const r=await play({streams:[[noise],[noise]],state:[Error('502'),Error('502'),idle('interrupted','cut')]});
 assert.deepEqual([r.ended,r.text,r.asked],[true,'cut',3]);
});
test('a turn that still runs after a network cut is followed, not ended',async()=>{
 const r=await play({streams:[[chunk('Hel')],[chunk('lo')]],state:{busy:true,activeTurnId:'t1',lastTurn:{turnId:'t1',status:'running',text:'Hel'}}});
 assert.deepEqual([r.ended,r.text],[false,'Hello']);
});
test('a page opened after the turn was cut ends the reply too, and keeps the text it had',async()=>{
 const r=await play({replay:true,initial:'saved start',streams:[[noise]],state:idle('interrupted','')});
 assert.equal(r.ended,true);assert.match(r.text,/^saved start\n\n.*interrompue/s);
});
test('a page opened while the turn runs keeps following it',async()=>{
 const r=await play({replay:true,streams:[[noise]],state:{busy:true,activeTurnId:'t1',lastTurn:null}});
 assert.equal(r.ended,false);
});
