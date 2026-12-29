/**
 * 시작 이야기 소리 (opening_sfx) — 파일 없이 합성. 소리 도구는 js/stage/ending_sfx.js 의 E.kit
 * 굿판 덩덕쿵 → 국수 → 힙합 비트 → 사부의 호통 → 뻥 → 사무소 → 쫘악 → 쾅 → 우다다다 → 퇴사 불가 · 짤랑 → 딸깍 → 추격 비트 → 제목
 */
(function () {
  var E = window.GangsiEnding, T = E.T, K = E.kit;
  var P = { D: 293.7, F: 349.2, G: 392, A: 440, C: 523.3, d: 587.3, f: 698.5, g: 784 }; // 단조 다섯 음
  function pop(t) { K.tone(t, 520, 980, 0.05, 0.16, "triangle"); } // 말풍선
  function flip(t) { K.hiss(t, 1200, 4200, 0.13, 0.42, 0.8); K.wood(t + 0.14, 0.7); K.drum(t + 0.14, 0.4); } // 만화 칸이 넘어와 탁
  function talk(t, n, f, v) { for (var i = 0; i < n; i++) K.tone(t + i * 0.085, f * (0.9 + Math.random() * 0.25), f * 0.92, 0.05, v || 0.09, "square"); } // 도트 게임식 말소리
  function coin(t, v) { K.tone(t, 1976, 1976, 0.06, 0.12 * v, "square"); K.tone(t + 0.07, 2637, 2637, 0.32, 0.12 * v, "square"); }
  function squeak(t, f, v) { K.tone(t, f, f * 1.7, 0.07, v || 0.07, "sine"); } // 강시 통통
  // 힙합: 한 박 0.5초. 쿵 - 탁 - 쿵쿵 - 탁, 가야금 가락과 낮은 줄
  var LINE = [["D", 0], ["A", 1.5], ["G", 2], ["F", 2.5], ["D", 3.5], ["F", 4], ["G", 5.5], ["A", 6], ["C", 6.5], ["d", 7]];
  function hiphop(t, beats, v) {
    for (var b = 0; b < beats; b++) {
      var z = t + b * 0.5; if (b % 2) { K.hiss(z, 1900, 900, 0.13, 0.62 * v, 0.8); K.wood(z, 0.5 * v); } else { K.drum(z, v); K.tone(z, 58, 44, 0.32, 0.4 * v); } if (b % 4 === 2) K.drum(z + 0.25, 0.7 * v);
      K.hiss(z, 8200, 7800, 0.03, 0.2 * v, 1, "highpass"); K.hiss(z + 0.25, 8200, 7800, 0.05, 0.26 * v, 1, "highpass"); K.tone(z, [73.4, 73.4, 87.3, 98][Math.floor(b / 2) % 4], [73.4, 73.4, 87.3, 98][Math.floor(b / 2) % 4], 0.3, 0.3 * v, "triangle");
    }
    for (var r = 0; r < beats; r += 8) LINE.forEach(function (n) { if (r + n[1] < beats) K.pluck(t + (r + n[1]) * 0.5, P[n[0]], 0.42 * v); });
  }
  E.score = function (z) {
    var i, t;
    // 굿판: 덩 덕 쿵덕 (장구와 징)
    flip(z); K.gong(z + 0.1, 0.5); for (i = 0; i < 9; i++) { t = z + T.gut + 0.2 + i * 0.5; K.drum(t, i % 2 ? 0.5 : 0.85); K.wood(t + 0.25, 0.6); if (i % 2) K.wood(t + 0.375, 0.45); } pop(z + 2.7); talk(z + 2.75, 7, 520, 0.08); K.tone(z + 3.4, 700, 260, 0.5, 0.08, "triangle", 0.03);
    // 국수
    flip(z + T.noodle); for (i = 0; i < 6; i++) K.pluck(z + T.noodle + 0.4 + i * 0.36, [P.D, P.G, P.A, P.G, P.F, P.D][i], 0.34); K.hiss(z + T.noodle + 2.9, 700, 3400, 0.7, 0.34, 3, "bandpass", 0.25); K.tone(z + T.noodle + 3.55, 900, 1700, 0.07, 0.1); K.tone(z + T.noodle + 4.1, 233, 175, 0.4, 0.1, "triangle", 0.02);
    // 달밤의 비트
    flip(z + T.yard); hiphop(z + T.yard + 0.4, 8, 0.8); for (i = 0; i < 8; i++) squeak(z + T.yard + 0.65 + i * 0.5, 760 + (i % 3) * 120); pop(z + T.yard + 2);
    // 사부: 비트가 끊기고 → 그래서 넌 → 이름부터가 → 이단이다!!
    K.boom(z + T.rage, 0.9); K.gong(z + T.rage, 0.9); K.hiss(z + T.rage + 0.1, 3000, 5200, 1.6, 0.14, 2, "bandpass", 0.6); K.drum(z + T.rage + 0.35, 0.9); K.wood(z + T.rage + 0.35, 0.8); K.drum(z + T.rage + 1.15, 1); K.wood(z + T.rage + 1.15, 0.9); K.boom(z + T.name, 1.2); K.drum(z + T.name, 1.1); K.gong(z + T.name, 1); K.hiss(z + T.name, 5200, 1200, 0.5, 0.5, 0.6); for (i = 1; i < 4; i++) K.boom(z + T.name + i * 0.28, 0.4 / i);
    // 뻥!!
    flip(z + T.kick); K.hiss(z + T.kick + 0.42, 500, 3000, 0.16, 0.4, 1); t = z + T.kick + 0.6; K.boom(t, 1.1); K.drum(t, 1.1); K.wood(t, 1.1); K.tone(z + T.fly, 1400, 300, 1.4, 0.1, "sine", 0.04); K.hiss(z + T.fly, 900, 2600, 1.6, 0.2, 0.7, "bandpass", 0.2); ["D", "F", "A", "C"].forEach(function (n, k) { K.pluck(z + T.fly + 0.12 + k * 0.03, P[n] * 0.97, 0.3); }); pop(z + T.fly + 0.6);
    K.wood(z + T.sign, 1.2); K.drum(z + T.sign, 0.7); K.tone(z + T.sign + 0.8, 311, 294, 0.24, 0.1, "triangle"); K.tone(z + T.sign + 1.15, 233, 170, 0.55, 0.12, "triangle", 0.02);
    // 지금, 사무소: 네온이 지직거림
    flip(z + T.office); for (i = 0; i < 4; i++) K.tone(z + T.office + 0.4 + i * 0.17, 118, 122, 0.09, 0.07, "sawtooth"); [["D", 0.6], ["A", 1.1], ["G", 1.6], ["F", 2.1]].forEach(function (n) { K.pluck(z + T.office + n[1], P[n[0]] / 2, 0.36); }); K.wood(z + T.office + 1.75, 0.6);
    flip(z + T.point - 0.2); K.drum(z + T.point, 0.8); talk(z + T.point + 0.1, 11, 190, 0.1); pop(z + T.yes); talk(z + T.yes + 0.05, 5, 380, 0.08);
    // 봉인을 돈으로 착각
    flip(z + T.door); for (i = 0; i < 4; i++) K.hiss(z + T.door + 0.25 + i * 0.22, 400 - i * 50, 200, 0.06, 0.2 - i * 0.035, 1); [0.5, 1, 1.4].forEach(function (s) { K.tone(z + T.door + s, 2637, 2637, 0.4, 0.05); }); flip(z + T.tear - 0.2); pop(z + T.tear + 0.1); talk(z + T.tear + 0.15, 8, 420, 0.08); for (i = 0; i < 4; i++) coin(z + T.tear + 0.9 + i * 0.32, 0.6);
    K.hiss(z + T.rip, 2200, 6400, 0.4, 0.9, 0.8); K.hiss(z + T.rip + 0.04, 900, 3000, 0.3, 0.5, 1.4); K.tone(z + T.rip + 0.5, 90, 60, 0.4, 0.3);
    // 쾅!!!
    K.boom(z + T.boom, 1.3); K.drum(z + T.boom, 1.2); K.gong(z + T.boom, 0.6); K.hiss(z + T.boom, 4200, 300, 0.9, 0.7, 0.5); for (i = 0; i < 24; i++) squeak(z + T.boom + 0.45 + i * 0.12, 640 + Math.random() * 600, 0.06); for (i = 0; i < 6; i++) { K.drum(z + T.boom + 0.5 + i * 0.5, 0.6); K.wood(z + T.boom + 0.75 + i * 0.5, 0.5); }
    // 탈주
    flip(z + T.spill); for (i = 0; i < 22; i++) { K.wood(z + T.spill + 0.4 + i * 0.125, 0.24 + (i % 2) * 0.14); if (i % 3 === 0) squeak(z + T.spill + 0.4 + i * 0.125, 700 + Math.random() * 500, 0.05); } K.tone(z + T.spill + 2.3, 180, 120, 0.7, 0.16, "triangle", 0.02); pop(z + T.spill + 2.3);
    // 족쇄
    flip(z + T.grab); pop(z + T.grab + 0.15); talk(z + T.grab + 0.2, 5, 200, 0.1); K.boom(z + T.grab + 0.7, 1); K.drum(z + T.grab + 0.7, 1); K.wood(z + T.grab + 0.7, 0.9); for (i = 0; i < 3; i++) K.tone(z + T.grab + 1.1 + i * 0.24, 820, 520, 0.16, 0.08, "triangle"); // 엉엉
    pop(z + T.cash); talk(z + T.cash + 0.05, 6, 200, 0.09); K.drum(z + T.cash + 0.6, 0.9); for (i = 0; i < 7; i++) coin(z + T.cash + 0.6 + i * 0.13, 0.9); coin(z + T.sob, 1.2); talk(z + T.sob + 0.1, 6, 460, 0.08); coin(z + T.sob + 0.9, 0.8);
    // 딸깍 → 비트가 돌아옴
    flip(z + T.set); K.wood(z + T.click, 1.2); K.hiss(z + T.click + 0.02, 4000, 2500, 0.03, 0.4, 2); K.boom(z + T.click + 0.05, 0.6); K.hiss(z + T.click + 0.1, 300, 1600, 0.6, 0.2, 1, "bandpass", 0.4); hiphop(z + T.set + 1.3, 5, 0.6); pop(z + T.broom + 0.3); K.hiss(z + T.chase - 0.6, 500, 7000, 0.55, 0.3, 1, "bandpass", 0.5); for (i = 0; i < 4; i++) K.drum(z + T.chase - 0.4 + i * 0.1, 0.4 + i * 0.12);
    // 추격 · 제목
    K.boom(z + T.chase, 0.9); hiphop(z + T.chase, 14, 0.95); for (i = 0; i < 10; i++) squeak(z + T.chase + 0.25 + i * 0.3, 760 + (i % 4) * 110, 0.05); K.boom(z + T.title, 1); K.gong(z + T.title, 1); K.hiss(z + T.title, 2600, 7000, 0.8, 0.22, 0.7); ["D", "A", "d", "f"].forEach(function (n, k) { K.pluck(z + T.title + 0.06 * k, P[n], 0.4); }); K.tone(z + T.title + 1.05, 2637, 2637, 0.9, 0.08); K.boom(z + T.chase + 7, 0.8); K.pluck(z + T.chase + 7, P.D, 0.45); K.pluck(z + T.chase + 7, P.A, 0.4);
  };
})();
