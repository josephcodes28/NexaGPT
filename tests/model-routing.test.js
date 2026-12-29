import test from "node:test";
import assert from "node:assert/strict";
import {getAIProviderStatus,getModelProfile,inferModelTask,normalizeModelTask} from "../lib/model-router.js";

test("model router recognizes the main NexaGPT task categories",()=>{
 assert.equal(normalizeModelTask("coding"),"coding");
 assert.equal(normalizeModelTask("unknown-task"),"general");
 assert.equal(inferModelTask("You are NexaGPT's senior full-stack architect. Generate index.html, style.css and script.js."),"coding");
 assert.equal(inferModelTask("Rank these real web search results for remote job opportunities."),"research");
 assert.equal(inferModelTask("Review my BusinessOS sales and profit and loss."),"business");
 assert.equal(inferModelTask("Solve this algebra equation and teach me."),"reasoning");
 assert.equal(inferModelTask("Hello, how are you?"),"chat");
 assert.equal(getModelProfile("coding").geminiModel,"gemini-3.8-flash");
 assert.equal(getModelProfile("chat").geminiModel,"gemini-3.5-flash-lite");
 assert.equal(getModelProfile("coding").groqModel,"openai/gpt-oss-120b");
 assert.equal(getModelProfile("business").groqModel,"openai/gpt-oss-20b");
});

test("task-specific model settings override shared model defaults",()=>{
 const old={GEMINI_MODEL:process.env.GEMINI_MODEL,GEMINI_CODING_MODEL:process.env.GEMINI_CODING_MODEL,GROQ_MODEL:process.env.GROQ_MODEL,GROQ_CODING_MODEL:process.env.GROQ_CODING_MODEL};
 try{
  process.env.GEMINI_MODEL="gemini-shared-test";process.env.GEMINI_CODING_MODEL="gemini-code-test";
  process.env.GROQ_MODEL="groq-shared-test";process.env.GROQ_CODING_MODEL="groq-code-test";
  const profile=getModelProfile("coding");
  assert.equal(profile.geminiModel,"gemini-code-test");assert.equal(profile.groqModel,"groq-code-test");
 }finally{for(const [key,value] of Object.entries(old)){if(value===undefined)delete process.env[key];else process.env[key]=value;}}
});

test("provider status exposes availability but never provider credentials",()=>{
 const old={GEMINI_API_KEY:process.env.GEMINI_API_KEY,GROQ_API_KEY:process.env.GROQ_API_KEY};
 try{
  process.env.GEMINI_API_KEY="private-gemini-test-secret";delete process.env.GROQ_API_KEY;
  const status=getAIProviderStatus();
  assert.equal(status.mode,"automatic");assert.equal(status.providers.find(x=>x.id==="google").configured,true);
  assert.equal(status.providers.find(x=>x.id==="groq").configured,false);
  assert.ok(!JSON.stringify(status).includes("private-gemini-test-secret"));
  assert.ok(status.tasks.some(x=>x.task==="coding"));
 }finally{for(const [key,value] of Object.entries(old)){if(value===undefined)delete process.env[key];else process.env[key]=value;}}
});
