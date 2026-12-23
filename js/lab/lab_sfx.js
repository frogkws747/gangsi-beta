/**
 * 손맛 효과음 추가편 (lab_sfx) — 전부 Web Audio 합성, 파일 없음
 * tick(k)   : 10칸 스파크마다 "틱", 칸이 갈수록 음이 올라감(5음계)
 * crackle() : 불이 탈 때 "타닥"
 * whoosh(p) : 불이 끝까지 타서 만나는 순간 "화르륵 + 쿵"
 * neon(pat) : 네온이 켜지고 꺼질 때 "지직-웅"
 * lab_audio.js 다음에 불러온다.
 */
(function () {
  var L = window.GangsiLab;
  var A = L.audio;
  // 5음계 반음 수: 도 레 미 솔 라 도 레 미 솔 라
  var STEPS = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21];

  function ready() {
    var ctx = A.getContext();
    if (!ctx || ctx.state !== "running") return null;
    return ctx;
  }

  function env(ctx, when, peak, attack, decay) {
    var g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, when);
    g.gain.exponentialRampToValueAtTime(peak, when + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, when + attack + decay);
    return g;
  }

  function noise(ctx, when, dur, offset) {
    var src = ctx.createBufferSource();
    src.buffer = A.getNoise();
    src.start(when, offset || Math.random() * 0.5, dur);
    return src;
  }

  L.sfx = {
    tick: function (k) {
      var ctx = ready();
      if (!ctx) return;
      var t = ctx.currentTime;
      var f = 880 * Math.pow(2, STEPS[Math.max(0, Math.min(9, k))] / 12);
      var o = ctx.createOscillator();
      o.type = "triangle";
      o.frequency.setValueAtTime(f, t);
      var g = env(ctx, t, 0.16 + k * 0.008, 0.003, 0.09);
      o.connect(g);
      g.connect(A.getMaster());
      o.start(t);
      o.stop(t + 0.12);
      // 반짝이는 윗소리
      var o2 = ctx.createOscillator();
      o2.type = "sine";
      o2.frequency.setValueAtTime(f * 2, t);
      var g2 = env(ctx, t, 0.05, 0.002, 0.05);
      o2.connect(g2);
      g2.connect(A.getMaster());
      o2.start(t);
      o2.stop(t + 0.08);
      // 스파크 "칙"
      var n = noise(ctx, t, 0.04);
      var hp = ctx.createBiquadFilter();
      hp.type = "highpass";
      hp.frequency.value = 5000;
      var ng = env(ctx, t, 0.07, 0.001, 0.03);
      n.connect(hp);
      hp.connect(ng);
      ng.connect(A.getMaster());
    },
    crackle: function () {
      var ctx = ready();
      if (!ctx) return;
      var t = ctx.currentTime + Math.random() * 0.01;
      var n = noise(ctx, t, 0.03);
      var bp = ctx.createBiquadFilter();
      bp.type = "bandpass";
      bp.frequency.value = 1800 + Math.random() * 2800;
      bp.Q.value = 2.5;
      var g = env(ctx, t, 0.05 + Math.random() * 0.07, 0.001, 0.015 + Math.random() * 0.02);
      n.connect(bp);
      bp.connect(g);
      g.connect(A.getMaster());
    },
    whoosh: function (power) {
      var ctx = ready();
      if (!ctx) return;
      var t = ctx.currentTime;
      var p = Math.max(0.5, Math.min(2, power || 1));
      // 화르륵: 노이즈가 낮은 데서 높은 데로 확 열림
      var n = noise(ctx, t, 0.55, 0.01);
      var lp = ctx.createBiquadFilter();
      lp.type = "lowpass";
      lp.Q.value = 1.2;
      lp.frequency.setValueAtTime(300, t);
      lp.frequency.exponentialRampToValueAtTime(4200, t + 0.12);
      lp.frequency.exponentialRampToValueAtTime(700, t + 0.5);
      var g = env(ctx, t, 0.28 * p, 0.03, 0.45);
      n.connect(lp);
      lp.connect(g);
      g.connect(A.getMaster());
      // 쿵: 충격파
      var o = ctx.createOscillator();
      o.type = "sine";
      o.frequency.setValueAtTime(110, t);
      o.frequency.exponentialRampToValueAtTime(42, t + 0.25);
      var og = env(ctx, t, 0.45 * p, 0.004, 0.28);
      o.connect(og);
      og.connect(A.getMaster());
      o.start(t);
      o.stop(t + 0.32);
    },
    // pat: [[초, 밝기0~1], ...] 네온 깜빡임 모양 그대로 "지직" 소리를 켰다 껐다
    neon: function (pat, vol) {
      var ctx = ready();
      if (!ctx || !pat || !pat.length) return;
      var t = ctx.currentTime;
      var v = vol || 0.05;
      var o = ctx.createOscillator();
      o.type = "sawtooth";
      o.frequency.value = 120;
      var bp = ctx.createBiquadFilter();
      bp.type = "bandpass";
      bp.frequency.value = 900;
      bp.Q.value = 0.8;
      var g = ctx.createGain();
      g.gain.setValueAtTime(0, t);
      var last = 0;
      for (var i = 0; i < pat.length; i++) {
        var at = t + pat[i][0];
        g.gain.setValueAtTime(pat[i][1] * v, at);
        // 켜지는 순간마다 "틱" 하는 전기 소리
        if (pat[i][1] > 0.5 && last <= 0.5) {
          var n = noise(ctx, at, 0.02);
          var ng = env(ctx, at, v * 2.2, 0.001, 0.015);
          n.connect(ng);
          ng.connect(A.getMaster());
        }
        last = pat[i][1];
      }
      var end = t + pat[pat.length - 1][0];
      g.gain.setValueAtTime(last * v, end);
      g.gain.linearRampToValueAtTime(0, end + 0.25);
      o.connect(bp);
      bp.connect(g);
      g.connect(A.getMaster());
      o.start(t);
      o.stop(end + 0.3);
    }
  };
})();
