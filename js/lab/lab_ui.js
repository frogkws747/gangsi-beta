/**
 * 손맛 실험실 — 화면 UI (lab v1)
 * BPM·시작 버튼, 연습 획 선택, 접이식 슬라이더 패널, 설정 복사, 지연 보정 도우미 버튼
 */
(function () {
  var L = window.GangsiLab;

  var SLIDERS = [
    { key: "perfectMs", label: "PERFECT 판정 폭", min: 20, max: 150, step: 5, unit: "ms", pre: "±" },
    { key: "greatMs", label: "GREAT 판정 폭", min: 40, max: 250, step: 5, unit: "ms", pre: "±" },
    { key: "goodMs", label: "GOOD 판정 폭", min: 60, max: 350, step: 5, unit: "ms", pre: "±" },
    { key: "offsetMs", label: "지연 보정 (+면 내가 늦게 누름)", min: -200, max: 300, step: 1, unit: "ms", signed: true },
    { key: "gateRadius", label: "관문 크기 (반지름)", min: 16, max: 70, step: 1, unit: "px" },
    { key: "cornerMult", label: "꺾임 관문 배율", min: 1, max: 2.5, step: 0.1, unit: "배", fixed: 1 },
    { key: "hitstopMs", label: "히트스톱 길이", min: 0, max: 150, step: 5, unit: "ms" },
    { key: "shakePx", label: "흔들림 세기", min: 0, max: 20, step: 1, unit: "px" },
    { key: "particles", label: "먹물 파티클 양", min: 0, max: 60, step: 1, unit: "개" }
  ];

  var inputs = {};
  var labels = {};
  var hooks = { onStrokeChange: null, onBpmChange: null, onToggleMetronome: null, onCalibrate: null };

  function $(id) {
    return document.getElementById(id);
  }

  function fmt(spec, v) {
    var n = spec.fixed ? Number(v).toFixed(spec.fixed) : String(Math.round(v));
    if (spec.signed && v > 0) n = "+" + n;
    return (spec.pre || "") + n + spec.unit;
  }

  // PERFECT ≤ GREAT ≤ GOOD 순서가 뒤집히지 않게 맞춘다
  function keepOrder(changed) {
    var s = L.settings;
    if (changed === "perfectMs") {
      if (s.greatMs < s.perfectMs) s.greatMs = s.perfectMs;
      if (s.goodMs < s.greatMs) s.goodMs = s.greatMs;
    } else if (changed === "greatMs") {
      if (s.perfectMs > s.greatMs) s.perfectMs = s.greatMs;
      if (s.goodMs < s.greatMs) s.goodMs = s.greatMs;
    } else if (changed === "goodMs") {
      if (s.greatMs > s.goodMs) s.greatMs = s.goodMs;
      if (s.perfectMs > s.greatMs) s.perfectMs = s.greatMs;
    }
  }

  function buildSliders() {
    var box = $("slider-list");
    box.innerHTML = "";
    SLIDERS.forEach(function (spec) {
      var row = document.createElement("div");
      row.className = "slider-row";
      var head = document.createElement("div");
      head.className = "slider-head";
      var name = document.createElement("span");
      name.textContent = spec.label;
      var val = document.createElement("b");
      head.appendChild(name);
      head.appendChild(val);
      var inp = document.createElement("input");
      inp.type = "range";
      inp.min = spec.min;
      inp.max = spec.max;
      inp.step = spec.step;
      inp.addEventListener("input", function () {
        L.settings[spec.key] = Number(inp.value);
        keepOrder(spec.key);
        L.saveSettings();
        refresh();
      });
      row.appendChild(head);
      row.appendChild(inp);
      box.appendChild(row);
      inputs[spec.key] = inp;
      labels[spec.key] = val;
    });

    // 진동 on/off
    var vib = $("chk-vibrate");
    vib.addEventListener("change", function () {
      L.settings.vibrate = vib.checked;
      L.saveSettings();
      if (vib.checked) L.ui.vibrate(30);
    });
    if (!("vibrate" in navigator)) $("vibrate-note").textContent = "(이 기기는 진동 미지원 — 자동으로 건너뜀)";

    // 획별 박자 수
    var beatBox = $("beat-list");
    beatBox.innerHTML = "";
    L.STROKE_ORDER.forEach(function (id) {
      var row = document.createElement("label");
      row.className = "beat-row";
      var name = document.createElement("span");
      name.textContent = L.STROKES[id].label;
      var sel = document.createElement("select");
      [1, 2, 3, 4].forEach(function (b) {
        var o = document.createElement("option");
        o.value = b;
        o.textContent = b + "박";
        sel.appendChild(o);
      });
      sel.id = "beats-" + id;
      sel.addEventListener("change", function () {
        L.settings.strokeBeats[id] = Number(sel.value);
        L.saveSettings();
        refresh();
      });
      row.appendChild(name);
      row.appendChild(sel);
      beatBox.appendChild(row);
    });
  }

  function refresh() {
    var s = L.settings;
    SLIDERS.forEach(function (spec) {
      inputs[spec.key].value = s[spec.key];
      labels[spec.key].textContent = fmt(spec, s[spec.key]);
    });
    $("chk-vibrate").checked = !!s.vibrate;
    L.STROKE_ORDER.forEach(function (id) {
      $("beats-" + id).value = s.strokeBeats[id];
    });
    $("sel-bpm").value = s.bpm;
  }

  function buildTop() {
    var sel = $("sel-bpm");
    for (var b = 70; b <= 140; b += 5) {
      var o = document.createElement("option");
      o.value = b;
      o.textContent = b + " BPM";
      sel.appendChild(o);
    }
    sel.addEventListener("change", function () {
      L.settings.bpm = Number(sel.value);
      L.saveSettings();
      if (hooks.onBpmChange) hooks.onBpmChange(L.settings.bpm);
    });
    $("btn-metro").addEventListener("click", function () {
      if (hooks.onToggleMetronome) hooks.onToggleMetronome();
    });

    var row = $("stroke-row");
    L.STROKE_ORDER.forEach(function (id, i) {
      var btn = document.createElement("button");
      btn.className = "stroke-btn" + (i === 0 ? " active" : "");
      btn.dataset.id = id;
      btn.textContent = L.STROKES[id].short;
      btn.addEventListener("click", function () {
        var all = row.querySelectorAll(".stroke-btn");
        for (var k = 0; k < all.length; k++) all[k].classList.remove("active");
        btn.classList.add("active");
        if (hooks.onStrokeChange) hooks.onStrokeChange(id);
      });
      row.appendChild(btn);
    });
  }

  function copyText(text) {
    function fallback() {
      var ta = document.createElement("textarea");
      ta.value = text;
      ta.setAttribute("readonly", "");
      ta.style.position = "fixed";
      ta.style.top = "-1000px";
      document.body.appendChild(ta);
      ta.select();
      var ok = false;
      try {
        ok = document.execCommand("copy");
      } catch (e) {}
      document.body.removeChild(ta);
      return ok;
    }
    if (navigator.clipboard && window.isSecureContext) {
      return navigator.clipboard.writeText(text).then(function () { return true; }, function () { return fallback(); });
    }
    return Promise.resolve(fallback());
  }

  function buildPanel() {
    $("btn-panel").addEventListener("click", function () {
      var p = $("panel");
      var open = p.classList.toggle("open");
      $("btn-panel").textContent = open ? "▼ 조절 패널 닫기" : "⚙ 조절 패널 열기";
    });
    $("btn-copy").addEventListener("click", function () {
      var json = JSON.stringify(L.exportSettings(), null, 2);
      $("copy-box").value = json;
      copyText(json).then(function (ok) {
        L.ui.toast(ok ? "설정 JSON 복사 완료!" : "자동 복사가 막혔어요. 아래 칸을 길게 눌러 복사하세요.");
      });
    });
    $("btn-reset").addEventListener("click", function () {
      L.resetSettings();
      refresh();
      if (hooks.onBpmChange) hooks.onBpmChange(L.settings.bpm);
      L.ui.toast("기본값으로 되돌렸어요");
    });
    $("btn-calib").addEventListener("click", function () {
      if (hooks.onCalibrate) hooks.onCalibrate();
    });
  }

  var toastTimer = null;

  L.ui = {
    init: function (h) {
      hooks = Object.assign(hooks, h || {});
      buildTop();
      buildSliders();
      buildPanel();
      refresh();
    },
    refresh: refresh,
    setMetroLabel: function (running) {
      var b = $("btn-metro");
      b.textContent = running ? "■ 멈춤" : "▶ 시작";
      b.classList.toggle("running", running);
    },
    setCalibLabel: function (active) {
      $("btn-calib").textContent = active ? "✕ 측정 취소" : "🎯 지연 보정 측정 (8번 톡톡)";
    },
    toast: function (msg) {
      var el = $("toast");
      el.textContent = msg;
      el.classList.add("show");
      if (toastTimer) clearTimeout(toastTimer);
      toastTimer = setTimeout(function () { el.classList.remove("show"); }, 2200);
    },
    // 안드로이드 진동. 미지원 기기·꺼짐이면 조용히 건너뜀
    vibrate: function (pattern) {
      if (!L.settings.vibrate) return;
      try {
        if (navigator.vibrate) navigator.vibrate(pattern);
      } catch (e) {}
    },
    // 박자마다 위쪽 UI 가 살짝 통통
    bounce: function (amount) {
      var el = $("topbar");
      if (el) el.style.transform = "scale(" + (1 + 0.025 * amount).toFixed(4) + ")";
    }
  };
})();
