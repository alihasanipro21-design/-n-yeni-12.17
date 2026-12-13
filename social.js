'use strict';
// Hesablar, dostlar, klanlar, mesajlar, profil şəkli.
const crypto = require('crypto');
const fs = require('fs');
const auth = require('./auth');
const CAT = require('./catalog');
const FILE = process.env.DATA_FILE || __dirname + '/data.json';
const R = process.env.UPSTASH_REDIS_REST_URL, RT = process.env.UPSTASH_REDIS_REST_TOKEN;
let db = { users: {}, names: {}, clans: {}, dm: {} }, timer = null;

const redis = async (cmd) => {
  const r = await fetch(R, { method: 'POST', headers: { Authorization: 'Bearer ' + RT }, body: JSON.stringify(cmd) });
  if (!r.ok) throw new Error('redis');
  return (await r.json()).result;
};
const ready = (async () => {
  if (R) { const s = await redis(['GET', 'domino']); if (s) db = JSON.parse(s); }
  else if (fs.existsSync(FILE)) db = JSON.parse(fs.readFileSync(FILE, 'utf8'));
})();
ready.catch((e) => console.error('Məlumat oxunmadı', e.message));
function save() {
  if (timer) return;
  timer = setTimeout(() => {
    timer = null;
    const s = JSON.stringify(db);
    if (R) redis(['SET', 'domino', s]).catch((e) => console.error(e.message));
    else fs.writeFile(FILE, s, () => {});
  }, 1000);
}

const fail = (m) => { const e = new Error(m); e.user = true; throw e; };
const key = (s) => String(s || '').trim().toLocaleLowerCase('az');
const okName = (s) => /^[\p{L}\p{N}_]{3,18}$/u.test(String(s || '').trim()) || fail('Ad 3-18 hərf və ya rəqəm olmalıdır');
const own = (o, k) => Object.hasOwn(o, k) ? o[k] : null;
const hash = (p, salt) => crypto.scryptSync(String(p), salt, 32).toString('hex');
const tries = new Map();

function setName(uid, name) {
  okName(name);
  const k = '#' + key(name);
  if (db.names[k]) fail('Bu ad tutulub');
  db.users[uid] = { name: name.trim(), img: '', friends: [], req: [], clan: '' };
  db.names[k] = uid;
}
const card = (id) => ({ id, name: db.users[id].name, img: db.users[id].img });
const text = (t) => String(t || '').trim().slice(0, 300) || fail('Mesaj boşdur');
const push = (list, m) => { list.push(m); if (list.length > 60) list.shift(); };

async function api(m) {
  await ready;
  if (m.a === 'register' || m.a === 'loginpw') {
    const k = '#' + key(m.name), pass = String(m.pass || '');
    if (m.a === 'register') {
      if (pass.length < 6 || pass.length > 100) fail('Şifrə ən azı 6 simvol olmalıdır');
      const uid = 'p' + crypto.randomBytes(10).toString('hex'), salt = crypto.randomBytes(16).toString('hex');
      setName(uid, m.name);
      Object.assign(db.users[uid], { salt, hash: hash(pass, salt) });
      save();
      return { token: auth.sign(uid), name: db.users[uid].name };
    }
    const t = tries.get(k) || { n: 0, at: Date.now() };
    if (Date.now() - t.at > 600000) { t.n = 0; t.at = Date.now(); }
    if (++t.n > 8) fail('Çox cəhd etdin, 10 dəqiqə gözlə');
    tries.set(k, t);
    const uid = own(db.names, k), u = uid && db.users[uid];
    if (!u || !u.hash || hash(pass.slice(0, 100), u.salt) !== u.hash) fail('Ad və ya şifrə səhvdir');
    tries.delete(k);
    return { token: auth.sign(uid), name: u.name };
  }
  const uid = auth.verify(m.token);
  if (!uid) fail('Hesaba yenidən daxil ol');
  let u = own(db.users, uid);
  if (m.a === 'setname' && !u) { setName(uid, m.name); u = db.users[uid]; save(); }
  if (!u) return { needName: true };
  if (['wallet', 'buy', 'equip', 'skin', 'bonus'].includes(m.a)) {
    const kind = m.kind || 'tile';
    const r = CAT.apply(u.wallet, m.a === 'skin' ? 'equip' : m.a, kind, m.item);
    u.wallet = r.w;
    if (r.err) return { error: r.err, wallet: r.w, bonusLeft: CAT.bonusLeft(r.w), code: true };
    save();
    return { wallet: r.w, bonusLeft: CAT.bonusLeft(r.w) };
  }
  if (m.a === 'rename') {
    okName(m.name);
    const k = '#' + key(m.name), old = '#' + key(u.name), other = own(db.names, k);
    if (other && other !== uid) fail('Bu ad tutulub');
    delete db.names[old]; db.names[k] = uid; u.name = String(m.name).trim();
    save();
    return { name: u.name };
  }
  if (m.a === 'changepass') {
    const np = String(m.newpass || '');
    if (np.length < 6 || np.length > 100) fail('Şifrə ən azı 6 simvol olmalıdır');
    if (u.hash && hash(String(m.pass || '').slice(0, 100), u.salt) !== u.hash) fail('Köhnə şifrə səhvdir');
    u.salt = crypto.randomBytes(16).toString('hex'); u.hash = hash(np, u.salt);
    save();
    return { ok: true };
  }
  if (m.a === 'delete') {
    if (u.hash && hash(String(m.pass || '').slice(0, 100), u.salt) !== u.hash) fail('Şifrə səhvdir');
    for (const id of u.friends.concat(u.req)) { const o = own(db.users, id); if (o) { o.friends = o.friends.filter((x) => x !== uid); o.req = o.req.filter((x) => x !== uid); } }
    for (const o of Object.values(db.users)) { o.friends = o.friends.filter((x) => x !== uid); o.req = o.req.filter((x) => x !== uid); }
    if (u.clan && db.clans[u.clan]) { const c = db.clans[u.clan]; c.members = c.members.filter((x) => x !== uid); if (!c.members.length) delete db.clans[u.clan]; }
    delete db.names['#' + key(u.name)]; delete db.users[uid];
    save();
    return { deleted: true };
  }
  const chatKey = (other) => [uid, other].sort().join(':');
  if (m.a === 'avatar') {
    if (!/^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(m.img) || m.img.length > 30000) fail('Şəkil uyğun deyil');
    u.img = m.img; save();
  } else if (m.a === 'addfriend') {
    const id = own(db.names, '#' + key(m.name));
    if (!id || id === uid) fail('Belə istifadəçi tapılmadı');
    const o = db.users[id];
    if (u.friends.includes(id)) fail('Artıq dostsunuz');
    if (u.req.includes(id)) { u.req = u.req.filter((x) => x !== id); u.friends.push(id); o.friends.push(uid); }
    else if (!o.req.includes(uid)) o.req.push(uid);
    save();
  } else if (m.a === 'clan') {
    okName(m.name);
    if (u.clan) fail('Əvvəlcə klandan çıx');
    const k = '#' + key(m.name);
    (db.clans[k] = db.clans[k] || { name: m.name.trim(), members: [], msgs: [] }).members.push(uid);
    u.clan = k; save();
  } else if (m.a === 'leaveclan' && u.clan) {
    const c = db.clans[u.clan];
    c.members = c.members.filter((x) => x !== uid);
    if (!c.members.length) delete db.clans[u.clan];
    u.clan = ''; save();
  } else if (m.a === 'send') {
    const msg = { from: u.name, text: text(m.text) };
    if (m.to === 'clan') { if (!u.clan) fail('Klanın yoxdur'); push(db.clans[u.clan].msgs, msg); }
    else { if (!u.friends.includes(m.to)) fail('Yalnız dostlara yaza bilərsən'); push(db.dm[chatKey(m.to)] = db.dm[chatKey(m.to)] || [], msg); }
    save();
  }
  const c = u.clan && db.clans[u.clan];
  return {
    me: card(uid), friends: u.friends.map(card), req: u.req.map(card),
    clan: c ? { name: c.name, members: c.members.map(card) } : null,
    msgs: m.chat === 'clan' ? (c ? c.msgs : []) : u.friends.includes(m.chat) ? db.dm[chatKey(m.chat)] || [] : [],
  };
}
// Oyun bitəndə server tərəfindən mükafat (yalnız hesabı olan oyunçulara)
async function reward(uid, amount) {
  await ready;
  const u = own(db.users, uid);
  if (!u || !(amount > 0)) return null;
  u.wallet = CAT.norm(u.wallet); u.wallet.money += amount; save();
  return u.wallet.money;
}
module.exports = { api, reward };
