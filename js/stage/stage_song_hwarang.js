/**
 * 곡 3 — 강시가 된 지금의 화랑 「도심의 사이렌」 (빠르고 센 곡 · 그날의 화랑은 stage_song_path.js)
 * - 분석값: 141 BPM, 첫 박 0.125초, 1마디 = 1.70초, 소리는 120초까지
 * - 흐름: 인트로(0~4마디) → 1부(4~24) → 짧은 쉼(24~26) → 2부(26~43) → 브리지(43~52) → 끊어치기(52~56) → 절정(56~68) → 끝(68~)
 * - 배경(stage_scenery.js): 타이틀 → 만화 3컷이 한 장씩 들어와 쌓였다가 컷마다 확대
 *   → 포스터 펼침(하얀 수묵 위로 화랑들이 박자마다 튀어나오고 로고 쾅, stage_poster.js) → 만화 다시 → 포스터 빠르게
 *   → 절정(추격 → 충돌 → 뒤늦은 경찰 → 사라지는 화랑) → 마지막 타이틀
 * - 판정 반응: 먹물 튀김 + 부적 종이 (hit: "ink"), 그림은 번쩍 컷 전환(fade 0)
 * stage_chart.js 다음에 불러온다 (play.html?song=hwarang_siren 로 고름)
 */
(function () {
  var L = window.GangsiLab;
  var S = L.stage;
  var bar = function (n) { return 0.125 + n * 4 * (60 / 141); };
  var P = "./assets/stage/hwarang_";
  // 포스터에서 오려 낸 조각 자리 (stage_poster.js 설명 참고) — 가운데에서 가까운 순서
  var PARTS = [[0,0,95,129,648,936,127,172,1],[97,0,82,73,395,907,109,97,2],[181,0,70,64,751,967,93,85,2],[253,0,140,115,367,524,187,153,1],[395,0,194,202,470,365,258,269,0],[591,0,251,269,427,1004,335,359,0],[844,0,87,136,300,933,116,181,1],[933,0,123,125,719,454,164,167,1],[1058,0,95,136,204,492,127,181,0],[1155,0,137,142,872,511,183,190,0],[1294,0,83,100,450,264,111,133,1],[0,271,214,230,809,1024,286,306,0],[216,271,325,338,38,934,433,451,0],[543,271,164,175,489,134,218,233,0],[709,271,92,80,532,1371,123,106,2],[803,271,192,75,236,1299,256,100,2],[997,271,158,224,188,230,210,299,0],[1157,271,165,172,874,292,220,229,0],[0,611,97,136,1044,856,129,182,1],[99,611,146,154,625,1364,194,205,1],[247,611,90,134,43,583,120,179,1],[339,611,149,100,376,1401,199,133,2],[490,611,84,61,1052,566,112,81,1],[576,611,180,193,728,109,240,257,0],[758,611,80,104,677,60,107,139,1],[840,611,110,119,33,1116,147,159,1],[952,611,109,116,820,1400,145,154,1],[1063,611,129,122,333,54,172,163,1],[1194,611,107,119,1022,1183,143,159,1],[1303,611,76,86,284,1440,102,115,2],[0,806,154,160,60,1290,205,214,0],[156,806,112,106,171,1419,149,141,2],[270,806,174,186,108,44,232,248,0],[446,806,140,200,967,1315,187,267,0],[588,806,146,152,952,58,194,202,0]];
  var poster = function (popFrom, popTo, logoAt, noParts) {
    return { bg: P + "ink.webp?v=1", atlas: P + "poster_atlas.webp?v=2", logo: P + "logo.webp?v=1", parts: noParts ? [] : PARTS, popFrom: popFrom, popTo: popTo, logoAt: logoAt };
  };
  // 만화 다섯 컷 (2026-12-27 새 화랑)
  var ROOF = { src: P + "panel1.webp?v=2", pan: [0.12, 0.8] };   // 옥상 위 뒷모습 → 아래 추격전
  var DASH = { src: P + "panel2.webp?v=2", pan: [0.75, 0.12] };  // 잔상 → 뛰어내리는 화랑
  var CRASH = { src: P + "panel3.webp?v=2", pan: [0.15, 0.85] }; // 박살 난 차 → 돌아서는 화랑
  var LATE = { src: P + "panel4.webp?v=1", pan: [0.1, 0.8] };    // 뒤늦게 온 경찰 → 멀어지는 화랑
  var GONE = { src: P + "panel5.webp?v=1", pan: [0.05, 0.6] };   // 다른 옥상에서 내려다보다 사라짐
  function one(c, from, o) { o.src = c.src; o.pan = c.pan; o.from = from; return o; }

  S.SONGS.hwarang_siren = {
    id: "hwarang_siren",
    title: "도심의 사이렌",
    artist: "이단이 읽은 화랑의 마음 · 이단 강시 사무소 OST",
    owner: "hwarang",
    ownerVer: 2,
    ownerName: "화랑",
    needReward: "pet_hwarang", // 화랑 퀘스트(js/data/quest_hwarang.js)를 끝내야 열림
    cover: "./assets/stage/hwarang_title.webp?v=1",
    preview: 44,
    lpColor: "#e0352b",
    url: "./assets/stage/hwarang_city_siren.mp3?v=2",
    backgrounds: [],
    clips: {},
    scenery: {
      fade: 0,
      hit: "ink",
      dancer: "./assets/chars/hwarang_action.webp?v=2",
      scenes: [
        // 인트로: 하얀 수묵이 번지고 2마디에 로고만 쾅
        { poster: poster(0, 0, bar(2), true), from: 0, fx: "none" },
        { comic: [ROOF, DASH, CRASH], from: bar(4), step: bar(2) - bar(0), panDur: bar(4) - bar(0), fx: "speed", siren: true },
        // 하얀 수묵 위로 화랑들이 하나씩 펼쳐지고(24.5~37마디) → 38마디에 로고 쾅
        { poster: poster(bar(24.5), bar(37), bar(38)), from: bar(24), fx: "none" },
        { comic: [GONE, ROOF, DASH], from: bar(43), step: bar(1) - bar(0), panDur: bar(2) - bar(0), fx: "speed", siren: true },
        // 화랑 출동!: 같은 포스터가 두 마디 만에 와르르 펼쳐지고 54마디에 로고 쾅
        { poster: poster(bar(52.25), bar(53.75), bar(54)), from: bar(52), fx: "none" },
        // 절정: 추격 → 충돌 → 뒤늦은 경찰 → 어둠 속으로
        one(DASH, bar(56), { fx: "speed", siren: true, beat: "pop", face: [0.37, 0.3] }),
        one(CRASH, bar(60), { fx: "spark", siren: true, beat: "pop" }),
        one(LATE, bar(64), { fx: "paper", siren: true, beat: "bounce" }),
        one(GONE, bar(66), { fx: "firefly", beat: "neon" }),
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

  // 잠깐 뺀 곡 (사용자 요청): 곡 목록에 안 넣음 → 곡 고르기 · 앨범 · 저장고에 안 보임. 다시 넣을 땐 아래 줄과 battle_rules.js TRACKS 의 줄을 되살리기
  S.SONG_ORDER.push("hwarang_siren");

  try {
    var q = new URLSearchParams(window.location.search).get("song");
    if (q && S.SONGS[q]) S.SONG = S.SONGS[q];
  } catch (err) {}
})();
