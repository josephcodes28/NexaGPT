import {callGemini,parseJson,clean} from "../api/_shared.js";
export async function handleGame(ctx){
 const brief=clean(ctx.message,9000),projectContext=JSON.stringify(ctx.projectContext||null),selectedDimension=String(ctx.selection?.dimension||"").toLowerCase(),requestedDimension=["2d","3d"].includes(ctx.task?.gameType)?ctx.task.gameType:(selectedDimension.startsWith("2d")?"2d":selectedDimension.startsWith("3d")?"3d":"game");

 const savedProject=ctx.projectContext?.project||null;
 const savedFiles=savedProject?.metadata?.latestArtifactFiles;
 if(!ctx.selection && savedProject?.metadata?.artifactType==="game" && savedFiles?.html && savedFiles?.css && savedFiles?.js && ["edit","continue"].includes(ctx.task?.operation)){
  const p=`Edit the EXISTING playable game project, not a new game. Project: ${clean(savedProject.name,160)}. Summary: ${clean(savedProject.summary,4000)}. User change: ${brief}
Preserve the original game's dimension, controls, mechanics and existing levels unless the user asks to change them.
Current complete files:
index.html:
${savedFiles.html}
style.css:
${savedFiles.css}
script.js:
${savedFiles.js}
Return JSON {"projectName":"...","summary":"...","indexHtml":"complete HTML","styleCss":"complete CSS","scriptJs":"complete JavaScript","controls":["..."]}. Preserve all working gameplay, implement the requested change, keep all files complete and mobile-first. Do not claim Play Store publishing or hosting has occurred.`;
  const d=parseJson(await callGemini(p,{json:true,maxOutputTokens:20000}),null);
  if(!d?.indexHtml||!d?.styleCss||!d?.scriptJs)throw new Error("The existing game was not changed because complete replacement files were not returned.");
  return {reply:`I've updated the existing game, ${d.projectName||savedProject.name}, while preserving its existing game direction.`,artifact:{type:"game",title:d.projectName||savedProject.name,summary:d.summary||savedProject.summary,files:{html:d.indexHtml,css:d.styleCss,js:d.scriptJs},features:d.controls||[],selectedConcept:clean(savedProject.metadata?.selectedConcept,120)}};
 }
 const dimensionRule=requestedDimension==="2d"?"STRICT DIMENSION: This must be a genuine 2D game. Use a 2D camera and flat 2D sprites/shapes; do not create a 3D scene.":requestedDimension==="3d"?"STRICT DIMENSION: This must be a genuine 3D game with a 3D world, perspective camera, depth, and 3D objects. Do not deliver a 2D game or merely a 3D-styled interface.":"Choose the dimension that best fits the request, and clearly state whether it is 2D or 3D.";
 if(!ctx.selection){
  const p=`Saved project context (continue the same game): ${projectContext}\\nYou are a game concept designer. Game request: ${brief}
${dimensionRule}
All five concepts MUST use the requested dimension. For 2D, every concept must use flat 2D gameplay, sprites/shapes and a 2D camera; never describe 3D worlds or 3D cameras. For 3D, every concept must use a spatial 3D world, perspective camera, depth and 3D models; never offer a 2D game. Do not mix dimensions. Each concept must explicitly state dimension. Treat "2D" and "3D" as technical gameplay requirements, not visual themes. Return JSON {"concepts":[{"id":"game-1","title":"...","description":"...","designBrief":"...","dimension":"2D or 3D","mechanics":["..."],"controls":["..."],"previewHtml":"..."}]} with exactly five genuinely different concepts for the requested genre. If the user wants to earn from the game or mentions monetization, include a realistic monetization design in each concept: optional rewarded ads, non-intrusive interstitials where appropriate, cosmetic purchases or premium unlocks; protect gameplay fairness and disclose purchases. Explain that ad-network/payment SDKs, store approval, real traffic and provider accounts are required, and revenue is not guaranteed. Do not insert fake ad views, fake purchases or claim earnings. Each previewHtml MUST be a self-contained, attractive miniature visual game scene (HTML fragment with inline CSS only, no scripts, no external images or URLs) showing the actual game viewpoint, player, environment, obstacles/enemies/collectibles and HUD. Make each of the five previews visually distinct and faithful to the requested dimension: 2D previews use flat side/top-down artwork; 3D previews use a perspective spatial scene illustration with clear depth. The preview must look like a small screenshot of the proposed game, not a text card.`;
  const d=parseJson(await callGemini(p,{json:true}),null);
  const concepts=Array.isArray(d?.concepts)?d.concepts.slice(0,5):[];
  const fallback=[
   ["Arcade Challenge","Fast score-based gameplay with escalating difficulty."],
   ["Adventure Quest","Explore stages, collect items and unlock new areas."],
   ["Survival Run","Avoid hazards and survive as long as possible."],
   ["Puzzle World","Solve increasingly clever challenges and earn progress."],
   ["Skill Championship","Compete against timed objectives and beat personal records."]
  ];
  for(const [title,design] of fallback){if(concepts.length>=5)break;concepts.push({id:"game-"+(concepts.length+1),title,description:design,designBrief:design+" Tailor mechanics, world and player goal to this request: "+brief,dimension:requestedDimension==="2d"?"2D":requestedDimension==="3d"?"3D":"2D",mechanics:["Progressive levels","Score and feedback","Touch-friendly controls"],controls:["Touch","Keyboard"]});}
  return {reply:"Here are five game designs tailored to your idea. Choose one; I will generate a playable browser prototype.",concepts:concepts.map((x,i)=>({...x,id:x.id||"game-"+(i+1),kind:"game"}))};
 }
 const p=`Saved project context (continue the same game): ${projectContext}\\nBuild a playable browser game prototype. Request: ${brief}
Selected game: ${ctx.selection.title}. Design: ${ctx.selection.designBrief||ctx.selection.description}. Dimension: ${requestedDimension==="2d"?"2D":requestedDimension==="3d"?"3D":(ctx.selection.dimension||"choose suitable")}. Mechanics: ${JSON.stringify(ctx.selection.mechanics||[])}.
Return JSON: {"projectName":"...","summary":"...","indexHtml":"...","styleCss":"...","scriptJs":"...","controls":["..."]}. It must actually run in a browser and obey the selected dimension exactly. MOBILE-FIRST ANDROID REQUIREMENTS: The primary target is a real Android phone in portrait orientation. Build an immersive game screen that fills the available phone viewport (100dvh with 100svh fallback, viewport-fit=cover, env(safe-area-inset-*) padding). The game screen itself must contain the entire HUD, playfield and all touch controls without requiring page scrolling. Use a compact top HUD, flexible central playfield and a bottom thumb-control zone; keep critical buttons visible above Android navigation/browser safe areas. Provide a deliberate landscape layout too. No desktop-first fixed-width canvas or clipped UI. The game canvas/playfield must resize to the available screen using ResizeObserver or resize events. Put every essential action button and touch control inside the visible game screen; use large thumb-friendly touch targets (at least 44px), avoid controls being covered by Android browser safe areas, and support touch plus keyboard. Include start, pause/restart where appropriate, score/progress, and a clear exit/fullscreen-friendly layout. 2D MUST use Canvas 2D or equivalent genuine 2D rendering, not Three.js. 3D MUST use a real 3D scene, perspective camera, depth and 3D objects (Three.js/WebGL); do not fake 3D with flat CSS. Use Three.js from a reputable public CDN only if available; provide a graceful fallback and state that it is a prototype. If monetization is requested, include integration-ready hooks and a README-style setup summary in the game summary/features: ad provider SDK and placement configuration, rewarded-ad callback only after provider confirmation, optional in-app purchase provider verification, consent/privacy requirements and testing mode. Do not hardcode ad IDs, simulate completed ad views or purchases, and never promise income. Never claim Play Store publishing or hosting has occurred.`;
 const d=parseJson(await callGemini(p,{json:true}),null);if(!d?.indexHtml||!d?.styleCss||!d?.scriptJs)throw new Error("Game generation did not return all files.");
 return {reply:`Your playable ${d.projectName||"game"} prototype is ready. Use the preview controls to test it and open fullscreen.`,artifact:{type:"game",title:d.projectName||"Game prototype",summary:d.summary,files:{html:d.indexHtml,css:d.styleCss,js:d.scriptJs},features:d.controls||[]}};
}