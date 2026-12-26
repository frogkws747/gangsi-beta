/**
 * 곡 「웃지 않아도 돼」 — 이단이 각시탈 인형귀(이름: 하나)의 마음에서 읽어 낸 가락
 * (모든 곡은 영혼이 부르는 노래가 아니라, 이단이 그 마음을 읽고 떠올린 가락)
 * - 분석값: 빠른 박 160 BPM (한 박 0.375초), 첫 마디 0.45초. 6박이 한 마디 = 2.25초, 1박 "쿵" · 4박 "짝" 하는 왈츠풍
 * - 흐름: 인트로(0~5) → 1절(5~16) → 고조(16~22) → 숨(22~24) → 후렴(24~32) → 2절(32~39) → 후렴(40~46)
 *         → 고요(46~52) → 후렴(52~60) → 숨(60~62) → 후렴(62~66) → 숨(66~68) → 잔잔(68~71) → 절정(72~75) → 끝
 * - 원반: discBeats = 페이즈마다 한 마디 6박 중 원반이 나오는 박 (1 = 나옴). 배틀은 채보 박자 그대로
 * - 배경: 컷신 다섯 장이 이야기 순서로. threads = 위에서 드리운 붉은 실, 사진을 건네는 장면에서 금빛으로 끊어짐
 * stage_chart.js 다음에 불러온다 (play.html?song=gaksital_smile)
 */
(function () {
  var L = window.GangsiLab;
  var S = L.stage;
  var BPM = 160, F0 = 0.45;
  var bar = function (n) { return F0 + n * 6 * (60 / BPM); };
  var P = "./assets/stage/gaksital_", V = ".webp?v=1";
  var studio = P + "cut1" + V, mirror = P + "cut2" + V, stage = P + "cut3" + V, photo = P + "cut4" + V, morning = P + "cut5" + V;

  S.SONGS.gaksital_smile = {
    id: "gaksital_smile",
    title: "웃지 않아도 돼",
    artist: "이단이 읽은 하나의 마음 · 이단 강시 사무소 OST",
    owner: "ev_gaksital",
    ownerName: "각시탈 하나",
    needReward: "pet_gaksital", // 각시탈 퀘스트(js/data/quest_gaksital.js · 달빛동 인형극장)를 끝내야 열림
    cover: P + "cover" + V,
    preview: 54.4,
    lpColor: "#d23c34",
    url: P + "smile.mp3?v=1",
    backgrounds: [],
    clips: {},
    scenery: {
      fade: 1.2,
      hearts: "gaksital_smile", // 선율에 맞춘 금빛 가루 (heart_fx.js)
      scenes: [
        { src: studio, from: 0, fx: "dust", focus: 0.42, panY: [0.3, 0.6] },
        { src: mirror, from: bar(16), fx: "dust", threads: 0.5, focus: 0.5, panY: [0.25, 0.6] },
        { src: stage, from: bar(24), fx: "dust", beat: "bounce", threads: 1, focus: 0.5, panY: [0.3, 0.7] },
        { src: mirror, from: bar(32), fx: "dust", threads: 0.5, focus: 0.5, panY: [0.6, 0.3] },
        { src: stage, from: bar(40), fx: "dust", beat: "bounce", threads: 1, focus: 0.5, panY: [0.7, 0.3] },
        { src: photo, from: bar(46), fx: "firefly", focus: 0.5, panY: [0.35, 0.6] },
        { src: morning, from: bar(60), fx: "petal", focus: 0.5, panY: [0.3, 0.6] },
        { src: morning, from: bar(72), fx: "petal", beat: "bounce", focus: 0.5, panY: [0.6, 0.35] }
      ]
    },
    bpm: BPM,
    firstBeatSec: F0,
    beatsPerBar: 6,
    discBeats: { 1: "100100", 2: "101101", 3: "111111" },
    discHow: ["6박에 원반 둘 (쿵 · 짝)", "6박에 원반 넷", "박자마다 원반"],
    endSec: 172,
    sections: [
      { type: "dance", name: "조명이 켜지면", fromBar: 0, toBar: 5 },
      { type: "play", phase: 1, name: "하나 둘 셋 하면", fromBar: 5, toBar: 16, pattern: "gk1", leadBeats: 6 },
      { type: "play", phase: 2, name: "거울 앞에서", fromBar: 16, toBar: 22, pattern: "gk2", leadBeats: 3 },
      { type: "dance", name: "불이 꺼지고", fromBar: 22, toBar: 24 },
      { type: "play", phase: 3, name: "붉은 실", fromBar: 24, toBar: 32, pattern: "gk3", leadBeats: 3 },
      { type: "play", phase: 2, name: "입꼬리를 내려 봤어", fromBar: 32, toBar: 39, pattern: "gk2", leadBeats: 3 },
      { type: "dance", name: "숨 한 번", fromBar: 39, toBar: 40 },
      { type: "play", phase: 3, name: "스스로 쥔 실", fromBar: 40, toBar: 46, pattern: "gk3", leadBeats: 3 },
      { type: "dance", name: "딱 한 장, 웃지 않던 사진", fromBar: 46, toBar: 52 },
      { type: "play", phase: 3, name: "끊어진 실은 그대로", fromBar: 52, toBar: 60, pattern: "gk3", leadBeats: 3 },
      { type: "dance", name: "문이 열리고", fromBar: 60, toBar: 62 },
      { type: "play", phase: 3, name: "웃지 않아도 돼", fromBar: 62, toBar: 66, pattern: "gk3", leadBeats: 3 },
      { type: "dance", name: "아침 햇살", fromBar: 66, toBar: 68 },
      { type: "play", phase: 2, name: "이제 네 맘대로", fromBar: 68, toBar: 71, pattern: "gk2", leadBeats: 3 },
      { type: "dance", name: "한 걸음", fromBar: 71, toBar: 72 },
      { type: "play", phase: 3, name: "그 얼굴도 참 예쁜걸", fromBar: 72, toBar: 75, pattern: "gk3", leadBeats: 0 },
      { type: "dance", name: "하나", fromBar: 75, toBar: 77 }
    ]
  };

  // 3박씩 도는 왈츠: [획 id, 획 박자 수, 쉬는 박] — 획과 쉼을 합쳐 3 또는 6박
  S.PATTERNS.gk1 = [["curve", 3, 3], ["hline", 2, 4], ["circle", 3, 3], ["vline", 2, 4]];
  S.PATTERNS.gk2 = [["curve", 2, 1], ["vshape", 2, 1], ["circle", 3, 3], ["hline", 2, 1], ["vline", 2, 1]];
  S.PATTERNS.gk3 = S.RUSH(6, 0, "ring").concat([["circle", 3, 0], ["curve", 2, 1]], S.RUSH(3, 0, "plus"), [["vshape", 2, 1], ["hline", 2, 1]]);

  // 노래 선율: 음마다 "앞 음에서 몇 칸(16진수, 1칸 = 0.02초) + 음높이(0 낮음~9 높음)"
  S.MELODY = S.MELODY || {};
  S.MELODY.gaksital_smile = "29 c7 666 390 4a2 602 115 331 1f0 503 e50 3f0 111 d0 760 120 133 3a4 b3 654 e4 2f3 343 210 274 3d4 3b2 245 214 1c4 413 150 103 163 326 107 257 f57 1e7 15a9 764 124 143 143 219 149 e9 198 5f5 112 109 4f7 1c7 739 1e22 3c2 104 e4 343 284 3d5 222 e4 d3 2f4 f4 d46 297 e7 386 135 5d0 1a4 163 183 102 269 129 237 2e14 124 133 123 b2 b9 299 e9 384 130 274 d0 374 150 165 364 140 133 114 110 f0 2d0 992 18d6 124 114 220 327 6c0 174 117 1b9 1e0 f0 270 2a7 180 166 1b6 286 f6 c0 117 d7 2c6 117 1f94 134 113 163 112 109 1a7 e7 137 129 2b0 740 d7 137 247 c7 196 105 104 193 123 239 189 e9 158 b7 c74 164 135 494 170 1c2 134 274 f3 262 269";

  S.SONG_ORDER.push("gaksital_smile");

  try {
    var q = new URLSearchParams(window.location.search).get("song");
    if (q && S.SONGS[q]) S.SONG = S.SONGS[q];
  } catch (err) {}
})();
