/**
 * 손맛 실험실 — 메인 루프 · 입력 · 판 그리기 (lab v1)
 * 획 규칙: 시작 관문에서 박자에 맞춰 누르고(가장 가까운 박 = 출발 박),
 *          그 획의 박자 수(1박/2박)만큼 뒤의 박에 맞춰 손을 뗀다 → 그 차이로 박자 판정.
 */
(function () {
  var L = window.GangsiLab;
  var audio = L.audio;
  var judge = L.judge;
  var fx = L.fx;

  var canvas = document.getElementById("lab-canvas");
  var ctx = canvas.getContext("2d");
  var dpr = 1;
  var viewW = 0;
  var viewH = 0;
  var scale = 1;
  var offX = 0;
  var offY = 0;

  var strokeId = "hline";
  var active = null;
  var combo = 0;
  var maxCombo = 0;
  var history = [];
  var HISTORY_MAX = 24;
  var lastResult = null;
  var calib = null;
  var CALIB_TAPS = 8;
  var lastFrameMs = 0;
  var speedSm = 0;
  var INK = "#1d1712";
  var GRADE_POWER = { PERFECT: 1, GREAT: 0.75, GOOD: 0.5, MISS: 0 };

  // ---------- 화면 크기 ----------
  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 3);
    viewW = window.innerWidth;
    viewH = window.innerHeight;
    canvas.width = Math.round(viewW * dpr);
    canvas.height = Math.round(viewH * dpr);
    canvas.style.width = viewW + "px";
    canvas.style.height = viewH + "px";
    scale = Math.min(viewW / L.BOARD_W, viewH / L.BOARD_H);
    offX = (viewW - L.BOARD_W * scale) / 2;
    offY = (viewH - L.BOARD_H * scale) / 2;
  }

  function toBoard(e) {
    var rect = canvas.getBoundingClientRect();
    return { x: (e.clientX - rect.left - offX) / scale, y: (e.clientY - rect.top - offY) / scale };
  }

  // ---------- 메트로놈 ----------
  function startMetronome() {
    active = null;
    if (audio.start(L.settings.bpm)) L.ui.setMetroLabel(true);
    else L.ui.toast("이 브라우저는 Web Audio 를 지원하지 않아요");
  }

  function stopMetronome() {
    audio.stop();
    audio.setBrushSpeed(0);
    active = null;
    if (calib) endCalib(false);
    L.ui.setMetroLabel(false);
  }

  // ---------- 지연 보정 도우미 ----------
  function startCalib() {
    if (calib) {
      endCalib(false);
      return;
    }
    if (!audio.isRunning()) startMetronome();
    active = null;
    calib = { taps: [] };
    L.ui.setCalibLabel(true);
    L.ui.toast("딸깍 소리에 맞춰 화면을 8번 톡톡!");
  }

  function endCalib(done) {
    if (done && calib && calib.taps.length) {
      var sum = 0;
      for (var i = 0; i < calib.taps.length; i++) sum += calib.taps[i];
      var avg = Math.round(sum / calib.taps.length);
      L.settings.offsetMs = L.clamp(avg, -200, 300);
      L.saveSettings();
      L.ui.refresh();
      audio.playDing();
      fx.popup("보정 완료", "지연 보정 " + (avg > 0 ? "+" : "") + avg + "ms 저장", "#ffd457", 0.9, 270, 470);
    }
    calib = null;
    L.ui.setCalibLabel(false);
  }

  function calibTap(e) {
    var t = audio.eventTime(e);
    var nearest = Math.round(audio.beatPos(t));
    var err = (t - audio.beatTime(nearest)) * 1000;
    if (Math.abs(err) > audio.getBeatSec() * 1000 * 0.4) {
      L.ui.toast("박자에서 너무 멀어요. 딸깍에 맞춰 다시!");
      return;
    }
    calib.taps.push(err);
    fx.burst(270, 470, 5, 0.5, INK);
    L.ui.vibrate(10);
    if (calib.taps.length >= CALIB_TAPS) endCalib(true);
  }

  // ---------- 획 입력 ----------
  function onDown(e) {
    e.preventDefault();
    audio.unlock();
    if (!audio.isRunning()) {
      startMetronome();
      L.ui.toast("메트로놈 시작! 딸깍에 맞춰 그어 보세요");
      return;
    }
    if (calib) {
      calibTap(e);
      return;
    }
    if (active) return;
    try {
      canvas.setPointerCapture(e.pointerId);
    } catch (err) {}
    var pt = toBoard(e);
    var tDown = audio.eventTime(e) - L.settings.offsetMs / 1000;
    var b0 = Math.round(audio.beatPos(tDown));
    var beats = L.settings.strokeBeats[strokeId] || 1;
    var tr = judge.createTracker(L.STROKES[strokeId]);
    judge.feed(tr, pt.x, pt.y, tDown);
    L.fire.begin(L.STROKES[strokeId].path, tr.points);
    L.fire.move(pt.x, pt.y);
    active = {
      pointerId: e.pointerId,
      tracker: tr,
      startBeat: b0,
      targetBeat: b0 + beats,
      beats: beats,
      lastX: pt.x,
      lastY: pt.y,
      lastTs: e.timeStamp,
      lastMoveMs: performance.now()
    };
    speedSm = 0;
  }

  function onMove(e) {
    if (!active || e.pointerId !== active.pointerId) return;
    e.preventDefault();
    var list = e.getCoalescedEvents ? e.getCoalescedEvents() : null;
    if (!list || !list.length) list = [e];
    for (var i = 0; i < list.length; i++) {
      var ev = list[i];
      var pt = toBoard(ev);
      var d = L.dist(active.lastX, active.lastY, pt.x, pt.y);
      var dtMs = ev.timeStamp - active.lastTs;
      if (dtMs > 0 && dtMs < 200) {
        var speed = (d / dtMs) * 1000;
        speedSm = speedSm * 0.6 + speed * 0.4;
      }
      judge.feed(active.tracker, pt.x, pt.y, audio.eventTime(ev) - L.settings.offsetMs / 1000);
      L.fire.move(pt.x, pt.y);
      active.lastX = pt.x;
      active.lastY = pt.y;
      active.lastTs = ev.timeStamp;
    }
    active.lastMoveMs = performance.now();
    audio.setBrushSpeed(speedSm);
  }

  function onUp(e) {
    if (!active || e.pointerId !== active.pointerId) return;
    var a = active;
    active = null;
    audio.setBrushSpeed(0);
    if (e.type === "pointercancel") {
      L.fire.cancel();
      return;
    }
    var pt = toBoard(e);
    var tUp = audio.eventTime(e) - L.settings.offsetMs / 1000;
    judge.feed(a.tracker, pt.x, pt.y, tUp);
    L.fire.move(pt.x, pt.y);
    if (L.pathLength(a.tracker.points) < 20) {
      L.fire.cancel();
      L.ui.toast("톡 누르기 말고, 쭉 그어 주세요");
      return;
    }
    var errMs = (tUp - audio.beatTime(a.targetBeat)) * 1000;
    var shape = judge.shapeResult(a.tracker);
    var beatErrs = judge.beatGateErrors(a.tracker, function (at) {
      return audio.beatTime(a.startBeat + at * a.beats);
    });
    var res = judge.finalJudge(errMs, shape, beatErrs);
    applyResult(res, a, pt);
  }

  function applyResult(res, a, pt) {
    var s = L.settings;
    var g = res.grade;
    var gf = GRADE_POWER[g];
    if (g !== "MISS") {
      combo++;
      if (combo > maxCombo) maxCombo = combo;
    } else {
      combo = 0;
    }
    // 콤보가 쌓일수록 효과 배율이 1 → 최대 2배
    var cm = 1 + Math.min(combo, 40) / 40;
    lastResult = res;

    if (Math.abs(res.errMs) < audio.getBeatSec() * 1000 * 0.75) {
      history.push({ err: res.errMs, grade: res.timingGrade });
      if (history.length > HISTORY_MAX) history.shift();
    }

    var ideal = L.STROKES[strokeId].path;
    if (g !== "MISS") {
      fx.hitstop(s.hitstopMs * (0.5 + 0.5 * gf) * Math.min(1.4, cm));
      fx.shake(s.shakePx * gf * cm);
      fx.burst(pt.x, pt.y, Math.round(s.particles * gf * cm), 0.6 + 0.5 * gf * cm, INK);
      if (g === "PERFECT") fx.burst(pt.x, pt.y, Math.round(s.particles * 0.3 * cm), 0.9, "#ffd457");
      fx.flash(0.5 * gf * cm);
      fx.snap(a.tracker.points, ideal, g, gf * cm);
      audio.playChak(0.5 + 0.6 * gf + (cm - 1) * 0.6, g === "PERFECT");
      L.ui.vibrate(Math.round(10 + 14 * gf * cm));
    } else {
      fx.snap(a.tracker.points, ideal, "MISS", 0);
      fx.burst(pt.x, pt.y, 4, 0.4, "#6b5d50");
      fx.shatter(pt.x, pt.y);
      fx.danger();
      audio.playMiss();
      L.ui.vibrate([8, 40, 8]);
    }

    var sub = (res.errMs > 0 ? "+" : "") + Math.round(res.errMs) + "ms " + (res.errMs > 0 ? "늦음" : "빠름");
    if (res.reason) sub += " · " + res.reason;
    if (g !== "MISS") {
      L.fire.end(true, { text: g, sub: sub, scale: g === "PERFECT" ? 1.1 : 1 });
    } else {
      L.fire.end(false);
      fx.popup(g, sub, L.GRADE_COLOR[g], 1, 270, 300);
    }
    if (g !== "MISS" && combo > 0 && combo % 10 === 0) {
      fx.popup(combo + " 콤보!", "", "#ffb347", 1.2, 270, 215);
    }
  }

  // ---------- 그리기 ----------
  function beatBounce(now) {
    if (!audio.isRunning()) return 0;
    var pos = audio.beatPos(now);
    if (pos < 0) return 0;
    return Math.exp(-(pos - Math.floor(pos)) * 7);
  }

  function drawPaper(bounce) {
    var k = 1 + 0.012 * bounce;
    ctx.save();
    ctx.translate(270, 460);
    ctx.scale(k, k);
    ctx.translate(-270, -460);
    ctx.fillStyle = "#f3c84c";
    ctx.fillRect(60, 260, 420, 400);
    ctx.strokeStyle = "#c62b22";
    ctx.lineWidth = 6;
    ctx.strokeRect(72, 272, 396, 376);
    ctx.lineWidth = 2;
    ctx.strokeRect(84, 284, 372, 352);
    ctx.restore();
  }

  function drawGuide(stroke, now) {
    // 흐린 가이드 획
    ctx.save();
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.strokeStyle = "rgba(60,40,20,0.18)";
    ctx.lineWidth = 30;
    ctx.beginPath();
    ctx.moveTo(stroke.path[0].x, stroke.path[0].y);
    for (var i = 1; i < stroke.path.length; i++) ctx.lineTo(stroke.path[i].x, stroke.path[i].y);
    ctx.stroke();

    // 끝 화살표
    var p1 = stroke.path[stroke.path.length - 2];
    var p2 = stroke.path[stroke.path.length - 1];
    var ang = Math.atan2(p2.y - p1.y, p2.x - p1.x);
    ctx.fillStyle = "rgba(60,40,20,0.3)";
    ctx.beginPath();
    ctx.moveTo(p2.x + Math.cos(ang) * 26, p2.y + Math.sin(ang) * 26);
    ctx.lineTo(p2.x + Math.cos(ang + 2.4) * 22, p2.y + Math.sin(ang + 2.4) * 22);
    ctx.lineTo(p2.x + Math.cos(ang - 2.4) * 22, p2.y + Math.sin(ang - 2.4) * 22);
    ctx.closePath();
    ctx.fill();

    // 관문
    var passed = active ? active.tracker.idx : 0;
    ctx.font = "800 18px sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    for (var g = 0; g < stroke.gates.length; g++) {
      var gate = stroke.gates[g];
      var r = L.gateRadius(gate);
      var done = g < passed;
      ctx.beginPath();
      ctx.arc(gate.x, gate.y, r, 0, Math.PI * 2);
      ctx.fillStyle = done ? "rgba(90,200,120,0.35)" : "rgba(255,255,255,0.12)";
      ctx.fill();
      ctx.setLineDash(done ? [] : [7, 6]);
      ctx.lineWidth = gate.kind === "corner" ? 3 : 2;
      ctx.strokeStyle = done ? "rgba(40,140,70,0.9)" : gate.kind === "corner" ? "rgba(198,43,34,0.75)" : typeof gate.at === "number" ? "rgba(120,60,200,0.85)" : "rgba(60,40,20,0.55)";
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = typeof gate.at === "number" ? "rgba(120,60,200,0.95)" : "rgba(60,40,20,0.7)";
      var label = typeof gate.at === "number" ? "♪" : String(g + 1);
      ctx.fillText(label, gate.x, gate.y + (gate.y < 470 ? -r - 12 : r + 14));
    }
    ctx.restore();

    // 박자 관문(♪) 예고 원: 그 꼭짓점을 지나야 할 박자에 닫힘
    if (active && audio.isRunning() && !calib) {
      var bsec = audio.getBeatSec();
      for (var q = active.tracker.idx; q < stroke.gates.length; q++) {
        var bg = stroke.gates[q];
        if (typeof bg.at !== "number") continue;
        var Tq = audio.beatTime(active.startBeat + bg.at * active.beats);
        var remq = (Tq - now) / bsec;
        if (remq > 1 || remq < -0.3) continue;
        ctx.beginPath();
        ctx.arc(bg.x, bg.y, L.gateRadius(bg) * (1 + 1.8 * Math.max(0, remq)), 0, Math.PI * 2);
        ctx.lineWidth = remq <= 0 ? 5 : 3;
        ctx.strokeStyle = "rgba(140,70,230," + (0.4 + 0.5 * (1 - Math.max(0, remq))).toFixed(3) + ")";
        ctx.stroke();
      }
    }

    // 예고 원
    if (!audio.isRunning() || calib) return;
    var bs = audio.getBeatSec();
    if (active) {
      var end = stroke.gates[stroke.gates.length - 1];
      var T = audio.beatTime(active.targetBeat);
      var rem = (T - now) / (active.beats * bs);
      var base = L.gateRadius(end);
      ctx.beginPath();
      ctx.arc(end.x, end.y, base * (1 + 2.2 * Math.max(0, rem)), 0, Math.PI * 2);
      ctx.lineWidth = rem <= 0 ? 6 : 4;
      ctx.strokeStyle = rem <= 0 ? "rgba(255,90,70,0.9)" : "rgba(198,43,34," + (0.35 + 0.55 * (1 - rem)).toFixed(3) + ")";
      ctx.stroke();
    } else {
      var start = stroke.gates[0];
      var pos = audio.beatPos(now);
      var nb = audio.beatTime(Math.ceil(pos));
      var r0 = (nb - now) / bs;
      ctx.beginPath();
      ctx.arc(start.x, start.y, L.gateRadius(start) * (1 + 1.6 * r0), 0, Math.PI * 2);
      ctx.lineWidth = 3;
      ctx.strokeStyle = "rgba(60,40,20," + (0.2 + 0.5 * (1 - r0)).toFixed(3) + ")";
      ctx.stroke();
    }
  }

  function drawLiveTrail() {
    if (!active) return;
    var pts = active.tracker.points;
    var w = L.clamp(22 - speedSm / 160, 10, 22); // 빠를수록 가늘게(갈필 느낌)
    L.inkPath(ctx, pts, w, INK, 0.9);
  }

  function drawHud(now, bounce) {
    var s = L.settings;
    var st = L.STROKES[strokeId];
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = "#cabfa4";
    ctx.font = "600 17px sans-serif";
    ctx.fillText(
      s.bpm + " BPM · " + st.label + " · " + (s.strokeBeats[strokeId] || 1) + "박 · 보정 " + (s.offsetMs > 0 ? "+" : "") + s.offsetMs + "ms",
      270, 172
    );

    // 박자 점 4개
    var pos = audio.isRunning() ? audio.beatPos(now) : -1;
    var cur = pos >= 0 ? Math.floor(pos) % 4 : -1;
    for (var i = 0; i < 4; i++) {
      var on = i === cur;
      ctx.beginPath();
      ctx.arc(225 + i * 30, 198, on ? 8 + 4 * bounce : 6, 0, Math.PI * 2);
      ctx.fillStyle = on ? (i === 0 ? "#ff6a5c" : "#ffd457") : "rgba(255,255,255,0.18)";
      ctx.fill();
    }

    // 콤보 — 쌓일수록 커짐
    if (combo > 0) {
      var size = 26 + Math.min(combo, 40) * 0.6 + 6 * bounce;
      ctx.font = "900 " + size.toFixed(1) + "px sans-serif";
      ctx.fillStyle = combo >= 20 ? "#ffb347" : "#fbf4e2";
      ctx.fillText(combo + " COMBO", 270, 236);
    }

    // 안내 문구
    var beats = s.strokeBeats[strokeId] || 1;
    var hint;
    if (!audio.isRunning()) hint = "▶ 시작을 누르면 딸깍 소리가 나요";
    else if (calib) hint = "";
    else if (active) hint = beats + "박 뒤, 빨간 원이 닫힐 때 손 떼기!";
    else hint = "① 관문에서 딸깍에 맞춰 누르고 → " + beats + "박 뒤 끝 관문에서 떼기";
    ctx.font = "600 17px sans-serif";
    ctx.fillStyle = "#fbf4e2";
    ctx.fillText(hint, 270, 684);

    if (lastResult) {
      var sh = lastResult.shape;
      var dirs = sh.dirs.map(function (d) { return L.DIR_ARROW[d]; }).join("") || "-";
      var want = st.dirs.map(function (d) { return L.DIR_ARROW[d]; }).join("");
      ctx.font = "500 15px sans-serif";
      ctx.fillStyle = "#cabfa4";
      ctx.fillText(
        "관문 " + sh.passed + "/" + sh.total + (sh.gatesOk ? " ✓" : " ✗") +
          " · 방향 " + dirs + (sh.dirOk ? " ✓" : " ✗ (목표 " + want + ")") +
          (lastResult.beatErrs && lastResult.beatErrs.length
            ? " · ♪ " + lastResult.beatErrs.map(function (v) { return v === null ? "×" : (v > 0 ? "+" : "") + Math.round(v); }).join("/") + "ms"
            : " · 최고 콤보 " + maxCombo),
        270, 708
      );
    }
  }

  function drawGraph() {
    var s = L.settings;
    var x0 = 40;
    var x1 = 500;
    var cy = 790;
    var hh = 52;
    var range = Math.max(s.goodMs * 1.2, 60);
    ctx.fillStyle = "rgba(0,0,0,0.35)";
    ctx.fillRect(x0, cy - hh - 6, x1 - x0, hh * 2 + 12);
    // 판정 띠
    var gH = (s.greatMs / range) * hh;
    var pH = (s.perfectMs / range) * hh;
    ctx.fillStyle = "rgba(127,224,255,0.10)";
    ctx.fillRect(x0, cy - gH, x1 - x0, gH * 2);
    ctx.fillStyle = "rgba(255,212,87,0.16)";
    ctx.fillRect(x0, cy - pH, x1 - x0, pH * 2);
    ctx.strokeStyle = "rgba(255,255,255,0.4)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(x0, cy);
    ctx.lineTo(x1, cy);
    ctx.stroke();

    ctx.font = "600 13px sans-serif";
    ctx.textAlign = "left";
    ctx.fillStyle = "rgba(255,255,255,0.55)";
    ctx.fillText("▲ 빠름", x0 + 6, cy - hh + 6);
    ctx.fillText("▼ 늦음", x0 + 6, cy + hh - 4);

    var slot = (x1 - x0 - 70) / HISTORY_MAX;
    for (var i = 0; i < history.length; i++) {
      var h = history[i];
      var bx = x0 + 64 + i * slot;
      var v = L.clamp(h.err / range, -1, 1) * hh;
      ctx.fillStyle = L.GRADE_COLOR[h.grade];
      ctx.fillRect(bx, Math.min(cy, cy + v), Math.max(3, slot - 3), Math.max(2, Math.abs(v)));
    }

    ctx.textAlign = "center";
    ctx.font = "700 17px sans-serif";
    if (!history.length) {
      ctx.fillStyle = "#cabfa4";
      ctx.fillText("판정 차이(ms)가 여기에 쌓여요", 270, cy + hh + 28);
      return;
    }
    var recent = history.slice(-8);
    var sum = 0;
    for (var k = 0; k < recent.length; k++) sum += recent[k].err;
    var avg = Math.round(sum / recent.length);
    var last = Math.round(history[history.length - 1].err);
    var verdict = Math.abs(avg) <= 15 ? "딱 맞아요 👍" : avg > 0 ? "조금 늦게 떼요 → 더 빨리!" : "조금 빨리 떼요 → 참았다가!";
    ctx.fillStyle = "#fbf4e2";
    ctx.fillText(
      "방금 " + (last > 0 ? "+" : "") + last + "ms · 최근 " + recent.length + "회 평균 " + (avg > 0 ? "+" : "") + avg + "ms · " + verdict,
      270, cy + hh + 28
    );
  }

  function drawCalib(now, bounce) {
    ctx.fillStyle = "rgba(18,13,22,0.78)";
    ctx.fillRect(60, 260, 420, 400);
    var r = 90 + 22 * bounce;
    ctx.beginPath();
    ctx.arc(270, 470, r, 0, Math.PI * 2);
    ctx.fillStyle = "rgba(255,212,87," + (0.15 + 0.35 * bounce).toFixed(3) + ")";
    ctx.fill();
    ctx.lineWidth = 4;
    ctx.strokeStyle = "#ffd457";
    ctx.stroke();
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = "#fbf4e2";
    ctx.font = "900 40px sans-serif";
    ctx.fillText("톡!", 270, 470);
    ctx.font = "700 20px sans-serif";
    ctx.fillText("딸깍 소리에 맞춰 아무 데나 톡 (" + calib.taps.length + "/" + CALIB_TAPS + ")", 270, 310);
    ctx.font = "500 15px sans-serif";
    ctx.fillStyle = "#cabfa4";
    ctx.fillText("화면 말고 소리에 맞추세요. 끝나면 평균이 지연 보정에 들어가요", 270, 620);
    for (var i = 0; i < calib.taps.length; i++) {
      var v = calib.taps[i];
      ctx.fillStyle = "#7fe0ff";
      ctx.font = "600 14px sans-serif";
      ctx.fillText((v > 0 ? "+" : "") + Math.round(v) + "ms", 120 + (i % 4) * 100, 560 + Math.floor(i / 4) * 24);
    }
  }

  function frame(ts) {
    var dt = lastFrameMs ? Math.min(0.05, (ts - lastFrameMs) / 1000) : 0.016;
    lastFrameMs = ts;
    fx.update(dt);
    if (active && performance.now() - active.lastMoveMs > 70) {
      speedSm *= 0.5;
      audio.setBrushSpeed(speedSm < 30 ? 0 : speedSm);
    }

    var now = audio.now();
    var bounce = beatBounce(now);
    L.ui.bounce(bounce);

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = "#120d16";
    ctx.fillRect(0, 0, viewW, viewH);
    // 박자마다 배경이 살짝 밝아짐
    var glow = 0.05 + 0.07 * bounce * (1 + Math.min(combo, 40) / 40);
    var grd = ctx.createRadialGradient(viewW / 2, viewH * 0.45, 10, viewW / 2, viewH * 0.45, Math.max(viewW, viewH) * 0.7);
    grd.addColorStop(0, "rgba(120,80,160," + glow.toFixed(3) + ")");
    grd.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = grd;
    ctx.fillRect(0, 0, viewW, viewH);

    var sh = fx.getShake();
    ctx.translate(offX + sh.x * scale, offY + sh.y * scale);
    ctx.scale(scale, scale);

    drawPaper(bounce);
    var stroke = L.STROKES[strokeId];
    if (calib) {
      drawCalib(now, bounce);
    } else {
      drawGuide(stroke, now);
      fx.drawWorld(ctx);
      drawLiveTrail();
    }
    drawHud(now, bounce);
    drawGraph();
    fx.drawPopups(ctx);

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    fx.drawFlash(ctx, viewW, viewH);
    requestAnimationFrame(frame);
  }

  // ---------- 시작 ----------
  L.ui.init({
    onStrokeChange: function (id) {
      strokeId = id;
      active = null;
      lastResult = null;
    },
    onBpmChange: function () {
      if (audio.isRunning()) startMetronome();
    },
    onToggleMetronome: function () {
      audio.unlock();
      if (audio.isRunning()) stopMetronome();
      else startMetronome();
    },
    onCalibrate: function () {
      audio.unlock();
      startCalib();
    }
  });

  canvas.addEventListener("pointerdown", onDown);
  canvas.addEventListener("pointermove", onMove);
  canvas.addEventListener("pointerup", onUp);
  canvas.addEventListener("pointercancel", onUp);
  window.addEventListener("resize", resize);
  document.addEventListener("visibilitychange", function () {
    if (document.hidden && audio.isRunning()) stopMetronome();
  });

  resize();
  requestAnimationFrame(frame);
})();
