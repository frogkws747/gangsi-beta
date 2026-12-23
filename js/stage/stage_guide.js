/**
 * 획 안내선 그리기 (stage_main.js 에서 떼어 냄 — 파일당 700줄 규칙)
 * - 안내선(시작 → 끝으로 자라남) · 끝 화살표 · 통과 문(gate) · 시작/끝 예고 원 · ♪ 박자 문
 * - S.drawGuide(ctx, n, t, alpha, isCurrent, drawing, BEAT)  drawing = 지금 긋는 중인 획(없으면 null)
 * stage_main.js 보다 먼저 불러온다.
 */
(function () {
  var L = window.GangsiLab;
  var S = L.stage;
  var ctx = null, drawing = null, BEAT = 0.5;

  function ring(x, y, r, w, color) {
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.lineWidth = w;
    ctx.strokeStyle = color;
    ctx.stroke();
  }

  function drawGuide(n, t, alpha, isCurrent) {
    var st = L.STROKES[n.strokeId];
    var passed = isCurrent && drawing && drawing.note === n ? drawing.tracker.idx : 0, GUIDE = S.board ? S.board.guide : "rgba(60,40,20,";
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.strokeStyle = GUIDE + "0.22)";
    ctx.lineWidth = 30;
    var grow = S.guideGrow ? S.guideGrow(n, t, BEAT) : 1, gp = grow < 1 ? S.cutPath(st.path, grow) : st.path; // 시작 → 끝으로 미리 그어짐 (stage_board.js)
    ctx.beginPath();
    ctx.moveTo(gp[0].x, gp[0].y);
    for (var i = 1; i < gp.length; i++) ctx.lineTo(gp[i].x, gp[i].y);
    ctx.stroke();
    if (grow < 1) S.guideTip(ctx, gp[gp.length - 1], GUIDE);
    var p1 = st.path[st.path.length - 2];
    var p2 = st.path[st.path.length - 1];
    var ang = Math.atan2(p2.y - p1.y, p2.x - p1.x);
    ctx.fillStyle = GUIDE + (0.35 * grow * grow).toFixed(3) + ")";
    ctx.beginPath();
    ctx.moveTo(p2.x + Math.cos(ang) * 26, p2.y + Math.sin(ang) * 26);
    ctx.lineTo(p2.x + Math.cos(ang + 2.4) * 22, p2.y + Math.sin(ang + 2.4) * 22);
    ctx.lineTo(p2.x + Math.cos(ang - 2.4) * 22, p2.y + Math.sin(ang - 2.4) * 22);
    ctx.closePath();
    ctx.fill();
    if (!isCurrent) {
      ctx.restore();
      return;
    }
    ctx.font = "800 18px sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    for (var g = 0; g < st.gates.length; g++) {
      var gate = st.gates[g];
      var r = L.gateRadius(gate);
      var done = g < passed;
      var timed = typeof gate.at === "number";
      ctx.beginPath();
      ctx.arc(gate.x, gate.y, r, 0, Math.PI * 2);
      ctx.fillStyle = done ? "rgba(90,200,120,0.35)" : "rgba(255,255,255,0.14)";
      ctx.fill();
      ctx.setLineDash(done ? [] : [7, 6]);
      ctx.lineWidth = gate.kind === "corner" ? 3 : 2;
      ctx.strokeStyle = done ? "rgba(40,140,70,0.9)" : gate.kind === "corner" ? "rgba(198,43,34,0.75)" : timed ? "rgba(160,100,255,0.9)" : GUIDE + "0.55)";
      ctx.stroke();
      ctx.setLineDash([]);
      if (timed || g === 0) {
        ctx.fillStyle = timed ? "rgba(170,120,255,0.95)" : GUIDE + "0.8)";
        ctx.fillText(timed ? "♪" : "시작", gate.x, gate.y + (gate.y < 470 ? -r - 12 : r + 14));
      }
    }
    // 시작 예고 원(출발 박에 닫힘) → 끝 예고 원(손 뗄 박에 닫힘)
    var start = st.gates[0];
    var end = st.gates[st.gates.length - 1];
    if (t < n.t0 && !drawing) {
      var r0 = (n.t0 - t) / (1.5 * BEAT);
      if (r0 <= 1) ring(start.x, start.y, L.gateRadius(start) * (1 + 1.6 * r0), 3, GUIDE + (0.25 + 0.6 * (1 - r0)).toFixed(3) + ")");
    }
    var rem = (n.t1 - t) / Math.max(BEAT, n.t1 - n.t0);
    if (rem <= 1) {
      ring(end.x, end.y, L.gateRadius(end) * (1 + 2.2 * Math.max(0, rem)), rem <= 0 ? 6 : 4,
        rem <= 0 ? "rgba(255,90,70,0.9)" : "rgba(198,43,34," + (0.35 + 0.55 * (1 - rem)).toFixed(3) + ")");
    }
    for (var q = passed; q < st.gates.length; q++) {
      var bg = st.gates[q];
      if (typeof bg.at !== "number") continue;
      var remq = (n.t0 + bg.at * (n.t1 - n.t0) - t) / BEAT;
      if (remq > 1 || remq < -0.3) continue;
      ring(bg.x, bg.y, L.gateRadius(bg) * (1 + 1.8 * Math.max(0, remq)), remq <= 0 ? 5 : 3,
        "rgba(140,70,230," + (0.4 + 0.5 * (1 - Math.max(0, remq))).toFixed(3) + ")");
    }
    ctx.restore();
  }

  S.drawGuide = function (c, n, t, alpha, isCurrent, d, beat) {
    ctx = c;
    drawing = d;
    BEAT = beat;
    drawGuide(n, t, alpha, isCurrent);
  };
})();
