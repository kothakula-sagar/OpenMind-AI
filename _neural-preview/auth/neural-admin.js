// Presentation only. Neither administrator authorization nor Firebase actions are implemented here.
(()=>{"use strict";const $=id=>document.getElementById(id),entry=$("command-entry"),login=$("login"),verify=$("verify"),workspace=$("workspace"),notice=$("notice"),gate=$("command-gate"),password=$("password"),reveal=$("command-reveal");
let visible=true;const conceal=()=>{password.type="password";reveal.setAttribute("aria-pressed","false");reveal.setAttribute("aria-label","Show password");};
const pause=()=>entry.classList.toggle("command-paused",entry.hidden||document.hidden||!visible);
function sync(){entry.hidden=!workspace.hidden;gate.hidden=!login.hidden||!verify.hidden||!workspace.hidden;
if(login.hidden)conceal();$("command-gate-copy").textContent=notice.dataset.error==="true"&&notice.textContent?"Administrator access could not be confirmed. Review the message above.":"Checking existing administrator authorization.";pause();}
reveal.addEventListener("click",()=>{const show=password.type==="password";password.type=show?"text":"password";reveal.setAttribute("aria-pressed",String(show));reveal.setAttribute("aria-label",show?"Hide password":"Show password");});
const observer=new MutationObserver(sync);for(const el of [login,verify,workspace])observer.observe(el,{attributes:true,attributeFilter:["hidden"]});observer.observe(notice,{attributes:true,attributeFilter:["data-error"],childList:true,characterData:true,subtree:true});
if("IntersectionObserver" in window)new IntersectionObserver(([item])=>{visible=item.isIntersecting;pause();}).observe(entry);
document.addEventListener("visibilitychange",pause);window.addEventListener("pagehide",()=>{conceal();entry.classList.add("command-paused");});window.addEventListener("pageshow",pause);sync();})();