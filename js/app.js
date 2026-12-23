/**
 * 메인 상태 머신 & UI 연결 계층 (v2)
 */
(function () {
  var state = window.Moshan.state;
  var cfg = window.Moshan.config;
  var audio = window.Moshan.engine.audio;
  var input = window.Moshan.engine.input;
  var talismanRenderer = window.Moshan.engine.talismanRenderer;
  var stageRenderer = window.Moshan.engine.stageRenderer;
  var mapRenderer = window.Moshan.engine.mapRenderer;
  var feel = window.Moshan.engine.feel; // v8: 손맛 다리(관문 판정·히트스톱·먹물·착 소리)
  var GRADE_SCORE = { PERFECT: 100, GREAT: 80, GOOD: 60 };

  var canvas = document.getElementById("game-canvas");
  var ctx = canvas.getContext("2d");

  var elHud = document.getElementById("hud");
  var elHudSong = document.getElementById("hud-song");
  var elHudDiff = document.getElementById("hud-diff");
  var elHudProgress = document.getElementById("hud-progress");
  var elHudTimer = document.getElementById("hud-timer");
  var elHudCombo = document.getElementById("hud-combo");
  var elJudgePop = document.getElementById("judge-pop");
  var elPhaseBanner = document.getElementById("phase-banner");
  var elTitle = document.getElementById("title-screen");
  var elResultBar = document.getElementById("result-bar");
  var elResultSummary = document.getElementById("result-summary");
  var elDiffDesc = document.getElementById("diff-desc");
  var elVillageReturn = document.getElementById("btn-village-return");

  // v6: 부적 배경 등급(1·2·3) — namespace에 없으므로 여기서 기본값을 만든다
  if (!state.bgTier) state.bgTier = 1;

  var currentSong = window.Moshan.data.songs[state.songId];
  var currentChart = currentSong.buildChart(state.difficulty);
  var strokeStates = {};
  var phaseTime = 0;
  var lastFrameMs = 0;
  var judgeTimer = 0;
  var stageJiangshiCount = 5;
  var stageAwakeCount = 4;

  // v7: 상단 3단 등급 게이지가 #hud 를 가리지 않도록 실제 HUD 아래쪽(논리 좌표)을 잰다
  var hudBottomLogical = 52;

  function refreshHudMetrics() {
    if (!elHud) return;
    var cr = canvas.getBoundingClientRect();
    if (!cr.height) return;
    var hr = elHud.classList.contains("hidden") ? null : elHud.getBoundingClientRect();
    var v = hr ? ((hr.bottom - cr.top) / cr.height) * cfg.LOGICAL_HEIGHT : cfg.LOGICAL_HEIGHT * 0.05;
    hudBottomLogical = Math.max(cfg.LOGICAL_HEIGHT * 0.02, Math.min(cfg.LOGICAL_HEIGHT * 0.16, v));
  }

  window.addEventListener("resize", refreshHudMetrics);
  window.addEventListener("orientationchange", refreshHudMetrics);

  var btnStart = document.getElementById("btn-start");
  var btnRetry = document.getElementById("btn-retry");
  var startLabel = btnStart.textContent;
  var retryLabel = btnRetry.textContent;
  var isLoadingAudio = false;
  var loadToken = 0;
  var PRELOAD_TIMEOUT_MS = 10000;

  function getSkin() {
    return cfg.BRUSH_SKINS[state.skinId] || cfg.BRUSH_SKINS.ink;
  }

  function resetStrokeStates(defaultStatus) {
    strokeStates = {};
    var recipe = window.Moshan.data.brushArt.getRecipe(state.songId);
    for (var i = 0; i < recipe.strokes.length; i++) {
      var id = recipe.strokes[i].id;
      strokeStates[id] = {
        status: defaultStatus || "pending",
        prog: defaultStatus ? 1 : 0,
        targetProg: defaultStatus ? 1 : 0
      };
    }
  }

  // 성공한 획 비율(0~1) — 부적 아트워크 진행도 공개에 쓴다
  function getArtProgress() {
    var total = 0;
    var hit = 0;
    for (var i = 0; i < currentChart.notes.length; i++) {
      var segs = currentChart.notes[i].segments;
      for (var s = 0; s < segs.length; s++) {
        total++;
        if (segs[s].hit) hit++;
      }
    }
    return total ? hit / total : 0;
  }

  function updateStrokeProgress(strokeId, status, targetProg) {
    var st = strokeStates[strokeId];
    if (!st) return;
    if (st.status === "perfect" && status === "miss") return;
    st.status = status;
    st.targetProg = Math.max(st.targetProg, targetProg);
  }

  function showJudge(label, cls) {
    elJudgePop.textContent = label;
    elJudgePop.className = "judge-pop " + cls;
    judgeTimer = 0.48;
  }

  function showBanner(msg) {
    if (!msg) {
      elPhaseBanner.classList.add("hidden");
      return;
    }
    elPhaseBanner.textContent = msg;
    elPhaseBanner.classList.remove("hidden");
  }

  function setPhase(nextPhase) {
    state.phase = nextPhase;
    phaseTime = 0;
    if (mapRenderer) mapRenderer.show(nextPhase === "village");

    if (nextPhase === "title") {
      audio.stopSong();
      rivalFromVillage = false;
      elTitle.classList.remove("hidden");
      elHud.classList.add("hidden");
      elResultBar.classList.add("hidden");
      elVillageReturn.classList.add("hidden");
      showBanner("");
    } else if (nextPhase === "playing") {
      elTitle.classList.add("hidden");
      elResultBar.classList.add("hidden");
      elHud.classList.remove("hidden");
      refreshHudMetrics();
      showBanner("가이드 방향으로 긋고 손을 떼면 판정! (●는 제자리 탁!)");
    } else if (nextPhase === "reveal") {
      elHud.classList.add("hidden");
      judgeTimer = 0;
      elJudgePop.classList.add("hidden");
      showBanner("줌아웃! 둥근 붓획이 합쳐져 부적 완성!");
      audio.playSealSlam();
      talismanRenderer.burst(cfg.LOGICAL_WIDTH * 0.5, cfg.LOGICAL_HEIGHT * 0.5, getSkin(), 28);
    } else if (nextPhase === "charge") {
      input.resetCharge();
      showBanner("손가락으로 2바퀴 돌려 기 모으기 → 위로 휙!");
    } else if (nextPhase === "launch") {
      showBanner("부적 발사!!");
      audio.playLaunchWhoosh();
    } else if (nextPhase === "stage") {
      elTitle.classList.add("hidden");
      elHud.classList.add("hidden");
      showBanner("");
      elResultSummary.innerHTML =
        "<strong>" + currentSong.title + " (" + state.difficulty.toUpperCase() + ")</strong> · " +
        "PERFECT " + state.perfectCount + " / GREAT " + (state.greatCount || 0) + " / GOOD " + state.goodCount + " / MISS " + state.missCount +
        "<br/>강시 <strong>" + stageJiangshiCount + "마리</strong> 부착 · 춤 합류 <strong>" + stageAwakeCount + "마리</strong>";
      elResultBar.classList.remove("hidden");
      elVillageReturn.classList.toggle("hidden", !rivalFromVillage);
    } else if (nextPhase === "village") {
      audio.stopSong();
      elTitle.classList.add("hidden");
      elHud.classList.add("hidden");
      elResultBar.classList.add("hidden");
      elVillageReturn.classList.add("hidden");
      showBanner("");
    } else if (nextPhase === "fail") {
      audio.stopSong();
      audio.playFailLaugh();
      elTitle.classList.add("hidden");
      elHud.classList.add("hidden");
      showBanner("");
      elResultSummary.innerHTML =
        "<strong>미수거!</strong> 야근 일지에 등록되었습니다. (연속 실패 " + state.failStreak + "회)";
      elResultBar.classList.remove("hidden");
      elVillageReturn.classList.toggle("hidden", !rivalFromVillage);
    }
  }

  function setAudioButtonLoading(loading) {
    btnStart.disabled = !!loading;
    btnRetry.disabled = !!loading;
    btnStart.textContent = loading ? "⏳ 음원 준비 중..." : startLabel;
    btnRetry.textContent = loading ? "⏳ 음원 준비 중..." : retryLabel;
  }

  // 시작 전에 나가기/처음으로를 누르면 대기 중인 로딩 결과를 버린다
  function cancelPendingLoad() {
    loadToken++;
    isLoadingAudio = false;
    setAudioButtonLoading(false);
  }

  async function startGame() {
    if (isLoadingAudio) return;
    var token = ++loadToken;

    currentSong = window.Moshan.data.songs[state.songId];
    currentChart = currentSong.buildChart(state.difficulty);
    resetStrokeStates("pending");
    input.resetStrokeState();
    state.combo = 0;
    state.maxCombo = 0;
    state.score = 0;
    state.perfectCount = 0;
    state.goodCount = 0;
    state.greatCount = 0;
    state.missCount = 0;
    state.overdrive = false;
    feel.reset();
    gauge.reset();

    elHudSong.textContent = currentSong.title;
    elHudDiff.textContent = state.difficulty.toUpperCase();
    elHudCombo.textContent = "0";

    isLoadingAudio = true;
    setAudioButtonLoading(true);
    try {
      // 실음원이 있으면 디코딩·캐시 완료까지 기다린다. 없거나 실패하면 null(합성 비트 폴백).
      // 네트워크가 늦어도 화면이 잠기지 않도록 10초에서 끊고 합성 비트로 출발한다.
      await Promise.race([
        audio.preloadSong(currentSong),
        new Promise(function (resolve) {
          window.setTimeout(resolve, PRELOAD_TIMEOUT_MS);
        })
      ]);
    } catch (err) {
      // 어떤 경우에도 재생을 막지 않는다
    }
    if (token !== loadToken) return; // 로딩 중 나가기/처음으로

    isLoadingAudio = false;
    setAudioButtonLoading(false);
    A.refreshLocalAudioInfo(); // 실음원/폴백 상태를 타이틀에 바로 반영
    audio.startSong(currentSong, currentChart.durationSec);
    setPhase("playing");
  }

  // v7: 미스가 난 획도 자기 구획이 끝날 때까지 화면에 남긴다(missDone 전까지 활성 노트로 유지)
  function getActiveNote() {
    for (var i = 0; i < currentChart.notes.length; i++) {
      var n = currentChart.notes[i];
      if (n.completed) continue;
      if (n.failed && n.missDone) continue;
      return n;
    }
    return null;
  }

  function getMaxScore() {
    return countTotalSegments() * 100;
  }

  // 현재 획득 점수 / 최대 가능 점수(구간 수 × PERFECT 100점)
  function getScoreRatio() {
    var max = getMaxScore();
    if (!(max > 0)) return 0;
    return Math.max(0, Math.min(1, state.score / max));
  }

  function countTotalSegments() {
    var total = 0;
    for (var i = 0; i < currentChart.notes.length; i++) {
      total += currentChart.notes[i].segments.length;
    }
    return Math.max(1, total);
  }

  // 미스 난 획을 화면에 붙잡아 둘 시각: 마지막 미스 구간 + 판정 유예,
  // 단 다음 노트의 시작 박자 창(JUDGE_MISS_SEC)과 겹치지 않게 상한을 둔다.
  function holdEndForNote(note) {
    var segs = note.segments;
    var end = segs[segs.length - 1].time + cfg.JUDGE_MISS_SEC;
    var idx = currentChart.notes.indexOf(note);
    var next = idx >= 0 ? currentChart.notes[idx + 1] : null;
    if (next && next.segments.length) {
      var cap = next.segments[0].time - cfg.JUDGE_MISS_SEC - 0.05;
      if (cap < end) end = cap;
    }
    return end;
  }

  function failRemainingSegments(note) {
    if (note.failed) return;
    for (var s = note.segIndex; s < note.segments.length; s++) {
      if (!note.segments[s].hit && !note.segments[s].missed) {
        note.segments[s].missed = true;
        note.segments[s].judge = "miss";
        state.missCount++;
      }
    }
    note.failed = true;
    note.missDone = false;
    note.holdMissUntil = holdEndForNote(note);
    if (feel.strokeNoteId() === note.id) feel.cancelStroke();
    state.combo = 0;
    elHudCombo.textContent = "0";
    showJudge("MISS", "miss");
    updateStrokeProgress(note.strokeId, "miss", 1);
    input.resetStrokeState();
  }

  // v8: 등급 하나를 구간에 기록(점수·개수). GREAT 는 PERFECT 와 GOOD 사이
  function awardSegment(seg, grade) {
    seg.hit = true;
    seg.judge = grade.toLowerCase();
    state.score += GRADE_SCORE[grade] || 60;
    if (grade === "PERFECT") state.perfectCount++;
    else if (grade === "GREAT") state.greatCount = (state.greatCount || 0) + 1;
    else state.goodCount++;
  }

  function addCombo() {
    state.combo++;
    if (state.combo > state.maxCombo) state.maxCombo = state.combo;
    elHudCombo.textContent = String(state.combo);
  }

  // v8: 이어 그린 슬라이드 획을 손 뗀 순간 한 번에 판정 (마지막 구간 박자 기준)
  function handleStrokeRelease(pt, ts) {
    var active = getActiveNote();
    if (!active || active.failed || feel.strokeNoteId() !== active.id) {
      feel.cancelStroke();
      return;
    }
    var segs = active.segments;
    var songTime = audio.getSongTime(state.syncOffsetMs) - feel.eventLagSec(ts);
    var res = feel.finishStroke(pt, (songTime - segs[segs.length - 1].time) * 1000);
    if (!res) {
      active.segIndex = 0; // 박자 창 밖에서 스친 획은 무시
      return;
    }
    if (res.grade === "MISS") {
      failRemainingSegments(active);
      feel.missFx(res, pt);
      return;
    }
    for (var s = 0; s < segs.length; s++) {
      if (!segs[s].hit) awardSegment(segs[s], res.grade);
    }
    active.segIndex = segs.length;
    active.completed = true;
    addCombo();
    showJudge((segs.length > 1 ? "꺾기 " : "") + res.grade + "!", res.grade === "PERFECT" ? "perfect" : "good");
    updateStrokeProgress(active.strokeId, res.grade === "GOOD" ? "good" : "perfect", 1);
    talismanRenderer.burst(pt.x, pt.y, getSkin(), res.grade === "PERFECT" ? 16 : 9);
    feel.hitFx(res, pt, state.combo);
  }

  function handleSegmentInput(dir, pt, isRelease) {
    var songTime = audio.getSongTime(state.syncOffsetMs);
    var active = getActiveNote();
    if (!active) return { matched: false, continueHold: false };

    // v7: 미스 유지 중인 획은 남은 구획 동안 재입력을 받지 않는다
    if (active.failed) {
      input.resetStrokeState();
      return { matched: false, continueHold: false };
    }

    var seg = active.segments[active.segIndex];
    if (!seg) return { matched: false, continueHold: false };

    var dt = Math.abs(seg.time - songTime);
    var skin = getSkin();

    if (dir === seg.dir && dt <= cfg.JUDGE_GOOD_SEC) {
      var errMs = (songTime - seg.time) * 1000;
      var grade = feel.timingGrade(errMs);
      if (grade === "MISS") grade = "GOOD";
      var isPerfect = grade === "PERFECT";
      awardSegment(seg, grade);
      showJudge((active.segIndex > 0 ? "꺾기 " : "") + grade + "!", isPerfect ? "perfect" : "good");
      audio.playBrushSfx(skin, isPerfect, active.segIndex, dir === "dot");
      addCombo();
      talismanRenderer.burst(pt.x, pt.y, skin, isPerfect ? 16 : 9);
      feel.hitFx({ grade: grade, errMs: errMs, reason: "" }, pt, state.combo);

      var frac = (active.segIndex + 1) / active.segments.length;
      updateStrokeProgress(active.strokeId, isPerfect || grade === "GREAT" ? "perfect" : "good", frac);

      active.segIndex++;
      if (active.segIndex >= active.segments.length) {
        active.completed = true;
        return { matched: true, continueHold: false };
      }
      return { matched: true, continueHold: true };
    }

    // 빗나간 방향은 손을 뗀 순간(pointerup)에도 즉시 MISS로 끊습니다.
    // 박자 창(JUDGE_MISS_SEC) 밖에서 스친 릴리즈는 다음 획을 망치지 않도록 그냥 무시합니다.
    if ((dir === "wrong" || !isRelease) && dt <= cfg.JUDGE_MISS_SEC) {
      failRemainingSegments(active);
    }
    return { matched: false, continueHold: false };
  }

  function finishToStageOrFail() {
    var total = countTotalSegments();
    var great = state.greatCount || 0;
    var acc = (state.perfectCount + great * 0.85 + state.goodCount * 0.65) / total;
    if (acc < 0.30 && state.perfectCount + great + state.goodCount < total * 0.35) {
      state.failStreak++;
      setPhase("fail");
      return;
    }
    state.failStreak = 0;
    stageJiangshiCount = acc >= 0.85 ? 5 : acc >= 0.65 ? 4 : acc >= 0.45 ? 3 : 2;
    stageAwakeCount = Math.max(1, Math.round(stageJiangshiCount * Math.min(1, acc + (state.overdrive ? 0.15 : 0))));
    setPhase("stage");
  }

  // ── v7: 상단 3단 등급 게이지 → js/app_gauge.js (window.Moshan.engine.makeGradeGauge)

  function tick(nowMs) {
    if (!lastFrameMs) lastFrameMs = nowMs;
    var dt = Math.min(0.05, (nowMs - lastFrameMs) / 1000);
    lastFrameMs = nowMs;
    phaseTime += dt;
    gauge.beginFrame();

    if (judgeTimer > 0) {
      judgeTimer -= dt;
      if (judgeTimer <= 0) elJudgePop.classList.add("hidden");
    }

    for (var key in strokeStates) {
      if (Object.prototype.hasOwnProperty.call(strokeStates, key)) {
        var st = strokeStates[key];
        if (st.prog < st.targetProg) {
          st.prog = Math.min(st.targetProg, st.prog + dt * 6.5);
        }
      }
    }

    var skin = getSkin();

    if (state.phase === "playing") {
      var songTime = Math.max(0, audio.getSongTime(state.syncOffsetMs));

      var active = getActiveNote();
      while (active) {
        // 미스 유지 중: 구획이 끝나면 정리하고 그때 다음 획으로 넘어간다
        if (active.failed) {
          if (songTime >= active.holdMissUntil) {
            active.missDone = true;
            judgeTimer = 0;
            elJudgePop.classList.add("hidden");
            active = getActiveNote();
            continue;
          }
          break;
        }
        // v8: 이어 긋기 방식이라 마지막 구간 박자가 지나야 놓친 것으로 본다
        var curSeg = feel.enabled ? active.segments[active.segments.length - 1] : active.segments[active.segIndex];
        if (curSeg && songTime - curSeg.time > cfg.JUDGE_MISS_SEC) {
          failRemainingSegments(active);
          active = getActiveNote();
        } else {
          break;
        }
      }

      // 미스 유지 중에는 #judge-pop 의 MISS 를 남은 구획 내내 붙잡아 둔다
      if (active && active.failed) {
        var missRemain = active.holdMissUntil - songTime;
        if (missRemain > 0) {
          elJudgePop.textContent = "MISS";
          elJudgePop.className = "judge-pop miss";
          if (judgeTimer < missRemain) judgeTimer = missRemain;
        }
      }

      var ratio = Math.min(1, songTime / currentChart.playEndTime);
      elHudProgress.style.width = Math.round(ratio * 100) + "%";
      elHudTimer.textContent = songTime.toFixed(1) + " / " + currentChart.playEndTime.toFixed(1) + "s";

      if (songTime >= currentChart.playEndTime) {
        setPhase("reveal");
      } else {
        var playNote = getActiveNote();
        feel.preRender(ctx, songTime, currentChart.beatSec, state.combo);
        talismanRenderer.render(ctx, dt, {
          phase: "playing",
          phaseTime: phaseTime,
          songId: state.songId,
          songTime: songTime,
          activeNote: getActiveNote(),
          strokeStates: strokeStates,
          skin: skin,
          chargeRatio: 0,
          bgTier: state.bgTier,
          difficulty: state.difficulty,
          artProgress: getArtProgress(),
        });
        feel.postRender(ctx, dt, playNote, songTime, currentChart.beatSec);
        gauge.draw(ctx, dt);
      }
    } else if (state.phase === "reveal") {
      if (phaseTime >= cfg.REVEAL_DURATION_SEC) {
        setPhase("charge");
        talismanRenderer.render(ctx, dt, {
          phase: "charge",
          phaseTime: 0,
          songId: state.songId,
          strokeStates: strokeStates,
          skin: skin,
          chargeRatio: 0,
          bgTier: state.bgTier,
          difficulty: state.difficulty,
          artProgress: 1,
        });
      } else {
        talismanRenderer.render(ctx, dt, {
          phase: "reveal",
          phaseTime: phaseTime,
          songId: state.songId,
          strokeStates: strokeStates,
          skin: skin,
          chargeRatio: 0,
          bgTier: state.bgTier,
          difficulty: state.difficulty,
          artProgress: 1,
        });
        gauge.draw(ctx, dt);
      }
    } else if (state.phase === "charge") {
      var cr = input.getChargeProgress();
      if (cr >= 1 && !state.overdrive) {
        state.overdrive = true;
        showBanner("⚡ 기 충전 완료! 위로 휙 밀어 발사하세요!");
      }
      if (phaseTime >= cfg.CHARGE_MAX_SEC && cr < 1) {
        setPhase("launch");
      } else {
        talismanRenderer.render(ctx, dt, {
          phase: "charge",
          phaseTime: phaseTime,
          songId: state.songId,
          strokeStates: strokeStates,
          skin: skin,
          chargeRatio: cr,
          bgTier: state.bgTier,
          difficulty: state.difficulty,
          artProgress: 1
        });
      }
    } else if (state.phase === "launch") {
      if (phaseTime >= cfg.LAUNCH_DURATION_SEC) {
        audio.stopSong();
        finishToStageOrFail();
      } else {
        talismanRenderer.render(ctx, dt, {
          phase: "launch",
          phaseTime: phaseTime,
          songId: state.songId,
          strokeStates: strokeStates,
          skin: skin,
          chargeRatio: 1,
          bgTier: state.bgTier,
          difficulty: state.difficulty,
          artProgress: 1
        });
      }
    } else if (state.phase === "stage") {
      stageRenderer.renderStage(ctx, {
        phaseTime: phaseTime,
        song: currentSong,
        songId: state.songId,
        skin: skin,
        jiangshiCount: stageJiangshiCount,
        awakeCount: stageAwakeCount,
        overdrive: state.overdrive
      });
    } else if (state.phase === "fail") {
      stageRenderer.renderFail(ctx, {
        phaseTime: phaseTime,
        failStreak: state.failStreak
      });
    } else if (state.phase === "village") {
      mapRenderer.render(ctx, dt);
    } else {
      talismanRenderer.render(ctx, dt, {
        phase: "reveal",
        phaseTime: 1.0,
        songId: state.songId,
        strokeStates: null,
        skin: skin,
        chargeRatio: 0,
        bgTier: state.bgTier,
        difficulty: state.difficulty,
        artProgress: 1
      });
    }

    window.requestAnimationFrame(tick);
  }

  // 제목 화면 버튼(곡·난이도·부적 등급·싱크·소리·시작/다시·테스트 버튼) → js/app_title.js
  // 임시 로컬 음원 테스트 → js/app_local_audio.js

  // ── 3단계: 모산리 마을(방식 A) ↔ 라이벌 1대1 튜토리얼 연결 ──
  var villageReady = false;
  var rivalFromVillage = false;

  function setChipActive(containerId, dataAttr, value) {
    document.getElementById(containerId).querySelectorAll("button").forEach(function (b) {
      b.classList.toggle("active", b.getAttribute(dataAttr) === value);
    });
  }

  function openVillage() {
    if (!villageReady && mapRenderer && window.Moshan.data.maps.mosanVillage) {
      mapRenderer.init(window.Moshan.data.maps.mosanVillage, {
        onExit: function () { setPhase("title"); },
        onRivalAccept: startRivalBattle
      });
      villageReady = true;
    }
    rivalFromVillage = false;
    setPhase("village");
  }

  function startRivalBattle() {
    // v9: 라이벌전은 새 플레이 화면(play.html)에서 — 승패는 돌아올 때 menu_bridge.js 가 반영
    if (window.Moshan.engine.startRivalPlay) {
      window.Moshan.engine.startRivalPlay();
      return;
    }
    state.difficulty = "easy";
    setChipActive("diff-buttons", "data-diff", "easy");
    elDiffDesc.textContent = cfg.DIFF_INFO.easy.desc;
    rivalFromVillage = true;
    startGame();
  }

  document.getElementById("btn-village").addEventListener("click", openVillage);

  elVillageReturn.addEventListener("click", function () {
    var won = state.phase === "stage";
    rivalFromVillage = false;
    if (mapRenderer) mapRenderer.finishRival(won ? "win" : "lose");
    setPhase("village");
  });

  // 붓 입력 연결(input.bind) → js/app_input.js

  // 검증·AI 협업용 디버그 창구(window.Moshan.debug) → js/app_debug.js

  // ── 나눈 파일들(app_gauge · app_title · app_local_audio · app_debug)이 쓰는 창구 ──
  // 기능은 그대로, 여러 파일이 같은 상태를 보도록 함수로만 열어 둔다 (SPEC.md 「app.js 나눔」)
  var A = window.Moshan.app = {
    setPhase: function (p) { setPhase(p); },
    startGame: function () { return startGame(); },
    cancelPendingLoad: function () { cancelPendingLoad(); },
    resetStrokeStates: function (st) { resetStrokeStates(st); },
    showBanner: function (m) { showBanner(m); },
    setChipActive: function (c, d, v) { setChipActive(c, d, v); },
    getActiveNote: function () { return getActiveNote(); },
    getScoreRatio: function () { return getScoreRatio(); },
    getMaxScore: function () { return getMaxScore(); },
    countTotalSegments: function () { return countTotalSegments(); },
    getSkin: function () { return getSkin(); },
    getChart: function () { return currentChart; },
    selectSong: function (id) { state.songId = id; currentSong = window.Moshan.data.songs[id]; currentChart = currentSong.buildChart(state.difficulty); },
    syncSong: function () { currentSong = window.Moshan.data.songs[state.songId]; },
    gaugeState: function () { return gauge.state(); },
    rebuildChart: function () { currentSong = window.Moshan.data.songs[state.songId]; currentChart = currentSong.buildChart(state.difficulty); },
    setStageCounts: function (j, a) { stageJiangshiCount = j; stageAwakeCount = a; },
    getJudge: function () { return { text: elJudgePop.textContent, hidden: elJudgePop.classList.contains("hidden"), timer: judgeTimer }; },
    getHudBottom: function () { return hudBottomLogical; },
    handleSegmentInput: function (d, pt, rel) { return handleSegmentInput(d, pt, rel); },
    handleStrokeRelease: function (pt, ts) { return handleStrokeRelease(pt, ts); },
    refreshLocalAudioInfo: function () {} // app_local_audio.js 가 채움
  };
  var gauge = window.Moshan.engine.makeGradeGauge(A); // app_gauge.js

  window.requestAnimationFrame(tick);
})();
