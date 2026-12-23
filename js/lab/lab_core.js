/**
 * 손맛 실험실 — 공용 네임스페이스 · 설정값 · 연습 획 데이터 · 기하 도우미 (lab v1)
 * - 본 게임(window.Moshan)과 섞이지 않도록 window.GangsiLab 전역 하나만 씁니다.
 * - 판 좌표계는 540 x 960(= 1080x1920 의 절반) 논리 좌표입니다.
 */
(function () {
  var L = (window.GangsiLab = window.GangsiLab || {});

  L.VERSION = "lab-1";
  L.BOARD_W = 540;
  L.BOARD_H = 960;
  var STORAGE_KEY = "gangsi_lab_settings_v1";

  // 슬라이더 기본값 (설정 복사 JSON 의 원본)
  L.DEFAULTS = {
    bpm: 100,
    perfectMs: 80,
    greatMs: 150,
    goodMs: 230,
    offsetMs: 0,
    gateRadius: 40,
    cornerMult: 1.7,
    hitstopMs: 60,
    shakePx: 6,
    particles: 18,
    vibrate: true,
    // 획마다 박자 수(손을 누른 박에서 몇 박 뒤에 떼야 하는지)
    strokeBeats: {
      hline: 1, vline: 1, curve: 1, giyeok: 1, digeut: 2,
      rieul: 2, vshape: 1, zigzag: 2, vital: 2, circle: 2, stairs: 2
    }
  };

  function clone(o) {
    return JSON.parse(JSON.stringify(o));
  }

  function loadSettings() {
    var s = clone(L.DEFAULTS);
    try {
      var raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        var saved = JSON.parse(raw);
        for (var k in s) {
          if (k === "strokeBeats") continue;
          if (saved && saved[k] !== undefined && typeof saved[k] === typeof s[k]) s[k] = saved[k];
        }
        if (saved && saved.strokeBeats) {
          for (var id in s.strokeBeats) {
            var b = Number(saved.strokeBeats[id]);
            if (b >= 1 && b <= 4 && Math.round(b) === b) s.strokeBeats[id] = b;
          }
        }
      }
      // 예전 빡빡한 기본값이 그대로 저장돼 있으면 새 기본값(넉넉하게)으로 바꾼다
      if (s.perfectMs === 60 && s.greatMs === 120 && s.goodMs === 180) {
        s.perfectMs = L.DEFAULTS.perfectMs;
        s.greatMs = L.DEFAULTS.greatMs;
        s.goodMs = L.DEFAULTS.goodMs;
      }
      if (s.gateRadius === 34) s.gateRadius = L.DEFAULTS.gateRadius;
    } catch (e) {
      // 저장소를 못 쓰는 브라우저(시크릿 탭 등)는 기본값으로 진행
    }
    return s;
  }

  L.settings = loadSettings();

  L.saveSettings = function () {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(L.settings));
    } catch (e) {}
  };

  L.resetSettings = function () {
    L.settings = clone(L.DEFAULTS);
    L.saveSettings();
  };

  // 본 게임에 옮길 때 쓰는 JSON 모양
  L.exportSettings = function () {
    var s = L.settings;
    return {
      source: "gangsi lab.html",
      version: L.VERSION,
      bpm: s.bpm,
      judgeWindowMs: { perfect: s.perfectMs, great: s.greatMs, good: s.goodMs },
      latencyOffsetMs: s.offsetMs,
      gate: { radius: s.gateRadius, cornerMult: s.cornerMult },
      feel: { hitstopMs: s.hitstopMs, shakePx: s.shakePx, particles: s.particles, vibrate: s.vibrate },
      strokeBeats: clone(s.strokeBeats)
    };
  };

  // ---------- 기하 도우미 ----------
  L.dist = function (ax, ay, bx, by) {
    return Math.hypot(bx - ax, by - ay);
  };

  // 점 p 와 선분 ab 사이 최단 거리
  L.distPointSeg = function (px, py, ax, ay, bx, by) {
    var dx = bx - ax;
    var dy = by - ay;
    var len2 = dx * dx + dy * dy;
    var t = len2 > 0 ? ((px - ax) * dx + (py - ay) * dy) / len2 : 0;
    t = Math.max(0, Math.min(1, t));
    return Math.hypot(px - (ax + dx * t), py - (ay + dy * t));
  };

  L.pathLength = function (pts) {
    var len = 0;
    for (var i = 1; i < pts.length; i++) len += L.dist(pts[i - 1].x, pts[i - 1].y, pts[i].x, pts[i].y);
    return len;
  };

  // 경로를 길이 기준으로 n 개 점으로 고르게 다시 뽑기 (보정 연출·방향 검사용)
  L.resample = function (pts, n) {
    if (!pts.length) return [];
    if (pts.length === 1) {
      var one = [];
      for (var k = 0; k < n; k++) one.push({ x: pts[0].x, y: pts[0].y });
      return one;
    }
    var total = L.pathLength(pts);
    var out = [{ x: pts[0].x, y: pts[0].y }];
    if (total <= 0) {
      for (var z = 1; z < n; z++) out.push({ x: pts[0].x, y: pts[0].y });
      return out;
    }
    var step = total / (n - 1);
    var acc = 0;
    var i = 1;
    var prev = { x: pts[0].x, y: pts[0].y };
    while (out.length < n - 1 && i < pts.length) {
      var cur = pts[i];
      var d = L.dist(prev.x, prev.y, cur.x, cur.y);
      if (acc + d >= step && d > 0) {
        var t = (step - acc) / d;
        var np = { x: prev.x + (cur.x - prev.x) * t, y: prev.y + (cur.y - prev.y) * t };
        out.push(np);
        prev = np;
        acc = 0;
      } else {
        acc += d;
        prev = cur;
        i++;
      }
    }
    var last = pts[pts.length - 1];
    while (out.length < n) out.push({ x: last.x, y: last.y });
    return out;
  };

  // ---------- 연습 획 데이터 ----------
  // dirs : 큰 방향 순서. 기본은 R/L/U/D(대각선 무시). 대각선 획은 axes 로 볼 방향을 지정
  // gates: 순서대로 지나야 하는 관문. kind = start | corner | mid | peak | end
  //        at 이 있는 관문은 "그 박자에 지나가야 하는" 박자 관문
  //        at = 획 박자 수 중 몇 % 지점인가(0~1). 예) 2박 획의 at 0.5 = 출발 박 + 1박
  var ANG = { R: 0, D: Math.PI / 2, L: Math.PI, U: -Math.PI / 2, UR: -Math.PI / 4, DR: Math.PI / 4, DL: (3 * Math.PI) / 4, UL: (-3 * Math.PI) / 4 };
  function axes(list) {
    return list.map(function (d) { return { d: d, a: ANG[d] }; });
  }

  function toPath(pts) {
    return pts.map(function (p) { return { x: p[0], y: p[1] }; });
  }

  function polyStroke(id, label, short, dirs, pts, opt) {
    opt = opt || {};
    var path = toPath(pts);
    var gates = path.map(function (p, i) {
      var kind = i === 0 ? "start" : i === path.length - 1 ? "end" : opt.innerKind || "corner";
      return { x: p.x, y: p.y, kind: kind };
    });
    return { id: id, label: label, short: short, dirs: dirs, path: path, gates: gates, axes: opt.axes, axisTol: opt.axisTol };
  }

  function curveStroke(id, label, short, dirs, p0, c, p2) {
    var path = [];
    for (var i = 0; i <= 32; i++) {
      var t = i / 32;
      var u = 1 - t;
      path.push({
        x: u * u * p0[0] + 2 * u * t * c[0] + t * t * p2[0],
        y: u * u * p0[1] + 2 * u * t * c[1] + t * t * p2[1]
      });
    }
    var mid = path[16];
    var gates = [
      { x: p0[0], y: p0[1], kind: "start" },
      { x: mid.x, y: mid.y, kind: "mid" },
      { x: p2[0], y: p2[1], kind: "end" }
    ];
    return { id: id, label: label, short: short, dirs: dirs, path: path, gates: gates };
  }

  // 심전도(바이탈): 평평 → 작은 혹 → 뾰족산(박자 관문) → 깊은 골 → 평평
  function vitalStroke() {
    var pts = [[100, 480], [200, 480], [222, 452], [244, 480], [290, 480], [310, 320], [335, 620], [358, 480], [440, 480]];
    return {
      id: "vital", label: "심전도 뾰족산", short: "심전도 ⩘", dirs: ["R", "U", "D", "U", "R"],
      path: toPath(pts),
      gates: [
        { x: 100, y: 480, kind: "start" },
        { x: 310, y: 320, kind: "peak", at: 0.5 },
        { x: 335, y: 620, kind: "peak" },
        { x: 440, y: 480, kind: "end" }
      ]
    };
  }

  // 지그재그(자잘한 굴곡): 산 4개, 꼭대기마다 반 박
  function zigzagStroke() {
    var pts = [];
    for (var i = 0; i <= 8; i++) pts.push([110 + i * 40, i % 2 === 0 ? 520 : 440]);
    var st = polyStroke("zigzag", "지그재그 잔물결", "지그재그 ⋀⋀", [], pts, { innerKind: "peak", axes: axes(["UR", "DR"]), axisTol: (30 * Math.PI) / 180 });
    for (var k = 0; k < 8; k++) st.dirs.push(k % 2 === 0 ? "UR" : "DR");
    for (var g = 1; g < st.gates.length - 1; g++) {
      if (g % 2 === 1) st.gates[g].at = g / 8; // 꼭대기 4개: 획 길이의 1/8, 3/8, 5/8, 7/8 지점 박자
    }
    return st;
  }

  // 원: 맨 위에서 시계 방향 한 바퀴(길게 끄는 소리용)
  function circleStroke(ox, oy, or, oid, olabel) {
    var cx = ox || 270, cy = oy || 470, r = or || 125;
    var path = [];
    for (var i = 0; i <= 48; i++) {
      var a = -Math.PI / 2 + (i / 48) * Math.PI * 2;
      path.push({ x: cx + Math.cos(a) * r, y: cy + Math.sin(a) * r });
    }
    return {
      id: oid || "circle", label: olabel || "원 한 바퀴", short: olabel || "원 ○", dirs: ["R", "D", "L", "U", "R"], path: path,
      gates: [
        { x: cx, y: cy - r, kind: "start" },
        { x: cx + r, y: cy, kind: "mid" },
        { x: cx, y: cy + r, kind: "mid" },
        { x: cx - r, y: cy, kind: "mid" },
        { x: cx, y: cy - r, kind: "end" }
      ]
    };
  }

  L.STROKES = {
    hline: polyStroke("hline", "가로 직선", "가로 ━", ["R"], [[120, 470], [420, 470]]),
    vline: polyStroke("vline", "세로 직선", "세로 ┃", ["D"], [[270, 320], [270, 620]]),
    curve: curveStroke("curve", "곡선", "곡선 ◡", ["R"], [120, 400], [270, 580], [420, 400]),
    giyeok: polyStroke("giyeok", "ㄱ 꺾기", "ㄱ", ["R", "D"], [[130, 340], [410, 340], [410, 600]]),
    digeut: polyStroke("digeut", "ㄷ 꺾기", "ㄷ", ["L", "D", "R"], [[410, 340], [130, 340], [130, 600], [410, 600]]),
    rieul: polyStroke("rieul", "ㄹ 꺾기", "ㄹ", ["R", "D", "L", "D", "R"],
      [[130, 330], [410, 330], [410, 470], [130, 470], [130, 610], [410, 610]], { innerKind: "peak" }),
    vshape: polyStroke("vshape", "V 꺾기", "V", ["DR", "UR"], [[130, 350], [270, 590], [410, 350]],
      { axes: axes(["DR", "UR"]), axisTol: (32 * Math.PI) / 180 }),
    zigzag: zigzagStroke(),
    vital: vitalStroke(),
    circle: circleStroke(),
    stairs: polyStroke("stairs", "계단 오르기", "계단 ⌐", ["R", "U", "R", "U", "R"],
      [[110, 610], [220, 610], [220, 490], [330, 490], [330, 370], [440, 370]], { innerKind: "peak" })
  };
  L.STROKE_ORDER = ["hline", "vline", "curve", "giyeok", "digeut", "rieul", "vshape", "zigzag", "vital", "circle", "stairs"];

  // 단획: 다단히트 러시용 짧은 한 획 (판 여기저기에 하나씩, 실험실 목록에는 안 넣음)
  function dash(id, arrow, dir, p0, p1) {
    var diag = dir.length === 2;
    return polyStroke(id, "단획 " + arrow, "단획 " + arrow, [dir], [p0, p1], diag ? { axes: axes([dir]), axisTol: (38 * Math.PI) / 180 } : null);
  }
  L.STROKES.dash_tl = dash("dash_tl", "↘", "DR", [140, 320], [240, 420]);
  L.STROKES.dash_tr = dash("dash_tr", "↙", "DL", [400, 320], [300, 420]);
  L.STROKES.dash_bl = dash("dash_bl", "↗", "UR", [140, 620], [240, 520]);
  L.STROKES.dash_br = dash("dash_br", "↖", "UL", [400, 620], [300, 520]);
  L.STROKES.dash_ml = dash("dash_ml", "→", "R", [100, 470], [230, 470]);
  L.STROKES.dash_mr = dash("dash_mr", "←", "L", [440, 470], [310, 470]);
  L.STROKES.dash_ct = dash("dash_ct", "↓", "D", [270, 300], [270, 420]);
  L.STROKES.dash_cb = dash("dash_cb", "↑", "U", [270, 640], [270, 520]);
  L.DASHES = ["dash_tl", "dash_br", "dash_tr", "dash_bl", "dash_ml", "dash_mr", "dash_ct", "dash_cb"];

  // 그림 단획: 단획 여러 개를 이어 그어 그림 하나(별·십자가·만자·X)를 완성. shape = 어느 그림의 획인지
  function figStroke(id, label, shape, p0, p1) {
    var mid = [(p0[0] + p1[0]) / 2, (p0[1] + p1[1]) / 2];
    var st = polyStroke(id, label, label, ["S"], [p0, mid, p1],
      { innerKind: "mid", axes: [{ d: "S", a: Math.atan2(p1[1] - p0[1], p1[0] - p0[0]) }], axisTol: (30 * Math.PI) / 180 });
    st.shape = shape;
    return st;
  }
  // 별 단획: 다섯 꼭짓점 별(☆)의 한 변씩. 꼭짓점 i → i±2 로 다섯 번 이어 그으면 별 하나 (dash_s{i}{j})
  var SV = [];
  for (var sv = 0; sv < 5; sv++) {
    var sa = -Math.PI / 2 + (sv * 2 * Math.PI) / 5;
    SV.push([Math.round(270 + 190 * Math.cos(sa)), Math.round(470 + 190 * Math.sin(sa))]);
  }
  for (var si = 0; si < 5; si++) {
    [2, 3].forEach(function (step) {
      var sj = (si + step) % 5, p0 = SV[si], p1 = SV[sj];
      var mid = [(p0[0] + p1[0]) / 2, (p0[1] + p1[1]) / 2];
      L.STROKES["dash_s" + si + sj] = figStroke("dash_s" + si + sj, "별 획 ☆", "star", p0, p1);
    });
  }
  // 별 하나 = 획 id 5개 (start = 시작 꼭짓점, dir = 1 시계 / -1 반시계)
  L.STAR = function (start, dir) {
    var out = [], v = start % 5;
    for (var k = 0; k < 5; k++) {
      var w = (v + (dir < 0 ? 3 : 2)) % 5;
      out.push("dash_s" + v + w);
      v = w;
    }
    return out;
  };

  // 십자가 ✝: 세로 긴 획(위→아래) + 가로 중간 획(왼→오른), 가로는 위쪽 1/3 높이
  L.STROKES.dash_k_v = figStroke("dash_k_v", "십자가 ✝", "cross", [270, 285], [270, 655]);
  L.STROKES.dash_k_h = figStroke("dash_k_h", "십자가 ✝", "cross", [125, 405], [415, 405]);
  // 만자 卍: 가운데서 뻗었다가 끝에서 꺾는 ㄴ자 한 획(선 2개)씩 네 팔 (위→왼, 오른→위, 아래→오른, 왼→아래)
  [["u", "U", "L", [270, 320], [150, 320]], ["r", "R", "U", [420, 470], [420, 350]], ["d", "D", "R", [270, 620], [390, 620]], ["l", "L", "D", [120, 470], [120, 590]]].forEach(function (a) {
    var st = polyStroke("dash_w_" + a[0], "만자 卍", "만자 卍", [a[1], a[2]], [[270, 470], a[3], a[4]]);
    st.shape = "manja";
    L.STROKES["dash_w_" + a[0]] = st;
  });
  // X자 ✕: 판을 가로지르는 대각선 긴 획 두 개 (왼위→오른아래, 오른위→왼아래)
  L.STROKES.dash_x_1 = figStroke("dash_x_1", "X자 ✕", "xmark", [100, 300], [440, 640]);
  L.STROKES.dash_x_2 = figStroke("dash_x_2", "X자 ✕", "xmark", [440, 300], [100, 640]);

  // Z자: ㄱ자 꺾는 획(위 가로 → 대각선으로 왼아래) + 아래 가로 ㅡ
  var zk = polyStroke("dash_z_1", "Z자", "Z자", ["R", "DL"], [[130, 320], [410, 320], [130, 620]],
    { axes: [{ d: "R", a: 0 }, { d: "DL", a: Math.atan2(300, -280) }], axisTol: (30 * Math.PI) / 180 });
  zk.shape = "zmark";
  L.STROKES.dash_z_1 = zk;
  L.STROKES.dash_z_2 = figStroke("dash_z_2", "Z자", "zmark", [130, 620], [410, 620]);

  // 그림 하나 = [[획 id, 박, 다음 획까지 쉼], ...]. rnd = 0~1 난수 함수 (시작 자리·방향을 섞음)
  L.FIGURES = {
    star: function (rnd) {
      return L.STAR(Math.floor(rnd() * 5), rnd() < 0.5 ? 1 : -1).map(function (id) { return [id, 1, 0.5]; });
    },
    cross: function () {
      return [["dash_k_v", 1, 1], ["dash_k_h", 1, 1]];
    },
    manja: function (rnd) {
      var arms = ["u", "r", "d", "l"], k0 = Math.floor(rnd() * 4), out = [];
      for (var k = 0; k < 4; k++) out.push(["dash_w_" + arms[(k0 + k) % 4], 1, 1]); // 매번 가운데로 돌아가야 해서 1박 쉼
      return out;
    },
    zmark: function () {
      return [["dash_z_1", 1.5, 0.5], ["dash_z_2", 1, 1]];
    },
    xmark: function (rnd) {
      var a = ["dash_x_1", 1, 1], b = ["dash_x_2", 1, 1];
      return rnd() < 0.5 ? [a, b] : [b, a];
    }
  };
  // 다른 파일(stage_hangul.js)에서 그림 획을 만들 수 있게 내보냄
  L.polyStroke = polyStroke;
  L.figStroke = figStroke;
  L.circleStroke = circleStroke;
  L.FIGURE_NAME = { star: "☆ 별 완성!", cross: "✝ 십자가 완성!", manja: "卍 만자 완성!", xmark: "✕ X자 완성!", zmark: "Z 완성!" };

  L.DIR_ARROW = { R: "→", L: "←", U: "↑", D: "↓", UR: "↗", DR: "↘", DL: "↙", UL: "↖" };

  L.gateRadius = function (gate) {
    var s = L.settings;
    if (gate.kind === "corner") return s.gateRadius * s.cornerMult;
    if (gate.kind === "mid") return s.gateRadius * 1.2;
    if (gate.kind === "peak") return s.gateRadius * 1.1;
    return s.gateRadius;
  };

  L.clamp = function (v, a, b) {
    return Math.max(a, Math.min(b, v));
  };
})();
