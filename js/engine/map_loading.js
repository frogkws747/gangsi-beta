/**
 * 마을 지도 불러오는 중 화면 (map_renderer.js 에서 나눔 — 파일당 700줄 규칙)
 * - ground: 큰 지도(약 900KB)가 오기 전, 1/10 미리보기(○○_base_low.webp, 약 8KB)를 흐릿하게 깔고 살짝 어둡게
 * - label : 캐릭터·지붕 위 맨 마지막에, 화면 아래쪽 검은 띠 + 붓 원 스피너 + "○○ 불러오는 중…"
 * map_renderer.js 보다 먼저 불러온다. 쓰기: window.Moshan.engine.mapLoading.ground(ctx, cx, cy, 상태) / .label(ctx, 상태)
 */
(function () {
  function box(ctx, x, y, w, h, color) { ctx.fillStyle = color; ctx.fillRect(x, y, w, h); }
  // 큰 지도가 오기 전: 흐린 미리보기(있으면) 또는 흙빛 바닥 + 이름 + 붓 원 스피너
  function ground(ctx, cx, cy, st) {
    var W = st.W, H = st.H, map = st.map, lowImg = st.lowImg, baseFail = st.baseFail;
    box(ctx, 0, 0, W, H, baseFail ? "#1d2418" : "#2a2418");
    if (lowImg) {
      var k = lowImg.width / (map.width || lowImg.width * 10);
      ctx.drawImage(lowImg, cx * k, cy * k, W * k, H * k, 0, 0, W, H);
    }
    box(ctx, 0, 0, W, H, lowImg ? "rgba(10,8,6,0.35)" : "rgba(10,8,6,0.15)");
  }
  // 불러오는 중 글자 + 붓 원 스피너: 캐릭터·지붕보다 위(맨 마지막)에, 화면 아래쪽 검은 띠 안에
  function label(ctx, st) {
    var W = st.W, H = st.H, map = st.map, baseFail = st.baseFail, time = st.time;
    var name = String(map.name || "마을").replace(/\s*\(.*\)\s*/, ""), yy = H * 0.8, a0 = time * 5;
    var msg = baseFail ? "지도를 불러오지 못했어요 (바닥만 표시)" : name + " 불러오는 중…";
    ctx.save();
    box(ctx, 0, yy - 30, W, 48, "rgba(10,8,6,0.72)");
    ctx.font = "800 15px sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    var tw = ctx.measureText(msg).width, x0 = W / 2 - (baseFail ? 0 : 14);
    if (!baseFail) {
      ctx.lineCap = "round";
      ctx.lineWidth = 3;
      ctx.strokeStyle = "rgba(255,255,255,0.15)";
      ctx.beginPath(); ctx.arc(x0 - tw / 2 - 6, yy - 6, 9, 0, Math.PI * 2); ctx.stroke();
      ctx.strokeStyle = "#e0b24f";
      ctx.beginPath(); ctx.arc(x0 - tw / 2 - 6, yy - 6, 9, a0, a0 + Math.PI * 1.3); ctx.stroke();
    }
    ctx.fillStyle = "#ffe999";
    ctx.fillText(msg, x0 + 14, yy - 6);
    ctx.restore();
  }

  window.Moshan.engine.mapLoading = { ground: ground, label: label };
})();
