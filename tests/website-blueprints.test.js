import test from "node:test";
import assert from "node:assert/strict";
import { classifyWebsiteIndustry, getWebsiteBlueprint } from "../engines/website-blueprints.js";

test("recognizes distinct website industries", () => {
 assert.equal(classifyWebsiteIndustry("Build a restaurant website with online food orders"), "restaurant");
 assert.equal(classifyWebsiteIndustry("Create a hotel website with room reservations"), "hotel");
 assert.equal(classifyWebsiteIndustry("Build a barber salon website with appointment booking"), "barber");
 assert.equal(classifyWebsiteIndustry("Create an ecommerce online shop"), "ecommerce");
 assert.equal(classifyWebsiteIndustry("Build a law firm website"), "generic");
});

test("provides industry-specific customer, owner and backend feature plans", () => {
 const restaurant=getWebsiteBlueprint("restaurant website");
 assert.ok(restaurant.customerFeatures.some(x=>x.includes("WhatsApp order handoff")));
 assert.ok(restaurant.ownerFeatures.some(x=>x.includes("order management")));
 const hotel=getWebsiteBlueprint("hotel booking site");
 assert.ok(hotel.customerFeatures.some(x=>x.includes("check-in/check-out")));
 const barber=getWebsiteBlueprint("barber booking site");
 assert.ok(barber.customerFeatures.some(x=>x.includes("date and time booking")));
 assert.ok(barber.futureBackend.some(x=>x.includes("slot locking")));
});
