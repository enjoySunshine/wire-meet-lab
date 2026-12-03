#!/usr/bin/env node
"use strict";

// 灯线相遇记录的独立复核脚本。
// 运行：node verify/wire-meet-records.cjs
// 它按题面指定顺序重放全部场景，并用仓库自带的 lineIntersect 复算坐标。

const assert = require("node:assert/strict");
const { lineIntersect } = require("../index.js");
const { lineString, polygon } = require("@turf/helpers");

const JIA = [
  [3.4, 18.6],
  [16.8, 27.2]
];
const YI = [
  [4.1, 26.9],
  [15.2, 19.4]
];
const JIA_FIRST_PIECE = [[3.4, 18.6], [8.2, 21.4]];
const JIA_SECOND_PIECE = [[12.6, 19.1], [16.4, 24.8]];
const JIA_JOIN = [[16.8, 27.2], [20.4, 22.1]];
const JIA_FOLDED = [
  [3.4, 18.6],
  [16.8, 27.2],
  [22.5, 19.8]
];
const BING = [[10.2, 28.4], [18.6, 16.2]];
const DING = [[19.2, 26.4], [23.8, 17.1]];
const YARD = [
  [2.2, 30.4],
  [9.6, 30.8],
  [8.4, 36.5],
  [2.2, 30.4]
];
const CROSSING = [[1.4, 33.2], [12.8, 34.1]];

const P0 = [10.058971218616044, 22.8736680955297];
const PB = [12.795689801459359, 24.63006957407093];
const PD = [22.4008434370058, 19.928729573010013];
const PY1 = [5.363977485928709, 33.51294559099438];
const PY2 = [8.968937329700273, 33.79754768392371];
const PE = [16.8, 27.2];

let failures = 0;
let checks = 0;

function points(result) {
  return result.features.map((feature) => feature.geometry.coordinates);
}

function meet(a, b) {
  return points(lineIntersect(lineString(a), lineString(b)));
}

function check(name, condition, detail = "") {
  checks += 1;
  if (condition) {
    console.log(`  ✓ ${name}`);
  } else {
    failures += 1;
    console.error(`  ✗ ${name}${detail ? ` — ${detail}` : ""}`);
  }
}

function samePoint(actual, expected, name) {
  const ok = actual.length === expected.length && actual.every((value, i) => value === expected[i]);
  check(name, ok, `actual=${JSON.stringify(actual)}, expected=${JSON.stringify(expected)}`);
}

function delta(a, b) {
  return [a[0] - b[0], a[1] - b[1]];
}

console.log("灯线相遇记录（横=x，竖=y；竖值越大越靠下）\n");

console.log("1. 甲乙相遇：单独记在最前");
const jiaYi = meet(JIA, YI);
samePoint(jiaYi[0], P0, `甲乙交点为 [${P0.join(", ")}]`);
check("交点数量为 1", jiaYi.length === 1);
check("横比 10 多 0.05897121861604404", P0[0] - 10 === 0.05897121861604404);
check("竖比 22.87 多 0.0036680955296972684", P0[1] - 22.87 === 0.0036680955296972684);
check("横 10.058... 位于甲起点 3.4 与甲终点 16.8 之间", P0[0] > 3.4 && P0[0] < 16.8);
check("甲乙交点竖 22.873... 比甲起点竖 18.6 更靠下", P0[1] > 18.6);
console.log(`  → 横 ${P0[0]}，竖 ${P0[1]}\n`);

console.log("2. 两条线对调参数顺序");
const swapped = meet(YI, JIA);
samePoint(swapped[0], P0, "对调后仍为甲乙交点");
const swapDelta = delta(jiaYi[0], swapped[0]);
check("对调横差为 0", swapDelta[0] === 0, `Δ横=${swapDelta[0]}`);
check("对调竖差为 0", swapDelta[1] === 0, `Δ竖=${swapDelta[1]}`);
console.log(`  → Δ横=${swapDelta[0]}，Δ竖=${swapDelta[1]}\n`);

console.log("3. 没有碰上的两截");
const detached = meet(JIA_FIRST_PIECE, JIA_SECOND_PIECE);
samePoint(detached, [], "两截结果中一个点都没有");
check("第一截终点横 8.2 在第二截起点横 12.6 左侧", JIA_FIRST_PIECE[1][0] < JIA_SECOND_PIECE[0][0]);
check("未碰上第一截终点横 8.2 比甲整段终点横 16.8 更靠左", JIA_FIRST_PIECE[1][0] < JIA[1][0]);
console.log("  → 交点数 0\n");

console.log("4. 甲线终点再接一段：端点相接");
const joined = meet(JIA, JIA_JOIN);
samePoint(joined[0], PE, "相接点就是甲线原终点");
check("读出的横仍是 16.8", PE[0] === 16.8);
check("读出的竖仍是 27.2", PE[1] === 27.2);
check("端点相接竖 27.2 比丁线交点竖 19.928... 更靠下", PE[1] > PD[1]);
console.log(`  → 横 ${PE[0]}，竖 ${PE[1]}\n`);

console.log("5. 甲线中间加折后，与丙线相遇");
const bingHit = meet(JIA_FOLDED, BING);
samePoint(bingHit[0], PB, `丙线交点为 [${PB.join(", ")}]`);
check("丙交点横比甲乙交点多 2.7367185828433147", PB[0] - P0[0] === 2.7367185828433147);
check("丙交点竖比甲乙交点多 1.7564014785412319", PB[1] - P0[1] === 1.7564014785412319);
check("丙交点横 12.795... 比甲乙交点更靠右", PB[0] > P0[0]);
check("丙交点竖 24.630... 比甲乙交点更靠下", PB[1] > P0[1]);
check("丙起点竖 28.4 比乙起点竖 26.9 更靠下", BING[0][1] > YI[0][1]);
console.log(`  → 横 ${PB[0]}，竖 ${PB[1]}\n`);

console.log("6. 丁线只碰甲线后一截");
const dingHit = meet(JIA_FOLDED, DING);
samePoint(dingHit[0], PD, `丁线交点为 [${PD.join(", ")}]`);
check("横比 22.4 多 0.0008434370058019169", PD[0] - 22.4 === 0.0008434370058019169);
check("竖比 19.9 多 0.028729573010014775", PD[1] - 19.9 === 0.028729573010014775);
check("丁交点横比甲原终点横 16.8 多 5.6008434370058", PD[0] - 16.8 === 5.6008434370058);
check("丁交点竖比甲原终点竖 27.2 少 7.271270426989986", 27.2 - PD[1] === 7.271270426989986);
check("丁交点横 22.400... 比丙交点横 12.795... 更靠右", PD[0] > PB[0]);
check("丁线终点横 23.8 比甲线折后点横 22.5 更靠右", DING[1][0] > JIA_FOLDED[2][0]);
check("丁交点竖 19.928... 比甲折后终点竖 19.8 略靠下", PD[1] > JIA_FOLDED[2][1]);
console.log(`  → 横 ${PD[0]}，竖 ${PD[1]}\n`);

console.log("7. 院子一圈与穿过的线：两处放在最后");
const yardHit = points(lineIntersect(polygon([YARD]), lineString(CROSSING)));
check("院子交点数量为 2", yardHit.length === 2, `actual=${JSON.stringify(yardHit)}`);
samePoint(yardHit[0], PY1, "院子第一处按穿过顺序为 [5.363977485928709, 33.51294559099438]");
samePoint(yardHit[1], PY2, "院子第二处按穿过顺序为 [8.968937329700273, 33.79754768392371]");
check("第一处横比 5.36 多 0.003977485928708724", PY1[0] - 5.36 === 0.003977485928708724);
check("第一处竖比 33.5 多 0.012945590994377199", PY1[1] - 33.5 === 0.012945590994377199);
check("第二处横比第一处多 3.6049598437715638", PY2[0] - PY1[0] === 3.6049598437715638);
check("第二处竖比第一处多 0.28460209292933314", PY2[1] - PY1[1] === 0.28460209292933314);
check("院子第二处竖比第一处更靠下", PY2[1] > PY1[1]);
check("院子第二处横比第一处更靠右", PY2[0] > PY1[0]);
check("院子第一处横 5.363... 比甲乙交点横 10.058... 更靠左", PY1[0] < P0[0]);
check("穿院线起点横 1.4 比院子起点横 2.2 更靠左", CROSSING[0][0] < YARD[0][0]);
check("穿院线终点横 12.8 比院子第二点横 9.6 更靠右", CROSSING[1][0] > YARD[1][0]);
check("甲线起点横 3.4 比乙线起点横 4.1 更靠左", JIA[0][0] < YI[0][0]);
check("乙线起点竖 26.9 比甲线起点竖 18.6 更靠下", YI[0][1] > JIA[0][1]);
console.log(`  → 第一处：横 ${PY1[0]}，竖 ${PY1[1]}`);
console.log(`  → 第二处：横 ${PY2[0]}，竖 ${PY2[1]}\n`);

if (failures === 0) {
  console.log(`全部 ${checks} 项记录核对通过。`);
} else {
  console.error(`\n${failures} 项核对失败（共 ${checks} 项）。`);
  process.exit(1);
}
