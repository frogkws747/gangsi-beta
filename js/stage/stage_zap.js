/**
 * 획 완성 전기 — 손을 떼어 획이 맞는 순간, 노란 전기가 시작점 → 끝점으로 라인 전체를 타고 흐르다 끝에서 "파직" 터짐
 * - stage_hitfx.js 의 release() 가 S.zap.add(경로, perfect, 세기) 를 부르고, over() 가 S.zap.draw 로 그림
 * - 번개 모양은 1/30초마다 새로 흔들어 지직거리게, 소리는 Web Audio 로 합성한 짧은 전기 "지직"
 */
(function () {
  var L = window.GangsiLab;
  var S = L.stage;
  var RUN = 0.13, LINE = 0.42, LIFE = 0.75; // 끝까지 흐르는 시간 · 번개 줄이 사라지는 때 · 터짐까지 끝나는 때(초)
  var zaps = [];

  function lengthOf(P) {
    var s = 0;
    for (var i = 1; i < P.length; i++) s += Math.hypot(P[i].x - P[i - 1].x, P[i].y - P[i - 1].y);
    return s;
  }
  function at(P, d) {
    for (var i = 1; i < P.length; i++) {
      var a = P[i - 1], b = P[i], l = Math.hypot(b.x - a.x, b.y - a.y);
      if (d <= l || i === P.length - 1) {
        var f = l ? Math.min(1, d / l) : 0;
        return { x: a.x + (b.x - a.x) * f, y: a.y + (b.y - a.y) * f, a: Math.atan2(b.y - a.y, b.x - a.x) };
      }
      d -= l;
    }
    return { x: P[0].x, y: P[0].y, a: 0 };
  }

  // 경로 0 ~ upto 까지 지그재그 번개 점들
  function bolt(P, len, upto, amp) {
    var pts = [], step = 13;
    for (var d = 0; d <= upto; d += step) {
      var q = at(P, d), j = d === 0 ? 0 : (Math.random() - 0.5) * 2 * amp;
      pts.push({ x: q.x - Math.sin(q.a) * j, y: q.y + Math.cos(q.a) * j, a: q.a });
    }
    var e = at(P, upto);
    pts.push({ x: e.x, y: e.y, a: e.a });
    return pts;
  }
  function line(ctx, pts) {
    ctx.beginPath();
    ctx.moveTo(pts[0].x, pts[0].y);
    for (var i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y);
  }

  function crackle(power, cut) {
    var A = L.audio, ac = A && A.getContext ? A.getContext() : null;
    if (!ac || ac.state !== "running") return;
    var t = ac.currentTime, n = Math.floor(ac.sampleRate * 0.16);
    var buf = ac.createBuffer(1, n, ac.sampleRate), d = buf.getChannelData(0);
    for (var i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (Math.random() < 0.3 ? 1 : 0.25) * Math.pow(1 - i / n, 2); // 툭툭 끊기는 지직
    var src = ac.createBufferSource(), hp = ac.createBiquadFilter(), g = ac.createGain();
    src.buffer = buf;
    hp.type = "highpass";
    hp.frequency.value = cut || 2200;
    g.gain.value = 0.22 * power;
    src.connect(hp); hp.connect(g); g.connect(ac.destination);
    src.start(t);
  }

  // ---------- 터짐 디테일 ----------
  // 가지 번개: 두 점 사이를 반씩 나누며 옆으로 흔듦 (중간점 변위)
  function jag(x0, y0, x1, y1, off, depth, out) {
    if (depth === 0) { out.push({ x: x1, y: y1 }); return; }
    var mx = (x0 + x1) / 2, my = (y0 + y1) / 2, dx = x1 - x0, dy = y1 - y0, l = Math.hypot(dx, dy) || 1;
    var o = (Math.random() - 0.5) * off;
    mx += (-dy / l) * o; my += (dx / l) * o;
    jag(x0, y0, mx, my, off / 2, depth - 1, out);
    jag(mx, my, x1, y1, off / 2, depth - 1, out);
  }
  function popInit(pw) {
    var P = { rays: [], embers: [], bolts: 7 + Math.floor(Math.random() * 3), rot: Math.random() * 6 };
    for (var i = 0; i < 10; i++) P.rays.push({ a: (i / 10) * Math.PI * 2 + (Math.random() - 0.5) * 0.3, l: (60 + Math.random() * 70) * pw, w: 2 + Math.random() * 3 });
    for (i = 0; i < 26; i++) {
      var a = Math.random() * Math.PI * 2, v = (180 + Math.random() * 420) * pw;
      P.embers.push({ vx: Math.cos(a) * v, vy: Math.sin(a) * v - 60, k: 4 + Math.random() * 4, hot: Math.random() });
    }
    return P;
  }
  // ---------- 공간 일렁임: 충격파 왜곡 ----------
  // 화면을 그 자리에서 잘라 와(스냅샷) 고리 모양으로 살짝 확대해 다시 붙이면, 볼록 렌즈처럼 공간이 휘어 보임
  var snap = document.createElement("canvas"), sctx = snap.getContext("2d");
  // 프레임 감시: 최근 평균이 24ms(약 40fps)보다 느리면 무거운 왜곡을 끔
  var slow = false, avg = 16, lastF = 0;
  (function watch(t) {
    if (lastF) avg = avg * 0.95 + Math.min(100, t - lastF) * 0.05;
    lastF = t;
    slow = avg > 24;
    requestAnimationFrame(watch);
  })(0);
  function warp(ctx, c, e, pw) {
    var WAVE = 0.34;
    if (e > WAVE || slow) return; // 프레임이 느린 폰에서는 왜곡을 끔
    var m = ctx.getTransform(), cv = ctx.canvas;
    var dx = m.a * c.x + m.c * c.y + m.e, dy = m.b * c.x + m.d * c.y + m.f, sc = Math.hypot(m.a, m.b);
    var Rmax = 150 * pw * sc, half = Math.ceil(Rmax + 30 * sc);
    var x0 = Math.max(0, Math.floor(dx - half)), y0 = Math.max(0, Math.floor(dy - half));
    var x1 = Math.min(cv.width, Math.ceil(dx + half)), y1 = Math.min(cv.height, Math.ceil(dy + half));
    var w = x1 - x0, h = y1 - y0;
    if (w < 4 || h < 4) return;
    if (snap.width < w || snap.height < h) { snap.width = Math.max(snap.width, w); snap.height = Math.max(snap.height, h); }
    sctx.clearRect(0, 0, w, h);
    sctx.drawImage(cv, x0, y0, w, h, 0, 0, w, h);
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    // ① 충격파: 퍼지는 고리 띠 3겹 — 안쪽은 확대, 바깥은 축소 → 볼록하게 휘는 물결
    if (e < WAVE) {
      var k = e / WAVE, ease = 1 - Math.pow(1 - k, 2), R = (14 + (Rmax / sc - 14) * ease) * sc;
      var amp = 0.085 * (1 - k) * pw, band = (10 + 16 * (1 - k)) * sc;
      [[-0.5, 0.8], [0.5, -0.6]].forEach(function (b) {
        var r0 = R + (b[0] - 0.5) * band, r1 = r0 + band;
        if (r1 <= 0) return;
        var s = 1 + amp * b[1];
        ctx.save();
        ctx.beginPath();
        ctx.arc(dx, dy, r1, 0, Math.PI * 2);
        ctx.arc(dx, dy, Math.max(0, r0), 0, Math.PI * 2, true);
        ctx.clip();
        ctx.translate(dx, dy);
        ctx.scale(s, s);
        ctx.translate(-dx, -dy);
        ctx.drawImage(snap, 0, 0, w, h, x0, y0, w, h);
        ctx.restore();
      });
      // 고리 가장자리에 아주 옅은 빛 (굴절 테두리)
      ctx.strokeStyle = "rgba(255,240,200," + (0.22 * (1 - k)).toFixed(3) + ")";
      ctx.lineWidth = 1.5 * sc;
      ctx.beginPath();
      ctx.arc(dx, dy, R + band * 0.5, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawPop(ctx, z, c, e, frame) {
    var P = z.pop, pw = z.pw, END = LIFE - RUN, pe = Math.min(1, e / END), i;
    ctx.save();
    ctx.globalCompositeOperation = "source-over";
    ctx.shadowBlur = 0;
    try { warp(ctx, c, e, pw); } catch (err) {} // 다른 빛보다 먼저: 배경·획을 휘게
    ctx.restore();
    // ① 순간 섬광 + 가는 빛살 (처음 0.07초)
    if (e < 0.07) {
      var f0 = 1 - e / 0.07;
      var fl = ctx.createRadialGradient(c.x, c.y, 0, c.x, c.y, 95 * pw);
      fl.addColorStop(0, "rgba(255,255,255," + f0.toFixed(3) + ")");
      fl.addColorStop(0.3, "rgba(255,240,160," + (0.8 * f0).toFixed(3) + ")");
      fl.addColorStop(1, "rgba(255,210,60,0)");
      ctx.fillStyle = fl;
      ctx.fillRect(c.x - 100 * pw, c.y - 100 * pw, 200 * pw, 200 * pw);
    }
    if (e < 0.16) {
      var f1 = 1 - e / 0.16;
      ctx.fillStyle = "rgba(255,250,215," + f1.toFixed(3) + ")";
      for (i = 0; i < P.rays.length; i++) {
        var r = P.rays[i], L1 = r.l * (0.6 + 0.6 * (1 - f1)), ca = Math.cos(r.a), sa = Math.sin(r.a);
        ctx.beginPath();
        ctx.moveTo(c.x - sa * r.w, c.y + ca * r.w);
        ctx.lineTo(c.x + ca * L1, c.y + sa * L1);
        ctx.lineTo(c.x + sa * r.w, c.y - ca * r.w);
        ctx.closePath();
        ctx.fill();
      }
    }
    // ② 플라스마 핵: 지글지글 떨며 작아짐
    if (pe < 0.55) {
      var cr = (26 - 22 * (pe / 0.55)) * pw * (0.85 + Math.random() * 0.3);
      var pg = ctx.createRadialGradient(c.x, c.y, 0, c.x, c.y, cr * 1.8);
      pg.addColorStop(0, "rgba(255,255,240,1)");
      pg.addColorStop(0.4, "rgba(255,230,90,0.85)");
      pg.addColorStop(1, "rgba(255,170,30,0)");
      ctx.fillStyle = pg;
      ctx.beginPath();
      ctx.arc(c.x, c.y, cr * 1.8, 0, Math.PI * 2);
      ctx.fill();
    }
    // ③ 지직거리는 번개 고리 (2겹)
    if (frame !== P.fr) {
      P.fr = frame;
      P.ring = [];
      var R = (20 + 80 * Math.sqrt(pe)) * pw;
      for (i = 0; i <= 28; i++) {
        var ag = (i / 28) * Math.PI * 2, rr = R + (Math.random() - 0.5) * 12 * pw;
        P.ring.push({ x: c.x + Math.cos(ag) * rr, y: c.y + Math.sin(ag) * rr });
      }
      // ④ 사방으로 뻗는 가지 번개
      P.bl = [];
      var reach = (40 + 90 * Math.min(1, pe * 2.2)) * pw * (pe < 0.6 ? 1 : 1 - (pe - 0.6) * 1.5);
      for (i = 0; i < P.bolts; i++) {
        var ba = P.rot + (i / P.bolts) * Math.PI * 2 + (Math.random() - 0.5) * 0.5, bx = c.x + Math.cos(ba) * reach, by = c.y + Math.sin(ba) * reach;
        var pts = [{ x: c.x, y: c.y }];
        jag(c.x, c.y, bx, by, reach * 0.45, 4, pts);
        P.bl.push(pts);
        if (Math.random() < 0.6) { // 곁가지
          var m = pts[Math.floor(pts.length * (0.3 + Math.random() * 0.4))], sa2 = ba + (Math.random() < 0.5 ? -1 : 1) * (0.5 + Math.random() * 0.6), sl = reach * (0.25 + Math.random() * 0.3);
          var br = [{ x: m.x, y: m.y }];
          jag(m.x, m.y, m.x + Math.cos(sa2) * sl, m.y + Math.sin(sa2) * sl, sl * 0.5, 3, br);
          P.bl.push(br);
        }
      }
    }
    var fa = Math.max(0, 1 - pe);
    ctx.strokeStyle = "rgba(255,200,40," + (0.2 * fa).toFixed(3) + ")";
    ctx.lineWidth = 16 * pw * fa + 2;
    line(ctx, P.ring); ctx.stroke();
    ctx.strokeStyle = "rgba(255,206,50," + (0.85 * fa).toFixed(3) + ")";
    ctx.lineWidth = 5 * pw * fa + 1;
    line(ctx, P.ring); ctx.stroke();
    if (pe < 0.85) {
      ctx.lineWidth = 3.2 * pw;
      for (i = 0; i < P.bl.length; i++) { line(ctx, P.bl[i]); ctx.stroke(); }
    }
    ctx.shadowBlur = 0;
    ctx.strokeStyle = "rgba(255,255,235," + fa.toFixed(3) + ")";
    ctx.lineWidth = 1.6;
    line(ctx, P.ring); ctx.stroke();
    if (pe < 0.85) for (i = 0; i < P.bl.length; i++) { line(ctx, P.bl[i]); ctx.stroke(); }
    // ⑤ 튀는 불티: 하양 → 노랑 → 주황으로 식으며 꼬리를 끌고 떨어짐
    for (i = 0; i < P.embers.length; i++) {
      var em = P.embers[i], dk = (1 - Math.exp(-em.k * e)) / em.k, x = c.x + em.vx * dk, y = c.y + em.vy * dk + 380 * e * e;
      var dk2 = (1 - Math.exp(-em.k * Math.max(0, e - 0.035))) / em.k, tx = c.x + em.vx * dk2, ty = c.y + em.vy * dk2 + 380 * (e - 0.035) * (e - 0.035);
      var heat = Math.max(0, 1 - pe * (1.2 - em.hot * 0.5));
      ctx.strokeStyle = heat > 0.6 ? "rgba(255,255,220," + heat.toFixed(3) + ")" : heat > 0.3 ? "rgba(255,214,70," + (heat * 1.4).toFixed(3) + ")" : "rgba(255,130,30," + (heat * 2).toFixed(3) + ")";
      ctx.lineWidth = 1.2 + 1.8 * heat;
      ctx.beginPath(); ctx.moveTo(tx, ty); ctx.lineTo(x, y); ctx.stroke();
    }
    // ⑥ 그을린 자국: 주황 테가 남았다 사라짐
    if (pe > 0.2) {
      ctx.globalCompositeOperation = "source-over";
      var sc = Math.min(1, (pe - 0.2) * 4) * (1 - pe);
      ctx.strokeStyle = "rgba(255,120,30," + (0.5 * sc).toFixed(3) + ")";
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(c.x, c.y, 16 * pw, 0, Math.PI * 2); ctx.stroke();
      ctx.globalCompositeOperation = "lighter";
    }
  }

  S.zap = {
    add: function (P, perfect, power) {
      if (!P || P.length < 2) return;
      zaps.push({ P: P, len: lengthOf(P), t: performance.now() / 1000, pw: perfect ? 1.25 : 0.95 * Math.min(1.2, power || 1), pts: null, ft: -1, popped: false, sparks: [] });
      if (zaps.length > 5) zaps.shift();
      crackle(perfect ? 1 : 0.7);
    },
    draw: function (ctx, tn) {
      zaps = zaps.filter(function (z) {
        var e = tn - z.t;
        if (e > LIFE) return false;
        var run = Math.min(1, e / RUN), head = z.len * (1 - Math.pow(1 - run, 2));
        var fade = e < RUN ? 1 : Math.max(0, 1 - (e - RUN) / (LINE - RUN));
        var frame = Math.floor(e * 30);
        if (frame !== z.ft) { // 1/30초마다 새 번개
          z.ft = frame;
          z.pts = bolt(z.P, z.len, head, 7 * z.pw);
          z.pts2 = bolt(z.P, z.len, head, 11 * z.pw);
          z.forks = [];
          for (var f = 0; f < 3; f++) {
            var q = at(z.P, Math.random() * head), side = Math.random() < 0.5 ? -1 : 1, a = q.a + side * (0.6 + Math.random() * 0.9), l = 14 + Math.random() * 26 * z.pw;
            z.forks.push([{ x: q.x, y: q.y }, { x: q.x + Math.cos(a) * l * 0.5 + (Math.random() - 0.5) * 8, y: q.y + Math.sin(a) * l * 0.5 + (Math.random() - 0.5) * 8 }, { x: q.x + Math.cos(a) * l, y: q.y + Math.sin(a) * l }]);
          }
        }
        ctx.save();
        ctx.globalCompositeOperation = "lighter";
        ctx.lineCap = "round";
        ctx.lineJoin = "round";
        // 바깥 노란 빛
        ctx.strokeStyle = "rgba(255,200,40," + (0.22 * fade).toFixed(3) + ")"; // 빛 번짐 (shadowBlur 대신 굵고 옅은 선 — 폰에서 훨씬 가벼움)
        ctx.lineWidth = 24 * z.pw;
        line(ctx, z.pts);
        ctx.stroke();
        ctx.strokeStyle = "rgba(255,206,40," + (0.75 * fade).toFixed(3) + ")";
        ctx.lineWidth = 9 * z.pw;
        line(ctx, z.pts);
        ctx.stroke();
        ctx.strokeStyle = "rgba(255,236,120," + (0.55 * fade).toFixed(3) + ")";
        ctx.lineWidth = 3 * z.pw;
        line(ctx, z.pts2);
        ctx.stroke();
        for (var k = 0; k < z.forks.length; k++) { line(ctx, z.forks[k]); ctx.stroke(); }
        // 하얀 심
        ctx.shadowBlur = 0;
        ctx.strokeStyle = "rgba(255,255,235," + fade.toFixed(3) + ")";
        ctx.lineWidth = 2.2 * z.pw;
        line(ctx, z.pts);
        ctx.stroke();
        // 흐르는 머리
        var hd = z.pts[z.pts.length - 1];
        if (e < RUN + 0.03) {
          var g = ctx.createRadialGradient(hd.x, hd.y, 0, hd.x, hd.y, 36 * z.pw);
          g.addColorStop(0, "rgba(255,255,220,1)");
          g.addColorStop(0.35, "rgba(255,220,60,0.8)");
          g.addColorStop(1, "rgba(255,200,40,0)");
          ctx.fillStyle = g;
          ctx.fillRect(hd.x - 40 * z.pw, hd.y - 40 * z.pw, 80 * z.pw, 80 * z.pw);
        }
        // 끝에 닿으면 파직 터짐
        if (run >= 1) {
          if (!z.popped) {
            z.popped = true;
            z.pop = popInit(z.pw);
            if (L.fx && L.fx.shake) L.fx.shake(4 * z.pw);
            crackle(0.8 * z.pw, 900);
          }
          drawPop(ctx, z, hd, e - RUN, frame);
        }
        ctx.restore();
        return true;
      });
    }
  };
})();
