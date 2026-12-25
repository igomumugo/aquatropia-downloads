// 인증키 복사 페이지. 메일 앱은 메일 안에서 복사 기능을 실행해 주지 않으므로, 메일의 단추가 이 페이지를 엶.
// 인증키는 주소의 # 뒤에 붙어 옴. 이 부분은 브라우저가 서버로 보내지 않음. 읽은 뒤에는 주소에서도 지움
(() => {
  'use strict';
  const $ = (id) => document.getElementById(id);
  const show = () => {
    const key = location.hash.slice(1).toUpperCase();
    if (!/^PRO(-[0-9A-HJKMNP-TV-Z]{1,6}){10,40}$/.test(key)) return; // 인증키 모양이 아니면 아무것도 보이지 않음
    history.replaceState(null, '', location.pathname);
    $('key').replaceChildren(...key.split('-').flatMap((t, i) => (i ? ['-', document.createElement('wbr'), t] : [t]))); // 줄은 묶음 사이에서만 바뀌고, 복사하면 한 줄
    $('key').dataset.key = key; $('told').textContent = ''; $('have').hidden = false; $('none').hidden = true;
  };
  const pick = () => { const r = document.createRange(), s = getSelection(); r.selectNodeContents($('key')); s.removeAllRanges(); s.addRange(r); };
  $('copy').addEventListener('click', async () => {
    let ok = false;
    try { await navigator.clipboard.writeText($('key').dataset.key); ok = true; } catch (e) { pick(); try { ok = document.execCommand('copy'); } catch (e2) { ok = false; } } // 오래된 메일 앱의 창은 앞의 방법을 막기도 함
    if (!ok) pick();
    $('told').textContent = '';
    setTimeout(() => { $('told').textContent = $('told').dataset[ok ? 'done' : 'fail']; }, 60); // 다시 눌러도 화면 읽기가 또 읽게 함
  });
  addEventListener('hashchange', show); // 열려 있는 페이지에서 다른 메일의 단추를 눌렀을 때
  show();
})();
