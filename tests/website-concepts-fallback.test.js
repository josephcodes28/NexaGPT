import test from "node:test";
import assert from "node:assert/strict";
import { buildFallbackConcepts, buildFallbackWebsiteFiles, validateWebsiteFrontend } from "../engines/website.js";
import { getWebsiteBlueprint } from "../engines/website-blueprints.js";

test("frontend validator rejects an empty or white-screen document",()=>{
 const result=validateWebsiteFrontend({"index.html":"<!doctype html><html><head></head><body></body></html>","style.css":"body{}","script.js":"// empty"});
 assert.equal(result.valid,false);
 assert.ok(result.issues.some(issue=>/visible content/i.test(issue)));
});

test("industry fallback website passes visible-content validation",()=>{
 const brief="Build a barber salon website with haircut gallery and appointment booking";
 const blueprint=getWebsiteBlueprint(brief);
 const files=buildFallbackWebsiteFiles(blueprint,brief,{title:"Urban Fade Studio"});
 assert.equal(validateWebsiteFrontend(files).valid,true);
 assert.match(files["index.html"],/<body/i);
 assert.match(files["index.html"],/BOOK AN APPOINTMENT/i);
});

test("website builder always has five distinct concepts when the art director returns too few",()=>{
 const brief="Build a clothing store with shopping cart and WhatsApp orders";
 const concepts=buildFallbackConcepts(getWebsiteBlueprint(brief),brief);
 assert.equal(concepts.length,5);
 assert.equal(new Set(concepts.map(x=>x.title)).size,5);
 assert.ok(concepts.every(x=>x.designBrief.length>50&&x.structure.length>=4&&x.features.length>0&&x.previewHtml.includes("<nav")));
});
test("fallback concepts follow the requested business industry",()=>{
 const brief="Build a hotel booking website with rooms and reservations";
 const concepts=buildFallbackConcepts(getWebsiteBlueprint(brief),brief);
 assert.ok(concepts.every(x=>x.designBrief.includes("room categories")||x.designBrief.includes("availability search")||x.features.some(f=>/room|availability|booking/i.test(f))));
});
test("barber fallback concepts are all real barber-shop directions",()=>{
 const brief="Build a professional barber salon website with haircut gallery and appointment booking";
 const concepts=buildFallbackConcepts(getWebsiteBlueprint(brief),brief);
 assert.equal(concepts.length,5);
 assert.ok(concepts.every(x=>/barber|grooming/i.test(x.designBrief)&&/barber|grooming/i.test(x.description)&&x.features.some(f=>/haircut|barber|booking|fade/i.test(f))));
 assert.equal(new Set(concepts.map(x=>x.title)).size,5);
});

test("frontend validator does not let one delegated click handler excuse unrelated dead buttons",()=>{
 const html='<!doctype html><html><body><button data-action="book">Book appointment</button><button>Dead control</button><p>Complete customer website with visible service information.</p></body></html>';
 const js='document.addEventListener("click",event=>{const action=event.target.closest(\'[data-action="book"]\');if(action)bookAppointment();});';
 const result=validateWebsiteFrontend({"index.html":html,"style.css":"body{font-family:Arial,sans-serif;padding:20px;display:block;background:#fff;color:#111;max-width:100%;box-sizing:border-box;min-height:100vh;margin:0}","script.js":js});
 assert.equal(result.valid,false);
 assert.ok(result.issues.some(issue=>/Button 2.*no interaction handlers/i.test(issue)));
});
test("frontend validator accepts a button wired through its matching delegated data-action",()=>{
 const html='<!doctype html><html><body><button data-action="book">Book appointment</button><p>Complete customer website with visible service information.</p></body></html>';
 const js='document.addEventListener("click",event=>{const action=event.target.closest(\'[data-action="book"]\');if(action)bookAppointment();});';
 const result=validateWebsiteFrontend({"index.html":html,"style.css":"body{font-family:Arial,sans-serif;padding:20px;display:block;background:#fff;color:#111;max-width:100%;box-sizing:border-box;min-height:100vh;margin:0;line-height:1.5}","script.js":js});
 assert.equal(result.valid,true,result.issues.join("; "));
});
