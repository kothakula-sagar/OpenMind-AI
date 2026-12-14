// Presentation only: no auth, network, storage, consent or data mutations.
(()=>{"use strict";const $=id=>document.getElementById(id),workspace=$("workspace"),hero=workspace.querySelector(".nw-hero"),messages=$("messages"),items=$("items"),emptyChat=$("nw-empty-chat"),emptyItems=$("nw-empty-items"),history=workspace.querySelector(".nw-history"),links=[...workspace.querySelectorAll(".nw-nav-link")];let visible=true;
const pause=()=>workspace.classList.toggle("nw-paused",workspace.hidden||document.hidden||!visible);
function updateEmpty(){emptyChat.hidden=messages.childElementCount!==0;emptyItems.hidden=items.childElementCount!==0;}
function navState(){const hash=location.hash;for(const a of links){if(a.getAttribute("href")===hash)a.setAttribute("aria-current","location");else a.removeAttribute("aria-current");}}
function sync(){if(workspace.hidden){history.open=false;for(const id of ["open-count","due-count","memory-count"])$(id).textContent="—";}updateEmpty();pause();}
new MutationObserver(sync).observe(workspace,{attributes:true,attributeFilter:["hidden"]});const listObserver=new MutationObserver(updateEmpty);for(const el of [messages,items])listObserver.observe(el,{childList:true});
if("IntersectionObserver" in window)new IntersectionObserver(([item])=>{visible=item.isIntersecting;pause();}).observe(hero);
document.addEventListener("visibilitychange",pause);window.addEventListener("hashchange",navState);window.addEventListener("pagehide",()=>workspace.classList.add("nw-paused"));window.addEventListener("pageshow",()=>{navState();pause();});navState();sync();})();