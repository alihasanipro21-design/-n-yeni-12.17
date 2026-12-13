'use strict';
// Mağaza kataloqu: həm brauzer (window.CATALOG), həm server (require) eyni qiymətləri görür.
(function (root) {
  // id: { n: {az,en,ru,tr}, p: qiymət, bg: daşın fonu, pip: nöqtə rəngi, line: ortadakı xətt }
  const tiles = {
    sumuk: { n: { az: 'Qədim sümük', en: 'Ancient bone', ru: 'Старая кость', tr: 'Eski kemik' }, p: 0, bg: 'linear-gradient(155deg,#f6edd3,#d5c295)', pip: '#3a2a18', line: '#7a6540' },
    klassik: { n: { az: 'Gecə mavisi', en: 'Midnight', ru: 'Полночь', tr: 'Gece mavisi' }, p: 0, bg: '', pip: '', line: '' },
    sedef: { n: { az: 'Sədəf', en: 'Pearl', ru: 'Жемчуг', tr: 'Sedef' }, p: 90, bg: 'linear-gradient(155deg,#fffdfb,#dcd5e8 55%,#f3e6ee)', pip: '#4a3a6a', line: '#8d84a6' },
    qoz: { n: { az: 'Qoz ağacı', en: 'Walnut wood', ru: 'Орех', tr: 'Ceviz ağacı' }, p: 80, bg: 'repeating-linear-gradient(100deg,#6b4226 0 6px,#59361f 6px 11px)', pip: '#f4dfae', line: '#f4dfae88' },
    qobustan: { n: { az: 'Qobustan daşı', en: 'Gobustan stone', ru: 'Камень Гобустана', tr: 'Gobustan taşı' }, p: 120, bg: 'radial-gradient(circle at 30% 20%,#b9a98e,#756751)', pip: '#2b2118', line: '#2b211888' },
    qara: { n: { az: 'Qara mərmər', en: 'Black marble', ru: 'Чёрный мрамор', tr: 'Siyah mermer' }, p: 180, bg: 'linear-gradient(135deg,#2a2a2e,#0d0d10 50%,#26262b)', pip: '#e8d9a8', line: '#e8d9a888' },
    tunc: { n: { az: 'Tunc dövrü', en: 'Bronze age', ru: 'Бронзовый век', tr: 'Tunç çağı' }, p: 200, bg: 'linear-gradient(150deg,#c08a4a,#6e4520 55%,#3f7565)', pip: '#fff0cf', line: '#fff0cf88' },
    saray: { n: { az: 'Şirvanşah sarayı', en: 'Shirvanshah Palace', ru: 'Дворец Ширваншахов', tr: 'Şirvanşah Sarayı' }, p: 300, bg: 'linear-gradient(155deg,#0f5e63,#062f3a)', pip: '#f2c75c', line: '#f2c75c88' },
    yaqut: { n: { az: 'Yaqut', en: 'Ruby', ru: 'Рубин', tr: 'Yakut' }, p: 350, bg: 'linear-gradient(155deg,#b3243a,#4a0b14)', pip: '#ffe3e6', line: '#ffe3e688' },
    zumrud: { n: { az: 'Zümrüd', en: 'Emerald', ru: 'Изумруд', tr: 'Zümrüt' }, p: 350, bg: 'linear-gradient(155deg,#1f9d6a,#08402c)', pip: '#e6fff3', line: '#e6fff388' },
    qizil: { n: { az: 'Qızıl', en: 'Gold', ru: 'Золото', tr: 'Altın' }, p: 500, bg: 'linear-gradient(150deg,#ffe38a,#d9a62b 50%,#b8801a)', pip: '#4a3100', line: '#4a310088' },
  };
  // masanın (lövhənin) fonu
  const tables = {
    yasil: { n: { az: 'Yaşıl məxmər', en: 'Green felt', ru: 'Зелёное сукно', tr: 'Yeşil kadife' }, p: 0, bg: 'radial-gradient(ellipse at center,#2f7a56,#17513a 70%,#0f3526)' },
    xezer: { n: { az: 'Xəzər mavisi', en: 'Caspian blue', ru: 'Каспийская синь', tr: 'Hazar mavisi' }, p: 60, bg: 'radial-gradient(ellipse at center,#2a76a8,#154a73 70%,#0c2f4d)' },
    bordo: { n: { az: 'Bordo məxmər', en: 'Burgundy velvet', ru: 'Бордовый бархат', tr: 'Bordo kadife' }, p: 90, bg: 'radial-gradient(ellipse at center,#8a2a3d,#561523 70%,#34091a)' },
    taxta: { n: { az: 'Palıd taxta', en: 'Oak wood', ru: 'Дуб', tr: 'Meşe ahşap' }, p: 120, bg: 'repeating-linear-gradient(92deg,#8a5a32 0 14px,#7a4d29 14px 15px,#935f36 15px 30px)' },
    mermer: { n: { az: 'Qara mərmər', en: 'Black marble', ru: 'Чёрный мрамор', tr: 'Siyah mermer' }, p: 150, bg: 'radial-gradient(ellipse at 30% 20%,#3a3a42,#17171c 60%,#0b0b0e)' },
    gece: { n: { az: 'Gecə səması', en: 'Night sky', ru: 'Ночное небо', tr: 'Gece gökyüzü' }, p: 200, bg: 'radial-gradient(circle at 20% 30%,#fff9 0 1px,transparent 2px),radial-gradient(circle at 70% 60%,#fff8 0 1px,transparent 2px),radial-gradient(circle at 45% 80%,#fff7 0 1px,transparent 2px),radial-gradient(ellipse at center,#23306b,#0d1233 80%)', size: '60px 60px,80px 80px,50px 50px,auto' },
    xalca: { n: { az: 'Azərbaycan xalçası', en: 'Azerbaijani carpet', ru: 'Азербайджанский ковёр', tr: 'Azerbaycan halısı' }, p: 250, bg: 'repeating-linear-gradient(45deg,#f2c75c33 0 2px,transparent 2px 26px),repeating-linear-gradient(-45deg,#f2c75c33 0 2px,transparent 2px 26px),radial-gradient(ellipse at center,#9c2b2b,#6a1717 75%,#3f0c0c)' },
  };
  // əlavə avatarlar (standart 12 avatar pulsuzdur)
  const avatars = {
    '🐉': 60, '🦈': 80, '🐆': 80, '🦂': 90, '🧿': 100, '🦚': 120, '🦖': 150, '👑': 250,
  };
  const FREE_AVATARS = ['🦁', '🐯', '🐻', '🦊', '🐼', '🐸', '🦉', '🐺', '🐲', '🦅', '🐬', '🦄'];
  const CAT = { tiles, tables, avatars, FREE_AVATARS, START_MONEY: 100, BONUS: 30, BONUS_HOURS: 4, REWARD_WIN: 25, REWARD_PLAY: 5, REWARD_BOT_WIN: 8, REWARD_BOT_PLAY: 2 };

  // ---- Pul kisəsi məntiqi (brauzerdə qonaq üçün, serverdə hesab üçün eyni kod) ----
  const price = (kind, item) => {
    const src = kind === 'tile' ? tiles : kind === 'table' ? tables : kind === 'avatar' ? avatars : null;
    return src && Object.hasOwn(src, item) ? (kind === 'tile' || kind === 'table' ? src[item].p : src[item]) : null;
  };
  function norm(w) {
    w = Object.assign({ money: CAT.START_MONEY, owned: [], skin: 'sumuk', table: 'yasil', avatar: '', bonusAt: 0 }, w || {});
    if (w.v !== 2) { // köhnə format: prefikssiz id-lər, standart daş "klassik" idi
      w.owned = w.owned.map((x) => (String(x).includes(':') ? x : 'tile:' + x));
      if (w.skin === 'klassik') w.skin = 'sumuk';
      w.v = 2;
    }
    if (price('tile', w.skin) === null) w.skin = 'sumuk';
    if (price('table', w.table) === null) w.table = 'yasil';
    return w;
  }
  const has = (w, kind, item) => price(kind, item) === 0 || w.owned.includes(kind + ':' + item);
  // a: wallet | buy | equip | bonus. Xəta olarsa {err: kod} qaytarır.
  function apply(w, a, kind, item, now) {
    w = norm(w); now = now || Date.now();
    if (a === 'bonus') {
      const left = w.bonusAt + CAT.BONUS_HOURS * 3600000 - now;
      if (left > 0) return { w, err: 'wait', left };
      w.money += CAT.BONUS; w.bonusAt = now;
      return { w };
    }
    if (a === 'wallet') return { w };
    if (price(kind, item) === null) return { w, err: 'noitem' };
    if (a === 'buy' && !has(w, kind, item)) {
      const p = price(kind, item);
      if (w.money < p) return { w, err: 'nomoney' };
      w.money -= p; w.owned.push(kind + ':' + item);
    }
    if ((a === 'buy' || a === 'equip') && has(w, kind, item)) {
      if (kind === 'tile') w.skin = item; else if (kind === 'table') w.table = item; else w.avatar = item;
    }
    return { w };
  }
  CAT.norm = norm; CAT.has = has; CAT.apply = apply; CAT.price = price;
  CAT.bonusLeft = (w) => Math.max(0, norm(w).bonusAt + CAT.BONUS_HOURS * 3600000 - Date.now());

  if (typeof module !== 'undefined' && module.exports) module.exports = CAT;
  else root.CATALOG = CAT;
})(typeof window !== 'undefined' ? window : globalThis);
