/**
 * 달밤 도트 무대 (1~5마리 강시 떼춤/취침 가챠) & 실패 2컷 만화 리액션 렌더러
 */
(function () {
  var utils = window.Moshan.utils;

  function drawDotJiangshi(ctx, x, y, j, time, sleeping, miniSongId, skin) {
    var bounce = sleeping ? 0 : Math.abs(Math.sin(time * 6.5 + x * 0.03)) * 18;
    var yy = y - bounce;

    ctx.save();
    ctx.translate(Math.round(x), Math.round(yy));

    ctx.fillStyle = "rgba(0,0,0,0.45)";
    ctx.beginPath();
    ctx.ellipse(0, 38 + bounce, 24, 8, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = j.robe;
    ctx.fillRect(-20, -10, 40, 44);
    ctx.fillStyle = "#e3b948";
    ctx.fillRect(-20, 8, 40, 5);

    ctx.fillStyle = j.robe;
    ctx.fillRect(-28, -2 + (sleeping ? 12 : 0), 10, 12);
    ctx.fillRect(18, -2 + (sleeping ? 12 : 0), 10, 12);

    ctx.fillStyle = j.skin;
    ctx.fillRect(-16, -40, 32, 30);

    ctx.fillStyle = "rgba(218, 86, 78, 0.55)";
    ctx.fillRect(-13, -22, 6, 4);
    ctx.fillRect(7, -22, 6, 4);

    ctx.fillStyle = "#181414";
    if (sleeping) {
      ctx.fillRect(-10, -28, 7, 2);
      ctx.fillRect(3, -28, 7, 2);
    } else {
      ctx.fillRect(-9, -30, 5, 5);
      ctx.fillRect(4, -30, 5, 5);
    }

    ctx.fillStyle = j.hat;
    ctx.fillRect(-24, -46, 48, 8);
    ctx.fillRect(-16, -62, 32, 16);
    ctx.fillStyle = "#d93b32";
    ctx.fillRect(-4, -66, 8, 6);

    ctx.fillStyle = skin.paperTint || "#f3c84c";
    ctx.fillRect(-8, -42, 16, 26);
    ctx.strokeStyle = "#b92820";
    ctx.lineWidth = 1.5;
    ctx.strokeRect(-8, -42, 16, 26);
    ctx.fillStyle = skin.sealColor || "#c52a24";
    ctx.fillRect(-3, -34, 6, 6);

    ctx.fillStyle = "#ffe999";
    ctx.font = "700 12px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(j.name, 0, 56 + bounce);
    if (sleeping) {
      ctx.fillStyle = "#9fd8ff";
      ctx.font = "900 16px sans-serif";
      ctx.fillText("Zzz", 22, -52 - Math.sin(time * 2) * 5);
    } else {
      ctx.fillStyle = "#ffdf6e";
      ctx.font = "900 16px sans-serif";
      ctx.fillText("♪", -24, -50 - Math.sin(time * 7) * 6);
    }

    ctx.restore();
  }

  function drawKimGiryeok(ctx, x, y, time) {
    var KS = window.Moshan.engine.kimSprites;
    if (KS && KS.has("cast")) {
      var b = Math.abs(Math.sin(time * 5)) * 5; // 비트 타며 통통
      KS.draw(ctx, "cast", x, y + 44 - b, 132, { squash: 1 - b * 0.006, dot: false });
      ctx.save();
      ctx.fillStyle = "#ffe999";
      ctx.font = "800 13px sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("김이단", x, y + 60);
      ctx.restore();
      return;
    }
    var bob = Math.sin(time * 5) * 3;
    ctx.save();
    ctx.translate(x, y + bob);
    ctx.fillStyle = "#22467c";
    ctx.fillRect(-16, 12, 13, 30);
    ctx.fillRect(3, 12, 13, 30);
    ctx.fillStyle = "#f4f2ec";
    ctx.fillRect(-14, -22, 28, 36);
    ctx.fillStyle = "#e8bc35";
    ctx.fillRect(-24, -22, 12, 38);
    ctx.fillRect(12, -22, 12, 38);
    ctx.strokeStyle = "#ffd93b";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(0, -18, 9, 0.15, Math.PI - 0.15);
    ctx.stroke();
    ctx.fillStyle = "#f1c7a4";
    ctx.fillRect(-14, -50, 28, 28);
    ctx.fillStyle = "#231c18";
    ctx.fillRect(-15, -56, 30, 10);
    ctx.fillRect(-8, -39, 4, 4);
    ctx.fillRect(4, -39, 4, 4);
    if (Math.sin(time * 9) > 0.3) {
      ctx.fillStyle = "#fff8b8";
      ctx.fillRect(-2, -10, 4, 4);
    }
    ctx.fillStyle = "#ffe999";
    ctx.font = "800 13px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("김이단", 0, 58);
    ctx.restore();
  }

  window.Moshan.engine.stageRenderer = {
    renderStage: function (ctx, view) {
      var W = window.Moshan.config.LOGICAL_WIDTH;
      var H = window.Moshan.config.LOGICAL_HEIGHT;
      var t = view.phaseTime;

      var sky = ctx.createLinearGradient(0, 0, 0, H);
      sky.addColorStop(0, "#12102a");
      sky.addColorStop(0.55, "#231b42");
      sky.addColorStop(1, "#181122");
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, W, H);

      ctx.fillStyle = "#ffec99";
      ctx.beginPath();
      ctx.arc(W * 0.78, H * 0.16, 46, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = "#110d1b";
      ctx.beginPath();
      ctx.moveTo(0, H * 0.48);
      ctx.lineTo(W * 0.25, H * 0.40);
      ctx.lineTo(W * 0.56, H * 0.46);
      ctx.lineTo(W, H * 0.37);
      ctx.lineTo(W, H);
      ctx.lineTo(0, H);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = "#261c33";
      ctx.fillRect(0, H * 0.54, W, H * 0.46);

      ctx.save();
      ctx.fillStyle = "#ffe999";
      ctx.font = "900 22px sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(view.overdrive ? "오버드라이브 대성공!" : "부적 부착 완료! 달밤 무대 개장", W * 0.5, 98);
      ctx.fillStyle = "#d9cbb0";
      ctx.font = "700 13px sans-serif";
      ctx.fillText("[" + view.song.title + "]  부적 1→" + view.jiangshiCount + "장 분열 부착!", W * 0.5, 124);
      ctx.restore();

      var catalog = window.Moshan.data.jiangshis;
      var count = utils.clamp(view.jiangshiCount || 5, 1, 5);
      var positions = [
        [W * 0.5, H * 0.46],
        [W * 0.24, H * 0.51],
        [W * 0.76, H * 0.51],
        [W * 0.34, H * 0.65],
        [W * 0.66, H * 0.65]
      ];
      for (var i = 0; i < count; i++) {
        var sleeping = i >= view.awakeCount;
        drawDotJiangshi(ctx, positions[i][0], positions[i][1], catalog[i % catalog.length], t, sleeping, view.songId, view.skin);
      }

      drawKimGiryeok(ctx, W * 0.5, H * 0.77, t);
    },

    renderFail: function (ctx, view) {
      var W = window.Moshan.config.LOGICAL_WIDTH;
      var H = window.Moshan.config.LOGICAL_HEIGHT;
      var t = view.phaseTime;
      var shake = t < 0.35 ? Math.sin(t * 90) * 8 : 0;

      ctx.fillStyle = "#160d12";
      ctx.fillRect(0, 0, W, H);

      ctx.save();
      ctx.translate(shake, 0);

      ctx.fillStyle = "#2c3e4f";
      ctx.fillRect(24, 56, W - 48, 340);
      ctx.strokeStyle = "#f3c84c";
      ctx.lineWidth = 6;
      ctx.strokeRect(24, 56, W - 48, 340);

      ctx.fillStyle = "#9eb89c";
      ctx.fillRect(W * 0.5 - 95, 130, 190, 180);
      ctx.fillStyle = "#202430";
      ctx.fillRect(W * 0.5 - 125, 108, 250, 32);
      ctx.fillRect(W * 0.5 - 88, 72, 176, 40);
      ctx.fillStyle = "#1a1414";
      ctx.fillRect(W * 0.5 - 60, 195, 42, 10);
      ctx.fillRect(W * 0.5 + 18, 195, 42, 10);
      ctx.strokeStyle = "#1a1414";
      ctx.lineWidth = 8;
      ctx.beginPath();
      ctx.arc(W * 0.5, 228, 54, 0.25, Math.PI - 0.12);
      ctx.stroke();
      ctx.fillStyle = "#fff199";
      ctx.font = "900 42px sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("씨익 ㅋ", W * 0.5 + 120, 152);

      ctx.fillStyle = "#8a1e18";
      ctx.fillRect(24, 420, W - 48, 355);
      ctx.strokeStyle = "#ffdf73";
      ctx.lineWidth = 6;
      ctx.strokeRect(24, 420, W - 48, 355);

      var steam = Math.sin(t * 14) * 8;
      ctx.fillStyle = "#ffffff";
      ctx.beginPath();
      ctx.arc(W * 0.5 - 135, 560 + steam, 24, 0, Math.PI * 2);
      ctx.arc(W * 0.5 + 135, 560 - steam, 24, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = "#f1c7a4";
      ctx.fillRect(W * 0.5 - 92, 488, 184, 175);
      ctx.fillStyle = "#231c18";
      ctx.fillRect(W * 0.5 - 98, 464, 196, 36);
      ctx.fillStyle = "#ffeb66";
      ctx.fillRect(W * 0.5 - 58, 545, 38, 22);
      ctx.fillRect(W * 0.5 + 20, 545, 38, 22);
      ctx.fillStyle = "#1f1212";
      ctx.fillRect(W * 0.5 - 48, 608, 96, 28);
      ctx.strokeStyle = "#ffd93b";
      ctx.lineWidth = 10;
      ctx.beginPath();
      ctx.arc(W * 0.5, 672, 46, 0.2, Math.PI - 0.2);
      ctx.stroke();

      var line = view.failStreak >= 3
        ? "아내한테 뭐라 말하지..."
        : view.failStreak === 2
          ? "손목이 삐끗한 거라고!!"
          : "저 녀석 방금 날 비웃었어?!";
      ctx.fillStyle = "#fff1cf";
      ctx.font = "900 22px sans-serif";
      ctx.fillText(line, W * 0.5, 745);

      var stampScale = utils.easeOutBack(utils.clamp((t - 0.22) / 0.26, 0, 1));
      window.Moshan.data.brushArt.drawSeal(ctx, W * 0.77, 495, 118, ["미수거"], "#cf1f1a", stampScale);

      ctx.restore();
    }
  };
})();
