/**
 * 부적 대전 — 전장 그리기 (battle v2)
 * - 한 줄 줄다리기 전장: 내 진영(이단 + 부대)은 항상 내 손 쪽, 상대는 반대쪽 (온라인에서도 각자 자기 쪽이 손 쪽)
 * - 최전선 · 대장 체력 · 슬롯 릴 3칸 · 속성 표시 · 날아가는 공격 · 데미지 숫자
 */
(function () {
  var L = window.GangsiLab;
  var S = L.stage;
  var B = S.battle;
  var U = B.UNITS;
  var E = B.ELEMENTS;

  var IMG = {};
  // 미미 옷: S랭크 황금 옷을 얻었으면 배틀에서도 황금 옷
  var MIMI = L.rewards && L.rewards.mimiSkin ? L.rewards.mimiSkin() : "mimi";
  if (MIMI === "mimi_gold") U.mimi.icon = "./assets/chars/mimi_gold_portrait.webp?v=1";
  function img(key, src) { var i = new Image(); i.src = src; IMG[key] = i; }
  // 그림 동료(미미·고달배·강시 크루)는 left/right 그림과 릴 얼굴(icon)을 불러 둔다
  Object.keys(U).forEach(function (id) {
    var u = U[id];
    if (u.kind !== "sprite") return;
    var file = id === "mimi" ? MIMI : u.spr;
    ["left", "right"].forEach(function (d) { img(u.spr + "_" + d, "./assets/chars/" + file + "_" + d + ".webp?v=" + (u.ver || 1)); });
    img(id + "_icon", u.icon);
  });
  ["left", "right"].forEach(function (d) { img("kim_idan_" + d, "./assets/chars/kim_idan_" + d + ".webp?v=1"); });
  img("kim_idan_cast", "./assets/chars/kim_idan_cast.webp?v=1");
  // 마을 라이벌전: 상대 대장 = 백도사 (평소 left/right, 공격 순간 cast)
  ["left", "right", "cast"].forEach(function (d) { img("baek_" + d, "./assets/chars/baek_" + d + ".webp?v=1"); });
  var aiCmd = 0;

  var bolts = [], nums = [], banners = [], dust = [];
  var cmd = 0; // 이단 명령 연출 남은 시간
  var narrow = false; // 좁은 화면이면 글씨를 줄임

  function ok(i) { return i && i.complete && i.naturalWidth; }

  function ghost(ctx, x, y, s, t, color, opt) {
    opt = opt || {};
    ctx.save();
    ctx.translate(x, y);
    if (opt.flip) ctx.scale(-1, 1);
    ctx.beginPath();
    ctx.moveTo(-s * 0.5, 0);
    ctx.arc(0, -s * 0.05, s * 0.5, Math.PI, 0);
    for (var i = 0; i <= 4; i++) {
      var px = s * 0.5 - (i / 4) * s;
      ctx.lineTo(px + Math.sin(t * 3 + i) * s * 0.05, s * 0.7 + Math.sin(t * 6 + i * 1.7) * s * 0.08 + (i % 2 ? -s * 0.1 : 0));
    }
    ctx.closePath();
    ctx.shadowColor = color;
    ctx.shadowBlur = s * 0.4;
    ctx.globalAlpha *= opt.white ? 1 : 0.9;
    ctx.fillStyle = opt.white ? "#ffffff" : color;
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.fillStyle = "#1a0b14";
    ctx.beginPath();
    ctx.ellipse(-s * 0.17, -s * 0.08, s * 0.09, s * 0.12, 0, 0, Math.PI * 2);
    ctx.ellipse(s * 0.17, -s * 0.08, s * 0.09, s * 0.12, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = opt.eye || "#ff3b3b";
    ctx.beginPath();
    ctx.arc(-s * 0.15, -s * 0.07, s * 0.04, 0, Math.PI * 2);
    ctx.arc(s * 0.19, -s * 0.07, s * 0.04, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function hexA(hex, a) {
    var n = parseInt(hex.slice(1), 16);
    return "rgba(" + (n >> 16) + "," + ((n >> 8) & 255) + "," + (n & 255) + "," + a.toFixed(3) + ")";
  }

  // 버프: 동료 머리 위에서 속성 색 빛가루가 내려와 씌워진다
  function buffArmy(s, color) {
    s.units.forEach(function (u) {
      u.buff = 0.9;
      u.buffColor = color;
      if (u._x === undefined) return;
      for (var i = 0; i < 9; i++) {
        dust.push({ x: u._x + (Math.random() - 0.5) * 30, y: u._top - 20 - Math.random() * 50, vx: (Math.random() - 0.5) * 10,
          vy: 50 + Math.random() * 50, life: 0, max: 0.6 + Math.random() * 0.4, color: color, size: 1.5 + Math.random() * 2.5 });
      }
    });
  }

  function bar(ctx, x, y, w, h, v, col, label, alignRight) {
    ctx.fillStyle = "rgba(0,0,0,0.6)";
    ctx.fillRect(x - 2, y - 2, w + 4, h + 4);
    ctx.fillStyle = "rgba(255,255,255,0.12)";
    ctx.fillRect(x, y, w, h);
    ctx.fillStyle = col;
    var fw = w * Math.max(0, Math.min(1, v));
    ctx.fillRect(alignRight ? x + w - fw : x, y, fw, h);
    ctx.font = "800 12px sans-serif";
    ctx.fillStyle = "#fbf4e2";
    ctx.textAlign = alignRight ? "right" : "left";
    ctx.textBaseline = "bottom";
    ctx.fillText(label, alignRight ? x + w : x, y - 3);
  }

  function text(ctx, s, x, y, size, color, stroke) {
    ctx.font = "900 " + Math.round(size) + "px sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    if (stroke !== false) {
      ctx.lineWidth = Math.max(3, size * 0.18);
      ctx.strokeStyle = "rgba(0,0,0,0.75)";
      ctx.strokeText(s, x, y);
    }
    ctx.fillStyle = color;
    ctx.fillText(s, x, y);
  }

  // 릴 한 칸: 동료 얼굴(그림) 또는 원귀 아이콘
  function reelCell(ctx, x, y, s, id, spinning, t, k) {
    ctx.fillStyle = "#f6efdc";
    ctx.fillRect(x, y, s, s);
    ctx.strokeStyle = "#5a3d2a";
    ctx.lineWidth = 2;
    ctx.strokeRect(x, y, s, s);
    ctx.save();
    ctx.beginPath();
    ctx.rect(x + 2, y + 2, s - 4, s - 4);
    ctx.clip();
    if (spinning) {
      // 돌아가는 중: 세로로 흐르는 줄무늬
      var off = (t * 900 + k * 37) % s;
      ctx.fillStyle = "rgba(90,61,42,0.35)";
      for (var j = -1; j < 3; j++) ctx.fillRect(x, y + j * s * 0.5 + off * 0.5, s, s * 0.18);
    } else if (!id) {
      text(ctx, "✕", x + s / 2, y + s / 2, s * 0.5, "#c62b22", false);
    } else if (ok(IMG[id + "_icon"])) {
      var ic = IMG[id + "_icon"];
      ctx.drawImage(ic, 0, 0, ic.naturalWidth, ic.naturalWidth, x, y, s, s);
    } else if (U[id]) {
      ghost(ctx, x + s / 2, y + s * 0.45, s * 0.6, t, U[id].color);
    }
    ctx.restore();
  }

  // 상대 대장이 백도사면 그림으로 (내 쪽을 바라봄). 그림이 아직이면 false → 원귀 대장 그림
  function drawBaek(ctx, ax, gy, ih, right, t) {
    if (B.ai.commander !== "백도사") return false;
    var cast = aiCmd > 0;
    var im = cast ? IMG.baek_cast : IMG["baek_" + (right ? "right" : "left")];
    if (!ok(im)) return false;
    var h = ih * 1.05, w = h * (im.naturalWidth / im.naturalHeight);
    ctx.save();
    ctx.globalAlpha = B.ai.hurt > 0 && Math.floor(t * 30) % 2 === 0 ? 0.4 : 1;
    ctx.translate(ax, 0);
    if (cast && !right) ctx.scale(-1, 1); // 부적 자세 그림은 손바닥이 오른쪽 → 내가 왼쪽에 있으면(상대가 오른쪽) 뒤집기
    ctx.drawImage(im, -w / 2, gy - h + (cast ? Math.sin(t * 14) * 2 : 0), w, h);
    ctx.restore();
    return true;
  }

  function unitAt(ctx, u, x, gy, uh, faceLeft, t, act) {
    var info = U[u.id];
    var lunge = act > 0 ? Math.sin((act / 0.3) * Math.PI) * uh * (B.role && B.role(u.id) === "atk" ? 0.7 : 0.25) * (faceLeft ? -1 : 1) : 0;
    var pop = 1 + (u.pop || 0) * 0.8;
    var flick = u.hurt > 0 && Math.floor(t * 30) % 2 === 0;
    ctx.save();
    ctx.globalAlpha = flick ? 0.4 : 1;
    var h = uh * pop;
    // 버프 오라: 속성 색 기운이 발밑부터 감싼다
    if (u.buff > 0) {
      var k = Math.min(1, u.buff / 0.5);
      var ag = ctx.createRadialGradient(x, gy - h * 0.45, 2, x, gy - h * 0.45, h * 0.75);
      ag.addColorStop(0, hexA(u.buffColor, 0.45 * k));
      ag.addColorStop(1, hexA(u.buffColor, 0));
      ctx.fillStyle = ag;
      ctx.fillRect(x - h, gy - h * 1.3, h * 2, h * 1.4);
      ctx.strokeStyle = hexA(u.buffColor, 0.8 * k);
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(x, gy - 2, h * 0.35 * (1.2 - 0.2 * k), h * 0.09, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    if (info.kind === "sprite") {
      var im = IMG[info.spr + (faceLeft ? "_left" : "_right")];
      if (ok(im)) {
        var w = h * (im.naturalWidth / im.naturalHeight);
        ctx.drawImage(im, x - w / 2 + lunge, gy - h + Math.abs(Math.sin(t * 5 + x)) * uh * 0.03, w, h);
      }
    } else {
      ghost(ctx, x + lunge, gy - h * 0.62 + Math.sin(t * 2.5 + x) * uh * 0.05, h * 0.62, t, info.color, { flip: faceLeft });
    }
    ctx.restore();
    if (u.lvl > 1) text(ctx, "×" + u.lvl, x + uh * 0.28, gy - h - 4, 13, "#ffd457");
  }

  // 공격 연출 꺼내기
  function eatEvents(geo, t) {
    while (B.events.length) {
      var ev = B.events.shift();
      var mine = ev.side === B.me;
      if (ev.type === "attack") {
        var el = E[ev.el] || E.fire;
        var units = (mine ? B.me : B.ai).units;
        buffArmy(mine ? B.me : B.ai, el.color);
        if (mine) cmd = 0.45; else aiCmd = 0.45;
        units.forEach(function (u, i) {
          var atk = B.role && B.role(u.id) === "atk"; // 공격형 = 돌진 베기(빠름) → 임팩트
          bolts.push({ from: mine, i: i, life: -i * 0.05, dur: atk ? 0.14 : 0.32, color: el.color, atk: atk, big: ev.triple });
        });
        if (!units.length) bolts.push({ from: mine, i: -1, life: 0, dur: 0.32, color: el.color });
        if (ev.triple) {
          var id = (mine ? B.me : B.ai).reels[0];
          banners.push({ text: U[id].name + " ×3!", life: 0, mine: mine, color: "#ffd457" });
          trimBanners();
        }
      } else if (ev.type === "dmg") {
        nums.push({ side: ev.side, text: "-" + ev.amount, life: 0, color: ev.kind === "burn" ? "#ff9a6a" : ev.kind === "siege" ? "#ffd457" : "#ffffff" });
      } else if (ev.type === "sleep") {
        banners.push({ text: (ev.side === B.me ? "내 부대가" : "상대 부대가") + " 잠들었다!", life: 0, mine: !mine, color: "#c9a7ff" });
      } else if (ev.type === "slept") {
        nums.push({ side: ev.side, text: "쿨쿨", life: 0, color: "#c9a7ff", army: true });
      } else if (ev.type === "breach") {
        banners.push({ text: mine ? "돌파! 대장에게 큰 피해" : "뚫렸다!", life: 0, mine: mine, color: mine ? "#ffd457" : "#ff6a5a" });
      } else if (ev.type === "feel") {
        var fe = E[ev.el];
        banners.push({ text: (mine ? "" : "상대: ") + fe.feel + "!", life: 0, mine: mine, color: fe.color });
        trimBanners();
        (mine ? B.me : B.ai).feelFlash = 0.6;
      } else if (ev.type === "miss") {
        nums.push({ side: ev.side, text: "MISS", life: 0, color: "#bbb", army: true });
      }
    }
  }

  function phasePills(ctx, s, x, y, alignRight, mine, curEl, fans) {
    var pw = 22, gap = 3, total = 3 * pw + 2 * gap;
    var x0 = alignRight ? x - total : x;
    for (var i = 0; i < 3; i++) {
      var px = x0 + i * (pw + gap);
      // 지난 페이즈 = 가장 오래 쓴 느낌 색, 지금 페이즈 = 지금 느낌, 앞으로 = "?"
      var cur = i === B.phase - 1;
      var el = cur ? E[s.feel] : i < B.phase - 1 ? E[B.mainFeel(s, i + 1)] : null;
      ctx.fillStyle = el ? hexA(el.color, cur ? 0.95 : 0.5) : "rgba(255,255,255,0.12)";
      ctx.fillRect(px, y, pw, 15);
      if (cur) { ctx.strokeStyle = "#fff"; ctx.lineWidth = 2; ctx.strokeRect(px - 1, y - 1, pw + 2, 17); }
      ctx.font = "800 10px sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillStyle = el ? "#1a0e16" : "#cabfa4";
      ctx.fillText(el ? el.icon : "?", px + pw / 2, y + 8);
    }
    ctx.font = "800 11px sans-serif";
    ctx.textBaseline = "middle";
    ctx.textAlign = alignRight ? "right" : "left";
    ctx.fillStyle = curEl.color;
    var label = narrow ? curEl.feel + (fans ? " ♪" : "") : curEl.feel + " · " + curEl.name + (fans ? " ♪×" + fans : "");
    ctx.fillText(label, alignRight ? x0 - 6 : x0 + total + 6, y + 8);
  }

  B.banner = function (msg, color) { banners.push({ text: msg, life: 0, color: color || "#ffd457" }); trimBanners(); };
  function trimBanners() { while (banners.length > 3) banners.shift(); } // 한꺼번에 3줄까지만

  B.draw = function (ctx, t, r, bounce) {
    narrow = r.w < 560;
    var right = S.layout.hand() === "right"; // 내 진영 = 손 쪽
    var dir = right ? -1 : 1; // 내 부대가 전진하는 방향(화면 x)
    function sx(f) { return right ? r.x + r.w * (0.93 - 0.86 * f) : r.x + r.w * (0.07 + 0.86 * f); }
    var gy = r.y + r.h * 0.84;
    var ih = Math.min(r.h * 0.3, r.w * 0.21); // 대장 크기 (조금 작게 → 화면 끝에서 안 잘리게)
    var uh = ih * 0.68;
    B.geo = { mx: sx(0.05), ax: sx(0.95), gy: gy, ih: ih, uh: uh, right: right }; // 리듬 전투 연출용 자리 (battle_power_fx.js)

    ctx.save();
    ctx.beginPath();
    ctx.rect(r.x, r.y, r.w, r.h);
    ctx.clip();
    if (B.impactPre) B.impactPre(ctx); // 공격형 임팩트: 흔들림 · 줌 펀치 (battle_impact.js)
    // 입체 무대: 하늘 · 산 · 깊이 있는 땅 (battle_scene.js) + 최전선 빛의 장막
    var fx = sx(B.front), SC = B.scene;
    SC.back(ctx, r, t, bounce, right, fx);
    // 진영 건물: 내 쪽 부적 망루 · 상대 쪽 검은 문 (대장 뒤, 조금 안쪽 깊이)
    var by = SC.groundY(r, 0.36), bs = ih * 0.62;
    SC.tower(ctx, sx(0.04), by, bs, t, !right);
    SC.gate(ctx, sx(0.96), by, bs, t);
    SC.front(ctx, r, fx, bounce, t);
    text(ctx, "⚔️", fx, SC.groundY(r, 0.25) - 12, 18, "#fff", false);

    // 대장: 이단(내 진영 끝) · 원귀 대장(상대 진영 끝)
    var mx = sx(0.05), ax = sx(0.95); // 화면 끝에서 안쪽으로
    // 이단: 획을 긋는 동안·공격 순간엔 부적을 치켜든 주술 명령 자세
    cmd = Math.max(0, cmd - 1 / 60);
    var casting = cmd > 0 || (S.debug && S.debug.isDrawing && S.debug.isDrawing());
    var idan = casting ? IMG.kim_idan_cast : IMG["kim_idan_" + (right ? "left" : "right")];
    var handX = mx, handY = gy - ih * 0.8;
    SC.shadow(ctx, mx, gy, ih * 0.22);
    SC.shadow(ctx, ax, gy, ih * 0.24);
    if (ok(idan)) {
      var iw = ih * (idan.naturalWidth / idan.naturalHeight);
      ctx.save();
      ctx.globalAlpha = B.me.hurt > 0 && Math.floor(t * 30) % 2 === 0 ? 0.4 : 1;
      ctx.translate(mx, 0);
      if (casting && right) ctx.scale(-1, 1); // 명령 자세 그림은 얼굴이 오른쪽을 봄 → 적이 왼쪽(오른손 설정)이면 뒤집기
      var lift = casting ? Math.sin(t * 14) * 2 : 0;
      ctx.drawImage(idan, -iw / 2, gy - ih + lift, iw, ih);
      ctx.restore();
      handX = mx + (right ? -1 : 1) * iw * 0.28; // 불붙은 부적을 든 손 (적 쪽)
      handY = gy - ih * 0.78;
    }
    if (casting) {
      // 손끝 부적에서 주문 기운이 부대 쪽으로 흘러감
      var mc = E[B.me.feel].color;
      ctx.fillStyle = hexA(mc, 0.5 + 0.3 * Math.sin(t * 20));
      ctx.shadowColor = mc;
      ctx.shadowBlur = 18;
      ctx.beginPath();
      ctx.arc(handX, handY, 7 + 2 * Math.sin(t * 12), 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0;
      if (Math.random() < 0.6) {
        var tx = sx(Math.max(0.1, B.front - 0.15));
        dust.push({ x: handX, y: handY, vx: (tx - handX) * (0.8 + Math.random() * 0.6), vy: -60 - Math.random() * 40,
          g: 160, life: 0, max: 0.9, color: mc, size: 2 + Math.random() * 2 });
      }
    }
    aiCmd = Math.max(0, aiCmd - 1 / 60);
    if (!drawBaek(ctx, ax, gy, ih, right, t) && !(B.drawSpirit && B.drawSpirit(ctx, ax, gy, ih, right, t, aiCmd)))
      ghost(ctx, ax, gy - ih * 0.62 + Math.sin(t * 1.6) * 5, ih * 0.75, t, "#d9c8ff", { white: B.ai.hurt > 0.2, flip: right ? false : true });
    // 느낌을 바꾼 순간: 대장 주위로 그 색의 파동
    [[B.me, mx], [B.ai, ax]].forEach(function (pr) {
      var sd = pr[0];
      if (!(sd.feelFlash > 0)) return;
      sd.feelFlash = Math.max(0, sd.feelFlash - 1 / 60);
      var k = 1 - sd.feelFlash / 0.6;
      ctx.strokeStyle = hexA(E[sd.feel].color, 1 - k);
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(pr[1], gy - ih * 0.5, ih * (0.3 + k * 0.6), 0, Math.PI * 2);
      ctx.stroke();
    });
    text(ctx, "👑", ax, gy - ih * 1.15, 16, "#ffd457", false);

    // 부대: 최전선 뒤로 3줄(뒤·가운데·앞) 깊이로 서고, 멀수록 작게 · 뒤에서부터 그림
    var LANES = [0.5, 0.86, 0.68], list = [];
    [B.me, B.ai].forEach(function (s) {
      var mine = s === B.me;
      s.units.forEach(function (u, i) {
        var f = mine ? B.front - 0.07 - i * 0.065 : B.front + 0.07 + i * 0.065;
        f = mine ? Math.max(0.1, f) : Math.min(0.9, f);
        var d = LANES[i % 3], k = 0.72 + 0.4 * d, yy = SC.groundY(r, d);
        u._x = sx(f);
        u._top = yy - uh * k;
        u.buff = Math.max(0, (u.buff || 0) - 1 / 60);
        list.push({ u: u, x: sx(f), y: yy, k: k, mine: mine, act: s.act });
      });
    });
    list.sort(function (a, b) { return a.y - b.y; });
    list.forEach(function (o) {
      SC.shadow(ctx, o.x, o.y, uh * 0.26 * o.k);
      unitAt(ctx, o.u, o.x, o.y, uh * o.k, o.mine ? right : !right, t, o.act);
      SC.miniBar(ctx, o.x, o.y - uh * o.k * 1.08, uh * 0.42 * o.k, o.u.lvl / 5, o.mine);
    });

    eatEvents(null, t);
    // 날아가는 공격: 부대 → 상대 대장
    for (var b = bolts.length - 1; b >= 0; b--) {
      var bo = bolts[b];
      bo.life += 1 / 60;
      if (bo.life >= bo.dur) {
        if (bo.atk && B.impact) B.impact(bo.from ? ax : mx, gy - ih * 0.6, bo.color, bo.big);
        bolts.splice(b, 1);
        continue;
      }
      if (bo.life < 0) continue;
      var k = bo.life / bo.dur;
      var s0 = bo.from ? B.me : B.ai;
      var f0 = bo.i < 0 ? (bo.from ? 0 : 1) : bo.from ? B.front - 0.07 - bo.i * 0.065 : B.front + 0.07 + bo.i * 0.065;
      var x0 = sx(f0), x1 = bo.from ? ax : mx;
      var y0 = gy - uh * 0.6, y1 = gy - ih * 0.6;
      var x = x0 + (x1 - x0) * k, y = y0 + (y1 - y0) * k - Math.sin(k * Math.PI) * ih * 0.4;
      if (bo.atk) { // 공격형: 일직선 베기 잔상
        y = y0 + (y1 - y0) * k;
        var tx0 = x0 + (x1 - x0) * Math.max(0, k - 0.45), ty0 = y0 + (y1 - y0) * Math.max(0, k - 0.45);
        ctx.lineCap = "round";
        ctx.shadowColor = bo.color;
        ctx.shadowBlur = 16;
        ctx.strokeStyle = bo.color;
        ctx.lineWidth = 9;
        ctx.beginPath(); ctx.moveTo(tx0, ty0); ctx.lineTo(x, y); ctx.stroke();
        ctx.strokeStyle = "#fff";
        ctx.lineWidth = 3;
        ctx.beginPath(); ctx.moveTo(tx0, ty0); ctx.lineTo(x, y); ctx.stroke();
        ctx.shadowBlur = 0;
        continue;
      }
      ctx.fillStyle = bo.color; // 마법형: 기운 구슬
      ctx.shadowColor = bo.color;
      ctx.shadowBlur = 18;
      ctx.beginPath();
      ctx.arc(x, y, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#fff";
      ctx.beginPath();
      ctx.arc(x, y, 2.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0;
      if (s0 === null) break;
    }

    SC.fore(ctx, r, t); // 앞 갈대 (캐릭터 발치를 가리며 흔들림)

    // 빛가루 · 붉은 기운
    for (var d = dust.length - 1; d >= 0; d--) {
      var p = dust[d];
      p.life += 1 / 60;
      if (p.life >= p.max) { dust.splice(d, 1); continue; }
      p.vy += (p.g || 0) / 60;
      p.x += p.vx / 60;
      p.y += p.vy / 60;
      ctx.globalAlpha = 1 - p.life / p.max;
      ctx.fillStyle = p.color;
      ctx.shadowColor = p.color;
      ctx.shadowBlur = 8;
      ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
    }
    ctx.shadowBlur = 0;
    ctx.globalAlpha = 1;

    // 상태 이상 표시 (적 머리 위)
    [B.me, B.ai].forEach(function (s) {
      var x = s === B.me ? mx : ax;
      var icons = "";
      if (t < s.slowUntil) icons += "❄️";
      if (t < s.burnUntil) icons += "♨️";
      if (s.sleep > 0) icons += "💤";
      if (icons) text(ctx, icons, x, gy - ih * 1.35, 16, "#fff", false);
    });

    // 데미지 숫자
    for (var n = nums.length - 1; n >= 0; n--) {
      var nu = nums[n];
      nu.life += 1 / 60;
      if (nu.life > 0.9) { nums.splice(n, 1); continue; }
      var nx = nu.side === B.me ? mx : ax;
      if (nu.army) nx = sx(nu.side === B.me ? B.front - 0.12 : B.front + 0.12);
      ctx.globalAlpha = nu.life > 0.6 ? 1 - (nu.life - 0.6) / 0.3 : 1;
      text(ctx, nu.text, nx, gy - ih * 0.9 - nu.life * 40, 17 * (window.GangsiFit ? window.GangsiFit.k : 1), nu.color);
      ctx.globalAlpha = 1;
    }
    if (B.impactPost) B.impactPost(ctx, r);
    ctx.restore();
    B.hud(ctx, t, r, bounce);
  };

  // 위쪽: 체력 · 속성 · 릴 · 알림 (태블릿 · PC 에선 GangsiFit 배율만큼 크게). 도트 전장(battle_px.js)도 같이 씀
  B.hud = function (ctx, t, r, bounce) {
    var right = S.layout.hand() === "right";
    var ui = window.GangsiFit ? window.GangsiFit.k : 1;
    ctx.save();
    ctx.scale(ui, ui);
    r = { x: r.x / ui, y: r.y / ui, w: r.w / ui, h: r.h / ui };
    narrow = r.w < 560;
    var top = r.y + 76;
    var bw = r.w * 0.4;
    var myX = right ? r.x + r.w * 0.56 : r.x + r.w * 0.04;
    var aiX = right ? r.x + r.w * 0.04 : r.x + r.w * 0.56;
    var ph = B.phase - 1;
    var myEl = B.phaseEl(B.me), aiEl = B.phaseEl(B.ai);
    var myFans = B.fans(B.me).length, aiFans = B.fans(B.ai).length;
    bar(ctx, myX, top, bw, 11, B.me.hp / (B.me.max || B.HP), B.me.hp < (B.me.max || B.HP) * 0.3 ? "#ff6a5a" : "#6fdc8c", "김이단 " + B.me.hp, right);
    bar(ctx, aiX, top, bw, 11, B.ai.hp / (B.ai.max || B.HP), "#e04a6a", B.ai.commander + " " + B.ai.hp, !right);
    // 페이즈 기록: ①②③ 칸에 그 페이즈에 쓴 곡 속성 색. 상대의 다음 페이즈는 시작 전까지 "?"
    phasePills(ctx, B.me, right ? myX + bw : myX, top + 15, right, true, myEl, myFans);
    phasePills(ctx, B.ai, right ? aiX : aiX + bw, top + 15, !right, false, aiEl, aiFans);
    // 내 릴 3칸 (손 쪽 위), 상대 릴은 작게
    var cs = Math.min(38, r.w * 0.075);
    for (var q = 0; q < 3; q++) {
      var rx = right ? myX + bw - (3 - q) * (cs + 4) : myX + q * (cs + 4);
      reelCell(ctx, rx, top + 32, cs, B.me.reels[q], B.me.spin > 0.05 * (3 - q), t, q);
      var ax2 = right ? aiX + q * (cs * 0.7 + 3) : aiX + bw - (3 - q) * (cs * 0.7 + 3);
      reelCell(ctx, ax2, top + 32, cs * 0.7, B.ai.reels[q], B.ai.spin > 0.05 * (3 - q), t, q);
    }
    // 큰 글씨 알림
    for (var g = banners.length - 1; g >= 0; g--) {
      var bn = banners[g];
      bn.life += 1 / 60;
      if (bn.life > 1.3) { banners.splice(g, 1); continue; }
      ctx.globalAlpha = bn.life > 1 ? 1 - (bn.life - 1) / 0.3 : 1;
      text(ctx, bn.text, r.x + r.w / 2, r.y + r.h * 0.42 + (banners.length - 1 - g) * 26, Math.max(15, r.w * 0.04), bn.color);
      ctx.globalAlpha = 1;
    }
    if (B.result) {
      var msg = B.result === "win" ? "승리!" : B.result === "lose" ? "패배…" : "무승부";
      text(ctx, msg, r.x + r.w / 2, r.y + r.h * 0.38, Math.max(30, r.w * 0.09), B.result === "win" ? "#ffd457" : "#ff6a5a");
    }
    ctx.restore();
  };
})();
