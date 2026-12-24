import assert from "node:assert/strict";
import test from "node:test";
import { lineSeconds, schedule } from "./conti.mjs";

const script = [1, 2, 3].map((n) => ({ n, display: `${n}번째 줄이에요.` }));

test("녹음이 없으면 글자 수로 길이를 정하고 컷이 빈틈없이 이어진다", () => {
  const v = schedule(script, { cuts: [{ from: 1 }, { from: 3 }], tail: 1 });
  assert.equal(v.cuts[0].start, 0);
  assert.equal(v.cuts[0].end, v.cuts[1].start);
  assert.equal(v.cuts[1].end, v.duration);
  assert.deepEqual(v.cuts.map((c) => c.lines.length), [2, 1]);
  assert.ok(lineSeconds("가".repeat(40)) > lineSeconds("가"));
});
test("녹음 시각이 있으면 그 시각을 쓴다", () => {
  const v = schedule(script, { cuts: [{ from: 1 }, { from: 2.5 }], tail: 0 }, { duration: 9, lines: [{ n: 1, start: 0, end: 2 }, { n: 2, start: 3, end: 5 }, { n: 3, start: 6, end: 8 }] });
  assert.equal(v.cuts[1].start, 4);
  assert.equal(v.duration, 9);
});
test("작업실에서 고친 대사와 그림 나오는 시각을 반영한다", () => {
  const v = schedule(script, { lineEdits: { 2: { display: "고친 줄" } }, cuts: [{ from: 1, els: [{ t: "img", at: 2 }, { t: "img" }] }] });
  assert.equal(v.lines[1].text, "고친 줄");
  assert.equal(v.cuts[0].els[0].time, v.lines[1].start);
  assert.equal(v.cuts[0].els[1].time, 0);
});
test("hold 를 적은 줄만 더 오래 머문다", () => {
  const plain = schedule(script, { cuts: [{ from: 1 }] }), held = schedule([{ ...script[0], hold: 9 }, ...script.slice(1)], { cuts: [{ from: 1 }] });
  assert.ok(held.lines[0].end > plain.lines[0].end + 5);
  const len = (l) => l.end - l.start;
  assert.ok(Math.abs(len(held.lines[1]) - len(plain.lines[1])) < 1e-9);
});
