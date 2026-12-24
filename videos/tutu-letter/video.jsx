// 투투에게 보내는 편지: 색연필 그림책 위에 사진이 놓이고, 아래 빈 종이에 편지가 한 줄씩 써진다.
import React from "react";
import { AbsoluteFill, Easing, Img, Sequence, continueRender, delayRender, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import "@fontsource/nanum-pen-script/index.css";
import "@fontsource/gaegu/700.css";

export const config = { fps: 30, width: 1920, height: 1080 };
const INK = "#3b2a22", RED = "#d9432c", PEN = "'Nanum Pen Script'", TITLE = "'Gaegu'";
const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" };

/** 왼쪽부터 한 글자씩 펜으로 쓰듯 나타난다. from 은 시작 프레임, frames 는 다 쓰는 데 걸리는 프레임. */
const Written = ({ text, from, frames, style }) => {
  const f = useCurrentFrame();
  const chars = [...text];
  const step = frames / Math.max(1, chars.length);
  return (
    <div style={{ whiteSpace: "pre", ...style }}>
      {chars.map((c, i) => {
        const p = interpolate(f, [from + i * step, from + (i + 1.4) * step], [100, 0], clamp);
        return <span key={i} style={{ display: "inline-block", clipPath: `inset(-30% ${p}% -30% -10%)`, visibility: p >= 100 ? "hidden" : "visible" }}>{c === " " ? "\u00a0" : c}</span>;
      })}
    </div>
  );
};

const Photo = ({ el, start }) => {
  const f = useCurrentFrame(), { fps } = useVideoConfig();
  const at = Math.round((el.time - start) * fps) + 12;
  const s = spring({ frame: f - at, fps, config: { damping: 15, stiffness: 90 } });
  const rot = (el.rot || 0) + (1 - s) * 7;
  return (
    <div style={{ position: "absolute", left: el.pos[0], top: el.pos[1], opacity: interpolate(f - at, [0, 6], [0, 1], clamp),
      transform: `translate(-50%, calc(-50% - ${(1 - s) * 90}px)) rotate(${rot}deg) scale(${1 + (1 - s) * 0.12})`,
      background: "#fffdf8", padding: 18, boxShadow: "0 2px 3px rgba(80,50,30,.35), 0 18px 34px rgba(80,50,30,.28)" }}>
      <Img src={staticFile(el.src)} style={{ display: "block", height: el.h, width: "auto" }} />
    </div>
  );
};

const Letter = ({ cut }) => {
  const f = useCurrentFrame(), { fps } = useVideoConfig();
  return cut.lines.map((l, i) => {
    const a = Math.round((l.start - cut.start) * fps) + (i ? 4 : 16);
    const b = Math.round((l.end - cut.start) * fps);
    if (f < a || (f >= b && i < cut.lines.length - 1)) return null;
    const opacity = i < cut.lines.length - 1 ? interpolate(f, [b - 8, b], [1, 0], clamp) : 1;
    const n = [...l.text].length;
    const size = n > 34 ? 88 : n > 26 ? 104 : 122;
    return <div key={l.n} style={{ position: "absolute", left: 0, right: 0, top: 862, display: "flex", justifyContent: "center", opacity }}>
      <Written text={l.text} from={a} frames={n * 0.13 * fps} style={{ font: `${size}px ${PEN}`, lineHeight: 1.15, color: INK }} />
    </div>;
  });
};

const Title = ({ cut }) => (<>
  <div style={{ position: "absolute", left: 120, top: 40, display: "flex", font: `700 250px ${TITLE}`, lineHeight: 1.2 }}>
    <Written text="To. " from={18} frames={16} style={{ color: INK }} /><Written text="투투" from={40} frames={24} style={{ color: RED }} />
  </div>
  <Written text={cut.lines[0].text} from={72} frames={52} style={{ position: "absolute", left: 130, top: 345, font: `80px ${PEN}`, color: INK }} />
</>);

const Closing = ({ cut }) => {
  const { fps } = useVideoConfig();
  let y = 90;
  return cut.lines.map((l, i) => {
    const from = Math.round((l.start - cut.start) * fps) + 14, last = i === cut.lines.length - 1;
    const top = y; y += 128;
    return <Written key={l.n} text={l.text} from={from} frames={[...l.text].length * 0.13 * fps}
      style={{ position: "absolute", left: 120, top, font: last ? `700 92px ${TITLE}` : `112px ${PEN}`, lineHeight: 1.15, color: last ? RED : INK }} />;
  });
};

const Cut = ({ cut, first, last }) => {
  const f = useCurrentFrame(), { fps } = useVideoConfig();
  const len = (cut.end - cut.start) * fps;
  const zoom = interpolate(f, [0, len], [1.0, 1.045]);
  const show = first ? 1 : interpolate(f, [0, 14], [0, 1], { ...clamp, easing: Easing.out(Easing.quad) });
  const end = last ? interpolate(f, [len - 24, len - 2], [1, 0], clamp) : 1;
  return (
    <AbsoluteFill style={{ background: "#fbf1e0", opacity: show * end }}>
      <Img src={staticFile(cut.bg)} style={{ position: "absolute", width: "100%", height: "100%", objectFit: "cover", transform: `scale(${zoom})`, transformOrigin: "50% 30%" }} />
      {cut.els.filter((e) => e.t === "img").map((e, i) => <Photo key={i} el={e} start={cut.start} />)}
      {cut.layout === "title" ? <Title cut={cut} /> : cut.layout === "closing" ? <Closing cut={cut} /> : <Letter cut={cut} />}
    </AbsoluteFill>
  );
};

export default function Video({ cuts, lines }) {
  const { fps } = useVideoConfig();
  const [ready] = React.useState(() => delayRender("글꼴"));
  React.useEffect(() => {
    const text = lines.map((l) => l.text).join("") + "To. 투투";
    Promise.all([document.fonts.load(`80px ${PEN}`, text), document.fonts.load(`700 80px ${TITLE}`, text)]).then(() => continueRender(ready));
  }, []);
  return (
    <AbsoluteFill style={{ background: "#fbf1e0" }}>
      {cuts.map((c, i) => (
        <Sequence key={c.id} from={Math.round(c.start * fps)} durationInFrames={Math.round((c.end - c.start) * fps) + (i < cuts.length - 1 ? 16 : 0)}>
          <Cut cut={c} first={i === 0} last={i === cuts.length - 1} />
        </Sequence>
      ))}
    </AbsoluteFill>
  );
}
