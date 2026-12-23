/**
 * 플레이 일시정지 (play.html · battle.html) — ⏸ 버튼 + 오버레이(계속 / 처음부터 / 나가기)
 * - 곡·악기 분리 음원(stems)·클립 소리·엔딩 영상 소리는 전부 같은 오디오 시계(AudioContext)에 예약돼 있다.
 *   그래서 시계 자체를 멈추면(actx.suspend) 모두 그 자리에서 멈추고, 다시 켜면(resume) 정확히 이어진다.
 *   곡 시간 = actx.currentTime − songStart 라 멈춘 동안 시간이 흐르지 않아 판정·노트가 어긋나지 않는다.
 * - 화면의 <video>(댄스 클립·배경 네온 영상·엔딩 영상)는 따로 멈췄다가, 멈출 때 재생 중이던 것만 다시 튼다.
 * - 앱을 내리거나 화면이 꺼지면(visibilitychange) 자동으로 일시정지 (예전엔 곡이 끝나 버렸음)
 * 필요: stage_main.js 의 S.play (mode · setMode · ctx · restart · quit)
 */
(function () {
  var L = window.GangsiLab, S = L && L.stage;
  if (!S || !S.play) return;
  var P = S.play, ov = null, wasPlaying = [], busy = false;

  var css = document.createElement("style");
  css.textContent =
    "#btn-pause{margin-left:4px}" +
    "#pause-ov{position:fixed;inset:0;z-index:8000;display:flex;align-items:center;justify-content:center;background:rgba(8,6,12,.72);" +
    "backdrop-filter:blur(3px);-webkit-backdrop-filter:blur(3px)}" +
    "#pause-ov.hidden{display:none}" +
    "#pause-ov .pz{display:flex;flex-direction:column;gap:12px;min-width:220px;padding:22px 22px 18px;border-radius:14px;" +
    "background:#1b1520;border:2px solid #8c7444;box-shadow:0 10px 40px rgba(0,0,0,.6);text-align:center}" +
    "#pause-ov h2{margin:0 0 4px;color:#f6e2b0;font-size:22px;letter-spacing:2px}" +
    "#pause-ov button{font:700 17px sans-serif;padding:12px 14px;border-radius:10px;border:0;color:#fff;background:#3a3142}" +
    "#pause-ov button.go{background:#c62b22}" +
    "#pause-ov small{color:#a99c86;font-size:12px}";
  document.head.appendChild(css);

  function build() {
    if (ov) return;
    ov = document.createElement("div");
    ov.id = "pause-ov";
    ov.className = "hidden";
    ov.innerHTML = '<div class="pz"><h2>⏸ 일시정지</h2>' +
      '<button type="button" class="go" data-a="resume">▶ 계속하기</button>' +
      '<button type="button" data-a="restart">↺ 처음부터</button>' +
      '<button type="button" data-a="quit">✕ 나가기</button>' +
      "<small>계속하면 멈춘 자리에서 이어져요</small></div>";
    ov.addEventListener("click", function (e) {
      var b = e.target.closest("button");
      if (b) act(b.getAttribute("data-a"));
    });
    document.body.appendChild(ov);
  }

  function videos() { return Array.prototype.slice.call(document.querySelectorAll("video")); }

  function pause() {
    if (P.mode() !== "playing") return;
    var actx = P.ctx();
    P.setMode("paused"); // 진행(update)·입력이 멈춘다 — 그리는 중이던 획은 취소
    if (actx && actx.state === "running") try { actx.suspend(); } catch (e) {}
    wasPlaying = videos().filter(function (v) { return !v.paused; });
    wasPlaying.forEach(function (v) { try { v.pause(); } catch (e) {} });
    build();
    ov.classList.remove("hidden");
  }

  function wake() {
    var actx = P.ctx();
    return actx && actx.state !== "running" ? actx.resume().catch(function () {}) : Promise.resolve();
  }

  function act(a) {
    if (busy || P.mode() !== "paused") return;
    busy = true;
    ov.classList.add("hidden");
    wake().then(function () {
      busy = false;
      if (a === "resume") {
        P.setMode("playing");
        wasPlaying.forEach(function (v) { try { var pr = v.play(); if (pr && pr.catch) pr.catch(function () {}); } catch (e) {} });
      } else if (a === "restart") {
        P.setMode("title");
        P.restart();
      } else {
        P.quit("나갔어요. 다시 시작할 수 있어요");
      }
      wasPlaying = [];
    });
  }

  // ⏸ 버튼: ✕(나가기) 바로 옆. ✕ 는 지금처럼 바로 나가기
  var quitBtn = document.getElementById("btn-quit");
  if (quitBtn) {
    var btn = document.createElement("button");
    btn.id = "btn-pause";
    btn.type = "button";
    btn.className = "mini-btn";
    btn.setAttribute("aria-label", "일시정지");
    btn.textContent = "⏸";
    btn.addEventListener("click", pause);
    quitBtn.parentNode.insertBefore(btn, quitBtn.nextSibling);
  }

  document.addEventListener("visibilitychange", function () { if (document.hidden) pause(); });
  window.addEventListener("pagehide", pause);

  S.pause = { pause: pause, act: act, isPaused: function () { return P.mode() === "paused"; } };
})();
