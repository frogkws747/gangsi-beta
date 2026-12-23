/**
 * 터치 / 마우스 입력 제스처 감지기 (v5)
 * - 판정 시점 통일: 점획(dot)만 pointerdown 즉시 판정하고,
 *   나머지 모든 슬라이드 구간(단획·장획·ㄱ/ㄴ/ㄷ/V 의 각 구간)은
 *   손을 뗄 때(pointerup) 시작점→끝점 최종 벡터로 한 번만 판정합니다.
 * - pointermove 는 붓 궤적(trail)만 그립니다(중간 판정·꺾임 롤링 앵커 없음 → 구조 단순).
 * - pointerup 판정: dist < MIN_SWIPE_DIST(24px) 는 무시 /
 *   목표 방향 ±45°(FAN_SINGLE_HALF_RAD) 이내면 성공 /
 *   그 밖(반대 ≥120° 포함)이면 즉시 wrong 으로 MISS.
 * - 다단 획(ㄱ/ㄴ/ㄷ/V)은 1구간을 긋고 놓으면 다음 구간이 대기하므로,
 *   구간마다 긋고 놓는 동작으로 자연스럽게 완성됩니다.
 * - v8: onStrokeRelease 콜백을 주면 슬라이드 획 판정을 통째로 넘깁니다(손맛 다리 방식):
 *   onStrokeStart(pt, ts) → onStrokeMove(pt, ts) … → onStrokeRelease(pt, ts) / onStrokeCancel()
 *   이 경우 꺾임 획도 한 번에 이어 긋고, 각도 부채꼴 판정은 쓰지 않습니다.
 */
(function () {
  var utils = window.Moshan.utils;
  var activePointers = {};
  var primaryId = null;
  var startX = 0;
  var startY = 0;
  var lastX = 0;
  var lastY = 0;
  var prevAngle = null;
  var chargeAccum = 0;
  var chargeReady = false;
  var trail = [];
  // 이번 획(pointerdown~pointerup)이 시작될 때 기대하던 슬라이드 방향 / 이미 판정을 쓴 획인지
  var strokeDir = null;
  var strokeJudged = false;

  var callbacks = {
    getExpectedSegment: function () { return null; },
    onSegmentInput: function () { return { matched: false, continueHold: false }; },
    onHoldRelease: function () {},
    onChargeProgress: function () {},
    onFlickLaunch: function () {},
    onTapSkip: function () {},
    onStrokeStart: null,
    onStrokeMove: null,
    onStrokeRelease: null,
    onStrokeCancel: null
  };

  function getMode() {
    return window.Moshan.state.phase;
  }

  function clientToLogical(canvas, clientX, clientY) {
    var rect = canvas.getBoundingClientRect();
    var sx = window.Moshan.config.LOGICAL_WIDTH / Math.max(1, rect.width);
    var sy = window.Moshan.config.LOGICAL_HEIGHT / Math.max(1, rect.height);
    return {
      x: (clientX - rect.left) * sx,
      y: (clientY - rect.top) * sy
    };
  }

  function matchesTargetFan(dx, dy, targetDirKey, halfRad) {
    var cfg = window.Moshan.config;
    var dirSpec = cfg.DIRS[targetDirKey];
    if (!dirSpec || targetDirKey === "dot") return false;
    var ang = Math.atan2(dy, dx);
    var limit = halfRad != null ? halfRad : cfg.FAN_SINGLE_HALF_RAD;
    return utils.angleDiffRad(ang, dirSpec.angle) <= limit;
  }

  function pushTrail(x, y) {
    trail.push({ x: x, y: y, alpha: 1 });
    if (trail.length > 28) trail.shift();
  }

  window.Moshan.engine.input = {
    getTrail: function () {
      return trail;
    },
    // 호환용: v5 부터는 중간 판정(holding) 개념이 없습니다
    isHoldingMulti: function () {
      return false;
    },
    getChargeProgress: function () {
      return utils.clamp(
        Math.abs(chargeAccum) / window.Moshan.config.CHARGE_TARGET_RADIANS,
        0,
        1
      );
    },
    resetCharge: function () {
      chargeAccum = 0;
      chargeReady = false;
      prevAngle = null;
      trail = [];
    },
    resetStrokeState: function () {
      // 획 단위 임시 상태만 초기화합니다(판정은 pointerup 한 곳에서만 일어납니다)
      strokeDir = null;
      strokeJudged = false;
    },
    bind: function (canvas, cbs) {
      callbacks = Object.assign({}, callbacks, cbs || {});

      canvas.addEventListener("pointerdown", function (e) {
        e.preventDefault();
        window.Moshan.engine.audio.unlock();
        var pt = clientToLogical(canvas, e.clientX, e.clientY);
        activePointers[e.pointerId] = pt;

        if (primaryId !== null && primaryId !== e.pointerId) {
          return;
        }
        primaryId = e.pointerId;
        startX = lastX = pt.x;
        startY = lastY = pt.y;
        strokeDir = null;
        strokeJudged = false;
        trail = [{ x: pt.x, y: pt.y, alpha: 1 }];

        var mode = getMode();
        if (mode === "playing") {
          var expected = callbacks.getExpectedSegment();
          if (expected && expected.dir === "dot") {
            // 점획은 누르는 순간 판정하고, 이 획은 더 이상 판정에 쓰지 않습니다
            strokeJudged = true;
            callbacks.onSegmentInput("dot", pt, false);
          } else if (expected) {
            strokeDir = expected.dir;
            if (callbacks.onStrokeStart) callbacks.onStrokeStart(pt, e.timeStamp);
          }
        } else if (mode === "charge") {
          var cx = window.Moshan.config.LOGICAL_WIDTH * 0.5;
          var cy = window.Moshan.config.LOGICAL_HEIGHT * 0.52;
          prevAngle = Math.atan2(pt.y - cy, pt.x - cx);
        } else if (mode === "fail" || mode === "stage") {
          callbacks.onTapSkip();
        }
      });

      canvas.addEventListener("pointermove", function (e) {
        if (primaryId !== e.pointerId) return;
        e.preventDefault();
        var pt = clientToLogical(canvas, e.clientX, e.clientY);
        var mode = getMode();
        var cfg = window.Moshan.config;

        // 슬라이드 판정은 하지 않고 궤적만 남깁니다
        pushTrail(pt.x, pt.y);
        if (mode === "playing" && strokeDir && !strokeJudged && callbacks.onStrokeMove) {
          var evs = e.getCoalescedEvents ? e.getCoalescedEvents() : null;
          if (!evs || !evs.length) evs = [e];
          for (var ci = 0; ci < evs.length; ci++) {
            callbacks.onStrokeMove(clientToLogical(canvas, evs[ci].clientX, evs[ci].clientY), evs[ci].timeStamp);
          }
        }

        if (mode === "charge") {
          var cx = cfg.LOGICAL_WIDTH * 0.5;
          var cy = cfg.LOGICAL_HEIGHT * 0.52;
          var ang = Math.atan2(pt.y - cy, pt.x - cx);
          if (prevAngle !== null) {
            var delta = ang - prevAngle;
            if (delta > Math.PI) delta -= Math.PI * 2;
            if (delta < -Math.PI) delta += Math.PI * 2;
            chargeAccum += delta;
          }
          prevAngle = ang;
          var ratio = utils.clamp(Math.abs(chargeAccum) / cfg.CHARGE_TARGET_RADIANS, 0, 1);
          callbacks.onChargeProgress(ratio);
          if (ratio >= 1 && !chargeReady) {
            chargeReady = true;
            startX = pt.x;
            startY = pt.y;
          }

          var fdx = pt.x - startX;
          var fdy = pt.y - startY;
          if (chargeReady && fdy < -95 && Math.abs(fdy) > Math.abs(fdx) * 1.4 && pt.y < lastY) {
            callbacks.onFlickLaunch(true);
            chargeReady = false;
          }
        }

        lastX = pt.x;
        lastY = pt.y;
      });

      function onUp(e) {
        delete activePointers[e.pointerId];
        if (primaryId !== e.pointerId) return;
        var mode = getMode();
        var cfg = window.Moshan.config;
        var cancelled = e.type === "pointercancel";

        if (!cancelled && typeof e.clientX === "number" && typeof e.clientY === "number") {
          var up = clientToLogical(canvas, e.clientX, e.clientY);
          lastX = up.x;
          lastY = up.y;
        }

        if (mode === "playing" && callbacks.onStrokeRelease && strokeDir && !strokeJudged) {
          // v8: 손맛 다리 방식 — 이어 그린 획 전체를 넘겨 관문·박자로 판정
          strokeJudged = true;
          if (cancelled) {
            if (callbacks.onStrokeCancel) callbacks.onStrokeCancel();
          } else {
            callbacks.onStrokeRelease({ x: lastX, y: lastY }, e.timeStamp);
          }
        } else if (mode === "playing" && !cancelled) {
          var expected = callbacks.getExpectedSegment();
          // 이번 획이 슬라이드 구간 위에서 시작됐고(점획 획·이미 판정한 획 제외) 목표가 그대로일 때만 판정
          if (expected && expected.dir !== "dot" && !strokeJudged && strokeDir === expected.dir) {
            var dx = lastX - startX;
            var dy = lastY - startY;
            var dist = Math.hypot(dx, dy);
            if (dist >= cfg.MIN_SWIPE_DIST) {
              strokeJudged = true;
              if (matchesTargetFan(dx, dy, expected.dir, cfg.FAN_SINGLE_HALF_RAD)) {
                callbacks.onSegmentInput(expected.dir, { x: lastX, y: lastY }, true);
              } else {
                // 반대 방향(≥120°)이거나 허용 각도(±45°) 밖 → 엄격하게 MISS
                callbacks.onSegmentInput("wrong", { x: lastX, y: lastY }, true);
              }
            }
          }
        } else if (mode === "charge" && chargeReady && lastY - startY < -55) {
          callbacks.onFlickLaunch(true);
          chargeReady = false;
        }

        primaryId = null;
        prevAngle = null;
        strokeDir = null;
        strokeJudged = false;
      }

      canvas.addEventListener("pointerup", onUp);
      canvas.addEventListener("pointercancel", onUp);
    }
  };
})();
