'use strict';
// Dominoxana qaydaları: Azərbaycan "101" domino (2, 3 və ya 4 nəfər; 4 nəfərdə 2-2 para)
// Qayda sabitləri asanlıqla dəyişdirilə bilər:
const TARGET = 101;            // 101 xala ilk çatan qalib olur
const WHITE_DOUBLE_ALONE = 10; // ağ qoşa [0|0] əldə tək qalanda 10 xal sayılır

function allTiles() {
  const t = [];
  for (let a = 0; a <= 6; a++) for (let b = a; b <= 6; b++) t.push([a, b]);
  return t;
}

const nodeCrypto = require('crypto');
// Təsadüfi say: standart halda kriptoqrafik (proqnozlaşdırıla bilməz); testlərdə rnd verilə bilər
const secureRnd = () => nodeCrypto.randomInt(0, 2 ** 32) / 2 ** 32;

function shuffle(arr, rnd) {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

// ƏDALƏTLİ PAYLAMA
// 1) Fisher-Yates qarışdırma + kriptoqrafik təsadüfilik (hamı üçün bərabər şans).
// 2) Heç kimə "ölü əl" düşməsin: bir əldə çox qoşa və ya xalların çox böyük fərqi olmasın.
//    Qayda pozulursa, daşlar təzədən qarışdırılır (əllər hələ heç kimə göstərilməyib, ona görə ədalətsizlik yoxdur).
const MAX_DOUBLES = 3;      // bir əldə ən çox neçə qoşa ola bilər (7 daşda)
const MAX_PIP_SPREAD = 0.6; // ən ağır və ən yüngül əlin xal fərqi orta əlin 60%-dən çox olmasın
const isDouble = (t) => t[0] === t[1];
function fairHands(hands) {
  const pts = hands.map((h) => h.reduce((s, t) => s + t[0] + t[1], 0));
  const avg = pts.reduce((a, b) => a + b, 0) / pts.length || 1;
  if (hands.some((h) => h.filter(isDouble).length > Math.ceil(MAX_DOUBLES * h.length / 7))) return false;
  return Math.max(...pts) - Math.min(...pts) <= MAX_PIP_SPREAD * avg;
}
function dealFair(n, per, rnd) {
  let tiles, hands;
  for (let k = 0; k < 200; k++) {
    tiles = shuffle(allTiles(), rnd);
    hands = [];
    for (let s = 0; s < n; s++) hands.push(tiles.splice(0, per));
    if (fairHands(hands)) break;
  }
  return { hands, bazar: tiles };
}

// Əldə qalan daşların xalı
function handPoints(hand) {
  if (hand.length === 1 && hand[0][0] === 0 && hand[0][1] === 0) return WHITE_DOUBLE_ALONE;
  return hand.reduce((s, t) => s + t[0] + t[1], 0);
}

class Game {
  constructor(n, opts = {}) {
    if (![2, 3, 4].includes(n)) throw new Error('Oyunçu sayı 2, 3 və ya 4 olmalıdır');
    this.n = n;
    this.rnd = opts.rnd || secureRnd;
    this.target = opts.target || TARGET;
    this.deal = opts.mode === '5' ? 5 : 7;
    this.phone = opts.mode === 'tel';
    this.units = n === 4 ? 2 : n; // 4 nəfərdə iki para
    this.scores = new Array(this.units).fill(0);
    this.round = 0;
    this.winnerUnit = null;
    this.eventSeq = 0;
    this.startRound(null);
  }

  unitOf(seat) { return this.n === 4 ? seat % 2 : seat; }

  startRound(starter) {
    this.round++;
    const d = dealFair(this.n, this.deal, this.rnd);
    this.hands = d.hands;
    this.bazar = d.bazar; // 4 nəfərdə boşdur
    this.chain = [];
    this.ends = null;
    this.passes = 0;
    this.lacks = Array.from({ length: this.n }, () => new Set()); // oyunçunun əlində olmayan rəqəmlər (bot yaddaşı)
    this.phase = 'play';
    this.result = null;
    this.lastEvent = null;
    // Yeni oyunun ilk əlində qoşa ilə başlanır (1|1, yoxdursa növbəti ən kiçik qoşa).
    // Sonrakı əllərdə başlayan istənilən daşla başlaya bilər.
    this.openDouble = null;
    if (starter == null) {
      const f = this.findOpener();
      this.turn = f.seat;
      this.openDouble = f.d;
    } else {
      this.turn = starter;
    }
    this.settle();
  }

  findOpener() {
    for (const d of [1, 2, 3, 4, 5, 6, 0]) {
      for (let s = 0; s < this.n; s++) {
        if (this.hands[s].some(t => t[0] === d && t[1] === d)) return { seat: s, d };
      }
    }
    return { seat: 0, d: null }; // əllərdə qoşa yoxdursa (2-3 nəfər) istənilən daş
  }

  event(seat, type, extra) {
    this.lastEvent = Object.assign({ n: ++this.eventSeq, seat, type }, extra || {});
  }

  // Oyunçunun oynaya biləcəyi gedişlər: [{i, sides:['l'|'r']}]
  moves(seat) {
    const hand = this.hands[seat];
    const out = [];
    for (let i = 0; i < hand.length; i++) {
      const [a, b] = hand[i];
      if (!this.ends) {
        if (this.openDouble != null && !(a === this.openDouble && b === this.openDouble)) continue;
        out.push({ i, sides: ['r'] });
        continue;
      }
      const sides = [];
      if (a === this.ends[0] || b === this.ends[0]) sides.push('l');
      if (a === this.ends[1] || b === this.ends[1]) sides.push('r');
      if (sides.length === 2 && this.ends[0] === this.ends[1]) sides.length = 1;
      if (sides.length) out.push({ i, sides });
    }
    return out;
  }

  noteLack(seat) {
    if (this.ends) { this.lacks[seat].add(this.ends[0]); this.lacks[seat].add(this.ends[1]); }
  }

  canDraw(seat) {
    return this.phase === 'play' && this.turn === seat && this.bazar.length > 0 && this.moves(seat).length === 0;
  }

  // Gedişi uyğun olmayan oyunçu bazar boşdursa avtomatik keçir
  settle() {
    while (this.phase === 'play') {
      if (this.moves(this.turn).length > 0) return;
      if (this.bazar.length > 0) return; // bazardan götürməlidir
      this.passes++;
      this.noteLack(this.turn);
      this.event(this.turn, 'pass');
      if (this.passes >= this.n) { this.endRound('block', null); return; }
      this.turn = (this.turn + 1) % this.n;
    }
  }

  play(seat, i, side, slam) {
    if (this.phase !== 'play') return { error: 'Raund getmir' };
    if (seat !== this.turn) return { error: 'Sənin növbən deyil' };
    const m = this.moves(seat).find(x => x.i === i);
    if (!m) return { error: 'Bu daş qoyula bilməz' };
    if (!m.sides.includes(side)) {
      if (m.sides.length === 1 && this.ends && this.ends[0] === this.ends[1]) side = m.sides[0];
      else return { error: 'Bu tərəfə qoyula bilməz' };
    }
    const [x, y] = this.hands[seat].splice(i, 1)[0];
    let el;
    const k = this.eventSeq + 1; // bu gedişin hadisə nömrəsi (ekranda “son gediş” üçün)
    if (!this.ends) {
      el = { l: x, r: y, by: seat, k };
      this.chain.push(el);
      this.ends = [x, y];
    } else if (side === 'l') {
      el = (y === this.ends[0]) ? { l: x, r: y, by: seat, k } : { l: y, r: x, by: seat, k };
      this.chain.unshift(el);
      this.ends[0] = el.l;
    } else {
      el = (x === this.ends[1]) ? { l: x, r: y, by: seat, k } : { l: y, r: x, by: seat, k };
      this.chain.push(el);
      this.ends[1] = el.r;
    }
    if (slam && !this.hands[seat].length) el.slam = true; // son daş çırpıldı
    this.passes = 0;
    this.event(seat, 'play', { tile: [x, y], side: this.chain.length === 1 ? 'c' : side });
    // Telefon: açıq ucların cəmi 5-ə bölünürsə xal yazılır (ucdakı qoşa iki tərəfi ilə sayılır)
    if (this.phone) {
      const a = this.chain[0], b = this.chain[this.chain.length - 1];
      const sum = this.chain.length === 1 ? a.l + a.r : (a.l === a.r ? 2 * a.l : a.l) + (b.l === b.r ? 2 * b.r : b.r);
      if (sum > 0 && sum % 5 === 0) {
        const u = this.unitOf(seat);
        this.scores[u] += sum;
        this.bonus = { n: this.lastEvent.n, seat, pts: sum };
        if (this.scores[u] >= this.target) {
          this.phase = 'over'; this.winnerUnit = u;
          this.result = { kind: 'phone', winSeat: seat, winUnit: u, points: sum, totals: new Array(this.units).fill(0), hands: this.hands.map(h => h.map(t => t.slice())) };
          return { ok: true };
        }
      }
    }
    if (this.hands[seat].length === 0) { this.endRound('domino', seat); return { ok: true }; }
    this.turn = (this.turn + 1) % this.n;
    this.settle();
    return { ok: true };
  }

  draw(seat) {
    if (!this.canDraw(seat)) return { error: 'Bazardan götürmək olmaz' };
    this.noteLack(seat);
    this.hands[seat].push(this.bazar.pop());
    this.event(seat, 'draw');
    this.settle();
    return { ok: true };
  }

  endRound(kind, seat) {
    const totals = new Array(this.units).fill(0);
    for (let s = 0; s < this.n; s++) totals[this.unitOf(s)] += handPoints(this.hands[s]);
    let winUnit = null, winSeat = null, points = 0;
    if (kind === 'domino') {
      winSeat = seat; winUnit = this.unitOf(seat);
    } else {
      const min = Math.min(...totals);
      const winners = totals.reduce((a, v, u) => (v === min ? a.concat(u) : a), []);
      if (winners.length === 1) {
        winUnit = winners[0];
        let best = Infinity;
        for (let s = 0; s < this.n; s++) {
          if (this.unitOf(s) !== winUnit) continue;
          const p = handPoints(this.hands[s]);
          if (p < best) { best = p; winSeat = s; }
        }
      }
    }
    if (winUnit != null) {
      points = totals.reduce((sum, v, u) => (u === winUnit ? sum : sum + v), 0);
      this.scores[winUnit] += points;
    }
    this.result = {
      kind, winSeat, winUnit, points, totals,
      hands: this.hands.map(h => h.map(t => t.slice())),
    };
    this.nextStarter = winSeat != null ? winSeat : this.turn;
    if (winUnit != null && this.scores[winUnit] >= this.target) {
      this.phase = 'over';
      this.winnerUnit = winUnit;
    } else {
      this.phase = 'roundEnd';
    }
  }

  nextRound() {
    if (this.phase !== 'roundEnd') return false;
    this.startRound(this.nextStarter);
    return true;
  }

  // Oyunçu üçün görünən vəziyyət (başqalarının daşları gizlidir)
  view(seat) {
    const mine = this.phase === 'play' && seat === this.turn;
    return {
      n: this.n, round: this.round, target: this.target,
      scores: this.scores.slice(), myUnit: this.unitOf(seat),
      turn: this.turn, phase: this.phase,
      chain: this.chain, ends: this.ends,
      bazar: this.bazar.length,
      counts: this.hands.map(h => h.length),
      hand: this.hands[seat],
      moves: mine ? this.moves(seat) : [],
      canDraw: this.canDraw(seat),
      result: this.result, winnerUnit: this.winnerUnit,
      lastEvent: this.lastEvent, openDouble: this.openDouble,
      handPts: handPoints(this.hands[seat]),
    };
  }
}

module.exports = { Game, handPoints, allTiles, dealFair, fairHands, TARGET, WHITE_DOUBLE_ALONE };
