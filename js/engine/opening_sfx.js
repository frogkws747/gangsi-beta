/**
 * 시작 이야기 소리 (opening_sfx) — 파일 없이 합성. 소리 도구는 js/stage/ending_sfx.js 의 E.kit
 * 낮은 바람 → 나한테만 들리는 웅웅거림 → 딸깍(잠깐 조용) → 착! 착! 착! → 우는 가락 → 쿵 → 비 → 같은 가락이 노래가 됨 → 비트 → 제목
 */
(function () {
  var E = window.GangsiEnding, T = E.T, K = E.kit;
  var P = { D: 293.7, F: 349.2, G: 392, A: 440, C: 523.3, d: 587.3, f: 698.5, g: 784 }; // 단조 다섯 음
  var SONG = [["A", 0], ["C", 0.6], ["d", 0.9], ["C", 1.5], ["A", 1.8], ["G", 2.4], ["F", 2.7], ["G", 3.3], ["A", 3.6]]; // 이 이야기의 가락: 우는 소리 = 나중에 노래
  function pad(t, f, d, v) { K.tone(t, f, f, d * 0.6, v, "triangle", d * 0.4); K.tone(t, f * 1.503, f * 1.503, d * 0.6, v * 0.5, "sine", d * 0.45); }
  function noise(t, d, v) { for (var i = 0; i < d / 0.14; i++) { var f = 180 + Math.random() * 420; K.tone(t + i * 0.14, f, f * (0.7 + Math.random() * 0.7), 0.2, v * (0.5 + Math.random() * 0.5), "sawtooth", 0.03); } K.hiss(t, 300, 900, d * 0.8, v * 0.9, 3, "bandpass", 0.2); }
  function sing(t, v, oct, n) { SONG.slice(0, n || 9).forEach(function (s) { var f = P[s[0]] * oct; K.tone(t + s[1], f * 1.02, f * 0.985, 0.75, v, "sine", 0.08); K.tone(t + s[1], f * 2, f * 1.98, 0.4, v * 0.16, "sine", 0.05); }); }

  E.score = function (z) {
    var i, b;
    // 옥상 · 도시의 밤바람
    K.hiss(z, 160, 420, 3.2, 0.2, 0.7, "bandpass", 0.8); pad(z + 0.2, 73.4, 3.6, 0.22); [["D", 0.8], ["A", 1.5], ["F", 2.2], ["G", 2.7]].forEach(function (n) { K.pluck(z + n[1], P[n[0]], 0.3); });
    // 거리: 발소리만 → 점점 웅웅
    for (i = 0; i < 9; i++) K.hiss(z + T.crowd + i * 0.36, 700, 260, 0.06, 0.16, 1.2); pad(z + T.crowd, 65.4, 5, 0.2); noise(z + T.crowd + 1.8, 1.7, 0.05);
    K.boom(z + T.only, 0.45); noise(z + T.only, 1.8, 0.09); K.heart(z + T.only + 0.5, 0.6); K.heart(z + T.only + 1.2, 0.6);
    noise(z + T.ears, T.click - T.ears, 0.13); K.heart(z + T.ears + 0.3, 0.7); K.heart(z + T.ears + 0.9, 0.8);
    K.wood(z + T.click, 1); K.hiss(z + T.click + 0.02, 4000, 2500, 0.03, 0.4, 2); noise(z + T.click + 0.85, 0.8, 0.12); // 딸깍 → 잠깐 조용 → 다시
    // 대문
    pad(z + T.gate, 73.4, 3.4, 0.26); K.gong(z + T.gate + 0.1, 0.45); for (i = 0; i < 7; i++) K.wood(z + T.gate + 0.3 + i * 0.294, 0.28); K.hiss(z + T.open, 120, 260, 0.9, 0.7, 2, "bandpass", 0.2); K.gong(z + T.open + 0.3, 0.7); [0, 1, 2, 3].forEach(function (n) { K.pluck(z + T.open + 0.3 + n * 0.09, [P.D, P.G, P.A, P.d][n], 0.34); });
    // 착! 착! 착! 한 칸씩 조용해짐
    noise(z + T.train, 1.9, 0.08); E.SLAP.forEach(function (s, n) { K.hiss(z + T.train + s, 3200, 900, 0.09, 0.8, 0.7); K.drum(z + T.train + s, 0.85 + n * 0.1); K.wood(z + T.train + s + 0.02, 0.9); K.pluck(z + T.train + s, [P.D, P.F, P.A][n], 0.3); }); K.tone(z + T.train + 2.2, 1175, 1175, 0.9, 0.04);
    // 그날 밤
    K.boom(z + T.night, 0.6); pad(z + T.night, 61.7, 2.4, 0.3); K.hiss(z + T.night, 200, 700, 2, 0.22, 0.8, "bandpass", 0.4); noise(z + T.night + 0.4, 1.7, 0.07);
    noise(z + T.face, 0.9, 0.08); K.heart(z + T.face + 0.2, 0.7); K.heart(z + T.face + 0.9, 0.6); sing(z + T.face + 0.9, 0.085, 1, 3); // 소음이 가락으로
    pad(z + T.cry, 73.4, 3, 0.18); sing(z + T.cry, 0.1, 1, 6); for (i = 0; i < 4; i++) { K.tone(z + T.cry + 1.1 + i * 0.42, 820, 1700, 0.08, 0.1); }
    // 마지막 한 획
    for (i = 0; i < 11; i++) K.cut(z + T.last + i * 0.045, 0.2, i); K.metal(z + T.last + 0.6, 1.1, 0.8); K.heart(z + T.last + 0.6, 0.8); K.heart(z + T.last + 1.2, 0.85); K.hiss(z + T.fade, 5000, 700, 0.8, 0.3, 0.7); K.tone(z + T.fade, 880, 220, 1.1, 0.1, "triangle"); // 빛이 꺼짐
    // 쫓겨남
    K.boom(z + T.judge, 0.8); K.gong(z + T.judge, 0.8); for (i = 0; i < 4; i++) K.drum(z + T.judge + 0.6 + i * 0.5, 0.45 + i * 0.12); K.boom(z + T.stamp, 1.1); K.drum(z + T.stamp, 1); K.wood(z + T.stamp, 1); K.gong(z + T.stamp, 0.7);
    K.boom(z + T.out + 0.1, 0.9); K.wood(z + T.out + 0.12, 0.9); K.hiss(z + T.out, 2600, 3400, 3.6, 0.085, 0.4, "highpass", 0.15); for (i = 0; i < 4; i++) K.hiss(z + T.out + 0.15 + i * 0.27, 500, 200, 0.07, 0.24, 1); // 비 · 발소리
    K.wood(z + T.sign, 1.2); K.drum(z + T.sign, 0.6); [0, 1, 2].forEach(function (n) { K.tone(z + T.sign + 0.45 + n * 0.2, 1046, 1046, 0.05, 0.1, "triangle"); }); K.tone(z + T.sign + 1.5, 233, 175, 0.5, 0.12, "triangle", 0.02); // 톡 톡 톡 … 뿌웅
    // 지금: 같은 가락이 노래가 된다
    pad(z + T.now, 73.4, 2.6, 0.24); pad(z + T.listen, 87.3, 2.4, 0.26); sing(z + T.now + 0.3, 0.07, 1); SONG.forEach(function (s) { K.pluck(z + T.now + 0.3 + s[1], P[s[0]] / 2, 0.36); }); K.hiss(z + T.drop - 1.1, 400, 7000, 1.0, 0.28, 1, "bandpass", 0.9); for (i = 0; i < 6; i++) K.drum(z + T.drop - 0.6 + i * 0.1, 0.25 + i * 0.1);
    // 비트 (한 박 0.6초)
    for (b = 0; b < 4; b++) { var t = z + T.drop + b * 0.6; K.boom(t, 0.75); K.drum(t, 1); K.cut(t + 0.05, 0.75, b); K.hiss(t + 0.3, 1900, 900, 0.12, 0.6, 0.8); K.wood(t + 0.3, 0.6); K.drum(t + 0.45, 0.5); for (i = 0; i < 4; i++) K.hiss(t + i * 0.15, 8200, 7800, 0.03, 0.22, 1, "highpass"); [["D", "A"], ["F", "C"], ["G", "d"], ["A", "f"]][b].forEach(function (n, k) { K.pluck(t + k * 0.3, P[n], 0.45); K.tone(t + k * 0.3, P[n] / 4, P[n] / 4, 0.26, 0.3, "triangle"); }); }
    K.boom(z + T.title, 1.1); K.gong(z + T.title, 1); K.drum(z + T.title, 1); K.hiss(z + T.title, 2600, 7000, 0.8, 0.22, 0.7); ["D", "A", "d", "f"].forEach(function (n, k) { K.pluck(z + T.title + 0.06 * k, P[n], 0.42); }); K.tone(z + T.title + 0.95, 2637, 2637, 0.9, 0.09); pad(z + T.title, 73.4, 3.4, 0.26);
    [["A", 1.2], ["C", 1.8], ["d", 2.1]].forEach(function (n) { K.pluck(z + T.title + n[1], P[n[0]], 0.32); });
  };
})();
