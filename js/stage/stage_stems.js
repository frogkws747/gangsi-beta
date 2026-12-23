/**
 * 3페이즈 시험판 — 악기 분리 음원(키음) (stage_stems)
 * 곡을 AI(Demucs)로 두 갈래로 나눠 동시에 튼다.
 *   backing: 드럼 + 보컬 → 항상 나옴
 *   lead   : 베이스 + 멜로디 → "내 연주". 성공하면 울리고, 놓치면 쑥 빠졌다가 다음 성공에 돌아옴
 * 두 소리는 같은 오디오 시계 시각에 시작하므로 어긋나지 않는다.
 * 나눈 파일을 못 받으면 원곡 하나로 그냥 진행(키음 없음).
 */
(function () {
  var L = window.GangsiLab;
  var S = L.stage;

  var data = {};     // id → ArrayBuffer
  var bufs = {};     // id → AudioBuffer
  var srcs = [];
  var leadGain = null;
  var leadOn = true;
  var LEAD_MISS = 0.15; // 놓쳤을 때 남는 크기(완전히 0이면 너무 허전해서)

  function fetchBuf(url) {
    return fetch(url).then(function (r) {
      if (!r.ok) throw new Error("HTTP " + r.status);
      return r.arrayBuffer();
    });
  }

  S.stems = {
    // 받기: 성공하면 true, 실패하면 false 로 끝나는 Promise
    load: function (stems) {
      if (!stems) return Promise.resolve(false);
      return Promise.all([fetchBuf(stems.backing), fetchBuf(stems.lead)]).then(function (r) {
        data.backing = r[0];
        data.lead = r[1];
        return true;
      }, function () {
        return false;
      });
    },
    has: function () {
      return !!(data.backing && data.lead) || !!(bufs.backing && bufs.lead);
    },
    decode: function (actx) {
      if (bufs.backing && bufs.lead) return Promise.resolve(true);
      return Promise.all([S.clips.decodeBuffer(actx, data.backing), S.clips.decodeBuffer(actx, data.lead)]).then(function (b) {
        bufs.backing = b[0];
        bufs.lead = b[1];
        return true;
      });
    },
    ready: function () {
      return !!(bufs.backing && bufs.lead);
    },
    // when 에 두 소리를 같이 시작해서 dest(곡 전체 볼륨)로 보낸다
    start: function (actx, when, dest) {
      S.stems.stop();
      leadGain = actx.createGain();
      leadGain.gain.value = 1;
      leadOn = true;
      leadGain.connect(dest);
      var b = actx.createBufferSource();
      b.buffer = bufs.backing;
      b.connect(dest);
      var l = actx.createBufferSource();
      l.buffer = bufs.lead;
      l.connect(leadGain);
      b.start(when);
      l.start(when);
      srcs = [b, l];
    },
    stop: function () {
      srcs.forEach(function (s) {
        try {
          s.stop();
          s.disconnect();
        } catch (e) {}
      });
      srcs = [];
      if (leadGain) {
        try { leadGain.disconnect(); } catch (e) {}
        leadGain = null;
      }
    },
    // 성공/실패에 따라 "내 연주" 켜고 끄기
    setLead: function (on, actx) {
      if (!leadGain || on === leadOn) return;
      leadOn = on;
      var g = leadGain.gain;
      var now = actx.currentTime;
      g.cancelScheduledValues(now);
      g.setValueAtTime(g.value, now);
      // 켤 때는 빠르게(착!), 끌 때는 살짝 부드럽게
      g.setTargetAtTime(on ? 1 : LEAD_MISS, now, on ? 0.012 : 0.05);
    },
    isLeadOn: function () {
      return leadOn;
    }
  };
})();
