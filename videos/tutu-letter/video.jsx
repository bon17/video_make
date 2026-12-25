// 투투에게 보내는 편지: 편지지 위에 사진이 한 장씩 놓이고, 아래 종이띠에 글이 써진다. 끝에는 편지지에 편지가 한 줄씩 뜬다.
// 무엇을 언제 보여 줄지는 media/plan.json(공개 저장소에 올리지 않음)이 정하고, 여기서는 움직임과 모양만 정한다.
import React from "react";
import { AbsoluteFill, Easing, Img, Sequence, continueRender, delayRender, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig } from "remotion";

export const config = { fps: 30, width: 1920, height: 1080 };
const INK = "#3b2a22", RED = "#c23a22", PAPER = "#fdf3e0";
const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" };
const ease = { ...clamp, easing: Easing.out(Easing.cubic) };
const pad = (n) => String(n).padStart(4, "0");
const FONT = "Gaegu2, " + [...Array(9).keys()].map((i) => `KleeH${i}`).join(", ");

const SONG = [...Array(40).keys()].map((i) => `Song${i}`).join(", ") + ", serif";      // 편지 속 노래 가사

/** 왼쪽부터 한 글자씩 펜으로 쓰듯 나타난다. a=시작 프레임, n=다 쓰는 데 걸리는 프레임 */
const Written = ({ text, a, n, style }) => {
  const f = useCurrentFrame();
  const chars = [...text], step = n / Math.max(1, chars.length);
  if (f >= a + n + step) return <div style={{ whiteSpace: "pre", fontKerning: "none", ...style }}>{text}</div>;
  return (
    <div style={{ whiteSpace: "pre", fontKerning: "none", ...style }}>
      {chars.map((c, i) => {
        const p = interpolate(f, [a + i * step, a + (i + 1.5) * step], [0, 1], clamp);
        return <span key={i} style={{ opacity: p }}>{c}</span>;
      })}
    </div>
  );
};

/** 사진 한 장(또는 영상 조각). t=f 는 화면에 붙는 사진, t=p 는 흰 테두리 사진 */
const Pic = ({ e, i, d }) => {
  const f = useCurrentFrame(), { fps } = useVideoConfig();
  const src = e.clip ? staticFile(`clip/${e.clip}/${pad(Math.min(e.n - 1, Math.max(0, f)))}.jpg`) : staticFile(e.src);
  if (e.t === "p") {
    const s = e.at < 0 ? 1 : spring({ frame: f - e.at, fps, config: { damping: 16, stiffness: 95 } });
    return <Img src={src} style={{ position: "absolute", left: e.x, top: e.y, width: e.w, height: e.h, boxSizing: "border-box", border: "14px solid #fff",
      boxShadow: "0 8px 26px #0007", opacity: e.at < 0 ? 1 : interpolate(f - e.at, [0, 6], [0, 1], clamp),
      transform: `translateY(${(1 - s) * -80}px) rotate(${e.r + (1 - s) * (i % 2 ? 6 : -6)}deg) scale(${1 + (1 - s) * 0.14})` }} />;
  }
  const o = e.at <= 0 ? 1 : interpolate(f - e.at, [0, 10], [0, 1], clamp);
  const pop = e.at <= 0 || e.full ? 1 : interpolate(f - e.at, [0, 16], [0.9, 1], ease);
  const t0 = e.full ? e.at : 0, t1 = e.full ? e.at + 240 : d;      // 다 담긴 모습으로 끝나게 조금씩 물러난다
  const z = e.clip || e.w < 130 ? 1 : i % 2 && !e.full ? interpolate(f, [t0, t1], [1, 1.045]) : interpolate(f, [t0, t1], [1.045, 1], clamp);
  return (
    <div style={{ position: "absolute", left: e.x, top: e.y, width: e.w, height: e.h, overflow: "hidden", opacity: o, transform: `scale(${pop})` }}>
      <Img src={src} style={{ width: "100%", height: "100%", display: "block", transform: `scale(${z})` }} />
    </div>
  );
};

/** 새 화면(M)의 한 조각. at~end 동안만 보인다. t: f 화면 가득 / p 흰 테두리 / s 흐르는 띠 / w 위에서 아래로 훑는 창 / box 지금 보는 곳 표시
 *  still: 붙은 뒤 움직이지 않는 틀. 그 위에 테두리 없는 f를 겹쳐 틀은 그대로 두고 사진만 바꾼다
 *  mv: a~b 프레임 동안 x·y·s(크기)가 움직인다. an: cut 바로 / fade 서서히 / drop 위에서 툭 */
const Shot = ({ e, i }) => {
  const f = useCurrentFrame(), { fps } = useVideoConfig();
  if (f < e.at || f >= (e.end ?? 1e6)) return null;
  const m = e.mv, k = (v) => interpolate(f, [m.a, Math.max(m.a + 1, m.b)], v, m.lin ? clamp : { ...clamp, easing: Easing.inOut(Easing.sin) });
  const x = m?.x ? k(m.x) : e.x, y = m?.y && e.t !== "w" ? k(m.y) : e.y, s = m?.s ? k(m.s) : 1, g = f - e.at;
  const o = e.at <= 0 && e.an !== "fade" ? 1 : e.an === "fade" ? interpolate(g, [0, e.fi || 8], [0, 1], clamp) : 1;
  if (e.t === "box") return <div style={{ position: "absolute", left: x, top: y, width: e.w, height: e.h, boxSizing: "border-box", border: `7px solid ${RED}`, borderRadius: 14, background: "#c23a2214", opacity: interpolate(g, [0, 10], [0, 1], clamp) }} />;
  if (e.t === "w") return (
    <div style={{ position: "absolute", left: x, top: y, width: e.w, height: e.h, boxSizing: "border-box", border: "14px solid #fff", boxShadow: "0 8px 26px #0007", overflow: "hidden" }}>
      <Img src={staticFile(e.src)} style={{ display: "block", width: "100%", height: e.ih, transform: `translateY(${k(m.y)}px)` }} />
    </div>
  );
  const src = e.clip ? staticFile(`clip/${e.clip}/${pad(Math.min(e.n - 1, Math.max(0, g)))}.jpg`) : staticFile(e.src);
  if (e.t === "p") {
    const q = e.at < 0 || e.still ? 1 : spring({ frame: g, fps, config: { damping: 17, stiffness: 170 } });
    const live = e.still ? 1 : interpolate(g, [0, 130], [0.965, 1], clamp);      // 붙은 뒤에도 멈추지 않고 아주 조금씩 다가온다 (제 크기를 넘지 않아 잘리지 않는다)
    return <Img src={src} style={{ position: "absolute", left: x, top: y, width: e.w, height: e.h, boxSizing: "border-box", border: e.nb ? 0 : "14px solid #fff", boxShadow: "0 8px 26px #0007",
      opacity: e.at <= 0 ? 1 : interpolate(g, [0, e.still ? e.fi : 3], [0, 1], clamp), transform: `translateY(${(1 - q) * -120}px) rotate(${e.r + (1 - q) * (i % 2 ? 7 : -7)}deg) scale(${live * (1 + (1 - q) * 0.22)})` }} />;
  }
  const dy = e.an === "drop" && e.at > 0 ? interpolate(g, [0, 9], [-1080, 0], ease) : 0;
  return (
    <div style={{ position: "absolute", left: x, top: y, width: e.w, height: e.h, boxSizing: "border-box", overflow: "hidden", opacity: o, transform: dy ? `translateY(${dy}px)` : e.r ? `rotate(${e.r}deg)` : undefined, ...(e.t === "s" && { border: "8px solid #fff", boxShadow: "0 5px 16px #0005" }) }}>
      <Img src={src} style={{ width: "100%", height: "100%", display: "block", transformOrigin: m?.o, transform: s === 1 ? undefined : `scale(${s})` }} />
    </div>
  );
};

/** 제목: 챗GPT가 그린 선물 꼬리표가 왼쪽에서 살짝 흔들리며 들어온다 */
const Title = ({ t }) => {
  const f = useCurrentFrame(), { fps } = useVideoConfig();
  const s = spring({ frame: f - 6, fps, config: { damping: 13, stiffness: 80 } });
  return <Img src={staticFile(t.src)} style={{ position: "absolute", left: t.x, top: t.y, transformOrigin: "0% 50%", opacity: interpolate(f, [6, 12], [0, 1], clamp),
    transform: `translateX(${(1 - s) * -160}px) rotate(${(1 - s) * -5}deg)` }} />;
};

const lines = (text) => text.split("\n");
/** 인사와 첫날 화면의 큰 글 */
const Text = ({ items, box, size, lh, gap, from, speed }) => {
  let a = from;
  return (
    <div style={{ position: "absolute", ...box, display: "flex", flexDirection: "column", justifyContent: "center", textAlign: "center", font: `700 ${size}px/${lh} ${FONT}`, letterSpacing: "-.03em", color: INK }}>
      {items.map((p, i) => (
        <div key={i} style={{ marginTop: i ? gap : 0 }}>
          {lines(p).map((l, j) => { const n = l.length * speed, s = a; a += n + 4 + (j === lines(p).length - 1 ? 14 : 0); return <Written key={j} text={l} a={s} n={n} />; })}
        </div>
      ))}
    </div>
  );
};

const STRIP = { position: "absolute", left: "50%", backgroundImage: `url(${staticFile("strip.jpg")})`, backgroundSize: "cover", whiteSpace: "nowrap", color: INK, letterSpacing: 0 };
const Praise = ({ pages, d }) => {
  const f = useCurrentFrame(), each = d / pages.length;
  return pages.map((p, i) => {
    const s = Math.round(i * each), e = Math.round((i + 1) * each), g = f - s;
    if (g < 0 || f > e + 10) return null;
    return (
      <AbsoluteFill key={i} style={{ opacity: i ? interpolate(g, [0, 10], [0, 1], clamp) : 1 }}>
        <Img src={staticFile("letter.jpg")} style={{ position: "absolute", width: 1920, height: 1080 }} />
        {p.els ? <Sequence from={s} layout="none">{p.els.map((e, j) => <Shot key={j} e={e} i={j} />)}</Sequence> : <Pic e={{ ...p, r: 0, at: -1 }} i={i} d={each} />}
        {p.q.map(([n, q], j) => {
          const o = interpolate(g, [8 + j * 14, 16 + j * 14], [0, 1], clamp);
          return <div key={j} style={{ ...STRIP, top: 812 + j * 87, height: 80, lineHeight: "78px", padding: "0 54px", font: `700 55px/78px ${FONT}`, boxShadow: "0 5px 16px #0005", opacity: o,
            transform: `translateX(-50%) translateY(${(1 - o) * 26}px) rotate(${[-0.7, 0.5, -0.4][j]}deg)` }}><b style={{ color: RED, marginRight: 26 }}>{n}에게</b>{q}</div>;
        })}
      </AbsoluteFill>
    );
  });
};

const Scene = ({ z, first }) => {
  const f = useCurrentFrame(), d = z.d;
  const o = first ? 1 : interpolate(f, [0, 12], [0, 1], clamp);
  const paper = z.els.some((e) => e.t === "p") && z.type !== "W";
  const zoom = z.type === "D" || z.type === "M" || z.id === 2071 ? 1 : z.type === "W" ? interpolate(f, [0, d], [1.06, 1]) : paper ? interpolate(f, [0, d], [1, 1 + Math.min(0.03, d * 0.00012)]) : 1;
  let els = z.els;
  // 세로로 긴 표는 위에서 아래로 천천히 내려간다
  if (z.id === 2071) els = els.map((e) => ({ ...e, at: -1, y: interpolate(f, [30, d - 24], [40, 1080 - 170 - e.h], { ...clamp, easing: Easing.inOut(Easing.sin) }) }));
  return (
    <AbsoluteFill style={{ opacity: o, background: PAPER }}>
      <Img src={staticFile(z.bg)} style={{ position: "absolute", width: 1920, height: 1080 }} />
      <AbsoluteFill style={{ transform: `scale(${zoom})` }}>{els.map((e, i) => (z.type === "M" ? <Shot key={i} e={e} i={i} /> : <Pic key={i} e={e} i={i} d={d} />))}</AbsoluteFill>
      {z.type === "Q" && <Praise pages={z.pages} d={d} />}
      {z.type === "T" && <Text items={z.text} box={{ left: 0, width: 1920, top: 0, height: 1010 }} size={108} lh={1.27} gap={26} from={36} speed={2.9} />}
      {z.type === "D" && <Text items={z.text} box={{ left: 90, width: 1060, top: 150, height: 880 }} size={88} lh={1.5} gap={90} from={30} speed={4.2} />}
      {z.title && (z.type !== "Q" || f < d / z.pages.length) && <Title t={z.title} />}
    </AbsoluteFill>
  );
};

/** 자막: 종이띠가 뜨고 그 위에 글이 써진다 */
const Cap = ({ c, stay }) => {
  const f = useCurrentFrame(), len = c.e - c.s;
  const o = interpolate(f, [2, 9], [0, 1], clamp) * (stay ? 1 : interpolate(f, [len - 7, len], [1, 0], clamp));
  return (
    <div style={{ ...STRIP, bottom: 26, height: 84, padding: "0 56px", font: `700 54px/82px ${FONT}`, boxShadow: "0 5px 16px #0007", opacity: o,
      transform: `translateX(-50%) translateY(${interpolate(f, [2, 12], [24, 0], ease)}px) rotate(-.6deg)` }}>
      <Written text={c.t} a={8} n={[...c.t].length * 1.7} />
    </div>
  );
};

const Letter = ({ letter }) => {
  const f = useCurrentFrame() + letter.s;
  return (
    <AbsoluteFill style={{ opacity: interpolate(f, [letter.s, letter.s + 24], [0, 1], clamp) }}>
      <Img src={staticFile("letter.jpg")} style={{ position: "absolute", width: 1920, height: 1080 }} />
      {letter.pages.map((p, i) => {
        if (f < p.s || f >= p.e) return null;
        const last = i === letter.pages.length - 1, full = p.lines.length > 5, gap = full ? 22 : p.news ? 36 : 26;      // full: 줄이 많은 화면은 촘촘하게
        return (
          <div key={i} style={{ position: "absolute", inset: 0, padding: "20px 40px 84px", boxSizing: "border-box", display: "flex", flexDirection: "column", justifyContent: "center", textAlign: "center",
            font: `700 ${p.fs}px/${full ? 1.2 : 1.27} ${FONT}`, letterSpacing: "-.03em", color: INK, opacity: last ? 1 : interpolate(f, [p.e - 9, p.e - 1], [1, 0], clamp) }}>
            {p.lines.map((l, j) => {
              const from = l.k === "from", song = l.k === "song", small = l.g === 2;      // small: 작은 글씨로 덧붙이는 한 줄
              return <div key={j} style={{ whiteSpace: "pre", fontKerning: "none", opacity: interpolate(f, [l.a, l.a + 10], [0, 1], clamp),      // 한 줄씩 한 번에 뜬다
                marginTop: song ? (l.g ? 20 : 0) : from ? (l.g ? (full ? gap : 44) : 0) : small ? 40 : l.g ? gap : 0, ...(from && { textAlign: "right", paddingRight: 110, fontSize: Math.min(112, p.fs) }), ...(song && { font: `700 ${p.lines.length < 3 ? 134 : 122}px/1.42 ${SONG}`, letterSpacing: 0 }), ...(small && { fontSize: 54, letterSpacing: "-.03em", wordSpacing: "-.12em" }) }}>{l.t}</div>;
            })}
          </div>
        );
      })}
    </AbsoluteFill>
  );
};

export default function Video({ scenes, caps, letter, xf, han, song }) {
  const f = useCurrentFrame(), { durationInFrames } = useVideoConfig();
  const [ready] = React.useState(() => delayRender("글꼴"));
  React.useEffect(() => {
    const load = (name, file) => new FontFace(name, `url(${staticFile(file)})`, { weight: "700" }).load().then((x) => document.fonts.add(x));
    Promise.all([load("Gaegu2", "fonts/Gaegu.ttf"), ...han.map((h, i) => load(`KleeH${i}`, h)), ...song.map((h, i) => load(`Song${i}`, h))]).then(() => continueRender(ready));
  }, []);
  const end = interpolate(f, [durationInFrames - 40, durationInFrames - 4], [0, 1], clamp);
  return (
    <AbsoluteFill style={{ background: PAPER }}>
      {scenes.map((z, i) => (
        <Sequence key={z.id} from={z.s} durationInFrames={z.d + (i < scenes.length - 1 ? xf : 24)}><Scene z={z} first={i === 0} /></Sequence>
      ))}
      {caps.map((c, i) => <Sequence key={i} from={c.s} durationInFrames={Math.max(1, c.e - c.s)}><Cap c={c} /></Sequence>)}
      <Sequence from={letter.s} durationInFrames={letter.e - letter.s}><Letter letter={letter} /></Sequence>
      <AbsoluteFill style={{ background: "#000", opacity: end }} />
    </AbsoluteFill>
  );
}
