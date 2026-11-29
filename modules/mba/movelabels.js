/* ===== movelabels.js: MOVE LABELS: how a move is written in the interface =====
   Helpers only, no screen. Used by the Lab and by Mortys & Attacks.
   mlab / mic = short label with icons, mdl = label with the details, mcat = category of a move (dmg / buff / debuff / cus), mdesc = the long description,
   fxl / bfx / psl / rgl / pic = the little icons for buffs, debuffs, poison, paralyze and life steal. SN = names of the stats.
   Registers screens: none (helpers only)
   Needs (from core.js, engine.js, data.js and the page script): BEATS MV PSI PZC STRV TIC TY apl dmg fxs pw
   Global names it provides (HTML buttons and other files use them): mdesc mlab pic mdl mcat
   Everything else here (state variables, helpers) is private to this file. See CONTRACT.md. ===== */
(()=>{
const BI=`<img class="bi" alt="buff" src="grafiki/ui/buff.webp">`;
const DI=`<img class="bi" alt="debuff" src="grafiki/ui/debuff.webp">`;
const fxl=(n,w,I)=>{let f=fxs(n).filter(x=>x[0]==w);return f.length?`(${I} ${[...new Set(f.flatMap(x=>x[1]))].map(i=>SN[i]).join(" + ")})`:""};
const bfx=n=>[fxl(n,"self",BI),fxl(n,"enemy",DI),fxl(n,"selfdown",DI),fxl(n,"enemyup",BI)].filter(Boolean).join(" ");
const apt=v=>v==Infinity?"∞":v;
/* ===== STATUS EFFECTS: poison + paralyze. A move (or a stage of a staged move) gets  ps:"poison"  or  ps:"paralyze"  (or a list of both),
   optional  pc:<chance %>  (default 100 = always, after the move hits). Both last until the battle ends. ===== */
const psl=n=>{let m=MV[n];return[...new Set((m.stg||[m]).flatMap(q=>[].concat(q.ps||[])))].map(k=>`<img class="stt" alt="${k}" src="${PSI[k]}">`).join("")};
/* ===== EVADE + LIFE STEAL. Evade is stat index 5: +1 evade works exactly like -1 accuracy on the enemy (net modifier clamped like every stat).
   Life steal: rg:<percent> on a move or on a stage of a staged move; heals that % of the damage the attack would deal (type + buffs included,
   not capped by the enemy's remaining HP). Shows the regen icon in the move frame only. ===== */
const RGI='<img class="stt" alt="regen" src="grafiki/ui/status_regen.webp">';
const rgl=n=>{let m=MV[n];return(m.stg||[m]).some(q=>q.rg)?RGI:""};
const mlab=(n,p)=>{let m=MV[n],k=[pw(n)||"",m.rec?`(self ${m.rec})`:"",bfx(n),psl(n)].filter(Boolean).join(" ");return`${n} ${TIC[m.t]||""} ${rgl(n)} ${k}, AP ${p&&m.ap!=Infinity?apl(p,n)+"/"+m.ap:apt(p?apl(p,n):m.ap)}`};
const pic=k=>`<img class="stt" alt="${k}" src="${PSI[k]}">`;
const mic=n=>{let m=MV[n],f=(m.stg||[m]).flatMap(x=>x.fx||[]);return[TIC[m.t]||"",f.some(x=>x[0]=="self")?BI:"",f.some(x=>x[0]=="enemy"||x[0]=="selfdown")?DI:"",psl(n)].filter(Boolean).join(" ")};
const SN=["HP","Atk","Def","Spd","Accuracy","Evade","Crit"];
const mdl=(n,p)=>{let m=MV[n],f=fxs(n),d=[pw(n)?`Power ${pw(n)}`:"",...f.map(x=>`${x[0]=="enemy"?"Enemy":"Self"} ${x[1].map(i=>SN[i]).join(" + ")} ${x[0]=="self"?"up":"down"} (${x[2]}${x[3]!=null?", "+x[3]+"%":""})`)].filter(Boolean).join(", ");return`<b>${n}</b> ${TIC[m.t]||""} ${bfx(n)}<br><span style="font-weight:400;font-size:13px">${d}${m.stg?` · Acc ${[...new Set(m.stg.map(x=>x.acc))].join("/")}% per part`:m.acc?` · Acc ${m.acc}%`:""} · AP ${p&&m.ap!=Infinity?apl(p,n)+"/"+m.ap:apt(m.ap)}</span>`};
// Move categories (frame colour in battle): dmg = plain attack (orange), buff = one single buff on yourself (blue), debuff = one single debuff on the enemy (purple), cus = everything else, incl. every life-steal move (rg) like Energy Drain and Regenerate (yellow).
const mcat=n=>{let m=MV[n],f=m.fx||[];if(m.special||m.stg||m.ps||m.rg)return"cus";if(m.p&&!f.length)return"dmg";if(!m.p&&f.length==1&&f[0][1].length==1)return f[0][0]=="self"?"buff":f[0][0]=="enemy"?"debuff":"cus";return"cus"};
const MCN={dmg:"Attack",buff:"Buff",debuff:"Debuff",cus:"Special"};
function mdesc(n,p){let m=MV[n],c=mcat(n),L=[];L.push(`<b>${n}</b><br><small>${TY[m.t]||"Normal"} type · ${MCN[c]}</small>`);
(m.stg||[m]).forEach(q=>{let ch=m.stg?` (${q.acc}% chance)`:"";if(q.p)L.push(`Deals damage (base power ${q.p})${ch}.`);if(q.rg)L.push(`Absorbs enemy's health: you heal ${q.rg}% of the damage dealt.`);(q.fx||[]).forEach(x=>{let who=x[0]=="enemy"?"the enemy's":"your",up=x[0]=="self",g={};x[1].forEach(i=>{let v=STRV(x[2]);(g[v]=g[v]||[]).push(SN[i])});Object.keys(g).forEach(v=>L.push(`${up?"Raises":"Lowers"} ${who} ${g[v].join(" and ")} by ${v} (${["","weak","medium","strong"][v]})${x[3]!=null?` (${x[3]}% chance)`:ch}.`))});[].concat(q.ps||[]).forEach(k=>{let c=q.pc?` (${q.pc}% chance)`:ch;L.push(k=="poison"?`Poisons the enemy${c}: it loses 8% of its max HP after every turn until the battle ends.`:`Paralyzes the enemy${c}: every turn it has a ${Math.round(PZC*100)}% chance to be unable to move, until the battle ends.`)})});
if(!m.stg)L.push(`Accuracy: ${m.acc?m.acc+"%":"always hits"}`);if(m.rec)L.push(`You also take recoil damage (base power ${m.rec}).`);L.push(m.ap==Infinity?`AP: unlimited. Appears only when every other move is out of AP.`:p?`AP: ${apl(p,n)} of ${m.ap} left`:`${m.ap} AP`);
if(BEATS[m.t])L.push(`${TY[m.t]} is strong against ${TY[BEATS[m.t]]}.`);return L.join("<br>")}




Object.assign(window,{mdesc,mlab,pic,mdl,mcat});
})();
