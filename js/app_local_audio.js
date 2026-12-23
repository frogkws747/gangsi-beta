/**
 * 예전 부적 모드 · 임시 로컬 음원 테스트 (실음원 채보를 바로 시험)
 * app.js 에서 나눈 파일 — 기능은 그대로. app.js 다음, app_title.js 앞에 불러온다.
 */
(function () {
  var A = window.Moshan.app;
  if (!A) return;
  var state = window.Moshan.state;
  var audio = window.Moshan.engine.audio;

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
          A.showBanner("음원을 바꿨습니다. 다시 그리기를 다시 시작하면 적용됩니다.");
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

  A.refreshLocalAudioInfo = refreshLocalAudioInfo; // app.js · app_title.js 가 부른다
})();
