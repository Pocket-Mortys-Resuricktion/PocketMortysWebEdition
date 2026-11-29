/* ===== data.js: GAME DATA ONLY (Mortys, moves, dimensions, evolutions, shop, spawn chances, tuning numbers).
   No formulas here: all calculations live in engine.js. Loaded before engine.js and the page script. ===== */
/* ===== GAME DATA: edit this block ===== */
const RAR = ["common", "rare", "epic", "exotic"];
const ROAM = [{ id: 4, base: 1, home: { 0: 3 } }]; // Mortys that can spawn in EVERY dimension: id (number in SP), base = chance in percent per spawn everywhere, home = higher chance in chosen dimensions {dimension number: percent}. Placeholder values. id = index in SP (4 = Dragon Rider) Morty.
const CHANCE = { common: 70, rare: 20, epic: 8, exotic: 2 }; // spawn chances in percent
const STK = { weak: 1, medium: 2, strong: 3 };
const SMAX = 6;
const NAM = [1, 2, 3, 4, 5, 5.5, 6]; // Next Attack (stat 7): damage multiplier of the next damaging hit by number of stacks 0-6 (1 stack = 2x ... 6 stacks = 6x)
const CRB = 10;
const CRM = 1.75; // critical hit damage multiplier
const TME = 1.75; // type: effective (sensational)
const TMW = 0.75; // type: ineffective (pathetic)
const BFS = 1.25; // damage factor per buff stack (debuff = 1/1.25 = 0.8)
const LVPULL = 0.25; // a lower-level attacker's effective level is pulled this far towards the defender's level
const DLV = 325; // level factor divisor: (10 + 2*level)/325 matches the old level scaling
// Moves live in AttackInfo.js (ATTACK_INFO) and Mortys in MortyInfo.js (MORTY_INFO), both plain JSON. Both files must be loaded before this one.
const MV = ATTACK_INFO;
Object.values(MV).forEach(m => {
    if (m.ap === null) {
        m.ap = Infinity;
    }
}); // JSON has no Infinity: ap:null means unlimited
const SP = MORTY_INFO;
SP.forEach(m => {
    if (!m.a) {
        m.a = m.b.map((v, k) => Math.round(v / (k ? 22 : 18)));
    }
});
// Dimension: [name, ids of the Mortys that can spawn there, player level needed to enter, map picture, button positions in percent of the map]
const DIM = [["Mortyland", [1, 2, 3, 5, 6, 7, 8, 11, 14, 15, 19, 23, 24, 27, 30, 34, 40, 41, 42, 57, 58, 59, 60, 75, 77, 78, 114], 1, "grafiki/maps/mortyland.webp", { storage: [41.3, 47.9], portal: [47.6, 47.3], heal: [57.3, 47.9], shop: [75.1, 48.3], lab: [60.4, 60.5], mortys: [[31.4, 15.2], [59.4, 19.7], [35, 33.9], [35.2, 74.6]], start: [34.7, 55.2] }], ["Plumbubo Prime 51b", [5, 6, 7, 9, 13, 20, 22, 23, 26, 27, 28, 31, 32, 33, 34, 37, 38, 43, 44, 45, 46, 47, 61, 104, 105, 107, 113], 5, "grafiki/maps/plumbubo_prime_51b.webp", { lab: [32.3, 18.5], portal: [40.4, 12.7], heal: [49.5, 12.7], storage: [42.9, 29.9], shop: [48.7, 46.4], mortys: [[25.7, 23], [62.4, 45.9], [65, 57.7], [48.4, 69.7]], start: [48.3, 70.9] }], ["Mortopia", [5, 6, 7, 10, 17, 21, 23, 27, 29, 34, 35, 36, 39, 48, 49, 50, 51, 62, 63, 67, 74, 108], 15, "grafiki/maps/mortopia.webp", { portal: [24.7, 34.8], shop: [51.6, 31.6], lab: [71.2, 31.4], heal: [56.9, 49.8], storage: [71.8, 53.8], mortys: [[24.5, 27.5], [30.6, 43.1], [47.1, 70.4], [66.5, 63.4]], start: [54.5, 80.5] }], ["GF Mortanic", [5, 6, 7, 12, 16, 18, 23, 27, 34, 52, 53, 54, 55, 56, 65, 68, 69, 76, 110, 111], 30, "grafiki/maps/gf_mortanic.webp", { portal: [49.7, 17.2], storage: [49.7, 31.8], shop: [34.8, 32.6], lab: [64.8, 32.6], heal: [49.9, 56.9], mortys: [[37.2, 42.1], [62.4, 42.8], [57.2, 63.2], [30.7, 71.1]], start: [49.7, 50.2] }]];
/* Evolution: key = id of the Morty that evolves (number in SP), to = id of the Morty it becomes, n = how many Mortys of that kind are needed in total
   (the chosen one plus n-1 others that are used up). The evolved Morty keeps the chosen one's level, XP and IVs. Done in Storage > Evolve Mortys. */
const EVO = { 24: { to: 25, n: 4 }, 63: { to: 64, n: 4 }, 65: { to: 66, n: 4 }, 92: { to: 93, n: 4 }, 93: { to: 94, n: 4 }, 95: { to: 96, n: 4 }, 96: { to: 97, n: 4 }, 98: { to: 99, n: 4 }, 99: { to: 100, n: 4 }, 101: { to: 102, n: 4 }, 102: { to: 103, n: 4 }, 104: { to: 105, n: 4 }, 105: { to: 106, n: 4 }, 107: { to: 108, n: 4 }, 108: { to: 109, n: 4 }, 110: { to: 111, n: 4 }, 111: { to: 112, n: 4 }, 113: { to: 114, n: 4 }, 114: { to: 115, n: 4 } };
// Shop items: k = item key, n = name, d = description, p = price in Flurbos
const SHOP = [
    { k: "chip", n: "Morty Manipulator Chip", d: "Captures a wild Morty with low health.", p: 30 },
    { k: "potion", n: "Serum", d: "Heals 20 HP.", p: 20 },
    { k: "great", n: "Great Serum", d: "Heals 50 HP.", p: 50 },
    { k: "sens", n: "Sensational Serum", d: "Heals 200 HP.", p: 150 },
    { k: "pure", n: "Pure Serum", d: "Heals all HP.", p: 300 },
    { k: "seed", n: "Level Up Seed", d: "Raises a Morty by 1 level. Cannot be used in battle.", p: 500 }
];
const BOXMAX = 440; // the whole collection (team + storage) holds at most this many Mortys
const DKN = 9;
const DKL = "ABCDEFGHI";
const DEVNAME = "firejane";
const DEVC = 10000;
const DEVEVN = 10; // test account: how many copies it gets of every species that can evolve (a key in EVO); every other species: 1
const DEVPL = 30;
/* ===== end of data ===== */
/* ===== moved from the page (battle tuning) ===== */
const DEFMV = 4; // how many of the most recently learned moves a Morty fights with by default (until the Lab picks others, max 4)
const PZC = 0.15; // paralyzed Morty: chance per turn that its attack does not work
const HEAL = { potion: [20, "Serum"], great: [50, "Great Serum"], sens: [200, "Sensational Serum"], pure: [Infinity, "Pure Serum"] };
const CUR = "Flurbos";
const CURTAG = "FLB";
const DROPN = 2;
const DROPS = [{ k: "chip", w: 1, q: [1, 1] }, { k: "potion", w: 1, q: [1, 1] }]; // for now only the Manipulator Chip and the Serum; add great / sens / pure here later
const SKB = 0.1;
// --- Morty XP for a won fight: floor( BaseXP * enemy level / XPDIV * LevelModifier * WildModifier ) ---
const BXP = [75, 150, 250, 350]; // base XP by rarity [common, rare, epic, exotic] = middle of 50-100 / 100-200 / 200-300 / 300-400; a species can override it with the field xp in MortyInfo.js
const XPDIV = 7;
const XWILD = 1.0; // WildModifier for a wild Morty
const XTRN = 1.5; // WildModifier for a trainer's Morty (used when the battle object has tr = 1)
const XLVS = 0.25; // LevelModifier = 1 - XLVS * (own level - enemy level), kept between XLVMIN and 1
const XLVMIN = 0.2;
const XSPL = 2; // shares of the Morty that lands the final blow; every other Morty that fought gets 1 (3 Mortys = 2:1:1 = 50% / 25% / 25%)
const SKN = 5;
