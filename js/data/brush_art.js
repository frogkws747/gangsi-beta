/**
 * Canvas 2D 절차적 전통 수묵·갈필 붓그림 엔진 (v2: 획별 실시간 채우기 + 둥근 각 보정)
 * - 각진 가이드(ㄱ/ㄴ/ㄷ/V/직선/점)를 그으면 궤적과 닮은 둥근 각(Quadratic Corner) 붓획이 실시간 채워집니다.
 * - MISS가 난 획은 구멍이 뚫리지 않게 먹물이 모자란 연한 갈필(alpha 0.24)로 남겨 완성 부적 형태를 지킵니다.
 */
(function () {
  var utils = window.Moshan.utils;

  function drawBrushPath(ctx, points, widthStart, widthMid, widthEnd, color, progress, seed, dry, alphaScale) {
    if (!points || points.length < 2 || progress <= 0) return;
    var p = utils.clamp(progress, 0, 1);
    var totalSegs = points.length - 1;
    var maxPos = p * totalSegs;
    var whole = Math.floor(maxPos);
    var frac = maxPos - whole;

    var sampled = [];
    for (var i = 0; i <= whole && i < points.length; i++) {
      sampled.push(points[i]);
    }
    if (whole < totalSegs && frac > 0.001) {
      var a = points[whole];
      var b = points[whole + 1];
      sampled.push([utils.lerp(a[0], b[0], frac), utils.lerp(a[1], b[1], frac)]);
    }
    if (sampled.length < 2) return;

    var rand = utils.seededRandom(seed || 101);
    var aMul = alphaScale != null ? alphaScale : 1;

    ctx.save();
    ctx.lineCap = "round";
    ctx.lineJoin = "round";

    for (var s = 0; s < sampled.length - 1; s++) {
      var t = s / Math.max(1, totalSegs);
      var w = t < 0.5
        ? utils.lerp(widthStart, widthMid, t * 2)
        : utils.lerp(widthMid, widthEnd, (t - 0.5) * 2);
      var jitter = (rand() - 0.5) * (dry ? 1.8 : 0.7);
      ctx.strokeStyle = color;
      ctx.globalAlpha = (dry ? (0.68 + rand() * 0.25) : 0.94) * aMul;
      ctx.lineWidth = Math.max(1.2, w + jitter);
      ctx.beginPath();
      ctx.moveTo(sampled[s][0], sampled[s][1]);
      ctx.lineTo(sampled[s + 1][0], sampled[s + 1][1]);
      ctx.stroke();
    }

    if (dry) {
      ctx.globalAlpha = 0.26 * aMul;
      for (var bIdx = -1; bIdx <= 1; bIdx += 2) {
        ctx.beginPath();
        for (var k = 0; k < sampled.length; k++) {
          var ox = sampled[k][0] + bIdx * (widthMid * 0.28 + rand() * 1.4);
          var oy = sampled[k][1] + bIdx * (rand() - 0.5) * 2.2;
          if (k === 0) ctx.moveTo(ox, oy);
          else ctx.lineTo(ox, oy);
        }
        ctx.lineWidth = Math.max(1, widthMid * 0.16);
        ctx.strokeStyle = color;
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  function drawInkWash(ctx, cx, cy, rx, ry, color, alpha, progress) {
    if (progress <= 0) return;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(rx, ry);
    var grad = ctx.createRadialGradient(0, 0, 0.08, 0, 0, 1);
    grad.addColorStop(0, color);
    grad.addColorStop(1, "rgba(0,0,0,0)");
    ctx.globalAlpha = alpha * utils.clamp(progress, 0, 1);
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(0, 0, 1, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawSeal(ctx, x, y, size, lines, color, scalePop) {
    if (scalePop <= 0) return;
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scalePop, scalePop);
    ctx.rotate(-0.07);
    ctx.globalAlpha = 0.92;
    ctx.fillStyle = color;
    ctx.fillRect(-size / 2, -size / 2, size, size);
    ctx.strokeStyle = "#f9dfa0";
    ctx.lineWidth = Math.max(2, size * 0.06);
    ctx.strokeRect(-size / 2 + 4, -size / 2 + 4, size - 8, size - 8);
    ctx.fillStyle = "#ffe6af";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.font = "900 " + Math.round(size * 0.34) + "px 'Malgun Gothic', serif";
    if (lines.length === 1) {
      ctx.fillText(lines[0], 0, 2);
    } else {
      ctx.fillText(lines[0], 0, -size * 0.18);
      ctx.fillText(lines[1], 0, size * 0.2);
    }
    ctx.restore();
  }

  function resolveColor(skin, role) {
    if (role === "seal") return skin.sealColor;
    if (role === "accent") return skin.accentColor === skin.coreColor ? "#b87a10" : skin.accentColor;
    return skin.coreColor;
  }

  var TALISMAN_STROKES = {
    pig: {
      topCharm: "敕令",
      sealLines: ["탐욕", "돼지"],
      washes: [
        { cx: 0.50, cy: 0.51, rx: 0.34, ry: 0.21, color: "#4a3216", alpha: 0.12 },
        { cx: 0.28, cy: 0.54, rx: 0.08, ry: 0.032, colorRole: "seal", alpha: 0.24 },
        { cx: 0.72, cy: 0.54, rx: 0.08, ry: 0.032, colorRole: "seal", alpha: 0.24 }
      ],
      strokes: [
        {
          id: "p_top1", cell: 0, kind: "path", round: false, dry: true, seed: 11, colorRole: "ink",
          w: [8, 10, 5], pts: [[0.22, 0.10], [0.78, 0.10]],
          easy: ["right"], normal: ["right", "right"], hard: ["right", "right"]
        },
        {
          id: "p_top2", cell: 1, kind: "path", round: false, dry: false, seed: 12, colorRole: "ink",
          w: [5, 7, 4], pts: [[0.67, 0.14], [0.33, 0.14]],
          easy: ["left"], normal: ["left"], hard: ["left"]
        },
        {
          id: "p_jaw_l", cell: 2, kind: "path", round: true, dry: true, seed: 21, colorRole: "ink",
          w: [10, 14, 8], pts: [[0.20, 0.44], [0.22, 0.64], [0.50, 0.68]],
          easy: ["down"], normal: ["down", "right"], hard: ["down", "right"]
        },
        {
          id: "p_head_r", cell: 1, kind: "path", round: true, dry: true, seed: 22, colorRole: "ink",
          w: [10, 14, 8], pts: [[0.50, 0.32], [0.78, 0.34], [0.80, 0.54]],
          easy: ["right"], normal: ["right", "down"], hard: ["right", "down"]
        },
        {
          id: "p_head_l", cell: 0, kind: "path", round: true, dry: true, seed: 23, colorRole: "ink",
          w: [9, 13, 8], pts: [[0.50, 0.32], [0.23, 0.34], [0.20, 0.46]],
          easy: ["left"], normal: ["left", "down"], hard: ["left", "down"]
        },
        {
          id: "p_jaw_r", cell: 3, kind: "path", round: true, dry: true, seed: 24, colorRole: "ink",
          w: [9, 13, 7], pts: [[0.80, 0.52], [0.76, 0.65], [0.50, 0.68]],
          easy: ["left"], normal: ["downLeft"], hard: ["down", "left"]
        },
        {
          id: "p_coin", cell: 2, kind: "path", round: true, dry: false, seed: 28, colorRole: "accent",
          w: [5, 7, 5], pts: [[0.32, 0.68], [0.16, 0.69], [0.16, 0.78], [0.32, 0.78], [0.32, 0.69]],
          easy: ["down"], normal: ["left", "down"], hard: ["left", "down", "right"]
        },
        {
          id: "p_coin_hole", cell: 2, kind: "rect", seed: 29, colorRole: "ink",
          rect: [0.215, 0.718, 0.05, 0.030],
          easy: ["dot"], normal: ["dot"], hard: ["dot"]
        },
        {
          id: "p_ear_l", cell: 0, kind: "path", round: true, dry: true, seed: 25, colorRole: "ink",
          w: [11, 13, 6], pts: [[0.23, 0.40], [0.13, 0.27], [0.35, 0.31]],
          easy: ["up"], normal: ["upLeft"], hard: ["upLeft", "right"]
        },
        {
          id: "p_ear_r", cell: 1, kind: "path", round: true, dry: true, seed: 26, colorRole: "ink",
          w: [11, 13, 6], pts: [[0.65, 0.31], [0.87, 0.27], [0.77, 0.40]],
          easy: ["down"], normal: ["downRight"], hard: ["upRight", "down"]
        },
        {
          id: "p_tail", cell: 3, kind: "path", round: true, dry: true, seed: 30, colorRole: "ink",
          w: [5, 7, 3], pts: [[0.71, 0.67], [0.85, 0.69], [0.75, 0.75], [0.89, 0.79]],
          easy: ["right"], normal: ["right", "down"], hard: ["right", "down", "right"]
        },
        {
          id: "p_snout_top", cell: 0, kind: "path", round: true, dry: false, seed: 31, colorRole: "ink",
          w: [7, 9, 6], pts: [[0.36, 0.52], [0.38, 0.45], [0.62, 0.45], [0.64, 0.52]],
          easy: ["right"], normal: ["right", "right"], hard: ["up", "right", "down"]
        },
        {
          id: "p_snout_bot", cell: 3, kind: "path", round: true, dry: false, seed: 32, colorRole: "ink",
          w: [7, 9, 6], pts: [[0.64, 0.52], [0.61, 0.59], [0.39, 0.59], [0.36, 0.52]],
          easy: ["left"], normal: ["left", "left"], hard: ["down", "left", "up"]
        },
        // 후반 클라이맥스 5획 (얼굴 정체 드러나는 결정타)
        {
          id: "p_eye_l", cell: 0, kind: "path", round: true, dry: false, seed: 33, colorRole: "ink",
          w: [6, 8, 4], pts: [[0.29, 0.43], [0.36, 0.40], [0.42, 0.44]],
          easy: ["right"], normal: ["upRight"], hard: ["upRight", "downRight"]
        },
        {
          id: "p_eye_r", cell: 1, kind: "path", round: true, dry: false, seed: 34, colorRole: "ink",
          w: [6, 8, 4], pts: [[0.58, 0.44], [0.64, 0.40], [0.71, 0.43]],
          easy: ["right"], normal: ["downRight"], hard: ["upRight", "downRight"]
        },
        {
          id: "p_nostril_l", cell: 2, kind: "ellipse", seed: 35, colorRole: "seal",
          ellipse: [0.445, 0.52, 0.032, 0.025, -0.2],
          easy: ["dot"], normal: ["dot"], hard: ["dot"]
        },
        {
          id: "p_nostril_r", cell: 3, kind: "ellipse", seed: 36, colorRole: "seal",
          ellipse: [0.555, 0.52, 0.032, 0.025, 0.2],
          easy: ["dot"], normal: ["dot"], hard: ["dot"]
        },
        {
          id: "p_mouth", cell: 2, kind: "path", round: true, dry: true, seed: 37, colorRole: "ink",
          w: [5, 8, 4], pts: [[0.38, 0.615], [0.50, 0.658], [0.62, 0.608]],
          easy: ["right"], normal: ["downRight"], hard: ["downRight", "upRight"]
        }
      ]
    },

    thumb: {
      topCharm: "大吉",
      sealLines: ["합격", "따봉"],
      washes: [
        { cx: 0.45, cy: 0.36, rx: 0.26, ry: 0.14, color: "#ff9922", alpha: 0.18 }
      ],
      strokes: [
        {
          id: "t_top1", cell: 0, kind: "path", round: false, dry: true, seed: 41, colorRole: "ink",
          w: [8, 10, 5], pts: [[0.22, 0.10], [0.78, 0.10]],
          easy: ["right"], normal: ["right", "right"], hard: ["right", "right"]
        },
        {
          id: "t_top2", cell: 1, kind: "path", round: false, dry: false, seed: 42, colorRole: "ink",
          w: [5, 7, 4], pts: [[0.67, 0.14], [0.33, 0.14]],
          easy: ["left"], normal: ["left"], hard: ["left"]
        },
        {
          id: "t_sleeve", cell: 2, kind: "path", round: true, dry: true, seed: 50, colorRole: "ink",
          w: [9, 12, 7], pts: [[0.34, 0.49], [0.16, 0.50], [0.15, 0.72], [0.34, 0.71]],
          easy: ["down"], normal: ["left", "down"], hard: ["left", "down", "right"]
        },
        {
          id: "t_sleeve_line", cell: 2, kind: "path", round: false, dry: false, seed: 51, colorRole: "accent",
          w: [4, 6, 3], pts: [[0.22, 0.53], [0.22, 0.69]],
          easy: ["down"], normal: ["down", "down"], hard: ["down", "down"]
        },
        {
          id: "t_cloud", cell: 2, kind: "path", round: true, dry: true, seed: 52, colorRole: "ink",
          w: [5, 7, 3], pts: [[0.18, 0.80], [0.33, 0.77], [0.43, 0.83], [0.56, 0.79]],
          easy: ["right"], normal: ["right", "right"], hard: ["upRight", "downRight", "upRight"]
        },
        {
          id: "t_fist_outer", cell: 3, kind: "path", round: true, dry: true, seed: 46, colorRole: "ink",
          w: [10, 13, 8], pts: [[0.51, 0.49], [0.72, 0.49], [0.71, 0.70], [0.33, 0.71]],
          easy: ["down"], normal: ["right", "down"], hard: ["right", "down", "left"]
        },
        {
          id: "t_knuckle1", cell: 3, kind: "path", round: false, dry: false, seed: 47, colorRole: "ink",
          w: [5, 7, 4], pts: [[0.50, 0.545], [0.71, 0.545]],
          easy: ["right"], normal: ["right"], hard: ["right"]
        },
        {
          id: "t_knuckle2", cell: 3, kind: "path", round: false, dry: false, seed: 48, colorRole: "ink",
          w: [5, 7, 4], pts: [[0.70, 0.60], [0.50, 0.60]],
          easy: ["left"], normal: ["left"], hard: ["left"]
        },
        {
          id: "t_knuckle3", cell: 3, kind: "path", round: false, dry: false, seed: 49, colorRole: "ink",
          w: [5, 7, 4], pts: [[0.50, 0.655], [0.66, 0.655]],
          easy: ["right"], normal: ["right"], hard: ["right"]
        },
        {
          id: "t_thumb_arch", cell: 0, kind: "path", round: true, dry: true, seed: 45, colorRole: "ink",
          w: [11, 14, 9], pts: [[0.36, 0.50], [0.36, 0.31], [0.51, 0.31], [0.51, 0.49]],
          easy: ["up"], normal: ["up", "right"], hard: ["up", "right", "down"]
        },
        // 후반 클라이맥스 5획 (후광 방사 빗살 + 주사 손톱)
        {
          id: "t_ray1", cell: 0, kind: "path", round: false, dry: true, seed: 40, colorRole: "seal",
          w: [4, 6, 2], pts: [[0.21, 0.34], [0.11, 0.27]],
          easy: ["left"], normal: ["upLeft"], hard: ["upLeft"]
        },
        {
          id: "t_ray2", cell: 0, kind: "path", round: false, dry: true, seed: 43, colorRole: "seal",
          w: [4, 6, 2], pts: [[0.31, 0.28], [0.25, 0.20]],
          easy: ["up"], normal: ["upLeft"], hard: ["upLeft"]
        },
        {
          id: "t_ray3", cell: 1, kind: "path", round: false, dry: true, seed: 44, colorRole: "seal",
          w: [4, 6, 2], pts: [[0.56, 0.28], [0.62, 0.20]],
          easy: ["up"], normal: ["upRight"], hard: ["upRight"]
        },
        {
          id: "t_ray4", cell: 1, kind: "path", round: false, dry: true, seed: 53, colorRole: "seal",
          w: [4, 6, 2], pts: [[0.67, 0.34], [0.77, 0.27]],
          easy: ["right"], normal: ["upRight"], hard: ["upRight"]
        },
        {
          id: "t_nail", cell: 1, kind: "ellipse", seed: 54, colorRole: "seal",
          ellipse: [0.435, 0.355, 0.044, 0.025, 0],
          easy: ["dot"], normal: ["dot"], hard: ["dot"]
        }
      ]
    }
  };

  function renderSingleStroke(ctx, spec, w, h, skin, status, animProg) {
    if (status === "pending") return;
    var prog = utils.clamp(animProg != null ? animProg : 1, 0, 1);
    var isMiss = status === "miss";
    var isGood = status === "good";
    var alphaScale = isMiss ? 0.24 : isGood ? 0.85 : 1.0;
    var widthMul = isMiss ? 0.58 : isGood ? 0.88 : 1.0;
    var color = resolveColor(skin, spec.colorRole);
    var dry = isMiss ? true : !!spec.dry;

    if (spec.kind === "path") {
      var pxPts = [];
      for (var i = 0; i < spec.pts.length; i++) {
        pxPts.push([spec.pts[i][0] * w, spec.pts[i][1] * h]);
      }
      var finalPts = spec.round ? utils.sampleRoundedPolyline(pxPts, 0.42, 6) : pxPts;
      drawBrushPath(
        ctx,
        finalPts,
        spec.w[0] * widthMul,
        spec.w[1] * widthMul,
        spec.w[2] * widthMul,
        color,
        prog,
        spec.seed,
        dry,
        alphaScale
      );
    } else if (spec.kind === "ellipse") {
      var e = spec.ellipse;
      var sPop = utils.easeOutBack(prog);
      ctx.save();
      ctx.globalAlpha = 0.92 * alphaScale;
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.ellipse(e[0] * w, e[1] * h, e[2] * w * sPop, e[3] * h * sPop, e[4] || 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    } else if (spec.kind === "rect") {
      var r = spec.rect;
      ctx.save();
      ctx.globalAlpha = 0.90 * alphaScale;
      ctx.strokeStyle = color;
      ctx.lineWidth = Math.max(2, 3.8 * widthMul);
      ctx.strokeRect(r[0] * w, r[1] * h, r[2] * w * prog, r[3] * h * prog);
      ctx.restore();
    }
  }

  window.Moshan.data.brushArt = {
    drawSeal: drawSeal,
    getRecipe: function (songId) {
      return TALISMAN_STROKES[songId] || TALISMAN_STROKES.pig;
    },
    drawLiveStrokes: function (ctx, songId, w, h, skin, strokeStates) {
      var recipe = TALISMAN_STROKES[songId] || TALISMAN_STROKES.pig;
      for (var i = 0; i < recipe.strokes.length; i++) {
        var sp = recipe.strokes[i];
        var st = strokeStates && strokeStates[sp.id];
        if (!st || st.status === "pending") continue;
        renderSingleStroke(ctx, sp, w, h, skin, st.status, st.prog);
      }
    },
    drawTalismanArt: function (ctx, songId, w, h, skin, progress, strokeStates) {
      var recipe = TALISMAN_STROKES[songId] || TALISMAN_STROKES.pig;
      var p = utils.clamp(progress, 0, 1);

      for (var wi = 0; wi < recipe.washes.length; wi++) {
        var wa = recipe.washes[wi];
        var wCol = wa.colorRole ? resolveColor(skin, wa.colorRole) : wa.color;
        drawInkWash(ctx, wa.cx * w, wa.cy * h, wa.rx * w, wa.ry * h, wCol, wa.alpha, p * 1.4);
      }

      for (var i = 0; i < recipe.strokes.length; i++) {
        var sp = recipe.strokes[i];
        if (strokeStates) {
          var st = strokeStates[sp.id];
          if (st && st.status !== "pending") {
            renderSingleStroke(ctx, sp, w, h, skin, st.status, st.prog);
          } else {
            renderSingleStroke(ctx, sp, w, h, skin, "miss", p);
          }
        } else {
          var slice = utils.clamp((p - i * 0.03) / 0.45, 0, 1);
          renderSingleStroke(ctx, sp, w, h, skin, "perfect", slice);
        }
      }

      var pCharm = utils.clamp((p - 0.18) / 0.45, 0, 1);
      if (pCharm > 0) {
        ctx.save();
        ctx.globalAlpha = pCharm * 0.9;
        ctx.fillStyle = skin.coreColor;
        ctx.font = "900 " + Math.round(w * 0.115) + "px serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(recipe.topCharm, w * 0.5, h * 0.205);
        ctx.restore();
      }

      var pSeal = utils.clamp((p - 0.72) / 0.28, 0, 1);
      drawSeal(ctx, w * 0.73, h * 0.845, w * 0.22, recipe.sealLines, skin.sealColor, utils.easeOutBack(pSeal));
    }
  };
})();
