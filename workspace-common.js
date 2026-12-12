import {readChatResponse} from "./modules/stream-protocol.js?v=1";
import {auth,configured,getIdToken,onAuthStateChanged,createUserWithEmailAndPassword,signInWithEmailAndPassword,signInWithPopup,GoogleAuthProvider,signOut,sendEmailVerification,sendPasswordResetEmail,reload,aiEndpoint} from "./firebase-client.js";
import {googleClientId} from "./oauth-config.js";
export const $=id=>document.getElementById(id);
export function notice(message,error=false){$("notice").textContent=message;$("notice").dataset.error=String(error);}
export function guard(fn){return async e=>{e?.preventDefault();const target=e?.currentTarget;const buttons=target?.tagName==="FORM"?[...target.querySelectorAll("button")]:target?[target]:[];buttons.forEach(b=>b.disabled=true);try{await fn(e);}catch(err){notice(err?.message||"Request failed.",true);}finally{buttons.forEach(b=>b.disabled=false);}};}
export function bindAuth(enter,clear){
 if(!configured){notice("Firebase configuration required.",true);return;}
 let epoch=0;
 const handle=async u=>{const tick=++epoch;clear();$("workspace").hidden=true;$("login").hidden=!!u;$("verify").hidden=!u||u.emailVerified;$("logout").hidden=!u;$("password").value="";notice("");if(u?.emailVerified){try{await enter(u,()=>tick===epoch&&auth.currentUser?.uid===u.uid);}catch(e){if(tick===epoch)notice(e.message,true);}}};
 $("login-form").onsubmit=guard(()=>signInWithEmailAndPassword(auth,$("email").value.trim(),$("password").value));
 $("google-login").onclick=guard(()=>signInWithPopup(auth,new GoogleAuthProvider()));
 if($("register"))$("register").onclick=guard(async()=>{if(!$("login-form").reportValidity())return;const r=await createUserWithEmailAndPassword(auth,$("email").value.trim(),$("password").value);await sendEmailVerification(r.user);notice("Verification email sent.");});
 $("reset").onclick=guard(async()=>{if(!$("email").reportValidity())return;await sendPasswordResetEmail(auth,$("email").value.trim());notice("Password reset requested.");});
 $("verified").onclick=guard(async()=>{if(!auth.currentUser)return;await reload(auth.currentUser);await getIdToken(auth.currentUser,true);await handle(auth.currentUser);});
 $("resend").onclick=guard(()=>sendEmailVerification(auth.currentUser));
 $("logout").onclick=guard(()=>signOut(auth));
 onAuthStateChanged(auth,handle);
}
export async function api(path,method="GET",payload,signal){if(!auth.currentUser||!aiEndpoint)throw Error("Sign in and configure backend first.");const token=await getIdToken(auth.currentUser);const r=await fetch(aiEndpoint.replace(/\/$/,"")+path,{method,headers:{Authorization:"Bearer "+token,"Content-Type":"application/json"},cache:"no-store",signal,...(payload===undefined?{}:{body:JSON.stringify(payload)})});const d=await r.json().catch(()=>({}));if(!r.ok)throw Error(d.detail||"Backend request failed.");return d;}
export async function streamApi(path,payload,signal,onDelta){if(!auth.currentUser||!aiEndpoint)throw Error("Sign in and configure backend first.");const token=await getIdToken(auth.currentUser);const response=await fetch(aiEndpoint.replace(/\/$/,"")+path,{method:"POST",headers:{Authorization:"Bearer "+token,"Content-Type":"application/json"},cache:"no-store",signal,body:JSON.stringify({...payload,stream:true})});return readChatResponse(response,onDelta);}
export function googleToken(scope){if(!googleClientId)throw Error("Google OAuth client ID is not configured. See PERSONAL_ADMIN_SETUP.md.");if(!window.google?.accounts?.oauth2)throw Error("Google authorization library not ready.");return new Promise((resolve,reject)=>{const c=google.accounts.oauth2.initTokenClient({client_id:googleClientId,scope,include_granted_scopes:false,callback:r=>{if(r.error||!r.access_token||!google.accounts.oauth2.hasGrantedAllScopes(r,scope))reject(Error("Google permission was not granted."));else resolve(r.access_token);},error_callback:()=>reject(Error("Google authorization window did not complete."))});c.requestAccessToken({prompt:"select_account"});});}
export async function googleFetch(url,token,payload){const r=await fetch(url,{method:payload?"POST":"GET",headers:{Authorization:"Bearer "+token,...(payload?{"Content-Type":"application/json"}:{})},...(payload?{body:JSON.stringify(payload)}:{})});const d=await r.json().catch(()=>({}));if(!r.ok)throw Error("Google API returned "+r.status+". Check permissions, enabled APIs or reconnect.");return d;}
export function node(tag,value){const e=document.createElement(tag);e.textContent=String(value??"");return e;}
