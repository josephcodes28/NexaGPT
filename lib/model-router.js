const TASKS=Object.freeze({
 general:{label:"General assistant",geminiEnv:"GEMINI_MODEL",groqEnv:"GROQ_MODEL",geminiDefault:"gemini-3.5-flash-lite",groqDefault:"openai/gpt-oss-20b"},
 intent:{label:"Task understanding",geminiEnv:"GEMINI_INTENT_MODEL",groqEnv:"GROQ_INTENT_MODEL",geminiDefault:"gemini-3.5-flash-lite",groqDefault:"openai/gpt-oss-20b"},
 chat:{label:"Conversation",geminiEnv:"GEMINI_CHAT_MODEL",groqEnv:"GROQ_CHAT_MODEL",geminiDefault:"gemini-3.5-flash-lite",groqDefault:"openai/gpt-oss-20b"},
 coding:{label:"Website, app and game building",geminiEnv:"GEMINI_CODING_MODEL",groqEnv:"GROQ_CODING_MODEL",geminiDefault:"gemini-3.8-flash",groqDefault:"openai/gpt-oss-120b"},
 reasoning:{label:"Learning and problem solving",geminiEnv:"GEMINI_REASONING_MODEL",groqEnv:"GROQ_REASONING_MODEL",geminiDefault:"gemini-3.8-flash",groqDefault:"openai/gpt-oss-120b"},
 research:{label:"Research and job discovery",geminiEnv:"GEMINI_RESEARCH_MODEL",groqEnv:"GROQ_RESEARCH_MODEL",geminiDefault:"gemini-3.8-flash",groqDefault:"openai/gpt-oss-120b"},
 business:{label:"Business analysis",geminiEnv:"GEMINI_BUSINESS_MODEL",groqEnv:"GROQ_BUSINESS_MODEL",geminiDefault:"gemini-3.5-flash-lite",groqDefault:"openai/gpt-oss-20b"}
});
const DEFAULT_GEMINI_MODEL="gemini-3.8-flash";
const DEFAULT_GROQ_MODEL="openai/gpt-oss-120b";
function modelValue(name,fallback){const value=String(process.env[name]||"").trim();return value&&value.length<=160?value:fallback;}
export function normalizeModelTask(task="general"){
 const key=String(task||"general").trim().toLowerCase();
 return Object.prototype.hasOwnProperty.call(TASKS,key)?key:"general";
}
export function inferModelTask(prompt=""){
 const value=String(prompt||"").toLowerCase();
 if(/intent-understanding and task-planning|select exactly one route|return json only:[\s\S]{0,120}route/.test(value))return "intent";
 if(/live web research|rank these real web search results|official employer|job vacancy|job opportunities|source urls|search results gathered/.test(value))return "research";
 if(/businessos|business profile|business owner|sales report|profit and loss|customer records|business analysis/.test(value))return "business";
 if(/senior full-stack architect|website builder|website project|game quality rules|app quality rules|index\.html|style\.css|script\.js|generate all required files|build a complete.*(website|app|game)/.test(value))return "coding";
 if(/solve|equation|physics|chemistry|mathematics|teach me|learning assistant|lesson plan|homework/.test(value))return "reasoning";
 return "chat";
}
export function getModelProfile(task="general"){
 const key=normalizeModelTask(task),config=TASKS[key];
 const orderName="NEXAGPT_"+key.toUpperCase()+"_PROVIDER_ORDER";
 const rawOrder=String(process.env[orderName]||process.env.NEXAGPT_PROVIDER_ORDER||"google,groq").toLowerCase();
 const providerOrder=[...new Set(rawOrder.split(",").map(x=>x.trim()).filter(x=>x==="google"||x==="groq"))];
 if(!providerOrder.length)providerOrder.push("google","groq");
 return {task:key,label:config.label,
  geminiModel:key==="general"?modelValue("GEMINI_MODEL",config.geminiDefault||DEFAULT_GEMINI_MODEL):modelValue(config.geminiEnv,config.geminiDefault||DEFAULT_GEMINI_MODEL),
  groqModel:key==="general"?modelValue("GROQ_MODEL",config.groqDefault||DEFAULT_GROQ_MODEL):modelValue(config.groqEnv,config.groqDefault||DEFAULT_GROQ_MODEL),
  providerOrder};
}
export function getAIProviderStatus(){
 return {
  mode:"automatic",
  providers:[
   {id:"google",name:"Google Gemini",configured:Boolean(process.env.GEMINI_API_KEY),capabilities:["text","image input","structured output","Google Search grounding"]},
   {id:"groq",name:"Groq",configured:Boolean(process.env.GROQ_API_KEY),capabilities:["text","structured output","automatic fallback"]}
  ],
  tasks:Object.keys(TASKS).map(task=>{const p=getModelProfile(task);return {task,label:p.label,providerOrder:p.providerOrder,models:{google:p.geminiModel,groq:p.groqModel}};})
 };
}
