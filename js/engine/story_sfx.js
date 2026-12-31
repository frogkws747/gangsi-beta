/**
 * 시작 이야기 소리 (story_sfx) — 파일 없이 합성. 소리 도구는 js/stage/ending_sfx.js 의 E.kit
 * 굿판 장단 → 산바람과 발소리 → 목탁과 풀벌레 → 딸깍, 노래가 퍼짐 → 힙합 → 끼익(비트가 끊김) → 호통 → 뻥 → 모산리
 */
(function () {
  var E = window.GangsiEnding, T = E.T, K = E.kit;
  var P = { D: 293.7, F: 349.2, G: 392, A: 440, C: 523.3, d: 587.3, f: 698.5, g: 784, a: 880 }; // 단조 다섯 음
  function talk(t, n, f, v) { for (var i = 0; i < n; i++) K.tone(t + i * 0.085, f * (0.9 + Math.random() * 0.25), f * 0.92, 0.05, v || 0.08, "square"); } // 도트 게임식 말소리
  function squeak(t, f, v) { K.tone(t, f, f * 1.7, 0.07, v || 0.05, "sine"); } // 강시 통통
  // 힙합: 한 박 0.5초. 쿵 - 탁 - 쿵쿵 - 탁, 가야금 가락과 낮은 줄. soft = 멀리서 들리는 듯
  var LINE = [["D", 0], ["A", 1.5], ["G", 2], ["F", 2.5], ["D", 3.5], ["F", 4], ["G", 5.5], ["A", 6], ["C", 6.5], ["d", 7]], LOW = [73.4, 73.4, 87.3, 98];
  function hiphop(t, beats, v, soft) {
    for (var b = 0; b < beats; b++) {
      var z = t + b * 0.5, f = LOW[Math.floor(b / 2) % 4]; if (b % 2) { K.hiss(z, 1900, 900, 0.13, (soft ? 0.3 : 0.62) * v, 0.8); K.wood(z, 0.5 * v); } else { K.drum(z, v); K.tone(z, 58, 44, 0.32, 0.4 * v); } if (b % 4 === 2) K.drum(z + 0.25, 0.7 * v);
      if (!soft) { K.hiss(z, 8200, 7800, 0.03, 0.2 * v, 1, "highpass"); K.hiss(z + 0.25, 8200, 7800, 0.05, 0.26 * v, 1, "highpass"); } K.tone(z, f, f, 0.3, 0.3 * v, "triangle");
    }
    for (var r = 0; r < beats; r += 8) LINE.forEach(function (n) { if (r + n[1] < beats) K.pluck(t + (r + n[1]) * 0.5, P[n[0]], 0.46 * v); });
  }
  E.score = function (z) {
    var i, t;
    // 굿판: 덩 덕 쿵덕
    K.gong(z + 0.15, 0.5); for (i = 0; i < 10; i++) { t = z + 0.3 + i * 0.5; K.drum(t, i % 2 ? 0.5 : 0.85); K.wood(t + 0.25, 0.6); if (i % 2) K.wood(t + 0.375, 0.45); if (i % 4 === 0) K.gong(t, 0.18); } talk(z + T.neck + 0.05, 7, 520); K.tone(z + T.neck + 0.7, 700, 240, 0.6, 0.08, "triangle", 0.03);
    // 산길: 바람 · 힘없는 발소리 · 외로운 가락
    for (i = 0; i < 4; i++) K.hiss(z + T.road + i * 1.8, 260, 620, 2.2, 0.16, 0.9, "bandpass", 0.9); for (i = 0; i < 9; i++) K.hiss(z + T.road + 0.3 + i * 0.6, 900, 300, 0.07, 0.22, 0.8); [["d", 0.5], ["C", 1.4], ["A", 2.0], ["G", 3.2], ["A", 3.8], ["F", 4.4]].forEach(function (n) { K.pluck(z + T.road + n[1], P[n[0]] / 2, 0.4); }); K.gong(z + T.gate + 0.1, 0.42); talk(z + T.gate + 1.35, 6, 210, 0.07);
    // 마음 닦던 밤: 목탁 · 풀벌레 · 두근
    K.gong(z + T.room + 0.2, 0.3); for (i = 0; i < 4; i++) K.wood(z + T.room + 0.6 + i * 0.6, 0.55 - i * 0.08); for (i = 0; i < 12; i++) if (i % 4 !== 3) { t = z + T.room + 0.4 + i * 0.55; K.tone(t, 4200, 4260, 0.05, 0.018); K.tone(t + 0.08, 4200, 4260, 0.05, 0.018); } K.heart(z + T.who - 0.6, 0.5); K.heart(z + T.who + 0.4, 0.5); for (i = 0; i < 3; i++) K.hiss(z + T.who - 0.9 + i * 0.5, 500, 260, 0.1, 0.16, 1); talk(z + T.who + 0.35, 3, 210, 0.07); talk(z + T.you + 0.05, 7, 200, 0.07); ["D", "F", "A"].forEach(function (n, k) { K.pluck(z + T.you + 0.7 + k * 0.4, P[n] / 2, 0.34); });
    // 달밤 → 딸깍 → 노래가 퍼짐
    for (i = 0; i < 10; i++) { K.tone(z + T.yard + 0.3 + i * 0.32, 4200, 4260, 0.05, 0.035); } K.tone(z + T.yard + 0.1, 146.8, 146.8, 3, 0.07, "triangle", 0.8); K.tone(z + T.yard + 0.1, 220, 220, 3, 0.05, "triangle", 1); [["D", 0.6], ["F", 1.5], ["A", 2.4]].forEach(function (n) { K.pluck(z + T.yard + n[1], P[n[0]] / 2, 0.36); }); talk(z + T.yard + 0.75, 9, 205, 0.1); K.wood(z + T.click, 1.2); K.hiss(z + T.click + 0.02, 4000, 2500, 0.03, 0.4, 2); K.boom(z + T.wave, 0.7); K.hiss(z + T.wave, 400, 5200, 1.7, 0.3, 0.8, "bandpass", 0.5); ["D", "F", "A", "C", "d", "f", "a"].forEach(function (n, k) { K.pluck(z + T.wave + 0.1 + k * 0.13, P[n], 0.42); });
    hiphop(z + T.wave + 0.5, 13, 0.62, true); K.tone(z + T.face + 1, 1560, 2340, 0.12, 0.09); K.tone(z + T.face + 1.12, 2340, 2340, 0.4, 0.07); for (i = 0; i < 4; i++) squeak(z + T.face + 2.02 + i * 0.5, 700 + i * 60); for (i = 0; i < 4; i++) squeak(z + T.face + 3.42 + i * 0.12, 900 + i * 130, 0.06);
    K.hiss(z + T.dance - 0.5, 600, 7200, 0.48, 0.3, 1, "bandpass", 0.4); for (i = 0; i < 4; i++) K.drum(z + T.dance - 0.5 + i * 0.125, 0.4 + i * 0.12); K.boom(z + T.dance, 0.45); hiphop(z + T.dance, 14, 0.74); for (i = 0; i < 13; i++) squeak(z + T.dance + 0.25 + i * 0.5, 760 + (i % 3) * 120);
    // 끼익 — 비트가 끊기고, 사부 눈에 비친 귀신 춤판
    t = z + T.spy; K.hiss(t - 0.06, 900, 5200, 0.13, 0.9, 3); K.hiss(t + 0.08, 5200, 700, 0.18, 0.8, 3); K.tone(t, 900, 160, 0.3, 0.14, "sawtooth"); K.gong(t + 0.25, 0.8); [110, 116.5, 233].forEach(function (f) { K.tone(t + 0.3, f, f * 0.97, 2.6, 0.13, "sine", 0.5); }); for (i = 0; i < 5; i++) K.tone(t + 0.5 + i * 0.6, 880 + Math.random() * 300, 620, 0.5, 0.03, "sine", 0.15); K.boom(t + 1.05, 0.6); K.drum(t + 1.05, 0.6); talk(t + 1.35, 4, 150, 0.11); talk(t + 2.1, 7, 165, 0.12);
    // 네 이놈!! / 이런 이단을 봤나! / (숨 멎음) / 당장 나가!!
    K.drum(z + T.w1, 0.8); K.wood(z + T.w1, 0.7); K.boom(z + T.w1, 0.35); K.drum(z + T.w2, 0.85); K.wood(z + T.w2, 0.8); K.boom(z + T.w2, 0.4); K.hiss(z + T.name, 7000, 9000, 0.12, 0.3, 1, "highpass"); t = z + T.name + 0.16; K.boom(t, 0.85); K.drum(t, 0.6); K.gong(t, 0.5); K.hiss(t, 5200, 900, 0.7, 0.45, 0.6); for (i = 1; i < 4; i++) K.boom(t + i * 0.28, 0.4 / i);
    // 뻥!!
    K.hiss(z + T.hit - 0.2, 500, 3000, 0.18, 0.4, 1); t = z + T.hit + 0.14; K.wood(z + T.hit, 1.2); K.boom(t, 0.8); K.drum(t, 0.6); K.hiss(t, 3600, 500, 0.4, 0.45, 0.7); K.tone(z + T.sky, 1500, 320, 1.9, 0.1, "sine", 0.04); K.hiss(z + T.sky, 900, 2600, 2, 0.2, 0.7, "bandpass", 0.2); ["D", "F", "A", "C"].forEach(function (n, k) { K.pluck(z + T.sky + 0.12 + k * 0.03, P[n] * 0.97, 0.3); }); talk(z + T.sky + 0.3, 9, 240, 0.08); K.tone(z + T.far + 0.05, 2637, 2637, 0.9, 0.09); K.tone(z + T.far + 0.05, 3951, 3951, 0.6, 0.04);
    // 모산리
    [["D", 0.5], ["A", 1.1], ["G", 1.6], ["F", 2.2], ["D", 3]].forEach(function (n) { K.pluck(z + T.home + n[1], P[n[0]] / 2, 0.36); });
  };
})();
