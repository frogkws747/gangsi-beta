/**
 * 곡 「좁은 길 끝에」 — 이단이 화랑의 마음에서 읽어 낸 가락 (기억을 잃기 전, 그날의 화랑)
 * (모든 곡은 강시가 부르는 노래가 아니라, 이단이 그들의 마음을 읽고 떠올린 가락)
 * - 분석값: 112 BPM, 첫 마디 1.083초, 1마디 = 2.143초, 소리는 148.9초까지
 * - 흐름: 잔잔(0~4) → 1절(4~16) → 고조(16~23) → 숨(23~24) → 후렴(24~36) → 숨(36~40) → 2절(40~44) → 숨(44~45)
 *         → 후렴(45~53) → 고요(53~57) → 후렴(57~61) → 고요(61~65) → 마지막 후렴(65~69)
 * - 배경: 기억을 잃기 전 컷 다섯 장. 도장(먼지) → 벚꽃길(꽃잎) → 막아선 골목(불꽃 + 쾅) → 비 오는 골목(비) → 창고(부적 종이)
 * - 화랑 퀘스트(js/data/quest_hwarang.js · 상업지구 분수 광장)의 정화의 부적 곡
 * - 「도심의 사이렌」(stage_song_hwarang.js)은 그다음, 강시가 된 지금의 화랑
 * stage_chart.js 다음에 불러온다 (play.html?song=hwarang_path)
 */
(function () {
  var L = window.GangsiLab;
  var S = L.stage;
  var BPM = 112, F0 = 1.083;
  var bar = function (n) { return F0 + n * 4 * (60 / BPM); };
  var P = "./assets/stage/hwarang_", V = ".webp?v=1";
  // 그림마다 얼굴 자리(face)와 카메라가 훑는 폭(pan)
  function cut(n, face, pan) { return function (from, o) { return Object.assign({ src: P + "past" + n + V, face: face, pan: pan, from: from }, o); }; }
  var dojo = cut(1, [0.5, 0.28], [0.36, 0.56]), date = cut(2, [0.5, 0.27], [0.42, 0.58]), guard = cut(3, [0.52, 0.29], [0.38, 0.66]);
  var rain = cut(4, [0.3, 0.34], [0.28, 0.62]), den = cut(5, [0.5, 0.24], [0.4, 0.58]);

  S.SONGS.hwarang_path = {
    id: "hwarang_path",
    title: "좁은 길 끝에",
    artist: "이단이 읽은 화랑의 마음 · 이단 강시 사무소 OST",
    owner: "hwarang",
    ownerVer: 2,
    ownerName: "화랑",
    needReward: "pet_hwarang", // 화랑 퀘스트를 끝내야 곡 고르기에 열림
    cover: P + "path_cover" + V,
    preview: 52.5,
    lpColor: "#e0708a",
    url: P + "path.mp3?v=1",
    backgrounds: [],
    clips: {},
    scenery: {
      fade: 0,
      quads: [{ from: bar(22), step: 1 }, { from: bar(43), step: 1 }, { from: bar(56) }, { from: bar(64) }], // 후렴으로 넘어가기 직전마다 탕탕탕탕 → 쾅
      dancer: "./assets/chars/hwarang_action.webp?v=2",
      scenes: [
        rain(0, { fx: "rain" }),
        dojo(bar(4), { fade: 1, fx: "dust", beat: "bounce" }),
        date(bar(10), { fade: 1, fx: "petal", beat: "bounce" }),
        guard(bar(16), { cut: "slash", fx: "speed", beat: "bounce" }),
        guard(bar(24), { fx: "spark", beat: "pop", kick: 0.05 }),
        dojo(bar(28), { cut: "slash", fx: "spark", beat: "pop" }),
        den(bar(32), { cut: "slash", fx: "paper", beat: "pop" }),
        date(bar(36), { fade: 1.2, fx: "petal" }),
        rain(bar(40), { fade: 0.8, fx: "rain", beat: "bounce" }),
        den(bar(45), { fx: "spark", beat: "pop", kick: 0.05 }),
        guard(bar(49), { cut: "slash", fx: "speed", beat: "pop" }),
        rain(bar(53), { fade: 1, fx: "rain" }),
        guard(bar(57), { fx: "spark", beat: "pop", kick: 0.05 }),
        date(bar(61), { fade: 1.2, fx: "petal" }),
        dojo(bar(65), { fx: "spark", beat: "pop", kick: 0.05 }),
        date(bar(67), { cut: "slash", fx: "petal", beat: "bounce" })
      ]
    },
    bpm: BPM,
    firstBeatSec: F0,
    beatsPerBar: 4,
    endSec: 148.9,
    sections: [
      { type: "dance", name: "차가운 새벽", fromBar: 0, toBar: 4 },
      { type: "play", phase: 1, name: "화랑 무술 체육관", fromBar: 4, toBar: 16, pattern: "hp1", leadBeats: 4 },
      { type: "play", phase: 2, name: "골목을 막아서다", fromBar: 16, toBar: 22, pattern: "hp2", leadBeats: 2 },
      { type: "dance", name: "사이렌", fromBar: 22, toBar: 24 },
      { type: "play", phase: 3, name: "좁은 길 끝에", fromBar: 24, toBar: 36, pattern: "hp3", leadBeats: 2 },
      { type: "dance", name: "벚꽃길", fromBar: 36, toBar: 38 },
      { type: "play", phase: 1, name: "나란히 걷던 길", fromBar: 38, toBar: 43, pattern: "hp1", leadBeats: 2 },
      { type: "dance", name: "숨 한 번", fromBar: 43, toBar: 45 },
      { type: "play", phase: 3, name: "놓지 않을게", fromBar: 45, toBar: 53, pattern: "hp3", leadBeats: 2 },
      { type: "dance", name: "비 오는 골목", fromBar: 53, toBar: 57 },
      { type: "play", phase: 3, name: "더 크게", fromBar: 57, toBar: 61, pattern: "hp3", leadBeats: 2 },
      { type: "dance", name: "또렷해지는 얼굴", fromBar: 61, toBar: 65 },
      { type: "play", phase: 3, name: "달려가", fromBar: 65, toBar: 68, pattern: "hp3", leadBeats: 0 },
      { type: "dance", name: "그날의 우리", fromBar: 68, toBar: 69 }
    ]
  };

  // [획 id, 획 박자 수, 쉬는 박] — stage_beats.js 의 소리 세기 지도가 없을 때 쓰는 기본 무늬
  S.PATTERNS.hp1 = [["hline", 2, 2], ["curve", 2, 2], ["vline", 2, 2], ["circle", 3, 1], ["vshape", 2, 2]];
  S.PATTERNS.hp2 = S.RUSH(4, 0, "cross").concat([["curve", 2, 2], ["hline", 1, 1], ["vshape", 1, 1]], S.RUSH(4, 0, "plus"), [["giyeok", 2, 2]]);
  S.PATTERNS.hp3 = S.RUSH(8, 2).concat([["circle", 3, 1]], S.RUSH(6, 0, "ring"), [["vshape", 1, 1], ["hline", 1, 1], ["curve", 2, 2]]);

  // 노래 선율: 음마다 "앞 음에서 몇 칸(16진수, 1칸 = 0.02초) + 음높이(0 낮음~9 높음)"
  S.MELODY = S.MELODY || {};
  S.MELODY.hwarang_path = "09 529 6a4 2753 1b3 143 133 393 2d4 e4 643 373 2f5 703 365 2f5 124 2f4 323 3a5 353 363 607 956 8e3 313 c3 1c93 1ad3 1169 339 139 433 1f3 1d14 2e4 394 f4 163 163 354 244 1b4 e6 1c3 1d2 523 362 2a0 773 333 370 1f0 194 b3 402 1a3 3813 152 141 141 130 1b3 152 141 141 2e3 152 141 151 120 1c3 152 131 151 c3 1724 363 e4 203 542 164 3a4 120 243 3d3 144 b3 104 b3 104 193 1cc9";

  S.SONG_ORDER.push("hwarang_path");

  try {
    var q = new URLSearchParams(window.location.search).get("song");
    if (q && S.SONGS[q]) S.SONG = S.SONGS[q];
  } catch (err) {}
})();
