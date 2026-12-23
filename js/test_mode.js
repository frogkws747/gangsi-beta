/**
 * 테스트 서버 표시 (본섭·테스트 서버가 같은 파일을 쓴다)
 * - 주소가 /gangsi-○○/ 로 시작하면(= frogkws747.github.io/gangsi-beta 같은 테스트 사본) 테스트 서버, 아니면 본섭
 *   (내 컴퓨터 시험용 localhost 도 테스트로 본다)
 * - 테스트 서버에서만: 전곡 열림 · ?pet=all(동료 전부) · ?pet=nabi 처럼 동료 바로 얻기
 * - 같은 github.io 안이라 저장소(localStorage)가 본섭과 섞이지 않게, 테스트 서버는 이름 앞에 "test:" 를 붙여 따로 저장
 * 이 파일은 모든 html 에서 가장 먼저 불러야 한다 (다른 코드가 저장소를 읽기 전에)
 */
(function () {
  var TEST = /^\/gangsi-[\w-]+\//.test(window.location.pathname) || /^(localhost|127\.0\.0\.1)$/.test(window.location.hostname);
  window.GANGSI_TEST = TEST;
  if (TEST) document.documentElement.classList.add("gangsi-test"); // 테스트 전용 버튼(🧪 예전 부적 모드)은 이 표시가 있을 때만 보인다
  // 시험 페이지(stage_test.html 등 data-test-only)는 본섭에서 열리지 않고 첫 화면으로
  if (!TEST && document.documentElement.hasAttribute("data-test-only")) { window.location.replace("./"); return; }
  if (!TEST || !/^\/gangsi-[\w-]+\//.test(window.location.pathname)) return;
  try {
    window.GANGSI_STORE_PREFIX = "test:"; // 기록 내보내기(save_backup.js)가 쓰는 이름 앞머리
    var P = window.Storage.prototype, get = P.getItem, set = P.setItem, rem = P.removeItem, PRE = "test:";
    P.getItem = function (k) { return get.call(this, PRE + k); };
    P.setItem = function (k, v) { return set.call(this, PRE + k, v); };
    P.removeItem = function (k) { return rem.call(this, PRE + k); };
  } catch (err) {}
})();
