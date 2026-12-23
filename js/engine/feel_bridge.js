/**
 * 손맛 다리 (v8) — 손맛 실험실(js/lab/*)의 판정·연출을 본 게임에 연결합니다.
 * - 꺾임 획(ㄱ·ㄷ·V 등)은 한 번에 이어 긋고, 마지막 구간 박자에 손을 떼면 판정합니다.
 * - 모양: 가이드의 시작·꺾임·끝 관문 순서 통과 + 큰 방향 순서(겹치지 않는 방향만 보고 둥근 모서리는 무시)
 * - 등급: 손 뗀 순간의 박자 차이로 PERFECT / GREAT / GOOD / MISS, 모양이 애매하면 한 단계만 깎음
 * - 설정값: 실험실 기본값, 연습실에서 바꿔 저장했으면 그 값(같은 사이트 localStorage 공유)
 * - 실험실 스크립트가 없으면 enabled=false 로 아무것도 하지 않습니다(기존 판정으로 동작).
 */
(function () {
  var M = window.Moshan;
  var L = window.GangsiLab;
  var cfg = M.config;
  var enabled = !!(L && L.judge && L.fx && L.audio);
  var LAB_KEY = "gangsi_lab_settings_v1";
  var GRADE_POWER = { PERFECT: 1, GREAT: 0.75, GOOD: 0.5, MISS: 0 };
  var INK = "#1d1712";

  var stroke = null;
  var attachedCtx = null;

  // 판정 폭은 연습실 값(기본 ±80/±150/±230ms)을 config 에도 반영해 가이드 반짝임과 맞춘다
  if (enabled) {
    cfg.JUDGE_PERFECT_SEC = L.settings.perfectMs / 1000;
    cfg.JUDGE_GREAT_SEC = L.settings.greatMs / 1000;
    cfg.JUDGE_GOOD_SEC = L.settings.goodMs / 1000;
  }
  var hudEl = document.getElementById("hud");

  function ensureAudio() {
    var a = M.engine.audio;
    var ac = a && a.getContext ? a.getContext() : null;
    if (ac && ac !== attachedCtx) {
      L.audio.attachContext(ac);
      attachedCtx = ac;
    }
    if (attachedCtx) L.audio.setVolume(M.state.muted ? 0 : 1);
    return !!attachedCtx;
  }

  function gatesForNote(note) {
    var nodes = M.engine.talismanRenderer.getGuideNodes(note);
    return nodes.map(function (p, i) {
      var kind = i === 0 ? "start" : i === nodes.length - 1 ? "end" : "corner";
      return { x: p.x, y: p.y, kind: kind };
    });
  }

  function axesForNote(note) {
    var seen = {};
    var axes = [];
    note.segments.forEach(function (s) {
      var d = cfg.DIRS[s.dir];
      if (!d || seen[s.dir]) return;
      seen[s.dir] = true;
      axes.push({ d: s.dir, a: d.angle });
    });
    return axes;
  }

  function vibrate(ms) {
    if (!L.settings.vibrate) return;
    try {
      if (navigator.vibrate) navigator.vibrate(ms);
    } catch (e) {}
  }

  function beatBounce(songTime, beatSec) {
    if (!(songTime >= 0) || !(beatSec > 0)) return 0;
    var pos = songTime / beatSec;
    return Math.exp(-(pos - Math.floor(pos)) * 7);
  }

  var api = {
    enabled: enabled,

    reset: function () {
      stroke = null;
      if (!enabled) return;
      L.fx.clearAll();
      L.audio.setBrushSpeed(0);
    },

    // 연습실에서 지연 보정을 저장했으면 그 값(ms), 없으면 null
    getSavedOffsetMs: function () {
      if (!enabled) return null;
      try {
        if (!window.localStorage.getItem(LAB_KEY)) return null;
      } catch (e) {
        return null;
      }
      return L.settings.offsetMs;
    },

    timingGrade: function (errMs) {
      if (!enabled) {
        var a = Math.abs(errMs) / 1000;
        return a <= cfg.JUDGE_PERFECT_SEC ? "PERFECT" : a <= cfg.JUDGE_GOOD_SEC ? "GOOD" : "MISS";
      }
      return L.judge.timingGrade(errMs);
    },

    // 포인터 이벤트가 실제로 일어난 뒤 지난 시간(초) — 판정 시각을 그만큼 되돌린다
    eventLagSec: function (ts) {
      if (typeof ts !== "number" || !window.performance) return 0;
      var lag = (performance.now() - ts) / 1000;
      return lag >= 0 && lag < 0.25 ? lag : 0;
    },

    startStroke: function (note, pt) {
      if (!enabled || !note) return;
      ensureAudio();
      var gates = gatesForNote(note);
      var spec = {
        gates: gates,
        dirs: note.segments.map(function (s) { return s.dir; }),
        axes: axesForNote(note),
        axisTol: cfg.FAN_BEND_HALF_RAD
      };
      var tr = L.judge.createTracker(spec);
      L.judge.feed(tr, pt.x, pt.y);
      L.fire.begin(gates, tr.points);
      L.fire.move(pt.x, pt.y);
      stroke = { noteId: note.id, tracker: tr, ideal: gates, lastX: pt.x, lastY: pt.y, lastTs: 0, speed: 0, lastMoveMs: performance.now() };
    },

    // 지나간 관문 수를 돌려준다(가이드의 현재 구간 표시용)
    moveStroke: function (pt, ts) {
      if (!stroke) return 0;
      var d = L.dist(stroke.lastX, stroke.lastY, pt.x, pt.y);
      var dtMs = stroke.lastTs ? ts - stroke.lastTs : 0;
      if (dtMs > 0 && dtMs < 200) stroke.speed = stroke.speed * 0.6 + (d / dtMs) * 1000 * 0.4;
      stroke.lastX = pt.x;
      stroke.lastY = pt.y;
      stroke.lastTs = ts;
      stroke.lastMoveMs = performance.now();
      L.judge.feed(stroke.tracker, pt.x, pt.y);
      L.fire.move(pt.x, pt.y);
      if (ensureAudio()) L.audio.setBrushSpeed(stroke.speed);
      return stroke.tracker.idx;
    },

    strokeNoteId: function () {
      return stroke ? stroke.noteId : null;
    },

    cancelStroke: function () {
      if (stroke) L.fire.cancel();
      stroke = null;
      if (enabled) L.audio.setBrushSpeed(0);
    },

    // 손을 뗐을 때: 판정 대상이 아니면 null(무시), 아니면 판정 결과
    finishStroke: function (pt, errMs) {
      if (!stroke) return null;
      var s = stroke;
      stroke = null;
      if (enabled) L.audio.setBrushSpeed(0);
      L.judge.feed(s.tracker, pt.x, pt.y);
      L.fire.move(pt.x, pt.y);
      if (L.pathLength(s.tracker.points) < cfg.MIN_SWIPE_DIST || Math.abs(errMs) > cfg.JUDGE_MISS_SEC * 1000) {
        L.fire.cancel();
        return null;
      }
      var shape = L.judge.shapeResult(s.tracker);
      var res = L.judge.finalJudge(errMs, shape);
      res.points = s.tracker.points;
      res.ideal = s.ideal;
      return res;
    },

    // 성공 연출: 히트스톱·흔들림·먹물·번쩍임·보정·착·진동 (콤보가 쌓일수록 최대 2배)
    hitFx: function (res, pt, combo) {
      if (!enabled) return;
      var st = L.settings;
      var g = res.grade;
      var gf = GRADE_POWER[g] || 0.5;
      var cm = 1 + Math.min(combo, 40) / 40;
      L.fx.hitstop(st.hitstopMs * (0.5 + 0.5 * gf) * Math.min(1.4, cm));
      L.fx.shake(st.shakePx * gf * cm);
      L.fx.burst(pt.x, pt.y, Math.round(st.particles * gf * cm), 0.6 + 0.5 * gf * cm, INK);
      if (g === "PERFECT") L.fx.burst(pt.x, pt.y, Math.round(st.particles * 0.3 * cm), 0.9, "#ffd457");
      L.fx.flash(0.5 * gf * cm);
      if (res.points && res.ideal) L.fx.snap(res.points, res.ideal, g, gf * cm);
      L.fire.end(true); // 본게임은 판정 글씨를 따로 띄우므로 불만 끝까지 태운다
      if (ensureAudio() && !M.state.muted) L.audio.playChak(0.5 + 0.6 * gf + (cm - 1) * 0.6, g === "PERFECT");
      vibrate(Math.round(10 + 14 * gf * cm));
      api.timingText(res);
    },

    missFx: function (res, pt) {
      if (!enabled) return;
      if (res && res.points && res.ideal) L.fx.snap(res.points, res.ideal, "MISS", 0);
      if (pt) L.fx.burst(pt.x, pt.y, 4, 0.4, "#6b5d50");
      L.fire.end(false);
      if (pt) L.fx.shatter(pt.x, pt.y);
      L.fx.danger();
      if (ensureAudio() && !M.state.muted) L.audio.playMiss();
      vibrate([8, 40, 8]);
      if (res) api.timingText(res);
    },

    // "+23ms 늦음 · 모양 애매" 작은 글씨
    timingText: function (res) {
      if (!enabled || typeof res.errMs !== "number") return;
      var e = Math.round(res.errMs);
      var sub = (e > 0 ? "+" : "") + e + "ms " + (e > 0 ? "늦음" : "빠름");
      if (res.reason) sub += " · " + res.reason;
      L.fx.popup("", sub, "#fbf4e2", 0.9, cfg.LOGICAL_WIDTH * 0.5, cfg.LOGICAL_HEIGHT * 0.78);
    },

    // 판 그리기 전: 흔들림 + 박자마다 살짝 통통
    preRender: function (ctx, songTime, beatSec, combo) {
      if (!enabled) return;
      var b = beatBounce(songTime, beatSec);
      var sh = L.fx.getShake();
      var k = 1 + 0.008 * b * (1 + Math.min(combo || 0, 40) / 40);
      var cx = cfg.LOGICAL_WIDTH * 0.5;
      var cy = cfg.LOGICAL_HEIGHT * 0.53;
      ctx.save();
      ctx.translate(sh.x + cx, sh.y + cy);
      ctx.scale(k, k);
      ctx.translate(-cx, -cy);
      if (hudEl) hudEl.style.transform = "scale(" + (1 + 0.02 * b).toFixed(4) + ")";
    },

    // 판 그린 뒤: 관문·예고 원·먹물·보정 획·글씨, 그리고 화면 번쩍임
    postRender: function (ctx, dt, note, songTime, beatSec) {
      if (!enabled) return;
      if (stroke && performance.now() - stroke.lastMoveMs > 70) {
        stroke.speed *= 0.5;
        L.audio.setBrushSpeed(stroke.speed < 30 ? 0 : stroke.speed);
      }
      L.fx.update(dt);
      if (note && !note.failed && note.segments[0].dir !== "dot") drawGates(ctx, note, songTime, beatSec);
      L.fx.drawWorld(ctx);
      L.fx.drawPopups(ctx);
      ctx.restore();
      L.fx.drawFlash(ctx, cfg.LOGICAL_WIDTH, cfg.LOGICAL_HEIGHT);
    }
  };

  function drawGates(ctx, note, songTime, beatSec) {
    var gates = gatesForNote(note);
    var segs = note.segments;
    var lastT = segs[segs.length - 1].time;
    var lead = Math.max(beatSec * 0.75, lastT - segs[0].time + beatSec * 0.5);
    var rem = (lastT - songTime) / lead;
    if (rem > 1.6) return; // 아직 먼 획은 기존 가이드만
    var passed = stroke && stroke.noteId === note.id ? stroke.tracker.idx : 0;
    ctx.save();
    for (var i = 0; i < gates.length; i++) {
      var g = gates[i];
      var r = L.gateRadius(g);
      var done = i < passed;
      ctx.beginPath();
      ctx.arc(g.x, g.y, r, 0, Math.PI * 2);
      ctx.fillStyle = done ? "rgba(90,200,120,0.30)" : "rgba(255,255,255,0.10)";
      ctx.fill();
      ctx.setLineDash(done ? [] : [7, 6]);
      ctx.lineWidth = g.kind === "corner" ? 3 : 2;
      ctx.strokeStyle = done ? "rgba(40,140,70,0.9)" : g.kind === "corner" ? "rgba(198,43,34,0.7)" : "rgba(60,40,20,0.5)";
      ctx.stroke();
    }
    ctx.setLineDash([]);
    // 끝 관문 예고 원: 손 뗄 박자에 딱 닫힘
    if (rem <= 1) {
      var end = gates[gates.length - 1];
      var base = L.gateRadius(end);
      ctx.beginPath();
      ctx.arc(end.x, end.y, base * (1 + 2.2 * Math.max(0, rem)), 0, Math.PI * 2);
      ctx.lineWidth = rem <= 0 ? 6 : 4;
      ctx.strokeStyle = rem <= 0 ? "rgba(255,90,70,0.9)" : "rgba(198,43,34," + (0.35 + 0.55 * (1 - rem)).toFixed(3) + ")";
      ctx.stroke();
    }
    ctx.restore();
  }

  M.engine.feel = api;
})();
