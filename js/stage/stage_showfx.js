/**
 * 리듬게임 무대 조명 (stage_showfx) — 위(가로는 옆) 영상 칸 위에 얹는 박자 조명. play.html 전용
 * - 박자: 아래쪽 이퀄라이저 막대와 양옆 빛이 박마다 톡톡 (마디 첫 박은 더 크게)
 * - 판정: PERFECT 는 금빛, GREAT 는 하늘빛 조각이 아래에서 튀어 오름
 * - 콤보 10 / 25 / 50: 무대 조명 줄기가 1 → 2 → 3단계로 켜지고, 놓치면 꺼짐. 페이즈가 바뀌면 빛이 한 번 쓸고 지나감
 * - 영상 클립(video)보다 위에 있는 따로 된 캔버스라 어떤 곡 영상에도 그대로 얹힘. 글씨·판정판은 안 가림
 * - 가볍게: 화면 1배 해상도 · 흐림 효과 없음 · 조각 60개까지
 * stage_disc.js 뒤에 불러온다
 */
(function () {
  var L = window.GangsiLab, S = L && L.stage, P = S && S.play;
  if (!P || S.arena) return;
  var cv = document.createElement("canvas"), c = cv.getContext("2d");
  cv.style.cssText = "position:fixed;left:0;top:0;z-index:4;pointer-events:none;display:none;";
  document.body.appendChild(cv);
  var HUE = { 0: "150,120,255", 1: "110,210,255", 2: "255,90,130", 3: "255,200,80" };
  var bits = [], combo = 0, tier = 0, kick = 0, sweep = 2, phase = -1, last = 0, W = 0, H = 0, bars = [];

  function hit(g) {
    combo++; kick = 1;
    var n = g === "PERFECT" ? 9 : g === "GREAT" ? 5 : 0;
    for (var i = 0; i < n && bits.length < 60; i++) bits.push({ x: Math.random(), y: 1.02, vx: (Math.random() - 0.5) * 0.22, vy: -0.55 - Math.random() * 0.55, r: 2 + Math.random() * 3.5, a: Math.random() * 6, l: 0, gold: g === "PERFECT" });
  }
  var h0 = P.discHit, m0 = P.discMiss;
  if (h0) P.discHit = function (g) { hit(g); return h0.apply(P, arguments); };
  if (m0) P.discMiss = function () { combo = 0; return m0.apply(P, arguments); };

  function place() {
    var lay = P.lay(), v = P.view();
    if (!lay || !lay.dance) return false;
    var x = lay.dance.x, w = Math.round(lay.dance.w), h = Math.round(lay.dance.h || v[1]);
    if (w !== W || h !== H) { W = cv.width = w; H = cv.height = h; cv.style.width = w + "px"; cv.style.height = h + "px"; }
    cv.style.transform = "translate(" + x + "px,0)";
    return W > 0 && H > 0;
  }

  function beamAt(x0, ang, wd, a, rgb) { // 위에서 내려오는 조명 한 줄기
    var len = H * 1.15, x1 = x0 + Math.sin(ang) * len, y1 = Math.cos(ang) * len, g = c.createLinearGradient(x0, 0, x1, y1);
    g.addColorStop(0, "rgba(" + rgb + "," + a.toFixed(3) + ")"); g.addColorStop(1, "rgba(" + rgb + ",0)");
    c.fillStyle = g; c.beginPath(); c.moveTo(x0 - 3, 0); c.lineTo(x1 - wd, y1); c.lineTo(x1 + wd, y1); c.lineTo(x0 + 3, 0); c.fill();
  }

  function frame(now) {
    requestAnimationFrame(frame);
    var dt = Math.min(0.05, (now - last) / 1000); last = now;
    var m = P.mode(), on = m === "playing" || m === "paused";
    if (!on) { if (cv.style.display !== "none") { cv.style.display = "none"; combo = tier = 0; bits = []; phase = -1; sweep = 2; } return; }
    if (m === "paused" || !place()) return;
    cv.style.display = "block";
    c.clearRect(0, 0, W, H);
    var song = S.SONG, pos = (P.t() - song.firstBeatSec) * song.bpm / 60, f = pos - Math.floor(pos), one = ((Math.floor(pos) % (song.beatsPerBar || 4)) + 4) % (song.beatsPerBar || 4) === 0;
    var beat = pos < 0 ? 0 : Math.exp(-f * 5) * (one ? 1 : 0.65), sec = P.section(), ph = sec ? sec.phase || 0 : 0, rgb = HUE[ph] || HUE[0];
    if (ph !== phase) { if (phase >= 0 && ph) sweep = 0; phase = ph; }
    kick = Math.max(0, kick - dt * 4);
    var want = combo >= 50 ? 3 : combo >= 25 ? 2 : combo >= 10 ? 1 : 0;
    tier += (want - tier) * Math.min(1, dt * 4);

    // 양옆 빛
    var ew = W * 0.16, a = 0.1 + 0.22 * beat + 0.12 * kick, g = c.createLinearGradient(0, 0, ew, 0);
    g.addColorStop(0, "rgba(" + rgb + "," + a.toFixed(3) + ")"); g.addColorStop(1, "rgba(" + rgb + ",0)"); c.fillStyle = g; c.fillRect(0, 0, ew, H);
    g = c.createLinearGradient(W, 0, W - ew, 0);
    g.addColorStop(0, "rgba(" + rgb + "," + a.toFixed(3) + ")"); g.addColorStop(1, "rgba(" + rgb + ",0)"); c.fillStyle = g; c.fillRect(W - ew, 0, ew, H);
    // 콤보 조명 줄기
    for (var i = 0; i < 6; i++) {
      var pw = Math.max(0, Math.min(1, tier - Math.floor(i / 2)));
      if (pw < 0.02) continue;
      var sd = i % 2 ? 1 : -1, sway = Math.sin(pos * Math.PI / 4 + i * 0.9) * 0.28;
      beamAt(W * (0.5 + sd * (0.44 - Math.floor(i / 2) * 0.14)), sway - sd * 0.2, W * 0.07, pw * (0.13 + 0.15 * beat), i > 3 ? "255,214,110" : rgb);
    }
    // 이퀄라이저 (양 끝에서 가운데로 낮아짐)
    var n = 28, bw = W / n;
    for (i = 0; i < n; i++) {
      var edge = Math.abs(i - (n - 1) / 2) / (n / 2), t = (0.25 + 0.75 * Math.abs(Math.sin(i * 1.7 + pos * 1.9))) * (0.25 + beat * 0.9 + kick * 0.4) * (0.35 + edge * 0.65);
      bars[i] = Math.max(t, (bars[i] || 0) - dt * 2.2);
      c.fillStyle = "rgba(" + rgb + ",0.42)";
      var bh = bars[i] * H * 0.11; c.fillRect(i * bw + 1, H - bh, bw - 2, bh);
    }
    // 판정 조각 (작은 부적 종이)
    for (i = bits.length - 1; i >= 0; i--) {
      var b = bits[i]; b.l += dt; b.vy += 0.75 * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.a += dt * 7;
      if (b.l > 1.4 || b.y > 1.1) { bits.splice(i, 1); continue; }
      c.save(); c.translate(b.x * W, b.y * H); c.rotate(Math.sin(b.a) * 0.9); c.globalAlpha = Math.min(1, (1.4 - b.l) * 1.6);
      c.fillStyle = b.gold ? "#ffd457" : "#8fe8ff"; c.fillRect(-b.r, -b.r * 1.9, b.r * 2, b.r * 3.8);
      if (b.gold) { c.fillStyle = "#c62b22"; c.fillRect(-0.7, -b.r * 1.2, 1.4, b.r * 2.4); }
      c.restore();
    }
    // 페이즈가 바뀌는 순간: 비스듬한 빛이 한 번 지나감
    if (sweep < 1) {
      sweep += dt * 1.5; var sx = -W * 0.4 + sweep * W * 1.8, sg = c.createLinearGradient(sx - W * 0.22, 0, sx + W * 0.22, H * 0.25);
      sg.addColorStop(0, "rgba(255,255,255,0)"); sg.addColorStop(0.5, "rgba(255,244,210,0.5)"); sg.addColorStop(1, "rgba(255,255,255,0)"); c.fillStyle = sg; c.fillRect(0, 0, W, H);
    }
  }
  requestAnimationFrame(frame);
  S.showfx = { state: function () { return { combo: combo, tier: tier, bits: bits.length }; } };
})();
