/**
 * 예전 부적 모드 · 제목 화면 버튼 (곡·난이도·부적 등급·스킨·싱크·소리·시작/다시/처음으로·테스트 버튼)
 * app.js 에서 나눈 파일 — 기능은 그대로. app.js 다음에 불러온다 (window.Moshan.app 창구 사용).
 */
(function () {
  var A = window.Moshan.app;
  if (!A) return;
  var state = window.Moshan.state;
  var cfg = window.Moshan.config;
  var audio = window.Moshan.engine.audio;
  var talismanRenderer = window.Moshan.engine.talismanRenderer;
  var feel = window.Moshan.engine.feel;
  var elTitle = document.getElementById("title-screen");
  var elDiffDesc = document.getElementById("diff-desc");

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
    A.selectSong(val);
    A.refreshLocalAudioInfo();
  });

  bindChipGroup("diff-buttons", "data-diff", function (val) {
    state.difficulty = val;
    A.rebuildChart();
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
    A.setChipActive("tier-buttons", "data-tier", String(t));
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

  document.getElementById("btn-start").addEventListener("click", function () { A.startGame(); });
  document.getElementById("btn-quit").addEventListener("click", function () {
    A.cancelPendingLoad();
    A.setPhase("title");
  });
  document.getElementById("btn-retry").addEventListener("click", function () { A.startGame(); });
  document.getElementById("btn-home").addEventListener("click", function () {
    A.cancelPendingLoad();
    audio.stopSong();
    A.setPhase("title");
  });

  document.getElementById("btn-test-reveal").addEventListener("click", function () {
    A.rebuildChart();
    A.resetStrokeStates("perfect");
    elTitle.classList.add("hidden");
    A.setPhase("reveal");
  });

  document.getElementById("btn-test-fail").addEventListener("click", function () {
    state.failStreak = (state.failStreak % 3) + 1;
    A.setPhase("fail");
  });

  document.getElementById("btn-test-stage").addEventListener("click", function () {
    A.syncSong();
    state.perfectCount = 24;
    state.goodCount = 4;
    state.missCount = 0;
    state.overdrive = true;
    A.setStageCounts(5, 4);
    A.setPhase("stage");
  });
})();
