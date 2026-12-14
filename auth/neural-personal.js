// Presentation only. Existing workspace-common.js owns every Firebase authentication action.
(()=>{
"use strict";
const $=id=>document.getElementById(id),entry=$("neural-entry"),login=$("login"),verify=$("verify"),form=$("login-form"),password=$("password"),email=$("email"),signin=$("neural-submit"),register=$("register"),reset=$("reset"),google=$("google-login"),reveal=$("neural-reveal"),workspace=$("workspace"),gate=$("neural-gate"),notice=$("notice");
let mode="signin",visible=true;
function conceal(){password.type="password";reveal.setAttribute("aria-pressed","false");reveal.setAttribute("aria-label","Show password");}
function changeMode(next,force=false){
 if(!["signin","register","reset"].includes(next)||(!force&&[signin,register,reset,google].some(b=>b.disabled)))return;
 mode=next;const recovering=mode==="reset",creating=mode==="register";
 conceal();password.value="";password.disabled=recovering;password.required=!recovering;password.autocomplete=creating?"new-password":"current-password";
 $("neural-password-row").hidden=recovering;$("neural-password-hint").hidden=!creating;
 signin.hidden=mode!=="signin";register.hidden=!creating;reset.hidden=!recovering;
 $("neural-social").hidden=recovering;$("neural-recovery").hidden=mode!=="signin";$("neural-back").hidden=mode==="signin";
 $("neural-signin-mode").setAttribute("aria-pressed",String(mode==="signin"));$("neural-register-mode").setAttribute("aria-pressed",String(creating));
 $("neural-title").textContent=creating?"Begin your universe.":recovering?"Find your way back.":"Welcome back.";
 $("neural-desc").textContent=creating?"Create an OpenMind account to get started.":recovering?"Enter your email to request a password reset link.":"Your personal universe is one step away.";
}
$("neural-signin-mode").addEventListener("click",()=>changeMode("signin"));
$("neural-register-mode").addEventListener("click",()=>changeMode("register"));
$("neural-recovery").addEventListener("click",()=>changeMode("reset"));
$("neural-back").addEventListener("click",()=>changeMode("signin"));
reveal.addEventListener("click",()=>{const show=password.type==="password";password.type=show?"text":"password";reveal.setAttribute("aria-pressed",String(show));reveal.setAttribute("aria-label",show?"Hide password":"Show password");});
// Capture Enter in alternate modes so it never invokes the existing sign-in handler.
form.addEventListener("submit",e=>{if(mode==="signin")return;e.preventDefault();e.stopImmediatePropagation();const action=mode==="register"?register:reset;if(!action.disabled)action.click();},true);
function pause(){entry.classList.toggle("neural-paused",document.hidden||!visible||entry.hidden);}
function sync(){entry.hidden=!workspace.hidden;gate.hidden=!login.hidden||!verify.hidden||!workspace.hidden;if(login.hidden&&mode!=="signin")changeMode("signin",true);if(login.hidden)conceal();$("neural-gate-copy").textContent=notice.dataset.error==="true"&&notice.textContent?"Workspace access could not be confirmed. Review the message above.":"Preparing your personal workspace.";pause();}
const observer=new MutationObserver(sync);for(const el of [login,verify,workspace])observer.observe(el,{attributes:true,attributeFilter:["hidden"]});observer.observe(notice,{attributes:true,attributeFilter:["data-error"],childList:true,characterData:true,subtree:true});
if("IntersectionObserver" in window)new IntersectionObserver(([item])=>{visible=item.isIntersecting;pause();}).observe(entry);
document.addEventListener("visibilitychange",pause);window.addEventListener("pagehide",()=>{conceal();entry.classList.add("neural-paused");});window.addEventListener("pageshow",pause);
sync();
})();