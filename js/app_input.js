/**
 * 예전 부적 모드 · 붓 입력 연결 (input.bind — 구간 입력 · 손맛 다리 획 · 플릭 발사)
 * app.js 에서 나눈 파일 — 기능은 그대로. app.js 다음에 불러온다.
 */
(function () {
  var A = window.Moshan.app;
  if (!A) return;
  var state = window.Moshan.state;
  var input = window.Moshan.engine.input;
  var feel = window.Moshan.engine.feel;
  var canvas = document.getElementById("game-canvas");

  input.bind(canvas, {
    getExpectedSegment: function () {
      var active = A.getActiveNote();
      if (!active || active.failed) return null; // v7: 미스 유지 중인 획은 재입력 대상이 아니다
      var seg = active.segments[active.segIndex];
      if (!seg) return null;
      return {
        dir: seg.dir,
        isLast: active.segIndex === active.segments.length - 1,
        isLong: active.gestureType === "long"
      };
    },
    onSegmentInput: function (d, pt, rel) { return A.handleSegmentInput(d, pt, rel); },
    // v8: 손맛 다리 방식 — 슬라이드 획은 한 번에 이어 긋고 손 뗀 순간 관문·박자로 판정
    onStrokeStart: feel.enabled ? function (pt) {
      var n = A.getActiveNote();
      if (n && !n.failed) feel.startStroke(n, pt);
    } : null,
    onStrokeMove: feel.enabled ? function (pt, ts) {
      var n = A.getActiveNote();
      var passed = feel.moveStroke(pt, ts);
      // 지나간 관문만큼 가이드의 현재 구간을 앞으로(화면 표시용, 판정은 손 뗄 때)
      if (n && !n.failed && feel.strokeNoteId() === n.id) {
        n.segIndex = Math.max(0, Math.min(n.segments.length - 1, passed - 1));
      }
    } : null,
    onStrokeRelease: feel.enabled ? function (pt, ts) { return A.handleStrokeRelease(pt, ts); } : null,
    onStrokeCancel: feel.enabled ? function () {
      var n = A.getActiveNote();
      if (n && !n.failed && !n.completed) n.segIndex = 0;
      feel.cancelStroke();
    } : null,
    // v5: 판정은 pointerup 한 곳에서만 일어나므로, 손을 떼는 것 자체는 MISS가 아닙니다.
    // (다단 획은 1구간을 긋고 놓은 뒤 다음 구간을 이어 그리면 됩니다)
    onHoldRelease: function () {},
    onChargeProgress: function () {},
    onFlickLaunch: function (isOverdrive) {
      if (isOverdrive) state.overdrive = true;
      A.setPhase("launch");
    },
    onTapSkip: function () {}
  });
})();
