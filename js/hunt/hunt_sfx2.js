/**
 * 명상수련 완성 스킬 효과음 (hunt_sfx2) — 여래신장 · 설화만개 · 업화륜 · 백팔염주 · 천장부 · 천뢰. 소리 도구는 hunt_sfx.js 것을 그대로 씀 (파일 없이 코드 합성)
 * - 박자마다 나는 소리는 작고 짧게, 떨어지거나 터지는 한 방만 음악을 잠깐 줄이고 크게
 */
(function () {
  var H = window.GangsiHunt, S = H.sfx, Q = S._kit, tone = Q.tone, hiss = Q.hiss, thump = Q.thump, gong = Q.gong, full = Q.full, rare = Q.rare, N = Q.PENTA;
  function start(k, gap, loud) { var o = Q.on(); if (!o || !loud && (full(o, 26) || rare(k, gap || 0.07))) return null; return o; }
  S.palm = function (k) { // 내지름 · 하늘이 열림(낮은 울림 위로 맑은 음) · 떨어지는 바람 · 쾅 · 꾹
    var o = start("palm" + k, 0.1, k === "slam"); if (!o) return; var t = o.c.currentTime;
    if (k === "gather") { [98, 147, 196, 294].forEach(function (f, i) { tone(o, "sine", f, 0, t + i * 0.05, 0.25, 0.09 - i * 0.012, 0.8); }); hiss(o, t, 0.4, 0.1, 0.4, "bandpass", 500, 2600, 1.4); }
    else if (k === "push") { thump(o, t, 0.5, 108, 0.12); hiss(o, t, 0.02, 0.26, 0.12, "bandpass", 700, 2200, 1); tone(o, "sine", 294, 220, t, 0.003, 0.08, 0.16); }
    else if (k === "fall") { tone(o, "sine", 900, 120, t, 0.05, 0.14, 0.3); hiss(o, t, 0.24, 0.42, 0.05, "bandpass", 2800, 300, 1.1); }
    else if (k === "slam") { H.music.duck(0.34, 0.32); Q.boom(); tone(o, "sine", 84, 22, t, 0.002, 1.15, 0.7); gong(o, t, 0.42, 98); hiss(o, t, 0.002, 0.85, 0.34, "lowpass", 2600, 120, 0.6); hiss(o, t + 0.03, 0.002, 0.3, 0.12, "highpass", 2600); }
    else { thump(o, t, 1, 74, 0.24); tone(o, "sine", 196, 192, t, 0.003, 0.14, 0.6); hiss(o, t, 0.001, 0.3, 0.1, "lowpass", 900, 160, 0.8); }
  };
  S.lotus = function (k) { // 꽃이 핌(맑은 음이 위로) · 와장창
    var o = start("lotus" + k, 0.08, k === "smash"); if (!o) return; var t = o.c.currentTime, i;
    if (k === "bloom") { [0, 2, 4, 7].forEach(function (j, q) { tone(o, "sine", N[j] * 2, 0, t + q * 0.035, 0.003, 0.1, 0.3); }); hiss(o, t, 0.05, 0.22, 0.16, "highpass", 5200); }
    else { H.music.duck(0.62, 0.12); thump(o, t, 0.95, 118, 0.18); hiss(o, t, 0.001, 0.8, 0.16, "highpass", 3200); for (i = 0; i < 9; i++) tone(o, "triangle", 2300 + (i * 977 % 2900), 1700 + (i * 631 % 1500), t + 0.01 + i * 0.03, 0.001, 0.13 * (1 - i / 12), 0.13); }
  };
  S.wheel = function (k, n) { // 바늘이 튀며 바퀴가 휙 · 네 번째는 판을 긁고 불기둥
    var o = start("wheel" + k, 0.09, k === "scratch"); if (!o) return; var t = o.c.currentTime;
    if (k === "go") { hiss(o, t, 0.05, 0.34, 0.14, "bandpass", 620, 2100, 1, true); tone(o, "sawtooth", 210 + n * 24, 96, t, 0.004, 0.1, 0.12, true); }
    else { H.music.duck(0.62, 0.16); [[0, 500, 2600], [0.07, 2600, 620], [0.13, 700, 3200]].forEach(function (v) { hiss(o, t + v[0], 0.03, 0.5, 0.04, "bandpass", v[1], v[2], 3.2, true); }); thump(o, t + 0.16, 1.1, 86, 0.24); hiss(o, t + 0.16, 0.02, 0.6, 0.45, "bandpass", 420, 1700, 0.8, true); }
  };
  S.rosary = function (k, n) { // 튕김(나무 구슬 톡, 정박만 묵직하게) · 던짐(좌르르) · 조임(드르륵, 한 음씩 위로) · 마지막 딱
    var o = start("rosary" + k, k === "zip" ? 0.05 : 0.08, k === "snap"); if (!o) return; var t = o.c.currentTime, i;
    if (k === "zip") { i = n % 4 === 0; tone(o, "triangle", [1500, 1180, 1320, 1180][n % 4], 760, t, 0.001, i ? 0.13 : 0.065, 0.035); tone(o, "sine", 420, 260, t, 0.001, i ? 0.12 : 0.05, 0.04); if (i) thump(o, t, 0.4, 130, 0.08); return; }
    if (k === "go") { for (i = 0; i < 9; i++) tone(o, "triangle", 1150 + i * 70, 760, t + i * 0.022, 0.001, 0.09, 0.03); hiss(o, t, 0.06, 0.24, 0.14, "bandpass", 900, 3200, 1.3); }
    else if (k === "tight") { for (i = 0; i < 5; i++) tone(o, "triangle", 900 + n * 190 + i * 40, 600 + n * 120, t + i * 0.018, 0.001, 0.13, 0.03); tone(o, "triangle", N[Math.min(9, n * 2)], 0, t, 0.003, 0.14, 0.26); thump(o, t, 0.5, 120, 0.1); }
    else { H.music.duck(0.5, 0.2); Q.boom(); hiss(o, t, 0.001, 0.7, 0.05, "highpass", 2600); for (i = 0; i < 12; i++) tone(o, "triangle", 1900 - i * 70, 900, t + 0.03 + i * 0.026, 0.001, 0.12, 0.035); gong(o, t, 0.3, 220); }
  };
  S.scroll = function (k) { // 좌르륵 펼쳐짐 · 글자가 탐
    var o = start("scroll" + k, 0.1, k === "burn"); if (!o) return; var t = o.c.currentTime, i;
    if (k === "open") { for (i = 0; i < 8; i++) hiss(o, t + i * 0.026, 0.004, 0.3 - i * 0.02, 0.02, "bandpass", 1500 + i * 230, 900, 1.6); thump(o, t + 0.2, 0.7, 150, 0.1); }
    else if (k === "write") tone(o, "sine", N[4], N[8], t, 0.12, 0.12, 0.12);
    else { H.music.duck(0.42, 0.28); Q.boom(); tone(o, "sawtooth", 1400, 70, t, 0.002, 0.34, 0.26, true); hiss(o, t, 0.01, 0.8, 0.5, "bandpass", 2400, 300, 0.7, true); [0, 4, 7].forEach(function (j) { tone(o, "triangle", N[j], 0, t + 0.02, 0.003, 0.14, 0.5); }); }
  };
  S.dragon = function (k, big) { // 나타남(포효) · 휘몰아침 · 네 번째 포효
    var o = start("dragon" + k, 0.1, k === "born"); if (!o) return; var t = o.c.currentTime;
    if (k === "go") { hiss(o, t, 0.001, 0.5, 0.06, "highpass", 2800); tone(o, "sawtooth", 1700, 120, t, 0.002, 0.2, 0.16, true); hiss(o, t + 0.03, 0.05, 0.28, 0.2, "bandpass", 1500, 420, 1.1); if (big) { tone(o, "sawtooth", 130, 62, t, 0.05, 0.42, 0.5, true); tone(o, "sawtooth", 137, 58, t, 0.07, 0.36, 0.5, true); H.music.duck(0.6, 0.2); } }
    else { H.music.duck(0.34, 0.5); Q.boom(); tone(o, "sawtooth", 110, 46, t, 0.08, 0.6, 0.9, true); tone(o, "sawtooth", 116, 43, t, 0.1, 0.55, 0.95, true); hiss(o, t, 0.002, 0.9, 0.7, "lowpass", 3000, 140, 0.6, true); hiss(o, t + 0.1, 0.1, 0.4, 0.7, "bandpass", 620, 200, 1.5, true); }
  };
  S.ink = function (k, i) { // 먹 차원문: 붓질 · 먹이 쏟아짐 · 눈 · 멀리서 으르렁
    var o = start("ink" + k, 0.05, false); if (!o) return; var t = o.c.currentTime;
    if (k === "brush") { hiss(o, t, 0.03, 0.4, 0.2 + (i & 1) * 0.06, "bandpass", 900 + i * 160, 3200, 0.8); hiss(o, t + 0.02, 0.05, 0.22, 0.24, "highpass", 4200); tone(o, "sine", 150 - i * 8, 62, t, 0.004, 0.4, 0.14); }
    else if (k === "open") { H.music.duck(0.5, 0.4); tone(o, "sine", 92, 30, t, 0.01, 0.9, 0.8); hiss(o, t, 0.05, 0.6, 0.9, "lowpass", 700, 120, 0.8, true); hiss(o, t + 0.1, 0.3, 0.3, 0.9, "bandpass", 300, 1100, 0.7, true); }
    else if (k === "eye") { tone(o, "sine", 1245, 0, t, 0.002, 0.2, 0.7); tone(o, "sine", 1865, 0, t + 0.05, 0.002, 0.14, 0.9); tone(o, "sine", 74, 40, t, 0.01, 0.6, 0.4); }
    else { tone(o, "sawtooth", 66, 52, t, 0.15, 0.34, 0.7, true); tone(o, "sawtooth", 70, 49, t, 0.2, 0.3, 0.75, true); hiss(o, t, 0.12, 0.45, 0.6, "lowpass", 420, 110, 0.9, true); }
  };
})();
