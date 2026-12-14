import test from "node:test";
import assert from "node:assert/strict";
import { validateFullStackWebsiteFiles } from "../engines/website.js";

function validProject() {
 return {
  "index.html":'<main><a href="#admin">Owner dashboard</a><section id="admin">Owner</section></main>',
  "style.css":"body{font-family:sans-serif}",
  "script.js":'const token=sessionStorage.getItem("ownerToken");fetch("/api/admin/orders",{headers:{Authorization:"Bearer "+token}});',
  "server.js":'import crypto from "node:crypto";const secret=process.env.OWNER_API_KEY;const auth=req.headers.authorization||"";const token=auth.replace(/^Bearer /i,"");if(!crypto.timingSafeEqual(Buffer.from(token),Buffer.from(secret)))throw new Error("Unauthorized");const db=process.env.DATABASE_URL;',
  "schema.sql":"CREATE TABLE orders(id SERIAL PRIMARY KEY);",
  "package.json":'{"scripts":{"start":"node server.js"},"dependencies":{"pg":"^8.0.0"}}',
  "README.md":"Set DATABASE_URL and OWNER_API_KEY, then npm install and npm start."
 };
}

test("accepts a full-stack website with documented database and guarded owner dashboard",()=>{
 const result=validateFullStackWebsiteFiles(validProject());
 assert.equal(result.valid,true);
 assert.deepEqual(result.issues,[]);
});

test("rejects a backend without timing-safe owner authentication",()=>{
 const files=validProject();
 files["server.js"]=files["server.js"].replace("timingSafeEqual","compare");
 const result=validateFullStackWebsiteFiles(files);
 assert.equal(result.valid,false);
 assert.ok(result.issues.some(issue=>issue.includes("timing-safe")));
});

test("rejects a frontend without a session-only owner token and bearer header",()=>{
 const files=validProject();
 files["script.js"]="fetch('/api/orders')";
 const result=validateFullStackWebsiteFiles(files);
 assert.ok(result.issues.some(issue=>issue.includes("sessionStorage")));
 assert.ok(result.issues.some(issue=>issue.includes("bearer token")));
});

test("allows backend-only output to omit frontend but still requires secure owner API",()=>{
 const files=validProject();
 delete files["index.html"];delete files["style.css"];delete files["script.js"];
 const result=validateFullStackWebsiteFiles(files,{requireFrontend:false});
 assert.equal(result.valid,true);
});
