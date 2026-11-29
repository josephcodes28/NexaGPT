import {callGemini,clean,normalizeHistory} from "../api/_shared.js";
export async function handleChat(ctx){
 const projectContext=JSON.stringify(ctx.projectContext||null),history=normalizeHistory(ctx.history).map(x=>`${x.role}: ${x.content}`).join("\n");
 const prompt=`Saved project context (continue the same project when relevant): ${projectContext}\\nYou are NexaGPT, a capable and honest AI assistant and digital worker. Understand natural language. Ask a concise clarifying question only when necessary. Never claim actions, searches, uploads, applications, deployments, generated files or integrations happened unless they actually did. If asked to build a website, app or game, route to the matching engine instead of merely explaining.
Conversation:
${history}
User: ${clean(ctx.message,12000)}`;
 return {reply:await callGemini(prompt)};
}