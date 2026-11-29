/* ===== device.js: DEVICE PANEL (map > device icon next to the XP bar) and the Items screen =====
   The panel: Your Mortys = My Team, Items = item list, gear = Settings, red trapezoid = close. Items = the list of items you carry.
   State (private): DEV panel open, DVB a screen was opened from the panel (its Back returns to the panel), DVM the 'nothing here yet' message.
   The map asks devIsOpen() to pause the walking; Settings calls devReturn() when you leave it.
   Registers screens: items
   Needs (from core.js, engine.js, data.js and the page script): G Game R SHOP mba view win
   Global names it provides (HTML buttons and other files use them): devopen dvgo dvmsg dvset dvback dvbk devpanel items devIsOpen devReturn
   Everything else here (state variables, helpers) is private to this file. See CONTRACT.md. ===== */
(()=>{
function devIsOpen(){return !!DEV} // the map asks this (it pauses the walking while the panel is open)
function devReturn(){let b=DVB&&G.user;DVB=0;DEV=b?1:0;DVM=0;return b} // Settings > Back: returns to the panel when Settings was opened from it
/* ===== DEVICE PANEL (map > device icon next to the XP bar). Your Mortys = My Team, Items = item list, gear = Settings, red trapezoid = Back. Mortys & Attacks = lists of every Morty and every move (screen mba). Win Mortys / Salesman Ricks: not added yet. ===== */
const DVI={"mortys": "grafiki/ui/dv_mortys.webp", "items": "grafiki/ui/dv_items.webp", "win": "grafiki/ui/dv_win.webp", "rick": "grafiki/ui/dv_rick.webp", "mba": "grafiki/ui/dv_deck.webp", "panel": "grafiki/ui/dv_panel.webp", "settings": "grafiki/ui/dv_settings.webp", "backy": "grafiki/ui/dv_backy.webp"};
let DEV=0,DVB=0,DVM=0; // DEV: panel open, DVB: a screen was opened from the panel (its Back returns to the panel), DVM: "nothing added yet" message shown
function devopen(){DEV=1;DVM=0;DVB=0;R()}
function dvgo(v){DEV=0;DVM=0;DVB=1;view(v)}
function dvmsg(){DVM=1;R()}
function dvset(){DEV=0;DVM=0;DVB=1;opts()}
function dvback(){if(DVM){DVM=0}else DEV=0;R()}
function dvbk(b){b.classList.add("fl");setTimeout(dvback,100)}
function devpanel(){return`<div class="dvo" onclick="if(event.target==this)dvback()"><div class="dvp" role="dialog" aria-label="Device"><img class="dvbg" alt="" src="${DVI.panel}">${DVM?"":`<button class="dvb" style="left:23.239%;top:19.368%;width:28.777%" onclick="dvgo('myteam')" aria-label="Your Mortys"><img alt="" src="${DVI.mortys}"></button><button class="dvb" style="left:52.763%;top:19.368%;width:28.478%" onclick="dvgo('items')" aria-label="Items"><img alt="" src="${DVI.items}"></button><button class="dvb" style="left:23.239%;top:39.125%;width:35.129%" onclick="dvmsg()" aria-label="Win Mortys"><img alt="" src="${DVI.win}"></button><button class="dvb" style="left:59.117%;top:39.125%;width:22.050%" onclick="dvmsg()" aria-label="Salesman Ricks"><img alt="" src="${DVI.rick}"></button><button class="dvb" style="left:23.239%;top:58.884%;width:20.405%" onclick="dvgo('mba')" aria-label="Mortys &amp; Attacks"><img alt="" src="${DVI.mba}"></button><button class="dvb" style="left:44.392%;top:58.884%;width:36.810%" onclick="dvset()" aria-label="Settings"><img alt="" src="${DVI.settings}"></button>`}${DVM?`<div class="dvm"><b>There is nothing added yet</b></div>`:""}<div class="dvhi">Hello ${String(G.user||"Player").replace(/[^\w-]/g,"").slice(0,16)||"Player"}</div><button class="dvh dvt" style="left:86.367%;top:35.505%;width:9.061%;height:24.867%" onclick="dvbk(this)" aria-label="Back"><img alt="" src="${DVI.backy}"></button></div></div>`}
function items(){let ks=SHOP.filter(x=>G.it[x.k]>0);return`<button class=s onclick="view('menu')">Back</button><h1>Items</h1><div class=c><b>Flurbos: ${G.c}</b></div>`+(ks.length?ks.map(x=>`<div class=c><div class="row"><span class="ico">${SI[x.k]}</span><div style="flex:1"><b>${x.n}</b><br><small>${x.d}</small></div><b>×${G.it[x.k]}</b></div></div>`).join(""):`<div class=c><small>You have no items.</small></div>`)}
Game.beforeView.push(s=>{if(s=="menu"&&DVB){DVB=0;DEV=1;DVM=0}});
Game.screen("items",{html:()=>items()});



Object.assign(window,{devopen,dvgo,dvmsg,dvset,dvback,dvbk,devpanel,items,devIsOpen,devReturn});
})();
