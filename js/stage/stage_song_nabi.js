/**
 * 곡 2 — 강시 나비의 곡 「Sunday Morning Light」 (잔잔한 곡)
 * - 분석값: 82 BPM, 첫 박 0.15초, 1마디 = 2.93초, 소리는 176초까지
 * - 흐름: 조용한 시작(0~4마디) → 1절(4~16) → 후렴(16~24) → 쉼(24~28) → 2절(28~32) → 쉼(32~36) → 큰 후렴(36~52) → 끝맺음(52~)
 * - 배경: 네온 대신 풍경(stage_scenery.js) — 봄 → 여름 → 노을 → 가을 → 겨울 → 밤(별똥별)
 * stage_chart.js 바로 다음에 불러온다 (play.html?song=nabi_sunday 로 고름)
 */
(function () {
  var L = window.GangsiLab;
  var S = L.stage;
  var bar = function (n) { return 0.15 + n * 4 * (60 / 82); }; // 마디 n 이 시작하는 초

  S.SONGS.nabi_sunday = {
    id: "nabi_sunday",
    title: "Sunday Morning Light",
    artist: "이단이 읽은 나비의 마음 · 이단 강시 사무소 OST",
    owner: "nabi", // 이 곡의 주인 강시 (배틀 메인곡 시너지 · 음악 저장고 LP 라벨 얼굴)
    ownerName: "나비",
    bonus: { red: "heart", gold: "sun" }, // 보너스 원반 그림: 빨강 · 금색 (disc_bonus.js — star moon circle inf heart sun bolt)
    needReward: "pet_nabi", // 밤산 정상에서 나비를 동료로 맞으면 열림(pet_quest.js)
    cover: "./assets/stage/nabi_spring.webp?v=1",
    preview: 47,
    lpColor: "#ff9ec4",
    url: "./assets/stage/nabi_sunday_morning.mp3?v=2",
    backgrounds: [],
    clips: {},
    scenery: {
      fade: 3,
      dancer: "./assets/chars/nabi_action.webp?v=1",
      // focus = 가로 그림을 좁은 칸에 맞출 때 보여 줄 가로 위치 (0 왼쪽 ~ 1 오른쪽). 0.33 = 나무 아래 나비
      scenes: [
        { src: "./assets/stage/nabi_spring.webp?v=1", from: 0, fx: "petal", focus: 0.33 },
        { src: "./assets/stage/nabi_summer.webp?v=1", from: bar(16), fx: "dust", focus: 0.33 },
        { src: "./assets/stage/nabi_sunset.webp?v=1", from: bar(24), fx: "seed", focus: 0.33 },
        { src: "./assets/stage/nabi_autumn.webp?v=1", from: bar(36), fx: "leaf", focus: 0.33 },
        { src: "./assets/stage/nabi_winter.webp?v=1", from: bar(44), fx: "snow", focus: 0.33 },
        { src: "./assets/stage/nabi_night.webp?v=1", from: bar(52), fx: "firefly", focus: 0.33 }
      ]
    },
    bpm: 82,
    firstBeatSec: 0.15,
    beatsPerBar: 4,
    endSec: 176,
    sections: [
      { type: "play", phase: 1, name: "봄 햇살", fromBar: 0, toBar: 16, pattern: "n1", leadBeats: 8 },
      { type: "play", phase: 2, name: "여름 오후", fromBar: 16, toBar: 24, pattern: "n2", leadBeats: 2 },
      { type: "dance", name: "나비와 고양이의 낮잠", fromBar: 24, toBar: 28 },
      { type: "play", phase: 2, name: "노을빛", fromBar: 28, toBar: 32, pattern: "n2b", leadBeats: 2 },
      { type: "dance", name: "민들레 바람", fromBar: 32, toBar: 36 },
      { type: "play", phase: 3, name: "가을 · 겨울", fromBar: 36, toBar: 52, pattern: "n3", leadBeats: 2 },
      { type: "dance", name: "별똥별 소원", fromBar: 52, toBar: 60 }
    ]
  };

  // 느린 곡이라 1박도 0.73초 → 획을 길고 둥글게. [획 id, 획 박자 수, 쉬는 박]
  S.PATTERNS.n1 = [["hline", 2, 2], ["curve", 2, 2], ["vline", 2, 2], ["circle", 3, 1]];
  S.PATTERNS.n2 = [["curve", 2, 2], ["giyeok", 2, 2], ["vshape", 2, 2], ["circle", 3, 1], ["hline", 1, 1]].concat(S.RUSH(2, 0, "plus", "pair"));
  S.PATTERNS.n2b = [["curve", 2, 2], ["curve", 2, 2], ["vshape", 1, 1], ["hline", 1, 1], ["digeut", 2, 2]];
  S.PATTERNS.n3 = S.RUSH(6).concat([["circle", 3, 1]], S.RUSH(4, 0, "ring"), [["vshape", 1, 1], ["hline", 1, 1]], S.RUSH(3, 0, "cross", "triple"), [["giyeok", 2, 2]]);

  S.SONG_ORDER.push("nabi_sunday"); // 첫 곡 다음에 나오는 새 곡

  // ?song=nabi_sunday 로 들어오면 이 곡 (stage_chart.js 는 이 곡을 모르고 지나가므로 여기서 다시 확인)
  try {
    var q = new URLSearchParams(window.location.search).get("song");
    if (q && S.SONGS[q]) S.SONG = S.SONGS[q];
  } catch (err) {}
})();
