/* ===== shop.js: SHOP (map > Shop): front counter, item shop, customize screen =====
   Screens: shopfront = Rick behind the counter with the buttons Items / Customize / back; shop = list of items with prices, buy button and message;
   avatars = customize screen (opened from the counter). The prices and the item list live in data.js (SHOP); buying is shopBuy() in engine.js.
   Registers screens: shopfront, shop, avatars
   Needs (from core.js, engine.js, data.js and the page script): FIT G Game R S SHOP save shopBuy view
   Global names it provides (HTML buttons and other files use them): pick fl buyit sfgo shopfront sfpos SI SF
   Everything else here (state variables, helpers) is private to this file. See CONTRACT.md. ===== */
(()=>{
let SH=null,SM=""; // shop: selected item, message under the item list (both reset on every view())
const SI={chip:'<img alt="" src="grafiki/shop/chip.webp">',potion:'<img alt="" src="grafiki/shop/potion.webp">',great:'<img alt="" src="grafiki/shop/great.webp">',sens:'<img alt="" src="grafiki/shop/sens.webp">',pure:'<img alt="" src="grafiki/shop/pure.webp">',seed:'<img alt="" src="grafiki/shop/seed.webp">'};
const COIN='<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="10" fill="#b6d629" stroke="#5c7a10" stroke-width="2"/><text x="12" y="15.5" font-size="8" font-weight="700" fill="#2d3d05" text-anchor="middle">SHM</text></svg>';
function pick(k){SH=SH==k?null:k;SM="";R()}
function fl(){let b=document.querySelector(".buyb");if(b){b.classList.add("fl");setTimeout(()=>b.classList.remove("fl"),100)}}
function buyit(){let r=shopBuy(G,SH);if(!r.ok){if(r.err=="poor"){SM="Not enough Flurbos.";R();return fl()}return}SM=`You bought ${r.item.n}. You now have ${r.count}.`;save();R();fl()}
const SF={w:2378,h:1080,i:[744,800,262,136],c:[1014,800,408,136],x:[1400,803,253,133],src:"grafiki/screens/SF.webp"};
let SFB=0;function sfgo(id,v){if(SFB)return;SFB=1;let b=document.getElementById(id);if(b)b.classList.add("fl");setTimeout(()=>{SFB=0;view(v)},120)}
function shopfront(){document.getElementById("a").innerHTML=`<div class="ttl"><img alt="Rick behind the shop counter" src="${SF.src}"><button id="sf1" class="hbtn sfg" onclick="sfgo('sf1','shop')" aria-label="Items"><span>Items</span></button><button id="sf2" class="hbtn sfb" onclick="sfgo('sf2','avatars')" aria-label="Customize"><span>Customize</span></button><button id="sf3" class="sbtn" onclick="sfgo('sf3','menu')" aria-label="Leave the shop"><svg viewBox="1059.6 607.5 191.7 101.0" preserveAspectRatio="none" aria-hidden="true"><defs><linearGradient id="sfrg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fe0679"/><stop offset="1" stop-color="#fc0204"/></linearGradient></defs><path d="M1074.2 640.5 Q1059.6 607.5 1095.7 607.5 L1215.3 607.5 Q1251.4 607.5 1236.8 640.5 L1213.1 694.5 Q1206.9 708.5 1191.6 708.5 L1119.4 708.5 Q1104.1 708.5 1097.9 694.5Z" fill="#000"/><path d="M1080.6 637.6 Q1070.4 614.5 1095.7 614.5 L1215.3 614.5 Q1240.6 614.5 1230.4 637.6 L1206.7 691.6 Q1202.3 701.5 1191.6 701.5 L1119.4 701.5 Q1108.7 701.5 1104.3 691.6Z" fill="#fff"/><path d="M1082.8 636.6 Q1074.2 617.0 1095.7 617.0 L1215.3 617.0 Q1236.8 617.0 1228.2 636.6 L1204.4 690.6 Q1200.7 699.0 1191.6 699.0 L1119.4 699.0 Q1110.3 699.0 1106.6 690.6Z" fill="url(#sfrg)"/><path d="M1126 638H1188L1157 680Z" transform="translate(3.5 4)" fill="#96001e" stroke="#96001e" stroke-width="8" stroke-linejoin="round"/><path d="M1126 638H1188L1157 680Z" fill="#000" stroke="#000" stroke-width="8" stroke-linejoin="round"/></svg></button></div>`;sfpos()}
function sfpos(){if(S!="shopfront")return;let[vw,vh]=FIT(),k=Math.min(vw/SF.w,vh/SF.h),ox=(vw-SF.w*k)/2,oy=(vh-SF.h*k)/2;[["sf1",SF.i],["sf2",SF.c],["sf3",SF.x]].forEach(([id,r])=>{let b=document.getElementById(id);if(!b)return;let q=b.style;q.left=ox+r[0]*k+"px";q.top=oy+r[1]*k+"px";q.width=r[2]*k+"px";q.height=r[3]*k+"px";q.setProperty("--k",k)})}
addEventListener("resize",sfpos);
Game.screen("shopfront",{draw:()=>shopfront()});
Game.screen("avatars",{html:()=>`<button class=s onclick="view('shopfront')">Back</button><div class="shop"><div class="shdr">Customize</div><div class="msg">There are no avatars for sale yet. Check back later!</div></div>`});
Game.screen("shop",{html:()=>{let x=SHOP.find(y=>y.k==SH);return `<button class=s onclick="view('shopfront')">Back</button><div class="shop"><div class="shdr">Morty Shop</div>`+SHOP.map(y=>`<button class="it${SH==y.k?" sel":""}" onclick="pick('${y.k}')">${SI[y.k]}<span><b>${y.n}</b><small>${y.d}</small><small>You have ${G.it[y.k]}</small></span><span class="pr">${COIN}${y.p}</span></button>`).join("")+`<div class="sbar"><div class="sch">Flurbos<span>${G.c}</span></div>${x?`<button class="buyb" onclick="buyit()">Buy</button>`:""}</div><div class="msg">${SM||(x?`Buy ${x.n} for ${x.p} Flurbos?`:"Select an item to buy.")}</div></div>`}});
Game.beforeView.push(s=>{SH=null;SM="";}); // this module's own resets on every view()
Game.relayout.push(sfpos);
Object.assign(window,{pick,fl,buyit,sfgo,shopfront,sfpos,SI,SF});
})();
