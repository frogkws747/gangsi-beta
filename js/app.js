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
    gradeTier = 0;
    gradeFlashT = 0;
    gradeRect = null;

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
    refreshLocalAudioInfo(); // 실음원/폴백 상태를 타이틀에 바로 반영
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

  // ── v7: 상단 3단 등급 게이지 (기준선 40% / 70% / 90% · 승급 강조 연출) ──
  var GRADE_TIERS = [
    { min: 0.0, name: "미달(불발)", color: "#d9c49a", glow: "rgba(217,196,154,0.55)", fill: ["#9c855f", "#d8c294"] },
    { min: 0.4, name: "평범한 부적", color: "#8fe8ff", glow: "rgba(143,232,255,0.6)", fill: ["#3f9ec4", "#b6f1ff"] },
    { min: 0.7, name: "용한 부적", color: "#ffd94f", glow: "rgba(255,217,79,0.72)", fill: ["#d99b1c", "#ffe98a"] },
    { min: 0.9, name: "절대 부적", color: "#ff8a5c", glow: "rgba(255,138,92,0.88)", fill: ["#c62b22", "#ffd27a"] }
  ];
  var GRADE_MARKS = [0.4, 0.7, 0.9];
  var GRADE_FLASH_SEC = 0.72;
  var gradeTier = 0;
  var gradeFlashT = 0;
  var gradeRatio = 0;
  var gradeRect = null;
  var gradeDrawn = false;

  function gradeIndexFor(ratio) {
    var idx = 0;
    for (var i = 0; i < GRADE_TIERS.length; i++) {
      if (ratio + 1e-9 >= GRADE_TIERS[i].min) idx = i;
    }
    return idx;
  }

  function roundRectPath(g, x, y, w, h, r) {
    var rr = Math.min(r, w * 0.5, h * 0.5);
    g.beginPath();
    g.moveTo(x + rr, y);
    g.lineTo(x + w - rr, y);
    g.quadraticCurveTo(x + w, y, x + w, y + rr);
    g.lineTo(x + w, y + h - rr);
    g.quadraticCurveTo(x + w, y + h, x + w - rr, y + h);
    g.lineTo(x + rr, y + h);
    g.quadraticCurveTo(x, y + h, x, y + h - rr);
    g.lineTo(x, y + rr);
    g.quadraticCurveTo(x, y, x + rr, y);
    g.closePath();
  }

  // 부적 그림판(BOARD y=0.12) 과 #hud 사이 빈 여백에 그린다. 안전영역이 커서
  // 두 줄이 안 들어가면 한 줄 압축형으로 내려 HUD 를 가리지 않는다.
  function drawGradeGauge(g, dt) {
    var W = cfg.LOGICAL_WIDTH;
    var H = cfg.LOGICAL_HEIGHT;
    var ratio = getScoreRatio();
    gradeRatio = ratio;
    var idx = gradeIndexFor(ratio);
    var leveled = idx > gradeTier;
    if (leveled) gradeFlashT = GRADE_FLASH_SEC;
    else if (idx < gradeTier) gradeFlashT = 0;
    gradeTier = idx;
    var def = GRADE_TIERS[idx];
    var flash = gradeFlashT > 0 ? gradeFlashT / GRADE_FLASH_SEC : 0;

    var x0 = 22;
    var w = W - 44;
    var hardTop = hudBottomLogical + 4;
    var softBottom = H * 0.12 - 6;
    var hardBottom = H * 0.145;
    var compact = softBottom - hardTop < 40;
    var panelH = compact ? 24 : 44;
    var y0 = hardTop;
    if (y0 + panelH > hardBottom) y0 = Math.max(hardTop, hardBottom - panelH);
    gradeRect = { x: x0, y: y0, w: w, h: panelH };
    gradeDrawn = true;

    var barH = compact ? 10 : 12;
    var nameX = x0 + (compact ? 10 : 12);
    var pctX = x0 + w - (compact ? 10 : 12);
    var nameY = compact ? y0 + panelH * 0.5 : y0 + 14;
    var nameFont = compact ? "900 13px sans-serif" : "900 15px sans-serif";
    var barX = x0 + 12;
    var barW = w - 24;
    var barY = y0 + panelH - 10 - barH;
    if (compact) {
      g.save();
      g.font = nameFont;
      var nameW = g.measureText(def.name).width;
      g.restore();
      barX = nameX + nameW + 8;
      barW = Math.max(60, pctX - 42 - barX);
      barY = y0 + (panelH - barH) * 0.5;
    }

    g.save();

    // 게이지 판(반투명 먹판) — 한지 배경 위에서도 글자가 선명하게
    roundRectPath(g, x0, y0, w, panelH, compact ? 9 : 13);
    g.fillStyle = "rgba(20, 13, 24, 0.62)";
    g.fill();
    g.lineWidth = flash > 0 ? 2.2 : 1.4;
    g.strokeStyle = flash > 0 ? def.glow : "rgba(255, 224, 140, 0.34)";
    g.stroke();

    // 트랙
    roundRectPath(g, barX, barY, barW, barH, barH * 0.45);
    g.fillStyle = "rgba(8, 5, 12, 0.6)";
    g.fill();
    g.lineWidth = 1;
    g.strokeStyle = "rgba(255, 235, 180, 0.26)";
    g.stroke();

    // 달성도만큼 채우기(등급 색 그라데이션 · 승급 순간 글로우)
    if (barW * ratio > 0.5) {
      g.save();
      roundRectPath(g, barX, barY, barW, barH, barH * 0.45);
      g.clip();
      var grad = g.createLinearGradient(barX, 0, barX + barW, 0);
      grad.addColorStop(0, def.fill[0]);
      grad.addColorStop(1, def.fill[1]);
      g.fillStyle = grad;
      if (flash > 0) {
        g.shadowColor = def.glow;
        g.shadowBlur = 8 + 22 * flash;
      }
      g.fillRect(barX, barY, barW * ratio, barH);
      g.restore();
    }

    // 40% / 70% / 90% 기준선 눈금
    for (var m = 0; m < GRADE_MARKS.length; m++) {
      var mx = barX + barW * GRADE_MARKS[m];
      g.beginPath();
      g.moveTo(mx, barY - 2.5);
      g.lineTo(mx, barY + barH + 2.5);
      g.lineWidth = 2.6;
      g.strokeStyle = "rgba(22, 13, 18, 0.62)";
      g.stroke();
      g.lineWidth = 1.2;
      g.strokeStyle = ratio >= GRADE_MARKS[m] ? "rgba(255, 252, 225, 0.95)" : "rgba(255, 240, 200, 0.55)";
      g.stroke();
    }

    // 현재 등급 텍스트(승급 순간 펄스·스케일업)
    g.save();
    g.translate(nameX, nameY);
    g.scale(1 + 0.26 * flash, 1 + 0.26 * flash);
    g.font = nameFont;
    g.textAlign = "left";
    g.textBaseline = "middle";
    g.lineJoin = "round";
    g.lineWidth = 3.6;
    g.strokeStyle = "rgba(18, 10, 16, 0.92)";
    g.strokeText(def.name, 0, 0);
    g.fillStyle = def.color;
    if (flash > 0) {
      g.shadowColor = def.glow;
      g.shadowBlur = 16 * flash;
    }
    g.fillText(def.name, 0, 0);
    g.restore();

    // 점수 비율 + 승급 표시
    g.font = compact ? "800 10px sans-serif" : "800 11px sans-serif";
    g.textAlign = "right";
    g.textBaseline = "middle";
    g.lineJoin = "round";
    g.lineWidth = 3;
    g.strokeStyle = "rgba(18, 10, 16, 0.9)";
    var pctText = (flash > 0 ? "▲ " : "") + Math.round(ratio * 100) + "%";
    g.strokeText(pctText, pctX, nameY);
    g.fillStyle = flash > 0 ? "#fff6c9" : "#f4e7c6";
    g.fillText(pctText, pctX, nameY);

    g.restore();

    if (leveled) talismanRenderer.burst(barX + barW * ratio, barY + barH * 0.5, getSkin(), 16);
    if (gradeFlashT > 0) gradeFlashT = Math.max(0, gradeFlashT - dt);
  }

  function tick(nowMs) {
    if (!lastFrameMs) lastFrameMs = nowMs;
    var dt = Math.min(0.05, (nowMs - lastFrameMs) / 1000);
    lastFrameMs = nowMs;
    phaseTime += dt;
    gradeDrawn = false;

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
        drawGradeGauge(ctx, dt);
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
        drawGradeGauge(ctx, dt);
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

  function bindChipGroup(containerId, dataAttr, onChange) {
    var container = document.getElementById(containerId);
    var btns = container.querySelectorAll("button");
    btns.forEach(function (btn) {
      btn.addEventListener("click", function () {
        btns.forEach(function (b) { b.classList.remove("active"); });
        btn.classList.add("active");
        onChange(btn.getAttribute(dataAttr));
      });
    });
  }

  bindChipGroup("song-buttons", "data-song", function (val) {
    state.songId = val;
    currentSong = window.Moshan.data.songs[val];
    currentChart = currentSong.buildChart(state.difficulty);
    refreshLocalAudioInfo();
  });

  bindChipGroup("diff-buttons", "data-diff", function (val) {
    state.difficulty = val;
    currentChart = currentSong.buildChart(val);
    elDiffDesc.textContent = cfg.DIFF_INFO[val].desc;
    talismanRenderer.preload(state.bgTier, val);
  });

  // v6: 부적 배경 등급 전환 (1: 고문서 한지 · 2: 태극 금황 · 3: 금박 용·연화)
  var btnTierCycle = document.getElementById("btn-tier-cycle");

  function applyTier(val) {
    var t = Number(val);
    if (!(t >= 1 && t <= 3)) t = 1;
    state.bgTier = t;
    if (btnTierCycle) btnTierCycle.textContent = "부적 " + t;
    setChipActive("tier-buttons", "data-tier", String(t));
    talismanRenderer.preload(t, state.difficulty);
  }

  bindChipGroup("tier-buttons", "data-tier", applyTier);

  if (btnTierCycle) {
    btnTierCycle.addEventListener("click", function () {
      applyTier((state.bgTier % 3) + 1);
    });
  }

  bindChipGroup("skin-buttons", "data-skin", function (val) {
    state.skinId = val;
  });

  var syncSlider = document.getElementById("sync-slider");
  var syncValue = document.getElementById("sync-value");
  // v8: 손맛 연습실에서 잰 지연 보정이 있으면 그 값으로 시작
  var labOffset = feel.getSavedOffsetMs();
  if (labOffset !== null) {
    state.syncOffsetMs = Math.max(-200, Math.min(300, Math.round(labOffset)));
    syncSlider.value = state.syncOffsetMs;
    syncValue.textContent = (state.syncOffsetMs > 0 ? "+" : "") + state.syncOffsetMs + "ms";
  }
  syncSlider.addEventListener("input", function () {
    state.syncOffsetMs = Number(syncSlider.value);
    syncValue.textContent = (state.syncOffsetMs > 0 ? "+" : "") + state.syncOffsetMs + "ms";
  });

  var btnMute = document.getElementById("btn-mute");
  btnMute.addEventListener("click", function () {
    state.muted = !state.muted;
    audio.setMuted(state.muted);
    btnMute.textContent = state.muted ? "🔇 소리 꺼짐" : "🔊 소리 켜짐";
  });

  document.getElementById("btn-start").addEventListener("click", startGame);
  document.getElementById("btn-quit").addEventListener("click", function () {
    cancelPendingLoad();
    setPhase("title");
  });
  document.getElementById("btn-retry").addEventListener("click", startGame);
  document.getElementById("btn-home").addEventListener("click", function () {
    cancelPendingLoad();
    audio.stopSong();
    setPhase("title");
  });

  document.getElementById("btn-test-reveal").addEventListener("click", function () {
    currentSong = window.Moshan.data.songs[state.songId];
    currentChart = currentSong.buildChart(state.difficulty);
    resetStrokeStates("perfect");
    elTitle.classList.add("hidden");
    setPhase("reveal");
  });

  document.getElementById("btn-test-fail").addEventListener("click", function () {
    state.failStreak = (state.failStreak % 3) + 1;
    setPhase("fail");
  });

  document.getElementById("btn-test-stage").addEventListener("click", function () {
    currentSong = window.Moshan.data.songs[state.songId];
    state.perfectCount = 24;
    state.goodCount = 4;
    state.missCount = 0;
    state.overdrive = true;
    stageJiangshiCount = 5;
    stageAwakeCount = 4;
    setPhase("stage");
  });

  // ── 임시 로컬 음원 테스트 (실음원 채보를 바로 시험) ──
  var localAudioInput = document.getElementById("local-audio-input");
  var btnTestAudio = document.getElementById("btn-test-audio");
  var btnClearAudio = document.getElementById("btn-clear-audio");
  var localAudioName = document.getElementById("local-audio-name");

  function refreshLocalAudioInfo() {
    if (!localAudioName) return;
    var song = window.Moshan.data.songs[state.songId];
    var info = audio.getAudioSourceInfo(state.songId);
    var prefix = song.title + ": ";
    if (info.mode === "custom") {
      localAudioName.textContent = prefix + "🎵 " + info.name + " (" + info.durationSec.toFixed(1) + "s) 재생 준비됨";
    } else if (info.mode === "ai") {
      localAudioName.textContent = prefix + "AI 음원 준비됨 (" + info.durationSec.toFixed(1) + "s)";
    } else if (info.error) {
      localAudioName.textContent = prefix + "⚠ 음원 읽기 실패 (" + info.error + ") → 합성 비트로 재생";
    } else {
      localAudioName.textContent = prefix + "불러온 음원 없음 · 기본 합성 비트로 재생합니다";
    }
    if (btnClearAudio) btnClearAudio.disabled = info.mode !== "custom";
  }

  if (btnTestAudio && localAudioInput) {
    btnTestAudio.addEventListener("click", function () {
      localAudioInput.click();
    });

    localAudioInput.addEventListener("change", function () {
      var file = localAudioInput.files && localAudioInput.files[0];
      if (!file) return;
      var songId = state.songId;
      if (localAudioName) localAudioName.textContent = "⏳ " + file.name + " 디코딩 중...";
      audio.loadCustomAudioFile(songId, file).then(function (buffer) {
        localAudioInput.value = "";
        refreshLocalAudioInfo();
        if (!buffer) return;
        if (state.phase === "playing") {
          showBanner("음원을 바꿨습니다. 다시 그리기를 다시 시작하면 적용됩니다.");
        }
      });
    });
  }

  if (btnClearAudio) {
    btnClearAudio.addEventListener("click", function () {
      audio.clearCustomAudio(state.songId);
      refreshLocalAudioInfo();
    });
  }

  refreshLocalAudioInfo();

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

  input.bind(canvas, {
    getExpectedSegment: function () {
      var active = getActiveNote();
      if (!active || active.failed) return null; // v7: 미스 유지 중인 획은 재입력 대상이 아니다
      var seg = active.segments[active.segIndex];
      if (!seg) return null;
      return {
        dir: seg.dir,
        isLast: active.segIndex === active.segments.length - 1,
        isLong: active.gestureType === "long"
      };
    },
    onSegmentInput: handleSegmentInput,
    // v8: 손맛 다리 방식 — 슬라이드 획은 한 번에 이어 긋고 손 뗀 순간 관문·박자로 판정
    onStrokeStart: feel.enabled ? function (pt) {
      var n = getActiveNote();
      if (n && !n.failed) feel.startStroke(n, pt);
    } : null,
    onStrokeMove: feel.enabled ? function (pt, ts) {
      var n = getActiveNote();
      var passed = feel.moveStroke(pt, ts);
      // 지나간 관문만큼 가이드의 현재 구간을 앞으로(화면 표시용, 판정은 손 뗄 때)
      if (n && !n.failed && feel.strokeNoteId() === n.id) {
        n.segIndex = Math.max(0, Math.min(n.segments.length - 1, passed - 1));
      }
    } : null,
    onStrokeRelease: feel.enabled ? handleStrokeRelease : null,
    onStrokeCancel: feel.enabled ? function () {
      var n = getActiveNote();
      if (n && !n.failed && !n.completed) n.segIndex = 0;
      feel.cancelStroke();
    } : null,
    // v5: 판정은 pointerup 한 곳에서만 일어나므로, 손을 떼는 것 자체는 MISS가 아닙니다.
    // (다단 획은 1구간을 긋고 놓은 뒤 다음 구간을 이어 그리면 됩니다)
    onHoldRelease: function () {},
    onChargeProgress: function () {},
    onFlickLaunch: function (isOverdrive) {
      if (isOverdrive) state.overdrive = true;
      setPhase("launch");
    },
    onTapSkip: function () {}
  });

  // ── v7: 검증·AI 협업용 읽기 전용 디버그 창구 (게임 동작에는 영향 없음) ──
  window.Moshan.debug = {
    getChart: function () {
      return currentChart;
    },
    getActiveNote: function () {
      var n = getActiveNote();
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
      return getScoreRatio();
    },
    getTotals: function () {
      return { score: state.score, maxScore: getMaxScore(), totalSegments: countTotalSegments() };
    },
    getJudge: function () {
      return {
        text: elJudgePop.textContent,
        hidden: elJudgePop.classList.contains("hidden"),
        timer: judgeTimer
      };
    },
    getHudBottom: function () {
      return hudBottomLogical;
    },
    getGaugeState: function () {
      return {
        ratio: gradeRatio,
        tierIndex: gradeTier,
        tierName: GRADE_TIERS[gradeTier].name,
        visible: gradeDrawn,
        flashT: gradeFlashT,
        flashSec: GRADE_FLASH_SEC,
        marks: GRADE_MARKS.slice(),
        tiers: GRADE_TIERS.map(function (d) { return { min: d.min, name: d.name }; }),
        rect: gradeRect ? { x: gradeRect.x, y: gradeRect.y, w: gradeRect.w, h: gradeRect.h } : null,
        hudBottom: hudBottomLogical
      };
    }
  };

  window.requestAnimationFrame(tick);
})();
