/**
 * 플레이 결과 화면 (stage_result) — play.html
 * - stage_main.js 의 finish() 가 S.showResult(기록) 을 부르면 등급 · 기록 판 · 페이즈 막대를 채움
 * - S.fitBox(화면, 틀): 시작 화면(stage_start.js)도 같이 씀. S.fitResult() = 결과 화면에. 세로든 가로든 스크롤 없이 한 화면에 다 들어오도록 눈금 크기(--u)를 정함
 *   (너비에 맞춰 본 다음, 높이가 넘치면 넘친 만큼 통째로 줄임. 보상이 더 붙어도 같은 방식)
 * - 모양은 css/stage_result.css, 그림은 assets/ui/res_*.webp. stage_main.js 다음에 불러온다
 */
(function () {
  var S = window.GangsiLab.stage;
  var box = document.getElementById("result-screen"), fit = document.getElementById("rz-fit");
  if (!box || !fit) return;
  function $(id) { return document.getElementById(id); }

  // 판 그림(높이 632)에 그어진 일곱 칸의 가운데
  var ROW_Y = [106, 180, 247, 314, 381, 462, 552];
  var COLOR = { PERFECT: "#8ff5f0", GREAT: "#6db8ff", GOOD: "#ffb14a", MISS: "#ff6672" };

  var row = S.panelRow = function (i, name, val, cls) {
    var c = COLOR[name] ? ' style="color:' + COLOR[name] + '"' : "";
    return '<div class="rz-row ' + (cls || "") + '" style="top:' + (ROW_Y[i] / 6.32).toFixed(2) + '%"><span' + c + ">" + name + "</span><b" + c + ">" + val + "</b></div>";
  };

  // r = { rank, acc, counts, combo, avg(평균 박자 차이 ms), stats(페이즈마다 { sum, total }) }
  S.showResult = function (r) {
    var act = S.disc ? "눌러요" : "떼요", time = (r.avg > 0 ? "+" : "") + r.avg + "ms " + (Math.abs(r.avg) <= 15 ? "딱 좋아요" : (r.avg > 0 ? "늦게 " : "빨리 ") + act);
    var score = S.disc ? S.disc.rows()[0][1] : null;
    var phases = [1, 2, 3].filter(function (n) { return r.stats[n] && r.stats[n].total; }).map(function (n) { return [n, Math.round(r.stats[n].sum / r.stats[n].total * 100)]; });
    S.resultTitle($("result-title").textContent);
    $("rz-rank").innerHTML = '<img src="./assets/ui/res_' + r.rank.toLowerCase() + '.webp?v=1" alt="' + r.rank + ' 등급">';
    $("rz-acc").textContent = "정확도 " + r.acc + "% (" + r.rank + ")";
    var h = ["PERFECT", "GREAT", "GOOD", "MISS"].map(function (k, i) { return row(i, k, r.counts[k]); }).join("");
    h += row(4, "최고 콤보", r.combo) + (score == null ? row(5, "정확도", r.acc + "%", "score") : row(5, "점수", score, "score")) + row(6, "평균 박자 차이", time, "time");
    $("result-body").innerHTML = h;
    $("rz-phase").innerHTML = phases.map(function (p) { return '<div class="rz-ph"><span>' + p[0] + '페이즈 정확도</span><i style="--w:' + p[1] + '%"></i><b>' + p[1] + "%</b></div>"; }).join("");
    $("rz-phase").style.display = phases.length ? "" : "none";
    $("rz-extra").innerHTML = "";
  };
  S.resultTitle = function (t) { var s = document.createElement("span"); s.textContent = t; s.className = t.length > 7 ? "long" : ""; $("result-title").textContent = ""; $("result-title").appendChild(s); };

  // 한 배치를 재어 봄 → 다 들어가는 눈금 크기
  function measure(fit, land, tight, pad, w, h) {
    fit.classList.toggle("land", land); fit.classList.toggle("tight", tight); fit.style.setProperty("--pad", pad + "px");
    var u = w / (land ? 892 : 400); fit.style.setProperty("--u", u + "px");
    for (var i = 0; i < 4 && fit.offsetHeight > h; i++) { u *= Math.max(0.5, h / fit.offsetHeight) * 0.998; fit.style.setProperty("--u", u + "px"); }
    return u;
  }
  S.fitBox = function (box, fit) {
    if (box.classList.contains("hidden")) return;
    var cs = getComputedStyle(box), w = box.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight), h = box.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom);
    // 세로 · 가로 배치 가운데 글씨가 더 크게 나오는 쪽. 세로에서 높이가 모자라면 태극을 조금 줄여(tight) 글씨를 키움
    var a = measure(fit, false, false, 0, w, h), t = a < w / 400 * 0.96 ? measure(fit, false, true, 0, w, h) : 0, b = measure(fit, true, false, 0, w, h);
    if (b >= Math.max(a, t)) {
      var fs = document.querySelector(".fs-float"), top = fs && fs.offsetWidth ? fs.getBoundingClientRect().bottom + 6 : 0; // 전체화면 단추에 가리지 않게
      if (fit.querySelector(".rz-side").getBoundingClientRect().top < top) measure(fit, true, false, top - parseFloat(cs.paddingTop), w, h);
    } else if (t > a) measure(fit, false, true, 0, w, h); else measure(fit, false, false, 0, w, h);
  };
  S.fitResult = function () { S.fitBox(box, fit); };
  window.addEventListener("resize", S.fitResult);
  if (document.fonts && document.fonts.ready) document.fonts.addEventListener("loadingdone", S.fitResult);

  // 그림 · 글씨체는 노래하는 동안 미리 받아 둠 (결과가 뜰 때 늦게 나타나지 않게)
  var warm = false;
  $("btn-start").addEventListener("click", function () {
    if (warm) return; warm = true;
    setTimeout(function () {
      ["bg", "taeguk", "panel", "box", "note", "title", "s", "a", "b", "c", "d"].forEach(function (n) { new Image().src = "./assets/ui/res_" + n + ".webp?v=1"; });
      if (document.fonts && document.fonts.load) document.fonts.load('40px "EastSeaDokdo"', "완주").catch(function () {});
    }, 6000);
  });
})();
