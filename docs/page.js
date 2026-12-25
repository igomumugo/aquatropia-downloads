'use strict';
(() => {
  const $ = (id) => document.getElementById(id), all = (q, at) => [...(at || document).querySelectorAll(q)];
  const by = (ko, en) => (document.documentElement.lang === 'en' ? en : ko), MEDIA = SITE.up + 'media/'; // 영문 페이지는 en/ 폴더에 있음
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  // 저장이 막힌 브라우저에서도 멈추지 않게 함
  const store = { get: (k) => { try { return sessionStorage.getItem(k); } catch (e) { return null; } }, set: (k, v) => { try { sessionStorage.setItem(k, v); } catch (e) { /* 기억하지 않을 뿐 */ } } };

  // ---- 되풀이되는 영상: 화면에 보일 때만 돌고, 단추 하나로 모두 멈춤
  const loops = all('video[data-loop]'), seen = new Set(), still = $('still'); let paused = calm.matches;
  const run = (v) => { if (paused || !seen.has(v) || !$('saver').hidden) v.pause(); else v.play().catch(() => {}); };
  const label = () => { still.textContent = paused ? by('영상 움직이기', 'Play video') : by('영상 멈추기', 'Pause video'); };
  const watch = new IntersectionObserver((list) => list.forEach((e) => { if (e.isIntersecting) seen.add(e.target); else seen.delete(e.target); run(e.target); }), { rootMargin: '120px' });
  loops.forEach((v) => watch.observe(v));
  still.addEventListener('click', () => { paused = !paused; label(); loops.forEach(run); });
  calm.addEventListener('change', () => { paused = calm.matches; label(); loops.forEach(run); });
  label();

  // ---- 첫 화면의 바다: 영상 두 겹을 번갈아 씀. 고른 장면의 사진을 다 받은 뒤 위에 겹쳐 나타나게 하고, 다 바뀌면 아래 것을 끔
  const layers = [$('scene-a'), $('scene-b')]; let front = layers[0], shift = 0, melt = 0;
  const calmDown = () => { clearTimeout(melt); layers.forEach((v) => { if (v !== front) { v.hidden = true; v.pause(); } }); };
  all('.scenes input').forEach((r) => r.addEventListener('change', async () => {
    const mine = ++shift, id = r.value, pic = new Image(); all('#scene-say [data-for]').forEach((p) => { p.hidden = p.dataset.for !== id; });
    r.parentElement.scrollIntoView({ block: 'nearest', inline: 'nearest' }); pic.src = `${MEDIA}${id}.jpg`; try { await pic.decode(); } catch (e) { return; }
    if (mine !== shift) return;
    calmDown(); if (front.dataset.name === id) return;
    const old = front; front = layers.find((v) => v !== old); front.classList.remove('on'); front.preload = paused ? 'none' : 'auto'; front.poster = pic.src; front.dataset.name = id; front.src = `${MEDIA}${id}.mp4`;
    old.style.zIndex = 0; front.style.zIndex = 1; front.hidden = false; void front.offsetWidth; front.classList.add('on'); melt = setTimeout(calmDown, 1000);
  }));

  // ---- 소개 영상: 크롬은 아직 받지 않은 영상의 한가운데를 눌러도 재생하지 않으므로, 처음에는 영상 전체를 덮는 단추로 시작함
  const film = $('film'), start = $('film-start'), cover = (on) => { start.hidden = !on; film.controls = !on; };
  cover(true); film.addEventListener('play', () => cover(false));
  start.addEventListener('click', () => { if (film.networkState === 3) film.load(); film.focus({ preventScroll: true }); film.play().catch(() => { if (film.paused) cover(true); }); }); // 받지 못했으면 다시 누를 수 있게 함

  $('film-go').addEventListener('click', () => { film.scrollIntoView({ block: 'center' }); start.click(); });

  // ---- 옆으로 넘기는 줄: 바다와 시계
  const slide = (rail, back, next, many) => {
    const step = (n) => rail.scrollBy({ left: n * (many ? rail.clientWidth * .8 : rail.children[1].offsetLeft - rail.children[0].offsetLeft), behavior: calm.matches ? 'auto' : 'smooth' });
    const ends = () => { back.disabled = rail.scrollLeft < 4; next.disabled = rail.scrollLeft > rail.scrollWidth - rail.clientWidth - 4; };
    back.addEventListener('click', () => step(-1)); next.addEventListener('click', () => step(1)); rail.addEventListener('scroll', ends, { passive: true }); addEventListener('resize', ends); ends();
  };
  slide($('sea-rail'), $('sea-back'), $('sea-next'), true); slide($('rail'), $('clock-back'), $('clock-next'));

  // ---- 바다 고르기: 고른 그림을 다 받은 뒤에 겹쳐 바꿈
  const a = $('sea-a'), b = $('sea-b'); let turn = 0;
  const src = (id) => ({ src: `${MEDIA}sea/${id}.webp`, srcset: `${MEDIA}sea/${id}-s.webp 900w, ${MEDIA}sea/${id}.webp 1920w`, sizes: '100vw' });
  const settle = (name) => { a.src = b.src; a.srcset = b.srcset; a.alt = name; };
  all('.sea-rail input').forEach((r) => r.addEventListener('change', async () => {
    const mine = ++turn, name = r.parentElement.textContent.trim(), pic = new Image(); Object.assign(pic, { sizes: '100vw', srcset: src(r.value).srcset, src: src(r.value).src }); $('sea-now').textContent = name;
    try { await pic.decode(); } catch (e) { return; }
    if (mine !== turn) return;
    if (b.classList.contains('on')) { settle(b.alt); b.classList.remove('on'); }
    b.hidden = false; Object.assign(b, src(r.value)); b.alt = name; await b.decode().catch(() => {}); void b.offsetWidth; b.classList.add('on'); a.alt = name;
  }));

  // ---- 하루: 네 장을 시각에 맞춰 겹침
  const hour = $('hour'), shots = all('#day-view img'), day = document.querySelector('.day');
  const LIGHT = by(['아침 햇살', '한낮 햇빛', '노을빛', '달빛'], ['Morning sun', 'Midday sun', 'Sunset glow', 'Moonlight']), AT = [[6, 0], [9, 0], [11, 1], [15.5, 1], [17.75, 2], [18.75, 2], [20, 3], [23, 3]];
  const clock = (h) => { const m = Math.round((h % 1) * 60), n = Math.floor(h), part = n < 9 ? '아침' : n < 12 ? '오전' : n < 18 ? '낮' : n < 20 ? '저녁' : '밤'; return by(`${part} ${n > 12 ? n - 12 : n}시${m ? ` ${m}분` : ''}`, `${(n + 11) % 12 + 1}:${String(m).padStart(2, '0')} ${n < 12 ? 'a.m.' : 'p.m.'}`); };
  const shine = () => {
    const h = +hour.value; let i = 0; while (i < AT.length - 2 && h > AT[i + 1][0]) i++;
    const [h0, p] = AT[i], [h1, q] = AT[i + 1], k = p + (q - p) * Math.min(1, Math.max(0, (h - h0) / (h1 - h0)));
    shots.forEach((s, n) => { s.style.opacity = n <= k ? 1 : Math.max(0, 1 - (n - k)); });
    const now = Math.round(k), say = `${clock(h)}, ${LIGHT[now]}`; $('hour-text').textContent = say; hour.setAttribute('aria-valuetext', say);
    day.classList.toggle('dusk', now === 2); day.classList.toggle('dark', now === 3);
  };
  hour.addEventListener('input', shine); shine();

  // ---- 내려받기: 최신 버전의 파일로 바로 이어 줌. 알아내지 못하면 최신 릴리스 쪽으로 감
  const link = (v) => {
    if (!v || !/^v\d+(\.\d+)*$/.test(v.tag)) return;
    const base = `https://github.com/${SITE.repo}/releases/download/${v.tag}/`;
    if (v.mac) $('get-mac').href = base + encodeURIComponent(v.mac); if (v.win) $('get-win').href = base + encodeURIComponent(v.win);
    $('latest').textContent = by(`지금 최신 버전은 ${v.tag.slice(1)}입니다.`, `The latest version is ${v.tag.slice(1)}.`);
  };
  new IntersectionObserver(async (list, me) => {
    if (!list.some((e) => e.isIntersecting)) return; me.disconnect();
    const kept = store.get('latest'); if (kept) { link(JSON.parse(kept)); return; }
    try {
      const r = await fetch(`https://api.github.com/repos/${SITE.repo}/releases/latest`); if (!r.ok) return;
      const j = await r.json(), find = (re) => ((j.assets || []).find((f) => re.test(f.name)) || {}).name || '', v = { tag: j.tag_name, mac: find(/mac/i), win: find(/windows/i) };
      store.set('latest', JSON.stringify(v)); link(v);
    } catch (e) { /* 단추는 최신 릴리스 쪽을 그대로 가리킴 */ }
  }, { rootMargin: '400px' }).observe($('download'));

  // ---- 구매신청서
  const form = $('form'), send = $('send'), status = $('status'); let busy = false;
  const RULES = {
    email: () => { const v = form.email.value.trim(); return !v ? by('이메일을 적어 주세요.', 'Please enter your email.') : !/^[\x21-\x7e]+$/.test(v) ? by('이메일은 영문, 숫자, 기호로만 적어 주세요.', 'Use only English letters, numbers and symbols in the email.') : !/^[^@]+@[^@]+\.[^@.]{2,}$/.test(v) ? by('이메일 주소가 맞는지 확인해 주세요. (예: name@example.com)', 'Please check the email address. (Example: name@example.com)') : ''; },
    email2: () => (form.email2.value.trim().toLowerCase() === form.email.value.trim().toLowerCase() ? '' : by('위에 적은 이메일과 다릅니다.', 'This is different from the email above.')),
    name: () => (form.elements.name.value.trim() ? '' : by('입금자 이름을 적어 주세요.', 'Please enter the payer name.')),
    device: () => (form.querySelector('[name=device]:checked') ? '' : by('쓸 컴퓨터를 하나 이상 골라 주세요.', 'Please choose at least one computer.')),
    agree: () => (form.agree.checked ? '' : by('동의해 주셔야 신청을 받을 수 있습니다.', 'We need your agreement to take the order.')),
  };
  const tell = (k, text) => { $(k + '-error').textContent = text; (k === 'device' ? all('[name=device]', form) : [$(k)]).forEach((el) => { if (text) el.setAttribute('aria-invalid', 'true'); else el.removeAttribute('aria-invalid'); }); return text; };
  const test = (k) => tell(k, RULES[k]());
  // 다 적고 나간 칸은 바로 알려 주고, 틀렸던 칸은 고치는 대로 지움
  Object.keys(RULES).forEach((k) => { const els = k === 'device' ? all('[name=device]', form) : [$(k)]; els.forEach((el) => {
    el.addEventListener('blur', () => { if (el.type !== 'checkbox' && el.value.trim()) test(k); });
    el.addEventListener(el.type === 'checkbox' ? 'change' : 'input', () => { if ($(k + '-error').textContent) test(k); });
  }); });
  const WHY = { busy: by('지금 신청이 몰려 있습니다. 10분쯤 뒤에 다시 눌러 주세요.', 'Many orders are coming in right now. Please try again in about ten minutes.'), server: by('신청을 저장하지 못했습니다. 잠시 뒤에 다시 눌러 주세요.', 'We could not save your order. Please try again in a moment.') };
  form.addEventListener('submit', async (e) => {
    e.preventDefault(); if (busy) return;
    const bad = Object.keys(RULES).filter((k) => test(k)); status.textContent = '';
    if (bad.length) { (bad[0] === 'device' ? form.querySelector('[name=device]') : $(bad[0])).focus(); return; }
    const body = { email: form.email.value.trim(), name: form.elements.name.value.trim(), device: all('[name=device]:checked', form).map((d) => d.value), memo: form.memo.value.trim(), agree: true, website: form.website.value, lang: by('ko', 'en') };
    busy = true; send.disabled = true; send.textContent = by('보내는 중', 'Sending'); const stop = new AbortController(), timer = setTimeout(() => stop.abort(), 30000);
    try {
      // 구글 앱스 스크립트는 사전 확인 요청(OPTIONS)에 답하지 않으므로 글자로 보냄
      const r = await fetch(SITE.endpoint, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(body), signal: stop.signal }), j = await r.json();
      if (!j.ok) { if (RULES[j.error]) { tell(j.error, RULES[j.error]() || by('이 칸을 다시 확인해 주세요.', 'Please check this field again.')); (j.error === 'device' ? form.querySelector('[name=device]') : $(j.error)).focus(); } else status.textContent = WHY[j.error] || WHY.server; return; }
      form.hidden = true; $('done').hidden = false; $('done-no').textContent = j.no ? by(`접수 번호 ${j.no}`, `Order ${j.no}`) : ''; $('done-text').textContent = j.sent
        ? by(`계좌번호와 예금주 이름을 ${body.email} 주소로 보냈습니다.`, `We sent the account number and account holder to ${body.email}. Once we confirm your payment, your key comes to the same address.`)
        : by(`입금 안내를 ${body.email} 주소로 보내 드리겠습니다.`, `We will send the payment details to ${body.email}.`); $('done').focus();
    } catch (err) {
      status.textContent = by('신청이 갔는지 확인하지 못했습니다. 인터넷 연결을 확인하고 다시 눌러 주세요. 적은 내용은 그대로 있고, 두 번 눌러도 한 번만 접수됩니다.', 'We could not confirm that your order arrived. Please check your connection and try again. Your answers are still here, and pressing twice places only one order.');
    } finally { clearTimeout(timer); busy = false; send.disabled = false; send.textContent = by('구매 신청하기', 'Send order'); }
  });
  if (!SITE.endpoint) { send.disabled = true; status.textContent = by('구매 신청은 곧 열립니다.', 'Orders open soon.'); }

  // ---- 가만히 두면 이 페이지에도 바다가 켜짐. 방문마다 한 번만 저절로 켜지고, 쓰는 중이거나 영상을 보는 중에는 켜지 않음
  const saver = $('saver'), sea = saver.querySelector('video'), IDLE = 30000; let idle = 0, from = null, tick = 0, born = 0, spot = null, behind = [];
  const writing = () => { const el = document.activeElement; return !!el && /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName) && form.contains(el); };
  const face = () => { const d = new Date(); $('saver-time').textContent = `${d.getHours()}:${String(d.getMinutes()).padStart(2, '0')}`; };
  const wait = () => { clearTimeout(idle); if (!store.get('rested') && !calm.matches) idle = setTimeout(() => { if (document.hidden || writing() || busy || !film.paused || !saver.hidden) wait(); else rest(); }, IDLE); };
  const rest = () => {
    store.set('rested', '1'); from = document.activeElement; const now = `${MEDIA}${front.dataset.name}.mp4`; if (sea.getAttribute('src') !== now) sea.src = now; // 첫 화면에서 고른 바다가 켜짐
    face(); tick = setInterval(face, 1000); born = performance.now(); spot = null; saver.hidden = false; behind = all('body > :not(.saver):not(script)'); behind.forEach((el) => { el.inert = true; });
    saver.tabIndex = -1; saver.focus({ preventScroll: true }); document.documentElement.style.overflow = 'hidden'; film.pause(); loops.forEach(run); sea.play().catch(() => {});
  };
  const wake = () => {
    if (saver.hidden || performance.now() - born < 700) return;
    saver.hidden = true; clearInterval(tick); sea.pause(); behind.forEach((el) => { el.inert = false; }); document.documentElement.style.overflow = ''; if (from && from.focus) from.focus({ preventScroll: true }); loops.forEach(run);
  };
  $('rest-now').addEventListener('click', rest);
  // 손이 살짝 스친 것으로는 꺼지지 않게 함
  addEventListener('mousemove', (e) => { if (saver.hidden) { wait(); return; } if (!spot) spot = [e.clientX, e.clientY]; else if (Math.hypot(e.clientX - spot[0], e.clientY - spot[1]) > 12) wake(); }, { passive: true });
  addEventListener('keydown', (e) => { if (saver.hidden) wait(); else { e.preventDefault(); wake(); } });
  ['pointerdown', 'wheel', 'touchstart', 'scroll'].forEach((n) => addEventListener(n, () => { if (saver.hidden) wait(); else if (n !== 'scroll') wake(); }, { passive: true }));
  wait();
})();
