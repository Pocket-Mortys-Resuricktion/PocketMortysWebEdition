/* ===== storage.js: STORAGE (map > Storage): hub, team and storage room, decks, evolution, My Team =====
   Screens: stohub = Rick's lab picture with the buttons Storage / Combine / back; storage = your team + storage room + Evolve Mortys;
   decks = 9 saved teams A-I; myteam = My Team (tap a card = IVs, hold + drag = change the order; opened from the device panel).
   Also here: Level Up Seed use (seed), send to storage / to team / swap / make lead (toBox, toTeam, swp, up).
   Registers screens: stohub, storage, decks, myteam
   Needs (from core.js, engine.js, data.js and the page script): B DKL EVO FIT G Game N R S SEL SP ST BOXMAX collCount deckAdd deckCount deckDone deckInit deckMin deckMon deckMons deckRelease deckWithdraw det evoAll evoApply evoCheck evoHave ic ivv nm rb save st tb teamFromBox teamLead teamSwap teamToBox useSeed view
   Global functions it provides (the HTML buttons call them): seed toBox toTeam swp up tmInit tmDown evb evo evpick evtog evgo sthgo stohub sthpos dkactive dkinit dkdraw deckscr dkfit dkthumb dkpick
   Everything else here (state variables, helpers) is private to this file. See CONTRACT.md. ===== */
(()=>{
function seed(w,i){let m=(w=="m"?G.mons:G.box)[i];if(!m||B)return;let r=useSeed(G,m);if(!r)return;N=`${nm(m)} ate a Level Up Seed and reached Lv ${m.l}! ${ST.map((n,j)=>`${n} +${r.g[j]}`).join(", ")}`;r.learned.forEach(n=>{N+=`<br>${nm(m)} learned ${n}!`});save();R()}
function toBox(i){if(teamToBox(G,i)){save();R()}}
function toTeam(i){if(teamFromBox(G,i)){SEL=-1;save();R()}}
function swp(i){if(G.box[SEL]==null)return;let ok=teamSwap(G,SEL,i);SEL=-1;if(ok){save();R()}}
function up(i){if(teamLead(G,i)){save();R()}}
/* ===== MY TEAM: tap a card = show/hide IVs, hold + drag a card = change the team order (top Morty starts the fight) ===== */
let TMO=new WeakSet();
function tmInit(){document.querySelectorAll("#a .tm").forEach(el=>{el.addEventListener("pointerdown",e=>tmDown(e,el));el.addEventListener("contextmenu",e=>e.preventDefault());el.addEventListener("touchmove",ev=>{if(el.classList.contains("drag"))ev.preventDefault()},{passive:false})})}
function tmDown(e,el){if(e.button>0||e.target.closest("button"))return;
let sx=e.clientX,sy=e.clientY,lastY=sy,gy=0,drag=0,done=0,timer=null,iv=null,touch=e.pointerType!="mouse";
const place=()=>{el.style.transform="none";
for(let k=0;k<6;k++){let p=el.previousElementSibling,n=el.nextElementSibling,r;
if(p&&p.classList.contains("tm")&&(r=p.getBoundingClientRect(),lastY<r.top+r.height/2)){p.before(el);continue}
if(n&&n.classList.contains("tm")&&(r=n.getBoundingClientRect(),lastY>r.top+r.height/2)){n.after(el);continue}break}
el.style.transform=`translateY(${lastY-gy-el.getBoundingClientRect().top}px)`};
const start=()=>{if(drag||done)return;drag=1;clearTimeout(timer);gy=sy-el.getBoundingClientRect().top;el.classList.add("drag");try{el.setPointerCapture(e.pointerId)}catch(x){}
iv=setInterval(()=>{if(lastY<70)scrollBy(0,-12);else if(lastY>innerHeight-70)scrollBy(0,12);place()},16);place()};
const end=()=>{done=1;clearTimeout(timer);clearInterval(iv);document.removeEventListener("pointermove",mv);document.removeEventListener("pointerup",up);document.removeEventListener("pointercancel",cn)};
const mv=ev=>{if(ev.pointerId!=e.pointerId)return;lastY=ev.clientY;let d=Math.hypot(ev.clientX-sx,ev.clientY-sy);
if(!drag){if(touch){if(d>8){end()}}else if(d>5)start();if(!drag)return}place()};
const up=ev=>{if(ev.pointerId!=e.pointerId)return;let was=drag;end();
if(was){let old=G.mons.slice(),ord=[...document.querySelectorAll("#a .tm")].map(x=>+x.dataset.i);if(ord.some((v,i)=>v!=i)){G.mons=ord.map(i=>old[i]);save()}R()}
else{let m=G.mons[+el.dataset.i];el.classList.toggle("open");if(m){el.classList.contains("open")?TMO.add(m):TMO.delete(m)}}};
const cn=ev=>{if(ev.pointerId!=e.pointerId)return;let was=drag;end();if(was)R()};
document.addEventListener("pointermove",mv);document.addEventListener("pointerup",up);document.addEventListener("pointercancel",cn);
if(touch)timer=setTimeout(start,280)}
/* ===== EVOLUTION (Storage > Evolve Mortys) ===== */
let EVH=0,EVS=0,EVC=null,EVX=new Set(); // EVS: 0 off, 1 choose the Morty to evolve, 2 choose the Mortys to use up
const EV_ALL=()=>evoAll(G);
const EV_CAN=()=>EV_ALL().filter(m=>EVO[m.s]); // every Morty that has an evolution (even without enough copies)
const EV_OK=m=>evoHave(G,m);
const evcard=(m,b)=>`<div class="c r-${SP[m.s].r}"><div class="row"><span class="ico">${ic(m)}</span><div style="flex:1"><b>${nm(m)}</b><br>${rb(SP[m.s].r)} ${tb(SP[m.s].ty)} <small>Lv ${m.l}, ${G.mons.includes(m)?"team":"storage"}</small><br><small>${ST.map((n,j)=>`${n} ${st(m,j)}`).join(" / ")}</small></div></div><div class="iv">IVs: ${ivv(m)}</div>${b||""}</div>`;
function evb(){if(EVH){EVH=0;view("stohub")}else evo(0)}
function evo(s){if(B)return;EVH=0;EVS=s;EVC=null;EVX=new Set();N="";R()}
function evpick(i){let m=EV_ALL()[i];if(!m||!EVO[m.s]||!EV_OK(m))return;EVC=m;EVX=new Set();EVS=2;N="";R()}
function evtog(i){let m=EV_ALL()[i];if(!m||!EVC||m==EVC||m.s!=EVC.s)return;if(EVX.has(m))EVX.delete(m);else if(EVX.size<EVO[EVC.s].n-1)EVX.add(m);R()}
function evgo(){let m=EVC,e=m&&EVO[m.s],c=evoCheck(G,m,EVX);if(c=="bad")return;
if(c=="keep"){N="Keep at least one Morty on your team.";R();return}
if(!confirm(`${nm(m)} will evolve into ${SP[e.to].n}. The ${e.n-1} selected Mortys will be gone for good. Continue?`))return;
let from=nm(m);evoApply(G,m,EVX);
EVS=0;EVC=null;EVX=new Set();SEL=-1;N=`${from} evolved into ${nm(m)}!`;save();R()}
const evui=()=>{let all=EV_ALL(),e=EVC&&EVO[EVC.s],need=e?e.n-1:0,
bar=`<div class="evbar"><div><button class=s onclick="evb()">Back</button><button onclick="evo(1)">Evolve Mortys</button></div>${e?`<button class="evc" onclick="evgo()"${EVX.size==need?"":" disabled"}>Evolve into<br>${SP[e.to].n} (${EVX.size}/${need})</button>`:""}</div>`+(N?`<div class=c>${N}</div>`:"");
if(!EVC){let c=EV_CAN();return bar+`<div class=c><b>Evolve Mortys</b><br><small>These Mortys can evolve. Choose the one that will evolve: it keeps its level, XP and IVs, and the other Mortys needed for the evolution are used up.</small></div>`+(c.length?c.map(m=>{let n=all.filter(x=>x.s==m.s).length,e=EVO[m.s];return evcard(m,`<small>Evolves into ${SP[e.to].n}. Needs ${e.n} × ${nm(m)} (you have ${n}).</small><br><button onclick="evpick(${all.indexOf(m)})"${n>=e.n?"":" disabled"}>Evolve this Morty</button>`)}).join(""):`<div class=c>None of your Mortys can evolve.<br><small>${Object.keys(EVO).map(k=>`${EVO[k].n} × ${SP[k].n} → ${SP[EVO[k].to].n}`).join("<br>")}</small></div>`)}
let opts=all.filter(m=>m!=EVC&&m.s==EVC.s);
return bar+`<div class=c><b>${nm(EVC)} → ${SP[e.to].n}</b><br><small>Choose ${need} more ${nm(EVC)}${need>1?"s":""} to use up. The evolved Morty keeps the level, XP and IVs of the Morty below. Selected ${EVX.size} of ${need}.</small></div>`+evcard(EVC,"")+`<div class=c><b>Mortys to use up</b></div>`+opts.map(m=>evcard(m,`<button class="${EVX.has(m)?"":"s"}" onclick="evtog(${all.indexOf(m)})">${EVX.has(m)?"Selected (tap to undo)":"Use up this Morty"}</button>`)).join("")};
/* ===== STORAGE HUB (map > Storage): Rick's lab picture. Buttons: Storage (team + storage), Combine (evolve list), red arrow (back to the map). Positions are in picture pixels like SF. ===== */
const STH={w:2378,h:1080,s:[705,800,350,136],c:[1063,800,380,136],x:[1421,803,253,133],src:"grafiki/screens/STH.webp"};
let STB=0; // tap debounce of the hub buttons (own flag, not shared with the shop front)
function sthgo(id,v){if(STB)return;STB=1;let b=document.getElementById(id);if(b)b.classList.add("fl");setTimeout(()=>{STB=0;if(v=="combine"){view("storage");evo(1);EVH=1}else view(v)},120)}
function stohub(){document.getElementById("a").innerHTML=`<div class="ttl"><img alt="Rick in the Morty lab" src="${STH.src}"><button id="st1" class="hbtn sfb" onclick="sthgo('st1','decks')" aria-label="Storage"><span>Storage</span></button><button id="st2" class="hbtn sfy" onclick="sthgo('st2','combine')" aria-label="Combine"><span>Combine</span></button><button id="st3" class="sbtn" onclick="sthgo('st3','menu')" aria-label="Back to the map"><svg viewBox="1059.6 607.5 191.7 101.0" preserveAspectRatio="none" aria-hidden="true"><defs><linearGradient id="sfrg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fe0679"/><stop offset="1" stop-color="#fc0204"/></linearGradient></defs><path d="M1074.2 640.5 Q1059.6 607.5 1095.7 607.5 L1215.3 607.5 Q1251.4 607.5 1236.8 640.5 L1213.1 694.5 Q1206.9 708.5 1191.6 708.5 L1119.4 708.5 Q1104.1 708.5 1097.9 694.5Z" fill="#000"/><path d="M1080.6 637.6 Q1070.4 614.5 1095.7 614.5 L1215.3 614.5 Q1240.6 614.5 1230.4 637.6 L1206.7 691.6 Q1202.3 701.5 1191.6 701.5 L1119.4 701.5 Q1108.7 701.5 1104.3 691.6Z" fill="#fff"/><path d="M1082.8 636.6 Q1074.2 617.0 1095.7 617.0 L1215.3 617.0 Q1236.8 617.0 1228.2 636.6 L1204.4 690.6 Q1200.7 699.0 1191.6 699.0 L1119.4 699.0 Q1110.3 699.0 1106.6 690.6Z" fill="url(#sfrg)"/><path d="M1126 638H1188L1157 680Z" transform="translate(3.5 4)" fill="#96001e" stroke="#96001e" stroke-width="8" stroke-linejoin="round"/><path d="M1126 638H1188L1157 680Z" fill="#000" stroke="#000" stroke-width="8" stroke-linejoin="round"/></svg></button></div>`;sthpos()}
function sthpos(){if(S!="stohub")return;let[vw,vh]=FIT(),k=Math.min(vw/STH.w,vh/STH.h),ox=(vw-STH.w*k)/2,oy=(vh-STH.h*k)/2;[["st1",STH.s],["st2",STH.c],["st3",STH.x]].forEach(([id,r])=>{let b=document.getElementById(id);if(!b)return;let q=b.style;q.left=ox+r[0]*k+"px";q.top=oy+r[1]*k+"px";q.width=r[2]*k+"px";q.height=r[3]*k+"px";q.setProperty("--k",k)})}
addEventListener("resize",sthpos);
/* ===== DECKS (map > Storage > Storage) and EDIT DECK. 9 saved teams A-I, 5 slots each; a deck stores Morty ids (m.id), the same Morty may be in several decks. Withdraw = the deck becomes the team.
   The whole collection (team + storage) holds at most BOXMAX Mortys (shared/data.js). The layout is the one from the deck editor simulation (Pocket_Mortys_Deck_Editor_v5):
   deck list = 2378x1080 canvas (#dkin, scaled by dkfit); Edit deck = the battle "Switch" screen in a shadow root (modules/battle/battle.css + modules/storage/storage_edit.css), stage 968x440.
   Rules (add, remove, release, withdraw) are in shared/engine.js (deckAdd, deckRelease, deckWithdraw, deckDone). ===== */
/* Head icons: species number -> image path. Species without an entry use their normal icon. */
const HEAD={0:"grafiki/heads/head_00_morty.webp",1:"grafiki/heads/head_01_dethklok_fan_morty.webp",2:"grafiki/heads/head_02_chimney_sweep_morty.webp",3:"grafiki/heads/head_03_pizza_delivery_morty.webp",4:"grafiki/heads/head_04_dragon_rider_morty.webp",5:"grafiki/heads/head_05_flannel_morty.webp",6:"grafiki/heads/head_06_goomby_morty.webp",7:"grafiki/heads/head_07_crow_morty.webp",8:"grafiki/heads/head_08_soldier_morty.webp",9:"grafiki/heads/head_09_archmage_morty.webp",10:"grafiki/heads/head_10_gotron_morty.webp",11:"grafiki/heads/head_11_birding_man_morty.webp",12:"grafiki/heads/head_12_box_morty.webp",13:"grafiki/heads/head_13_robot_chicken_morty.webp",14:"grafiki/heads/head_14_jetpack_morty.webp",15:"grafiki/heads/head_15_sos_morty.webp",16:"grafiki/heads/head_16_evil_morty.webp",17:"grafiki/heads/head_17_hell_demon_morty.webp",18:"grafiki/heads/head_18_forbidden_morty.webp",19:"grafiki/heads/head_19_wine_boy_morty.webp",20:"grafiki/heads/head_20_ventriloquiver_morty.webp",21:"grafiki/heads/head_21_wasp_morty.webp",22:"grafiki/heads/head_22_squid_morty.webp",23:"grafiki/heads/head_23_hockey_stick_morty.webp",24:"grafiki/heads/head_24_rabbit_morty.webp",25:"grafiki/heads/head_25_evil_rabbit_morty.webp",26:"grafiki/heads/head_26_gardener_morty.webp",27:"grafiki/heads/head_27_hockey_morteh.webp",28:"grafiki/heads/head_28_slick_morty.webp",29:"grafiki/heads/head_29_scaly_morty.webp",30:"grafiki/heads/head_30_specs_morty.webp",31:"grafiki/heads/head_31_left_handed_morty.webp",32:"grafiki/heads/head_32_cop_morty.webp",33:"grafiki/heads/head_33_nargles_morty.webp",34:"grafiki/heads/head_34_boob_world_morty.webp",35:"grafiki/heads/head_35_snake_morty.webp",36:"grafiki/heads/head_36_season_four_morty.webp",37:"grafiki/heads/head_37_shrimp_morty.webp",38:"grafiki/heads/head_38_turkey_soldier_morty.webp",39:"grafiki/heads/head_39_forty_morty.webp",40:"grafiki/heads/head_40_new_years_morty.webp",41:"grafiki/heads/head_41_brake_fluid_morty.webp",42:"grafiki/heads/head_42_struggling_artist_morty.webp",43:"grafiki/heads/head_43_big_morty.webp",44:"grafiki/heads/head_44_hammerhead_morty.webp",45:"grafiki/heads/head_45_mini_morty.webp",46:"grafiki/heads/head_46_snowman_morty.webp",47:"grafiki/heads/head_47_mascot_morty.webp",48:"grafiki/heads/head_48_pancake_morty.webp",49:"grafiki/heads/head_49_butt_face_morty.webp",50:"grafiki/heads/head_50_funny_morty.webp",51:"grafiki/heads/head_51_glockenspiel_morty.webp",52:"grafiki/heads/head_52_trover_morty.webp",53:"grafiki/heads/head_53_ants_in_my_eyes_morty.webp",54:"grafiki/heads/head_54_ricks_pet_morty.webp",55:"grafiki/heads/head_55_beths_pet_morty.webp",56:"grafiki/heads/head_56_resurrected_morty.webp",57:"grafiki/heads/head_57_pumpkin_morty.webp",58:"grafiki/heads/head_58_charred_morty.webp",59:"grafiki/heads/head_59_space_suit_morty.webp",60:"grafiki/heads/head_60_professor_shabooboo_morty.webp",61:"grafiki/heads/head_61_badass_suit_morty.webp",62:"grafiki/heads/head_62_drone_morty.webp",72:"grafiki/heads/head_72_christmas_present_morty.webp",63:"grafiki/heads/head_63_roller_disco_morty.webp",64:"grafiki/heads/head_64_roller_derby_morty.webp",65:"grafiki/heads/head_65_doctor_morty.webp",66:"grafiki/heads/head_66_surgeon_morty.webp",67:"grafiki/heads/head_67_car_morty.webp",68:"grafiki/heads/head_68_yankee_doodle_morty.webp",69:"grafiki/heads/head_69_headless_morty.webp",70:"grafiki/heads/head_70_pale_morty.webp",71:"grafiki/heads/head_71_christmas_future_morty.webp",73:"grafiki/heads/head_73_christmas_past_morty.webp",74:"grafiki/heads/head_74_nerd_morty.webp",75:"grafiki/heads/head_75_high_intern_morty.webp",76:"grafiki/heads/head_76_dethklok_morty.webp",77:"grafiki/heads/head_77_glorzo_disguise_morty.webp",78:"grafiki/heads/head_78_tickets_please_morty.webp",79:"grafiki/heads/head_79_year_of_the_rat_morty.webp",80:"grafiki/heads/head_80_tanguu_drummer_morty.webp",81:"grafiki/heads/head_81_fan_dancer_morty.webp",82:"grafiki/heads/head_82_hopeless_romantic_morty.webp",83:"grafiki/heads/head_83_love_heart_morty.webp",84:"grafiki/heads/head_84_cupid_morty.webp",85:"grafiki/heads/head_85_cookout_morty.webp",86:"grafiki/heads/head_86_declaration_morty.webp",87:"grafiki/heads/head_87_liberty_morty.webp",88:"grafiki/heads/head_88_wendy_morty.webp",89:"grafiki/heads/head_89_breakfast_morty.webp",90:"grafiki/heads/head_90_mortybot.webp",91:"grafiki/heads/head_91_back_to_the_past_morty.webp",92:"grafiki/heads/head_92_stone_age_morty.webp",93:"grafiki/heads/head_93_bronze_age_morty.webp",94:"grafiki/heads/head_94_iron_age_morty.webp",95:"grafiki/heads/head_95_baby_morty.webp",96:"grafiki/heads/head_96_college_morty.webp",97:"grafiki/heads/head_97_adult_morty.webp",98:"grafiki/heads/head_98_static_morty.webp",99:"grafiki/heads/head_99_high_voltage_morty.webp",100:"grafiki/heads/head_100_electrokinesis_morty.webp",101:"grafiki/heads/head_101_tourist_morty.webp",102:"grafiki/heads/head_102_tour_guide_morty.webp",103:"grafiki/heads/head_103_mountain_guide_morty.webp",104:"grafiki/heads/head_104_blogger_morty.webp",105:"grafiki/heads/head_105_vlogger_morty.webp",106:"grafiki/heads/head_106_influencer_morty.webp",107:"grafiki/heads/head_107_agent_morty.webp",108:"grafiki/heads/head_108_spy_morty.webp",109:"grafiki/heads/head_109_spec_ops_morty.webp",110:"grafiki/heads/head_110_employee_morty.webp",111:"grafiki/heads/head_111_assistant_manager_morty.webp",112:"grafiki/heads/head_112_night_manager_morty.webp",113:"grafiki/heads/head_113_prince_morty.webp",114:"grafiki/heads/head_114_princess_morty.webp",115:"grafiki/heads/head_115_queen_morty.webp"};
let DKS=-1,DKE=-1,DKM="Select a deck.",DKY=0,DKF=0,DSEL=null,SK="l",SD=-1,DQ="",FR=new Set(),FT=new Set(),FO=0,FB=0,BT=null,SH=null; // DKS selected deck, DKE deck being edited (-1 = list), DSEL selected Morty id, SK/SD sort key and direction, DQ search, FR/FT rarity and type filters, FO filter panel open, FB screen fade running
const dkg=id=>document.getElementById(id);
const dkm=x=>deckMon(G,x);
const ssp=m=>SP[m.s];
const mx=m=>st(m,0),cur=m=>Math.max(0,Math.min(m.hp,mx(m)));
const isOut=m=>!!G.dk[G.ad]&&G.dk[G.ad].includes(m.id);   // "Out" = in the active deck, i.e. in the party
const head=m=>HEAD[m.s]||ssp(m).img||HEAD[0];
const DKTI={rock:"grafiki/ui/deck_rock.webp",paper:"grafiki/ui/deck_paper.webp",scissors:"grafiki/ui/deck_scissors.webp"};
const tyIco=m=>DKTI[ssp(m).ty]||"";
const ti=m=>{let t=ssp(m).ty;return t&&t!="none"?`<img class="ti" src="grafiki/ui/ikona_${t}.webp">`:""};
const wait=ms=>new Promise(r=>setTimeout(r,ms));
const bgd=()=>`--bgd:-${(performance.now()%7000).toFixed(0)}ms`;
document.documentElement.style.setProperty("--bgt",`url("${new URL("grafiki/ui/deck_bg_tile.webp",document.baseURI).href}")`);
/* --- pieces copied from battle.js (rows, HP, rarity, LVL plate, footer buttons), as in the simulation --- */
const TRIX=c=>`<svg class="${c}" viewBox="0 0 46 40" aria-hidden="true"><path d="M5 8H41L23 34Z" fill="#fff" stroke="#0a2d8c" stroke-width="5" stroke-linejoin="round" paint-order="stroke"/></svg>`;
const TRIA='<svg viewBox="0 0 46 40" aria-hidden="true"><path d="M5 8H41L23 34Z" fill="#fff" stroke="#0a2d8c" stroke-width="5" stroke-linejoin="round" paint-order="stroke"/></svg>';
const JUP='<svg viewBox="0 0 64 64" aria-hidden="true"><g fill="#fff" stroke="#000" stroke-width="6" stroke-linejoin="round" paint-order="stroke"><rect x="9" y="6" width="46" height="11" rx="3"/><path d="M32 22 55 46H41V59H23V46H9Z"/></g></svg>';
const JDN='<svg viewBox="0 0 64 64" aria-hidden="true"><g fill="#fff" stroke="#000" stroke-width="6" stroke-linejoin="round" paint-order="stroke"><rect x="9" y="47" width="46" height="11" rx="3"/><path d="M32 42 9 18H23V5H41V18H55Z"/></g></svg>';
const SORTI='<svg viewBox="0 0 60 60" aria-hidden="true"><g fill="#fff" stroke="#0a2d8c" stroke-width="3" stroke-linejoin="round" paint-order="stroke"><rect x="4" y="9" width="30" height="8" rx="2"/><rect x="4" y="25" width="22" height="8" rx="2"/><rect x="4" y="41" width="14" height="8" rx="2"/><path d="M44 8h8v26h8L48 52 36 34h8Z"/></g></svg>';
const FILTI='<svg viewBox="0 0 60 60" aria-hidden="true"><rect x="5" y="5" width="50" height="50" rx="12" fill="#1650c8" stroke="#fff" stroke-width="5"/><g stroke="#fff" stroke-width="5" stroke-linecap="round"><path d="M14 20h32M14 30h32M14 40h32"/></g><g fill="#1650c8" stroke="#fff" stroke-width="4"><circle cx="38" cy="20" r="5"/><circle cx="22" cy="30" r="5"/><circle cx="36" cy="40" r="5"/></g></svg>';
const MAGI='<svg viewBox="0 0 60 60" aria-hidden="true"><circle cx="25" cy="25" r="15" fill="none" stroke="#fff" stroke-width="7"/><path d="M36 36 52 52" stroke="#fff" stroke-width="9" stroke-linecap="round"/></svg>';
const RC={common:["#5fdcff","Common"],rare:["#46f046","Rare"],epic:["#ffe52e","Epic"],exotic:["#ff8ef0","Exotic"]};
const RSK={common:0,rare:["#b8ff5c","#22c60c"],epic:["#fff27a","#d49a00"],exotic:["#f3a6ff","#9b2fc4"]};
const RP={common:"#aef0fb",rare:"#3fe83f",epic:"#ffb21f",exotic:"#f56cf0"};
const BSTAR=c=>`<svg class="st" viewBox="0 0 44 44"><defs><linearGradient id="sg${c[0].slice(1)}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${c[0]}"/><stop offset="1" stop-color="${c[1]}"/></linearGradient></defs><polygon points="22,3 28,16 42,17 31,27 35,41 22,34 9,41 13,27 2,17 16,16" fill="url(#sg${c[0].slice(1)})" stroke="#000" stroke-width="4.2" stroke-linejoin="round"/><path d="M15.8 22.8Q15.6 16.6 21 15.4Q18.2 18.6 15.8 22.8Z" fill="#fff" opacity=".95"/><ellipse cx="23.4" cy="15.9" rx="1" ry=".9" fill="#fff" opacity=".95"/></svg>`;
const hc=p=>p>65?"#00ff01":p>30?"#ffd21f":"#ff3030";
const hp2=m=>{let v=cur(m),p=v/mx(m)*100;return`<div class="hp2"><b>HP</b><div class="br2"><i style="width:${p}%;background:${hc(p)}"></i></div><em>${v}/${mx(m)}</em></div>`};
const rar2=m=>{let r=ssp(m).r,k=RSK[r];return`<div class="rr2">${k?BSTAR(k):""}<span style="background:${RP[r]}">${RC[r][1]}</span></div>`};
const LVP="M176 0H1043Q1056 0 1056 13V339Q1056 352 1043 352H176A176 176 0 0 1 176 0Z";
const LVC=T=>`M${T-182-148} 0H${T-182}L${T} 176L${T-178} 352H${T-178-148}L${T-152} 176Z`;
const lv2=m=>`<div class="lv2"><svg viewBox="0 0 1056 352" preserveAspectRatio="none"><defs><clipPath id="lvq"><path d="${LVP}"/></clipPath><linearGradient id="lvg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffab00"/><stop offset=".55" stop-color="#ff9a0a"/><stop offset=".9" stop-color="#ff8814"/><stop offset="1" stop-color="#ff6a00"/></linearGradient></defs><g clip-path="url(#lvq)"><rect width="1056" height="352" fill="url(#lvg)"/><path d="${LVC(340)}" fill="#ff7210" opacity=".6"/><path d="${LVC(678)}" fill="#ff7210" opacity=".6"/><path d="${LVC(1000)}" fill="#ff6208"/></g><text x="126" y="298" textLength="547" lengthAdjust="spacingAndGlyphs" font-family="Fredoka,sans-serif" font-weight="600" font-size="318" fill="#000" stroke="#000" stroke-width="5" stroke-linejoin="round">LVL</text></svg><b>${m.l}</b></div>`;
const IC_ADD="<g stroke='#000' stroke-width='2.4' stroke-linejoin='round'><path d='M0 -19.4L25.8 1.1H12.7V9.2H-12.7V1.1H-25.8Z'/><rect x='-12.7' y='14.7' width='25.4' height='4.7' rx='1'/></g>";
const IC_REM="<g stroke='#000' stroke-width='2.4' stroke-linejoin='round'><path d='M0 19.4L25.8 -1.1H12.7V-9.2H-12.7V-1.1H-25.8Z'/><rect x='-12.7' y='-19.4' width='25.4' height='4.7' rx='1'/></g>";
function fbt(L){const YT=539.5,YB=618.5,H=9.5,GAP=19,X=(x,k,y)=>x+k*(y-548);
const W={ad:195,rm:285,st:150.5,bk:140,wd:300,ed:190,rl:250};
const rp=(P,r)=>{let n=P.length,d="";for(let i=0;i<n;i++){let a=P[(i+n-1)%n],b=P[i],c=P[(i+1)%n],u=[a[0]-b[0],a[1]-b[1]],v=[c[0]-b[0],c[1]-b[1]],lu=Math.hypot(u[0],u[1]),lv=Math.hypot(v[0],v[1]);d+=(i?"L":"M")+(b[0]+u[0]/lu*r)+","+(b[1]+u[1]/lu*r)+"Q"+b[0]+","+b[1]+" "+(b[0]+v[0]/lv*r)+","+(b[1]+v[1]/lv*r)}return d+"Z"};
const GR={g:[[0,"#bccdd9"],[.11,"#b1c7d5"],[.3,"#a2b1b8"],[.5,"#949a9b"],[.7,"#7f8387"],[1,"#777780"]],c:[[0,"#00ffff"],[.3,"#14e6fd"],[.55,"#28c8ff"],[.8,"#36adff"],[1,"#3da7ff"]],r:[[0,"#ff0072"],[.3,"#ff0050"],[.6,"#fd0020"],[1,"#fd0000"]],y:[[0,"#ffff30"],[.4,"#fcdd23"],[.8,"#feb206"],[1,"#ffa600"]],o:[[0,"#ffc21a"],[.35,"#ff9a00"],[.75,"#ff5a00"],[1,"#ff3d00"]],u:[[0,"#06ff03"],[.3,"#09f500"],[.6,"#12d800"],[1,"#12c700"]]};
let hl="";const n=L.length,tw=L.reduce((a,b)=>a+W[b.w],0)+GAP*(n-1),x0=789-tw/2,E=[[x0,.372]];
{let x=x0;L.forEach((b,i)=>{x+=W[b.w];if(i<n-1){E.push([x+GAP/2,.4]);x+=GAP}else E.push([x,b.w=="bk"?-.375:.43])})}
let g=`<defs>${Object.keys(GR).map(k=>`<linearGradient id='fb_${k}' gradientUnits='userSpaceOnUse' x1='0' y1='${YT}' x2='0' y2='${YB}'>${GR[k].map(q=>`<stop offset='${q[0]}' stop-color='${q[1]}'/>`).join("")}</linearGradient>`).join("")}</defs>`;
L.forEach((b,i)=>{let xl=y=>X(E[i][0],E[i][1],y)+(i?H:0),xr=y=>X(E[i+1][0],E[i+1][1],y)-(i<n-1?H:0),d=rp([[xl(YT),YT],[xr(YT),YT],[xr(YB),YB],[xl(YB),YB]],24),cx=(xl(579)+xr(579))/2,lab="";hl+=`<path d='${d}'/>`;
if(b.w=="bk"){lab=`<polygon points='${cx-26+7},${563+7} ${cx+26+7},${563+7} ${cx+7},${598+7}' fill='#8a0020' opacity='.6' stroke='#8a0020' stroke-width='6' stroke-linejoin='round'/><polygon points='${cx-26},563 ${cx+26},563 ${cx},598' fill='#000' stroke='#000' stroke-width='6' stroke-linejoin='round'/>`}
else{let ix=b.ic?(b.w=="ad"?cx-39:cx-69):0,tx=b.ic?(b.w=="ad"?cx+4:cx-26):cx,an=b.ic?"start":"middle",ico=b.ic?`<g transform='translate(${ix} 579)' fill='#000'>${b.ic}</g>`:"";
lab=`${ico}<text x='${tx+2.5}' y='${579+14+2.5}' text-anchor='${an}' font-size='39' font-weight='700' font-family='Ubuntu,Fredoka,sans-serif' fill='rgba(0,0,0,.28)'>${b.t}</text><text x='${tx}' y='${579+14}' text-anchor='${an}' font-size='39' font-weight='700' font-family='Ubuntu,Fredoka,sans-serif' fill='#000'>${b.t}</text>`}
g+=`<g class='sb${b.d?" dis":""}' data-a='${b.a}'${b.d?"":" tabindex='0' role='button'"}><path d='${d}' fill='url(#fb_${b.s})' stroke='${b.s=="o"?"#fff3a0":"#fff"}' stroke-width='5.5' stroke-linejoin='round'/>${lab}</g>`});
return`<svg class='fbt' viewBox='0 491 1584 147'>${g.replace("</defs>","</defs><g fill='#000' stroke='#000' stroke-width='24' stroke-linejoin='round'>"+hl+"</g>")}</svg>`}
/* --- pressed footer button: only its fill turns yellow --- */
const prs=e=>{let a=e.target.closest&&e.target.closest(".sb");if(a&&!a.classList.contains("dis"))a.classList.add("yl")};
const clrYl=()=>setTimeout(()=>{document.querySelectorAll("#dkfb .sb.yl").forEach(x=>x.classList.remove("yl"));if(SH)SH.querySelectorAll(".sb.yl").forEach(x=>x.classList.remove("yl"))},60);
document.addEventListener("pointerdown",e=>{if(e.target.closest&&e.target.closest("#dkfb"))prs(e)});addEventListener("pointerup",clrYl);addEventListener("pointercancel",clrYl);
function dkactive(){return G.ad|0}
function dkinit(){deckInit(G);save()}
function deckscr(){dkinit();if(DKF){DKF=0;DKS=G.ad;DKM="This deck is already in your party.";DKY=G.ad*248}dkdraw()}
function dkdraw(){if(DKE>=0)editScr();else listScr()}
/* ---------- deck list ---------- */
const slot=id=>{let m=id==null?null:dkm(id);if(!m)return'<div class="dsl e"></div>';return`<div class="dsl f"><img class="dh" alt="" src="${head(m)}">${tyIco(m)||isOut(m)?`<div class="dsr">${tyIco(m)?`<img class="dty" alt="" src="${tyIco(m)}">`:""}${isOut(m)?'<span class="dout">Out</span>':""}</div>`:""}${lv2(m)}</div>`};
function listScr(){let l0=dkg("dklist");if(l0)DKY=l0.scrollTop;BT=null;SH=null;let off=DKS<0||DKS==G.ad||!deckCount(G,DKS);
dkg("a").innerHTML=`<div id="dk"><div id="dkin"><div id="dkbg" style="${bgd()}"></div><div class="dsbt"></div><div class="dsbb"></div><div id="dklist">${G.dk.map((d,i)=>`<div class="dr${i==DKS?" sel":""}" onclick="dkpick(${i})"><div class="dtab"><small>Deck</small><b>${DKL[i]}</b></div><div class="dcard">${[0,1,2,3,4].map(j=>slot(d[j])).join("")}</div>${i==G.ad?'<div class="dact"><span>Active</span></div>':""}</div>`).join("")}</div><div class="dstp"></div><div id="dksb"><div id="dkth"></div></div>
<div id="dkfb" style="position:absolute;left:0;top:737px;width:2378px;height:221px;z-index:3">${fbt([{w:"wd",a:"wd",s:off?"g":"u",t:"Withdraw",d:off},{w:"ed",a:"ed",s:DKS<0?"g":"y",t:"Edit",d:DKS<0},{w:"bk",a:"bk",s:"r"}]).replace("<svg class='fbt'","<svg style='display:block;width:100%;height:100%'")}</div><div id="dkmsg">${DKM}</div></div></div>`;
let l=dkg("dklist");l.scrollTop=DKY;l.onscroll=()=>{DKY=l.scrollTop;dkthumb()};
dkg("dkfb").onclick=e=>{let a=e.target.closest("[data-a]");if(!a||a.classList.contains("dis")||FB)return;let k=a.dataset.a;if(k=="wd")dkw();else if(k=="ed")dke();else dkx()};
dkfit()}
function dkthumb(){let l=dkg("dklist"),sb=dkg("dksb"),t=dkg("dkth");if(!l||!sb||!t)return;let h=l.clientHeight,tt=l.scrollHeight,tr=sb.clientHeight-6,th=Math.max(60,tr*h/tt),m=tt-h;t.style.height=th-6+"px";t.style.top=(m>0?(tr-th)*l.scrollTop/m:0)+"px"}
function dkfit(){let w=dkg("dk");if(!w)return;let W=w.clientWidth,H=w.clientHeight,e=dkg("dkin");if(e){let k=Math.min(W/2378,H/1080);e.style.transform=`translate(${(W-2378*k)/2}px,${(H-1080*k)/2}px) scale(${k})`;dkthumb()}
if(BT&&BT.isConnected&&SH){let s=Math.min(W/968,H/440),g=Q$("#stg"),r=Q$("#wrap");if(g&&r){g.style.transform=`scale(${s})`;r.style.width=968*s+"px";r.style.height=440*s+"px"}}}
function dkpick(i){DKS=i;DKM=i==G.ad?"This deck is already in your party.":deckCount(G,i)?"What would you like to do?":"This deck is empty. Tap Edit to add Mortys.";dkdraw()}
function dkw(){if(DKS<0||DKS==G.ad||!deckCount(G,DKS))return;if(!deckWithdraw(G,DKS))return;DKM="Your party is now using this deck.";save();dkdraw()}
function dkx(){view("stohub")}
/* screen change like in battle: fade to black .25s, switch the screen while black, fade back .5s */
async function dkfade(fn){if(FB)return;FB=1;let f=document.createElement("div"),mk=o=>"position:absolute;inset:0;background:#000;z-index:30;pointer-events:auto;"+o;f.style.cssText=mk("opacity:0;transition:opacity .25s ease-in");dkg("dk").appendChild(f);f.getBoundingClientRect();f.style.opacity=1;await wait(270);
if(S!="decks"||!dkg("dk")){FB=0;return}fn();let g=document.createElement("div");g.style.cssText=mk("opacity:1;transition:opacity .5s ease-out");dkg("dk").appendChild(g);g.getBoundingClientRect();g.style.opacity=0;await wait(520);g.remove();FB=0}
function dke(){if(DKS<0||FB)return;dkfade(()=>{DKE=DKS;DSEL=null;SK="l";SD=-1;DQ="";FR=new Set();FT=new Set();FO=0;DKM="Select a Morty to add or remove it from your party.";dkdraw()})}
function eback(){if(FB)return;dkfade(()=>{let id=DKE;deckDone(G,id);save();DKE=-1;DSEL=null;DKS=id;DKM=`Deck ${DKL[id]} saved. What would you like to do?`;DKY=Math.max(0,id*248-240);dkdraw()})}
/* ---------- Edit deck ---------- */
const Q$=q=>SH.querySelector(q);
const say=t=>{DKM=t;Q$("#msg span").textContent=t};
const sel=()=>DSEL==null?null:dkm(DSEL);
function editScr(){dkg("a").innerHTML='<div id="dk"></div>';BT=document.createElement("div");BT.style.cssText="position:absolute;inset:0";dkg("dk").appendChild(BT);
SH=BT.attachShadow({mode:"open"});SH.innerHTML='<link rel="stylesheet" href="modules/battle/battle.css"><link rel="stylesheet" href="modules/storage/storage_edit.css"><div id="root"><div id="wrap"><div id="stg"><div id="ui"></div><div id="msg"><span></span></div></div></div></div>';
SH.addEventListener("pointerdown",prs);SH.addEventListener("click",eclick);SH.addEventListener("keydown",ekey);SH.addEventListener("input",ein);
Q$("#ui").innerHTML=`<div class="scr ed" style="${bgd()}"><div class="bgw"><i></i></div><div class="lst tm" id="lst"></div><div class="stp"></div><div class="blw"></div><div id="fb"></div>
<div class="tbx"><button class="tbi" style="left:16px" data-a="dir" aria-label="Reverse sort order">${SORTI}</button><button class="tbp" id="tl" style="left:66px;width:100px" data-a="sl"></button><button class="tbp" id="tn" style="left:174px;width:77px" data-a="sn"></button><i class="tsp" style="left:262px"></i><button class="tbi" style="left:274px" data-a="filt" aria-label="Filters">${FILTI}</button><i class="tsp" style="left:314px"></i><label class="tqw">${MAGI}<input id="tq" type="text" placeholder="Search For Mortys..." autocomplete="off"></label><i class="tsp" style="left:626px"></i><button class="tbp" style="left:638px;width:88px" data-a="clr">Clear</button><span class="tsl">Slots <b id="sl"></b></span></div>
<div id="fp"></div><button class="jb" style="top:56px" data-a="jt" aria-label="Jump to top">${JUP}</button><button class="jb" style="top:112px" data-a="jb" aria-label="Jump to bottom">${JDN}</button></div>`;
Q$("#tq").value=DQ;say(DKM);drawTb();drawL();drawB();dkfit()}
function drawTb(){const ar=()=>`<span style="display:flex;transform:${SD>0?"rotate(180deg)":"none"}">${TRIA}</span>`;
Q$("#tl").innerHTML="Level"+(SK=="l"?ar():"");Q$("#tn").innerHTML="Name"+(SK=="n"?ar():"");Q$("#sl").textContent=collCount(G)+"/"+BOXMAX;
let f=Q$("#fp");f.classList.toggle("on",!!FO);if(FO)f.innerHTML=`<h4>Rarity</h4><div class="cr">${["common","rare","epic","exotic"].map(r=>`<button class="chp${FR.has(r)?" on":""}" data-a="fr" data-v="${r}">${RC[r][1]}</button>`).join("")}</div><h4>Type</h4><div class="cr">${[["rock","Rock"],["paper","Paper"],["scissors","Scissors"],["none","Typeless"]].map(([t,n])=>`<button class="chp${FT.has(t)?" on":""}" data-a="ft" data-v="${t}">${n}</button>`).join("")}</div>`}
const vis=m=>(!DQ||ssp(m).n.toLowerCase().includes(DQ.toLowerCase()))&&(!FR.size||FR.has(ssp(m).r))&&(!FT.size||FT.has(ssp(m).ty));
const sorted=a=>a.slice().sort((x,y)=>{let r=SK=="l"?(x.l-y.l)*SD:0;if(!r)r=ssp(x).n.localeCompare(ssp(y).n)*(SK=="n"?SD:1);if(!r)r=x.id-y.id;return r});
const trow=m=>`<div class="it${m.id==DSEL?" sel":""}" data-id="${m.id}" tabindex="0" role="button" aria-label="${nm(m)}, level ${m.l}">${isOut(m)?'<div class="outt">Out</div>':""}<img class="hd2" loading="lazy" decoding="async" src="${head(m)}"><div class="mid2"><div class="nm2">${nm(m)}</div>${hp2(m)}</div><div class="rc2">${rar2(m)}${lv2(m)}</div>${ti(m)||'<i class="ti0"></i>'}</div>`;
const hdr=t=>`<div class="sh2" role="heading" aria-level="2">${TRIX("l")}${t}${TRIX("r")}</div>`;
let DLT=0; // the Owned list is drawn in chunks (440 rows at once is slow on a phone)
function drawL(){clearTimeout(DLT);let el=Q$("#lst"),y=el.scrollTop,d=deckMons(G,DKE),own=sorted(G.mons.concat(G.box).filter(m=>!G.dk[DKE].includes(m.id)&&vis(m))),h='<div style="flex:none;height:6px"></div>'+hdr("Deck "+DKL[DKE]);
h+=d.map(trow).join("");for(let i=d.length;i<5;i++)h+='<div class="it em"></div>';
h+=hdr("Owned");
h+=own.length?own.slice(0,60).map(trow).join(""):'<div class="it em">No Mortys match the search or filters</div>';
el.innerHTML=h;el.scrollTop=y;let rest=own.slice(60);
(function nxt(){if(!rest.length||!el.isConnected)return;el.insertAdjacentHTML("beforeend",rest.splice(0,60).map(trow).join(""));if(el.scrollTop<y)el.scrollTop=y;DLT=setTimeout(nxt,0)})()}
/* Incremental update of the Edit list after Add / Remove / Release: rows that did not change keep their DOM node (no re-render, no flicker, scroll position untouched);
   only the Morty that moved is created again, in its new place (Deck section or its sorted place in Owned). */
function patchL(){clearTimeout(DLT);let el=Q$("#lst"),hs=el?el.querySelectorAll(".sh2"):[];if(hs.length<2)return drawL();
let oh=hs[1],old=new Map(),inDk=new Set(),before=true;
for(const n of Array.from(el.children)){if(n===oh){before=false;continue}if(n.dataset&&n.dataset.id){old.set(n.dataset.id,n);if(before)inDk.add(n.dataset.id)}}
let d=deckMons(G,DKE),own=sorted(G.mons.concat(G.box).filter(m=>!G.dk[DKE].includes(m.id)&&vis(m)));
const mk=(m,inD)=>{let k=String(m.id),e=old.get(k);if(e&&inDk.has(k)===inD){old.delete(k);return e}let t=document.createElement("div");t.innerHTML=trow(m);return t.firstElementChild};
const em=()=>{let t=document.createElement("div");t.className="it em";return t};
let seq=d.map(m=>mk(m,true));for(let i=d.length;i<5;i++)seq.push(em());seq.push(oh);
if(own.length)own.forEach(m=>seq.push(mk(m,false)));else{let t=em();t.textContent="No Mortys match the search or filters";seq.push(t)}
let keep=new Set(seq);keep.add(hs[0]);keep.add(el.firstElementChild);for(const n of Array.from(el.children))if(!keep.has(n))el.removeChild(n); // stale nodes first, so the kept rows are never moved (moving a row re-triggers its image)
let cur=hs[0].nextSibling;for(const it of seq){if(it===cur)cur=cur.nextSibling;else el.insertBefore(it,cur)}
while(cur){let nx=cur.nextSibling;el.removeChild(cur);cur=nx}
el.querySelectorAll(".it.sel").forEach(x=>x.classList.remove("sel"));let m=sel();if(m){let x=Q$(`.it[data-id="${m.id}"]`);if(x)x.classList.add("sel")}}
function drawB(){let m=sel(),inD=m&&G.dk[DKE].includes(m.id),okA=m&&!inD,okR=!!m;
Q$("#fb").innerHTML=fbt([{w:"ad",a:"add",s:okA?"u":"g",t:"Add",d:!okA,ic:IC_ADD},{w:"rm",a:"rem",s:okR?"o":"g",t:m&&!inD?"Release":"Remove",d:!okR,ic:IC_REM},{w:"st",a:"stats",s:m?"c":"g",t:"Stats",d:!m},{w:"bk",a:"back",s:"r"}])}
function rsel(id){DSEL=DSEL==id?null:id;let m=sel();say(m?(G.dk[DKE].includes(m.id)?`Remove ${nm(m)} from your party?`:`Add ${nm(m)} to your party?`):"Select a Morty to add or remove it from your party.");
Q$("#lst").querySelectorAll(".it.sel").forEach(x=>x.classList.remove("sel"));if(m){let x=Q$(`.it[data-id="${m.id}"]`);if(x)x.classList.add("sel")}drawB()}
function eadd(){let m=sel();if(!m||G.dk[DKE].includes(m.id))return;let r=deckAdd(G,DKE,-1,m.id);if(r.r=="full")say("Your party is full. Remove a Morty from your party before adding one.");else{save();say(`${nm(m)} has been added to your party.`);DSEL=null}patchL();drawB()}
function erem(){let m=sel();if(!m)return;if(!G.dk[DKE].includes(m.id)){askRel(m);return}let r=deckAdd(G,DKE,-1,m.id);if(r.r=="min")say("Your active deck needs at least one Morty.");else{save();say(`${nm(m)} has been removed from your party.`);DSEL=null}patchL();drawB()}
/* Release = removes a Morty from the whole collection (and from every deck), after a confirmation */
function askRel(m){if(G.dk[G.ad].includes(m.id)&&deckMin(G,G.ad)){say("Your active deck needs at least one Morty.");return}
let o=document.createElement("div");o.className="cfo";o.innerHTML=`<div class="cfm"><i>Are you sure you want to release this ${nm(m)} from your collection?</i></div><div class="cfb">${fbt([{w:"rl",a:"relyes",s:"y",t:"Release"},{w:"bk",a:"relno",s:"r"}])}</div>`;Q$("#stg").appendChild(o);requestAnimationFrame(()=>o.classList.add("in"))}
function rclose(){let o=Q$(".cfo");if(o)o.remove()}
function erel(){let m=sel();rclose();if(!m)return;let r=deckRelease(G,m.id);if(r.r=="min"){say("Your active deck needs at least one Morty.");return}if(!r.changed)return;DSEL=null;save();say(`${nm(m)} has been released from your collection.`);drawTb();patchL();drawB()}
function estats(){let m=sel();if(!m)return;let d=document.createElement("div");d.className="mod";
d.innerHTML=`<div class="mc" role="dialog" aria-label="${nm(m)} stats"><div class="top"><img class="hd2" alt="" src="${head(m)}"><div><div class="nm2">${nm(m)}</div><div class="rc2">${rar2(m)}${lv2(m)}</div></div></div><div class="grid"><div><span>HP</span>${cur(m)}/${mx(m)}</div><div><span>Attack</span>${st(m,1)}</div><div><span>Defense</span>${st(m,2)}</div><div><span>Speed</span>${st(m,3)}</div></div><button class="xb" data-a="close">Close</button></div>`;
d.addEventListener("click",ev=>{if(ev.target==d||ev.target.closest('[data-a="close"]'))d.remove()});Q$("#ui").appendChild(d)}
function jump(b){let el=Q$("#lst");el.scrollTo({top:b?el.scrollHeight:0,behavior:matchMedia("(prefers-reduced-motion:reduce)").matches?"auto":"smooth"})}
function eclick(e){let it=e.target.closest(".it[data-id]");if(it){rsel(+it.dataset.id);return}
let a=e.target.closest("[data-a]");if(!a||a.classList.contains("dis"))return;let v=a.dataset.v;
switch(a.dataset.a){case"add":eadd();break;case"rem":erem();break;case"stats":estats();break;case"relyes":erel();break;case"relno":rclose();break;case"back":eback();break;
case"sl":if(SK=="l")SD=-SD;else{SK="l";SD=-1}drawTb();drawL();break;
case"sn":if(SK=="n")SD=-SD;else{SK="n";SD=1}drawTb();drawL();break;
case"dir":SD=-SD;drawTb();drawL();break;
case"filt":FO=FO?0:1;drawTb();break;
case"fr":FR.has(v)?FR.delete(v):FR.add(v);drawTb();drawL();break;
case"ft":FT.has(v)?FT.delete(v):FT.add(v);drawTb();drawL();break;
case"clr":DQ="";FR=new Set();FT=new Set();SK="l";SD=-1;Q$("#tq").value="";drawTb();drawL();break;
case"jt":jump(0);break;case"jb":jump(1);break}}
function ekey(e){if(e.key!="Enter"&&e.key!=" ")return;let t=e.target.closest(".it[data-id],.sb");if(!t)return;e.preventDefault();t.dispatchEvent(new MouseEvent("click",{bubbles:true,composed:true}))}
let DQT=0;
function ein(e){if(e.target.id=="tq"){DQ=e.target.value;clearTimeout(DQT);DQT=setTimeout(()=>{if(SH&&BT&&BT.isConnected)drawL()},120)}}
addEventListener("resize",dkfit);
Game.screen("stohub",{draw:()=>stohub()});
Game.screen("decks",{draw:()=>deckscr()});
Game.screen("myteam",{html:()=>`<button class=s onclick="view('menu')">Back</button>${N?`<div class=c>${N}</div>`:""}<div class=c><b>My Team (${G.mons.length} of 5)</b><br><small>Tap a Morty to see its IVs. Hold and drag a Morty to change the order. The Morty on top starts the fight.</small></div>`+G.mons.map((m,i)=>`<div class="tm${TMO.has(m)?" open":""}" data-i="${i}">${det(m)}</div>`).join(""),after:()=>tmInit()});
Game.screen("storage",{html:()=>(EVS?evui():`<button class=s onclick="view('stohub')">Back</button><button class=s onclick="evo(1)">Evolve Mortys</button>${N?`<div class=c>${N}</div>`:""}<div class=c><b>Your team (${G.mons.length} of 5)</b><br><small>The first Morty on your team leads the fight. IVs (1–16 per stat) are fixed when a Morty is created. At low levels you only see a possible range for each IV, and it narrows as the Morty levels up.</small></div>`+G.mons.map((m,i)=>det(m,(i?`<button class=s onclick="up(${i})">Make lead</button>`:"")+(G.mons.length>1?`<button class=s onclick="toBox(${i})">Send to storage</button>`:""))).join("")+`<div class=c><b>Storage room</b><br><small>${G.box.length} in storage.</small></div>`+(SEL>=0&&G.box[SEL]?`<div class=c><b>Replace which team Morty with ${nm(G.box[SEL])}?</b></div>`+G.mons.map((m,i)=>`<button class=s onclick="swp(${i})">${nm(m)} Lv ${m.l}</button>`).join("")+`<button class=s onclick="SEL=-1;R()">Cancel</button>`:"")+G.box.map((m,i)=>det(m,G.mons.length<5?`<button onclick="toTeam(${i})">Add to team</button>`:`<button onclick="SEL=${i};R()">Replace a team Morty</button>`)).join(""))});
Game.beforeView.push(s=>{if(s=="decks"){DKS=-1;DKE=-1;DSEL=null;FB=0;DKM="Select a deck.";DKF=1}EVH=0;EVS=0;EVC=null;EVX=new Set();}); // this module's own resets on every view()
Game.relayout.push(sthpos);
Object.assign(window,{seed,toBox,toTeam,swp,up,tmInit,tmDown,evb,evo,evpick,evtog,evgo,sthgo,stohub,sthpos,dkactive,dkinit,dkdraw,deckscr,dkfit,dkthumb,dkpick});
})();
