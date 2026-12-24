/**
 * 곡 4 — 아이돌 강시 유나의 곡 「꼭대기까지」 (밝고 빠른 아이돌 곡)
 * - 분석값: 150.9 BPM, 첫 마디 0.905초, 1마디 = 1.59초, 소리는 212.7초까지
 * - 흐름: 인트로 컷신(0~12마디) → 1부(12~40) → 쉼(40~45) → 2부(45~59) → 브레이크(59~65) → 3부(65~85)
 *         → 쉼(85~90) → 절정(90~131) → 끝맺음(131~)
 * - 인트로 컷신: 유나의 추억 영상(yuna_story.mp4)이 장면마다 멈춰 '찰칵' → 천천히 확대 → 다음 장면 (stage_clips.js 의 holds)
 * - 배경(stage_scenery.js): 영상에서 뽑은 장면 그림 — 옥상 → 라면 → 편의점 → 연습실 → 쉬는 모습 → 꿈의 무대
 * - 유나 에피소드(pet_quest.js)의 정화의 부적 곡. 끝까지 그리면 유나가 동료(배틀) + 펫(마을)이 되고 곡이 열림
 * stage_chart.js 다음에 불러온다 (play.html?song=yuna_top 로 고름)
 */
(function () {
  var L = window.GangsiLab;
  var S = L.stage;
  var BPM = 150.9, F0 = 0.905;
  var bar = function (n) { return F0 + n * 4 * (60 / BPM); };
  var P = "./assets/stage/yuna_";

  S.SONGS.yuna_top = {
    id: "yuna_top",
    title: "꼭대기까지",
    artist: "이단이 읽은 유나의 마음 · 이단 강시 사무소 OST",
    owner: "yuna",
    ownerName: "유나",
    bonus: { red: "moon", gold: "star" }, // 보너스 원반 그림: 빨강 · 금색 (disc_bonus.js — star moon circle inf heart sun bolt)
    needReward: "yuna", // 유나 에피소드를 끝내야 곡 고르기에 열림(에피소드 중엔 정화의 부적으로 바로 플레이)
    cover: P + "logo.webp?v=1",
    preview: 144,
    lpColor: "#ff8fb8",
    url: P + "top.mp3?v=2",
    backgrounds: [],
    clips: {
      // 장면마다 멈춤: 옥상 앨범 → 컵라면 → 편의점 알바 → 연습실 → 지쳐 쉬는 모습 → 꿈의 무대(끝까지)
      story: {
        src: P + "story.mp4?v=2", fit: "area", once: true, // 춤 칸 안에서만 (먹판은 가리지 않음)
        holds: [
          { at: 0.6, dur: 1.3, zoom: 1.25, fx: 0.3, fy: 0.42 },
          { at: 1.8, dur: 1.5, zoom: 1.35, fx: 0.56, fy: 0.4 },
          { at: 2.8, dur: 1.5, zoom: 1.35, fx: 0.62, fy: 0.42 },
          { at: 3.8, dur: 1.5, zoom: 1.3, fx: 0.52, fy: 0.45 },
          { at: 4.85, dur: 1.6, zoom: 1.35, fx: 0.55, fy: 0.5 },
          { at: 8.3, zoom: 1.55, fx: 0.5, fy: 0.33 }
        ]
      }
    },
    scenery: {
      fade: 0.6,
      dancer: "./assets/chars/yuna_action.webp?v=1",
      scenes: [
        { src: P + "roof.webp?v=1", from: 0, fx: "firefly", focus: 0.3, pan: [0.2, 0.45] },
        { src: P + "ramen.webp?v=1", from: bar(24), fx: "dust", focus: 0.55, pan: [0.45, 0.65] },
        { src: P + "store.webp?v=1", from: bar(32), fx: "dust", focus: 0.6, pan: [0.5, 0.7] },
        { src: P + "practice.webp?v=1", from: bar(45), fx: "speed", focus: 0.5, pan: [0.35, 0.65] },
        { src: P + "rest.webp?v=1", from: bar(59), fx: "dust", focus: 0.55, pan: [0.6, 0.45] },
        { src: P + "stage.webp?v=1", from: bar(65), fx: "paper", focus: 0.5, pan: [0.4, 0.6] },
        { src: P + "stage.webp?v=1", from: bar(90), fx: "firefly", focus: 0.5, panY: [0.55, 0.35] }
      ]
    },
    bpm: BPM,
    firstBeatSec: F0,
    beatsPerBar: 4,
    endSec: 212.8,
    sections: [
      { type: "dance", name: "유나의 앨범", fromBar: 0, toBar: 12, clip: "story", startAt: 0 },
      { type: "play", phase: 1, name: "꿈꾸는 연습생", fromBar: 12, toBar: 40, pattern: "y1", leadBeats: 4 },
      { type: "dance", name: "알바 끝, 다시 연습!", fromBar: 40, toBar: 45 },
      { type: "play", phase: 2, name: "땀방울 스텝", fromBar: 45, toBar: 59, pattern: "y2", leadBeats: 2 },
      { type: "dance", name: "지쳐도 다시 일어나", fromBar: 59, toBar: 65 },
      { type: "play", phase: 2, name: "첫 무대", fromBar: 65, toBar: 85, pattern: "y2b", leadBeats: 2 },
      { type: "dance", name: "무대 뒤 심호흡", fromBar: 85, toBar: 90 },
      { type: "play", phase: 3, name: "꼭대기까지!", fromBar: 90, toBar: 131, pattern: "y3", leadBeats: 2 },
      { type: "dance", name: "앵콜 윙크 ♡", fromBar: 131, toBar: 134 }
    ]
  };

  // 빠른 곡(1박 0.4초): 2박 획 위주, 절정에서만 1박 획 + 러시. [획 id, 획 박자 수, 쉬는 박]
  S.PATTERNS.y1 = [["hline", 2, 2], ["curve", 2, 2], ["vline", 2, 2], ["vshape", 2, 2], ["giyeok", 2, 2], ["circle", 3, 1]];
  S.PATTERNS.y2 = S.RUSH(4, 0, "plus", "pair").concat([["curve", 2, 2], ["vshape", 1, 1], ["hline", 1, 1]], S.RUSH(4, 0, "cross"), [["digeut", 2, 2]]);
  S.PATTERNS.y2b = [["circle", 3, 1]].concat(S.RUSH(8, 0, "ring"), [["vshape", 1, 1], ["vline", 1, 1], ["curve", 2, 2]]);
  S.PATTERNS.y3 = S.RUSH(8, 2).concat([["circle", 3, 1]], S.RUSH(8, 0, "ring", "pair"), [["vshape", 1, 1], ["hline", 1, 1], ["giyeok", 2, 2]], S.RUSH(6, 0, "cross", "triple"), [["stairs", 2, 2]]);

  S.SONG_ORDER.push("yuna_top");

  try {
    var q = new URLSearchParams(window.location.search).get("song");
    if (q && S.SONGS[q]) S.SONG = S.SONGS[q];
  } catch (err) {}
})();
