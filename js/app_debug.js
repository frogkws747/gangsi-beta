/**
 * 예전 부적 모드 · 검증·AI 협업용 읽기 전용 디버그 창구 (window.Moshan.debug) — 게임 동작에는 영향 없음
 * app.js 에서 나눈 파일 — 기능은 그대로. app.js 다음에 불러온다.
 */
(function () {
  var A = window.Moshan.app;
  if (!A) return;
  var state = window.Moshan.state;

  // ── v7: 검증·AI 협업용 읽기 전용 디버그 창구 (게임 동작에는 영향 없음) ──
  window.Moshan.debug = {
    getChart: function () {
      return A.getChart();
    },
    getActiveNote: function () {
      var n = A.getActiveNote();
      if (!n) return null;
      var seg = n.segments[Math.min(n.segIndex, n.segments.length - 1)];
      return {
        id: n.id,
        strokeId: n.strokeId,
        segIndex: n.segIndex,
        segCount: n.segments.length,
        completed: !!n.completed,
        failed: !!n.failed,
        missDone: !!n.missDone,
        holdMissUntil: n.holdMissUntil || 0,
        dir: seg ? seg.dir : null,
        segTime: seg ? seg.time : 0
      };
    },
    getScoreRatio: function () {
      return A.getScoreRatio();
    },
    getTotals: function () {
      return { score: state.score, maxScore: A.getMaxScore(), totalSegments: A.countTotalSegments() };
    },
    getJudge: function () {
      return A.getJudge();
    },
    getHudBottom: function () {
      return A.getHudBottom();
    },
    getGaugeState: function () {
      return A.gaugeState();
    }
  };
})();
