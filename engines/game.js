import {callGemini,parseJson,clean} from "../api/_shared.js";
import {makeGameFallbackConcepts,detectGameGenre,buildQualityContract} from "../lib/build-spec.js";
const GAME_QUALITY_RULES = "NON-NEGOTIABLE GAME QUALITY RULES:\n- Deliver a complete, genuinely playable game with coherent art direction, polished HUD, clear objectives, progression, feedback and responsive controls. No scratch prototype or unrelated placeholder screens.\n- EVERY visible button and control must work for its stated purpose: start, pause, resume, restart, sound, settings, level selection, back/exit and touch/keyboard controls. No dead buttons or pretend actions.\n- Include all required visual assets. Use complete sprite/texture/model assets, coherent procedural art or detailed self-contained SVG/CSS artwork where appropriate. Never leave broken image paths, empty image boxes or repeated placeholder rectangles.\n- For 3D games, create professionally designed, well-proportioned 3D characters and environments with coherent geometry, materials, lighting, camera framing and animation where appropriate. Do not pass primitive blocks or crude mannequins off as finished characters. If a high-quality model asset cannot be supplied, state the limitation honestly.\n- Make gameplay, collision, scoring, restart and level progression actually work. Keep all controls visible and usable on Android phones.\n- Check the full start-to-gameplay-to-pause/restart journey. Never fake ad rewards, purchases, online multiplayer or saved cloud progress.";

function uniqueMatches(source, pattern, limit=24) {
 const found=[];
 for(const match of String(source||"").matchAll(pattern)){
  const value=String(match[1]||"").trim();
  if(value&&!found.includes(value))found.push(value);
  if(found.length>=limit)break;
 }
 return found;
}
export function summarizeGameFile(name, content) {
 const source=String(content||"");
 if(name==="index.html"){
  const title=(source.match(/<title[^>]*>([\\s\\S]*?)<\\/title>/i)||[])[1]?.replace(/<[^>]+>/g," ").trim()||"";
  const ids=uniqueMatches(source,/\\bid\\s*=\\s*["']([^"']+)["']/gi,40);
  const classes=uniqueMatches(source,/\\bclass\\s*=\\s*["']([^"']+)["']/gi,30).flatMap(x=>x.split(/\\s+/)).filter(Boolean);
  const scripts=uniqueMatches(source,/<script[^>]+src\\s*=\\s*["']([^"']+)["']/gi,8);
  return ["HTML title: "+title,"DOM ids: "+ids.join(", "),"DOM classes: "+[...new Set(classes)].slice(0,40).join(", "),"External scripts: "+scripts.join(", ")].join("\\n").slice(0,1800);
 }
 if(name==="style.css"){
  const selectors=uniqueMatches(source,/(?:^|})\\s*([^@{}][^{}]*)\\{/g,36).map(x=>x.replace(/\\s+/g," ").slice(0,100));
  const media=uniqueMatches(source,/@media\\s*([^{}]+)/g,8);
  return ["CSS selectors: "+selectors.join(" | "),"Media queries: "+media.join(" | ")].join("\\n").slice(0,1800);
 }
 const ids=uniqueMatches(source,/(?:getElementById\\s*\\(|querySelector(?:All)?\\s*\\()\\s*["']#?([^"' )]+)/g,40);
 const classes=uniqueMatches(source,/querySelector(?:All)?\\s*\\(\\s*["']\\.([^"' )]+)/g,30);
 const functions=uniqueMatches(source,/(?:function\\s+|(?:const|let)\\s+)([A-Za-z_$][\\w$]*)\\s*(?:=\\s*(?:async\\s*)?\\(|\\()/g,24);
 const events=uniqueMatches(source,/addEventListener\\s*\\(\\s*["']([^"']+)["']/g,12);
 const storage=uniqueMatches(source,/(?:localStorage|sessionStorage)\\.(?:getItem|setItem)\\s*\\(\\s*["']([^"']+)["']/g,12);
 return ["JavaScript DOM selectors: "+ids.map(x=>"#"+x).concat(classes.map(x=>"."+x)).join(", "),"Functions: "+functions.join(", "),"Events: "+events.join(", "),"Storage keys: "+storage.join(", ")].join("\\n").slice(0,2200);
}
export function buildGameEditPrompt({brief,projectName,summary,files,targetFile,dimension,selectedConcept}={}) {
 const names=["index.html","style.css","script.js"];
 const current=String(files?.[targetFile]||"");
 const companions=names.filter(name=>name!==targetFile).map(name=>name+":\\n"+summarizeGameFile(name,files?.[name])).join("\\n\\n");
 return [
  "Edit the EXISTING playable game project, not a new game.",
  "Project: "+clean(projectName,160)+". Summary: "+clean(summary,1800)+".",
  "User change: "+clean(brief,5000),
  "Game dimension: "+clean(dimension,20)+". Selected concept: "+clean(selectedConcept,120)+".",
  GAME_QUALITY_RULES,
  "Preserve existing gameplay, controls, levels, art direction and working features unless the user explicitly asks to change them. Keep the game mobile-first and usable on Android.",
  "You are editing exactly one file: "+targetFile+". Return the COMPLETE replacement contents for this file, not a patch. Do not return other files.",
  "Companion file interface summaries (do not rewrite these files):\\n"+companions,
  "Current complete contents of "+targetFile+":\\n"+current,
  "Return one valid JSON object only: {\\\"content\\\":\\\"complete replacement file contents\\\"}. Escape all newlines and quotes correctly. No markdown fences or commentary. Do not shorten the file with ellipses, TODOs, placeholders or omitted sections."
 ].join("\\n\\n");
}
\nexport function validateGameFiles(files={},dimension="game"){
 const issues=[];
 const html=String(files["index.html"]||files.html||"");
 const css=String(files["style.css"]||files.css||"");
 const js=String(files["script.js"]||files.js||"");
 if(!/<html\b/i.test(html)||!/<body\b/i.test(html))issues.push("Missing complete HTML document");
 if(!/<body\b[^>]*>[\s\S]*?\S[\s\S]*?<\/body>/i.test(html))issues.push("HTML body is empty");
 if(css.trim().length<120)issues.push("Stylesheet is missing or incomplete");
 if(js.trim().length<120)issues.push("Gameplay script is missing or incomplete");
 if(dimension==="3d"&&!/(THREE\.WebGLRenderer|WebGLRenderer|three(?:\.module)?\.js|from\s*["']three["'])/i.test(js+html))issues.push("Requested 3D game has no verifiable 3D renderer");
 if(dimension==="2d"&&!/(getContext\(["']2d["']\)|CanvasRenderingContext2D|<canvas)/i.test(js+html))issues.push("Requested 2D game has no verifiable 2D canvas renderer");
 return {valid:issues.length===0,issues};
}
export async function handleGame(ctx){
 const brief=clean(ctx.message,9000),projectContext=JSON.stringify(ctx.projectContext||null),selectedDimension=String(ctx.selection?.dimension||"").toLowerCase(),requestedDimension=["2d","3d"].includes(ctx.task?.gameType)?ctx.task.gameType:(selectedDimension.startsWith("2d")?"2d":selectedDimension.startsWith("3d")?"3d":"game");

 const savedProject=ctx.projectContext?.project||null;
 const savedFiles=savedProject?.metadata?.latestArtifactFiles;
 if(!ctx.selection && savedProject?.metadata?.artifactType==="game" && savedFiles?.html && savedFiles?.css && savedFiles?.js && ["edit","continue"].includes(ctx.task?.operation)){
  const d={};
  const files={
   "index.html":savedFiles.html,
   "style.css":savedFiles.css,
   "script.js":savedFiles.js
  };
  const gameFiles=[["index.html","indexHtml"],["style.css","styleCss"],["script.js","scriptJs"]];
  for(let i=0;i<gameFiles.length;i++){
   const [name,key]=gameFiles[i];
   const staged=buildGameEditPrompt({
    brief,
    projectName:savedProject.name,
    summary:savedProject.summary,
    files,
    targetFile:name,
    dimension:requestedDimension,
    selectedConcept:savedProject.metadata?.selectedConcept
   });
   let raw="";
   try{
    raw=await callGemini(staged,{json:true,maxOutputTokens:8192});
   }catch(error){
    throw new Error("The existing game was not changed because AI could not edit "+name+": "+clean(error?.message||"provider unavailable",320));
   }
   const result=parseJson(raw,null);
   if(typeof result?.content!=="string"||!result.content.trim()){
    throw new Error("The existing game was not changed because the AI response for "+name+" was empty, invalid or incomplete JSON. The previous game remains unchanged.");
   }
   d[key]=result.content;
   if(i===0){
    d.projectName=clean(result.projectName,120)||clean(savedProject.name,120);
    d.summary=clean(result.summary,1200)||clean(savedProject.summary,1200);
    d.controls=Array.isArray(result.controls)?result.controls:[];
   }
  }
  const validation=validateGameFiles({"index.html":d.indexHtml,"style.css":d.styleCss,"script.js":d.scriptJs},requestedDimension);
  if(!validation.valid)throw new Error("The edited game failed completeness checks: "+validation.issues.join("; ")+". The previous project remains unchanged.");
  return {reply:`I've updated the existing game, ${d.projectName||savedProject.name}, while preserving its existing game direction.`,artifact:{type:"game",title:d.projectName||savedProject.name,summary:d.summary||savedProject.summary,files:{html:d.indexHtml,css:d.styleCss,js:d.scriptJs},features:d.controls||[],selectedConcept:clean(savedProject.metadata?.selectedConcept,120)}};
 }
 const dimensionRule=requestedDimension==="2d"?"STRICT DIMENSION: This must be a genuine 2D game. Use a 2D camera and flat 2D sprites/shapes; do not create a 3D scene.":requestedDimension==="3d"?"STRICT DIMENSION: This must be a genuine 3D game with a 3D world, perspective camera, depth, and 3D objects. Do not deliver a 2D game or merely a 3D-styled interface.":"Choose the dimension that best fits the request, and clearly state whether it is 2D or 3D.";
 if(!ctx.selection){
  const genre=detectGameGenre(brief);
  const p=`Saved project context (continue the same game): ${projectContext}
You are a senior game designer. Requested genre: ${genre.name}. Genre-specific concept directions: ${JSON.stringify(genre.concepts)}. Game request: ${brief}
${buildQualityContract("game")}
${GAME_QUALITY_RULES}
${dimensionRule}
All five concepts MUST use the requested dimension. For 2D, every concept must use flat 2D gameplay, sprites/shapes and a 2D camera; never describe 3D worlds or 3D cameras. For 3D, every concept must use a spatial 3D world, perspective camera, depth and 3D models; never offer a 2D game. Do not mix dimensions. Each concept must explicitly state dimension. Treat "2D" and "3D" as technical gameplay requirements, not visual themes. Return JSON {"concepts":[{"id":"game-1","title":"...","description":"...","designBrief":"...","dimension":"2D or 3D","mechanics":["..."],"controls":["..."],"previewHtml":"..."}]} with exactly five genuinely different concepts for the requested genre. If the user wants to earn from the game or mentions monetization, include a realistic monetization design in each concept: optional rewarded ads, non-intrusive interstitials where appropriate, cosmetic purchases or premium unlocks; protect gameplay fairness and disclose purchases. Explain that ad-network/payment SDKs, store approval, real traffic and provider accounts are required, and revenue is not guaranteed. Do not insert fake ad views, fake purchases or claim earnings. Each previewHtml MUST be a self-contained, attractive miniature visual game scene (HTML fragment with inline CSS only, no scripts, no external images or URLs) showing the actual game viewpoint, player, environment, obstacles/enemies/collectibles and HUD. Make each of the five previews visually distinct and faithful to the requested dimension: 2D previews use flat side/top-down artwork; 3D previews use a perspective spatial scene illustration with clear depth. The preview must look like a small screenshot of the proposed game, not a text card.`;
  let d=null;try{d=parseJson(await callGemini(p,{json:true}),null);}catch(error){console.warn("Game concept generation unavailable; using genre-specific concepts:",error?.message||error);}
  const generated=Array.isArray(d?.concepts)?d.concepts.slice(0,5):[];
  const dimensionLabel=requestedDimension==="2d"?"2D":requestedDimension==="3d"?"3D":"";
  const validGenerated=generated.length===5 && generated.every(x=>x && typeof x.title==="string" && x.title.trim() && typeof x.designBrief==="string" && x.designBrief.trim() && (!dimensionLabel || String(x.dimension||"").toUpperCase()===dimensionLabel));
  const concepts=validGenerated?generated.map((x,i)=>({...x,id:"game-"+(i+1),kind:"game",dimension:dimensionLabel||x.dimension,previewHtml:typeof x.previewHtml==="string"?x.previewHtml.slice(0,9000):""})):makeGameFallbackConcepts(brief,requestedDimension);
  return {reply:"Here are five game designs tailored to your "+genre.name+" request. "+(validGenerated?"Each concept follows your requested game dimension.":"AI concept generation was unavailable, so these genre-specific fallback directions are shown.")+" Choose one; I will generate a playable browser prototype.",concepts};
 }
 const p=`Saved project context (continue the same game): ${projectContext}
Build a playable browser game prototype. Request: ${brief}
${GAME_QUALITY_RULES}
Selected game: ${ctx.selection.title}. Design: ${ctx.selection.designBrief||ctx.selection.description}. Dimension: ${requestedDimension==="2d"?"2D":requestedDimension==="3d"?"3D":(ctx.selection.dimension||"choose suitable")}. Mechanics: ${JSON.stringify(ctx.selection.mechanics||[])}.
Return JSON: {"projectName":"...","summary":"...","indexHtml":"...","styleCss":"...","scriptJs":"...","controls":["..."]}. It must actually run in a browser and obey the selected dimension exactly. MOBILE-FIRST ANDROID REQUIREMENTS: The primary target is a real Android phone in portrait orientation. Build an immersive game screen that fills the available phone viewport (100dvh with 100svh fallback, viewport-fit=cover, env(safe-area-inset-*) padding). The game screen itself must contain the entire HUD, playfield and all touch controls without requiring page scrolling. Use a compact top HUD, flexible central playfield and a bottom thumb-control zone; keep critical buttons visible above Android navigation/browser safe areas. Provide a deliberate landscape layout too. No desktop-first fixed-width canvas or clipped UI. The game canvas/playfield must resize to the available screen using ResizeObserver or resize events. Put every essential action button and touch control inside the visible game screen; use large thumb-friendly touch targets (at least 44px), avoid controls being covered by Android browser safe areas, and support touch plus keyboard. Include start, pause/restart where appropriate, score/progress, a level progression system and a clear exit/fullscreen-friendly layout. If the user requests thousands of levels (such as 20,000), implement a deterministic procedural generator using a seed, difficulty curve, level metadata and saveable progress; do not hardcode 20,000 duplicated level objects. Explain what is generated and how it is tested. 2D MUST use Canvas 2D or equivalent genuine 2D rendering, not Three.js. 3D MUST use a real 3D scene, perspective camera, depth and 3D objects (Three.js/WebGL); do not fake 3D with flat CSS. Use Three.js from a reputable public CDN only if available; provide a graceful fallback and state that it is a prototype. Treat every game as a potential commercial product. When monetization is requested, include integration-ready adapter functions and a README-style setup summary: rewarded ads only through a configured provider SDK, grant rewards only after provider verification/callback, optional cosmetic or level-pack purchases only after server-side receipt verification, analytics events without unnecessary personal data, consent/privacy requirements, test mode, store approval and age-appropriate safeguards. For browser games, explain the web ad/payment providers needed. Keep the game playable without purchases. Never hardcode ad IDs, simulate completed ad views or purchases, or promise income. Do not hardcode ad IDs, simulate completed ad views or purchases, and never promise income. Never claim Play Store publishing or hosting has occurred.`;
 const d={};
 const gameFiles=[["index.html","indexHtml"],["style.css","styleCss"],["script.js","scriptJs"]];
 for(let i=0;i<gameFiles.length;i++){
  const [name,key]=gameFiles[i];
  const staged=p+"\n\nSTAGED FILE: Return JSON only with a property named content containing the COMPLETE contents of "+name+". Also include projectName, summary and controls on the first file response. Do not return any other files. Keep this file consistent with the selected game, rendering engine, controls and gameplay state. No markdown fences.";
  const result=parseJson(await callGemini(staged,{json:true,maxOutputTokens:2800}),null);
  if(typeof result?.content!=="string"||!result.content.trim())throw new Error("The game builder could not complete "+name+". No incomplete game was saved.");
  d[key]=result.content;
  if(i===0){d.projectName=clean(result.projectName,120);d.summary=clean(result.summary,1200);d.features=Array.isArray(result.features)?result.features:[];d.controls=Array.isArray(result.controls)?result.controls:[];}
 }
 const validation=validateGameFiles({"index.html":d.indexHtml,"style.css":d.styleCss,"script.js":d.scriptJs},requestedDimension);
 if(!validation.valid)throw new Error("The generated game failed its completeness checks: "+validation.issues.join("; ")+". The project was not marked complete; retry generation.");
 return {reply:`Your playable ${d.projectName||"game"} prototype is ready. Use the preview controls to test it and open fullscreen.`,artifact:{type:"game",title:d.projectName||"Game prototype",summary:d.summary,files:{html:d.indexHtml,css:d.styleCss,js:d.scriptJs},features:d.controls||[]}};
}