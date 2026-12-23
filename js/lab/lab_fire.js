/**
 * 손맛 연출 — 불꽃 획 (lab_fire)
 * 1) 정답 획을 10칸으로 나눠, 손가락이 맞는 자리를 지날 때마다 스파크가 튄다
 * 2) 끝으로 갈수록 지나온 획에 처음부터 불이 붙어 손가락을 따라온다
 * 3) 성공하면 불이 끝까지 타서 스파크와 만나고, 판정 글씨가 불꽃 글씨로 터진다
 * 4) 실패하면 불이 연기로 꺼진다
 * lab_fx.js · lab_fx2.js 다음에 불러온다. L.fx 의 update/drawWorld/drawPopups 에 덧붙인다.
 */
(function () {
  var L = window.GangsiLab;
  var fx = L.fx;
  var CELLS = 10;

  var cur = null;      // 지금 긋는 획 { cps, reached, user, front, ... }
  var trails = [];     // 손을 뗀 뒤 타 들어가거나 꺼지는 획
  var sparks = [];     // 줄무늬 스파크
  var embers = [];     // 위로 날리는 불씨
  var texts = [];      // 불꽃 글씨
  var rings = [];      // 충격파 링
  var crackleAcc = 0;

  function sfx(name, a) {
    if (L.sfx && L.sfx[name]) L.sfx[name](a);
  }

  // 충격파: r0→r1 로 퍼지며 두께가 얇아진다
  function ring(x, y, r1, max, w, color, delay) {
    rings.push({ x: x, y: y, r1: r1, max: max, w: w, color: color, life: -(delay || 0) });
    if (rings.length > 24) rings.shift();
  }

  function radius() {
    return Math.max(30, (L.settings.gateRadius || 40) * 1.25);
  }

  // 누적 길이 표
  function lengths(pts) {
    var acc = [0];
    for (var i = 1; i < pts.length; i++) acc.push(acc[i - 1] + L.dist(pts[i - 1].x, pts[i - 1].y, pts[i].x, pts[i].y));
    return acc;
  }

  // 경로의 0~len 구간만 잘라 점 목록으로
  function cut(pts, len) {
    if (pts.length < 2 || len <= 0) return [];
    var out = [pts[0]];
    var acc = 0;
    for (var i = 1; i < pts.length; i++) {
      var d = L.dist(pts[i - 1].x, pts[i - 1].y, pts[i].x, pts[i].y);
      if (acc + d >= len) {
        var k = d > 0 ? (len - acc) / d : 0;
        out.push({ x: pts[i - 1].x + (pts[i].x - pts[i - 1].x) * k, y: pts[i - 1].y + (pts[i].y - pts[i - 1].y) * k });
        return out;
      }
      acc += d;
      out.push(pts[i]);
    }
    return out;
  }

  function sparkBurst(x, y, n, power) {
    for (var i = 0; i < n; i++) {
      var a = Math.random() * Math.PI * 2;
      var sp = (220 + Math.random() * 380) * power;
      sparks.push({ x: x, y: y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 80, life: 0, max: 0.18 + Math.random() * 0.2, w: 1.5 + Math.random() * 2 });
    }
    if (sparks.length > 260) sparks.splice(0, sparks.length - 260);
  }

  function ember(x, y) {
    embers.push({
      x: x + (Math.random() - 0.5) * 10, y: y + (Math.random() - 0.5) * 10,
      vx: (Math.random() - 0.5) * 40, vy: -50 - Math.random() * 90,
      life: 0, max: 0.5 + Math.random() * 0.5, r: 1.5 + Math.random() * 2.5
    });
    if (embers.length > 220) embers.splice(0, embers.length - 220);
  }

  L.fire = {
    // ideal: 정답 경로(점 목록), userPts: 손가락이 그린 점 목록(실시간으로 늘어나는 배열)
    begin: function (ideal, userPts) {
      var cps = L.resample(ideal, CELLS + 1).slice(1);
      cur = { cps: cps, reached: 0, user: userPts, front: 0, ideal: ideal };
    },
    move: function (x, y) {
      if (!cur) return;
      var r = radius();
      // 순서대로, 조금 건너뛰어도(2칸까지) 봐준다
      for (var k = cur.reached; k < Math.min(cur.reached + 3, CELLS); k++) {
        var c = cur.cps[k];
        if (L.dist(x, y, c.x, c.y) <= r) {
          for (var j = cur.reached; j <= k; j++) {
            var cj = cur.cps[j];
            sparkBurst(cj.x, cj.y, 7 + j, 0.55 + j * 0.05);
            ring(cj.x, cj.y, 30 + j * 2, 0.2, 5, "#ffd36a");
            sfx("tick", j);
          }
          cur.reached = k + 1;
          break;
        }
      }
    },
    // ok: 성공 여부, label: { text, sub, color, scale } (없으면 글씨 없이 불만)
    end: function (ok, label) {
      var ideal = cur ? cur.ideal : null;
      L.fire.hurry(); // 새 획이 타면 이전 획 불씨는 빠르게 꺼짐
      if (cur) {
        var userLen = L.pathLength(cur.user);
        if (ok) {
          var idealLen = L.pathLength(ideal);
          var startLen = userLen > 0 ? (cur.front / userLen) * idealLen : 0;
          trails.push({ pts: ideal, len: idealLen, front: startLen, mode: "finish", t: 0, label: label || null });
        } else {
          trails.push({ pts: cur.user.slice(), len: userLen, front: cur.front, mode: "out", t: 0 });
        }
        cur = null;
      } else if (ok && label) {
        L.fire.text(label, 270, 300);
      }
    },
    cancel: function () {
      cur = null;
    },
    // 다음 획이 나오면 남아 타던 획을 3.5배 빠르게 끔
    hurry: function () {
      for (var i = 0; i < trails.length; i++) trails[i].quick = true;
    },
    text: function (label, x, y) {
      texts.push({
        text: label.text, sub: label.sub || "", scale: label.scale || 1,
        x: L.clamp(x, 130, 410), y: L.clamp(y - 40, 150, 820), tx: 270, ty: L.fire.textTY != null ? L.fire.textTY : 300, // 세로 반반 화면은 위 영상 칸으로
        life: 0, max: 1.05
      });
      if (texts.length > 3) texts.shift();
    },
    clear: function () {
      cur = null;
      trails.length = 0;
      sparks.length = 0;
      embers.length = 0;
      texts.length = 0;
      rings.length = 0;
    }
  };

  // ---------- 움직임 (히트스톱과 상관없이 흐른다) ----------
  function step(dt) {
    var i;
    if (cur) {
      var len = L.pathLength(cur.user);
      var f = cur.reached / CELLS;
      var target = len * Math.pow(f, 1.7); // 끝으로 갈수록 빨리 따라붙는다
      cur.front += (target - cur.front) * Math.min(1, dt * 8);
      // 타는 길이에 비례해서 "타닥"
      if (cur.front > 4) {
        crackleAcc += dt * (8 + 26 * f);
        while (crackleAcc >= 1) {
          crackleAcc -= Math.random() < 0.5 ? 1 : 0.6;
          sfx("crackle");
        }
      }
      if (cur.front > 4 && Math.random() < 0.9) {
        var burnt = cut(cur.user, cur.front);
        var p = burnt[Math.floor(Math.random() * burnt.length)];
        if (p) ember(p.x, p.y);
      }
    }
    for (i = trails.length - 1; i >= 0; i--) {
      var tr = trails[i];
      tr.t += dt * (tr.quick ? 3.5 : 1);
      if (tr.mode === "finish") {
        tr.front = Math.min(tr.len, tr.front + Math.max(tr.len * 6, 900) * dt);
        if (tr.front >= tr.len) {
          var e = tr.pts[tr.pts.length - 1];
          sparkBurst(e.x, e.y, 34, 1.2);
          for (var q = 0; q < 14; q++) ember(e.x, e.y);
          // 충격파 3겹: 하얀 섬광 → 큰 링 → 뒤따르는 주황 링
          ring(e.x, e.y, 0, 0.12, 0, "flash");
          ring(e.x, e.y, 190, 0.38, 16, "#fff6d8");
          ring(e.x, e.y, 120, 0.42, 10, "#ff8a1f", 0.06);
          sfx("whoosh", tr.label && tr.label.scale > 1 ? 1.4 : 1);
          if (tr.label) L.fire.text(tr.label, e.x, e.y + (L.fire.shiftY || 0));
          tr.mode = "glow";
          tr.t = 0;
        }
      } else if (tr.mode === "glow") {
        if (Math.random() < 0.6) {
          var bp = tr.pts[Math.floor(Math.random() * tr.pts.length)];
          ember(bp.x, bp.y);
        }
        if (tr.t > 0.7) trails.splice(i, 1);
      } else if (tr.t > 0.45) {
        trails.splice(i, 1);
      }
    }
    for (i = rings.length - 1; i >= 0; i--) {
      rings[i].life += dt;
      if (rings[i].life >= rings[i].max) rings.splice(i, 1);
    }
    for (i = sparks.length - 1; i >= 0; i--) {
      var s = sparks[i];
      s.life += dt;
      s.vy += 600 * dt;
      s.vx *= Math.pow(0.1, dt);
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      if (s.life >= s.max) sparks.splice(i, 1);
    }
    for (i = embers.length - 1; i >= 0; i--) {
      var m = embers[i];
      m.life += dt;
      m.x += m.vx * dt + Math.sin(m.life * 12 + i) * 0.4;
      m.y += m.vy * dt;
      if (m.life >= m.max) embers.splice(i, 1);
    }
    for (i = texts.length - 1; i >= 0; i--) {
      var tx = texts[i];
      tx.life += dt;
      var k = Math.min(1, tx.life / 0.25);
      tx.cx = tx.x + (tx.tx - tx.x) * k * k;
      tx.cy = tx.y + (tx.ty - tx.y) * k * k - tx.life * 25;
      if (tx.life > 0.15 && Math.random() < 0.25) ember(tx.cx + (Math.random() - 0.5) * 160 * tx.scale, tx.cy + 10);
      if (tx.life >= tx.max) texts.splice(i, 1);
    }
  }

  // ---------- 그리기 ----------
  function line(ctx, pts) {
    ctx.beginPath();
    ctx.moveTo(pts[0].x, pts[0].y);
    for (var i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y);
    ctx.stroke();
  }

  // 타는 획: 바깥 주황 빛 + 가운데 노란 심지 + 앞머리 불꽃
  function burn(ctx, pts, alpha, head) {
    if (pts.length < 2) return;
    var fl = 0.85 + Math.random() * 0.3;
    ctx.save();
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.globalCompositeOperation = "lighter";
    ctx.globalAlpha = 0.35 * alpha;
    ctx.strokeStyle = "#ff4a0a";
    ctx.lineWidth = 26 * fl;
    line(ctx, pts);
    ctx.globalAlpha = 0.7 * alpha;
    ctx.strokeStyle = "#ff9a1f";
    ctx.lineWidth = 12 * fl;
    line(ctx, pts);
    ctx.globalAlpha = 0.9 * alpha;
    ctx.strokeStyle = "#fff1a8";
    ctx.lineWidth = 4;
    line(ctx, pts);
    if (head) {
      var h = pts[pts.length - 1];
      var r = 30 * fl;
      var g = ctx.createRadialGradient(h.x, h.y - 6, 0, h.x, h.y, r);
      g.addColorStop(0, "rgba(255,250,210," + alpha + ")");
      g.addColorStop(0.4, "rgba(255,150,30," + 0.8 * alpha + ")");
      g.addColorStop(1, "rgba(255,60,0,0)");
      ctx.globalAlpha = 1;
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.ellipse(h.x, h.y - 8, r * 0.7, r * 1.2, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  function drawFireWorld(ctx) {
    var i;
    // 다음에 지나야 할 칸 (흐린 점)
    if (cur) {
      ctx.save();
      for (i = 0; i < CELLS; i++) {
        var c = cur.cps[i];
        var done = i < cur.reached;
        ctx.globalAlpha = done ? 0.9 : i === cur.reached ? 0.55 : 0.18;
        ctx.fillStyle = done ? "#ffb02e" : "#5a3a1a";
        ctx.beginPath();
        ctx.arc(c.x, c.y, done ? 5 : 4, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
      if (cur.front > 2) burn(ctx, cut(cur.user, cur.front), 1, true);
    }
    for (i = 0; i < trails.length; i++) {
      var tr = trails[i];
      if (tr.mode === "finish") burn(ctx, cut(tr.pts, tr.front), 1, true);
      else if (tr.mode === "glow") burn(ctx, tr.pts, Math.max(0, 1 - tr.t / 0.7), false);
      else {
        // 꺼짐: 회색 연기
        var a = Math.max(0, 1 - tr.t / 0.45);
        var pts = cut(tr.pts, tr.front);
        if (pts.length > 1) {
          ctx.save();
          ctx.lineCap = "round";
          ctx.globalAlpha = 0.35 * a;
          ctx.strokeStyle = "#4a4440";
          ctx.lineWidth = 20 + 30 * (1 - a);
          ctx.translate(0, -30 * (1 - a));
          line(ctx, pts);
          ctx.restore();
        }
      }
    }
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    ctx.lineCap = "round";
    for (i = 0; i < rings.length; i++) {
      var rg = rings[i];
      if (rg.life < 0) continue;
      var rt = rg.life / rg.max;
      var ease = 1 - Math.pow(1 - rt, 3);
      if (rg.color === "flash") {
        var fg = ctx.createRadialGradient(rg.x, rg.y, 0, rg.x, rg.y, 70);
        fg.addColorStop(0, "rgba(255,255,255," + (1 - rt).toFixed(3) + ")");
        fg.addColorStop(1, "rgba(255,200,120,0)");
        ctx.globalAlpha = 1;
        ctx.fillStyle = fg;
        ctx.beginPath();
        ctx.arc(rg.x, rg.y, 70, 0, Math.PI * 2);
        ctx.fill();
        continue;
      }
      ctx.globalAlpha = Math.max(0, 1 - rt);
      ctx.strokeStyle = rg.color;
      ctx.lineWidth = Math.max(0.5, rg.w * (1 - rt));
      ctx.beginPath();
      ctx.arc(rg.x, rg.y, 6 + rg.r1 * ease, 0, Math.PI * 2);
      ctx.stroke();
    }
    for (i = 0; i < sparks.length; i++) {
      var s = sparks[i];
      var t = s.life / s.max;
      ctx.globalAlpha = 1 - t;
      ctx.strokeStyle = t < 0.4 ? "#fffbe0" : "#ffa22e";
      ctx.lineWidth = s.w;
      ctx.beginPath();
      ctx.moveTo(s.x, s.y);
      ctx.lineTo(s.x - s.vx * 0.035, s.y - s.vy * 0.035);
      ctx.stroke();
    }
    for (i = 0; i < embers.length; i++) {
      var m = embers[i];
      ctx.globalAlpha = (1 - m.life / m.max) * (0.6 + Math.random() * 0.4);
      ctx.fillStyle = m.life / m.max < 0.5 ? "#ffd36a" : "#ff6a1a";
      ctx.beginPath();
      ctx.arc(m.x, m.y, m.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // 판정 글씨: 기울어진 굵은 글씨 + 등급 색 빛 + 지나가는 하이라이트 + 뒤로 가는 빛줄기
  var GRADE_LOOK = {
    PERFECT: ["#ffffff", "#fff0a0", "#ffc21a", "#c97800", "255,214,40"],
    GREAT: ["#ffffff", "#c8f6ff", "#3cc8ff", "#0b6fb0", "80,200,255"],
    GOOD: ["#ffffff", "#e2ffd8", "#7ee08a", "#2f8a3c", "120,230,140"]
  };
  function drawFireText(ctx) {
    for (var i = 0; i < texts.length; i++) {
      var p = texts[i];
      var t = p.life / p.max, e = p.life;
      var look = GRADE_LOOK[p.text] || GRADE_LOOK.PERFECT;
      var slam = e < 0.09 ? 1.7 - (e / 0.09) * 0.75 : e < 0.16 ? 0.95 + ((e - 0.09) / 0.07) * 0.05 : 1; // 쾅 박히고 살짝 튕김
      var alpha = e < 0.05 ? e / 0.05 : t > 0.7 ? 1 - (t - 0.7) / 0.3 : 1;
      ctx.save();
      ctx.translate(p.cx, p.cy);
      ctx.scale(slam * p.scale, slam * p.scale);
      ctx.globalAlpha = Math.max(0, alpha);
      // 뒤로 가는 빛줄기
      var sw = Math.min(1, e / 0.12), sl = 360 * sw;
      var bar = ctx.createLinearGradient(-sl / 2, 0, sl / 2, 0);
      bar.addColorStop(0, "rgba(" + look[4] + ",0)");
      bar.addColorStop(0.5, "rgba(255,255,255," + (0.85 * (1 - t)).toFixed(3) + ")");
      bar.addColorStop(1, "rgba(" + look[4] + ",0)");
      ctx.fillStyle = bar;
      ctx.fillRect(-sl / 2, -3, sl, 6);
      ctx.fillStyle = "rgba(" + look[4] + "," + (0.35 * (1 - t)).toFixed(3) + ")";
      ctx.fillRect(-sl * 0.4, -9, sl * 0.8, 18);
      // 기울인 글씨
      ctx.transform(1, 0, -0.2, 1, 0, 0);
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.font = "italic 900 50px sans-serif";
      var g = ctx.createLinearGradient(0, -24, 0, 24);
      g.addColorStop(0, look[0]);
      g.addColorStop(0.35, look[1]);
      g.addColorStop(0.62, look[2]);
      g.addColorStop(1, look[3]);
      ctx.lineJoin = "round";
      ctx.lineWidth = 6;
      ctx.strokeStyle = "rgba(20,10,2,0.9)";
      ctx.strokeText(p.text, 0, 0);
      ctx.shadowColor = "rgba(" + look[4] + ",1)";
      ctx.shadowBlur = 18;
      ctx.fillStyle = g;
      ctx.fillText(p.text, 0, 0);
      ctx.shadowBlur = 0;
      // 글씨 위로 지나가는 하얀 하이라이트
      if (e < 0.4) {
        var hx = -170 + (e / 0.4) * 340;
        var hg = ctx.createLinearGradient(hx - 40, 0, hx + 40, 0);
        hg.addColorStop(0, "rgba(255,255,255,0)");
        hg.addColorStop(0.5, "rgba(255,255,255,0.95)");
        hg.addColorStop(1, "rgba(255,255,255,0)");
        ctx.globalCompositeOperation = "lighter";
        ctx.fillStyle = hg;
        ctx.fillText(p.text, 0, 0);
        ctx.globalCompositeOperation = "source-over";
      }
      // 얇은 흰 테
      ctx.lineWidth = 1.2;
      ctx.strokeStyle = "rgba(255,255,255,0.55)";
      ctx.strokeText(p.text, 0, 0);
      if (p.sub) {
        ctx.font = "italic 700 17px sans-serif";
        ctx.lineWidth = 4;
        ctx.strokeStyle = "rgba(10,6,2,0.8)";
        ctx.strokeText(p.sub, 6, 38);
        ctx.fillStyle = "rgba(255,246,225,0.95)";
        ctx.fillText(p.sub, 6, 38);
      }
      ctx.restore();
    }
  }

  var baseUpdate = fx.update;
  fx.update = function (dt) {
    baseUpdate(dt);
    step(dt);
  };
  var baseDrawWorld = fx.drawWorld;
  fx.drawWorld = function (ctx) {
    baseDrawWorld(ctx);
    drawFireWorld(ctx);
  };
  var baseDrawPopups = fx.drawPopups;
  fx.drawPopups = function (ctx) {
    baseDrawPopups(ctx);
    drawFireText(ctx);
  };
  var baseClear = fx.clearAll;
  fx.clearAll = function () {
    baseClear();
    L.fire.clear();
  };
})();
