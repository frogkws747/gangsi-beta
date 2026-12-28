/**
 * 연주 시작 화면 (stage_start) — play.html. 결과 화면(stage_result.js · css/stage_result.css)과 같은 틀
 * - 태극 안에 노래 그림(+ 지금까지의 최고 등급), 일곱 줄 판에 빠르기 · 길이 · 원반이 나오는 법 · 최고 기록
 * - 싱크 보정(stage_tap.js)과 손 바꾸기 단추는 한 칸에 모음. 모양은 css/stage_start.css
 * stage_play.js 다음(맨 뒤)에 불러온다.
 */
(function () {
  var L = window.GangsiLab, S = L.stage, song = S.SONG;
  var box = document.getElementById("start-screen"), fit = document.getElementById("st-fit");
  if (!box || !fit || !S.fitBox) return;
  function $(id) { return document.getElementById(id); }

  // 제목: 틀보다 길면 글씨를 줄임
  var title = document.createElement("span");
  title.textContent = song.title;
  $("song-title").textContent = ""; $("song-title").appendChild(title);
  function fitAll() {
    if (box.classList.contains("hidden")) return;
    S.fitBox(box, fit);
    title.style.fontSize = "";
    var k = $("song-title").clientWidth * 0.84 / title.offsetWidth;
    if (k < 1) title.style.fontSize = (parseFloat(getComputedStyle(title).fontSize) * k).toFixed(2) + "px";
  }

  if (song.cover) $("st-pic").style.backgroundImage = 'url("' + song.cover + '")';
  $("st-diff").textContent = (S.DIFF_NAME && S.DIFF_NAME[S.DIFF]) || "NORMAL";

  function fill() {
    var rec = L.records && L.records.list().filter(function (r) { return r.id === song.id; })[0];
    var bpm = Math.round(song.bpm) + " BPM", len = "약 " + Math.max(1, Math.round(song.endSec / 60)) + "분";
    var how = !S.disc ? [["방식", "붓 긋기"]] : song.discHow ? song.discHow.map(function (t, i) { return [i + 1 + (song.discHow.length === 2 && i ? "페이즈부터" : "페이즈"), t]; }) : [["1페이즈", "2박마다 원반 하나"], ["2페이즈부터", "박자마다 원반"]];
    var rows = (how.length > 2 ? [["빠르기 · 길이", bpm + " · " + len]] : [["빠르기", bpm], ["길이", len]]).concat(how);
    if (S.disc) rows.push(["5콤보부터", "빨강 · 금색 보너스 원반"]);
    rows = rows.slice(0, 5).map(function (r, i) { return S.panelRow(i, r[0], r[1], "txt"); });
    rows.push(S.panelRow(5, "최고 기록", rec ? rec.bestAcc + "%" : "첫 플레이!", "score" + (rec ? "" : " first")), S.panelRow(6, "플레이 횟수", rec ? rec.plays + "회" : "아직 없음", "txt"));
    $("st-panel").innerHTML = rows.join("");
    $("st-rank").classList.toggle("hidden", !rec);
    if (rec) { $("st-rank").src = "./assets/ui/res_" + rec.bestRank.toLowerCase() + ".webp?v=1"; $("st-rank").alt = "최고 " + rec.bestRank + " 등급"; }
  }

  // 마을 라이벌전 · 정화의 부적으로 들어온 경우의 한마디
  var from = new URLSearchParams(window.location.search).get("from");
  var note = from === "village" ? "백도사와 한 판!" : from === "pet" ? "정화의 부적 — 끝까지 그리면 미련이 풀려요" : "";
  $("st-note").textContent = note; $("st-note").classList.toggle("hidden", !note);

  function tools() { var sync = $("sync-row"); if (sync) $("st-tools").appendChild(sync); fitAll(); } // 싱크 줄은 문서를 다 읽은 뒤에 생김
  if ($("sync-row")) tools(); else document.addEventListener("DOMContentLoaded", tools);
  $("btn-hand").addEventListener("click", function () { setTimeout(fitAll, 0); });

  fill(); fitAll();
  window.addEventListener("resize", fitAll);
  window.addEventListener("load", fitAll);
  if (document.fonts && document.fonts.ready) { document.fonts.ready.then(fitAll); document.fonts.addEventListener("loadingdone", fitAll); }
  // 연주하다 나와서 다시 보일 때: 그사이 바뀐 기록 · 화면 크기 반영
  var seen = true;
  new MutationObserver(function () {
    var now = !box.classList.contains("hidden");
    if (now && !seen) { fill(); fitAll(); }
    seen = now;
  }).observe(box, { attributes: true, attributeFilter: ["class"] });
})();
