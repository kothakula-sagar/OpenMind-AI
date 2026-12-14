// Visual lifecycle only. portal.js remains the sole owner of authentication and onboarding.
(()=>{"use strict";const entry=document.getElementById("auth-view");if(!entry)return;let visible=true;
const pause=()=>entry.classList.toggle("quantum-paused",entry.hidden||document.hidden||!visible);
new MutationObserver(pause).observe(entry,{attributes:true,attributeFilter:["hidden"]});
if("IntersectionObserver" in window)new IntersectionObserver(([item])=>{visible=item.isIntersecting;pause();}).observe(entry);
document.addEventListener("visibilitychange",pause);window.addEventListener("pagehide",()=>entry.classList.add("quantum-paused"));window.addEventListener("pageshow",pause);pause();})();