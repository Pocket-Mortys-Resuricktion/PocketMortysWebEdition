/* ===== settings.js: SETTINGS: account name, reset progress =====
   Screen: settings (opened from the device panel gear). RS 0 = normal, 1 = 'Reset progress?' question, 2 = 'Your data has been deleted'.
   Back (leave) returns to the device panel when Settings was opened from it, otherwise to the account screen.
   Registers screens: settings
   Needs (from core.js, engine.js, data.js and the page script): G Game N R S SEL WALK save
   Global names it provides (HTML buttons and other files use them): opts settings doreset leave rset
   Everything else here (state variables, helpers) is private to this file. See CONTRACT.md. ===== */
(()=>{
let RS=0;
function rset(n){RS=n;R()} // the buttons in the HTML go through this, they never assign RS themselves
function opts(){RS=0;S="settings";R()}
function settings(){let h=`<button class=s onclick="leave()">Back</button><img src="grafiki/ui/dv_settings.webp" alt="Settings" style="width:100%;display:block;margin:8px 0">`;
if(RS==2)h+=`<div class=c><b>Your data has been deleted successfully.</b><br><small>When you go back, you will create a new account.</small></div>`;
else{h+=`<div class=c><b>Account</b><br><small>${G.user||"Player"}</small></div>`;
h+=RS==1?`<div class=c><b>Reset progress?</b><br><small>This deletes your Mortys, items, levels and account. It cannot be undone.</small></div><button class="danger" onclick="doreset()">Yes, delete everything</button><button class=s onclick="rset(0)">Cancel</button>`:`<button class="danger" onclick="rset(1)">Reset progress</button>`}
document.getElementById("a").innerHTML=h}
function doreset(){G={mons:[],box:[],dim:0,c:100,it:{potion:3,chip:3,great:0,sens:0,pure:0,seed:0},pl:{l:1,xp:0}};save();WALK.reset();N="";SEL=-1;RS=2;R()}
function leave(){RS=0;let b=devReturn();S=G.user?"menu":"signup";if(!b)WALK.reset();R()}
Game.screen("settings",{draw:()=>settings()});



Object.assign(window,{opts,settings,doreset,leave,rset});
})();
