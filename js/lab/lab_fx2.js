/**
 * 손맛 연출 추가편 (fx2)
 * 실패: 어두운 붉은 화면 깜빡임 + 끝점에서 붉은 음표가 부서져 흩날림
 * lab_fx.js 다음에 불러온다. L.fx 의 update/drawWorld/drawFlash 에 덧붙인다.
 */
(function () {
  var L = window.GangsiLab;
  var fx = L.fx;

  var shards = [];  // 음표 조각
  var cracks = [];  // 깨지기 직전 통음표
  var danger = 0;   // 붉은 깜빡임 남은 시간
  var DANGER_LEN = 0.5;

  // 실패: 붉은 음표가 금 가고 → 조각나 흩날림
  fx.shatter = function (x, y) {
    cracks.push({ x: x, y: y, life: 0, max: 0.12 });
    var n = 9;
    for (var i = 0; i < n; i++) {
      var a0 = (i / n) * Math.PI * 2;
      var a1 = ((i + 1) / n) * Math.PI * 2;
      var mid = (a0 + a1) / 2;
      var sp = 160 + Math.random() * 220;
      shards.push({
        x: x, y: y,
        a0: a0, a1: a1,
        vx: Math.cos(mid) * sp,
        vy: Math.sin(mid) * sp - 140,
        rot: 0,
        vr: (Math.random() - 0.5) * 14,
        life: -0.12, // 금 가는 동안 대기
        max: 0.9 + Math.random() * 0.3
      });
    }
    // 작은 음표들도 흩날림
    for (var k = 0; k < 6; k++) {
      var a = Math.random() * Math.PI * 2;
      var s2 = 120 + Math.random() * 200;
      shards.push({
        x: x, y: y, a0: 0, a1: Math.PI * 2,
        vx: Math.cos(a) * s2, vy: Math.sin(a) * s2 - 200,
        rot: 0, vr: (Math.random() - 0.5) * 10,
        life: -0.12, max: 1.1, small: true
      });
    }
    if (shards.length > 90) shards.splice(0, shards.length - 90);
  };

  fx.danger = function () {
    danger = DANGER_LEN;
  };

  // ---------- 기존 update/draw 에 덧붙이기 ----------
  var baseUpdate = fx.update;
  fx.update = function (dt) {
    baseUpdate(dt);
    // 붉은 깜빡임은 히트스톱과 상관없이 흐른다
    danger = Math.max(0, danger - dt);
    for (var c = cracks.length - 1; c >= 0; c--) {
      cracks[c].life += dt;
      if (cracks[c].life >= cracks[c].max) cracks.splice(c, 1);
    }
    for (var s = shards.length - 1; s >= 0; s--) {
      var p = shards[s];
      p.life += dt;
      if (p.life < 0) continue;
      p.vy += 700 * dt;
      p.vx *= Math.pow(0.3, dt);
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.rot += p.vr * dt;
      if (p.life >= p.max) shards.splice(s, 1);
    }
  };

  // 8분음표를 직접 그린다(폰마다 ♪ 글꼴이 달라서). 원점이 음표 가운데, 높이 약 100px
  function noteShape(ctx) {
    ctx.beginPath();
    ctx.ellipse(-12, 30, 20, 14, -0.4, 0, Math.PI * 2);
    ctx.moveTo(4, 28);
    ctx.lineTo(4, -48);
    ctx.lineTo(12, -48);
    ctx.bezierCurveTo(16, -30, 40, -26, 34, 2);
    ctx.bezierCurveTo(30, -16, 20, -22, 12, -24);
    ctx.lineTo(12, 26);
    ctx.closePath();
  }

  function drawNote(ctx, scale, glow) {
    ctx.save();
    ctx.scale(scale, scale);
    noteShape(ctx);
    if (glow) {
      ctx.shadowColor = "rgba(255,30,30,0.9)";
      ctx.shadowBlur = 20;
    }
    ctx.fillStyle = "#e0202b";
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.lineWidth = 3 / scale;
    ctx.strokeStyle = "#3a0006";
    ctx.stroke();
    ctx.restore();
  }

  var baseDrawWorld = fx.drawWorld;
  fx.drawWorld = function (ctx) {
    baseDrawWorld(ctx);
    var i;
    // 금 간 통음표
    for (i = 0; i < cracks.length; i++) {
      var cr = cracks[i];
      var ct = cr.life / cr.max;
      ctx.save();
      ctx.translate(cr.x + (Math.random() - 0.5) * 6, cr.y + (Math.random() - 0.5) * 6);
      drawNote(ctx, 1 + 0.15 * ct, true);
      // 금 가는 선
      ctx.strokeStyle = "rgba(255,235,220,0.95)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      for (var q = 0; q < 5; q++) {
        var qa = q * 1.3 + 0.4;
        ctx.moveTo(0, 0);
        ctx.lineTo(Math.cos(qa) * 22 * ct + 6, Math.sin(qa) * 22 * ct);
        ctx.lineTo(Math.cos(qa + 0.3) * 46 * ct, Math.sin(qa + 0.3) * 46 * ct);
      }
      ctx.stroke();
      ctx.restore();
    }
    // 조각
    for (i = 0; i < shards.length; i++) {
      var p = shards[i];
      if (p.life < 0) continue;
      var fade = 1 - p.life / p.max;
      ctx.save();
      ctx.globalAlpha = Math.max(0, fade);
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      if (p.small) {
        drawNote(ctx, 0.32, false);
      } else {
        // 통음표를 부채꼴로 잘라 낸 한 조각 (조각 자리를 그대로 두고 날아감)
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.arc(0, 0, 70, p.a0, p.a1);
        ctx.closePath();
        ctx.clip();
        drawNote(ctx, 1.15, false);
      }
      ctx.restore();
    }
  };

  var baseDrawFlash = fx.drawFlash;
  fx.drawFlash = function (ctx, w, h) {
    baseDrawFlash(ctx, w, h);
    if (danger <= 0) return;
    var t = 1 - danger / DANGER_LEN; // 0 → 1
    // 두 번 깜빡임
    var blink = Math.abs(Math.sin(t * Math.PI * 2));
    var a = blink * (1 - t * 0.6);
    ctx.save();
    ctx.fillStyle = "rgba(70,0,6," + (0.45 * a).toFixed(3) + ")";
    ctx.fillRect(0, 0, w, h);
    var g = ctx.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.25, w / 2, h / 2, Math.max(w, h) * 0.7);
    g.addColorStop(0, "rgba(120,0,10,0)");
    g.addColorStop(1, "rgba(120,0,10," + (0.7 * a).toFixed(3) + ")");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    ctx.restore();
  };

  var baseClear = fx.clearAll;
  fx.clearAll = function () {
    baseClear();
    shards.length = 0;
    cracks.length = 0;
    danger = 0;
  };
})();
