// Presentation only. assistant.js owns customer authentication, company identity and chat.
(()=>{"use strict";const art=document.querySelector(".connect-art");if(!art)return;let visible=true;
const pause=()=>art.classList.toggle("connect-paused",document.hidden||!visible||!["login","verify"].includes(document.body.dataset.authView));
new MutationObserver(pause).observe(document.body,{attributes:true,attributeFilter:["data-auth-view"]});
if("IntersectionObserver" in window)new IntersectionObserver(([item])=>{visible=item.isIntersecting;pause();}).observe(art);
document.addEventListener("visibilitychange",pause);window.addEventListener("pagehide",()=>art.classList.add("connect-paused"));window.addEventListener("pageshow",pause);pause();})();