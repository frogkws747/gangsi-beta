/**
 * 명상수련 효과음 (hunt_sfx) — Web Audio 로 코드 합성 (소리 파일 없음)
 * - 한 방 = 세 겹: 낮은 쿵(몸통) + 거친 퍽(가운데) + 날카로운 딱(위). 큰 한 방엔 울림이 더 붙음
 * - 큰 소리가 날 때 음악을 아주 잠깐 줄여서(H.music.duck) 타격이 앞으로 튀어나오게
 * - 같은 소리가 한꺼번에 몰리면 솎아 냄 · 이미 많이 울리고 있으면 작은 소리는 쉼 (귀가 아프거나 폰에서 소리가 끊기지 않게)
 */
(function () {
  var H = window.GangsiHunt, L = window.GangsiLab, PENTA = [523.25, 587.33, 659.25, 783.99, 880, 1046.5, 1174.66, 1318.5, 1567.98, 1760], made = null, last = {}, ends = [];
  function build(c, dest) {
    var o = { c: c, bus: c.createGain(), dirt: c.createWaveShaper(), noise: c.createBuffer(1, c.sampleRate, c.sampleRate) }, d = o.noise.getChannelData(0), curve = new Float32Array(513), i;
    for (i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    for (i = 0; i < 513; i++) curve[i] = Math.tanh((i / 256 - 1) * 3.2);
    o.dirt.curve = curve; o.bus.gain.value = 1.7;
    var comp = c.createDynamicsCompressor(); comp.threshold.value = -9; comp.knee.value = 6; comp.ratio.value = 4; comp.attack.value = 0.004; comp.release.value = 0.12; // 첫 '딱'은 살리고 뒤만 누름
    var post = c.createGain(); post.gain.value = 0.5; o.dirt.connect(post); post.connect(o.bus);
    // 마지막: 넘치는 소리는 부드럽게 눌러서 찢어지지 않게 (최고 0.92)
    var cap = c.createWaveShaper(), cc = new Float32Array(1025); for (i = 0; i < 1025; i++) { var x = i / 512 - 1; cc[i] = Math.tanh(x * 1.5) * 0.92 / Math.tanh(1.5); } cap.curve = cc;
    o.bus.connect(comp); comp.connect(cap); cap.connect(dest);
    return o;
  }
  function on() { var c = L.audio.getContext(); if (!c) return null; if (!made || made.c !== c) made = build(c, c.destination); return made; }
  function rare(k, gap) { var n = made ? made.c.currentTime : 0; if (last[k] != null && n - last[k] < gap && n >= last[k]) return true; last[k] = n; return false; }
  function full(o, n) { var t = o.c.currentTime; ends = ends.filter(function (e) { return e > t; }); return ends.length > n; } // 지금 울리는 소리가 n 겹을 넘나
  function env(g, t, a, p, d) { g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(Math.max(0.0002, p), t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + a + d); }
  function tone(o, type, f0, f1, t, a, p, d, dirty) {
    var s = o.c.createOscillator(), g = o.c.createGain(); s.type = type; s.frequency.setValueAtTime(f0, t); if (f1) s.frequency.exponentialRampToValueAtTime(f1, t + a + d);
    env(g, t, a, p, d); s.connect(g); g.connect(dirty ? o.dirt : o.bus); s.start(t); s.stop(t + a + d + 0.03); ends.push(t + a + d + 0.03);
  }
  function hiss(o, t, a, p, d, type, f0, f1, q, dirty) {
    var s = o.c.createBufferSource(), f = o.c.createBiquadFilter(), g = o.c.createGain(); s.buffer = o.noise; f.type = type; f.Q.value = q || 0.8; f.frequency.setValueAtTime(f0, t); if (f1) f.frequency.exponentialRampToValueAtTime(f1, t + a + d);
    env(g, t, a, p, d); s.connect(f); f.connect(g); g.connect(dirty ? o.dirt : o.bus); s.start(t, Math.random() * 0.4); s.stop(t + a + d + 0.03); ends.push(t + a + d + 0.03);
  }
  function thump(o, t, p, f, d) { tone(o, "sine", f, f * 0.26, t, 0.002, p, d); tone(o, "triangle", f * 1.7, f * 0.5, t, 0.001, p * 0.5, d * 0.5, true); }
  function gong(o, t, p, f) { [1, 1.51, 2.04, 2.77, 3.9].forEach(function (m, i) { tone(o, "sine", f * m, f * m * 0.985, t, 0.004, p / (i + 1.3), 1.9 / (1 + i * 0.5)); }); }

  var S = {
    cast: function (grade, i) { // 부적을 던짐: 착! + 바람 가르는 소리 (PERFECT 는 맑은 종소리까지)
      var o = on(); if (!o) return; var t = o.c.currentTime, P = grade === "PERFECT", k = P ? 1 : grade === "GREAT" ? 0.8 : 0.6;
      thump(o, t, 0.6 * k, 190, 0.1); hiss(o, t, 0.001, 0.5 * k, 0.03, "highpass", 3800); hiss(o, t, 0.012, 0.32 * k, 0.12, "bandpass", 900, 4200, 1.4);
      tone(o, "triangle", PENTA[(i || 0) % 5 + 2], 0, t, 0.003, 0.16 * k, 0.16);
      if (P) { tone(o, "sine", PENTA[(i || 0) % 5 + 2] * 2, 0, t, 0.002, 0.2, 0.3); tone(o, "sine", PENTA[(i || 0) % 5 + 2] * 3.01, 0, t + 0.02, 0.002, 0.1, 0.36); }
    },
    hit: function (p) { // 퍽: p = 세기 0.6~1.6
      var o = on(); if (!o || (p < 1 && full(o, 20)) || rare("hit", p < 1 ? 0.075 : 0.04)) return; var t = o.c.currentTime; if (p > 1) H.music.duck(0.8, 0.07); p *= 1.35;
      thump(o, t, 0.62 * p, rnd(165, 200), 0.12 + p * 0.03); hiss(o, t, 0.001, 0.85 * p, 0.06, "bandpass", rnd(700, 1000), 260, 0.9, true); hiss(o, t, 0.001, 0.42 * p, 0.022, "highpass", 5200);
    },
    heavy: function () { // 쾅: 큰 사념체 · 특수 시작 · 본체
      var o = on(); if (!o || rare("heavy", 0.14)) return; var t = o.c.currentTime; H.music.duck(0.45, 0.16);
      tone(o, "sine", 150, 34, t, 0.002, 1.1, 0.42); tone(o, "sawtooth", 98, 38, t, 0.001, 0.6, 0.16, true); hiss(o, t, 0.001, 1.1, 0.13, "bandpass", 1500, 190, 0.7, true); hiss(o, t, 0.001, 0.6, 0.035, "highpass", 4200); hiss(o, t + 0.05, 0.02, 0.22, 0.4, "lowpass", 1800, 220);
    },
    kill: function (big) { // 사념체가 흩어짐: 팍 + 한숨처럼 떨어지는 소리
      var o = on(); if (!o || (!big && full(o, 20)) || rare("kill", big ? 0.05 : 0.1)) return; var t = o.c.currentTime, f = big ? 520 : rnd(760, 980);
      hiss(o, t, 0.002, big ? 0.5 : 0.3, big ? 0.24 : 0.13, "bandpass", 3200, 700, 1.1); tone(o, "sine", f, f * 0.38, t + 0.01, 0.008, big ? 0.24 : 0.14, big ? 0.34 : 0.2); tone(o, "sine", f * 1.52, f * 0.6, t + 0.02, 0.008, 0.06, 0.22);
    },
    chainOn: function (gold) { // 빨강 · 금색을 누르기 시작
      var o = on(); if (!o) return; var t = o.c.currentTime; S.heavy(); gong(o, t, gold ? 0.4 : 0.26, gold ? 196 : 131); tone(o, "sawtooth", 160, 1300, t, 0.04, 0.14, 0.2, true); hiss(o, t, 0.1, 0.26, 0.16, "bandpass", 500, 6500, 1.2);
    },
    chain: function (n, gold) { // 튕길 때마다 한 음씩 올라감
      var o = on(); if (!o) return; var t = o.c.currentTime, f = PENTA[Math.min(9, (n - 1) % 10)]; H.music.duck(0.66, 0.09);
      thump(o, t, 1.3, 175, 0.17); hiss(o, t, 0.001, 0.95, 0.07, "bandpass", 1300, 320, 0.8, true); tone(o, "sawtooth", gold ? 2600 : 1700, 130, t, 0.001, 0.3, 0.09, true); hiss(o, t, 0.001, 0.4, 0.05, "highpass", 4600);
      tone(o, "triangle", f, 0, t, 0.002, 0.3, 0.26); tone(o, "sine", f * 2, 0, t, 0.002, 0.16, 0.3); if (gold) tone(o, "sine", f * 3, 0, t + 0.015, 0.002, 0.1, 0.3);
    },
    chainEnd: function (n) { var o = on(); if (!o) return; var t = o.c.currentTime; S.heavy(); [0, 2, 4, 5, 7].forEach(function (k, i) { tone(o, "triangle", PENTA[k], 0, t + 0.05 + i * 0.04, 0.003, 0.17, 0.45); }); if (n > 6) gong(o, t, 0.24, 147); },
    multi: function (n, gold) { // 누르기 마무리: 타 타 타 탕 (한 음씩 올라감)
      var o = on(); if (!o) return; var t = o.c.currentTime, f = PENTA[Math.min(9, n)]; H.music.duck(0.6, 0.1);
      thump(o, t, 1.15, 210 + n * 12, 0.1); hiss(o, t, 0.001, 0.9, 0.05, "bandpass", 1500 + n * 160, 420, 0.8, true); hiss(o, t, 0.001, 0.4, 0.03, "highpass", 5000); tone(o, "triangle", f, 0, t, 0.002, 0.24, 0.14); if (gold) tone(o, "sine", f * 2, 0, t, 0.002, 0.16, 0.2);
    },
    multiEnd: function (gold) { // 마지막 쾅
      var o = on(); if (!o) return; var t = o.c.currentTime; last.heavy = null; S.heavy(); H.music.duck(0.36, 0.24); tone(o, "sine", 120, 28, t, 0.002, 1, 0.5); hiss(o, t, 0.001, 0.8, 0.26, "bandpass", 2600, 240, 0.6, true); gong(o, t, gold ? 0.36 : 0.26, gold ? 196 : 147); [4, 7, 9].forEach(function (k, i) { tone(o, "triangle", PENTA[k], 0, t + 0.02 + i * 0.03, 0.003, 0.16, 0.5); });
    },
    rush: function () { // 떼거지 예고: 뿔피리 + 낮은 북
      var o = on(); if (!o) return; var t = o.c.currentTime; H.music.duck(0.5, 0.5); gong(o, t, 0.4, 73); [0, 0.5].forEach(function (d, i) { tone(o, "sawtooth", 110, 147 + i * 18, t + d, 0.08, 0.34, 0.4, true); tone(o, "sawtooth", 111.5, 149 + i * 18, t + d, 0.08, 0.26, 0.4, true); }); thump(o, t, 1.1, 80, 0.4);
    },
    drum: function (k) { var o = on(); if (!o) return; var t = o.c.currentTime; thump(o, t, k ? 1.3 : 0.9, k ? 92 : 78, 0.26); hiss(o, t, 0.001, 0.4, 0.05, "lowpass", 900, 200, 0.7, true); if (k) thump(o, t + 0.09, 0.8, 84, 0.2); }, // 떼거지 북소리
    art: function (el) { // 술법이 저절로 나갈 때
      var o = on(); if (!o || full(o, 26) || rare(el, 0.1)) return; var t = o.c.currentTime;
      if (el === "fire") { hiss(o, t, 0.03, 0.42, 0.34, "bandpass", 420, 1500, 0.8, true); thump(o, t, 0.45, 110, 0.2); }
      else if (el === "ice") { [0, 0.03, 0.07].forEach(function (d, i) { tone(o, "sine", 2100 + i * 620, 0, t + d, 0.002, 0.14, 0.22); }); hiss(o, t, 0.002, 0.2, 0.1, "highpass", 6000); }
      else if (el === "wind") { hiss(o, t, 0.12, 0.3, 0.5, "bandpass", 500, 1800, 1.4); hiss(o, t + 0.1, 0.1, 0.16, 0.45, "bandpass", 1900, 600, 2); }
      else if (el === "bell") { gong(o, t, 0.42, 131); tone(o, "sine", 262, 0, t, 0.002, 0.24, 1.1); tone(o, "sine", 702, 0, t, 0.002, 0.1, 0.6); thump(o, t, 0.7, 90, 0.25); }
      else if (el === "seal") { [440, 660, 990].forEach(function (f, i) { tone(o, "sine", f, 0, t + i * 0.05, 0.01, 0.13, 0.4); }); thump(o, t, 0.4, 80, 0.2); }
      else { hiss(o, t, 0.001, 0.5, 0.05, "highpass", 3000); tone(o, "sawtooth", 1900, 90, t, 0.001, 0.26, 0.1, true); }
    },
    sword: function (k, i) { // 이기어검: 나타남 · 다 모임 · 날아감 · 벰 (나무 검이라 쇳소리 대신 딱 + 벼락)
      var o = on(); if (!o) return; var t = o.c.currentTime;
      if (k === "born") { hiss(o, t, 0.001, 0.8, 0.09, "highpass", 2600); tone(o, "sawtooth", 1500 + i * 150, 80, t, 0.001, 0.3, 0.14, true); thump(o, t, 0.9, 120 + i * 14, 0.18); tone(o, "triangle", PENTA[i * 2], 0, t + 0.03, 0.002, 0.24, 0.5); }
      else if (k === "all") { H.music.duck(0.4, 0.35); S.heavy(); gong(o, t, 0.4, 147); [0, 2, 4, 7, 9].forEach(function (n, j) { tone(o, "triangle", PENTA[n], 0, t + 0.04 + j * 0.03, 0.003, 0.18, 0.7); }); hiss(o, t, 0.002, 0.7, 0.4, "bandpass", 3200, 300, 0.7, true); }
      else if (full(o, 26) || rare("sw" + k, k === "go" ? 0.12 : 0.03)) return;
      else if (k === "go") hiss(o, t, 0.03, 0.42, 0.1, "bandpass", 900, 4200, 1.3);
      else { hiss(o, t, 0.001, 0.42, 0.045, "bandpass", 4200, 1100, 1); tone(o, "triangle", 620 + i * 70, 240, t, 0.001, 0.26, 0.05); }
    },
    cage: function (k, n) { // 금강결계: 부적이 날아감 · 벽이 닫힘 · 박자마다 한 음씩 위로 · 터지기 한 박 전 · 터짐 · 탄이 벽에 부딪힘
      var o = on(); if (!o) return; var t = o.c.currentTime;
      if (k === "lay") { hiss(o, t, 0.05, 0.4, 0.34, "bandpass", 700, 3400, 1.2); [0, 2, 4].forEach(function (j, i) { tone(o, "triangle", PENTA[j], 0, t + i * 0.07, 0.003, 0.14, 0.4); }); }
      else if (k === "shut") { H.music.duck(0.55, 0.2); thump(o, t, 1.1, 92, 0.22); gong(o, t, 0.34, 196); hiss(o, t, 0.001, 0.4, 0.08, "highpass", 3800); }
      else if (k === "last") { tone(o, "sawtooth", 140, 760, t, 0.3, 0.16, 0.16, true); hiss(o, t, 0.34, 0.34, 0.12, "bandpass", 500, 3600, 1.1); }
      else if (k === "blast") { H.music.duck(0.36, 0.3); last.heavy = null; S.heavy(); gong(o, t, 0.4, 73); tone(o, "sine", 110, 26, t, 0.002, 1, 0.6); hiss(o, t, 0.002, 0.85, 0.5, "bandpass", 2400, 180, 0.6, true); }
      else if (k === "crack") { H.music.duck(0.6, 0.12); thump(o, t, 1.1, 96, 0.16); hiss(o, t, 0.001, 0.75, 0.07, "highpass", 3000); [2794, 3520, 4699].forEach(function (f, i) { tone(o, "triangle", f * (1 + n * 0.06), f * 0.8, t + 0.015 + i * 0.022, 0.001, 0.13, 0.09); }); }
      else if (k === "smash") { H.music.duck(0.34, 0.35); last.heavy = null; S.heavy(); hiss(o, t, 0.001, 1, 0.3, "highpass", 2600); hiss(o, t + 0.05, 0.01, 0.5, 0.7, "bandpass", 5200, 2600, 0.8); for (var i = 0; i < 12; i++) tone(o, "triangle", 2200 + (i * 977 % 3100), 1700 + (i * 631 % 1500), t + 0.02 + i * 0.043, 0.001, 0.15 * (1 - i / 16), 0.16); }
      else if (full(o, 26) || rare("cg" + k, 0.07)) return;
      else if (k === "call") { [0, 0.07, 0.14].forEach(function (d, i) { hiss(o, t + d, 0.02, 0.3, 0.1, "bandpass", 1400 + i * 500, 4200, 1.6); tone(o, "triangle", 520 + i * 130, 900 + i * 130, t + d, 0.002, 0.12, 0.09); }); } // 벽조목 단검: 나옴 · 그음 · 별이 이어짐
      else if (k === "blade") { hiss(o, t, 0.001, 0.4, 0.06, "bandpass", 5200, 1500, 1.1); tone(o, "triangle", 940, 520, t, 0.001, 0.16, 0.05); }
      else if (k === "star") { hiss(o, t, 0.001, 0.5, 0.08, "bandpass", 5600, 1200, 1); tone(o, "triangle", 1180, 560, t, 0.001, 0.18, 0.06); tone(o, "triangle", PENTA[5 + (n >> 1) % 5], 0, t, 0.003, 0.15, 0.3); thump(o, t, 0.45, 130, 0.09); }
      else if (k === "tick") { tone(o, "triangle", PENTA[Math.min(9, n)], 0, t, 0.003, 0.15, 0.24); tone(o, "sine", PENTA[Math.min(9, n)] * 2, 0, t, 0.002, 0.06, 0.3); }
      else { tone(o, "triangle", 2350, 1700, t, 0.001, 0.13, 0.07); hiss(o, t, 0.001, 0.22, 0.04, "highpass", 4200); }
    },
    storm: function (k, n, big) { // 천풍: 먹구름이 모임 · 땅에 닿음(천둥) · 밀고 감 · 때림 (노래를 덮지 않게 낮은 바람 소리로)
      var o = on(); if (!o) return; var t = o.c.currentTime;
      if (k === "born") { hiss(o, t, 0.5, 0.55, 0.3, "bandpass", 180, 1100, 1.1); tone(o, "sine", 46, 92, t, 0.5, 0.5, 0.2); }
      else if (k === "all") { H.music.duck(0.4, 0.35); S.heavy(); gong(o, t, 0.3, 82); hiss(o, t, 0.002, 0.9, 0.9, "lowpass", 1500, 120, 0.6, true); hiss(o, t + 0.12, 0.05, 0.4, 0.8, "bandpass", 1400, 300, 1.2); }
      else if (full(o, 26) || rare("st" + k, 0.1)) return;
      else if (k === "go") hiss(o, t, 0.08, 0.34, 0.16, "bandpass", 380, 1900, 1.5);
      else if (k === "big") { hiss(o, t, 0.1, 0.5, 0.2, "bandpass", 300, 2600, 1.3); tone(o, "sine", 60, 130, t, 0.08, 0.3, 0.1); }
      else { thump(o, t, big ? 1.25 : n ? 0.7 : 0.35, big ? 70 : 96, big ? 0.28 : 0.14); hiss(o, t, 0.003, big ? 0.6 : 0.28, big ? 0.4 : 0.14, "lowpass", big ? 1400 : 900, 160, 0.7, big); }
    },
    parade: function (k, i, big) { // 백귀행: 솟아남 · 다 모임 · 방울(뛰어오름) · 콩(밟음)
      var o = on(); if (!o) return; var t = o.c.currentTime, bell = function (at, p) { [2093, 3136, 4699].forEach(function (f, j) { tone(o, "sine", f, 0, t + at, 0.002, p / (j + 1), 0.22 - j * 0.05); }); };
      if (k === "born") { thump(o, t, 1, 92 + i * 9, 0.16); hiss(o, t, 0.01, 0.3, 0.12, "bandpass", 500, 1600, 1.2); tone(o, "triangle", PENTA[i % 5] / 2, 0, t + 0.02, 0.004, 0.2, 0.4); }
      else if (k === "all") { H.music.duck(0.4, 0.35); S.heavy(); gong(o, t, 0.42, 110); bell(0, 0.14); bell(0.09, 0.12); bell(0.18, 0.1); }
      else if (full(o, 26) || k !== "land" && rare("pr" + k, 0.12)) return;
      else if (k === "hop") { bell(0, 0.06); bell(0.055, 0.045); }
      else if (k === "big") { bell(0, 0.1); bell(0.06, 0.09); bell(0.12, 0.08); hiss(o, t, 0.05, 0.3, 0.12, "bandpass", 600, 2600, 1.1); }
      else if (!i || i === 3) { thump(o, t, big ? 1.3 : 0.75, big ? 78 : 118, big ? 0.24 : 0.11); tone(o, "triangle", 420 + i * 60, 150, t, 0.001, big ? 0.3 : 0.2, 0.05); if (big) hiss(o, t, 0.002, 0.4, 0.16, "lowpass", 900); }
    },
    land: function (k) { var o = on(); if (!o || rare("land", 0.12)) return; var t = o.c.currentTime; thump(o, t, 0.75 * k, 96, 0.17); hiss(o, t, 0.002, 0.26 * k, 0.13, "lowpass", 900, 260, 0.6); }, // 언덕에서 뛰어내림
    shrine: function (k, i) { // 서낭당: 들어섬 · 괘가 켜짐(한 음씩 위로) · 다 켜짐 · 축복을 받음
      var o = on(); if (!o) return; var t = o.c.currentTime;
      if (k === "in") { gong(o, t, 0.24, 196); hiss(o, t, 0.05, 0.12, 0.5, "bandpass", 1800, 500, 0.8); }
      else if (k === "gua") { tone(o, "triangle", PENTA[i], 0, t, 0.003, 0.34, 0.42); tone(o, "sine", PENTA[i] * 2, 0, t, 0.002, 0.16, 0.6); hiss(o, t, 0.001, 0.4, 0.04, "highpass", 4200); thump(o, t, 0.6, 130, 0.12); }
      else if (k === "full") { H.music.duck(0.4, 0.4); last.heavy = null; S.heavy(); gong(o, t, 0.6, 131); gong(o, t + 0.09, 0.3, 262); [0, 2, 4, 5, 7].forEach(function (n, j) { tone(o, "triangle", PENTA[n], 0, t + 0.08 + j * 0.06, 0.004, 0.26, 0.6); }); hiss(o, t, 0.01, 0.4, 0.9, "highpass", 2600, 7000, 0.6); }
      else [0, 3, 6].forEach(function (n, j) { tone(o, "sine", PENTA[n], 0, t + j * 0.07, 0.004, 0.26, 0.5); });
    },
    boss: function (k) { // 본체: 내려와 쿵 · 벽에 부딪힘 · 기둥 예고 · 기둥이 솟음
      var o = on(); if (!o) return; var t = o.c.currentTime;
      if (k === "land") { H.music.duck(0.35, 0.4); last.heavy = null; S.heavy(); tone(o, "sine", 84, 24, t, 0.002, 1.1, 0.8); gong(o, t, 0.5, 65); hiss(o, t, 0.004, 0.7, 0.5, "lowpass", 2600, 140, 0.6); }
      else if (k === "crash") { H.music.duck(0.4, 0.3); last.heavy = null; S.heavy(); hiss(o, t, 0.001, 0.9, 0.16, "bandpass", 3400, 600, 0.6, true); [2489, 3322, 4435].forEach(function (f, i) { tone(o, "triangle", f, f * 0.8, t + 0.02 + i * 0.03, 0.001, 0.16, 0.3); }); thump(o, t, 1.3, 96, 0.3); }
      else if (k === "mark") { tone(o, "sine", 880, 660, t, 0.004, 0.14, 0.16); tone(o, "triangle", 440, 330, t, 0.004, 0.1, 0.2); }
      else { thump(o, t, 1.1, 120, 0.22); hiss(o, t, 0.006, 0.6, 0.32, "bandpass", 420, 2400, 0.8, true); tone(o, "sawtooth", 180, 620, t, 0.01, 0.16, 0.2, true); }
    },
    react: function (key) { // 속성 반응
      var o = on(); if (!o || full(o, 26) || rare("react", 0.12)) return; var t = o.c.currentTime; H.music.duck(0.72, 0.1); thump(o, t, 1.1, 140, 0.26);
      if (key === "fire+ice") hiss(o, t, 0.004, 0.8, 0.45, "bandpass", 5200, 700, 0.5); else if (key === "bolt+ice") { hiss(o, t, 0.001, 0.8, 0.06, "highpass", 5200); [2600, 3300, 4100].forEach(function (f, i) { tone(o, "triangle", f, f * 0.7, t + i * 0.018, 0.001, 0.2, 0.2); }); }
      else { hiss(o, t, 0.001, 0.9, 0.14, "bandpass", 1600, 260, 0.7, true); tone(o, "sawtooth", 1300, 60, t, 0.001, 0.36, 0.2, true); }
    },
    phase: function () { var o = on(); if (!o) return; var t = o.c.currentTime; S.heavy(); gong(o, t, 0.5, 98); hiss(o, t, 0.02, 0.24, 0.8, "bandpass", 2400, 300, 0.7); },
    roar: function () { // 본체가 기술을 준비함
      var o = on(); if (!o) return; var t = o.c.currentTime; tone(o, "sawtooth", 92, 46, t, 0.06, 0.55, 0.6, true); tone(o, "sawtooth", 97, 43, t, 0.08, 0.5, 0.65, true); hiss(o, t, 0.08, 0.35, 0.55, "bandpass", 480, 170, 1.6, true); tone(o, "sine", 640, 210, t, 0.05, 0.12, 0.5);
    },
    blast: function () { var o = on(); if (!o || rare("blast", 0.1)) return; var t = o.c.currentTime; tone(o, "sawtooth", 900, 70, t, 0.002, 0.4, 0.2, true); thump(o, t, 0.8, 130, 0.25); hiss(o, t, 0.004, 0.5, 0.28, "bandpass", 2600, 400, 0.8); },
    ouch: function () { var o = on(); if (!o) return; var t = o.c.currentTime; H.music.duck(0.4, 0.2); thump(o, t, 1.3, 120, 0.24); hiss(o, t, 0.001, 0.7, 0.1, "lowpass", 1100, 200, 0.7, true); tone(o, "square", 233, 110, t, 0.004, 0.2, 0.22, true); tone(o, "square", 247, 116, t, 0.004, 0.18, 0.22, true); },
    miss: function () { var o = on(); if (!o) return; var t = o.c.currentTime; tone(o, "sine", 120, 55, t, 0.004, 0.4, 0.13); hiss(o, t, 0.003, 0.22, 0.09, "lowpass", 700); },
    gem: function (v) { var o = on(); if (!o || full(o, 24) || rare("gem", 0.06)) return; var t = o.c.currentTime; S.gn = t - (S.gt || 0) < 0.5 ? Math.min(9, (S.gn || 0) + 1) : 0; S.gt = t; tone(o, "sine", PENTA[S.gn] * 2, 0, t, 0.002, v > 2 ? 0.11 : 0.07, 0.1); },
    level: function () { var o = on(); if (!o) return; var t = o.c.currentTime; [0, 2, 4, 5, 7, 9].forEach(function (k, i) { tone(o, "triangle", PENTA[k], 0, t + i * 0.055, 0.003, 0.24, 0.4); tone(o, "sine", PENTA[k] * 2, 0, t + i * 0.055, 0.003, 0.1, 0.4); }); },
    pick: function () { var o = on(); if (!o) return; var t = o.c.currentTime; thump(o, t, 0.7, 180, 0.14); hiss(o, t, 0.001, 0.4, 0.04, "highpass", 3500); tone(o, "triangle", 1046.5, 0, t, 0.002, 0.22, 0.3); },
    lose: function () { // 이단이 쓰러짐: 쿵 → 바람 소리와 함께 내려가는 가락 → 혼불이 휙
      var o = on(); if (!o) return; var t = o.c.currentTime; H.music.duck(0.16, 1.7); S.heavy(); tone(o, "sine", 110, 30, t, 0.002, 0.9, 0.7);
      hiss(o, t + 0.2, 0.45, 0.32, 1.3, "bandpass", 420, 1900, 1.2); hiss(o, t + 0.45, 0.4, 0.16, 1.1, "bandpass", 1800, 700, 2.2);
      [7, 5, 4, 2, 0].forEach(function (k, i) { tone(o, "sine", PENTA[k], PENTA[k] * 0.985, t + 0.24 + i * 0.2, 0.03, 0.2, 0.75); tone(o, "triangle", PENTA[k] / 2, 0, t + 0.24 + i * 0.2, 0.03, 0.12, 0.6); });
      hiss(o, t + 1.5, 0.05, 0.4, 0.5, "bandpass", 700, 4200, 1.6); tone(o, "sine", 520, 1900, t + 1.5, 0.05, 0.12, 0.5);
    },
    win: function () { var o = on(); if (!o) return; var t = o.c.currentTime; H.music.duck(0.2, 0.9); S.heavy(); tone(o, "sine", 90, 24, t, 0.002, 1.1, 1); gong(o, t + 0.06, 0.6, 82); hiss(o, t, 0.01, 0.7, 1.1, "lowpass", 5000, 140, 0.6); [0, 2, 4, 5, 7, 9].forEach(function (k, i) { tone(o, "triangle", PENTA[k], 0, t + 0.55 + i * 0.07, 0.004, 0.24, 0.8); }); }
  };
  S.gate = function (k, i) { // 이계의 문 (hunt_gate.js)
    var o = on(); if (!o) return; var t = o.c.currentTime;
    if (k === "breath") { [110, 165, 220].forEach(function (f, j) { tone(o, "sine", f, f, t, 1, 0.06 / (j + 1), 1.7); }); hiss(o, t, 0.8, 0.045, 0.9, "bandpass", 400, 800, 0.8); }
    else if (k === "puff") { hiss(o, t, 0.012, 0.7, 0.2, "bandpass", 1500, 320, 0.9); tone(o, "sine", 210, 90, t, 0.01, 0.12, 0.2); }
    else if (k === "heart") [0, 0.2, 0.52].forEach(function (d, j) { tone(o, "sine", 78, 38, t + d, 0.006, j === 1 ? 0.6 : 0.95, 0.18); });
    else if (k === "slit") { tone(o, "sine", 620, 2480, t, 0.12, 0.16, 0.4); tone(o, "triangle", 1240, 1250, t + 0.05, 0.004, 0.14, 0.7); hiss(o, t, 0.12, 0.16, 0.3, "highpass", 3200, 7000); }
    else if (k === "sign") { var f = PENTA[i * 2]; tone(o, "triangle", f, 0, t, 0.003, 0.2, 0.5); tone(o, "sine", f / 2, 0, t, 0.003, 0.24, 0.6); thump(o, t, 0.4, 100, 0.14); }
    else if (k === "door") { S.heavy(); gong(o, t, 0.5, 65); [0, 0.1, 0.23, 0.35, 0.5, 0.63, 0.8, 0.95].forEach(function (d) { hiss(o, t + d, 0.01, 0.4, 0.12, "lowpass", rnd(320, 520), 120, 1, true); }); tone(o, "sawtooth", 46, 34, t, 0.08, 0.4, 1.2, true); tone(o, "sine", 196, 294, t + 0.3, 0.6, 0.12, 0.9); tone(o, "sine", 294, 440, t + 0.35, 0.6, 0.08, 0.9); }
    else if (k === "eye") { tone(o, "sine", 1568, 0, t, 0.002, 0.24, 0.6); tone(o, "sine", 2349, 0, t + 0.04, 0.002, 0.16, 0.7); thump(o, t, 0.6, 130, 0.16); }
    else if (k === "pull") { hiss(o, t, 1.2, 0.75, 1.1, "bandpass", 260, 4600, 1); tone(o, "sawtooth", 48, 240, t, 1.3, 0.24, 0.9, true); tone(o, "sine", 180, 1400, t + 0.5, 1.2, 0.13, 0.6); }
    else { S.heavy(); tone(o, "sine", 95, 24, t, 0.002, 1, 0.9); gong(o, t, 0.5, 98); hiss(o, t, 0.004, 0.6, 0.8, "lowpass", 5200, 160, 0.6); tone(o, "triangle", 1046.5, 0, t + 0.06, 0.003, 0.18, 0.7); }
  };
  function rnd(a, b) { return a + Math.random() * (b - a); }
  S._on = function (c, dest) { made = build(c, dest || c.destination); last = {}; ends = []; }; // 소리 크기 재기용
  S._kit = { on: on, tone: tone, hiss: hiss, thump: thump, gong: gong, full: full, rare: rare, PENTA: PENTA, boom: function () { last.heavy = null; S.heavy(); } }; // 완성 스킬 소리가 씀 (hunt_sfx2.js)
  H.sfx = S;
})();
