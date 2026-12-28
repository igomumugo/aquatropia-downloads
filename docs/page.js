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
    const kept = store.get('latest-device-v1'); if (kept) { link(JSON.parse(kept)); return; }
    try {
      const r = await fetch(`https://api.github.com/repos/${SITE.repo}/releases/latest`); if (!r.ok) return;
      const j = await r.json(), find = (re) => ((j.assets || []).find((f) => re.test(f.name)) || {}).name || '', v = { tag: j.tag_name, mac: find(/mac/i), win: find(/windows/i) };
      store.set('latest-device-v1', JSON.stringify(v)); link(v);
    } catch (e) { /* 단추는 최신 릴리스 쪽을 그대로 가리킴 */ }
  }, { rootMargin: '400px' }).observe($('download'));

  // ---- 신청서: 구매신청서와 이벤트 신청서가 함께 씀. 이벤트 신청서의 칸은 이름표(id) 앞에 pre가 붙고, party는 그 이벤트
  let busy = false, loadingPrice = false, regular = null;
  const take = (form, pre, party) => {
    const at = (id) => $(pre + id), send = at('send'), status = at('status');
    const RULES = {
      email: () => { const v = form.email.value.trim(); return !v ? by('이메일을 적어 주세요.', 'Please enter your email.') : !/^[\x21-\x7e]+$/.test(v) ? by('이메일은 영문, 숫자, 기호로만 적어 주세요.', 'Use only English letters, numbers and symbols in the email.') : !/^[^@]+@[^@]+\.[^@.]{2,}$/.test(v) ? by('이메일 주소가 맞는지 확인해 주세요. (예: name@example.com)', 'Please check the email address. (Example: name@example.com)') : ''; },
      email2: () => (form.email2.value.trim().toLowerCase() === form.email.value.trim().toLowerCase() ? '' : by('위에 적은 이메일과 다릅니다.', 'This is different from the email above.')),
      name: () => (form.elements.name.value.trim() ? '' : party && !party.price ? by('이름을 적어 주세요.', 'Please enter your name.') : by('입금자 이름을 적어 주세요.', 'Please enter the payer name.')),
      device: () => (form.querySelector('[name=device]:checked') ? '' : by('쓸 컴퓨터를 하나 이상 골라 주세요.', 'Please choose at least one computer.')),
      agree: () => (form.agree.checked ? '' : by('동의해 주셔야 신청을 받을 수 있습니다.', 'We need your agreement to take the order.')),
    };
    const tell = (k, text) => { at(k + '-error').textContent = text; (k === 'device' ? all('[name=device]', form) : [at(k)]).forEach((el) => { if (text) el.setAttribute('aria-invalid', 'true'); else el.removeAttribute('aria-invalid'); }); return text; };
    const test = (k) => tell(k, RULES[k]());
    // 다 적고 나간 칸은 바로 알려 주고, 틀렸던 칸은 고치는 대로 지움
    Object.keys(RULES).forEach((k) => { const els = k === 'device' ? all('[name=device]', form) : [at(k)]; els.forEach((el) => {
      el.addEventListener('blur', () => { if (el.type !== 'checkbox' && el.value.trim()) test(k); });
      el.addEventListener(el.type === 'checkbox' ? 'change' : 'input', () => { if (at(k + '-error').textContent) test(k); });
    }); });
    const WHY = {
      'event-code': by('앱을 최신 버전으로 업데이트하고 이 페이지를 새로 연 다음 기기 확인 코드를 다시 복사해 주세요.', 'Update the app, reload this page and copy your device code again.'),
      'free-computer': by('이 컴퓨터로 이미 이 앱의 무료 이벤트에 신청하셨습니다. 이메일을 바꿔도 다시 신청할 수 없습니다.', 'This computer has already been used for a free event for this app. Changing the email address does not allow another entry.'),
      'free-email': by('이 이메일로 이 앱의 무료 이벤트에 이미 신청하셨습니다. 다른 무료 이벤트에는 중복으로 신청할 수 없습니다.', 'This email address has already been used for a free event for this app. Only one free application is allowed.'),
      'free-link': by('이 앱의 무료 이벤트에 이미 사용된 게시물 링크입니다. 다른 게시물의 링크를 입력해 주세요.', 'This post has already been used for a free event for this app. Please enter a link to a different post.'),
      proof: by('홍보 게시물 주소를 확인해 주세요.', 'Please check the link to your post.'), over: by('이벤트가 끝나서 신청을 받지 않습니다.', 'This event has ended, so we no longer take requests.'), full: by('정한 인원이 모두 차서 신청을 더 받지 않습니다.', 'All places are taken, so we no longer take requests.'), changed: by('이벤트 내용이 바뀌었습니다. 이 페이지를 새로 열어 다시 확인해 주세요.', 'The event details have changed. Please reload this page and check them again.'), busy: by('지금 신청이 몰려 있습니다. 10분쯤 뒤에 다시 눌러 주세요.', 'Many orders are coming in right now. Please try again in about ten minutes.'), server: by('신청을 저장하지 못했습니다. 잠시 뒤에 다시 눌러 주세요.', 'We could not save your order. Please try again in a moment.') };
    let shut = false; // 이벤트가 끝나면 단추를 잠금
    form.addEventListener('submit', async (e) => {
      e.preventDefault(); if (busy || shut || !regular || send.disabled) return;
      const bad = Object.keys(RULES).filter((k) => test(k)); status.textContent = '';
      if (bad.length) { (bad[0] === 'device' ? form.querySelector('[name=device]') : at(bad[0])).focus(); return; }
      const body = { email: form.email.value.trim(), name: form.elements.name.value.trim(), device: all('[name=device]:checked', form).map((d) => d.value), memo: form.memo.value.trim(), agree: true, website: form.website.value, lang: by('ko', 'en'), ...(party ? { event: true, price: party.price } : { price: regular }) };
      if (party && !choices.attach(body, party)) return;
      const press = send.textContent;
      choices.lock(true); busy = true; send.disabled = true; send.textContent = by('보내는 중', 'Sending'); const stop = new AbortController(), timer = setTimeout(() => stop.abort(), 30000);
      try {
        // 구글 앱스 스크립트는 사전 확인 요청(OPTIONS)에 답하지 않으므로 글자로 보냄
        const r = await fetch(SITE.endpoint, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(body), signal: stop.signal }), j = await r.json();
        if (!j.ok && j.error === 'changed' && !party) {
          regular = null;
          await refreshPrice();
          if (regular) status.textContent = by('판매 가격이 변경되었습니다. 새 금액을 확인한 뒤 다시 신청해 주세요.', 'The price changed. Check the new amount and submit again.');
          return;
        }
        if (!j.ok) { if (RULES[j.error]) { tell(j.error, RULES[j.error]() || by('이 칸을 다시 확인해 주세요.', 'Please check this field again.')); (j.error === 'device' ? form.querySelector('[name=device]') : at(j.error)).focus(); } else { status.textContent = WHY[j.error] || WHY.server; if (/^(over|full|changed)$/.test(j.error)) { shut = true; if (party) { party.stop(); setTimeout(refreshPrice, 0); } } } return; }
        if (party) choices.received(j.seats);
        form.hidden = true; at('done').hidden = false; at('done-no').textContent = j.no ? by(`접수 번호 ${j.no}`, `Order ${j.no}`) : ''; at('done-text').textContent = j.again ? by('이 이메일로 이미 신청하셨습니다. 먼저 받은 신청으로 처리해 드립니다.', 'You have already applied with this email. We will handle your first request.') : party && !party.price
          ? by(`신청을 확인한 뒤 ${body.email} 주소로 인증키를 보내 드립니다. 직접 확인하고 있어서 시간이 조금 걸릴 수 있습니다.`, `We will check your request and send the key to ${body.email}. We do this by hand, so it may take a little while.`) : j.sent
          ? by(`계좌번호와 예금주 이름을 ${body.email} 주소로 보냈습니다.`, `We sent the account number and account holder to ${body.email}. Once we confirm your payment, your key comes to the same address.`)
          : by(`입금 안내를 ${body.email} 주소로 보내 드리겠습니다.`, `We will send the payment details to ${body.email}.`); at('done').focus();
      } catch (err) {
        status.textContent = by('신청이 갔는지 확인하지 못했습니다. 인터넷 연결을 확인하고 다시 눌러 주세요. 적은 내용은 그대로 있고, 두 번 눌러도 한 번만 접수됩니다.', 'We could not confirm that your order arrived. Please check your connection and try again. Your answers are still here, and pressing twice places only one order.');
      } finally { clearTimeout(timer); busy = false; choices.lock(spare[0].hidden); send.disabled = shut || !regular; send.textContent = press; }
    });
    return { form, resume: () => { shut = false; send.disabled = false; }, shut: (why) => { shut = true; send.disabled = true; status.textContent = WHY[why]; } };
  };

  // ---- 이벤트: 주인이 정한 기간에만 접수 코드가 알려 줌. 그때만 구매신청서를 본떠 이벤트 신청서를 만들고, 끝나는 시각에 닫음
  const twin = (el) => { const c = el.cloneNode(true); [c, ...all('*', c)].forEach((x) => { if (x.id) x.id = 'ev-' + x.id; ['for', 'aria-describedby', 'aria-labelledby'].forEach((n) => { if (x.hasAttribute(n)) x.setAttribute(n, x.getAttribute(n).split(' ').map((v) => 'ev-' + v).join(' ')); }); }); return c; };
  const spare = [twin($('form')), twin($('done'))];
  take($('form'), '');
  if (!SITE.endpoint) { $('send').disabled = true; $('status').textContent = by('구매 신청은 곧 열립니다.', 'Orders open soon.'); }
  const until = (ms) => { const v = {}; new Intl.DateTimeFormat('en-US', { timeZone: 'Asia/Seoul', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric', hourCycle: 'h23' }).formatToParts(ms).forEach((q) => { v[q.type] = +q.value; }); const far = new Date().getTimezoneOffset() !== -540;
    return by(`${far ? '한국 시각으로 ' : ''}${v.month}월 ${v.day}일 ${v.hour}시${v.minute ? ` ${v.minute}분` : ''}까지`, `until ${new Intl.DateTimeFormat('en-US', { timeZone: 'Asia/Seoul', month: 'short', day: 'numeric' }).format(ms)}, ${(v.hour + 11) % 12 + 1}:${String(v.minute).padStart(2, '0')} ${v.hour < 12 ? 'a.m.' : 'p.m.'} (Korea time)`); };
  // 신청서와 입력값을 유지하면서 서버의 최신 행사 조건과 남은 시간을 반영한다.
  const party = {}, buys = all('a.buy[href="#order"]');
  let open, eventTick, active = false;
  const hold = (next, now) => {
    if (open && open.form.hidden) return; // 신청 완료 안내는 그대로 둔다
    if (!next) {
      if (active) party.expire();
      if (party.proof && !$('full-promotions').hidden) $('event').hidden = true;
      return;
    }
    if (active && next.id === party.id && next.name === party.name && next.en === party.en && next.price === party.price &&
        next.end === party.end && next.left === party.left) return;
    const changed = open && (!active || next.price !== party.price || next.name !== party.name);
    if (active) party.stop();
    Object.assign(party, { proof: false }, next);
    active = true;
    const box = $('event'), note = $('event-note'), kind = party.price ? 'sale' : 'free', name = by(party.name, party.en), money = (v) => v.toLocaleString('ko-KR'), usual = by(`${money(regular)}원`, `₩${money(regular)}`), cost = party.price ? by(`${money(party.price)}원`, `₩${money(party.price)}`) : by('무료', 'Free'), when = until(party.end);
    const put = (tag, text, up) => { const el = document.createElement(tag); el.textContent = text; up.append(el); };
    if (!open) {
      spare.forEach(el => {
        all('[data-free]', el).forEach(x => { if (!x.dataset.sale) x.dataset.sale = x.textContent; });
        $('event-form').append(el);
      });
      open = take(spare[0], 'ev-', party);
    }
    open.resume();
    all('[data-free]', box).forEach(x => { x.textContent = x.dataset[kind]; });
    all('[data-when]', box).forEach(el => { el.hidden = el.dataset.when !== kind; });
    if (changed) $('ev-status').textContent = by('이벤트가 변경되었습니다. 새 금액과 종료일을 확인해 주세요.', 'The event has changed. Please check the new price and closing date.');
    [note, $('event-price'), $('event-count')].forEach(el => el.replaceChildren());
    $('event-title').textContent = name; put('s', usual, $('event-price')); put('b', cost, $('event-price'));
    $('event-until').textContent = by(`${when} 신청할 수 있습니다.`, `Open ${when}.`);
    put('strong', name, note); put('span', by(`프로 ${cost}, ${when}`, `Pro ${party.price ? cost : 'for free'}, ${when}`), note);
    // 남은 시간. 알림은 통째로 링크라, 초마다 바뀌는 글자를 화면 읽기 프로그램이 링크 이름으로 읽지 않게 함
    const UNIT = by(['일', '시간', '분', '초'], ['days', 'hours', 'min', 'sec']), count = $('event-count'), cells = UNIT.map((u) => { const el = document.createElement('span'), b = document.createElement('b'), t = document.createTextNode(u); el.append(b, t); count.append(el, ' '); return { el, b, t }; });
    put('span', by('남음', 'left'), count); put('em', '', note); const mini = note.lastChild; mini.setAttribute('aria-hidden', 'true');
    const show = (sec) => {
      const v = [Math.floor(sec / 86400), Math.floor(sec / 3600) % 24, Math.floor(sec / 60) % 60, sec % 60], said = v.map((n, i) => { const c = cells[i], num = i > 1 ? String(n).padStart(2, '0') : String(n), unit = n === 1 ? UNIT[i].replace(/s$/, '') : UNIT[i]; c.el.hidden = !i && !n; if (c.b.textContent !== num) c.b.textContent = num; c.t.data = by('', ' ') + unit; return c.el.hidden ? '' : num + by('', ' ') + unit + ' '; });
      mini.textContent = said.join('') + by('남음', 'left');
    };
    const scroll = box.hidden && location.hash === '#event';
    buys.forEach(a => { a.href = '#event'; });
    [box, note, $('event-tip'), count, $('event-until')].forEach(el => { el.hidden = false; });
    if (scroll) box.scrollIntoView({ behavior: 'instant' });
    // 끝나면 안내를 거둠. 신청서를 적던 중이거나 이미 신청한 사람 앞에서는 구역을 치우지 않고 까닭만 알림
    let timer = 0, done = false;
    party.stop = () => { active = false; done = true; clearTimeout(timer); [note, $('event-tip'), count, $('event-until')].forEach((el) => { el.hidden = true; }); buys.forEach((a) => { a.href = '#order'; }); };
    // 컴퓨터가 잠든 동안 performance.now가 멈추는 브라우저가 있어, 컴퓨터의 시계로 잰 것과 견주어 더 많이 지난 쪽을 씀
    party.expire = () => {
      party.stop();
      open.shut('over');
      if (!open.form.hidden && !all('input:not([type=checkbox]), textarea', open.form).some(x => x.value) && !open.form.contains(document.activeElement)) box.hidden = true;
    };
    const born = performance.now(), wall = Date.now();
    eventTick = () => {
      clearTimeout(timer);
      if (done) return;
      const left = party.end - now - Math.max(performance.now() - born, Date.now() - wall);
      if (left <= 0) { party.expire(); return; }
      show(Math.ceil(left / 1000));
      timer = setTimeout(eventTick, left % 1000 || 1000);
    };
    eventTick();
  };
  document.addEventListener('visibilitychange', () => { if (!document.hidden && active) eventTick(); });
  const priceError = by('판매 가격을 확인하지 못했습니다. 잠시 뒤 새로고침해 주세요.', 'Unable to load the price. Please refresh the page in a moment.');
  const refreshPrice = async () => {
    if (loadingPrice || !SITE.endpoint) return;
    loadingPrice = true;
    const stop = new AbortController(), timeout = setTimeout(() => stop.abort(), 20000);
    try {
      const j = await (await fetch(SITE.endpoint, { cache: 'no-store', signal: stop.signal })).json();
      if (!j.ok || !j.ready || !Number.isInteger(j.price) || j.price < 1 || j.price > 999999999) throw Error();
      if (busy && regular) return;
      const was = regular;
      regular = j.price;
      const digits = regular.toLocaleString('ko-KR'), label = by(digits + '원', '₩' + digits);
      all('[data-regular], #event-price s').forEach(el => { el.textContent = label; });
      const info = document.querySelector('script[type="application/ld+json"]');
      if (info) {
        const d = JSON.parse(info.textContent);
        d.offers = [d.offers[0], { '@type': 'Offer', name: by('프로','Pro'), price: regular, priceCurrency: 'KRW' }];
        info.textContent = JSON.stringify(d);
      }
      if ($('status').textContent === priceError) $('status').textContent = '';
      if (was && was !== regular) $('status').textContent = by('판매 가격이 변경되었습니다. 새 금액을 확인한 뒤 다시 신청해 주세요.', 'The price changed. Check the new amount and submit again.');
      choices.load(j);
    } catch (_) {
      if (!regular) {
        $('status').textContent = priceError;
        all('[data-regular]').forEach(el => { el.textContent = by('확인 필요', 'Unavailable'); });
      }
    } finally {
      clearTimeout(timeout); loadingPrice = false; $('send').disabled = busy || !regular;
    }
  };
  // 고객이 선택한 행사만 접수한다. 행사가 바뀌면 동의를 다시 받고 게시물 주소는 홍보 신청에만 첨부한다.
  const offerPicker = (heading, closing, form, status, apply, refresh) => {
    const make = (tag, text = '') => { const el = document.createElement(tag); el.textContent = text; return el; };
    const box = make('div'), guide = make('div'), proof = make('div'), input = make('input'), error = make('p');
    const prompt = by('참여할 이벤트를 선택하세요', 'Choose an event');
    box.id = 'event-choices'; box.hidden = true; box.setAttribute('role', 'radiogroup'); box.setAttribute('aria-label', prompt);
    heading.before(box);
    guide.id = 'event-description'; guide.hidden = true; guide.setAttribute('aria-live','polite');
    guide.style.cssText = 'margin:1rem 0 1.4rem;padding: .3rem 0 .3rem 1rem;border-left:3px solid currentColor;white-space:pre-wrap;overflow-wrap:anywhere;font-size:1rem;line-height:1.7;text-align:left';
    closing.after(guide);
    const seats = make('div'), amount = make('div'), meter = make('progress');
    seats.id = 'event-seats'; seats.hidden = true;
    seats.style.cssText = 'margin:.8rem 0 1.2rem;font-size:.95rem;font-weight:600;line-height:1.6;font-variant-numeric:tabular-nums;word-break:keep-all';
    amount.setAttribute('aria-live','polite');
    meter.style.cssText = 'display:block;width:100%;height:.65rem;margin-top:.35rem;accent-color:currentColor';
    meter.setAttribute('aria-hidden','true');
    seats.append(amount,meter); closing.after(seats);
    const full = make('div');
    full.id = 'full-promotions'; full.hidden = true; full.setAttribute('role','status');
    full.style.cssText = 'margin:0 0 1.25rem;text-align:left;line-height:1.6;font-size:1rem;word-break:keep-all;overflow-wrap:anywhere';
    const showFull = (items, anchor) => {
      const messages = items.map(o => {
        const limit = o.limit.toLocaleString('en-US');
        const title = by(o.name, o.en || o.name);
        return by(`‘${title}’ · 정원 마감\n모집 인원 ${limit}명이 모두 차서 신청을 마감했습니다. 참여해 주셔서 감사합니다.`,
          `${title} · Applications closed\nAll ${limit} places have been filled. Thank you for your interest.`);
      });
      if (full.nextSibling !== anchor) anchor.before(full);
      if (full.textContent === messages.join('')) return;
      full.hidden = !messages.length;
      full.replaceChildren(...messages.map(text => {
        const notice = make('div'), [title, message] = text.split('\n');
        notice.style.cssText = 'margin:.6rem 0;padding:.9rem 1rem;border-left:4px solid #aa6319;border-radius:7px;background:#fff3db;color:#663907';
        notice.append(make('strong', title), make('br'), message);
        return notice;
      }));
    };
    const autoClose = make('div'), autoText = by('※ 모집 인원이 모두 차면 자동으로 마감됩니다.', '※ Applications close automatically when all places are filled.');
    autoClose.style.cssText = 'font-size:.94rem;margin-top:.35rem;font-weight:600';
    autoClose.hidden = true;
    seats.append(autoClose);
    const placesFor = ({ count, left, limit }) => {
      if (left == null) return by('인원 무제한', 'No participant limit');
      if (!Number.isInteger(count) || !Number.isInteger(limit)) return by(left + '명 남음', left + ' left');
      const n = value => value.toLocaleString('en-US');
      return by(`참여 ${n(count)}명 · 남은 자리 ${n(left)}명 · 정원 ${n(limit)}명`,
        `${n(count)} joined · ${n(left)} left · ${n(limit)} total`);
    };
    const showSeats = offer => {
      seats.hidden = offer?.left == null;
      autoClose.hidden = !(offer?.proof && offer.limit > 0 && offer.left > 0);
      autoClose.textContent = autoClose.hidden ? '' : autoText;
      amount.textContent = seats.hidden ? '' : placesFor(offer);
      meter.hidden = !offer?.limit;
      meter.style.display = meter.hidden ? 'none' : 'block';
      if (!meter.hidden) { meter.max = offer.limit; meter.value = offer.count; }
    };
    const label = make('label', by('홍보 게시물 링크 (필수)', 'Link to your public post (required)'));
    input.type = 'url'; input.id = 'proof-url'; input.name = 'proofUrl'; input.maxLength = 2048; input.placeholder = 'https://…';
    input.autocomplete = 'off'; label.htmlFor = input.id;
    const hint = make('p', by('앱을 소개한 공개 게시물 주소를 입력해 주세요. 이 앱의 무료 이벤트에 사용한 게시물은 다시 제출할 수 없습니다. 내용을 확인한 뒤 무료 인증키를 보내 드립니다.', 'Paste the public URL of your post about the app. Each post can be used only once across all free events for this app. We’ll email your free key after reviewing it.'));
    hint.className = 'hint'; hint.id = 'proof-hint'; error.className = 'error'; error.id = 'proof-error'; error.setAttribute('role','alert');
    const reviewKo = '글의 길이보다는 직접 사용해 보신 경험과 진솔한 소개를 중요하게 생각합니다. 단순한 링크 공유나 형식적인 게시물은 무료 인증키 발급 대상에서 제외될 수 있으니 양해 부탁드립니다.';
    const reviewEn = 'What matters most is your own experience with the app and an honest account of it, regardless of how much you write. Please note that simply sharing a link or posting a generic description may not qualify you for a free key.';
    const review = make('strong', '※ ' + by(reviewKo, reviewEn));
    review.id = 'proof-review';
    review.style.cssText = 'display:block;margin:.8rem 0 0;padding:.8rem 1rem;border-left:4px solid #b66a19;border-radius:6px;background:#fff3db;color:#683809;font-size:.95rem;font-weight:700;line-height:1.7;word-break:keep-all;overflow-wrap:anywhere;text-align:left';
    input.setAttribute('aria-describedby','proof-hint proof-review proof-error');
    proof.className = 'field wide'; proof.hidden = input.disabled = true;
    proof.append(label, input, hint, error, review); form.memo.closest('.field').before(proof);
    const clear = () => { error.textContent = ''; input.removeAttribute('aria-invalid'); };
    input.addEventListener('input', clear);
    const codeBox = make('div'), code = make('input'), codeError = make('p');
    codeBox.className = 'field wide'; codeBox.hidden = code.disabled = true;
    const codeLabel = make('label', by('기기 확인 코드 (필수)', 'Device code (required)'));
    code.id = codeLabel.htmlFor = 'event-code'; code.name = 'eventCode'; code.type = 'text';
    code.placeholder = by('앱에서 복사한 코드를 붙여 넣어 주세요', 'Paste the code from the app');
    code.autocomplete = 'off'; code.spellcheck = false; code.maxLength = 80;
    code.style.cssText = 'width:100%;min-width:0;box-sizing:border-box;font-size:1rem';
    const help = make('p', by(
      '신청할 컴퓨터에서 아쿠아트로피아 2.7 이상을 열고 설정 → ‘무료 이벤트 코드 복사’를 누르세요. 일반 무료·홍보 이벤트를 합쳐 앱별로 컴퓨터 한 대당 한 번만 신청할 수 있습니다. 원본 기기 번호는 전송하지 않습니다.',
      'On the computer you will use, open Aquatropia 2.7 or later. In Settings, click “Copy free event code”. You can enter only once per computer across all free events for this app. The original hardware ID stays on your computer.'));
    help.id = 'event-code-hint'; help.className = 'hint'; help.style.overflowWrap = 'anywhere';
    codeError.className = 'error'; codeError.id = 'event-code-error'; codeError.setAttribute('role','alert');
    code.setAttribute('aria-describedby','event-code-hint event-code-error');
    codeBox.append(codeLabel,code,help,codeError); proof.before(codeBox);
    const clearCode = () => { codeError.textContent = ''; code.removeAttribute('aria-invalid'); };
    code.addEventListener('input',clearCode);
    const privacy = form.querySelector('dd[data-free]'), original = privacy?.dataset.free;
    let prior;
    let selected, alarm;
    const load = (j) => {
      if (form.hidden && j.ready) return;
      clearTimeout(alarm);
      const choices = j.ready ? (j.events || (j.event ? [j.event] : [])) : [];
      const closed = j.ready ? (j.fullPromotions || []) : [];
      showFull(closed, choices.length ? box : $('order-title'));
      const wall = Date.now(), now = () => j.now + Math.max(0, Date.now() - wall);
      const pick = (next, manual) => {
        if (busy && regular) return;
        const changed = selected !== undefined && selected !== (next?.id ?? null);
        const justFilled = changed && prior?.proof && closed.some(o => o.name === prior.name && o.end === prior.end);
        prior = next;
        selected = next?.id ?? null;
        if (changed) { form.agree.checked = false; clear(); input.value = ''; }
        apply(next, now());
        showSeats(next);
        const needed = !!next?.proof;
        const detail = next ? by(next.detail, next.detailEn || next.detail) || '' : '';
        // 기본 설명에 있는 동일한 안내는 링크 아래에서 한 번만 보여 준다.
        guide.textContent = needed ? detail.split('\n').filter(line => {
          const text = line.trim().replace(/^※\s*/, '');
          return text !== reviewKo && text !== reviewEn;
        }).join('\n').trim() : detail;
        guide.hidden = !guide.textContent;
        proof.hidden = input.disabled = !needed; input.required = needed;
        const free = next?.price === 0;
        codeBox.hidden = code.disabled = !free; code.required = free;
        if (!free || changed) clearCode();
        if (!free) code.value = '';
        if (privacy && next && !next.price) privacy.textContent = original + (needed ? by(', 홍보 게시물 링크', ', link to your public post') : '');
        if (manual) status.textContent = '';
        else if (justFilled) status.textContent = by('선택한 무료 홍보 이벤트는 정원이 차서 마감되었습니다. 다른 신청을 하려면 행사와 금액을 다시 확인해 주세요.', 'The promotion you chose is full. Check the new offer and price before submitting another request.');
        else if (changed) status.textContent = by('신청 조건이 바뀌었습니다. 행사와 금액을 확인하고 다시 동의해 주세요.', 'The offer changed. Check the event and price and confirm your consent again.');
        for (const radio of box.querySelectorAll('input')) {
          const chosen = choices[Number(radio.value)] === next;
          radio.checked = chosen;
          radio.parentElement.style.background = chosen ? 'color-mix(in srgb, currentColor 8%, transparent)' : 'transparent';
          radio.parentElement.style.borderColor = chosen ? 'currentColor' : 'color-mix(in srgb, currentColor 28%, transparent)';
        }
      };
      box.hidden = choices.length < 2;
      box.replaceChildren();
      if (!box.hidden) {
        box.style.marginBottom = '1.5rem';
        box.append(make('strong', prompt));
        choices.forEach((offer, i) => {
          const card = make('label'), radio = make('input'), lines = make('span');
          radio.type = 'radio'; radio.name = 'chosen-event'; radio.value = String(i);
          radio.style.cssText = 'width:1.1rem;height:1.1rem;flex:none;margin:0;accent-color:var(--ink)';
          card.style.cssText = 'display:flex;cursor:pointer;align-items:center;gap:.8rem;border:1px solid;border-radius:12px;margin-top:.55rem;padding:.85rem;text-align:left;line-height:1.5;overflow-wrap:anywhere';
          const cost = offer.proof ? by('무료 · 홍보 인증','Free · post required') : !offer.price ? by('무료','Free') : by(offer.price.toLocaleString('ko-KR') + '원','KRW ' + offer.price.toLocaleString('en-US'));
          const places = placesFor(offer);
          const info = make('small', until(offer.end) + ' · ' + places);
          info.style.cssText = 'display:block;font-size:.88rem;line-height:1.5;margin-top:.25rem';
          lines.append(make('strong', by(offer.name,offer.en) + ' · ' + cost), info);
          card.append(radio, lines); box.append(card);
          radio.addEventListener('change', () => { if (!busy && radio.checked) pick(offer, true); });
        });
      }
      pick(choices.find(o => o.id === selected) || choices[0] || null, false);
      // 마감 안내도 원래 종료 시각이 지나면 거둔다.
      if (choices.length || closed.length) {
        const expire = () => {
          if (form.hidden) return;
          if (busy) { alarm = setTimeout(expire, 1000); return; }
          const at = now(), remaining = choices.filter(o => o.end > at), notices = closed.filter(o => o.end > at);
          if (remaining.length < choices.length || notices.length < closed.length) {
            load({ ...j, now: at, events: remaining, fullPromotions: notices });
            refresh();
          }
        };
        const delay = Math.min(...choices.concat(closed).map(o => o.end)) - now();
        if (delay < 2147483000) alarm = setTimeout(expire, Math.max(50, delay + 20));
      }
    };
    const attach = (body, event) => {
      body.eventId = event.id;
      if (event.price === 0) {
        const value = code.value.replace(/[-\s]/g,'').toUpperCase();
        if (!/^A1[0-9A-F]{32}$/.test(value)) {
          codeError.textContent = by('이 앱의 설정에서 ‘무료 이벤트 코드 복사’를 누른 뒤 붙여 넣어 주세요.', 'Paste the free event code from this app’s settings.');
          code.setAttribute('aria-invalid','true'); code.focus(); return false;
        }
        body.eventCode = value;
      }
      if (!event.proof) return true;
      const url = input.value.trim();
      if (!/^https?:\/\/(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}(?:[/?#].*)?$/i.test(url) ||
          /[\s\\<>"\u0000-\u001f\u007f-\u009f\u202a-\u202e\u2066-\u2069]/.test(url) || url.length > 2048) {
        error.textContent = by('http:// 또는 https://로 시작하는 공개 게시물 주소를 확인해 주세요.', 'Please enter a public post URL starting with http:// or https://.');
        input.setAttribute('aria-invalid','true'); input.focus(); return false;
      }
      body.proofUrl = url; return true;
    };
    const received = seats => {
      code.value = ''; clearCode();
      box.hidden = true;
      if (seats) showSeats(seats);
      if (prior?.proof && seats?.left === 0) {
        clearTimeout(alarm);
        guide.hidden = closing.hidden = true;
        amount.textContent = by('신청이 접수되었습니다. 이번 신청으로 정원이 모두 찼습니다.', 'Your application was received and filled the last place.') + ' ' + placesFor(seats);
        party.stop();
      }
    };
    return { load, attach, received, lock: on => box.querySelectorAll('input').forEach(el => { el.disabled = on; }) };
  };


  const choices = offerPicker($('event-title'), $('event-until'), spare[0], spare[0].querySelector('#ev-status'), hold, refreshPrice);
  $('send').disabled = true;
  refreshPrice();
  // 탭에 돌아오거나 페이지를 띄워 둔 동안 정가와 이벤트를 갱신한다. 전송 중에는 금액을 바꾸지 않는다.
  const recheck = () => { if (!document.hidden && !busy && !loadingPrice && $('done').hidden) refreshPrice(); };
  document.addEventListener('visibilitychange', recheck);
  window.addEventListener('pageshow', e => { if (e.persisted) recheck(); });
  setInterval(recheck, 120000);


  // ---- 가만히 두면 이 페이지에도 바다가 켜짐. 방문마다 한 번만 저절로 켜지고, 쓰는 중이거나 영상을 보는 중에는 켜지 않음
  const saver = $('saver'), sea = saver.querySelector('video'), IDLE = 30000; let idle = 0, from = null, tick = 0, born = 0, spot = null, behind = [];
  const writing = () => { const el = document.activeElement; return !!el && /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName) && !!el.closest('form'); };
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
