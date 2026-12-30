/**
 * 마을을 돌아다니는 김이단 도트 (네 방향 뜀박질 12장 + 서서 숨쉬기 6장) — 순수 Canvas 2D
 * 그림판 kim_idan_run.webp: 한 칸 216×280, 가로 9칸. 방향마다 두 줄(앞 · 뒤 · 오른쪽 · 왼쪽), 앞 12칸이 뜀박질, 뒤 6칸이 숨쉬기.
 * M.engine.kimRun.draw(ctx, x, footY, facing, moving, walk, time) → 그렸으면 true, 그림을 받는 중이면 false (부르는 쪽이 한 장짜리 그림을 그림)
 */
(function () {
  var M = window.Moshan || (window.Moshan = {});
  M.engine = M.engine || {};
  var CW = 216, CH = 280, COLS = 9, FOOT_X = 108, FOOT_Y = 260; // 칸 안에서 발 밑 가운데
  var SCALE = 104 / 240;      // 예전 그림과 같은 키
  var RUN = 12, IDLE = 6;
  var CYCLE_PX = 118;         // 뜀박질 한 바퀴(두 걸음)에 가는 거리(논리 픽셀)
  var BREATH_SEC = 2.6;       // 숨 한 번
  var STOP_SEC = 0.07;        // 칸과 칸 사이에 한순간 멈춘 것으로는 서지 않음
  var ROW = { down: 0, up: 1, right: 2, left: 3 };
  var im = new Image(), ready = false, lastMove = -9;
  im.onload = function () { ready = true; };
  im.src = "./assets/chars/kim_idan_run.webp?v=1";

  M.engine.kimRun = {
    draw: function (ctx, x, footY, facing, moving, walk, time) {
      if (!ready) return false;
      if (moving) lastMove = time;
      var run = moving || (time >= lastMove && time - lastMove < STOP_SEC);
      var i = run ? Math.floor(walk / CYCLE_PX * RUN) % RUN : RUN + Math.floor(time / BREATH_SEC * IDLE) % IDLE;
      var row = (ROW[facing] || 0) * 2 + Math.floor(i / COLS);
      ctx.imageSmoothingEnabled = true;
      ctx.drawImage(im, (i % COLS) * CW, row * CH, CW, CH,
        Math.round(x) - FOOT_X * SCALE, Math.round(footY) - FOOT_Y * SCALE, CW * SCALE, CH * SCALE);
      return true;
    }
  };
})();
