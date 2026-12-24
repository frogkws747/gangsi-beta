/**
 * 플레이 화면 배치 (stage layout v1)
 * - 세로 화면: 위 반 = 뮤직비디오(강시·배경 영상 / 배틀은 전장), 아래 반 = 부적판
 * - 가로 화면: 반은 춤추는 강시, 반은 부적판. 기본은 오른손 = 그리는 쪽이 오른쪽
 * - 왼손잡이: ⇄ 버튼 하나로 좌우를 바꾸고, 다음에 와도 그대로 기억 (localStorage)
 * - 부적판 좌표(획·판정)는 그대로 두고, 그릴 때·터치 받을 때의 위치·크기만 바꾼다
 */
(function () {
  var L = window.GangsiLab;
  var S = L.stage;
  var KEY = "gangsi_hand_v1";
  var hand = "right";
  try {
    if (window.localStorage.getItem(KEY) === "left") hand = "left";
  } catch (e) {}

  // 노치·둥근 모서리만큼 비워 둘 폭 (CSS env 값을 한 번 재서 씀)
  var probe = document.createElement("div");
  probe.style.cssText = "position:fixed;visibility:hidden;pointer-events:none;top:0;left:0;" +
    "padding-left:env(safe-area-inset-left);padding-right:env(safe-area-inset-right);";
  document.body.appendChild(probe);
  function insets() {
    var cs = window.getComputedStyle(probe);
    return { l: parseFloat(cs.paddingLeft) || 0, r: parseFloat(cs.paddingRight) || 0 };
  }

  var listeners = [];
  function applyBodyClass(land) {
    var b = document.body.classList;
    b.toggle("land", land);
    b.toggle("split", !land);
    b.toggle("draw-left", land && hand === "left");
    var lbl = hand === "left" ? "✋ 왼손: 부적판 왼쪽" : "✋ 오른손: 부적판 오른쪽";
    var btn = document.getElementById("btn-hand");
    if (btn) btn.textContent = btn.dataset.short ? (hand === "left" ? "✋ 왼손 ↔" : "✋ 오른손 ↔") : lbl + "  ↔ 바꾸기";
  }

  S.layout = {
    hand: function () { return hand; },

    toggleHand: function () {
      hand = hand === "left" ? "right" : "left";
      try { window.localStorage.setItem(KEY, hand); } catch (e) {}
      listeners.forEach(function (fn) { fn(hand); });
    },

    onChange: function (fn) { listeners.push(fn); },

    /**
     * 화면 크기 → 배치.
     * paperDY: 부적판 좌표를 화면 쪽으로 옮기는 양, dance: 강시 영상 자리(화면 px)
     * popY(세로용 y, 가로용 부적판 y): 판정 글씨 자리
     */
    compute: function (viewW, viewH) {
      var land = viewW > viewH * 1.15;
      applyBodyClass(land);
      if (!land) {
        // 세로: 위 반 = 영상(또는 전장), 아래 반 = 부적판. 부적판은 가로와 같은 범위(세로 170~700)를 아래 칸에 꽉 맞춤
        var split = Math.round(viewH * (S.layout.portraitShare || 0.5));
        var bh = viewH - split, PT = 170, PH = 530;
        var sp = Math.min(viewW / L.BOARD_W, bh / PH);
        document.body.style.setProperty("--split", split + "px");
        if (L.fire) L.fire.textTY = (split * 0.8 - (split + (bh - PH * sp) / 2)) / sp; // 판정 글씨는 위 영상 칸 아래쪽에
        return {
          land: false, split: true, scale: sp, paperDY: -PT,
          offX: (viewW - L.BOARD_W * sp) / 2, offY: split + (bh - PH * sp) / 2,
          dance: { x: 0, w: viewW, h: split },
          popY: function (portraitY, landY) { return landY - PT; }
        };
      }
      if (L.fire) L.fire.textTY = null;
      var ins = insets();
      // 강시(무대) 쪽 몫: 기본 반반, 배틀은 전장 60% (S.layout.fieldShare)
      var fw = Math.round(viewW * (S.layout.fieldShare || 0.5));
      var hw = viewW - fw;
      document.body.style.setProperty("--hand", (hw / viewW * 100).toFixed(2) + "%");
      document.body.style.setProperty("--field", (fw / viewW * 100).toFixed(2) + "%");
      var left = hand === "left";
      // 그리는 쪽 칸 (노치 쪽 여백은 빼고)
      var dx0 = left ? ins.l : fw;
      var dw = hw - (left ? ins.l : ins.r);
      // 보여 줄 부적판 범위: 가로 0~540, 세로 170~700 (안내 글씨 + 부적)
      var TOP = 170, H = 530;
      var s = Math.min(dw / L.BOARD_W, viewH / H);
      var paperDY = -TOP;
      return {
        land: true, scale: s, paperDY: paperDY,
        offX: dx0 + (dw - L.BOARD_W * s) / 2, offY: (viewH - H * s) / 2,
        dance: { x: left ? hw : 0, w: fw },
        popY: function (portraitY, landY) { return landY + paperDY; }
      };
    }
  };

  // 시작 화면의 손 바꾸기 버튼
  var btn = document.getElementById("btn-hand");
  if (btn) btn.addEventListener("click", function () { S.layout.toggleHand(); });

  // 가로로 꽉 차게: 시작 버튼을 누를 때 안드로이드에서는 전체 화면 + 가로 고정을 시도 (아이폰은 무시됨)
  S.layout.goLandscape = function () {
    var el = document.documentElement;
    if (!el.requestFullscreen || document.fullscreenElement) return;
    if (window.innerWidth > window.innerHeight) return; // 이미 가로면 건드리지 않음
    try {
      el.requestFullscreen().then(function () {
        if (screen.orientation && screen.orientation.lock) return screen.orientation.lock("landscape");
      }).catch(function () {});
    } catch (e) {}
  };

  // 게임에서 다른 화면(마을 등)으로 넘어갈 때 가로 전체화면이었으면 표시 → 마을에서 첫 터치에 다시 가로로 (village_land.js)
  //   (페이지를 옮기면 브라우저가 전체화면 · 가로 고정을 무조건 풀어서)
  addEventListener("pagehide", function () {
    try { if ((document.fullscreenElement || document.webkitFullscreenElement) && window.innerWidth > window.innerHeight) sessionStorage.setItem("gangsi.keepLand", "1"); } catch (e) {}
  });

  // ---------- 전체화면 전환 버튼 (게임 화면 위 줄 + 시작 화면) ----------
  function fsEl() { return document.fullscreenElement || document.webkitFullscreenElement; }
  function toast(msg) {
    var t = document.createElement("div");
    t.textContent = msg;
    t.style.cssText = "position:fixed;left:50%;top:18%;transform:translateX(-50%);z-index:80;padding:10px 14px;border-radius:12px;" +
      "background:rgba(20,12,6,0.9);color:#ffe6a8;font:700 14px sans-serif;text-align:center;max-width:86vw;pointer-events:none;";
    document.body.appendChild(t);
    setTimeout(function () { t.remove(); }, 2600);
  }
  S.layout.toggleFull = function () {
    var el = document.documentElement;
    try {
      if (fsEl()) (document.exitFullscreen || document.webkitExitFullscreen).call(document);
      else if (el.requestFullscreen) el.requestFullscreen().catch(function () { toast("이 브라우저는 전체화면을 막았어요"); });
      else if (el.webkitRequestFullscreen) el.webkitRequestFullscreen();
      else toast("아이폰은 공유 → '홈 화면에 추가'로 열면 전체화면이 돼요");
    } catch (e) { toast("전체화면으로 바꾸지 못했어요"); }
  };
  function fsButtons() {
    var mk = function (cls) {
      var b = document.createElement("button");
      b.type = "button";
      b.className = cls;
      b.setAttribute("aria-label", "전체화면");
      b.addEventListener("click", function (e) { e.stopPropagation(); S.layout.toggleFull(); });
      return b;
    };
    var swap = document.getElementById("btn-swap");
    var hudBtn = mk("mini-btn fs-btn");
    hudBtn.style.cssText = "font-size:18px;margin-left:6px;";
    if (swap && swap.parentNode) swap.parentNode.insertBefore(hudBtn, swap.nextSibling);
    var startBtn = mk("fs-btn fs-float");
    startBtn.style.cssText = "position:fixed;top:10px;right:10px;z-index:30;width:44px;height:44px;border-radius:12px;border:1px solid rgba(255,230,168,0.4);" +
      "background:rgba(20,12,6,0.6);color:#ffe6a8;font-size:20px;cursor:pointer;";
    document.body.appendChild(startBtn);
    function sync() {
      var on = !!fsEl();
      // 글꼴에 없는 기호(🗗 ⛶)는 폰에서 네모로 나와서, 그림(SVG)으로 그림: 켜짐 = 안쪽으로 모인 귀퉁이, 꺼짐 = 바깥 귀퉁이
      var d = on ? "M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5" : "M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5";
      hudBtn.innerHTML = startBtn.innerHTML = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" style="vertical-align:middle"><path d="' + d + '"/></svg>';
      var hud = document.getElementById("hud");
      startBtn.style.display = hud && !hud.classList.contains("hidden") ? "none" : "block"; // 게임 중엔 위 줄 버튼만
    }
    document.addEventListener("fullscreenchange", sync);
    document.addEventListener("webkitfullscreenchange", sync);
    setInterval(sync, 500);
    sync();
  }
  if (document.body) fsButtons();
  else document.addEventListener("DOMContentLoaded", fsButtons);
})();
