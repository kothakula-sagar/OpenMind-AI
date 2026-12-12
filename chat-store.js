// Account + company scoped, append-only chat cache. Never store authentication or provider keys.
export const CLOUD_LIMIT=100, LOCAL_LIMIT=200;
const sources=new Set(["Groq AI","Company knowledge","AI service unavailable","Knowledge retrieval unavailable"]);
export function cacheKey(uid,slug){return "openmind.chat.v1:"+encodeURIComponent(uid)+":"+encodeURIComponent(slug);}
export function validMessage(m){
  return !!m&&typeof m.id==="string"&&/^[a-f0-9-]{36}$/.test(m.id)&&["user","assistant"].includes(m.role)
    &&typeof m.content==="string"&&m.content.length>0&&m.content.length<=(m.role==="user"?500:4000)
    &&Number.isSafeInteger(m.createdAtMs)&&m.createdAtMs>=0
    &&Number.isInteger(m.elapsedMs)&&m.elapsedMs>=0&&m.elapsedMs<=300000
    &&typeof m.failed==="boolean"&&typeof m.source==="string"
    &&(m.role==="user"?(m.source===""&&m.elapsedMs===0&&!m.failed):sources.has(m.source));
}
export function mergeMessages(local,remote){
  const map=new Map();
  for(const m of local)if(validMessage(m))map.set(m.id,{...m,pending:m.pending===true});
  for(const m of remote)if(validMessage(m))map.set(m.id,{...m,pending:false});
  const sorted=[...map.values()].sort((a,b)=>a.createdAtMs-b.createdAtMs||a.id.localeCompare(b.id));
  const keep=new Set(sorted.slice(-LOCAL_LIMIT).map(m=>m.id));
  return sorted.filter(m=>m.pending||keep.has(m.id));
}
export function loadLocal(storage,key){
  try{const data=JSON.parse(storage.getItem(key)||"[]");return Array.isArray(data)?mergeMessages(data,[]):[];}catch{return [];}
}
export function saveLocal(storage,key,messages){
  try{storage.setItem(key,JSON.stringify(messages));return true;}catch{return false;}
}
export function wireMessage(m){const {role,content,createdAtMs,elapsedMs,source,failed}=m;return {role,content,createdAtMs,elapsedMs,source,failed};}
export function modelHistory(messages){return messages.filter(m=>!m.failed).slice(-6).map(m=>({role:m.role,content:m.content.slice(0,1500)}));}
