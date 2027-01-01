// 소리: 소리 파일 없이 블러드(sound.wasm)가 셈해 준 물결을 그대로 틂
(function () {
  "use strict";
  const KIND = { swing: [0, 4, 0.34], punch: [1, 5, 0.85], kick: [2, 3, 1], smash: [3, 2, 1], axe: [4, 3, 0.8], hurt: [5, 3, 0.9], lift: [6, 2, 0.32], charge: [7, 1, 0.4], fall: [8, 3, 0.75], gong: [9, 1, 0.5], win: [10, 1, 0.7], lose: [11, 1, 0.7] };
  const S = { on: true, made: {}, ready: false, count: 0 };
  let ctx = null, out = null, turn = 0;
  try { S.on = localStorage.getItem("kg:snd") !== "0"; } catch (e) { /* 저장을 못 쓰는 곳 */ }

  S.make = function (ex) {
    if (ex.__wasm_call_ctors) ex.__wasm_call_ctors();
    const max = 48000 * 8, p = ex.blood_alloc(max * 4, 16) >>> 0;
    for (const name in KIND) {
      const [id, many] = KIND[name];
      S.made[name] = [];
      for (let i = 0; i < many; i++) {
        const n = ex.snd_make(id, i * 2 + 1, p, max);
        const a = new Float32Array(ex.memory.buffer, p, n * 2), l = new Float32Array(n), r = new Float32Array(n);
        for (let k = 0; k < n; k++) { l[k] = a[k * 2]; r[k] = a[k * 2 + 1]; }
        S.made[name].push([l, r]);
      }
    }
    S.ready = true;
  };
  S.wake = function () {
    if (!S.ready) return;
    if (!ctx) {
      const A = window.AudioContext || window.webkitAudioContext;
      if (!A) return;
      ctx = new A({ latencyHint: "interactive" });
      const c = ctx.createDynamicsCompressor();
      c.threshold.value = -12; c.ratio.value = 5; c.attack.value = 0.002; c.release.value = 0.12;
      out = ctx.createGain();
      out.connect(c); c.connect(ctx.destination);
      for (const name in S.made) S.made[name] = S.made[name].map(([l, r]) => {
        const b = ctx.createBuffer(2, l.length, 48000);
        b.copyToChannel(l, 0); b.copyToChannel(r, 1);
        return b;
      });
      S.set(S.on);
    }
    if (ctx.state !== "running") ctx.resume();
  };
  S.set = function (on) {
    S.on = on;
    if (out) out.gain.value = on ? 0.95 : 0;
    try { localStorage.setItem("kg:snd", on ? "1" : "0"); } catch (e) { /* 저장을 못 쓰는 곳 */ }
  };
  S.sleep = function () { if (ctx && ctx.state === "running") ctx.suspend(); };
  // 타격음은 앞의 20/1000초를 건너뛰어 맞는 순간에 바로 터지게 함
  S.play = function (name, vol, pan) {
    if (!ctx || !S.on || ctx.state !== "running") return;
    const many = S.made[name], src = ctx.createBufferSource(), g = ctx.createGain();
    src.buffer = many[turn++ % many.length];
    g.gain.value = KIND[name][2] * (vol || 1);
    src.connect(g);
    if (ctx.createStereoPanner) { const q = ctx.createStereoPanner(); q.pan.value = Math.max(-0.7, Math.min(0.7, pan || 0)); g.connect(q); q.connect(out); } else g.connect(out);
    src.start(0, name === "punch" || name === "kick" || name === "smash" || name === "hurt" ? 0.017 : 0);
    S.count++;
  };
  window.KGSound = S;
})();
