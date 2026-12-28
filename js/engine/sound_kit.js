/**
 * 마을 소리 만들기 (sound_kit) — 발소리 · 새 · 물 · 바람 · 도시 소리를 Web Audio 로 그때그때 만듦 (소리 파일 없음)
 * var K = GangsiSounds(ctx, out)
 * - K.foot(바닥, 크기) 한 걸음 · K.shot(종류, 크기, 좌우 -1~1) 한 번 나는 소리 · K.bed(종류) → { set(크기, 좌우), stop() } 계속 깔리는 소리
 */
window.GangsiSounds = function (ac, out) {
  var SR = ac.sampleRate, noise = ac.createBuffer(1, SR * 3, SR), d = noise.getChannelData(0), i, cricket = null;
  for (i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  // 먼 소리용 울림 (산 · 건물 사이)
  var echo = ac.createDelay(1), fb = ac.createGain(), soft = ac.createBiquadFilter(), wet = ac.createGain();
  echo.delayTime.value = 0.21; fb.gain.value = 0.34; soft.type = "lowpass"; soft.frequency.value = 1900; wet.gain.value = 0.4;
  echo.connect(soft); soft.connect(fb); fb.connect(echo); soft.connect(wet); wet.connect(out);

  function R(a, b) { return a + Math.random() * (b - a); }
  function pan(p) {
    var g = ac.createGain(), s = ac.createStereoPanner && ac.createStereoPanner();
    if (s) { s.pan.value = Math.max(-1, Math.min(1, p || 0)); g.connect(s); s.connect(out); } else g.connect(out);
    g.sp = s; return g;
  }
  function filt(type, f, q) { var x = ac.createBiquadFilter(); x.type = type; x.frequency.value = f; x.Q.value = q || 0.7; return x; }
  // 소리 한 톨: 세기가 오르고(atk) 스르르 사라짐(len)
  function env(to, t, v, atk, len) { var g = ac.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v, t + atk); g.gain.exponentialRampToValueAtTime(0.0001, t + atk + len); g.connect(to); return g; }
  function hiss(to, t, type, f, q, v, atk, len, f2) { // 잡음 한 톨
    var s = ac.createBufferSource(), x = filt(type, f, q);
    s.buffer = noise; if (f2) { x.frequency.setValueAtTime(f, t); x.frequency.exponentialRampToValueAtTime(f2, t + atk + len); }
    s.connect(x); x.connect(env(to, t, v, atk, len)); s.start(t, R(0, 2)); s.stop(t + atk + len + 0.02);
  }
  function tone(to, t, type, f, v, atk, len, pts) { // 높낮이가 있는 소리 (pts = [[몇 초 뒤, 높이]…])
    var o = ac.createOscillator(); o.type = type; o.frequency.setValueAtTime(f, t);
    (pts || []).forEach(function (p) { o.frequency.linearRampToValueAtTime(p[1], t + p[0]); });
    o.connect(env(to, t, v, atk, len)); o.start(t); o.stop(t + atk + len + 0.02); return o;
  }
  function call(to, t, type, f, v, len, pts) { // 새 울음: 양 끝만 부드럽게, 가운데는 그대로
    var o = ac.createOscillator(), g = ac.createGain(), e = Math.min(0.03, len * 0.3); o.type = type; o.frequency.setValueAtTime(f, t);
    (pts || []).forEach(function (p) { o.frequency.linearRampToValueAtTime(p[1], t + p[0]); });
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + e); g.gain.setValueAtTime(v, t + len - e); g.gain.linearRampToValueAtTime(0, t + len);
    o.connect(g); g.connect(to); o.start(t); o.stop(t + len + 0.02);
  }
  function rasp(to, t, f, bp, rate, v, len) { // 거친 울음(까치 · 까마귀 · 개구리): 떨리는 톱니파를 걸러 냄
    var o = ac.createOscillator(), m = ac.createOscillator(), mg = ac.createGain(), a = ac.createGain(), x = filt("bandpass", bp, 2.2);
    o.type = "sawtooth"; o.frequency.setValueAtTime(f, t); o.frequency.linearRampToValueAtTime(f * 0.86, t + len);
    m.type = "square"; m.frequency.value = rate; mg.gain.value = 0.5; a.gain.value = 0.5; m.connect(mg); mg.connect(a.gain);
    o.connect(a); a.connect(x); x.connect(env(to, t, v, 0.02, len)); o.start(t); m.start(t); o.stop(t + len + 0.05); m.stop(t + len + 0.05);
  }
  function metal(to, t, f, v, len, parts) { (parts || [1, 2.76, 5.4]).forEach(function (r, n) { tone(to, t, "sine", f * r, v / (n + 1), 0.003, len / (1 + n * 0.6)); }); }

  // ---------- 발소리 ----------
  var side = 1;
  var FEET = {
    d: function (g, t, k) { hiss(g, t, "bandpass", 900 * k, 0.8, 1, 0.006, 0.07); hiss(g, t + 0.03, "highpass", 2600, 0.5, 0.17, 0.01, 0.05); tone(g, t, "sine", 120 * k, 0.24, 0.004, 0.06, [[0.06, 60]]); }, // 흙: 툭 + 사각
    g: function (g, t, k) { hiss(g, t, "bandpass", 3100 * k, 0.6, 0.55, 0.025, 0.1); hiss(g, t + 0.05, "highpass", 4800, 0.5, 0.18, 0.02, 0.07); tone(g, t, "sine", 95, 0.12, 0.005, 0.05); }, // 풀: 사박
    r: function (g, t, k) { hiss(g, t, "bandpass", 2500 * k, 0.5, 0.7, 0.05, 0.17, 4600); for (var n = 0; n < 4; n++) hiss(g, t + R(0.01, 0.17), "bandpass", R(3200, 6500), 2.5, R(0.2, 0.5), 0.002, 0.018); }, // 벼: 스스슥 + 잎 부러지는 소리
    s: function (g, t, k) { hiss(g, t, "bandpass", 1900 * k, 1.4, 1.5, 0.002, 0.03); hiss(g, t + 0.055, "bandpass", 2500 * k, 1.2, 0.55, 0.003, 0.028); tone(g, t, "triangle", 210 * k, 0.22, 0.002, 0.035, [[0.035, 120]]); }, // 돌 · 보도: 또각
    a: function (g, t, k) { hiss(g, t, "bandpass", 1150 * k, 0.9, 1.2, 0.004, 0.045); hiss(g, t + 0.045, "bandpass", 2100, 0.8, 0.26, 0.008, 0.035); tone(g, t, "sine", 130 * k, 0.2, 0.003, 0.045); }, // 아스팔트: 탁
    p: function (g, t, k) { FEET.a(g, t, k); hiss(g, t + 0.015, "bandpass", 3600 * k, 0.6, 0.26, 0.015, 0.1, 6200); tone(g, t + 0.05, "sine", 520 * k, 0.05, 0.005, 0.04, [[0.04, 980]]); }, // 젖은 길: 찰박
    w: function (g, t, k) { tone(g, t, "triangle", 215 * k, 0.42, 0.002, 0.075, [[0.07, 150]]); tone(g, t, "sine", 520 * k, 0.4, 0.002, 0.06, [[0.06, 440]]); hiss(g, t, "bandpass", 1000, 1, 0.7, 0.002, 0.03); } // 나무다리: 통
  };
  function foot(kind, v, dark) { // dark: 밤에는 발소리가 골목에 울림
    side = -side; var g = pan(side * 0.12); g.gain.value = (v || 1) * 0.42 * R(0.8, 1); if (dark) g.connect(echo);
    (FEET[kind] || FEET.d)(g, ac.currentTime + 0.005, R(0.9, 1.1)); drop(g, 0.6);
  }

  // ---------- 한 번씩 나는 소리 ----------
  var SHOTS = {
    sparrow: function (g, t) { for (var n = 0, k = 2 + (Math.random() * 4 | 0), f = R(3600, 4500); n < k; n++) { call(g, t, "sine", f * R(0.95, 1.05), 0.16, 0.07, [[0.03, f * 1.25], [0.07, f * 0.85]]); t += R(0.11, 0.2); } }, // 참새: 짹짹
    magpie: function (g, t) { for (var n = 0, k = 3 + (Math.random() * 3 | 0); n < k; n++) rasp(g, t + n * 0.15, 900, 2300, 62, 0.8, 0.09); }, // 까치: 깍깍깍
    tit: function (g, t) { for (var n = 0, f = R(3900, 4500); n < 4; n++) { call(g, t + n * 0.3, "sine", f, 0.12, 0.1); call(g, t + n * 0.3 + 0.13, "sine", f * 0.78, 0.12, 0.12); } }, // 박새: 쯔비쯔비
    warbler: function (g, t) { call(g, t, "sine", 1650, 0.14, 0.85, [[0.7, 1680]]); call(g, t + 0.9, "sine", 2100, 0.17, 0.12, [[0.05, 3300], [0.12, 2500]]); call(g, t + 1.05, "sine", 2900, 0.17, 0.24, [[0.1, 1900], [0.24, 2200]]); }, // 휘파람새: 호— 호케꾜
    cuckoo: function (g, t) { for (var n = 0; n < 3; n++) { call(g, t + n * 1.25, "sine", 660, 0.22, 0.2, [[0.2, 640]]); call(g, t + n * 1.25 + 0.32, "sine", 525, 0.22, 0.34, [[0.34, 510]]); } }, // 뻐꾹 뻐꾹
    scops: function (g, t) { for (var n = 0; n < 2; n++) { call(g, t + n * 1.7, "sine", 830, 0.13, 0.14); call(g, t + n * 1.7 + 0.3, "sine", 960, 0.18, 0.18, [[0.18, 920]]); call(g, t + n * 1.7 + 0.62, "sine", 900, 0.18, 0.26, [[0.26, 820]]); } }, // 소쩍새: 소쩍다
    owl: function (g, t) { call(g, t, "sine", 350, 0.24, 0.3, [[0.3, 330]]); call(g, t + 0.55, "sine", 345, 0.25, 0.7, [[0.2, 360], [0.7, 300]]); call(g, t, "sine", 700, 0.09, 0.3); call(g, t + 0.55, "sine", 690, 0.09, 0.7); }, // 부엉
    crow: function (g, t) { for (var n = 0; n < 2 + (Math.random() * 2 | 0); n++) rasp(g, t + n * 0.62, 480, 1300, 44, 1, 0.34); }, // 까악
    frog: function (g, t) { var f = R(0.85, 1.2); rasp(g, t, 330 * f, 1250 * f, 30, 0.7, 0.2); if (Math.random() < 0.6) rasp(g, t + 0.27, 370 * f, 1500 * f, 34, 0.7, 0.22); }, // 개굴
    bubble: function (g, t) { for (var n = 0; n < 1 + Math.random() * 3; n++) { var f = R(380, 800); tone(g, t + n * R(0.06, 0.12), "sine", f, 0.17, 0.006, 0.07, [[0.07, f * 1.9]]); } }, // 졸졸
    chime: function (g, t) { for (var n = 0; n < 1 + Math.random() * 3; n++) metal(g, t + n * R(0.25, 0.6), R(1950, 2150), 0.13 / (n + 1), 1.9, [1, 1.62, 2.7]); }, // 풍경: 뎅그렁
    bell: function (g, t) { for (var n = 0; n < 3; n++) metal(g, t + n * R(0.07, 0.15), R(3100, 3900), 0.07, 0.35, [1, 1.48]); }, // 신목 · 부적 방울
    store: function (g, t) { [[0, 1319], [0.16, 1047], [0.32, 1175], [0.48, 1568]].forEach(function (p) { tone(g, t + p[0], "sine", p[1], 0.2, 0.005, 0.34); tone(g, t + p[0], "sine", p[1] * 2, 0.05, 0.005, 0.2); }); }, // 편의점 문: 딩동댕동
    door: function (g, t) { for (var n = 0; n < 4; n++) metal(g, t + n * 0.085 + R(0, 0.03), 2400 + n * 190, 0.09, 0.4, [1, 1.9]); }, // 가게 문 종: 딸랑
    dish: function (g, t) { for (var n = 0; n < 1 + Math.random() * 2; n++) metal(g, t + n * R(0.1, 0.25), R(2700, 4300), 0.08, 0.16, [1, 1.7, 2.9]); }, // 찻잔 달그락
    walk: function (g, t) { for (var n = 0; n < 6; n++) tone(g, t + n * 0.42, "triangle", n % 2 ? 1175 : 1480, 0.1, 0.01, 0.16); }, // 건널목 신호음
    horn: function (g, t) { var x = filt("lowpass", 1200); x.connect(g); [0, 0.24].forEach(function (a, n) { if (n && Math.random() < 0.5) return; call(x, t + a, "sawtooth", 415, 0.13, 0.17); call(x, t + a, "sawtooth", 523, 0.13, 0.17); }); }, // 멀리 빵—
    car: function (g, t) { // 차 지나감: 다가왔다 멀어짐
      var len = R(2.2, 3.4), s = ac.createBufferSource(), x = filt("bandpass", 420, 0.5), v = ac.createGain(), o = ac.createOscillator(), og = ac.createGain(), dir = Math.random() < 0.5 ? 1 : -1;
      s.buffer = noise; s.loop = true; x.frequency.setValueAtTime(420, t); x.frequency.linearRampToValueAtTime(1000, t + len * 0.45); x.frequency.linearRampToValueAtTime(360, t + len);
      o.type = "sawtooth"; o.frequency.setValueAtTime(94, t); o.frequency.linearRampToValueAtTime(78, t + len); og.gain.value = 0.16;
      v.gain.setValueAtTime(0.0001, t); v.gain.exponentialRampToValueAtTime(0.5, t + len * 0.45); v.gain.exponentialRampToValueAtTime(0.0001, t + len);
      if (g.sp) { g.sp.pan.setValueAtTime(-0.8 * dir, t); g.sp.pan.linearRampToValueAtTime(0.8 * dir, t + len); }
      s.connect(x); o.connect(og); og.connect(x); x.connect(v); v.connect(g); s.start(t); o.start(t); s.stop(t + len); o.stop(t + len); return len;
    },
    train: function (g, t) { // 기차: 덜컹덜컹이 커졌다 작아짐
      for (var n = 0, k = 9; n < k; n++) { var v = Math.sin(Math.PI * (n + 0.7) / (k + 0.4)), a = t + n * 0.52; [0, 0.13].forEach(function (b) { hiss(g, a + b, "bandpass", 700, 0.8, 0.9 * v, 0.008, 0.09); tone(g, a + b, "sine", 105, 0.22 * v, 0.006, 0.1); }); }
      hiss(g, t, "lowpass", 650, 0.5, 0.16, 2.2, 2.8); return 5.4;
    },
    station: function (g, t) { [659, 784, 988, 784].forEach(function (f, n) { tone(g, t + n * 0.34, "triangle", f, 0.15, 0.01, 0.75); }); }, // 역 안내음
    clank: function (g, t) { metal(g, t, R(260, 620), 0.26, R(0.5, 1), [1, 2.31, 3.87, 6.1]); hiss(g, t, "bandpass", 2400, 1, 0.2, 0.002, 0.03); if (Math.random() < 0.4) metal(g, t + 0.3, R(300, 600), 0.13, 0.5, [1, 2.31, 3.87]); }, // 쇳소리: 텅
    steam: function (g, t) { hiss(g, t, "highpass", 2400, 0.5, 0.2, 0.08, 1.1, 4200); return 1.6; }, // 증기: 치이익
    creak: function (g, t) { // 녹슨 쇠: 끼이익
      var o = ac.createOscillator(), x = filt("bandpass", 1150, 5), f = R(105, 150), n; o.type = "sawtooth"; o.frequency.setValueAtTime(f, t);
      for (n = 1; n <= 9; n++) o.frequency.linearRampToValueAtTime(f * (1 + n * 0.07) * R(0.93, 1.07), t + n * 0.1);
      o.connect(x); x.connect(env(g, t, 0.6, 0.25, 0.75)); o.start(t); o.stop(t + 1.1); return 1.4;
    }
  };
  // 밤의 음산한 소리
  SHOTS.gong = function (g, t) { [[1, 0.6, 7], [2.02, 0.7, 6], [2.74, 0.6, 5], [4.1, 0.34, 3], [5.43, 0.2, 1.8]].forEach(function (p) { tone(g, t, "sine", 146 * p[0], 0.3 * p[1], 0.012, p[2]); tone(g, t, "sine", 147.3 * p[0], 0.18 * p[1], 0.012, p[2]); }); return 8; }; // 멀리 절 종: 데엥— (살짝 어긋난 두 소리가 웅웅)
  SHOTS.whisper = function (g, t) { for (var n = 0, k = 4 + (Math.random() * 4 | 0); n < k; n++) { var l = R(0.07, 0.17); hiss(g, t, "bandpass", R(1300, 3300), 4, R(0.4, 0.8), l * 0.4, l, R(1300, 3000)); t += l + R(0.03, 0.12); } return 3; }; // 속삭임: 스스… 슷
  SHOTS.howl = function (g, t) { var f = R(390, 450); [["sine", 0.26], ["triangle", 0.05]].forEach(function (p) { call(g, t, p[0], f, p[1], 2.6, [[0.5, f * 1.55], [1.5, f * 1.5], [2.6, f * 0.95]]); }); return 4; }; // 멀리 개 우는 소리: 아우—
  SHOTS.moan = function (g, t) { var f = R(255, 300), x = filt("bandpass", 760, 1.5); x.connect(g); call(x, t, "sawtooth", f, 0.3, 2.4, [[0.8, f * 1.19], [1.6, f * 1.12], [2.4, f * 0.84]]); hiss(g, t, "bandpass", 900, 3, 0.12, 0.9, 1.5, 620); return 4; }; // 흐느끼는 바람: 흐으으
  SHOTS.knock = function (g, t) { for (var n = 0; n < 3; n++) { tone(g, t + n * 0.42, "triangle", 230, 0.4, 0.002, 0.08, [[0.08, 160]]); hiss(g, t + n * 0.42, "bandpass", 800, 1, 0.5, 0.002, 0.04); } return 3; }; // 빈집 문: 똑 똑 똑
  var FAR = { gong: 1, whisper: 1, howl: 1, moan: 1, knock: 1, warbler: 1, tit: 1, cuckoo: 1, scops: 1, owl: 1, crow: 1, horn: 1, station: 1, clank: 1, train: 1, creak: 1 }; // 울림을 섞는 먼 소리
  function drop(g, sec) { setTimeout(function () { g.disconnect(); if (g.sp) g.sp.disconnect(); }, sec * 1000 + 300); }
  function shot(kind, v, p) {
    var g = pan(p); g.gain.value = v; if (FAR[kind]) g.connect(echo);
    var len = SHOTS[kind](g, ac.currentTime + 0.02); drop(g, Math.max(len || 0, 5));
  }

  // ---------- 계속 깔리는 소리 ----------
  function crickets() { // 풀벌레: 찌르르 찌르르 (4.1초를 한 번 그려 두고 돌림)
    if (cricket) return cricket;
    var L = Math.round(SR * 4.1), b = ac.createBuffer(1, L, SR), x = b.getChannelData(0), n, t, a;
    [[4350, 0.82, 0, 1], [3900, 1.025, 0.3, 0.6], [4900, 0.5857, 0.15, 0.4]].forEach(function (c) { // 높이 · 우는 간격 · 엇갈림 · 크기
      for (n = 0; n < L; n++) { t = n / SR; a = (t + c[2]) % c[1]; if (a < 0.26) x[n] += Math.sin(2 * Math.PI * c[0] * t) * c[3] * Math.pow(Math.sin(Math.PI * a / 0.26), 0.7) * Math.pow(Math.max(0, Math.sin(2 * Math.PI * 27 * a)), 1.5) * 0.3; }
    });
    return (cricket = b);
  }
  var BEDS = { // [거름 종류, 높이, 폭, 크기, 출렁임 빠르기, 출렁임 깊이] …
    wind: [["lowpass", 480, 0.6, 0.26, 0.11, 0.6], ["bandpass", 950, 1.6, 0.09, 0.17, 0.8]],
    rustle: [["bandpass", 4300, 0.5, 0.06, 0.23, 0.75], ["bandpass", 2400, 0.8, 0.035, 0.31, 0.7]],
    stream: [["bandpass", 760, 0.7, 0.11, 0.9, 0.3], ["bandpass", 2300, 0.8, 0.06, 1.7, 0.4]],
    fall: [["lowpass", 1500, 0.4, 0.17, 0.3, 0.12], ["bandpass", 3400, 0.5, 0.05, 0.4, 0.15]],
    fountain: [["bandpass", 2900, 0.6, 0.09, 2.1, 0.3], ["bandpass", 1100, 0.8, 0.07, 1.3, 0.25]],
    traffic: [["lowpass", 420, 0.5, 0.2, 0.09, 0.4], ["bandpass", 850, 0.8, 0.05, 0.14, 0.5]],
    hum: [["lowpass", 300, 0.7, 0.16, 0.2, 0.2], ["bandpass", 1100, 2, 0.07, 0.5, 0.5]],
    ghost: [["bandpass", 620, 9, 0.5, 0.13, 0.85], ["bandpass", 930, 12, 0.3, 0.19, 0.9]], // 틈새로 새는 바람: 휘이—
    drone: [["bandpass", 240, 5, 0.12, 0.07, 0.6]], neon: []
  }, TONES = { hum: [["sawtooth", 58, 0.035], ["sine", 116, 0.04], ["sine", 174, 0.035]], drone: [["sine", 110, 0.05], ["sine", 116.6, 0.045], ["sine", 220, 0.022], ["sine", 311, 0.018], ["sine", 313.5, 0.016], ["sine", 440, 0.012], ["sine", 466, 0.011]],  neon: [["sawtooth", 120, 0.018], ["square", 240, 0.006]] };
  function bed(kind) {
    var g = pan(0), live = []; g.gain.value = 0;
    function run(src, to, v, rate, deep) {
      var a = ac.createGain(); a.gain.value = v; src.connect(a); a.connect(to); src.start(0); live.push(src);
      if (rate) { var o = ac.createOscillator(), og = ac.createGain(); o.frequency.value = rate * R(0.85, 1.15); og.gain.value = v * deep; o.connect(og); og.connect(a.gain); o.start(); live.push(o); }
    }
    if (kind === "cricket") { var c = ac.createBufferSource(); c.buffer = crickets(); c.loop = true; run(c, g, 0.32, 0.07, 0.35); }
    (BEDS[kind] || []).forEach(function (b) { var s = ac.createBufferSource(), x = filt(b[0], b[1], b[2]); s.buffer = noise; s.loop = true; s.playbackRate.value = R(0.94, 1.06); x.connect(g); run(s, x, b[3], b[4], b[5]); });
    (TONES[kind] || []).forEach(function (b) { var o = ac.createOscillator(), x = filt("lowpass", kind === "neon" ? 2600 : 420); o.type = b[0]; o.frequency.value = b[1]; x.connect(g); run(o, x, b[2], 0, 0); });
    return {
      set: function (v, p, sec) { var n = ac.currentTime; g.gain.setTargetAtTime(v, n, sec || 0.35); if (g.sp) g.sp.pan.setTargetAtTime(Math.max(-1, Math.min(1, p || 0)), n, 0.3); },
      stop: function () { live.forEach(function (s) { s.stop(); }); drop(g, 0); }
    };
  }
  return { foot: foot, shot: shot, bed: bed, shots: Object.keys(SHOTS), beds: Object.keys(BEDS).concat("cricket"), feet: Object.keys(FEET) };
};
