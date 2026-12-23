/**
 * 톡·톡·쓱! 모드 (stage_tap) — 짧고 빠른 입력으로 박자를 "딱딱" 쪼개는 채보 · 판정 도우미 · 그리기 · 소리
 * - 톡(tap): 누르는 순간(pointerdown) 판정. 판 어디를 눌러도 됨
 * - 쓱(flick): 손가락이 정방향(±55°)으로 26px 지나가는 순간 판정. 손을 뗄 필요 없음. 판 어디서 시작해도 됨
 * - 일격(long): 구절 마지막에만 나오는 긴 획. 기존 방식(손 뗄 때 판정) 그대로
 * - 채보: 4마디 구절 = 톡톡톡쓱 / 톡톡쓱쓱 / 톡톡톡쓱(뒤 구절은 8분 톡 섞임) / 톡톡·(숨)·일격(4번째 박에 떼기)
 *   곡 첫 구절만 2마디(톡톡톡쓱 / 톡톡·일격)로 짧게
 * - 노트는 판 위 좌·중·우 세 자리를 돌아가며 놓아 겹치지 않게. 화면엔 지금 1개 + 다음 1개(흐리게)만
 * - 켜지는 곳: 마을 백도사 튜토리얼(battle.html?from=village). ?feel=tap 이면 어디서든 켜고, ?feel=old 면 끔
 * stage_beats.js 다음, stage_hitfx.js · stage_main.js 전에 불러온다.
 */
(function () {
  var L = window.GangsiLab;
  var S = L.stage;

  var q = new URLSearchParams(window.location.search);
  var feel = q.get("feel");
  S.tapMode = feel === "tap" || (feel !== "old" && q.get("from") === "village");

  var T = (S.tap = {
    // 쓱을 긋는 중인 손가락 선 (stage_main.js 가 부름)
    drawFlick: function (ctx, f, ink) {
      ctx.save();
      ctx.lineCap = "round";
      ctx.strokeStyle = ink;
      ctx.lineWidth = 14;
      ctx.beginPath();
      ctx.moveTo(f.x0, f.y0);
      ctx.lineTo(f.x, f.y);
      ctx.stroke();
      ctx.restore();
    },
    FLICK_PX: 26, // 정방향으로 이만큼 지나가면 바로 판정
    FLICK_HALF_RAD: (55 * Math.PI) / 180,
    WRONG_PX: 60, // 다른 방향으로 이만큼 가면 MISS
    SLOT_Y: 470,
    SLOTS: { L: 160, C: 270, R: 380 }
  });

  // ---------- 노트 모양 (L.STROKES 에 등록: 판정·연출 코드가 path·gates 를 그대로 씀) ----------
  var DIRV = { R: [1, 0], D: [0, 1], L: [-1, 0], U: [0, -1] };
  var ARROW = { R: "→", D: "↓", L: "←", U: "↑" };
  T.DIRV = DIRV;
  Object.keys(T.SLOTS).forEach(function (s) {
    var x = T.SLOTS[s], y = T.SLOT_Y;
    L.STROKES["tap_" + s] = {
      id: "tap_" + s, label: "톡!", short: "톡", kind: "tap", dirs: [],
      path: [{ x: x - 1, y: y }, { x: x + 1, y: y }],
      gates: [{ x: x, y: y, kind: "start" }]
    };
    Object.keys(DIRV).forEach(function (d) {
      var v = DIRV[d], h = 50;
      var p0 = { x: x - v[0] * h, y: y - v[1] * h }, p1 = { x: x + v[0] * h, y: y + v[1] * h };
      L.STROKES["fl_" + s + "_" + d] = {
        id: "fl_" + s + "_" + d, label: "쓱 " + ARROW[d], short: "쓱", kind: "flick", dir: d, dirs: [d],
        path: [p0, p1],
        gates: [{ x: p0.x, y: p0.y, kind: "start" }, { x: p1.x, y: p1.y, kind: "end" }]
      };
    });
  });
  T.kindOf = function (n) {
    var st = n && L.STROKES[n.strokeId];
    return (st && st.kind) || "long";
  };

  // ---------- 채보: 구간 하나(b0~b1 박)의 노트 목록 [{id, beat, beats}] ----------
  var FLICKS = ["R", "D", "L", "U", "L", "R", "U", "D"];
  var STRIKES = ["hline", "vline", "curve"];
  function tapSteps(song, sec, b0, b1) {
    var bar = song.beatsPerBar || 4;
    var start = Math.ceil((b0 + (sec.leadBeats || 0)) / bar) * bar;
    var out = [], slot = 0, fi = 0, phrase = 0;
    var slotKey = function () { return ["L", "C", "R"][slot++ % 3]; };
    var tap = function (beat) { out.push({ id: "tap_" + slotKey(), beat: beat, beats: 0 }); };
    var flick = function (beat) { out.push({ id: "fl_" + slotKey() + "_" + FLICKS[fi++ % FLICKS.length], beat: beat, beats: 0 }); };
    var cur = start;
    if (cur + bar * 2 <= b1 && sec.phase === 1 && sec.fromBar === 0) {
      // 곡 첫 구절은 2마디로 짧게: 톡 톡 톡 쓱 / 톡 톡 · 일격 (튜토리얼은 금방 끝나서 일격을 일찍 맛보게)
      tap(cur); tap(cur + 1); tap(cur + 2); flick(cur + 3);
      tap(cur + 4); tap(cur + 5);
      out.push({ id: "vline", beat: cur + 6, beats: 1, strike: true });
      slot = 0;
      cur += bar * 2;
    }
    while (cur + bar * 4 <= b1) {
      // 1마디: 톡 톡 톡 쓱
      tap(cur); tap(cur + 1); tap(cur + 2); flick(cur + 3);
      // 2마디: 톡 톡 쓱 쓱
      tap(cur + 4); tap(cur + 5); flick(cur + 6); flick(cur + 7);
      // 3마디: 톡 톡 톡 쓱 (홀수 구절은 첫 박을 8분으로 쪼갬: 톡톡 톡 톡 쓱)
      if (phrase % 2 === 1) { tap(cur + 8); tap(cur + 8.5); tap(cur + 9); tap(cur + 10); flick(cur + 11); }
      else { tap(cur + 8); tap(cur + 9); tap(cur + 10); flick(cur + 11); }
      // 4마디: 톡 톡 · (한 박 숨) · 일격 — 3번째 박에 긋기 시작해 4번째 박에 뗌
      tap(cur + 12); tap(cur + 13);
      slot = 0; // 일격 뒤 다음 구절은 왼쪽부터
      out.push({ id: STRIKES[phrase % STRIKES.length], beat: cur + 14, beats: 1, strike: true });
      cur += bar * 4;
      phrase++;
    }
    while (cur + bar <= b1) { // 구절이 안 들어가는 남은 마디: 톡 톡 톡 쓱
      tap(cur); tap(cur + 1); tap(cur + 2); flick(cur + 3);
      cur += bar;
    }
    return out;
  }
  var baseSteps = S.autoSteps;
  S.autoSteps = function (song, sec, b0, b1, rng) {
    if (S.tapMode) return tapSteps(song, sec, b0, b1);
    return baseSteps ? baseSteps.apply(this, arguments) : null;
  };

  // ---------- 쓱 판정: 시작점 → 지금 점 ----------
  // 반환: "ok" (정방향으로 충분히) / "wrong" (다른 방향으로 멀리) / null (아직)
  T.flickCheck = function (dir, x0, y0, x, y) {
    var dx = x - x0, dy = y - y0, d = Math.hypot(dx, dy);
    if (d < T.FLICK_PX) return null;
    var v = DIRV[dir], diff = Math.abs(Math.atan2(dy, dx) - Math.atan2(v[1], v[0])) % (Math.PI * 2);
    if (diff > Math.PI) diff = Math.PI * 2 - diff;
    if (diff <= T.FLICK_HALF_RAD) return "ok";
    return d >= T.WRONG_PX ? "wrong" : null;
  };

  // ---------- 그리기 ----------
  var GOLD = "255,206,92";
  function circle(ctx, x, y, r) {
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
  }
  function arrowHead(ctx, x, y, a, s) {
    ctx.beginPath();
    ctx.moveTo(x + Math.cos(a) * s, y + Math.sin(a) * s);
    ctx.lineTo(x + Math.cos(a + 2.5) * s, y + Math.sin(a + 2.5) * s);
    ctx.lineTo(x + Math.cos(a - 2.5) * s, y + Math.sin(a - 2.5) * s);
    ctx.closePath();
    ctx.fill();
  }
  // 타이밍 링: 판정 박에 노트 테두리와 딱 맞게 줄어듦 (지금 노트에만)
  function timingRing(ctx, x, y, r, t, target, beat) {
    var k = (target - t) / (1.5 * beat);
    if (k > 1 || k < -0.15) return;
    ctx.save();
    circle(ctx, x, y, r * (1 + 1.7 * Math.max(0, k)));
    ctx.lineWidth = k <= 0 ? 6 : 4;
    ctx.strokeStyle = k <= 0 ? "rgba(255,250,225,0.95)" : "rgba(" + GOLD + "," + (0.35 + 0.6 * (1 - k)).toFixed(3) + ")";
    ctx.stroke();
    ctx.restore();
  }
  function drawQuick(ctx, n, t, beat, alpha, isCurrent) {
    var st = L.STROKES[n.strokeId], kind = st.kind;
    var c = kind === "tap" ? st.gates[0] : { x: (st.path[0].x + st.path[1].x) / 2, y: (st.path[0].y + st.path[1].y) / 2 };
    var near = isCurrent ? Math.max(0, Math.min(1, 1 - (n.t0 - t) / (1.5 * beat))) : 0;
    ctx.save();
    ctx.globalAlpha = alpha;
    if (kind === "tap") {
      circle(ctx, c.x, c.y, 34);
      ctx.fillStyle = "rgba(" + GOLD + "," + (0.25 + 0.35 * near).toFixed(3) + ")";
      ctx.fill();
      ctx.lineWidth = 5;
      ctx.strokeStyle = "rgba(255,240,200,0.95)";
      ctx.stroke();
      circle(ctx, c.x, c.y, 12);
      ctx.fillStyle = "rgba(60,26,4,0.9)";
      ctx.fill();
    } else {
      var p0 = st.path[0], p1 = st.path[1], a = Math.atan2(p1.y - p0.y, p1.x - p0.x);
      ctx.lineCap = "round";
      ctx.strokeStyle = "rgba(" + GOLD + "," + (0.3 + 0.3 * near).toFixed(3) + ")";
      ctx.lineWidth = 40;
      ctx.beginPath();
      ctx.moveTo(p0.x, p0.y);
      ctx.lineTo(p1.x, p1.y);
      ctx.stroke();
      ctx.strokeStyle = "rgba(255,240,200,0.95)";
      ctx.lineWidth = 6;
      ctx.stroke();
      ctx.fillStyle = "rgba(255,240,200,0.98)";
      arrowHead(ctx, p1.x + Math.cos(a) * 10, p1.y + Math.sin(a) * 10, a, 26);
      ctx.fillStyle = "rgba(60,26,4,0.85)";
      arrowHead(ctx, c.x + Math.cos(a) * 6, c.y + Math.sin(a) * 6, a, 13);
    }
    if (isCurrent) {
      ctx.font = "900 22px sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillStyle = "rgba(255,248,230,0.95)";
      ctx.fillText(st.label, c.x, c.y - 62);
    }
    ctx.restore();
    if (isCurrent) timingRing(ctx, c.x, c.y, kind === "tap" ? 34 : 52, t, n.t0, beat);
  }
  function startOf(n) {
    var st = L.STROKES[n.strokeId];
    if (st.kind === "tap") return st.gates[0];
    return st.path[0];
  }
  function endOf(n) {
    var st = L.STROKES[n.strokeId];
    if (st.kind === "tap") return st.gates[0];
    return st.path[st.path.length - 1];
  }
  // 지금 노트(100%) + 다음 노트(28%) + 둘을 잇는 옅은 점선. drawLong = stage_main 의 긴 획 안내선
  T.draw = function (ctx, n, nxt, t, beat, drawLong) {
    if (nxt) {
      var a = endOf(n), b = startOf(nxt);
      if (Math.hypot(b.x - a.x, b.y - a.y) > 20) {
        ctx.save();
        ctx.setLineDash([6, 10]);
        ctx.lineCap = "round";
        ctx.lineWidth = 3;
        ctx.strokeStyle = "rgba(255,240,200,0.35)";
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.stroke();
        ctx.restore();
      }
      if (T.kindOf(nxt) === "long") drawLong(nxt, t, 0.28, false);
      else drawQuick(ctx, nxt, t, beat, 0.28, false);
    }
    if (T.kindOf(n) === "long") {
      drawLong(n, t, 1, true);
      ctx.save();
      ctx.font = "900 24px sans-serif";
      ctx.textAlign = "center";
      ctx.fillStyle = "#ffd457";
      ctx.fillText("일격!", 270, 232);
      ctx.restore();
    } else drawQuick(ctx, n, t, beat, 1, true);
  };

  // ---------- 소리 (Web Audio 합성) ----------
  var A = L.audio;
  function ready() {
    var ctx = A.getContext && A.getContext();
    return ctx && ctx.state === "running" ? ctx : null;
  }
  function env(ctx, when, peak, attack, decay) {
    var g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, when);
    g.gain.exponentialRampToValueAtTime(peak, when + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, when + attack + decay);
    g.connect(A.getMaster());
    return g;
  }
  function noise(ctx, when, dur, filterType, freq, q, peak, decay) {
    var src = ctx.createBufferSource();
    src.buffer = A.getNoise();
    var f = ctx.createBiquadFilter();
    f.type = filterType;
    f.frequency.setValueAtTime(freq, when);
    f.Q.value = q || 0.8;
    src.connect(f);
    f.connect(env(ctx, when, peak, 0.002, decay));
    src.start(when, Math.random() * 0.5, dur);
    return f;
  }
  function boom(ctx, when, f0, f1, dur, peak) {
    var o = ctx.createOscillator();
    o.type = "sine";
    o.frequency.setValueAtTime(f0, when);
    o.frequency.exponentialRampToValueAtTime(f1, when + dur);
    o.connect(env(ctx, when, peak, 0.003, dur));
    o.start(when);
    o.stop(when + dur + 0.05);
  }
  // power: PERFECT 1 · GREAT 0.75 · GOOD 0.5
  T.sound = function (kind, power) {
    var ctx = ready();
    if (!ctx) return;
    var t = ctx.currentTime + 0.002, p = 0.6 + 0.4 * (power || 1);
    if (kind === "tap") { // 짧고 묵직한 북 "둥"
      boom(ctx, t, 170, 58, 0.16, 0.85 * p);
      noise(ctx, t, 0.03, "lowpass", 1400, 0.7, 0.35 * p, 0.03);
    } else if (kind === "flick") { // 붓 스냅 "쓱" + 하이햇 "칫" + 작은 징
      var f = noise(ctx, t, 0.08, "bandpass", 2200, 1.4, 0.5 * p, 0.07);
      f.frequency.exponentialRampToValueAtTime(6500, t + 0.07);
      noise(ctx, t + 0.01, 0.05, "highpass", 8000, 0.7, 0.32 * p, 0.05);
      var o = ctx.createOscillator();
      o.type = "triangle";
      o.frequency.setValueAtTime(1180, t);
      o.connect(env(ctx, t, 0.09 * p, 0.003, 0.18));
      o.start(t);
      o.stop(t + 0.25);
    } else { // 일격: 강한 킥 + 굵은 울림
      boom(ctx, t, 140, 38, 0.45, 1.0);
      boom(ctx, t, 70, 30, 0.7, 0.5);
      noise(ctx, t, 0.25, "lowpass", 900, 0.6, 0.6, 0.22);
      noise(ctx, t, 0.12, "highpass", 5000, 0.7, 0.25, 0.1);
    }
  };
  T.buzz = function (kind, grade) {
    var perfect = grade === "PERFECT";
    if (kind === "tap") return perfect ? [22] : [14];
    if (kind === "flick") return perfect ? [10, 18, 26] : [10, 16, 14];
    return [45, 30, 140]; // 일격: 굵고 긴 진동
  };

  // ---------- 싱크 보정 (±10ms, 손맛 실험실과 같은 저장소 L.settings.offsetMs) ----------
  function syncUI() {
    var host = document.getElementById("load-status");
    if (!host || document.getElementById("sync-row")) return;
    var row = document.createElement("div");
    row.id = "sync-row";
    row.className = "sync-row";
    row.innerHTML = '<b>🎧 싱크 보정</b><button type="button" data-d="-10">−10</button><span id="sync-val"></span>' +
      '<button type="button" data-d="10">+10</button><small>+ = 내가 늦게 누름</small>';
    host.parentNode.insertBefore(row, host);
    var val = row.querySelector("#sync-val");
    var show = function () { var v = L.settings.offsetMs; val.textContent = (v > 0 ? "+" : "") + v + "ms"; };
    row.addEventListener("click", function (e) {
      var b = e.target.closest("button");
      if (!b) return;
      L.settings.offsetMs = L.clamp(L.settings.offsetMs + Number(b.dataset.d), -200, 300);
      L.saveSettings();
      show();
    });
    show();
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", syncUI);
  else syncUI();
})();
