/**
 * 곡 6 — 이단이 스케이터 강시 소라의 마음을 읽어 낸 곡 「레일 위 올라타」
 * (모든 곡은 강시가 부르는 노래가 아니라, 이단이 그들의 마음을 읽고 떠올린 가락)
 * - 분석값: 112.05 BPM, 첫 마디 1.096초, 1마디 = 2.14초, 소리는 134.5초까지
 * - 흐름: 인트로(0~8) → 1절(8~17) → 후렴(17~24) → 꽈당(24~25) → 2절+후렴(25~37) → 브레이크(37~41)
 *         → 3절(41~46) → 후렴(46~53) → 숨 한 번(53~54) → 절정(54~62) → 끝(62~)
 * - 배경(stage_scenery.js): 일러스트 5장을 곡 흐름대로 컷 전환. 장면마다 효과가 다름
 *     공원 벤치(음표가 박자마다 통통) → 골목 스케이트 숍(스프레이 물감 안개 + 네온 깜빡) → 보드 타기(속도선 + 박자 줌)
 *     → 킥플립(바퀴 불꽃 + 마디마다 만화 '쾅' 집중선) → 꽈당 웃음(빙글빙글 별)
 * - 소라 퀘스트(pet_quest.js)의 정화의 부적 곡. 끝까지 그리면 소라가 동료(배틀) + 펫(마을)이 되고 곡이 앨범에 열림
 * stage_chart.js 다음에 불러온다 (play.html?song=sora_rail 로 고름)
 */
(function () {
  var L = window.GangsiLab;
  var S = L.stage;
  var BPM = 112.05, F0 = 1.096;
  var bar = function (n) { return F0 + n * 4 * (60 / BPM); };
  var P = "./assets/stage/sora_";
  var park = P + "park.webp?v=1", alley = P + "alley.webp?v=2", ride = P + "ride.webp?v=1", flip = P + "kickflip.webp?v=1", laugh = P + "laugh.webp?v=1";

  S.SONGS.sora_rail = {
    id: "sora_rail",
    title: "레일 위 올라타",
    artist: "이단이 읽은 소라의 마음 · 이단 강시 사무소 OST",
    owner: "sora",
    ownerName: "소라",
    needReward: "pet_sora", // 소라 퀘스트(pet_quest.js · 중앙역 도심 팔각정 놀이터)를 끝내야 곡 고르기에 열림
    cover: P + "cover.webp?v=1",
    preview: 63,
    lpColor: "#3fbf6a",
    url: P + "rail.mp3?v=1",
    backgrounds: [],
    clips: {}, // 영상 없음 — 일러스트 + 효과만
    scenery: {
      fade: 0, // 신나는 곡: 컷 전환(하얗게 번쩍)
      // 네 칸 탕탕탕탕 → 가운데 한 장 → 커짐 (step 1 = 두 마디 동안, 0.5 = 한 마디 동안 빠르게). 1절 · 후렴 · 절정으로 넘어갈 때와 그 한가운데
      quads: [{ from: bar(6), step: 1 }, { from: bar(16) }, { from: bar(20) }, { from: bar(28) }, { from: bar(33) }, { from: bar(45) }, { from: bar(49) }, { from: bar(58) }],
      dancer: "./assets/chars/sora_action.webp?v=2",
      scenes: [
        { src: park, face: [0.51, 0.33], from: 0, fx: "note", beat: "bounce", focus: 0.45, panY: [0.28, 0.42] },
        { src: alley, face: [0.53, 0.34], from: bar(4), cut: "slash", fx: "spray", beat: "neon", focus: 0.5, panY: [0.2, 0.55] },
        { src: ride, face: [0.54, 0.3], from: bar(8), fx: "speed", beat: "bounce", focus: 0.5, panY: [0.3, 0.75] },
        { src: flip, face: [0.58, 0.31], from: bar(17), fx: "spark", beat: "pop", kick: 0.05, focus: 0.5, panY: [0.35, 0.65] },
        { src: laugh, face: [0.54, 0.31], from: bar(24), fx: "star", beat: "bounce", focus: 0.45, panY: [0.3, 0.35] },
        { src: ride, face: [0.54, 0.3], from: bar(25), cut: "slash", fx: "speed", beat: "bounce", focus: 0.5, panY: [0.75, 0.3] },
        { src: flip, face: [0.58, 0.31], from: bar(29), fx: "spark", beat: "pop", kick: 0.05, focus: 0.5, panY: [0.3, 0.7] },
        { src: laugh, face: [0.54, 0.31], from: bar(37), fx: "star", beat: "bounce", focus: 0.5, panY: [0.25, 0.6] },
        { src: alley, face: [0.53, 0.34], from: bar(41), cut: "slash", fx: "spray", beat: "neon", focus: 0.55, panY: [0.6, 0.25] },
        { src: ride, face: [0.54, 0.3], from: bar(46), fx: "speed", beat: "pop", kick: 0.05, focus: 0.5, panY: [0.3, 0.7] },
        { src: park, face: [0.51, 0.33], from: bar(53), fade: 0.6, fx: "note", beat: "bounce", focus: 0.5, panY: [0.4, 0.3] },
        { src: flip, face: [0.58, 0.31], from: bar(54), cut: "slash", fx: "spark", beat: "pop", kick: 0.05, focus: 0.5, panY: [0.65, 0.3] },
        { src: park, face: [0.51, 0.33], from: bar(62), cut: "slash", fx: "note", beat: "bounce", focus: 0.45, panY: [0.3, 0.25] }
      ]
    },
    bpm: BPM,
    firstBeatSec: F0,
    beatsPerBar: 4,
    endSec: 134.6,
    sections: [
      { type: "dance", name: "스케이트 파크의 오후", fromBar: 0, toBar: 8 },
      { type: "play", phase: 1, name: "보드 위에 발을 얹고", fromBar: 8, toBar: 17, pattern: "s1", leadBeats: 4 },
      { type: "play", phase: 2, name: "킥플립!", fromBar: 17, toBar: 24, pattern: "s2", leadBeats: 2 },
      { type: "dance", name: "꽈당!", fromBar: 24, toBar: 25 },
      { type: "play", phase: 2, name: "다시 올라타", fromBar: 25, toBar: 37, pattern: "s2b", leadBeats: 2 },
      { type: "dance", name: "넘어져도 웃어", fromBar: 37, toBar: 41 },
      { type: "play", phase: 2, name: "골목 끝 스케이트 숍", fromBar: 41, toBar: 46, pattern: "s2", leadBeats: 2 },
      { type: "play", phase: 3, name: "레일 위 올라타", fromBar: 46, toBar: 53, pattern: "s3", leadBeats: 2 },
      { type: "dance", name: "숨 한 번", fromBar: 53, toBar: 54 },
      { type: "play", phase: 3, name: "하늘까지 킥플립", fromBar: 54, toBar: 62, pattern: "s3", leadBeats: 2 },
      { type: "dance", name: "피스!", fromBar: 62, toBar: 63 }
    ]
  };

  // 112 BPM(1박 0.54초): 2박 획 위주, 후렴부터 단획 러시, 절정은 1박 획 + 긴 러시. [획 id, 획 박자 수, 쉬는 박]
  S.PATTERNS.s1 = [["hline", 2, 2], ["curve", 2, 2], ["vline", 2, 2], ["circle", 3, 1], ["vshape", 2, 2], ["giyeok", 2, 2]];
  S.PATTERNS.s2 = S.RUSH(4, 0, "plus", "pair").concat([["curve", 2, 2], ["vshape", 1, 1], ["hline", 1, 1]], S.RUSH(4, 0, "cross"), [["circle", 3, 1]]);
  S.PATTERNS.s2b = [["digeut", 2, 2]].concat(S.RUSH(6, 0, "ring"), [["vshape", 1, 1], ["vline", 1, 1], ["curve", 2, 2]]);
  S.PATTERNS.s3 = S.RUSH(8, 2).concat([["circle", 3, 1]], S.RUSH(8, 0, "ring", "pair"), [["vshape", 1, 1], ["hline", 1, 1], ["giyeok", 2, 2]], S.RUSH(6, 0, "cross", "triple"), [["stairs", 2, 2]]);

  S.SONG_ORDER.push("sora_rail");

  try {
    var q = new URLSearchParams(window.location.search).get("song");
    if (q && S.SONGS[q]) S.SONG = S.SONGS[q];
  } catch (err) {}
})();
