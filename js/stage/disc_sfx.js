/**
 * 태극 원반 효과음 (disc_sfx) — Web Audio 로 코드 합성 (소리 파일 없음)
 * 쓰기: var sfx = GangsiDiscSfx.create(function () { return 오디오컨텍스트; });
 *   sfx.hit(grade, colorIndex)  누름: 북 울림(쿵) + 딱 소리 + 색마다 다른 음 (PERFECT 는 반짝이는 윗소리까지)
 *   sfx.step(i, strong)         보너스 한 칸: 종소리, 칸마다 음이 올라감 (정박은 더 크게)
 *   sfx.finish()                보너스 완성: 징 + 쓸어올리는 화음
 *   sfx.miss()                  빗나감: 둔탁한 퍽 + 낮게 떨리는 소리
 *   sfx.cut(kind, delay, i)      박자 컷 연출(stage_cutfx.js) 소리를 delay 초 뒤 제 박자에: tang(탕) · pop(쾅) · rise(슈우욱) · slam(쾅!!)
 */
(function () {
  var PENTA = [523.25, 587.33, 659.25, 783.99, 880, 1046.5, 1174.66, 1318.5, 1567.98, 1760]; // 도레미솔라 (두 옥타브)

  function create(getCtx) {
    var noise = null, master = null;

    function ctx() {
      var c = getCtx && getCtx();
      if (!c) return null;
      if (!master || master.context !== c) {
        master = c.createGain(); master.gain.value = 0.7;
        var comp = c.createDynamicsCompressor(); // 여러 소리가 겹쳐도 찢어지지 않게
        comp.threshold.value = -14; comp.ratio.value = 6;
        master.connect(comp); comp.connect(c.destination);
        noise = c.createBuffer(1, c.sampleRate * 0.5, c.sampleRate);
        var d = noise.getChannelData(0);
        for (var i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      }
      return c;
    }
    function env(c, g, t, a, peak, dec) { // 빠르게 올라갔다 지수로 사라짐
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(peak, t + a);
      g.gain.exponentialRampToValueAtTime(0.0001, t + a + dec);
    }
    function tone(c, type, f0, f1, t, a, peak, dec, dest) {
      var o = c.createOscillator(), g = c.createGain();
      o.type = type; o.frequency.setValueAtTime(f0, t);
      if (f1) o.frequency.exponentialRampToValueAtTime(f1, t + a + dec);
      env(c, g, t, a, peak, dec);
      o.connect(g); g.connect(dest || master);
      o.start(t); o.stop(t + a + dec + 0.05);
    }
    function hiss(c, t, dur, peak, type, freq, q) { // 걸러낸 잡음 (딱 · 쉭)
      var s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
      s.buffer = noise; f.type = type; f.frequency.value = freq; f.Q.value = q || 0.8;
      env(c, g, t, 0.002, peak, dur);
      s.connect(f); f.connect(g); g.connect(master);
      s.start(t); s.stop(t + dur + 0.05);
    }

    function hit(grade, ci) {
      var c = ctx(); if (!c) return;
      var t = c.currentTime + 0.005, f = PENTA[(ci || 0) % 5 + 2];
      tone(c, "sine", 190, 52, t, 0.003, 0.9, 0.16);            // 쿵 (북 몸통)
      hiss(c, t, 0.035, 0.5, "highpass", 2500);                   // 딱 (북채)
      tone(c, "triangle", f, 0, t, 0.004, 0.32, 0.28);            // 색마다 다른 음
      tone(c, "sine", f * 2, 0, t, 0.004, 0.12, 0.2);
      if (grade === "PERFECT") {                                  // 반짝이는 윗소리
        tone(c, "sine", f * 3, 0, t + 0.03, 0.004, 0.14, 0.35);
        tone(c, "sine", f * 4.01, 0, t + 0.06, 0.004, 0.1, 0.4);
        hiss(c, t + 0.01, 0.25, 0.12, "bandpass", 9000, 2);
      }
    }
    function step(i, strong) {
      var c = ctx(); if (!c) return;
      var t = c.currentTime + 0.005, f = PENTA[Math.min(PENTA.length - 1, i + 1)];
      tone(c, "sine", f, 0, t, 0.003, strong ? 0.4 : 0.26, 0.5);          // 종 바탕음
      tone(c, "sine", f * 2.76, 0, t, 0.003, strong ? 0.14 : 0.08, 0.25); // 종 쇳소리 (어긋난 배음)
      tone(c, "sine", f * 5.4, 0, t, 0.002, 0.05, 0.12);
      if (strong) tone(c, "sine", 150, 60, t, 0.003, 0.6, 0.12);           // 정박엔 쿵
      hiss(c, t, 0.05, strong ? 0.25 : 0.15, "highpass", 4000);
    }
    function finish() {
      var c = ctx(); if (!c) return;
      var t = c.currentTime + 0.005;
      tone(c, "sine", 98, 92, t, 0.01, 0.6, 1.6);           // 징
      tone(c, "sine", 98 * 2.02, 0, t, 0.01, 0.25, 1.2);
      tone(c, "sine", 98 * 3.1, 0, t, 0.01, 0.12, 0.9);
      tone(c, "sine", 200, 45, t, 0.003, 0.9, 0.3);          // 쾅
      hiss(c, t, 0.6, 0.35, "bandpass", 3000, 0.6);          // 쉭
      [0, 2, 4, 5, 7].forEach(function (n, k) { tone(c, "triangle", PENTA[n], 0, t + 0.05 + k * 0.045, 0.004, 0.2, 0.6); }); // 쓸어올리는 화음
    }
    function miss() {
      var c = ctx(); if (!c) return;
      var t = c.currentTime + 0.005;
      tone(c, "sine", 110, 48, t, 0.004, 0.55, 0.18);         // 둔탁한 퍽
      hiss(c, t, 0.12, 0.3, "lowpass", 600);
      tone(c, "square", 92, 80, t + 0.02, 0.005, 0.06, 0.22); // 낮게 떨림
    }

    function zap(strong) { // 번개가 벽에 부딪힘: 찌직 + 쾅
      var c = ctx(); if (!c) return;
      var t = c.currentTime + 0.005;
      tone(c, "sawtooth", 1400, 90, t, 0.002, strong ? 0.2 : 0.14, 0.11);
      hiss(c, t, 0.07, strong ? 0.5 : 0.35, "highpass", 3200); hiss(c, t + 0.045, 0.05, 0.25, "bandpass", 5200, 2);
      tone(c, "sine", 170, 46, t, 0.003, strong ? 0.75 : 0.5, 0.16);
    }

    function cut(kind, delay, i) {
      var c = ctx(); if (!c) return;
      var t = c.currentTime + Math.max(0.003, delay);
      if (kind === "tang") {          // 탕: 짧고 마른 소리, 칸마다 조금씩 높아짐
        hiss(c, t, 0.08, 0.75, "bandpass", 1500 + 350 * i, 0.9); hiss(c, t, 0.02, 0.5, "highpass", 5000);
        tone(c, "triangle", 300 + 45 * i, 95, t, 0.002, 0.7, 0.09);
      } else if (kind === "pop") {    // 쾅: 가운데 사진
        tone(c, "sine", 210, 48, t, 0.002, 0.95, 0.24); hiss(c, t, 0.14, 0.7, "bandpass", 1900, 0.6);
      } else if (kind === "rise") {   // 슈우욱: i 초 동안 점점 커지고 높아짐
        var s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
        s.buffer = noise; s.loop = true; f.type = "bandpass"; f.Q.value = 1.4;
        f.frequency.setValueAtTime(350, t); f.frequency.exponentialRampToValueAtTime(5200, t + i);
        g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.38, t + i); g.gain.linearRampToValueAtTime(0.0001, t + i + 0.02);
        s.connect(f); f.connect(g); g.connect(master); s.start(t); s.stop(t + i + 0.05);
      } else {                        // 쾅!!: 낮은 울림 + 쇳소리 + 부서지는 잡음
        tone(c, "sine", 160, 34, t, 0.002, 0.95, 0.42); tone(c, "sawtooth", 420, 60, t, 0.002, 0.16, 0.12);
        hiss(c, t, 0.32, 0.45, "bandpass", 2400, 0.5); hiss(c, t, 0.04, 0.45, "highpass", 4200);
        tone(c, "sine", 1180, 0, t, 0.002, 0.07, 0.5); tone(c, "sine", 1770, 0, t, 0.002, 0.04, 0.4);
      }
    }

    return { cut: cut, zap: zap, hit: hit, step: step, finish: finish, miss: miss };
  }

  window.GangsiDiscSfx = { create: create };
})();
