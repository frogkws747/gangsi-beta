/**
 * 다음 획 미리보기 (테트리스 "NEXT"처럼) — 획을 긋는 동안 앞으로 나올 획을 미리 본다
 * - 먹판 위쪽 빈 곳(획 칸 위)에 5칸: 맨 앞 칸 = 지금 판에 나온 획(밝게, '지금'), 그 뒤 4칸 = 앞으로 나올 획 순서대로
 * - 칸마다: 획 모양(시작점 ● → 끝 화살표) + 박자 수. 짧은 단획(러시)은 판 어디에 나오는지도 그대로
 * - 획을 하나 끝내면(맞히든 놓치든) 칸들이 왼쪽으로 한 칸 밀려남
 * - 춤 구간(쉬는 구간) 너머의 획은 안 보여 줌 — 그 구간이 끝나야 다음 줄이 나옴
 * stage_board.js 의 S.board.draw 가 부적판 좌표계에서 부른다: S.queue.draw(ctx, 위, 아래)
 */
(function () {
  var L = window.GangsiLab;
  var S = L.stage;
  var N = 5;
  var CX = 270, CY = 470, BOX = 400; // 획 칸 가운데 · 크기 (stage_board.js 와 같음)
  var slide = { id: null, k: 0, t: 0 };

  function rr(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  // 획 하나를 칸 안에 작게 (x, y = 칸 가운데, s = 줄임 배율)
  function mini(ctx, st, x, y, s, a, col) {
    var p = st.path;
    if (!p || !p.length) return;
    function X(q) { return x + (q.x - CX) * s; }
    function Y(q) { return y + (q.y - CY) * s; }
    ctx.globalAlpha = a;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.strokeStyle = col;
    ctx.lineWidth = Math.max(2.5, 26 * s);
    ctx.beginPath();
    ctx.moveTo(X(p[0]), Y(p[0]));
    for (var i = 1; i < p.length; i++) ctx.lineTo(X(p[i]), Y(p[i]));
    ctx.stroke();
    // 시작점
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.arc(X(p[0]), Y(p[0]), Math.max(3.5, 30 * s), 0, Math.PI * 2);
    ctx.fill();
    // 끝 화살표
    if (p.length > 1) {
      var e = p[p.length - 1], b = p[Math.max(0, p.length - 4)];
      var ang = Math.atan2(e.y - b.y, e.x - b.x), h = Math.max(6, 52 * s);
      ctx.beginPath();
      ctx.moveTo(X(e) + Math.cos(ang) * h * 0.55, Y(e) + Math.sin(ang) * h * 0.55);
      ctx.lineTo(X(e) + Math.cos(ang + 2.5) * h, Y(e) + Math.sin(ang + 2.5) * h);
      ctx.lineTo(X(e) + Math.cos(ang - 2.5) * h, Y(e) + Math.sin(ang - 2.5) * h);
      ctx.closePath();
      ctx.fill();
    }
  }

  function upcoming() {
    var ch = S.debug && S.debug.getChart && S.debug.getChart();
    if (!ch || !ch.notes || !S.debug.getMode || S.debug.getMode() !== "playing") return null;
    var notes = ch.notes, cur = -1;
    for (var i = 0; i < notes.length; i++) if (notes[i].state !== "hit" && notes[i].state !== "miss") { cur = i; break; }
    if (cur < 0) return null;
    var sec = notes[cur].section, out = [notes[cur]]; // 맨 앞 = 지금 획 (판에 보이는 것과 같게)
    for (var j = cur + 1; j < notes.length && out.length < N; j++) {
      if (notes[j].section !== sec) break;
      out.push(notes[j]);
    }
    return { cur: notes[cur], list: out };
  }

  // 박자 글씨: 톡·톡·쓱 모드(stage_tap.js)의 톡 · 쓱 노트는 박자 대신 "톡" · "쓱"
  function beatText(n) {
    var k = S.tapMode && S.tap ? S.tap.kindOf(n) : "long";
    return k === "tap" ? "톡" : k === "flick" ? "쓱" : n.beats + "박";
  }

  S.queue = {
    // top · bottom = 쓸 수 있는 세로 띠 (부적판 좌표). left · right = 가로 범위
    shown: false, // 이번 프레임에 그렸으면 stage_main.js 가 "획 이름 · N박" 글씨를 따로 안 씀
    draw: function (ctx, top, bottom, left, right) {
      S.queue.shown = false;
      var q = upcoming();
      if (!q || !q.list.length) return;
      var band = bottom - top;
      if (band < 40) return;
      var gap = 8, labelH = 22;
      var cell = Math.min(78, band - labelH - 4, (right - left - gap * (N - 1)) / N);
      if (cell < 30) return;
      S.queue.shown = true;
      var total = N * cell + (N - 1) * gap, x0 = CX - total / 2, y0 = top + (band - cell - labelH) / 2 + labelH;

      // 획을 하나 끝내면 왼쪽으로 한 칸 밀림
      var now = performance.now() / 1000;
      if (slide.id !== q.list[0].id) { if (slide.id !== null) slide.t = now; slide.id = q.list[0].id; }
      var e = Math.min(1, (now - slide.t) / 0.22), off = (1 - (1 - Math.pow(1 - e, 3))) * (cell + gap);

      var GUIDE = S.board && S.board.guide || "rgba(240,214,160,";
      var dark = GUIDE.indexOf("70,40,20") >= 0; // 밝은 부적 종이면 칸도 어둡게 바꾸지 않음
      ctx.save();
      ctx.textAlign = "left";
      ctx.textBaseline = "bottom";
      ctx.font = "900 13px sans-serif";
      ctx.fillStyle = GUIDE + "0.85)";
      ctx.fillText("지금", x0 + cell / 2 - 14, y0 - 4);
      ctx.fillText("NEXT ▶", x0 + cell + gap, y0 - 4);
      var cs = L.STROKES[q.cur.strokeId]; // 지금 그을 획 이름 (원래 stage_main.js 가 쓰던 글씨)
      if (cs) {
        ctx.textAlign = "center";
        ctx.font = "800 16px sans-serif";
        ctx.fillStyle = dark ? "#3a2414" : "#fbf4e2";
        ctx.fillText(cs.label + (beatText(q.cur).indexOf("박") > 0 ? " · " + beatText(q.cur) : ""), CX + 40, y0 - 3);
      }
      for (var i = 0; i < q.list.length; i++) {
        var n = q.list[i], st = L.STROKES[n.strokeId];
        if (!st) continue;
        var x = x0 + i * (cell + gap) + off, first = i === 0;
        var a = first ? 1 : 0.85 - i * 0.12;
        ctx.globalAlpha = Math.max(0.3, a) * (i === N - 1 ? Math.min(1, e + 0.2) : 1);
        rr(ctx, x, y0, cell, cell, 9);
        ctx.fillStyle = dark ? "rgba(255,248,230,0.55)" : first ? "rgba(40,20,14,0.82)" : "rgba(18,14,20,0.7)";
        ctx.fill();
        ctx.lineWidth = first ? 2.5 : 1.2;
        ctx.strokeStyle = first ? "rgba(255,170,80,0.95)" : GUIDE + "0.5)";
        ctx.stroke();
        // 획 칸 테두리(작게) — 단획이 판 어디쯤인지 보이게
        var s = (cell * 0.8) / BOX;
        ctx.globalAlpha *= 0.5;
        ctx.lineWidth = 1;
        ctx.strokeStyle = GUIDE + "0.35)";
        ctx.strokeRect(x + cell / 2 - BOX * s / 2, y0 + cell * 0.46 - BOX * s / 2, BOX * s, BOX * s);
        mini(ctx, st, x + cell / 2, y0 + cell * 0.46, s, Math.max(0.3, a), first ? (dark ? "#b3261e" : "#ffb347") : (dark ? "#5a3a24" : "#f0d6a0"));
        // 박자 수
        ctx.globalAlpha = Math.max(0.35, a);
        ctx.textAlign = "right";
        ctx.textBaseline = "bottom";
        ctx.font = "800 11px sans-serif";
        ctx.fillStyle = dark ? "#3a2414" : "#fbf4e2";
        ctx.fillText(beatText(n), x + cell - 5, y0 + cell - 3);
      }
      ctx.restore();
    }
  };
})();
