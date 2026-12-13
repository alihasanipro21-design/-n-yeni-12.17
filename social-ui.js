'use strict';
// Giriş forması, hesab API-si, Dostlar pəncərəsi (klan, mesajlar), profil şəkli
(() => {
  const el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };
  const account = () => !['guest', null].includes(localStorage.getItem('dx_login'));
  let chat = '', timer = null, last = '';
  const api = async (a, extra = {}, quiet) => {
    const r = await fetch('/api', { method: 'POST', body: JSON.stringify({ a, token: localStorage.getItem('dx_token'), chat, ...extra }) });
    const d = await r.json();
    if (!r.ok) { if (!quiet) toast(tServer(d.error)); throw new Error(d.error); }
    return d;
  };
  window.api = api;
  const enter = (d) => { localStorage.setItem('dx_token', d.token); localStorage.setItem('dx_name', d.name); localStorage.setItem('dx_login', 'password'); location.reload(); };

  // ad + şifrə ilə giriş (giriş ekranında)
  const nm = el('input', { placeholder: 'İstifadəçi adı', maxLength: 18 }), pw = el('input', { placeholder: 'Şifrə (ən azı 6)', type: 'password' });
  const btn = (text, f, cls = '') => el('button', { textContent: text, onclick: f, className: cls });
  const auth = (a) => api(a, { name: nm.value, pass: pw.value }).then(enter).catch(() => {});
  $('guestBtn').before(nm, pw, btn('Daxil ol', () => auth('loginpw')), btn('Hesab yarat', () => auth('register'), 'sec'));
  for (const i of [nm, pw]) i.style.width = '280px';
  $('toast').style.zIndex = 1001;

  // profil şəkli (yalnız hesabda saxlanır)
  window.pickPhoto = function (e) {
    const f = e.target.files[0]; if (!f) return;
    const img = new Image();
    img.onload = () => {
      const c = el('canvas', { width: 96, height: 96 }), s = Math.min(img.width, img.height);
      c.getContext('2d').drawImage(img, (img.width - s) / 2, (img.height - s) / 2, s, s, 0, 0, 96, 96);
      URL.revokeObjectURL(img.src);
      api('avatar', { img: c.toDataURL('image/jpeg', .8) }).then((d) => { window.ME = d.me; document.dispatchEvent(new Event('avchange')); toast(t('saved')); });
    };
    img.src = URL.createObjectURL(f);
  };
  // hesabın məlumatı (şəkil və ad) yuxarı panel üçün
  window.loadMe = () => account() ? api('me', {}, true).then((d) => { if (d.me) { window.ME = d.me; document.dispatchEvent(new Event('avchange')); } }).catch(() => {}) : Promise.resolve();

  const face = (p) => p.img ? el('img', { src: p.img, className: 'faceimg' }) : el('span', { textContent: '👤', style: 'font-size:26px' });
  const row = (p, ...extra) => el('div', { className: 'frow' }, face(p), el('span', { className: 'f', textContent: p.name }), ...extra);
  const ask = (label, a, root, key = 'name') => {
    const i = el('input', { placeholder: label, maxLength: 18 });
    return el('div', { className: 'row', style: 'margin:8px 0' }, i, btn(t('confirm'), () => api(a, { [key]: i.value }).then((d) => draw(root, d)), ''));
  };

  function draw(root, d) {
    if (d.needName) { root.replaceChildren(el('div', { className: 'phead' }, el('h2', { textContent: t('friends') })), el('div', { className: 'card' }, el('h3', { textContent: t('yourName') }), ask(t('yourName'), 'setname', root))); return; }
    window.ME = d.me;
    const state = JSON.stringify([d.me, d.friends, d.req, d.clan, chat]);
    if (state !== last) {
      last = state;
      const open = (id) => () => { chat = id; last = ''; refresh(root); };
      const people = d.friends.length ? d.friends.map((p) => row(p, btn(t('write'), open(p.id), 'sec'))) : [el('div', { className: 'sub', textContent: t('noFriends') })];
      const clanBox = d.clan
        ? [el('h3', { textContent: t('clan') + ': ' + d.clan.name }), ...d.clan.members.map((p) => row(p)),
          el('div', { className: 'row', style: 'margin-top:8px' }, btn(t('clanChat'), open('clan')), btn(t('leaveClan'), () => { chat = ''; last = ''; api('leaveclan').then((x) => draw(root, x)); }, 'sec'))]
        : [el('h3', { textContent: t('clan') }), ask(t('clanName'), 'clan', root)];
      const msgs = el('div', { className: 'msgbox' });
      const input = el('input', { placeholder: t('msgPh'), maxLength: 300 });
      const sendBox = el('div', { className: 'row' }, input, btn(t('send'), () => input.value.trim() && api('send', { to: chat, text: input.value }).then((x) => { input.value = ''; draw(root, x); })));
      const chatCard = chat ? [el('div', { className: 'card' }, btn('✕ ' + t('close'), () => { chat = ''; last = ''; refresh(root); }, 'sec'), msgs, sendBox)] : [];
      root.replaceChildren(
        el('div', { className: 'phead' }, el('h2', { textContent: t('friends') })),
        el('div', { className: 'card' }, el('div', { className: 'frow' }, face(d.me), el('b', { textContent: d.me.name }))),
        el('div', { className: 'card' }, el('h3', { textContent: t('addFriend') }), ask(t('friendName'), 'addfriend', root),
          ...(d.req.length ? [el('h3', { textContent: t('requests') }), ...d.req.map((p) => row(p, btn(t('accept'), () => api('addfriend', { name: p.name }).then((x) => draw(root, x)))))] : [])),
        el('div', { className: 'card' }, el('h3', { textContent: t('myFriends') }), ...people),
        el('div', { className: 'card' }, ...clanBox),
        ...chatCard);
    }
    const box = root.querySelector('.msgbox');
    if (box) { box.replaceChildren(...(chat ? d.msgs.map((m) => el('p', { textContent: m.from + ': ' + m.text })) : [])); box.scrollTop = 1e9; }
  }
  const refresh = (root) => api('me', {}, true).then((d) => draw(root, d)).catch(() => {});

  window.renderFriends = () => {
    const root = $('pg-friends');
    clearInterval(timer);
    if (!account()) {
      root.replaceChildren(el('div', { className: 'phead' }, el('h2', { textContent: t('friends') })),
        el('div', { className: 'card', style: 'text-align:center' }, el('p', { textContent: t('loginNeeded') }), btn(t('loginBtn'), () => { localStorage.removeItem('dx_login'); location.reload(); })));
      return;
    }
    last = ''; refresh(root);
    timer = setInterval(() => { if (root.hidden) clearInterval(timer); else refresh(root); }, 4000);
  };
  document.addEventListener('langchange', () => { last = ''; if (!$('pg-friends').hidden) window.renderFriends(); });
})();
