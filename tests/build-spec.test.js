import test from "node:test";
import assert from "node:assert/strict";
import {detectGameGenre,makeGameFallbackConcepts,detectAppType,makeAppFallbackConcepts,buildQualityContract} from "../lib/build-spec.js";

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
