/**
 * 곡 「바닥을 깨워」 — 이단이 팡팡의 마음에서 읽어 낸 가락 (기억을 잃기 전, 연습실 바닥을 돌던 팡팡)
 * (모든 곡은 강시가 부르는 노래가 아니라, 이단이 그들의 마음을 읽고 떠올린 가락)
 * - 분석값: 141 BPM, 첫 마디 0.4465초, 1마디 = 1.702초, 소리는 135.9초까지
 * - 흐름: 빈 바닥(0~4) → 북이 들어옴(4~7) → 1절(8~14) → 숨(14~16) → 1절 뒤(16~22) → 숨(22~26) → 후렴(26~38)
 *         → 2절(40~53) → 멈칫(54) → 후렴(55~62) → 멈칫(62) → 마지막 후렴(63~70) → 멈칫(70) → 끝까지(71~77) → 뚝(77)
 * - 도트 뮤직비디오(지금의 팡팡): 0~12 · 22 · 30 · 48 · 56 · 65 · 72마디. 그 사이는 기억을 잃기 전 그림
 * - 배경: 기억을 잃기 전 컷 다섯 장. 텔레비전(별) → 연습실 문(음표) → 거울 앞 연습(먼지) → 다친 채 웃기(별) → 모두 앞에서(불꽃 + 쾅)
 * - 팡팡 퀘스트(js/data/quest_pangpang.js · 공장지대)의 정화의 부적 곡
 * stage_chart.js 다음에 불러온다 (play.html?song=pangpang_floor)
 */
(function () {
  var L = window.GangsiLab;
  var S = L.stage;
  var BPM = 141, F0 = 0.4465;
  var bar = function (n) { return F0 + n * 4 * (60 / BPM); };
  var P = "./assets/stage/pangpang_", V = ".webp?v=1";
  // 그림마다 얼굴 자리(face)와 카메라가 훑는 폭(pan)
  function cut(n, face, pan) { return function (from, o) { return Object.assign({ src: P + "past" + n + V, face: face, pan: pan, from: from }, o); }; }
  var tv = cut(1, [0.65, 0.38], [0.3, 0.64]), door = cut(2, [0.34, 0.36], [0.32, 0.66]), drill = cut(3, [0.52, 0.45], [0.36, 0.6]);
  var laugh = cut(4, [0.57, 0.37], [0.42, 0.62]), stage = cut(5, [0.34, 0.54], [0.34, 0.58]);

  S.SONGS.pangpang_floor = {
    id: "pangpang_floor",
    title: "바닥을 깨워",
    artist: "이단이 읽은 팡팡의 마음 · 이단 강시 사무소 OST",
    owner: "pangpang",
    ownerVer: 2,
    ownerName: "팡팡",
    needReward: "pet_pangpang", // 팡팡 퀘스트를 끝내야 곡 고르기에 열림
    cover: P + "floor_cover" + V,
    preview: bar(55),
    lpColor: "#f07a2a",
    url: P + "floor.mp3?v=1",
    backgrounds: [],
    clips: {},
    scenery: {
      fade: 0,
      quads: [{ from: bar(15) }, { from: bar(25) }, { from: bar(54) }, { from: bar(62) }, { from: bar(70) }], // 소리가 비었다가 터지기 직전마다 탕탕탕탕 → 쾅
      dancer: "./assets/chars/pangpang_action.webp?v=2",
      scenes: [
        tv(0, { fx: "star" }),
        tv(bar(12), { cut: "slash", fx: "star", beat: "bounce" }),
        door(bar(14), { cut: "slash", fx: "note", beat: "bounce" }),
        drill(bar(16), { fx: "dust", beat: "bounce" }),
        drill(bar(22), { fx: "dust" }),
        stage(bar(26), { fx: "spark", beat: "pop", kick: 0.05 }),
        stage(bar(34), { cut: "slash", fx: "speed", beat: "pop" }),
        laugh(bar(38), { fade: 0.8, fx: "star", beat: "bounce" }),
        drill(bar(44), { cut: "slash", fx: "dust", beat: "bounce" }),
        laugh(bar(52), { cut: "slash", fx: "star" }),
        stage(bar(55), { fx: "spark", beat: "pop", kick: 0.05 }),
        stage(bar(63), { fx: "spark", beat: "pop", kick: 0.05 }),
        stage(bar(71), { fx: "spark", beat: "pop", kick: 0.05 }),
        laugh(bar(77), { fade: 0, fx: "star" })
      ],
      // 도트 뮤직비디오: 암전 속 붐박스 스피커 반쪽씩 → 조명이 모이고 등장 → 8등신 팡팡의 탑락 (stage_mv.js · 동작 이름: js/data/mv_pangpang.js)
      mv: {
        who: "pangpang", sheet: "./assets/pixel/mv_pangpang.webp?v=4", stage: "./assets/pixel/mv_pangpang_stage.webp?v=1",
        windows: [
          { from: 0, to: 12, shots: [["peek", 6, { side: 0 }], ["peek", 6, { side: 1 }], ["lights", 10], ["enter", 4], ["panel", 3], ["name", 3],
            ["dance", 16, { moves: [["a", 4], ["b", 4], ["d", 2], ["hol", 1], ["e", 1], ["a-", 4]] }]] },
          { from: 22, to: 25.5, shots: [["spk", 1, { side: 0 }], ["dance", 13, { moves: [["b-", 4], ["c-", 3], ["a", 4], ["d", 2]] }]] },
          { from: 30, to: 34, shots: [["spk", 1, { side: 1 }], ["dance", 15, { moves: [["a", 4], ["b", 4], ["j", 0.5], ["frz", 1], ["k", 2.5], ["c-", 3]] }]] },
          { from: 48, to: 52, shots: [["spk", 1, { side: 0 }], ["spk", 1, { side: 1 }], ["dance", 14, { moves: [["b", 4], ["d", 2], ["hol", 1], ["e", 1], ["d-", 2], ["hol-", 3], ["e-", 1]] }]] },
          { from: 56.5, to: 62.5, shots: [["wide", 2], ["dance", 22, { moves: [["a", 4], ["b", 4], ["c", 3], ["a-", 4], ["b-", 4], ["c-", 3]] }]] },
          { from: 65, to: 70.5, shots: [["spk", 1, { side: 1 }], ["dance", 21, { moves: [["b", 4], ["d", 2], ["hol", 1], ["e", 1], ["a-", 4], ["b-", 4], ["j-", 0.5], ["frz-", 2], ["k-", 2.5]] }]] },
          // 마지막: 소리가 뚝 멎는 77마디(20박 뒤)에 하이킥으로 딱 멈춤
          { from: 72, to: 78.6, shots: [["dance", 26.4, { stop: 1, moves: [["a", 4], ["b", 4], ["c", 3], ["b-", 4], ["c-", 3], ["d", 2], ["hol", 6.4]] }]] }
        ]
      }
    },
    bpm: BPM,
    firstBeatSec: F0,
    beatsPerBar: 4,
    endSec: 135.9,
    sections: [
      { type: "dance", name: "한 발, 두 발", fromBar: 0, toBar: 4 },
      { type: "play", phase: 1, name: "바닥을 두드리다", fromBar: 4, toBar: 14, pattern: "pp1", leadBeats: 4 },
      { type: "dance", name: "숨 한 번", fromBar: 14, toBar: 16 },
      { type: "play", phase: 2, name: "거울 앞에서", fromBar: 16, toBar: 22, pattern: "pp2", leadBeats: 2 },
      { type: "dance", name: "멈추지 마", fromBar: 22, toBar: 26 },
      { type: "play", phase: 3, name: "바닥을 깨워", fromBar: 26, toBar: 38, pattern: "pp3", leadBeats: 2 },
      { type: "dance", name: "넘어져도 웃는다", fromBar: 38, toBar: 40 },
      { type: "play", phase: 2, name: "손바닥 하나로", fromBar: 40, toBar: 53, pattern: "pp2", leadBeats: 2 },
      { type: "dance", name: "셋, 둘, 하나", fromBar: 53, toBar: 55 },
      { type: "play", phase: 3, name: "전부 뒤집어", fromBar: 55, toBar: 61, pattern: "pp3", leadBeats: 2 },
      { type: "dance", name: "모두가 지켜본다", fromBar: 61, toBar: 63 },
      { type: "play", phase: 3, name: "더 세게", fromBar: 63, toBar: 69, pattern: "pp3", leadBeats: 2 },
      { type: "dance", name: "마지막 한 바퀴", fromBar: 69, toBar: 71 },
      { type: "play", phase: 3, name: "이름을 새겨", fromBar: 71, toBar: 77, pattern: "pp3", leadBeats: 2 },
      { type: "dance", name: "프리즈", fromBar: 77, toBar: 79 }
    ]
  };

  // [획 id, 획 박자 수, 쉬는 박] — stage_beats.js 의 소리 세기 지도가 없을 때 쓰는 기본 무늬
  S.PATTERNS.pp1 = [["hline", 2, 2], ["circle", 3, 1], ["vline", 2, 2], ["curve", 2, 2], ["vshape", 2, 2]];
  S.PATTERNS.pp2 = S.RUSH(4, 0, "cross").concat([["circle", 3, 1], ["hline", 1, 1], ["vshape", 1, 1]], S.RUSH(4, 0, "plus"), [["giyeok", 2, 2]]);
  S.PATTERNS.pp3 = S.RUSH(8, 2).concat([["circle", 3, 1]], S.RUSH(6, 0, "ring"), [["vshape", 1, 1], ["hline", 1, 1], ["circle", 3, 1]]);

  // 노래 선율: 음마다 "앞 음에서 몇 칸(16진수, 1칸 = 0.02초) + 음높이(0 낮음~9 높음)"
  S.MELODY = S.MELODY || {};
  S.MELODY.pangpang_floor = "2692 152 b2 d2 d2 2de4 554 260 c0 345 454 250 5a5 1139 284 380 c0 2084 8e6 325 104 bf9 a99 119 189 b4 179 139 159 b9 2a9 119 109 119 f9 109 8d4 b4 d5 134 124 145 e4 164 2b4 215 f4 114 134 e04 414 124 2c4 104 3c4 b5 465 104 445 2a24 8d6 326 249 4f9 d9 4f9 a99 139 c9 159 4b9 7e6 345 249 159 f09 f4 154 542 152 2a2 102 341 151 b2 172 9c0";

  S.SONG_ORDER.push("pangpang_floor");

  try {
    var q = new URLSearchParams(window.location.search).get("song");
    if (q && S.SONGS[q]) S.SONG = S.SONGS[q];
  } catch (err) {}
})();
