// 콘티 작업실 형식(script/<id>.json, conti/<id>.json, conti/<id>-timeline.json)을 읽어 컷마다 시각을 붙인다.
import { existsSync, readFileSync, readdirSync } from "node:fs";
import path from "node:path";

const json = (f, fallback) => (existsSync(f) ? JSON.parse(readFileSync(f, "utf8")) : fallback);

/** 녹음이 없을 때 한 줄을 띄워 두는 시간(초). 글자를 쓰는 시간 + 다 읽을 시간. 대본 줄의 hold 로 줄마다 늘릴 수 있다. */
export const lineSeconds = (text, pace = {}) => {
  const { perChar = 0.15, hold = 1.6, min = 2.8 } = pace;
  return Math.max(min, [...String(text)].length * perChar + hold);
};

export function schedule(script, conti, timeline) {
  const timed = new Map((timeline?.lines || []).map((l) => [l.n, l]));
  let t = 0;
  const lines = script.map((l) => {
    const text = conti.lineEdits?.[l.n]?.display ?? l.display;
    const tm = timed.get(l.n);
    const start = tm ? tm.start : t;
    const end = tm ? tm.end : start + lineSeconds(text, { ...conti.pace, ...(l.hold != null && { hold: l.hold }) });
    t = end;
    return { n: l.n, text, start, end };
  });
  if (!lines.length) throw new Error("대본이 비어 있어요.");
  const at = (n) => {
    const l = lines.find((x) => x.n === Math.floor(n)) || lines.find((x) => x.n > n) || lines.at(-1);
    return l.start + (n - Math.floor(n)) * (l.end - l.start);
  };
  const duration = Math.max(timeline?.duration || 0, lines.at(-1).end) + (conti.tail ?? 2);
  const cuts = conti.cuts.map((c, i) => {
    const start = i ? at(c.from) : 0;
    const next = conti.cuts[i + 1];
    const end = next ? at(next.from) : duration;
    return { ...c, start, end, lines: lines.filter((l) => l.start >= start - 1e-6 && l.start < end - 1e-6),
      els: (c.els || []).map((e) => ({ ...e, time: e.at == null ? start : at(e.at) })) };
  });
  return { title: conti.title, cuts, lines, duration, bgm: conti.bgm || [] };
}

export function loadConti(dir) {
  const files = existsSync(path.join(dir, "conti")) ? readdirSync(path.join(dir, "conti")).filter((f) => /^[A-Za-z0-9_-]+\.json$/.test(f) && !f.endsWith("-timeline.json")) : [];
  if (files.length !== 1) throw new Error(`conti/ 에 콘티가 하나 있어야 해요(지금 ${files.length}개).`);
  const id = files[0].slice(0, -5);
  return schedule(json(path.join(dir, `script/${id}.json`), []), json(path.join(dir, `conti/${id}.json`)), json(path.join(dir, `conti/${id}-timeline.json`), null));
}
