/**
 * 노란 부적 화면 & 실시간 둥근 붓획 + 다단 매듭/부채꼴 가이드 렌더러 (v2)
 */
(function () {
  var utils = window.Moshan.utils;
  var particles = [];
  var camCol = 0;
  var camRow = 0;

  // ── v7: 미스 구획 유지 중 가이드 흐림 배율 ──
  var guideDimMul = 1, guideFailed = false;

  function spawnParticles(x, y, skin, count, spread) {
    for (var i = 0; i < count; i++) {
      var ang = Math.random() * Math.PI * 2;
      var spd = (0.4 + Math.random() * 1.1) * spread;
      particles.push({
        x: x,
        y: y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        life: 1,
        decay: 1.8 + Math.random() * 1.6,
        size: 3 + Math.random() * 5,
        color: i % 2 === 0 ? skin.accentColor : skin.particleColor
      });
    }
  }

  function drawHanjiPaper(ctx, x, y, w, h, skin) {
    ctx.save();
    ctx.fillStyle = skin.paperTint || "#f3c84c";
    ctx.fillRect(x, y, w, h);

    ctx.fillStyle = "rgba(130, 88, 12, 0.055)";
    for (var yy = y + 6; yy < y + h; yy += 11) {
      ctx.fillRect(x, yy, w, 2);
    }
    ctx.strokeStyle = "#b92820";
    ctx.lineWidth = Math.max(4, w * 0.018);
    ctx.strokeRect(x + 8, y + 8, w - 16, h - 16);
    ctx.strokeStyle = "rgba(185, 40, 32, 0.42)";
    ctx.lineWidth = 2;
    ctx.strokeRect(x + 18, y + 18, w - 36, h - 36);
    ctx.restore();
  }

  // ── v6: 부적 등급별 배경 3종 & 난이도별 돼지 아트워크 (multiply + 진행도 공개) ──
  // 테두리 장식을 침범하지 않도록 그림판은 중앙 여백(좌우 14%·상하 12%) 안쪽에만 놓는다.
  var BOARD = { x: 0.14, y: 0.12, w: 0.72, h: 0.76 };
  var BG_SRC = ["./assets/ui/talisman_bg_1.webp", "./assets/ui/talisman_bg_2.webp", "./assets/ui/talisman_bg_3.webp"];
  var ART_SRC = { easy: "./assets/art/pig_easy.png", normal: "./assets/art/pig_normal.png", hard: "./assets/art/pig_hard.png" };
  var bgImgs = [null, null, null];
  var artImgs = { easy: null, normal: null, hard: null };
  var revealSmooth = 0;
  var revealInit = false;
  var lastPhase = "";

  function isReady(img) {
    return !!img && img.complete && img.naturalWidth > 0;
  }

  function loadBg(idx) {
    if (idx < 0 || idx > 2 || bgImgs[idx]) return;
    var im = new Image();
    im.decoding = "async";
    im.src = BG_SRC[idx];
    bgImgs[idx] = im;
  }

  function loadArt(key) {
    if (!ART_SRC[key] || artImgs[key]) return;
    var im = new Image();
    im.decoding = "async";
    im.src = ART_SRC[key];
    artImgs[key] = im;
  }

  function preloadRest() {
    for (var i = 0; i < 3; i++) loadBg(i);
    for (var k in ART_SRC) {
      if (Object.prototype.hasOwnProperty.call(ART_SRC, k)) loadArt(k);
    }
  }

  // 돼지 곡 + 해당 난이도 이미지가 준비됐을 때만 사진 아트를 쓴다(다른 곡은 벡터 폴백)
  function artFor(songId, difficulty) {
    if (songId !== "pig") return null;
    var img = artImgs[difficulty];
    return isReady(img) ? img : null;
  }

  function bgTierOf(view) {
    var t = view.bgTier | 0;
    if (t < 1) t = 1;
    if (t > 3) t = 3;
    return t;
  }

  // 9:16 그림을 주어진 사각형 안에 비율 유지로 꽉 차게 맞춘다(잘림 없음)
  function fitInside(x, y, w, h, aspect) {
    var fw = w;
    var fh = w / aspect;
    if (fh > h) {
      fh = h;
      fw = h * aspect;
    }
    return { x: x + (w - fw) * 0.5, y: y + (h - fh) * 0.5, w: fw, h: fh };
  }

  // 배경 이미지(등급별) → 없으면 기존 절차적 한지로 자동 폴백
  function drawPaper(ctx, x, y, w, h, skin, tier) {
    var img = bgImgs[tier - 1];
    if (isReady(img)) {
      ctx.drawImage(img, x, y, w, h);
      return true;
    }
    drawHanjiPaper(ctx, x, y, w, h, skin);
    return false;
  }

  // multiply 블렌딩: 흰 배경은 종이 그대로, 먹물·주사 붓터치만 스며든다
  function drawArtMultiply(ctx, r, img, alpha) {
    ctx.save();
    ctx.globalCompositeOperation = "multiply";
    ctx.globalAlpha = alpha;
    ctx.drawImage(img, r.x, r.y, r.w, r.h);
    ctx.restore();
  }

  // 성공한 획 비율만큼 위→아래로 열리는 공개 마스크 (경계는 부드럽게)
  function drawArtReveal(ctx, r, img, progress, fullAlpha) {
    var p = utils.clamp(progress, 0, 1);
    if (p <= 0.001) return;
    var cut = r.h * p;
    ctx.save();
    ctx.beginPath();
    ctx.rect(r.x, r.y, r.w, cut);
    ctx.clip();
    drawArtMultiply(ctx, r, img, fullAlpha);
    ctx.restore();
    if (p >= 0.999) return;

    var band = Math.min(r.h - cut, r.h * 0.08);
    var steps = 5;
    for (var i = 1; i <= steps; i++) {
      var y0 = cut + (band * (i - 1)) / steps;
      var hh = band / steps;
      var a = fullAlpha > 0.2 ? 0.2 + (fullAlpha - 0.2) * (1 - i / (steps + 0.8)) : fullAlpha * (1 - i / (steps + 0.8));
      ctx.save();
      ctx.beginPath();
      ctx.rect(r.x, r.y + y0, r.w, hh);
      ctx.clip();
      drawArtMultiply(ctx, r, img, a);
      ctx.restore();
    }
  }

  function smoothReveal(target, dt) {
    if (!revealInit || target < revealSmooth) {
      revealSmooth = target;
      revealInit = true;
    } else {
      revealSmooth += (target - revealSmooth) * Math.min(1, dt * 5);
    }
    return revealSmooth;
  }

  // 부적 종이 한 장(배경 + 완성 아트워크). 이미지 아트를 못 쓰면 false → 벡터 폴백
  function drawTalismanSheet(ctx, x, y, w, h, skin, tier, songId, difficulty, artAlpha) {
    drawPaper(ctx, x, y, w, h, skin, tier);
    var img = artFor(songId, difficulty);
    if (!isReady(img)) return false;
    var r = fitInside(x + w * 0.10, y + h * 0.10, w * 0.80, h * 0.80, 9 / 16);
    drawArtMultiply(ctx, r, img, artAlpha);
    return true;
  }

  function buildGuideNodes(note, cx, cy) {
    var cfg = window.Moshan.config;
    var segs = note.segments;
    if (segs.length === 1 && segs[0].dir === "dot") {
      return [{ x: cx, y: cy }];
    }

    var len = segs.length === 1 ? 150 : segs.length === 2 ? 128 : 104;
    var pts = [{ x: 0, y: 0 }];
    for (var i = 0; i < segs.length; i++) {
      var d = cfg.DIRS[segs[i].dir];
      var prev = pts[pts.length - 1];
      pts.push({ x: prev.x + d.dx * len, y: prev.y + d.dy * len });
    }

    var minX = 1e9, maxX = -1e9, minY = 1e9, maxY = -1e9;
    for (var k = 0; k < pts.length; k++) {
      if (pts[k].x < minX) minX = pts[k].x;
      if (pts[k].x > maxX) maxX = pts[k].x;
      if (pts[k].y < minY) minY = pts[k].y;
      if (pts[k].y > maxY) maxY = pts[k].y;
    }
    var ox = cx - (minX + maxX) * 0.5;
    var oy = cy - (minY + maxY) * 0.5;
    for (var m = 0; m < pts.length; m++) {
      pts[m].x += ox;
      pts[m].y += oy;
    }
    return pts;
  }

  // ── 가이드 레일/LED 화살표 헬퍼 ────────────────────────────────────────
  var RAIL_WIDTH = 36;
  var LED_SPACING = 26;

  function chevronPath(ctx, x, y, ang, size) {
    var ca = Math.cos(ang);
    var sa = Math.sin(ang);
    function px(lx, ly) { return x + lx * ca - ly * sa; }
    function py(lx, ly) { return y + lx * sa + ly * ca; }
    ctx.beginPath();
    ctx.moveTo(px(-size, -size * 0.9), py(-size, -size * 0.9));
    ctx.lineTo(px(size * 0.68, 0), py(size * 0.68, 0));
    ctx.lineTo(px(-size, size * 0.9), py(-size, size * 0.9));
  }

  function strokeChevron(ctx, x, y, ang, size, color, alpha, lw) {
    if (alpha <= 0.01) return;
    var a = alpha * guideDimMul;
    if (a <= 0.01) return;
    ctx.globalAlpha = a > 1 ? 1 : a;
    ctx.strokeStyle = color;
    ctx.lineWidth = lw;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    chevronPath(ctx, x, y, ang, size);
    ctx.stroke();
  }

  function drawArrowHead(ctx, x, y, ang, len, half, fill, edge, alpha) {
    var ca = Math.cos(ang);
    var sa = Math.sin(ang);
    ctx.globalAlpha = alpha * guideDimMul;
    ctx.beginPath();
    ctx.moveTo(x + ca * len, y + sa * len);
    ctx.lineTo(x - sa * half, y + ca * half);
    ctx.lineTo(x + sa * half, y - ca * half);
    ctx.closePath();
    ctx.fillStyle = fill;
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = edge;
    ctx.stroke();
  }

  function drawGuide(ctx, w, h, activeNote, songTime, skin) {
    if (!activeNote) {
      guideDimMul = 1;
      guideFailed = false;
      return;
    }
    var curSeg = activeNote.segments[activeNote.segIndex];
    if (!curSeg) return;
    var dt = curSeg.time - songTime;

    // v7: 미스가 난 획은 남은 구획 동안 흐리게(알파 0.25~0.35) 남겨 둔다
    guideFailed = !!activeNote.failed;
    if (guideFailed) {
      var missRemain = (activeNote.holdMissUntil || 0) - songTime;
      guideDimMul = 0.30 * utils.clamp(missRemain / 0.2, 0, 1);
      if (guideDimMul <= 0.012) return; // 구획이 끝난 프레임은 그리지 않는다
    } else {
      guideDimMul = 1;
      // v8: 꺾임 획은 한 번에 이어 긋기 → 마지막 구간 박자 전까지 가이드를 유지
      var lastSegT = activeNote.segments[activeNote.segments.length - 1].time;
      if (dt > 1.35 || songTime - lastSegT > 0.42) return;
    }

    var cfg = window.Moshan.config;
    var cx = w * 0.5;
    var cy = h * 0.53;
    var nodes = buildGuideNodes(activeNote, cx, cy);
    var isPerfectWindow = Math.abs(dt) <= cfg.JUDGE_PERFECT_SEC;
    var pulse = utils.clamp(1 - Math.abs(dt) / 1.1, 0.30, 1);

    ctx.save();

    if (curSeg.dir === "dot") {
      var ringR = Math.max(38, 42 + Math.max(0, dt) * 105);
      ctx.strokeStyle = isPerfectWindow ? "#ffe46b" : skin.sealColor;
      ctx.lineWidth = isPerfectWindow ? 9 : 5;
      ctx.globalAlpha = 0.88 * pulse * guideDimMul;
      ctx.beginPath();
      ctx.arc(cx, cy, ringR, 0, Math.PI * 2);
      ctx.stroke();

      ctx.fillStyle = isPerfectWindow ? "#ffe46b" : "#1e160d";
      ctx.beginPath();
      ctx.arc(cx, cy, 34, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = "#ffe999";
      ctx.font = "900 26px sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("탁!", cx, cy + 1);
      ctx.restore();
      return;
    }

    var dirSpec = cfg.DIRS[curSeg.dir];
    var segCount = activeNote.segments.length;
    var activeIdx = activeNote.segIndex;
    var boost = 0.85 + 0.25 * pulse;

    ctx.lineCap = "round";
    ctx.lineJoin = "round";

    // ① 두꺼운 획 레일: 어두운 외곽선 + 반투명 내부 트랙
    for (var r = 0; r < segCount; r++) {
      var rA = nodes[r];
      var rB = nodes[r + 1];
      var rSeg = activeNote.segments[r];
      var rActive = r === activeIdx;
      ctx.beginPath();
      ctx.moveTo(rA.x, rA.y);
      ctx.lineTo(rB.x, rB.y);
      ctx.globalAlpha = guideDimMul;
      ctx.strokeStyle = rActive || rSeg.hit ? "rgba(34, 22, 12, 0.62)" : "rgba(40, 28, 16, 0.34)";
      ctx.lineWidth = RAIL_WIDTH + 9;
      ctx.stroke();
      if (rSeg.hit) {
        ctx.globalAlpha = 0.52 * guideDimMul;
        ctx.strokeStyle = skin.accentColor;
      } else if (rActive) {
        ctx.globalAlpha = 0.66 * guideDimMul;
        ctx.strokeStyle = "#26180a";
      } else {
        ctx.globalAlpha = 0.30 * guideDimMul;
        ctx.strokeStyle = "#3a2a17";
      }
      ctx.lineWidth = RAIL_WIDTH;
      ctx.stroke();
    }
    ctx.globalAlpha = guideDimMul;

    // ② 구간 방향으로 흐르는 LED 꺾쇠 화살표(› › ›)
    for (var s = 0; s < segCount; s++) {
      var pA = nodes[s];
      var pB = nodes[s + 1];
      var seg = activeNote.segments[s];
      var dx = pB.x - pA.x;
      var dy = pB.y - pA.y;
      var len = Math.sqrt(dx * dx + dy * dy);
      if (len < 1) continue;
      var ang = Math.atan2(dy, dx);
      var ux = dx / len;
      var uy = dy / len;
      var isActive = s === activeIdx;
      var isHit = !!seg.hit;
      var count = Math.max(1, Math.floor((len - LED_SPACING * 0.5) / LED_SPACING));
      var pad = (len - (count - 1) * LED_SPACING) * 0.5;

      for (var i = 0; i < count; i++) {
        var d = pad + i * LED_SPACING;
        var qx = pA.x + ux * d;
        var qy = pA.y + uy * d;
        var size = 7.2;
        var color = "#ffd94f";
        var alpha = 0;

        if (isHit) {
          color = skin.accentColor;
          strokeChevron(ctx, qx, qy, ang, size * 1.32, "#fffdf0", 0.30, 9);
          strokeChevron(ctx, qx, qy, ang, size * 1.05, color, 1, 4.4);
          strokeChevron(ctx, qx, qy, ang, size * 0.5, "#fff4cf", 0.85, 2);
          continue;
        }

        if (isActive) {
          var wave = 0.5 + 0.5 * Math.cos(Math.PI * 2 * (d / (LED_SPACING * 1.6) - songTime * 3.2));
          var lit = wave * wave * wave;
          alpha = (0.16 + 0.96 * lit) * boost;
          color = isPerfectWindow && lit > 0.5 ? "#fffff2" : "#ffd43b";
          size = 7.8;
          strokeChevron(ctx, qx, qy, ang, size * 1.3, color, alpha * 0.40, 10);
          strokeChevron(ctx, qx, qy, ang, size, color, alpha, 3.2);
          if (lit > 0.66) {
            strokeChevron(ctx, qx, qy, ang, size * 0.46, "#fffdf0", (lit - 0.66) * 2.6, 1.8);
          }
          continue;
        }

        var wave2 = 0.5 + 0.5 * Math.cos(Math.PI * 2 * (d / (LED_SPACING * 3.2) - songTime * 0.9));
        color = "#b07d2c";
        alpha = 0.30 + 0.28 * wave2;
        size = 6.4;
        strokeChevron(ctx, qx, qy, ang, size, color, alpha, 3.0);
      }
    }

    // ③ 현재 쳐야 할 구간 끝점의 수축 타이밍 링 (화살촉 아래에 깔아 방향을 가리지 않음)
    // 미스 유지 중인 획은 타이밍 큐가 의미 없으니 링을 그리지 않습니다
    var currEnd = nodes[activeIdx + 1];
    if (currEnd && !guideFailed) {
      var ringR = Math.max(30, Math.min(96, 32 + Math.max(0, dt) * 80));
      ctx.globalAlpha = 0.85 * pulse * guideDimMul;
      ctx.strokeStyle = isPerfectWindow ? "#ffe46b" : skin.sealColor;
      ctx.lineWidth = isPerfectWindow ? 7 : 4;
      ctx.beginPath();
      ctx.arc(currEnd.x, currEnd.y, ringR, 0, Math.PI * 2);
      ctx.stroke();
      ctx.globalAlpha = guideDimMul;
    }

    // ④ 구간 끝점 화살촉 — 어느 쪽으로 꺾는지 방향을 명확히
    for (var h = 0; h < segCount; h++) {
      var hA = nodes[h];
      var hB = nodes[h + 1];
      var hdx = hB.x - hA.x;
      var hdy = hB.y - hA.y;
      var hlen = Math.sqrt(hdx * hdx + hdy * hdy);
      if (hlen < 1) continue;
      var hAng = Math.atan2(hdy, hdx);
      var hSeg = activeNote.segments[h];
      var headFill;
      var headEdge;
      var headAlpha;
      if (hSeg.hit) {
        headFill = skin.accentColor;
        headEdge = "rgba(255, 238, 194, 0.7)";
        headAlpha = 0.98;
      } else if (h === activeIdx) {
        headFill = isPerfectWindow ? "#fff8d2" : "#ffd94f";
        headEdge = "rgba(78, 32, 10, 0.82)";
        headAlpha = 0.95;
      } else {
        headFill = "rgba(124, 94, 50, 0.9)";
        headEdge = "rgba(28, 20, 12, 0.45)";
        headAlpha = 0.8;
      }
      drawArrowHead(ctx, hB.x, hB.y, hAng, 25, 15.5, headFill, headEdge, headAlpha);
    }
    ctx.globalAlpha = guideDimMul;

    // ⑤ 시작점 표식
    ctx.fillStyle = "#1e160d";
    ctx.beginPath();
    ctx.arc(nodes[0].x, nodes[0].y, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 0.5 * guideDimMul;
    ctx.strokeStyle = "#fff3c4";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(nodes[0].x, nodes[0].y, 15, 0, Math.PI * 2);
    ctx.stroke();
    ctx.globalAlpha = guideDimMul;

    var totalSegs = segCount;
    var stepHint = guideFailed
      ? "MISS · 다음 획 준비!"
      : totalSegs === 1
        ? dirSpec.arrow + " " + dirSpec.label + " 스윽!"
        : (activeNote.segIndex === 0
          ? "① " + dirSpec.arrow + " 긋고 유지!"
          : "② " + dirSpec.arrow + (activeNote.segIndex === totalSegs - 1 ? " 꺾어 빼기!" : " 연속 꺾기!"));
    ctx.fillStyle = "#7e1913";
    ctx.font = "900 20px sans-serif";
    ctx.textAlign = "center";
    ctx.globalAlpha = guideDimMul;
    ctx.fillText(stepHint, cx, cy + 205);

    ctx.restore();
  }

  function updateAndDrawParticles(ctx, dt) {
    for (var i = particles.length - 1; i >= 0; i--) {
      var p = particles[i];
      p.life -= p.decay * dt;
      if (p.life <= 0) {
        particles.splice(i, 1);
        continue;
      }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      ctx.save();
      ctx.globalAlpha = p.life;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size * p.life, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  function drawTrail(ctx, trail, skin) {
    if (!trail || trail.length < 2) return;
    ctx.save();
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    for (var i = 1; i < trail.length; i++) {
      var t = i / trail.length;
      ctx.strokeStyle = skin.id === "thunder" ? skin.accentColor : skin.coreColor;
      ctx.globalAlpha = t * 0.65;
      ctx.lineWidth = 4 + t * 14;
      ctx.beginPath();
      ctx.moveTo(trail[i - 1].x, trail[i - 1].y);
      ctx.lineTo(trail[i].x, trail[i].y);
      ctx.stroke();

      if (skin.id === "thunder" && i % 3 === 0) {
        ctx.strokeStyle = "#d9c2ff";
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(trail[i].x, trail[i].y);
        ctx.lineTo(trail[i].x + (Math.random() - 0.5) * 32, trail[i].y + (Math.random() - 0.5) * 32);
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  window.Moshan.engine.talismanRenderer = {
    // v8: 관문 판정용 가이드 꼭짓점(시작·꺾임·끝) — 화면 가이드와 같은 좌표
    getGuideNodes: function (note) {
      var W = window.Moshan.config.LOGICAL_WIDTH;
      var H = window.Moshan.config.LOGICAL_HEIGHT;
      return buildGuideNodes(note, W * 0.5, H * 0.53);
    },
    burst: function (x, y, skin, count) {
      spawnParticles(x, y, skin, count || 18, 220);
    },
    // 등급/난이도를 바꿀 때 해당 에셋만 즉시 받아 둔다 (없으면 기존 벡터 폴백)
    preload: function (tier, difficulty) {
      loadBg((tier | 0) - 1);
      loadArt(difficulty);
    },
    getAssetInfo: function () {
      return {
        bg: [0, 1, 2].map(function (i) { return isReady(bgImgs[i]); }),
        art: { easy: isReady(artImgs.easy), normal: isReady(artImgs.normal), hard: isReady(artImgs.hard) }
      };
    },
    // v7 검증용: 미스 유지 중 가이드 흐림 배율
    getGuideDebug: function () {
      return { dim: guideDimMul, failed: guideFailed };
    },
    render: function (ctx, dt, view) {
      var W = window.Moshan.config.LOGICAL_WIDTH;
      var H = window.Moshan.config.LOGICAL_HEIGHT;
      var skin = view.skin;
      var phase = view.phase;
      var tier = bgTierOf(view);

      if (phase !== lastPhase) {
        lastPhase = phase;
        if (phase === "playing") {
          revealSmooth = 0;
          revealInit = false;
        }
      }

      ctx.fillStyle = "#16101c";
      ctx.fillRect(0, 0, W, H);

      if (phase === "playing") {
        drawPaper(ctx, 0, 0, W, H, skin, tier);

        var artImg = artFor(view.songId, view.difficulty);
        if (isReady(artImg)) {
          // 난이도별 돼지 아트: 아주 흐린 밑그림 → 성공 비율만큼 위에서부터 선명하게
          var br = fitInside(W * BOARD.x, H * BOARD.y, W * BOARD.w, H * BOARD.h, 9 / 16);
          drawArtMultiply(ctx, br, artImg, 0.1);
          drawArtReveal(ctx, br, artImg, smoothReveal(view.artProgress || 0, dt), 0.96);
        } else {
          // 이미지 미로드/다른 곡 → 기존 확대 4칸 벡터 붓획
          var targetCell = view.activeNote ? view.activeNote.cell : 0;
          var tCol = targetCell % 2;
          var tRow = Math.floor(targetCell / 2);
          var lerpK = Math.min(1, dt * 10);
          camCol = utils.lerp(camCol, tCol, lerpK);
          camRow = utils.lerp(camRow, tRow, lerpK);

          var zoomW = W * 1.56;
          var zoomH = H * 1.56;
          var offX = -camCol * (zoomW - W);
          var offY = -camRow * (zoomH - H);
          ctx.save();
          ctx.translate(offX, offY);
          window.Moshan.data.brushArt.drawLiveStrokes(ctx, view.songId, zoomW, zoomH, skin, view.strokeStates);
          ctx.restore();

          ctx.save();
          var ix = W - 64;
          var iy = 92;
          for (var ci = 0; ci < 4; ci++) {
            ctx.fillStyle = ci === targetCell ? "#c52a24" : "rgba(30,22,16,0.22)";
            ctx.fillRect(ix + (ci % 2) * 20, iy + Math.floor(ci / 2) * 24, 16, 20);
          }
          ctx.restore();
        }

        drawGuide(ctx, W, H, view.activeNote, view.songTime, skin);
        drawTrail(ctx, window.Moshan.engine.input.getTrail(), skin);
      } else if (phase === "reveal" || phase === "charge" || phase === "launch") {
        var rProg = phase === "reveal" ? utils.clamp(view.phaseTime / 1.0, 0, 1) : 1;
        var zoomScale = phase === "reveal" ? utils.lerp(1.56, 0.84, utils.easeOutCubic(rProg)) : 0.84;
        var launchOffsetY = 0;
        var launchScale = 1;
        var rot = 0;

        if (phase === "charge") {
          rot = view.chargeRatio * Math.PI * 4 + Math.sin(view.phaseTime * 22) * 0.03;
          zoomScale = 0.84 + view.chargeRatio * 0.05;
        } else if (phase === "launch") {
          var lt = utils.clamp(view.phaseTime / window.Moshan.config.LAUNCH_DURATION_SEC, 0, 1);
          launchOffsetY = -utils.easeInOutCubic(lt) * H * 1.1;
          launchScale = utils.lerp(1, 0.25, lt);
          rot = lt * Math.PI * 5;
        }

        ctx.save();
        ctx.translate(W * 0.5, H * 0.5 + launchOffsetY);
        ctx.rotate(rot);
        ctx.scale(zoomScale * launchScale, zoomScale * launchScale);

        // 부적 종이도 9:16 원본 비율 유지 (배경 이미지의 태극·연화문이 찌그러지지 않게)
        var pw = W * 0.88;
        var ph = H * 0.88;
        var artAlpha = phase === "reveal" ? 0.96 * utils.clamp(view.phaseTime / 0.3, 0, 1) : 0.96;
        ctx.shadowColor = skin.glowColor;
        ctx.shadowBlur = phase === "charge" ? 28 + view.chargeRatio * 34 : 18;
        var usedArt = drawTalismanSheet(ctx, -pw / 2, -ph / 2, pw, ph, skin, tier, view.songId, view.difficulty, artAlpha);
        ctx.shadowBlur = 0;

        if (!usedArt) {
          ctx.save();
          ctx.translate(-pw / 2, -ph / 2);
          window.Moshan.data.brushArt.drawTalismanArt(
            ctx,
            view.songId,
            pw,
            ph,
            skin,
            phase === "reveal" ? rProg : 1,
            view.strokeStates || null
          );
          ctx.restore();
        }
        ctx.restore();

        if (phase === "charge") {
          ctx.save();
          ctx.translate(W * 0.5, H * 0.5);
          ctx.strokeStyle = view.chargeRatio >= 1 ? "#ffe46b" : skin.accentColor;
          ctx.lineWidth = view.chargeRatio >= 1 ? 14 : 9;
          ctx.beginPath();
          ctx.arc(0, 0, 195, -Math.PI / 2, -Math.PI / 2 + view.chargeRatio * Math.PI * 2);
          ctx.stroke();
          ctx.restore();
          drawTrail(ctx, window.Moshan.engine.input.getTrail(), skin);
        }
      }

      updateAndDrawParticles(ctx, dt);
    }
  };

  // 첫 화면에 필요한 배경 1번 + 기본 난이도(normal) 아트를 먼저, 나머지는 로드 후에
  loadBg(0);
  loadArt("normal");
  if (document.readyState === "complete") {
    window.setTimeout(preloadRest, 400);
  } else {
    window.addEventListener("load", function () { window.setTimeout(preloadRest, 400); });
  }
})();
