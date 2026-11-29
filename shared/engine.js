/* ===== LEGENDA SKRÓTÓW (dodane przy porządkowaniu; kod poniżej działa identycznie jak przed formatowaniem) =====
   Nazw funkcji NIE zmieniono celowo: strona gry (index.html), battle.js i sandbox.html wołają je po nazwie.

   Obiekt Morty m:  s = id gatunku (indeks w SP)   l = poziom   xp   hp
                    iv = [HP, Atk, Def, Spd] (1-16)   sx = stacki buff/debuff [0 nieużywane, 1 Atk, 2 Def, 3 Spd, 4 Accuracy, 5 Evade, 6 Crit, 7 Next Attack] albo null
                    ps = statusy {poison, paralyze} albo null   ap = zużyte AP {nazwa ruchu: ile razy}   eq = ruchy wybrane w Labie albo null
                    id = unikalny numer (decki)   lg = przyrost statystyk z ostatniego awansu
   XP:               xpn(l) = próg XP do następnego poziomu Morty (l^3), xpOf() XP za wygraną, win() dzieli XP 2:1:1 (B.fo = Mortys, którzy walczyli, B.tr = 1 walka z trenerem)
   Statystyki:      st(m,i,l,v)  statystyka i (0 HP, 1 Atk, 2 Def, 3 Spd) na poziomie l z IV v      ef(m,i)  to samo ze stackami (tylko ≥1)
                    raw(s,i,l,v) wzór bazowy   band/rng  przedział IV, który daje tę samą wartość   mk(s,l)  nowy Morty z losowymi IV
   Mnożniki:        mul(i,n)  mnożnik stacka n (tylko Accuracy/Evade: n/15)   bst(m,i) stack ograniczony do ±SMAX   Atk/Def/Spd: 1.25 na stack (BFS) w dmg() i ef()   crc(m)  szansa na crita w %
                    tm(typAtaku,typObrońcy)  mnożnik typów (1.75 / 0.75 / 1)   aca(a,d,x)  skuteczność x po uwzględnieniu Accuracy atakującego i Evade obrońcy
   Ruchy:           known(m) znane   mvs(m) wybrane do walki   apl(m,ruch) AP pozostałe   bmv(m) ruchy w walce (Squirm gdy brak AP)   emv(e) wybór ruchu wroga
                    fxs/pw  efekty / moc ruchu z danych
   Walka:           ev(B,zdarzenie) wysyła zdarzenie do ekranu   hitS = jeden atak (generator)   endS = koniec tury (trucizna, KO, nagrody)
                    setps = nałóż status   ptick = tick trucizny   drn = kradzież życia   afx = nałóż buff/debuff   win = nagrody po wygranej
                    sku/pxp/pxs = seria XP / XP gracza / XP gracza z bonusem serii   actMove/actChip/actItem/actSwap = akcje gracza
   Zdarzenia (k): used miss hit stat status para poison recoil absorb heal tagout jump faint defeated allfaint caught xp lvl learn plvl streak flurbos drop msg chipfx
   ===== */

/* ===== engine.js: GAME LOGIC (pure calculations). No DOM, no localStorage, no battle log, no redraw.
   Reads the tables and numbers from data.js (SP, MV, DIM, ROAM, CHANCE, RAR, STK, SMAX, CRB, CRM, EVO, SHOP, HEAL, PZC, SKB, SKN, DKN, DEVNAME ...).
   Contents: stats and IVs, damage, spawn roll, battle engine, progression (seeds, evolution, heal, fight start / end),
   shop, team and storage, Move Lab, decks, test account. The page only shows texts and screens and calls save(). Tests: tests/test_engine.js ===== */
// --- random helper ---
const rnd = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
// --- stat stacks (buffs / debuffs) ---
const STRV = k => STK[k] || 0;
const mul = (i, n) => {
    n = n | 0;
    let u = i >= 4 ? 15 : 4;
    return n >= 0 ? 1 + n / u : 1 / (1 + (-n) / u);
};
// Critical hit chance in percent: CRB + 10 per Crit stack, clamped to 0-100
const crc = a => Math.max(0, Math.min(100, CRB + 10 * ((a.sx && a.sx[6]) || 0)));
// --- stats and IVs ---
// raw stat of species s, stat i (0 HP,1 Atk,2 Def,3 Spd), level l, IV v (1-16). Perfect IV 16 = table value; IV 1 = minus 30 at level 100.
const raw = (s, i, l, v) => Math.round(SP[s].a[i] + (SP[s].b[i] - SP[s].a[i]) * (l - 5) / 95 - 30 * (16 - v) / 15 * Math.pow(l / 100, 1.09));
const band = (s, i, l, v) => {
    let t = raw(s, i, l, v);
    let lo = v;
    let hi = v;
    while (lo > 1 && raw(s, i, l, lo - 1) == t) {
        lo--;
    }
    while (hi < 16 && raw(s, i, l, hi + 1) == t) {
        hi++;
    }
    return [lo, hi];
};
const st = (m, i, l = m.l, v = m.iv[i]) => raw(m.s, i, l, v);
// stat with stacks: 1.25 per stack (Atk / Def / Spd), same factor as in dmg(); Accuracy / Evade still use mul()
const ef = (m, i) => Math.max(1, st(m, i) * Math.pow(BFS, bst(m, i)));
const rng = (m, i) => band(m.s, i, m.l, m.iv[i]);
const mk = (s, l) => {
    let a = [rnd(1, 16), rnd(1, 16), rnd(1, 16)];
    let m = { s, l, xp: 0, iv: [Math.floor((a[0] + a[1] + a[2]) / 3), ...a] };
    m.hp = st(m, 0);
    return m;
};
// --- type matchup (rock beats scissors, scissors beats paper, paper beats rock) ---
const BEATS = { rock: "scissors", scissors: "paper", paper: "rock" };
const tm = (mt, dt) => mt == "normal" || !dt || dt == "none" ? 1 : BEATS[mt] == dt ? TME : BEATS[dt] == mt ? TMW : 1; // effective (sensational) x1.75, ineffective (pathetic) x0.75
// --- damage and accuracy ---
// Damage = ( power * base strength * buff factor * level factor + 2 ) * type * random roll 85-100%.
//  base strength = AA/DD + 0.5 * (1 - AA/DD)  (attack/defense ratio pulled towards 1: ratio 2 gives 1.5, not 2)
//  buff factor   = 1.25 per attacker Atk stack, 1.25 per defender Def stack taken away (a debuff = 0.8 per stack), stacks capped at +-SMAX
//  level factor  = (10 + 2 * effective level) / DLV ; a lower-level attacker is pulled LVPULL of the way up to the defender's level
const bst = (m, i) => Math.max(-SMAX, Math.min(SMAX, (m.sx && m.sx[i]) | 0));
function dmg(a, d, n, pv) {
    let mv = MV[n];
    let q = st(a, 1) / st(d, 2);
    let base = q + 0.5 * (1 - q);
    let bf = Math.pow(BFS, bst(a, 1) - bst(d, 2));
    let le = a.l >= d.l ? a.l : a.l + (d.l - a.l) * LVPULL;
    let lf = (10 + 2 * le) / DLV;
    let x = ((pv || mv.p) * base * bf * lf + 2) * tm(mv.t, SP[d.s].ty);
    return Math.max(1, Math.floor(x * rnd(85, 100) / 100));
}
const aca = (a, d, x) => Math.min(100, x * mul(4, a.sx ? a.sx[4] || 0 : 0) / mul(5, d.sx ? d.sx[5] || 0 : 0));
// --- moves: which a Morty knows / fights with, AP, move data helpers ---
const known = m => SP[m.s].ls.filter(x => m.l >= x[0]).map(x => x[1]);
// Moves a Morty fights with: the ones picked in the Lab (m.eq), otherwise its 4 most recently learned
const mvs = m => {
    let k = known(m);
    let q = m.eq ? m.eq.filter(n => k.includes(n)).slice(0, 4) : [];
    return q.length ? q : k.slice(-DEFMV);
};
const apl = (p, n) => MV[n].ap - ((p.ap || {})[n] || 0);
const bmv = p => {
    let q = mvs(p);
    return q.every(n => apl(p, n) < 1) ? ["Squirm"] : q;
};
const fxs = n => {
    let m = MV[n];
    return m.stg ? m.stg.flatMap(x => x.fx || []) : (m.fx || []);
};
const pw = n => {
    let m = MV[n];
    return m.p || (m.stg || []).reduce((a, x) => a || x.p || 0, 0);
};
// --- wild Morty spawn roll for dimension d (returns an index in SP or -1) ---
function roll(d) {
    for (const q of ROAM) {
        if (Math.random() * 100 < (q.home[d] ?? q.base)) {
            return q.id;
        }
    }
    let pool = DIM[d][1];
    let av = RAR.filter(r => pool.some(i => SP[i].r == r));
    if (!av.length) {
        return -1;
    }
    let x = Math.random() * av.reduce((a, r) => a + CHANCE[r], 0);
    let r = av.find(r => (x -= CHANCE[r]) < 0) || av[0];
    let c = pool.filter(i => SP[i].r == r);
    return c[rnd(0, c.length - 1)];
}
/* ===== BATTLE ENGINE =====
   Battle object B = {e: enemy Morty, over, n: events counter, spot, caught, where, out: function that receives every event}.
   Player state G is passed in. The engine never touches the screen, the log text or localStorage.
   Everything visible in a fight is an EVENT object {k: kind, ...}; the page turns events into text and icons (fmt in the HTML).
   Action functions (actMove, actChip, actItem, actSwap) return: a generator (the page plays it step by step), 'redraw' (nothing to play,
   just redraw the screen, an event/message was emitted) or undefined (do nothing).
   Pause tokens yielded by the generators: undefined = full pause, 'part' = short pause between parts of one move,
   'rest' = the rest of the full pause after the last part, 'swap' = pause used after a swap. The page decides how long each lasts. */
const leadOf = G => G.mons.slice(0, 5).find(m => m.hp > 0);
// Enemy move choice: only moves that still have AP; when all are out of AP the enemy uses Squirm (like the player). Spends 1 AP.
const emv = e => {
    let l = bmv(e).filter(n => apl(e, n) >= 1);
    let n = l[rnd(0, l.length - 1)];
    if (MV[n].ap != Infinity) {
        (e.ap = e.ap || {})[n] = (e.ap[n] || 0) + 1;
    }
    return n;
};
// The enemy's whole attack: the move itself, plus Squirm recoil damage to the enemy if the move worked.
function* enemyHit(B, e, p) {
    let n = emv(e);
    let ok = yield* hitS(B, e, p, n);
    if (MV[n].rec && ok && e.hp > 0) {
        let x = Math.min(e.hp, dmg(e, e, "Squirm Recoil"));
        e.hp -= x;
        ev(B, { k: 'recoil', m: e, x });
        yield;
    }
    return ok;
}
function ev(B, e) {
    B.n = (B.n | 0) + 1;
    if (B.q) {
        B.q.push(e);
    }
    else if (B.out) {
        B.out(e);
    }
}
// --- status effects (poison, paralyze) ---
function setps(B, d, k, c) {
    if (d.hp <= 0 || (c != null && Math.random() * 100 >= c)) {
        return;
    }
    d.ps = d.ps || {};
    if (d.ps[k] && k != 'paralyze') {
        return;
    }
    d.ps[k] = 1;
    ev(B, { k: 'status', m: d, s: k });
} // paralyze is shown (animation + text) every time it lands, even on a Morty that is already paralyzed; poison on an already poisoned Morty is still ignored
function ptick(B, m) {
    if (m && m.hp > 0 && m.ps && m.ps.poison) {
        let x = Math.min(m.hp, Math.max(1, Math.round(st(m, 0) * .08)));
        m.hp -= x;
        ev(B, { k: 'poison', m, x });
    }
}
// --- life steal: heals rg percent of the damage the attack would deal ---
function drn(B, a, r, q) {
    if (!q.rg || a.hp <= 0) {
        return;
    }
    let h = Math.min(st(a, 0) - a.hp, Math.max(1, Math.round(r * q.rg / 100)));
    if (h > 0) {
        a.hp += h;
        ev(B, { k: 'absorb', m: a, h });
    }
}
// --- buff / debuff stacks ---
const afx = (B, a, d, f) => {
    let t = f[0] == "enemy" || f[0] == "enemyup" ? d : a; // enemyup = raises the enemy's stat (Sprout)
    let s = f[0] == "self" || f[0] == "enemyup" ? 1 : -1;
    t.sx = t.sx || [0, 0, 0, 0, 0, 0, 0, 0];
    f[1].forEach(i => t.sx[i] = Math.max(i == 7 ? 0 : -SMAX, Math.min(SMAX, (t.sx[i] || 0) + s * STRV(f[2])))); // stat 7 (Next Attack) has no debuff side: 0-6 stacks
    ev(B, { k: 'stat', m: t, st: f[1].slice(), up: s > 0, str: f[2] });
};
// --- player XP, XP streak, level ups ---
function sku(G) {
    G.sk = Math.min(SKN, (G.sk || 0) + 1);
}
function pxp(G, B, n) {
    G.pl.xp += n;
    while (G.pl.xp >= G.pl.l * 100) {
        G.pl.xp -= G.pl.l * 100;
        G.pl.l++;
        ev(B, { k: 'plvl', l: G.pl.l });
    }
}
function pxs(G, B, n) {
    let k = G.sk || 0;
    let b = Math.round(n * SKB * k);
    pxp(G, B, n + b);
    if (b) {
        ev(B, { k: 'streak', pct: Math.round(SKB * k * 100), b });
    }
}
// --- item drop after a won fight: returns {k, n, q} or null ---
const rollDrop = () => {
    let t = DROPS.reduce((a, d) => a + d.w, 0);
    let x = Math.random() * t;
    let d = DROPS.find(d => (x -= d.w) < 0) || DROPS[0];
    if (!d) {
        return null;
    }
    return { k: d.k, n: SHOP.find(y => y.k == d.k).n, q: rnd(d.q[0], d.q[1]) };
};
// --- a won fight: Morty XP, Morty level ups, new moves, player XP, Flurbos ---
// XP needed for the next Morty level = level^3 (level 20 -> 8000)
const xpn = l => l * l * l;
// remembers every Morty of the player that was on the field in this fight (they share the XP)
function fo(B, m) {
    B.fo = B.fo || [];
    if (!B.fo.includes(m)) {
        B.fo.push(m);
    }
}
// XP one Morty p earns for beating e (before the split): floor-ed by the caller after its share
const xpOf = (p, e, B) => {
    let sp = SP[e.s];
    let base = (sp.xp ?? BXP[RAR.indexOf(sp.r)] ?? BXP[0]) * e.l / XPDIV;
    let lm = Math.max(XLVMIN, Math.min(1, 1 - XLVS * (p.l - e.l)));
    return base * lm * (B.tr ? XTRN : XWILD);
};
// gives x XP to p and handles level ups; lead = the Morty on the field (full animation events), others only get text messages
function gain(B, p, x, lead) {
    let n = SP[p.s].n;
    p.xp += x;
    ev(B, lead ? { k: 'xp', m: p, x } : { k: 'msg', id: 'txt', t: `${n} gained ${x} XP points!` });
    while (p.xp >= xpn(p.l) && p.l < 100) {
        p.xp -= xpn(p.l);
        let o = [0, 1, 2, 3].map(i => st(p, i));
        p.l++;
        let g = [0, 1, 2, 3].map(i => st(p, i) - o[i]);
        p.hp += g[0];
        p.lg = g;
        ev(B, lead ? { k: 'lvl', m: p, l: p.l, g } : { k: 'msg', id: 'txt', t: `${n} grew to level ${p.l}!` });
        SP[p.s].ls.filter(y => y[0] == p.l).forEach(y => {
            ev(B, lead ? { k: 'learn', m: p, mv: y[1] } : { k: 'msg', id: 'txt', t: `${n} learned ${y[1]}!` });
            if (p.eq && p.eq.length < 4) {
                p.eq.push(y[1]);
            }
        });
    }
}
function win(G, B, p, e) {
    fo(B, p);
    let ps = B.fo.filter(m => G.mons.includes(m));
    if (!ps.includes(p)) {
        ps.unshift(p);
    }
    let tot = XSPL + ps.length - 1;
    for (let m of [p, ...ps.filter(m => m !== p)]) {
        gain(B, m, Math.floor(xpOf(m, e, B) * (m === p ? XSPL : 1) / tot), m === p);
    }
    pxs(G, B, 10 + e.l * 2);
    sku(G);
    let g = 3 + e.l;
    G.c += g;
    ev(B, { k: 'flurbos', g });
    for (let j = 0; j < DROPN; j++) {
        let dr = rollDrop();
        if (dr) {
            G.it[dr.k] = (G.it[dr.k] || 0) + dr.q;
            ev(B, { k: 'drop', id: dr.k, n: dr.n, q: dr.q });
        }
    }
}
// --- one attack by a on d with move n (a generator: every visible step is a yield) ---
function* hitS(B, a, d, n) {
    let mv = MV[n];
    let single = !mv.stg || mv.stg.length == 1; // a staged move with only one part (e.g. The End: yellow button, one hit) behaves like a normal single-hit move
    let used = 0;
    let ok = 0;
    if (a.ps && a.ps.paralyze && Math.random() < PZC) {
        ev(B, { k: 'para', m: a });
        yield;
        return 0;
    }
    const U = () => {
        if (!used) {
            used = 1;
            ev(B, { k: 'used', m: a, n });
        }
    };
    const parts = mv.stg || [mv];
    let sh = 0;
    let plLanded = 0; // did this move paralyze the enemy? (used by parts marked ifp)
    let cmc = 0; // Current move crit: extra crit chance in percent, set by a part with cc and valid until this move ends
    for (let pi = 0; pi < parts.length; pi++) {
        const q = parts[pi];
        if (q.ifp && !plLanded) {
            continue; // ifp = this part only happens if an earlier part paralyzed the enemy (Static Shock)
        }
        if (a.hp <= 0 || d.hp <= 0) {
            break;
        }
        let en = (q.fx || []).some(f => f[0] == "enemy");
        if (q.acc && Math.random() * 100 >= (q.p || q.ps || en ? aca(a, d, q.acc) : q.acc)) {
            if (!single) {
                continue;
            } // staged move: a part that fails is not shown at all; if nothing works the whole move shows one "missed" line (see below)
            ev(B, { k: 'miss', m: a, n });
            sh = 0;
            yield;
            continue;
        }
        ok = 1;
        let r = 0;
        let acts = [];
        if (q.cc != null) {
            acts.push(() => {
                cmc = Math.max(0, Math.round(q.cc * 100)); // cc 0.6 = +60 percentage points of crit chance for the rest of this move
                ev(B, { k: 'cmc', m: a, x: cmc });
            });
        }
        if (q.p) {
            acts.push(() => {
                const self = q.pt == "self"; // pt:"self" = this damage part hits the user (Fire Play)
                const tg = self ? a : d;
                let t = tm(mv.t, SP[tg.s].ty);
                r = dmg(a, tg, n, q.p);
                let nx = a.sx && a.sx[7] > 0 ? NAM[Math.min(SMAX, a.sx[7])] : 1; // Next Attack: the first damaging hit is multiplied, then the stacks are used up
                if (nx > 1) {
                    r = Math.max(1, Math.round(r * nx));
                    a.sx[7] = 0;
                }
                let cr = a !== tg && Math.random() * 100 < Math.min(100, crc(a) + cmc);
                if (cr) {
                    r = Math.max(1, Math.round(r * CRM));
                }
                let x = Math.min(tg.hp, r);
                tg.hp -= x;
                if (single) {
                    U();
                }
                if (self) {
                    ev(B, { k: 'recoil', m: a, x }); // shown as "hurt itself", like Squirm recoil
                } else {
                    ev(B, { k: 'hit', n, x, t, cr, single, nx });
                }
            });
        }
        if (q.rg && q.p) {
            acts.push(() => drn(B, a, r, q));
        }
        (q.fx || []).forEach(f => f[1].forEach(i => acts.push(() => {
            if (f[0] == "enemy" && d.hp <= 0) {
                return;
            }
            if (f[3] != null && Math.random() * 100 >= f[3]) {
                return;
            }
            afx(B, a, d, [f[0], [i], f[2]]);
        })));
        [].concat(q.ps || []).forEach(k => acts.push(() => {
            const t = q.pt == "self" ? a : d; // pt:"self" = the status hits the user (Existential Dread)
            const had = !!(d.ps && d.ps.paralyze);
            if (t.hp > 0) {
                setps(B, t, k, q.pc);
            }
            if (t === d && k == "paralyze" && !had && d.ps && d.ps.paralyze) {
                plLanded = 1;
            }
        }));
        for (let ai = 0; ai < acts.length; ai++) {
            let ac = acts[ai];
            let c = B.n | 0;
            if (single) {
                U();
                ac();
            }
            else { // multi-part move: collect what this action shows, put the "used X!" line before it the first time
                let qq = B.q = [];
                try {
                    ac();
                }
                finally {
                    B.q = null;
                }
                if (!used && qq.length) {
                    used = 1;
                    ev(B, { k: 'used', m: a, n });
                }
                qq.forEach(x => {
                    if (B.out) {
                        B.out(x);
                    }
                });
            }
            if ((B.n | 0) > c) {
                let mo = ai < acts.length - 1 || pi < parts.length - 1;
                sh = mo;
                yield mo ? 'part' : undefined;
            }
        }
    }
    if (!single && !used) {
        ev(B, { k: 'miss', m: a, n });
        sh = 0;
        yield;
    }
    if (sh) {
        yield 'rest';
    }
    return ok;
}
// --- end of a turn: poison, defeat, win, faint ---
function* endS(G, B, p) {
    fo(B, p);
    if (!B.over) {
        for (const m of [p, B.e]) {
            let c = B.n | 0;
            ptick(B, m);
            if ((B.n | 0) > c) {
                yield;
            }
        }
        if (B.e.hp <= 0) {
            ev(B, { k: 'defeated', m: B.e });
            yield;
            win(G, B, p.hp > 0 ? p : leadOf(G) || p, B.e);
            B.over = 1;
        }
        else if (!leadOf(G)) {
            ev(B, { k: 'allfaint' });
            B.over = 1;
        }
        else if (p.hp <= 0) {
            ev(B, { k: 'faint', m: p, next: leadOf(G) });
        }
    }
    if (B.over) {
        G.mons.forEach(m => {
            m.sx = null;
            m.ps = null;
        });
    }
}
// --- player actions ---
function actMove(G, B, i) {
    if (B.over) {
        return;
    }
    let p = leadOf(G);
    let e = B.e;
    let l = bmv(p);
    let pm = l[i];
    if (!pm) {
        return;
    }
    if (apl(p, pm) < 1) {
        ev(B, { k: 'msg', id: 'noap', n: pm });
        return 'redraw';
    }
    if (MV[pm].ap != Infinity) {
        (p.ap = p.ap || {})[pm] = (p.ap[pm] || 0) + 1;
    }
    let o = ef(p, 3) >= ef(e, 3) ? [0, 1] : [1, 0];
    return (function* () {
        for (let w of o) {
            if (p.hp <= 0 || e.hp <= 0) {
                break;
            }
            if (w) {
                yield* enemyHit(B, e, p);
            }
            else {
                let ok = yield* hitS(B, p, e, pm);
                if (MV[pm].rec && ok) {
                    let x = Math.min(p.hp, dmg(p, p, "Squirm Recoil"));
                    p.hp -= x;
                    ev(B, { k: 'recoil', m: p, x });
                    yield;
                }
            }
        }
        yield* endS(G, B, p);
    })();
}
function actChip(G, B) {
    if (B.over) {
        return;
    }
    if (G.it.chip < 1) {
        ev(B, { k: 'msg', id: 'nochip' });
        return 'redraw';
    }
    if (collFull(G)) {
        ev(B, { k: 'msg', id: 'boxfull' });
        return 'redraw';
    }
    G.it.chip--;
    let e = B.e;
    let p = leadOf(G);
    let ok = e.hp <= .4 * st(e, 0);
    return (function* () {
        ev(B, { k: 'msg', id: 'chipused' });
        yield;
        ev(B, { k: 'chipfx', ok });
        yield;
        if (ok) {
            e.hp = st(e, 0);
            e.ap = {};
            e.sx = null;
            e.ps = null;
            let t = G.mons.length < 5;
            (t ? G.mons : G.box).push(e);
            B.caught = e;
            B.where = t ? "your team" : "storage";
            ev(B, { k: 'caught', m: e });
            pxs(G, B, 30 + e.l * 3);
            sku(G);
            B.over = 1;
        }
        else {
            ev(B, { k: 'msg', id: 'chipfail' });
            yield;
            yield* enemyHit(B, e, p);
        }
        yield* endS(G, B, p);
    })();
}
function actItem(G, B, k) {
    k = k || "potion";
    let p = leadOf(G);
    let h = HEAL[k];
    if (B.over || !h || G.it[k] < 1 || !p) {
        return;
    }
    G.it[k]--;
    return (function* () {
        let b = p.hp;
        p.hp = Math.min(st(p, 0), p.hp + h[0]);
        ev(B, { k: 'heal', m: p, name: h[1], x: p.hp - b });
        yield;
        yield* enemyHit(B, B.e, p);
        yield* endS(G, B, p);
    })();
}
function actSwap(G, B) {
    let p = leadOf(G);
    if (B.over || G.mons.slice(0, 5).filter(m => m.hp > 0).length < 2) {
        ev(B, { k: 'msg', id: 'noswap' });
        return 'redraw';
    }
    return (function* () {
        ev(B, { k: 'tagout', m: p });
        yield 'swap';
        G.mons.splice(G.mons.indexOf(p), 1);
        G.mons.splice(Math.min(5, G.mons.length), 0, p);
        ev(B, { k: 'jump', m: leadOf(G) });
        yield 'swap';
        yield* enemyHit(B, B.e, leadOf(G));
        yield* endS(G, B, leadOf(G));
    })();
}
/* ===== PROGRESSION AND FIGHT SETUP (pure logic; the page does texts, confirm(), save() and redraw) ===== */
// Full heal of the whole team: HP, buffs/debuffs, status and AP. Used by the Heal button and after losing a fight.
function healTeam(G) {
    G.sk = 0;
    G.mons.forEach(m => {
        m.hp = st(m, 0);
        m.sx = null;
        m.ps = null;
        m.ap = {};
    });
}
// Level Up Seed on Morty m. Returns null when it is not allowed (no seed, Lv 100), otherwise {g: gains [HP,Atk,Def,Spd], learned: [new move names]}.
// The caller makes sure no fight is running.
function useSeed(G, m) {
    if (!m || G.it.seed < 1 || m.l >= 100) {
        return null;
    }
    G.it.seed--;
    let o = [0, 1, 2, 3].map(i => st(m, i));
    m.l++;
    let g = [0, 1, 2, 3].map(i => st(m, i) - o[i]);
    if (m.hp > 0) {
        m.hp += g[0];
    }
    m.lg = g;
    let learned = SP[m.s].ls.filter(y => y[0] == m.l).map(y => y[1]);
    learned.forEach(n => {
        if (m.eq && m.eq.length < 4) {
            m.eq.push(n);
        }
    });
    return { g, learned };
}
// --- evolution (EVO in data.js: {from species: {to, n copies needed}}) ---
const evoAll = G => G.mons.concat(G.box);
const evoHave = (G, m) => evoAll(G).filter(x => x.s == m.s).length >= EVO[m.s].n; // are there enough copies of this species
// Checks an evolution of m that uses up the Set X of other Mortys. Returns null when OK, 'bad' (no evolution / wrong number selected) or 'keep' (the team would be empty).
function evoCheck(G, m, X) {
    let e = m && EVO[m.s];
    if (!e || X.size != e.n - 1) {
        return 'bad';
    }
    if (!G.mons.filter(x => !X.has(x)).length) {
        return 'keep';
    }
    return null;
}
// Does the evolution (call evoCheck first): used-up Mortys are deleted, m keeps its level, XP and IVs.
function evoApply(G, m, X) {
    let e = EVO[m.s];
    G.mons = G.mons.filter(x => !X.has(x));
    G.box = G.box.filter(x => !X.has(x));
    m.s = e.to;
    m.hp = st(m, 0);
    m.sx = null;
    m.ps = null;
    m.ap = {};
    m.eq = null;
}
// --- starting a fight ---
// Builds the wild Morty: level = lowest level in the 5 team slots. IV cap: when the same map spot (spot) just showed the same species, each IV is at most the IV seen there before
// (SPN = spawn state of the page {d, iv:{spot:{s,iv}}, ...}). Also clears buffs and status of the whole team.
function spawnEnemy(G, d, id, spot, SPN) {
    let lv = Math.min(...G.mons.slice(0, 5).map(m => m.l));
    let e = mk(id, lv);
    if (spot != null && SPN && SPN.d == d) {
        SPN.iv = SPN.iv || {};
        let p = SPN.iv[spot];
        if (p && p.s == id) {
            for (let i = 1; i < 4; i++) {
                e.iv[i] = Math.min(e.iv[i], p.iv[i]);
            }
            e.iv[0] = Math.floor((e.iv[1] + e.iv[2] + e.iv[3]) / 3);
            e.hp = st(e, 0);
        }
        SPN.iv[spot] = { s: id, iv: e.iv.slice() };
    }
    G.mons.forEach(m => {
        m.sx = null;
        m.ps = null;
    });
    return e;
}
// --- leaving a fight (Continue button) ---
// A Morty caught or defeated on a map spot is gone: that spot is empty, the spot the player left before is re-rolled. After losing the whole team is healed.
// Returns {lost}; when lost, the page shows the healing center.
function endFight(G, B, SPN) {
    if (B && B.spot != null && SPN && SPN.d == G.dim && (B.caught || B.e.hp <= 0)) {
        if (SPN.iv) {
            delete SPN.iv[B.spot];
            if (SPN.pend != null) {
                delete SPN.iv[SPN.pend];
            }
        }
        if (SPN.pend != null && SPN.pend != B.spot) {
            SPN.m[SPN.pend] = roll(G.dim);
        }
        SPN.pend = B.spot;
        SPN.m[B.spot] = -1;
    }
    let lost = !!(B && B.over && !leadOf(G));
    if (lost) {
        healTeam(G);
    }
    return { lost };
}
/* ===== STEP 7: SHOP, TEAM / STORAGE, MOVE LAB, DECKS (pure logic; the page does texts, selection state, save() and redraw) ===== */
// --- unique Morty ids (decks refer to Mortys by id). Gives an id to every Morty that has none or a duplicate, and keeps G.nid above all ids ---
function assignIds(G) {
    let a = G.mons.concat(G.box);
    let u = new Set();
    let n = Math.max(G.nid || 1, 1 + Math.max(0, ...a.map(m => m.id || 0)));
    a.forEach(m => {
        if (!m.id || u.has(m.id)) {
            m.id = n++;
        }
        u.add(m.id);
    });
    G.nid = n;
}
// --- shop: buys 1 item with key k. Returns {ok:false, err:'none'|'poor'} or {ok:true, item, count} ---
function shopBuy(G, k) {
    let x = SHOP.find(y => y.k == k);
    if (!x) {
        return { ok: false, err: 'none' };
    }
    if (G.c < x.p) {
        return { ok: false, err: 'poor' };
    }
    G.c -= x.p;
    G.it[x.k]++;
    return { ok: true, item: x, count: G.it[x.k] };
}
// --- team and storage (team = up to 5 Mortys in G.mons, storage = G.box). All return true when something changed ---
function teamToBox(G, i) {
    if (G.mons.length < 2 || !G.mons[i]) {
        return false;
    }
    G.box.push(G.mons.splice(i, 1)[0]);
    return true;
}
function teamFromBox(G, i) {
    if (G.mons.length >= 5 || !G.box[i]) {
        return false;
    }
    G.mons.push(G.box.splice(i, 1)[0]);
    return true;
}
function teamSwap(G, bi, ti) {
    let m = G.box[bi];
    let o = G.mons[ti];
    if (!m || !o) {
        return false;
    }
    G.mons[ti] = m;
    G.box[bi] = o;
    return true;
}
function teamLead(G, i) {
    if (!G.mons[i]) {
        return false;
    }
    G.mons.unshift(G.mons.splice(i, 1)[0]);
    return true;
}
// --- Move Lab: equip / unequip the j-th known move of Morty m (max 4, min 1). Returns null when fine, or 'last' / 'full' (refused) ---
function moveToggle(m, j) {
    let k = known(m);
    let n = k[j];
    let e = mvs(m).slice();
    let x = e.indexOf(n);
    let err = null;
    if (x >= 0) {
        if (e.length > 1) {
            e.splice(x, 1);
        }
        else {
            err = 'last';
        }
    }
    else if (e.length < 4) {
        e.push(n);
    }
    else {
        err = 'full';
    }
    e.sort((a, b) => k.indexOf(a) - k.indexOf(b));
    m.eq = e;
    return err;
}
const moveReset = m => {
    m.eq = null;
};
// --- decks: G.dk = DKN decks of 5 slots (Morty ids or null), G.ad = index of the active deck (its Mortys are the team in G.mons) ---
const deckMon = (G, x) => x ? G.mons.concat(G.box).find(m => m.id == x) : null;
const deckMons = (G, i) => G.dk[i].map(x => deckMon(G, x)).filter(Boolean);
const deckCount = (G, i) => G.dk[i].filter(Boolean).length;
const deckMin = (G, i) => i == G.ad && deckCount(G, i) < 2; // the active deck must keep at least 1 Morty
// Fixes the deck data (old saves, deleted Mortys) and writes the current team into the active deck.
function deckInit(G) {
    assignIds(G);
    if (!Array.isArray(G.dk)) {
        G.dk = [];
    }
    G.dk = Array.from({ length: DKN }, (_, i) => {
        let r = (G.dk[i] || []).slice(0, 5).map(x => deckMon(G, x) ? x : null);
        while (r.length < 5) {
            r.push(null);
        }
        return r;
    });
    if (!(G.ad >= 0 && G.ad < DKN)) {
        G.ad = 0;
    }
    let t = G.mons.slice(0, 5).map(m => m.id);
    while (t.length < 5) {
        t.push(null);
    }
    G.dk[G.ad] = t;
}
// Makes the active deck the team (the rest of the collection goes to storage)
function deckApply(G) {
    let r = deckMons(G, G.ad);
    if (!r.length) {
        return;
    }
    let all = G.mons.concat(G.box);
    G.mons = r;
    G.box = all.filter(m => !r.includes(m));
}
// Withdraw: deck i becomes the active deck. Returns true when it changed.
function deckWithdraw(G, i) {
    if (i < 0 || i == (G.ad | 0) || !deckMons(G, i).length) {
        return false;
    }
    G.ad = i;
    deckApply(G);
    return true;
}
// Edit actions on deck e. p = selected slot (-1 none). Return {p: new selected slot, r: result code, changed: 1 when the deck was changed (team is updated if e is the active deck)}.
const deckChanged = (G, e) => {
    if (e == G.ad) {
        deckApply(G);
    }
};
// tap slot j: tap again on a filled selected slot = empty it
function deckSlot(G, e, p, j) {
    let d = G.dk[e];
    if (p == j && d[j]) {
        if (deckMin(G, e)) {
            return { p: -1, r: 'min' };
        }
        d[j] = null;
        deckChanged(G, e);
        return { p: -1, r: 'empty', changed: 1 };
    }
    return { p: j, r: d[j] ? 'selfull' : 'selempty' };
}
// tap a Morty (by id) in the list: in the deck = move to the selected slot or remove; not in the deck = add to the selected / first empty slot
function deckAdd(G, e, p, id) {
    let d = G.dk[e];
    let k = d.indexOf(id);
    if (k >= 0) {
        if (p >= 0 && p != k) {
            let t = d[p];
            d[p] = id;
            d[k] = t;
            deckChanged(G, e);
            return { p: -1, r: 'moved', changed: 1 };
        }
        if (deckMin(G, e)) {
            return { p: -1, r: 'min' };
        }
        d[k] = null;
        deckChanged(G, e);
        return { p: -1, r: 'removed', changed: 1 };
    }
    let t = p >= 0 ? p : d.indexOf(null);
    if (t < 0) {
        return { p, r: 'full' };
    }
    d[t] = id;
    deckChanged(G, e);
    return { p: -1, r: 'added', changed: 1 };
}
// Clear: empties the deck (not allowed for the active deck)
function deckClear(G, e) {
    if (e == G.ad) {
        return { r: 'active' };
    }
    G.dk[e] = [null, null, null, null, null];
    return { r: 'cleared', changed: 1 };
}
// Done: removes the gaps between Mortys in the deck (empty slots go to the end)
function deckDone(G, e) {
    let d = G.dk[e].filter(Boolean);
    while (d.length < 5) {
        d.push(null);
    }
    G.dk[e] = d;
}
// --- collection size (team + storage) and Release ---
const collCount = G => G.mons.length + G.box.length;
const collFull = G => collCount(G) >= BOXMAX;
// Release: removes Morty id from the whole collection and from every deck. Refused ('min') when it is the only Morty of the active deck.
// Returns {r: 'none' | 'min' | 'released', changed: 1 when released}.
function deckRelease(G, id) {
    let m = deckMon(G, id);
    if (!m) {
        return { r: 'none' };
    }
    if (G.dk[G.ad] && G.dk[G.ad].includes(id) && deckCount(G, G.ad) < 2) {
        return { r: 'min' };
    }
    G.mons = G.mons.filter(x => x != m);
    G.box = G.box.filter(x => x != m);
    G.dk = G.dk.map(d => d.map(x => x == id ? null : x));
    deckApply(G);
    return { r: 'released', changed: 1 };
}
/* ===== TEST ACCOUNT (username DEVNAME in data.js) ===== */
const isDevName = v => String(v || "").trim().toLowerCase() == DEVNAME;
// Fills a NEW account: one of every Morty at Lv 100 with perfect IVs (DEVEVN copies of every species that can evolve, i.e. has an entry in EVO), the first 5 in the team, the rest in storage, player level DEVPL, DEVC Flurbos.
function devAccount(G) {
    let all = SP.flatMap((_, i) => Array.from({ length: EVO[i] ? DEVEVN : 1 }, () => {
        let m = mk(i, 100);
        m.iv = [16, 16, 16, 16];
        m.hp = st(m, 0);
        return m;
    }));
    G.mons = all.slice(0, 5);
    G.box = all.slice(5);
    G.c = DEVC;
    G.pl = { l: DEVPL, xp: 0 };
}
