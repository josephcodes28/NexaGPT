import {callGemini,parseJson,clean} from "../api/_shared.js";
export async function handleApp(ctx){
 const brief=clean(ctx.message,9000);
 const projectContext=JSON.stringify(ctx.projectContext||null);

 const savedProject=ctx.projectContext?.project||null;
 const savedFiles=savedProject?.metadata?.latestArtifactFiles;
 if(!ctx.selection && savedProject?.metadata?.artifactType==="app" && savedFiles?.html && savedFiles?.css && savedFiles?.js && ["edit","continue"].includes(ctx.task?.operation)){
  const p=`Edit the EXISTING app prototype, not a new app. Project: ${clean(savedProject.name,160)}. Summary: ${clean(savedProject.summary,4000)}. User change: ${brief}
Current complete files:
index.html:
${savedFiles.html}
style.css:
${savedFiles.css}
script.js:
${savedFiles.js}
Return JSON {"projectName":"...","summary":"...","indexHtml":"complete HTML","styleCss":"complete CSS","scriptJs":"complete JavaScript","features":["..."]}. Preserve the existing app and all working features, implement the requested change, keep all files complete. Do not claim real backend, authentication or payments.`;
  const d=parseJson(await callGemini(p,{json:true,maxOutputTokens:20000}),null);
  if(!d?.indexHtml||!d?.styleCss||!d?.scriptJs)throw new Error("The existing app was not changed because complete replacement files were not returned.");
  return {reply:`I've updated the existing app, ${d.projectName||savedProject.name}, and preserved its previous direction.`,artifact:{type:"app",title:d.projectName||savedProject.name,summary:d.summary||savedProject.summary,files:{html:d.indexHtml,css:d.styleCss,js:d.scriptJs},features:d.features||[],selectedConcept:clean(savedProject.metadata?.selectedConcept,120)}};
 }
 if(!ctx.selection){
  const p=`Saved project context (continue the same project): ${projectContext}\\nAct as a senior product designer. App request: ${brief}
Understand the app category and its real workflows before designing. If this is banking/fintech, design a secure fintech product with account overview, transaction history, beneficiary management and transfer review only as clearly labelled prototype screens; never claim to connect to a bank, move money, verify balances or perform real transfers. Include a security architecture and required regulated banking/payment partner integrations in the designBrief. For any app needing live data, identify the backend/API, database, authentication, authorization, audit logging and deployment components required; do not pretend local demo data is live. Return JSON {"concepts":[{"id":"app-1","title":"...","description":"...","designBrief":"...","screens":["..."],"features":["..."]}]} exactly five genuinely different app product/design directions tailored to the request.`;
  const d=parseJson(await callGemini(p,{json:true}),null);
  const concepts=Array.isArray(d?.concepts)?d.concepts.slice(0,5):[];
  const fallback=[
   ["Essential Dashboard","A clean overview with important actions first."],
   ["Customer First","A friendly flow focused on onboarding and customer tasks."],
   ["Professional Suite","A structured workspace with detailed tools."],
   ["Premium Experience","A polished premium interface with strong visual hierarchy."],
   ["Simple Mobile","A fast, thumb-friendly mobile-first interface."]
  ];
  for(const [title,design] of fallback){if(concepts.length>=5)break;concepts.push({id:"app-"+(concepts.length+1),title,description:design,designBrief:design+" Tailor screens and workflows to this request: "+brief,screens:["Home","Main workflow","Activity","Profile"],features:["Responsive layout","Working local interactions","Clear navigation"]});}
  return {reply:"I understand the app you want. Choose one of these five app designs. I will build the selected app prototype.",concepts:concepts.map((x,i)=>({...x,id:x.id||"app-"+(i+1),kind:"app"}))};
 }
 const p=`Saved project context (continue the same project): ${projectContext}\\nCreate a working, responsive browser-based app prototype from this request: ${brief}
Selected direction: ${ctx.selection.title}. ${ctx.selection.designBrief||ctx.selection.description}
Return JSON with projectName, summary, indexHtml, styleCss, scriptJs, features. Make navigation and core interactions work locally with sample data. Clearly label simulated data and do not claim a backend, accounts or payments exist. For banking/fintech apps, mark all balances and transactions as DEMO data, do not collect real banking credentials or card PINs, do not create fake payment success, and provide a production integration checklist for a licensed bank/payment provider, server-side authorization, encryption, audit logs, fraud controls and applicable regulatory review. Never store secrets in frontend code.`;
 const d=parseJson(await callGemini(p,{json:true}),null);if(!d?.indexHtml||!d?.styleCss||!d?.scriptJs)throw new Error("App generation did not return all files.");
 return {reply:`Your app prototype, ${d.projectName||""}, is ready to test in the preview.`,artifact:{type:"app",title:d.projectName||"App prototype",summary:d.summary,files:{html:d.indexHtml,css:d.styleCss,js:d.scriptJs},features:d.features||[]}};
}