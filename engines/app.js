import {callGemini,parseJson,clean} from "../api/_shared.js";
import {makeAppFallbackConcepts,detectAppType,buildQualityContract} from "../lib/build-spec.js";
const APP_QUALITY_RULES = "NON-NEGOTIABLE APP QUALITY RULES:\n- Build a complete professional app tailored to the exact request, not a rough collection of unrelated screens.\n- EVERY visible button, tab, menu item, input, filter, switch, navigation item and interactive control must perform its stated purpose. No dead buttons, fake links, placeholder handlers or decorative controls presented as functional.\n- Implement complete user journeys and realistic local state for frontend prototypes. Validate forms, update records/views, support back/close/cancel actions, and show clear loading, success and error states. Never fake external payments, authentication, messages or server saves.\n- Include all relevant visual assets: actual image URLs or self-contained SVG artwork, meaningful icons, correct alt text, consistent sizing and polished empty states. No broken or empty image placeholders.\n- Maintain one consistent visual design system, responsive mobile-first layout, accessible touch targets and keyboard operation.\n- Check every visible control and main user journey. If a feature needs a backend/provider that is not implemented, label it demo/setup-required and explain what is needed.";
export function validateAppFrontend(files={}){
 const html=String(files["index.html"]||files.html||"");
 const css=String(files["style.css"]||files.css||"");
 const js=String(files["script.js"]||files.js||"");
 const body=html.match(/<body\b[^>]*>([\s\S]*?)<\/body\s*>/i)?.[1]||"";
 const visible=body.replace(/<script\b[^>]*>[\s\S]*?<\/script\s*>/gi," ").replace(/<style\b[^>]*>[\s\S]*?<\/style\s*>/gi," ").replace(/<!--[\s\S]*?-->/g," ").replace(/<[^>]+>/g," ").replace(/\s+/g," ").trim();
 const issues=[];
 if(!/<html\b/i.test(html)||!body)issues.push("App must contain a complete HTML and body document");
 if(visible.length<25&&!/<(?:canvas|form|button|input|main|nav)\b/i.test(body))issues.push("App has no meaningful visible interface");
 if(css.trim().length<120)issues.push("App stylesheet is missing or incomplete");
 if(js.trim().length<80)issues.push("App JavaScript is missing or incomplete");
 return {valid:issues.length===0,issues};
}
export async function handleApp(ctx){
 const brief=clean(ctx.message,9000);
 const projectContext=JSON.stringify(ctx.projectContext||null);
 const fullStack=/\b(full[- ]stack|frontend and backend|front[- ]end and back[- ]end|backend|back[- ]end|server[- ]side|database|api|real[- ]time|customer care|customer support|reminders?)\b/i.test(brief);

 const savedProject=ctx.projectContext?.project||null;
 const savedFiles=savedProject?.metadata?.latestArtifactFiles;
 if(!ctx.selection && savedProject?.metadata?.artifactType==="app" && savedFiles?.html && savedFiles?.css && savedFiles?.js && ["edit","continue"].includes(ctx.task?.operation)){
  const p=`Edit the EXISTING app prototype, not a new app. Project: ${clean(savedProject.name,160)}. Summary: ${clean(savedProject.summary,4000)}. User change: ${brief}
${APP_QUALITY_RULES}
Current complete frontend files:
index.html:
${savedFiles.html}
style.css:
${savedFiles.css}
script.js:
${savedFiles.js}
Current backend files, when present:
${JSON.stringify(Object.fromEntries(["server.js","schema.sql","package.json","README.md"].filter(name=>savedFiles[name]).map(name=>[name,savedFiles[name]])))}
Return JSON {"projectName":"...","summary":"...","indexHtml":"complete HTML","styleCss":"complete CSS","scriptJs":"complete JavaScript","features":["..."]}. Preserve the existing app and all working features, implement the requested change, keep all files complete. Do not claim real backend, authentication or payments.`;
  const d={};
  const hasSavedBackend=Boolean(savedFiles["server.js"]&&savedFiles["schema.sql"]&&savedFiles["package.json"]&&savedFiles["README.md"]);
  const editFiles=[["index.html","indexHtml"],["style.css","styleCss"],["script.js","scriptJs"]];
  if(hasSavedBackend)editFiles.push(["server.js","serverJs"],["schema.sql","schemaSql"],["package.json","packageJson"],["README.md","readmeMd"]);
  for(let i=0;i<editFiles.length;i++){
   const [name,key]=editFiles[i];
   const staged=p+"\n\nSTAGED EDIT FILE: Return JSON only with a property named content containing the COMPLETE replacement contents of "+name+". Also include projectName, summary and features on the first response. Preserve all existing app workflows, database tables, API routes, security protections and working controls. Keep backend contracts consistent across files. Do not return other files or markdown fences.";
   const result=parseJson(await callGemini(staged,{json:true,maxOutputTokens:2800,task:"coding"}),null);
   if(typeof result?.content!=="string"||!result.content.trim())throw new Error("The existing app was not changed because the staged edit could not complete "+name+".");
   d[key]=result.content;
   if(i===0){d.projectName=clean(result.projectName,120);d.summary=clean(result.summary,1200);d.features=Array.isArray(result.features)?result.features:[];}
  }
  const files={html:d.indexHtml,css:d.styleCss,js:d.scriptJs};
  const frontendCheck=validateAppFrontend(files);
  if(!frontendCheck.valid)throw new Error("The edited app failed frontend checks: "+frontendCheck.issues.join("; ")+". The previous project remains unchanged.");
  if(hasSavedBackend){
   files["server.js"]=d.serverJs;files["schema.sql"]=d.schemaSql;files["package.json"]=d.packageJson;files["README.md"]=d.readmeMd;
   const server=files["server.js"],schema=files["schema.sql"],pkg=files["package.json"],readme=files["README.md"];
   const issues=[];
   if(!/DATABASE_URL/.test(server))issues.push("database connection");
   if(!/OWNER_API_KEY/.test(server)||!/timingSafeEqual/.test(server))issues.push("secure owner authentication");
   if(!/authorization|bearer/i.test(server))issues.push("owner authorization header");
   if(!/CREATE TABLE/i.test(schema))issues.push("database schema");
   if(!/\$[1-9][0-9]*/.test(server)&&!/\?/.test(server))issues.push("parameterized SQL");
   if(!/"pg"\s*:/.test(pkg)||!/"start"\s*:/.test(pkg))issues.push("Node/PostgreSQL package setup");
   if(!/DATABASE_URL/.test(readme)||!/OWNER_API_KEY/.test(readme))issues.push("backend setup documentation");
   if(issues.length)throw new Error("The existing full-stack app edit was not saved because it failed checks for "+issues.join(", ")+". The previous project remains unchanged.");
  }
  return {reply:"I've updated the existing app, "+(d.projectName||savedProject.name)+", and preserved its previous direction"+(hasSavedBackend?" and backend files":"" )+".",artifact:{type:"app",title:d.projectName||savedProject.name,summary:d.summary||savedProject.summary,files,features:d.features||[],selectedConcept:clean(savedProject.metadata?.selectedConcept,120)}};
 }
 if(!ctx.selection){
  const appType=detectAppType(brief);
  const p=`Saved project context (continue the same project): ${projectContext}
Act as a senior product designer. App category: ${appType.name}. Required workflows: ${appType.workflows.join("; ")}. Integration limits: ${appType.notes}. App request: ${brief}
${buildQualityContract("app")}
${APP_QUALITY_RULES}
Understand the app category and its real workflows before designing. If this is banking/fintech, design a secure fintech product with account overview, transaction history, beneficiary management and transfer review only as clearly labelled prototype screens; never claim to connect to a bank, move money, verify balances or perform real transfers. Include a security architecture and required regulated banking/payment partner integrations in the designBrief. For any app needing live data, identify the backend/API, database, authentication, authorization, audit logging and deployment components required; do not pretend local demo data is live. Return JSON {"concepts":[{"id":"app-1","title":"...","description":"...","designBrief":"...","screens":["..."],"features":["..."]}]} exactly five genuinely different app product/design directions tailored to the request.`;
  let d=null;try{d=parseJson(await callGemini(p,{json:true,task:"coding"}),null);}catch(error){console.warn("App concept generation unavailable; using category-specific concepts:",error?.message||error);}
  const generated=Array.isArray(d?.concepts)?d.concepts.slice(0,5):[];
  const fallback=makeAppFallbackConcepts(brief);
  const validGenerated=generated.length===5 && generated.every(x=>x && typeof x.title==="string" && x.title.trim() && typeof x.designBrief==="string" && x.designBrief.trim());
  const concepts=validGenerated?generated.map((x,i)=>({...x,id:"app-"+(i+1),kind:"app",screens:Array.isArray(x.screens)?x.screens:appType.workflows.slice(0,5),features:Array.isArray(x.features)?x.features:appType.workflows})):fallback;
  return {reply:"I identified this as a "+appType.name+" app. Here are five "+(validGenerated?"AI-designed":"category-specific fallback")+" product directions based on its actual workflows. Choose one to build.",concepts:concepts.map((x,i)=>({...x,id:x.id||"app-"+(i+1),kind:"app"}))};
 }
 const p=`Saved project context (continue the same project): ${projectContext}
Create a working, responsive browser-based app prototype from this request: ${brief}
${APP_QUALITY_RULES}
Selected direction: ${ctx.selection.title}. ${ctx.selection.designBrief||ctx.selection.description}
Return JSON with projectName, summary, indexHtml, styleCss, scriptJs, optional serverJs, schemaSql, packageJson, readmeMd, features. Make navigation and core interactions work. If the user requested a full-stack/backend app, include all four backend files: Node.js built-in HTTP server, PostgreSQL via pg, parameterized SQL, input validation, secure owner endpoints guarded by OWNER_API_KEY using crypto.timingSafeEqual after equal-length checks, app-specific database tables, and a documented deployment setup. Add POST /api/support/chat using GEMINI_API_KEY and GEMINI_MODEL server-side, rate limits, bounded input and support_conversations storage; never expose keys in frontend. Add a durable reminder_jobs queue with explicit opt-in, unsubscribe and CRON_SECRET-protected worker; never claim messages are sent without a configured provider confirmation. Do not fake payments or external integrations. Clearly label simulated frontend data. For banking/fintech apps, mark all balances and transactions as DEMO data, do not collect real banking credentials or card PINs, do not create fake payment success, and provide a production integration checklist for a licensed bank/payment provider, server-side authorization, encryption, audit logs, fraud controls and applicable regulatory review. Never store secrets in frontend code.`;
 const d={};
 const appFiles=fullStack?["index.html","style.css","script.js","server.js","schema.sql","package.json","README.md"]:["index.html","style.css","script.js"];
 for(let i=0;i<appFiles.length;i++){
  const name=appFiles[i],key=({"index.html":"indexHtml","style.css":"styleCss","script.js":"scriptJs","server.js":"serverJs","schema.sql":"schemaSql","package.json":"packageJson","README.md":"readmeMd"})[name];
  const staged=p+"\n\nSTAGED FILE: Return JSON only with a property named content containing the COMPLETE contents of "+name+". Also include projectName, summary and features on the first file response. Do not return any other files. Keep this file consistent with the selected app and its API/database contract. No markdown fences.";
  const result=parseJson(await callGemini(staged,{json:true,maxOutputTokens:2800,task:"coding"}),null);
  if(typeof result?.content!=="string"||!result.content.trim())throw new Error("The app builder could not complete "+name+". No incomplete app was saved.");
  d[key]=result.content;
  if(i===0){d.projectName=clean(result.projectName,120);d.summary=clean(result.summary,1200);d.features=Array.isArray(result.features)?result.features:[];d.controls=Array.isArray(result.controls)?result.controls:[];}
 }
 if(!d.indexHtml||!d.styleCss||!d.scriptJs)throw new Error("App generation did not return all frontend files.");
 const files={"index.html":d.indexHtml,"style.css":d.styleCss,"script.js":d.scriptJs};
 if(fullStack){const backend={"server.js":clean(d.serverJs,120000),"schema.sql":clean(d.schemaSql,120000),"package.json":clean(d.packageJson,120000),"README.md":clean(d.readmeMd,120000)};for(const [name,content] of Object.entries(backend)){if(!content)throw new Error("The full-stack app builder did not return "+name+". Your selected design has not been lost; retry generation.");}if(!/DATABASE_URL/.test(backend["server.js"])||!/OWNER_API_KEY/.test(backend["server.js"])||!/timingSafeEqual/.test(backend["server.js"])||!/GEMINI_API_KEY/.test(backend["server.js"])||!/support_conversations/i.test(backend["schema.sql"])||!/reminder_jobs/i.test(backend["schema.sql"])||!/"pg"\s*:/.test(backend["package.json"])||!/CRON_SECRET/.test(backend["README.md"]))throw new Error("The full-stack app backend did not pass required security and support checks. Your selected design has not been lost; retry generation.");Object.assign(files,backend);}
 const frontendValidation=validateAppFrontend(files);
 if(!frontendValidation.valid)throw new Error("The generated app failed completeness checks: "+frontendValidation.issues.join("; ")+". No incomplete app was saved.");
 return {reply:`Your ${fullStack?"full-stack app starter":"app prototype"}, ${d.projectName||""}, is ready to test in the preview. ${fullStack?"Configure the server, database and provider credentials using README.md before real customer use.":"This is a frontend prototype; live accounts, payments and customer messaging are not active."}`,artifact:{type:"app",title:d.projectName||"App prototype",summary:d.summary,files,features:d.features||[]}};
}