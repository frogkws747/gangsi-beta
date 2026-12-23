/**
 * 손맛 실험실 — 오디오 (lab v1)
 * - 박자 기준은 오직 AudioContext.currentTime. setInterval 은 "미리 예약"만 하고 박자를 정하지 않습니다.
 * - 효과음(딸깍·착·스윽·미스)은 파일 없이 Web Audio 로 합성합니다.
 */
(function () {
  var L = window.GangsiLab;
  var ctx = null;
  var master = null;
  var noiseBuf = null;
  var running = false;
  var startTime = 0;
  var beatSec = 0.6;
  var nextBeatIdx = 0;
  var timer = null;
  var brushGain = null;
  var brushFilter = null;

  var LOOKAHEAD_SEC = 0.12;
  var TICK_MS = 25;

  function ensure() {
    if (!ctx) {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC({ latencyHint: "interactive" });
      master = ctx.createGain();
      master.gain.value = 0.9;
      master.connect(ctx.destination);
      noiseBuf = ctx.createBuffer(1, Math.floor(ctx.sampleRate * 1.0), ctx.sampleRate);
      var data = noiseBuf.getChannelData(0);
      for (var i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    }
    if (ctx.state === "suspended") ctx.resume();
    return ctx;
  }

  function envGain(when, peak, attack, decay) {
    var g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, when);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0002, peak), when + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, when + attack + decay);
    return g;
  }

  function noiseSource(when, dur) {
    var src = ctx.createBufferSource();
    src.buffer = noiseBuf;
    src.start(when, Math.random() * 0.5);
    src.stop(when + dur);
    return src;
  }

  // 메트로놈 "딸깍" — 마디 첫 박은 조금 높게
  function click(when, accent) {
    var osc = ctx.createOscillator();
    osc.type = "square";
    osc.frequency.setValueAtTime(accent ? 1900 : 1350, when);
    var g = envGain(when, accent ? 0.22 : 0.14, 0.002, 0.035);
    osc.connect(g);
    g.connect(master);
    osc.start(when);
    osc.stop(when + 0.06);

    var n = noiseSource(when, 0.03);
    var hp = ctx.createBiquadFilter();
    hp.type = "highpass";
    hp.frequency.value = 3500;
    var ng = envGain(when, 0.18, 0.001, 0.02);
    n.connect(hp);
    hp.connect(ng);
    ng.connect(master);
  }

  function schedule() {
    if (!running || !ctx) return;
    var ahead = ctx.currentTime + LOOKAHEAD_SEC;
    while (startTime + nextBeatIdx * beatSec < ahead) {
      var t = startTime + nextBeatIdx * beatSec;
      if (t >= ctx.currentTime - 0.005) click(t, nextBeatIdx % 4 === 0);
      nextBeatIdx++;
    }
  }

  function ensureBrush() {
    if (brushGain || !ensure()) return;
    var src = ctx.createBufferSource();
    src.buffer = noiseBuf;
    src.loop = true;
    brushFilter = ctx.createBiquadFilter();
    brushFilter.type = "bandpass";
    brushFilter.frequency.value = 900;
    brushFilter.Q.value = 0.9;
    brushGain = ctx.createGain();
    brushGain.gain.value = 0;
    src.connect(brushFilter);
    brushFilter.connect(brushGain);
    brushGain.connect(master);
    src.start();
  }

  L.audio = {
    // 본 게임처럼 이미 AudioContext 가 있으면 그걸 같이 쓴다(컨텍스트 2개 방지)
    attachContext: function (extCtx) {
      if (!extCtx || ctx === extCtx) return;
      ctx = extCtx;
      master = ctx.createGain();
      master.gain.value = 0.9;
      master.connect(ctx.destination);
      noiseBuf = ctx.createBuffer(1, Math.floor(ctx.sampleRate * 1.0), ctx.sampleRate);
      var data = noiseBuf.getChannelData(0);
      for (var i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
      brushGain = null;
      brushFilter = null;
      ensureBrush();
    },
    // 음소거 등으로 전체 볼륨 조절(0~1)
    setVolume: function (v) {
      if (master) master.gain.value = 0.9 * v;
    },
    unlock: function () {
      ensure();
      ensureBrush();
    },
    // 3페이즈 시험판이 같은 AudioContext 로 곡을 틀도록 공유
    getContext: function () {
      return ensure();
    },
    // 추가 효과음(lab_sfx.js)이 같은 출력·노이즈를 쓰도록 공유
    getMaster: function () {
      ensure();
      return master;
    },
    getNoise: function () {
      ensure();
      return noiseBuf;
    },
    isRunning: function () {
      return running;
    },
    now: function () {
      return ctx ? ctx.currentTime : 0;
    },
    // 포인터 이벤트가 실제로 일어난 순간을 오디오 시계로 환산 (이벤트 처리 지연만큼 되돌림)
    eventTime: function (e) {
      if (!ctx) return 0;
      var lag = 0;
      if (e && typeof e.timeStamp === "number" && window.performance) {
        lag = (performance.now() - e.timeStamp) / 1000;
        if (!(lag >= 0 && lag < 0.25)) lag = 0;
      }
      return ctx.currentTime - lag;
    },
    start: function (bpm) {
      if (!ensure()) return false;
      ensureBrush();
      beatSec = 60 / bpm;
      startTime = ctx.currentTime + 0.15;
      nextBeatIdx = 0;
      running = true;
      if (timer) clearInterval(timer);
      timer = setInterval(schedule, TICK_MS);
      schedule();
      return true;
    },
    stop: function () {
      running = false;
      if (timer) clearInterval(timer);
      timer = null;
    },
    getBeatSec: function () {
      return beatSec;
    },
    // 오디오 시각 t 의 박자 위치(소수). 0 = 첫 박
    beatPos: function (t) {
      return (t - startTime) / beatSec;
    },
    beatTime: function (idx) {
      return startTime + idx * beatSec;
    },

    // "착" — strength 0~2 (등급·콤보가 높을수록 묵직)
    playChak: function (strength, perfect) {
      if (!ensure()) return;
      var t = ctx.currentTime + 0.002;
      var s = L.clamp(strength, 0.3, 2);
      var n = noiseSource(t, 0.12);
      var bp = ctx.createBiquadFilter();
      bp.type = "bandpass";
      bp.frequency.value = perfect ? 2600 : 2000;
      bp.Q.value = 1.1;
      var ng = envGain(t, 0.5 * s, 0.002, 0.075);
      n.connect(bp);
      bp.connect(ng);
      ng.connect(master);

      var osc = ctx.createOscillator();
      osc.type = "sine";
      osc.frequency.setValueAtTime(150, t);
      osc.frequency.exponentialRampToValueAtTime(48, t + 0.13);
      var og = envGain(t, 0.45 * s, 0.003, 0.14);
      osc.connect(og);
      og.connect(master);
      osc.start(t);
      osc.stop(t + 0.2);

      if (perfect) {
        var bell = ctx.createOscillator();
        bell.type = "triangle";
        bell.frequency.setValueAtTime(2640, t);
        var bg = envGain(t, 0.08 * s, 0.002, 0.22);
        bell.connect(bg);
        bg.connect(master);
        bell.start(t);
        bell.stop(t + 0.3);
      }
    },

    playMiss: function () {
      if (!ensure()) return;
      var t = ctx.currentTime + 0.002;
      var osc = ctx.createOscillator();
      osc.type = "sawtooth";
      osc.frequency.setValueAtTime(140, t);
      osc.frequency.exponentialRampToValueAtTime(60, t + 0.22);
      var lp = ctx.createBiquadFilter();
      lp.type = "lowpass";
      lp.frequency.value = 500;
      var g = envGain(t, 0.22, 0.005, 0.22);
      osc.connect(lp);
      lp.connect(g);
      g.connect(master);
      osc.start(t);
      osc.stop(t + 0.3);
    },

    // 지연 보정 측정 완료 같은 알림음
    playDing: function () {
      if (!ensure()) return;
      var t = ctx.currentTime + 0.002;
      [1320, 1760].forEach(function (f, i) {
        var o = ctx.createOscillator();
        o.type = "sine";
        o.frequency.value = f;
        var g = envGain(t + i * 0.09, 0.15, 0.004, 0.25);
        o.connect(g);
        g.connect(master);
        o.start(t + i * 0.09);
        o.stop(t + i * 0.09 + 0.35);
      });
    },

    // 붓질 "스윽" — 손가락 속도(논리 px/초)에 따라 크기와 음색이 커짐. 0 이면 조용히
    setBrushSpeed: function (speed) {
      if (!brushGain || !ctx) return;
      var now = ctx.currentTime;
      var k = L.clamp(speed / 1800, 0, 1);
      var vol = k <= 0 ? 0 : Math.pow(k, 1.1) * 0.55;
      brushGain.gain.setTargetAtTime(vol, now, speed <= 0 ? 0.05 : 0.025);
      brushFilter.frequency.setTargetAtTime(500 + k * 3200, now, 0.03);
    }
  };
})();
