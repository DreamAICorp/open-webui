(() => {

// Agency OS opens Open WebUI with ?workdir=<project directory>. The query is lost when the SPA changes route,
// so the first value seen is kept for this tab; the adapter validates it against its allowed roots.
function projectWorkdir() {
  try {
    const fromUrl = new URL(location.href).searchParams.get("workdir");
    if (fromUrl) sessionStorage.setItem("owv:workdir", fromUrl);
    return sessionStorage.getItem("owv:workdir") || undefined;
  } catch { return undefined; }
}
  const NATIVE_RUNTIME = document.currentScript?.__owvNativeRuntime || window.owvNativeHarness;
  if (NATIVE_RUNTIME?.disposed) return;
  const STANDALONE = !!NATIVE_RUNTIME;
  const REQUESTED_PROFILE = new URLSearchParams(location.search).get("cockpitHost") || (STANDALONE ? (["owv-next.dev.4u-corp.com", "hermes.dev.4u-corp.com", "agency.dev.4u-corp.com"].includes(location.hostname) ? "dev" : {"3002":"will-vps","3003":"prod","3004":"dev"}[location.port] || "legacy") : "will-vps");
  const PROFILE = ["will-vps","prod","dev","legacy"].includes(REQUESTED_PROFILE) ? REQUESTED_PROFILE : "will-vps";
  if (PROFILE === "will-vps") {
    const legacyKeys=Array.from({length:localStorage.length},(_,i)=>localStorage.key(i)).filter(key=>["owv:harness:dev:","owv:connection:dev:","owv:session:routing-v4:dev:","owv:model:dev:","owv:model-source:dev:"].some(prefix=>key?.startsWith(prefix)));
    for (const oldKey of legacyKeys) {
      const nextKey=oldKey.replace(":dev:",":will-vps:");
      if (localStorage.getItem(nextKey)===null) localStorage.setItem(nextKey,localStorage.getItem(oldKey));
      localStorage.removeItem(oldKey);
    }
  }
  const selectedExecution = chat => localStorage.getItem("owv:execution:"+PROFILE+":"+chat) || localStorage.getItem("owv:execution:"+PROFILE+":last") || "host";
  const selectedAgent = () => {
    const doc = NATIVE_RUNTIME?.frame?.contentDocument || document;
    const value = doc.querySelector('select[aria-label="Agent / sous-agent"]')?.value || "";
    return /^[a-z][a-z0-9-]{0,60}$/.test(value) ? value : "";
  };
  const AUTH = () =>
    localStorage.token ? { authorization: "Bearer " + localStorage.token } : {};
  const H = [["owv", "Open WebUI"], ["codex", "Codex"], ["claude", "Claude"], [
    "opencode",
    "OpenCode",
  ]];
  const idOf = (f) => {
    try {
      return new URL(f.src, location.origin).pathname.match(/^\/c\/([^/?#]+)/)
        ?.[1] || "";
    } catch {
      return "";
    }
  };
  let serverDefaults = { harness: null, models: {} };
  const defaultListeners = new Set();
  const defaultHarness = () => (serverDefaults.harness && H.some((x) => x[0] === serverDefaults.harness) ? serverDefaults.harness : null);
  const defaultModelInfo = (h) => serverDefaults.models?.[h] || null;
  const harness = (id) => localStorage.getItem("owv:harness:" + PROFILE + ":" + id) || defaultHarness() || localStorage.getItem("owv:harness:" + PROFILE + ":last") || "owv",
    setHarness = (id, h) => { localStorage.setItem("owv:harness:" + PROFILE + ":" + id, h); localStorage.setItem("owv:harness:" + PROFILE + ":last", h); if(STANDALONE)window.dispatchEvent(new CustomEvent("owv:cli-selection")); },
    connectionKey = (id, h) => "owv:connection:" + PROFILE + ":" + id + ":" + h,
    selectedConnection = (id, h) => localStorage.getItem(connectionKey(id, h)) || localStorage.getItem("owv:connection:" + PROFILE + ":last:" + h) || "",
    setConnection = (id, h, value) => { localStorage.setItem(connectionKey(id, h), value); localStorage.setItem("owv:connection:" + PROFILE + ":last:" + h, value); },
    key = (id, h) => "owv:session:routing-v4:" + PROFILE + ":" + id + ":" + h + ":" + selectedConnection(id, h) + (["codex","claude","opencode"].includes(h)&&selectedExecution(id)==="computer"?":computer":"") + (selectedAgent()?":agent:"+selectedAgent():""),
    modelKey = (id, h) => "owv:model:" + PROFILE + ":" + id + ":" + h,
    sourceKey = (id, h) => "owv:model-source:" + PROFILE + ":" + id + ":" + h,
    selectedSource = (id, h) => localStorage.getItem(sourceKey(id, h)) || defaultModelInfo(h)?.source || localStorage.getItem("owv:model-source:" + PROFILE + ":last:" + h) || undefined,
    setSource = (id, h, source) => { localStorage.setItem(sourceKey(id, h), source); localStorage.setItem("owv:model-source:" + PROFILE + ":last:" + h, source); },
    selectedModel = (id, h) => localStorage.getItem(modelKey(id, h)) || defaultModelInfo(h)?.id || localStorage.getItem("owv:model:" + PROFILE + ":last:" + h) || "",
    selectedModelLabel = (id, h) => { const explicit = localStorage.getItem(modelKey(id, h)); if (explicit) return explicit; const def = defaultModelInfo(h); return def ? (def.label || def.id) : (localStorage.getItem("owv:model:" + PROFILE + ":last:" + h) || ""); },
    effortKey = (id, h) => "owv:effort:" + PROFILE + ":" + id + ":" + h,
    selectedEffort = (id, h) => localStorage.getItem(effortKey(id, h)) || localStorage.getItem("owv:effort:" + PROFILE + ":last:" + h) || "",
    setEffort = (id, h, v) => { localStorage.setItem(effortKey(id, h), v || ""); localStorage.setItem("owv:effort:" + PROFILE + ":last:" + h, v || ""); },
    setModel = (id, h, model) => { localStorage.setItem(modelKey(id, h), model || ""); localStorage.setItem("owv:model:" + PROFILE + ":last:" + h, model || ""); };
  void fetch("/cockpit-sessions/v1/defaults", { credentials: "include", headers: AUTH() })
    .then(r => (r.ok ? r.json() : null))
    .then(data => {
      if (!data || typeof data !== "object") return;
      serverDefaults = { harness: data.harness || null, models: data.models && typeof data.models === "object" ? data.models : {} };
      for (const fn of defaultListeners) { try { fn(); } catch {} }
      if (STANDALONE) window.dispatchEvent(new CustomEvent("owv:cli-selection"));
    })
    .catch(() => {});
  const toast = (m) => {
    let x = document.querySelector("#toast");
    // Agency embeds WebUI from a different origin; parent DOM access is optional.
    if (!x) { try { x = parent.document.querySelector("#toast"); } catch {} }
    if (!x) { window.owvNativeHarness?.notify?.(m); return; }
    x.textContent = m;
    x.classList.add("show");
    clearTimeout(toast.t);
    toast.t = setTimeout(() => x.classList.remove("show"), 4000);
  };
  function message(f, role, name, text) {
    const d = f.contentDocument;
    let list = d?.getElementById("owv-session-messages") || d?.querySelector("#messages-container section");
    if (!list && d) {
      const form = d.getElementById("message-input-container")?.closest("form");
      if (form?.parentElement) {
        list = d.createElement("section");
        list.id = "owv-session-messages";
        list.setAttribute("aria-live", "polite");
        list.className = "w-full max-h-[55vh] overflow-y-auto px-2";
        form.parentElement.insertBefore(list, form);
      }
    }
    if (!list) return null;
    const row = d.createElement("div"), body = d.createElement("div");
    row.dataset.owvSession = "1";
    row.className = role === "user"
      ? "my-4 flex w-full justify-end"
      : "my-5 w-full";
    body.className = role === "user"
      ? "max-w-[80%] whitespace-pre-wrap rounded-2xl bg-gray-100 px-4 py-2 text-sm text-gray-800 dark:bg-gray-800 dark:text-gray-100"
      : "whitespace-pre-wrap pl-7 text-sm leading-6 text-gray-700 dark:text-gray-100";
    body.textContent = text;
    if (role === "assistant") {
      const head = d.createElement("div");
      head.className =
        "mb-2 flex items-center gap-2 pl-1 text-sm font-medium text-gray-700 dark:text-gray-200";
      head.textContent = name;
      row.append(head);
    }
    row.append(body);
    list.append(row);
    const sc = d.getElementById("messages-container");
    if (sc) sc.scrollTop = sc.scrollHeight;
    return body;
  }
  async function json(url, o = {}) {
    const r = await fetch(url, {
        credentials: "include",
        ...o,
        headers: { ...AUTH(), ...(o.headers || {}) },
      }),
      x = await r.json().catch(() => ({}));
    if (!r.ok) throw Object.assign(Error(x.detail || "Action refusée"), { status: r.status });
    return x;
  }
  const sessionRequests = new Map();
  async function ensure(chat, h, selection = {model:selectedModel(chat,h),source:selectedSource(chat,h),sessionId:selectedConnection(chat,h)}) {
    if(["codex","claude"].includes(h)&&selection.source!=="free"&&!selection.sessionId){
      const available=await json("/cockpit-sessions/v1/connections?harness="+encodeURIComponent(h)),first=available.items?.[0];
      if(!first)throw Error("Aucune session CLI disponible dans AI Connections.");
      setConnection(chat,h,first.id);selection={...selection,sessionId:first.id};
    }
    const k = key(chat, h);
    if (sessionRequests.has(k)) return sessionRequests.get(k);
    const request = createOrGetSession(chat, h, selection).finally(() => sessionRequests.delete(k));
    sessionRequests.set(k, request);
    return request;
  }
  async function createOrGetSession(chat, h, selection) {
    let sid = localStorage.getItem(key(chat, h));
    if (sid) {
      try {
        await json("/cockpit-sessions/v1/sessions/" + encodeURIComponent(sid));
        return sid;
      } catch (error) {
        // Only a missing session is replaced. Any other failure is shown: a blank session would lose the context silently.
        if (error.status !== 404) throw error;
        localStorage.removeItem(key(chat, h));
        toast("L’ancienne session du CLI n’existe plus. Une nouvelle session démarre sans son contexte.");
      }
    }
    const s = await json("/cockpit-sessions/v1/sessions", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ harness: h, agentId: selection.agentId || selectedAgent() || undefined, model: selection.model || undefined, effort: selectedEffort(chat,h) || undefined, source: selection.source, sessionId: selection.sessionId || undefined, cockpitHost: PROFILE, executionTarget: ["codex","claude","opencode"].includes(h)?selectedExecution(chat):"host", workdir: projectWorkdir() }),
    });
    localStorage.setItem(key(chat, h), s.id);
    return s.id;
  }
  function activityLabel(e) {
    const method = e?.method || "";
    if(method === 'adapter/provider-status') return e.params?.reason === 'rate_limit' ? 'Fournisseur saturé ou limité. Le CLI réessaie…' : e.params?.reason === 'authentication' ? 'Le fournisseur refuse la connexion. Le CLI réessaie…' : 'Erreur du fournisseur. Le CLI réessaie…';
    const item = e?.params?.item || e?.item || e?.params?.update || {};
    const type = item.type || item.sessionUpdate || e?.event?.content_block?.type || "";
    if (method === "adapter/ready") return "Connexion établie. Démarrage…";
    if (method === "turn/started") return "Analyse de la demande…";
    if (method.includes("reasoning") || type === "reasoning") return "Réflexion en cours…";
    if (type === "commandExecution" || method.includes("commandExecution")) {
      const command = item.command || item.commandLine || item.aggregatedOutput || "";
      return command ? "Commande en cours : " + String(command).replace(/\s+/g, " ").slice(0, 90) : "Commande en cours…";
    }
    if (type === "fileChange" || method.includes("fileChange")) {
      const path = item.path || item.filePath || item.changes?.[0]?.path || "";
      return path ? "Modification du fichier : " + path : "Modification de fichiers…";
    }
    if (type === "mcpToolCall" || method.includes("mcpToolCall") || type === "tool_use" || type === "tool_call" || type === "tool_call_update") {
      const tool = item.tool || item.name || item.server || "";
      return tool ? "Outil en cours : " + tool : "Utilisation d’un outil…";
    }
    if (type === "webSearch" || method.includes("webSearch")) return "Recherche en cours…";
    if (type === "plan" || type === "todo") return "Mise à jour du plan…";
    if (type === "agentMessage" || method.includes("agentMessage")) return "Rédaction de la réponse…";
    if (method === "item/started") return "Nouvelle action en cours…";
    if (method === "item/completed") return "Action terminée. Poursuite…";
    if (e?.type === "system") return "Initialisation de la session…";
    if (e?.type === "assistant") return "Rédaction de la réponse…";
    return "";
  }
  async function showRequest(f,sid,request,chat) {
    const d=f.contentDocument;
    if(!d||idOf(f)!==chat||d.getElementById("owv-request-"+request.requestId))return;
    const active=await json("/cockpit-sessions/v1/sessions/"+encodeURIComponent(sid)+"/requests");
    if(idOf(f)!==chat||!active.items?.some(item=>item.requestId===request.requestId))return;
    const panel=d.createElement("section");panel.id="owv-request-"+request.requestId;panel.dataset.owvRequestChat=chat;
    panel.className="my-3 rounded-xl border border-violet-300 bg-white p-3 text-sm dark:border-violet-700 dark:bg-gray-900 dark:text-white";
    panel.setAttribute("role","region");panel.setAttribute("aria-label","Demande du CLI");
    const title=d.createElement("div");title.className="mb-2 font-medium";
    const inputRequest=request.method==="item/tool/requestUserInput";
    title.textContent=inputRequest?"Le CLI attend ta réponse":"Autorisation demandée par le CLI";panel.append(title);
    const fields=[];
    if(inputRequest)for(const question of request.params.questions||[]) {
      const label=d.createElement("label");label.className="mb-2 block";label.textContent=question.question;
      const input=d.createElement("input");input.type=question.isSecret?"password":"text";input.className="mt-1 w-full rounded-lg border bg-transparent px-2 py-1";
      label.append(input);panel.append(label);const selected=new Set();fields.push([question.id,input,selected]);
      for(const option of question.options||[]){const choice=d.createElement("button");choice.type="button";choice.className="mb-2 mr-2 rounded-lg border px-2 py-1";choice.textContent=option.label;choice.title=option.description||"";choice.onclick=()=>{if(question.multiSelect){if(selected.has(option.label))selected.delete(option.label);else selected.add(option.label);choice.setAttribute("aria-pressed",String(selected.has(option.label)));}else input.value=option.label;};panel.append(choice);}
    }else{
      const detail=d.createElement("pre");detail.className="mb-2 max-h-48 overflow-auto whitespace-pre-wrap break-words text-xs";
      detail.textContent=[request.params.reason,request.params.command,request.params.cwd].filter(Boolean).map(value=>typeof value==="string"?value:JSON.stringify(value)).join("\n");panel.append(detail);
    }
    const error=d.createElement("p");error.setAttribute("role","alert");
    const submit=async body=>{const buttons=panel.querySelectorAll("button");buttons.forEach(b=>b.disabled=true);try{await json("/cockpit-sessions/v1/sessions/"+encodeURIComponent(sid)+"/requests/"+encodeURIComponent(request.requestId),{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify(body)});panel.remove();}catch(e){error.textContent=e.message;buttons.forEach(b=>b.disabled=false);}};
    const choices=inputRequest?[["Répondre",null]]:[["Autoriser","accept"],["Autoriser pour cette session","acceptForSession"],["Refuser","decline"],["Annuler le tour","cancel"]];
    for(const [label,decision] of choices.filter(([,value])=>inputRequest||!request.params.availableDecisions||request.params.availableDecisions.includes(value))){const button=d.createElement("button");button.type="button";button.className="mr-2 mt-2 rounded-lg border px-3 py-1.5";button.textContent=label;button.onclick=()=>submit(inputRequest?{answers:Object.fromEntries(fields.map(([id,field,selected])=>[id,{answers:[...selected,...(field.value.trim()?[field.value]:[])]}]))}:{decision});panel.append(button);}
    panel.append(error);
    const input=d.getElementById("message-input-container");
    if(input?.parentElement)input.parentElement.insertBefore(panel,input);else d.body.append(panel);
  }
  async function events(f, sid, pending, turn, onReady = () => {}, replay = false, initialText = "", signal = null) {
    const eventChat=f?idOf(f):null;
    const dec = new TextDecoder();
    let buf = "", text = "", draft = "", activeMessageId = null, lastActivity = Date.now(), done = false, providerStatus = "";
    const completedMessages = initialText ? [initialText] : [];
    const activityStates = new Map();
    const emitActivity = value => {
      if (!pending.activity || !value.id) return;
      if (value.status) activityStates.set(value.id, value.status);
      pending.activity(value);
    };
    const finishActivities = status => {
      for (const [id, state] of activityStates) {
        if (['running', 'in_progress', 'pending'].includes(state)) emitActivity({id, status});
      }
    };
    const renderTranscript = () => {
      const parts = [...completedMessages, draft].map(value => String(value || "").trim()).filter(Boolean);
      text = parts.join("\n\n");
      if (text) { pending.textContent = text; pending.scrollIntoView({ block: "end" }); }
    };
    const commitMessage = value => {
      const normalized = String(value || "").trim();
      if (normalized && completedMessages[completedMessages.length - 1] !== normalized) completedMessages.push(normalized);
      draft = "";
      activeMessageId = null;
      renderTranscript();
    };
    const startedAt = Date.now();
    const status = (label) => {
      lastActivity = Date.now();
      if (!text && pending && label) {
        if (pending.setStatus) pending.setStatus(label);
        else pending.textContent = label;
        pending.scrollIntoView({ block: "end" });
      }
    };
    status("Session prête. Envoi de la demande…");
    const heartbeat = setInterval(() => {
      if (done || text || !pending) return;
      const elapsed = Math.max(1, Math.floor((Date.now() - startedAt) / 1000));
      const idle = Math.floor((Date.now() - lastActivity) / 1000);
      const label = providerStatus || (idle >= 30
        ? "En attente du moteur… " + elapsed + " s"
        : "Travail en cours… " + elapsed + " s");
      if (pending.setStatus) pending.setStatus(label);
      else pending.textContent = label;
      pending.scrollIntoView({ block: "end" });
    }, 5000);
    let lastSeq = 0, connections = 0, reconnects = 0, emptyStreams = 0, fatal = false;
    try {
      for (;;) {
        if (signal?.aborted) {
          finishActivities("interrupted");
          if (draft) commitMessage(draft);
          commitMessage("Tour interrompu.");
          return;
        }
        let r;
        try {
          const after = lastSeq ? "&after=" + lastSeq : "";
          r = await fetch(
            "/cockpit-sessions/v1/sessions/" + encodeURIComponent(sid) + "/events?tail=" + (replay && !lastSeq ? "0" : "1") + after,
            { credentials: "include", headers: AUTH(), ...(signal ? { signal } : {}) },
          );
          if (!r.ok) throw Error("Flux de session indisponible");
        } catch (error) {
          if (signal?.aborted) {
            finishActivities("interrupted");
            if (draft) commitMessage(draft);
            commitMessage("Tour interrompu.");
            return;
          }
          if (++reconnects > 15) throw Error("Connexion au service des sessions perdue.");
          status("Reconnexion au flux…");
          await new Promise(resolve => setTimeout(resolve, Math.min(3000, 300 * reconnects)));
          continue;
        }
        onReady(); reconnects = 0;
        const reader = r.body.getReader();
        const onAbort = () => {
          fatal = true;
          finishActivities("interrupted");
          if (draft) commitMessage(draft);
          commitMessage("Tour interrompu.");
          void reader.cancel().catch(() => {});
        };
        if (signal) {
          if (signal.aborted) { onAbort(); return; }
          signal.addEventListener("abort", onAbort, { once: true });
        }
        let gotEvent = false;
        let lostTimer = null;
        // After a reconnect the turn may be over without any event for this page (service restarted, engine stopped). Events of the
        // restored engine do not prove that the turn still runs: ask the server, and again while it cannot answer.
        const checkTurn = async () => {
          if (done || fatal || (turn.autonomous && gotEvent)) return;
          let state;
          try { state = await json("/cockpit-sessions/v1/sessions/" + encodeURIComponent(sid)); }
          catch { if (!done && !fatal && lostTimer) lostTimer = setTimeout(checkTurn, 3000); return; }
          if (done || fatal || !lostTimer || state.busy !== false || state.activeTurnId) return;
          fatal = true;
          const seen = text || initialText, last = state.lastTurn;
          const saved = last && (!last.turnId || last.turnId === turn.id) ? last.text || "" : "";
          finishActivities(last?.status === "completed" ? "completed" : "interrupted");
          if (saved && saved.length >= seen.length) pending.textContent = saved;
          else if (seen) pending.textContent = seen + "\n\n_[Réponse interrompue avant la fin. Renvoie un message pour continuer.]_";
          else pending.textContent = "Erreur : le tour a été interrompu (session du moteur relancée). Renvoie ton message.";
          await reader.cancel().catch(() => {});
        };
        if ((connections++ > 0 || replay) && turn.id) lostTimer = setTimeout(checkTurn, 2500);
        try {
          for (;;) {
            const x = await reader.read();
            if (x.done) break;
            buf += dec.decode(x.value, { stream: true });
            let i;
            while ((i = buf.indexOf("\n\n")) >= 0) {
              const block = buf.slice(0, i);
              buf = buf.slice(i + 2);
              for (const line of block.split("\n")) {
                if (line.startsWith("id: ")) { const n = Number(line.slice(4)); if (Number.isFinite(n)) lastSeq = n; continue; }
                if (!line.startsWith("data: ")) continue;
                gotEvent = true;
                try {
                  const e = JSON.parse(line.slice(6));
              lastActivity = Date.now();
              if(e.method==="adapter/request"&&f){void showRequest(f,sid,e.params,eventChat).catch(error=>toast(error.message));status("Le CLI attend une autorisation ou une réponse.");continue;}
              if(e.method==="adapter/request-resolved"&&f){f.contentDocument?.getElementById("owv-request-"+e.params.requestId)?.remove();continue;}
              const eventTurnId = e.params?.turn?.id || e.params?.turnId || e.turn_id || null;
              if (e.method === "adapter/goal-continuing" && e.params?.turnId) {
                turn.id = e.params.turnId;
                status("Objectif toujours actif. Poursuite automatique…");
                continue;
              }
              if (e.method === "turn/started" && turn.awaitingGoalTurn && eventTurnId) {
                turn.id = eventTurnId;
                turn.awaitingGoalTurn = false;
              }
              const terminal = e.method === "turn/completed" || e.method === "error";
              if (terminal && !turn.id && eventTurnId) continue;
              if (turn.id && eventTurnId && eventTurnId !== turn.id) continue;
              if (e.method === "error" && !e.params?.willRetry) {
                finishActivities("failed");
                pending.textContent = "Erreur : " + (e.params?.error?.message || "Le moteur a refusé la demande.");
                await reader.cancel();
                return;
              }
              if (e.method === "adapter/closed") {
                finishActivities("interrupted");
                pending.textContent = "Erreur : la session du moteur a été interrompue.";
                await reader.cancel();
                return;
              }
              if (pending.activity) {
                const acp=e.method==='session/update'?e.params?.update:null;
                if(acp?.toolCallId&&['tool_call','tool_call_update'].includes(acp.sessionUpdate)){
                  const activity={id:acp.toolCallId};
                  if(acp.title!=null)activity.title=acp.title;
                  if(acp.status!=null)activity.status=acp.status;
                  if(acp.rawInput!=null)activity.input=acp.rawInput;
                  if(acp.rawOutput!=null)activity.output=typeof acp.rawOutput==='string'?acp.rawOutput:JSON.stringify(acp.rawOutput);
                  else if(acp.content)activity.output=acp.content.map(block=>block.content?.text|| (block.type==='diff'?block.path+'\n'+block.newText:'')).filter(Boolean).join('\n');
                  emitActivity(activity);
                }
                const item = e.params?.item;
                if (item?.id && item.type !== 'agentMessage' && ['item/started','item/completed'].includes(e.method)) emitActivity({id:item.id,type:item.type,title:item.type === 'commandExecution' ? 'Commande' : item.type,command:item.command,status:e.method === 'item/completed' ? (item.exitCode != null && item.exitCode !== 0 ? 'failed' : 'completed') : 'running',...(item.aggregatedOutput !== undefined ? {output:item.aggregatedOutput} : e.method === 'item/started' ? {output:''} : {}),...(item.exitCode !== undefined ? {exitCode:item.exitCode} : {})});
                if (e.method === 'item/commandExecution/outputDelta') emitActivity({id:e.params.itemId,outputDelta:e.params.delta});
                for (const block of e.message?.content || []) {
                  if (block.type === 'tool_use') emitActivity({id:block.id,title:block.name,input:block.input,status:'running'});
                  if (block.type === 'tool_result') emitActivity({id:block.tool_use_id,output:typeof block.content === 'string' ? block.content : JSON.stringify(block.content),status:block.is_error ? 'failed' : 'completed'});
                }
              }
              if(e.method === 'adapter/provider-status') {
                providerStatus = activityLabel(e);
                emitActivity({id:'provider-status:'+(turn.id||sid),title:providerStatus,status:'pending'});
              }
              status(activityLabel(e));
              const claudeDelta = e.type === "stream_event" &&
                e.event?.type === "content_block_delta" &&
                e.event?.delta?.type === "text_delta"
                ? e.event.delta.text
                : "";
              if (e.method === "item/started" && e.params?.item?.type === "agentMessage") {
                if (draft) commitMessage(draft);
                activeMessageId = e.params.item.id || null;
              }
              if (e.method === "item/agentMessage/delta" || claudeDelta) {
                const messageId = e.params?.itemId || e.params?.id || null;
                if (draft && activeMessageId && messageId && activeMessageId !== messageId) commitMessage(draft);
                activeMessageId = messageId || activeMessageId;
                draft += e.method === "item/agentMessage/delta" ? e.params.delta : claudeDelta;
                renderTranscript();
              }
              if (e.method === "item/completed" && e.params?.item?.type === "agentMessage") {
                commitMessage(e.params.item.text || draft);
              }
              if (e.method === "turn/completed") {
                finishActivities(e.params?.turn?.status === "interrupted" ? "interrupted" : e.params?.turn?.status === "failed" || e.params?.turn?.error ? "failed" : "completed");
                if(e.params?.turn?.status==="interrupted"){if(draft)commitMessage(draft);commitMessage("Tour interrompu.");await reader.cancel();return;}
                if (e.params?.turn?.status === "failed" || e.params?.turn?.error) {
                  pending.textContent = "Erreur : " + (e.params?.turn?.error?.message || "Le moteur n’a pas pu terminer la demande.");
                  await reader.cancel();
                  return;
                }
                const finalMessages = (e.params?.turn?.items || []).filter(item => item?.type === "agentMessage").map(item => item.text || "").filter(Boolean);
                if (draft) commitMessage(draft);
                for (const finalMessage of finalMessages) commitMessage(finalMessage);
                if (turn.autonomous) {
                  const sessionPath = "/cockpit-sessions/v1/sessions/" + encodeURIComponent(sid);
                  const state = await json(sessionPath);
                  const nextTurn = state.activeTurnId || state.lastTurnId;
                  if (nextTurn && nextTurn !== turn.id) {
                    turn.id = nextTurn;
                    status("Objectif toujours suivi. Poursuite du tour suivant…");
                    continue;
                  }
                  const value = await json(sessionPath + "/goal");
                  if (value.goal?.status === "active") {
                    turn.id = null;
                    turn.awaitingGoalTurn = true;
                    status("Objectif toujours actif. Attente du prochain tour natif…");
                    continue;
                  }
                }
                if (text) { pending.textContent = text; pending.scrollIntoView({ block: "end" }); }
                else if (!text) pending.textContent = "Travail terminé.";
                await reader.cancel();
                return;
              }
              if (e.type === "assistant") {
                const value = (e.message?.content || []).filter(block => block.type === "text").map(block => block.text || "").join("");
                if (value) commitMessage(value);
              }
              if (e.type === "result") {
                finishActivities(e.is_error ? "failed" : "completed");
                if (e.is_error) pending.textContent = "Erreur : " + (e.result || (e.errors || []).join("\n") || "Claude a interrompu la demande.");
                else if (e.result && !text) commitMessage(e.result);
                else if (!text) pending.textContent = "Travail terminé.";
                await reader.cancel();
                return;
              }
              const update = e.method === "session/update" ? e.params?.update : null;
              if (update?.sessionUpdate === "agent_message_chunk") {
                draft += update.content?.text || "";
                renderTranscript();
              }
              if (update?.sessionUpdate === "agent_message_done") {
                if (draft) commitMessage(draft);
                if (!text) pending.textContent = "Travail terminé.";
              }
                } catch {}
              }
            }
          }
        } catch (error) {
          // network drop while reading the stream: reconnect below with the last event id
        } finally {
          clearTimeout(lostTimer);
          lostTimer = null;
          if (signal) signal.removeEventListener("abort", onAbort);
          await reader.cancel().catch(() => {});
        }
        if (done || fatal || signal?.aborted) return;
        if (gotEvent) emptyStreams = 0; else if (++emptyStreams > 10) throw Error("Flux de session interrompu.");
        status("Reconnexion au flux…");
        await new Promise(resolve => setTimeout(resolve, 500));
      }
    } finally {
      done = true;
      clearInterval(heartbeat);
    }
  }
  window.owvHarnessSession = { ensure, harness };
  const runningChats = new Set();
  const activeRuns = new Map();
  const pendingTurnKey = chat => "owv:pending-turn:" + chat;
  async function resumePending(f, chat) {
    if (runningChats.has(chat)) return;
    let saved, recoveredTurn;
    try { saved = JSON.parse(localStorage.getItem(pendingTurnKey(chat)) || "null"); } catch { return; }
    const bridge = f.contentWindow?.owvHarnessChat;
    if (bridge?.version !== 1 || typeof bridge.resume !== "function") return;
    if (!saved?.sid) {
      const dbPending = bridge.findPendingCliMessage?.(chat);
      if (dbPending?.sid && dbPending?.messageId) {
        saved = { sid: dbPending.sid, turnId: dbPending.turnId, messageId: dbPending.messageId, initialContent: dbPending.content || "" };
      }
    }
    if (!saved?.sid) {
      const sid = localStorage.getItem(key(chat, "codex"));
      if (!sid || typeof bridge.resumeLatest !== "function") return;
      try {
        const state = await json("/cockpit-sessions/v1/sessions/" + encodeURIComponent(sid));
        if (!state.autonomousGoal || !state.activeTurnId) return;
        const latest = await bridge.resumeLatest({chatId:chat});
        recoveredTurn = latest;
        saved = {sid,turnId:state.activeTurnId,messageId:latest.messageId,initialContent:latest.content || ""};
        localStorage.setItem(pendingTurnKey(chat),JSON.stringify(saved));
      } catch (error) { toast("Reprise du goal : " + error.message); return; }
    }
    if (!saved.messageId) return;
    runningChats.add(chat);
    const controller = new AbortController();
    const runState = { sid: saved.sid, turnId: saved.turnId || null, controller };
    activeRuns.set(chat, runState);
    let nativeTurn = recoveredTurn, pending, finished = false;
    try {
      const state = await json("/cockpit-sessions/v1/sessions/" + encodeURIComponent(saved.sid));
      // If the backend session is already idle, check durable lastTurn text first so a completed reply is never lost.
      if (!recoveredTurn && !state.busy && !state.activeTurnId) {
        const recoveredText = state.lastTurn && (!saved.turnId || !state.lastTurn.turnId || state.lastTurn.turnId === saved.turnId) ? String(state.lastTurn.text || "").trim() : "";
        const existingContent = String(bridge.getMessageContent?.(chat, saved.messageId) || "").trim();
        if (recoveredText && (!bridge.isMessageDone?.(chat, saved.messageId) || !existingContent)) {
          nativeTurn = await bridge.resume({chatId:chat,messageId:saved.messageId});
          await nativeTurn.finish(recoveredText);
          finished = true;
          localStorage.removeItem(pendingTurnKey(chat));
          return;
        }
        if (bridge.isMessageDone?.(chat, saved.messageId)) {
          localStorage.removeItem(pendingTurnKey(chat));
          return;
        }
      }
      // A persistent goal can advance to a new Codex turn while the page is
      // closed. Always follow the server's active turn instead of filtering its
      // events with a stale turn id saved by the previous page instance.
      const turnId = (state.autonomousGoal || saved.autonomous) && (state.activeTurnId || state.lastTurnId)
        ? state.activeTurnId || state.lastTurnId
        : saved.turnId || state.activeTurnId || state.lastTurnId;
      if (!turnId) throw Error("Le tour Codex à reprendre est introuvable.");
      runState.turnId = turnId;
      nativeTurn = recoveredTurn || await bridge.resume({chatId:chat,messageId:saved.messageId});
      saved.turnId = turnId;
      localStorage.setItem(pendingTurnKey(chat),JSON.stringify(saved));
      const previousContent = saved.initialContent || nativeTurn.content || "";
      const initialContent = previousContent === "Erreur : la session du moteur a été interrompue." ? "" : previousContent;
      let text = initialContent || "Travail Codex en cours…";
      pending = {get textContent(){return text;},set textContent(value){text=String(value);nativeTurn.update(text);},setStatus(value){text=String(value);(nativeTurn.status||nativeTurn.update)(text);},activity(value){nativeTurn.activity?.(value);},scrollIntoView(){}};
      await events(f, saved.sid, pending, {id:turnId,autonomous:state.autonomousGoal || saved.autonomous}, () => {}, true, initialContent, controller.signal);
      await nativeTurn.finish(pending.textContent || "Aucune réponse reçue du moteur.");
      finished = true;
      localStorage.removeItem(pendingTurnKey(chat));
    } catch (error) {
      if (pending && (!pending.textContent || pending.textContent === "Travail Codex en cours…")) {
        pending.textContent = "Erreur : " + error.message;
      }
      if (!controller.signal.aborted) toast("Reprise Codex : " + error.message);
    } finally {
      if (nativeTurn && !finished) {
        try {
          await nativeTurn.finish(pending?.textContent || nativeTurn.content || "Réponse interrompue.");
          localStorage.removeItem(pendingTurnKey(chat));
        } catch (err) {
          toast("Échec de sauvegarde OWV : " + err.message);
        }
      } else if (!nativeTurn) {
        localStorage.removeItem(pendingTurnKey(chat));
      }
      if (activeRuns.get(chat) === runState) activeRuns.delete(chat);
      runningChats.delete(chat);
    }
  }
  const CLI_IMAGE_TYPES = /^image\/(?:png|jpeg|gif|webp)$/i;
  const CLI_TEXT_TYPES = /^(?:text\/|application\/(?:json|xml|javascript|x-javascript|xhtml\+xml|yaml|toml|csv))/i;
  const CLI_TEXT_EXT = /\.(?:html?|xhtml|txt|md|markdown|csv|json|xml|ya?ml|toml|css|scss|less|js|mjs|cjs|jsx|ts|tsx|py|rb|go|rs|java|kt|swift|c|h|cpp|hpp|cs|php|sh|bash|zsh|sql|log|svg|svelte|vue)$/i;
  const attachmentMime = file => String(file?.content_type || file?.file?.meta?.content_type || file?.file?.content_type || "").split(";")[0].trim().toLowerCase();
  const attachmentName = file => String(file?.name || file?.file?.meta?.name || file?.file?.filename || "fichier");
  const isCliImageAttachment = file => CLI_IMAGE_TYPES.test(attachmentMime(file)) || (!attachmentMime(file) && /\.(?:png|jpe?g|gif|webp)$/i.test(attachmentName(file)));
  const isCliTextAttachment = file => CLI_TEXT_TYPES.test(attachmentMime(file)) || attachmentMime(file) === "image/svg+xml" || CLI_TEXT_EXT.test(attachmentName(file));
  async function readCliTextAttachment(file) {
    const id = file?.id;
    if (!id) throw Error("Pièce jointe sans identifiant : " + attachmentName(file));
    const r = await fetch("/api/v1/files/" + encodeURIComponent(id) + "/content", {
      headers: { authorization: "Bearer " + (localStorage.token || "") },
    });
    if (!r.ok) throw Error("Lecture impossible de la pièce jointe « " + attachmentName(file) + " ».");
    return await r.text();
  }
  function cliHostAttachmentPath(file) {
    const p = String(file?.file?.path || file?.path || "");
    const m = p.match(/^\/data\/uploads\/(.+)$/);
    if (!m) return "";
    const host = String(location.hostname || "");
    const root = host === "open-webui.dev.4u-corp.com"
      ? "/home/4u-dev/.4u/open-webui-lanes/release-data/uploads"
      : "/var/cache/4u-agents/work/open-webui/data/uploads";
    return root + "/" + m[1];
  }
  async function formatCliAttachments(files) {
    const blocks = [];
    for (const file of files) {
      const name = attachmentName(file);
      let hostPath = cliHostAttachmentPath(file);
      if (!hostPath && file?.id) {
        const r = await fetch("/api/v1/files/" + encodeURIComponent(file.id), {
          headers: { authorization: "Bearer " + (localStorage.token || "") },
        });
        if (r.ok) hostPath = cliHostAttachmentPath(await r.json());
      }
      if (hostPath) {
        blocks.push("### Pièce jointe : " + name + "\nFichier disponible sur le disque de l’hôte : " + hostPath + "\nLis directement ce fichier avec tes outils (ou copie-le dans le workspace) avant de répondre.");
      } else if (isCliTextAttachment(file)) {
        const content = await readCliTextAttachment(file);
        const longest = (content.match(/`+/g) || []).reduce((max, run) => Math.max(max, run.length), 2);
        const fence = "`".repeat(longest + 1);
        blocks.push("### Pièce jointe : " + name + "\n\n" + fence + "\n" + content + "\n" + fence);
      } else {
        throw Error("Pièce jointe inaccessible pour les CLI : " + name);
      }
    }
    return blocks.length ? "\n\n" + blocks.join("\n\n") : "";
  }
  async function run(f, input) {
    const chat = idOf(f),
      h = harness(chat),
      selection = {model:selectedModel(chat,h),source:selectedSource(chat,h),sessionId:selectedConnection(chat,h),agentId:f.contentDocument?.querySelector('select[aria-label="Agent / sous-agent"]')?.value || selectedAgent() || undefined};
    // An instruction about the previous reply ("shorter"): the CLI already has the message and its files.
    const attachments = input.instruction ? [] : input.files || [];
    const imageAttachments = attachments.filter(isCliImageAttachment);
    const fileAttachments = attachments.filter(file => !isCliImageAttachment(file));
    let prompt = (input.innerText || input.textContent || "").trim();
    if (!chat || (!prompt && !attachments.length)) return;
    if (runningChats.has(chat)) { toast("Une réponse est déjà en cours dans cette conversation."); return; }
    const bridge = f.contentWindow?.owvHarnessChat;
    if (bridge?.version !== 1) {
      toast("L’interface OWV doit être rechargée avant cet envoi. Votre message est conservé dans le champ.");
      return;
    }
    runningChats.add(chat);
    const controller = new AbortController();
    const runState = { sid: null, turnId: null, controller };
    activeRuns.set(chat, runState);
    const name = (H.find((x) => x[0] === h) || H[0])[1];
    let pending, nativeTurn;
    const controls = ['owv-harness-picker','owv-connection-picker','owv-execution-picker','model-selector-model-button'].map(id=>f.contentDocument?.getElementById(id)).filter(Boolean);
    const disabled = controls.map(control=>control.disabled);
    controls.forEach(control=>control.disabled=true);
    try {
      const sid = await ensure(chat, h, selection);
      runState.sid = sid;
      const inlineAttachments = await formatCliAttachments(fileAttachments);
      const staged = imageAttachments.length ? await json('/cockpit-sessions/v1/sessions/'+encodeURIComponent(sid)+'/attachments',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({files:imageAttachments.map(file=>({id:file.id,name:file.name}))})}) : {items:[]};
      if (bridge?.version === 1) {
        nativeTurn = await bridge.begin({chatId:chat,prompt,model:selection.model||'auto',name,agentId:selection.agentId,files:attachments,userMessageId:input.userMessageId});
    input.innerText = "";
    input.dispatchEvent(
      new InputEvent("input", {
        bubbles: true,
        inputType: "insertText",
        data: null,
      }),
    );

        let text = 'Réflexion…';
        pending = {get textContent(){return text;},set textContent(value){text=String(value);nativeTurn.update(text);},setStatus(value){text=String(value);(nativeTurn.status||nativeTurn.update)(text);},activity(value){nativeTurn.activity?.(value);},scrollIntoView(){}};
        pending.setStatus("Préparation de la session…");
      }
      let autonomous = false;
      if (h === "codex" && /^\/goal(?:\s|$)/.test(prompt)) {
        const objective = prompt.slice(5).trim();
        const result = await json("/cockpit-sessions/v1/sessions/" + encodeURIComponent(sid) + "/goal", objective ? {method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({objective})} : {});
        const goal = result.goal;
        const label = goal ? "Objectif (" + goal.status + ") : " + goal.objective : "Aucun objectif actif dans cette session.";
        if (pending) pending.textContent = label;
        toast(label);
        if (!objective) return;
        autonomous = true;
        prompt = "Travaille maintenant sur l’objectif actif « " + objective + " ». Poursuis-le de manière autonome jusqu’à ce qu’il soit terminé et vérifié.";
        if (pending) pending.setStatus ? pending.setStatus("Objectif configuré. Démarrage du travail…") : pending.textContent = "Objectif configuré. Démarrage du travail…";
      }
      let ready, failed;
      const turn = { id: null, autonomous };
      const subscribed = new Promise((resolve, reject) => { ready = resolve; failed = reject; });
      const stream = events(f, sid, pending, turn, ready, false, "", controller.signal);
      stream.catch(failed);
      await subscribed;
      if (controller.signal.aborted) { await stream; return; }
      const started = await json(
        "/cockpit-sessions/v1/sessions/" + encodeURIComponent(sid) + "/turn",
        {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ text: (input.instruction || prompt || "Please inspect the attached files.") + inlineAttachments, model: selection.model || undefined, effort: selectedEffort(chat,h) || undefined, autonomous, attachments:staged.items.map(file=>file.attachmentId), chatId: chat, messageId: nativeTurn?.messageId || null }),
        },
      );
      turn.id = started.turnId;
      runState.turnId = started.turnId;
      if (nativeTurn?.messageId) {
        localStorage.setItem(pendingTurnKey(chat), JSON.stringify({sid,turnId:turn.id,messageId:nativeTurn.messageId,autonomous}));
        void nativeTurn.setSession?.(sid, turn.id);
      }
      toast(name + " travaille dans sa session persistante.");
      await stream;
      if (pending && (!pending.textContent.trim() || pending.textContent === "Réflexion…")) {
        pending.textContent = "Aucune réponse reçue du moteur. La demande n’a pas été confirmée comme réussie.";
      }
    } catch (e) {
      if (pending) pending.textContent = "Erreur : " + e.message;
      toast(e.message);
    } finally {
      if(nativeTurn)try {await nativeTurn.finish(pending?.textContent||'Réponse interrompue.');localStorage.removeItem(pendingTurnKey(chat));}
      catch(error){toast('Échec de sauvegarde OWV : '+error.message);}
      controls.forEach((control,i)=>control.disabled=disabled[i]);
      if (activeRuns.get(chat) === runState) activeRuns.delete(chat);
      runningChats.delete(chat);
    }
  }
    const ICONS={
      owv:'<circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="12" cy="12" r="3.2" fill="currentColor"/>',
      claude:'<g stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M12 3v18M3 12h18M5.6 5.6l12.8 12.8M18.4 5.6L5.6 18.4"/></g>',
      codex:'<path d="M7 9l3.5 3L7 15M12.5 15.5h4.5" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/><path d="M7.5 18.5h9.2a4.3 4.3 0 0 0 .9-8.5 5.6 5.6 0 0 0-10.7 1.3A3.6 3.6 0 0 0 7.5 18.5z" fill="none" stroke="currentColor" stroke-width="1.6" opacity=".55"/>',
      opencode:'<rect x="4" y="3.5" width="16" height="17" rx="2.5" fill="none" stroke="currentColor" stroke-width="2"/><rect x="9" y="8.5" width="6" height="7" fill="currentColor"/>',
      deepseek:'<path d="M3.5 13c3-5 9-6.5 13.5-3.5 1.6 1 2.9 1 3.5.5-.2 2.6-2 4.5-4.4 5.2-3.3 1-7.7.4-10-1.4l-2.6-.8z" fill="currentColor"/><circle cx="16.5" cy="11.2" r=".9" fill="var(--owv-icon-bg,#fff)"/>'
    };
    const iconSvg=(key,size=18)=>'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="'+size+'" height="'+size+'" aria-hidden="true">'+(ICONS[key]||ICONS.owv)+'</svg>';
  const mounts = new WeakMap();
  const disposeMount = d => { mounts.get(d)?.dispose(); mounts.delete(d); };
  function mount(f) {
    const d = f.contentDocument,
      chat = idOf(f),
      native = d?.querySelector("#model-selector-model-button");
    const previous = d && mounts.get(d);
    if (previous && (previous.chat !== chat || previous.native !== native)) disposeMount(d);
    if(previous && previous.chat===chat && previous.native===native){
      const recoveryKey=key(chat,'codex'),bridgeReady=f.contentWindow?.owvHarnessChat?.version===1;
      if(previous.recoveryKey!==recoveryKey || previous.bridgeReady!==bridgeReady){
        previous.recoveryKey=recoveryKey;previous.bridgeReady=bridgeReady;
        void resumePending(f,chat);
      }
    }

    if (!d || !chat || !native || d.getElementById("owv-harness-picker")) {
      return;
    }
    const lifecycle = new AbortController();
    const options = {capture:true,signal:lifecycle.signal};
    // Clone the actual Open WebUI control, including its label wrapper and
    // chevron. Keeping the full DOM shape avoids a near-lookalike control.
    const b = native.cloneNode(true);
    b.id = "owv-harness-picker";
    b.type = "button";
    b.removeAttribute("aria-expanded");
    const execution = native.cloneNode(true);
    execution.id="owv-execution-picker";execution.type="button";
    execution.removeAttribute("aria-expanded");
    const connection = native.cloneNode(true);
    connection.id = "owv-connection-picker";
    connection.type = "button";
    connection.removeAttribute("aria-expanded");
    connection.dataset.label = "";
    const originalModelLabel = (native.querySelector('span.min-w-0') || native.querySelector('.inline-flex'))?.textContent || 'Auto';
    const label = () => {
      const x = H.find((x) => x[0] === harness(chat)) || H[0];
      const value = b.querySelector("span.min-w-0") || b.querySelector(".inline-flex");
      if (value) value.textContent = x[1];
      b.setAttribute("aria-label", "Selected harness: " + x[1]);
      b.title=x[1];
      connection.hidden = !["codex","claude"].includes(x[0]);
      execution.hidden = !["codex","claude","opencode"].includes(x[0]);
      const targetValue=execution.querySelector("span.min-w-0")||execution.querySelector(".inline-flex");
      if(targetValue)targetValue.textContent=selectedExecution(chat)==="computer"?"Computer":"Host";
      execution.setAttribute("aria-label","Execution target: "+selectedExecution(chat));
      const connectionValue = connection.querySelector("span.min-w-0") || connection.querySelector(".inline-flex");
      const connectionName = connection.dataset.label || selectedConnection(chat, x[0]) || "Session";
      if(connectionValue) connectionValue.textContent = connectionName;
      connection.setAttribute("aria-label", "Selected session: " + connectionName);
      connection.title=connectionName;
      const model = x[0] === 'owv' ? originalModelLabel : (selectedModelLabel(chat,x[0]) || 'Auto');
      const modelValue = native.querySelector('span.min-w-0') || native.querySelector('.inline-flex');
      if(modelValue) modelValue.textContent = model;
      native.setAttribute('aria-label','Selected model: '+model);
      native.title=model;
      window.__owvRefreshToolbar?.();
    };
    label();
    const menu = d.createElement("div");
    menu.className =
      "z-50 w-[32rem] max-w-[calc(100vw-2rem)] overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-2xl dark:border-gray-800 dark:bg-gray-900 dark:text-white";
    menu.style.cssText = "display:none;position:fixed;z-index:10003";
    H.forEach(([v, n]) => {
      const o = d.createElement("button");
      o.type = "button";
      o.className =
        "flex w-full items-center gap-3 rounded-xl px-3 py-2 text-left text-sm font-medium hover:bg-gray-100 dark:hover:bg-gray-800";
      o.innerHTML = iconSvg(v) + '<span>' + n.replace(/&/g,"&amp;").replace(/</g,"&lt;") + '</span>';
      o.addEventListener("click", (e) => {
        e.preventDefault();
        e.stopPropagation();
        setHarness(chat, v);
        label();
        menu.style.display = "none";
      }, true);
      menu.append(o);
    });
    b.addEventListener("click", (e) => {
      e.preventDefault();
      e.stopPropagation();
      const show = menu.style.display !== "block";
      if (!show) {
        menu.style.display = "none";
        return;
      }
      menu.style.visibility = "hidden";
      menu.style.display = "block";
      const r = b.getBoundingClientRect();
      const viewport = d.defaultView;
      menu.style.left = Math.min(Math.max(8, r.left), viewport.innerWidth - menu.offsetWidth - 8) + "px";
      menu.style.top = (r.bottom + menu.offsetHeight + 8 <= viewport.innerHeight ? r.bottom + 8 : Math.max(8, r.top - menu.offsetHeight - 8)) + "px";
      menu.style.visibility = "visible";
    }, true);
    const connectionMenu = d.createElement("div");
    connectionMenu.className = menu.className;
    connectionMenu.style.cssText = "display:none;position:fixed;z-index:10003";
    let closeAccountDialog = () => {};
    const connectCompanyAccount = () => {
      closeAccountDialog();
      const overlay=d.createElement("div"),panel=d.createElement("section");
      overlay.style.cssText="position:fixed;inset:0;z-index:10002;display:flex;align-items:center;justify-content:center;background:rgba(0,0,0,.6);padding:1rem";
      panel.className="w-full max-w-lg rounded-2xl border bg-white p-6 text-gray-900 shadow-2xl dark:border-gray-700 dark:bg-gray-900 dark:text-white";
      panel.setAttribute("role","dialog");panel.setAttribute("aria-modal","true");panel.setAttribute("aria-label","Connecter Codex à cette agence");
      const title=d.createElement("h2"),help=d.createElement("p"),status=d.createElement("p"),code=d.createElement("code"),link=d.createElement("a"),start=d.createElement("button"),close=d.createElement("button");
      title.textContent="Compte Codex de cette agence";title.className="mb-3 text-lg font-semibold";
      help.textContent="Connectez le compte ChatGPT autorisé pour cette agence. La connexion reste dans son runtime dédié.";help.className="mb-4 text-sm";
      status.setAttribute("role","status");status.className="my-3 text-sm";
      code.className="my-3 block text-xl font-semibold";link.textContent="Ouvrir la connexion ChatGPT";link.className="my-3 block underline";link.target="_blank";link.rel="noopener noreferrer";link.hidden=true;
      start.type="button";start.textContent="Se connecter avec ChatGPT";start.className="mr-3 rounded-xl border px-3 py-2 text-sm";
      close.type="button";close.textContent="Fermer";close.className="rounded-xl border px-3 py-2 text-sm";
      let closed=false,connected=false,loginId=null,timer=null;
      const stop=()=>{if(closed)return;closed=true;clearTimeout(timer);overlay.remove();if(loginId&&!connected)void json("/cockpit-sessions/v1/account/codex/cancel",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({loginId})}).catch(()=>{});};
      closeAccountDialog=stop;close.onclick=stop;overlay.addEventListener("keydown",event=>{if(event.key==="Escape")stop();});
      const poll=async()=>{
        if(closed)return;
        try{const account=await json("/cockpit-sessions/v1/account/codex/status");
          if(closed)return;
          if(account.connected){connected=true;status.textContent="Compte connecté. Vous pouvez sélectionner un modèle payant.";setConnection(chat,"codex","company-codex");connection.dataset.label="Codex · "+(account.email||"Compte de l’agence");label();return;}
          timer=setTimeout(poll,3000);
        }catch{if(!closed)status.textContent="La vérification est indisponible. Fermez puis réessayez.";}
      };
      start.onclick=async()=>{
        start.disabled=true;status.textContent="Préparation de la connexion…";
        try{const result=await json("/cockpit-sessions/v1/account/codex/login",{method:"POST",headers:{"content-type":"application/json"},body:"{}"});
          if(result.verificationUrl!=="https://auth.openai.com/codex/device"||typeof result.loginId!=="string"||!result.loginId||!/^[A-Z0-9-]{4,20}$/.test(result.userCode||""))throw Error("Réponse de connexion invalide");
          loginId=result.loginId;
          if(closed){void json("/cockpit-sessions/v1/account/codex/cancel",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({loginId})}).catch(()=>{});return;}
          code.textContent=result.userCode;link.href=result.verificationUrl;link.hidden=false;status.textContent="Ouvrez ChatGPT et saisissez ce code pour autoriser la connexion.";void poll();
        }catch(error){if(!closed){status.textContent=error.message;start.disabled=false;}}
      };
      panel.append(title,help,status,code,link,start,close);overlay.append(panel);d.body.append(overlay);start.focus();
    };
    const showConnections = async (event) => {
      event.preventDefault();event.stopPropagation();if(!["codex","claude"].includes(harness(chat)))return;
      if(connectionMenu.style.display==="block"){connectionMenu.style.display="none";return;}
      connectionMenu.textContent="Chargement\u2026";connectionMenu.style.visibility="hidden";connectionMenu.style.display="block";
      const position=()=>{const rect=connection.getBoundingClientRect(),viewport=d.defaultView;connectionMenu.style.left=Math.min(Math.max(8,rect.left),viewport.innerWidth-connectionMenu.offsetWidth-8)+"px";connectionMenu.style.top=(rect.bottom+connectionMenu.offsetHeight+8<=viewport.innerHeight?rect.bottom+8:Math.max(8,rect.top-connectionMenu.offsetHeight-8))+"px";connectionMenu.style.visibility="visible";};position();
      try{const response=await json("/cockpit-sessions/v1/connections?harness="+encodeURIComponent(harness(chat))),items=response.items||[];connectionMenu.replaceChildren(...items.map(item=>{const option=d.createElement("button");option.type="button";option.className="flex w-full items-center gap-3 rounded-xl px-3 py-2 text-left text-sm font-medium hover:bg-gray-100 dark:hover:bg-gray-800";const title=d.createElement("span");title.className="min-w-0 flex-1 truncate";title.textContent=item.label;option.append(title);if(item.id===selectedConnection(chat,harness(chat))){const check=d.createElement("span");check.textContent="\u2713";check.className="text-violet-500";option.append(check);}option.onclick=e=>{e.preventDefault();e.stopPropagation();setConnection(chat,harness(chat),item.id);connection.dataset.label=item.label;label();connectionMenu.style.display="none";toast("Session s\u00e9lectionn\u00e9e : la prochaine r\u00e9ponse utilisera "+item.label+".");};return option;}));if(!items.length)connectionMenu.textContent="Aucune session disponible";if(response.canConnect&&harness(chat)==="codex"){const connect=d.createElement("button");connect.type="button";connect.className="flex w-full rounded-xl px-3 py-2 text-left text-sm hover:bg-gray-100 dark:hover:bg-gray-800";connect.textContent="Connecter le compte Codex de cette agence";connect.onclick=()=>{connectionMenu.style.display="none";connectCompanyAccount();};connectionMenu.append(connect);}position();}catch(error){connectionMenu.textContent=error.message;position();}
    };
    connection.addEventListener("click",showConnections,true);connection.addEventListener("keydown",event=>{if(event.key==="Enter"||event.key===" ")void showConnections(event);},true);
    execution.addEventListener("click",async event=>{
      event.preventDefault();event.stopPropagation();
      try {
        const {items=[]}=await json("/cockpit-sessions/v1/execution-targets");
        const next=selectedExecution(chat)==="host"?"computer":"host";
        if(!items.some(item=>item.id===next))throw Error("Computer n’est pas disponible sur cette instance.");
        localStorage.setItem("owv:execution:"+PROFILE+":"+chat,next);
        localStorage.setItem("owv:execution:"+PROFILE+":last",next);label();
      }catch(error){toast(error.message);}
    },true);
    const host = native.closest("[data-chat-selector-bar]") || native.parentElement;
    let modelAnchor=native;while(modelAnchor.parentElement!==host)modelAnchor=modelAnchor.parentElement;
    const hostStyle = host.getAttribute("style"), nativeStyle = native.getAttribute("style"), nativeLabel = native.getAttribute("aria-label"), nativeTitle = native.getAttribute("title");
    const nativeText=native.querySelector('span.min-w-0'),nativeTextStyle=nativeText?.getAttribute('style');
    // The selector bar stays in its Svelte-owned location across Workspace navigation.
    // Moving it out of the composer breaks the native component lifecycle.
    host.dataset.owvComposerControls = "1";
    host.insertBefore(b, modelAnchor);
    host.insertBefore(connection, modelAnchor);
    host.insertBefore(execution,modelAnchor);
    host.style.display = "flex";
    host.style.width = "100%";
    host.style.flex = "1 1 auto";
    host.style.alignItems = "center";
    host.style.gap = "0.25rem";
    host.style.flexWrap = "wrap";
    execution.style.cssText="flex:1 1 9rem;width:auto;max-width:100%;min-width:0";
    b.style.cssText = "flex:1 1 9rem;width:auto;max-width:100%;min-width:0";
    connection.style.cssText = "flex:1 1 9rem;width:auto;max-width:100%;min-width:0";
    native.style.cssText = "flex:1 1 12rem;width:auto;max-width:100%;min-width:0";
    for(const control of [b,connection,execution,native]){
      const text=control.querySelector('span.min-w-0');if(text)text.style.cssText='min-width:0;white-space:normal;overflow:visible;text-overflow:clip;overflow-wrap:anywhere';
    }
    // Composer layout: the Svelte-owned selector bar becomes a popover that opens
    // from one icon button in the bottom-left toolbar (next to "+").  The bar is
    // never re-parented; only its CSS changes.
    const iconFor=()=>{const h=harness(chat);const m=String(selectedModel(chat,h)||"").toLowerCase();return /deepseek/.test(m)?"deepseek":(ICONS[h]?h:"owv");};
    if(!d.getElementById("owv-toolbar-css")){
      const st=d.createElement("style");st.id="owv-toolbar-css";
      st.textContent='[data-owv-composer-controls]:not([data-chat-selector-bar]){display:none}[data-owv-composer-controls]:is(.owv-open,.owv-open-agent):not([data-chat-selector-bar]){display:block;position:fixed;z-index:10001;width:min(24rem,calc(100vw - 1.5rem));padding:.5rem;border-radius:1rem;border:1px solid rgba(128,128,128,.3);background:var(--owv-panel-bg,#171717);box-shadow:0 12px 40px rgba(0,0,0,.45)}[data-owv-composer-controls].owv-open [data-owv-agent]{display:none!important}[data-owv-composer-controls].owv-open-agent [data-chat-selector-bar]>:not([data-owv-agent]){display:none!important}[data-owv-composer-controls]:is(.owv-open,.owv-open-agent) [data-chat-selector-bar]{flex-direction:column!important;align-items:stretch!important;flex-wrap:nowrap!important}[data-owv-composer-controls]:is(.owv-open,.owv-open-agent) [data-chat-selector-bar]>*{flex:0 0 auto!important;width:100%!important}#owv-toolbar-btn,#owv-agent-btn{display:inline-flex;align-items:center;gap:.25rem;height:1.75rem;padding:0 .4rem;border-radius:.5rem;color:inherit;opacity:.8}#owv-toolbar-btn:hover,#owv-toolbar-btn[aria-expanded=true],#owv-agent-btn:hover,#owv-agent-btn[aria-expanded=true]{opacity:1;background:rgba(128,128,128,.18)}';
      d.head.append(st);
    }
    const panelWrap=host.parentElement?.closest("[data-owv-composer-controls]")||host.parentElement;
    const tbtn=d.getElementById("owv-toolbar-btn")||d.createElement("button");
    tbtn.id="owv-toolbar-btn";tbtn.type="button";tbtn.setAttribute("aria-haspopup","dialog");tbtn.setAttribute("aria-expanded","false");
    const refreshIcon=()=>{
      tbtn.innerHTML=iconSvg(iconFor())+'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" width="12" height="12" fill="currentColor" aria-hidden="true"><path d="M5.5 7.5L10 12l4.5-4.5z"/></svg>';
      const t=[(H.find(x=>x[0]===harness(chat))||H[0])[1],connection.dataset.label||"",selectedExecution(chat)==="computer"?"Computer":"Host",selectedModel(chat,harness(chat))||"",selectedEffort(chat,harness(chat))].filter(Boolean).join(" · ");
      tbtn.title=t;tbtn.setAttribute("aria-label","Agent, CLI, host et modèle : "+t);
    };
    refreshIcon();
    const abtn=d.getElementById("owv-agent-btn")||d.createElement("button");
    abtn.id="owv-agent-btn";abtn.type="button";abtn.setAttribute("aria-haspopup","dialog");abtn.setAttribute("aria-expanded","false");
    abtn.title="Agent / sous-agent";abtn.setAttribute("aria-label","Agent / sous-agent");
    abtn.innerHTML='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="4" y="8" width="16" height="11" rx="3"/><path d="M12 4v4M9 13h.01M15 13h.01M9.5 16.5h5"/></svg><svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" width="12" height="12" fill="currentColor" aria-hidden="true"><path d="M5.5 7.5L10 12l4.5-4.5z"/></svg>';
    const modeClass={cli:"owv-open",agent:"owv-open-agent"};
    const openMode=()=>panelWrap.classList.contains("owv-open")?"cli":panelWrap.classList.contains("owv-open-agent")?"agent":null;
    const place=()=>{
      const mode=openMode();if(!mode)return;
      const btn=mode==="agent"?abtn:tbtn,w=d.defaultView,narrow=w.innerWidth<640;
      panelWrap.style.width=narrow?(w.innerWidth-16)+"px":"";
      panelWrap.style.maxHeight="70vh";panelWrap.style.overflowY="auto";
      // A container-query ancestor makes "fixed" relative to itself: measure its origin and compensate.
      panelWrap.style.left="0px";panelWrap.style.top="0px";panelWrap.style.bottom="auto";
      const r=btn.getBoundingClientRect(),o=panelWrap.getBoundingClientRect();
      const L=narrow?8:Math.max(8,Math.min(r.left,w.innerWidth-o.width-8)),T=narrow?Math.max(8,w.innerHeight-o.height-8):Math.max(8,r.top-o.height-8);
      panelWrap.style.left=(L-o.left)+"px";panelWrap.style.top=(T-o.top)+"px";
    };
    const setOpen=(mode)=>{
      if(mode===true)mode="cli";
      panelWrap.classList.remove("owv-open","owv-open-agent");
      tbtn.setAttribute("aria-expanded","false");abtn.setAttribute("aria-expanded","false");
      if(!mode){panelWrap.style.width="";return;}
      const btn=mode==="agent"?abtn:tbtn;
      panelWrap.classList.add(modeClass[mode]);btn.setAttribute("aria-expanded","true");
      const bg=d.defaultView.getComputedStyle(d.body).backgroundColor;panelWrap.style.setProperty("--owv-panel-bg",bg&&bg!=="rgba(0, 0, 0, 0)"?bg:"#171717");
      place();
    };
    d.defaultView.addEventListener("resize",place);d.addEventListener("scroll",e=>{if(!panelWrap.contains(e.target))place();},true);
    if(d.defaultView.ResizeObserver)new d.defaultView.ResizeObserver(place).observe(panelWrap);
    tbtn.onclick=e=>{e.preventDefault();e.stopPropagation();setOpen(openMode()==="cli"?null:"cli");};
    abtn.onclick=e=>{e.preventDefault();e.stopPropagation();setOpen(openMode()==="agent"?null:"agent");};
    const placeButton=()=>{
      // Two composer copies can exist; only the live (non-inert) one counts.
      const plus=[...d.querySelectorAll('button[aria-label="More"]')].find(x=>!x.closest("[inert]")&&x.getClientRects().length&&x.closest(".self-end"));
      if(!plus){return;}
      const slot=plus.closest("span")||plus.parentElement;
      if(!slot||!slot.parentElement)return;
      if(tbtn.previousElementSibling===slot&&abtn.previousElementSibling===tbtn&&abtn.isConnected)return;
      slot.parentElement.insertBefore(tbtn,slot.nextSibling);tbtn.after(abtn);
    };
    placeButton();
    window.__owvRefreshToolbar=()=>{refreshIcon();placeButton();};window.__owvPlaceToolbar=placeButton;
    d.body.append(menu,connectionMenu);
    if(["codex","claude"].includes(harness(chat)))void json("/cockpit-sessions/v1/connections?harness="+encodeURIComponent(harness(chat))).then(response=>{const item=response.items?.find(x=>x.id===selectedConnection(chat,harness(chat)))||response.items?.[0];if(item){if(!selectedConnection(chat,harness(chat)))setConnection(chat,harness(chat),item.id);connection.dataset.label=item.label;label();}}).catch(()=>{});
    // Keep the Open WebUI model button and its visual language, but route its
    // catalogue through the selected harness. The two compact chips mirror the
    // native category filter rather than adding a second settings surface.
    const modelMenu = d.createElement("div");
    modelMenu.id = "owv-model-menu";
    modelMenu.className = "z-50 w-[32rem] max-w-[calc(100vw-2rem)] overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-2xl dark:border-gray-800 dark:bg-gray-900 dark:text-white";
    modelMenu.style.cssText = "display:none;position:fixed;z-index:10003;flex-direction:column";
    const isFloatOpen = m => m.style.display !== "none" && m.style.display !== "";
    const closeModels = () => modelMenu.style.display = "none";
    const showModels = async (event) => {
      const activeHarness = harness(chat);
      if (activeHarness === "owv") return;
      event.preventDefault();
      event.stopPropagation();
      const wasOpen = isFloatOpen(modelMenu);
      if (wasOpen) return closeModels();
      modelMenu.replaceChildren();
      const head = d.createElement("div");
      head.className = "flex items-center gap-2 border-b border-gray-100 px-3 py-2 dark:border-gray-800";
      head.style.flexShrink = "0";
      const search = d.createElement("input");
      search.placeholder = "Search a model";
      search.className = "h-9 min-w-0 flex-1 bg-transparent px-2 text-sm outline-none placeholder:text-gray-400";
      const free = d.createElement("button"), plans = d.createElement("button");
      const tabClass = active => "rounded-lg px-2 py-1 text-xs font-medium " + (active ? "bg-violet-500 text-white" : "text-gray-500 hover:bg-gray-100 hover:text-gray-900 dark:hover:bg-gray-800 dark:hover:text-white");
      for (const [node, text] of [[free, "Gratuits"], [plans, "Payants"]]) { node.type = "button"; node.textContent = text; node.className = tabClass(false); }
      head.append(search, free, plans);
      const list = d.createElement("div");
      list.className = "overflow-y-auto p-1";
      list.style.flex = "1 1 auto";
      list.style.minHeight = "0";
      list.style.maxHeight = "min(26rem, calc(100vh - 10rem))";
      list.style.overflowY = "auto";
      list.style.webkitOverflowScrolling = "touch";
      list.style.overscrollBehavior = "contain";
      const foot = d.createElement("div");
      foot.className = "flex flex-wrap items-center gap-1 border-t border-gray-100 px-3 py-2 dark:border-gray-800";
      foot.style.flexShrink = "0";
      foot.style.display = "none";
      modelMenu.append(head, list, foot);
      let mode = "plans", models = [], requestId = 0;
      const syncTabs = () => { free.className = tabClass(mode === "free"); plans.className = tabClass(mode === "plans"); };
      syncTabs();
      const render = () => {
        const query = search.value.trim().toLowerCase();
        const chosen = selectedModel(chat, activeHarness);
        const rows = models.filter(model => !query || (model.label + " " + model.id).toLowerCase().includes(query));
        const cur = models.find(m => m.id === chosen), efforts = cur?.efforts || [];
        foot.replaceChildren();
        foot.style.display = efforts.length ? "flex" : "none";
        if (efforts.length) {
          const label = d.createElement("span"); label.textContent = "Effort"; label.className = "mr-1 text-xs font-medium text-gray-500"; foot.append(label);
          const current = selectedEffort(chat, activeHarness);
          for (const [value, text, hint] of [["", "Auto", cur.defaultEffort ? "Défaut du fournisseur : " + cur.defaultEffort : "Défaut du fournisseur"], ...efforts.map(x => [x.effort, x.effort, x.description || ""])]) {
            const chip = d.createElement("button"); chip.type = "button"; chip.textContent = text; chip.title = hint; chip.setAttribute("aria-pressed", String(current === value));
            chip.className = "rounded-lg px-2 py-1 text-xs font-medium " + (current === value ? "bg-violet-500 text-white" : "text-gray-500 hover:bg-gray-100 hover:text-gray-900 dark:hover:bg-gray-800 dark:hover:text-white");
            chip.onclick = e => { e.preventDefault(); e.stopPropagation(); setEffort(chat, activeHarness, value); if (activeHarness === "claude") localStorage.removeItem(key(chat, activeHarness)); toast("Effort " + (value || "auto") + " : appliqué à la prochaine réponse."); render(); position(); window.__owvRefreshToolbar?.(); };
            foot.append(chip);
          }
        }
        list.replaceChildren(...rows.map(model => {
          const option = d.createElement("button"); option.type = "button";
          option.className = "flex w-full items-center gap-3 rounded-xl px-3 py-2 text-left hover:bg-gray-100 dark:hover:bg-gray-800";
          const body = d.createElement("span"); body.className = "min-w-0 flex-1";
          const title = d.createElement("span"); title.className = "block truncate text-sm font-medium"; title.textContent = model.label || model.id;
          const detail = d.createElement("span"); detail.className = "block truncate text-xs text-gray-500"; detail.textContent = model.description || model.id;
          body.append(title, detail); option.append(body);
          if (model.id === chosen) { const check = d.createElement("span"); check.textContent = "✓"; check.className = "text-sm text-violet-500"; option.append(check); }
          option.addEventListener("click", () => setSource(chat, activeHarness, model.source), true);
          option.addEventListener("click", e => { e.preventDefault(); e.stopPropagation(); setModel(chat, activeHarness, model.id); localStorage.removeItem(key(chat, activeHarness)); const value=native.querySelector("span.min-w-0") || native.querySelector(".inline-flex"); if(value)value.textContent=model.label || model.id; native.setAttribute('aria-label','Selected model: '+(model.label || model.id)); toast("Modèle sélectionné : la prochaine réponse ouvrira sa session dédiée."); const nextEfforts = (model.efforts || []).map(x => x.effort); if (selectedEffort(chat, activeHarness) && !nextEfforts.includes(selectedEffort(chat, activeHarness))) setEffort(chat, activeHarness, ""); window.__owvRefreshToolbar?.(); closeModels(); }, true);
          return option;
        }));
      };
      const load = async () => {
        const current=++requestId, source=mode==='plans'?'plan':'free';
        syncTabs();
        list.textContent = "Chargement…";
        const response=await json(source==='plan'?"/cockpit-sessions/v1/models?harness="+encodeURIComponent(activeHarness):"/cockpit-sessions/v1/catalog");
        if(current!==requestId)return;
        models=(response.models||[]).map(model=>({...model,source}));
        render();
        position();
      };
      free.onclick = e => { e.preventDefault(); mode = "free"; void load(); };
      plans.onclick = e => { e.preventDefault(); mode = "plans"; void load(); };
      search.oninput = render;
      modelMenu.style.visibility = "hidden"; modelMenu.style.display = "flex";
      const position = () => { const rect = native.getBoundingClientRect(), viewport=d.defaultView; modelMenu.style.left = Math.min(Math.max(8, rect.right - modelMenu.offsetWidth), viewport.innerWidth - modelMenu.offsetWidth - 8) + "px"; modelMenu.style.top = (rect.bottom + modelMenu.offsetHeight + 8 <= viewport.innerHeight ? rect.bottom + 8 : Math.max(8, rect.top - modelMenu.offsetHeight - 8)) + "px"; modelMenu.style.visibility = "visible"; };
      try { await load(); } catch (error) { list.textContent = "Catalogue indisponible"; position(); }
      if (d.defaultView.innerWidth >= 640) search.focus();
    };
    native.addEventListener("click", showModels, options);
    native.addEventListener("keydown", event => { if (event.key === "Enter" || event.key === " ") void showModels(event); }, options);
    d.body.append(modelMenu);
    // Shared behaviour for every floating menu: close on outside tap or Escape,
    // close (rather than drift) when the page moves, bottom sheet plus a close
    // button on narrow screens.
    const floating=[menu,connectionMenu,modelMenu];
    for(const m of floating)m.classList.add("owv-float");
    if(!d.getElementById("owv-float-css")){
      const st=d.createElement("style");st.id="owv-float-css";
      st.textContent='@media (max-width:640px){.owv-float{left:.5rem!important;right:.5rem!important;top:auto!important;bottom:.5rem!important;width:auto!important;max-width:none!important;max-height:70vh;max-height:min(70dvh,calc(100dvh - 5rem));overflow-y:auto}#owv-model-menu{overflow:hidden!important}}#owv-close{display:none;position:fixed;right:.5rem;z-index:10004;width:2.25rem;height:2.25rem;align-items:center;justify-content:center;border-radius:9999px;border:1px solid rgba(128,128,128,.3);background:var(--owv-panel-bg,#171717);color:inherit;box-shadow:0 4px 16px rgba(0,0,0,.4);font-size:1rem}';
      d.head.append(st);
    }
    const closeBtn=d.getElementById("owv-close")||d.createElement("button");
    closeBtn.id="owv-close";closeBtn.type="button";closeBtn.textContent="\u2715";closeBtn.setAttribute("aria-label","Fermer");closeBtn.title="Fermer";
    const closeAll=()=>{for(const m of floating)m.style.display="none";setOpen(null);syncClose();};
    const syncClose=()=>{
      const el=[...floating.filter(isFloatOpen),...(openMode()?[panelWrap]:[])][0],w=d.defaultView;
      if(!el||w.innerWidth>=640){closeBtn.style.display="none";return;}
      const bg=w.getComputedStyle(d.body).backgroundColor;closeBtn.style.setProperty("--owv-panel-bg",bg&&bg!=="rgba(0, 0, 0, 0)"?bg:"#171717");
      closeBtn.style.display="inline-flex";closeBtn.style.bottom=Math.min(w.innerHeight-44,w.innerHeight-el.getBoundingClientRect().top+8)+"px";
    };
    closeBtn.onclick=e=>{e.preventDefault();e.stopPropagation();closeAll();};
    if(!closeBtn.isConnected)d.body.append(closeBtn);
    const anyOpen=()=>floating.some(isFloatOpen)||!!openMode();
    d.addEventListener("pointerdown",e=>{
      if(!anyOpen())return;const t=e.target;
      if(floating.some(m=>m.contains(t))||panelWrap.contains(t)||[b,connection,native,execution,tbtn,abtn,closeBtn].some(x=>x.contains(t)))return;
      closeAll();
    },options);
    d.addEventListener("keydown",e=>{if(e.key==="Escape"&&anyOpen())closeAll();},options);
    let lastWidth=d.defaultView.innerWidth;
    d.defaultView.addEventListener("resize",()=>{const w=d.defaultView.innerWidth,changed=w!==lastWidth;lastWidth=w;if(changed&&!modelMenu.contains(d.activeElement))for(const m of floating)m.style.display="none";syncClose();},{signal:lifecycle.signal});
    d.addEventListener("scroll",e=>{if(floating.some(m=>m.contains(e.target))||panelWrap.contains(e.target))return;for(const m of floating)m.style.display="none";syncClose();},options);
    const mo=new d.defaultView.MutationObserver(syncClose);
    for(const m of floating)mo.observe(m,{attributes:true,attributeFilter:["style"]});
    mo.observe(panelWrap,{attributes:true,attributeFilter:["class"]});
    defaultListeners.add(label);
    if (!STANDALONE) d.addEventListener("keydown", (e) => {
      const input = e.target.closest?.("#chat-input");
      if (
        e.key === "Enter" && !e.shiftKey && !d.querySelector("[data-cli-commands-open]") && input && ["codex", "claude"].includes(harness(chat))
      ) {
        e.preventDefault();
        e.stopImmediatePropagation();
        run(f, input);
      }
    }, options);
    mounts.set(d,{chat,native,recoveryKey:key(chat,'codex'),bridgeReady:f.contentWindow?.owvHarnessChat?.version===1,dispose(){defaultListeners.delete(label);mo.disconnect();closeAccountDialog();lifecycle.abort();d.querySelectorAll("[data-owv-request-chat]").forEach(panel=>{if(panel.dataset.owvRequestChat===chat)panel.remove();});b.remove();connection.remove();execution.remove();menu.remove();connectionMenu.remove();modelMenu.remove();
      delete host.dataset.owvComposerControls;
      if(nativeText){if(nativeTextStyle===null)nativeText.removeAttribute('style');else if(nativeTextStyle!==undefined)nativeText.setAttribute('style',nativeTextStyle);}
      if(nativeTitle===null)native.removeAttribute('title');else native.setAttribute('title',nativeTitle);
      if(hostStyle===null)host.removeAttribute("style");else host.setAttribute("style",hostStyle);
      if(nativeStyle===null)native.removeAttribute("style");else native.setAttribute("style",nativeStyle);
      if(nativeLabel===null)native.removeAttribute("aria-label");else native.setAttribute("aria-label",nativeLabel);
      const value=native.querySelector('span.min-w-0')||native.querySelector('.inline-flex');if(value)value.textContent=originalModelLabel;
    }});
    void resumePending(f, chat);
  }
  function tick() {
    const frames = STANDALONE ? [NATIVE_RUNTIME.frame] : document.querySelectorAll("#panes iframe");
    frames.forEach((f) => {
      try {
        mount(f);
        window.__owvPlaceToolbar?.();
      } catch (error) { if(!window.__owvErrLogged){window.__owvErrLogged=1;console.error('[owv-harness]',error&&error.stack||error);} }
    });
  }
  const observer = new MutationObserver(tick);
  observer.observe(document.body, {
    childList: true,
    subtree: true,
  });
  const timer = setInterval(tick, 600);
  if (STANDALONE) NATIVE_RUNTIME.controls = {
    selected: chat => harness(chat),
    isRunning: chat => runningChats.has(chat),
    selection: chat => {const h=harness(chat);return {harness:h,model:selectedModel(chat,h),source:selectedSource(chat,h)};},
    promoteDraft(chat) {
      const prefixes=["owv:harness:","owv:connection:","owv:session:","owv:model:","owv:model-source:","owv:execution:"];
      const keys=Array.from({length:localStorage.length},(_,i)=>localStorage.key(i));
      const draft=window.__owvDraftId||"new";
      for(const old of keys)if(prefixes.some(prefix=>old?.startsWith(prefix))&&old.includes(":"+PROFILE+":"+draft)) {
        const next=old.replace(":"+draft,":"+chat);
        if(next!==old){localStorage.setItem(next,localStorage.getItem(old));localStorage.removeItem(old);}
      }
      if(!localStorage.getItem("owv:harness:"+PROFILE+":"+chat)) {
        const h=harness(chat);
        localStorage.setItem("owv:harness:"+PROFILE+":"+chat,h);
        const m=selectedModel(chat,h),s=selectedSource(chat,h);
        if(m&&!localStorage.getItem(modelKey(chat,h))) localStorage.setItem(modelKey(chat,h),m);
        if(s&&!localStorage.getItem(sourceKey(chat,h))) localStorage.setItem(sourceKey(chat,h),s);
      }
    },
    submit: (chat,prompt,accepted,files=[],reply={}) => run(NATIVE_RUNTIME.frame,{innerText:prompt,files,...reply,dispatchEvent(){accepted?.();}}),
    async interrupt(chat) {
      const active = activeRuns.get(chat);
      let pending = null;
      try { pending = JSON.parse(localStorage.getItem(pendingTurnKey(chat)) || "null"); } catch {}
      const sid = active?.sid || pending?.sid || localStorage.getItem(key(chat, harness(chat)));
      const turnId = active?.turnId || pending?.turnId || null;
      localStorage.removeItem(pendingTurnKey(chat));
      let serverResult = null;
      if (sid) {
        serverResult = await json("/cockpit-sessions/v1/sessions/"+encodeURIComponent(sid)+"/interrupt",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({turnId})}).catch(() => null);
      }
      if (active && !active.controller.signal.aborted) {
        active.controller.abort();
      }
      return serverResult || { ok: true };
    },
    dispose(){clearInterval(timer);observer.disconnect();disposeMount(document);}
  };
  tick();
const __oc = document.createElement("script");
__oc.src = window.owvNativeHarness ? "/harness/opencode-ui.js" : "/cockpit/opencode-ui.js?v=acp-20260927-2";
if (!window.owvNativeHarness) document.head.append(__oc);
(()=>{const runtime=document.currentScript?.__owvNativeRuntime || window.owvNativeHarness;if(runtime?.disposed)return;const script=document.createElement("script");script.__owvNativeRuntime=runtime;script.src=runtime?"/harness/commands-ui.js":"/cockpit/commands-ui.js?v=commands-20260927-4";script.onload=()=>script.remove();document.head.append(script);})();

})();
