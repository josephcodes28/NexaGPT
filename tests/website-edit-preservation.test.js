import test from "node:test";
import assert from "node:assert/strict";
import { normalizeSavedWebsiteFiles } from "../engines/website.js";

test("recognizes the current generated full-stack file names", () => {
 const saved={
  "index.html":"<html></html>",
  "style.css":"body{}",
  "script.js":"console.log('ok')",
  "server.js":"const url=process.env.DATABASE_URL",
  "schema.sql":"CREATE TABLE products(id serial primary key)",
  "package.json":'{"dependencies":{"pg":"^8.0.0"}}',
  "README.md":"Setup"
 };
 const result=normalizeSavedWebsiteFiles(saved);
 assert.equal(result.hasFrontend,true);
 assert.equal(result.hasBackend,true);
 assert.equal(result.files["server.js"],saved["server.js"]);
 assert.equal(result.files["README.md"],"Setup");
});

test("supports older saved frontend aliases without pretending backend exists", () => {
 const result=normalizeSavedWebsiteFiles({html:"<html></html>",css:"body{}",js:""});
 assert.equal(result.hasFrontend,false);
 assert.equal(result.hasBackend,false);
 assert.equal(result.files["index.html"],"<html></html>");
 assert.equal(result.files["style.css"],"body{}");
});

test("does not treat an incomplete backend as a full-stack project", () => {
 const result=normalizeSavedWebsiteFiles({
  "index.html":"<html></html>","style.css":"body{}","script.js":"// app",
  "server.js":"server","schema.sql":"CREATE TABLE x(id int)"
 });
 assert.equal(result.hasFrontend,true);
 assert.equal(result.hasBackend,false);
});
