'use strict';
// Mağaza pəncərəsi + pul kisəsi (hesabda server, qonaqda telefonun yaddaşı)
(() => {
  const C = window.CATALOG;
  const account = () => !['guest', null].includes(localStorage.getItem('dx_login'));
  const local = () => { try { return JSON.parse(localStorage.getItem('dx_wallet')) || {}; } catch (_) { return {}; } };
  let W = C.norm(account() ? {} : local());
  let tab = 'tiles', timer = null;
  const subs = [];
  const nm = (o) => o.n[I18N.lang] || o.n.az;

  // daş və masa görünüşü üçün CSS (bir dəfə yaradılır)
  const st = document.head.appendChild(document.createElement('style'));
  st.textContent = Object.entries(C.tiles).filter(([, v]) => v.bg).map(([k, v]) =>
    `body[data-skin=${k}]{--tline:${v.line}}body[data-skin=${k}] .tile,.sw-${k}{background:${v.bg}}body[data-skin=${k}] .tile .h b{background:${v.pip};box-shadow:none}`).join('')
    + Object.entries(C.tables).map(([k, v]) => `body[data-table=${k}]{--board-bg:${v.bg};--board-size:${v.size || 'auto'}}`).join('');

  const apply = () => { document.body.dataset.skin = W.skin; document.body.dataset.table = W.table; subs.forEach((f) => f()); };

  async function call(a, kind, item) {
    if (account()) {
      const r = await fetch('/api', { method: 'POST', body: JSON.stringify({ a, kind, item, token: localStorage.getItem('dx_token') }) });
      const d = await r.json();
      if (d.wallet) W = C.norm(d.wallet);
      if (d.error) { const e = new Error(d.code ? t('err.' + d.error) : tServer(d.error)); e.left = d.bonusLeft; e.code = d.error; apply(); throw e; }
      if (!d.wallet) throw new Error(tServer(d.error || ''));
    } else {
      const r = C.apply(W, a, kind, item);
      W = r.w; localStorage.setItem('dx_wallet', JSON.stringify(W)); apply();
      if (r.err) { const e = new Error(t('err.' + r.err)); e.code = r.err; e.left = r.left; throw e; }
    }
    apply();
  }
  const run = (a, kind, item) => call(a, kind, item).then(() => {
    if (kind === 'avatar' && (a === 'equip' || a === 'buy') && C.has(W, 'avatar', item) && window.setAvatar) setAvatar(item);
    render();
  }).catch((e) => { toast(e.message); render(); });
  const fmt = (ms) => { const m = Math.ceil(ms / 60000); return m >= 60 ? Math.floor(m / 60) + 'h ' + (m % 60) + 'm' : m + 'm'; };

  window.Wallet = {
    get: () => W,
    onChange: (f) => subs.push(f),
    refresh: () => call('wallet').catch(() => {}),
    ownedAvatars: () => Object.keys(C.avatars).filter((a) => C.has(W, 'avatar', a)),
    bonusLeft: () => C.bonusLeft(W),
    claim: () => call('bonus').then(() => toast(t('gotBonus', { n: C.BONUS }))).catch((e) => toast(e.code === 'wait' ? t('wait', { t: fmt(e.left || C.bonusLeft(W)) }) : e.message)),
    reward(m) { // oyun bitəndə server göndərir
      if (m.account) call('wallet').catch(() => {}); else { W.money += m.amount; localStorage.setItem('dx_wallet', JSON.stringify(W)); apply(); }
      toast(t('reward', { n: m.amount }), 3500);
    },
  };

  const coin = (n) => `<i style="font-style:normal;color:#c9a642">₼</i> <b>${n}</b>`;
  const tilePrev = (k) => {
    const v = C.tiles[k], pip = v.pip || '#e5e7eb', bg = v.bg || 'linear-gradient(155deg,#2c3a58,#141b2c)', ln = v.line || '#ffffff30';
    const half = (pos) => pos.map(([x, y]) => `<b style="left:${x}px;top:${y}px;background:${pip}"></b>`).join('');
    return `<span class="ptile" style="background:${bg};--tline:${ln}"><i>${half([[5, 5], [19, 19]])}</i><i>${half([[5, 5], [12, 12], [19, 19], [5, 19], [19, 5]])}</i></span>`;
  };
  const prev = (kind, k) => kind === 'tile' ? `<div class="prev" style="background:#12271f">${tilePrev(k)}</div>`
    : kind === 'table' ? `<div class="prev" style="background:${C.tables[k].bg};background-size:${C.tables[k].size || 'auto'}">${tilePrev(W.skin)}</div>`
    : `<div class="prev big">${k}</div>`;

  function render() {
    const root = document.getElementById('pg-shop');
    if (!root || root.hidden) return;
    const kind = { tiles: 'tile', tables: 'table', avatars: 'avatar' }[tab];
    const src = tab === 'tiles' ? C.tiles : tab === 'tables' ? C.tables : C.avatars;
    const cur = { tile: W.skin, table: W.table, avatar: S.avatar }[kind];
    const left = C.bonusLeft(W);
    root.innerHTML = `<div class="phead"><h2>${t('shop')}</h2><span class="pill" style="cursor:default">${coin(W.money)}</span></div>
      <div class="bonus"><b>${t('freeTea')}</b><button id="shBonus" ${left ? 'class="sec"' : ''}>${left ? t('bonusIn', { t: fmt(left) }) : t('claim', { n: C.BONUS })}</button></div>
      <div class="seg shopTabs">${[['tiles', 'tileSkins'], ['tables', 'tableSkins'], ['avatars', 'avatarSkins']].map(([k, l]) => `<button data-tab="${k}" class="${k === tab ? 'on' : ''}">${t(l)}</button>`).join('')}</div>
      <div class="items">${Object.keys(src).map((k) => {
        const has = C.has(W, kind, k), sel = cur === k, p = C.price(kind, k);
        const name = kind === 'avatar' ? '' : nm(src[k]);
        return `<div class="item ${sel ? 'sel' : ''}">${prev(kind, k)}<div class="nm">${name}</div><div class="pr">${has ? t('owned') : coin(p)}</div>
          <button data-k="${k}" ${sel ? 'disabled' : has ? 'class="sec"' : ''}>${sel ? t('selected') : has ? t('select') : t('buy')}</button></div>`;
      }).join('')}</div><div class="sub" style="margin-top:12px">${t('shopHint')}</div>`;
    root.querySelectorAll('[data-tab]').forEach((b) => { b.onclick = () => { tab = b.dataset.tab; render(); }; });
    root.querySelectorAll('.item button').forEach((b) => { b.onclick = () => run(C.has(W, kind, b.dataset.k) ? 'equip' : 'buy', kind, b.dataset.k); });
    const bb = root.querySelector('#shBonus'); if (bb) bb.onclick = () => Wallet.claim().then(render);
  }
  window.renderShop = () => { render(); call('wallet').then(render).catch(() => {}); clearInterval(timer); timer = setInterval(() => { if (!document.getElementById('pg-shop').hidden) render(); else clearInterval(timer); }, 30000); };
  document.addEventListener('langchange', render);
  apply();
  call('wallet').catch(() => {});
})();
