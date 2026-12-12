// Transient, account-session-only stream preview.
const byId=id=>document.getElementById(id);
export function clearSignal(){const p=byId("signal-panel");if(!p)return;p.hidden=true;byId("signal-text").textContent="";byId("signal-timing").textContent="";}
export function signalWriter(start,isCurrent){
  let first=null;
  return text=>{
    if(!isCurrent())return;
    if(first===null)first=performance.now()-start;
    const p=byId("signal-panel");
    p.hidden=false;const body=byId("signal-text");const atEnd=body.scrollHeight-body.scrollTop-body.clientHeight<36;body.textContent=text;if(atEnd)body.scrollTop=body.scrollHeight;
    byId("signal-timing").textContent="First words "+(first/1000).toFixed(1)+"s · "+((performance.now()-start)/1000).toFixed(1)+"s elapsed";
  };
}
