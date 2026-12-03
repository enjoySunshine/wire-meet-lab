const test = require("node:test");
const assert = require("node:assert/strict");
const { lineIntersect } = require("../index.js");
const { lineString } = require("@turf/helpers");

test("two wires meet once", () => {
  const left = lineString([[0, 0], [4, 4]]);
  const right = lineString([[0, 4], [4, 0]]);
  const hit = lineIntersect(left, right);
  assert.equal(hit.features.length, 1);
  assert.equal(hit.features[0].geometry.coordinates[0], 2);
  assert.equal(hit.features[0].geometry.coordinates[1], 2);
  assert.equal(left.geometry.coordinates[0][0], 0);
});

test("apart wires meet nowhere", () => {
  const left = lineString([[0, 0], [1, 0]]);
  const right = lineString([[0, 2], [1, 2]]);
  const hit = lineIntersect(left, right);
  assert.equal(hit.features.length, 0);
});
