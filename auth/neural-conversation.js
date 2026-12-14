// UI only. assistant.js is the sole owner of customer authentication, chat, voice and storage.
(()=>{"use strict";const $=id=>document.getElementById(id),interaction=$("interaction"),messages=$("messages"),question=$("question"),voice=$("voice-status"),details=$("customer-account").querySelector(".nc-account-details"),orb=interaction.querySelector(".nc-orb-stage");let visible=true;
function pause(){interaction.classList.toggle("nc-paused",interaction.hidden||document.hidden||!visible);}
function render(){const status=voice.textContent.trim();interaction.dataset.ncState=interaction.classList.contains("is-thinking")?"thinking":status==="Listening…"?"listening":status==="Speaking…"?"speaking":status==="Stopped"?"stopped":"idle";$("nc-empty").hidden=messages.childElementCount!==0;$("nc-count").textContent=question.value.length+" / 500 characters";}
function sync(){if(interaction.hidden)details.open=false;render();pause();}
const observer=new MutationObserver(render);observer.observe(messages,{childList:true});observer.observe(voice,{childList:true,characterData:true,subtree:true});observer.observe(interaction,{attributes:true,attributeFilter:["class"]});
new MutationObserver(sync).observe(interaction,{attributes:true,attributeFilter:["hidden"]});
question.addEventListener("input",render);$("chat-form").addEventListener("submit",()=>queueMicrotask(render));
if("IntersectionObserver" in window)new IntersectionObserver(([item])=>{visible=item.isIntersecting;pause();}).observe(orb);
document.addEventListener("visibilitychange",pause);window.addEventListener("pagehide",()=>interaction.classList.add("nc-paused"));window.addEventListener("pageshow",sync);sync();})();