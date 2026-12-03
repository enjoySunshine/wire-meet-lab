"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const { lineIntersect } = require("../index.js");
const { lineString, polygon } = require("@turf/helpers");

// 题面使用“横”为 x、“竖”为 y；在这套坐标叙述里，竖值越大表示越靠下。
const JIA_START = [3.4, 18.6];
const JIA_END_ORIGINAL = [16.8, 27.2];
const JIA = [JIA_START, JIA_END_ORIGINAL];

const YI_START = [4.1, 26.9];
const YI_END = [15.2, 19.4];
const YI = [YI_START, YI_END];

const JIA_FRAGMENT_FIRST = [[3.4, 18.6], [8.2, 21.4]];
const JIA_FRAGMENT_SECOND = [[12.6, 19.1], [16.4, 24.8]];
const JIA_EXTENSION = [JIA_END_ORIGINAL, [20.4, 22.1]];

const JIA_FOLDED = [
  [3.4, 18.6],
  [16.8, 27.2],
  [22.5, 19.8]
];
const JIA_FOLD_BEND = [16.8, 27.2];
const JIA_FOLDED_TIP = [22.5, 19.8];

const BING = [[10.2, 28.4], [18.6, 16.2]];
const DING = [[19.2, 26.4], [23.8, 17.1]];

const YARD = [
  [2.2, 30.4],
  [9.6, 30.8],
  [8.4, 36.5],
  [2.2, 30.4]
];
const CROSSING_LINE = [[1.4, 33.2], [12.8, 34.1]];

const P_JIA_YI = [10.058971218616044, 22.8736680955297];
const P_BING = [12.795689801459359, 24.63006957407093];
const P_DING = [22.4008434370058, 19.928729573010013];
const P_YARD_ONE = [5.363977485928709, 33.51294559099438];
const P_YARD_TWO = [8.968937329700273, 33.79754768392371];
const P_ENDPOINT = [16.8, 27.2];

const RECORD_ORDER = [
  "jia-yi-meeting",
  "jia-yi-swap",
  "detached-fragments",
  "endpoint-join",
  "bing-meeting",
  "ding-meeting",
  "yard-first-meeting",
  "yard-second-meeting"
];

function coordinates(featureCollection) {
  return featureCollection.features.map((feature) => feature.geometry.coordinates);
}

function intersection(a, b) {
  return coordinates(lineIntersect(lineString(a), lineString(b)));
}

function yardIntersections() {
  return coordinates(lineIntersect(polygon([YARD]), lineString(CROSSING_LINE)));
}

function assertPoint(actual, expected, message) {
  assert.deepStrictEqual(actual, expected, message);
}

function near(actual, expected, epsilon = 1e-12) {
  return Math.abs(actual - expected) <= epsilon;
}

function onSegment(p, a, b, epsilon = 1e-10) {
  const cross = (p[0] - a[0]) * (b[1] - a[1]) - (p[1] - a[1]) * (b[0] - a[0]);
  const withinX = Math.min(a[0], b[0]) - epsilon <= p[0] && p[0] <= Math.max(a[0], b[0]) + epsilon;
  const withinY = Math.min(a[1], b[1]) - epsilon <= p[1] && p[1] <= Math.max(a[1], b[1]) + epsilon;
  return Math.abs(cross) <= epsilon && withinX && withinY;
}

test("记录顺序：甲乙点单独在最前，对调、空结果、端点、丙、丁、院子两处依次在后", () => {
  assert.deepStrictEqual(RECORD_ORDER, [
    "jia-yi-meeting",
    "jia-yi-swap",
    "detached-fragments",
    "endpoint-join",
    "bing-meeting",
    "ding-meeting",
    "yard-first-meeting",
    "yard-second-meeting"
  ]);
  assert.equal(RECORD_ORDER[0], "jia-yi-meeting");
  assert.equal(RECORD_ORDER[6], "yard-first-meeting");
  assert.equal(RECORD_ORDER[7], "yard-second-meeting");
});

test("1. 甲乙两条灯线在题面给出的精确位置相遇", () => {
  const got = intersection(JIA, YI);
  assertPoint(got, [P_JIA_YI], "甲乙交点坐标");
  assert.equal(got.length, 1);
  assert.ok(onSegment(P_JIA_YI, JIA_START, JIA_END_ORIGINAL), "交点在甲线上");
  assert.ok(onSegment(P_JIA_YI, YI_START, YI_END), "交点在乙线上");

  assert.strictEqual(P_JIA_YI[0] - 10, 0.05897121861604404);
  assert.strictEqual(P_JIA_YI[1] - 22.87, 0.0036680955296972684);
  assert.ok(P_JIA_YI[0] > JIA_START[0] && P_JIA_YI[0] < JIA_END_ORIGINAL[0]);
});

test("2. 甲乙参数对调后仍是同一点，横差和竖差都是 0", () => {
  const forward = intersection(JIA, YI)[0];
  const swapped = intersection(YI, JIA)[0];
  assertPoint(swapped, P_JIA_YI, "对调后的甲乙交点");
  assert.strictEqual(forward[0] - swapped[0], 0);
  assert.strictEqual(forward[1] - swapped[1], 0);
});

test("3. 没有碰上的两截返回零个交点", () => {
  const got = intersection(JIA_FRAGMENT_FIRST, JIA_FRAGMENT_SECOND);
  assert.deepStrictEqual(got, [], "两截之间没有任何交点");
  assert.equal(got.length, 0);
  assert.ok(JIA_FRAGMENT_FIRST[1][0] < JIA_FRAGMENT_SECOND[0][0]);
});

test("4. 甲线终点接到新段时，相接点仍读出 16.8、27.2", () => {
  const got = intersection(JIA, JIA_EXTENSION);
  assertPoint(got, [P_ENDPOINT], "端点相接结果");
  assert.strictEqual(P_ENDPOINT[0], 16.8);
  assert.strictEqual(P_ENDPOINT[1], 27.2);
  assert.ok(onSegment(P_ENDPOINT, JIA_START, JIA_END_ORIGINAL));
  assert.ok(onSegment(P_ENDPOINT, JIA_EXTENSION[0], JIA_EXTENSION[1]));
});

test("5. 甲线折成两段后，丙线与甲线第一截在指定点相遇", () => {
  const got = intersection(JIA_FOLDED, BING);
  assertPoint(got, [P_BING], "丙线交点");
  assert.equal(got.length, 1);
  assert.ok(onSegment(P_BING, JIA_FOLDED[0], JIA_FOLDED[1]), "丙交点位于甲线折点前一截");
  assert.ok(!onSegment(P_BING, JIA_FOLDED[1], JIA_FOLDED[2]), "丙交点不在甲线后一截");

  assert.strictEqual(P_BING[0] - P_JIA_YI[0], 2.7367185828433147);
  assert.strictEqual(P_BING[1] - P_JIA_YI[1], 1.7564014785412319);
  assert.ok(P_BING[0] > P_JIA_YI[0], "丙交点比甲乙交点更靠右");
  assert.ok(P_BING[1] > P_JIA_YI[1], "丙交点比甲乙交点更靠下");
});

test("6. 丁线只与甲线后一截在指定点相遇", () => {
  const got = intersection(JIA_FOLDED, DING);
  assertPoint(got, [P_DING], "丁线交点");
  assert.equal(got.length, 1);
  assert.ok(onSegment(P_DING, JIA_FOLDED[1], JIA_FOLDED[2]), "丁交点位于甲线后一截");
  assert.ok(!onSegment(P_DING, JIA_FOLDED[0], JIA_FOLDED[1]), "丁交点不在甲线前一截");

  assert.strictEqual(P_DING[0] - 22.4, 0.0008434370058019169);
  assert.strictEqual(P_DING[1] - 19.9, 0.028729573010014775);
  assert.strictEqual(P_DING[0] - JIA_END_ORIGINAL[0], 5.6008434370058);
  assert.strictEqual(JIA_END_ORIGINAL[1] - P_DING[1], 7.271270426989986);
  assert.ok(P_DING[0] > P_BING[0], "丁交点比丙交点更靠右");
  assert.ok(P_DING[1] > JIA_FOLDED_TIP[1], "丁交点比折后终点竖 19.8 略靠下");
  assert.ok(DING[1][0] > JIA_FOLDED_TIP[0], "丁线终点横 23.8 比甲线折后点横 22.5 更靠右");
});

test("7-8. 穿过院子的线按顺序先碰环边 CA，再碰环边 BC", () => {
  const got = yardIntersections();
  assertPoint(got, [P_YARD_ONE, P_YARD_TWO], "院子两处交点及顺序");

  assert.ok(onSegment(P_YARD_ONE, YARD[2], YARD[0]), "第一处位于院子第三点回到起点的边");
  assert.ok(onSegment(P_YARD_TWO, YARD[1], YARD[2]), "第二处位于院子第二点到第三点的边");
  assert.ok(onSegment(P_YARD_ONE, CROSSING_LINE[0], CROSSING_LINE[1]));
  assert.ok(onSegment(P_YARD_TWO, CROSSING_LINE[0], CROSSING_LINE[1]));

  assert.strictEqual(P_YARD_TWO[0] - P_YARD_ONE[0], 3.6049598437715638);
  assert.strictEqual(P_YARD_TWO[1] - P_YARD_ONE[1], 0.28460209292933314);
  assert.strictEqual(P_YARD_ONE[0] - 5.36, 0.003977485928708724);
  assert.strictEqual(P_YARD_ONE[1] - 33.5, 0.012945590994377199);

  assert.ok(P_YARD_TWO[1] > P_YARD_ONE[1], "院子第二处比第一处更靠下");
  assert.ok(P_YARD_TWO[0] > P_YARD_ONE[0], "院子第二处比第一处更靠右");
  assert.ok(P_YARD_ONE[0] < P_JIA_YI[0], "院子第一处比甲乙交点更靠左");
});

test("题面给出的起点、终点与方位关系全部成立", () => {
  assert.ok(JIA_START[0] < YI_START[0], "甲线起点横 3.4 比乙线起点横 4.1 更靠左");
  assert.ok(YI_START[1] > JIA_START[1], "乙线起点竖 26.9 比甲线起点竖 18.6 更靠下");
  assert.ok(BING[0][1] > YI_START[1], "丙线起点竖 28.4 比乙线起点竖 26.9 更靠下");
  assert.ok(CROSSING_LINE[0][0] < YARD[0][0], "穿院线起点横 1.4 比院子起点横 2.2 更靠左");
  assert.ok(CROSSING_LINE[1][0] > YARD[1][0], "穿院线终点横 12.8 比院子第二点横 9.6 更靠右");
  assert.ok(P_ENDPOINT[1] > P_DING[1], "端点相接竖 27.2 比丁线交点竖 19.9287 更靠下");
  assert.ok(JIA_FRAGMENT_FIRST[1][0] < JIA_END_ORIGINAL[0], "未碰上第一截终点横 8.2 比甲整段终点横 16.8 更靠左");
  assert.ok(near(P_DING[1], 19.928729573010013), "丁线交点坐标保持题面精度");
});
