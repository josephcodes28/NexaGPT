import test from "node:test";
import assert from "node:assert/strict";
import { validateFullStackWebsiteFiles } from "../engines/website.js";

function validProject() {
 return {
  "index.html":'<main><a href="#admin">Owner dashboard</a><section id="admin">Owner <input type="file" id="gallery-upload"><button>Schedule reminder</button></section><p>Messages may be stored.</p></main>',
  "style.css":"body{font-family:sans-serif}",
  "script.js":'const token=sessionStorage.getItem("ownerToken");fetch("/api/admin/orders",{headers:{Authorization:"Bearer "+token}});fetch("/api/support/chat",{method:"POST"});fetch("/api/admin/media/upload-url",{method:"POST",headers:{Authorization:"Bearer "+token}});fetch("/api/admin/reminders",{method:"POST",headers:{Authorization:"Bearer "+token}});',
  "server.js":'import crypto from "node:crypto";import { Pool } from "pg";import { createServer } from "node:http";const db=new Pool({connectionString:process.env.DATABASE_URL});const server=createServer(()=>{});server.listen(process.env.PORT||3000);const secret=process.env.OWNER_API_KEY;const auth=req.headers.authorization||"";const token=auth.replace(/^Bearer /i,"");const a=Buffer.from(token),b=Buffer.from(secret);if(a.length!==b.length||!crypto.timingSafeEqual(a,b))throw new Error("Unauthorized");const model=process.env.GEMINI_MODEL;const key=process.env.GEMINI_API_KEY;const supportRoute="/api/support/chat";if(url.pathname==="/api/support/chat"&&req.method==="POST"){}if(url.pathname==="/api/admin/orders"&&req.method==="GET"){if(!isOwnerAuthorized(req))throw new Error("Unauthorized");db.query("SELECT * FROM orders");}if(url.pathname==="/api/admin/media/upload-url"&&req.method==="POST"){if(!isOwnerAuthorized(req))throw new Error("Unauthorized");}if(url.pathname==="/api/admin/reminders"&&req.method==="POST"){if(!isOwnerAuthorized(req))throw new Error("Unauthorized");}const bucket=process.env.S3_BUCKET;const signed= new PutObjectCommand({});getSignedUrl(client,signed);const cron=process.env.CRON_SECRET;const reminderQueue="reminder_jobs";db.query("SELECT * FROM orders WHERE id = $1",[orderId]);',
  "schema.sql":"CREATE TABLE orders(id SERIAL PRIMARY KEY); CREATE TABLE support_conversations(id SERIAL PRIMARY KEY); CREATE TABLE media_assets(id SERIAL PRIMARY KEY); CREATE TABLE reminder_jobs(id SERIAL PRIMARY KEY);",
  "package.json":'{"scripts":{"start":"node server.js"},"dependencies":{"pg":"^8.0.0","@aws-sdk/client-s3":"^3.0.0","@aws-sdk/s3-request-presigner":"^3.0.0"}}',
  "README.md":"Set DATABASE_URL, OWNER_API_KEY, GEMINI_API_KEY, GEMINI_MODEL, S3_BUCKET, AWS_REGION and CRON_SECRET, then npm install and npm start."
 };
}

test("accepts a full-stack website with secure owner API and customer support",()=>{
 const result=validateFullStackWebsiteFiles(validProject());
 assert.equal(result.valid,true);
 assert.deepEqual(result.issues,[]);
});

test("rejects frontend API calls that have no matching backend route",()=>{
 const files=validProject();
 files["server.js"]=files["server.js"].replace('if(url.pathname==="/api/admin/orders"&&req.method==="GET"){if(!isOwnerAuthorized(req))throw new Error("Unauthorized");db.query("SELECT * FROM orders");}','');
 const result=validateFullStackWebsiteFiles(files);
 assert.equal(result.valid,false);
 assert.ok(result.issues.some(issue=>issue.includes("/api/admin/orders")));
});

test("rejects a backend route that uses the wrong HTTP method",()=>{
 const files=validProject();
 files["server.js"]=files["server.js"].replace('req.method==="GET"','req.method==="POST"');
 const result=validateFullStackWebsiteFiles(files);
 assert.equal(result.valid,false);
 assert.ok(result.issues.some(issue=>issue.includes("GET /api/admin/orders")));
});

test("requires a real customer-support POST route even if the frontend forgets to call it",()=>{
 const files=validProject();
 files["server.js"]=files["server.js"].replace('if(url.pathname==="/api/support/chat"&&req.method==="POST"){}','');
 const result=validateFullStackWebsiteFiles(files);
 assert.equal(result.valid,false);
 assert.ok(result.issues.some(issue=>issue.includes("POST /api/support/chat")));
});

test("requires the frontend to connect the owner dashboard to an admin API",()=>{
 const files=validProject();
 files["script.js"]=files["script.js"].replace('fetch("/api/admin/orders",{headers:{Authorization:"Bearer "+token}});','');
 files["script.js"]=files["script.js"].replace('fetch("/api/admin/media/upload-url",{method:"POST",headers:{Authorization:"Bearer "+token}});','');
 files["script.js"]=files["script.js"].replace('fetch("/api/admin/reminders",{method:"POST",headers:{Authorization:"Bearer "+token}});','');
 const result=validateFullStackWebsiteFiles(files);
 assert.equal(result.valid,false);
 assert.ok(result.issues.some(issue=>issue.includes("owner dashboard to an admin API")));
});

test("rejects an owner API route when its handler does not enforce owner authentication",()=>{
 const files=validProject();
 files["server.js"]=files["server.js"].replace('if(!isOwnerAuthorized(req))throw new Error("Unauthorized");','');
 const result=validateFullStackWebsiteFiles(files);
 assert.equal(result.valid,false);
 assert.ok(result.issues.some(issue=>issue.includes("does not enforce owner authentication inside its handler")));
});

test("rejects an owner GET route that does not retrieve its records inside the handler",()=>{
 const files=validProject();
 files["server.js"]=files["server.js"].replace('db.query("SELECT * FROM orders");','');
 files["server.js"] += ' db.query("SELECT * FROM orders");';
 const result=validateFullStackWebsiteFiles(files);
 assert.equal(result.valid,false);
 assert.ok(result.issues.some(issue=>issue.includes("must retrieve its orders records")));
});

test("rejects a backend that only mentions a route but never handles it",()=>{
 const files=validProject();
 files["server.js"]=files["server.js"].replace('if(url.pathname==="/api/admin/orders"&&req.method==="GET"){if(!isOwnerAuthorized(req))throw new Error("Unauthorized");db.query("SELECT * FROM orders");}','');
 const result=validateFullStackWebsiteFiles(files);
 assert.equal(result.valid,false);
 assert.ok(result.issues.some(issue=>issue.includes("no matching route handler")));
});

test("rejects a backend that declares pg but never creates a PostgreSQL client",()=>{
 const files=validProject();
 files["server.js"]=files["server.js"].replace('const db=new Pool({connectionString:process.env.DATABASE_URL});','const db=process.env.DATABASE_URL;');
 const result=validateFullStackWebsiteFiles(files);
 assert.equal(result.valid,false);
 assert.ok(result.issues.some(issue=>issue.includes("real PostgreSQL Pool or Client")));
});

test("rejects a PostgreSQL client that is not configured with DATABASE_URL",()=>{
 const files=validProject();
 files["server.js"]=files["server.js"].replace("connectionString:process.env.DATABASE_URL","connectionString:\"postgres://hardcoded\"");
 const result=validateFullStackWebsiteFiles(files);
 assert.equal(result.valid,false);
 assert.ok(result.issues.some(issue=>issue.includes("configured with DATABASE_URL")));
});

test("rejects a backend that never starts listening on its configured port",()=>{
 const files=validProject();
 files["server.js"]=files["server.js"].replace("server.listen(process.env.PORT||3000);","");
 const result=validateFullStackWebsiteFiles(files);
 assert.equal(result.valid,false);
 assert.ok(result.issues.some(issue=>issue.includes("start an HTTP server on the configured PORT")));
});

test("rejects a backend without timing-safe owner authentication",()=>{
 const files=validProject();
 files["server.js"]=files["server.js"].replace("timingSafeEqual","compare");
 const result=validateFullStackWebsiteFiles(files);
 assert.equal(result.valid,false);
 assert.ok(result.issues.some(issue=>issue.includes("timing-safe")));
});

test("rejects timing-safe comparison without an equal-buffer-length guard",()=>{
 const files=validProject();
 files["server.js"]=files["server.js"].replace("a.length!==b.length||","");
 const result=validateFullStackWebsiteFiles(files);
 assert.equal(result.valid,false);
 assert.ok(result.issues.some(issue=>issue.includes("equal buffer lengths")));
});

test("rejects a frontend without a session-only owner token and bearer header",()=>{
 const files=validProject();
 files["script.js"]="fetch('/api/orders')";
 const result=validateFullStackWebsiteFiles(files);
 assert.ok(result.issues.some(issue=>issue.includes("sessionStorage")));
 assert.ok(result.issues.some(issue=>issue.includes("bearer token")));

});

test("rejects backend SQL that references a table missing from schema.sql",()=>{
 const files=validProject();
 files["schema.sql"]=files["schema.sql"].replace("CREATE TABLE orders(id SERIAL PRIMARY KEY);","");
 const result=validateFullStackWebsiteFiles(files);
 assert.equal(result.valid,false);
 assert.ok(result.issues.some(issue=>issue.includes("table 'orders'")&&issue.includes("schema.sql")));
});

test("does not require optional Gemini support for every backend",()=>{
 const files=validProject();
 files["server.js"]=files["server.js"].replace("GEMINI_API_KEY","");
 const result=validateFullStackWebsiteFiles(files);
 assert.equal(result.valid,true,result.issues.join("; "));
});

test("allows backend-only output to omit frontend and unrelated optional integrations",()=>{
 const files=validProject();
 delete files["index.html"];delete files["style.css"];delete files["script.js"];
 const result=validateFullStackWebsiteFiles(files,{requireFrontend:false});
 assert.equal(result.valid,true);
});

test("requires the industry-specific customer workflow in frontend, backend and schema",()=>{
 const files=validProject();
 files["schema.sql"] += " CREATE TABLE bookings(id SERIAL PRIMARY KEY, date DATE NOT NULL, time TIME NOT NULL, UNIQUE(date,time));";
 files["server.js"] += ' if(url.pathname==="/api/bookings"&&req.method==="POST"){db.query("SELECT id FROM bookings WHERE date = $1 AND time = $2",[date,time]);if(conflict)return res.status(409).json({error:"Slot unavailable"});if(error?.code==="23505")return res.status(409).json({error:"Slot unavailable"});db.query("INSERT INTO bookings(id) VALUES ($1)",[bookingId]);}';
 files["script.js"] += 'fetch("/api/bookings",{method:"POST",body:JSON.stringify({date:"2026-12-22"})});';
 const result=validateFullStackWebsiteFiles(files,{blueprint:{industry:"barber"}});
 assert.equal(result.valid,true,result.issues.join("; "));
});

test("accepts a composite booking unique constraint when date and time columns are reversed",()=>{
 const files=validProject();
 files["schema.sql"] += " CREATE TABLE bookings(id SERIAL PRIMARY KEY, date DATE NOT NULL, time TIME NOT NULL, UNIQUE(time,date));";
 files["server.js"] += ' if(url.pathname==="/api/bookings"&&req.method==="POST"){db.query("SELECT id FROM bookings WHERE date = $1 AND time = $2",[date,time]);if(conflict)return res.status(409).json({error:"Slot unavailable"});if(error?.code==="23505")return res.status(409).json({error:"Slot unavailable"});db.query("INSERT INTO bookings(id) VALUES ($1)",[bookingId]);}';
 files["script.js"] += 'fetch("/api/bookings",{method:"POST",body:JSON.stringify({date:"2026-12-22"})});';
 const result=validateFullStackWebsiteFiles(files,{blueprint:{industry:"barber"}});
 assert.equal(result.valid,true,result.issues.join("; "));
});

test("rejects a booking table when only a different table has the composite unique constraint",()=>{
 const files=validProject();
 files["schema.sql"] += " CREATE TABLE bookings(id SERIAL PRIMARY KEY, date DATE NOT NULL, time TIME NOT NULL); CREATE TABLE archived_bookings(date DATE, time TIME, UNIQUE(date,time));";
 files["server.js"] += ' if(url.pathname==="/api/bookings"&&req.method==="POST"){db.query("SELECT id FROM bookings WHERE date = $1 AND time = $2",[date,time]);if(conflict)return res.status(409).json({error:"Slot unavailable"});if(error?.code==="23505")return res.status(409).json({error:"Slot unavailable"});db.query("INSERT INTO bookings(id) VALUES ($1)",[bookingId]);}';
 files["script.js"] += 'fetch("/api/bookings",{method:"POST",body:JSON.stringify({date:"2026-12-22"})});';
 const result=validateFullStackWebsiteFiles(files,{blueprint:{industry:"barber"}});
 assert.equal(result.valid,false);
 assert.ok(result.issues.some(issue=>issue.includes("UNIQUE date-and-time booking constraint")));
});

test("accepts a composite unique index scoped to the booking table",()=>{
 const files=validProject();
 files["schema.sql"] += " CREATE TABLE bookings(id SERIAL PRIMARY KEY, date DATE NOT NULL, time TIME NOT NULL); CREATE UNIQUE INDEX bookings_slot_unique ON bookings (time,date);";
 files["server.js"] += ' if(url.pathname==="/api/bookings"&&req.method==="POST"){db.query("SELECT id FROM bookings WHERE date = $1 AND time = $2",[date,time]);if(conflict)return res.status(409).json({error:"Slot unavailable"});if(error?.code==="23505")return res.status(409).json({error:"Slot unavailable"});db.query("INSERT INTO bookings(id) VALUES ($1)",[bookingId]);}';
 files["script.js"] += 'fetch("/api/bookings",{method:"POST",body:JSON.stringify({date:"2026-12-22"})});';
 const result=validateFullStackWebsiteFiles(files,{blueprint:{industry:"barber"}});
 assert.equal(result.valid,true,result.issues.join("; "));
});

test("rejects a booking route when the INSERT exists only outside that route",()=>{
 const files=validProject();
 files["schema.sql"] += " CREATE TABLE bookings(id SERIAL PRIMARY KEY, date DATE NOT NULL, time TIME NOT NULL, UNIQUE(date,time));";
 files["server.js"] += ' db.query("INSERT INTO bookings(id) VALUES ($1)",[bookingId]); if(url.pathname==="/api/bookings"&&req.method==="POST"){db.query("SELECT id FROM bookings WHERE date = $1 AND time = $2",[date,time]);if(conflict)return res.status(409).json({error:"Slot unavailable"});if(error?.code==="23505")return res.status(409).json({error:"Slot unavailable"});}';
 files["script.js"] += 'fetch("/api/bookings",{method:"POST",body:JSON.stringify({date:"2026-12-22"})});';
 const result=validateFullStackWebsiteFiles(files,{blueprint:{industry:"barber"}});
 assert.equal(result.valid,false);
 assert.ok(result.issues.some(issue=>issue.includes("inside the matching POST handler")));
});

test("rejects customer workflow inserts that interpolate values instead of using SQL parameters",()=>{
 const files=validProject();
 files["schema.sql"] += " CREATE TABLE bookings(id SERIAL PRIMARY KEY, date DATE NOT NULL, time TIME NOT NULL, UNIQUE(date,time));";
 files["server.js"] += ' if(url.pathname==="/api/bookings"&&req.method==="POST"){db.query("SELECT id FROM bookings WHERE date = $1 AND time = $2",[date,time]);if(conflict)return res.status(409).json({error:"Slot unavailable"});if(error?.code==="23505")return res.status(409).json({error:"Slot unavailable"});db.query("INSERT INTO bookings(date,time) VALUES (\'2026-12-22\',\'10:00\')");}';
 files["script.js"] += 'fetch("/api/bookings",{method:"POST",body:JSON.stringify({date:"2026-12-22"})});';
 const result=validateFullStackWebsiteFiles(files,{blueprint:{industry:"barber"}});
 assert.equal(result.valid,false);
 assert.ok(result.issues.some(issue=>issue.includes("parameterized INSERT INTO bookings")));
});

test("accepts booking conflict handling with ON CONFLICT in the booking route",()=>{
 const files=validProject();
 files["schema.sql"] += " CREATE TABLE bookings(id SERIAL PRIMARY KEY, date DATE NOT NULL, time TIME NOT NULL, UNIQUE(date,time));";
 files["server.js"] += ' if(url.pathname==="/api/bookings"&&req.method==="POST"){db.query("SELECT id FROM bookings WHERE date = $1 AND time = $2",[date,time]);if(conflict)return res.status(409).json({error:"Slot unavailable"});db.query("INSERT INTO bookings(id) VALUES ($1) ON CONFLICT (date,time) DO NOTHING",[bookingId]);}';
 files["script.js"] += 'fetch("/api/bookings",{method:"POST",body:JSON.stringify({date:"2026-12-22"})});';
 const result=validateFullStackWebsiteFiles(files,{blueprint:{industry:"barber"}});
 assert.equal(result.valid,true,result.issues.join("; "));
});

test("rejects an industry website with no frontend booking submission",()=>{
 const files=validProject();
 files["schema.sql"] += " CREATE TABLE bookings(id SERIAL PRIMARY KEY, date DATE NOT NULL, time TIME NOT NULL, UNIQUE(date,time));";
 files["server.js"] += ' if(url.pathname==="/api/bookings"&&req.method==="POST"){}';
 const result=validateFullStackWebsiteFiles(files,{blueprint:{industry:"barber"}});
 assert.equal(result.valid,false);
 assert.ok(result.issues.some(issue=>issue.includes("Frontend is missing the required POST /api/bookings")));
});

test("rejects an industry website with no backend booking handler",()=>{
 const files=validProject();
 files["schema.sql"] += " CREATE TABLE bookings(id SERIAL PRIMARY KEY, date DATE NOT NULL, time TIME NOT NULL, UNIQUE(date,time));";
 files["script.js"] += 'fetch("/api/bookings",{method:"POST"});';
 const result=validateFullStackWebsiteFiles(files,{blueprint:{industry:"barber"}});
 assert.equal(result.valid,false);
 assert.ok(result.issues.some(issue=>issue.includes("Backend is missing the required POST /api/bookings")));
});

test("rejects an industry workflow route that never inserts a customer record",()=>{
 const files=validProject();
 files["schema.sql"] += " CREATE TABLE bookings(id SERIAL PRIMARY KEY, date DATE NOT NULL, time TIME NOT NULL, UNIQUE(date,time));";
 files["server.js"] += ' if(url.pathname==="/api/bookings"&&req.method==="POST"){}';
 files["script.js"] += 'fetch("/api/bookings",{method:"POST"});';
 const result=validateFullStackWebsiteFiles(files,{blueprint:{industry:"barber"}});
 assert.equal(result.valid,false);
 assert.ok(result.issues.some(issue=>issue.includes("inside the matching POST handler")));
});

test("rejects an industry website with no matching workflow database table",()=>{
 const files=validProject();
 files["server.js"] += ' if(url.pathname==="/api/bookings"&&req.method==="POST"){}';
 files["script.js"] += 'fetch("/api/bookings",{method:"POST"});';
 const result=validateFullStackWebsiteFiles(files,{blueprint:{industry:"barber"}});
 assert.equal(result.valid,false);
 assert.ok(result.issues.some(issue=>issue.includes("missing the required bookings table")));
});

test("rejects booking workflows that do not check for an occupied slot",()=>{
 const files=validProject();
 files["schema.sql"] += " CREATE TABLE bookings(id SERIAL PRIMARY KEY, date DATE NOT NULL, time TIME NOT NULL, UNIQUE(date,time));";
 files["server.js"] += ' if(url.pathname==="/api/bookings"&&req.method==="POST"){db.query("INSERT INTO bookings(id) VALUES ($1)",[bookingId]);}';
 files["script.js"] += 'fetch("/api/bookings",{method:"POST"});';
 const result=validateFullStackWebsiteFiles(files,{blueprint:{industry:"barber"}});
 assert.equal(result.valid,false);
 assert.ok(result.issues.some(issue=>issue.includes("both the requested date and time")));
});
test("rejects booking workflows when the date/time lookup exists only outside the POST handler",()=>{
 const files=validProject();
 files["schema.sql"] += " CREATE TABLE bookings(id SERIAL PRIMARY KEY, date DATE NOT NULL, time TIME NOT NULL, UNIQUE(date,time));";
 files["server.js"] += ' db.query("SELECT id FROM bookings WHERE date = $1 AND time = $2",[date,time]); if(url.pathname==="/api/bookings"&&req.method==="POST"){if(conflict)return res.status(409).json({error:"Slot unavailable"});db.query("INSERT INTO bookings(id) VALUES ($1)",[bookingId]);}';
 files["script.js"] += 'fetch("/api/bookings",{method:"POST",body:JSON.stringify({date:"2026-12-22"})});';
 const result=validateFullStackWebsiteFiles(files,{blueprint:{industry:"barber"}});
 assert.equal(result.valid,false);
 assert.ok(result.issues.some(issue=>issue.includes("both the requested date and time")));
});

test("rejects booking workflows that do not return HTTP 409 for an occupied slot",()=>{
 const files=validProject();
 files["schema.sql"] += " CREATE TABLE bookings(id SERIAL PRIMARY KEY, date DATE NOT NULL, time TIME NOT NULL, UNIQUE(date,time));";
 files["server.js"] += ' if(url.pathname==="/api/bookings"&&req.method==="POST"){db.query("SELECT id FROM bookings WHERE date = $1 AND time = $2",[date,time]);db.query("INSERT INTO bookings(id) VALUES ($1)",[bookingId]);}';
 files["script.js"] += 'fetch("/api/bookings",{method:"POST"});';
 const result=validateFullStackWebsiteFiles(files,{blueprint:{industry:"barber"}});
 assert.equal(result.valid,false);
 assert.ok(result.issues.some(issue=>issue.includes("HTTP 409")));
});


test("rejects booking workflows whose conflict lookup ignores the requested date or time",()=>{
 const files=validProject();
 files["schema.sql"] += " CREATE TABLE bookings(id SERIAL PRIMARY KEY, date DATE NOT NULL, time TIME NOT NULL, UNIQUE(date,time));";
 files["server.js"] += ' if(url.pathname==="/api/bookings"&&req.method==="POST"){db.query("SELECT id FROM bookings WHERE date = $1",[date]);if(conflict)return res.status(409).json({error:"Slot unavailable"});db.query("INSERT INTO bookings(id) VALUES ($1)",[bookingId]);}';
 files["script.js"] += 'fetch("/api/bookings",{method:"POST"});';
 const result=validateFullStackWebsiteFiles(files,{blueprint:{industry:"barber"}});
 assert.equal(result.valid,false);
 assert.ok(result.issues.some(issue=>issue.includes("both the requested date and time")));
});

test("does not accept an unrelated HTTP 409 elsewhere in the backend as booking conflict handling",()=>{
 const files=validProject();
 files["schema.sql"] += " CREATE TABLE bookings(id SERIAL PRIMARY KEY, date DATE NOT NULL, time TIME NOT NULL, UNIQUE(date,time));";
 files["server.js"] += ' if(url.pathname==="/api/bookings"&&req.method==="POST"){db.query("SELECT id FROM bookings WHERE date = $1 AND time = $2",[date,time]);db.query("INSERT INTO bookings(id) VALUES ($1)",[bookingId]);} const unrelated=409;';
 files["script.js"] += 'fetch("/api/bookings",{method:"POST"});';
 const result=validateFullStackWebsiteFiles(files,{blueprint:{industry:"barber"}});
 assert.equal(result.valid,false);
 assert.ok(result.issues.some(issue=>issue.includes("HTTP 409")));
});
