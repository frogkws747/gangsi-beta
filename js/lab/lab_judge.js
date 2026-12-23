/**
 * 손맛 실험실 — 판정 (lab v1)
 * 1) 박자 판정: 손 뗀 순간(지연 보정 적용) - 목표 박자 → PERFECT / GREAT / GOOD / MISS
 * 2) 모양 판정: 시작·꺾임·끝 관문을 순서대로 통과 + 보조로 큰 방향 순서(대각선 무시)
 * 3) 합치기: 등급은 박자로 정하고, 모양이 애매하면 한 단계만 깎는다(GOOD 아래로는 안 깎음).
 *    관문도 방향도 둘 다 틀리면 그때만 MISS.
 */
(function () {
  var L = window.GangsiLab;

  var GRADES = ["PERFECT", "GREAT", "GOOD", "MISS"];

  // 방향 검사 설정: 축에서 ±30° 안이면 그 방향, 그 밖(대각선)은 무시
  var AXIS_TOL_RAD = (30 * Math.PI) / 180;
  var RESAMPLE_STEP = 8; // px 마다 한 번씩 방향을 본다(손떨림 줄이기)
  var MIN_RUN_PX = 26; // 이보다 짧은 방향 토막은 잡음으로 버림

  function timingGrade(errMs) {
    var s = L.settings;
    var a = Math.abs(errMs);
    if (a <= s.perfectMs) return "PERFECT";
    if (a <= s.greatMs) return "GREAT";
    if (a <= s.goodMs) return "GOOD";
    return "MISS";
  }

  function downgrade(g) {
    if (g === "PERFECT") return "GREAT";
    if (g === "GREAT") return "GOOD";
    return g; // GOOD 는 그대로, MISS 는 MISS
  }

  var AXES4 = [
    { d: "R", a: 0 },
    { d: "D", a: Math.PI / 2 },
    { d: "L", a: Math.PI },
    { d: "U", a: -Math.PI / 2 }
  ];

  // 이동 방향이 axes 중 하나와 tol 안으로 맞으면 그 이름, 아니면 null(무시)
  function classify(dx, dy, axes, tol) {
    var ang = Math.atan2(dy, dx);
    for (var i = 0; i < axes.length; i++) {
      var diff = Math.abs(ang - axes[i].a) % (Math.PI * 2);
      if (diff > Math.PI) diff = Math.PI * 2 - diff;
      if (diff <= tol) return axes[i].d;
    }
    return null;
  }

  function mergeRuns(runs) {
    var out = [];
    for (var i = 0; i < runs.length; i++) {
      var r = runs[i];
      if (out.length && out[out.length - 1].d === r.d) out[out.length - 1].len += r.len;
      else out.push({ d: r.d, len: r.len });
    }
    return out;
  }

  // 그린 점열 → 큰 방향 순서 예: ["R","D"]
  // axes/tol 을 주면 그 방향들만 본다(본 게임의 대각선 획용). 기본은 상하좌우 ±30°
  function dirSequence(points, axes, tol) {
    axes = axes || AXES4;
    tol = tol || AXIS_TOL_RAD;
    var len = L.pathLength(points);
    if (len < MIN_RUN_PX) return [];
    var n = Math.max(2, Math.round(len / RESAMPLE_STEP) + 1);
    var pts = L.resample(points, n);
    var runs = [];
    for (var i = 1; i < pts.length; i++) {
      var dx = pts[i].x - pts[i - 1].x;
      var dy = pts[i].y - pts[i - 1].y;
      var seg = Math.hypot(dx, dy);
      if (seg <= 0) continue;
      var d = classify(dx, dy, axes, tol);
      if (!d) continue; // 대각선 토막은 무시(꺾임이 둥글게 그려져도 괜찮도록)
      runs.push({ d: d, len: seg });
    }
    runs = mergeRuns(runs).filter(function (r) { return r.len >= MIN_RUN_PX; });
    runs = mergeRuns(runs);
    return runs.map(function (r) { return r.d; });
  }

  function sameSeq(a, b) {
    if (a.length !== b.length) return false;
    for (var i = 0; i < a.length; i++) if (a[i] !== b[i]) return false;
    return true;
  }

  // 획 하나를 긋는 동안 관문 통과를 추적
  function createTracker(stroke) {
    return { stroke: stroke, idx: 0, points: [], passedAt: [], near: {} };
  }

  // t(선택): 이 점의 시각(초). 박자 관문(at)이 있으면 관문 중심에 가장 가까웠던 순간을 기록
  function feed(tr, x, y, t) {
    var pts = tr.points;
    var prev = pts.length ? pts[pts.length - 1] : { x: x, y: y };
    pts.push({ x: x, y: y });
    var gates = tr.stroke.gates;
    if (typeof t === "number") {
      // 이미 통과한 박자 관문은 더 가까워지는 동안 시각을 갱신(꼭짓점에 닿은 순간 = 박자)
      for (var n = Math.max(0, tr.idx - 2); n < tr.idx; n++) {
        var rec = tr.near[n];
        if (rec) {
          var dn = L.dist(gates[n].x, gates[n].y, x, y);
          if (dn < rec.d) {
            rec.d = dn;
            rec.t = t;
          }
        }
      }
    }
    // 이번 이동 선분이 다음 관문 원에 닿으면 통과 (빠르게 그어도 건너뛰지 않게 선분 기준)
    // 한 선분에서 관문 여러 개를 통과할 때는 선분 위 순서(앞→뒤)도 지켜야 한다(거꾸로 긋기 방지)
    var ax = prev.x;
    var ay = prev.y;
    while (tr.idx < gates.length) {
      var g = gates[tr.idx];
      var r = L.gateRadius(g);
      if (L.distPointSeg(g.x, g.y, ax, ay, x, y) > r) break;
      tr.passedAt.push(pts.length - 1);
      if (typeof t === "number" && typeof g.at === "number") {
        tr.near[tr.idx] = { d: L.dist(g.x, g.y, x, y), t: t };
      }
      tr.idx++;
      // 다음 관문 검사는 이번 관문에 가장 가까웠던 지점부터
      var dx = x - ax;
      var dy = y - ay;
      var len2 = dx * dx + dy * dy;
      var t = len2 > 0 ? L.clamp(((g.x - ax) * dx + (g.y - ay) * dy) / len2, 0, 1) : 1;
      ax = ax + dx * t;
      ay = ay + dy * t;
    }
  }

  function shapeResult(tr) {
    var gates = tr.stroke.gates;
    var gatesOk = tr.idx >= gates.length;
    var st = tr.stroke;
    var dirs = dirSequence(tr.points, st.axes, st.axisTol);
    // 같은 방향이 이어지는 장획(━━▶)은 한 방향으로 본다
    var want = mergeRuns(st.dirs.map(function (d) { return { d: d, len: 0 }; })).map(function (r) { return r.d; });
    var dirOk = sameSeq(dirs, want);
    var level = gatesOk && dirOk ? "clean" : gatesOk || dirOk ? "ambiguous" : "fail";
    return { gatesOk: gatesOk, dirOk: dirOk, passed: tr.idx, total: gates.length, dirs: dirs, level: level };
  }

  // 박자 관문 오차(ms) 목록. beatTimeOf(at) → 그 관문의 목표 시각(초)
  function beatGateErrors(tr, beatTimeOf) {
    var out = [];
    var gates = tr.stroke.gates;
    for (var i = 0; i < gates.length; i++) {
      if (typeof gates[i].at !== "number") continue;
      var rec = tr.near[i];
      out.push(rec ? (rec.t - beatTimeOf(gates[i].at)) * 1000 : null);
    }
    return out;
  }

  // 최종 결과. beatErrs(선택): 박자 관문 오차 — 하나라도 GOOD 폭 밖이면 한 단계↓
  function finalJudge(errMs, shape, beatErrs) {
    var tGrade = timingGrade(errMs);
    var grade = tGrade;
    var reason = "";
    if (shape.level === "fail") {
      grade = "MISS";
      reason = "모양";
    } else if (tGrade === "MISS") {
      reason = "박자";
    } else if (shape.level === "ambiguous") {
      grade = downgrade(tGrade);
      reason = grade !== tGrade ? "모양 애매 → 한 단계↓" : "모양 애매";
    }
    var beatOk = true;
    if (beatErrs && beatErrs.length) {
      for (var b = 0; b < beatErrs.length; b++) {
        if (beatErrs[b] !== null && Math.abs(beatErrs[b]) > L.settings.goodMs) beatOk = false;
      }
      if (!beatOk && grade !== "MISS") {
        var before = grade;
        grade = downgrade(grade);
        reason = (reason ? reason + " · " : "") + (grade !== before ? "꼭짓점 박자 → 한 단계↓" : "꼭짓점 박자");
      }
    }
    return { grade: grade, timingGrade: tGrade, reason: reason, errMs: errMs, shape: shape, beatErrs: beatErrs || [], beatOk: beatOk };
  }

  L.judge = {
    GRADES: GRADES,
    timingGrade: timingGrade,
    downgrade: downgrade,
    dirSequence: dirSequence,
    createTracker: createTracker,
    feed: feed,
    shapeResult: shapeResult,
    beatGateErrors: beatGateErrors,
    finalJudge: finalJudge
  };
})();
