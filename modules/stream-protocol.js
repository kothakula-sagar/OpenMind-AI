// Shared bounded SSE decoder. Does not render HTML or persist partial text.
export async function* frames(body){
  if(!body)throw Error("Response stream unavailable.");
  const reader=body.getReader(),decoder=new TextDecoder();
  let buffer="",data=[],dataSize=0;
  try{
    while(true){
      const {done,value}=await reader.read();
      if(done){if(buffer.trim()||data.length)throw Error("Incomplete stream frame.");return;}
      buffer+=decoder.decode(value,{stream:true});
      if(buffer.length>131072)throw Error("Stream frame too large.");
      let end;
      while((end=buffer.indexOf("\n"))!==-1){
        let line=buffer.slice(0,end);buffer=buffer.slice(end+1);if(line.endsWith("\r"))line=line.slice(0,-1);
        if(!line){if(data.length){yield data.join("\n");data=[];dataSize=0;}continue;}
        if(line.startsWith("data:")){const part=line.slice(5).replace(/^ /,"");dataSize+=part.length;if(dataSize>65536)throw Error("Stream event too large.");data.push(part);}
      }
    }
  }finally{try{await reader.cancel();}catch{}reader.releaseLock();}
}
export async function readChatResponse(response,onDelta=()=>{}){
  if(!response.ok){let error={};try{error=await response.json();}catch{}throw Error(error.detail||"AI request failed ("+response.status+").");}
  if(!/text\/event-stream/i.test(response.headers.get("Content-Type")||""))return response.json();
  let answer="",model="";
  for await(const raw of frames(response.body)){
    const event=JSON.parse(raw);
    if(event.type==="delta"&&typeof event.text==="string"){
      answer=(answer+event.text).slice(0,4000);onDelta(answer);
    }else if(event.type==="complete"){
      if(!answer.trim())throw Error("No AI answer returned.");
      model=typeof event.model==="string"?event.model:"";
      return {answer:answer.trim(),model,streamed:true};
    }else if(event.type==="error")throw Error("AI response interrupted. Please retry.");
  }
  throw Error("AI response ended before completion.");
}
