// Browser-only staging integrations. No database, AI provider, or persistent token storage.
export const scopes=Object.freeze({calendar:"https://www.googleapis.com/auth/calendar.events.owned.readonly",contacts:"https://www.googleapis.com/auth/contacts.readonly",tasks:"https://www.googleapis.com/auth/tasks.readonly",gsc:"https://www.googleapis.com/auth/webmasters.readonly"});
export const property="https://kothakula-sagar.github.io/OpenMind-AI/";
export function authorize(gis,clientId,kind){
 if(!Object.hasOwn(scopes,kind))throw Error("Unknown integration.");
 if(!gis?.initTokenClient)throw Error("Google authorization library not ready. Reload and try again.");
 const scope=scopes[kind];
 return new Promise((resolve,reject)=>{
  const client=gis.initTokenClient({client_id:clientId,scope,include_granted_scopes:false,callback:r=>{
   if(r.error||!r.access_token||!gis.hasGrantedAllScopes(r,scope)){reject(Error("Google permission was not granted."));return;}
   resolve(r.access_token);
  },error_callback:()=>reject(Error("Google authorization popup was closed or blocked."))});
  client.requestAccessToken({prompt:"consent select_account"});
 });
}
async function read(fetcher,url,token,signal,payload){
 const res=await fetcher(url,{method:payload?"POST":"GET",headers:{Authorization:"Bearer "+token,...(payload?{"Content-Type":"application/json"}:{})},cache:"no-store",redirect:"error",referrerPolicy:"no-referrer",signal,...(payload?{body:JSON.stringify(payload)}:{})});
 if(!res.ok)throw Error("Google API returned "+res.status+". Check permissions, API activation, and account access.");
 return res.json();
}
export async function loadIntegration(kind,token,signal,fetcher=fetch,now=new Date()){
 if(!Object.hasOwn(scopes,kind)||!token)throw Error("Invalid integration request.");
 const get=(url,payload)=>read(fetcher,url,token,signal,payload);
 if(kind==="calendar"){const d=await get("https://www.googleapis.com/calendar/v3/calendars/primary/events?singleEvents=true&orderBy=startTime&maxResults=20&timeMin="+encodeURIComponent(now.toISOString()));return {headers:["Event","Start","End"],rows:(d.items||[]).map(x=>[x.summary||"Untitled",x.start?.dateTime||x.start?.date||"",x.end?.dateTime||x.end?.date||""])};}
 if(kind==="contacts"){const d=await get("https://people.googleapis.com/v1/people/me/connections?personFields=names,emailAddresses,phoneNumbers&pageSize=50");return {headers:["Name","Email","Phone"],rows:(d.connections||[]).map(x=>[x.names?.[0]?.displayName||"Unnamed",x.emailAddresses?.[0]?.value||"",x.phoneNumbers?.[0]?.value||""])};}
 if(kind==="tasks"){const d=await get("https://tasks.googleapis.com/tasks/v1/lists/@default/tasks?maxResults=50&showCompleted=false");return {headers:["Task","Due","Status"],rows:(d.items||[]).map(x=>[x.title||"Untitled",x.due||"",x.status||""])};}
 const end=new Date(now.getTime()-3*86400000),start=new Date(end.getTime()-27*86400000);
 const payload={startDate:start.toISOString().slice(0,10),endDate:end.toISOString().slice(0,10),type:"web",dataState:"final"};
 const site="https://www.googleapis.com/webmasters/v3/sites/"+encodeURIComponent(property);
 const [total,queries,pages,sitemaps]=await Promise.all([get(site+"/searchAnalytics/query",{...payload,rowLimit:1}),get(site+"/searchAnalytics/query",{...payload,dimensions:["query"],rowLimit:50}),get(site+"/searchAnalytics/query",{...payload,dimensions:["page"],rowLimit:50}),get(site+"/sitemaps").catch(e=>{if(signal?.aborted)throw e;return null;})]);
 const metrics=total.rows?.[0];
 return {headers:["Metric","Value"],rows:metrics?[["Clicks",metrics.clicks],["Impressions",metrics.impressions],["CTR",(metrics.ctr*100).toFixed(2)+"%"],["Average position",Number(metrics.position).toFixed(1)]]:[],sections:[{title:"Top queries",headers:["Query","Clicks","Impressions"],rows:(queries.rows||[]).map(x=>[x.keys?.[0],x.clicks,x.impressions])},{title:"Top pages",headers:["Page","Clicks","Impressions"],rows:(pages.rows||[]).map(x=>[x.keys?.[0],x.clicks,x.impressions])},{title:"Sitemaps",headers:["Path","Errors","Warnings"],rows:(sitemaps?.sitemap||[]).map(x=>[x.path,x.errors||0,x.warnings||0]),empty:sitemaps?"No sitemaps returned.":"Sitemap request unavailable."}],detail:payload.startDate+" to "+payload.endDate+" · finalized web data"};
}
