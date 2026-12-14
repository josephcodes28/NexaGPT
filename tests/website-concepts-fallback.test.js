import test from "node:test";
import assert from "node:assert/strict";
import { buildFallbackConcepts } from "../engines/website.js";
import { getWebsiteBlueprint } from "../engines/website-blueprints.js";

test("website builder always has five distinct concepts when the art director returns too few",()=>{
 const brief="Build a clothing store with shopping cart and WhatsApp orders";
 const concepts=buildFallbackConcepts(getWebsiteBlueprint(brief),brief);
 assert.equal(concepts.length,5);
 assert.equal(new Set(concepts.map(x=>x.title)).size,5);
 assert.ok(concepts.every(x=>x.designBrief.length>50&&x.structure.includes("Shop")&&x.features.length>0&&x.previewHtml.includes("<nav")));
});
test("fallback concepts follow the requested business industry",()=>{
 const brief="Build a hotel booking website with rooms and reservations";
 const concepts=buildFallbackConcepts(getWebsiteBlueprint(brief),brief);
 assert.ok(concepts.every(x=>x.designBrief.includes("room categories")||x.designBrief.includes("availability search")||x.features.some(f=>/room|availability|booking/i.test(f))));
});
