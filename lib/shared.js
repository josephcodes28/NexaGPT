/*
 * NexaGPT shared helpers: Gemini primary, Groq automatic text fallback.
 * Uses the existing Vercel GROQ_API_KEY. Never hardcode API keys.
 */
export function send(res,status,data){return res.status(status).json(data)}
export function clean(value,max=12000){return typeof value==="string"?value.trim().slice(0,max):""}
export function parseJson(text,fallback=null){
 if(typeof text!=="string")return fallback;
 const s=text.trim().replace(/^```(?:json)?\s*/i,"").replace(/\s*```$/,"");
 try{return JSON.parse(s)}catch{}
 const a=s.indexOf("{"),b=s.lastIndexOf("}");
 if(a>=0&&b>a){try{return JSON.parse(s.slice(a,b+1))}catch{}}
 return fallback;
}
const pause=ms=>new Promise(r=>setTimeout(r,ms));
const temporary=e=>[408,409,425,429,500,502,503,504].includes(e?.status)||e?.name==="TimeoutError"||e?.name==="AbortError";
const quotaOrTemporary=e=>temporary(e)||e?.status===403||/quota|rate.?limit|resource_exhausted|exceeded.{0,30}quota/i.test(String(e?.message||""));

async function gemini(prompt,{json,images,maxOutputTokens}){
 const key=process.env.GEMINI_API_KEY;
 if(!key){const e=new Error("GEMINI_API_KEY is not configured.");e.status=401;throw e}
 const model=process.env.GEMINI_MODEL||"gemini-2.5-flash";
 const parts=[{text:String(prompt||"")}];
 for(const im of images.slice(0,3)){
  if(!im?.data||!im?.type)continue;
  const data=im.data.includes(",")?im.data.split(",")[1]:im.data;
  if(data)parts.push({inline_data:{mime_type:im.type,data}});
 }
 const r=await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(key)}`,{
  method:"POST",headers:{"Content-Type":"application/json"},
  body:JSON.stringify({contents:[{role:"user",parts}],generationConfig:{temperature:.65,maxOutputTokens,...(json?{responseMimeType:"application/json"}:{})}}),
  signal:AbortSignal.timeout(45000)
 });
 const body=await r.json().catch(()=>({}));
 if(!r.ok){const e=new Error(body?.error?.message||`Gemini request failed (${r.status}).`);e.status=r.status;throw e}
 const out=body?.candidates?.[0]?.content?.parts?.map(p=>p.text||"").join("").trim();
 if(!out){const e=new Error("Gemini returned an empty response.");e.status=502;throw e}
 return out;
}
async function groq(prompt,{json,images,maxOutputTokens}){
 const key=process.env.GROQ_API_KEY;
 if(!key){const e=new Error("Gemini is overloaded and GROQ_API_KEY was not found in this Vercel deployment.");e.status=503;throw e}
 if(images.length)throw new Error("Gemini is unavailable. This Groq fallback currently handles text requests, not image attachments.");
 const model=process.env.GROQ_MODEL||"openai/gpt-oss-120b";
 const r=await fetch("https://api.groq.com/openai/v1/chat/completions",{
  method:"POST",headers:{"Authorization":`Bearer ${key}`,"Content-Type":"application/json"},
  body:JSON.stringify({model,messages:[{role:"user",content:String(prompt||"")}],temperature:.65,max_tokens:Math.min(Math.max(maxOutputTokens,1024),16384),...(json?{response_format:{type:"json_object"}}:{})}),
  signal:AbortSignal.timeout(45000)
 });
 const body=await r.json().catch(()=>({}));
 if(!r.ok){const e=new Error(body?.error?.message||`Groq request failed (${r.status}).`);e.status=r.status;throw e}
 const out=body?.choices?.[0]?.message?.content;
 if(typeof out!=="string"||!out.trim())throw new Error("Groq returned an empty response.");
 return out.trim();
}
export async function callGemini(prompt,{json=false,images=[],maxOutputTokens=16384}={}){
 const opts={json,images:Array.isArray(images)?images:[],maxOutputTokens};
 let error;
 try{return await gemini(prompt,opts)}catch(e){error=e}
 if(temporary(error)){
  await pause(1000);
  try{return await gemini(prompt,opts)}catch(e){error=e}
 }
 if(quotaOrTemporary(error)||error?.status===401){
  try{return await groq(prompt,opts)}catch(e){
   throw new Error(`Gemini is unavailable (${error?.message||"provider limit"}). Backup AI is also unavailable (${e?.message||"unknown error"}). Your request was not completed; try again later.`);
  }
 }
 throw new Error(error?.message||"AI provider request failed.");
}
export function response(res,status,data){return res.status(status).json(data)}
export function normalizeHistory(history=[]){
 return Array.isArray(history)?history.slice(-12).map(x=>({role:x?.role==="assistant"?"assistant":"user",content:clean(x?.content||x?.text,4000)})).filter(x=>x.content):[];
}


// Google Search-grounded research using Gemini, with a clearly labelled text-only fallback.
export async function callGeminiWithSearch(prompt,{maxOutputTokens=5000}={}){
 const key=process.env.GEMINI_API_KEY;
 if(!key){const e=new Error("GEMINI_API_KEY is not configured.");e.status=401;throw e;}
 const model=process.env.GEMINI_MODEL||"gemini-2.5-flash";
 const r=await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(key)}`,{
  method:"POST",headers:{"Content-Type":"application/json"},
  body:JSON.stringify({contents:[{role:"user",parts:[{text:String(prompt||"")}]}],tools:[{googleSearch:{}}],generationConfig:{temperature:.35,maxOutputTokens}}),
  signal:AbortSignal.timeout(45000)
 });
 const body=await r.json().catch(()=>({}));
 if(!r.ok){
  const error=new Error(body?.error?.message||`Google Search research failed (${r.status}).`);
  error.status=r.status;
  const quotaOrTemporary = [401,403,408,429,500,502,503,504].includes(r.status) || /quota|rate.?limit|resource_exhausted|exceeded.{0,30}quota|not configured/i.test(error.message);
  if(quotaOrTemporary){
   const fallbackPrompt=[
    "Live Google Search is unavailable because the Gemini API quota or service limit was reached.",
    "Do not claim to have searched the web. Do not invent current dates, trends, statistics, sources, URLs, job vacancies or earnings.",
    "Give cautious general guidance only. Clearly label trend claims as unverified hypotheses that need checking.",
    "Tell the user live sources could not be verified in this response.",
    String(prompt||"")
   ].join("\n");
   try {
    const fallbackText=await groq(fallbackPrompt,{json:false,images:[],maxOutputTokens});
    return {text:fallbackText,sources:[],liveSearchUnavailable:true,fallbackProvider:"Groq"};
   } catch (fallbackError) {
    return {
     text:"I could not verify live information because the web-search AI service is unavailable, and the backup AI could not respond either. I will not invent current facts, sources, job vacancies, prices or trends. Please try this request again later.\n\nYour original request was: " + clean(prompt,1200),
     sources:[],liveSearchUnavailable:true,fallbackProvider:"unavailable",
     fallbackError:clean(fallbackError?.message||"Backup AI unavailable",300)
    };
   }
  }
  throw error;
 }
 const candidate=body?.candidates?.[0];
 const answer=candidate?.content?.parts?.map(p=>p.text||"").join("").trim();
 if(!answer)throw new Error("Google Search did not return a usable answer.");
 const chunks=candidate?.groundingMetadata?.groundingChunks||[];
 const sources=chunks.map((chunk,index)=>({id:index+1,title:clean(chunk?.web?.title||"Web source",240),url:clean(chunk?.web?.uri||"",1000),source:(()=>{try{return new URL(chunk.web.uri).hostname}catch{return ""}})()})).filter(x=>/^https?:\/\//i.test(x.url));
 return {text:answer,sources,liveSearchUnavailable:false};
}
