/* ===== heal.js: HEALING CENTER (map > Heal): question, white flash, Done picture =====
   Screen: heal. HPH 0 = question (Heal / back arrow), 3 = white flash (0.5 s), 2 = Done picture with the Done button. Healing = healTeam-like reset of the whole collection.
   healAfterLoss() is what the page calls after a lost fight: you wake up on the Done picture of the healing center.
   Registers screens: heal
   Needs (from core.js, engine.js, data.js and the page script): FIT G Game R S WALK save st view
   Global names it provides (HTML buttons and other files use them): healscr hpos hfl hgo hback hdone healAfterLoss
   Everything else here (state variables, helpers) is private to this file. See CONTRACT.md. ===== */
(()=>{
function healAfterLoss(){S="heal";HPH=2;HB=0;WALK.arrive("heal")}
const HL={w:1893,h:1080,w2:1888,h2:1080,a:"grafiki/screens/HL_a.webp",b:"grafiki/screens/HL_b.webp",h_:[609,761,368,178],x:[991,761,204,179],d:[684,761,520,178]};
let HPH=0,HB=0;
// Healing center screen: HPH 0 = question (Heal / back arrow), 3 = white flash (0.5 s), 2 = "Done!" picture with the Done button
function healscr(){let two=HPH==2;document.getElementById("a").innerHTML=`<div class="ttl"><img alt="Healing center" src="${two?HL.b:HL.a}">`+(HPH==3?`<div class="hflash"></div>`:two?`<button id="hd" class="hbtn hg" onclick="hdone()"><span>Done</span></button>`:`<button id="hh" class="hbtn hg" onclick="hgo()" aria-label="Heal"><span>Heal</span></button><button id="hx" class="hbtn hr" onclick="hback()" aria-label="Back to the map"><svg viewBox="0 0 90 66" aria-hidden="true"><path d="M10 10 H80 L45 54Z" fill="#000" stroke="#000" stroke-width="10" stroke-linejoin="round"/></svg></button>`)+`</div>`;hpos()}
function hpos(){if(S!="heal")return;let two=HPH==2,W=two?HL.w2:HL.w,H=two?HL.h2:HL.h,[vw,vh]=FIT(),k=Math.min(vw/W,vh/H),ox=(vw-W*k)/2,oy=(vh-H*k)/2;[["hh",HL.h_],["hx",HL.x],["hd",HL.d]].forEach(([id,r])=>{let b=document.getElementById(id);if(!b)return;let q=b.style;q.left=ox+r[0]*k+"px";q.top=oy+r[1]*k+"px";q.width=r[2]*k+"px";q.height=r[3]*k+"px";q.setProperty("--k",k);if(id=="hd")q.fontSize=r[3]*k*.5+"px"})}
addEventListener("resize",hpos);
function hfl(id,f){let b=document.getElementById(id);if(b)b.classList.add("fl");setTimeout(f,120)}
function hgo(){if(HB)return;HB=1;hfl("hh",()=>{G.sk=0;G.mons.concat(G.box).forEach(m=>{m.hp=st(m,0);m.sx=null;m.ps=null;m.ap={}});save();HPH=3;R();setTimeout(()=>{HPH=2;HB=0;R()},500)})}
function hback(){if(HB)return;HB=1;hfl("hx",()=>{HB=0;view("menu")})}
function hdone(){if(HB)return;HB=1;hfl("hd",()=>{HB=0;view("menu")})}
Game.screen("heal",{draw:()=>healscr()});
Game.beforeView.push(s=>{if(s=="heal"){HPH=0;HB=0}}); // this module's own resets on every view()
Game.relayout.push(hpos);
Object.assign(window,{healscr,hpos,hfl,hgo,hback,hdone,healAfterLoss});
})();
