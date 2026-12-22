// 2026-12-22: "Regenerate" on an OpenCode / DeepSeek chat was sent to the native model behind the composer (a free text model), which
// refused the image of the chat ("unsupported free-only request"). Every way to ask for an answer must use the CLI chosen in the composer.
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=process.env.OWUI_ROOT||path.join(__dirname,'..');
const ts=require(process.env.TYPESCRIPT_PATH||'typescript');
const src=fs.readFileSync(path.join(root,'src/lib/components/chat/Chat.svelte'),'utf8');
const ui=fs.readFileSync(path.join(root,'static/harness/harness-ui.js'),'utf8');
const fn=name=>{const a=src.indexOf(`\tconst ${name} = async (`);return a<0?'':src.slice(a,src.indexOf('\n\t};',a)+4);};
const plain=v=>JSON.parse(JSON.stringify(v));
const image={id:'f1',type:'image',name:'a.png',content_type:'image/png'};

function page({selected='opencode',running=false,temporary=false}={}){
 const cli=[],native=[],toasts=[];
 const controls={selected:()=>selected,isRunning:()=>running,promoteDraft(){},submit:async(chat,prompt,accepted,files,reply)=>{cli.push({chat,prompt,files,...(reply?{reply}:{})});}};
 const c={nativeHarness:{ready:Promise.resolve(),controls},$chatId:'A',$temporaryChatEnabled:temporary,draftChatId:()=>'new-1',harnessTurnActive:false,harnessTurnChatId:null,
  autoScroll:false,scrollToBottom(){},tick:async()=>{},toast:{error:m=>toasts.push(m)},$i18n:{t:k=>k},$models:[{id:'free-text',name:'Free'}],selectedModels:['free-text'],atSelectedModel:undefined,
  history:{currentId:'a1',messages:{u1:{id:'u1',role:'user',content:'look',files:[image],childrenIds:['a1'],models:['free-text']},a1:{id:'a1',parentId:'u1',role:'assistant',content:'x',done:true,model:'opencode-go/deepseek-v4.1-flash',childrenIds:[]}}},
  uuidv4:()=>'new-user',createMessagesList:()=>[],initChatHandler:async()=>{},sendMessageSocket:async()=>native.push('socket'),structuredClone:()=>{native.push('native');throw Error('native model called');},console:{log(){}}};
 vm.createContext(c);
 const code=['selectedCli','answerWithCli','sendMessage','submitMessage','regenerateResponse','continueResponse'].map(fn).join('\n');
 vm.runInContext(ts.transpileModule(code+';this.api={sendMessage,submitMessage,regenerateResponse,continueResponse};',{compilerOptions:{target:'ES2022'}}).outputText,c);
 return {c,cli,native,toasts};
}

test('regenerate asks the selected CLI again, with the images of the message',async()=>{
 const p=page();await p.c.api.regenerateResponse(p.c.history.messages.a1);
 assert.deepEqual(plain(p.cli),[{chat:'A',prompt:'look',files:[image],reply:{userMessageId:'u1'}}]);assert.deepEqual(p.native,[]);
});
test('regenerate with an instruction sends that instruction to the CLI, which already has the conversation',async()=>{
 const p=page();await p.c.api.regenerateResponse(p.c.history.messages.a1,'Plus court');
 assert.deepEqual(plain(p.cli[0].reply),{userMessageId:'u1',instruction:'Plus court'});
});
test('an edited message and a suggested follow-up go to the selected CLI',async()=>{
 const p=page();await p.c.api.sendMessage(p.c.history,'u1');assert.equal(p.cli[0].reply.userMessageId,'u1');
 await p.c.api.submitMessage('a1','next');assert.deepEqual([p.cli[1].prompt,p.cli[1].reply.userMessageId],['next','new-user']);assert.deepEqual(p.native,[]);
});
test('continue goes to the CLI instead of leaving the reply open without an engine',async()=>{
 const p=page();await p.c.api.continueResponse();
 assert.equal(p.cli.length,1);assert.equal(p.c.history.messages.a1.done,true);assert.deepEqual(p.native,[]);
});
test('without a CLI the native model still answers',async()=>{
 const p=page({selected:'owv'});await assert.rejects(p.c.api.regenerateResponse(p.c.history.messages.a1),/native model called/);assert.deepEqual(p.cli,[]);
});
test('a running CLI reply or a temporary chat is an error on screen, never a call to another model',async()=>{
 for(const o of [{running:true},{temporary:true}]){const p=page(o);await p.c.api.regenerateResponse(p.c.history.messages.a1);assert.equal(p.toasts.length,1);assert.deepEqual([p.cli,p.native],[[],[]]);}
});
test('the CLI reply is added under the existing user message, not under a copy of it',async()=>{
 const a=src.indexOf('\tlet harnessTurnActive =');const part=src.slice(a,src.indexOf('\tonMount(() => {',a));
 let n=0;const p=page();const c={...p.c,window:{},eventTarget:{dispatchEvent(){}},CustomEvent:class{},uuidv4:()=>'id'+(++n),hasPendingAssistantLeaf:()=>false,autoScrollToBottom(){},localStorage:{token:'t'},chat:{},updateChatById:async(t,id,b)=>({id,...b})};
 delete c.harnessTurnActive;delete c.harnessTurnChatId;delete c.api;vm.createContext(c);
 vm.runInContext(ts.transpileModule(part+';this.bridge=harnessChatBridge;',{compilerOptions:{target:'ES2022'}}).outputText,c);
 const turn=await c.bridge.begin({chatId:'A',prompt:'look',files:[image],model:'m',name:'OpenCode',userMessageId:'u1'});
 const m=c.history.messages;assert.equal(Object.keys(m).length,3);
 assert.deepEqual(plain(m.u1.childrenIds),['a1',turn.messageId]);assert.deepEqual(plain(m.u1.models),['m']);assert.equal(m[turn.messageId].parentId,'u1');assert.equal(c.history.currentId,turn.messageId);
});
test('the CLI client passes the target message and the instruction on',()=>{
 assert.match(ui,/submit: \(chat,prompt,accepted,files=\[\],reply=\{\}\)/);assert.match(ui,/bridge\.begin\(\{[^}]*userMessageId:input\.userMessageId/);assert.match(ui,/text: \(input\.instruction \|\| prompt/);
});
