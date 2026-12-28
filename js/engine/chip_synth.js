/**
 * 8비트 악기 (chip_synth) — 옛 게임기처럼 소리 네 개만: 네모파 둘(가락 · 화음) · 세모파(저음) · 잡음(북). Web Audio 로 그때그때 만듦
 * var p = GangsiChip.player(ctx, dest) · p.play(악보, 몇 칸째부터) · p.stop(몇 초 동안 줄이며) · p.step() 지금 칸 · p.mute(소리 번호, 끔)
 * 악보 모양은 js/data/village_tunes.js
 */
(function () {
  var N = { C: 0, "C#": 1, D: 2, "D#": 3, Eb: 3, E: 4, F: 5, "F#": 6, G: 7, "G#": 8, Ab: 8, A: 9, Bb: 10, B: 11 };
  function num(n) { var m = /^([A-G][#b]?)(\d)$/.exec(n); return N[m[1]] + 12 * (+m[2] + 1); }
  function hz(m) { return 440 * Math.pow(2, (m - 69) / 12); }
  function chord(c) { var m = /^([A-G][#b]?)(m?)$/.exec(c); return [0, m[2] ? 3 : 4, 7].map(function (x) { return (N[m[1]] + x) % 12; }); }
  function under(m, c) { for (var k = m - 3; k > m - 13; k--) if (c.indexOf(k % 12) >= 0) return k; return m - 12; } // 가락 바로 아래의 화음 소리

  // 악보 → 칸마다 낼 소리 목록
  function build(s) {
    var out = [], bar = 0;
    function put(i, o) { (out[i] = out[i] || []).push(o); }
    s.form.split("").forEach(function (sec, part) {
      var P = s[sec], chs = P.ch.split(" ");
      P.lead.forEach(function (line, b) {
        var at = bar * 16, p = 0, c = chord(chs[b]), fill = s.fill !== false && b === P.lead.length - 1, i, x;
        line.split(" ").forEach(function (t) {
          var q = t.split("."), n = +q[1], m;
          if (q[0] !== "-") {
            m = num(q[0]);
            put(at + p, { ch: 0, f: hz(m), len: n * 0.9, v: 0.16, vib: n >= 4 });
            if (P.h) put(at + p, { ch: 1, f: hz(under(m, c)), len: n * 0.9, v: 0.085 });
            else if (s.echo) put(at + p + 3, { ch: 0, f: hz(m), len: Math.min(2, n) * 0.8, v: 0.045 }); // 메아리
          }
          p += n;
        });
        if (p !== 16) throw new Error(s.name + " " + sec + (b + 1) + "마디 길이 " + p);
        if (!P.h && (part > 0 || s.arp === 1)) for (i = 0; i < 16; i += s.arp) { // 화음을 빠르게 굴림
          x = i / s.arp; put(at + i, { ch: 1, f: hz(60 + c[x % 3] + (x % 6 > 2 ? 12 : 0)), len: s.arp * 0.8, v: s.arp === 1 ? 0.045 : 0.07 });
        }
        for (i = 0; i < 16; i++) {
          x = s.bass.charAt(i); if (x !== ".") put(at + i, { ch: 2, f: hz(36 + c[0] + (x === "X" ? 12 : 0)), len: s.bass.charAt(i + 1) === "." ? 1.7 : 0.85, v: 0.32 });
          if (fill && i >= 10) { if (i % 2 === 0 || i > 12) put(at + i, { ch: 3, d: "t", f: 260 - (i - 10) * 26, v: 0.34 }); if (i > 11) put(at + i, { ch: 3, d: "s", v: 0.1 + (i - 12) * 0.03 }); continue; } // 여덟 마디 끝: 북을 굴려 다음으로
          if (s.kick.charAt(i) === "x") put(at + i, { ch: 3, d: "k", v: 0.46 });
          if (s.snare.charAt(i) === "x") put(at + i, { ch: 3, d: "s", v: 0.22 });
          if (s.hat.charAt(i) === "x") put(at + i, { ch: 3, d: "h", v: i % 4 ? 0.04 : 0.065 });
        }
        bar++;
      });
    });
    var L = bar * 16, k;
    for (k = L; k < out.length; k++) if (out[k]) out[k].forEach(function (o) { put(k - L, o); }); // 끝을 넘은 메아리는 처음으로 → 이어짐이 안 보임
    out.length = L; return out;
  }

  function kit(ac) {
    var waves = {}, buf = ac.createBuffer(1, ac.sampleRate, ac.sampleRate), d = buf.getChannelData(0), r = 1, i;
    for (i = 0; i < d.length; i++) { if (i % 3 === 0) r = (r >> 1) | (((r ^ (r >> 1)) & 1) << 14); d[i] = r & 1 ? 1 : -1; } // 옛 게임기식 잡음
    return { noise: buf, pulse: function (w) { // 네모파 (w = 폭, 소리 빛깔)
      if (waves[w]) return waves[w];
      var re = new Float32Array(40), im = new Float32Array(40), k, a;
      for (k = 1; k < 40; k++) { a = 2 * Math.PI * k * w; re[k] = 2 * Math.sin(a) / (k * Math.PI); im[k] = 2 * (1 - Math.cos(a)) / (k * Math.PI); }
      return (waves[w] = ac.createPeriodicWave(re, im));
    } };
  }
  function note(ac, K, out, s, o, t, st) {
    var g = ac.createGain(), src, len = 0.13, k;
    g.connect(out[o.ch]);
    if (o.ch < 3) {
      src = ac.createOscillator(); len = o.len * st;
      if (o.ch === 2) src.type = "triangle"; else src.setPeriodicWave(K.pulse(o.ch ? 0.5 : s.duty));
      src.frequency.setValueAtTime(o.f, t);
      if (o.vib) for (k = 0; t + 0.16 + k * 0.045 < t + len; k++) src.frequency.setValueAtTime(o.f * (k % 2 ? 1.006 : 0.994), t + 0.16 + k * 0.045); // 긴 음은 떨림
      var end = o.ch < 2 ? o.v * 0.62 : o.v;
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(o.v, t + 0.004);
      if (o.ch < 2) g.gain.linearRampToValueAtTime(end, t + Math.min(0.09, len * 0.6));
      g.gain.setValueAtTime(end, t + Math.max(0.01, len - 0.012)); g.gain.linearRampToValueAtTime(0, t + Math.max(0.02, len));
      src.connect(g); src.start(t); src.stop(t + Math.max(0.03, len) + 0.01); return;
    }
    if (o.d === "k" || o.d === "t") { src = ac.createOscillator(); src.type = "triangle"; src.frequency.setValueAtTime(o.f || 190, t); src.frequency.exponentialRampToValueAtTime(o.f ? o.f * 0.45 : 42, t + 0.11); }
    else { src = ac.createBufferSource(); src.buffer = K.noise; src.playbackRate.value = o.d === "s" ? 0.75 : 2.6; if (o.d === "h") len = 0.035; }
    g.gain.setValueAtTime(o.v, t); g.gain.exponentialRampToValueAtTime(0.001, t + len);
    src.connect(g); if (src.buffer) src.start(t, (t * 7.3) % 0.8); else src.start(t); src.stop(t + len + 0.01);
  }
  function mixer(ac, dest) { // 오래 들어도 귀가 안 아프게 높은 소리를 살짝 깎음
    var f = ac.createBiquadFilter(); f.type = "lowpass"; f.frequency.value = 5600; f.Q.value = 0.3; f.connect(dest);
    return [0, 1, 2, 3].map(function () { var g = ac.createGain(); g.connect(f); return g; });
  }
  function when(s, i, st) { return i * st + (i % 2 ? (s.swing || 0) * st : 0); }

  window.GangsiChip = {
    build: build,
    player: function (ac, dest) {
      var K = kit(ac), out = mixer(ac, dest), cur = null, timer = 0, AHEAD = 0.7; // 지도가 바뀌며 잠깐 멈칫해도 안 끊기게 0.7초 앞까지 미리
      function fill() {
        var c = cur; if (!c) return;
        while (c.t0 + c.i * c.st < ac.currentTime + AHEAD) {
          var t = c.t0 + when(c.s, c.i, c.st);
          if (t > ac.currentTime - 0.03) (c.steps[c.i % c.steps.length] || []).forEach(function (o) { note(ac, K, c.bus, c.s, o, Math.max(t, ac.currentTime), c.st); });
          c.i++;
        }
      }
      return {
        play: function (s, from) {
          this.stop(0.05);
          var st = 60 / s.bpm / 4, i = Math.max(0, Math.floor(from || 0));
          cur = { s: s, st: st, steps: build(s), i: i, t0: ac.currentTime + 0.1 - i * st, bus: out.map(function (o) { var g = ac.createGain(); g.connect(o); return g; }) };
          fill(); timer = setInterval(fill, 120);
        },
        stop: function (sec) {
          clearInterval(timer); var c = cur; cur = null; if (!c) return;
          sec = Math.min(sec || 0.05, AHEAD); // 미리 넣어 둔 소리까지만
          c.bus.forEach(function (g) { g.gain.setValueAtTime(1, ac.currentTime); g.gain.linearRampToValueAtTime(0, ac.currentTime + sec); });
          setTimeout(function () { c.bus.forEach(function (g) { g.disconnect(); }); }, sec * 1000 + 200);
        },
        step: function () { return cur ? Math.max(0, (ac.currentTime - cur.t0) / cur.st) % cur.steps.length : -1; },
        steps: function () { return cur && cur.steps; },
        mute: function (c, on) { out[c].gain.setTargetAtTime(on ? 0 : 1, ac.currentTime, 0.01); }
      };
    },
    render: function (s, rate) { // 확인용: 한 바퀴를 통째로 뽑음
      var st = 60 / s.bpm / 4, steps = build(s), ac = new OfflineAudioContext(1, Math.ceil((steps.length * st + 0.5) * rate), rate), K = kit(ac), out = mixer(ac, ac.destination);
      steps.forEach(function (l, i) { (l || []).forEach(function (o) { note(ac, K, out, s, o, when(s, i, st), st); }); });
      return ac.startRendering();
    }
  };
})();
