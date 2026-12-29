import test from "node:test";
import {readFileSync} from "node:fs";
import vm from "node:vm";
import assert from "node:assert/strict";
import {detectGameGenre,makeGameFallbackConcepts,detectAppType,makeAppFallbackConcepts,buildQualityContract} from "../lib/build-spec.js";
import {buildFallbackConcepts,buildFallbackWebsiteFiles,validateFullStackWebsiteFiles,validateWebsiteFrontend,validateWebsiteIndustry} from "../engines/website.js";
import {getWebsiteBlueprint} from "../engines/website-blueprints.js";
import {validateGameFiles,buildGameEditPrompt,summarizeGameFile} from "../engines/game.js";
import {validateAppFrontend} from "../engines/app.js";

test("football requests produce five football game concepts",()=>{
 const genre=detectGameGenre("Build me a 3D football game like Dream League");
 const concepts=makeGameFallbackConcepts("Build me a 3D football game like Dream League","3d");
 assert.equal(genre.id,"football");
 assert.equal(concepts.length,5);
 assert.ok(concepts.every(x=>/football|stadium|club|penalty|cup|matchday/i.test(x.title+" "+x.description)));
 assert.ok(concepts.every(x=>x.dimension==="3D"));
});
test("fighting requests produce five fighting concepts",()=>{
 const concepts=makeGameFallbackConcepts("Create a 3D Mortal Kombat style fighting game","3d");
 assert.equal(detectGameGenre("Mortal Kombat combat").id,"fighting");
 assert.equal(concepts.length,5);
 assert.ok(concepts.every(x=>x.dimension==="3D"&&/arena|dojo|clash|tournament|brawl/i.test(x.title)));
});
test("shooting requests produce five shooting concepts",()=>{
 const concepts=makeGameFallbackConcepts("Make a target shooting game","2d");
 assert.equal(detectGameGenre("target shooting game").id,"shooter");
 assert.equal(concepts.length,5);
 assert.ok(concepts.every(x=>x.dimension==="2D"));
});
test("banking apps include fintech workflows and safe integration limits",()=>{
 const app=detectAppType("Build a real-time mobile banking app");
 const concepts=makeAppFallbackConcepts("Build a real-time mobile banking app");
 assert.equal(app.id,"banking");
 assert.ok(app.workflows.some(x=>/transaction/i.test(x)));
 assert.match(app.notes,/licensed banking\/payment partner/i);
 assert.equal(concepts.length,5);
 assert.ok(concepts.every(x=>x.features.length>=5));
});
test("commerce and booking apps are distinguished",()=>{
 assert.equal(detectAppType("Build an ecommerce shopping app").id,"commerce");
 assert.equal(detectAppType("Build a salon appointment booking app").id,"booking");
});
test("quality contract requires validation and genuine 3D rendering",()=>{
 const contract=buildQualityContract("game");
 assert.match(contract,/Validate all required files/);
 assert.match(contract,/actual WebGL\/Three\.js/);
});

test("website fallback creates an industry-specific restaurant site",()=>{
 const files=buildFallbackWebsiteFiles(getWebsiteBlueprint("Build a restaurant website"),"Build a restaurant website",{title:"Restaurant"});
 assert.ok(files["index.html"].includes("Good food. Better moments."));
 assert.ok(files["index.html"].includes("Starters & small plates"));
 assert.ok(files["index.html"].includes("Restaurant dishes and dining room"));
 assert.ok(files["script.js"].includes("addEventListener"));
});
test("website fallback creates an industry-specific hotel site",()=>{
 const files=buildFallbackWebsiteFiles(getWebsiteBlueprint("Build a hotel booking website"),"Build a hotel booking website",{title:"Hotel"});
 assert.ok(files["index.html"].includes("Stay somewhere special."));
 assert.ok(files["index.html"].includes("Standard rooms"));
 assert.ok(files["index.html"].includes("Enquire about dates."));
});
test("website fallback creates an industry-specific ecommerce site",()=>{
 const files=buildFallbackWebsiteFiles(getWebsiteBlueprint("Build an ecommerce clothing store"),"Build an ecommerce clothing store",{title:"Store"});
 assert.ok(files["index.html"].includes("Find your next favourite."));
 assert.ok(files["index.html"].includes("New arrivals"));
 assert.ok(files["index.html"].includes("Product and retail collection"));
});

test("3D game fallback concepts render a visible perspective preview",()=>{
 const concepts=makeGameFallbackConcepts("Build a 3D football game","3d");
 assert.equal(concepts.length,5);
 assert.ok(concepts.every(x=>x.previewHtml.includes("perspective:520px")));
 assert.ok(concepts.every(x=>x.previewHtml.includes("MISSION 01")));
});
test("2D game fallback concepts render a visible 2D preview",()=>{
 const concepts=makeGameFallbackConcepts("Build a target shooting game","2d");
 assert.equal(concepts.length,5);
 assert.ok(concepts.every(x=>x.previewHtml.includes("LEVEL 01")));
 assert.ok(concepts.every(x=>!x.previewHtml.includes("perspective:520px")));
});

test("backend validation accepts a focused API without unrelated storage and chatbot integrations",()=>{
 const files={
  "server.js":`import { Pool } from "pg"; import { createServer } from "node:http"; const db=new Pool({connectionString:process.env.DATABASE_URL}); const server=createServer(()=>{}); server.listen(process.env.PORT||3000); const owner=process.env.OWNER_API_KEY; if(a.length!==b.length) throw new Error("bad token"); crypto.timingSafeEqual(a,b); const auth=req.headers.authorization; const rows=await db.query("SELECT * FROM bookings WHERE id = $1",[id]);`,
  "schema.sql":"CREATE TABLE bookings (id serial primary key, customer text not null);",
  "package.json":'{"scripts":{"start":"node server.js"},"dependencies":{"pg":"^8.0.0"}}',
  "README.md":"Set DATABASE_URL and OWNER_API_KEY before running."
 };
 const result=validateFullStackWebsiteFiles(files,{requireFrontend:false});
 assert.equal(result.valid,true,result.issues.join("; "));
});
test("full-stack validation still requires frontend files and owner dashboard protection",()=>{
 const result=validateFullStackWebsiteFiles({
  "server.js":"process.env.DATABASE_URL; process.env.OWNER_API_KEY; timingSafeEqual; authorization; query $1",
  "schema.sql":"CREATE TABLE customers(id serial);",
  "package.json":'{"scripts":{"start":"node server.js"},"dependencies":{"pg":"^8.0.0"}}',
  "README.md":"DATABASE_URL OWNER_API_KEY"
 });
 assert.equal(result.valid,false);
 assert.ok(result.issues.some(x=>x==="Missing complete index.html"));
 assert.ok(result.issues.some(x=>x==="Frontend has no visible owner dashboard entry"));
});


test("game edit prompts send one complete target file plus compact companion interfaces",()=>{
 const files={
  "index.html":'<!doctype html><html><head><title>Racer</title></head><body><main id="game"><button id="start" class="hud primary">Start</button></main></body></html>',
  "style.css":'body{margin:0}.hud{position:absolute}.primary{background:#d5a957}',
  "script.js":'const start=document.getElementById("start");start.addEventListener("click",()=>beginRace());function beginRace(){localStorage.setItem("race-save","1")}'
 };
 const prompt=buildGameEditPrompt({brief:"Add a pause menu",projectName:"Racer",summary:"A mobile racing game",files,targetFile:"index.html",dimension:"2d",selectedConcept:"Apex Circuit"});
 assert.ok(prompt.includes(files["index.html"]));
 assert.ok(!prompt.includes(files["style.css"]));
 assert.ok(!prompt.includes(files["script.js"]));
 assert.match(prompt,/CSS selectors: body \\| \.hud \\| \.primary/);
 assert.match(prompt,/JavaScript DOM selectors: #start/);
 assert.match(prompt,/Storage keys: race-save/);
 assert.match(summarizeGameFile("index.html",files["index.html"]),/DOM ids: game, start/);
});

test("game validator rejects blank and incomplete generated projects",()=>{
 const result=validateGameFiles({"index.html":"<html><body></body></html>","style.css":"","script.js":""},"2d");
 assert.equal(result.valid,false);
 assert.ok(result.issues.includes("HTML body is empty"));
 assert.ok(result.issues.includes("Stylesheet is missing or incomplete"));
 assert.ok(result.issues.includes("Gameplay script is missing or incomplete"));
});
test("game validator requires genuine 2D and 3D renderers",()=>{
 const base={"index.html":"<html><body><canvas id='game'></canvas></body></html>","style.css":"body{margin:0;min-height:100vh;background:#111;color:white}/* responsive game layout and accessible controls */".repeat(3),"script.js":"const canvas=document.querySelector('canvas'); const ctx=canvas.getContext('2d'); // resize and draw game frame\n".repeat(3)};
 assert.equal(validateGameFiles(base,"2d").valid,true);
 assert.equal(validateGameFiles({...base,"index.html":"<html><body><main>Game</main></body></html>","script.js":"console.log('hello'); // game initialization and update loop\n".repeat(4)},"3d").valid,false);
 assert.equal(validateGameFiles({...base,"index.html":"<html><body><main>Game</main></body></html>","script.js":"const renderer=new THREE.WebGLRenderer(); // render game scene and update frame\n".repeat(4)},"3d").valid,true);
});

test("app validator rejects blank or incomplete interfaces",()=>{
 const result=validateAppFrontend({"index.html":"<html><body></body></html>","style.css":"","script.js":""});
 assert.equal(result.valid,false);
 assert.ok(result.issues.includes("App stylesheet is missing or incomplete"));
 assert.ok(result.issues.includes("App JavaScript is missing or incomplete"));
});
test("app validator accepts a complete visible app shell",()=>{
 const result=validateAppFrontend({
  "index.html":"<!doctype html><html><head><title>App</title></head><body><main><h1>Account overview</h1><button>Continue</button></main></body></html>",
  "style.css":"body{font-family:Arial;background:#101010;color:white}main{max-width:600px;margin:auto;padding:24px}button{padding:14px}",
  "script.js":"document.querySelector('button').addEventListener('click',()=>{document.querySelector('h1').textContent='Welcome';});"
 });
 assert.equal(result.valid,true,result.issues.join("; "));
});

test("website frontend validator rejects buttons with no interaction handler",()=>{
 const files={
  "index.html":"<!doctype html><html><body><main><h1>Business</h1><button type='button'>Book now</button></main></body></html>",
  "style.css":"body{font-family:Arial;background:#fff;color:#111}main{max-width:900px;margin:auto;padding:24px}button{padding:12px}",
  "script.js":"const message='This script does not connect any button or form behavior.';"
 };
 const result=validateWebsiteFrontend(files);
 assert.equal(result.valid,false);
 assert.ok(result.issues.some(issue=>issue.includes("no interaction handlers")));
});

test("website frontend validator catches an unbound button even when another button has a handler",()=>{
 const files={
  "index.html":"<!doctype html><html><body><main><h1>Business</h1><button id='working'>Open menu</button><button id='dead'>Book now</button></main></body></html>",
  "style.css":"body{font-family:Arial;background:#fff;color:#111}main{max-width:900px;margin:auto;padding:24px}button{padding:12px}",
  "script.js":"document.getElementById('working').addEventListener('click',()=>{});"
 };
 const result=validateWebsiteFrontend(files);
 assert.equal(result.valid,false);
 assert.ok(result.issues.some(issue=>issue.includes("Button 2 has no interaction handlers")));
});

test("website frontend validator rejects forms with no submit handler or real action",()=>{
 const files={
  "index.html":"<!doctype html><html><body><main><h1>Contact</h1><form><input name='email' type='email'><button type='submit'>Send</button></form></main></body></html>",
  "style.css":"body{font-family:Arial;background:#fff;color:#111}main{max-width:900px;margin:auto;padding:24px}button{padding:12px}",
  "script.js":"const message='This script does not connect any form behavior.';"
 };
 const result=validateWebsiteFrontend(files);
 assert.equal(result.valid,false);
 assert.ok(result.issues.some(issue=>issue.includes("no submit handler")));
});

test("website fallback galleries use distinct images for school and portfolio projects",()=>{
 for(const request of ["Build a school website","Build a creative portfolio website","Build a local service business website"]){
  const files=buildFallbackWebsiteFiles(getWebsiteBlueprint(request),request,{title:"Test project"});
  const gallery=[...files["index.html"].matchAll(/<button class="shot"[^>]*>\s*<img src="([^"]+)"/g)].map(match=>match[1]);
  assert.equal(gallery.length,4,request+" should include four gallery images");
  assert.equal(new Set(gallery).size,gallery.length,request+" should not repeat gallery images");
 }
});

test("fallback website concepts use five distinct layouts and keep industry navigation",()=>{
 for(const request of ["Build a barber shop website","Build a restaurant website"]){
  const blueprint=getWebsiteBlueprint(request);
  const concepts=buildFallbackConcepts(blueprint,request);
  assert.equal(concepts.length,5);
  const layouts=concepts.map(item=>item.previewHtml.match(/data-layout="([^"]+)"/)?.[1]);
  assert.equal(new Set(layouts).size,5,request+" should have five different preview layouts");
  const expectedBrand=blueprint.industry==="barber"?"BARBER / GROOMING STUDIO":blueprint.label.toUpperCase();
  assert.ok(concepts.every(item=>item.previewHtml.includes("<nav")&&item.previewHtml.includes(expectedBrand)));
  assert.equal(new Set(concepts.map(item=>item.previewHtml)).size,5);
  if(blueprint.industry==="barber")assert.ok(concepts.every(item=>/barber|groom|fade|cut/i.test(item.description+" "+item.designBrief)));
  if(blueprint.industry==="restaurant")assert.ok(concepts.every(item=>/Menu/.test(item.structure.join(" "))));
 }
});

test("website industry validator accepts a barber website and rejects restaurant content",()=>{
 const barberBrief="Build a barber shop website";
 const barberFiles=buildFallbackWebsiteFiles(getWebsiteBlueprint(barberBrief),barberBrief,{title:"Barber"});
 assert.equal(validateWebsiteIndustry(barberFiles,getWebsiteBlueprint(barberBrief)).valid,true);
 const restaurantBrief="Build a restaurant website";
 const restaurantFiles=buildFallbackWebsiteFiles(getWebsiteBlueprint(restaurantBrief),restaurantBrief,{title:"Restaurant"});
 assert.equal(validateWebsiteIndustry(restaurantFiles,getWebsiteBlueprint(barberBrief)).valid,false);
});

test("website industry validator accepts school, hotel and online shop fallbacks",()=>{
 for(const request of ["Build a school website","Build a hotel website","Build an ecommerce online shop"]){
  const blueprint=getWebsiteBlueprint(request);
  const files=buildFallbackWebsiteFiles(blueprint,request,{title:"Industry test"});
  const result=validateWebsiteIndustry(files,blueprint);
  assert.equal(result.valid,true,request+": "+result.issues.join("; "));
 }
});

test("all supported industry fallback websites pass frontend and industry checks",()=>{
 const requests=[
  "Build a barber shop website",
  "Build a restaurant website",
  "Build a hotel website",
  "Build an ecommerce online shop",
  "Build a clinic website",
  "Build a real estate website",
  "Build a school website",
  "Build a gym fitness website",
  "Build a creative portfolio website"
 ];
 for(const request of requests){
  const blueprint=getWebsiteBlueprint(request);
  const files=buildFallbackWebsiteFiles(blueprint,request,{title:"Industry fallback"});
  const frontend=validateWebsiteFrontend(files);
  assert.equal(frontend.valid,true,request+" frontend: "+frontend.issues.join("; "));
  const industry=validateWebsiteIndustry(files,blueprint);
  assert.equal(industry.valid,true,request+" industry: "+industry.issues.join("; "));
 }
});

test("website frontend validator accepts a complete industry fallback",()=>{
 const files=buildFallbackWebsiteFiles(getWebsiteBlueprint("Build a barber shop website"),"Build a barber shop website",{title:"Barber"});
 const result=validateWebsiteFrontend(files);
 assert.equal(result.valid,true,result.issues.join("; "));
});
test("website frontend validator rejects dead links and missing section targets",()=>{
 const files=buildFallbackWebsiteFiles(getWebsiteBlueprint("Build a barber shop website"),"Build a barber shop website",{title:"Barber"});
 const deadLink={...files,"index.html":files["index.html"].replace('href="#booking"','href="#"')};
 assert.ok(validateWebsiteFrontend(deadLink).issues.some(issue=>issue.includes('dead href')));
 const missingSection={...files,"index.html":files["index.html"].replace('href="#services"','href="#missing-section"')};
 assert.ok(validateWebsiteFrontend(missingSection).issues.some(issue=>issue.includes("missing section")));
});
test("website frontend validator rejects gallery images without alt text",()=>{
 const files=buildFallbackWebsiteFiles(getWebsiteBlueprint("Build a restaurant website"),"Build a restaurant website",{title:"Restaurant"});
 const broken={...files,"index.html":files["index.html"].replace('alt="Restaurant dishes and dining room"','')};
 assert.ok(validateWebsiteFrontend(broken).issues.some(issue=>issue.includes("alt text")));
});


test("project renderer reports missing HTML instead of mounting a blank white preview",()=>{
 const source = readFileSync(new URL("../project-renderer.js", import.meta.url), "utf8");
 const context = { window: {} };
 vm.runInNewContext(source, context);
 const renderer = context.window.NexaProjectRenderer;
 assert.match(renderer.previewArtifactProblem({files:{}}), /index.html file is missing or empty/i);
 assert.equal(renderer.previewArtifactProblem({files:{"index.html":"<!doctype html><html><body><h1>Ready</h1></body></html>"}}), "");
 assert.equal(renderer.previewArtifactProblem({indexHtml:"<html><body>Legacy project</body></html>"}), "");
});


test("mobile app navigation supports edge-swipe open and drawer-swipe close",()=>{
 const source=readFileSync(new URL("../script.js",import.meta.url),"utf8");
 assert.match(source,/touchStart\.inDrawer && dx < -65\) closeSidebar\(\)/);
 assert.match(source,/touchStart\.x <= 24 && dx > 65\) openSidebar\(\)/);
 assert.match(source,/touchStart\.x >= window\.innerWidth - 24 && dx < -65\) openSidebar\(\)/);
});
test("assistant messages use readable mobile type and nested panels can scroll",()=>{
 const source=readFileSync(new URL("../style.css",import.meta.url),"utf8");
 assert.match(source,/\.main-area\.assistant-mode \.message-text\s*\{[^}]*font-size:\s*16px/s);
 assert.match(source,/\.workspace-view\s*\{[^}]*overflow-y:\s*auto/s);
 assert.match(source,/\.sidebar-scroll\s*\{[^}]*touch-action:\s*pan-y/s);
});


test("mobile drawer gestures use touch pointer events and preserve vertical scrolling",()=>{
 const source=readFileSync(new URL("../script.js",import.meta.url),"utf8");
 assert.match(source,/addEventListener\("pointerdown"/);
 assert.match(source,/addEventListener\("pointerup"/);
 assert.match(source,/addEventListener\("pointercancel"/);
 assert.match(source,/swipeStart\.edge === "left" && dx > 0/);
 assert.match(source,/swipeStart\.edge === "right" && dx < 0/);
 assert.match(source,/swipeStart\.inDrawer && dx < 0/);
});
test("app shell and drawer preserve native vertical touch scrolling",()=>{
 const source=readFileSync(new URL("../style.css",import.meta.url),"utf8");
 assert.match(source,/\.app-shell,\s*\.sidebar,\s*\.sidebar-scroll,\s*\.sidebar-scrim\s*\{[^}]*touch-action:\s*pan-y/s);
});
