/* ===== portal.js: PORTAL (map > Portal): travel between dimensions =====
   Screen: portal = list of dimensions with their level gates. tp(i) travels to dimension i (the e2e tests call it too).
   Registers screens: portal
   Needs (from core.js, engine.js, data.js and the page script): DIM G Game N R S WALK save view
   Global names it provides (HTML buttons and other files use them): tp
   Everything else here (state variables, helpers) is private to this file. See CONTRACT.md. ===== */
(()=>{
function tp(i){if(G.pl.l<DIM[i][2]){N=`${DIM[i][0]} unlocks at player level ${DIM[i][2]}.`;return R()}if(i==G.dim){N="You are already here.";return R()}G.dim=i;WALK.arrive("portal");N=`You step through the portal into ${DIM[i][0]}.`;S="menu";save();R()}
Game.screen("portal",{html:()=>`<button class=s onclick="view('menu')">Back</button><div class=c><b>Portal</b><br><small>You are in ${DIM[G.dim][0]}. Choose where to go.</small></div>`+(N?`<div class=c>${N}</div>`:"")+DIM.map((d,i)=>`<button class="${i==G.dim||d[2]>G.pl.l?"s":""}" onclick="tp(${i})">${d[0]}${d[2]>G.pl.l?" (level "+d[2]+")":i==G.dim?" (here)":""}</button>`).join("")});


Object.assign(window,{tp});
})();
