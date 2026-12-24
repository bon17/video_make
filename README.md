# video_make

영상을 한 편씩 새로 만드는 저장소입니다.

- `main`은 새 영상을 시작하는 기본틀입니다. 여기에는 영상을 만들지 않습니다.
- 영상 한 편마다 `main`에서 새 가지 `video/<이름>`을 만들고, `videos/<이름>/` 안에서 작업합니다.
- 디자인은 영상마다 새로 정합니다.

## 쓰는 도구

| 도구 | 맡는 일 | 저장소에 있나 |
|---|---|---|
| 영상 제작 키트(video-kit) | 제작 순서, 점검표, 자막·음량 도구 | 없음. 재배포 금지라 `kit/`에 각자 풀어서 씀 |
| [콘티 작업실](https://n-lifescience.github.io/conti-studio/) | 컷마다 대사와 화면을 보며 고치기 | 없음. 웹에서 열어 씀(PC의 크롬·엣지·웨일) |
| ChatGPT(Codex CLI) | 배경, 소품 등 모든 그림 | 없음. `npm i -g @openai/codex` |
| Remotion(`engine/`) | 사진·글씨를 합쳐 정지 화면과 MP4로 만들기 | 있음 |

## 새 영상 만들기

```
videos/<이름>/
  video.jsx            이 영상만의 디자인(화면 구성, 글꼴, 움직임)
  script/V1.json       대사·편지 줄
  conti/V1.json        컷 목록(콘티 작업실 형식)
  media/pages/         ChatGPT가 그린 배경(저장소에 올림)
  media/photos/        사진(올리지 않음)
  out/                 정지 화면, 완성 영상(올리지 않음)
```

```bash
npm --prefix engine install
```

```bash
node engine/render.mjs videos/<이름> stills 1.5 8 20
```

```bash
node engine/render.mjs videos/<이름> video
```

나레이션 녹음을 합치는 기능은 아직 없습니다.

## 올리지 않는 것

이 저장소는 공개 상태입니다. 사진, 녹음, 정지 화면, 완성 영상은 `.gitignore`로 막아 두었습니다.
