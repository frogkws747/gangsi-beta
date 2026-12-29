/**
 * 완주 컷신 효과음 (ending_sfx) — 파일 없이 Web Audio 로 합성. E.sfx.start(지난 초) 가 시간표대로 한꺼번에 예약, stop() 이 끊음
 */
(function () {
  var E = window.GangsiEnding, T = E.T, ac = null, out = null, NB = null;
  function noise() { if (NB) return NB; var n = ac.sampleRate * 2, d, i; NB = ac.createBuffer(1, n, ac.sampleRate); d = NB.getChannelData(0); for (i = 0; i < n; i++) d[i] = Math.random() * 2 - 1; return NB; }
  function env(t, a, peak, d) { var g = ac.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(peak, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + a + d); g.connect(out); return g; }
  // 음: 주파수 f0 → f1
  function tone(t, f0, f1, d, v, type, a) { var o = ac.createOscillator(); o.type = type || "sine"; o.frequency.setValueAtTime(f0, t); if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(f1, t + d); o.connect(env(t, a || 0.003, v, d)); o.start(t); o.stop(t + d + (a || 0) + 0.05); }
  // 바람 · 쇳소리: 걸러낸 잡음
  function hiss(t, f0, f1, d, v, q, type, a) { var s = ac.createBufferSource(), b = ac.createBiquadFilter(); s.buffer = noise(); s.loop = true; b.type = type || "bandpass"; b.Q.value = q || 1; b.frequency.setValueAtTime(f0, t); b.frequency.exponentialRampToValueAtTime(f1, t + d); s.connect(b); b.connect(env(t, a || 0.004, v, d)); s.start(t, Math.random()); s.stop(t + d + (a || 0) + 0.05); }
  // 뜯는 줄 (가야금처럼)
  var PK = {};
  function pluck(t, f, v) {
    var b = PK[f], i; if (!b) { var N = Math.round(ac.sampleRate / f), n = Math.floor(ac.sampleRate * 0.9), d; b = PK[f] = ac.createBuffer(1, n, ac.sampleRate); d = b.getChannelData(0); for (i = 0; i < N; i++) d[i] = Math.random() * 2 - 1; for (i = N; i < n; i++) d[i] = (d[i - N] + d[i - N + 1]) * 0.496; }
    var s = ac.createBufferSource(), g = ac.createGain(); s.buffer = b; g.gain.value = v; s.connect(g); g.connect(out); s.start(t);
  }
  function drum(t, v) { tone(t, 128, 46, 0.36, 0.75 * v); hiss(t, 900, 200, 0.07, 0.35 * v, 0.7); }
  function wood(t, v) { tone(t, 1240, 1180, 0.07, 0.3 * v, "triangle"); tone(t, 2010, 1900, 0.04, 0.16 * v); hiss(t, 3000, 2000, 0.02, 0.2 * v, 1); }
  function heart(t, v) { tone(t, 70, 40, 0.16, v); tone(t + 0.2, 62, 36, 0.2, v * 0.75); }
  function boom(t, v) { tone(t, 96, 28, 0.9, v); hiss(t, 1800, 120, 0.55, 0.5 * v, 0.5, "lowpass"); }
  function gong(t, v) { [98, 147.3, 231, 312, 415, 566].forEach(function (f, i) { tone(t, f, f * 0.995, 2.2 - i * 0.25, v * 0.2 / (1 + i * 0.4), "sine", 0.01); }); }
  function metal(t, d, v) { [2093, 3322, 4710, 6272].forEach(function (f, i) { tone(t, f * 0.97, f * 1.03, d * (1 - i * 0.12), v * 0.07 / (1 + i * 0.5), "sine", 0.01); }); }
  function cut(t, v, k) { hiss(t, 7200, 1500, 0.11, 0.5 * v, 1.2); hiss(t + 0.02, 2600, 500, 0.12, 0.3 * v, 0.8); metal(t, 0.16, v * (0.7 + 0.1 * (k % 3))); }

  function score(z) { // z = 컷신 0초의 오디오 시각
    var i, S = [146.8, 174.6, 196, 220, 261.6, 293.7, 349.2, 392, 440, 523.3];
    heart(z + 0.25, 0.7); heart(z + 1.05, 0.75); heart(z + 1.75, 0.6); tone(z + 0.75, 1500, 700, 0.35, 0.05);
    hiss(z + T.drip + 0.02, 500, 900, 0.16, 0.05, 2); tone(z + T.drip + 0.2, 820, 1750, 0.09, 0.32); tone(z + T.drip + 0.27, 1300, 2300, 0.07, 0.14); tone(z + T.drip + 0.42, 820, 1750, 0.09, 0.08); // 똑
    boom(z + T.eyes, 0.8); gong(z + T.eyes, 0.8); hiss(z + T.eyes, 9000, 2500, 0.3, 0.35, 0.8); drum(z + T.eyes + 0.12, 0.8); for (i = 0; i < 14; i++) hiss(z + T.eyes + 0.16 + 0.9 * Math.pow(i / 14, 1.6), 1400 - i * 60, 700 - i * 25, 0.05, 0.4 * (1 - i / 18), 3); // 눈동자가 도는 소리
    drum(z + T.glare, 0.9); hiss(z + T.glare, 200, 2400, 0.55, 0.22, 0.8, "bandpass", 0.4); for (i = 0; i < 6; i++) wood(z + T.glare + 0.13 + i * 0.065, 0.5);
    boom(z + T.crack, 0.85); hiss(z + T.crack, 5200, 7600, 0.5, 0.5, 0.6, "highpass"); for (i = 0; i < 26; i++) { var f = 2200 + Math.random() * 5200; tone(z + T.crack + Math.pow(Math.random(), 1.6) * 0.7, f, f * 0.98, 0.1 + Math.random() * 0.16, 0.045); } // 쨍그랑
    hiss(z + T.void_, 70, 170, 1.8, 0.85, 0.8, "lowpass", 0.3); for (i = 0; i < 8; i++) { drum(z + T.void_ + 0.36 + i * 0.106, 0.32 + i * 0.05); tone(z + T.void_ + 0.36 + i * 0.106, S[i] * 2, S[i] * 2, 0.35, 0.06, "triangle"); }
    boom(z + T.void_ + 1.3, 0.8); wood(z + T.void_ + 1.3, 1); wood(z + T.void_ + 1.5, 0.9); gong(z + T.void_ + 1.32, 0.5);
    drum(z + T.ring, 1); hiss(z + T.ring, 500, 3600, 0.55, 0.4, 0.9); for (i = 0; i < 16; i++) hiss(z + T.ring + 0.1 + i * 0.078, 3800, 2200, 0.045, 0.34, 2.4); hiss(z + T.ring + 1.2, 1600, 300, 0.4, 0.2, 1);
    hiss(z + T.grab, 3200, 900, 0.09, 0.8, 0.7); drum(z + T.grab, 1); boom(z + T.grab, 0.55); wood(z + T.grab + 0.1, 1); // 척!
    hiss(z + T.toss + 0.2, 600, 2800, 0.3, 0.25, 1); tone(z + T.toss + 0.5, 392, 784, 0.5, 0.12, "triangle"); boom(z + T.toss + 0.5, 0.4);
    hiss(z + T.draw + 0.24, 1800, 7800, 0.5, 0.26, 3.5, "bandpass", 0.05); metal(z + T.draw + 0.66, 0.9, 1.3); wood(z + T.draw + 0.05, 0.7); // 스르릉
    E.CUT.forEach(function (c, i) { cut(z + c.t + 0.02, 0.62, i); drum(z + c.t, 0.45 + i * 0.03); pluck(z + c.t, S[[0, 3, 2, 5, 4, 6, 5, 7, 6, 8, 9][i]], 0.42); pluck(z + c.t + c.d / 2, S[[3, 0, 4, 3, 5, 4, 7, 5, 8, 7, 7][i]] / 2, 0.3); if (c.d > 0.2) wood(z + c.t + c.d / 2, 0.3); });
    heart(z + T.still + 0.18, 0.75); heart(z + T.still + 0.72, 0.8); metal(z + T.still + 0.62, 0.3, 0.6);
    cut(z + T.last, 1, 1); boom(z + T.last, 0.95); hiss(z + T.last + 0.12, 3000, 6000, 0.45, 0.12, 2); metal(z + T.last + 0.02, 1.1, 0.9);
    wood(z + T.tak, 1.1); // 탁.
    boom(z + T.gold, 1); gong(z + T.gold, 1); hiss(z + T.gold, 2600, 7000, 0.8, 0.22, 0.7); [0, 2, 4, 5, 7, 9].forEach(function (n, i) { pluck(z + T.gold + 0.08 + i * 0.055, S[n], 0.4); tone(z + T.gold + 0.08 + i * 0.055, S[n] * 4, S[n] * 4, 0.6, 0.05); });
    drum(z + T.done, 0.9); wood(z + T.done, 0.9); hiss(z + T.grin, 900, 3000, 0.14, 0.3, 1); tone(z + T.grin + 0.32, 2637, 2637, 0.9, 0.15); tone(z + T.grin + 0.32, 3951, 3951, 0.7, 0.07); // 팅!
  }
  E.kit = { tone: tone, hiss: hiss, pluck: pluck, drum: drum, wood: wood, heart: heart, boom: boom, gong: gong, metal: metal, cut: cut }; // 시작 이야기(opening_sfx.js)도 같은 소리 도구를 씀
  E.sfx = {
    start: function (ctx, z) {
      ac = ctx; if (out) E.sfx.stop(); out = ac.createGain(); out.gain.value = E.score ? 0.72 : 0.85; var c = ac.createDynamicsCompressor(); c.threshold.value = -10; c.ratio.value = 6; if (E.score) { c.threshold.value = -16; c.ratio.value = 14; c.attack.value = 0.001; } out.connect(c); c.connect(ac.destination); out.tail = c; (E.score || score)(z);
    },
    stop: function () { if (!out) return; var o = out; out = null; try { o.gain.setTargetAtTime(0, ac.currentTime, 0.05); } catch (e) {} setTimeout(function () { try { o.disconnect(); o.tail.disconnect(); } catch (e) {} }, 400); }
  };
})();
