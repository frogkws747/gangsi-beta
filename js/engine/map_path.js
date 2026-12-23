/**
 * 마을 길찾기 (map_renderer.js 에서 떼어 냄 — 파일당 700줄 규칙)
 * - 탭한 칸까지 상하좌우로만 걷는 가장 짧은 길 (넓이 우선 탐색)
 * - 막힌 칸을 누르면 그 둘레 3×3 안의 걸을 수 있는 칸으로
 * - M.engine.mapPath(cols, walkable, 시작열, 시작행, 목표열, 목표행) → [{col,row}, …] 또는 null
 * map_renderer.js 보다 먼저 불러온다.
 */
(function () {
  window.Moshan.engine.mapPath = function (cols, walkable, sc, sr, gc, gr) {
    if (sc === gc && sr === gr) return null;
    var goals = Object.create(null);
    if (walkable(gc, gr)) {
      goals[gr * cols + gc] = true;   // 탭한 칸이 걸을 수 있으면 그 칸이 목적지
    } else {
      for (var dr = -1; dr <= 1; dr++) {  // 막힌 칸이면 3×3 안의 걸을 수 있는 칸으로
        for (var dc = -1; dc <= 1; dc++) if (walkable(gc + dc, gr + dr)) goals[(gr + dr) * cols + gc + dc] = true;
      }
    }
    var start = sr * cols + sc;
    var prev = Object.create(null);
    prev[start] = -1;
    var queue = [start];
    var DIRS = [[0, -1], [0, 1], [-1, 0], [1, 0]];
    while (queue.length) {
      var cur = queue.shift();
      if (cur !== start && goals[cur]) {
        var path = [];
        for (var node = cur; node !== start && node !== undefined; node = prev[node]) {
          path.push({ col: node % cols, row: Math.floor(node / cols) });
        }
        return path.reverse();
      }
      var cc = cur % cols, cr = Math.floor(cur / cols);
      for (var i = 0; i < 4; i++) {
        var nc = cc + DIRS[i][0], nr = cr + DIRS[i][1];
        if (!walkable(nc, nr)) continue;
        var key = nr * cols + nc;
        if (key in prev) continue;
        prev[key] = cur;
        queue.push(key);
      }
    }
    return null;
  };
})();
