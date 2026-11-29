import {callGemini,clean} from "../api/_shared.js";
export async function handleIdeas(ctx){
 const brief=clean(ctx.message,6000),prompt=`Help develop YouTube channel niches and video ideas. User request: ${brief}
Give 8 specific niche/video directions. For each include audience, content angle, sample video titles and practical production difficulty. Avoid promising income or guaranteed virality.`;
 const text=await callGemini(prompt);return {reply:text};
}