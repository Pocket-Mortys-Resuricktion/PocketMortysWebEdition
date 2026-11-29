/* ===== core.js: PLAYER STATE, SAVE, SHARED HELPERS, SCREEN ROUTER. Loaded after battle.js, before the page script. =====
   Contract (see CONTRACT.md):
   STATE    G = the player state (saved to localStorage under K), S = current screen name, B = current battle object, N = message line, SEL = selected list item.
            save() writes G. lead() = the Morty that starts a fight. Only ADD fields to G, never rename or remove; old saves must keep loading.
   SCREENS  Game.screen(name, def) registers a screen. def is either {draw()} (the screen paints #a itself)
            or {html(), after?, bare?} (html() returns the body that is shown under the title; bare = no title, the screen is a full layer such as the map).
            view(name) switches screens, R() redraws the current one. A screen must only talk to other screens through view(name).
   HOOKS    Game.beforeView = [fn(nextScreen)]  run on every view() before S changes (reset a module's own selection state here).
            Game.afterDraw  = [fn()]            run after every redraw (the page uses it to show or hide the walking map).
            Game.relayout   = [fn()]            run when the window size or orientation changes (a picture screen puts its buttons back on the picture here).
   HELPERS  nm ic rb tb bar sti ivv det card = small pieces of Morty UI used by several screens. scrFade(fn) = fade to black, run fn, fade back (entering a place or a fight from the map). ===== */
const ST=["HP","Atk","Def","Spd"],K="pmr4";
const TY={rock:"Rock",paper:"Paper",scissors:"Scissors"};
const TIC={rock:'<img class="ti" alt="rock" src="grafiki/ui/ikona_rock.webp">',paper:'<img class="ti" alt="paper" src="grafiki/ui/ikona_paper.webp">',scissors:'<img class="ti" alt="scissors" src="grafiki/ui/ikona_scissors.webp">'};
const STAR='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2l3 6.9 7.5.7-5.7 5 1.7 7.4L12 18l-6.5 4 1.7-7.4-5.7-5 7.5-.7z"/></svg>';
const rb=r=>`<span class="rb rb-${r}">${STAR}${r[0].toUpperCase()+r.slice(1)}</span>`;
const tb=t=>`<span class="tb">${TIC[t]||""}${TY[t]||"Typeless"}</span>`;
const PSI={poison:"grafiki/ui/status_poison.webp",paralyze:"grafiki/ui/status_paralyze.webp"};
const PSN={poison:"poisoned",paralyze:"paralyzed"};
const sti=m=>m.ps?Object.keys(m.ps).map(k=>`<img class="stt" alt="${k}" src="${PSI[k]}">`).join(""):"";
let G={mons:[],box:[],dim:0,c:100,it:{potion:3,chip:3,great:0,sens:0,pure:0,seed:0},pl:{l:1,xp:0},user:""},S="title",B=null,N="",SEL=-1;
try{let d=JSON.parse(localStorage.getItem(K));if(!d){d=JSON.parse(localStorage.getItem("pmr3"));if(d){const f=m=>{if(m.s>=2&&m.s<=5)return 0;if(m.s>=6)m.s-=4;return 1};if(d.mons)d.mons=d.mons.filter(f);if(d.box)d.box=d.box.filter(f);if(d.mons&&!d.mons.length&&d.box&&d.box.length)d.mons.push(d.box.shift())}}if(d)G=Object.assign(G,d);if(!d||!d.box)G.box=G.mons.splice(5)}catch(e){}
G.it=Object.assign({potion:0,chip:0,great:0,sens:0,pure:0,seed:0},G.it);
const save=()=>{try{assignIds(G);localStorage.setItem(K,JSON.stringify(G))}catch(e){}};
const lead=()=>leadOf(G);
const nm=m=>SP[m.s].n;
const ic=m=>SP[m.s].img?`<img class="pic" alt="" src="${SP[m.s].img}">`:`<span class="big">${SP[m.s].e}</span>`;
const bar=m=>{let p=Math.min(100,Math.max(0,100*m.hp/st(m,0)));return`<div class="bar"><i style="width:${p}%;background:${p>=65?"#3fae6a":p>=30?"#e6b800":"#d4493f"}"></i></div>`};
const det=(m,b,noiv)=>`<div class="c r-${SP[m.s].r}"><div class="row"><span class="ico">${ic(m)}</span><div style="flex:1"><b>${nm(m)}</b><br>${rb(SP[m.s].r)} ${tb(SP[m.s].ty)} <small>Lv ${m.l}</small><br><small>${ST.map((n,j)=>`${n} ${st(m,j)}`).join(" / ")}</small>${bar(m)}<small>${Math.max(0,m.hp)}/${st(m,0)} HP</small></div></div>${noiv?"":`<div class="iv">IVs: ${ivv(m)}</div>`}${G.it.seed>0&&m.l<100?`<button class=s onclick="seed('${G.mons.indexOf(m)>=0?"m":"b"}',${G.mons.indexOf(m)>=0?G.mons.indexOf(m):G.box.indexOf(m)})">Use Level Up Seed (${G.it.seed})</button>`:""}${b||""}</div>`;
const card=m=>`<div class="c r-${SP[m.s].r}"><div class="row"><span class="ico">${ic(m)}</span><div style="flex:1"><b>${nm(m)}</b>${sti(m)}<br>${rb(SP[m.s].r)} ${tb(SP[m.s].ty)} <small>Lv ${m.l}</small>${bar(m)}<small>${Math.max(0,m.hp)}/${st(m,0)} HP</small></div></div></div>`;
const ivv=m=>{let r=ST.map((n,i)=>rng(m,i));return ST.map((n,i)=>`${n} ${r[i][0]==r[i][1]?r[i][0]+(r[i][0]==16?" ★":""):r[i][0]+"–"+r[i][1]}`).join(", ")+(r.some(x=>x[0]!=x[1])?"<br><small>Level up this Morty to narrow the ranges.</small>":"")};

/* ===== picture screens: size of the area a full-screen picture (shop front, storage hub, healing center, lab) is fitted into ===== */
function FIT(){let e=document.querySelector(".ttl"),r=e?e.getBoundingClientRect():{width:innerWidth,height:innerHeight};return[r.width,r.height]}

/* ===== screen change with a fade (same effect as in Storage): fade to black .25 s, fn() runs while the screen is black, fade back .5 s. Used when the player interacts with a place or a wild Morty on the map. ===== */
let SFB=0;
const scrFade=async fn=>{
  if(SFB)return;SFB=1;
  const wt=ms=>new Promise(r=>setTimeout(r,ms)),f=document.createElement("div");
  f.style.cssText="position:fixed;inset:0;background:#000;z-index:99990;pointer-events:auto;opacity:0;transition:opacity .25s ease-in";
  document.body.appendChild(f);f.getBoundingClientRect();f.style.opacity=1;await wt(270);
  try{fn()}finally{f.style.transition="opacity .5s ease-out";f.style.opacity=0;await wt(520);f.remove();SFB=0}
};

/* ===== first Morty: the Start game button of the welcome text (WELCOME below) ===== */
function begin(){let m=mk(0,5);m.iv=[16,16,16,16];m.hp=st(m,0);G.mons=[m];save();R()}

/* ===== layout: every screen that puts buttons on a picture registers its placing function in Game.relayout; this runs them when the window changes ===== */
function ALLPOS(){Game.relayout.forEach(f=>f())}["orientationchange","pageshow"].forEach(e=>addEventListener(e,()=>setTimeout(ALLPOS,60)));if(window.visualViewport)visualViewport.addEventListener("resize",ALLPOS);if(window.ResizeObserver)new ResizeObserver(ALLPOS).observe(document.documentElement);

/* ===== ROUTER ===== */
const WELCOME="<div class=c><b>Welcome to Mortyland</b><br><small>You start with Morty at level 5 and perfect IVs. Find wild Mortys and catch them with Manipulator Chips.</small></div><button onclick=\"begin()\">Start game</button>";
const Game={
  screens:{},
  beforeView:[],
  afterDraw:[],
  relayout:[],
  screen(name,def){this.screens[name]=def},
  // paints a {html} screen: title + body (or the welcome text while the player has no Morty), then the afterDraw hooks, then the screen's own after()
  page(html,after,bare){
    let h=bare&&G.mons.length?"":"<h1>Pocket Mortys by Firejane</h1>";
    h+=G.mons.length?html():WELCOME;
    document.getElementById("a").innerHTML=h;
    Game.afterDraw.forEach(f=>f());
    if(after)after();
  }
};
const view=s=>{Game.beforeView.forEach(f=>f(s));S=s;N="";SEL=-1;R()};
function R(){
  if(S!="battle")BTL.hide();
  if(S!="menu")WALK.hide();
  let sc=Game.screens[S];
  if(!sc){S="menu";sc=Game.screens.menu}
  if(sc.draw)return sc.draw();
  Game.page(sc.html,sc.after,sc.bare);
}

/* ===== button press effect: every button flashes for 100 ms before its click goes through ===== */
document.addEventListener("click",e=>{let b=e.target.closest&&e.target.closest("button");if(!b||b.dataset.go||b.id=="tpl"||b.id=="suplay"||b.classList.contains("buyb")||b.classList.contains("sbtn")||b.classList.contains("hbtn")||b.classList.contains("dvh"))return;e.stopImmediatePropagation();e.preventDefault();if(b.dataset.ff)return;b.dataset.ff=1;const fc=b.classList.contains("dvb")?"fl":"flash";b.classList.add(fc);setTimeout(()=>{b.classList.remove(fc);delete b.dataset.ff;b.dataset.go=1;b.click();delete b.dataset.go},100)},true);
