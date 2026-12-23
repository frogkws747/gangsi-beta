/**
 * 손맛 이펙트 (stage_hitfx) — 잘 보이게 + 박진감 + 타격감
 * 1) 러시 미리보기: 단획 러시가 오면 다음 단획들을 ①②③ 번호와 함께 흐리게 미리 보여줌
 * 2) 지금 그을 획: 금빛 굵은 선 + 진행 방향으로 흐르는 화살표(›››)
 * 3) 박자 맥박: 박마다 획 칸 테두리가 금빛으로 번쩍
 * 4) 러시가 이어질수록 흔들림·멈춤이 커짐
 * 5) 손을 뗄 때: 금빛 선이 하얗게 번쩍 → 끝점에서 만화 프레임처럼 뚝뚝 끊기는 강렬한 터짐 + 금빛 파편
 * 6) 타격음: 북 "쿵" + 러시는 칠 때마다 음이 한 칸씩 올라감 (Web Audio 합성)
 * 7) 러시 마무리: 마지막 단획에 큰 X 베기 + "N연타!" 쾅, 10타 넘으면 화면이 붉게 번쩍
 * stage_board.js 다음, stage_main.js 전에 불러온다. (stage_main 은 건드리지 않고 S.neon.kick · L.fx.drawWorld 를 엿들음)
 */
(function () {
  var L = window.GangsiLab;
  var S = L.stage;
  var PX0 = 60, PY0 = 270, PW = 420, PH = 400, CX = 270, CY = 470;
  var GOLD = "255,206,92";

  function now() { return performance.now() / 1000; }
  function isDash(n) { return n && n.strokeId.indexOf("dash") === 0; }
  function figOf(n) { var st = n && L.STROKES[n.strokeId]; return st && st.shape ? st.shape : ""; } // 별·십자가·만자·X 그림 획이면 그 이름
  function isStar(n) { return !!figOf(n); }
  function beatOf(n) { return (n.t1 - n.t0) / n.beats; }

  // ---------- 경로 도우미 ----------
  function trace(ctx, P) {
    ctx.beginPath();
    ctx.moveTo(P[0].x, P[0].y);
    for (var i = 1; i < P.length; i++) ctx.lineTo(P[i].x, P[i].y);
  }
  function lengthOf(P) {
    var s = 0;
    for (var i = 1; i < P.length; i++) s += Math.hypot(P[i].x - P[i - 1].x, P[i].y - P[i - 1].y);
    return s;
  }
  function at(P, d) { // 길이 d 지점의 위치와 방향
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

  // ---------- 지금 노트 · 러시 묶음 ----------
  function chartNow() {
    if (!S.debug || S.debug.getMode() !== "playing") return null;
    var ch = S.debug.getChart();
    if (!ch) return null;
    for (var i = 0; i < ch.notes.length; i++) if (ch.notes[i].state === "pending") return { ch: ch, i: i, n: ch.notes[i] };
    return null;
  }
  // i 번째 노트가 들어 있는 러시의 [처음, 끝] 번호 (단획이 1.5박 이하 간격으로 이어진 묶음)
  // 그림 획은 같은 그림끼리만 한 묶음 (사이가 1.5박까지 벌어져도)
  function joined(p, q) {
    if (!isDash(p) || !isDash(q) || figOf(p) !== figOf(q)) return false;
    return q.startBeat - p.endBeat <= (figOf(p) ? 1.51 : 1.01);
  }
  function rushSpan(notes, i) {
    var a = i, b = i;
    while (a > 0 && joined(notes[a - 1], notes[a])) a--;
    while (b < notes.length - 1 && joined(notes[b], notes[b + 1])) b++;
    return [a, b];
  }

  // ---------- 1·2·3: 판 위 안내 (먹판 바로 위, 기존 안내선 아래) ----------
  function badge(ctx, x, y, num, hot, alpha) {
    ctx.globalAlpha = alpha;
    ctx.beginPath();
    ctx.arc(x, y, 13, 0, Math.PI * 2);
    ctx.fillStyle = hot ? "rgba(" + GOLD + ",0.95)" : "rgba(20,14,10,0.8)";
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = "rgba(" + GOLD + ",0.9)";
    ctx.stroke();
    ctx.fillStyle = hot ? "#2a1606" : "rgba(" + GOLD + ",1)";
    ctx.font = "900 16px sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(String(num), x, y + 1);
  }
  function goldLine(ctx, P, t, n, strong) {
    var B = beatOf(n), k = Math.max(0, Math.min(1, 1 - (n.t0 - t) / (1.5 * B))); // 다가올수록 진해짐
    ctx.save();
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    // 빛 번짐: shadowBlur(매 프레임 폰에 무거움) 대신 굵고 옅은 선 2겹
    trace(ctx, P);
    ctx.strokeStyle = "rgba(" + GOLD + "," + ((0.1 + 0.12 * k) * strong).toFixed(3) + ")";
    ctx.lineWidth = 34 + 14 * k;
    ctx.stroke();
    ctx.strokeStyle = "rgba(" + GOLD + "," + ((0.2 + 0.15 * k) * strong).toFixed(3) + ")";
    ctx.lineWidth = 22;
    ctx.stroke();
    ctx.strokeStyle = "rgba(" + GOLD + "," + (0.45 + 0.5 * k) * strong + ")";
    ctx.lineWidth = 14;
    ctx.stroke();
    ctx.strokeStyle = "rgba(255,250,225," + (0.5 + 0.5 * k) * strong + ")";
    ctx.lineWidth = 4;
    trace(ctx, P);
    ctx.stroke();
    // 진행 방향으로 흐르는 ›››
    var len = lengthOf(P), gap = 30, off = (t * 90) % gap;
    ctx.strokeStyle = "rgba(60,26,4," + 0.85 * strong + ")";
    ctx.lineWidth = 3.2;
    for (var d = off + 8; d < len - 10; d += gap) {
      var q = at(P, d), c = Math.cos(q.a), s = Math.sin(q.a);
      ctx.beginPath();
      ctx.moveTo(q.x - 6 * c - 6 * s, q.y - 6 * s + 6 * c);
      ctx.lineTo(q.x + 2 * c, q.y + 2 * s);
      ctx.lineTo(q.x - 6 * c + 6 * s, q.y - 6 * s - 6 * c);
      ctx.stroke();
    }
    ctx.restore();
  }
  function under(ctx, bounce) {
    hook();
    // 3) 박자 맥박
    var b = Math.max(0, Math.min(1, bounce || 0));
    if (b > 0.02 && S.debug && S.debug.getMode() === "playing") {
      ctx.save();
      ctx.strokeStyle = "rgba(" + GOLD + "," + (0.18 * b).toFixed(3) + ")"; // 번짐도 굵은 옅은 선으로
      ctx.lineWidth = 16 * b + 4;
      ctx.strokeRect(PX0 + 6, PY0 + 6, PW - 12, PH - 12);
      ctx.strokeStyle = "rgba(" + GOLD + "," + (0.55 * b).toFixed(3) + ")";
      ctx.lineWidth = 3 + 3 * b;
      ctx.strokeRect(PX0 + 6, PY0 + 6, PW - 12, PH - 12);
      ctx.restore();
    }
    var c = chartNow();
    if (!c) return;
    if (S.tapMode && S.tap && S.tap.kindOf(c.n) !== "long") return; // 톡·쓱 노트는 stage_tap.js 가 그림
    var t = S.debug.songTime(), n = c.n, B = beatOf(n);
    if (t < n.t0 - 1.5 * B - 0.25) return;
    var notes = c.ch.notes;
    // 1) 러시 미리보기: 앞으로 올 단획 4개까지, 번호 붙여 흐리게
    var span = isDash(n) ? rushSpan(notes, c.i) : null;
    if (span && span[1] > span[0]) {
      for (var j = Math.min(span[1], c.i + 4); j > c.i; j--) {
        var P = L.STROKES[notes[j].strokeId].path, gr = S.guideGrow ? S.guideGrow(notes[j], t, B) : 1; // 다단히트도 하나씩 미리 그어짐
        if (gr <= 0) continue;
        if (gr < 1) { P = S.cutPath(P, gr); S.guideTip(ctx, P[P.length - 1], "rgba(" + GOLD + ","); }
        ctx.save();
        ctx.globalAlpha = 0.5 - 0.08 * (j - c.i);
        ctx.lineCap = "round";
        ctx.strokeStyle = "rgba(" + GOLD + ",0.6)";
        ctx.lineWidth = 8;
        ctx.setLineDash([10, 8]);
        trace(ctx, P);
        ctx.stroke();
        ctx.restore();
      }
    }
    // 그림 그리는 중: 이미 그은 획은 금빛으로 남아 그림이 점점 완성됨
    if (span && isStar(n)) {
      ctx.save();
      ctx.lineCap = "round";
      ctx.shadowColor = "rgba(" + GOLD + ",1)";
      ctx.shadowBlur = 14;
      ctx.strokeStyle = "rgba(255,226,140,0.9)";
      ctx.lineWidth = 7;
      for (var h = span[0]; h < c.i; h++) if (notes[h].state === "hit") { trace(ctx, L.STROKES[notes[h].strokeId].path); ctx.stroke(); }
      ctx.restore();
    }
    // 2) 지금 그을 획
    var st = L.STROKES[n.strokeId];
    goldLine(ctx, S.guideGrow ? S.cutPath(st.path, S.guideGrow(n, t, B)) : st.path, t, n, 1); // 시작 → 끝으로 미리 그어짐
    if (span && span[1] > span[0]) {
      ctx.save();
      for (var k = Math.min(span[1], c.i + 4); k >= c.i; k--) {
        var p0 = L.STROKES[notes[k].strokeId].path[0];
        badge(ctx, p0.x, p0.y - 22, k - span[0] + 1, k === c.i, k === c.i ? 1 : 0.75);
      }
      ctx.restore();
    }
  }

  // ---------- 5·7: 손 뗄 때 터짐 (모든 것 위) ----------
  var bursts = [], slashes = [], reds = 0, redT = -9;
  function release(n, grade, power, combo) {
    var st = L.STROKES[n.strokeId], P = st.path, end = P[P.length - 1];
    var perfect = grade === "PERFECT", shards = [];
    var len = lengthOf(P);
    for (var i = 0; i < 16; i++) { // 선을 따라 금빛 파편이 바깥으로
      var q = at(P, (i + Math.random()) / 16 * len), side = Math.random() < 0.5 ? -1 : 1;
      var a = q.a + side * (Math.PI / 2) + (Math.random() - 0.5) * 0.9, v = 160 + Math.random() * 260;
      shards.push({ x: q.x, y: q.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, r: 2 + Math.random() * 3.5, rot: Math.random() * 6 });
    }
    var spikes = [];
    for (var s = 0; s < 14; s++) spikes.push(0.55 + Math.random() * 0.6);
    bursts.push({ P: P, x: end.x, y: end.y, t: now(), pw: Math.min(1.6, 0.8 + 0.4 * power), perfect: perfect, shards: shards, spikes: spikes, rot: Math.random() * 6 });
    if (bursts.length > 6) bursts.shift();
    if (S.zap) S.zap.add(P, perfect, power); // 노란 전기가 라인 전체로 흐르다 끝에서 터짐 (stage_zap.js)
  }
  function star(ctx, x, y, r, spikes, rot, inner) {
    ctx.beginPath();
    for (var i = 0; i < spikes.length * 2; i++) {
      var a = rot + (i / (spikes.length * 2)) * Math.PI * 2;
      var rr = i % 2 ? r * inner : r * spikes[i >> 1];
      ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
    }
    ctx.closePath();
  }
  function drawBurst(ctx, b, tn) {
    var e = tn - b.t, F = Math.floor(e * 30); // 30프레임 끊어 그리기 → 만화 임팩트 느낌
    if (F > 11) return false;
    var pw = b.pw * (b.perfect ? 1.15 : 0.9);
    ctx.save();
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    // 금빛 선: 0~1프레임 하얗게 번쩍, 그 뒤 굵어지며 사라짐
    if (F <= 5) {
      ctx.globalCompositeOperation = "lighter";
      ctx.shadowColor = "rgba(" + GOLD + ",1)";
      ctx.shadowBlur = 30;
      ctx.strokeStyle = F <= 1 ? "rgba(255,255,255,1)" : "rgba(" + GOLD + "," + (1 - F / 6).toFixed(2) + ")";
      ctx.lineWidth = (F <= 1 ? 26 : 18 + F * 5) * pw;
      trace(ctx, b.P);
      ctx.stroke();
      ctx.globalCompositeOperation = "source-over";
      ctx.shadowBlur = 0;
    }
    // 끝점 터짐은 노란 전기(stage_zap.js)가 맡음 — 예전 태양 모양 별 프레임은 뺌
    // 금빛 파편
    ctx.globalAlpha = Math.max(0, 1 - e / 0.4);
    ctx.fillStyle = "rgba(" + GOLD + ",1)";
    for (var j = 0; j < b.shards.length; j++) {
      var sh = b.shards[j], d = 1 - Math.exp(-e * 5);
      var x = sh.x + sh.vx * d / 5, y = sh.y + sh.vy * d / 5 + 60 * e * e;
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(sh.rot + e * 12);
      ctx.fillRect(-sh.r * 1.6, -sh.r * 0.5, sh.r * 3.2, sh.r);
      ctx.restore();
    }
    ctx.restore();
    return true;
  }
  function drawSlash(ctx, s, tn) {
    var e = tn - s.t;
    if (e > 0.55) return false;
    var grow = Math.min(1, e / 0.1), fade = Math.max(0, 1 - Math.max(0, e - 0.12) / 0.43);
    var lines = [[PX0 + 10, PY0 + 10, PX0 + PW - 10, PY0 + PH - 10], [PX0 + PW - 10, PY0 + 10, PX0 + 10, PY0 + PH - 10]];
    ctx.save();
    ctx.lineCap = "round";
    ctx.globalCompositeOperation = "lighter";
    for (var i = 0; i < 2; i++) {
      var g = Math.max(0, Math.min(1, grow * 2 - i)); // 두 번째 획은 조금 늦게
      if (g <= 0) continue;
      var l = lines[i], x1 = l[0] + (l[2] - l[0]) * g, y1 = l[1] + (l[3] - l[1]) * g;
      ctx.shadowColor = s.hot ? "rgba(255,70,40,1)" : "rgba(" + GOLD + ",1)";
      ctx.shadowBlur = 30;
      ctx.strokeStyle = (s.hot ? "rgba(255,110,70," : "rgba(" + GOLD + ",") + fade.toFixed(2) + ")";
      ctx.lineWidth = 22 * fade + 4;
      ctx.beginPath(); ctx.moveTo(l[0], l[1]); ctx.lineTo(x1, y1); ctx.stroke();
      ctx.strokeStyle = "rgba(255,255,255," + fade.toFixed(2) + ")";
      ctx.lineWidth = 6 * fade + 1;
      ctx.beginPath(); ctx.moveTo(l[0], l[1]); ctx.lineTo(x1, y1); ctx.stroke();
    }
    ctx.globalCompositeOperation = "source-over";
    ctx.shadowBlur = 0;
    // "N연타!" 쾅
    var pop = e < 0.08 ? 2.2 - 1.2 * (e / 0.08) : 1, a = Math.min(1, (0.55 - e) / 0.2);
    ctx.globalAlpha = Math.max(0, a);
    ctx.translate(CX, CY);
    ctx.scale(pop, pop);
    ctx.rotate(-0.08);
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.font = "900 54px sans-serif";
    ctx.lineWidth = 10;
    ctx.strokeStyle = "#1a0b04";
    ctx.strokeText(s.n + "연타!", 0, 0);
    ctx.fillStyle = s.hot ? "#ff5a3a" : "rgb(" + GOLD + ")";
    ctx.fillText(s.n + "연타!", 0, 0);
    ctx.restore();
    return true;
  }
  // 그림 완성: 그은 그림 전체가 하얗게 번쩍 → 금빛으로 커지며 돌고 사라짐 + "☆ 별 완성!" 같은 글씨
  var stars = [];
  function drawFig(ctx, s, tn, scale, rot) {
    ctx.save();
    ctx.translate(CX, CY);
    ctx.rotate(rot);
    ctx.scale(scale, scale);
    ctx.translate(-CX, -CY);
    for (var i = 0; i < s.paths.length; i++) { trace(ctx, s.paths[i]); ctx.stroke(); }
    ctx.restore();
  }
  function drawStar(ctx, s, tn) {
    var e = tn - s.t;
    if (e > 0.9) return false;
    var F = Math.floor(e * 30), k = Math.min(1, e / 0.9), fade = 1 - k;
    ctx.save();
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.globalCompositeOperation = "lighter";
    ctx.shadowColor = "rgba(" + GOLD + ",1)";
    ctx.shadowBlur = 36;
    ctx.strokeStyle = F <= 2 ? "rgba(255,255,255,1)" : "rgba(" + GOLD + "," + fade.toFixed(2) + ")";
    ctx.lineWidth = (F <= 2 ? 22 : 14) * (0.4 + fade);
    drawFig(ctx, s, tn, 1, 0); // 그은 자리에서 번쩍
    ctx.lineWidth = 5 * fade + 1;
    ctx.strokeStyle = "rgba(255,240,190," + (0.8 * fade).toFixed(2) + ")";
    drawFig(ctx, s, tn, 1 + 1.3 * k, s.spin * k); // 커지며 도는 그림
    if (F <= 1) { ctx.fillStyle = "rgba(255,250,220,0.9)"; star(ctx, CX, CY, 120, [1, 1, 1, 1, 1], -Math.PI / 2, 0.38); ctx.fill(); }
    ctx.globalCompositeOperation = "source-over";
    ctx.shadowBlur = 0;
    var pop = e < 0.1 ? 2 - e / 0.1 : 1;
    ctx.globalAlpha = Math.min(1, fade * 2);
    ctx.translate(CX, CY);
    ctx.scale(pop, pop);
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.font = "900 40px sans-serif";
    ctx.lineWidth = 9;
    ctx.strokeStyle = "#1a0b04";
    ctx.strokeText(s.label, 0, 0);
    ctx.fillStyle = "rgb(" + GOLD + ")";
    ctx.fillText(s.label, 0, 0);
    ctx.restore();
    return true;
  }
  function over(ctx) {
    var tn = now();
    stars = stars.filter(function (s) { return drawStar(ctx, s, tn); });
    bursts = bursts.filter(function (b) { return drawBurst(ctx, b, tn); });
    if (S.zap) S.zap.draw(ctx, tn);
    slashes = slashes.filter(function (s) { return drawSlash(ctx, s, tn); });
    // 10타 넘는 마무리: 화면 가장자리가 붉게
    var e = tn - redT;
    if (e < 0.5) {
      var cv = ctx.canvas, a = (1 - e / 0.5) * 0.55;
      ctx.save();
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      var g = ctx.createRadialGradient(cv.width / 2, cv.height / 2, Math.min(cv.width, cv.height) * 0.3, cv.width / 2, cv.height / 2, Math.max(cv.width, cv.height) * 0.75);
      g.addColorStop(0, "rgba(255,40,20,0)");
      g.addColorStop(1, "rgba(255,40,20," + a.toFixed(3) + ")");
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, cv.width, cv.height);
      ctx.restore();
    }
  }

  // ---------- 6: 타격음 ----------
  function thump(power, pitch) {
    var A = L.audio, ac = A.getContext();
    if (!ac || ac.state !== "running") return;
    var t = ac.currentTime, o = ac.createOscillator(), g = ac.createGain();
    o.type = "sine";
    o.frequency.setValueAtTime(150 * pitch, t);
    o.frequency.exponentialRampToValueAtTime(48 * pitch, t + 0.16);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.55 * power, t + 0.005);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.22);
    o.connect(g); g.connect(A.getMaster());
    o.start(t); o.stop(t + 0.25);
    // 북 가죽 "탁"
    var nz = ac.createBufferSource(), f = ac.createBiquadFilter(), g2 = ac.createGain();
    nz.buffer = A.getNoise();
    f.type = "bandpass"; f.frequency.value = 1800; f.Q.value = 0.8;
    g2.gain.setValueAtTime(0.0001, t);
    g2.gain.exponentialRampToValueAtTime(0.3 * power, t + 0.002);
    g2.gain.exponentialRampToValueAtTime(0.0001, t + 0.05);
    nz.connect(f); f.connect(g2); g2.connect(A.getMaster());
    nz.start(t, Math.random() * 0.5, 0.06);
  }
  function buzz(p) {
    try { if (L.settings.vibrate && navigator.vibrate) navigator.vibrate(p); } catch (err) {}
  }

  // ---------- 판정 엿듣기 ----------
  var hooked = false, chain = 0, chainId = -9;
  function hook() {
    if (hooked || !S.neon || !S.debug || !L.fx) return;
    hooked = true;
    if (S.board) L.fx.snapInk = "#d9982c"; // 판정 뒤 남는 획: 검은 먹 → 금빛 (어두운 먹판에서 갈색 덩어리로 보이지 않게)
    var kick = S.neon.kick, miss = S.neon.missHit, dw = L.fx.drawWorld;
    S.neon.kick = function (power) {
      try { onHit(power || 1); } catch (err) {}
      return kick.apply(this, arguments);
    };
    S.neon.missHit = function () { chain = 0; return miss.apply(this, arguments); };
    L.fx.drawWorld = function (ctx) {
      var r = dw.apply(this, arguments);
      try { over(ctx); } catch (err) {}
      return r;
    };
  }
  function onHit(power) {
    var ch = S.debug.getChart(), n = null;
    if (!ch) return;
    for (var i = ch.notes.length - 1; i >= 0; i--) if (ch.notes[i].state === "hit") { n = ch.notes[i]; break; }
    if (!n) return;
    var grade = n.result ? n.result.grade : "GOOD";
    if (S.tapMode && S.tap) { // 톡·쓱 모드: 소리는 stage_tap.js 가 종류별로. 터짐은 일격에만
      if (S.tap.kindOf(n) === "long") release(n, grade, power * 1.3, 0);
      chain = 0;
      return;
    }
    release(n, grade, power, chain);
    if (!isDash(n)) { chain = 0; thump(Math.min(1, 0.6 + 0.3 * power), 1); return; }
    chain = n.id === chainId + 1 ? chain + 1 : 1;
    chainId = n.id;
    thump(0.8, 1 + Math.min(chain, 12) * 0.06);
    if (L.sfx && L.sfx.tick) L.sfx.tick(Math.min(9, chain - 1));
    L.fx.shake(2 + Math.min(chain, 12) * 0.7);
    var span = rushSpan(ch.notes, n.id);
    if (n.id === span[1] && isStar(n) && chain >= span[1] - span[0] + 1) { // 그림 획을 한 번도 안 놓치고 완성
      var fig = figOf(n), paths = [];
      for (var q = span[0]; q <= span[1]; q++) paths.push(L.STROKES[ch.notes[q].strokeId].path);
      stars.push({ t: now(), paths: paths, label: (L.FIGURE_NAME && L.FIGURE_NAME[fig]) || "완성!", spin: fig === "star" ? 1.2 : fig === "manja" ? 1.6 : 0.6 });
      L.fx.hitstop(110);
      L.fx.shake(12);
      L.fx.flash(0.9);
      thump(1, 0.7);
      if (L.sfx && L.sfx.whoosh) L.sfx.whoosh(1);
      [0, 1, 2, 3, 4].forEach(function (k) { setTimeout(function () { if (L.sfx && L.sfx.tick) L.sfx.tick(5 + k); }, 60 * k); }); // 반짝반짝 올라가는 소리
      buzz([20, 25, 20, 25, 50]);
    } else if (n.id === span[1] && chain >= 3) { // 러시 마무리
      var hot = chain >= 10;
      slashes.push({ t: now(), n: chain, hot: hot });
      L.fx.hitstop(90);
      L.fx.shake(10 + chain);
      L.fx.flash(0.8);
      thump(1, 0.8);
      if (L.sfx && L.sfx.whoosh) L.sfx.whoosh(1);
      if (hot) redT = now();
      buzz([25, 30, 45]);
    }
  }

  S.hitfx = { under: under, hook: hook };
})();
