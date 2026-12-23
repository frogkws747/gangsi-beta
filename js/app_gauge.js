/**
 * 예전 부적 모드 · 상단 3단 등급 게이지 (기준선 40% / 70% / 90% · 승급 강조 연출)
 * app.js 에서 나눈 파일 — 기능은 그대로. app.js 보다 먼저 불러온다.
 * 쓰기: var gauge = window.Moshan.engine.makeGradeGauge(window.Moshan.app);
 *   gauge.beginFrame() · gauge.draw(ctx, dt) · gauge.reset() · gauge.state()
 */
(function () {
  window.Moshan.engine.makeGradeGauge = function (A) {
    var cfg = window.Moshan.config;
    var talismanRenderer = window.Moshan.engine.talismanRenderer;
    function getScoreRatio() { return A.getScoreRatio(); }
    function getSkin() { return A.getSkin(); }

    // ── v7: 상단 3단 등급 게이지 (기준선 40% / 70% / 90% · 승급 강조 연출) ──
    var GRADE_TIERS = [
      { min: 0.0, name: "미달(불발)", color: "#d9c49a", glow: "rgba(217,196,154,0.55)", fill: ["#9c855f", "#d8c294"] },
      { min: 0.4, name: "평범한 부적", color: "#8fe8ff", glow: "rgba(143,232,255,0.6)", fill: ["#3f9ec4", "#b6f1ff"] },
      { min: 0.7, name: "용한 부적", color: "#ffd94f", glow: "rgba(255,217,79,0.72)", fill: ["#d99b1c", "#ffe98a"] },
      { min: 0.9, name: "절대 부적", color: "#ff8a5c", glow: "rgba(255,138,92,0.88)", fill: ["#c62b22", "#ffd27a"] }
    ];
    var GRADE_MARKS = [0.4, 0.7, 0.9];
    var GRADE_FLASH_SEC = 0.72;
    var gradeTier = 0;
    var gradeFlashT = 0;
    var gradeRatio = 0;
    var gradeRect = null;
    var gradeDrawn = false;

    function gradeIndexFor(ratio) {
      var idx = 0;
      for (var i = 0; i < GRADE_TIERS.length; i++) {
        if (ratio + 1e-9 >= GRADE_TIERS[i].min) idx = i;
      }
      return idx;
    }

    function roundRectPath(g, x, y, w, h, r) {
      var rr = Math.min(r, w * 0.5, h * 0.5);
      g.beginPath();
      g.moveTo(x + rr, y);
      g.lineTo(x + w - rr, y);
      g.quadraticCurveTo(x + w, y, x + w, y + rr);
      g.lineTo(x + w, y + h - rr);
      g.quadraticCurveTo(x + w, y + h, x + w - rr, y + h);
      g.lineTo(x + rr, y + h);
      g.quadraticCurveTo(x, y + h, x, y + h - rr);
      g.lineTo(x, y + rr);
      g.quadraticCurveTo(x, y, x + rr, y);
      g.closePath();
    }

    // 부적 그림판(BOARD y=0.12) 과 #hud 사이 빈 여백에 그린다. 안전영역이 커서
    // 두 줄이 안 들어가면 한 줄 압축형으로 내려 HUD 를 가리지 않는다.
    function drawGradeGauge(g, dt) {
      var W = cfg.LOGICAL_WIDTH;
      var H = cfg.LOGICAL_HEIGHT;
      var ratio = getScoreRatio();
      gradeRatio = ratio;
      var idx = gradeIndexFor(ratio);
      var leveled = idx > gradeTier;
      if (leveled) gradeFlashT = GRADE_FLASH_SEC;
      else if (idx < gradeTier) gradeFlashT = 0;
      gradeTier = idx;
      var def = GRADE_TIERS[idx];
      var flash = gradeFlashT > 0 ? gradeFlashT / GRADE_FLASH_SEC : 0;

      var x0 = 22;
      var w = W - 44;
      var hardTop = A.getHudBottom() + 4;
      var softBottom = H * 0.12 - 6;
      var hardBottom = H * 0.145;
      var compact = softBottom - hardTop < 40;
      var panelH = compact ? 24 : 44;
      var y0 = hardTop;
      if (y0 + panelH > hardBottom) y0 = Math.max(hardTop, hardBottom - panelH);
      gradeRect = { x: x0, y: y0, w: w, h: panelH };
      gradeDrawn = true;

      var barH = compact ? 10 : 12;
      var nameX = x0 + (compact ? 10 : 12);
      var pctX = x0 + w - (compact ? 10 : 12);
      var nameY = compact ? y0 + panelH * 0.5 : y0 + 14;
      var nameFont = compact ? "900 13px sans-serif" : "900 15px sans-serif";
      var barX = x0 + 12;
      var barW = w - 24;
      var barY = y0 + panelH - 10 - barH;
      if (compact) {
        g.save();
        g.font = nameFont;
        var nameW = g.measureText(def.name).width;
        g.restore();
        barX = nameX + nameW + 8;
        barW = Math.max(60, pctX - 42 - barX);
        barY = y0 + (panelH - barH) * 0.5;
      }

      g.save();

      // 게이지 판(반투명 먹판) — 한지 배경 위에서도 글자가 선명하게
      roundRectPath(g, x0, y0, w, panelH, compact ? 9 : 13);
      g.fillStyle = "rgba(20, 13, 24, 0.62)";
      g.fill();
      g.lineWidth = flash > 0 ? 2.2 : 1.4;
      g.strokeStyle = flash > 0 ? def.glow : "rgba(255, 224, 140, 0.34)";
      g.stroke();

      // 트랙
      roundRectPath(g, barX, barY, barW, barH, barH * 0.45);
      g.fillStyle = "rgba(8, 5, 12, 0.6)";
      g.fill();
      g.lineWidth = 1;
      g.strokeStyle = "rgba(255, 235, 180, 0.26)";
      g.stroke();

      // 달성도만큼 채우기(등급 색 그라데이션 · 승급 순간 글로우)
      if (barW * ratio > 0.5) {
        g.save();
        roundRectPath(g, barX, barY, barW, barH, barH * 0.45);
        g.clip();
        var grad = g.createLinearGradient(barX, 0, barX + barW, 0);
        grad.addColorStop(0, def.fill[0]);
        grad.addColorStop(1, def.fill[1]);
        g.fillStyle = grad;
        if (flash > 0) {
          g.shadowColor = def.glow;
          g.shadowBlur = 8 + 22 * flash;
        }
        g.fillRect(barX, barY, barW * ratio, barH);
        g.restore();
      }

      // 40% / 70% / 90% 기준선 눈금
      for (var m = 0; m < GRADE_MARKS.length; m++) {
        var mx = barX + barW * GRADE_MARKS[m];
        g.beginPath();
        g.moveTo(mx, barY - 2.5);
        g.lineTo(mx, barY + barH + 2.5);
        g.lineWidth = 2.6;
        g.strokeStyle = "rgba(22, 13, 18, 0.62)";
        g.stroke();
        g.lineWidth = 1.2;
        g.strokeStyle = ratio >= GRADE_MARKS[m] ? "rgba(255, 252, 225, 0.95)" : "rgba(255, 240, 200, 0.55)";
        g.stroke();
      }

      // 현재 등급 텍스트(승급 순간 펄스·스케일업)
      g.save();
      g.translate(nameX, nameY);
      g.scale(1 + 0.26 * flash, 1 + 0.26 * flash);
      g.font = nameFont;
      g.textAlign = "left";
      g.textBaseline = "middle";
      g.lineJoin = "round";
      g.lineWidth = 3.6;
      g.strokeStyle = "rgba(18, 10, 16, 0.92)";
      g.strokeText(def.name, 0, 0);
      g.fillStyle = def.color;
      if (flash > 0) {
        g.shadowColor = def.glow;
        g.shadowBlur = 16 * flash;
      }
      g.fillText(def.name, 0, 0);
      g.restore();

      // 점수 비율 + 승급 표시
      g.font = compact ? "800 10px sans-serif" : "800 11px sans-serif";
      g.textAlign = "right";
      g.textBaseline = "middle";
      g.lineJoin = "round";
      g.lineWidth = 3;
      g.strokeStyle = "rgba(18, 10, 16, 0.9)";
      var pctText = (flash > 0 ? "▲ " : "") + Math.round(ratio * 100) + "%";
      g.strokeText(pctText, pctX, nameY);
      g.fillStyle = flash > 0 ? "#fff6c9" : "#f4e7c6";
      g.fillText(pctText, pctX, nameY);

      g.restore();

      if (leveled) talismanRenderer.burst(barX + barW * ratio, barY + barH * 0.5, getSkin(), 16);
      if (gradeFlashT > 0) gradeFlashT = Math.max(0, gradeFlashT - dt);
    }

    return {
      draw: drawGradeGauge,
      beginFrame: function () { gradeDrawn = false; },
      reset: function () { gradeTier = 0; gradeFlashT = 0; gradeRect = null; },
      state: function () {
        return {
          ratio: gradeRatio,
          tierIndex: gradeTier,
          tierName: GRADE_TIERS[gradeTier].name,
          visible: gradeDrawn,
          flashT: gradeFlashT,
          flashSec: GRADE_FLASH_SEC,
          marks: GRADE_MARKS.slice(),
          tiers: GRADE_TIERS.map(function (d) { return { min: d.min, name: d.name }; }),
          rect: gradeRect ? { x: gradeRect.x, y: gradeRect.y, w: gradeRect.w, h: gradeRect.h } : null,
          hudBottom: A.getHudBottom()
        };
      }
    };
  };
})();
