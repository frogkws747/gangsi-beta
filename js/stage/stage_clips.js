/**
 * 3페이즈 시험판 — 영상 클립 (stage v1)
 * - 클립 영상은 처음에 전부 만들어 미리 불러 둠 → 중간에 src 교체가 없어 끊김이 없음
 * - 구간 0.5초 전 투명 상태로 미리 재생 → 시작에 페이드 인 → 끝 0.45초 전 페이드 아웃
 * - 클립 소리(기럭 도사 외침)는 게임 시작 때 오디오 시계에 예약, 그동안 곡 볼륨을 줄임(덕킹)
 * - 영상이 늦거나 실패해도 게임은 멈추지 않음(글씨 배너만 표시)
 * - 컷신 멈춤(holds): 장면마다 중요한 순간에 영상을 멈추고 → '찰칵' 번쩍 → 그 자리(얼굴 등)로 천천히 확대 → 다음 장면으로
 *   holds: [{ at: 영상 초, dur: 멈춰 있는 초(마지막은 비우면 구간 끝까지), zoom: 확대 배율, fx, fy: 확대 중심(0~1) }]
 * - sync: true 면 영상 시각을 곡 시간에 딱 맞춤(박자에 맞춰 컷을 나눈 뮤직비디오용, 리리 곡)
 */
(function () {
  var L = window.GangsiLab;
  var S = L.stage;
  var song = S.SONG;
  var els = {};
  var audio = {};
  var flags = {};
  var label = null;

  function decodeBuffer(actx, data) {
    return new Promise(function (resolve, reject) {
      var p = actx.decodeAudioData(data.slice(0), function (b) { resolve(b); }, function (e) { reject(e || new Error("decode")); });
      if (p && p.then) p.then(resolve, reject);
    });
  }

  // 구간 안 시간 tau → { vt: 영상 시각, h: 지금 멈춘 장면(없으면 null), p: 멈춤 진행 0~1 }
  function holdAt(holds, tau, len) {
    var shift = 0;
    for (var i = 0; i < holds.length; i++) {
      var h = holds[i], start = h.at + shift;
      if (tau < start) return { vt: tau - shift, h: null, p: 0 };
      var d = h.dur || Math.max(0.5, len - start);
      if (tau < start + d) return { vt: h.at, h: h, p: (tau - start) / d, e: tau - start };
      shift += d;
    }
    return { vt: tau - shift, h: null, p: 0 };
  }
  // 확대 중심: 영상이 화면에 '다 보이게(contain)' 들어가 있으면 위아래·좌우 빈 띠를 빼고 계산
  function origin(v, h) {
    var ew = v.clientWidth || 1, eh = v.clientHeight || 1, vw = v.videoWidth || 16, vh = v.videoHeight || 9;
    var k = v.classList.contains("contain") ? Math.min(ew / vw, eh / vh) : Math.max(ew / vw, eh / vh);
    var cw = vw * k, ch = vh * k;
    return [50 + (h.fx - 0.5) * cw / ew * 100, 50 + (h.fy - 0.5) * ch / eh * 100]; // %
  }
  function stepHolds(v, meta, s, t) {
    var r = holdAt(meta.holds, Math.max(0, t - s.t0 + s.startAt), s.t1 - s.t0 + s.startAt);
    if (r.h) {
      if (!v.paused) try { v.pause(); } catch (e) {}
      if (Math.abs(v.currentTime - r.vt) > 0.04) try { v.currentTime = r.vt; } catch (e) {}
      var p = r.p, ease = p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2; // 천천히 → 빨라졌다 → 천천히
      var z = 1 + ((r.h.zoom || 1.3) - 1) * ease;
      var drift = Math.sin(p * Math.PI) * 0.6; // 살짝 흔들리듯 움직여 사진이 아니라 영상처럼
      var o = origin(v, r.h), q = 1 - 1 / z;
      v.style.transformOrigin = o[0].toFixed(1) + "% " + o[1].toFixed(1) + "%";
      v.style.transform = "scale(" + z.toFixed(4) + ") translate(" + drift.toFixed(2) + "%," + (-drift * 0.5).toFixed(2) + "%)";
      // 커진 만큼 네 변을 잘라 영상 칸 안에서만 보이게 (안 그러면 원반판 위로 넘침)
      v.style.clipPath = "inset(" + [o[1] * q + drift * 0.5, (100 - o[0]) * q + drift, (100 - o[1]) * q - drift * 0.5, o[0] * q - drift].map(function (n) { return n.toFixed(3) + "%"; }).join(" ") + ")";
      var flash = Math.max(0, 1 - r.e / 0.18); // 멈추는 순간 '찰칵' 번쩍
      v.style.filter = flash > 0 ? "brightness(" + (1 + 0.9 * flash).toFixed(3) + ")" : "";
    } else {
      if (v.style.transform) { v.style.transform = ""; v.style.filter = ""; v.style.clipPath = ""; } // 다음 장면으로 넘어가는 컷에 맞춰 원래 크기로
      if (Math.abs(v.currentTime - r.vt) > 0.3) try { v.currentTime = r.vt; } catch (e) {}
      if (v.paused && !meta.failed) try { var pr = v.play(); if (pr && pr.catch) pr.catch(function () {}); } catch (e) {}
    }
  }

  S.clips = {
    decodeBuffer: decodeBuffer,

    setup: function (layer, labelEl) {
      label = labelEl;
      Object.keys(song.clips).forEach(function (id) {
        var c = song.clips[id];
        var v = document.createElement("video");
        v.muted = true;
        v.setAttribute("muted", "");
        v.playsInline = true;
        v.setAttribute("playsinline", "");
        v.preload = "auto";
        if (c.fit === "contain" || c.fit === "area") v.classList.add("contain"); // contain = 화면 전체, area = 춤 칸 안에서만
        if (c.fit === "area") v.classList.add("area");
        v.addEventListener("error", function () { if (v.src) c.failed = true; });
        layer.appendChild(v);
        els[id] = v;
        // 통째로 받아 blob 주소로 재생: 어떤 서버에서도 중간 지점 건너뛰기가 되고, 재생 중 네트워크 끊김이 없음
        fetch(c.src)
          .then(function (r) {
            if (!r.ok) throw new Error("HTTP " + r.status);
            return r.blob();
          })
          .then(function (b) {
            v.src = URL.createObjectURL(b);
            c.ready = true;
          })
          .catch(function () {
            v.src = c.src;
            c.ready = true;
          });
        if (c.audio) {
          var slot = (audio[id] = { data: null, buf: null });
          fetch(c.audio)
            .then(function (r) { return r.ok ? r.arrayBuffer() : null; })
            .then(function (b) { slot.data = b; })
            .catch(function () {});
        }
      });
    },

    // 시작 버튼을 누른 순간(사용자 터치 안)에 모든 클립을 한 번 재생했다 멈춰 폰 자동재생 잠금을 푼다
    prewarm: function () {
      Object.keys(els).forEach(function (id) {
        var v = els[id];
        if (!song.clips[id].ready) return; // 아직 받는 중이면 나중에 재생할 때 시도
        try {
          var p = v.play();
          if (p && p.then) p.then(function () { v.pause(); v.currentTime = 0; }, function () { song.clips[id].failed = true; });
        } catch (e) {
          song.clips[id].failed = true;
        }
      });
    },

    // 클립 소리 디코딩(실패해도 진행)
    decodeAudio: function (actx) {
      return Promise.all(Object.keys(audio).map(function (id) {
        var slot = audio[id];
        if (slot.buf || !slot.data) return Promise.resolve();
        return decodeBuffer(actx, slot.data).then(function (b) { slot.buf = b; }, function () {});
      }));
    },

    // 오디오 시계에 클립 소리 예약 + 덕킹. 예약한 소스 목록을 돌려줌(멈출 때 사용)
    schedule: function (actx, chart, songStart, musicGain) {
      var list = [];
      flags = {};
      chart.sections.forEach(function (s) {
        if (!s.clip) return;
        var at = songStart + s.t0;
        var slot = audio[s.clip];
        if (slot && slot.buf) {
          var src = actx.createBufferSource();
          src.buffer = slot.buf;
          src.connect(actx.destination);
          src.start(at, s.startAt, Math.max(0.1, s.t1 - s.t0));
          list.push(src);
        }
        if (s.duck > 0 && musicGain) {
          var g = musicGain.gain;
          var base = g.value;
          g.setValueAtTime(base, at - 0.05);
          g.linearRampToValueAtTime(base * s.duck, at + 0.3);
          g.setValueAtTime(base * s.duck, songStart + s.t1 - 0.5);
          g.linearRampToValueAtTime(base, songStart + s.t1);
        }
      });
      return list;
    },

    hideAll: function () {
      Object.keys(els).forEach(function (id) { els[id].classList.remove("show"); });
      if (label) label.classList.remove("show");
    },

    pauseAll: function () {
      Object.keys(els).forEach(function (id) {
        try { els[id].pause(); } catch (e) {}
      });
    },

    // 매 프레임: 곡 시간 t 에 맞춰 클립 미리 재생 / 페이드 인 / 페이드 아웃 / 정지
    update: function (t, chart) {
      chart.sections.forEach(function (s) {
        if (s.type !== "dance") return;
        var f = flags[s.index] || (flags[s.index] = {});
        var v = s.clip ? els[s.clip] : null;
        var meta = s.clip ? song.clips[s.clip] : null;
        if (!f.rolled && t >= s.t0 - 0.5 && t < s.t1) {
          f.rolled = true;
          if (v) {
            try {
              v.loop = !meta.once && !meta.holds && s.t1 - s.t0 > (v.duration || 10) - s.startAt - 0.3; // once: 끝나면 마지막 장면에서 멈춤
              v.currentTime = s.startAt;
              var p = v.play();
              if (p && p.catch) p.catch(function () { meta.failed = true; });
            } catch (e) {
              meta.failed = true;
            }
          }
        }
        if (!f.shown && t >= s.t0 && t < s.t1 - 0.45) {
          f.shown = true;
          if (v && !meta.failed) v.classList.add("show");
          if (label) {
            label.textContent = s.name;
            label.classList.add("show");
          }
        }
        if (v && meta.holds && f.rolled && !f.paused && t >= s.t0) stepHolds(v, meta, s, t);
        // sync: 박자에 맞춰 만든 뮤직비디오 — 곡 시간에 딱 붙여 둔다(미리 0.5초 먼저 튼 만큼 되돌리고, 밀리면 다시 맞춤)
        if (v && meta.sync && f.rolled && !f.paused && t >= s.t0 && !v.paused) {
          var tg = t - s.t0 + s.startAt;
          if (tg < (v.duration || 99) - 0.1 && Math.abs(v.currentTime - tg) > 0.12) try { v.currentTime = tg; } catch (e) {}
        }
        if (f.shown && !f.hidden && t >= s.t1 - 0.45) {
          f.hidden = true;
          S.clips.hideAll();
        }
        if (!f.paused && t >= s.t1 + 0.1) {
          f.paused = true;
          if (v) {
            try { v.pause(); } catch (e) {}
          }
        }
      });
    },

    readyCount: function () {
      var n = 0;
      Object.keys(song.clips).forEach(function (id) { if (song.clips[id].ready) n++; });
      return n + "/" + Object.keys(song.clips).length;
    },

    shown: function () {
      var on = null;
      Object.keys(els).forEach(function (id) { if (els[id].classList.contains("show")) on = id; });
      return on;
    },

    time: function (id) {
      return els[id] ? els[id].currentTime : -1;
    }
  };
})();
