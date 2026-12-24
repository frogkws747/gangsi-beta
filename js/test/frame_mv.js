/**
 * 시험판 뮤직비디오 (frame_mv) — 태극판 시험 화면에 본 게임의 곡 영상을 같이 띄움
 * - 본 게임 장치를 그대로 씀: 네온 배경/그림 배경(S.neon · stage_scenery), 댄스 영상 클립(S.clips)
 * - 곡 장치는 불러올 때 곡(S.SONG)이 정해지므로, 곡을 바꾸면 ?song=곡id 로 다시 불러옴
 * - 자리: 세로 = 위 반 뮤직비디오 · 아래 태극판 / 가로 = 왼쪽 뮤직비디오 · 오른쪽 태극판
 * 쓰기: FrameMV.rect(W, H) → { mv:{x,y,w,h}, board:{x,y,w,h} } · start(actx, t0, gain) · stop()
 *       update(t) · draw(ctx, t, bounce) · kick(power) · burst() · miss()
 */
(function () {
  var L = window.GangsiLab, S = L.stage, song = S.SONG;
  var layer = document.getElementById("clip-layer"), label = document.getElementById("dance-label");
  var chart = S.buildChart(song), mv = { x: 0, y: 0, w: 1, h: 1 }, scheduled = [], on = false;

  S.clips.setup(layer, label);
  S.neon.load(song.backgrounds || []);
  S.neon.build(chart);

  function rect(W, H) {
    var land = W > H * 1.1, top = 64;
    if (land) {
      mv = { x: 0, y: 0, w: Math.round(W / 2), h: H };
      var aw = W - mv.w, ah = H - top - 10, bw = Math.min(aw * 0.94, ah * 0.75);
      var board = { x: mv.w + (aw - bw) / 2, y: top + (ah - bw / 0.75) / 2, w: bw, h: bw / 0.75 };
    } else {
      mv = { x: 0, y: 0, w: W, h: Math.round(H * 0.5) };
      var ah2 = H - mv.h - 8, bw2 = Math.min(W * 0.96, ah2 * 0.75);
      board = { x: (W - bw2) / 2, y: mv.h + (ah2 - bw2 / 0.75) / 2, w: bw2, h: bw2 / 0.75 };
    }
    // 댄스 영상 클립도 뮤직비디오 칸 안에만
    var st = document.documentElement.style;
    st.setProperty("--mvx", mv.x + "px"); st.setProperty("--mvw", mv.w + "px"); st.setProperty("--mvh", mv.h + "px");
    return { mv: mv, board: board };
  }

  function start(actx, t0, gain) {
    S.clips.hideAll();
    S.clips.prewarm(); S.neon.prewarm();
    if (S.neon.reset) S.neon.reset();
    chart = S.buildChart(song); S.neon.build(chart);
    S.clips.decodeAudio(actx).then(function () { if (on) scheduled = S.clips.schedule(actx, chart, t0, gain); });
    on = true;
  }
  function stop() {
    on = false;
    scheduled.forEach(function (s) { try { s.stop(); } catch (e) {} }); scheduled = [];
    S.clips.hideAll(); S.clips.pauseAll(); S.neon.pauseAll();
  }
  function update(t) { if (on) { S.clips.update(t, chart); S.neon.update(t); } }
  function draw(ctx, t, bounce) {
    ctx.save();
    ctx.beginPath(); ctx.rect(mv.x, mv.y, mv.w, mv.h); ctx.clip();
    ctx.fillStyle = "#0c0810"; ctx.fillRect(mv.x, mv.y, mv.w, mv.h);
    if (on) S.neon.draw(ctx, t, mv.w, mv.h, bounce, mv.x);
    else {
      ctx.fillStyle = "rgba(246,226,176,0.55)"; ctx.font = "700 15px sans-serif"; ctx.textAlign = "center";
      ctx.fillText("▶ 음악 틀기 → 뮤직비디오", mv.x + mv.w / 2, mv.y + mv.h * 0.6);
    }
    // 아래(세로) / 오른쪽(가로) 판 쪽으로 부드럽게 어두워지는 경계
    var land = mv.w < mv.h, g = land ? ctx.createLinearGradient(mv.x + mv.w - 40, 0, mv.x + mv.w, 0) : ctx.createLinearGradient(0, mv.h - 40, 0, mv.h);
    g.addColorStop(0, "rgba(18,13,22,0)"); g.addColorStop(1, "rgba(18,13,22,0.9)");
    ctx.fillStyle = g; ctx.fillRect(mv.x, mv.y, mv.w, mv.h);
    ctx.restore();
  }

  window.FrameMV = {
    song: song, rect: rect, start: start, stop: stop, update: update, draw: draw,
    kick: function (p) { if (on) S.neon.kick(p); },
    burst: function () { if (on) S.neon.burst(); },
    miss: function () { if (on) S.neon.missHit(); }
  };
})();
