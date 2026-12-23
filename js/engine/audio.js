/**
 * Web Audio API 타이밍·합성·실음원 엔진 (v2 · 2단계)
 *
 * - HTML <audio> 미사용: fetch → AudioContext.decodeAudioData → AudioBufferSourceNode
 * - 모든 박자 판정은 AudioContext.currentTime 절대 시계(trackStartCtxTime) 기준
 * - song.audioUrl 이 비었거나 fetch/decode 실패 시 기존 Web Audio 합성 비트로 자동 폴백
 * - 임시 로컬 음원(loadCustomAudioFile)으로 실음원 채보를 바로 시험할 수 있음
 */
(function () {
  var ctx = null;
  var noiseBuffer = null;
  var muted = false;
  var trackStartCtxTime = 0;
  var beatTimerId = null;
  var currentBpm = 120;
  var currentBaseFreq = 196;
  var nextBeatIndex = 0;
  var activeSongEnd = 30;

  var MASTER_VOLUME = 0.9;

  // songId 별 실음원 캐시
  var trackBuffers = {}; // song.audioUrl 로 받은 AudioBuffer
  var trackPromises = {}; // 중복 프리로드 방지용 진행 중 Promise
  var trackErrors = {}; // 실음원 로드/디코드 실패 사유
  var customBuffers = {}; // 임시 로컬 파일 AudioBuffer
  var customNames = {}; // 임시 로컬 파일 이름
  var customErrors = {}; // 임시 로컬 파일 실패 사유

  // 현재 재생 중인 실음원 노드 (겹침 방지용)
  var activeSource = null;
  var activeGain = null;
  var activeMode = "synth"; // "synth" | "buffer"
  var playingSongId = null;

  function ensureContext() {
    if (!ctx) {
      var AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      ctx = new AudioCtx();
      var sampleRate = ctx.sampleRate;
      var len = Math.floor(sampleRate * 0.4);
      noiseBuffer = ctx.createBuffer(1, len, sampleRate);
      var data = noiseBuffer.getChannelData(0);
      for (var i = 0; i < len; i++) {
        data[i] = Math.random() * 2 - 1;
      }
    }
    if (ctx.state === "suspended") {
      ctx.resume().catch(function () {});
    }
    return ctx;
  }

  function errorText(err) {
    if (!err) return "unknown";
    if (typeof err === "string") return err;
    return err.message || String(err);
  }

  function decodeArrayBuffer(audioCtx, arrayBuffer) {
    return new Promise(function (resolve, reject) {
      var settled = false;
      function done(buffer) {
        if (settled || !buffer) return;
        settled = true;
        resolve(buffer);
      }
      function fail(err) {
        if (settled) return;
        settled = true;
        reject(err || new Error("decodeAudioData failed"));
      }
      try {
        var maybePromise = audioCtx.decodeAudioData(arrayBuffer, done, fail);
        if (maybePromise && typeof maybePromise.then === "function") {
          maybePromise.then(done, fail);
        }
      } catch (err) {
        fail(err);
      }
    });
  }

  function readFileAsArrayBuffer(file) {
    if (file && typeof file.arrayBuffer === "function") {
      return file.arrayBuffer();
    }
    return new Promise(function (resolve, reject) {
      var reader = new FileReader();
      reader.onload = function () {
        resolve(reader.result);
      };
      reader.onerror = function () {
        reject(reader.error || new Error("file read failed"));
      };
      reader.readAsArrayBuffer(file);
    });
  }

  function cleanupNode(source, gain) {
    if (source) {
      try {
        source.onended = null;
      } catch (err) {}
      try {
        source.stop(0);
      } catch (err) {}
      try {
        source.disconnect();
      } catch (err) {}
    }
    if (gain) {
      try {
        gain.disconnect();
      } catch (err) {}
    }
  }

  function stopActiveSource() {
    if (activeGain) {
      try {
        activeGain.gain.cancelScheduledValues(0);
      } catch (err) {}
      try {
        activeGain.gain.value = 0;
      } catch (err) {}
    }
    cleanupNode(activeSource, activeGain);
    activeSource = null;
    activeGain = null;
    activeMode = "synth";
  }

  function pickBuffer(songId) {
    if (customBuffers[songId]) return customBuffers[songId];
    if (trackBuffers[songId]) return trackBuffers[songId];
    return null;
  }

  function startBufferPlayback(buffer, offsetSec) {
    if (!ctx || !buffer) return false;
    var source = ctx.createBufferSource();
    source.buffer = buffer;
    var gain = ctx.createGain();
    gain.gain.value = muted ? 0 : MASTER_VOLUME;
    source.connect(gain);
    gain.connect(ctx.destination);

    var maxOffset = Math.max(0, buffer.duration - 0.05);
    var offset = Math.max(0, Math.min(Number(offsetSec) || 0, maxOffset));

    try {
      source.start(trackStartCtxTime, offset);
    } catch (err) {
      if (playingSongId) trackErrors[playingSongId] = "start failed: " + errorText(err);
      cleanupNode(source, gain);
      return false;
    }

    activeSource = source;
    activeGain = gain;
    activeMode = "buffer";

    source.onended = function () {
      if (activeSource === source) {
        activeSource = null;
        activeGain = null;
        activeMode = "synth";
      }
    };
    return true;
  }

  function scheduleBeatHit(time, beatIdx, bpm, baseFreq) {
    if (!ctx || muted) return;
    var step = beatIdx % 8;

    if (step === 0 || step === 3 || step === 4 || step === 6) {
      var osc = ctx.createOscillator();
      var gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(step === 0 ? 150 : 120, time);
      osc.frequency.exponentialRampToValueAtTime(44, time + 0.14);
      gain.gain.setValueAtTime(step === 0 ? 0.34 : 0.24, time);
      gain.gain.exponentialRampToValueAtTime(0.001, time + 0.18);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(time);
      osc.stop(time + 0.2);
    }

    if (step === 2 || step === 6 || (step === 7 && beatIdx > 16)) {
      var nSrc = ctx.createBufferSource();
      nSrc.buffer = noiseBuffer;
      var filter = ctx.createBiquadFilter();
      filter.type = "bandpass";
      filter.frequency.value = step === 6 ? 2600 : 1850;
      filter.Q.value = 3.2;
      var nGain = ctx.createGain();
      nGain.gain.setValueAtTime(0.11, time);
      nGain.gain.exponentialRampToValueAtTime(0.001, time + 0.08);
      nSrc.connect(filter);
      filter.connect(nGain);
      nGain.connect(ctx.destination);
      nSrc.start(time);
      nSrc.stop(time + 0.09);
    }

    var scale = [1, 1.125, 1.333, 1.5, 1.667, 2];
    var notePattern = [0, 2, 3, 2, 4, 3, 1, 5];
    var freq = baseFreq * scale[notePattern[step]];
    var pOsc = ctx.createOscillator();
    var pGain = ctx.createGain();
    pOsc.type = "triangle";
    pOsc.frequency.setValueAtTime(freq, time);
    pGain.gain.setValueAtTime(0.085, time);
    pGain.gain.exponentialRampToValueAtTime(0.001, time + 0.22);
    pOsc.connect(pGain);
    pGain.connect(ctx.destination);
    pOsc.start(time);
    pOsc.stop(time + 0.24);
  }

  function startScheduler() {
    stopScheduler();
    var beatSec = 60 / currentBpm;
    beatTimerId = window.setInterval(function () {
      if (!ctx) return;
      var now = ctx.currentTime;
      var lookAhead = 0.22;
      while (trackStartCtxTime + nextBeatIndex * beatSec < now + lookAhead) {
        var t = trackStartCtxTime + nextBeatIndex * beatSec;
        if (t - trackStartCtxTime <= activeSongEnd + 4) {
          scheduleBeatHit(t, nextBeatIndex, currentBpm, currentBaseFreq);
        }
        nextBeatIndex++;
      }
    }, 35);
  }

  function stopScheduler() {
    if (beatTimerId !== null) {
      window.clearInterval(beatTimerId);
      beatTimerId = null;
    }
  }

  window.Moshan.engine.audio = {
    unlock: function () {
      ensureContext();
    },
    setMuted: function (m) {
      muted = !!m;
      if (activeGain) {
        try {
          activeGain.gain.value = muted ? 0 : MASTER_VOLUME;
        } catch (err) {}
      }
    },
    isMuted: function () {
      return muted;
    },

    /**
     * 곡 실음원을 미리 받아 디코딩·캐시합니다.
     * @returns Promise<AudioBuffer|null>  null = 실음원 없음/실패(합성 비트 폴백)
     */
    preloadSong: function (song) {
      if (!song || !song.id) return Promise.resolve(null);
      var id = song.id;
      if (customBuffers[id]) return Promise.resolve(customBuffers[id]);
      if (trackBuffers[id]) return Promise.resolve(trackBuffers[id]);
      if (trackPromises[id]) return trackPromises[id];

      var url = song.audioUrl;
      if (!url) return Promise.resolve(null);

      var audioCtx = ensureContext();
      if (!audioCtx || typeof fetch !== "function") {
        trackErrors[id] = "fetch/AudioContext unavailable";
        return Promise.resolve(null);
      }

      trackErrors[id] = null;
      var promise = fetch(url)
        .then(function (res) {
          if (!res.ok) throw new Error("HTTP " + res.status);
          return res.arrayBuffer();
        })
        .then(function (arrayBuffer) {
          return decodeArrayBuffer(audioCtx, arrayBuffer);
        })
        .then(function (buffer) {
          trackBuffers[id] = buffer;
          delete trackPromises[id];
          return buffer;
        })
        .catch(function (err) {
          trackErrors[id] = errorText(err);
          delete trackPromises[id];
          return null;
        });

      trackPromises[id] = promise;
      return promise;
    },

    /**
     * 임시 로컬 음원(File 또는 ArrayBuffer)을 디코딩해 해당 곡 캐시에 등록합니다.
     * @returns Promise<AudioBuffer|null>
     */
    loadCustomAudioFile: function (songId, source) {
      if (!songId || !source) return Promise.resolve(null);
      var audioCtx = ensureContext();
      if (!audioCtx) return Promise.resolve(null);

      var readPromise;
      if (typeof source === "string") {
        readPromise = fetch(source)
          .then(function (res) {
            if (!res.ok) throw new Error("HTTP " + res.status);
            return res.arrayBuffer();
          });
      } else if (source instanceof ArrayBuffer) {
        readPromise = Promise.resolve(source);
      } else if (typeof source.arrayBuffer === "function" || typeof FileReader !== "undefined") {
        readPromise = readFileAsArrayBuffer(source);
      } else {
        return Promise.resolve(null);
      }

      customErrors[songId] = null;
      return readPromise
        .then(function (arrayBuffer) {
          return decodeArrayBuffer(audioCtx, arrayBuffer);
        })
        .then(function (buffer) {
          customBuffers[songId] = buffer;
          customNames[songId] = source && source.name ? source.name : "내 음원";
          return buffer;
        })
        .catch(function (err) {
          customErrors[songId] = errorText(err);
          return null;
        });
    },

    clearCustomAudio: function (songId) {
      if (!songId) return;
      delete customBuffers[songId];
      delete customNames[songId];
      delete customErrors[songId];
    },

    /**
     * 화면 표시용 음원 상태. mode: "custom" | "ai" | "synth"
     */
    getAudioSourceInfo: function (songId) {
      if (customBuffers[songId]) {
        return {
          mode: "custom",
          name: customNames[songId] || "내 음원",
          durationSec: customBuffers[songId].duration,
          error: null
        };
      }
      if (trackBuffers[songId]) {
        return {
          mode: "ai",
          name: "AI 음원",
          durationSec: trackBuffers[songId].duration,
          error: null
        };
      }
      return {
        mode: "synth",
        name: "기본 합성 비트",
        durationSec: 0,
        error: trackErrors[songId] || customErrors[songId] || null
      };
    },

    isPlayingBuffer: function () {
      return activeMode === "buffer" && !!activeSource;
    },

    startSong: function (song, durationSec) {
      ensureContext();
      if (!ctx) return;
      playingSongId = song.id;
      stopActiveSource();
      stopScheduler();

      currentBpm = song.bpm;
      currentBaseFreq = song.baseFreq || 196;
      activeSongEnd = durationSec || 30;
      nextBeatIndex = 0;
      // 실음원·합성 비트 모두 같은 절대 시계 출발점을 씀
      trackStartCtxTime = ctx.currentTime + 0.08;

      var buffer = pickBuffer(song.id);
      if (buffer && startBufferPlayback(buffer, song.audioStartOffsetSec || 0)) {
        return;
      }
      startScheduler();
    },

    stopSong: function () {
      stopScheduler();
      stopActiveSource();
    },

    // v8: 손맛 다리(feel_bridge.js)가 같은 AudioContext 로 착·스윽 소리를 내도록 공유
    getContext: function () {
      return ctx;
    },

    getSongTime: function (syncOffsetMs) {
      if (!ctx) return 0;
      return ctx.currentTime - trackStartCtxTime - (syncOffsetMs || 0) / 1000;
    },

    playBrushSfx: function (skin, isPerfect, segIndex, isDot) {
      if (!ctx || muted) return;
      var now = ctx.currentTime;
      var pitchBoost = 1 + (segIndex || 0) * 0.14;

      if (isDot) {
        var dOsc = ctx.createOscillator();
        var dGain = ctx.createGain();
        dOsc.type = "triangle";
        dOsc.frequency.setValueAtTime(240 * (skin.sfxPitch || 1), now);
        dOsc.frequency.exponentialRampToValueAtTime(68, now + 0.11);
        dGain.gain.setValueAtTime(0.32, now);
        dGain.gain.exponentialRampToValueAtTime(0.001, now + 0.13);
        dOsc.connect(dGain);
        dGain.connect(ctx.destination);
        dOsc.start(now);
        dOsc.stop(now + 0.14);
        return;
      }

      var src = ctx.createBufferSource();
      src.buffer = noiseBuffer;
      var filter = ctx.createBiquadFilter();
      filter.type = "bandpass";
      filter.frequency.value = (isPerfect ? 1400 : 950) * (skin.sfxPitch || 1) * pitchBoost;
      filter.Q.value = 1.6;
      var g = ctx.createGain();
      g.gain.setValueAtTime(isPerfect ? 0.22 : 0.14, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
      src.connect(filter);
      filter.connect(g);
      g.connect(ctx.destination);
      src.start(now);
      src.stop(now + 0.13);

      if (skin.id === "thunder" || isPerfect || (segIndex && segIndex > 0)) {
        var osc = ctx.createOscillator();
        var og = ctx.createGain();
        osc.type = skin.id === "thunder" ? "sawtooth" : "sine";
        osc.frequency.setValueAtTime((skin.id === "thunder" ? 540 : 380) * pitchBoost, now);
        osc.frequency.exponentialRampToValueAtTime((skin.id === "thunder" ? 210 : 520) * pitchBoost, now + 0.09);
        og.gain.setValueAtTime(0.085, now);
        og.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
        osc.connect(og);
        og.connect(ctx.destination);
        osc.start(now);
        osc.stop(now + 0.11);
      }
    },
    playSealSlam: function () {
      if (!ctx || muted) return;
      var now = ctx.currentTime;
      var osc = ctx.createOscillator();
      var gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(140, now);
      osc.frequency.exponentialRampToValueAtTime(36, now + 0.28);
      gain.gain.setValueAtTime(0.42, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.3);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.32);
    },
    playLaunchWhoosh: function () {
      if (!ctx || muted) return;
      var now = ctx.currentTime;
      var src = ctx.createBufferSource();
      src.buffer = noiseBuffer;
      var filter = ctx.createBiquadFilter();
      filter.type = "lowpass";
      filter.frequency.setValueAtTime(350, now);
      filter.frequency.exponentialRampToValueAtTime(3400, now + 0.24);
      var gain = ctx.createGain();
      gain.gain.setValueAtTime(0.26, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.3);
      src.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      src.start(now);
      src.stop(now + 0.32);
    },
    playFailLaugh: function () {
      if (!ctx || muted) return;
      var now = ctx.currentTime;
      var notes = [520, 440, 490, 330];
      for (var i = 0; i < notes.length; i++) {
        var o = ctx.createOscillator();
        var g = ctx.createGain();
        o.type = "square";
        o.frequency.setValueAtTime(notes[i], now + i * 0.085);
        g.gain.setValueAtTime(0.075, now + i * 0.085);
        g.gain.exponentialRampToValueAtTime(0.001, now + i * 0.085 + 0.075);
        o.connect(g);
        g.connect(ctx.destination);
        o.start(now + i * 0.085);
        o.stop(now + i * 0.085 + 0.08);
      }
    }
  };
})();
