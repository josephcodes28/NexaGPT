import test from "node:test";
import assert from "node:assert/strict";
import { classifyWebsiteIndustry, getWebsiteBlueprint } from "../engines/website-blueprints.js";

test("recognizes different website industries instead of using one generic template", () => {
 assert.equal(classifyWebsiteIndustry("Build a restaurant website with online food orders"), "restaurant");
 assert.equal(classifyWebsiteIndustry("Create a hotel website with room reservations"), "hotel");
 assert.equal(classifyWebsiteIndustry("Build a barber salon website with appointment booking"), "barber");
 assert.equal(classifyWebsiteIndustry("Create an ecommerce online shop"), "ecommerce");
 assert.equal(classifyWebsiteIndustry("Build a law firm website"), "generic");
 assert.equal(classifyWebsiteIndustry("Create a dental clinic appointment website"), "clinic");
 assert.equal(classifyWebsiteIndustry("Build a real estate property listing website"), "realestate");
 assert.equal(classifyWebsiteIndustry("Create a school admissions website"), "school");
 assert.equal(classifyWebsiteIndustry("Build an event ticket booking website"), "events");
 assert.equal(classifyWebsiteIndustry("Create a gym membership and class booking website"), "fitness");
 assert.equal(classifyWebsiteIndustry("Build a photographer portfolio website"), "portfolio");
});

test("provides industry-specific customer, owner and backend feature plans", () => {
 const restaurant=getWebsiteBlueprint("restaurant website");
 assert.ok(restaurant.customerFeatures.some(x=>x.includes("WhatsApp order handoff")));
 assert.ok(restaurant.ownerFeatures.some(x=>x.includes("order management")));
 const hotel=getWebsiteBlueprint("hotel booking site");
 assert.ok(hotel.customerFeatures.some(x=>x.includes("check-in/check-out")));
 const barber=getWebsiteBlueprint("barber booking site");
 assert.ok(barber.customerFeatures.some(x=>x.includes("date, time and staff selection")));
 assert.ok(barber.backendNeeds.some(x=>x.includes("double booking")));
 const shop=getWebsiteBlueprint("fashion store");
 assert.ok(shop.customerFeatures.some(x=>x.includes("size, colour")));
 assert.ok(shop.ownerFeatures.some(x=>x.includes("stock management")));
});

test("every website blueprint includes shared AI, media and consent requirements", () => {
 for (const prompt of ["restaurant website","hotel website","salon website","online shop","clinic website","real estate website","school website","event tickets website","gym website","photographer portfolio"]) {
  const blueprint=getWebsiteBlueprint(prompt);
  assert.ok(blueprint.sharedCapabilities.customerAssistant.some(x=>x.includes("actual database records")));
  assert.ok(blueprint.sharedCapabilities.ownerMedia.some(x=>x.includes("persistent object storage")));
  assert.ok(blueprint.sharedCapabilities.customerRetention.some(x=>x.includes("opt-in")));
  assert.ok(blueprint.sharedCapabilities.reliability.some(x=>x.includes("parameterized database queries")));
 }
});
