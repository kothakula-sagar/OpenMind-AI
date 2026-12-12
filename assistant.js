import {configured,db,doc,getDoc,aiEndpoint} from "./firebase-client.js";
const $=id=>document.getElementById(id);
const slug=new URLSearchParams(location.search).get("company")||"";
let history=[];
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
  $("chat-form").querySelector("button[type=submit]").disabled=value;
  $("speak").disabled=value||!Recognition;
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
  if(meta&&!meta.failed)animateText(body,text);else body.textContent=text;
  $("messages").scrollTop=$("messages").scrollHeight;
}
function say(text){if(!synth||!window.SpeechSynthesisUtterance){$("voice-status").textContent="Speech playback unavailable. Turn off voice-only mode to read the answer.";$("voice-only").checked=false;$("interaction").classList.remove("voice-only");return;}synth.cancel();const u=new SpeechSynthesisUtterance(text);u.lang="en-IN";u.onstart=()=>{$("voice-status").textContent="Speaking…";};u.onend=()=>{$("voice-status").textContent="Ready";};u.onerror=()=>{$("voice-status").textContent="Playback interrupted or unavailable.";};synth.speak(u);}
async function ask(question,fromVoice=false){
  question=question.trim();if(!question||busy)return;
  if(question.length>500){$("voice-status").textContent="Please limit your question to 500 characters.";return;}
  finishTyping();setBusy(true);
  if(synth)synth.cancel();
  const token=++session;
  $("voice-status").textContent="Finding an answer…";
  add("You",question);
  const started=startPending(!!aiEndpoint);
  let answer="",source="Company knowledge",failed=false,requestController=null,timeout=null;
  try{
    const fallback=retrieve(question);
    answer=fallback||"I couldn't find that information in the company's published knowledge. Please contact the company for help.";
    if(aiEndpoint){
      requestController=new AbortController();controller=requestController;
      timeout=setTimeout(()=>requestController.abort(),25000);
      const r=await fetch(aiEndpoint.replace(/\/$/,"")+"/v1/groq/chat",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({company:slug,question,history:history.slice(-6)}),signal:requestController.signal});
      if(token!==session)return;
      if(r.status===409){$("mode-label").textContent="Knowledge retrieval · Groq not connected";}
      else{
        if(!r.ok)throw Error("Model unavailable");
        const data=await r.json();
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
      endPending();setBusy(false);
      if(!failed){history.push({role:"user",content:question.slice(0,1500)},{role:"assistant",content:answer.slice(0,1500)});history=history.slice(-6);}
      add("Assistant",answer,{ms,source,failed});
      $("voice-status").textContent="Ready";
      if(fromVoice||$("voice-only").checked){$("voice-status").textContent=(failed?"Request ended in ":"Responded in ")+elapsed(ms);say(answer);}
    }
  }
}
function stop(){
  session++;endPending();finishTyping();setBusy(false);
  if(recognition){const r=recognition;recognition=null;try{r.abort();}catch{}}
  if(controller){const c=controller;controller=null;c.abort();}
  if(synth)synth.cancel();
  $("voice-status").textContent="Stopped";
}
$("stop").onclick=stop;$("hear").onclick=()=>say(welcome);$("voice-only").onchange=()=>{finishTyping();$("interaction").classList.toggle("voice-only",$("voice-only").checked);};
$("chat-form").onsubmit=e=>{e.preventDefault();if(busy)return;const q=$("question").value;$("question").value="";ask(q);};
if(!Recognition)$("speak").disabled=true;if(!Recognition||!synth){$("voice-only").disabled=true;}
$("speak").onclick=()=>{if(!Recognition||busy||recognition)return;if(synth)synth.cancel();const r=new Recognition();recognition=r;r.lang="en-IN";r.continuous=false;r.interimResults=false;r.onresult=e=>{const q=e.results[0][0].transcript;ask(q,true);};r.onerror=e=>{$("voice-status").textContent="Speech recognition unavailable: "+e.error;};r.onend=()=>{if(recognition===r)recognition=null;if($("voice-status").textContent==="Listening…")$("voice-status").textContent="Ready";};try{r.start();$("voice-status").textContent="Listening…";}catch{recognition=null;$("voice-status").textContent="Microphone unavailable.";}};
async function start(){if(!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug)||slug.length<3||slug.length>48)throw Error("Invalid company link.");if(!configured)throw Error("Firebase is not configured yet. The project owner must connect the database.");const snap=await getDoc(doc(db,"assistants",slug));if(!snap.exists())throw Error("This company assistant is not published or no longer available.");const d=snap.data();if(typeof d.content!=="string")throw Error("Invalid published knowledge.");knowledge=d.content;welcome=d.welcome;companyName=d.name;$("name").textContent=d.name;$("welcome").textContent=welcome;document.title=d.name+" | OpenMind AI";if(new URLSearchParams(location.search).get("pretty")==="1"){try{window.history.replaceState(null,"",new URL(slug,new URL("./",location.href)));}catch{}}$("mode-label").textContent=aiEndpoint?"Model inference configured":"Knowledge retrieval preview";$("interaction").hidden=false;add("Assistant",welcome);if(!Recognition)$("voice-status").textContent="Microphone recognition is not supported in this browser. Use chat or Hear welcome.";}
start().catch(e=>{$("name").textContent="Assistant unavailable";$("status").textContent=e.message;$("status").dataset.error="true";$("mode-label").textContent="Unavailable";});window.addEventListener("pagehide",stop);
