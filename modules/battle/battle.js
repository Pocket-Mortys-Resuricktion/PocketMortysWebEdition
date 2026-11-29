/* ===== LEGENDA SKRÓTÓW (dodane przy porządkowaniu; kod poniżej działa identycznie jak przed formatowaniem) =====
   Stan:     G = stan gracza   B = obiekt walki   E = dziki Morty (B.e)   P = Morty gracza, który walczy teraz   Q = kolejka zdarzeń z silnika
             ORD = kolejność drużyny z początku walki   CFG = {G,B,save,done,bg} z BTL.open   busy = ekran ignoruje kliknięcia   sel = zaznaczony przedmiot / Morty
             forced = wymuszona zmiana po KO   AT = kto ostatnio atakował   SKIP = funkcja kończąca aktualną pauzę
   Pomocnicze: $ = szukaj w scenie (shadow DOM)   sleep = zwykła pauza   sleepM = pauza komunikatu (SLOWM, skracana kliknięciem)   bfWait = pauza efektów (nie skracana)
             nm(m) nazwa   mx(m) max HP   vh(m) HP pokazane na tabliczce (_d)   mxv(m) max HP pokazane (_xm)
   Rysowanie: pt/plates tabliczki   sp ikony Mortych   mbtn menu główne   mvbtn przyciski ruchów   fbt dolne przyciski Items/Switch   items/team ekrany Items/Switch
             txt(zdarzenie) tekst komunikatu   say(tekst) wyświetl komunikat
   Przebieg: begin → main → (kliknięcie) → play(generator z silnika) → show(zdarzenie) → after → mainIn / team / fin → exit
   Efekty:   buffFx debuffFx paralyzeFx poisonFx dazeFx levelFx chipAnim   reward caughtScr ekrany po walce
   Pola tymczasowe na Morty (tylko animacja, kasowane po akcji): _d HP na tabliczce, _xm max HP, _xv XP na pasku, _xl poziom paska, _xr XP czekające po awansie
   ===== */

/* ===== battle.js: THE BATTLE SCREEN (taken from the battle simulation, pmbs_v46) as a module of the game page.
   It draws the stage (Mortys, plates, menus, move / item / switch screens, buff / debuff effects, chip animation, reward and caught screens)
   and plays the events that engine.js sends. The page only does:   BTL.open({G, B, save, done})
     G    = the player state, B = the battle object made by newBattle() in the page (B.e = the wild Morty, B.spot = map spot),
     save = called after every action (writes G to localStorage),  done = called when the fight is finished (the page's run(): endFight, back to the map / healing center).
   The whole screen lives in a shadow root (host #bt-host appended to the body), so its CSS (modules/battle/battle.css) and ids never collide with the page.
   Pictures are plain files: IMG[path] simply returns the path (grafiki/battle, grafiki/drops, grafiki/ui ...), exactly like the rest of the game. ===== */
(() => {
    const IMG = new Proxy({}, { get: (_, k) => typeof k == "string" ? k : undefined });
    const HOST = document.createElement("div");
    HOST.id = "bt-host";
    HOST.style.cssText = "position:fixed;left:0;top:0;right:0;bottom:0;z-index:2147483000;display:none;margin:0;padding:0;border:0";
    const sh = HOST.attachShadow({ mode: "open" });
    sh.innerHTML = '<link rel="stylesheet" href="modules/battle/battle.css"><div id="root">' + '<div id="wrap"><div id="stg"><div id="bg"><i style="top:10%;height:9px;background-image:linear-gradient(90deg,transparent 0 15%,rgba(255,255,255,.55) 15% 50%,transparent 50%);background-size:700px 9px;animation-duration:2.2s"></i><i style="top:28%;height:14px;background-image:linear-gradient(90deg,transparent 0 30%,rgba(255,255,255,.45) 30% 80%,transparent 80%);background-size:900px 14px;animation-duration:3s"></i><i style="top:47%;height:10px;background-image:linear-gradient(90deg,transparent 0 10%,rgba(255,255,255,.5) 10% 40%,transparent 40%);background-size:600px 10px;animation-duration:1.8s"></i><i style="top:66%;height:16px;background-image:linear-gradient(90deg,transparent 0 40%,rgba(255,255,255,.4) 40% 90%,transparent 90%);background-size:1000px 16px;animation-duration:3.6s"></i><i style="top:84%;height:8px;background-image:linear-gradient(90deg,transparent 0 5%,rgba(255,255,255,.5) 5% 35%,transparent 35%);background-size:500px 8px;animation-duration:1.5s"></i></div><div id="sc"><div class="spr" id="es"></div><div class="spr" id="ps"></div></div><div id="gr"></div><div class="pt" id="ep"></div><div class="pt pl2" id="pp"></div><div id="ui"></div><div id="cz"></div><div id="rw"></div><div id="msg"></div><div id="fd"></div></div></div><button id="fsb" title="Full screen">⛶</button><div id="ctl"><span>Tap a move to use it. Hold a move to see its info.</span></div>' + '</div>';
    const mount = () => {
        if (!HOST.isConnected && document.body) {
            document.body.appendChild(HOST);
        }
    };
    if (document.body) {
        mount();
    }
    else {
        addEventListener("DOMContentLoaded", mount);
    }
    const $ = s => sh.querySelector(s);
    const sleep = ms => new Promise(r => setTimeout(r, ms));
    /* Message timing: every pause that belongs to the messages (between turns, texts, rewards) = sleepM. SLOWM = how much longer than before (1.5 = 50% slower).
       Clicking the message box SKIPS the pause that is running right now (one click = one pause): the next action / message starts at once, and its own pause needs another click.
       Animations (hit, buff, debuff, paralyze, dazed...) are never cut, only the waiting after them. A click when no pause is running does nothing (it is not remembered). */
    const MSL = { out: 420, gap: 120, inn: 480, dy: 140, ease: "cubic-bezier(.45,.05,.55,.95)" }; // menu slide (ATTACK <-> moves): out = ms the old buttons take to slide down behind the message box, gap = pause with nothing shown, inn = ms the new buttons take to slide up, dy = distance in px, ease = speed curve (gentle ease-in-out; "linear" = constant speed)
    const XPD = [500, 1000]; // XP bar: ms after the "gained XP" message appears until the bar grows, and ms the message stays after that
    /* LEVEL-UP sequence (measured frame by frame from the recording), all in ms: a white flash covers the whole stage (fin = fades in, white = stays full white; under it the level, HP and XP bar of the plate change and the message "grew to level N!" appears,
       fout = fades out), the blue scene shows behind the Morty and the plate (blue = stays fully visible, bout = fades out into the normal arena), gap = pause, the stat panel slides in from the right (pin), stays (hold, a pause: a click on the message box ends it early,
       like every message pause) and slides out (pout). */
    const XPA = 800; // XP bar: ms the bar needs for a FULL bar, the slide always has a constant speed (linear), so a shorter distance takes proportionally less time (min 150 ms); also used again after a level-up, from the start of the new level
    const LVK = { fin: 100, white: 100, fout: 200, blue: 2600, bout: 450, gap: 250, pin: 400, hold: 1600, pout: 350 };
    const SLOWM = 1.5;
    const FASTX = 3;
    let FAST = 0;
    let SKIP = null;
    const sleepM = ms => new Promise(r => {
        let id = setTimeout(done, ms * SLOWM);
        function done() {
            clearTimeout(id);
            if (SKIP === done) {
                SKIP = null;
            }
            r();
        }
        SKIP = done;
    });
    const SNM = ["HP", "Attack", "Defense", "Speed", "Accuracy", "Evade", "Crit", "Next Attack"];
    const STR = ["", "weak", "medium", "strong"];
    const RC = { common: ["#5fdcff", "Common"], rare: ["#46f046", "Rare"], epic: ["#ffe52e", "Epic"], exotic: ["#ff8ef0", "Exotic"] };
    /* Manipulator Chip animation timings in ms: gun hovers, chip bubble stays red, bubble shows the result, "Success!" message stays before the caught screen */
    /* glow colour of the caught screen = colour of the rarity star: [centre, edge] */
    /* chip bubble pictures (red = waiting, green = caught): red is the supplied picture, green is the same picture with the pink/red parts shifted to green */
    const BUBM = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAHAAAABUCAQAAADw1HvgAAAKVklEQVR42r2cW6xcZRXHf+vb+5wCba201EJU+kC1rbGFqqVo06jRAKWp1oeSmPBsoonGF29v8OSbxgfiLSEhJESCpEiMrSikpQo00gZ7gYqhSAKxJ5zWUmzpmdl7Lx9mn5l9+W57Zuqe5MycfV/fuv3X5fuEuM1gyAAQ1rGZLaznJtawlBkMggBQAIKW/w/+Ay2/B8dG/2t5ZwFyMi5zgTne4BhHeZX3AUjJy/PG3CSKOCEHZvksu/k8G1jG1d16vMlh9vEsl4GEYnwiJXjckAPruI972VjuzSmQ8mpxXqmR+xZ5qcNfSXnX13mYh3gbSMivxkgmAHyMB7mIovRZICOnuMqfnIwefRRlnvtZXiF6apuQACv4cUncAn3yiYjLG99F5X72+/ZZQFFeY2+pLFPbBrfazWsoSs/6Ann03rz81M/IG58RoXnt2h6K8hBLhzI1FdG8hgdLzuUOTvg4lTf4lNfIspGX1441OdlDOcp6IJ2cvBT4OEdQ+mRWXhQOHtn4VViI8H3sT8lZQDnLHZOTmAJfZA5lIUBIiGeFlYd5h0/9Dj2Ui+zoJqjSIi9jN4+zhH5rpNTrXLSyv3mmBlxF7FvmpJznC5zAUIxDYErGPexjhtwySuoZGK3tU4uXsx+PeUOtXJ2T8iZbmUfiSDQ105Kxnd+SVshzEaWtl5Th/hFBUvseHZPGGb5Na98JfdbyCBJ1bU2aDQVreZrryYbC2Rz76k3FKgkSxEhVomUMQTX0WU/OQZIYSZAKJEs4zO0V3bPpnH1fVYzUSmBbK8UrrC5QN7imoODTnIzRRDP8zrmf2+k1yJOKSGqAZBdxTZHTEnW6xDwkrALM8pM4/kspqDnbeJ6iDF6qY9y+uTZ4RSssql+tDnDtfyv1msSMGfbwuzAIN+UrJPwME6FD6nQSTU7aX9BNntSGRJ3cH/3+UYwWmjLe+jrb6DscqFb4IQEuaKS4Na2gOP66BiElZxtfogg5/QRBWcKjrEIdaF2snBUvD1zDINbzpPFbAnBgkC9IWMFvQsDBkKDsYcPQ96nHfuEwDjGeTYKv3Q0GJChf5mYKfxA1MLTfqImWRPBx5LKl5sibwyEOhxGCfbbjTb73uY5doSjRULCRHeiQf91RbJWnNv76DUbVaWhN3/38HOy/q0xueY3MV5gpM2YakaOh5R8nzwXpGCI6yDjcwYoyP+Qh8M7OoCmGMLGAAPUaqXjdXFSFnDVs8gup4UZuHWLSsO3ymfq2XZQWidK6XqJJlda9cmCrf7AMt7FyiAbUCawIGqHu3lAdziMM6avbbX6hNtyKDKVYPPili5iKNWyy2Ue16rYGtXMEBtb6zYxhg3ecJWhBw5qqDZGsx3hqwapupah/G2ANic84Gj5sTSx00QmxxPfiSWe0Ywmt/dVOhm0FS/1uYk0EIW2L2BQ7aZHU3qMeoG0PgjVCppb5KyWGD0bmRKhpVZN3GvUyMQhWI+LD6mClLPEpWcq1EchfO3ktcYKtcEyowcheG8eMP55II42+toRHaumKZqArzuheOsBsdUSQUhv6JJTmjUvciSP3qY08i1rGPRZfige3uLfcj2QkYmzbD443IWqJxcUB1X1my/5eBTOspnBLool2DuqBXep1E9pKXNlJah9zBcZau+4XbKU3jIc8id8uQFuiwNr4JUuJ1FqDspnn+Ckr7aJqOj+wCzzWqHyM62hMKDY48xq+yxF22KJ70wHLizWb4ooIJJgZ9XtB9Q6XVkzMt3gSZR2PsbotW9MqCmvn3o3uV4rDDxzga9zFK9zEJ9qJM9MBgWolzRASRYkOd3Cam7YmqtVD58CfuJuHeb1dc0r4AddFIRW15jCbAS7WoDZefyXqv9HzCoTr6XOJt3mSi0BS56Ewzyp/VsMDo3z7NercWBzcvG/1fgZ4h79xkEMcLYN3g6GgAOEcKyMJrAIztZAinsquBKID7YBym0OWI0NE9gqHeJoXmFtUwG4Exjp6abh87cyteAIX9bZASUvxPMdL/Jn9nALhHW4Yi0BbfdAujjJWMK1OonwgoqAAZgDI2Me304ncwciSiaWoJg7xHQfXxAZsBlP20ikJe1mdejD/OE0CNMIncTiWOEEU61Mkqj+yoI/hlrSTl1JPDq1ufpo9orE8FGtUoh1qyAN9FFJSLvOddCptmFKDAGKVBu1kp+3P8EvbQP/SMsY/wx/4JSfTzmTZ7KeUWqJWMeumf2ohQjzWVsu2BCElAfoc5xkOcITLgJncyLgqslrJzVTJ9QusWGWgTao08FgCzPFX/shznK5UEIt0LJOinpSwOgSvqV0+vqojyhAHGj3FIfbzAueGAFwpBpgmtY7TJA5ZAsn4OlRQZ1+TWPhmO7tgDwcaAC2rBhs6tmOwocWwxaxyUju0l9jTWELBcXJmh72Jzoh+PE9lTwv6C9D+FgRxVEDcKnEtQuaafpDSnyjIDZVH3HhEvE7HXdNvXpFzxV98ec87QvF1+lB5WoNNP+rMwogna/o+l3zyZ7gwVqIhVGDW6CZaWxtDm39iaUUaHH2PS37UdnYMrB9nBrRRp1BLysmVUZNAKmR0x/Nc8XPwn1MjTaIS8GIh2lazsmXexKIY//L3cKecGBuLarAWr624Tlt2s9o5GpsurvLxRKgJ4WV6Y063EGerlwSDZLvdrSZ9m43SNjUwwPOhJoTTtmRbJxIlQIp4+gdD4l4HBdowTSnnOBpqQljgGZj63K52ZU9r8KxpK9XSUyyeSv8gPFL+wjl/btcAj08wJ0iCfRg408XtRumuNS7hiVB2XhASjvFJ60yJyZENE2Jdn4kTzrOBef/5hoSMX4+RFHIl8bVTnULGGJLFKSLCI8yHwoXBAz7ACT4Sai11BLQS2dVdDZEkIs/jr3oocIVNvBEykAbF8C4PdLakMsZ0Hdt0EPE2PrhnMRl+xZnwzAkZmprDfM4yIWu8VLDb8KsX7cRODSkQ/s1mLoRNlBle8k0WJkrPytSvFE+IZPge52PeNxnOmzjLu+xyTi0Y155qZGFMPOQ0MW7GLI/yQNzM7NEss4QXuYVPTYVEiW6NJqr5q6q7GTP8nb1kcTajni4wPMVOemXxYnIsY8+7iFeD/fOZclLOsj3GvNhyMjn3cpDZCdIY42ucRnA/I2WeXZwhibX5pobthP+yi6fKHNXVJcidqnIZjj4zvMWdHOuyLkLSGEVDj8dYznYMWYeOmK52MKZxSIYlgUFBbJaX2MnpSZd9GBB1H3MoffreNQ38s+ltM+b9M+/z4e/6sg+D9RB+zrLpLBUwaFC8mSfK9Sv6lqUC/Is+5K3XdK+c0D6SWxd72DPdxR4G47STQ2W9bYEemWW5BjtHJ13zIi+X68hRlLf44dVYrsOUo/VV9perSWi5RkhGTlaSu/gy9Qn+WWtP7CejP1yHRFFO8n0+ZLEWU7Jxi0vVbORu7mELq/h/bZc5xbP8nhfJJlsyR6Lm6Q1cxkfZwmfYxI3cwHJmK4+VRoK2qMSG0mptb9fuB7FDj0v8hzn+wXFe5tXKXM8J8rb/AyV1V6WOZb+GAAAAAElFTkSuQmCC"; // alpha mask of the bubble (data URI on purpose, see build_battle.py)
    const BUBR = "grafiki/battle/chip_bubble_red.webp";
    const BUBD = "grafiki/battle/chip_bubble_grey.webp";
    const BUBG = "grafiki/battle/chip_bubble_green.webp";
    const GL = { common: ["#e6fbff", "#4fd0ff"], rare: ["#c4ff8a", "#2fe02f"], epic: ["#fff7a0", "#ffd400"], exotic: ["#f6c0ff", "#b43cf0"] };
    const CAP = { gun: 2300, red: 2200, res: 400, ok: 3300, flash: 130, bad: 600 };
    const GUN = `<svg viewBox="0 0 100 120"><path d="M70 38h14a10 10 0 0 1 10 10v28a12 12 0 0 1-12 12H66" fill="none" stroke="#000" stroke-width="13" stroke-linecap="round"/><path d="M70 38h14a10 10 0 0 1 10 10v28a12 12 0 0 1-12 12H66" fill="none" stroke="#cfd4da" stroke-width="6" stroke-linecap="round"/><rect x="20" y="52" width="54" height="52" rx="3" fill="#3a3d44" stroke="#000" stroke-width="5"/><rect x="28" y="60" width="13" height="38" fill="#5b5f68" stroke="#000" stroke-width="3"/><rect x="53" y="60" width="13" height="38" fill="#5b5f68" stroke="#000" stroke-width="3"/><rect x="14" y="100" width="66" height="12" rx="3" fill="#8a7b5e" stroke="#000" stroke-width="5"/><circle class="gl" cx="47" cy="106" r="3.5" fill="#ff5a3c"/><rect x="60" y="4" width="20" height="18" rx="2" fill="#4a4d55" stroke="#000" stroke-width="4"/><rect x="12" y="14" width="62" height="44" rx="7" fill="#ea5a55" stroke="#000" stroke-width="5"/><rect x="19" y="21" width="15" height="24" rx="2" fill="#dfe8ec" stroke="#000" stroke-width="2.5"/><path d="M38 36l11-10v6h18v8H49v6z" fill="#ff9b1e" stroke="#000" stroke-width="2.5" stroke-linejoin="round"/></svg>`;
    const BTI = ["chip", "potion", "great", "sens", "pure"]; // items that can be used in a fight (shown in the Items screen when the player owns at least one)
    let G;
    let B;
    let E;
    let P;
    let ORD = [];
    let Q = [];
    let busy = 1;
    let AT = null;
    let sel = -1;
    let forced = 0;
    let tipT = 0;
    let held = 0;
    let CFG = null;
    const nm = m => SP[m.s].n;
    const mx = m => st(m, 0);
    const mxv = m => m._xm != null ? m._xm : mx(m);
    const vh = m => m._d == null ? m.hp : m._d;
    const hdi = m => IMG[SP[m.s].hd || ("grafiki/heads/head_" + SP[m.s].img.split("/").pop())];
    const ti = m => SP[m.s].ty != "none" ? `<img class="ti" src="${IMG["grafiki/ui/ikona_" + SP[m.s].ty + ".webp"]}">` : "";
    const hc = p => p > 65 ? "#00ff01" : p > 30 ? "#ffd21f" : "#ff3030";
    const hpb = m => {
        let v = Math.max(0, vh(m));
        let p = v / mx(m) * 100;
        return `<div class="hp"><i style="width:${p}%;background:${hc(p)}"></i><em>${v}/${mx(m)}</em></div>`;
    };
    const rb = m => `<span class="rb" style="color:#000"><span style="color:${RC[SP[m.s].r][0]};-webkit-text-stroke:.6px #000">★</span> ${RC[SP[m.s].r][1]}</span>`;
    function chips(m) {
        let h = "";
        (m.sx || []).forEach((v, i) => {
            if (v && i < 7) { // stat 7 (Next Attack) is not shown on the plates
                h += `<span>${SNM[i]} ${v > 0 ? "▲" : "▼"}${Math.abs(v)}</span>`;
            }
        });
        return h ? `<div class="chips">${h}</div>` : "";
    }
    const RS = { common: { c: "#8eeefc", s: "#c6f6ff", p: "#9aeeff", k: 0, t: "#17415a", h: "#5db6d6" }, rare: { c: "#05ea05", s: "#0aa806", p: "#0aeb2c", k: ["#b8ff5c", "#22c60c"], t: "#023a02", h: "#0a8d0a" }, epic: { c: "#ffe433", s: "#fff08a", p: "#ffe900", k: ["#fff27a", "#d49a00"], t: "#4a3a00", h: "#c9a800" }, exotic: { c: "#f090fe", s: "#fc00fb", p: "#ff4ff0", k: ["#f3a6ff", "#9b2fc4"], t: "#3a1f48", h: "#a25fb4" } };
    const STAR = c => `<svg class="st" viewBox="0 0 44 44"><defs><linearGradient id="sg${c[0].slice(1)}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${c[0]}"/><stop offset="1" stop-color="${c[1]}"/></linearGradient></defs><polygon points="22,3 28,16 42,17 31,27 35,41 22,34 9,41 13,27 2,17 16,16" fill="url(#sg${c[0].slice(1)})" stroke="#000" stroke-width="4.2" stroke-linejoin="round"/><path d="M15.8 22.8Q15.6 16.6 21 15.4Q18.2 18.6 15.8 22.8Z" fill="#fff" opacity=".95"/><ellipse cx="23.4" cy="15.9" rx="1" ry=".9" fill="#fff" opacity=".95"/></svg>`;
    /* LVL badge = the picture itself (grafiki/ui/lvl_plate.webp = the plate without text and with a thicker black outline (60 px instead of the picture's 45 px; the file is 30 px bigger on every side, the svg lets it stick out), lvl_label.webp = the "LVL" letters cut out of the same picture). Only the level number is written on top (white, brown shadow). It is scaled into the same 190x66 box as before, so the size on the screen did not change. The enemy badge is the plate mirrored (the letters and the number are NOT mirrored, the letters are moved 180 px and the number 110 px to the right so they stay inside the body of the plate). Number size: 430 for 1, 2 and 3 digits (picture px; 3 digits are moved 60 further left). The LVL letters are centered vertically in the orange body of the plate (y=285, a bit below the exact center). */
    const BADGE = (l, r) => {
        let n = String(l).length;
        let fs = 430;
        let dx = r ? 0 : 180;
        let cx = (n > 2 ? 1370 : 1430) + (r ? 0 : 110);
        let so = (fs * .056).toFixed(1);
        let sy = (fs * .065).toFixed(1);
        let num = `<text x="${cx}" y="500" text-anchor="middle" font-family="Fredoka,sans-serif" font-weight="500" font-size="${fs}"`;
        return `<svg class="lvb ${r ? "r" : "l"}" viewBox="0 0 190 66"><g transform="translate(3.5 3.3) scale(.1133) translate(-298 -93)"><image href="${IMG["grafiki/ui/lvl_plate.webp"]}" x="268" y="63" width="1677" height="583"${r ? "" : ' transform="translate(2213 0) scale(-1 1)"'}/><image href="${IMG["grafiki/ui/lvl_label.webp"]}" x="${420 + dx}" y="285" width="460" height="210"/>${num} transform="translate(${so} ${sy})" fill="#ad4f02">${l}</text>${num} fill="#fff">${l}</text></g></svg>`;
    };
    const CUBE = '<svg class="cube" viewBox="0 0 52 64"><rect x="40" y="14" width="9" height="5" fill="#9aa3aa" stroke="#000" stroke-width="2"/><rect x="40" y="25" width="9" height="5" fill="#9aa3aa" stroke="#000" stroke-width="2"/><rect x="40" y="36" width="9" height="5" fill="#9aa3aa" stroke="#000" stroke-width="2"/><rect x="5" y="5" width="36" height="54" rx="6" fill="#343a40" stroke="#000" stroke-width="4"/><rect x="10" y="10" width="26" height="24" rx="3" fill="#c8d0d6"/><text x="23" y="30" font-size="22" font-weight="600" fill="#1d2329" text-anchor="middle" font-family="Fredoka,sans-serif">M</text><rect x="10" y="38" width="26" height="16" rx="3" fill="#35e035"/></svg>';
    function pt(el, m, en) {
        let r = RS[SP[m.s].r];
        let ty = SP[m.s].ty;
        let v = Math.max(0, vh(m));
        let p = v / mxv(m) * 100;
        let xl = m._xl || m.l;
        let xp = Math.min(100, (m._xv ?? m.xp) / xpn(xl) * 100);
        for (const k of ["c", "s", "p", "t", "h"]) {
            el.style.setProperty("--" + k, r[k]);
        }
        el.innerHTML = (en ? '<svg class="tail" style="left:728px;top:64px;width:100px;height:40px" viewBox="0 0 100 40"><polygon points="0,4 98,34 0,24" fill="#000"/></svg>' : '<svg class="tail" style="left:-88px;top:46px;width:90px;height:40px" viewBox="0 0 90 40"><polygon points="90,4 0,24 90,26" fill="#000"/></svg>')
            + `<div class="bd"></div><div class="wh"></div>` + (ty != "none" ? `<img class="ic" src="${IMG["grafiki/ui/ikona_" + ty + ".webp"]}">` : "") + `<div class="nm${ty == "none" ? " nt" : ""}">${nm(m)}</div>${sts(m, en)}<div class="hpp"><b>HP</b><div class="br"><i style="width:${p}%;background:${hc(p)}"></i></div><em>${v}/${mxv(m)}</em></div>`
            + (r.k ? STAR(r.k) : "") + `<div class="rp${r.k ? "" : " ns"}">${RC[SP[m.s].r][1]}</div>` + (en ? BADGE(m.l, 0) + (B && B.caught === m ? CUBE : "") : `<div class="xpb"><i style="width:${xp > 0 ? 82 + xp * 4.8 : 0}px"></i></div>` + BADGE(xl, 1)) + chips(m);
    }
    const sti = m => ["poison", "paralyze"].filter(k => (m.ps || {})[k]).map(k => `<img class="sti ${k}" src="${IMG["grafiki/ui/status_" + k + ".webp"]}">`).join("");
    const sts = (m, en) => {
        let h = sti(m);
        return h ? `<div class="sts ${en ? "e" : "p"}">${h}</div>` : "";
    };
    function plates() {
        pt($("#ep"), E, 1);
        pt($("#pp"), P, 0);
    }
    /* battle icons: BSZ[key] = [width, height, dx, dy] in stage pixels (dx, dy = optional nudge of this one icon: + right / + down). Key = "grafiki/battle/front_" or "back_" + the file name from MortyInfo. */
    const BSZ = { "grafiki/battle/front_00_morty.webp": [126, 348, 0, -12], "grafiki/battle/back_00_morty.webp": [161, 345, 0, -12], "grafiki/battle/front_01_dethklok_fan_morty.webp": [237, 328, 0, -12], "grafiki/battle/back_01_dethklok_fan_morty.webp": [249, 318, 0, -12], "grafiki/battle/front_24_rabbit_morty.webp": [148, 340, 0, -12], "grafiki/battle/back_24_rabbit_morty.webp": [172, 329, 0, -12], "grafiki/battle/front_35_snake_morty.webp": [298, 270, 0, -25], "grafiki/battle/back_35_snake_morty.webp": [296, 243, 0, -135], "grafiki/battle/front_10_gotron_morty.webp": [131, 349, 0, -12], "grafiki/battle/back_10_gotron_morty.webp": [155, 337, 0, -12], "grafiki/battle/front_05_flannel_morty.webp": [128, 350, 0, -12], "grafiki/battle/back_05_flannel_morty.webp": [148, 333, 0, -12], "grafiki/battle/front_06_goomby_morty.webp": [166, 302, 0, -12], "grafiki/battle/back_06_goomby_morty.webp": [225, 349, 0, -12], "grafiki/battle/front_07_crow_morty.webp": [157, 338, 0, -12], "grafiki/battle/back_07_crow_morty.webp": [173, 334, 0, -12], "grafiki/battle/front_08_soldier_morty.webp": [122, 341, 0, -12], "grafiki/battle/back_08_soldier_morty.webp": [150, 337, 0, -12], "grafiki/battle/front_02_chimney_sweep_morty.webp": [195, 344, 0, -12], "grafiki/battle/back_02_chimney_sweep_morty.webp": [260, 348, 0, -12], "grafiki/battle/front_03_pizza_delivery_morty.webp": [141, 349, 0, -12], "grafiki/battle/back_03_pizza_delivery_morty.webp": [179, 348, 0, -12], "grafiki/battle/front_11_birding_man_morty.webp": [200, 349, 0, -12], "grafiki/battle/back_11_birding_man_morty.webp": [234, 348, 0, -12], "grafiki/battle/front_15_sos_morty.webp": [156, 350, 0, -12], "grafiki/battle/back_15_sos_morty.webp": [198, 349, 0, -12], "grafiki/battle/front_19_wine_boy_morty.webp": [252, 339, 0, -12], "grafiki/battle/back_19_wine_boy_morty.webp": [279, 336, 0, -12], "grafiki/battle/front_23_hockey_stick_morty.webp": [125, 339, 0, -12], "grafiki/battle/back_23_hockey_stick_morty.webp": [159, 314, 0, -12], "grafiki/battle/front_25_evil_rabbit_morty.webp": [137, 349, 0, -12], "grafiki/battle/back_25_evil_rabbit_morty.webp": [168, 345, 0, -12], "grafiki/battle/front_37_shrimp_morty.webp": [297, 271, 0, -12], "grafiki/battle/back_37_shrimp_morty.webp": [298, 263, 0, -12], "grafiki/battle/front_38_turkey_soldier_morty.webp": [242, 356, 0, -12], "grafiki/battle/back_38_turkey_soldier_morty.webp": [266, 343, 0, -12], "grafiki/battle/front_39_forty_morty.webp": [136, 346, 0, -12], "grafiki/battle/back_39_forty_morty.webp": [169, 349, 0, -12], "grafiki/battle/front_09_archmage_morty.webp": [171, 350, 0, -12], "grafiki/battle/back_09_archmage_morty.webp": [227, 350, 0, -12], "grafiki/battle/front_14_jetpack_morty.webp": [248, 348, 0, -12], "grafiki/battle/back_14_jetpack_morty.webp": [295, 325, 0, -12], "grafiki/battle/front_20_ventriloquiver_morty.webp": [162, 350, 0, -12], "grafiki/battle/back_20_ventriloquiver_morty.webp": [175, 350, 0, -12], "grafiki/battle/front_21_wasp_morty.webp": [298, 322, 0, -12], "grafiki/battle/back_21_wasp_morty.webp": [296, 270, 0, -120], "grafiki/battle/front_27_hockey_morteh.webp": [183, 349, 0, -12], "grafiki/battle/back_27_hockey_morteh.webp": [219, 338, 0, -12], "grafiki/battle/front_33_nargles_morty.webp": [132, 350, 0, -12], "grafiki/battle/back_33_nargles_morty.webp": [159, 350, 0, -12], "grafiki/battle/front_34_boob_world_morty.webp": [128, 350, 0, -12], "grafiki/battle/back_34_boob_world_morty.webp": [167, 347, 0, -12], "grafiki/battle/front_04_dragon_rider_morty.webp": [192, 350, 0, -12], "grafiki/battle/back_04_dragon_rider_morty.webp": [225, 349, 0, -12], "grafiki/battle/front_12_box_morty.webp": [175, 322, 0, -12], "grafiki/battle/back_12_box_morty.webp": [171, 319, 0, -12], "grafiki/battle/front_13_robot_chicken_morty.webp": [247, 350, 0, -12], "grafiki/battle/back_13_robot_chicken_morty.webp": [278, 349, 0, -12], "grafiki/battle/front_16_evil_morty.webp": [121, 338, 0, -12], "grafiki/battle/back_16_evil_morty.webp": [154, 334, 0, -12], "grafiki/battle/front_17_hell_demon_morty.webp": [240, 335, 0, -12], "grafiki/battle/back_17_hell_demon_morty.webp": [288, 350, 0, -12], "grafiki/battle/front_18_forbidden_morty.webp": [170, 345, 0, -12], "grafiki/battle/back_18_forbidden_morty.webp": [191, 347, 0, -12], "grafiki/battle/front_22_squid_morty.webp": [152, 349, 0, -12], "grafiki/battle/back_22_squid_morty.webp": [161, 350, 0, -12], "grafiki/battle/front_26_gardener_morty.webp": [122, 341, 0, -12], "grafiki/battle/back_26_gardener_morty.webp": [153, 332, 0, -12], "grafiki/battle/front_28_slick_morty.webp": [154, 332, 0, -12], "grafiki/battle/back_28_slick_morty.webp": [156, 334, 0, -12], "grafiki/battle/front_29_scaly_morty.webp": [133, 343, 0, -12], "grafiki/battle/back_29_scaly_morty.webp": [159, 335, 0, -12], "grafiki/battle/front_30_specs_morty.webp": [132, 330, 0, -12], "grafiki/battle/back_30_specs_morty.webp": [166, 333, 0, -12], "grafiki/battle/front_31_left_handed_morty.webp": [138, 343, 0, -12], "grafiki/battle/back_31_left_handed_morty.webp": [169, 336, 0, -12], "grafiki/battle/front_32_cop_morty.webp": [151, 336, 0, -12], "grafiki/battle/back_32_cop_morty.webp": [158, 332, 0, -12], "grafiki/battle/front_36_season_four_morty.webp": [166, 350, 0, -12], "grafiki/battle/back_36_season_four_morty.webp": [217, 350, 0, -12], "grafiki/battle/back_40_new_years_morty.webp": [226, 347, 0, -12], "grafiki/battle/back_41_brake_fluid_morty.webp": [157, 338, 0, -12], "grafiki/battle/back_42_struggling_artist_morty.webp": [230, 349, 0, -12], "grafiki/battle/back_43_big_morty.webp": [168, 333, 0, -12], "grafiki/battle/back_44_hammerhead_morty.webp": [275, 325, 0, -12], "grafiki/battle/back_45_mini_morty.webp": [115, 333, 0, -12], "grafiki/battle/back_46_snowman_morty.webp": [253, 343, 0, -12], "grafiki/battle/back_47_mascot_morty.webp": [197, 347, 0, -12], "grafiki/battle/back_48_pancake_morty.webp": [252, 349, 0, -12], "grafiki/battle/back_49_butt_face_morty.webp": [166, 333, 0, -12], "grafiki/battle/back_50_funny_morty.webp": [224, 333, 0, -12], "grafiki/battle/back_51_glockenspiel_morty.webp": [286, 335, 0, -12], "grafiki/battle/back_52_trover_morty.webp": [151, 315, 0, -12], "grafiki/battle/back_53_ants_in_my_eyes_morty.webp": [156, 333, 0, -12], "grafiki/battle/back_54_ricks_pet_morty.webp": [185, 350, 0, -12], "grafiki/battle/back_55_beths_pet_morty.webp": [229, 350, 0, -12], "grafiki/battle/back_56_resurrected_morty.webp": [157, 324, 0, -12], "grafiki/battle/back_57_pumpkin_morty.webp": [186, 348, 0, -12], "grafiki/battle/back_58_charred_morty.webp": [163, 347, 0, -12], "grafiki/battle/back_59_space_suit_morty.webp": [166, 350, 0, -12], "grafiki/battle/back_60_professor_shabooboo_morty.webp": [184, 341, 0, -12], "grafiki/battle/back_61_badass_suit_morty.webp": [278, 350, 0, -12], "grafiki/battle/back_62_drone_morty.webp": [231, 344, 0, -12], "grafiki/battle/front_40_new_years_morty.webp": [198, 349, 0, -12], "grafiki/battle/front_41_brake_fluid_morty.webp": [128, 345, 0, -12], "grafiki/battle/front_42_struggling_artist_morty.webp": [208, 349, 0, -12], "grafiki/battle/front_43_big_morty.webp": [130, 339, 0, -12], "grafiki/battle/front_44_hammerhead_morty.webp": [229, 340, 0, -12], "grafiki/battle/front_45_mini_morty.webp": [92, 327, 0, -12], "grafiki/battle/front_46_snowman_morty.webp": [206, 339, 0, -12], "grafiki/battle/front_47_mascot_morty.webp": [152, 343, 0, -12], "grafiki/battle/front_48_pancake_morty.webp": [267, 356, 0, -12], "grafiki/battle/front_49_butt_face_morty.webp": [130, 338, 0, -12], "grafiki/battle/front_50_funny_morty.webp": [203, 339, 0, -12], "grafiki/battle/front_51_glockenspiel_morty.webp": [230, 343, 0, -12], "grafiki/battle/front_52_trover_morty.webp": [114, 326, 0, -12], "grafiki/battle/front_53_ants_in_my_eyes_morty.webp": [123, 339, 0, -12], "grafiki/battle/front_54_ricks_pet_morty.webp": [171, 342, 0, -12], "grafiki/battle/front_55_beths_pet_morty.webp": [191, 350, 0, -12], "grafiki/battle/front_56_resurrected_morty.webp": [119, 323, 0, -12], "grafiki/battle/front_57_pumpkin_morty.webp": [136, 349, 0, -12], "grafiki/battle/front_58_charred_morty.webp": [127, 344, 0, -12], "grafiki/battle/front_59_space_suit_morty.webp": [136, 350, 0, -12], "grafiki/battle/front_60_professor_shabooboo_morty.webp": [140, 340, 0, -12], "grafiki/battle/front_61_badass_suit_morty.webp": [238, 350, 0, -12], "grafiki/battle/front_62_drone_morty.webp": [214, 337, 0, -12], "grafiki/battle/front_63_roller_disco_morty.webp": [154, 345, 0, -12], "grafiki/battle/back_63_roller_disco_morty.webp": [198, 346, 0, -12], "grafiki/battle/front_64_roller_derby_morty.webp": [173, 346, 0, -12], "grafiki/battle/back_64_roller_derby_morty.webp": [172, 348, 0, -12], "grafiki/battle/front_65_doctor_morty.webp": [126, 338, 0, -12], "grafiki/battle/back_65_doctor_morty.webp": [157, 340, 0, -12], "grafiki/battle/front_66_surgeon_morty.webp": [186, 343, 0, -12], "grafiki/battle/back_66_surgeon_morty.webp": [173, 334, 0, -12], "grafiki/battle/front_67_car_morty.webp": [266, 314, 0, -12], "grafiki/battle/back_67_car_morty.webp": [296, 251, 0, -12], "grafiki/battle/front_68_yankee_doodle_morty.webp": [185, 348, 0, -12], "grafiki/battle/back_68_yankee_doodle_morty.webp": [240, 345, 0, -12], "grafiki/battle/front_69_headless_morty.webp": [160, 313, 0, -12], "grafiki/battle/back_69_headless_morty.webp": [182, 269, 0, -12], "grafiki/battle/front_70_pale_morty.webp": [144, 340, 0, -12], "grafiki/battle/back_70_pale_morty.webp": [155, 332, 0, -12], "grafiki/battle/front_71_christmas_future_morty.webp": [254, 345, 0, -12], "grafiki/battle/back_71_christmas_future_morty.webp": [207, 348, 0, -12], "grafiki/battle/front_72_christmas_present_morty.webp": [290, 304, 0, -12], "grafiki/battle/back_72_christmas_present_morty.webp": [222, 342, 0, -12], "grafiki/battle/front_73_christmas_past_morty.webp": [290, 280, 0, -12], "grafiki/battle/back_73_christmas_past_morty.webp": [256, 294, 0, -12], "grafiki/battle/front_74_nerd_morty.webp": [125, 339, 0, -12], "grafiki/battle/back_74_nerd_morty.webp": [166, 333, 0, -12], "grafiki/battle/front_75_high_intern_morty.webp": [251, 330, 0, -12], "grafiki/battle/back_75_high_intern_morty.webp": [298, 336, 0, -12], "grafiki/battle/front_76_dethklok_morty.webp": [287, 276, 0, -12], "grafiki/battle/back_76_dethklok_morty.webp": [297, 244, 0, -12], "grafiki/battle/front_77_glorzo_disguise_morty.webp": [127, 339, 0, -12], "grafiki/battle/back_77_glorzo_disguise_morty.webp": [162, 333, 0, -12], "grafiki/battle/front_78_tickets_please_morty.webp": [122, 350, 0, -12], "grafiki/battle/back_78_tickets_please_morty.webp": [159, 350, 0, -12], "grafiki/battle/front_79_year_of_the_rat_morty.webp": [149, 338, 0, -12], "grafiki/battle/back_79_year_of_the_rat_morty.webp": [180, 333, 0, -12], "grafiki/battle/front_80_tanguu_drummer_morty.webp": [207, 350, 0, -12], "grafiki/battle/back_80_tanguu_drummer_morty.webp": [259, 329, 0, -12], "grafiki/battle/front_81_fan_dancer_morty.webp": [210, 338, 0, -12], "grafiki/battle/back_81_fan_dancer_morty.webp": [257, 333, 0, -12], "grafiki/battle/front_82_hopeless_romantic_morty.webp": [123, 339, 0, -12], "grafiki/battle/back_82_hopeless_romantic_morty.webp": [162, 326, 0, -12], "grafiki/battle/front_83_love_heart_morty.webp": [189, 339, 0, -12], "grafiki/battle/back_83_love_heart_morty.webp": [234, 331, 0, -12], "grafiki/battle/front_84_cupid_morty.webp": [206, 340, 0, -12], "grafiki/battle/back_84_cupid_morty.webp": [247, 318, 0, -12], "grafiki/battle/front_85_cookout_morty.webp": [188, 350, 0, -12], "grafiki/battle/back_85_cookout_morty.webp": [224, 349, 0, -12], "grafiki/battle/front_86_declaration_morty.webp": [158, 235, 0, -12], "grafiki/battle/back_86_declaration_morty.webp": [195, 288, 0, -12], "grafiki/battle/front_87_liberty_morty.webp": [183, 350, 0, -12], "grafiki/battle/back_87_liberty_morty.webp": [211, 350, 0, -12], "grafiki/battle/front_88_wendy_morty.webp": [213, 349, 0, -12], "grafiki/battle/back_88_wendy_morty.webp": [254, 343, 0, -12], "grafiki/battle/front_89_breakfast_morty.webp": [178, 349, 0, -12], "grafiki/battle/back_89_breakfast_morty.webp": [211, 343, 0, -12], "grafiki/battle/front_90_mortybot.webp": [144, 350, 0, -12], "grafiki/battle/back_90_mortybot.webp": [166, 337, 0, -12], "grafiki/battle/front_91_back_to_the_past_morty.webp": [145, 347, 0, -12], "grafiki/battle/back_91_back_to_the_past_morty.webp": [213, 349, 0, -12], "grafiki/battle/front_92_stone_age_morty.webp": [179, 343, 0, -12], "grafiki/battle/back_92_stone_age_morty.webp": [222, 337, 0, -12], "grafiki/battle/front_93_bronze_age_morty.webp": [211, 349, 0, -12], "grafiki/battle/back_93_bronze_age_morty.webp": [246, 341, 0, -12], "grafiki/battle/front_94_iron_age_morty.webp": [186, 349, 0, -12], "grafiki/battle/back_94_iron_age_morty.webp": [235, 346, 0, -12], "grafiki/battle/front_95_baby_morty.webp": [134, 241, 0, -12], "grafiki/battle/back_95_baby_morty.webp": [167, 296, 0, -12], "grafiki/battle/front_96_college_morty.webp": [151, 349, 0, -12], "grafiki/battle/back_96_college_morty.webp": [186, 346, 0, -12], "grafiki/battle/front_97_adult_morty.webp": [125, 343, 0, -12], "grafiki/battle/back_97_adult_morty.webp": [158, 338, 0, -12], "grafiki/battle/front_98_static_morty.webp": [175, 350, 0, -12], "grafiki/battle/back_98_static_morty.webp": [203, 349, 0, -12], "grafiki/battle/front_99_high_voltage_morty.webp": [162, 347, 0, -12], "grafiki/battle/back_99_high_voltage_morty.webp": [215, 349, 0, -12], "grafiki/battle/front_100_electrokinesis_morty.webp": [143, 343, 0, -12], "grafiki/battle/back_100_electrokinesis_morty.webp": [194, 339, 0, -12], "grafiki/battle/front_101_tourist_morty.webp": [124, 343, 0, -12], "grafiki/battle/back_101_tourist_morty.webp": [170, 337, 0, -12], "grafiki/battle/front_102_tour_guide_morty.webp": [201, 348, 0, -12], "grafiki/battle/back_102_tour_guide_morty.webp": [222, 347, 0, -12], "grafiki/battle/front_103_mountain_guide_morty.webp": [257, 349, 0, -12], "grafiki/battle/back_103_mountain_guide_morty.webp": [270, 350, 0, -12], "grafiki/battle/front_104_blogger_morty.webp": [172, 350, 0, -12], "grafiki/battle/back_104_blogger_morty.webp": [230, 349, 0, -12], "grafiki/battle/front_105_vlogger_morty.webp": [219, 348, 0, -12], "grafiki/battle/back_105_vlogger_morty.webp": [233, 343, 0, -12], "grafiki/battle/front_106_influencer_morty.webp": [232, 347, 0, -12], "grafiki/battle/back_106_influencer_morty.webp": [287, 350, 0, -12], "grafiki/battle/front_107_agent_morty.webp": [129, 342, 0, -12], "grafiki/battle/back_107_agent_morty.webp": [161, 337, 0, -12], "grafiki/battle/front_108_spy_morty.webp": [179, 350, 0, -12], "grafiki/battle/back_108_spy_morty.webp": [228, 350, 0, -12], "grafiki/battle/front_109_spec_ops_morty.webp": [135, 345, 0, -12], "grafiki/battle/back_109_spec_ops_morty.webp": [172, 347, 0, -12], "grafiki/battle/front_110_employee_morty.webp": [125, 343, 0, -12], "grafiki/battle/back_110_employee_morty.webp": [158, 336, 0, -12], "grafiki/battle/front_111_assistant_manager_morty.webp": [133, 343, 0, -12], "grafiki/battle/back_111_assistant_manager_morty.webp": [177, 337, 0, -12], "grafiki/battle/front_112_night_manager_morty.webp": [128, 343, 0, -12], "grafiki/battle/back_112_night_manager_morty.webp": [160, 337, 0, -12], "grafiki/battle/front_113_prince_morty.webp": [133, 349, 0, -12], "grafiki/battle/back_113_prince_morty.webp": [157, 350, 0, -12], "grafiki/battle/front_114_princess_morty.webp": [230, 349, 0, -12], "grafiki/battle/back_114_princess_morty.webp": [234, 346, 0, -12], "grafiki/battle/front_115_queen_morty.webp": [245, 348, 0, -12], "grafiki/battle/back_115_queen_morty.webp": [230, 349, 0, -12] };
    const FDN = 8; // front icons (the wild Morty) are moved this many stage pixels DOWN (0 = as in BSZ)
    const ICS = 1.05; // size of ALL battle icons: 1 = the size in BSZ, 1.05 = 5% bigger (anchored by the bottom edge and the centre x, so they grow upwards)
    const sp = (id, m) => {
        let e = $(id);
        let k = "grafiki/battle/" + (id == "#es" ? "front_" : "back_") + SP[m.s].img.split("/").pop();
        let u = IMG[k];
        let z = BSZ[k];
        let p;
        e.className = "spr";
        e.innerHTML = u && z ? `<img src="${u}" style="width:${+(z[0] * ICS).toFixed(1)}px;height:${+(z[1] * ICS).toFixed(1)}px;margin:0 0 ${-(z[3] || 0) - (id == "#es" ? FDN : 0)}px ${z[2] || 0}px">` : (p = IMG[SP[m.s].img]) ? `<img class="fb" src="${p}">` : "";
    };
    /* Message text change (measured from the reference recording): the old text slides UP and is cut off by the top edge of the box, a short pause with an empty box, then the new text slides up from below the box, goes a little too high and settles back. MT = timing (ms), distance (px) and the two smooth speed curves. If several texts arrive quickly only the last one is shown. */
    const MT = { out: 246, gap: 62, inn: 308, dy: 36, eo: "cubic-bezier(.5,0,.85,.5)", ei: "cubic-bezier(.2,.85,.3,1.3)" }; // out/gap/inn = ms (old text leaves, empty box, new text arrives), dy = px travelled, eo = curve of the old text leaving (smooth ease-in), ei = curve of the new text arriving (fast start, soft landing with a small overshoot - y2 above 1 = overshoot, 1 = none)
    let msgPend = null;
    let msgRun = 0;
    const say = t => {
        msgPend = t;
        if (!msgRun) {
            msgLoop();
        }
    };
    async function msgLoop() {
        msgRun = 1;
        let m = $("#msg");
        let mv = (e, y0, y1, ms, o) => e.animate([{ transform: `translateY(${y0}px)` }, { transform: `translateY(${y1}px)` }], { duration: ms, easing: o, fill: "forwards" }).finished.catch(() => { });
        while (1) {
            let t = msgPend;
            let sp = m.firstElementChild;
            let cur = sp ? sp.textContent : "";
            if (t === cur) {
                break;
            }
            if (t === "" || t == null) {
                m.textContent = "";
                break;
            }
            if (sp && cur) {
                await mv(sp, 0, -MT.dy, MT.out, MT.eo);
                sp.getAnimations().forEach(a => a.cancel());
                sp.textContent = "";
                await sleep(MT.gap);
                if (msgPend !== t) {
                    continue;
                }
            }
            if (!m.firstElementChild) {
                m.appendChild(document.createElement("span"));
            }
            sp = m.firstElementChild;
            sp.textContent = t;
            /* long text (wraps to 2 lines, like "preparing themselves!"): a narrower text column and a slightly smaller font so both lines fit inside the box */
            sp.style.fontSize = "";
            if (sp.offsetHeight > m.clientHeight - 4) {
                sp.style.fontSize = "18.5px";
            }
            await mv(sp, MT.dy, 0, MT.inn, MT.ei);
            sp.getAnimations().forEach(a => a.cancel());
        }
        msgRun = 0;
    }
    function sync() {
        [E, ...G.mons].forEach(m => {
            delete m._d;
        });
        plates();
    }
    function cat(n) {
        let m = MV[n];
        if (m.special || m.stg) {
            return "cus"; // special moves show in yellow, like multi-part moves
        }
        let f = m.fx || [];
        if (m.p && !f.length && !m.rg && !m.ps) {
            return "dmg";
        }
        if (!m.p && !m.rg && !m.ps && f.length == 1 && f[0][1].length == 1) {
            return f[0][0] == "self" ? "buff" : "deb";
        }
        return "cus";
    }
    function tip(n) {
        let m = MV[n];
        let c = cat(n);
        if (c == "dmg") {
            return `Power: ${m.p}<br>Accuracy: ${m.acc || 100}%`;
        }
        if (c == "buff" || c == "deb") {
            let f = m.fx[0];
            return `${c == "buff" ? "Buff" : "Debuff"}: ${SNM[f[1][0]]}<br>Power: ${STR[STK[f[2]]][0].toUpperCase() + STR[STK[f[2]]].slice(1)}`;
        }
        let L = [];
        (m.stg || [m]).forEach(q => {
            if (q.p) {
                L.push("Damage " + q.p);
            }
            if (q.cc != null) {
                L.push("Crit chance +" + Math.round(q.cc * 100) + "% for this move");
            }
            if (q.rg) {
                L.push("Heals " + q.rg + "% of damage");
            }
            (q.fx || []).forEach(f => L.push((f[0] == "enemy" ? "Lowers enemy " : f[0] == "enemyup" ? "Raises enemy " : f[0] == "selfdown" ? "Lowers own " : "Raises ") + f[1].map(i => SNM[i]).join("+") + " (" + f[2] + ")" + (f[3] != null ? " " + f[3] + "%" : "")));
            [].concat(q.ps || []).forEach(k => L.push(k + "s the enemy" + (q.pc != null ? " (" + q.pc + "%)" : "")));
        });
        return L.join(". ");
    }
    function mbtn() {
        const GR = { atk: [[0, '#ffff00'], [.3, '#ffe20f'], [.5, '#ffb020'], [.75, '#ff6c40'], [1, '#ff444b']], itm: [[0, '#06ff03'], [.3, '#09f500'], [.6, '#12d800'], [1, '#12c700']], swi: [[0, '#ffff30'], [.4, '#fcdd23'], [.8, '#feb206'], [1, '#ffa600']], run: [[0, '#06ffff'], [.5, '#29c8ff'], [1, '#3da7ff']] };
        const SH = [['atk', 'ATTACK', 313, [[120, 148], [577, 148], [491, 371], [25, 371]]], ['itm', 'ITEM', 810, [[598, 148], [1008, 148], [1100, 371], [506, 371]]], ['swi', 'SWITCH', 1312, [[1030, 147], [1506, 147], [1596, 371], [1117, 371]]], ['run', 'RUN', 1808, [[1525, 148], [2010, 148], [2108, 371], [1614, 371]]]];
        const rp = (P, r) => {
            let n = P.length;
            let d = '';
            for (let i = 0; i < n; i++) {
                let a = P[(i + n - 1) % n];
                let b = P[i];
                let c = P[(i + 1) % n];
                let u = [a[0] - b[0], a[1] - b[1]];
                let v = [c[0] - b[0], c[1] - b[1]];
                let lu = Math.hypot(u[0], u[1]);
                let lv = Math.hypot(v[0], v[1]);
                d += (i ? 'L' : 'M') + (b[0] + u[0] / lu * r) + ',' + (b[1] + u[1] / lu * r) + 'Q' + b[0] + ',' + b[1] + ' ' + (b[0] + v[0] / lv * r) + ',' + (b[1] + v[1] / lv * r);
            }
            return d + 'Z';
        };
        const BM = 21; /* black outline: how far (in picture px) it sticks out beyond the white outline - same look as on the move buttons */
        const GX = 8.4;
        const SC = 640 / 2103;
        const SHS = SH.map(([k, t, x, P], i) => {
            let d = (i - 1.5) * GX;
            return [k, t, x + d, P.map(q => [q[0] + d, q[1]])];
        });
        return `<svg viewBox='${15 - 1.5 * GX} 138 ${2103 + 3 * GX} 243' style='position:absolute;left:${(164 - 1.5 * GX * SC).toFixed(2)}px;top:308px;width:${(640 + 3 * GX * SC).toFixed(2)}px;height:74px;overflow:visible'>` + SHS.map(([k, t, x, P]) => `<path d='${rp(P, 62)}' fill='#000' stroke='#000' stroke-width='${12 + 2 * BM}' stroke-linejoin='round'/>`).join('') + SHS.map(([k, t, x, P]) => `<g class='sb' data-a='${k}'><defs><linearGradient id='g${k}' gradientUnits='userSpaceOnUse' x1='0' y1='148' x2='0' y2='371'>${GR[k].map(s => `<stop offset='${s[0]}' stop-color='${s[1]}'/>`).join('')}</linearGradient></defs><path d='${rp(P, 62)}' fill='url(#g${k})' stroke='#fff' stroke-width='12' stroke-linejoin='round'/><text x='${x}' y='297' text-anchor='middle' font-size='100' font-weight='700' font-family='Ubuntu,Fredoka,sans-serif' fill='#000'>${t}</text></g>`).join('') + `</svg>`;
    }
    function main() {
        FAST = 0;
        sel = -1;
        say("What will you do?");
        $("#ui").innerHTML = `${mbtn()}`;
        busy = 0;
    }
    function mvbtn(l) {
        const BO = 16 /*black outline: how far (in picture px) it sticks out beyond the white outline*/;
        const E = [[342.5, -.4235], [710.5, -.4], [1066.5, .43], [1454, .41], [1841.5, .41], [2039, .43]];
        const H = 10.4 /*half of the gap between neighbouring move buttons: 2*H-10 (white outline) = 10.8 picture px = same on-screen gap as the main menu (14.4 px * 640/2103 = 4.38 px; move svg scale is 968/2378)*/;
        const YT = 748;
        const YB = 912;
        const X = (e, y) => e[0] + e[1] * (y - 760);
        const rp = (P, r) => {
            let n = P.length;
            let d = '';
            for (let i = 0; i < n; i++) {
                let a = P[(i + n - 1) % n];
                let b = P[i];
                let c = P[(i + 1) % n];
                let u = [a[0] - b[0], a[1] - b[1]];
                let v = [c[0] - b[0], c[1] - b[1]];
                let lu = Math.hypot(u[0], u[1]);
                let lv = Math.hypot(v[0], v[1]);
                d += (i ? 'L' : 'M') + (b[0] + u[0] / lu * r) + ',' + (b[1] + u[1] / lu * r) + 'Q' + b[0] + ',' + b[1] + ' ' + (b[0] + v[0] / lv * r) + ',' + (b[1] + v[1] / lv * r);
            }
            return d + 'Z';
        };
        const MG = { dmg: [[0, '#fff40c'], [.3, '#ffa624'], [.55, '#ff7a38'], [.75, '#ff4b4a'], [1, '#ff444b']], deb: [[0, '#fe68ff'], [.28, '#d75ff5'], [.5, '#a555ea'], [.75, '#754bdf'], [1, '#5a44d8']], buff: [[0, '#8fd6ff'], [.3, '#4aa8ff'], [.6, '#2a7cf0'], [1, '#2456d8']], cus: [[0, '#ffff6a'], [.35, '#ffee2a'], [.7, '#ffd21f'], [1, '#ffb800']], bk: [[0, '#ff0072'], [.4, '#ff0050'], [.7, '#ff0012'], [1, '#fe0000']], em: [[0, '#364eb8'], [.45, '#3558a9'], [.46, '#163084'], [.8, '#122d7c'], [1, '#234292']] };
        let ob = "";
        let g = `<defs>${Object.keys(MG).map(k => `<linearGradient id='mg_${k}' gradientUnits='userSpaceOnUse' x1='0' y1='${YT}' x2='0' y2='${YB}'>${MG[k].map(s => `<stop offset='${s[0]}' stop-color='${s[1]}'/>`).join('')}</linearGradient>`).join('')}</defs>`;
        for (let i = 0; i < 5; i++) {
            let a = E[i];
            let b = E[i + 1];
            let xl = y => X(a, y) + (i ? H : 0);
            let xr = y => X(b, y) - (i < 4 ? H : 0);
            let P = [[xl(YT), YT], [xr(YT), YT], [xr(YB), YB], [xl(YB), YB]];
            let d = rp(P, 45);
            let cx = (xl(830) + xr(830)) / 2;
            ob += `<path d='${d}' fill='#000' stroke='#000' stroke-width='${10 + 2 * BO}' stroke-linejoin='round'/>`;
            if (i == 4) {
                g += `<g class='sb' data-a='back'><path d='${d}' fill='url(#mg_bk)' stroke='#fff' stroke-width='10' stroke-linejoin='round'/><polygon points='${cx - 52 + 9},806 ${cx + 52 + 9},806 ${cx + 9},876' fill='#8a0020' opacity='.55'/><polygon points='${cx - 52},797 ${cx + 52},797 ${cx},867' fill='#000'/></g>`;
                continue;
            }
            let n = l[i];
            if (!n) {
                g += `<g class='em'><path d='${d}' fill='url(#mg_em)' fill-opacity='.8' stroke='#7ea4dc' stroke-opacity='.75' stroke-width='10' stroke-linejoin='round'/></g>`;
                continue;
            }
            let c = cat(n);
            let ap = MV[n].ap == Infinity ? "∞" : `${apl(P0(), n)}/${MV[n].ap}`;
            let t = MV[n].t;
            let dis = apl(P0(), n) < 1;
            let ln = n.length > 11 && n.includes(' ') ? (w => {
                let b = 1;
                let m = 1e9;
                w.forEach((_, j) => {
                    if (j) {
                        let q = Math.abs(w.slice(0, j).join(' ').length - w.slice(j).join(' ').length);
                        if (q < m) {
                            m = q;
                            b = j;
                        }
                    }
                });
                return [w.slice(0, b).join(' '), w.slice(b).join(' ')];
            })(n.split(' ')) : [n];
            let fs = Math.min(ln.length > 1 ? 46 : 48, 290 / (Math.max(...ln.map(x => x.length)) * .58));
            let k = ((xl(YB) - xl(YT)) + (xr(YB) - xr(YT))) / 2 / (YB - YT);
            let tc = (xl(905) + xr(905)) / 2;
            let tw = Math.min(270, (xr(905) - xl(905)) * .74);
            let T0 = 885;
            let T1 = 931;
            let TP = [[tc + k * (T0 - 905) - tw / 2, T0], [tc + k * (T0 - 905) + tw / 2, T0], [tc + k * (T1 - 905) + tw / 2, T1], [tc + k * (T1 - 905) - tw / 2, T1]];
            g += `<g class='sb${dis ? " dis" : ""}' data-m='${i}' data-n='${n}'><path d='${d}' fill='url(#mg_${c})' stroke='#fff' stroke-width='10' stroke-linejoin='round'/>`
                + (t != "normal" ? (() => {
                    let tx = (xl(YT) + xr(YT)) / 2;
                    let IR = { rock: .708, paper: .885, scissors: .6875 }[t] || .7;
                    let iw = 84;
                    let ih = iw * IR;
                    return `<path d='${rp([[tx - 90, 721], [tx + 90, 721], [tx + 75, 755], [tx - 75, 755]], 11)}' fill='#fdb928' stroke='#000' stroke-width='7' stroke-linejoin='round'/><image href='${IMG["grafiki/ui/ikona_" + t + ".webp"]}' x='${tx - iw / 2}' y='${733 - ih / 2}' width='${iw}' height='${ih}'/>`;
                })() : "")
                + ln.map((x, j) => `<text x='${cx}' y='${(830 + (j - (ln.length - 1) / 2) * fs * 1.05 + fs * .35).toFixed(1)}' text-anchor='middle' font-size='${fs}' font-weight='700' font-family='Ubuntu,Fredoka,sans-serif' fill='#000'>${x}</text>`).join('')
                + `<path d='${rp(TP, 12)}' fill='#fff'/><text x='${tc + k * (912 - 905)}' y='921' text-anchor='middle' font-size='38' font-weight='600' font-family='Fredoka,sans-serif' fill='#000'>AP ${ap}</text></g>`;
        }
        return `<svg class='mvs' viewBox='0 697 2378 246'>${g.replace('</defs>', '</defs>' + ob)}</svg>`;
    }
    const P0 = () => P;
    async function slideTo(next) {
        busy = 1;
        let u = $("#ui");
        let o = u.firstElementChild;
        let D = `translateY(${MSL.dy}px)`;
        let mv = (e, a, b, ms) => e.animate([{ transform: a }, { transform: b }], { duration: ms, easing: MSL.ease, fill: "forwards" }).finished;
        if (o) {
            o.style.willChange = "transform";
            await mv(o, "translateY(0px)", D, MSL.out);
            o.style.transform = D;
        }
        await sleep(MSL.gap);
        next();
        busy = 1;
        let n = u.firstElementChild;
        if (n) {
            n.style.transform = D;
            n.style.willChange = "transform";
            await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
            await mv(n, D, "translateY(0px)", MSL.inn);
            n.style.transform = "";
            n.style.willChange = "";
        }
        busy = 0;
    }
    async function slideOut() {
        busy = 1;
        let u = $("#ui");
        let o = u.firstElementChild;
        if (o && o.matches("svg")) {
            o.style.willChange = "transform";
            await o.animate([{ transform: "translateY(0px)" }, { transform: `translateY(${MSL.dy}px)` }], { duration: MSL.out, easing: MSL.ease, fill: "forwards" }).finished;
        }
        u.innerHTML = "";
    }
    async function mainIn() {
        FAST = 0;
        sel = -1;
        busy = 1;
        say("What will you do?");
        let u = $("#ui");
        u.innerHTML = `${mbtn()}`;
        let n = u.firstElementChild;
        let D = `translateY(${MSL.dy}px)`;
        if (n) {
            n.style.transform = D;
            n.style.willChange = "transform";
            await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
            await n.animate([{ transform: D }, { transform: "translateY(0px)" }], { duration: MSL.inn, easing: MSL.ease, fill: "forwards" }).finished;
            n.style.transform = "";
            n.style.willChange = "";
        }
        busy = 0;
    }
    function moves() {
        say(`What will ${nm(P)} do?`);
        $("#ui").innerHTML = mvbtn(bmv(P));
    }
    function fbt(L) {
        const YT = 539.5;
        const YB = 618.5;
        const H = 9.5;
        const GAP = 19;
        const X = (x, k, y) => x + k * (y - 548);
        const W = { use: 125.5, sw: 180.5, st: 150.5, bk: 140 };
        const rp = (P, r) => {
            let n = P.length;
            let d = '';
            for (let i = 0; i < n; i++) {
                let a = P[(i + n - 1) % n];
                let b = P[i];
                let c = P[(i + 1) % n];
                let u = [a[0] - b[0], a[1] - b[1]];
                let v = [c[0] - b[0], c[1] - b[1]];
                let lu = Math.hypot(u[0], u[1]);
                let lv = Math.hypot(v[0], v[1]);
                d += (i ? 'L' : 'M') + (b[0] + u[0] / lu * r) + ',' + (b[1] + u[1] / lu * r) + 'Q' + b[0] + ',' + b[1] + ' ' + (b[0] + v[0] / lv * r) + ',' + (b[1] + v[1] / lv * r);
            }
            return d + 'Z';
        };
        const GR = { g: [[0, '#bccdd9'], [.11, '#b1c7d5'], [.3, '#a2b1b8'], [.5, '#949a9b'], [.7, '#7f8387'], [1, '#777780']], c: [[0, '#00ffff'], [.3, '#14e6fd'], [.55, '#28c8ff'], [.8, '#36adff'], [1, '#3da7ff']], r: [[0, '#ff0072'], [.3, '#ff0050'], [.6, '#fd0020'], [1, '#fd0000']], o: [[0, '#ffff30'], [.4, '#fcdd23'], [.8, '#feb206'], [1, '#ffa600']], u: [[0, '#06ff03'], [.3, '#09f500'], [.6, '#12d800'], [1, '#12c700']] };
        const n = L.length;
        const tw = L.reduce((a, b) => a + W[b.w], 0) + GAP * (n - 1);
        const x0 = 789 - tw / 2;
        const E = [[x0, .372]];
        {
            let x = x0;
            L.forEach((b, i) => {
                x += W[b.w];
                if (i < n - 1) {
                    E.push([x + GAP / 2, .4]);
                    x += GAP;
                }
                else {
                    E.push([x, b.w == 'bk' ? -.375 : .43]);
                }
            });
        }
        let g = `<defs>${Object.keys(GR).map(k => `<linearGradient id='fb_${k}' gradientUnits='userSpaceOnUse' x1='0' y1='${YT}' x2='0' y2='${YB}'>${GR[k].map(q => `<stop offset='${q[0]}' stop-color='${q[1]}'/>`).join('')}</linearGradient>`).join('')}</defs>`;
        L.forEach((b, i) => {
            let xl = y => X(E[i][0], E[i][1], y) + (i ? H : 0);
            let xr = y => X(E[i + 1][0], E[i + 1][1], y) - (i < n - 1 ? H : 0);
            let d = rp([[xl(YT), YT], [xr(YT), YT], [xr(YB), YB], [xl(YB), YB]], 24);
            let cx = (xl(579) + xr(579)) / 2;
            let lab = '';
            if (b.w == 'bk') {
                lab = `<polygon points='${cx - 26 + 7},${563 + 7} ${cx + 26 + 7},${563 + 7} ${cx + 7},${598 + 7}' fill='#8a0020' opacity='.6' stroke='#8a0020' stroke-width='6' stroke-linejoin='round'/><polygon points='${cx - 26},563 ${cx + 26},563 ${cx},598' fill='#000' stroke='#000' stroke-width='6' stroke-linejoin='round'/>`;
            }
            else {
                lab = `<text x='${cx + 2.5}' y='${579 + 14 + 2.5}' text-anchor='middle' font-size='39' font-weight='700' font-family='Ubuntu,Fredoka,sans-serif' fill='rgba(0,0,0,.28)'>${b.t}</text><text x='${cx}' y='${579 + 14}' text-anchor='middle' font-size='39' font-weight='700' font-family='Ubuntu,Fredoka,sans-serif' fill='#000'>${b.t}</text>`;
            }
            g += `<g class='sb${b.d ? " dis" : ""}'${b.id ? ` id='${b.id}'` : ""} data-a='${b.a}'><path d='${d}' fill='url(#fb_${b.s})' stroke='#fff' stroke-width='5.5' stroke-linejoin='round'/>${lab}</g>`;
        });
        return `<svg class='fbt' viewBox='0 491 1584 147'>${g}</svg>`;
    }
    /* changes the colour / disabled state of a footer button (Use, Switch) */
    const fset = (id, st, dis) => {
        let e = $("#" + id);
        if (!e) {
            return;
        }
        e.querySelector("path").setAttribute("fill", "url(#fb_" + st + ")");
        e.classList.toggle("dis", !!dis);
    };
    /* screen change like in the reference recording: everything fades to black (0.25 s), the new screen is built, then it fades in (0.5 s) */
    /* fade to black, fn() runs while the screen is black, then it fades back. go (optional) starts when the fade-back begins (the action then keeps busy itself) */
    async function fade(fn, go) {
        busy = 1;
        let f = $("#fd");
        let S = $("#stg");
        S.classList.add("nd");
        f.style.transition = "opacity .25s ease-in";
        f.style.opacity = 1;
        await sleep(270);
        fn();
        await sleep(60);
        f.style.transition = "opacity .5s ease-out";
        f.style.opacity = 0;
        if (go) {
            await sleep(200);
            go();
            await sleep(320);
            S.classList.remove("nd");
            return;
        }
        await sleep(520);
        S.classList.remove("nd");
        busy = 0;
    }
    function items() {
        say("Select an item.");
        sel = -1;
        $("#ui").innerHTML = `<div class="scr" style="background-image:url(${IMG["grafiki/deck_background.webp"]})"><div class="hd">▼ Your Items</div><div class="lst">` + SHOP.filter(i => BTI.includes(i.k) && G.it[i.k] > 0).map(i => `<div class="it" data-k="${i.k}"><img class="ic" src="${IMG["grafiki/shop/" + i.k + ".webp"]}"><div class="nn">${i.n}<small>${i.d}</small></div><span class="cnt">×${G.it[i.k]}</span></div>`).join("") + `${BTI.some(k => G.it[k] > 0) ? "" : '<div class="it" style="justify-content:center;cursor:default">You have no items to use.</div>'}</div><div class="stp"></div><div class="blw"></div>${fbt([{ w: 'use', a: 'use', id: 'use', s: 'g', t: 'Use', d: 1 }, { w: 'bk', a: 'back', s: 'r' }])}</div>`;
    }
    const RP = { common: "#aef0fb", rare: "#3fe83f", epic: "#ffb21f", exotic: "#f56cf0" };
    const hp2 = m => {
        let v = Math.max(0, vh(m));
        let p = v / mx(m) * 100;
        return `<div class="hp2"><b>HP</b><div class="br2"><i style="width:${p}%;background:${hc(p)}"></i></div><em>${v}/${mx(m)}</em></div>`;
    };
    const rar2 = m => {
        let r = SP[m.s].r;
        let k = RS[r].k;
        return `<div class="rr2">${k ? STAR(k) : ""}<span style="background:${RP[r]}">${RC[r][1]}</span></div>`;
    };
    const LVP = 'M176 0H1043Q1056 0 1056 13V339Q1056 352 1043 352H176A176 176 0 0 1 176 0Z';
    const LVC = T => `M${T - 182 - 148} 0H${T - 182}L${T} 176L${T - 178} 352H${T - 178 - 148}L${T - 152} 176Z`;
    const lv2 = m => `<div class="lv2"><svg viewBox="0 0 1056 352" preserveAspectRatio="none"><defs><clipPath id="lvq"><path d="${LVP}"/></clipPath><linearGradient id="lvg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffab00"/><stop offset=".55" stop-color="#ff9a0a"/><stop offset=".9" stop-color="#ff8814"/><stop offset="1" stop-color="#ff6a00"/></linearGradient></defs><g clip-path="url(#lvq)"><rect width="1056" height="352" fill="url(#lvg)"/><path d="${LVC(340)}" fill="#ff7210" opacity=".6"/><path d="${LVC(678)}" fill="#ff7210" opacity=".6"/><path d="${LVC(1000)}" fill="#ff6208"/></g><text x="126" y="298" textLength="547" lengthAdjust="spacingAndGlyphs" font-family="Fredoka,sans-serif" font-weight="600" font-size="318" fill="#000" stroke="#000" stroke-width="5" stroke-linejoin="round">LVL</text></svg><b>${m.l}</b></div>`;
    function team() {
        say("What would you like to do?");
        sel = -1;
        let r = "";
        for (let i = 0; i < 5; i++) {
            let m = ORD[i];
            r += m ? `<div class="it${m === P && P.hp > 0 ? " act" : ""}${m.hp <= 0 ? " dead" : ""}" data-t="${i}">${m === P && P.hp > 0 ? '<div class="outt">Out</div>' : ""}<img class="hd2" src="${hdi(m)}"><div class="mid2"><div class="nm2">${nm(m)}</div>${hp2(m)}</div><div class="rc2">${rar2(m)}${lv2(m)}</div>${ti(m) || '<i class="ti0"></i>'}</div>` : /* typeless Morty: an empty spacer (.ti0) takes the place of the type icon, so its row looks exactly like the others */ `<div class="it" style="background:#0f2f66;opacity:.6;min-height:44px"></div>`;
        }
        $("#ui").innerHTML = `<div class="scr" style="background-image:url(${IMG["grafiki/deck_background.webp"]})"><div class="lst tm">${r}</div><div class="stp"></div><div class="blw"></div>${fbt([{ w: 'sw', a: 'swgo', id: 'swb', s: 'g', t: 'Switch', d: 1 }, { w: 'st', a: 'stats', s: 'c', t: 'Stats' }].concat(forced ? [] : [{ w: 'bk', a: 'back', s: 'r' }]))}</div>`;
    }
    function txt(e) {
        let w = e.m === E ? "The wild " : "";
        switch (e.k) {
            case "used": return `${e.m === E ? "The wild " : "Your "}${nm(e.m)} used ${e.n}!`;
            case "miss": return `${e.m === E ? "The wild " : "Your "}${nm(e.m)} used ${e.n}, but it missed!`; /* own Morty: "Your X used Move!" (like the reference), wild Morty: "The wild X used Move!" */
            case "hit":
                // A critical hit message always wins over the effectiveness message.
                // Multi-part moves (e.single false) never show "sensational" / "pathetic", only the critical hit message.
                if (e.cr) return "It’s a critical hit!";
                if (!e.single) return "";
                return e.t > 1 ? "It’s sensational!" : e.t < 1 ? "It’s pathetic!" : "";
            case "stat":
                // Next Attack buff (stat 7) gets its own message; the other stats keep the standard one
                if (e.up && e.st.length == 1 && e.st[0] == 7) return `${e.m === E ? "The wild " : "Your "}${nm(e.m)}’s psyched up! Their next attack will deal increased damage!`;
                return `${w}${nm(e.m)}’s ${e.st.map(i => SNM[i]).join(" and ")} ${e.up ? "rose" : "fell"}!`;
            case "cmc": return `${e.m === E ? "The wild " : "Your "}${nm(e.m)}’s preparing themselves! Their attack will have an increased chance of dealing a critical hit!`;
            case "status": return `${w}${nm(e.m)} was ${e.s == "poison" ? "poisoned" : "paralyzed"}!`;
            case "para": return `${e.m === E ? "The wild " : "Your "}${nm(e.m)} was stopped by paralyze!`;
            case "poison": return `${w}${nm(e.m)} is hurt by poison!`;
            case "recoil": return `${w}${nm(e.m)} hurt itself!`;
            case "absorb": return `${w}${nm(e.m)} absorbed ${e.h} HP!`;
            case "heal": return `${nm(e.m)} used a ${e.name}: +${e.x} HP`;
            case "jump": return `Go ${nm(e.m)}!`;
            case "tagout": return `${nm(e.m)} tagged out!`;
            case "faint": return `${nm(e.m)} is dazed!`;
            case "defeated": return `${nm(e.m)} is dazed!`;
            case "allfaint": return "All your Mortys are dazed! You’re blacking out...";
            case "caught": return `Success! You caught a wild ${nm(e.m)}!`;
            case "xp": return `${nm(e.m)} gained ${e.x} XP points!`;
            case "lvl": return `Your ${nm(e.m)} grew to level ${e.l}!`;
            case "learn": return `${nm(e.m)} learned ${e.mv}!`;
            case "plvl": return `You reached player level ${e.l}!`;
            case "flurbos":
            case "drop": return "";
            case "streak": return `Streak bonus: +${e.pct}% XP`;
            case "msg": return { noap: () => `${e.n} is out of AP.`, nochip: () => "No Manipulator Chips left.", boxfull: () => "Your collection is full. Release a Morty in Rick’s lab first.", chipused: () => "You used the Morty Manipulator Chip!", chipfail: () => "The chip didn’t work! The Morty has to be at 40% HP or less.", noswap: () => "No other Morty is ready to fight.", txt: () => e.t }[e.id]();
        }
        return "";
    }
    const spOf = m => m === E ? "#es" : "#ps";
    /* picture of a caught Morty: its FRONT battle icon (grafiki/battle/front_...), in the size set in BSZ, standing in the glow of the caught screen (bottom edge fixed, the name plate covers its feet); fallback = the normal picture from MortyInfo */
    const cgy = m => {
        let k = "grafiki/battle/front_" + SP[m.s].img.split("/").pop();
        let z = BSZ[k];
        return z ? Math.round(346 - z[1] * Math.min(1, 332 / z[1]) / 2) : 176;
    }; // vertical centre of the caught icon = centre of the glow
    const cimg = m => {
        let k = "grafiki/battle/front_" + SP[m.s].img.split("/").pop();
        let u = IMG[k];
        let z = BSZ[k];
        let c = Math.min(1, 332 / (z ? z[1] : 332));
        if (u && z) {
            return `<img class="cm" src="${u}" style="top:auto;bottom:4px;width:${+(z[0] * c).toFixed(1)}px;height:${+(z[1] * c).toFixed(1)}px">`;
        }
        u = IMG[SP[m.s].img];
        return u ? `<img class="cm" src="${u}">` : `<div class="cm ph">?</div>`;
    };
    /* fight: gun aims at the wild Morty, then a bubble shows the chip; red -> green = caught, red -> grey = failed */
    async function chipAnim(ok) {
        let Z = $("#cz");
        Z.innerHTML = "";
        let s = $("#es");
        let fx = s.offsetLeft + s.offsetWidth / 2;
        let fy = s.offsetTop + s.offsetHeight * .3;
        let g = document.createElement("div");
        g.className = "gun";
        g.style.left = (fx - 30) + "px";
        g.style.top = (s.offsetTop + 4) + "px";
        g.innerHTML = GUN;
        Z.appendChild(g);
        await sleep(CAP.gun);
        g.classList.add("off");
        await sleep(300);
        g.remove();
        let b = document.createElement("div");
        b.className = "cbub";
        b.style.left = (fx - 296) + "px";
        b.style.top = "21px";
        b.innerHTML = `<img class="r" src="${BUBR}"><img class="g" src="${BUBG}"><img class="d" src="${BUBD}"><i class="fx" style="-webkit-mask:url(${BUBM}) center/100% 100%;mask:url(${BUBM}) center/100% 100%"></i><i class="pnl"></i><i class="led"></i>`;
        Z.appendChild(b);
        await sleep(CAP.red);
        if (ok) {
            b.classList.add("ok");
            await sleep(CAP.res);
        }
        else {
            b.classList.add("bad");
            await sleep(CAP.flash);
            b.classList.add("brk");
            await sleep(CAP.bad);
        }
        b.classList.add("off");
        await sleep(300);
        Z.innerHTML = "";
    }
    /* after the fight: white flash, swirl background, the caught Morty in a green glow, name plate, Share / Continue */
    async function caughtScr(m) {
        busy = 1;
        $("#ui").innerHTML = "";
        $("#cz").innerHTML = "";
        let R = $("#rw");
        let r = SP[m.s].r;
        let q = RS[r];
        let box = B.where == "storage";
        R.dataset.on = "";
        R.className = "cgt";
        R.innerHTML = `<div class="sw"></div><div class="sw s2"></div><div class="bar"></div><div class="cg" style="--g1:${GL[r][0]};--g2:${GL[r][1]};--cy:${cgy(m)}px"><div class="ring"></div><div class="rays"></div><div class="glow"></div>${cimg(m)}</div><div class="cpl" style="--c:${q.c};--s:${q.s};--p:${q.p};--t:${q.t}"><div class="bd"></div>${SP[m.s].ty != "none" ? `<img class="ti" src="${IMG["grafiki/ui/ikona_" + SP[m.s].ty + ".webp"]}">` : ""}<div class="n1${SP[m.s].ty == "none" ? " nt" : ""}">${nm(m)}</div><div class="wh"></div><div class="lvw">${lv2(m)}</div><div class="rrw">${rar2(m)}</div></div><div class="fw go"></div>`;
        R.style.display = "block";
        say(`${nm(m)} was ${box ? "sent to storage" : "added to your party"}.`);
        await sleepM(2200);
        R.insertAdjacentHTML("beforeend", '<div class="sbn go" data-a="go"><span>Continue</span></div>');
        R.dataset.on = 1;
        busy = 0;
    }
    function fl(m, t) {
        let s = $(spOf(m));
        let d = document.createElement("div");
        d.className = "fl";
        d.textContent = t;
        let c = m === E ? [727, 70] : [205, 170];
        d.style.left = c[0] + "px";
        d.style.top = c[1] + "px"; /* over the head of the icon (enemy / player) */
        $("#stg").appendChild(d);
        setTimeout(() => d.remove(), 1000);
    }
    const BAG = '<svg class="ic2" viewBox="0 0 180 170"><path d="M44,62 L30,24 Q88,6 150,24 L136,62Z" fill="#fbf6dc" stroke="#000" stroke-width="5" stroke-linejoin="round"/><path d="M40,60 C8,96 2,150 44,163 C80,172 108,172 142,163 C180,150 172,96 138,60Z" fill="#fbf6dc" stroke="#000" stroke-width="5" stroke-linejoin="round"/><path d="M34,92 C28,115 30,135 46,148 M142,96 C150,118 146,138 132,150 M60,150 C80,156 100,156 118,150" fill="none" stroke="#b9c9a8" stroke-width="3" stroke-linecap="round"/><path d="M36,66 C70,76 110,76 142,64" fill="none" stroke="#000" stroke-width="13" stroke-linecap="round"/><path d="M36,66 C70,76 110,76 142,64" fill="none" stroke="#a6b86a" stroke-width="7" stroke-linecap="round" stroke-dasharray="6 4"/><path d="M72,76 L108,76 L104,92 C118,100 124,118 112,134 L104,146 L76,146 L68,134 C56,118 62,100 76,92Z" fill="#7e9a3c" stroke="#000" stroke-width="4" stroke-linejoin="round"/><text x="90" y="128" font-size="26" font-weight="600" text-anchor="middle" fill="#f4f01c" stroke="#000" stroke-width="1" font-family="Fredoka,sans-serif" textLength="46">${CURTAG}</text></svg>'.replace("${CURTAG}", CURTAG);
    const DROPIMG = k => `<img class="ic2"${k == "chip" ? "" : ' style="width:153px;height:153px;margin:8.5px auto"'} src="${IMG["grafiki/drops/" + k + ".webp"]}">`;
    const RWX = p => Math.round(p * 9.68 - 100) + "px";
    async function reward(e) {
        say(`You defeated wild ${nm(E)}!`);
        await sleepM(1300);
        let drs = [];
        for (let i = Q.length - 1; i >= 0; i--) {
            if (Q[i].k == "drop") {
                drs.unshift(Q.splice(i, 1)[0]);
            }
        }
        let R = $("#rw");
        R.dataset.on = "";
        R.innerHTML = `<div class="sw"></div><div class="sw s2"></div><div class="bar"></div><div class="fw go"></div><div class="ri pop" id="r1" style="left:${RWX(50)}"><div class="ring"></div>${BAG}<div class="cn">${e.g}</div></div>`;
        R.style.display = "block";
        say(`You received ${e.g} ${CUR}.`);
        await sleepM(1900);
        let els = [$("#r1")]; /* the newest reward is always in the middle, the earlier ones slide to the left (spacing 25% of the width, tighter when there are more than 2 rewards) */
        const lay = () => {
            let n = els.length;
            let sp = n <= 2 ? 25 : Math.min(25, 40 / (n - 1));
            els.forEach((el, i) => el.style.left = RWX(50 - sp * (n - 1 - i)));
        };
        for (let j = 0; j < drs.length; j++) {
            let dr = drs[j];
            let r2 = document.createElement("div");
            r2.className = "ri sil";
            r2.style.left = RWX(50);
            r2.style.opacity = 0;
            r2.innerHTML = DROPIMG(dr.id) + `<div class="cn">${dr.q}</div>`;
            R.appendChild(r2);
            els.push(r2);
            await sleep(60);
            r2.style.opacity = 1;
            lay();
            await sleepM(1100);
            let f = document.createElement("div");
            f.className = "fw go";
            R.appendChild(f);
            await sleepM(250);
            r2.classList.remove("sil");
            r2.classList.add("pop");
            r2.insertAdjacentHTML("afterbegin", '<div class="ring"></div>');
            say(`You received ${dr.n} x${dr.q}.`);
            await sleepM(1700);
        }
        R.insertAdjacentHTML("beforeend", '<div class="sbn go" data-a="go"><span>Continue</span></div>');
        R.dataset.on = 1;
        B.won = 1;
    }
    /* the new player Morty slides in from the left, then its plate appears */
    const enterP = m => {
        P = m;
        $("#pp").classList.remove("out");
        sp("#ps", P);
        $("#ps").className = "spr inl";
        plates();
        $("#pp").classList.remove("pin");
        void $("#pp").offsetWidth;
        $("#pp").style.opacity = 1;
        $("#pp").classList.add("pin");
        void $("#ps").offsetWidth;
        $("#ps").className = "spr";
    };
    const BFK = 1;
    const BFN = 1450 * BFK;
    const DFK = .95;
    // BFK = time scale of the whole buff effect (1 = as in the recording, 3 = three times as long)
    function bfCloud(x, y, w, h, d) {
        let c = [[.22, .62, .22], [.45, .4, .3], [.72, .58, .24], [.5, .72, .26]].map(q => `<circle cx="${q[0] * w}" cy="${q[1] * h}" r="${q[2] * h}"/>`).join("");
        return `<svg class="cl" style="left:${x}px;top:${y}px;animation-delay:${d * BFK}s" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"><g fill="#3ff0ff" stroke="#3ff0ff" stroke-width="7">${c}</g><g fill="#fff" stroke="#fff" stroke-width="3.5">${c}</g><g fill="#a8eef0" fill-opacity=".92">${c}</g><circle cx="${w * .3}" cy="${h * .5}" r="${h * .06}" fill="#18e2f4"/><circle cx="${w * .62}" cy="${h * .36}" r="${h * .06}" fill="#18e2f4"/><circle cx="${w * .8}" cy="${h * .62}" r="${h * .045}" fill="#18e2f4"/></svg>`;
    }
    async function buffFx(m) {
        let S = $("#stg");
        let sc = $("#sc");
        let im = $(spOf(m) + " img");
        if (!S || !sc || !im) {
            return;
        }
        let k = S.getBoundingClientRect().width / 968 || 1;
        let r = im.getBoundingClientRect();
        let sr = S.getBoundingClientRect();
        let cx = (r.left + r.width / 2 - sr.left) / k;
        let j = v => v + (Math.random() * 12 - 6);
        let h = "";
        h += [0, .17, .34].map(d => `<i class="sk" style="animation-delay:${d}s"></i>`).join("");
        h += bfCloud(18, 78, 112, 60, .12) + bfCloud(108, 196, 58, 48, .22) + bfCloud(10, 300, 74, 46, .3);
        [[30, 222, 44, .12], [86, 268, 40, .2], [158, 222, 38, .3], [60, 170, 24, .35], [130, 160, 28, .42], [104, 300, 30, .5]].forEach(q => {
            h += `<i class="bb" style="left:${j(q[0]) - q[2] / 2}px;top:${j(q[1]) - q[2] / 2}px;width:${q[2]}px;height:${q[2]}px;animation-delay:${q[3] * BFK}s"></i>`;
        });
        [[28, 170, .5], [68, 340, .6], [150, 118, .62], [112, 252, .7], [40, 272, .76], [80, 196, .84], [160, 214, .9], [96, 126, .96]].forEach(q => {
            h += `<i class="sp" style="left:${j(q[0])}px;top:${j(q[1])}px;animation-delay:${(q[2] - .5) * BFK}s"></i>`;
        });
        [[88, 176, .1], [112, 250, .18], [70, 262, .28], [128, 206, .36], [96, 120, .22]].forEach(q => {
            h += `<i class="pl" style="left:${j(q[0])}px;top:${j(q[1])}px;animation-delay:${q[2] * BFK}s"></i>`;
        });
        let el = document.createElement("div");
        el.className = "bf";
        el.style.setProperty("--k", BFK);
        el.style.left = (cx - 86) + "px";
        el.innerHTML = '<div class="col"></div>' + h;
        sc.appendChild(el);
        await bfWait(BFN);
        el.remove();
    }
    /* Debuff effect: dark navy ink smoke over the debuffed Morty (one per debuffed stat, played before the "... fell!" text). Shape and timing measured from the recording. */
    const bfWait = ms => new Promise(rs => setTimeout(rs, ms)); // buff / debuff effects always last the same - a click on the message box does NOT speed them up
    async function debuffFx(m) {
        let S = $("#stg");
        let sc = $("#sc");
        let im = $(spOf(m) + " img");
        if (!S || !sc || !im) {
            return;
        }
        let k = S.getBoundingClientRect().width / 968 || 1;
        let r = im.getBoundingClientRect();
        let sr = S.getBoundingClientRect();
        let cx = (r.left + r.width / 2 - sr.left) / k;
        let en = m === E;
        let W = 210;
        let left = cx - W / 2;
        let mx = W / 2;
        let top = 20;
        let H = 325;
        let R = (a, b) => a + Math.random() * (b - a);
        let blobs = "";
        let dark = "#12126c";
        let lite = "#2c2cae";
        for (let n = 0; n < 20; n++) {
            let x = R(35, 175);
            let y = R(15, 305);
            let c = n % 3 ? dark : lite;
            let o = n % 3 ? R(.55, .8) : R(.4, .6);
            for (let q = 0; q < 3; q++) {
                blobs += `<circle cx="${x + R(-16, 16)}" cy="${y + R(-14, 14)}" r="${R(12, 28)}" fill="${c}" opacity="${o}"/>`;
            }
        }
        for (let n = 0; n < 8; n++) {
            blobs += `<circle cx="${R(25, 185)}" cy="${R(20, 300)}" r="${R(3, 7)}" fill="#0c0c58" opacity=".85"/>`;
        }
        let hb = `<svg class="ink" viewBox="0 0 ${W} ${H}" style="width:${W}px;height:${H}px">${blobs}</svg>`;
        let h = "";
        for (let n = 0; n < 16; n++) {
            let d = R(30, 62);
            h += `<i class="gb" style="left:${mx + R(-70, 70) - d / 2}px;top:${R(30, 300) - d / 2}px;width:${d}px;height:${d}px;animation-delay:${R(0, .38)}s"></i>`;
        }
        for (let n = 0; n < 7; n++) {
            let d = R(34, 64);
            h += `<i class="dc" style="left:${mx + R(-60, 60) - d / 2}px;top:${R(50, 300) - d / 2}px;width:${d}px;height:${d}px;animation-delay:${R(0, .32)}s"></i>`;
        }
        for (let n = 0; n < 10; n++) {
            h += `<i class="hm" style="left:${mx + R(-65, 65)}px;top:${R(30, 300)}px;animation-delay:${R(0, .64)}s"></i>`;
        }
        for (let n = 0; n < 5; n++) {
            let d = R(8, 15);
            h += `<i class="rb2" style="left:${mx + R(-60, 70)}px;top:${R(5, 110)}px;width:${d}px;height:${d}px;animation-delay:${R(0, .38)}s"></i>`;
        }
        let eb = document.createElement("div");
        let el = document.createElement("div");
        let bx = `left:${left}px;top:${top}px;width:${W}px;height:${H}px`;
        eb.className = "df";
        eb.style.cssText += bx;
        eb.style.setProperty("--k", DFK);
        eb.innerHTML = hb;
        sc.insertBefore(eb, sc.firstChild); // a thin smoke behind the Morty
        el.className = "df";
        el.style.cssText += bx;
        el.style.setProperty("--k", DFK);
        el.innerHTML = h;
        sc.appendChild(el); // gas bubbles, dark circles and marks OVER the Morty
        im.classList.remove("dfm");
        void im.offsetWidth;
        im.style.setProperty("--k", DFK);
        im.classList.add("dfm");
        await bfWait(1500 * DFK);
        el.remove();
        eb.remove();
        im.classList.remove("dfm");
    }
    const PZSM = 0;
    const PZF = 33;
    const PZK = 1.4;
    const PZP = "bbbbbssbpppbbbbbbbb";
    let PZN = 0;
    const pzR = (a, b) => a + Math.random() * (b - a);
    function pzFrame(t, W, H) {
        let s = "";
        const L = (p, c, w, o) => `<polyline points="${p.map(q => q[0].toFixed(1) + "," + q[1].toFixed(1)).join(" ")}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linejoin="miter" stroke-linecap="round" opacity="${o || 1}"/>`;
        if (t == "b") {
            for (let n = 0, N = Math.round(pzR(9, 13)); n < N; n++) {
                let x = pzR(W * .15, W * .85);
                let y = pzR(H * .03, H * .92);
                let a = pzR(0, 6.28);
                let p = [[x, y]];
                let br = null;
                for (let i = 0, M = Math.round(pzR(3, 5)); i < M; i++) {
                    let d = pzR(20, 48);
                    x += Math.cos(a) * d;
                    y += Math.sin(a) * d;
                    x = Math.max(0, Math.min(W, x));
                    y = Math.max(0, Math.min(H * .97, y));
                    p.push([x, y]);
                    if (i == 1 && Math.random() < .5) {
                        br = [[x, y], [x + Math.cos(a + pzR(.7, 1.4)) * pzR(22, 44), y + Math.sin(a + pzR(.7, 1.4)) * pzR(22, 44)]];
                    }
                    a += (Math.random() < .5 ? -1 : 1) * pzR(.6, 1.4);
                }
                s += L(p, "#4eeeff", 4.2);
                if (br) {
                    s += L(br, "#4eeeff", 3.4);
                }
                if (Math.random() < .6) {
                    s += L(p, "#fff", 1.7, .92);
                }
            }
        }
        else if (t == "s") {
            for (let n = 0, N = Math.round(pzR(2, 3)); n < N; n++) {
                let x = pzR(W * .15, W * .55);
                let y = pzR(H * .05, H * .6);
                let a = pzR(.7, 1.0);
                let d = pzR(60, 100);
                s += L([[x, y], [x + Math.cos(a) * d, y + Math.sin(a) * d]], "#fff", pzR(2, 3.4));
            }
            for (let n = 0; n < 6; n++) {
                let x = pzR(10, W - 10);
                let y = pzR(20, H * .95);
                let a = pzR(0, 6.28);
                let d = pzR(8, 18);
                s += L([[x, y], [x + Math.cos(a) * d, y + Math.sin(a) * d]], "#fff", 1.5, .8);
            }
        }
        else {
            for (let n = 0; n < 10; n++) {
                let x = pzR(10, W - 10);
                let y = pzR(15, H * .95);
                let a = pzR(0, 6.28);
                let d = pzR(7, 16);
                s += L([[x, y], [x + Math.cos(a) * d, y + Math.sin(a) * d]], "#fff", 1.4, .65);
            }
            for (let n = 0; n < 2; n++) {
                s += `<circle cx="${pzR(20, W - 20).toFixed(1)}" cy="${pzR(10, H * .4).toFixed(1)}" r="${pzR(5, 9).toFixed(1)}" fill="none" stroke="#fff" stroke-width="1.6" opacity=".8"/>`;
            }
            for (let n = 0; n < 5; n++) {
                let x = pzR(10, W - 10);
                let y = pzR(30, H * .95);
                let d = pzR(8, 16);
                s += L([[x, y], [x + d, y - d * pzR(.3, 1)]], "#4eeeff", 2, .7);
            }
        }
        return s;
    }
    /* Smoke: soft dark puffs and wavy wisps rise from the places where the lightning hits the Morty (starts while the last lightning frames still play, then fades out). D = length of the smoke in ms. */
    function pzSmoke(el, W, H, id, D) {
        let sm = document.createElement("div");
        sm.style.cssText = "position:absolute;inset:0;pointer-events:none";
        el.insertBefore(sm, el.firstChild);
        const pts = [];
        for (let n = 0; n < 24; n++) {
            pts.push([pzR(W * .1, W * .9), pzR(H * .08, H * .92)]);
        }
        pts.forEach((q, n) => {
            let z = pzR(56, 112);
            let p = document.createElement("i");
            let dl = pzR(0, .4) * D;
            let dur = pzR(.5, .62) * D;
            let up = pzR(26, 62);
            let dx = pzR(-14, 14);
            p.style.cssText = `position:absolute;left:${q[0] - z / 2}px;top:${q[1] - z / 2}px;width:${z}px;height:${z}px;border-radius:50%;opacity:0;background:radial-gradient(circle,rgba(34,30,30,.9) 0,rgba(34,30,30,.62) 45%,rgba(34,30,30,0) 74%);filter:blur(2px)`;
            sm.appendChild(p);
            p.animate([{ opacity: 0, transform: "translate(0,6px) scale(.45)" }, { opacity: 1, transform: `translate(${dx * .4}px,${-up * .35}px) scale(1)`, offset: .35 }, { opacity: 0, transform: `translate(${dx}px,${-up}px) scale(1.35)` }], { duration: dur, delay: dl, easing: "ease-out", fill: "both" });
        });
        let svg = `<svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" style="position:absolute;left:0;top:0;overflow:visible;filter:blur(2.6px)">`;
        for (let n = 0; n < 8; n++) {
            let x = pzR(W * .14, W * .86);
            let y = pzR(H * .5, H * .97);
            let a = pzR(9, 18) * (n % 2 ? 1 : -1);
            let h = pzR(46, 78);
            svg += `<path id="pw${id}_${n}" pathLength="1" d="M${x.toFixed(1)},${y.toFixed(1)} c${a},${-h * .28} ${-a},${-h * .5} ${a * .3},${-h * .72} s${a * 1.1},${-h * .6} ${-a * .2},${-h}" fill="none" stroke="#25211f" stroke-width="${pzR(11, 20).toFixed(1)}" stroke-linecap="round" opacity="0" stroke-dasharray="1 1" stroke-dashoffset="1"/>`;
        }
        sm.insertAdjacentHTML("beforeend", svg + "</svg>");
        sm.querySelectorAll("path").forEach(p => {
            let dl = pzR(0, .35) * D;
            let dur = pzR(.5, .62) * D;
            p.animate([{ strokeDashoffset: 1, opacity: 0, transform: "translateY(6px)" }, { strokeDashoffset: .35, opacity: .9, offset: .4 }, { strokeDashoffset: 0, opacity: 0, transform: "translateY(-30px)" }], { duration: dur, delay: dl, easing: "ease-out", fill: "both" });
        });
        return sm;
    }
    async function paralyzeFx(m) {
        let S = $("#stg");
        let sc = $("#sc");
        let im = $(spOf(m) + " img");
        if (!S || !sc || !im) {
            return;
        }
        let k = S.getBoundingClientRect().width / 968 || 1;
        let r = im.getBoundingClientRect();
        let sr = S.getBoundingClientRect();
        let cx = (r.left + r.width / 2 - sr.left) / k;
        let W = Math.round(r.width / k) + 50;
        let H = Math.round(r.height / k) + 10;
        let id = ++PZN;
        let el = document.createElement("div");
        el.className = "pz";
        el.style.cssText += `left:${cx - W / 2}px;top:${(r.top - sr.top) / k - 4}px;width:${W}px;height:${H}px`;
        el.innerHTML = `<svg class="pzb" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}"></svg>`;
        sc.appendChild(el);
        let sv = el.firstChild;
        let cur = "";
        let f = PZF * PZK;
        let T = PZP.length * f;
        let D = 540 * PZK;
        let SS = PZP.length - 8;
        let sk = [];
        for (let i = 0; i <= 14; i++) {
            let a = i % 2 ? -1 : 1;
            let q = (1 - i / 14) * 5.5;
            sk.push({ translate: `${(a * q).toFixed(1)}px ${(-a * q * .2).toFixed(1)}px` });
        }
        sk.push({ translate: "0 0" });
        im.animate(sk, { duration: T, easing: "linear" });
        for (let i = 0; i < PZP.length; i++) {
            let t = PZP[i];
            if (PZSM && i == SS) {
                pzSmoke(el, W, H, id, D);
            }
            if (t != "b" || i % 2 == 0 || cur != "b") {
                sv.innerHTML = pzFrame(t, W, H);
            }
            cur = t;
            if (i == PZP.length - 1) {
                sv.style.opacity = .55;
            }
            await bfWait(f);
        }
        sv.innerHTML = "";
        if (PZSM) {
            await bfWait(Math.max(0, D * 1.4 - (PZP.length - SS) * f));
        }
        el.remove();
    }
    const PNK = 1;
    const PNA = 800;
    const PNT = 1500;
    function pnSquig() {
        let v = Math.random();
        let r = pzR(0, 360);
        let sc = pzR(.9, 1.5).toFixed(2);
        let d = v < .34 ? "M-10,8 c0,-10 10,-14 14,-6 s-4,10 -10,6 s0,-14 8,-14" : v < .67 ? "M-12,0 c4,-9 8,9 12,0 s8,-9 12,0" : "M-6,10 c-6,-10 -4,-20 4,-22 s12,8 4,14";
        return `<svg width="30" height="30" viewBox="-15 -15 30 30" style="position:absolute;left:0;top:0;overflow:visible;transform:rotate(${r.toFixed(0)}deg) scale(${sc})"><path d="${d}" fill="none" stroke="#0a0f0c" stroke-width="2.3" stroke-linecap="round"/></svg>`;
    }
    function pnSmoke(W, H, D, Q) {
        let band = "";
        let N = Math.round(3 + 3 * Q);
        for (let n = 0; n < N; n++) {
            let x = pzR(W * .08, W * .92);
            let w = pzR(46, 86);
            let a = pzR(10, 22);
            let ph = pzR(0, 6.28);
            let L = "";
            let Rr = "";
            for (let y = H + 20, i = 0; y >= -30; y -= 24, i++) {
                let o = Math.sin(y / 46 + ph) * a;
                L += `${(x - w / 2 + o).toFixed(1)},${y} `;
                Rr = `${(x + w / 2 + o).toFixed(1)},${y} ` + Rr;
            }
            band += `<polygon points="${L}${Rr}" fill="rgba(34,52,58,.62)" stroke="rgba(34,52,58,.62)" stroke-width="14" stroke-linejoin="round" style="opacity:.0" data-b="1"/>`;
        }
        return `<svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" style="position:absolute;left:0;top:0;overflow:visible;filter:blur(4px)">${band}</svg>`;
    }
    async function poisonFx(m, tick) {
        let S = $("#stg");
        let sc = $("#sc");
        let im = $(spOf(m) + " img");
        if (!S || !sc || !im) {
            return;
        }
        let k = S.getBoundingClientRect().width / 968 || 1;
        let r = im.getBoundingClientRect();
        let sr = S.getBoundingClientRect();
        let cx = (r.left + r.width / 2 - sr.left) / k;
        let UP = 60;
        let mw = r.width / k;
        let mh = r.height / k;
        let W = Math.round(mw) + 60;
        let H = Math.round(mh) + UP;
        let D = (tick ? PNT : PNA) * PNK;
        let Q = tick ? 1 : .45;
        let R = pzR;
        let css = `left:${cx - W / 2}px;top:${(r.top - sr.top) / k - UP}px;width:${W}px;height:${H}px`;
        let bk = document.createElement("div");
        let el = document.createElement("div");
        bk.className = el.className = "pn";
        bk.style.cssText += css;
        el.style.cssText += css;
        bk.innerHTML = pnSmoke(W, H, D, Q);
        sc.insertBefore(bk, sc.firstChild);
        sc.appendChild(el); // smoke behind the Morty, everything else over it
        bk.querySelectorAll("[data-b]").forEach(p => {
            let dl = R(0, .4) * D;
            let du = R(.5, .65) * D;
            let dx = R(-14, 14);
            p.animate([{ opacity: 0, transform: `translate(0,${H * .18}px)` }, { opacity: 1, transform: `translate(${dx * .5}px,${-H * .04}px)`, offset: .35 }, { opacity: .9, offset: .7 }, { opacity: 0, transform: `translate(${dx}px,${-H * .22}px)` }], { duration: du, delay: dl, easing: "ease-out", fill: "both" });
        });
        const add = (c, html, fr, dl, du, ez) => {
            let p = document.createElement("i");
            p.style.cssText = "position:absolute;display:block;opacity:0;" + c;
            if (html) {
                p.innerHTML = html;
            }
            el.appendChild(p);
            p.animate(fr, { duration: du, delay: dl, easing: ez || "ease-out", fill: "both" });
        };
        // solid green bubbles: pop in, hang, vanish
        for (let n = 0, N = Math.round(15 * Q); n < N; n++) {
            let z = R(15, 34);
            let x = R(W * .05, W * .95);
            let y = R(UP * .1, H * .95);
            let dl = R(0, .7) * D;
            let du = R(.22, .34) * D;
            let dx = R(-8, 8);
            add(`left:${x - z / 2}px;top:${y - z / 2}px;width:${z}px;height:${z}px;box-sizing:border-box;border-radius:50%;border:2.5px solid #0c6a16;background:radial-gradient(circle at 32% 28%,#fff 0 9%,rgba(190,255,180,.9) 14%,#46cf3c 36%,#1ea62a 100%)`, "", [{ opacity: 0, transform: "translate(0,5px) scale(.5)" }, { opacity: 1, transform: `translate(${dx * .4}px,-2px) scale(1)`, offset: .25 }, { opacity: 1, offset: .8 }, { opacity: 0, transform: `translate(${dx}px,-12px) scale(1.05)` }], dl, du, "linear");
        }
        // hollow dark-green rings
        for (let n = 0, N = Math.round(10 * Q); n < N; n++) {
            let z = R(9, 22);
            let x = R(W * .05, W * .95);
            let y = R(UP * .1, H * .95);
            let dl = R(0, .7) * D;
            let du = R(.2, .3) * D;
            add(`left:${x - z / 2}px;top:${y - z / 2}px;width:${z}px;height:${z}px;box-sizing:border-box;border-radius:50%;border:3px solid #0b5a16`, "", [{ opacity: 0, transform: "scale(.5)" }, { opacity: 1, offset: .2 }, { opacity: 1, offset: .8 }, { opacity: 0, transform: "translateY(-8px) scale(1.05)" }], dl, du, "linear");
        }
        // thin black curly marks (cracks / spirals) flickering over the Morty
        for (let n = 0, N = Math.round(14 * Q); n < N; n++) {
            let x = R(W * .12, W * .88);
            let y = R(UP * .5, H * .85);
            let dl = R(0, .75) * D;
            let du = R(.1, .2) * D;
            add(`left:${x}px;top:${y}px;width:30px;height:30px`, pnSquig(), [{ opacity: 0 }, { opacity: 1, offset: .15 }, { opacity: 1, offset: .85 }, { opacity: 0 }], dl, du, "linear");
        }
        // small dark-green "corner" crosses
        for (let n = 0, N = Math.round(9 * Q); n < N; n++) {
            let x = R(W * .1, W * .9);
            let y = R(UP * .2, H * .9);
            let dl = R(0, .75) * D;
            let du = R(.1, .2) * D;
            add(`left:${x}px;top:${y}px;width:20px;height:20px`, '<svg width="20" height="20" viewBox="0 0 20 20" style="display:block"><path d="M1,1 L5,5 M19,1 L15,5 M1,19 L5,15 M19,19 L15,15" stroke="#0b4a14" stroke-width="2.4" stroke-linecap="round"/></svg>', [{ opacity: 0 }, { opacity: 1, offset: .2 }, { opacity: 1, offset: .8 }, { opacity: 0 }], dl, du, "linear");
        }
        await bfWait(D);
        el.remove();
        bk.remove();
    }
    /* Dazed (fainted) animation, measured from the recording. Times in ms from the "X is dazed!" message:
       plate slides out (player: to the RIGHT, wild: to the LEFT) -> stars orbit over the head -> the Morty sinks down (cut off by the icon layer).
       After the last Morty of the player: message "All your Mortys are dazed! You're blacking out..." stays for blackout ms, then a slow fade to black (fade ms). Like buff / debuff effects these times are real time (SLOWM does not stretch them). */
    const DAZE = { plate: 300, slide: 300, stars: 350, orbit: 350, sink: 450, blackout: 2400, fade: 600 };
    const DZH = { "grafiki/battle/back_00_morty.webp": [0.474, 0.0], "grafiki/battle/back_01_dethklok_fan_morty.webp": [0.374, 0.0], "grafiki/battle/back_02_chimney_sweep_morty.webp": [0.257, 0.003], "grafiki/battle/back_03_pizza_delivery_morty.webp": [0.423, 0.0], "grafiki/battle/back_04_dragon_rider_morty.webp": [0.522, 0.0], "grafiki/battle/back_05_flannel_morty.webp": [0.492, 0.0], "grafiki/battle/back_06_goomby_morty.webp": [0.476, 0.0], "grafiki/battle/back_07_crow_morty.webp": [0.523, 0.003], "grafiki/battle/back_08_soldier_morty.webp": [0.492, 0.003], "grafiki/battle/back_09_archmage_morty.webp": [0.346, 0.0], "grafiki/battle/back_10_gotron_morty.webp": [0.485, 0.0], "grafiki/battle/back_11_birding_man_morty.webp": [0.39, 0.003], "grafiki/battle/back_12_box_morty.webp": [0.495, 0.003], "grafiki/battle/back_13_robot_chicken_morty.webp": [0.455, 0.0], "grafiki/battle/back_14_jetpack_morty.webp": [0.554, 0.003], "grafiki/battle/back_15_sos_morty.webp": [0.502, 0.0], "grafiki/battle/back_16_evil_morty.webp": [0.477, 0.003], "grafiki/battle/back_17_hell_demon_morty.webp": [0.515, 0.0], "grafiki/battle/back_18_forbidden_morty.webp": [0.584, 0.0], "grafiki/battle/back_19_wine_boy_morty.webp": [0.577, 0.003], "grafiki/battle/back_20_ventriloquiver_morty.webp": [0.424, 0.0], "grafiki/battle/back_21_wasp_morty.webp": [0.57, 0.004], "grafiki/battle/back_22_squid_morty.webp": [0.35, 0.0], "grafiki/battle/back_23_hockey_stick_morty.webp": [0.727, 0.003], "grafiki/battle/back_24_rabbit_morty.webp": [0.51, 0.0], "grafiki/battle/back_25_evil_rabbit_morty.webp": [0.602, 0.0], "grafiki/battle/back_26_gardener_morty.webp": [0.469, 0.003], "grafiki/battle/back_27_hockey_morteh.webp": [0.52, 0.003], "grafiki/battle/back_28_slick_morty.webp": [0.501, 0.003], "grafiki/battle/back_29_scaly_morty.webp": [0.473, 0.0], "grafiki/battle/back_30_specs_morty.webp": [0.441, 0.0], "grafiki/battle/back_31_left_handed_morty.webp": [0.511, 0.003], "grafiki/battle/back_32_cop_morty.webp": [0.475, 0.0], "grafiki/battle/back_33_nargles_morty.webp": [0.536, 0.0], "grafiki/battle/back_34_boob_world_morty.webp": [0.441, 0.0], "grafiki/battle/back_35_snake_morty.webp": [0.475, 0.0], "grafiki/battle/back_36_season_four_morty.webp": [0.479, 0.0], "grafiki/battle/back_37_shrimp_morty.webp": [0.635, 0.0], "grafiki/battle/back_38_turkey_soldier_morty.webp": [0.187, 0.0], "grafiki/battle/back_39_forty_morty.webp": [0.502, 0.0], "grafiki/battle/front_00_morty.webp": [0.531, 0.0], "grafiki/battle/front_01_dethklok_fan_morty.webp": [0.5, 0.0], "grafiki/battle/front_02_chimney_sweep_morty.webp": [0.644, 0.003], "grafiki/battle/front_03_pizza_delivery_morty.webp": [0.559, 0.003], "grafiki/battle/front_04_dragon_rider_morty.webp": [0.463, 0.0], "grafiki/battle/front_05_flannel_morty.webp": [0.504, 0.0], "grafiki/battle/front_06_goomby_morty.webp": [0.527, 0.003], "grafiki/battle/front_07_crow_morty.webp": [0.52, 0.003], "grafiki/battle/front_08_soldier_morty.webp": [0.506, 0.003], "grafiki/battle/front_09_archmage_morty.webp": [0.653, 0.0], "grafiki/battle/front_10_gotron_morty.webp": [0.515, 0.0], "grafiki/battle/front_11_birding_man_morty.webp": [0.613, 0.003], "grafiki/battle/front_12_box_morty.webp": [0.474, 0.0], "grafiki/battle/front_13_robot_chicken_morty.webp": [0.5, 0.0], "grafiki/battle/front_14_jetpack_morty.webp": [0.411, 0.003], "grafiki/battle/front_15_sos_morty.webp": [0.505, 0.0], "grafiki/battle/front_16_evil_morty.webp": [0.528, 0.003], "grafiki/battle/front_17_hell_demon_morty.webp": [0.523, 0.0], "grafiki/battle/front_18_forbidden_morty.webp": [0.474, 0.0], "grafiki/battle/front_19_wine_boy_morty.webp": [0.548, 0.003], "grafiki/battle/front_20_ventriloquiver_morty.webp": [0.585, 0.0], "grafiki/battle/front_21_wasp_morty.webp": [0.492, 0.0], "grafiki/battle/front_22_squid_morty.webp": [0.647, 0.0], "grafiki/battle/front_23_hockey_stick_morty.webp": [0.33, 0.003], "grafiki/battle/front_24_rabbit_morty.webp": [0.476, 0.0], "grafiki/battle/front_25_evil_rabbit_morty.webp": [0.407, 0.0], "grafiki/battle/front_26_gardener_morty.webp": [0.526, 0.0], "grafiki/battle/front_27_hockey_morteh.webp": [0.492, 0.0], "grafiki/battle/front_28_slick_morty.webp": [0.63, 0.0], "grafiki/battle/front_29_scaly_morty.webp": [0.532, 0.0], "grafiki/battle/front_30_specs_morty.webp": [0.566, 0.0], "grafiki/battle/front_31_left_handed_morty.webp": [0.488, 0.0], "grafiki/battle/front_32_cop_morty.webp": [0.502, 0.0], "grafiki/battle/front_33_nargles_morty.webp": [0.524, 0.0], "grafiki/battle/front_34_boob_world_morty.webp": [0.562, 0.0], "grafiki/battle/front_35_snake_morty.webp": [0.517, 0.0], "grafiki/battle/front_36_season_four_morty.webp": [0.552, 0.0], "grafiki/battle/front_37_shrimp_morty.webp": [0.346, 0.0], "grafiki/battle/front_38_turkey_soldier_morty.webp": [0.649, 0.003], "grafiki/battle/front_39_forty_morty.webp": [0.476, 0.0], "grafiki/battle/back_40_new_years_morty.webp": [0.389, 0.0], "grafiki/battle/back_41_brake_fluid_morty.webp": [0.459, 0.0], "grafiki/battle/back_42_struggling_artist_morty.webp": [0.429, 0.0], "grafiki/battle/back_43_big_morty.webp": [0.428, 0.0], "grafiki/battle/back_44_hammerhead_morty.webp": [0.655, 0.0], "grafiki/battle/back_45_mini_morty.webp": [0.468, 0.0], "grafiki/battle/back_46_snowman_morty.webp": [0.477, 0.0], "grafiki/battle/back_47_mascot_morty.webp": [0.469, 0.0], "grafiki/battle/back_48_pancake_morty.webp": [0.623, 0.0], "grafiki/battle/back_49_butt_face_morty.webp": [0.463, 0.0], "grafiki/battle/back_50_funny_morty.webp": [0.33, 0.0], "grafiki/battle/back_51_glockenspiel_morty.webp": [0.452, 0.0], "grafiki/battle/back_52_trover_morty.webp": [0.454, 0.0], "grafiki/battle/back_53_ants_in_my_eyes_morty.webp": [0.459, 0.0], "grafiki/battle/back_54_ricks_pet_morty.webp": [0.547, 0.0], "grafiki/battle/back_55_beths_pet_morty.webp": [0.686, 0.0], "grafiki/battle/back_56_resurrected_morty.webp": [0.463, 0.0], "grafiki/battle/back_57_pumpkin_morty.webp": [0.542, 0.0], "grafiki/battle/back_58_charred_morty.webp": [0.437, 0.0], "grafiki/battle/back_59_space_suit_morty.webp": [0.535, 0.0], "grafiki/battle/back_60_professor_shabooboo_morty.webp": [0.517, 0.0], "grafiki/battle/back_61_badass_suit_morty.webp": [0.527, 0.0], "grafiki/battle/back_62_drone_morty.webp": [0.585, 0.0], "grafiki/battle/front_40_new_years_morty.webp": [0.649, 0.0], "grafiki/battle/front_41_brake_fluid_morty.webp": [0.559, 0.0], "grafiki/battle/front_42_struggling_artist_morty.webp": [0.676, 0.0], "grafiki/battle/front_43_big_morty.webp": [0.597, 0.0], "grafiki/battle/front_44_hammerhead_morty.webp": [0.358, 0.0], "grafiki/battle/front_45_mini_morty.webp": [0.531, 0.0], "grafiki/battle/front_46_snowman_morty.webp": [0.571, 0.0], "grafiki/battle/front_47_mascot_morty.webp": [0.566, 0.0], "grafiki/battle/front_48_pancake_morty.webp": [0.366, 0.0], "grafiki/battle/front_49_butt_face_morty.webp": [0.582, 0.0], "grafiki/battle/front_50_funny_morty.webp": [0.67, 0.0], "grafiki/battle/front_51_glockenspiel_morty.webp": [0.566, 0.0], "grafiki/battle/front_52_trover_morty.webp": [0.533, 0.0], "grafiki/battle/front_53_ants_in_my_eyes_morty.webp": [0.573, 0.0], "grafiki/battle/front_54_ricks_pet_morty.webp": [0.426, 0.0], "grafiki/battle/front_55_beths_pet_morty.webp": [0.504, 0.0], "grafiki/battle/front_56_resurrected_morty.webp": [0.528, 0.0], "grafiki/battle/front_57_pumpkin_morty.webp": [0.52, 0.0], "grafiki/battle/front_58_charred_morty.webp": [0.583, 0.0], "grafiki/battle/front_59_space_suit_morty.webp": [0.52, 0.0], "grafiki/battle/front_60_professor_shabooboo_morty.webp": [0.563, 0.0], "grafiki/battle/front_61_badass_suit_morty.webp": [0.486, 0.0], "grafiki/battle/front_62_drone_morty.webp": [0.578, 0.0], "grafiki/battle/front_63_roller_disco_morty.webp": [0.519, 0.0], "grafiki/battle/back_63_roller_disco_morty.webp": [0.427, 0.0], "grafiki/battle/front_64_roller_derby_morty.webp": [0.422, 0.0], "grafiki/battle/back_64_roller_derby_morty.webp": [0.517, 0.0], "grafiki/battle/front_65_doctor_morty.webp": [0.496, 0.003], "grafiki/battle/back_65_doctor_morty.webp": [0.494, 0.0], "grafiki/battle/front_66_surgeon_morty.webp": [0.675, 0.0], "grafiki/battle/back_66_surgeon_morty.webp": [0.428, 0.003], "grafiki/battle/front_67_car_morty.webp": [0.415, 0.0], "grafiki/battle/back_67_car_morty.webp": [0.62, 0.0], "grafiki/battle/front_68_yankee_doodle_morty.webp": [0.603, 0.0], "grafiki/battle/back_68_yankee_doodle_morty.webp": [0.379, 0.003], "grafiki/battle/front_69_headless_morty.webp": [0.516, 0.0], "grafiki/battle/back_69_headless_morty.webp": [0.349, 0.0], "grafiki/battle/front_70_pale_morty.webp": [0.549, 0.0], "grafiki/battle/back_70_pale_morty.webp": [0.474, 0.0], "grafiki/battle/front_71_christmas_future_morty.webp": [0.369, 0.0], "grafiki/battle/back_71_christmas_future_morty.webp": [0.516, 0.0], "grafiki/battle/front_72_christmas_present_morty.webp": [0.637, 0.003], "grafiki/battle/back_72_christmas_present_morty.webp": [0.536, 0.003], "grafiki/battle/front_73_christmas_past_morty.webp": [0.612, 0.0], "grafiki/battle/back_73_christmas_past_morty.webp": [0.68, 0.003], "grafiki/battle/front_74_nerd_morty.webp": [0.536, 0.003], "grafiki/battle/back_74_nerd_morty.webp": [0.449, 0.0], "grafiki/battle/front_75_high_intern_morty.webp": [0.365, 0.0], "grafiki/battle/back_75_high_intern_morty.webp": [0.624, 0.0], "grafiki/battle/front_76_dethklok_morty.webp": [0.551, 0.0], "grafiki/battle/back_76_dethklok_morty.webp": [0.479, 0.0], "grafiki/battle/front_77_glorzo_disguise_morty.webp": [0.535, 0.0], "grafiki/battle/back_77_glorzo_disguise_morty.webp": [0.454, 0.0], "grafiki/battle/front_78_tickets_please_morty.webp": [0.598, 0.0], "grafiki/battle/back_78_tickets_please_morty.webp": [0.403, 0.003], "grafiki/battle/front_79_year_of_the_rat_morty.webp": [0.5, 0.003], "grafiki/battle/back_79_year_of_the_rat_morty.webp": [0.464, 0.0], "grafiki/battle/front_80_tanguu_drummer_morty.webp": [0.674, 0.0], "grafiki/battle/back_80_tanguu_drummer_morty.webp": [0.297, 0.003], "grafiki/battle/front_81_fan_dancer_morty.webp": [0.736, 0.003], "grafiki/battle/back_81_fan_dancer_morty.webp": [0.267, 0.0], "grafiki/battle/front_82_hopeless_romantic_morty.webp": [0.533, 0.0], "grafiki/battle/back_82_hopeless_romantic_morty.webp": [0.426, 0.0], "grafiki/battle/front_83_love_heart_morty.webp": [0.582, 0.0], "grafiki/battle/back_83_love_heart_morty.webp": [0.494, 0.0], "grafiki/battle/front_84_cupid_morty.webp": [0.556, 0.0], "grafiki/battle/back_84_cupid_morty.webp": [0.423, 0.003], "grafiki/battle/front_85_cookout_morty.webp": [0.596, 0.0], "grafiki/battle/back_85_cookout_morty.webp": [0.4, 0.0], "grafiki/battle/front_86_declaration_morty.webp": [0.557, 0.004], "grafiki/battle/back_86_declaration_morty.webp": [0.421, 0.003], "grafiki/battle/front_87_liberty_morty.webp": [0.384, 0.0], "grafiki/battle/back_87_liberty_morty.webp": [0.759, 0.0], "grafiki/battle/front_88_wendy_morty.webp": [0.507, 0.0], "grafiki/battle/back_88_wendy_morty.webp": [0.52, 0.003], "grafiki/battle/front_89_breakfast_morty.webp": [0.604, 0.0], "grafiki/battle/back_89_breakfast_morty.webp": [0.386, 0.0], "grafiki/battle/front_90_mortybot.webp": [0.528, 0.003], "grafiki/battle/back_90_mortybot.webp": [0.485, 0.003], "grafiki/battle/front_91_back_to_the_past_morty.webp": [0.54, 0.0], "grafiki/battle/back_91_back_to_the_past_morty.webp": [0.883, 0.0], "grafiki/battle/front_92_stone_age_morty.webp": [0.637, 0.0], "grafiki/battle/back_92_stone_age_morty.webp": [0.333, 0.0], "grafiki/battle/front_93_bronze_age_morty.webp": [0.701, 0.0], "grafiki/battle/back_93_bronze_age_morty.webp": [0.303, 0.003], "grafiki/battle/front_94_iron_age_morty.webp": [0.72, 0.0], "grafiki/battle/back_94_iron_age_morty.webp": [0.264, 0.0], "grafiki/battle/front_95_baby_morty.webp": [0.515, 0.0], "grafiki/battle/back_95_baby_morty.webp": [0.479, 0.0], "grafiki/battle/front_96_college_morty.webp": [0.57, 0.0], "grafiki/battle/back_96_college_morty.webp": [0.435, 0.003], "grafiki/battle/front_97_adult_morty.webp": [0.516, 0.0], "grafiki/battle/back_97_adult_morty.webp": [0.453, 0.0], "grafiki/battle/front_98_static_morty.webp": [0.3, 0.0], "grafiki/battle/back_98_static_morty.webp": [0.655, 0.0], "grafiki/battle/front_99_high_voltage_morty.webp": [0.478, 0.0], "grafiki/battle/back_99_high_voltage_morty.webp": [0.511, 0.0], "grafiki/battle/front_100_electrokinesis_morty.webp": [0.58, 0.0], "grafiki/battle/back_100_electrokinesis_morty.webp": [0.376, 0.0], "grafiki/battle/front_101_tourist_morty.webp": [0.512, 0.0], "grafiki/battle/back_101_tourist_morty.webp": [0.474, 0.0], "grafiki/battle/front_102_tour_guide_morty.webp": [0.714, 0.0], "grafiki/battle/back_102_tour_guide_morty.webp": [0.437, 0.0], "grafiki/battle/front_103_mountain_guide_morty.webp": [0.691, 0.0], "grafiki/battle/back_103_mountain_guide_morty.webp": [0.441, 0.0], "grafiki/battle/front_104_blogger_morty.webp": [0.593, 0.0], "grafiki/battle/back_104_blogger_morty.webp": [0.389, 0.0], "grafiki/battle/front_105_vlogger_morty.webp": [0.692, 0.0], "grafiki/battle/back_105_vlogger_morty.webp": [0.354, 0.0], "grafiki/battle/front_106_influencer_morty.webp": [0.489, 0.0], "grafiki/battle/back_106_influencer_morty.webp": [0.647, 0.0], "grafiki/battle/front_107_agent_morty.webp": [0.531, 0.0], "grafiki/battle/back_107_agent_morty.webp": [0.457, 0.0], "grafiki/battle/front_108_spy_morty.webp": [0.575, 0.0], "grafiki/battle/back_108_spy_morty.webp": [0.414, 0.0], "grafiki/battle/front_109_spec_ops_morty.webp": [0.452, 0.0], "grafiki/battle/back_109_spec_ops_morty.webp": [0.567, 0.003], "grafiki/battle/front_110_employee_morty.webp": [0.508, 0.0], "grafiki/battle/back_110_employee_morty.webp": [0.465, 0.0], "grafiki/battle/front_111_assistant_manager_morty.webp": [0.553, 0.0], "grafiki/battle/back_111_assistant_manager_morty.webp": [0.412, 0.0], "grafiki/battle/front_112_night_manager_morty.webp": [0.52, 0.0], "grafiki/battle/back_112_night_manager_morty.webp": [0.459, 0.0], "grafiki/battle/front_113_prince_morty.webp": [0.688, 0.0], "grafiki/battle/back_113_prince_morty.webp": [0.299, 0.0], "grafiki/battle/front_114_princess_morty.webp": [0.593, 0.0], "grafiki/battle/back_114_princess_morty.webp": [0.353, 0.0], "grafiki/battle/front_115_queen_morty.webp": [0.512, 0.0], "grafiki/battle/back_115_queen_morty.webp": [0.296, 0.0] }; // head position per battle icon: [centre x, top of the opaque pixels] as fractions of the picture, measured from the files (the stars orbit there)
    const DZSTAR = '<svg viewBox="0 0 44 44"><polygon points="22,3 28,16 42,17 31,27 35,41 22,34 9,41 13,27 2,17 16,16" fill="#ffe933" stroke="#000" stroke-width="4.5" stroke-linejoin="round"/><path d="M15.8 22.8Q15.6 16.6 21 15.4Q18.2 18.6 15.8 22.8Z" fill="#fff" opacity=".9"/></svg>';
    async function dazeFx(m) {
        let en = m === E;
        let s = $(spOf(m));
        let pl = en ? $("#ep") : $("#pp");
        let sc = $("#sc");
        let S = $("#stg");
        let im = s.querySelector("img");
        await bfWait(DAZE.plate);
        pl.classList.add("out");
        await bfWait(DAZE.slide + DAZE.stars);
        let k = S.getBoundingClientRect().width / 968 || 1;
        let st = null;
        if (im) {
            let r = im.getBoundingClientRect();
            let q = s.getBoundingClientRect();
            st = document.createElement("div");
            st.className = "dz";
            let hd = DZH[im.getAttribute("src")] || [.5, 0];
            st.style.left = ((r.left + r.width * hd[0] - q.left) / k) + "px";
            st.style.top = ((r.top + r.height * hd[1] - q.top) / k + 30) + "px";
            st.innerHTML = [0, .5, .25].map((d, i) => `<div class="o${i == 2 ? " sm" : ""}" style="animation-delay:${-d}s"><b style="animation-delay:${-d - .25}s">${DZSTAR}</b></div>`).join("");
            s.appendChild(st);
        }
        await bfWait(DAZE.orbit);
        s.classList.add("sink");
        await bfWait(DAZE.sink);
        if (st) {
            st.remove();
        }
        s.style.transition = "none";
        s.className = en ? "spr inr" : "spr inl";
        void s.offsetWidth;
        s.style.transition = ""; // park the icon off the stage, like before (no sliding back up when the next Morty enters)
    }
    /* slides the XP bar of the player plate from the shown XP to "to" (m._xv) in ms; the plate is not re-rendered, only the bar width is animated */
    async function xpTo(m, to, ms) {
        let T = xpn(m._xl || m.l);
        let el = $("#pp .xpb i");
        let from = m._xv ?? 0;
        m._xv = to;
        if (!el) {
            plates();
            return;
        }
        let pc = Math.min(100, to / T * 100);
        let d = Math.abs(pc - Math.min(100, from / T * 100));
        let t = Math.max(150, Math.round(ms * d / 100));
        el.style.transition = `width ${t}ms linear`;
        el.style.width = (pc > 0 ? 82 + pc * 4.8 : 0) + "px";
        await sleep(t);
        el.style.transition = "";
    }
    /* ===== LEVEL-UP effect: white flash -> blue scene -> stat panel (HP / Attack / Defense / Speed with the gain of this level). Played for every "lvl" event; the engine sends the new level (e.l) and the stat gains (e.g = [HP, Atk, Def, Spd]). ===== */
    function lvScene() {
        let u = IMG["grafiki/battle/levelup_bg.webp"];
        let h = `<div class="lvs">`;
        for (let i = 0; i < 4; i++) {
            h += `<img src="${u}"${i % 2 ? ' class="fl2"' : ""}>`;
        }
        return h + `</div>`;
    }
    async function levelFx(e) {
        let stg = $("#stg");
        let m = e.m;
        let fw = document.createElement("div");
        let sc = document.createElement("div");
        fw.id = "lvfl";
        fw.style.opacity = 0;
        stg.appendChild(fw);
        void fw.offsetWidth;
        fw.style.transition = `opacity ${LVK.fin}ms ease-in`;
        fw.style.opacity = 1;
        await sleep(LVK.fin);
        /* under the white: blue scene, new message, level / max HP / XP bar of the plate change */
        sc.id = "lvbg";
        sc.innerHTML = lvScene();
        $("#bg").after(sc);
        say(txt(e));
        if (m._xv != null) {
            m._xv = 0;
            m._xl = e.l;
        }
        if (m._xm != null && e.g) {
            m._xm += e.g[0];
            m._d = vh(m) + e.g[0];
        }
        plates();
        await sleep(LVK.white);
        fw.style.transition = `opacity ${LVK.fout}ms ease-out`;
        fw.style.opacity = 0;
        await sleep(LVK.fout);
        fw.remove();
        await sleep(LVK.blue);
        sc.style.transition = `opacity ${LVK.bout}ms ease-in-out`;
        sc.style.opacity = 0;
        await sleep(LVK.bout);
        sc.remove();
        await sleep(LVK.gap);
        let pn = document.createElement("div");
        pn.id = "lvst";
        pn.innerHTML = ["HP", "Attack", "Defense", "Speed"].map((n, i) => {
            let g = e.g ? e.g[i] : 0;
            return `<div><span>${n}:</span><b>${st(m, i, e.l)}${g > 0 ? ` (+${g})` : ""}</b></div>`;
        }).join("");
        stg.appendChild(pn);
        void pn.offsetWidth;
        pn.style.transition = `transform ${LVK.pin}ms cubic-bezier(.2,.8,.3,1)`;
        pn.style.transform = "translateX(0)";
        await sleep(LVK.pin);
        await sleepM(LVK.hold);
        pn.style.transition = `transform ${LVK.pout}ms cubic-bezier(.6,0,.9,.5)`;
        pn.style.transform = "";
        await sleep(LVK.pout);
        pn.remove();
        if (m._xr > 0) {
            let T2 = xpn(e.l);
            let r = m._xr;
            m._xr = Math.max(0, r - T2);
            await xpTo(m, Math.min(r, T2), XPA);
        }
    }
    async function show(e) {
        FAST = 0;
        if (e.k == "flurbos") {
            return reward(e);
        }
        if (e.k == "drop") {
            return;
        }
        if (e.k == "chipfx") {
            return chipAnim(e.ok);
        }
        if (e.k == "allfaint") {
            await show({ k: "faint", m: P });
            say("");
            await sleep(250);
        } // the engine sends no 'faint' for the last Morty: show "X is dazed!" + the dazed animation first, then a short empty message box
        let t = txt(e);
        let w = 500;
        if ((e.k == "stat" && e.up) || e.k == "cmc") {
            await buffFx(e.m);
        }
        else if (e.k == "stat") {
            await debuffFx(e.m);
        }
        else if ((e.k == "status" && e.s == "paralyze") || e.k == "para") {
            await paralyzeFx(e.m); /* "para" = an already paralyzed Morty cannot move this turn: the same lightning + smoke effect is played again, before the text */
        }
        else if (e.k == "status" && e.s == "poison") {
            await poisonFx(e.m, 0);
        }
        else if (e.k == "poison") {
            await poisonFx(e.m, 1);
        }
        if (t && e.k != "lvl") {
            say(t);
        }
        let A = AT;
        let tg = A === E ? P : E;
        if (e.k == "used" || e.k == "miss") {
            AT = e.m;
            w = 700;
        }
        if (e.k == "hit") {
            tg._d = Math.max(0, vh(tg) - e.x);
            let s = $(spOf(tg));
            s.classList.remove("hit");
            void s.offsetWidth;
            s.classList.add("hit");
            fl(tg, "-" + e.x);
            plates();
            w = t ? 1100 : 650;
        }
        if (e.k == "heal") {
            e.m._d = vh(e.m) + e.x;
            fl(e.m, "+" + e.x);
            plates();
            w = 900;
        }
        if (e.k == "absorb") {
            e.m._d = vh(e.m) + e.h;
            fl(e.m, "+" + e.h);
            plates();
            w = 900;
        }
        if (e.k == "poison" || e.k == "recoil") {
            e.m._d = Math.max(0, vh(e.m) - e.x);
            fl(e.m, "-" + e.x);
            plates();
            w = 900;
        }
        if (e.k == "stat" || e.k == "status" || e.k == "cmc") {
            plates();
            w = 900;
        }
        if (e.k == "faint" || e.k == "defeated") {
            await dazeFx(e.m);
            w = 200;
        }
        if (e.k == "tagout") {
            $("#ps").classList.add("xl");
            $("#pp").style.opacity = 0;
            w = 450;
        }
        if (e.k == "jump") {
            enterP(e.m);
            w = 1000;
        }
        if (e.k == "caught") {
            plates();
            w = CAP.ok;
        }
        if (["xp", "learn", "plvl", "flurbos", "streak", "para", "msg"].includes(e.k)) {
            w = 950;
        }
        if (e.k == "xp") {
            await sleepM(XPD[0]);
            let m = e.m;
            if (m._xv == null) {
                m._xv = Math.max(0, m.xp - e.x);
                m._xl = m._xl || m.l;
            }
            let T = xpn(m._xl || m.l);
            let tot = m._xv + e.x;
            if (tot >= T) {
                m._xr = tot - T;
                await xpTo(m, T, XPA);
                w = 300;
            }
            else {
                m._xr = 0;
                await xpTo(m, tot, XPA);
                w = XPD[1];
            }
        }
        if (e.k == "lvl") {
            await levelFx(e);
            w = 250;
        }
        if (e.k == "allfaint") {
            w = DAZE.blackout;
        }
        await sleepM(w);
    }
    async function flush() {
        while (Q.length) {
            await show(Q.shift());
        }
    }
    async function play(g) {
        FAST = 0;
        busy = 1;
        await slideOut(); /* the engine has already changed every HP when an event arrives, so the plates must start from the HP before the action, otherwise damage is shown twice */
        [E, ...G.mons].forEach(m => m._d = m.hp);
        if (g && g !== "redraw") {
            G.mons.forEach(m => {
                m._xv = m.xp;
                m._xl = m.l;
                m._xm = mx(m);
            });
        } /* XP bar: shown XP / level start from the values BEFORE the action; the "xp" and "lvl" events move them (see show) */
        if (g && g !== "redraw") {
            for (;;) {
                let r = g.next();
                await flush();
                if (r.done) {
                    break;
                }
                await sleepM(r.value == "part" ? 200 : 250);
            }
        }
        else {
            await flush();
        }
        G.mons.forEach(m => {
            delete m._xv;
            delete m._xl;
            delete m._xm;
            delete m._xr;
        });
        sync();
        if (CFG && CFG.save) {
            CFG.save();
        }
        after();
    }
    function after() {
        if (B.over) {
            return fin();
        }
        if (P.hp <= 0 && leadOf(G)) {
            forced = 1;
            busy = 0;
            return team();
        }
        P = leadOf(G) || P;
        plates();
        mainIn();
    }
    async function fin() {
        if (B.won) {
            busy = 0;
            return;
        }
        if (B.caught) {
            return caughtScr(B.caught);
        }
        busy = 1;
        exit(!leadOf(G));
    }
    /* leaves the battle screen: fade to black, hide the screen, hand over to the page (endFight, map / healing center) */
    async function exit(slow) {
        if (!CFG) {
            return;
        }
        busy = 1;
        let c = CFG;
        let f = $("#fd");
        f.style.transition = slow ? "opacity " + DAZE.fade + "ms ease-in" : "opacity .25s ease-in";
        f.style.opacity = 1;
        await sleep(slow ? DAZE.fade + 30 : 280);
        HOST.style.display = "none";
        CFG = null;
        f.style.transition = "none";
        f.style.opacity = 0;
        restoreOrd();
        if (c.save) {
            c.save();
        }
        if (c.done) {
            c.done();
        }
    }
    /* puts G.mons back in the order from the start of the fight (a Morty added meanwhile, e.g. a caught one, stays at the end) */
    function restoreOrd() {
        if (!G || !ORD.length) {
            return;
        }
        let k = ORD.filter(m => G.mons.includes(m));
        G.mons.forEach(m => {
            if (!k.includes(m)) {
                k.push(m);
            }
        });
        G.mons.splice(0, G.mons.length, ...k);
    }
    function mkP() {
        sp("#ps", P);
        plates();
    }
    async function begin() {
        FAST = 0;
        busy = 1;
        Q = [];
        sel = -1;
        forced = 0;
        AT = null;
        for (const q of ["#ui", "#cz"]) {
            $(q).innerHTML = "";
        }
        {
            let R = $("#rw");
            R.style.display = "none";
            R.className = "";
            R.innerHTML = "";
            R.dataset.on = "";
        }
        for (const q of ["#es", "#ps"]) {
            let e = $(q);
            e.className = "spr";
            e.innerHTML = "";
        }
        {
            let f = $("#fd");
            f.style.transition = "none";
            f.style.opacity = 0;
        }
        $("#stg").classList.remove("nd");
        $("#pp").classList.remove("pin");
        $("#pp").classList.remove("out");
        $("#ep").classList.remove("out");
        msgPend = "";
        $("#msg").textContent = "";
        E = B.e;
        P = leadOf(G);
        ORD = G.mons.slice(); /* team order as the player set it: the Switch screen always shows this order (the active Morty is only marked 'Out'); the engine keeps the active one at the front of G.mons during the fight, exit() puts the order back */
        sp("#es", E);
        $("#es").className = "spr inr";
        $("#pp").style.visibility = "hidden";
        plates();
        $("#ep").style.opacity = 0;
        $("#ep").style.visibility = "visible";
        void $("#es").offsetWidth;
        $("#es").className = "spr";
        say(`You challenged a wild ${nm(E)}!`);
        await sleep(300);
        $("#ep").style.opacity = 1;
        await sleepM(1200);
        say(`Go ${nm(P)}!`);
        $("#pp").style.visibility = "visible";
        enterP(P);
        await sleepM(1100);
        main();
    }
    const BGI = ["green", "sunset", "orange", "night"];
    const BGN = 28;
    const BGV = 578;
    const BGD = .08;
    function setBg(i) {
        let b = $("#bg");
        if (!b) {
            return;
        }
        if (!(i >= 0 && i < BGI.length)) {
            i = Math.floor(Math.random() * BGI.length);
        }
        let u = IMG["grafiki/arena/bg_" + BGI[i] + ".webp"];
        let h = 400 / BGN;
        let t = "";
        for (let n = 0; n < BGN; n++) {
            let y = (n * h).toFixed(2);
            let du = (1936 / (BGV * (1 - BGD + Math.random() * 2 * BGD))).toFixed(3);
            let tl = `<b style="background-image:url(${u});background-position:0 -${y}px"></b>`;
            let tf = tl.replace("<b ", '<b class="f" ');
            t += `<div class="sp" style="top:${y}px;height:${(h + 1).toFixed(2)}px"><div style="animation-duration:${du}s">${tl + tf + tl + tf}</div></div>`;
        }
        b.innerHTML = t;
    }
    /* Which dimension the arena picture comes from = the dimension the ENEMY Morty belongs to (DIM[d][1] = its spawn list): if the enemy can spawn in the dimension the player stands in, that one stays (Flannel Morty is everywhere); otherwise one of the dimensions where it spawns (Gotron Morty -> Mortopia). A Morty that is in no spawn list (roaming ones, Morty, Dragon Rider, Evil Rabbit) keeps the player's dimension. */
    function foeDim() {
        let s = B.e.s;
        let d = G.dim;
        let ds = DIM.map((x, i) => i).filter(i => DIM[i][1].includes(s));
        return ds.length && !ds.includes(d) ? ds[Math.floor(Math.random() * ds.length)] : d;
    }
    function open(c) {
        mount();
        CFG = c;
        G = c.G;
        B = c.B;
        B.out = x => Q.push(x);
        setBg(c.bg != null ? c.bg : foeDim());
        HOST.style.display = "block";
        fit();
        begin();
    }
    function hide() {
        restoreOrd();
        HOST.style.display = "none";
        CFG = null;
    }
    window.BTL = { open, hide, active: () => !!CFG };
    async function use(g) {
        await play(g);
    }
    $("#ui").addEventListener("pointerdown", ev => {
        let b = ev.target.closest("[data-n]");
        if (!b) {
            return;
        }
        held = 0;
        clearTimeout(tipT);
        tipT = setTimeout(() => {
            held = 1;
            b.classList.add("on");
            let t = document.createElement("div");
            t.className = "tip";
            t.innerHTML = tip(b.dataset.n);
            let r = b.getBoundingClientRect();
            let s0 = $("#stg").getBoundingClientRect();
            let z = s0.width / 968;
            t.style.left = Math.max(4, Math.min(700, (r.left - s0.left) / z - 20)) + "px";
            t.style.bottom = (400 - (r.top - s0.top) / z + 8) + "px";
            t.id = "tip";
            $("#ui").appendChild(t);
        }, 350);
    });
    const clr = () => {
        clearTimeout(tipT);
        $("#tip") && $("#tip").remove();
        sh.querySelectorAll(".b.on,.sb.on").forEach(x => x.classList.remove("on"));
    };
    addEventListener("pointerup", () => setTimeout(clr, 60));
    addEventListener("pointercancel", clr);
    $("#ui").addEventListener("click", ev => {
        if (busy) {
            return;
        }
        if (held) {
            held = 0;
            return;
        }
        let bb = ev.target.closest(".b,.sb");
        if (bb && !ev._go) {
            if (!bb.dataset.w) {
                bb.dataset.w = 1;
                bb.classList.add("yl");
                setTimeout(() => {
                    bb.classList.remove("yl");
                    delete bb.dataset.w;
                    let e2 = new MouseEvent("click", { bubbles: true });
                    e2._go = 1;
                    bb.dispatchEvent(e2);
                }, 100);
            }
            return;
        }
        let t = ev.target;
        let d;
        if (d = t.closest("[data-m]")) {
            return use(actMove(G, B, +d.dataset.m));
        }
        if (d = t.closest("[data-k]")) {
            sh.querySelectorAll(".it.sel").forEach(x => x.classList.remove("sel"));
            d.classList.add("sel");
            sel = d.dataset.k;
            fset("use", "u", 0);
            say("Use " + SHOP.find(i => i.k == sel).n + "?");
            return;
        }
        if (d = t.closest("[data-t]")) {
            let m = ORD[+d.dataset.t];
            sh.querySelectorAll(".it.sel,.it.act").forEach(x => x.classList.remove("sel", "act")); /* only ONE row is yellow: the one just clicked (the Morty that is in battle loses its yellow as soon as another one is picked) */
            d.classList.add("sel");
            sel = +d.dataset.t;
            {
                let ok = m.hp > 0 && m !== P;
                fset("swb", ok ? "o" : "g", !ok);
            }
            return;
        }
        if (!(d = t.closest("[data-a]"))) {
            return;
        }
        let a = d.dataset.a;
        if (a == "atk") {
            return slideTo(moves);
        }
        if (a == "itm") {
            return fade(items);
        }
        if (a == "swi") {
            return fade(team);
        }
        if (a == "back") {
            return d.closest(".fbt") ? fade(main) : slideTo(main);
        }
        if (a == "run") {
            busy = 1;
            return slideOut().then(() => {
                say("You ran away from a wild Morty!");
                B.over = 1;
                return sleepM(1200);
            }).then(fin);
        } /* RUN: the buttons first slide down behind the message box (same slide as ATTACK, slideOut), then the message appears, then the screen fades to black */
        if (a == "use" && sel != -1) {
            let g = sel == "chip" ? actChip(G, B) : actItem(G, B, sel);
            return fade(() => {
                $("#ui").innerHTML = "";
            }, () => use(g));
        }
        if (a == "stats" && sel >= 0) {
            let m = ORD[sel];
            say(`${nm(m)}: ` + [0, 1, 2, 3].map(i => {
                let r = rng(m, i);
                return `${["HP", "Atk", "Def", "Spd"][i]} ${st(m, i)} (IV ${r[0] == r[1] ? r[0] : r[0] + "–" + r[1]})`;
            }).join(" · "));
            return;
        }
        if (a == "swgo" && sel >= 0) {
            let m = ORD[sel];
            let gi = G.mons.indexOf(m);
            if (!m || gi < 0 || m.hp <= 0 || m === P) {
                return;
            }
            if (forced) {
                forced = 0;
                G.mons.splice(gi, 1);
                G.mons.unshift(m);
                if (CFG && CFG.save) {
                    CFG.save();
                }
                return fade(() => {
                    $("#ui").innerHTML = "";
                    say(`Go ${nm(m)}!`);
                }, () => {
                    enterP(m);
                    sleepM(900).then(main);
                });
            }
            G.mons.splice(gi, 1);
            G.mons.splice(G.mons.indexOf(P) + 1, 0, m);
            {
                let g = actSwap(G, B);
                return fade(() => {
                    $("#ui").innerHTML = "";
                }, () => use(g));
            }
        }
    });
    $("#rw").addEventListener("click", ev => {
        let R = $("#rw");
        let b = ev.target.closest(".sbn");
        if (!b || !R.dataset.on) {
            return;
        }
        if (b.dataset.a == "go") {
            R.dataset.on = "";
            exit();
        }
    });
    $("#msg").addEventListener("click", () => {
        if (SKIP) {
            SKIP();
        }
    }); // click on the message box = skip the pause that is running now
    /* The reward / caught screen animations (flash, ring, pop, sliding of the items) follow the same timing as the message pauses: slower by SLOWM, faster by FASTX after a click on the message box. Endless background animations are left alone. */
    setInterval(() => {
        if (!CFG || $("#rw").style.display !== "block") {
            return;
        }
        let k = (FAST ? FASTX : 1) / SLOWM;
        document.getAnimations().forEach(a => {
            let t = a.effect && a.effect.target;
            if (t && t.closest && t.closest("#rw") && a.effect.getComputedTiming().iterations !== Infinity && a.playbackRate !== k) {
                a.playbackRate = k;
            }
        });
    }, 30);
    function fit() {
        let c = $("#ctl");
        let hh = innerHeight - (c.offsetParent ? 70 : 0);
        let s = Math.min(innerWidth / 968, hh / 440);
        $("#stg").style.transform = `scale(${s})`;
        $("#wrap").style.width = 968 * s + "px";
        $("#wrap").style.height = 440 * s + "px";
    }
    addEventListener("resize", fit);
    addEventListener("orientationchange", () => setTimeout(fit, 200));
    fit();
    {
        let fb = $("#fsb");
        let de = document.documentElement;
        let rq = de.requestFullscreen || de.webkitRequestFullscreen;
        let fe = () => document.fullscreenElement || document.webkitFullscreenElement;
        if (rq) {
            fb.style.display = "block";
            fb.onclick = async () => {
                try {
                    if (fe()) {
                        (document.exitFullscreen || document.webkitExitFullscreen).call(document);
                    }
                    else {
                        await rq.call(de);
                        try {
                            await screen.orientation.lock("landscape");
                        }
                        catch (x) { }
                    }
                }
                catch (x) { }
            };
            ["fullscreenchange", "webkitfullscreenchange"].forEach(n => document.addEventListener(n, () => setTimeout(fit, 100)));
        }
    }
})();
