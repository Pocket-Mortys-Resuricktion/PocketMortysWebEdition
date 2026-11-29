/* ===== map.js: MAP (the walking screen): player HUD, wild Mortys on the map, start and end of a fight, link to walk.js =====
   Screens: menu = the map (walk.js draws the world, this file adds the player HUD, the device button, the message toast and the wild Mortys of the current dimension);
   battle = the fight (battle.js draws it; this file starts it with go() and finishes it with run()).
   SPN = which wild Morty stands on which spot of the current dimension (rolled when the dimension is entered, a defeated one is removed).
   Other files use mapSpawns() and mapReset() instead of the variable. The link to walk.js is the WALK.init(...) call: walking onto a place opens its screen, onto a wild Morty starts go().
   Registers screens: menu, battle
   Needs (from core.js, engine.js, data.js and the page script): B DIM G Game N R S WALK WALKMAPS devIsOpen devopen devpanel endFight lead roll save scrFade spawnEnemy view
   Global names it provides (HTML buttons and other files use them): newBattle go run mapv wsync mapReset mapSpawns
   Everything else here (state variables, helpers) is private to this file. See CONTRACT.md. ===== */
(()=>{
let SPN=null; // wild Mortys standing on the map: {d: dimension, pend, m: [Morty id or -1 per spot]}
function mapReset(){SPN=null} // forget the spawns (they are rolled again the next time the map is drawn)
function mapSpawns(){return SPN}
function newBattle(e,spot){return{e,over:0,n:0,spot}}
function go(d,sid,spot){if(G.pl.l<DIM[d][2]){N=`${DIM[d][0]} unlocks at player level ${DIM[d][2]}.`;return R()}let id=sid==null?roll(d):sid;if(id<0){N="No Mortys live in this dimension yet.";return R()}if(!lead()){N="Heal your team first.";return R()}let e=spawnEnemy(G,d,id,spot,SPN);B=newBattle(e,spot);S="battle";N="";R()}
function run(){if(B&&B.busy)return;let r=endFight(G,B,SPN);S="menu";B=null;if(r.lost){N="You wake up in the healing center. Your Mortys have been healed.";healAfterLoss();save()}R()}
const SPT={storage:["📦","Storage"],shop:["🛒","Shop"],heal:["➕","Heal"],portal:["🌀","Portal"],lab:["🧪","Lab"]};
/* Player HUD (top right of the map): black plate with level, slanted XP bar with orange chevrons, yellow nick, grey chevron strip.
   Drawn as SVG (viewBox = the coordinates of the reference picture), so nick, level and XP are always the real ones. */
let HUDN=0;
const hud=()=>{const hi=++HUDN;
const nick=String(G.user||"Player").replace(/[^\w-]/g,"").slice(0,16)||"Player",lv=G.pl.l,need=lv*100,xp=Math.max(0,Math.min(need,G.pl.xp)),p=Math.min(1,xp/need);
const rp=(P,r)=>{let n=P.length,d="";for(let i=0;i<n;i++){let a=P[(i+n-1)%n],b=P[i],c=P[(i+1)%n],rr=Array.isArray(r)?r[i]:r,l1=Math.hypot(a[0]-b[0],a[1]-b[1]),l2=Math.hypot(c[0]-b[0],c[1]-b[1]),t1=Math.min(rr,l1/2),t2=Math.min(rr,l2/2),s=[b[0]+(a[0]-b[0])*t1/l1,b[1]+(a[1]-b[1])*t1/l1],e=[b[0]+(c[0]-b[0])*t2/l2,b[1]+(c[1]-b[1])*t2/l2];d+=(i?"L":"M")+s[0].toFixed(1)+" "+s[1].toFixed(1)+"Q"+b[0]+" "+b[1]+" "+e[0].toFixed(1)+" "+e[1].toFixed(1)}return d+"Z"};
const plate=rp([[212,218],[2117,218],[2003,483],[85,483]],58);
const strip=rp([[983,470],[1048,545],[1004,612],[1030,652],[1900,652],[1945,612],[1990,545],[1923,470]],[6,26,14,34,26,22,26,6]);
const bar=rp([[794,257],[2058,257],[1960,443],[705,443]],24);
const X0=705,X1=2058,fe=X0+p*(X1-X0),S=.85;
let chev="";for(let k=-1;k<8;k++){let a=916+210*k;chev+=`<path d="M${a-S*93-0} 257L${a} 350L${a-S*93} 443H${a+105-S*93}L${a+105} 350L${a+105-S*93} 257Z"/>`}
let blk="",gry="";const A=i=>1073+178.2*i;
for(let i=0;i<6;i++){let a=A(i);blk+=`<path d="M${a-25.5-S*75} 470L${a-25.5} 545L${a-25.5-S*71} 616H${a-S*71+25.5}L${a+25.5} 545L${a+25.5-S*75} 470Z"/>`}
const sk=Math.min(5,G.sk||0);for(let i=0;i<5;i++){let a=A(i)+25.5,b=A(i+1)-25.5;gry+=`<path fill="${i<sk?"#62cfff":"#3d4955"}"${i==sk-1?' class="hxn"':""} d="M${a-S*75} 470L${a} 545L${a-S*71} 616H${b-S*71}L${b} 545L${b-S*75} 470Z"/>`}
const cw=c=>"ijltf.-I1!'".includes(c)?.38:"mwMW".includes(c)?.92:/[A-Z]/.test(c)?.68:.6,tw=[...nick].reduce((s,c)=>s+cw(c),0),fs=Math.min(212,Math.round(960/tw)),ds=String(lv).length,
lf=[150,120,98][ds-1]||98,lx=[188,180,175][ds-1]||175,nf=[240,205,160][ds-1]||160,nx=[512,420,372][ds-1]||372,nl=Math.round([0,.64*nf,1.2*nf,1.75*nf][ds]||0);
const FT=`font-family:Fredoka,'Baloo 2','Trebuchet MS',system-ui,sans-serif;font-weight:700`;
const nt=`<text x="2062" y="205" text-anchor="end" font-size="${fs}" style="${FT}" stroke-linejoin="round">${nick}</text>`;
const grp=`<path d="${plate}"/><path d="${strip}"/>${nt}`;
return`<div class="hud2" role="img" aria-label="${nick}, level ${lv}, ${xp} of ${need} XP${sk?`, XP streak ${sk} of 5, +${sk*10}% XP`:""}" title="${xp} / ${need} XP${sk?` · streak ${sk}/5 (+${sk*10}% XP)`:""}"><svg viewBox="70 28 2080 686" xmlns="http://www.w3.org/2000/svg"><defs><clipPath id="hxs${hi}"><path d="${strip}"/></clipPath><clipPath id="hxb${hi}"><path d="${bar}"/></clipPath><clipPath id="hxf${hi}"><rect x="0" y="240" width="${fe.toFixed(1)}" height="220"/></clipPath></defs>
<g fill="#000" stroke="#000" stroke-width="70" stroke-linejoin="round">${grp}</g>
<g fill="#fff" stroke="#fff" stroke-width="56" stroke-linejoin="round">${grp}</g>
<g fill="#000" stroke="#000" stroke-width="0">${grp.replace(nt,"")}</g>
<path d="${strip}" fill="#000"/><g clip-path="url(#hxs${hi})">${gry}${blk.replace(/<path /g,'<path fill="#000" ')}</g>
<path d="${plate}" fill="#000"/>
<g clip-path="url(#hxb${hi})"><rect x="680" y="250" width="1400" height="200" fill="#4f5e6c"/><rect x="680" y="250" width="1400" height="40" fill="#414d5a"/><g clip-path="url(#hxf${hi})"><rect x="680" y="250" width="1400" height="200" fill="#fe9802"/><g fill="#fe6802">${chev}</g></g></g>
<text x="${lx}" y="436" font-size="${lf}" fill="#fff" stroke="#fff" stroke-width="3" stroke-linejoin="round" style="${FT};font-weight:500">LVL</text><text x="${nx}" y="443" font-size="${nf}" fill="#fff" stroke="#fff" stroke-width="3" stroke-linejoin="round" style="${FT};font-weight:500"${ds>1?` textLength="${nl}" lengthAdjust="spacingAndGlyphs"`:""}>${lv}</text>
<g stroke-linejoin="round" text-anchor="end"><text x="2062" y="205" font-size="${fs}" fill="#000" stroke="#fff" stroke-width="40" style="${FT}">${nick}</text><text x="2062" y="205" font-size="${fs}" fill="#000" stroke="#000" stroke-width="30" style="${FT}">${nick}</text><text x="2062" y="205" font-size="${fs}" fill="#fefc07" style="${FT}">${nick}</text></g></svg></div>`};
function mapv(d){let sp=d[4];if(!SPN||SPN.d!=G.dim)SPN={d:G.dim,pend:null,m:sp.mortys.map(()=>roll(G.dim))};return`<div class="walkui"><div class="topr"><div class="hrow"><div class="hw">${hud()}</div><button class="pdev" onclick="devopen()" aria-label="Device"><img alt="" src="grafiki/ui/device_button.webp"></button></div></div>${devIsOpen()?devpanel():""}${N?`<div class="toast">${N}</div>`:""}</div>`}
function wsync(){if(S=="menu"&&G.mons.length&&DIM[G.dim][4]&&WALKMAPS[G.dim])WALK.show({dim:G.dim,team:()=>G.mons.map(m=>m.s),paused:devIsOpen()});else WALK.hide()}
WALK.init({wild:()=>SPN&&SPN.d==G.dim?SPN.m:[],onPoi:k=>scrFade(()=>view(k=="shop"?"shopfront":k=="storage"?"stohub":k)),onWild:i=>{let id=SPN&&SPN.m[i];if(id==null||id<0)return;scrFade(()=>go(G.dim,id,i))}});
Game.screen("menu",{bare:1,html:()=>mapv(DIM[G.dim])}); // the map; mapv() builds the HUD and the walk layer is shown by wsync()
Game.screen("battle",{draw:()=>{if(!BTL.active())BTL.open({G,B,save,done:run})}});


Game.afterDraw.push(wsync); // show or hide the walking world after every redraw
Object.assign(window,{newBattle,go,run,mapv,wsync,mapReset,mapSpawns});
})();
