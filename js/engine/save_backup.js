/**
 * 기록 내보내기 · 불러오기 — 서버 없이 폰 기록을 백업 (마을 메뉴 ⚙️ 설정)
 * - 내보내기: 이 게임의 저장(localStorage 의 "gangsi…" 항목 전부)을 글자 한 줄(코드)로 만든다 → 복사해서 메모장·카톡에 보관
 * - 불러오기: 그 코드를 붙여 넣으면 기록을 그대로 되살린다 (지금 기록은 덮어씀)
 * - 테스트 서버(test_mode.js)는 저장 이름 앞에 "test:" 가 붙어 있어 본섭 기록과 섞이지 않는다
 * 부르기: window.Moshan.engine.backup.make() → 코드 / .load(코드) → true·false
 */
(function () {
  var M = window.Moshan;
  if (!M || !M.engine) return;
  var HEAD = "GANGSI1:";
  function raw() { return window.Storage.prototype; } // test_mode.js 가 감싼 함수 말고 원래 이름 그대로 읽기 위해 key() 로 훑는다
  function names() {
    var pre = window.GANGSI_STORE_PREFIX || "", out = [];
    for (var i = 0; i < window.localStorage.length; i++) {
      var k = raw().key.call(window.localStorage, i);
      if (!k) continue;
      if (pre ? k.indexOf(pre) !== 0 : k.indexOf("test:") === 0) continue;
      var name = k.slice(pre.length);
      if (name.indexOf("gangsi") === 0) out.push(name);
    }
    return out;
  }
  function make() {
    var data = {};
    names().forEach(function (k) { data[k] = window.localStorage.getItem(k); });
    return HEAD + window.btoa(unescape(encodeURIComponent(JSON.stringify({ at: Date.now(), d: data }))));
  }
  function load(code) {
    try {
      code = String(code || "").replace(/\s+/g, "");
      if (code.indexOf(HEAD) !== 0) return false;
      var obj = JSON.parse(decodeURIComponent(escape(window.atob(code.slice(HEAD.length)))));
      if (!obj || !obj.d) return false;
      names().forEach(function (k) { window.localStorage.removeItem(k); });
      Object.keys(obj.d).forEach(function (k) { if (k.indexOf("gangsi") === 0) window.localStorage.setItem(k, obj.d[k]); });
      return true;
    } catch (e) { return false; }
  }
  M.engine.backup = { make: make, load: load, count: function () { return names().length; } };
})();
