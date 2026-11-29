import {callGemini,parseJson,clean} from "../api/_shared.js";
export async function handleGame(ctx){
 const brief=clean(ctx.message,9000),projectContext=JSON.stringify(ctx.projectContext||null),requestedDimension=ctx.task?.gameType||"game";
 const dimensionRule=requestedDimension==="2d"?"STRICT DIMENSION: This must be a genuine 2D game. Use a 2D camera and flat 2D sprites/shapes; do not create a 3D scene.":requestedDimension==="3d"?"STRICT DIMENSION: This must be a genuine 3D game with a 3D world, perspective camera, depth, and 3D objects. Do not deliver a 2D game or merely a 3D-styled interface.":"Choose the dimension that best fits the request, and clearly state whether it is 2D or 3D.";
 if(!ctx.selection){
  const p=`Saved project context (continue the same game): ${projectContext}\\nYou are a game concept designer. Game request: ${brief}
${dimensionRule}
All five concepts must obey the requested dimension when it is specified. Return JSON {"concepts":[{"id":"game-1","title":"...","description":"...","designBrief":"...","dimension":"2D or 3D","mechanics":["..."],"controls":["..."]}]} exactly five distinct game concepts relevant to the requested genre. Include a mix of suitable 2D/3D approaches where appropriate.`;
  const d=parseJson(await callGemini(p,{json:true}),null);if(!d?.concepts?.length)throw new Error("Could not create game concepts.");
  return {reply:"Here are five game directions tailored to your idea. Choose one; I'll generate a playable browser prototype with keyboard and touch controls where suitable.",concepts:d.concepts.slice(0,5).map((x,i)=>({...x,id:x.id||`game-${i+1}`,kind:"game"}))};
 }
 const p=`Saved project context (continue the same game): ${projectContext}\\nBuild a playable browser game prototype. Request: ${brief}
Selected game: ${ctx.selection.title}. Design: ${ctx.selection.designBrief||ctx.selection.description}. Dimension: ${requestedDimension==="2d"?"2D":requestedDimension==="3d"?"3D":(ctx.selection.dimension||"choose suitable")}. Mechanics: ${JSON.stringify(ctx.selection.mechanics||[])}.
Return JSON: {"projectName":"...","summary":"...","indexHtml":"...","styleCss":"...","scriptJs":"...","controls":["..."]}. It must actually run in a browser, include a visible game area, start/restart controls, score or progress when appropriate, keyboard controls and mobile touch controls. For a 3D game use WebGL/Three.js from a reputable public CDN only if available; provide a graceful fallback and state that it is a prototype. Never claim Play Store publishing or hosting has occurred.`;
 const d=parseJson(await callGemini(p,{json:true}),null);if(!d?.indexHtml||!d?.styleCss||!d?.scriptJs)throw new Error("Game generation did not return all files.");
 return {reply:`Your playable ${d.projectName||"game"} prototype is ready. Use the preview controls to test it and open fullscreen.`,artifact:{type:"game",title:d.projectName||"Game prototype",summary:d.summary,files:{html:d.indexHtml,css:d.styleCss,js:d.scriptJs},features:d.controls||[]}};
}