/**
 * 미니맵 — 마을 화면 오른쪽 아래 작은 지도 + 누르면 모산 전체 지도
 * - 작은 지도: 지금 있는 지도 전체(작게) · 보이는 화면 테두리 · 내 위치(깜빡이는 점) · 퀘스트 목표(! ? ✦) · 다른 지도로 가는 길(화살표)
 * - 전체 지도: 지도 9장을 실제 이어진 모양대로(정상 ↑ 중턱 ↑ 모산리 → 어귀 → 시내(↑ 상업지구) → 도심 ↓ 달빛동 ← 공장지대) · 장소 이름 · 길 · 내 위치 · 퀘스트 목표
 * 그림: assets/maps/mini_*.webp (지도를 270×480 으로 줄인 것). 대화 중엔 숨김.
 * pet_quest.js 뒤에 불러온다 (petQuest.targets() 를 씀).
 */
(function () {
  var M = window.Moshan;
  var R = M && M.engine && M.engine.mapRenderer;
  var ui = document.getElementById("village-ui");
  if (!R || !ui) return;
  var MW = 1530, MH = 2720, TILE = 85;
  // 지도별: 작은 그림 · 전체 지도에서의 칸(가로 gx, 세로 gy) · 장소 이름(지도 픽셀 좌표)
  var WORLD = {
    mountainTop: { img: "mountain_top", gx: 0, gy: 0, places: [["산신각", 768, 600], ["돌 제단", 760, 1300], ["전망대", 1340, 1080], ["일주문", 760, 1880]] },
    mountainMid: { img: "mountain_mid", gx: 0, gy: 1, places: [["신목", 240, 380], ["계곡 폭포", 1160, 800], ["정자", 580, 1100], ["출렁다리", 1120, 1580]] },
    mosanVillage: { img: "mosan_village", gx: 0, gy: 2, places: [["서낭당", 220, 470], ["밤산 가는 길", 760, 330], ["출장소", 380, 1000], ["편의점", 1000, 980], ["철물점", 1340, 1080], ["정류장", 1030, 1400], ["모산리 비석", 610, 2440]] },
    mosanEdge: { img: "mosan_edge", gx: 1, gy: 2, places: [["논밭", 300, 600], ["24시", 1060, 760], ["백반 식당", 1360, 760], ["약국", 1080, 1120], ["개울 다리", 760, 1480], ["정육점", 1360, 1620], ["슈퍼마트", 1000, 2020], ["노래방", 1360, 1760]] },
    mosanTown: { img: "mosan_town", gx: 2, gy: 2, places: [["모산 아파트", 1060, 300], ["옥탑방 골목", 470, 620], ["빵집", 330, 1140], ["동네 마트", 540, 1140], ["상가 골목", 1200, 1140], ["정류장", 1200, 1400], ["기찻길 굴다리", 300, 2100]] },
    mosanCity: { img: "mosan_city", gx: 3, gy: 2, places: [["고층 빌딩가", 300, 500], ["중앙역", 1200, 560], ["개천", 1440, 1500], ["한옥 공원", 360, 1700], ["분수 광장", 1280, 1700], ["학교", 160, 2560]] },
    mosanMoon: { img: "mosan_moon", gx: 3, gy: 3, places: [["인형극장", 360, 180], ["주물공장", 1090, 330], ["고철장", 1420, 560], ["빌라 골목", 330, 860], ["굴다리", 1190, 1080], ["가시덤불 공터", 330, 1640], ["멈춘 공사장", 1190, 1560], ["놀이공원", 330, 2300], ["빈 상가", 1220, 2440]] },
    mosanShop: { img: "mosan_shop2", gx: 2, gy: 1, places: [["카페 거리", 1040, 260], ["먹자골목", 215, 1010], ["분수 광장", 765, 1370], ["옥상 술집", 1030, 1720], ["뒷골목", 300, 2440]] },
    mosanFactory: { img: "mosan_factory", gx: 2, gy: 3, places: [["제조동", 330, 300], ["저장 탱크", 170, 900], ["변전소", 1420, 240], ["물류 창고", 330, 1370], ["기찻길", 1150, 1500], ["관리동", 300, 2330], ["연못", 1400, 2310]] }
  };
  var imgs = {};
  function img(id) {
    var w = WORLD[id];
    if (!w) return null;
    if (!imgs[id]) { imgs[id] = new Image(); imgs[id].src = "./assets/pixel/maps/mini_" + w.img + ".webp?v=1"; }
    return imgs[id];
  }
  function ok(im) { return im && im.complete && im.naturalWidth; }
  function tall(id) { var m = maps()[id]; return (m && m.height) || MH; } // 지도 높이 (상업지구는 조금 더 긺)
  function maps() { return (M.data && M.data.maps) || {}; }
  function targets() { var Q = M.engine.petQuest; try { return Q && Q.targets ? Q.targets() : []; } catch (e) { return []; } }

  // ---------- 작은 지도 ----------
  var wrap = document.createElement("button");
  wrap.type = "button"; wrap.className = "mm-wrap"; wrap.setAttribute("aria-label", "지도 크게 보기");
  var cv = document.createElement("canvas"), cx = cv.getContext("2d");
  var nameEl = document.createElement("span"); nameEl.className = "mm-name";
  wrap.appendChild(cv); wrap.appendChild(nameEl); ui.appendChild(wrap);
  var SW = 72, SH = 128;

  function mark(ctx, x, y, m, r, t) {
    var bob = Math.sin(t * 5) * r * 0.15;
    ctx.save();
    ctx.fillStyle = m === "!" ? "#ffd23f" : m === "?" ? "#9fd8ff" : "#ffb6e6";
    ctx.strokeStyle = "#2a1b06"; ctx.lineWidth = Math.max(1, r * 0.18);
    ctx.beginPath(); ctx.arc(x, y + bob, r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = "#2a1b06"; ctx.font = "900 " + Math.round(r * 1.4) + "px sans-serif"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.fillText(m, x, y + bob + r * 0.08);
    ctx.restore();
  }
  function me(ctx, x, y, r, t) {
    var p = 0.5 + 0.5 * Math.sin(t * 6);
    ctx.save();
    ctx.fillStyle = "rgba(255,90,70," + (0.25 + 0.25 * p).toFixed(2) + ")";
    ctx.beginPath(); ctx.arc(x, y, r * (1.6 + 0.6 * p), 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#ff4b3a"; ctx.strokeStyle = "#fff"; ctx.lineWidth = Math.max(1.2, r * 0.35);
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.restore();
  }
  function arrow(ctx, x, y, dir, s) { // dir: 0 위 1 오른쪽 2 아래 3 왼쪽
    ctx.save(); ctx.translate(x, y); ctx.rotate(dir * Math.PI / 2);
    ctx.fillStyle = "#ffe08a"; ctx.strokeStyle = "#2a1b06"; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(0, -s); ctx.lineTo(s * 0.8, s * 0.4); ctx.lineTo(-s * 0.8, s * 0.4); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.restore();
  }
  function portalsOf(id) {
    var m = maps()[id], out = [];
    ((m && m.portals) || []).forEach(function (p) {
      var t = p.tiles || [], c = 0, r = 0;
      t.forEach(function (q) { c += q[0]; r += q[1]; });
      if (!t.length || !p.to) return; // 가게 문(to 없음)은 빼고 다른 지도로 가는 길만
      c /= t.length; r /= t.length;
      var d = [r, (m.cols || 18) - 1 - c, (m.rows || 32) - 1 - r, c], dir = d.indexOf(Math.min.apply(null, d)); // 가장 가까운 가장자리 쪽 화살표
      out.push({ to: p.to, col: c, row: r, dir: dir, name: p.name });
    });
    return out;
  }
  var dpr = 1, time = 0, acc = 0;
  function drawSmall(info) {
    dpr = Math.min(2, window.devicePixelRatio || 1);
    if (cv.width !== SW * dpr) { cv.width = SW * dpr; cv.height = SH * dpr; cv.style.width = SW + "px"; cv.style.height = SH + "px"; }
    var ctx = cx, sx = SW / MW, sy = SH / tall(info.mapId), im = img(info.mapId);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = "#14101a"; ctx.fillRect(0, 0, SW, SH);
    if (ok(im)) ctx.drawImage(im, 0, 0, SW, SH);
    // 보이는 화면
    var vw = M.config.VIEW_W || M.config.LOGICAL_WIDTH, vh = M.config.VIEW_H || M.config.LOGICAL_HEIGHT;
    ctx.strokeStyle = "rgba(255,240,200,0.85)"; ctx.lineWidth = 1;
    ctx.strokeRect(info.camX * sx + 0.5, info.camY * sy + 0.5, Math.min(SW, vw * sx) - 1, Math.min(SH, vh * sy) - 1);
    portalsOf(info.mapId).forEach(function (p) {
      var x = Math.max(5, Math.min(SW - 5, (p.col + 0.5) * TILE * sx)), y = Math.max(5, Math.min(SH - 5, (p.row + 0.5) * TILE * sy));
      arrow(ctx, x, y, p.dir, 4.5);
    });
    targets().forEach(function (q) { if (q.map === info.mapId) mark(ctx, (q.col + 0.5) * TILE * sx, (q.row + 0.5) * TILE * sy, q.mark, 4.5, time); });
    me(ctx, info.px * sx, info.py * sy, 3, time);
    var m = maps()[info.mapId];
    nameEl.textContent = m ? m.short || m.name.replace(/\s*\(.*\)/, "") : "";
  }

  // ---------- 전체 지도 ----------
  var big = document.createElement("div"); big.className = "mm-big hidden";
  big.innerHTML = '<div class="mm-big-top"><b>모산 지도</b><button type="button" class="mm-x" aria-label="닫기">✕</button></div>';
  var bcv = document.createElement("canvas"), bcx = bcv.getContext("2d");
  var legend = document.createElement("p"); legend.className = "mm-legend";
  legend.innerHTML = '<i class="me"></i>나 · <i class="q1">!</i>새 이야기 · <i class="q2">?</i>다시 말 걸기 · <i class="q3">✦</i>찾을 물건 · <i class="ar">▲</i>다른 지도로';
  big.appendChild(bcv); big.appendChild(legend); ui.appendChild(big);
  var open = false;
  function show(v) { open = v; big.classList.toggle("hidden", !v); if (v) drawBig(); }
  wrap.addEventListener("click", function (e) { e.stopPropagation(); show(true); });
  big.addEventListener("click", function (e) { e.stopPropagation(); if (e.target === big || e.target.classList.contains("mm-x")) show(false); });
  ["pointerdown", "touchstart", "mousedown"].forEach(function (ev) {
    wrap.addEventListener(ev, function (e) { e.stopPropagation(); }, { passive: true });
    big.addEventListener(ev, function (e) { e.stopPropagation(); }, { passive: true });
  });

  function drawBig() {
    var info = R.getInfo();
    // 제목 · 설명 줄 · 테두리를 뺀 나머지에 맞춤 (설명 줄이 두 줄이 되어도 화면 밖으로 안 나가게)
    var cs = getComputedStyle(big), bw = big.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight) - 16;
    var bh = big.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom) - big.firstChild.offsetHeight - legend.offsetHeight - 16 - 2 * (parseFloat(cs.rowGap) || 0);
    // 가로 화면은 높이가 모자라서 맨 아랫줄(공장지대 · 달빛동)을 도심 오른쪽 옆 칸에 (6×3)
    var wide = bw > bh * 1.3, COLS = wide ? 6 : 4, ROWS = wide ? 3 : 4, gap = 12;
    // 칸 크기: 9:16 지도가 모두 들어가게
    var cw = Math.min((bw - gap * (COLS + 1)) / COLS, ((bh - gap * (ROWS + 1)) / ROWS) * 9 / 16), ch = cw * 16 / 9;
    var W = cw * COLS + gap * (COLS + 1), H = ch * ROWS + gap * (ROWS + 1);
    dpr = Math.min(2, window.devicePixelRatio || 1);
    bcv.width = Math.round(W * dpr); bcv.height = Math.round(H * dpr); bcv.style.width = W + "px"; bcv.style.height = H + "px";
    var ctx = bcx;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);
    function cell(id) { var w = WORLD[id], side = wide && w.gy > 2; return { x: gap + (side ? w.gx + 2 : w.gx) * (cw + gap), y: gap + (side ? 2 : w.gy) * (ch + gap) }; }
    function pt(id, mx, my) { var c = cell(id); return [c.x + mx / MW * cw, c.y + my / tall(id) * ch]; }
    // 길(지도 사이 이어짐)
    ctx.save(); ctx.strokeStyle = "rgba(255,224,138,0.9)"; ctx.lineWidth = 3; ctx.setLineDash([6, 5]); ctx.lineCap = "round";
    Object.keys(WORLD).forEach(function (id) {
      portalsOf(id).forEach(function (p) {
        if (!WORLD[p.to] || id > p.to) return; // 한 번만
        var a = pt(id, (p.col + 0.5) * TILE, (p.row + 0.5) * TILE);
        var back = portalsOf(p.to).filter(function (q) { return q.to === id; })[0];
        if (!back) return;
        var b = pt(p.to, (back.col + 0.5) * TILE, (back.row + 0.5) * TILE);
        ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke();
      });
    });
    ctx.restore();
    var fs = Math.max(8, Math.min(13, cw * 0.075));
    Object.keys(WORLD).forEach(function (id) {
      var c = cell(id), im = img(id), here = id === info.mapId, m = maps()[id];
      ctx.save();
      ctx.fillStyle = "#14101a"; ctx.fillRect(c.x, c.y, cw, ch);
      if (ok(im)) ctx.drawImage(im, c.x, c.y, cw, ch);
      ctx.strokeStyle = here ? "#ff5a96" : "rgba(143,232,246,0.75)"; ctx.lineWidth = here ? 3 : 1.5; ctx.strokeRect(c.x, c.y, cw, ch);
      // 지도 이름
      var nm = m ? (wide && m.short) || m.name.replace(/\s*\(.*\)/, "") : id;
      ctx.font = "900 " + (fs + 2) + "px sans-serif"; ctx.textAlign = "center"; ctx.textBaseline = "top";
      var tw = ctx.measureText(nm).width + 12;
      ctx.fillStyle = here ? "rgba(160,32,90,0.94)" : "rgba(15,12,26,0.9)"; var nx = Math.max(tw / 2 + 1, Math.min(W - tw / 2 - 1, c.x + cw / 2)); ctx.fillRect(nx - tw / 2, c.y + 4, tw, fs + 8);
      ctx.fillStyle = here ? "#fff" : "#bff3fb"; ctx.fillText(nm, nx, c.y + 8);
      // 장소 이름
      ctx.font = "800 " + fs + "px sans-serif"; ctx.textBaseline = "middle";
      if (cw >= 110) WORLD[id].places.forEach(function (pl) { // 칸이 작으면(가로 화면) 장소 이름은 생략
        var x = c.x + pl[1] / MW * cw, y = c.y + pl[2] / tall(id) * ch, w = ctx.measureText(pl[0]).width + 8;
        x = Math.max(c.x + w / 2 + 2, Math.min(c.x + cw - w / 2 - 2, x));
        ctx.fillStyle = "rgba(10,8,14,0.72)"; ctx.fillRect(x - w / 2, y - fs * 0.7, w, fs * 1.4);
        ctx.fillStyle = "#fff4d6"; ctx.fillText(pl[0], x, y);
      });
      ctx.restore();
      portalsOf(id).forEach(function (p) {
        var x = Math.max(c.x + 7, Math.min(c.x + cw - 7, c.x + (p.col + 0.5) * TILE / MW * cw)), y = Math.max(c.y + 7, Math.min(c.y + ch - 7, c.y + (p.row + 0.5) * TILE / tall(id) * ch));
        arrow(ctx, x, y, p.dir, 6);
      });
    });
    targets().forEach(function (q) {
      if (!WORLD[q.map]) return;
      var a = pt(q.map, (q.col + 0.5) * TILE, (q.row + 0.5) * TILE);
      mark(ctx, a[0], a[1], q.mark, 8, time);
      var lbl = q.name + (q.night ? " (밤)" : "");
      ctx.save(); ctx.font = "900 " + fs + "px sans-serif"; ctx.textAlign = "center"; ctx.textBaseline = "top";
      var w = ctx.measureText(lbl).width + 8, lx = Math.max(w / 2 + 1, Math.min(W - w / 2 - 1, a[0])); ctx.fillStyle = "rgba(60,20,60,0.9)"; ctx.fillRect(lx - w / 2, a[1] + 11, w, fs + 6); // 글씨가 지도 밖으로 잘리지 않게
      ctx.fillStyle = "#ffd9f2"; ctx.fillText(lbl, lx, a[1] + 14); ctx.restore();
    });
    if (WORLD[info.mapId]) { var p = pt(info.mapId, info.px, info.py); me(ctx, p[0], p[1], 6, time); }
  }

  var baseRender = R.render;
  R.render = function (ctx, dt) {
    baseRender(ctx, dt);
    time += dt || 0.016; acc += dt || 0.016;
    if (acc < 1 / 15) return; // 15번/초면 충분
    acc = 0;
    try {
      var info = R.getInfo();
      var talking = (M.engine.petQuest && M.engine.petQuest.talking()) || info.dialogOpen;
      wrap.classList.toggle("hidden", !WORLD[info.mapId] || talking);
      if (!wrap.classList.contains("hidden")) drawSmall(info);
      if (open) drawBig();
    } catch (e) {}
  };
  M.engine.minimap = { open: function () { show(true); }, close: function () { show(false); }, isOpen: function () { return open; } };
})();
