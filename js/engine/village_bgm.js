/**
 * 마을 배경음 (village_bgm) — 마을을 돌아다니는 동안 8비트 곡 (js/data/village_tunes.js · chip_synth.js)
 * - 밤 = 「모산리의 밤」 · 모산읍 시내 · 도심 · 상업지구 = 「모산읍 장날」 · 그 밖 = 「모산리의 낮」. 곡이 바뀔 때만 스르르 갈아탐
 * - 이야기할 때는 작게, 컷신 노래 · 곡 고르기 미리듣기가 나올 때는 비켜 줌. 다른 앱으로 가면 멈춤
 * - 노래 · 전투를 하고 돌아오면 듣던 데서 이어짐 (sessionStorage). 폰은 화면을 한 번 만져야 소리가 남
 * 크기: 설정의 「배경음 크기」 (main_bgm.js 의 bgmLevel)
 */
(function () {
  var M = window.Moshan, T = window.GangsiTunes, ui = document.getElementById("village-ui");
  if (!M || !M.engine || !T || !window.GangsiChip || !ui || !M.engine.bgmLevel) return;
  var A = M.engine.audio, VOL = 0.42, TOWN = { mosanTown: 1, mosanCity: 1, mosanShop: 1 }, SKEY = "gangsi.bgm.at";
  var ctx = null, gain = null, pl = null, id = "", vol = -1, left = {};
  try { left = JSON.parse(sessionStorage.getItem(SKEY) || "{}") || {}; } catch (e) {}

  function tune() {
    var info = M.engine.mapRenderer.getInfo(), MT = M.engine.mapTime;
    return MT && MT.isNight() ? "night" : TOWN[info && info.mapId] ? "town" : "day";
  }
  function want() {
    if (ui.classList.contains("hidden") || A.isMuted() || (M.state && M.state.muted)) return 0;
    var sel = document.querySelector(".song-select"), CF = M.engine.cutFx && M.engine.cutFx.state(), Q = M.engine.petQuest;
    if (sel && !sel.classList.contains("hidden")) return 0;
    if (CF && CF.playing && CF.vol > 0) return 0;
    return VOL * M.engine.bgmLevel.gain() * (Q && Q.talking() ? 0.45 : 1);
  }
  function keep() { if (id && pl) left[id] = Math.floor(pl.step()); }
  function off(sec) { if (!id) return; keep(); pl.stop(sec); id = ""; }
  function tick() {
    if (document.hidden) return;
    var v = want(), n;
    if (!ctx) { if (!v) return; ctx = A.getContext(); if (!ctx) return; gain = ctx.createGain(); gain.gain.value = 0; gain.connect(ctx.destination); pl = window.GangsiChip.player(ctx, gain); }
    if (v && ctx.state !== "running") { ctx.resume().catch(function () {}); return; } // 아직 소리를 못 내는 동안은 기다림
    if (v !== vol) { n = ctx.currentTime; gain.gain.cancelScheduledValues(n); gain.gain.setTargetAtTime(v, n, vol > 0 && v > 0 ? 0.12 : 0.3); vol = v; }
    if (!v) { if (id && gain.gain.value < 0.004) off(0.05); return; }
    var k = tune();
    if (k !== id) { off(0.6); pl.play(T[k], left[k] || 0); id = k; }
  }
  function wake() { A.unlock(); tick(); }
  window.addEventListener("pointerup", wake, { capture: true, passive: true });
  window.addEventListener("keydown", wake, true);
  window.setInterval(tick, 200);
  document.addEventListener("visibilitychange", function () { if (document.hidden) { off(0.05); vol = -1; if (gain) { gain.gain.cancelScheduledValues(0); gain.gain.value = 0; } } else tick(); });
  window.addEventListener("pagehide", function () { keep(); try { sessionStorage.setItem(SKEY, JSON.stringify(left)); } catch (e) {} });

  M.engine.villageBgm = { state: function () { return { id: id, step: pl ? pl.step() : -1, vol: vol, now: gain ? gain.gain.value : 0 }; }, refresh: tick };
})();
