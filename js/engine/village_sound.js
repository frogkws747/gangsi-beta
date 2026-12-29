/**
 * 마을 소리 (village_sound) — 돌아다니는 동안의 발소리 + 그 동네의 소리 (악보처럼 적어 둔 것은 js/data/map_sounds.js, 소리는 sound_kit.js)
 * - 한 칸 걸을 때마다 밟은 바닥에 맞는 발소리 · 물 · 벼밭 · 공장은 가까울수록 크게, 왼쪽 오른쪽도 맞춰서 · 아침/점심/저녁/밤에 따라 다름
 * - 이야기할 때는 작게, 컷신 노래 · 곡 고르기 미리듣기 때는 비켜 줌. 다른 앱으로 가면 멈춤. 폰은 화면을 한 번 만져야 소리가 남
 * 크기: 설정의 「배경음 크기」 (main_bgm.js 의 bgmLevel)
 */
(function () {
  var M = window.Moshan, DATA = window.GangsiMapSounds, ui = document.getElementById("village-ui");
  var RD = M && M.engine && M.engine.mapRenderer;
  if (!RD || !DATA || !window.GangsiSounds || !ui || !M.engine.bgmLevel) return;
  var A = M.engine.audio, LOUD = 1.8, SLOT = { morning: "m", noon: "o", evening: "e", night: "n" };
  var ctx = null, gain = null, kit = null, vol = -1, here = "", beds = [], due = [], inDoor = {}, last = null, gone = 0, dark = false, count = { foot: 0, shot: 0, last: "" };

  function want() {
    if (window.GangsiOpening && window.GangsiOpening.isPlaying()) return 0; // 시작 이야기가 나오는 동안
    if (ui.classList.contains("hidden") || A.isMuted() || (M.state && M.state.muted)) return 0;
    var sel = document.querySelector(".song-select"), CF = M.engine.cutFx && M.engine.cutFx.state(), Q = M.engine.petQuest;
    if (sel && !sel.classList.contains("hidden")) return 0;
    if (CF && CF.playing && CF.vol > 0) return 0;
    return LOUD * M.engine.bgmLevel.gain() * (Q && Q.talking() ? 0.5 : 1);
  }
  // 이단에게서 가장 가까운 곳까지의 거리 → 크기(0~1) · 좌우
  function hear(o, x, y) {
    if (!o.at) return { v: 1, p: null };
    var best = 1e9, dx = 0;
    o.at.forEach(function (q) { var a = q[0] - x, b = q[1] - y, d = Math.sqrt(a * a + b * b); if (d < best) { best = d; dx = a; } });
    var k = Math.max(0, 1 - best / o.r); return { v: k * k * (3 - 2 * k), p: dx / 7 };
  }
  function clear() { beds.forEach(function (b) { if (b.n) { b.n.set(0, 0, 0.15); setTimeout(function (n) { n.stop(); }, 900, b.n); } }); beds = []; due = []; }
  function enter(id) {
    clear(); here = id; inDoor = {};
    var d = DATA[id]; if (!d) return;
    beds = d.beds.map(function (o) { return { o: o, n: null, quiet: 0 }; });
    due = d.shots.map(function (o) { return { o: o, t: ctx.currentTime + Math.random() * o.gap[1] * 0.7 + 0.6 }; });
  }
  function tick() {
    if (document.hidden) return;
    var v = want(), now;
    if (!ctx) { if (!v) return; ctx = A.getContext(); if (!ctx) return; gain = ctx.createGain(); gain.gain.value = 0; gain.connect(ctx.destination); kit = window.GangsiSounds(ctx, gain); }
    if (v && ctx.state !== "running") { ctx.resume().catch(function () {}); return; } // 아직 소리를 못 내는 동안은 기다림
    now = ctx.currentTime;
    if (v !== vol) { gain.gain.cancelScheduledValues(now); gain.gain.setTargetAtTime(v, now, 0.2); vol = v; }
    if (!v) { if (here && ++gone > 7) { clear(); here = ""; } return; }
    gone = 0;
    var inf = RD.getInfo(), MT = M.engine.mapTime, tm = SLOT[MT ? MT.slot() : "noon"],  x = inf.px / 85 - 0.5, y = inf.py / 85 - 0.62; // [칸, 줄] 로 (px·py 는 발 밑 점)
    if (inf.mapId !== here) enter(inf.mapId);
    dark = tm === "n";
    beds.forEach(function (b) {
      var h = hear(b.o, x, y), on = !b.o.t || b.o.t.indexOf(tm) >= 0, g = on ? b.o.v * h.v : 0;
      if (g > 0.01 && !b.n) b.n = kit.bed(b.o.k);
      if (!b.n) return;
      b.n.set(g, h.p || 0); b.quiet = g > 0.01 ? 0 : b.quiet + 1;
      if (b.quiet > 10) { b.n.stop(); b.n = null; b.quiet = 0; } // 안 들리는 소리는 꺼서 폰을 쉬게 함
    });
    due.forEach(function (s) {
      if (now < s.t) return;
      s.t = now + s.o.gap[0] + Math.random() * (s.o.gap[1] - s.o.gap[0]);
      if (s.o.t && s.o.t.indexOf(tm) < 0) return;
      var h = hear(s.o, x, y); if (h.v < 0.04) return;
      kit.shot(s.o.k, s.o.v * h.v * (0.75 + Math.random() * 0.25), h.p == null ? Math.random() * 1.6 - 0.8 : h.p); count.shot++; count.last = s.o.k;
    });
    ((DATA[here] || {}).doors || []).forEach(function (o, i) {
      var a = o.at[0] - x, b = o.at[1] - y, near = Math.sqrt(a * a + b * b) < o.r;
      if (near && !inDoor[i]) { kit.shot(o.k, o.v, a / 7); count.last = o.k; }
      if (near) inDoor[i] = now; else if (now - inDoor[i] > 6) inDoor[i] = 0; // 문 앞을 서성여도 한 번만
    });
  }
  // 한 칸(85픽셀) 갈 때마다 한 걸음
  function feet() {
    var i = RD.getInfo(), g;
    if (!last || last.id !== i.mapId) { last = { id: i.mapId, x: i.px, y: i.py, d: 45 }; return; }
    var d = Math.abs(i.px - last.x) + Math.abs(i.py - last.y); last.x = i.px; last.y = i.py;
    if (!i.moving && !d) { last.d = 45; return; }
    if (d > 130) return; // 건너뛰어 옮겨진 것
    last.d += d;
    if (last.d < 85) return;
    last.d -= 85;
    if (!kit || !vol || ctx.state !== "running") return;
    g = ((DATA[i.mapId] || {}).ground || [])[Math.floor(i.py / 85)]; g = g ? g.charAt(Math.floor(i.px / 85)) : "";
    kit.foot(g && g !== "." ? g : "d", 1, dark); count.foot++; count.ground = g;
  }
  var base = RD.render;
  RD.render = function (c, dt) { base(c, dt); if (kit) feet(); };
  function wake() { A.unlock(); tick(); }
  window.addEventListener("pointerup", wake, { capture: true, passive: true });
  window.addEventListener("keydown", wake, true);
  window.setInterval(tick, 200);
  document.addEventListener("visibilitychange", function () { if (document.hidden) { if (ctx) { clear(); here = ""; vol = -1; gain.gain.cancelScheduledValues(0); gain.gain.value = 0; } } else tick(); });

  M.engine.villageSound = { refresh: tick, state: function () { return { map: here, vol: vol, beds: beds.filter(function (b) { return b.n; }).map(function (b) { return b.o.k; }).join(), foot: count.foot, ground: count.ground, shots: count.shot, last: count.last }; } };
})();
