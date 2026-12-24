/**
 * 곡 3 — 강시 화랑의 곡 「도심의 사이렌」 (빠르고 센 곡)
 * - 분석값: 141 BPM, 첫 박 0.125초, 1마디 = 1.70초, 소리는 120초까지
 * - 흐름: 인트로(0~4마디) → 1부(4~24) → 짧은 쉼(24~26) → 2부(26~43) → 브리지(43~52) → 끊어치기(52~56) → 절정(56~68) → 끝(68~)
 * - 배경(stage_scenery.js): 타이틀 → 만화 3컷이 한 장씩 들어와 쌓였다가 컷마다 확대
 *   → 포스터 펼침(하얀 수묵 위로 화랑들이 박자마다 튀어나오고 로고 쾅, stage_poster.js) → 만화 다시 → 포스터 빠르게 → 절정 컷 → 마지막 타이틀
 * - 판정 반응: 먹물 튀김 + 부적 종이 (hit: "ink"), 그림은 번쩍 컷 전환(fade 0)
 * stage_chart.js 다음에 불러온다 (play.html?song=hwarang_siren 로 고름)
 */
(function () {
  var L = window.GangsiLab;
  var S = L.stage;
  var bar = function (n) { return 0.125 + n * 4 * (60 / 141); };
  var P = "./assets/stage/hwarang_";
  // 포스터에서 오려 낸 조각 자리 (stage_poster.js 설명 참고) — 가운데에서 가까운 순서
  var PARTS = [[0,0,95,129,648,936,127,172,1],[97,0,82,73,395,907,109,97,2],[181,0,70,64,751,967,93,85,2],[253,0,140,115,367,524,187,153,1],[395,0,226,187,449,375,301,249,0],[623,0,215,249,451,1017,287,332,0],[840,0,87,136,300,933,116,181,1],[929,0,123,125,719,454,164,167,1],[1054,0,92,126,207,499,122,168,0],[1148,0,114,132,888,518,152,176,0],[1264,0,83,100,450,264,111,133,1],[0,251,336,212,728,1035,448,283,0],[338,251,339,314,28,951,452,418,0],[679,251,194,162,469,143,258,216,0],[875,251,92,80,532,1371,123,106,2],[969,251,192,75,236,1299,256,100,0],[1163,251,236,208,136,241,314,277,0],[0,567,133,159,895,301,177,212,0],[135,567,97,136,1044,856,129,182,1],[234,567,146,154,625,1364,194,205,1],[382,567,90,134,43,583,120,179,1],[474,567,149,100,376,1401,199,133,0],[625,567,84,61,1052,566,112,81,1],[711,567,144,247,752,73,192,329,0],[857,567,80,104,677,60,107,139,1],[939,567,110,119,33,1116,147,159,1],[1051,567,109,116,820,1400,145,154,1],[1162,567,129,122,333,54,172,163,1],[1293,567,107,119,1022,1183,143,159,1],[0,816,76,86,284,1440,102,115,2],[78,816,123,184,80,1274,164,246,0],[203,816,112,106,171,1419,149,141,0],[317,816,218,172,79,53,290,230,0],[537,816,130,185,974,1325,173,247,0],[669,816,148,140,950,66,198,187,0]];
  var poster = function (popFrom, popTo, logoAt, noParts) {
    return { bg: P + "ink.webp?v=1", atlas: P + "poster_atlas.webp?v=1", logo: P + "logo.webp?v=1", parts: noParts ? [] : PARTS, popFrom: popFrom, popTo: popTo, logoAt: logoAt };
  };
  var COMIC = [
    { src: P + "panel1.webp?v=1", pan: [0.08, 0.6] },  // 옥상 위 그림자 → 아래 추격전
    { src: P + "panel2.webp?v=1", pan: [0.2, 0.86] },  // 잔상을 남기며 뛰어내림
    { src: P + "panel3.webp?v=1", pan: [0.3, 0.86] }   // 사건 해결, 돌아서는 화랑
  ];

  S.SONGS.hwarang_siren = {
    id: "hwarang_siren",
    title: "도심의 사이렌",
    artist: "이단이 읽은 화랑의 마음 · 이단 강시 사무소 OST",
    owner: "hwarang",
    ownerName: "화랑",
    bonus: { red: "bolt", gold: "star" }, // 보너스 원반 그림: 빨강 · 금색 (disc_bonus.js — star moon circle inf heart sun bolt)
    cover: "./assets/stage/hwarang_title.webp?v=1",
    preview: 44,
    lpColor: "#e0352b",
    url: "./assets/stage/hwarang_city_siren.mp3?v=2",
    backgrounds: [],
    clips: {},
    scenery: {
      fade: 0,
      hit: "ink",
      dancer: "./assets/chars/hwarang_action.webp?v=1",
      scenes: [
        // 인트로: 하얀 수묵이 번지고 2마디에 로고만 쾅
        { poster: poster(0, 0, bar(2), true), from: 0, fx: "none" },
        { comic: COMIC, from: bar(4), step: bar(2) - bar(0), panDur: bar(4) - bar(0), fx: "speed", siren: true },
        // 하얀 수묵 위로 화랑들이 하나씩 펼쳐지고(24.5~37마디) → 38마디에 로고 쾅
        { poster: poster(bar(24.5), bar(37), bar(38)), from: bar(24), fx: "none" },
        { comic: COMIC, from: bar(43), step: bar(1) - bar(0), panDur: bar(2) - bar(0), fx: "speed", siren: true },
        // 화랑 출동!: 같은 포스터가 두 마디 만에 와르르 펼쳐지고 54마디에 로고 쾅
        { poster: poster(bar(52.25), bar(53.75), bar(54)), from: bar(52), fx: "none" },
        { src: P + "panel2.webp?v=1", from: bar(56), fx: "speed", pan: [0.15, 0.9], siren: true },
        { src: P + "panel3.webp?v=1", from: bar(62), fx: "paper", pan: [0.3, 0.86], siren: true },
        // 엔딩: 화랑들이 와르르 다 나오고 69.5마디에 로고 쾅
        { poster: poster(bar(68.1), bar(69.2), bar(69.5)), from: bar(68), fx: "none" }
      ]
    },
    bpm: 141,
    firstBeatSec: 0.125,
    beatsPerBar: 4,
    endSec: 120.5,
    sections: [
      { type: "dance", name: "도심의 사이렌", fromBar: 0, toBar: 4 },
      { type: "play", phase: 1, name: "옥상 위의 그림자", fromBar: 4, toBar: 24, pattern: "h1", leadBeats: 4 },
      { type: "dance", name: "경광등이 번쩍!", fromBar: 24, toBar: 26 },
      { type: "play", phase: 2, name: "잔상 질주", fromBar: 26, toBar: 43, pattern: "h2", leadBeats: 2 },
      { type: "play", phase: 2, name: "먹물 폭풍", fromBar: 43, toBar: 52, pattern: "h2b", leadBeats: 2 },
      { type: "dance", name: "화랑 출동!", fromBar: 52, toBar: 56 },
      { type: "play", phase: 3, name: "일도양단 추격", fromBar: 56, toBar: 68, pattern: "h3", leadBeats: 2 },
      { type: "dance", name: "사건 해결", fromBar: 68, toBar: 71 }
    ]
  };

  // 빠른 곡(1박 0.43초): 2박 획 위주, 절정에서만 1박 획. [획 id, 획 박자 수, 쉬는 박]
  S.PATTERNS.h1 = [["hline", 2, 2], ["vline", 2, 2], ["giyeok", 2, 2], ["vshape", 2, 2]];
  S.PATTERNS.h2 = S.RUSH(4, 0, "ring").concat([["digeut", 2, 2], ["vshape", 1, 1], ["hline", 1, 1]], S.RUSH(6, 0, "cross", "pair"), [["curve", 2, 2]]);
  S.PATTERNS.h2b = [["curve", 2, 2]].concat(S.RUSH(8), [["vshape", 1, 1], ["vline", 1, 1], ["circle", 3, 1]]);
  S.PATTERNS.h3 = S.RUSH(8, 2).concat(S.RUSH(8, 0, "ring"), [["vshape", 1, 1], ["hline", 1, 1], ["digeut", 2, 2]], S.RUSH(6, 2, "plus", "triple"), [["giyeok", 1, 1], ["vline", 1, 1]]);

  S.SONG_ORDER.push("hwarang_siren");

  try {
    var q = new URLSearchParams(window.location.search).get("song");
    if (q && S.SONGS[q]) S.SONG = S.SONGS[q];
  } catch (err) {}
})();
