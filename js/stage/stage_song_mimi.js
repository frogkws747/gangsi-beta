/**
 * 곡 「엄마의 노래」 — 5년 전, 이단이 당산나무 아래 아기 강시 미미의 마음에서 처음 읽어 낸 가락 (첫 퀘스트 곡)
 * - 미미는 500년도 더 전에 기억을 잃은 아기 강시. Gravity Anchor 는 5년 뒤(지금) 미미의 앨범 → 첫 퀘스트를 끝내면 두 앨범을 같이 얻음
 * - 분석값: 71.8 BPM, 첫 마디 0.68초, 1마디 = 3.34초, 소리는 244초까지
 * - 흐름: 인트로(0~4) → 1절(4~16) → 후렴(16~23) → 간주(23~28) → 2절(28~40) → 후렴(40~48) → 숨(48~50) → 브리지(50~56) → 마지막 후렴(56~64) → 아웃트로(64~)
 * - 배경: 가사 흐름대로 그림이 바뀌고, 노래 선율(S.MELODY)의 음마다 분홍 하트와 별가루가 퍼짐 (heart_fx.js)
 * stage_chart.js 다음에 불러온다 (play.html?song=mimi_mom)
 */
(function () {
  var L = window.GangsiLab;
  var S = L.stage;
  var BPM = 71.8, F0 = 0.68;
  var bar = function (n) { return F0 + n * 4 * (60 / BPM); };
  var P = "./assets/stage/mimi_", V = ".webp?v=1";
  var walk = P + "mom_walk" + V, step = P + "mom_step" + V, braid = P + "mom_braid" + V, snow = P + "mom_snow" + V, hug = P + "mom_hug" + V;

  S.SONGS.mimi_mom = {
    id: "mimi_mom",
    title: "엄마의 노래",
    artist: "이단이 읽은 5년 전 미미의 마음 · 이단 강시 사무소 OST",
    owner: "mimi",
    ownerName: "5년 전 미미",
    needReward: "mimi", // 첫 퀘스트(당산나무)를 끝내면 열림
    cover: P + "mom_cover" + V,
    preview: 53.5,
    lpColor: "#ff8fb8",
    url: P + "mom.mp3?v=1",
    backgrounds: [],
    clips: {},
    scenery: {
      fade: 2.5,
      hearts: "mimi_mom", // 선율에 맞춰 하트 · 별가루
      scenes: [
        { src: P + "cut1.webp?v=2", from: 0, fx: "leaf", focus: 0.5, panY: [0.35, 0.75] },
        { src: P + "cut5" + V, from: bar(8), fx: "firefly", focus: 0.5, panY: [0.4, 0.7] },
        { src: P + "cut3" + V, from: bar(12), fx: "dust", focus: 0.5, panY: [0.35, 0.65] },
        { src: walk, from: bar(16), fx: "petal", focus: 0.45, panY: [0.45, 0.62] },
        { src: step, from: bar(20), fx: "petal", focus: 0.5, panY: [0.45, 0.62] },
        { src: braid, from: bar(28), fx: "dust", focus: 0.5, panY: [0.45, 0.62] },
        { src: snow, from: bar(34), fx: "snow", focus: 0.5, panY: [0.4, 0.65] },
        { src: step, from: bar(40), fx: "petal", focus: 0.5, panY: [0.62, 0.45] },
        { src: walk, from: bar(48), fx: "petal", focus: 0.5, panY: [0.45, 0.62] },
        { src: snow, from: bar(52), fx: "snow", focus: 0.5, panY: [0.62, 0.45] },
        { src: hug, from: bar(56), fx: "leaf", focus: 0.5, panY: [0.5, 0.62] },
        { src: hug, from: bar(64), fx: "firefly", focus: 0.5, panY: [0.62, 0.45] }
      ]
    },
    bpm: BPM,
    firstBeatSec: F0,
    beatsPerBar: 4,
    endSec: 246,
    sections: [
      { type: "dance", name: "5년 전, 당산나무 아래", fromBar: 0, toBar: 4 },
      { type: "play", phase: 1, name: "차가운 꽃신 하나", fromBar: 4, toBar: 16, pattern: "mm1", leadBeats: 4 },
      { type: "play", phase: 2, name: "엄마, 그 목소리", fromBar: 16, toBar: 23, pattern: "mm2", leadBeats: 2 },
      { type: "dance", name: "꽃잎 마당", fromBar: 23, toBar: 28 },
      { type: "play", phase: 1, name: "무릎에 불어 준 입김", fromBar: 28, toBar: 40, pattern: "mm1", leadBeats: 4 },
      { type: "play", phase: 2, name: "내 작은 이름", fromBar: 40, toBar: 48, pattern: "mm2", leadBeats: 2 },
      { type: "dance", name: "숨 한 번", fromBar: 48, toBar: 50 },
      { type: "play", phase: 2, name: "마당의 오후", fromBar: 50, toBar: 56, pattern: "mm1", leadBeats: 2 },
      { type: "play", phase: 3, name: "꽃신이 이끄는 길", fromBar: 56, toBar: 64, pattern: "mm3", leadBeats: 2 },
      { type: "dance", name: "엄마의 노래", fromBar: 64, toBar: 73 }
    ]
  };

  // 느린 자장가(1박 0.84초): 길고 둥근 획 위주. [획 id, 획 박자 수, 쉬는 박]
  S.PATTERNS.mm1 = [["hline", 2, 2], ["curve", 2, 2], ["vline", 2, 2], ["circle", 3, 1]];
  S.PATTERNS.mm2 = [["curve", 2, 2], ["vshape", 2, 2], ["circle", 3, 1], ["hline", 1, 1], ["vline", 1, 1]];
  S.PATTERNS.mm3 = S.RUSH(4, 0, "ring").concat([["circle", 3, 1], ["curve", 2, 2], ["vshape", 1, 1], ["hline", 1, 1]]);

  // 노래 선율: 음마다 "앞 음에서 몇 칸(16진수, 1칸 = 0.02초) + 음높이(0 낮음~9 높음)"
  S.MELODY = S.MELODY || {};
  S.MELODY.mimi_mom = "09 1d2 2a0 272 181 161 128 171 2a2 1d7 249 129 164 140 d20 453 144 155 e5 100 320 7f0 390 304 292 193 207 274 1e4 d0 100 7e4 225 160 f1 210 243 590 344 1f2 1e4 133 1b0 184 1f0 394 350 576 142 124 154 133 406 e5 344 142 544 104 1b3 136 c6 1c1 2d5 114 2b3 164 f4 286 302 d1 c5 184 165 f6 249 264 f3 150 2b5 a55 d5 f6 212 857 d1 412 121 164 146 137 239 2c3 1a0 220 1d7 414 1d4 340 115 191 152 163 144 254 153 c4 123 1d4 329 159 1a7 107 1f2 5e6 141 179 138 1c1 377 153 159 149 143 185 138 1d3 e2 129 189 299 132 175 110 304 152 124 165 1234 2a4 1b0 231 206 144 400 f0 d0 260 240 214 155 1084 294 1e4 130 2c4 6c0 4a0 200 114 254 133 395 2f2 2f7 2f1 224 174 e3 1a5 146 171 285 342 c3 144 154 145 407 115 134 347 1c9 c58 d7 260 4d1 223 4b0 1a0 3d0 4b4 146 127 229 1b1 112 1c0 240 1c7 3e4 214 335 1a6 4e4 330 253 2e0 4c4 284 143 102 228 1e4 299 188 172 2f1 1b4 164 1b5 d5 1c2 101 202 e1 155 1f5 321 200 474 254 103 349 289 169 e9 184 151 e2 113 e2 d3 154 133 166 1c5 141 172 5c7 1a6 1e2 d2 1d0 2e4 144 1f6 107 199 388 d5 174 205 107 177 3f7 425 1a6 227 103 1c4 134 174 f5 1c7 676 164 106 187 1e9 1703 144 284 e4 123 124 270 161 100 1c0 154 166 107 198 3f8 219 155 116 d7 1e7 2a2 224 2c5 1c6 297 f3 114 134 284 f5 127 136 315 266 174 166 127 162 199 1b8 284 114 218 202 243 269 d4 6d6 165 236 101 1d2 c3 154 174 164 173 1b4 134 e4 2c4 156 172 176 157 297";

  S.SONG_ORDER.unshift("mimi_mom"); // 이야기 순서로 첫 곡

  try {
    var q = new URLSearchParams(window.location.search).get("song");
    if (q && S.SONGS[q]) S.SONG = S.SONGS[q];
  } catch (err) {}
})();
