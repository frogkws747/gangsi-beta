/**
 * 인형 줄 (disc_strings) — 각시탈 인형귀의 금색 스킬
 * - 금색 원반을 탭하면 5박자 동안 판 위 모든 혼구슬에 붉은 실이 묶임 (disc_game.js 가 부름)
 * - 그동안 아무 구슬이나 탭하면, 그 탭의 판정(PERFECT · GREAT · GOOD) 그대로 나머지 구슬이 한꺼번에 다 터짐
 * - 묶을 구슬이 모자라지 않게 박자마다 FILL 개까지 구슬을 더 채움 (펫 레벨로 더 뜨는 구슬은 여기에 더해짐)
 * 쓰기: var s = GangsiDiscStrings.create(); s.start(지금 박, mul) · s.on(지금 박) · s.snap() · s.draw(ctx, 판, 구슬들, 지금 박, 지난 초)
 *       GangsiDiscStrings.preview(ctx, 초) = 동료 정보창 미리보기 (200×200)
 */
(function () {
  var BEATS = 5, FILL = 3, RED = "255,70,60", GOLD = "255,214,110";

  function thread(ctx, x0, y0, x1, y1, sway, rgb, a, w) {
    ctx.beginPath(); ctx.moveTo(x0, y0);
    ctx.quadraticCurveTo((x0 + x1) / 2 + sway, (y0 + y1) / 2, x1, y1);
    ctx.strokeStyle = "rgba(" + rgb + "," + (0.22 * a).toFixed(3) + ")"; ctx.lineWidth = w * 4; ctx.stroke();
    ctx.strokeStyle = "rgba(" + rgb + "," + a.toFixed(3) + ")"; ctx.lineWidth = w; ctx.stroke();
  }
  // 인형을 움직이는 십자 막대
  function bar(ctx, x, y, s, tilt) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(tilt); ctx.lineCap = "round";
    [["#3a2210", s * 0.3], ["#c08a4a", s * 0.18]].forEach(function (k) {
      ctx.strokeStyle = k[0]; ctx.lineWidth = k[1];
      ctx.beginPath(); ctx.moveTo(-s, 0); ctx.lineTo(s, 0); ctx.moveTo(0, -s * 0.35); ctx.lineTo(0, s * 0.35); ctx.stroke();
    });
    ctx.restore();
  }

  function create() {
    var from = -99, mul = 1, clock = 0, cuts = [], kick = 0, last = [];
    function on(bt) { return bt >= from - 0.5 && bt < from + BEATS + 0.4; } // 5번째 박을 살짝 늦게 쳐도 되게 +0.4박
    return {
      start: function (bt, m) { from = Math.round(bt); mul = m || 1; kick = 1; },
      on: on,
      mul: function () { return mul; },
      left: function (bt) { return Math.max(0, Math.min(BEATS, Math.ceil(from + BEATS - bt))); },
      fill: function (extra) { return Math.min(8, FILL + (extra || 0)); },
      // 실이 한꺼번에 당겨져 끊어짐: 금빛으로 번쩍
      snap: function () { kick = 1; last.forEach(function (p) { cuts.push({ x0: p[0], y0: p[1], x1: p[2], y1: p[3], t: 0 }); }); },
      reset: function () { from = -99; cuts = []; last = []; },
      draw: function (ctx, b, recs, bt, dt) {
        clock += dt; kick *= Math.exp(-dt * 7);
        var live = on(bt), w = Math.max(2.5, b.w * 0.009), cx = b.x + b.w * 0.5, cy = b.y + b.h * 0.075, s = b.w * 0.12;
        if (!live && !cuts.length) { last = []; return; }
        ctx.save(); ctx.globalCompositeOperation = "lighter"; ctx.lineCap = "round";
        for (var i = cuts.length - 1; i >= 0; i--) {
          var c = cuts[i]; c.t += dt;
          if (c.t > 0.35) { cuts.splice(i, 1); continue; }
          var k = c.t / 0.35; // 끊어진 실이 위로 말려 올라감
          thread(ctx, c.x0, c.y0, c.x1 + (c.x0 - c.x1) * k, c.y1 + (c.y0 - c.y1) * k, Math.sin(k * 14 + i) * w * 9, GOLD, 1 - k, w * 1.5);
        }
        last = [];
        if (live) recs.forEach(function (r, n) {
          if (r.st !== "in" && r.st !== "idle") return;
          var x0 = cx + Math.max(-1, Math.min(1, (r.x - cx) / (b.w * 0.34))) * s * 0.9, y1 = r.y - r.r * 0.9;
          last.push([x0, cy, r.x, y1]);
          thread(ctx, x0, cy, r.x, y1, Math.sin(clock * 3 + n) * w * 4, RED, 0.75 + 0.25 * kick, w);
        });
        ctx.globalCompositeOperation = "source-over";
        if (live) {
          bar(ctx, cx, cy, s, Math.sin(clock * 4) * 0.06 + kick * 0.12);
          // 남은 박자: 붉은 매듭 다섯 개가 하나씩 꺼짐
          var left = this.left(bt);
          for (var j = 0; j < BEATS; j++) {
            ctx.fillStyle = j < left ? "rgb(" + GOLD + ")" : "rgba(80,50,40,0.8)"; ctx.strokeStyle = "rgba(30,10,8,0.9)"; ctx.lineWidth = w * 0.45;
            ctx.beginPath(); ctx.arc(cx + (j - 2) * b.w * 0.06, b.y + b.h * 0.9, b.w * 0.017 * (1 + (j < left ? kick * 0.4 : 0)), 0, Math.PI * 2); ctx.fill(); ctx.stroke();
          }
        }
        ctx.restore();
      }
    };
  }

  // 정보창 미리보기: 구슬 넷에 실이 묶이고 → 하나를 탭하면 → 넷이 같이 팡
  function preview(ctx, now) {
    var P = [[46, 96], [102, 74], [152, 104], [92, 150]], T = 1.1, u = now % T / T, tapAt = 0.55, n = Math.floor(now / T) % 4, k = Math.max(0, (u - tapAt) / (1 - tapAt)), i;
    ctx.save(); ctx.clearRect(0, 0, 200, 200); ctx.lineCap = "round";
    P.forEach(function (p, j) {
      var x0 = 100 + (p[0] - 100) * 0.4, grow = Math.min(1, u * 5);
      if (u < tapAt) thread(ctx, x0, 24, p[0], p[1] - 15, Math.sin(now * 5 + j) * 4, RED, grow, 1.6);
      else thread(ctx, x0, 24, p[0] + (x0 - p[0]) * k, p[1] - 15 + (39 - p[1]) * k, Math.sin(k * 12 + j) * 9, GOLD, 1 - k, 2);
      if (u < tapAt) {
        ctx.fillStyle = "rgba(" + GOLD + "," + grow + ")"; ctx.beginPath(); ctx.arc(p[0], p[1], 15 * grow, 0, 6.3); ctx.fill();
        ctx.fillStyle = "#2a1420"; ctx.beginPath(); ctx.arc(p[0], p[1], 10 * grow, 0, 6.3); ctx.fill();
      } else for (i = 0; i < 8; i++) {
        var a = i * 0.785, r0 = 10 + k * 14, r1 = r0 + 9 * (1 - k);
        ctx.strokeStyle = "rgba(" + GOLD + "," + (1 - k) + ")"; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.moveTo(p[0] + Math.cos(a) * r0, p[1] + Math.sin(a) * r0); ctx.lineTo(p[0] + Math.cos(a) * r1, p[1] + Math.sin(a) * r1); ctx.stroke();
      }
    });
    bar(ctx, 100, 24, 40, Math.sin(now * 4) * 0.05);
    if (u > 0.3) { // 탭하는 손끝
      var q = Math.min(1, (u - 0.3) / (tapAt - 0.3)), f = P[n], o = u < tapAt ? q : 1 - k;
      ctx.strokeStyle = "rgba(255,255,255," + o + ")"; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(f[0], f[1], 32 - 12 * q + k * 16, 0, 6.3); ctx.stroke();
    }
    ctx.restore();
  }

  window.GangsiDiscStrings = { create: create, preview: preview, BEATS: BEATS };
})();
