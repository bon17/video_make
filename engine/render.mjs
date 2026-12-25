// 영상 폴더의 video.jsx 를 정지 화면이나 MP4 로 만든다. 디자인은 video.jsx 가 정하고, 여기서는 정하지 않는다.
//   node engine/render.mjs videos/<이름> stills 1.5 8 20      1.5초·8초·20초 화면을 out/stills/ 에
//   node engine/render.mjs videos/<이름> video [파일이름] [시작초 끝초]      out/<파일이름>.mp4 (시작초·끝초를 주면 그 부분만)
// media/plan.json 이 있으면 콘티 대신 그것을 시간표로 쓴다(사진이 많아 배치를 따로 계산한 영상).
import { existsSync, mkdirSync, readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { bundle } from "@remotion/bundler";
import { renderMedia, renderStill, selectComposition } from "@remotion/renderer";
import { loadConti } from "./conti.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const [dirArg, mode, ...rest] = process.argv.slice(2);
if (!dirArg || !["stills", "video"].includes(mode)) {
  console.error("쓰는 법: node engine/render.mjs videos/<이름> stills <초> … | video [파일이름]");
  process.exit(2);
}
const dir = path.resolve(dirArg);
if (!existsSync(path.join(dir, "video.jsx"))) { console.error(`${dir}/video.jsx 가 없어요.`); process.exit(2); }

// 클라우드 세션에 이미 있는 크롬을 쓴다. 없으면 Remotion 이 스스로 받는다.
const pw = "/opt/pw-browsers";
const shell = existsSync(pw) && readdirSync(pw).filter((d) => /^chromium_headless_shell-\d+$/.test(d))
  .map((d) => path.join(pw, d, "chrome-headless-shell-linux64/chrome-headless-shell")).find(existsSync);
const browser = shell ? { browserExecutable: shell } : {};

const plan = path.join(dir, "media/plan.json");
const inputProps = existsSync(plan) ? JSON.parse(readFileSync(plan, "utf8")) : loadConti(dir);
const serveUrl = await bundle({
  entryPoint: path.join(here, "src/index.jsx"), publicDir: path.join(dir, "media"), symlinkPublicDir: true,
  webpackOverride: (c) => ({ ...c, resolve: { ...c.resolve,
    alias: { ...c.resolve?.alias, "@video": path.join(dir, "video.jsx") },
    modules: [path.join(here, "node_modules"), "node_modules"] } }),
});
const composition = await selectComposition({ serveUrl, id: "video", inputProps, ...browser });
const out = path.join(dir, "out");
mkdirSync(path.join(out, "stills"), { recursive: true });

if (mode === "stills") {
  for (const s of rest.length ? rest : ["0"]) {
    const frame = Math.min(composition.durationInFrames - 1, Math.max(0, Math.round(Number(s) * composition.fps)));
    const output = path.join(out, "stills", `${String(s).padStart(5, "0")}.jpg`);
    await renderStill({ composition, serveUrl, inputProps, output, frame, imageFormat: "jpeg", jpegQuality: 90, ...browser });
    console.log(output);
  }
} else {
  const outputLocation = path.join(out, `${rest[0] || "video"}.mp4`);
  const last = composition.durationInFrames - 1;
  const frameRange = rest.length > 2 ? [Math.round(rest[1] * composition.fps), Math.min(last, Math.round(rest[2] * composition.fps) - 1)] : [0, last];
  await renderMedia({ composition, serveUrl, inputProps, outputLocation, frameRange, codec: "h264", crf: 19, colorSpace: "bt709", pixelFormat: "yuv420p", ...browser });
  console.log(outputLocation);
}
process.exit(0);
