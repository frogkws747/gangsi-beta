/**
 * window.Moshan 공용 네임스페이스 (v2)
 * - file:// 더블클릭 실행 시 ES 모듈 CORS 오류를 피하기 위해 클래식 스크립트 + 단일 전역 객체로 모듈을 연결합니다.
 */
window.Moshan = window.Moshan || {};
window.Moshan.config = window.Moshan.config || {};
window.Moshan.data = window.Moshan.data || {};
window.Moshan.engine = window.Moshan.engine || {};
window.Moshan.state = window.Moshan.state || {
  phase: "title", // title | village | playing | reveal | charge | launch | stage | fail
  songId: "pig",
  difficulty: "normal",
  skinId: "ink",
  syncOffsetMs: 0,
  muted: false,
  combo: 0,
  maxCombo: 0,
  score: 0,
  perfectCount: 0,
  goodCount: 0,
  missCount: 0,
  overdrive: false,
  failStreak: 0
};

window.Moshan.utils = {
  clamp: function (v, min, max) {
    return Math.max(min, Math.min(max, v));
  },
  lerp: function (a, b, t) {
    return a + (b - a) * t;
  },
  easeOutCubic: function (t) {
    var x = 1 - Math.max(0, Math.min(1, t));
    return 1 - x * x * x;
  },
  easeInOutCubic: function (t) {
    var x = Math.max(0, Math.min(1, t));
    return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
  },
  easeOutBack: function (t) {
    var x = Math.max(0, Math.min(1, t));
    var c1 = 1.70158;
    var c3 = c1 + 1;
    return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2);
  },
  angleDiffRad: function (a, b) {
    var d = Math.abs(a - b) % (Math.PI * 2);
    return d > Math.PI ? Math.PI * 2 - d : d;
  },
  // 각진 제어점 배열을 둥근 각(Quadratic Corner Rounding) 붓곡선 점열로 변환
  sampleRoundedPolyline: function (pts, cornerRadiusRatio, stepsPerCorner) {
    if (!pts || pts.length <= 2) return pts ? pts.slice() : [];
    var ratio = cornerRadiusRatio != null ? cornerRadiusRatio : 0.42;
    var steps = stepsPerCorner || 6;
    var out = [pts[0]];

    for (var i = 1; i < pts.length - 1; i++) {
      var prev = pts[i - 1];
      var curr = pts[i];
      var next = pts[i + 1];

      var ax = curr[0] + (prev[0] - curr[0]) * ratio;
      var ay = curr[1] + (prev[1] - curr[1]) * ratio;
      var bx = curr[0] + (next[0] - curr[0]) * ratio;
      var by = curr[1] + (next[1] - curr[1]) * ratio;

      out.push([ax, ay]);
      for (var s = 1; s <= steps; s++) {
        var t = s / steps;
        var inv = 1 - t;
        var qx = inv * inv * ax + 2 * inv * t * curr[0] + t * t * bx;
        var qy = inv * inv * ay + 2 * inv * t * curr[1] + t * t * by;
        out.push([qx, qy]);
      }
    }
    out.push(pts[pts.length - 1]);
    return out;
  },
  seededRandom: function (seed) {
    var s = seed % 2147483647;
    if (s <= 0) s += 2147483646;
    return function () {
      s = (s * 16807) % 2147483647;
      return (s - 1) / 2147483646;
    };
  }
};
