# 이단 강시 사무소 — 부적 리듬 + 모산리 마을 모듈 명세서 (SPEC.md · v3)

이 문서는 **여러 AI(Gemini / ChatGPT / Claude 등)와 한 파일씩 나눠 협업**할 때 서로 코드나 기획을 깨뜨리지 않도록 지켜야 하는 단일 기준서입니다.

## 1. v2 확정 핵심 규격
- **각진 입력 → 둥근 각 붓획 보정(실시간 채우기):**
  - 플레이어는 확대된 4칸(`2×2`) 위에서 각진 가이드(`●`, `→`, `━━▶`, `ㄱ`/`ㄴ`, `ㄷ`/`ㄹ`, `↗↘↙↖`, `V`/`ㅅ`/`Z`)만 박자에 맞춰 긋습니다.
  - 성공할 때마다 `brush_art.js`의 해당 획이 **둥근 각(Quadratic Corner Rounding) 수묵·갈필 붓획**으로 확대 화면에 실시간 채워집니다.
  - MISS가 난 획은 구멍이 뚫리지 않게 먹물이 모자란 연한 갈필(`alpha 0.24`)로 남겨 완성 부적 형태를 지킵니다.
- **3단계 난이도 누적 해금:**
  1. **1난이도 (EASY):** `점획(● 탁!)` + `직선 단획(↑↓←→ 스윽!)`
  2. **2난이도 (NORMAL):** 1난이도 + `장획(━━▶)` + `이절획(ㄱ/ㄴ)` + `단일 대각선(↗↘↙↖)` 추가
  3. **3난이도 (HARD):** 1·2난이도 + `삼절획(ㄷ/ㄹ)` + `대각 꺾기(V/ㅅ/Z)` 추가
- **±32° 부채꼴(꼭지점→넓은 끝) 판정 & 안전 규칙:**
  - 터치 시작점(또는 꺾임 롤링 앵커)을 꼭지점으로 목표 방향 기준 **`±32°` 부채꼴** 안에 들면 성공합니다.
  - 연속 꺾기에서 부채꼴 겹침을 막기 위해 **45° 얕은 연속 꺾기는 금지**하며, 반드시 **90° 이상 꺾임**만 허용합니다.
  - 장획/꺾임획의 마지막 매듭은 **끝점 통과 또는 박자 근처 출봉(손 떼기)** 중 먼저 맞는 쪽으로 인정합니다.
- **기술 전제:** `file://` 더블클릭 실행과 GitHub Pages 모두 호환되도록 **ES 모듈 대신 순서 보장 클래식 `<script defer>` + `window.Moshan` 전역 네임스페이스**를 유지합니다.

## 2. 모듈 간 계약 (절대 임의 변경 금지)
- `Moshan.data.brushArt.getRecipe(songId)` → `{ topCharm, sealLines, washes, strokes }`
- `Moshan.data.brushArt.drawLiveStrokes(ctx, songId, w, h, skin, strokeStates)`
- `Moshan.data.brushArt.drawTalismanArt(ctx, songId, w, h, skin, progress, strokeStates)`
- `Moshan.data.songs[id].buildChart(difficulty)` → `{ bpm, beatSec, notes, playEndTime, durationSec }`
- `Moshan.engine.input.bind(canvas, { getExpectedSegment, onSegmentInput, onHoldRelease, onChargeProgress, onFlickLaunch, onTapSkip })`
- `Moshan.engine.talismanRenderer.render(ctx, dt, view)`, `burst(x, y, skin, count)`
- `Moshan.engine.stageRenderer.renderStage(ctx, view)`, `renderFail(ctx, view)`
- `Moshan.engine.mapRenderer` — 4장 참조 (3단계에서 추가)

## 3. 2단계 추가: 실제 AI 음원 로더 · beatTimes 채보 (v2.1)

### 3-1. 곡 데이터 스키마 (`js/data/songs.js`)
각 곡 객체는 아래 선택 필드를 가집니다. 셋 다 없어도 기존과 똑같이 동작합니다.

| 필드 | 타입 | 기본값 | 설명 |
| --- | --- | --- | --- |
| `audioUrl` | string | `""` | 실음원 경로(`.mp3`/`.ogg`/`.wav`). 상대 경로·절대 URL 모두 가능. 비어 있으면 합성 비트로 재생 |
| `audioStartOffsetSec` | number | `0` | 실음원에서 차트 0초로 쓸 지점(앞부분 인트로 건너뛰기) |
| `beatTimes` | number[] | `[]` | 실음원 채보용 박자 타임스탬프(초). 비어 있으면 고정 BPM 생성 |

```js
pig: {
  id: "pig", bpm: 118, baseFreq: 196,
  audioUrl: "",              // 예: "./audio/pig.mp3"
  audioStartOffsetSec: 0,    // 예: 1.85
  beatTimes: [],             // 예: [2.0, 2.51, 3.02, ...]
  buildChart: function (diff) { return buildChart("pig", 118, diff); }
}
```

- `beatTimes`는 **노트(획) 시작 시각** 배열입니다. 노트 수보다 짧으면 마지막 두 값의 간격으로 뒤를 이어 붙이고, 1개뿐이면 `60/bpm` 간격을 씁니다. 음수·NaN·오름차순이 아닌 값은 무시합니다.
- 꺾임획의 2·3번째 세그먼트는 노트 간격 안쪽에 비례 배치(`2획=0.42`, `3획=0.34 / 0.68`)해 박이 촘촘해도 앞뒤 획과 겹치지 않습니다.
- `beatTimes`가 비어 있으면 기존 고정 BPM 채보(25~28초, 3단계 누적 획 규칙)가 **한 글자도 바뀌지 않고** 그대로 쓰입니다.

### 3-2. 오디오 엔진 계약 (`js/engine/audio.js`)
`Moshan.engine.audio`의 기존 시그니처(`unlock`, `setMuted`, `isMuted`, `startSong`, `stopSong`, `getSongTime`, `playBrushSfx`, `playSealSlam`, `playLaunchWhoosh`, `playFailLaugh`)는 **그대로 유지**합니다. 2단계에서 추가된 것:

- `preloadSong(song)` → `Promise<AudioBuffer|null>`
  - `song.audioUrl`을 `fetch` → `decodeAudioData`로 디코딩해 `song.id`별로 캐시. 같은 곡 중복 호출은 진행 중 Promise를 재사용.
  - URL이 없거나 fetch/decode 실패 시 **reject하지 않고 `null`** 로 resolve → 호출측은 합성 비트로 진행.
- `loadCustomAudioFile(songId, fileOrArrayBuffer)` → `Promise<AudioBuffer|null>`
  - 임시 로컬 음원을 디코딩해 해당 곡 캐시에 등록(`beatTimes` 채보를 그 음원에 맞춰 시험할 때 사용).
- `clearCustomAudio(songId)` — 임시 음원 캐시 삭제(등록 전 `audioUrl`/합성 비트로 복귀).
- `getAudioSourceInfo(songId)` → `{ mode: "custom"|"ai"|"synth", name, durationSec, error }`
- `isPlayingBuffer()` → 실음원 재생 중 여부

재생 규칙:
- **HTML `<audio>` 요소는 쓰지 않습니다.** `AudioBufferSourceNode.start(when, offset)`만 사용.
- 판정 시계는 `AudioContext.currentTime` 하나만 봅니다: `getSongTime(syncOffsetMs) = ctx.currentTime - trackStartCtxTime - syncOffsetMs/1000`.
- 실음원이 준비돼 있으면 `startSong`이 합성 비트 스케줄러 대신 실음원을 `trackStartCtxTime`에 맞춰 시작하고, 없으면 기존 합성 비트 스케줄러가 돕니다.
- `stopSong()`은 스케줄러 정지 + 재생 중 `AudioBufferSourceNode.stop()/disconnect()`(try/catch)로 재도전·나가기 시 음원 겹침을 막습니다.

### 3-3. 앱 계층 규칙 (`js/app.js`)
- `startGame()`은 `async`. `audio.preloadSong(currentSong)` 완료 후 `audio.startSong(...)` → `setPhase("playing")`.
- 프리로드는 **10초 타임아웃**(`PRELOAD_TIMEOUT_MS`)으로 끊습니다. 네트워크가 늦어도 화면이 잠기지 않고, 그대로 합성 비트로 출발합니다.
- 로딩 중에는 `#btn-start` / `#btn-retry`를 `disabled`로 잠그고 문구를 `⏳ 음원 준비 중...`로 바꿉니다. 완료·취소(나가기/처음으로)·에러 모두 원래 문구로 복구합니다.
- 타이틀 `.quick-test`의 `#btn-test-audio` → `#local-audio-input`(파일 선택) → `loadCustomAudioFile`. `#btn-clear-audio`는 임시 음원 삭제. 상태는 `#local-audio-name`에 표시.

### 3-4. 캐시 갱신
- `index.html`의 로컬 CSS/JS 경로는 전부 `?v=2` 쿼리를 답니다. 파일을 고칠 때 이 숫자를 함께 올려야 GitHub Pages·모바일 브라우저 캐시가 갱신됩니다. (1단계·2단계는 `?v=1`이었고 3단계에서 일괄 2로 올렸습니다.)

## 4. 3단계 추가: 모산리 시작 마을 도트 맵 (방식 A)

### 4-1. 맵 데이터 (`js/data/mosan_village_map.js` → `window.Moshan.data.maps.mosanVillage`)
| 필드 | 값 | 설명 |
| --- | --- | --- |
| `width` / `height` | `1530` / `2720` | 원본 픽셀 크기. `cols`·`rows` = `18`·`32`, `tileSize` = `85` |
| `method` | `"A_SINGLE_BASE_PLUS_OVERLAY"` | 통짜 베이스 1장 + 동일 좌표 0px 오버레이 |
| `assets.baseImage` | `./assets/maps/mosan_village_base.webp` | 1순위. 실패하면 `baseFallbackPng`(`.png`) 재시도 |
| `assets.overlayImage` | `./assets/maps/mosan_village_overlay.webp` | 1순위. 실패하면 `overlayFallbackPng`(`.png`) 재시도 |
| `tileLegend` | `0` walkable · `1` blocked · `2` easter_egg_grass · `3` river_water · `4` portal_or_door | `collisionGrid` 문자 해석 기준 |
| `collisionGrid` | `string[32]`, 각 18자 | **`1`·`3`만 차단**, `0`·`2`·`4`는 통과 |
| `spawns.player` | col 6, row 15 | 김이단 시작 지점(출장소 문 앞) |
| `spawns.starterJiangshi` | col 7, row 15 | 김이단 바로 뒤 1칸을 깡총 따라오는 스타터 강시 |
| `spawns.tutorialRival` | col 9, row 15 · `triggerCols [7,8]` · `triggerRows [14,15,16]` | 라이벌 도사 + 1대1 튜토리얼 감지 구역 |
| `portals` | 출장소·24시·전당포·철물점·밤산 입구 | `tiles`(col,row) 도달/탭 시 안내 토스트 |
| `npcs` | 동네 아주머니·모산리 어르신·편의점 단골 | 1칸 이내 접근/탭 시 안내 토스트 |
| `easterEggs` | `mosan_golden_grass` col 12, row 24 | 진입 시에만 `비밀 발견!`, 그 전에는 지도·UI 어디에도 표시 없음 |
| `riverRipples` | 30개 `{x, y, phase}` | 강물·개울 도트 반짝임 좌표(정류장 지붕 오좌표 2개는 제거됨) |

### 4-2. 렌더러 계약 (`js/engine/map_renderer.js` → `window.Moshan.engine.mapRenderer`)
- `init(mapData, hooks)` — 최초 1회. `hooks = { onExit, onRivalAccept, onSecret }`. 호출 후 에셋 로드 시작, DOM 바인딩 완료(중복 호출 무시).
- `render(ctx, dt)` — 프레임 갱신·렌더 일괄 수행. `setPhase("village")` 동안 app.js `tick()`이 매 프레임 호출.
- `show(visible)` — 마을 UI(처음으로·격자·토스트·대사창) 표시/숨김. 진입 시 카메라 즉시 스냅.
- `reset()` — 플레이어·강시·라이벌·NPC·트레일·비밀상태 초기화.
- `finishRival("win"|"lose")` — 라이벌전 결과 반영(승리 시 `rivalCleared`, 패배 시 1칸 후퇴 + 재진입 전까지 재트리거 없음).
- `toggleGrid()` → `boolean` — DEV 격자 토글(기본 OFF). 차단 `1` 빨강 / `3` 파랑 반투명 + 플레이어 칸만 표시(비밀 칸은 표시하지 않음).
- `getInfo()` — 검증용 상태 스냅샷: `col/row/px/py/facing/moving/follower/camX/camY/baseLoaded/overlayLoaded/baseFail/overlayFail/gridOn/dialogOpen/rivalAlert/rivalCleared/secretFound/trailLen/pathLen`.
- 내부 규칙(공개 계약 아님): `STEP_SEC = 0.26`(1칸 이동), 탭 목적지 BFS(막힌 칸 탭 시 3×3 안의 걸을 수 있는 칸으로 보정), 드래그는 34px 임계·이동 합 26px 미만이면 탭으로 판정, 키보드 방향키·WASD는 `REPEAT_SEC = 0.2` 간격 반복.

### 4-3. 앱 계층 연결 (`js/app.js`)
- 타이틀 `#btn-village` → `openVillage()` → `setPhase("village")`. 기존 `[▶ 부적 그리기 시작]`과 즉시 테스트 3종·로컬 음원 테스트 UI는 그대로 유지.
- 라이벌 대사창 `[지금 붙기]` → `startRivalBattle()`: `state.difficulty = "easy"` 강제 후 기존 `startGame()` → 부적 리듬 `playing` 진입.
- 결과 바(`stage`/`fail`)에서 라이벌전이면 `#btn-village-return`이 나타나고, 누르면 `finishRival(승/패)` 후 `setPhase("village")`로 복귀. 타이틀에서 시작한 일반 플레이는 기존과 완전히 동일.

### 4-4. 금지·규칙
- 순수 HTML5 Canvas 2D + Vanilla JS만 사용(`import`/`export`, 외부 CDN, PixiJS/WebGL, 프레임워크 금지).
- `brush_art.js`·`songs.js`·`input.js`·`talisman_renderer.js`·`audio.js`·`stage_renderer.js`는 수정하지 않습니다.
  (예외: v8 손맛 적용 때 사용자 승인으로 `input.js`·`talisman_renderer.js`·`audio.js`에 5장의 **추가형** 변경만 넣었습니다.)
- 수정하는 모든 파일은 700줄 미만 유지.

## 5. v8 추가: 손맛 연습실(lab.html) + 본 게임 손맛 판정

### 5-1. 파일
| 파일 | 역할 |
| --- | --- |
| `lab.html`, `css/lab.css`, `js/lab/lab_ui.js`, `js/lab/lab_main.js` | 손맛 연습실(튜토리얼·지연 보정·슬라이더·설정 JSON 복사). 타이틀 `#btn-lab`에서 진입 |
| `js/lab/lab_core.js` (`window.GangsiLab`) | 설정값(`localStorage` 키 `gangsi_lab_settings_v1`)·연습 획·기하 도우미 — **연습실과 본 게임이 공유** |
| `js/lab/lab_judge.js` | 박자 등급·관문 추적·방향 순서·최종 판정 — 공유 |
| `js/lab/lab_fx.js` | 히트스톱·흔들림·먹물·보정 획·번쩍임·글씨 — 공유 |
| `js/lab/lab_audio.js` | 딸깍·착·스윽·미스 합성음. 본 게임에서는 `attachContext(ctx)`로 게임 AudioContext 공유 |
| `js/engine/feel_bridge.js` (`Moshan.engine.feel`) | 본 게임 연결 다리. `GangsiLab`이 없으면 `enabled=false`로 기존 판정 유지 |

로드 순서(index.html): `… map_renderer.js → map_fx.js(마을 HD-2D 연출, render 감싸기) → lab_core → lab_audio → lab_judge → lab_fx → feel_bridge.js → app.js`

### 5-2. 판정 규칙 (본 게임)
- 슬라이드 획(단획·장획·ㄱ/ㄴ·ㄷ/ㄹ·대각·V/ㅅ/Z)은 **한 번에 이어 긋고, 마지막 구간의 박자(`segments[last].time`)에 손을 뗀 순간** 판정합니다. 구간마다 떼지 않습니다.
- 박자 등급: |차이| ≤ PERFECT(80ms) / GREAT(150ms) / GOOD(230ms), 그 밖 MISS. ±`JUDGE_MISS_SEC`(0.40s) 밖의 릴리즈는 무시(스친 획).
- 모양: 가이드 꼭짓점(`talismanRenderer.getGuideNodes(note)`)을 시작·꺾임·끝 관문으로 순서대로 통과(꺾임 관문 1.7배) + 방향 순서(그 획의 방향들만 ±38°로 보고 둥근 모서리는 무시).
  둘 다 맞으면 그대로, 하나만 맞으면 한 단계↓(GOOD 아래로는 안 깎음), 둘 다 틀리면 MISS.
- 점획(●)은 기존처럼 누르는 순간 판정하되 등급은 같은 3단 폭을 씁니다.
- 점수: PERFECT 100 / GREAT 80 / GOOD 60. 정확도: `(P + GREAT×0.85 + GOOD×0.65) / 전체 구간`. `state.greatCount` 추가.
- 지연 보정: 연습실에서 저장한 `offsetMs`가 있으면 시작 시 `state.syncOffsetMs`로 사용(슬라이더 −200~+300ms).

### 5-3. 추가된 계약 (기존 시그니처는 그대로)
- `Moshan.engine.audio.getContext()` → 현재 AudioContext(없으면 null)
- `Moshan.engine.talismanRenderer.getGuideNodes(note)` → 화면 가이드와 같은 꼭짓점 `[{x,y}]`
- `Moshan.engine.input.bind`의 선택 콜백: `onStrokeStart(pt, ts)`, `onStrokeMove(pt, ts)`, `onStrokeRelease(pt, ts)`, `onStrokeCancel()`. `onStrokeRelease`가 없으면 v5 부채꼴 판정 그대로.
- 가이드 표시: 슬라이드 획은 마지막 구간 박자 + 0.42s까지 유지.

### 5-4. 캐시
- 본 게임 로컬 CSS/JS는 `?v=8`, 실험실 공유 모듈과 lab.html 참조는 `?v=2`.

## 6. app.js 나눔 (700줄 규칙 · 기능 변화 없음)

`js/app.js`(예전 부적 모드 + 마을 진입의 상태 머신)가 1,074줄이라 아래처럼 나눴다. 동작·전역 이름은 그대로다.

| 파일 | 내용 | 불러오는 순서 |
|---|---|---|
| `js/app_gauge.js` | 상단 3단 등급 게이지. `window.Moshan.engine.makeGradeGauge(A)` → `{ draw, beginFrame, reset, state }` | app.js **앞** |
| `js/app.js` | 상태 머신(`setPhase`·`tick`·`startGame`·판정·점수), 마을 ↔ 라이벌 연결 | — |
| `js/app_local_audio.js` | 임시 로컬 음원 테스트 버튼 | app.js 다음 |
| `js/app_title.js` | 제목 화면 버튼(곡·난이도·부적 등급·스킨·싱크·소리·시작/다시/처음으로·테스트 버튼) | app_local_audio 다음 |
| `js/app_input.js` | 붓 입력 연결 `input.bind(canvas, …)` | app_title 다음 |
| `js/app_debug.js` | 읽기 전용 디버그 창구 `window.Moshan.debug` | 맨 마지막 |

- 로드 순서(index.html, 모두 `defer`): `… feel_bridge.js → app_gauge.js → app.js → app_local_audio.js → app_title.js → app_input.js → app_debug.js`
- 나눈 파일끼리는 `window.Moshan.app`(app.js 가 만듦) 창구 함수로만 상태를 주고받는다:
  `setPhase · startGame · cancelPendingLoad · resetStrokeStates · showBanner · setChipActive · getActiveNote · getScoreRatio · getMaxScore · countTotalSegments · getSkin · getChart · selectSong · syncSong · rebuildChart · setStageCounts · getJudge · getHudBottom · gaugeState · handleSegmentInput · handleStrokeRelease · refreshLocalAudioInfo(app_local_audio.js 가 채움)`
- 전역 이름 `window.GangsiLab` · `window.Moshan`(state · config · engine · data · debug)은 바뀌지 않았다.
- 700줄 바로 밑이라 다음에 늘릴 때 먼저 나눌 파일: `js/stage/stage_main.js`(699) · `js/engine/talisman_renderer.js`(675) · `js/engine/map_renderer.js`(673). `css/style.css`(831)도 규칙을 넘어 있다.
- 마을 지도 불러오는 중 화면은 `js/engine/map_loading.js`(`window.Moshan.engine.mapLoading`)로 나눴다 — map_renderer.js 보다 먼저 불러온다. 지도마다 1/10 미리보기 `assets/maps/○○_base_low.webp`가 있다.
- 일시정지는 `js/stage/stage_pause.js`(stage_main.js 다음) — stage_main 이 `S.play`(mode · setMode · ctx · restart · quit)를 빌려 준다.

## 7. 곡·영상 용량 규칙
- 곡 mp3: 128kbps · Xing/LAME 머리말 없이(`-write_xing 0`) · 인코더 지연 1105샘플을 앞에서 잘라 원본과 박자가 0ms 로 맞게. 모든 브라우저가 똑같이 디코딩한다.
  `ffmpeg -i 원본.mp3 -af "atrim=start_sample=1105,asetpts=PTS-STARTPTS" -c:a libmp3lame -b:a 128k -write_xing 0 -id3v2_version 0 새.mp3`
- 영상 mp4: H.264 CRF 27 · 소리 없음 · `+faststart`. 다시 압축해서 오히려 커지면(리리 영상들) 원본 유지.
- 파일을 바꾸면 그 파일을 부르는 곳의 `?v=` 를 올린다.

---

## 8. 원래 스토리 (바꾸지 않는 기준 · 이야기를 새로 만들 때 꼭 먼저 읽기)
작품: 《이단 강시 사무소》 — 힙합 비트와 부적 붓질로 강시와 현대 귀신들의 한을 풀어 주고 백댄서 크루로 모으는 리듬 액션 B급 코미디. 게임 제목은 「이단 퇴마사」.

### 8-1. 인물
- **김이단** (30세, 사장): 한국 무당 집안 아들. 억제 안 되는 흥과 신명을 타고났지만 귀신보다 음악이 좋아 가수를 꿈꾸며 중국으로 도피. 모산파에서 "신나는 비트에 한을 털어내야 평온하게 고향 간다"는 **힙합 간시법**을 깨우쳤다가 파문. 한국에서 사무소를 차린 생계형 가장. 노란 재킷과 태극 헤드셋.
- **고달배** (20대, 돈미새 알바생): 초고액 꿀알바 전단지에 속아 출근. 창고 봉인 부적을 사장 비상금으로 착각해 뜯음. 빚 때문에 퇴사 불가, 한 놈 해결할 때마다 현금 수당이면 귀신도 안 무서움.
- **강시들**: 음침한 괴물이 아니라 비트에 감화되면 "고향 가기 전에 딱 한 무대만 더" 하며 크루에 합류하는 해맑은 존재.

### 8-2. 프롤로그 「파문과 대참사」 (시작 이야기 = `js/engine/story_*.js` + `opening.js`)
굿판에서 춤추다 부모님 뒷목 잡게 한 어린 이단 → 노래하겠다고 기타 하나 메고 중국까지 갔지만 일이 안 풀리고 마음이 심란함 → 절에 마음 닦으러 들르듯 **우연히 들른** 모산파에서 마음 수양 → 어느 밤, 창호문 밖 강시들도 마음이 힘들다는 걸 알고 "내가 좋아하는 음악이 조금이라도 위로가 될까" 하고 노래를 들려줌 → 강시들이 처음으로 웃고 함께 춤춤 → 사부 눈에는 "이놈이… 귀신과 춤을 추네?!" → "네 이놈!! 이런 이단을 봤나! 당장 나가!!" 하고 기타와 봇짐을 걷어차 내쫓음 → 한국, 월세 걱정하는 사무소 → "창고 봉인만은 절대 건드리지 마" → 고달배가 부적을 비상금으로 알고 뜯음 → 강시들(미미와 강시 크루)이 거리로 쏟아짐 → 퇴사 불가 + 건당 현금 수당 → 헤드셋을 쓰고 추격.

- 1부(굿판 ~ 쫓겨남)는 새 도트 컷신으로 완성: 처음 켤 때 나오고 "지금으로부터 5년 전" 모산리로 이어짐. (국수 얻어먹는 신세라는 옛 설정은 쓰지 않음)
- 2부(사무소 ~ 탈주 ~ 추격)는 아직 새 그림으로 다시 그리기 전이라 게임에 나오지 않음. 미미를 만난 뒤 "5년이 흘렀다" 다음에 넣을 계획.

탈주한 강시를 퀘스트에서 처음 만나면 이단이 **"드디어 찾았다!"** 라고 한다 (유나 · 나비 · 리리 · 소라 · 화랑 · 팡팡. 앞으로 나올 강시도 같음). 이름은 물건을 찾아 줄 때까지 모른다. 미미는 5년 전에 이미 만난 첫 동료라 예외.

### 8-3. 그다음
- 1~2막: 모산리 마을과 밤산에서 탈주 강시 회수. 정통파 도사와 "네놈 방식은 사술이다" vs "강시가 웃으면서 가면 장땡이다" 리듬 배틀.
- 3막: "흥으로 한을 풀어 주는 특이한 도사" 소문 → 현대 귀신 의뢰, 성불과 영입.
- 아직 안 정한 것: 최종 보스와 엔딩.
