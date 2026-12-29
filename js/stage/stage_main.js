/**
 * 3페이즈 시험판 — 진행 · 입력 · 판정 · 댄스 영상 · 그리기 (stage v1)
 * - 시계는 하나: AudioContext.currentTime. 곡은 AudioBufferSourceNode 로 재생, 영상은 소리 없는 장식.
 * - 영상 클립(강시 춤 · 기럭 도사 일도양단)은 stage_clips.js 가 담당.
 *   영상이 늦게 뜨거나 실패해도 노트·판정·음악은 멈추지 않습니다(글씨 배너로 대신).
 * - 판정·연출은 손맛 실험실 모듈(GangsiLab.judge / fx / audio)을 그대로 씁니다.
 */
(function () {
  var L = window.GangsiLab;
  var S = L.stage;
  var judge = L.judge;
  var fx = L.fx;
  var la = L.audio;
  var song = S.SONG;
  var BEAT = S.beatSec(song);
  var chart = S.buildChart(song);

  function $(id) { return document.getElementById(id); }

  var canvas = $("stage-canvas");
  var ctx = canvas.getContext("2d");
  var scheduled = [];
  var musicGain = null;
  var dpr = 1, viewW = 0, viewH = 0, scale = 1, offX = 0, offY = 0;

  var mode = "title"; // title | loading | playing | result
  var actx = null;
  var musicData = null;
  var musicBuf = null;
  var musicSrc = null;
  var songStart = 0;
  var cur = 0;
  var drawing = null;
  var combo = 0, maxCombo = 0;
  var counts = null;
  var phaseStats = null;
  var errList = [];
  var secIdx = -1;
  var lastFrameMs = 0;
  // 톡·톡·쓱 모드 (stage_tap.js): 톡은 누르는 순간, 쓱은 정방향으로 지나가는 순간 판정. 일격(긴 획)은 그대로
  var TAP = !!(S.tapMode && S.tap);
  var flick = null; // 쓱을 긋는 중인 손가락 { note, pointerId, x0, y0, x, y }
  function kindOf(n) { return TAP ? S.tap.kindOf(n) : "long"; }

  var INK = "#1d1712";
  var GRADE_POWER = { PERFECT: 1, GREAT: 0.75, GOOD: 0.5, MISS: 0 };
  var GRADE_VALUE = { PERFECT: 1, GREAT: 0.85, GOOD: 0.65, MISS: 0 };
  var PHASE_BG = { 0: [40, 24, 60], 1: [46, 28, 72], 2: [92, 26, 40], 3: [120, 70, 10] };
  var PHASE_BOUNCE = { 0: 0.5, 1: 0.6, 2: 0.9, 3: 1.35 };

  // ---------- 화면 ----------
  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2); // 3배 해상도 폰은 그리는 양이 2.25배 → 2배까지만 (렉 방지)
    viewW = window.innerWidth;
    viewH = window.innerHeight;
    canvas.width = Math.round(viewW * dpr);
    canvas.height = Math.round(viewH * dpr);
    canvas.style.width = viewW + "px";
    canvas.style.height = viewH + "px";
    // 세로 = 위 강시 · 아래 부적판, 가로 = 좌우 반반 (stage_layout.js)
    lay = S.layout.compute(viewW, viewH);
    scale = lay.scale;
    offX = lay.offX;
    offY = lay.offY;
    PAPER_DY = lay.paperDY;
    L.fire.shiftY = PAPER_DY;
  }

  // 부적판(획 입력 자리)을 옮긴 만큼. 획 좌표는 그대로 두고 그릴 때·터치 받을 때만 옮긴다
  var PAPER_DY = 250;
  var lay = null;
  S.layout.onChange(function () {
    // 손 바꾸기: 긋던 획은 취소하고 바로 다시 배치
    if (drawing) {
      drawing = null;
      la.setBrushSpeed(0);
      L.fire.cancel();
    }
    resize();
  });

  function toBoard(e) {
    var r = canvas.getBoundingClientRect();
    return { x: (e.clientX - r.left - offX) / scale, y: (e.clientY - r.top - offY) / scale - PAPER_DY };
  }

  // ---------- 시간 ----------
  function songT() {
    return actx ? actx.currentTime - songStart : 0;
  }

  // 판정용: 이벤트가 실제로 일어난 순간 - 지연 보정
  function judgeT(e) {
    return la.eventTime(e) - songStart - L.settings.offsetMs / 1000;
  }

  function sectionAt(t) {
    for (var i = 0; i < chart.sections.length; i++) {
      var s = chart.sections[i];
      if (t >= s.t0 && t < s.t1) return s;
    }
    return null;
  }

  // ---------- 음악 ----------
  function loadMusic() {
    S.stems.load(song.stems).then(function (ok) {
      if (ok) $("load-status").textContent = "준비 완료! 소리를 켜고 시작하세요";
      else loadOriginal();
    });
  }

  function loadOriginal() {
    fetch(song.url)
      .then(function (r) {
        if (!r.ok) throw new Error("HTTP " + r.status);
        return r.arrayBuffer();
      })
      .then(function (buf) {
        musicData = buf;
        $("load-status").textContent = "준비 완료! 소리를 켜고 시작하세요";
      })
      .catch(function (err) {
        $("load-status").textContent = "음악을 못 불러왔어요: " + err.message;
      });
  }

  function decodeMusic() {
    return new Promise(function (resolve, reject) {
      if (musicBuf) return resolve(musicBuf);
      if (S.stems.has()) return S.stems.decode(actx).then(resolve, reject);
      if (!musicData) return reject(new Error("음악이 아직 안 왔어요"));
      S.clips.decodeBuffer(actx, musicData).then(resolve, reject);
    }).then(function (b) {
      if (b !== true) musicBuf = b; // true = 나눈 음원으로 준비됨
      return b;
    });
  }

  function stopMusic() {
    scheduled.forEach(function (src) {
      try {
        src.stop();
        src.disconnect();
      } catch (e) {}
    });
    scheduled = [];
    S.stems.stop();
    if (musicSrc) {
      try {
        musicSrc.stop();
        musicSrc.disconnect();
      } catch (e) {}
      musicSrc = null;
    }
  }

  // ---------- 시작 / 끝 ----------
  function onStart() {
    if (mode === "loading" || mode === "playing") return;
    la.unlock();
    actx = la.getContext();
    if (!actx) {
      $("load-status").textContent = "이 브라우저는 Web Audio 를 지원하지 않아요";
      return;
    }
    // 폰 자동재생 잠금 풀기: 터치 순간에 모든 클립을 한 번 재생했다 멈춤
    S.clips.prewarm();
    S.neon.prewarm();
    S.layout.goLandscape();
    mode = "loading";
    $("btn-start").disabled = true;
    $("btn-retry").disabled = true;
    $("load-status").textContent = "⏳ 음악 준비 중…";
    decodeMusic().then(function () { return S.clips.decodeAudio(actx); }).then(function () { return S.disc && S.disc.whenReady(); }).then(begin, function (err) {
      mode = "title";
      $("btn-start").disabled = false;
      $("btn-retry").disabled = false;
      $("load-status").textContent = "음악 준비 실패: " + (err && err.message ? err.message : err);
    });
  }

  function begin() {
    chart = S.buildChart(song);
    S.neon.build(chart);
    if (S.arena) S.arena.reset(chart);
    if (S.disc) { S.disc.reset(chart.notes); chart.notes = []; } // 태극 원반 모드(stage_disc.js): 붓 획 없음 (배틀 적 공격 시간은 위에서 이미 계산)
    cur = 0;
    drawing = null;
    combo = 0;
    maxCombo = 0;
    counts = { PERFECT: 0, GREAT: 0, GOOD: 0, MISS: 0 };
    phaseStats = {};
    errList = [];
    secIdx = -1;
    fx.clearAll();
    S.clips.hideAll();

    stopMusic();
    musicGain = actx.createGain();
    musicGain.gain.value = 0.9;
    musicGain.connect(S.musicOut ? S.musicOut(actx) : actx.destination); // 배틀: 느낌 바꾸기 효과를 거쳐 나감
    songStart = actx.currentTime + 0.25;
    if (S.stems.ready()) {
      S.stems.start(actx, songStart, musicGain);
    } else {
      musicSrc = actx.createBufferSource();
      musicSrc.buffer = musicBuf;
      musicSrc.connect(musicGain);
      musicSrc.start(songStart);
    }
    scheduled = S.clips.schedule(actx, chart, songStart, musicGain);

    buildTimeline();
    $("start-screen").classList.add("hidden");
    $("result-screen").classList.add("hidden");
    $("hud").classList.remove("hidden");
    $("hud-combo").textContent = "0";
    $("btn-start").disabled = false;
    $("btn-retry").disabled = false;
    mode = "playing";
  }

  function quit(msg) {
    stopMusic();
    S.clips.hideAll();
    S.neon.pauseAll();
    S.clips.pauseAll();
    drawing = null;
    la.setBrushSpeed(0);
    mode = "title";
    $("hud").classList.add("hidden");
    $("result-screen").classList.add("hidden");
    $("start-screen").classList.remove("hidden");
    if (msg) $("load-status").textContent = msg;
  }

  function finish() {
    stopMusic();
    S.clips.hideAll();
    S.neon.pauseAll();
    S.clips.pauseAll();
    mode = "result";
    $("hud").classList.add("hidden");
    var notes = S.disc ? S.disc.results() : chart.notes, total = notes.length || 1;
    var sum = 0;
    notes.forEach(function (n) { sum += GRADE_VALUE[n.result ? n.result.grade : "MISS"] || 0; });
    var acc = Math.round((sum / total) * 1000) / 10;
    var rank = acc >= 92 ? "S" : acc >= 80 ? "A" : acc >= 65 ? "B" : acc >= 45 ? "C" : "D";
    var avg = 0;
    errList.forEach(function (v) { avg += v; });
    avg = errList.length ? Math.round(avg / errList.length) : 0;
    var rows = [
      ["정확도", acc + "% (" + rank + ")"],
      ["PERFECT", counts.PERFECT], ["GREAT", counts.GREAT], ["GOOD", counts.GOOD], ["MISS", counts.MISS],
      ["최고 콤보", maxCombo]].concat(S.disc ? S.disc.rows() : [], [
      ["평균 박자 차이", (avg > 0 ? "+" : "") + avg + "ms " + (Math.abs(avg) <= 15 ? "딱 좋아요" : avg > 0 ? "(늦게 떼요)" : "(빨리 떼요)")]
    ]);
    [1, 2, 3].forEach(function (ph) {
      var st = phaseStats[ph];
      if (st && st.total) rows.push([ph + "페이즈 정확도", Math.round((st.sum / st.total) * 100) + "%"]);
    });
    $("result-title").textContent = counts.MISS === 0 ? "풀 콤보!" : "완주!";
    var html = '<div class="res-big">' + rank + "</div>";
    rows.forEach(function (r) {
      html += '<div class="res-row"><span>' + r[0] + "</span><b>" + String(r[1]) + "</b></div>";
    });
    if (S.showResult) S.showResult({ rank: rank, acc: acc, counts: counts, combo: maxCombo, avg: avg, stats: phaseStats }); else $("result-body").innerHTML = html;
    $("result-screen").classList.remove("hidden");
    if (window.GangsiTalisman && !(S.ending && S.ending.on())) window.GangsiTalisman.play(rank); // 결과 전 등급 부적 (stage_talisman.js). 도트 컷신이 나오면 그 안에서 같은 부적을 그리므로 겹치지 않게 건너뜀
    S.last = { acc: acc, rank: rank, fullCombo: counts.MISS === 0 };
    if (S.onFinish) S.onFinish(S.last); if (S.fitResult) S.fitResult(); // stage_result.js
  }

  // ---------- 타임라인 ----------
  function buildTimeline() {
    var box = $("timeline-sections");
    box.innerHTML = "";
    chart.sections.forEach(function (s) {
      var span = document.createElement("span");
      span.style.width = (((s.t1 - s.t0) / chart.endSec) * 100).toFixed(2) + "%";
      span.style.background = s.type === "dance" ? "rgba(243,200,76,0.75)" : "rgba(" + PHASE_BG[s.phase].join(",") + ",1)";
      box.appendChild(span);
    });
  }

  // ---------- 강시 댄스 영상 ----------
  // ---------- 판정 결과 ----------
  function statPhase(n, value) {
    var st = phaseStats[n.phase] || (phaseStats[n.phase] = { sum: 0, total: 0 });
    st.sum += value;
    st.total++;
  }

  function vibrate(p) { if (L.settings.vibrate) try { if (navigator.vibrate) navigator.vibrate(p); } catch (e) {} }

  function resolveHit(n, res, pt, points) {
    var s = L.settings;
    var g = res.grade;
    n.state = "hit";
    n.result = res;
    counts[g]++;
    statPhase(n, GRADE_VALUE[g]);
    errList.push(res.errMs);
    combo++;
    if (combo > maxCombo) maxCombo = combo;
    $("hud-combo").textContent = String(combo);
    var gf = GRADE_POWER[g];
    var cm = 1 + Math.min(combo, 40) / 40;
    fx.hitstop(s.hitstopMs * (0.5 + 0.5 * gf) * Math.min(1.4, cm));
    fx.shake(s.shakePx * gf * cm);
    fx.burst(pt.x, pt.y, Math.round(s.particles * gf * cm), 0.6 + 0.5 * gf * cm, S.board ? S.board.ink : INK);
    if (g === "PERFECT") fx.burst(pt.x, pt.y, Math.round(s.particles * 0.3 * cm), 0.9, "#ffd457");
    fx.flash((n.disc ? 0.14 : 0.5) * gf * cm); // 원반: 판 전체가 뿌예지지 않게 옅게
    var kind = kindOf(n);
    if (n.disc) vibrate(S.haptic ? S.haptic.hit(g, cm) : 12); // 태극 원반: 소리 · 글자 · 불꽃은 disc_game.js 가
    else if (TAP) {
      if (kind === "long") { // 일격: 크게 멈추고 번쩍 + 강한 킥 + 굵은 진동
        fx.snap(points, L.STROKES[n.strokeId].path, g, gf * cm);
        fx.hitstop(140);
        fx.shake(16);
        fx.flash(1);
        fx.burst(pt.x, pt.y, 40, 1.6, "#ffd457");
        popupResult(g, res);
      } else {
        fx.popup(g, "", L.GRADE_COLOR[g], kind === "flick" ? 0.85 : 0.75, 270, lay.popY(215, 560)); // 판정 글씨는 늘 같은 자리에(겹쳐 쌓이지 않게)
      }
      S.tap.sound(kind, gf);
      vibrate(S.tap.buzz(kind, g));
    } else {
      fx.snap(points, L.STROKES[n.strokeId].path, g, gf * cm);
      la.playChak(0.5 + 0.6 * gf + (cm - 1) * 0.6, g === "PERFECT");
      vibrate(S.haptic ? S.haptic.hit(g, cm) : Math.round(10 + 14 * gf * cm)); // 성공 진동 (stage_haptic.js)
      popupResult(g, res);
    }
    S.neon.kick(gf * cm);
    S.stems.setLead(true, actx); // 성공 → 내 연주(베이스+멜로디)가 다시 울림
    if (combo % 10 === 0) {
      fx.popup(combo + " 콤보!", "", "#ffb347", 1.15, 270, lay.popY(215, 560));
      S.neon.burst();
    }
    if (S.arena) S.arena.hit(g, combo, gf * cm);
  }

  function resolveMiss(n, reason, res, pt, points) {
    L.fire.end(false);
    n.state = "miss";
    n.result = res || { grade: "MISS", errMs: 0, reason: reason };
    counts.MISS++;
    statPhase(n, 0);
    combo = 0;
    $("hud-combo").textContent = "0";
    if (points) fx.snap(points, L.STROKES[n.strokeId].path, "MISS", 0);
    if (pt) fx.burst(pt.x, pt.y, 4, 0.4, "#6b5d50");
    var path = n.disc ? [pt] : L.STROKES[n.strokeId].path;
    var mp = pt || path[path.length - 1];
    fx.shatter(mp.x, mp.y);
    fx.danger();
    la.playMiss();
    S.neon.missHit();
    S.stems.setLead(false, actx); // 놓침 → 내 연주가 쑥 빠짐
    vibrate(S.haptic ? S.haptic.miss() : [8, 40, 8]); // 미스 진동
    if (!n.disc) fx.popup("MISS", reason || (res && res.reason) || "", L.GRADE_COLOR.MISS, 1, 270, lay.popY(300, 470));
    if (S.arena) S.arena.miss();
  }

  function popupResult(g, res) {
    var e = Math.round(res.errMs);
    var sub = (e > 0 ? "+" : "") + e + "ms " + (e > 0 ? "늦음" : "빠름");
    if (res.reason) sub += " · " + res.reason;
    // 불이 끝까지 타서 스파크와 만나는 순간 불꽃 글씨로
    L.fire.end(true, { text: g, sub: sub, scale: g === "PERFECT" ? 1.1 : 1 });
  }

  // ---------- 입력 ----------
  function currentNote() {
    return cur < chart.notes.length ? chart.notes[cur] : null;
  }

  // 톡·쓱 판정: 판정 박(t0 = t1)과의 차이만 본다. GOOD 폭보다 이르면 무시(다음 노트를 미리 친 것)
  function judgeQuick(n, tj, pt, points) {
    var errMs = (tj - n.t1) * 1000;
    if (errMs < -L.settings.goodMs) return false;
    var g = judge.timingGrade(errMs);
    var res = { grade: g, timingGrade: g, reason: "", errMs: errMs, shape: null, beatErrs: [], beatOk: true };
    if (g === "MISS") resolveMiss(n, errMs > 0 ? "늦었어요" : "빨랐어요", res, pt, null);
    else resolveHit(n, res, pt, points || [pt, { x: pt.x + 1, y: pt.y }]);
    return true;
  }

  function quickDown(e, n) {
    if (songT() < n.t0 - 1.5 * BEAT) return;
    var pt = toBoard(e);
    if (kindOf(n) === "tap") {
      judgeQuick(n, judgeT(e), pt, null);
      return;
    }
    try { canvas.setPointerCapture(e.pointerId); } catch (err) {}
    flick = { note: n, pointerId: e.pointerId, x0: pt.x, y0: pt.y, x: pt.x, y: pt.y };
  }

  function onDown(e) {
    e.preventDefault();
    if (mode !== "playing") return;
    if (S.disc) return void S.disc.down(e);
    if (TAP && !drawing) {
      var qn = currentNote();
      if (qn && kindOf(qn) !== "long") return quickDown(e, qn);
    }
    if (drawing) return;
    var n = currentNote();
    var t = songT();
    if (!n || t < n.t0 - 1.5 * BEAT) return; // 아직 먼 획
    try { canvas.setPointerCapture(e.pointerId); } catch (err) {}
    var pt = toBoard(e);
    var tr = judge.createTracker(L.STROKES[n.strokeId]);
    judge.feed(tr, pt.x, pt.y, judgeT(e));
    L.fire.begin(L.STROKES[n.strokeId].path, tr.points);
    L.fire.move(pt.x, pt.y);
    drawing = { note: n, tracker: tr, pointerId: e.pointerId, lastX: pt.x, lastY: pt.y, lastTs: e.timeStamp, speed: 0, lastMoveMs: performance.now() };
  }

  function onMove(e) {
    if (flick && e.pointerId === flick.pointerId) {
      e.preventDefault();
      var fl = e.getCoalescedEvents ? e.getCoalescedEvents() : null;
      if (!fl || !fl.length) fl = [e];
      for (var fi = 0; fi < fl.length && flick; fi++) {
        var fp = toBoard(fl[fi]), f = flick;
        f.x = fp.x;
        f.y = fp.y;
        var st = L.STROKES[f.note.strokeId];
        var r = f.note.state === "pending" ? S.tap.flickCheck(st.dir, f.x0, f.y0, fp.x, fp.y) : "gone";
        if (r === "gone") flick = null;
        else if (r === "ok") { // 손을 떼지 않아도 지나가는 순간 판정
          flick = null;
          if (!judgeQuick(f.note, judgeT(fl[fi]), fp, [{ x: f.x0, y: f.y0 }, fp])) flick = f; // 너무 일러서 무시됐으면 계속 지켜봄
          else return;
        } else if (r === "wrong") {
          flick = null;
          resolveMiss(f.note, "방향", null, fp, null);
          return;
        }
      }
      return;
    }
    if (!drawing || e.pointerId !== drawing.pointerId) return;
    e.preventDefault();
    var list = e.getCoalescedEvents ? e.getCoalescedEvents() : null;
    if (!list || !list.length) list = [e];
    for (var i = 0; i < list.length; i++) {
      var ev = list[i];
      var pt = toBoard(ev);
      var dtMs = ev.timeStamp - drawing.lastTs;
      if (dtMs > 0 && dtMs < 200) {
        drawing.speed = drawing.speed * 0.6 + (L.dist(drawing.lastX, drawing.lastY, pt.x, pt.y) / dtMs) * 1000 * 0.4;
      }
      judge.feed(drawing.tracker, pt.x, pt.y, judgeT(ev));
      L.fire.move(pt.x, pt.y);
      drawing.lastX = pt.x;
      drawing.lastY = pt.y;
      drawing.lastTs = ev.timeStamp;
    }
    drawing.lastMoveMs = performance.now();
    la.setBrushSpeed(drawing.speed);
  }

  function onUp(e) {
    if (flick && e.pointerId === flick.pointerId) {
      flick = null; // 쓱은 지나가는 순간 판정 — 못 지나가고 뗐으면 그 노트는 시간이 지나 MISS
      return;
    }
    if (!drawing || e.pointerId !== drawing.pointerId) return;
    var d = drawing;
    drawing = null;
    la.setBrushSpeed(0);
    var n = d.note;
    if (e.type === "pointercancel" || mode !== "playing" || n.state !== "pending") {
      L.fire.cancel(); // 이미 놓친 획 등
      return;
    }
    var pt = toBoard(e);
    var tUp = judgeT(e);
    judge.feed(d.tracker, pt.x, pt.y, tUp);
    L.fire.move(pt.x, pt.y);
    var len = L.pathLength(d.tracker.points);
    if (len < 20) {
      L.fire.cancel(); // 톡 스친 것은 무시
      return;
    }
    var errMs = (tUp - n.t1) * 1000;
    if (errMs < -400) {
      if (len > 80) resolveMiss(n, "너무 일찍 뗐어요", null, pt, d.tracker.points);
      else L.fire.cancel();
      return;
    }
    var shape = judge.shapeResult(d.tracker);
    var beatErrs = judge.beatGateErrors(d.tracker, function (at) {
      return n.t0 + at * (n.t1 - n.t0);
    });
    var res = judge.finalJudge(errMs, shape, beatErrs);
    if (res.grade === "MISS") resolveMiss(n, res.reason, res, pt, d.tracker.points);
    else resolveHit(n, res, pt, d.tracker.points);
  }

  // ---------- 진행 ----------
  function update(dt) {
    fx.update(dt);
    if (mode !== "playing") return;
    var t = songT();
    var tj = t - L.settings.offsetMs / 1000;

    var sec = sectionAt(t);
    if (sec && sec.index !== secIdx) {
      secIdx = sec.index;
      $("hud-phase").textContent = sec.type === "dance" ? sec.name : sec.phase + "페이즈 · " + sec.name;
      if (sec.type === "play" && !S.arena) fx.popup(sec.phase + "페이즈", sec.name, "#ffd457", 1.2, 270, lay.popY(470, 470));
      else S.stems.setLead(true, actx); // 댄스 구간은 곡 전체가 나오게
    }
    S.clips.update(t, chart);
    S.neon.update(t);
    if (S.disc) S.disc.update(dt);
    if (S.arena) {
      // 배틀(battle.html): 승부가 나면 곡 도중이라도 끝
      S.arena.update(t, dt, sec);
      if (S.arena.over()) return finish();
    }

    // 놓친 획 정리: 마지막 박 + GOOD 폭이 지나면 MISS (그리는 중이면 0.4초까지 기다림)
    while (cur < chart.notes.length) {
      var n = chart.notes[cur];
      if (n.state !== "pending") {
        cur++;
        continue;
      }
      var holding = drawing && drawing.note === n;
      if (flick && flick.note === n && tj > n.t1 + L.settings.goodMs / 1000) flick = null;
      var limit = holding ? 0.4 : L.settings.goodMs / 1000;
      if (tj > n.t1 + limit) {
        if (holding) {
          drawing = null;
          la.setBrushSpeed(0);
        }
        resolveMiss(n, holding ? "너무 늦게 뗐어요" : "놓쳤어요");
        cur++;
        continue;
      }
      break;
    }

    if (drawing && performance.now() - drawing.lastMoveMs > 70) {
      drawing.speed *= 0.5;
      la.setBrushSpeed(drawing.speed < 30 ? 0 : drawing.speed);
    }

    $("timeline-head").style.left = Math.min(100, (t / chart.endSec) * 100).toFixed(2) + "%";
    if (t >= chart.endSec) finish();
  }

  // ---------- 그리기 ----------
  function beatBounce(t) {
    var pos = (t - song.firstBeatSec) / BEAT;
    if (pos < 0) return 0;
    return Math.exp(-(pos - Math.floor(pos)) * 7);
  }

  function drawBackground(t, phase, bounce) {
    var c = PHASE_BG[phase] || PHASE_BG[0];
    ctx.fillStyle = "#120d16";
    ctx.fillRect(0, 0, viewW, viewH);
    var glow = 0.25 + 0.25 * bounce * (PHASE_BOUNCE[phase] || 0.5);
    var cx = lay.dance.x + lay.dance.w / 2;
    var g = ctx.createRadialGradient(cx, viewH * 0.45, 10, cx, viewH * 0.45, Math.max(viewW, viewH) * 0.75);
    g.addColorStop(0, "rgba(" + c.join(",") + "," + glow.toFixed(3) + ")");
    g.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, viewW, viewH);
    if (mode !== "playing") return;
    if (S.arena) S.arena.draw(ctx, t, arenaRect(), bounce);
    else S.neon.draw(ctx, t, lay.dance.w, lay.dance.h || viewH, bounce, lay.dance.x); // 세로는 위 반에만
  }

  // 배틀 무대 자리(화면 px): 가로 = 강시 쪽 반, 세로 = 부적판 위쪽
  function arenaRect() {
    if (lay.land || lay.split) return { x: lay.dance.x, y: 0, w: lay.dance.w, h: lay.dance.h || viewH };
    return { x: 0, y: 0, w: viewW, h: Math.max(200, offY + (225 + PAPER_DY) * scale) };
  }

  function drawPaper(bounce, phase) {
    // 먹판(stage_board.js)이 있으면 그걸로 그림
    if (S.board && S.board.draw(ctx, bounce, phase, { lay: lay, offX: offX, offY: offY, scale: scale, dy: PAPER_DY, w: viewW, h: viewH })) return;
    var k = 1 + 0.012 * bounce * (PHASE_BOUNCE[phase] || 0.5);
    ctx.save();
    ctx.translate(270, 470);
    ctx.scale(k, k);
    ctx.translate(-270, -470);
    ctx.fillStyle = "#f3c84c";
    ctx.fillRect(60, 270, 420, 400);
    ctx.strokeStyle = "#c62b22";
    ctx.lineWidth = 6;
    ctx.strokeRect(72, 282, 396, 376);
    ctx.lineWidth = 2;
    ctx.strokeRect(84, 294, 372, 352);
    ctx.restore();
  }

  function drawGuide(n, t, alpha, isCurrent) { S.drawGuide(ctx, n, t, alpha, isCurrent, drawing, BEAT); } // stage_guide.js

  function render(t) {
    var sec = mode === "playing" ? sectionAt(t) : null;
    var phase = sec ? sec.phase : 0;
    if (sec && sec.type === "dance") {
      var nextPlay = chart.sections[sec.index + 1];
      phase = nextPlay ? nextPlay.phase : phase;
    }
    var bounce = mode === "playing" ? beatBounce(t) : 0;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    drawBackground(t, phase, bounce);
    $("hud").style.transform = "scale(" + (1 + 0.02 * bounce * (PHASE_BOUNCE[phase] || 0.5)).toFixed(4) + ")";

    var sh = fx.getShake();
    ctx.translate(offX + sh.x * scale, offY + sh.y * scale);
    ctx.scale(scale, scale);
    ctx.save();
    ctx.translate(0, PAPER_DY);
    if (!S.disc) drawPaper(bounce, phase);

    if (mode === "playing") {
      var n = currentNote();
      if (TAP && n && t >= n.t0 - 1.5 * BEAT - 0.25) {
        // 톡·쓱 모드: 지금 노트 1개 + 다음 노트 1개(흐리게)만, 타이밍 링은 지금 노트에만
        var tn = chart.notes[cur + 1];
        S.tap.draw(ctx, n, tn && tn.section === n.section ? tn : null, t, BEAT, drawGuide);
        if (flick) S.tap.drawFlick(ctx, flick, S.board ? S.board.ink : INK);
      } else if (n && t >= n.t0 - 1.5 * BEAT - 0.25) {
        if (n !== S._hurried) { S._hurried = n; fx.hurry(); L.fire.hurry(); } // 다음 안내선이 뜨면 이전 획 자국 빨리 지움
        var nxt = chart.notes[cur + 1];
        if (nxt && nxt.section === n.section && nxt.t0 - t < 2 * BEAT) drawGuide(nxt, t, 0.35, false);
        drawGuide(n, t, 1, true);
        ctx.textAlign = "center";
        ctx.font = "700 18px sans-serif";
        ctx.fillStyle = "#fbf4e2";
        if (!(S.queue && S.queue.shown)) ctx.fillText(L.STROKES[n.strokeId].label + " · " + n.beats + "박", 270, lay.land || lay.split ? 196 : 252); // 미리보기 줄이 있으면 거기 위에 (stage_queue.js)
      }
      if (drawing) {
        var w = L.clamp(22 - drawing.speed / 160, 10, 22);
        L.inkPath(ctx, drawing.tracker.points, w, S.board ? S.board.ink : INK, 0.9);
      }
    }
    fx.drawWorld(ctx);
    ctx.restore();
    fx.drawPopups(ctx); // 판정 글씨는 부적판 위쪽 빈 곳(네온 앞)에
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (S.disc && mode === "playing") S.disc.draw(ctx);
    fx.drawFlash(ctx, viewW, viewH);
  }

  function frame(ms) {
    requestAnimationFrame(frame); // 먼저 예약 → 한 프레임에서 오류가 나도 화면이 멈추지 않음
    var dt = lastFrameMs ? Math.min(0.05, (ms - lastFrameMs) / 1000) : 0.016;
    lastFrameMs = ms;
    update(dt);
    render(songT());
  }

  // ---------- 연결 ----------
  $("btn-start").addEventListener("click", onStart);
  $("btn-retry").addEventListener("click", onStart);
  $("btn-swap").addEventListener("click", function () { S.layout.toggleHand(); });
  $("btn-quit").addEventListener("click", function () { quit("나갔어요. 다시 시작할 수 있어요"); });
  canvas.addEventListener("pointerdown", onDown);
  canvas.addEventListener("pointermove", onMove);
  canvas.addEventListener("pointerup", onUp);
  canvas.addEventListener("pointercancel", onUp);
  window.addEventListener("resize", resize);
  // 일시정지 · 화면 숨김(visibilitychange) 처리는 stage_pause.js — 상태를 여기서 빌려 준다
  var OFF = { x: -999, y: -999 }; // 태극 원반 판정은 부적판 좌표가 없음 → 붓 불꽃은 화면 밖에
  S.play = { t: songT, lay: function () { return lay; }, view: function () { return [viewW, viewH]; }, section: function () { return sectionAt(songT()); },
    discHit: function (g, errMs) { var s = sectionAt(songT()); resolveHit({ disc: 1, phase: (s && s.phase) || 1 }, { grade: g, errMs: errMs, reason: "" }, OFF, []); },
    discMiss: function () { var s = sectionAt(songT()); resolveMiss({ disc: 1, phase: (s && s.phase) || 1 }, "", null, OFF); }, discCombo: function () { maxCombo = Math.max(maxCombo, ++combo); $("hud-combo").textContent = String(combo); },
    mode: function () { return mode; }, setMode: function (m) { mode = m; drawing = null; la.setBrushSpeed(0); }, ctx: function () { return actx; }, restart: onStart, quit: quit };

  // 검증용 읽기 창구
  S.debug = {
    getChart: function () { return chart; },
    songTime: songT,
    getCounts: function () { return counts; },
    getMode: function () { return mode; },
    isDrawing: function () { return !!drawing; }, getDrawing: function () { return drawing; },
    shownClip: function () { return S.clips.shown(); },
    clipTime: function (id) { return S.clips.time(id); },
    boardToClient: function (x, y) { return { x: offX + x * scale, y: offY + (y + PAPER_DY) * scale }; }
  };

  resize();
  S.clips.setup($("clip-layer"), $("dance-label"));
  S.neon.load(song.backgrounds || []);
  loadMusic();
  requestAnimationFrame(frame);
})();
