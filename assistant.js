import {readChatResponse} from "./modules/stream-protocol.js?v=1";
import {clearSignal,signalWriter} from "./modules/signal-ui.js?v=1";
import {configured,db,auth,doc,collection,getDoc,getDocs,setDoc,query,orderBy,limit,aiEndpoint,createUserWithEmailAndPassword,signInWithEmailAndPassword,signOut,onAuthStateChanged,sendEmailVerification,sendPasswordResetEmail,reload,getIdToken,GoogleAuthProvider,signInWithPopup} from "./firebase-client.js?v=chat05";
import {CLOUD_LIMIT,cacheKey,validMessage,mergeMessages,loadLocal,saveLocal,wireMessage,modelHistory} from "./chat-store.js?v=chat05";
const $=id=>document.getElementById(id);
const slug=new URLSearchParams(location.search).get("company")||"";
let history=[],activeChat=null,authEpoch=0,authMode="login",chatReady=false;
let knowledge="",welcome="",companyName="the company",busy=false,recognition=null,session=0,controller=null;
const synth=window.speechSynthesis,Recognition=window.SpeechRecognition||window.webkitSpeechRecognition;
const stopWords=new Set("the a an is are was were of to for in on at by and or how what where when who why can could do does did i me my you your we our it this that with please about tell know more get give have has would like some much".split(" "));
const aliases={pricing:"price",prices:"price",cost:"price",costs:"price",charge:"price",charges:"price",rates:"price",rate:"price",fee:"price",fees:"price",quotation:"quote",quotations:"quote",quotes:"quote",estimate:"quote",booking:"book",bookings:"book",reserve:"book",services:"service",offer:"service",offers:"service",provide:"service",provides:"service",shipping:"shipment",shipments:"shipment",tracking:"track",tracked:"track",phone:"contact",telephone:"contact",mobile:"contact",email:"email",mail:"email",cities:"city",locations:"city",areas:"city",application:"app",applications:"app",download:"download",international:"international",overseas:"international",support:"support",helpdesk:"support",tagline:"tagline",slogan:"tagline",delivery:"delivery",deliveries:"delivery"};
function normalize(text){return text.toLowerCase().replace(/[’']/g,"").replace(/\bfull[\s-]+truck[\s-]+load\b/g,"ftl").replace(/\bpart[\s-]+truck[\s-]+load\b/g,"ptl").replace(/\bnext[\s-]+day\b/g,"nextday").replace(/\be[\s-]?mail\b/g,"email");}
function words(text){return [...new Set((normalize(text).match(/[\p{L}\p{N}]+/gu)||[]).filter(w=>w.length>1&&!stopWords.has(w)).map(w=>aliases[w]||w))];}
function getFAQs(content){const matches=[...content.matchAll(/(?:^|\n)\s*(?:Q|Question)\s*:\s*([^\n]+)\n\s*(?:A|Answer)\s*:\s*([\s\S]*?)(?=\n\s*(?:Q|Question)\s*:|$)/gi)];return matches.map(m=>({question:m[1].trim(),answer:m[2].trim().split(/\n\s*#{1,6}\s+/)[0].trim()})).filter(x=>x.answer);}
function retrieve(question,content=knowledge,company=companyName){
  const q=normalize(question).trim().replace(/[?!.,]+$/g,"");
  const faqs=getFAQs(content);
  if(/^(hi|hello|hey|good morning|good afternoon|good evening)( there)?$/.test(q))return "Hello! I'm the "+company+" assistant. How can I help you today?";
  if(/^(thanks|thank you|many thanks|thank you so much|thanks a lot)$/.test(q))return "You're welcome! Let me know if you have another question.";
  const intro=/^(?:(?:can|could|may) i (?:know|learn|hear)(?: more)? about (?:you|your company|the company)|(?:can you )?(?:tell me|tell us)(?: more)? about (?:you|yourself|your company|the company)|(?:who|what) are you|(?:what|who) is your company|introduce yourself|about (?:you|your company|us)|(?:i want to |id like to )(?:know|learn)(?: more)? about (?:you|your company))$/.test(q);
  if(intro){
    const companyQ=normalize(company);
    const item=faqs.find(x=>{const t=normalize(x.question);return /^(what|who) is /.test(t)&&t.includes(companyQ);})||faqs.find(x=>/^(?:what is (?:your |the )?company|tell me about (?:your |the )?company|who are you|about us)\b/.test(normalize(x.question)));
    const services=faqs.find(x=>/\b(?:services|service)\b/.test(normalize(x.question))&&/\b(?:offer|provide)\b/.test(normalize(x.question)));
    if(item)return item.answer+(services&&services!==item?"\n\n"+services.answer:"");
    if(services)return "I'm the "+company+" assistant. "+services.answer;
    return "I'm the "+company+" assistant. I can help with information in the company's published knowledge. What would you like to know?";
  }
  const terms=words(question);
  if(!terms.length)return null;
  if(faqs.length){
    const ranked=faqs.map(x=>{const qt=new Set(words(x.question)),at=new Set(words(x.answer));const exact=normalize(x.question).replace(/[?!.,]+$/g,"")===q;
      const hits=terms.filter(t=>qt.has(t));const answerHits=terms.filter(t=>at.has(t)&&!qt.has(t));
      return {...x,hits,score:(exact?100:0)+hits.length*4+answerHits.length*.4+hits.length/Math.max(qt.size,1)};}).filter(x=>x.hits.length>0).sort((a,b)=>b.score-a.score);
    if(!ranked.length)return null;
    const requested=terms.filter(t=>t==="ftl"||t==="ptl");
    if(requested.length){
      const selected=requested.map(t=>ranked.find(x=>words(x.question).includes(t)&&(!terms.includes("price")||words(x.question).includes("price")))).filter(Boolean);
      if(selected.length===requested.length)return [...new Set(selected.map(x=>x.answer))].join("\n\n");
      return null;
    }
    const top=ranked[0],next=ranked[1];
    if(terms.includes("price")&&next&&top.hits.length===1&&next.hits.length===1&&top.hits[0]==="price"&&next.hits[0]==="price")return "Which service would you like pricing for?";
    return top.answer;
  }
  const sections=content.split(/\n\s*\n/).flatMap(p=>p.length<=1000?[p]:p.split(/\n|(?<=[.!?])\s+/)).map(p=>p.trim()).filter(Boolean);
  const ranked=sections.map(p=>{const tokens=new Set(words(p));return {p,score:terms.filter(t=>tokens.has(t)).length};}).filter(x=>x.score>0).sort((a,b)=>b.score-a.score);
  return ranked.length?ranked[0].p.slice(0,1000):null;
}
function elapsed(ms){
  const seconds=Math.max(0,ms/1000);
  if(seconds<60)return seconds.toFixed(1)+"s";
  const total=Math.floor(seconds);
  return Math.floor(total/60)+"m "+String(total%60).padStart(2,"0")+"s";
}
function waitingMessage(ms,remote){
  if(ms>=12000)return "Still working on your request…";
  if(ms>=6500)return "Waiting for your response…";
  if(ms>=3000)return remote?"AI response is being requested…":"Preparing your answer…";
  return remote?"Requesting an AI response…":"Checking company knowledge…";
}
let pending=null,typing=null;
function setBusy(value){
  busy=value;
  $("interaction").classList.toggle("is-thinking",value);
  $("chat-form").querySelector("button[type=submit]").disabled=value||!chatReady;
  $("speak").disabled=value||!chatReady||!Recognition;
  $("hear").disabled=value;
}
function startPending(remote){
  endPending();
  const started=performance.now();
  const p={started,remote,timer:null,last:""};
  pending=p;
  $("thinking").hidden=false;
  function update(){
    if(pending!==p)return;
    const ms=performance.now()-started;
    $("thinking-time").textContent=elapsed(ms);
    const next=waitingMessage(ms,remote);
    if(next!==p.last){$("thinking-text").textContent=next;p.last=next;}
  }
  update();p.timer=setInterval(update,100);
  return started;
}
function endPending(){
  if(pending){clearInterval(pending.timer);pending=null;}
  $("thinking").hidden=true;
}
function finishTyping(){
  if(!typing)return;
  const t=typing;typing=null;cancelAnimationFrame(t.frame);
  t.body.textContent=t.text;t.body.removeAttribute("aria-hidden");
  $("messages").scrollTop=$("messages").scrollHeight;
}
function animateText(body,text){
  finishTyping();
  if(document.hidden||$("voice-only").checked||window.matchMedia("(prefers-reduced-motion: reduce)").matches||text.length<12){body.textContent=text;return;}
  const chars=Array.from(text),duration=Math.min(1400,Math.max(180,chars.length*9));
  const t={body,text,frame:0,start:performance.now()};typing=t;
  body.setAttribute("aria-hidden","true");
  function render(now){
    if(typing!==t)return;
    const n=Math.min(chars.length,Math.max(1,Math.ceil(chars.length*(now-t.start)/duration)));
    body.textContent=chars.slice(0,n).join("");
    const log=$("messages");log.scrollTop=log.scrollHeight;
    if(n===chars.length){finishTyping();return;}
    t.frame=requestAnimationFrame(render);
  }
  t.frame=requestAnimationFrame(render);
}
function add(role,text,meta=null){
  finishTyping();
  const el=document.createElement("div"),label=document.createElement("small"),body=document.createElement("div");
  el.className="bubble "+(role==="You"?"user":"");label.textContent=role;
  el.append(label,body);
  if(meta){
    const foot=document.createElement("div");foot.className="response-meta";
    foot.textContent=(meta.failed?"Request ended in ": "Responded in ")+elapsed(meta.ms)+" · "+meta.source;
    el.append(foot);
  }
  $("messages").append(el);
  if(meta&&!meta.failed&&!meta.restored)animateText(body,text);else body.textContent=text;
  $("messages").scrollTop=$("messages").scrollHeight;
}
function say(text){if(!synth||!window.SpeechSynthesisUtterance){$("voice-status").textContent="Speech playback unavailable. Turn off voice-only mode to read the answer.";$("voice-only").checked=false;$("interaction").classList.remove("voice-only");return;}synth.cancel();const u=new SpeechSynthesisUtterance(text);u.lang="en-IN";u.onstart=()=>{$("voice-status").textContent="Speaking…";};u.onend=()=>{$("voice-status").textContent="Ready";};u.onerror=()=>{$("voice-status").textContent="Playback interrupted or unavailable.";};synth.speak(u);}
async function ask(question,fromVoice=false){
  question=question.trim();if(!question||busy||!chatReady||!activeChat||auth.currentUser?.uid!==activeChat.uid)return;
  if(question.length>500){$("voice-status").textContent="Please limit your question to 500 characters.";return;}
  finishTyping();clearSignal();setBusy(true);
  if(synth)synth.cancel();
  const token=++session,ctx=activeChat;
  const priorHistory=modelHistory(ctx.messages);
  $("voice-status").textContent="Finding an answer…";
  add("You",question);
  appendSaved(ctx,"user",question);
  const started=startPending(!!aiEndpoint);
  let answer="",source="Company knowledge",failed=false,streamed=false,requestController=null,timeout=null;
  try{
    const fallback=retrieve(question);
    answer=fallback||"I couldn't find that information in the company's published knowledge. Please contact the company for help.";
    if(aiEndpoint){
      requestController=new AbortController();controller=requestController;
      timeout=setTimeout(()=>requestController.abort(),50000);
      const idToken=await getIdToken(auth.currentUser);
      if(token!==session||activeChat!==ctx)return;
      const r=await fetch(aiEndpoint.replace(/\/$/,"")+"/v1/groq/chat",{method:"POST",headers:{"Content-Type":"application/json","Authorization":"Bearer "+idToken},body:JSON.stringify({company:slug,customerUid:ctx.uid,question,history:priorHistory,stream:true}),signal:requestController.signal});
      if(token!==session)return;
      if(r.status===409){$("mode-label").textContent="Knowledge retrieval · Groq not connected";}
      else{
        const show=signalWriter(started,()=>token===session&&activeChat===ctx&&!requestController.signal.aborted);
        const data=await readChatResponse(r,text=>{endPending();show(text);});
        streamed=data.streamed===true;
        if(token!==session)return;
        if(typeof data.answer!=="string"||!data.answer.trim())throw Error("Empty answer");
        answer=data.answer.slice(0,4000);source="Groq AI";$("mode-label").textContent="Groq · "+data.model;
      }
    }
  }catch(e){
    if(token!==session)return;
    failed=true;source=aiEndpoint?"AI service unavailable":"Knowledge retrieval unavailable";
    if(aiEndpoint)$("mode-label").textContent="Groq unavailable";
    answer="The company AI service is temporarily unavailable. "+(e.name==="AbortError"?"Please try again.":"Please try again or contact the company.");
  }finally{
    if(timeout!==null)clearTimeout(timeout);
    if(controller===requestController)controller=null;
    if(token===session){
      const ms=performance.now()-started;
      endPending();clearSignal();setBusy(false);
      appendSaved(ctx,"assistant",answer,{ms,source,failed});
      add("Assistant",answer,{ms,source,failed,restored:streamed});
      $("voice-status").textContent="Ready";
      if(fromVoice||$("voice-only").checked){$("voice-status").textContent=(failed?"Request ended in ":"Responded in ")+elapsed(ms);say(answer);}
    }
  }
}
function stop(){
  session++;endPending();clearSignal();finishTyping();setBusy(false);
  if(recognition){const r=recognition;recognition=null;try{r.abort();}catch{}}
  if(controller){const c=controller;controller=null;c.abort();}
  if(synth)synth.cancel();
  $("voice-status").textContent="Stopped";
}
$("stop").onclick=stop;$("hear").onclick=()=>say(welcome);$("voice-only").onchange=()=>{finishTyping();$("interaction").classList.toggle("voice-only",$("voice-only").checked);};
$("chat-form").onsubmit=e=>{e.preventDefault();if(busy)return;const q=$("question").value;$("question").value="";ask(q);};
if(!Recognition)$("speak").disabled=true;if(!Recognition||!synth){$("voice-only").disabled=true;}
$("speak").onclick=()=>{if(!Recognition||busy||recognition||!chatReady)return;if(synth)synth.cancel();const r=new Recognition();recognition=r;r.lang="en-IN";r.continuous=false;r.interimResults=false;r.onresult=e=>{if(recognition!==r||!chatReady)return;const q=e.results[0][0].transcript;ask(q,true);};r.onerror=e=>{$("voice-status").textContent="Speech recognition unavailable: "+e.error;};r.onend=()=>{if(recognition===r)recognition=null;if($("voice-status").textContent==="Listening…")$("voice-status").textContent="Ready";};try{r.start();$("voice-status").textContent="Listening…";}catch{recognition=null;$("voice-status").textContent="Microphone unavailable.";}};
function notice(text,error=false){$("status").textContent=text;$("status").dataset.error=String(error);}
function syncLabel(ctx,text){if(activeChat===ctx)$("chat-sync").textContent=text;}
function storageFor(){try{return window.localStorage;}catch{return null;}}
function persist(ctx){
  const storage=storageFor();
  ctx.localOK=!!storage&&saveLocal(storage,ctx.key,ctx.messages);
}
function restore(ctx){
  finishTyping();$("messages").replaceChildren();
  if(welcome)add("Assistant",welcome);
  for(const m of ctx.messages)add(m.role==="user"?"You":"Assistant",m.content,m.role==="assistant"?{ms:m.elapsedMs,source:m.source,failed:m.failed,restored:true}:null);
  history=modelHistory(ctx.messages);
}
function active(ctx){return activeChat===ctx&&auth.currentUser?.uid===ctx.uid&&auth.currentUser.emailVerified;}
function messageCollection(ctx){return collection(db,"customer_chats",ctx.uid,"companies",slug,"messages");}
function syncChat(ctx,pull=false){
  // Serialize cloud reads/writes per account. UUIDs and identical-write rules make retries safe.
  ctx.queue=ctx.queue.catch(()=>{}).then(async()=>{
    if(!active(ctx)||!ctx.access)return;
    syncLabel(ctx,pull?"Synchronizing cloud history…":"Saving chat…");
    try{
      if(pull){
        const snap=await getDocs(query(messageCollection(ctx),orderBy("createdAtMs","desc"),limit(CLOUD_LIMIT)));
        if(!active(ctx))return;
        const remote=snap.docs.map(d=>({...d.data(),id:d.id}));
        ctx.messages=mergeMessages(ctx.messages,remote);persist(ctx);
        if(!busy&&!typing)restore(ctx);
      }
      for(const m of ctx.messages.filter(m=>m.pending)){
        if(!active(ctx))return;
        await setDoc(doc(messageCollection(ctx),m.id),wireMessage(m));
        if(!active(ctx))return;
        // Do not overwrite messages appended while the write was in flight.
        ctx.messages=ctx.messages.map(x=>x.id===m.id?{...x,pending:false}:x);
        persist(ctx);
      }
      const remaining=ctx.messages.filter(m=>m.pending).length;
      syncLabel(ctx,remaining?remaining+" message(s) waiting to sync.":ctx.localOK?"Chat saved on this device and in Firestore.":"Chat saved in Firestore; local browser storage is unavailable.");
    }catch(e){
      syncLabel(ctx,(ctx.localOK?"Local history available. ":"Local storage unavailable. ")+"Cloud sync failed ("+(e.code||"network error")+"). Use Sync chat history to retry.");
    }
  });
  return ctx.queue;
}
function appendSaved(ctx,role,content,meta=null){
  if(!active(ctx))return;
  const latest=ctx.messages.at(-1)?.createdAtMs||0;
  const m={id:crypto.randomUUID(),role,content,createdAtMs:Math.max(Date.now(),latest+1),elapsedMs:meta?Math.min(300000,Math.max(0,Math.round(meta.ms))):0,source:meta?.source||"",failed:!!meta?.failed,pending:true};
  if(!validMessage(m)){syncLabel(ctx,"This message could not be saved.");return;}
  ctx.messages=mergeMessages([...ctx.messages,m],[]);persist(ctx);history=modelHistory(ctx.messages);
  syncChat(ctx);
}
function displayCompanyName(){return slug.split("-").filter(Boolean).map(w=>w.charAt(0).toUpperCase()+w.slice(1)).join(" ");}
function resetPasswordVisibility(){const input=$("customer-password"),button=$("customer-password-toggle");input.type="password";button.setAttribute("aria-label","Show password");button.setAttribute("aria-pressed","false");}
function setAuthMode(mode){authMode=mode;const login=mode==="login";$("customer-auth-submit").textContent=login?"Sign in":"Create account";$("auth-title").textContent=login?"Welcome back":"Create your account";$("auth-description").textContent=login?"Sign in to continue your conversation.":"Start chatting with your company assistant."; $("customer-password").autocomplete=login?"current-password":"new-password";$("customer-password").placeholder=login?"Enter your password":"At least 6 characters";$("customer-reset").hidden=!login;$("customer-login-mode").classList.toggle("primary",login);$("customer-register-mode").classList.toggle("primary",!login);$("customer-login-mode").setAttribute("aria-pressed",String(login));$("customer-register-mode").setAttribute("aria-pressed",String(!login));resetPasswordVisibility();}
$("customer-password-toggle").onclick=()=>{const input=$("customer-password"),button=$("customer-password-toggle"),show=input.type==="password";input.type=show?"text":"password";button.setAttribute("aria-label",show?"Hide password":"Show password");button.setAttribute("aria-pressed",String(show));};
function authError(e){const code=e?.code||"";if(code.includes("email-already-in-use"))return "This email already has an account. Sign in instead.";if(code.includes("invalid-credential")||code.includes("wrong-password"))return "Sign-in failed. Check your email and password.";if(code.includes("popup"))return "Google sign-in popup did not complete. Try again or sign in with email.";return code?("Account request failed: "+code):"Account request failed. Try again.";}
function action(fn){return async e=>{e?.preventDefault();const target=e?.currentTarget;const controls=target?.tagName==="FORM"?[...target.querySelectorAll("button")]:target?[target]:[];controls.forEach(x=>x.disabled=true);try{await fn();}catch(err){notice(authError(err),true);}finally{controls.forEach(x=>x.disabled=false);}};}
$("customer-login-mode").onclick=()=>setAuthMode("login");
$("customer-register-mode").onclick=()=>setAuthMode("register");
$("customer-auth-form").onsubmit=action(async()=>{const email=$("customer-email").value.trim(),password=$("customer-password").value;notice("");if(authMode==="register"){const result=await createUserWithEmailAndPassword(auth,email,password);await sendEmailVerification(result.user);notice("Verification email sent.");}else await signInWithEmailAndPassword(auth,email,password);$("customer-password").value="";});
$("customer-google").onclick=action(async()=>{notice("");await signInWithPopup(auth,new GoogleAuthProvider());});
$("customer-reset").onclick=action(async()=>{const email=$("customer-email");if(!email.reportValidity())return;await sendPasswordResetEmail(auth,email.value.trim());notice("If the account exists, a password reset email has been requested.");});
$("customer-verified").onclick=action(async()=>{const u=auth.currentUser;if(!u)return;await reload(u);await getIdToken(u,true);await enter(u);});
$("customer-resend").onclick=action(async()=>{if(auth.currentUser){await sendEmailVerification(auth.currentUser);notice("Verification email sent.");}});
$("customer-verify-out").onclick=action(()=>signOut(auth));
$("customer-logout").onclick=action(()=>signOut(auth));
$("chat-forget-local").onclick=action(async()=>{const ctx=activeChat;if(!ctx)return;if(ctx.messages.some(m=>m.pending)&&!confirm("Some messages are not synced. Removing the local copy may lose those messages. Continue?"))return;ctx.access=false;chatReady=false;try{storageFor()?.removeItem(ctx.key);}catch{}await signOut(auth);});
$("chat-sync-now").onclick=action(async()=>{const ctx=activeChat;if(!ctx||busy)return;if(!ctx.access){await enter(auth.currentUser);return;}await syncChat(ctx,true);if(active(ctx)&&!busy)restore(ctx);});
window.addEventListener("online",()=>{const ctx=activeChat;if(ctx&&ctx.access)syncChat(ctx);});
async function enter(u){
  const tick=++authEpoch;
  chatReady=false;stop();activeChat=null;history=[];knowledge="";welcome="";
  $("messages").replaceChildren();$("question").value="";$("customer-password").value="";
  $("interaction").hidden=true;$("customer-login").hidden=true;$("customer-verify").hidden=true;$("customer-account").hidden=true;
  $("customer-identity").textContent="";$("name").textContent=displayCompanyName();$("welcome").textContent="";$("mode-label").textContent="Sign in required";notice("");
  if(!u){document.body.dataset.authView="login";setAuthMode("login");$("customer-login").hidden=false;return;}
  if(!u.emailVerified){document.body.dataset.authView="verify";resetPasswordVisibility();$("customer-verify").hidden=false;return;}
  document.body.dataset.authView="chat";resetPasswordVisibility();
  const ctx={uid:u.uid,key:cacheKey(u.uid,slug),messages:[],queue:Promise.resolve(),access:false,localOK:false};
  activeChat=ctx;
  const storage=storageFor();ctx.messages=storage?loadLocal(storage,ctx.key):[];ctx.localOK=!!storage;
  $("customer-account").hidden=false;$("customer-identity").textContent=u.email||"Signed in";
  $("interaction").hidden=false;setBusy(false);restore(ctx);
  syncLabel(ctx,ctx.messages.length?"Loaded local conversation · checking cloud…":"No local conversation · checking Firestore…");
  try{
    const snap=await getDoc(doc(db,"assistants",slug));
    if(tick!==authEpoch||!active(ctx))return;
    if(!snap.exists())throw Error("This company assistant is not published or no longer available.");
    const d=snap.data();if(typeof d.content!=="string")throw Error("Invalid company knowledge.");
    knowledge=d.content;welcome=d.welcome;companyName=d.name;
    $("name").textContent=d.name;$("welcome").textContent=welcome;document.title=d.name+" | OpenMind AI";
    $("mode-label").textContent=aiEndpoint?"Model inference configured":"Knowledge retrieval preview";
    restore(ctx);
    // The Worker uses this document to verify the Firebase ID token and company/customer path.
    await setDoc(doc(db,"customer_chats",ctx.uid,"companies",slug),{uid:ctx.uid,company:slug});
    if(tick!==authEpoch||!active(ctx))return;
    ctx.access=true;
    await syncChat(ctx,true);
    if(tick!==authEpoch||!active(ctx))return;
    chatReady=true;setBusy(false);$("voice-status").textContent=Recognition?"Ready":"Microphone recognition is not supported in this browser. Use chat or Hear welcome.";
  }catch(e){if(tick!==authEpoch||!active(ctx))return;notice("Chat access could not be confirmed. "+(e.code||e.message||"Try again."),true);syncLabel(ctx,"Saved local messages remain visible. Use Sync chat history to retry. Sending is disabled until access is confirmed.");}
}
function start(){
  if(!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug)||slug.length<3||slug.length>48)throw Error("Invalid company link.");
  if(!configured)throw Error("Firebase is not configured yet.");
  if(new URLSearchParams(location.search).get("pretty")==="1"){try{window.history.replaceState(null,"",new URL(slug,new URL("./",location.href)));}catch{}}
  $("name").textContent=displayCompanyName();
  onAuthStateChanged(auth,u=>enter(u).catch(e=>notice(authError(e),true)));
}
try{start();}catch(e){$("name").textContent="Assistant unavailable";notice(e.message,true);$("mode-label").textContent="Unavailable";}
window.addEventListener("pagehide",stop);
