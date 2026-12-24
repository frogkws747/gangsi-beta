/**
 * 곡 5 — 이단이 그래피티 강시 리리의 마음을 읽어 낸 곡 「가질 수 없는 그림 — 세상의 시선」
 * (모든 곡은 강시가 부르는 노래가 아니라, 이단이 그들의 마음을 읽고 떠올린 가락)
 * - 분석값: 100 BPM, 첫 마디 0.245초, 1마디 = 2.4초, 73마디(약 176초)
 * - 흐름: 뮤직비디오 인트로(0~8) → 1절(8~16) → 후렴(16~28) → 2절(28~40) → 후렴(40~48)
 *         → 도망쳐!(48~50, 영상) → 브리지(50~55) → 절정(55~69) → 리리의 사인(69~, 영상)
 * - 영상 3개(assets/stage/riri_*.mp4): 만화 컷 + 텅 빈 굴다리에 박자마다 '칙—' 스프레이가 지나가며 우주 그림이 드러남
 *   (사진 → 영상 만들기: 박자 0.6초마다 컷·스프레이·쿵 효과를 맞춤)
 * - 배경: 텅 빈 굴다리 → 우주 그림 굴다리 → 리리 태그 벽 → 낙서 가득한 벽
 * - 리리 퀘스트(pet_quest.js)의 '정화의 부적' 곡. 완주하면 리리가 동료(배틀) + 펫(마을), 이 곡이 앨범에 열림
 * stage_chart.js 다음에 불러온다 (play.html?song=riri_picture 로 고름)
 */
(function () {
  var L = window.GangsiLab;
  var S = L.stage;
  var BPM = 100, F0 = 0.245;
  var bar = function (n) { return F0 + n * 4 * (60 / BPM); };
  var P = "./assets/stage/riri_";

  S.SONGS.riri_picture = {
    id: "riri_picture",
    title: "가질 수 없는 그림",
    artist: "이단이 읽은 리리의 마음 · 세상의 시선",
    owner: "riri",
    ownerName: "리리",
    bonus: { red: "circle", gold: "inf" }, // 보너스 원반 그림: 빨강 · 금색 (disc_bonus.js — star moon circle inf heart sun bolt)
    needReward: "pet_riri", // 리리 퀘스트를 끝내야 곡 고르기에 열림(퀘스트 중엔 정화의 부적으로 바로 플레이)
    cover: P + "cover.webp?v=1",
    preview: 120,
    lpColor: "#ff4fb8",
    url: P + "picture.mp3?v=2",
    backgrounds: [],
    clips: {
      intro: { src: P + "intro.mp4?v=1", fit: "area", once: true, sync: true },
      run: { src: P + "run.mp4?v=1", fit: "area", once: true, sync: true },
      outro: { src: P + "outro.mp4?v=1", fit: "area", once: true, sync: true }
    },
    scenery: {
      fade: 0.6,
      dancer: "./assets/chars/riri_action.webp?v=2",
      scenes: [
        { src: P + "under.webp?v=1", from: 0, fx: "dust", focus: 0.5, pan: [0.4, 0.6] },
        { src: P + "cosmos.webp?v=1", from: bar(16), fx: "firefly", focus: 0.5, pan: [0.3, 0.7] },
        { src: P + "tag.webp?v=1", from: bar(28), fx: "dust", focus: 0.55, pan: [0.45, 0.6] },
        { src: P + "cosmos.webp?v=1", from: bar(40), fx: "firefly", focus: 0.5, pan: [0.7, 0.3] },
        { src: P + "wall.webp?v=1", from: bar(50), fx: "speed", focus: 0.5, pan: [0.35, 0.65] },
        { src: P + "cosmos.webp?v=1", from: bar(55), fx: "firefly", focus: 0.5, panY: [0.6, 0.4] }
      ]
    },
    bpm: BPM,
    firstBeatSec: F0,
    beatsPerBar: 4,
    endSec: 176.4,
    sections: [
      { type: "dance", name: "새벽 두 시, 출동", fromBar: 0, toBar: 8, clip: "intro", startAt: 0 },
      { type: "play", phase: 1, name: "아무도 없는 굴다리", fromBar: 8, toBar: 16, pattern: "r1", leadBeats: 4 },
      { type: "play", phase: 2, name: "칙— 우주를 그려", fromBar: 16, toBar: 28, pattern: "r2", leadBeats: 2 },
      { type: "play", phase: 1, name: "세상의 시선", fromBar: 28, toBar: 40, pattern: "r1b", leadBeats: 2 },
      { type: "play", phase: 2, name: "지워도 다시", fromBar: 40, toBar: 48, pattern: "r2b", leadBeats: 2 },
      { type: "dance", name: "거기 서!! 도망쳐!", fromBar: 48, toBar: 50, clip: "run", startAt: 0 },
      { type: "play", phase: 2, name: "그래도 그린다", fromBar: 50, toBar: 55, pattern: "r2", leadBeats: 2 },
      { type: "play", phase: 3, name: "가질 수 없는 그림", fromBar: 55, toBar: 69, pattern: "r3", leadBeats: 2 },
      { type: "dance", name: "리리의 사인", fromBar: 69, toBar: 74, clip: "outro", startAt: 0 }
    ]
  };

  // 100 BPM(1박 0.6초): 2박 획 위주, 후렴부터 단획 러시, 절정은 1박 획 + 긴 러시. [획 id, 획 박자 수, 쉬는 박]
  S.PATTERNS.r1 = [["hline", 2, 2], ["curve", 2, 2], ["vline", 2, 2], ["circle", 3, 1], ["giyeok", 2, 2], ["vshape", 2, 2]];
  S.PATTERNS.r1b = [["curve", 2, 2], ["digeut", 2, 2], ["vshape", 2, 2], ["circle", 3, 1], ["hline", 1, 1], ["vline", 1, 1]];
  S.PATTERNS.r2 = S.RUSH(4, 0, "plus", "pair").concat([["circle", 3, 1], ["vshape", 2, 2]], S.RUSH(4, 0, "cross"), [["digeut", 2, 2]]);
  S.PATTERNS.r2b = [["curve", 2, 2]].concat(S.RUSH(6, 0, "ring"), [["vshape", 1, 1], ["hline", 1, 1], ["circle", 3, 1]]);
  S.PATTERNS.r3 = S.RUSH(8, 2).concat([["circle", 3, 1]], S.RUSH(8, 0, "ring", "pair"), [["vshape", 1, 1], ["vline", 1, 1], ["giyeok", 2, 2]], S.RUSH(6, 0, "cross", "triple"), [["stairs", 2, 2]]);

  S.SONG_ORDER.push("riri_picture");

  try {
    var q = new URLSearchParams(window.location.search).get("song");
    if (q && S.SONGS[q]) S.SONG = S.SONGS[q];
  } catch (err) {}
})();
