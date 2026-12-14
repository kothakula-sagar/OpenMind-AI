import {auth,onAuthStateChanged,getIdToken,aiEndpoint} from "../firebase-client.js";
import {googleClientId} from "./oauth-config.js?v=1";
import {authorize,loadIntegration,scopes} from "./integrations.js?v=1";
const $=id=>document.getElementById(id);
const controls=[...document.querySelectorAll("[data-kind]")];
let epoch=0,controller=null,user=null,admin=false,busy=false;
let adminVersion=0,adminController=null;
const isTester=u=>u?.emailVerified===true&&u.email?.toLowerCase()==="sagar.abragroup@gmail.com";
function status(t){$("status").textContent=t;}
function update(){for(const b of controls)b.disabled=!isTester(user)||busy||(b.dataset.kind==="gsc"&&!admin);}
function clear(){epoch++;controller?.abort();controller=null;busy=false;$("results").replaceChildren();$("result-title").textContent="No data displayed";$("result-detail").textContent="";update();}
function node(tag,value){const el=document.createElement(tag);el.textContent=String(value??"—");return el;}
function table(parent,headers,rows,empty="No records returned. The API request succeeded."){
 if(!rows.length){parent.append(node("p",empty));return;}
 const wrap=node("div","");wrap.className="table-wrap";
 const t=node("table",""),head=node("thead",""),tr=node("tr","");
 for(const h of headers){const th=node("th",h);th.scope="col";tr.append(th);}head.append(tr);t.append(head);
 const body=node("tbody","");for(const row of rows){const tr=node("tr","");for(const value of row)tr.append(node("td",value));body.append(tr);}t.append(body);wrap.append(t);parent.append(wrap);
}
function resetAdmin(){adminVersion++;adminController?.abort();adminController=null;admin=false;}
async function checkAdmin(u){
 resetAdmin();const version=adminVersion,request=new AbortController();adminController=request;
 const valid=()=>version===adminVersion&&user===u;
 update();$("admin-state").textContent="Checking existing admin permission…";
 let timer;try{
  const task=(async()=>{const token=await getIdToken(u);if(request.signal.aborted)throw Error("Cancelled");return fetch(aiEndpoint.replace(/\/$/,"")+"/v1/admin/access/"+encodeURIComponent(u.uid),{headers:{Authorization:"Bearer "+token},cache:"no-store",redirect:"error",signal:request.signal});})();
  const timeout=new Promise((_,reject)=>{timer=setTimeout(()=>{request.abort();reject(Error("Admin check timed out"));},15000);});
  const res=await Promise.race([task,timeout]);
  if(!valid())return;
  admin=res.ok;$("admin-state").textContent=admin?"Admin access confirmed.":res.status===403?"Admin access denied (HTTP 403). Check your OpenMind admin role.":"Admin check failed (HTTP "+res.status+").";
 }catch(e){if(valid())$("admin-state").textContent=e?.message==="Admin check timed out"?"Admin access check timed out. Retry using Check admin access.":"Admin access check unavailable. Retry using Check admin access.";}
 finally{clearTimeout(timer);if(valid()){adminController=null;update();}}
}
if(auth)onAuthStateChanged(auth,u=>{resetAdmin();clear();user=u;update();$("account").textContent=isTester(u)?"Verified test account · "+u.email:"Sign in using the authorized verified OpenMind test account in the existing Personal AI page, then reload this lab.";status(isTester(u)?"Choose an integration.":"Waiting for authorized test account.");$("admin-state").textContent="Admin access not checked.";if(isTester(u))void checkAdmin(u);});
else status("Existing Firebase configuration is unavailable.");
$("check-admin").addEventListener("click",()=>{if(isTester(user)&&!busy)void checkAdmin(user);});
$("clear").addEventListener("click",()=>{clear();status("Session results cleared. Google consent can be revoked in your Google Account.");});
for(const b of controls)b.addEventListener("click",async()=>{
 const kind=b.dataset.kind;if(!isTester(user)||busy||(kind==="gsc"&&!admin)||!Object.hasOwn(scopes,kind))return;
 clear();busy=true;update();const tick=epoch,owner=user,request=new AbortController();controller=request;
 status("Opening Google authorization for "+b.textContent.trim()+"…");
 try{const token=await authorize(window.google?.accounts?.oauth2,googleClientId,kind);if(tick!==epoch||user!==owner||request.signal.aborted)return;status("Reading live data directly from Google…");const d=await loadIntegration(kind,token,request.signal);if(tick!==epoch||user!==owner||request.signal.aborted)return;
 $("result-title").textContent=b.textContent.trim();$("result-detail").textContent=d.detail||"Limited read-only preview";
 table($("results"),d.headers,d.rows,kind==="gsc"?"No finalized search data for this period. API request succeeded.":undefined);
 for(const section of d.sections||[]){$("results").append(node("h3",section.title));table($("results"),section.headers,section.rows,section.empty);}
 status("Success — live Google API response received. Results are not saved.");
 }catch(e){if(tick===epoch&&user===owner&&!request.signal.aborted)status(e?.message||"Request failed.");}
 finally{if(tick===epoch){controller=null;busy=false;update();}}
});
window.addEventListener("pagehide",()=>{resetAdmin();clear();});
update();
