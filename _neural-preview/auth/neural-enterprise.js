// Presentation only: read draft sizes and actual status text. No save, publish, network or auth operations.
(()=>{"use strict";const $=id=>document.getElementById(id),dash=$("dashboard"),hero=dash.querySelector(".qe-hero"),links=[...dash.querySelectorAll(".qe-nav-link")],drafts=[["doc-text","qe-private-size","qe-private-bar"],["public-text","qe-public-size","qe-public-bar"]];let visible=true;
const pause=()=>dash.classList.toggle("qe-paused",dash.hidden||document.hidden||!visible);
function meter([id,out,bar]){const bytes=new TextEncoder().encode($(id).value.trim()).length;$(out).textContent=bytes.toLocaleString("en-US")+" / 100,000 bytes";$(out).parentElement.dataset.over=String(bytes>100000);$(bar).style.width=Math.min(bytes/1000,100)+"%";}
function refresh(){if(dash.hidden)return;drafts.forEach(meter);const pub=$("publication-state"),model=$("groq-state");pub.dataset.qeState=pub.textContent==="Published"?"published":"other";model.dataset.qeState=model.textContent.startsWith("Connected ·")?"connected":"other";}
function navState(){for(const a of links){if(a.getAttribute("href")===location.hash)a.setAttribute("aria-current","location");else a.removeAttribute("aria-current");}}
for(const d of drafts)$(d[0]).addEventListener("input",refresh);
dash.addEventListener("reset",()=>queueMicrotask(refresh));dash.addEventListener("click",()=>queueMicrotask(refresh));dash.addEventListener("focusin",refresh);
const observer=new MutationObserver(refresh);for(const id of ["publication-state","groq-state","status","groq-notice","doc-list"])observer.observe($(id),{childList:true,characterData:true,subtree:true});
new MutationObserver(()=>{refresh();pause();}).observe(dash,{attributes:true,attributeFilter:["hidden"]});
if("IntersectionObserver" in window)new IntersectionObserver(([item])=>{visible=item.isIntersecting;pause();}).observe(hero);
document.addEventListener("visibilitychange",()=>{refresh();pause();});window.addEventListener("hashchange",navState);window.addEventListener("pagehide",()=>dash.classList.add("qe-paused"));window.addEventListener("pageshow",()=>{refresh();navState();pause();});navState();refresh();pause();})();