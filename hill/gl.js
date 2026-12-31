/**
 * 입체 언덕 시험판 — 그리기 (HillGL): 브라우저에 들어 있는 WebGL 만 씀 (바깥 라이브러리 없음)
 * - 땅 = 도트 바닥을 입힌 입체 · 인물과 석물 = 늘 이쪽을 보고 서는 납작한 도트 · 마지막에 번지는 빛과 위아래 흐림
 */
(function () {
  var g, cv, P = {}, B = {}, TX = {}, FB = {}, CAM = { p: [0, 0, 0], r: [1, 0, 0], u: [0, 1, 0], m: null }, Q = {}, MAX = 1400, STRIDE = 12;
  var HEAD = "precision highp float;\n", FOG = "uniform vec3 eye;uniform float t;\nvec3 fog(vec3 c,vec3 p){float d=distance(eye,p);vec3 f=vec3(.036,.032,.07)+vec3(.0,.03,.036)*(.5+.5*sin(p.x*.09+t*.2));c=mix(c,vec3(.025,.085,.105),smoothstep(-.6,-7.,p.y));return mix(c,f,smoothstep(20.,54.,d)*.92);}\n";
  var SRC = {
    land: ["attribute vec3 p,n,c;attribute float o;uniform mat4 M;varying vec3 P,N,C;varying float O;void main(){P=p;N=n;C=c;O=o;gl_Position=M*vec4(p,1.);}",
      HEAD + FOG + "uniform sampler2D T;uniform vec3 me;uniform float fl,D;varying vec3 P,N,C;varying float O;\n" +
      "float h2(vec2 v){return fract(sin(dot(v,vec2(127.1,311.7)))*43758.5453);}\n" +
      "void main(){vec3 n=normalize(N);float S=256.*D;vec2 q=abs(n.x)>abs(n.z)?P.zy:P.xy;vec3 a=texture2D(T,P.xz/S).rgb,s=texture2D(T,vec2(q.x,-q.y*1.25)/S+vec2(.31,.57)).rgb;\n" +
      "float ny=n.y+(h2(floor(P.xz/D/3.)+floor(P.y/D/3.))-.5)*.16,cl=step(ny,.7),lip=step(ny,.81)*(1.-cl);float cr=smoothstep(.09,.28,a.g-a.r)*(1.-cl),cs=smoothstep(.09,.28,s.g-s.r)*cl;\n" +
      "vec3 b=mix(a,s*1.3+vec3(.05,.044,.07),cl);b=mix(b,vec3(.25,.23,.335),lip*.6);b*=1.-.38*cl*step(fract(P.y*.92+.12*sin(q.x*1.3)),.1);\n" +
      "vec3 L=vec3(.5,.49,.56)*O+vec3(.64,.64,.74)*max(0.,dot(n,vec3(-.42,.62,.66)))*.95*O;vec3 c=b*L*(.88+.05*max(0.,P.y));\n" +
      "c+=(b*1.75+.008)*C*fl;float dm=distance(P,me);c+=(b*1.35+.012)*vec3(1.,.74,.52)*pow(max(0.,1.-dm/6.5),2.);\n" +
      "c+=(a*cr+s*cs*.55)*vec3(.8,1.02,.86)*(.56+.24*sin(t*1.4+P.x*.35+P.z*.22));gl_FragColor=vec4(fog(c,P),1.);}"],
    spr: ["attribute vec3 p;attribute vec2 k,v;attribute vec4 c;attribute float w;uniform mat4 M;uniform vec3 R,U;varying vec2 V;varying vec4 C;varying vec3 P;varying float W;\n" +
      "void main(){vec3 a=p+R*k.x+U*k.y,b=p+R*k.x+vec3(0.,k.y,0.);vec4 A=M*vec4(a,1.),E=M*vec4(b,1.);A.z=E.z/E.w*A.w;gl_Position=A;V=v;C=c;P=b;W=w;}", // 이쪽을 보게 눕히되 깊이는 똑바로 선 것으로 → 뒤의 절벽에 안 파묻힘
      HEAD + FOG + "uniform sampler2D T;uniform float cut;varying vec2 V;varying vec4 C;varying vec3 P;varying float W;void main(){vec4 s=texture2D(T,V);if(cut>0.&&s.a<.5)discard;vec3 c=mix(s.rgb*C.rgb,C.rgb,W);if(cut>0.){gl_FragColor=vec4(fog(c,P),C.a);}else gl_FragColor=vec4(c,s.a*C.a*(1.-smoothstep(17.,50.,distance(eye,P))*.8));}"],
    sky: ["attribute vec2 p;varying vec2 V;void main(){V=p*.5+.5;gl_Position=vec4(p,1.,1.);}", HEAD + "uniform float t;varying vec2 V;void main(){vec3 c=mix(vec3(.012,.035,.05),vec3(.045,.036,.095),V.y);c+=vec3(.01,.03,.036)*sin(V.x*5.+t*.13)*sin(V.y*7.-t*.1);gl_FragColor=vec4(c,1.);}"],
    down: ["attribute vec2 p;varying vec2 V;void main(){V=p*.5+.5;gl_Position=vec4(p,0.,1.);}", HEAD + "uniform sampler2D T;uniform vec2 d;varying vec2 V;void main(){gl_FragColor=(texture2D(T,V+d)+texture2D(T,V-d)+texture2D(T,V+vec2(d.x,-d.y))+texture2D(T,V+vec2(-d.x,d.y)))*.25;}"],
    blur: ["attribute vec2 p;varying vec2 V;void main(){V=p*.5+.5;gl_Position=vec4(p,0.,1.);}", HEAD + "uniform sampler2D T;uniform vec2 d;varying vec2 V;void main(){gl_FragColor=texture2D(T,V)*.227+(texture2D(T,V+d*1.385)+texture2D(T,V-d*1.385))*.316+(texture2D(T,V+d*3.231)+texture2D(T,V-d*3.231))*.0705;}"],
    out: ["attribute vec2 p;varying vec2 V;void main(){V=p*.5+.5;gl_Position=vec4(p,0.,1.);}", HEAD + "uniform sampler2D T,G;varying vec2 V;void main(){vec3 a=texture2D(T,V).rgb,b=texture2D(G,V).rgb;float y=abs(V.y-.47)*2.;a=mix(a,b,smoothstep(.62,1.08,y)*.8);a+=max(vec3(0.),b-.24)*.8;vec2 q=V-.5;a*=1.-dot(q,q)*.75;gl_FragColor=vec4(a,1.);}"]
  };
  function prog(n) {
    var p = g.createProgram(), i, c, a; SRC[n].forEach(function (s, i) { var o = g.createShader(i ? g.FRAGMENT_SHADER : g.VERTEX_SHADER); g.shaderSource(o, s); g.compileShader(o); if (!g.getShaderParameter(o, g.COMPILE_STATUS)) throw new Error(n + " " + g.getShaderInfoLog(o)); g.attachShader(p, o); });
    ["p", "n", "c", "o", "k", "v", "w"].forEach(function (a, i) { g.bindAttribLocation(p, i, a); }); g.linkProgram(p); if (!g.getProgramParameter(p, g.LINK_STATUS)) throw new Error(n + " " + g.getProgramInfoLog(p));
    P[n] = { p: p, u: {} }; c = g.getProgramParameter(p, g.ACTIVE_UNIFORMS); for (i = 0; i < c; i++) { a = g.getActiveUniform(p, i).name; P[n].u[a] = g.getUniformLocation(p, a); }
  }
  function tex(n, im, smooth, rep) {
    var t = g.createTexture(); g.bindTexture(g.TEXTURE_2D, t); g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, g.RGBA, g.UNSIGNED_BYTE, im); if (rep) g.generateMipmap(g.TEXTURE_2D);
    g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, rep ? g.LINEAR_MIPMAP_LINEAR : smooth ? g.LINEAR : g.NEAREST); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MAG_FILTER, smooth ? g.LINEAR : g.NEAREST); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_S, rep ? g.REPEAT : g.CLAMP_TO_EDGE); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_T, rep ? g.REPEAT : g.CLAMP_TO_EDGE);
    TX[n] = { t: t, w: im.width, h: im.height };
  }
  function fbo(n, w, h, depth) {
    var f = FB[n]; if (f && f.w === w && f.h === h) return; if (f) { g.deleteTexture(f.t); g.deleteFramebuffer(f.f); if (f.d) g.deleteRenderbuffer(f.d); }
    f = FB[n] = { w: w, h: h, t: g.createTexture(), f: g.createFramebuffer() }; g.bindTexture(g.TEXTURE_2D, f.t); g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, w, h, 0, g.RGBA, g.UNSIGNED_BYTE, null);
    [[g.TEXTURE_MIN_FILTER, g.LINEAR], [g.TEXTURE_MAG_FILTER, g.LINEAR], [g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE], [g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE]].forEach(function (a) { g.texParameteri(g.TEXTURE_2D, a[0], a[1]); });
    g.bindFramebuffer(g.FRAMEBUFFER, f.f); g.framebufferTexture2D(g.FRAMEBUFFER, g.COLOR_ATTACHMENT0, g.TEXTURE_2D, f.t, 0); if (depth) { f.d = g.createRenderbuffer(); g.bindRenderbuffer(g.RENDERBUFFER, f.d); g.renderbufferStorage(g.RENDERBUFFER, g.DEPTH_COMPONENT16, w, h); g.framebufferRenderbuffer(g.FRAMEBUFFER, g.DEPTH_ATTACHMENT, g.RENDERBUFFER, f.d); }
  }
  function use(n) { g.useProgram(P[n].p); return P[n].u; }
  function attrs(on) { for (var i = 0; i < 7; i++) if (on.indexOf(i) >= 0) g.enableVertexAttribArray(i); else g.disableVertexAttribArray(i); }
  function full() { g.bindBuffer(g.ARRAY_BUFFER, B.quad); attrs([0]); g.vertexAttribPointer(0, 2, g.FLOAT, false, 0, 0); g.drawArrays(g.TRIANGLES, 0, 3); }

  var GL = window.HillGL = {
    init: function (canvas, mesh) {
      cv = canvas; g = cv.getContext("webgl", { alpha: false, antialias: false, depth: false, powerPreference: "high-performance" }); if (!g) return false;
      Object.keys(SRC).forEach(prog); B.v = g.createBuffer(); g.bindBuffer(g.ARRAY_BUFFER, B.v); g.bufferData(g.ARRAY_BUFFER, mesh.v, g.STATIC_DRAW); B.i = g.createBuffer(); g.bindBuffer(g.ELEMENT_ARRAY_BUFFER, B.i); g.bufferData(g.ELEMENT_ARRAY_BUFFER, mesh.i, g.STATIC_DRAW); B.n = mesh.i.length;
      B.quad = g.createBuffer(); g.bindBuffer(g.ARRAY_BUFFER, B.quad); g.bufferData(g.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), g.STATIC_DRAW);
      B.d = g.createBuffer(); g.bindBuffer(g.ARRAY_BUFFER, B.d); g.bufferData(g.ARRAY_BUFFER, MAX * 4 * STRIDE * 4 + MAX * 4 * 4, g.DYNAMIC_DRAW); var I = new Uint16Array(MAX * 6), i; for (i = 0; i < MAX; i++) I.set([i * 4, i * 4 + 1, i * 4 + 2, i * 4, i * 4 + 2, i * 4 + 3], i * 6); B.di = g.createBuffer(); g.bindBuffer(g.ELEMENT_ARRAY_BUFFER, B.di); g.bufferData(g.ELEMENT_ARRAY_BUFFER, I, g.STATIC_DRAW);
      B.a = new Float32Array(MAX * 4 * 13); return true;
    },
    tex: tex, size: function (w, h) { if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; } fbo("a", w, h, true); var q = Math.max(2, w >> 2), r = Math.max(2, h >> 2); fbo("b", q, r); fbo("c", q, r); },
    // 카메라: 보는 곳 T, 도는 각 yaw, 내려다보는 각 pitch, 거리 d
    cam: function (T, yaw, pitch, d, fov, asp) {
      var cp = Math.cos(pitch), sp = Math.sin(pitch), sy = Math.sin(yaw), cy = Math.cos(yaw), e = [T[0] + sy * cp * d, T[1] + sp * d, T[2] + cy * cp * d], r = [cy, 0, -sy], u = [-sy * sp, cp, -cy * sp], b = [sy * cp, sp, cy * cp], f = 1 / Math.tan(fov / 2), n = 0.5, z = 120, A = (z + n) / (n - z), C = 2 * z * n / (n - z), dot = function (v) { return v[0] * e[0] + v[1] * e[1] + v[2] * e[2]; }, tx = -dot(r), ty = -dot(u), tz = -dot(b), s = f / asp;
      CAM.p = e; CAM.r = r; CAM.u = u; CAM.b = b; CAM.m = new Float32Array([s * r[0], f * u[0], A * b[0], -b[0], s * r[1], f * u[1], A * b[1], -b[1], s * r[2], f * u[2], A * b[2], -b[2], s * tx, f * ty, A * tz + C, -tz]); return CAM;
    },
    begin: function () { Object.keys(Q).forEach(function (k) { Q[k].length = 0; }); },
    // 납작 그림 한 장: 층 L(cut · add · flat · ghost), 그림 n, 자리 p, 넓이 w 높이 h(발 기준, ax = 발 가운데), 그림칸 [x,y,w,h], 빛깔 c, 하양 섞기 wh
    spr: function (L, n, p, x0, x1, y0, y1, r, c, wh, flip) { var k = L + "|" + n; (Q[k] = Q[k] || []).push([p, x0, x1, y0, y1, r, c, wh || 0, flip]); },
    quad: function (L, n, a, b, c, d, r, col, wh) { var k = L + "|" + n; (Q[k] = Q[k] || []).push([null, a, b, c, d, r, col, wh || 0]); }, // 땅에 붙는 네모
    frame: function (S) {
      var u, a = B.a; g.bindFramebuffer(g.FRAMEBUFFER, FB.a.f); g.viewport(0, 0, FB.a.w, FB.a.h); g.disable(g.BLEND); g.disable(g.DEPTH_TEST); g.depthMask(true); g.clearDepth(1); g.clear(g.DEPTH_BUFFER_BIT); u = use("sky"); g.uniform1f(u.t, S.t); full();
      g.enable(g.DEPTH_TEST); g.depthFunc(g.LEQUAL); u = use("land"); g.uniformMatrix4fv(u.M, false, CAM.m); g.uniform3fv(u.eye, CAM.p); g.uniform3fv(u.me, S.me); g.uniform1f(u.t, S.t); g.uniform1f(u.fl, S.fl); g.uniform1f(u.D, S.dot); g.activeTexture(g.TEXTURE0); g.uniform1i(u.T, 0); g.bindTexture(g.TEXTURE_2D, TX.floor.t);
      g.bindBuffer(g.ARRAY_BUFFER, B.v); g.bindBuffer(g.ELEMENT_ARRAY_BUFFER, B.i); attrs([0, 1, 2, 3]); g.vertexAttribPointer(0, 3, g.FLOAT, false, 40, 0); g.vertexAttribPointer(1, 3, g.FLOAT, false, 40, 12); g.vertexAttribPointer(2, 3, g.FLOAT, false, 40, 24); g.vertexAttribPointer(3, 1, g.FLOAT, false, 40, 36); g.drawElements(g.TRIANGLES, B.n, g.UNSIGNED_SHORT, 0);
      u = use("spr"); g.uniformMatrix4fv(u.M, false, CAM.m); g.uniform3fv(u.eye, CAM.p); g.uniform3fv(u.R, CAM.r); g.uniform3fv(u.U, CAM.u); g.uniform1f(u.t, S.t); g.uniform1i(u.T, 0); g.bindBuffer(g.ELEMENT_ARRAY_BUFFER, B.di); GL.draws = 1; GL.count = 0;
      ["flat", "ghost", "cut", "flatadd", "add"].forEach(function (L) {
        var add = L === "add" || L === "flatadd"; g.uniform1f(u.cut, L === "cut" || L === "ghost" ? 1 : 0); if (L === "cut") g.disable(g.BLEND); else { g.enable(g.BLEND); g.blendFunc(g.SRC_ALPHA, add ? g.ONE : g.ONE_MINUS_SRC_ALPHA); } g.depthMask(L === "cut"); g.depthFunc(L === "ghost" ? g.GREATER : g.LEQUAL);
        if (L === "flat" || L === "flatadd") { g.enable(g.POLYGON_OFFSET_FILL); g.polygonOffset(-2, -4); } else g.disable(g.POLYGON_OFFSET_FILL);
        Object.keys(Q).forEach(function (key) {
          if (key.split("|")[0] !== L || !Q[key].length) return; var T = TX[key.split("|")[1]], q = Q[key], i, j, o = 0, e, r, c, n = Math.min(MAX, q.length);
          for (i = 0; i < n; i++) { e = q[i]; r = e[5]; c = e[6]; var U0 = r[0] / T.w, V0 = r[1] / T.h, U1 = (r[0] + r[2]) / T.w, V1 = (r[1] + r[3]) / T.h, f; if (e[8]) { f = U0; U0 = U1; U1 = f; }
            for (j = 0; j < 4; j++) { var rx = j === 1 || j === 2, dn = j > 1; if (e[0]) { a[o++] = e[0][0]; a[o++] = e[0][1]; a[o++] = e[0][2]; a[o++] = rx ? e[2] : e[1]; a[o++] = dn ? e[3] : e[4]; } else { f = e[j + 1]; a[o++] = f[0]; a[o++] = f[1]; a[o++] = f[2]; a[o++] = 0; a[o++] = 0; } a[o++] = rx ? U1 : U0; a[o++] = dn ? V1 : V0; a[o++] = c[0]; a[o++] = c[1]; a[o++] = c[2]; a[o++] = c[3] == null ? 1 : c[3]; a[o++] = e[7]; } }
          g.bindBuffer(g.ARRAY_BUFFER, B.d); g.bufferSubData(g.ARRAY_BUFFER, 0, a.subarray(0, o)); attrs([0, 2, 4, 5, 6]); g.vertexAttribPointer(0, 3, g.FLOAT, false, 48, 0); g.vertexAttribPointer(4, 2, g.FLOAT, false, 48, 12); g.vertexAttribPointer(5, 2, g.FLOAT, false, 48, 20); g.vertexAttribPointer(2, 4, g.FLOAT, false, 48, 28); g.vertexAttribPointer(6, 1, g.FLOAT, false, 48, 44); g.bindTexture(g.TEXTURE_2D, T.t); g.drawElements(g.TRIANGLES, n * 6, g.UNSIGNED_SHORT, 0); GL.draws++; GL.count += n;
        });
      });
      g.disable(g.POLYGON_OFFSET_FILL); g.disable(g.BLEND); g.disable(g.DEPTH_TEST); g.depthMask(true);
      if (S.glow) { pass("down", "a", "b", 1 / FB.a.w, 1 / FB.a.h); pass("blur", "b", "c", 1 / FB.b.w, 0); pass("blur", "c", "b", 0, 1 / FB.b.h); }
      g.bindFramebuffer(g.FRAMEBUFFER, null); g.viewport(0, 0, cv.width, cv.height); u = use("out"); g.uniform1i(u.T, 0); g.uniform1i(u.G, 1); g.activeTexture(g.TEXTURE1); g.bindTexture(g.TEXTURE_2D, S.glow ? FB.b.t : FB.a.t); g.activeTexture(g.TEXTURE0); g.bindTexture(g.TEXTURE_2D, FB.a.t); full();
    }
  };
  function pass(n, from, to, x, y) { var u; g.bindFramebuffer(g.FRAMEBUFFER, FB[to].f); g.viewport(0, 0, FB[to].w, FB[to].h); u = use(n); g.uniform1i(u.T, 0); g.uniform2f(u.d, x, y); g.bindTexture(g.TEXTURE_2D, FB[from].t); full(); }
})();
