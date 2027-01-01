/**
 * 명상수련 떼거지 (hunt_rush) — 본체가 나오기 전까지 30초마다 작은 사념체가 떼로 몰려옴
 * - 예고: 뿔피리 + 박자마다 북소리 (한 마디 넘게) → 두 박마다 한 물결씩 네 번. 물결 모양 셋: 둘러싸기 · 한쪽 벽 · 양쪽 집게
 * - 둘러싸기에는 빠져나갈 틈이 하나 있음 · 떼거지 동안 보통 적은 새로 안 나옴 · 잡은 수에 그대로 들어감
 */
(function () {
  var H = window.GangsiHunt, X = H.rules, TAU = Math.PI * 2, W = null;
  function add(x, y) {
    var R = X.RUSH, f = H.world.put("small"); f.x = W.x + x; f.y = W.y + y; f.hp *= R.hp; f.max = f.hp; f.sp *= R.sp; f.rush = true; return f;
  }
  function wave(k, n) {
    var v = H.view, a = v.w / 2 + 24, b = v.h / 2 + 40, i, t, gap = Math.random() * TAU, side, s;
    n = Math.min(n, X.RUSH.cap - W.foes.length);
    if (k % 3 === 0) for (i = 0; i < n; i++) { // 화면 테두리를 따라 둥글게. 틈 = 원의 1/6
      t = gap + (0.17 + 0.83 * (i + 0.5) / n) * TAU; s = Math.min(a / Math.max(0.01, Math.abs(Math.cos(t))), b / Math.max(0.01, Math.abs(Math.sin(t)))); s = Math.min(s, 460); add(Math.cos(t) * s, Math.sin(t) * s + (Math.random() - 0.5) * 14);
    }
    else for (i = 0; i < n; i++) { // 벽: 두 줄로 나란히. 집게면 반씩 맞은편에서
      side = (Math.floor(gap / TAU * 4) + (k % 3 === 2 && i % 2 ? 2 : 0)) % 4; var m = k % 3 === 2 ? Math.ceil(n / 2) : n, j = k % 3 === 2 ? i >> 1 : i, row = j % 2, len = Math.min(side % 2 ? v.h * 0.8 : v.w, 520), u = ((j >> 1) + 0.5 + row * 0.5) / Math.ceil(m / 2 + 0.5) - 0.5, d = Math.min(side % 2 ? a : b, 460) + row * 30;
      if (side === 0) add(u * len, -d); else if (side === 1) add(d, u * len); else if (side === 2) add(u * len, d); else add(-d, u * len);
    }
  }
  function step(b) {
    var R = X.RUSH, r = W.rush; if (W.phase > 2 && !W.door) { W.rush = null; return; }
    if (!r) {
      if (W.t < W.rushAt) return; W.rushAt = W.st.trial ? H.trial.rush(W.rushes + 1) : W.rushAt + R.every;
      W.rush = { k: 0, at: Math.ceil((b + 4) / 4) * 4, beat: Math.floor(b), b: b, kind: W.st.trial ? H.trial.kind(W.rushes) : Math.floor(Math.random() * 3), same: !!W.st.trial }; W.rushes++;
      H.sfx.rush(); H.fx.frame("line", W.st.c); H.fx.shake(8); H.buzz([40, 60, 40]); if (H.banner) H.banner("사념체 떼거지가 몰려온다!", "#ff7a5a"); return;
    }
    r.b = b; if (Math.floor(b) !== r.beat) { r.beat = Math.floor(b); H.sfx.drum(r.beat % 2 === 0); if (r.k < 1) H.fx.shake(4); }
    if (b < r.at) return;
    wave(r.kind + (r.same ? 0 : r.k), Math.round(W.st.rush / R.waves)); r.k++; r.at += 2; H.fx.shake(9); H.fx.punch(0.03);
    if (r.k >= R.waves) W.rush = null;
  }
  H.rush = { reset: function (w) { W = w; W.rush = null; W.rushAt = X.RUSH.every; W.rushes = 0; }, step: step,
    song: function (b) { var r = W.rush; if (r) { r.at = Math.ceil((b + Math.max(0, r.at - r.b)) / 2) * 2; r.b = b; r.beat = Math.floor(b); } }, // 노래가 바뀌면 남은 박만큼 이어서
    on: function () { return !!(W.rush && W.rush.k); } };
})();
