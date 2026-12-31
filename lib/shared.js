/*
 * NexaGPT shared helpers: task-aware model routing with secure provider fallback.
 * Provider credentials remain server-side. Never hardcode API keys.
 */
import { AsyncLocalStorage } from "node:async_hooks";
import { getModelProfile, inferModelTask } from "./model-router.js";

const modelTraceStorage = new AsyncLocalStorage();
export async function withModelTrace(callback) {
 const trace = { task: "", selected: null, attempts: [] };
 const value = await modelTraceStorage.run(trace, callback);
 return { value, trace };
}
function recordModelAttempt(provider, model, status, message = "") {
 const trace = modelTraceStorage.getStore();
 if (!trace) return;
 trace.attempts.push({ provider, model, status, ...(message ? { message: clean(message, 180) } : {}) });
 if (trace.attempts.length > 8) trace.attempts.shift();
}
function selectModel(provider, model) {
 const trace = modelTraceStorage.getStore();
 if (!trace) return;
 trace.selected = { provider, model, task: trace.task || "general" };
 recordModelAttempt(provider, model, "success");
}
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
export function shouldRetryProviderStatus(status) { return [408,409,425,429,500,502,503,504].includes(Number(status)); }
export function providerRetryDelay(retryAfter, attempt = 0) {
 const raw = String(retryAfter || "").trim();
 let requested = Number(raw) * 1000;
 if (!raw || !Number.isFinite(requested)) {
  const date = Date.parse(raw);
  requested = Number.isFinite(date) ? date - Date.now() : 400 * (2 ** Math.max(0, attempt));
 }
 return Math.max(150, Math.min(2500, requested));
}
async function fetchWithRetry(url, options, provider) {
 let attempt = 0;
 while (true) {
  try {
   const response = await fetch(url, options);
   if (attempt < 1 && shouldRetryProviderStatus(response.status)) {
    recordModelAttempt(provider, "request", "retry", "HTTP " + response.status);
    await pause(providerRetryDelay(response.headers?.get?.("retry-after"), attempt));
    attempt++;
    continue;
   }
   return response;
  } catch (error) {
   if (attempt < 1 && temporary(error)) {
    recordModelAttempt(provider, "request", "retry", error?.name || "temporary network error");
    await pause(providerRetryDelay("", attempt));
    attempt++;
    continue;
   }
   throw error;
  }
 }
}
const quotaOrTemporary=e=>temporary(e)||e?.status===403||/quota|rate.?limit|resource_exhausted|exceeded.{0,30}quota/i.test(String(e?.message||""));

async function gemini(prompt,{json,images,maxOutputTokens,task="general"}){
 const key=process.env.GEMINI_API_KEY;
 if(!key){const e=new Error("GEMINI_API_KEY is not configured.");e.status=401;throw e}
 const model=getModelProfile(task).geminiModel;
 const parts=[{text:String(prompt||"")}];
 for(const im of images.slice(0,3)){
  if(!im?.data||!im?.type)continue;
  const data=im.data.includes(",")?im.data.split(",")[1]:im.data;
  if(data)parts.push({inline_data:{mime_type:im.type,data}});
 }
 const r=await fetchWithRetry(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(key)}`,{
  method:"POST",headers:{"Content-Type":"application/json"},
  body:JSON.stringify({contents:[{role:"user",parts}],generationConfig:{temperature:.65,maxOutputTokens,...(json?{responseMimeType:"application/json"}:{})}}),
  signal:AbortSignal.timeout(45000)
 },"google");
 const body=await r.json().catch(()=>({}));
 if(!r.ok){const e=new Error(body?.error?.message||`Gemini request failed (${r.status}).`);e.status=r.status;throw e}
 const out=body?.candidates?.[0]?.content?.parts?.map(p=>p.text||"").join("").trim();
 if(!out){const e=new Error("Gemini returned an empty response.");e.status=502;throw e}
 selectModel("google", model);
 return out;
}
async function groqRequest(key,model,prompt,{json,maxOutputTokens,temperature=.35}={}){
 const r=await fetchWithRetry("https://api.groq.com/openai/v1/chat/completions",{
  method:"POST",headers:{"Authorization":`Bearer ${key}`,"Content-Type":"application/json"},
  body:JSON.stringify({model,messages:[{role:"user",content:String(prompt||"")}],temperature,max_tokens:Math.min(Math.max(maxOutputTokens||4096,1024),6000),...(json?{response_format:{type:"json_object"}}:{})}),
  signal:AbortSignal.timeout(60000)
 },"groq");
 const body=await r.json().catch(()=>({}));
 if(!r.ok){const e=new Error(body?.error?.message||`Groq request failed (${r.status}).`);e.status=r.status;e.code=body?.error?.code||"";throw e}
 const out=body?.choices?.[0]?.message?.content;
 if(typeof out!=="string"||!out.trim())throw new Error("Groq returned an empty response.");
 selectModel("groq", model);
 return out.trim();
}
async function groq(prompt,{json,images,maxOutputTokens,task="general"}){
 const key=process.env.GROQ_API_KEY;
 if(!key){const e=new Error("Gemini is overloaded and GROQ_API_KEY was not found in this Vercel deployment.");e.status=503;throw e}
 if(images.length){const e=new Error("Groq text models cannot process image attachments.");e.status=501;throw e}
 const model=getModelProfile(task).groqModel;
 // Leave room for prompt tokens under small account TPM limits. Large website
 // files must be generated in stages rather than requesting 16K output at once.
 const outputLimit=Math.min(Math.max(maxOutputTokens||3000,1024),3000);
 const errors=[];
 try{return await groqRequest(key,model,prompt,{json,maxOutputTokens:outputLimit,temperature:.25})}
 catch(e){errors.push(model+": "+clean(e?.message||"request failed",350))}
 if(json){
  const configured=process.env.GROQ_JSON_FALLBACK_MODEL||"";
  const fallback=configured&&configured!=="llama-3.3-70b-versatile"?configured:"openai/gpt-oss-20b";
  for(const candidate of [...new Set([fallback,"openai/gpt-oss-20b","qwen/qwen3.8-27b"]) ]){
   if(candidate===model)continue;
   try{return await groqRequest(key,candidate,prompt,{json:true,maxOutputTokens:outputLimit,temperature:.15})}
   catch(e){errors.push(candidate+" JSON: "+clean(e?.message||"request failed",350))}
   // Some provider JSON validators reject a response even when the model can
   // produce valid JSON as ordinary text. Retry without response_format.
   try{
    const rawPrompt="Return exactly one valid JSON object. Do not use markdown fences or add commentary. Follow every requested key and value type.\n\n"+String(prompt||"");
    return await groqRequest(key,candidate,rawPrompt,{json:false,maxOutputTokens:outputLimit,temperature:.1});
   }catch(e){errors.push(candidate+" plain-text JSON: "+clean(e?.message||"request failed",350))}
  }
 }
 const e=new Error("All Groq fallback attempts failed: "+errors.join(" | "));
 e.status=502;
 throw e;
}
export async function callGemini(prompt,{json=false,images=[],maxOutputTokens=16384,task=null}={}){
 const selectedTask=task||inferModelTask(prompt);
 const trace=modelTraceStorage.getStore();
 if(trace)trace.task=selectedTask;
 const opts={json,images:Array.isArray(images)?images:[],maxOutputTokens,task:selectedTask};
 const profile=getModelProfile(selectedTask);
 const errors=[];
 for(const provider of profile.providerOrder){
  try{
   if(provider==="google")return await gemini(prompt,opts);
   if(provider==="groq")return await groq(prompt,opts);
  }catch(error){
   errors.push(provider+": "+clean(error?.message||"provider request failed",350));
   const failedModel=provider==="google"?profile.geminiModel:profile.groqModel;
   recordModelAttempt(provider,failedModel,"failed",error?.message||"provider request failed");
   const modelConfigurationError=error?.status===400&&/model|unsupported|not found|invalid/i.test(String(error?.message||""));
   const canFallback=quotaOrTemporary(error)||[401,404,501].includes(error?.status)||modelConfigurationError;
   if(!canFallback)throw error;
  }
 }
 const e=new Error("All configured AI providers failed for "+profile.label+": "+errors.join(" | "));
 e.status=503;
 throw e;
}
export function response(res,status,data){return res.status(status).json(data)}
export function normalizeHistory(history=[]){
 return Array.isArray(history)?history.slice(-12).map(x=>({role:x?.role==="assistant"?"assistant":"user",content:clean(x?.content||x?.text,4000)})).filter(x=>x.content):[];
}


// Live web research: prefer Gemini Google Search grounding, then use public search RSS/HTML
// as a no-key fallback. API credentials remain server-side.
function decodeEntities(value=""){
 return String(value).replace(/&amp;/g,"&").replace(/&lt;/g,"<").replace(/&gt;/g,">").replace(/&quot;/g,'"').replace(/&#39;|&apos;/g,"'").replace(/&#(\d+);/g,(_,n)=>String.fromCodePoint(Number(n))).replace(/&#x([0-9a-f]+);/gi,(_,n)=>String.fromCodePoint(parseInt(n,16)));
}
function safeSearchUrl(value){
 try{
  const u=new URL(value);
  if(!["https:","http:"].includes(u.protocol))return "";
  const h=u.hostname.toLowerCase();
  if(!h||h==="localhost"||h.endsWith(".local")||h==="0.0.0.0"||h==="127.0.0.1"||h==="::1"||/^10\./.test(h)||/^192\.168\./.test(h)||/^169\.254\./.test(h)||/^172\.(1[6-9]|2\d|3[01])\./.test(h))return "";
  return u.href;
 }catch{return ""}
}
export function parseBingRssResults(xml=""){
 const out=[];
 const blocks=String(xml).match(/<item\b[\s\S]*?<\/item>/gi)||[];
 for(const block of blocks){
  const field=name=>decodeEntities((block.match(new RegExp("<"+name+"[^>]*>([\\s\\S]*?)<\\/"+name+">","i"))||[])[1]||"").replace(/<!\[CDATA\[|\]\]>/g,"").trim();
  const title=field("title"),url=safeSearchUrl(field("link")),snippet=field("description").replace(/<[^>]+>/g," ").replace(/\s+/g," ").trim();
  if(title&&url)out.push({title,url,snippet:snippet.slice(0,700)});
  if(out.length>=10)break;
 }
 return out;
}
function parseDuckDuckGoResults(html=""){
 const out=[];
 const blocks=String(html).split(/class=["']result\b/i).slice(1);
 for(const block of blocks){
  const link=block.match(/class=["']result__a["'][^>]*href=["']([^"']+)/i);
  if(!link)continue;
  let url=decodeEntities(link[1]);
  try{const parsed=new URL(url,"https://duckduckgo.com");url=parsed.searchParams.get("uddg")||url}catch{}
  url=safeSearchUrl(url);
  const title=decodeEntities((link[1].match(/$^/)||[])[0]||"");
  const titleMatch=block.match(/class=["']result__a["'][^>]*>([\s\S]*?)<\/a>/i);
  const snippetMatch=block.match(/class=["']result__snippet["'][^>]*>([\s\S]*?)<\/(?:a|div)/i);
  const cleanHtml=s=>decodeEntities(String(s||"").replace(/<[^>]+>/g," ").replace(/\s+/g," ").trim());
  const name=cleanHtml(titleMatch?.[1]);
  const snippet=cleanHtml(snippetMatch?.[1]);
  if(name&&url)out.push({title:name,url,snippet:snippet.slice(0,700)});
  if(out.length>=10)break;
 }
 return out;
}
async function publicWebSearch(query){
 const raw=String(query||"");
 const extracted=raw.match(/(?:User request:|User\x27s research question:|matching:)\s*([^\n]+)/i);
 const q=String(extracted?.[1]||raw).trim().slice(0,300);
 const headers={"User-Agent":"Mozilla/5.0 (compatible; NexaGPTResearch/1.0)","Accept":"application/rss+xml, text/html;q=0.9, */*;q=0.8"};
 let results=[];
 // Use the configured Tavily search key first when available. This is a
 // dedicated search API and avoids depending on Google grounding availability.
 const tavilyKey=process.env.TAVILY_API_KEY;
 if(tavilyKey){
  try{
   const r=await fetch("https://api.tavily.com/search",{
    method:"POST",
    headers:{"Content-Type":"application/json"},
    body:JSON.stringify({api_key:tavilyKey,query:q,search_depth:"advanced",max_results:8,include_answer:false,include_raw_content:false}),
    signal:AbortSignal.timeout(15000)
   });
   const body=await r.json().catch(()=>({}));
   if(r.ok&&Array.isArray(body.results)){
    results=body.results.map(item=>({
     title:clean(item?.title||"Web result",240),
     url:safeSearchUrl(item?.url||""),
     snippet:clean(item?.content||"",700)
    })).filter(item=>item.url);
   }
  }catch{}
 }
 if(!results.length){
  try{
   const r=await fetch("https://www.bing.com/search?format=rss&q="+encodeURIComponent(q),{headers,signal:AbortSignal.timeout(12000)});
   if(r.ok)results=parseBingRssResults(await r.text());
  }catch{}
 }
 if(!results.length){
  try{
   const r=await fetch("https://html.duckduckgo.com/html/?q="+encodeURIComponent(q),{headers,signal:AbortSignal.timeout(12000)});
   if(r.ok)results=parseDuckDuckGoResults(await r.text());
  }catch{}
 }
 return results.slice(0,8);
}
async function fetchSearchPages(results){
 return await Promise.all(results.slice(0,5).map(async(item,index)=>{
  try{
   const r=await fetch(item.url,{headers:{"User-Agent":"Mozilla/5.0 (compatible; NexaGPTResearch/1.0)","Accept":"text/html,application/xhtml+xml"},redirect:"manual",signal:AbortSignal.timeout(9000)});
   const finalUrl=safeSearchUrl(r.url||item.url);
   if(!r.ok||!finalUrl)return {...item,rank:index+1,pageText:""};
   const type=r.headers.get("content-type")||"";
   if(!/text\/html|application\/xhtml\+xml/i.test(type))return {...item,rank:index+1,pageText:""};
   let html=(await r.text()).slice(0,500000);
   html=html.replace(/<(script|style|noscript|svg|nav|footer|header)\b[\s\S]*?<\/\1>/gi," ").replace(/<!--[\s\S]*?-->/g," ");
   const pageText=decodeEntities(html.replace(/<[^>]+>/g," ").replace(/\s+/g," ").trim()).slice(0,5000);
   const title=(html.match(/<title[^>]*>([\s\S]*?)<\/title>/i)||[])[1];
   return {...item,url:finalUrl,title:decodeEntities(String(title||item.title).replace(/<[^>]+>/g," ").trim()).slice(0,240),rank:index+1,pageText};
  }catch{return {...item,rank:index+1,pageText:""}}
 }));
}
export async function callGeminiWithSearch(prompt,{maxOutputTokens=5000,task="research"}={}){
 const trace=modelTraceStorage.getStore();
 if(trace)trace.task=task;
 const key=process.env.GEMINI_API_KEY;
 let groundingFailure="";
 if(key){
  try{
   const model=getModelProfile(task).geminiModel;
   const r=await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(key)}`,{
    method:"POST",headers:{"Content-Type":"application/json"},
    body:JSON.stringify({contents:[{role:"user",parts:[{text:String(prompt||"")}]}],tools:[{googleSearch:{}}],generationConfig:{temperature:.35,maxOutputTokens}}),
    signal:AbortSignal.timeout(45000)
   });
   const body=await r.json().catch(()=>({}));
   if(r.ok){
    const candidate=body?.candidates?.[0];
    const answer=candidate?.content?.parts?.map(p=>p.text||"").join("").trim();
    const chunks=candidate?.groundingMetadata?.groundingChunks||[];
    const sources=chunks.map((chunk,index)=>({id:index+1,title:clean(chunk?.web?.title||"Web source",240),url:clean(chunk?.web?.uri||"",1000),source:(()=>{try{return new URL(chunk.web.uri).hostname}catch{return ""}})()})).filter(x=>/^https?:\/\//i.test(x.url));
    if(answer&&sources.length){selectModel("google",model);return {text:answer,sources,liveSearchUnavailable:false,searchProvider:"Google Search"};}
    if(answer&&!sources.length)groundingFailure="Google Search returned no verifiable source links.";
   }else groundingFailure=clean(body?.error?.message||`Google Search failed (${r.status}).`,500);
  }catch(error){groundingFailure=clean(error?.message||"Google Search request failed.",500)}
 }else groundingFailure="GEMINI_API_KEY is not configured.";
 const results=await publicWebSearch(prompt);
 if(results.length){
  const pages=await fetchSearchPages(results);
  const sourceBlock=pages.map((x,i)=>[
   `SOURCE [${i+1}]`,
   `Title: ${x.title}`,
   `URL: ${x.url}`,
   `Search excerpt: ${x.snippet||"No search excerpt returned."}`,
   x.pageText?`Fetched page text: ${x.pageText}`:"The page could not be fetched; use only the search excerpt and label details unverified."
  ].join("\n")).join("\n\n");
  const groundedPrompt=[
   "You are NexaGPT performing live web research. Use ONLY the supplied search results and fetched page text for claims about current vacancies, prices, deadlines, trends or availability. Do not invent details missing from sources. If evidence is insufficient, say so. Cite claims with [1], [2] etc and include exact source URLs. Clearly distinguish official employer pages from job boards and search snippets.",
   "Original research task:\n"+String(prompt||""),
   "Live search results gathered just now:\n"+sourceBlock
  ].join("\n\n");
  try{
   const generated=await callGemini(groundedPrompt,{maxOutputTokens,task});
   const sources=pages.map((x,i)=>({id:i+1,title:x.title,url:x.url,source:(()=>{try{return new URL(x.url).hostname}catch{return ""}})(),snippet:x.snippet})).filter(x=>x.url);
   return {text:generated,sources,liveSearchUnavailable:false,searchProvider:"Bing RSS / DuckDuckGo",groundingFallback:groundingFailure};
  }catch(error){
   return {text:"I found live web search results, but the AI could not process them because the text model was unavailable. No researched answer was completed. Please retry.\n\nSearch results:\n"+pages.map((x,i)=>`[${i+1}] ${x.title} — ${x.url}\n${x.snippet}`).join("\n\n"),sources:pages.map((x,i)=>({id:i+1,title:x.title,url:x.url})),liveSearchUnavailable:false,searchProvider:"Bing RSS / DuckDuckGo",processingUnavailable:true,processingError:clean(error?.message||"AI unavailable",300)};
  }
 }
 const fallbackPrompt=[
  "Live web search failed. Do not claim to have searched the web. Do not invent current facts, dates, statistics, sources, vacancies, pay, or URLs.",
  "Give cautious general guidance only and clearly label it as not verified live.",
  "Explain that both live search methods were unavailable and ask the user to retry later.",
  "Search connection issue: "+groundingFailure,
  String(prompt||"")
 ].join("\n");
 try{
  const textResult=await groq(fallbackPrompt,{json:false,images:[],maxOutputTokens,task});
  return {text:textResult,sources:[],liveSearchUnavailable:true,fallbackProvider:"Groq",searchError:groundingFailure};
 }catch(error){
  return {text:"I could not access live web search, and the backup AI could not respond. I will not invent current information, job vacancies, sources or application links. Please try again later.",sources:[],liveSearchUnavailable:true,fallbackProvider:"unavailable",searchError:groundingFailure,fallbackError:clean(error?.message||"Backup AI unavailable",300)};
 }
}
