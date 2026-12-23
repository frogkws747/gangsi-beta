/**
 * 손맛 실험실 — 손맛 연출 (lab v1)
 * 히트스톱 · 화면 흔들림 · 먹물 튀김 · 획 번쩍임 · 정확한 획으로 "착" 정리되는 보정 · 판정 글자
 */
(function () {
  var L = window.GangsiLab;

  var particles = [];
  var splats = [];
  var snaps = [];
  var popups = [];
  var shakeAmp = 0;
  var shakeT = 0;
  var hitstopLeft = 0;
  var flash = 0;

  var GRADE_COLOR = {
    PERFECT: "#ffd457",
    GREAT: "#7fe0ff",
    GOOD: "#b6f08a",
    MISS: "#ff6a5c"
  };

  // 먹물 붓선 그리기 (가운데 진하게 + 바깥 번짐)
  function inkPath(ctx, pts, width, color, alpha) {
    if (!pts || pts.length < 2) return;
    ctx.save();
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.globalAlpha = alpha * 0.35;
    ctx.strokeStyle = color;
    ctx.lineWidth = width * 1.35;
    tracePath(ctx, pts);
    ctx.stroke();
    ctx.globalAlpha = alpha;
    ctx.lineWidth = width;
    tracePath(ctx, pts);
    ctx.stroke();
    ctx.restore();
  }

  function tracePath(ctx, pts) {
    ctx.beginPath();
    ctx.moveTo(pts[0].x, pts[0].y);
    for (var i = 1; i < pts.length - 1; i++) {
      var mx = (pts[i].x + pts[i + 1].x) / 2;
      var my = (pts[i].y + pts[i + 1].y) / 2;
      ctx.quadraticCurveTo(pts[i].x, pts[i].y, mx, my);
    }
    var last = pts[pts.length - 1];
    ctx.lineTo(last.x, last.y);
  }

  L.inkPath = inkPath;
  L.GRADE_COLOR = GRADE_COLOR;

  L.fx = {
    isFrozen: function () {
      return hitstopLeft > 0;
    },
    hitstop: function (ms) {
      hitstopLeft = Math.max(hitstopLeft, ms / 1000);
    },
    shake: function (px) {
      shakeAmp = Math.max(shakeAmp, px);
      shakeT = 0;
    },
    flash: function (v) {
      flash = Math.max(flash, v);
    },
    // 먹물 튀김
    burst: function (x, y, count, power, color) {
      for (var i = 0; i < count; i++) {
        var a = Math.random() * Math.PI * 2;
        var sp = (80 + Math.random() * 320) * power;
        particles.push({
          x: x,
          y: y,
          vx: Math.cos(a) * sp,
          vy: Math.sin(a) * sp - 60 * power,
          r: 2 + Math.random() * 5 * Math.min(1.6, power),
          life: 0,
          max: 0.35 + Math.random() * 0.4,
          color: color
        });
      }
      // 바닥에 남는 먹 자국
      var nSplat = Math.max(1, Math.round(count / 6));
      for (var k = 0; k < nSplat; k++) {
        splats.push({
          x: x + (Math.random() - 0.5) * 50 * power,
          y: y + (Math.random() - 0.5) * 50 * power,
          r: 3 + Math.random() * 8 * power,
          life: 0,
          max: 1.4,
          color: color
        });
      }
      if (particles.length > 400) particles.splice(0, particles.length - 400);
      if (splats.length > 80) splats.splice(0, splats.length - 80);
    },
    // 그린 선 → 정확한 획 모양으로 "착" 정리
    snap: function (userPts, idealPts, grade, power) {
      var n = 64;
      L.fx.hurry(); // 새 획이 남으면 이전 획 자국은 빠르게 지움
      snaps.push({
        from: L.resample(userPts, n),
        to: L.resample(idealPts, n),
        t: 0,
        hold: 0,
        grade: grade,
        power: power,
        clean: grade !== "MISS"
      });
      if (snaps.length > 4) snaps.shift();
    },
    popup: function (text, sub, color, scale, x, y) {
      popups.push({ text: text, sub: sub || "", color: color, scale: scale || 1, x: x, y: y, life: 0, max: 0.9 });
      if (popups.length > 3) popups.shift();
    },
    // 다음 획이 나오면 남아 있던 획 자국을 4배 빠르게 지움
    hurry: function () {
      for (var i = 0; i < snaps.length; i++) snaps[i].quick = true;
    },
    clearAll: function () {
      particles.length = 0;
      splats.length = 0;
      snaps.length = 0;
      popups.length = 0;
    },
    // 히트스톱 동안은 연출 시간이 멈춘다(오디오/박자는 계속 흐름)
    update: function (dt) {
      if (hitstopLeft > 0) {
        hitstopLeft -= dt;
        return;
      }
      shakeT += dt;
      shakeAmp *= Math.pow(0.0008, dt); // 빠르게 감쇠
      if (shakeAmp < 0.05) shakeAmp = 0;
      flash = Math.max(0, flash - dt * 4);

      for (var i = particles.length - 1; i >= 0; i--) {
        var p = particles[i];
        p.life += dt;
        p.vy += 900 * dt;
        p.vx *= Math.pow(0.08, dt);
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        if (p.life >= p.max) particles.splice(i, 1);
      }
      for (var j = splats.length - 1; j >= 0; j--) {
        splats[j].life += dt;
        if (splats[j].life >= splats[j].max) splats.splice(j, 1);
      }
      for (var s = snaps.length - 1; s >= 0; s--) {
        var sn = snaps[s];
        if (sn.t < 1) sn.t = Math.min(1, sn.t + dt / 0.14);
        else sn.hold += dt * (sn.quick ? 4 : 1);
        if (sn.hold > 0.9) snaps.splice(s, 1);
      }
      for (var q = popups.length - 1; q >= 0; q--) {
        popups[q].life += dt;
        if (popups[q].life >= popups[q].max) popups.splice(q, 1);
      }
    },
    getShake: function () {
      if (shakeAmp <= 0) return { x: 0, y: 0 };
      return {
        x: Math.sin(shakeT * 95) * shakeAmp,
        y: Math.cos(shakeT * 71) * shakeAmp * 0.7
      };
    },
    drawWorld: function (ctx) {
      var i;
      for (i = 0; i < splats.length; i++) {
        var sp = splats[i];
        ctx.globalAlpha = 0.5 * (1 - sp.life / sp.max);
        ctx.fillStyle = sp.color;
        ctx.beginPath();
        ctx.arc(sp.x, sp.y, sp.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      for (i = 0; i < snaps.length; i++) {
        var sn = snaps[i];
        var e = 1 - Math.pow(1 - sn.t, 3);
        var pts = [];
        for (var k = 0; k < sn.from.length; k++) {
          pts.push({
            x: sn.from[k].x + (sn.to[k].x - sn.from[k].x) * (sn.clean ? e : 0),
            y: sn.from[k].y + (sn.to[k].y - sn.from[k].y) * (sn.clean ? e : 0)
          });
        }
        var fade = sn.hold > 0.45 ? 1 - (sn.hold - 0.45) / 0.45 : 1;
        if (sn.clean) {
          inkPath(ctx, pts, 20 + 6 * sn.power, L.fx.snapInk || "#1d1712", 0.92 * fade); // 판정 뒤 남는 획 (먹판에선 금빛)
          // 획 번쩍임
          if (sn.t >= 1 && sn.hold < 0.25) {
            var fl = 1 - sn.hold / 0.25;
            ctx.save();
            ctx.globalCompositeOperation = "lighter";
            inkPath(ctx, pts, 10 + 10 * fl * sn.power, GRADE_COLOR[sn.grade], 0.75 * fl);
            ctx.restore();
          }
        } else {
          inkPath(ctx, pts, 10, "#5a4c3e", 0.45 * fade);
        }
      }

      for (i = 0; i < particles.length; i++) {
        var p = particles[i];
        ctx.globalAlpha = 1 - p.life / p.max;
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    },
    drawPopups: function (ctx) {
      for (var i = 0; i < popups.length; i++) {
        var p = popups[i];
        var t = p.life / p.max;
        var pop = t < 0.12 ? 0.6 + (t / 0.12) * 0.6 : 1.2 - Math.min(0.2, (t - 0.12) * 0.6);
        var alpha = t > 0.6 ? 1 - (t - 0.6) / 0.4 : 1;
        ctx.save();
        ctx.translate(p.x, p.y - t * 30);
        ctx.scale(pop * p.scale, pop * p.scale);
        ctx.globalAlpha = alpha;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.font = "900 46px sans-serif";
        ctx.lineWidth = 8;
        ctx.strokeStyle = "rgba(20,12,10,0.85)";
        ctx.strokeText(p.text, 0, 0);
        ctx.fillStyle = p.color;
        ctx.fillText(p.text, 0, 0);
        if (p.sub) {
          ctx.font = "700 22px sans-serif";
          ctx.lineWidth = 5;
          ctx.strokeText(p.sub, 0, 40);
          ctx.fillStyle = "#fbf4e2";
          ctx.fillText(p.sub, 0, 40);
        }
        ctx.restore();
      }
    },
    // 화면 전체 번쩍임(히트스톱 순간)
    drawFlash: function (ctx, w, h) {
      var f = flash + (hitstopLeft > 0 ? 0.12 : 0);
      if (f <= 0) return;
      ctx.fillStyle = "rgba(255,248,225," + Math.min(0.35, f * 0.35) + ")";
      ctx.fillRect(0, 0, w, h);
    }
  };
})();
