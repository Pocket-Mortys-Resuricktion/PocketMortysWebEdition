/* ===== mba.js: MORTYS & ATTACKS (device panel button) =====
   One screen with two tabs: every Morty with all its moves (level learned + description), and every move with the Mortys that learn it.
   Search, filters (rarity, type, dimension, category) and a level slider. Needs the move helpers from movelabels.js.
   Registers screens: mba
   Needs (from core.js, engine.js, data.js and the page script): DIM EVO Game MV RAR ROAM SP ST TY dmg ic rb st tb view
   Global names it provides (HTML buttons and other files use them): mbF mbTab mbQ mbDim mbMv mbMorty mbL mba
   Everything else here (state variables, helpers) is private to this file. See CONTRACT.md. ===== */
(()=>{
/* ===== MORTYS & ATTACKS (device panel button). One screen with two tabs: every Morty with all its moves (level learned + description) and every move with the Mortys that learn it. Built from SP, MV, DIM and ROAM, so new Mortys and moves show up here automatically. ===== */
let MB={tab:"M",q:"",r:"",t:"",d:"",c:"",lv:100};
const mbCap=r=>r[0].toUpperCase()+r.slice(1);
const mbTog="var e=this.nextElementSibling;e.style.display=e.style.display=='block'?'none':'block'";
function mbF(k,v){MB[k]=v;mba()}
function mbTab(t){MB.tab=t;MB.r=MB.t=MB.d=MB.c="";mba()}
function mbQ(v){MB.q=v;mbL()}
function mbDim(i){let roam=ROAM.map(x=>x.id),l=DIM.filter(d=>d[1].includes(i)||roam.includes(i)).map(d=>d[0]);return!l.length?"Doesn’t spawn in the wild":l.length==DIM.length?"All dimensions":l.join(", ")}
function mbMv(n,lvl,extra){let c=mcat(n);return`<div class="alr mc-${c}"><button class="mvx mc-${c}" style="display:block;width:100%;text-align:left;margin:4px 0 0" onclick="${mbTog}">${lvl!=null?`<small>Lv ${lvl}</small> `:""}${mlab(n)}</button><div class="c mdx" style="display:none">${mdesc(n)}${extra||""}</div></div>`}
function mbMorty(i){const m=SP[i],v=m.bs,sum=v.reduce((x,y)=>x+y,0),srt=m.ls.slice().sort((a,b)=>a[0]-b[0]);
let from=Object.keys(EVO).find(k=>EVO[k].to==i),ev=EVO[i]?`<small>Evolves: ${EVO[i].n} × ${m.n} → ${SP[EVO[i].to].n} (in Storage)</small>`:"";
if(from!=null)ev+=`<small>Evolves from: ${EVO[from].n} × ${SP[from].n}</small>`;
return`<div class="c r-${m.r}"><div class="row" style="cursor:pointer" onclick="${mbTog}"><span class="ico">${ic({s:i})}</span><div style="flex:1"><b>${m.n}</b><br>${rb(m.r)} ${tb(m.ty)}<br><small>Base: ${ST.map((n,j)=>n+" "+v[j]).join(" · ")}</small></div><b class="mbsum">${sum}</b></div><div class="mbd" style="display:none"><small>Dimensions: ${mbDim(i)}</small>${ev}<div style="margin-top:4px"><b>Moves (${srt.length})</b></div>${srt.map(([l,n])=>mbMv(n,l)).join("")}<small>When every move is out of AP, the Morty uses Squirm.</small></div></div>`}
function mbL(){const q=MB.q.trim().toLowerCase();let h="",cnt="";
if(MB.tab=="M"){const roam=ROAM.map(x=>x.id);
let ids=SP.map((m,i)=>i).filter(i=>{const m=SP[i];if(q&&!m.n.toLowerCase().includes(q)&&!m.ls.some(x=>x[1].toLowerCase().includes(q)))return false;if(MB.r&&m.r!=MB.r)return false;if(MB.t&&(MB.t=="none"?TY[m.ty]:m.ty!=MB.t))return false;if(MB.d!==""){const d=DIM[+MB.d];if(!d[1].includes(i)&&!roam.includes(i))return false}return true});
cnt=`${ids.length} of ${SP.length} Mortys`+(q?" (search also matches move names)":"");h=ids.map(mbMorty).join("")}
else{const CN={dmg:"Attacks",buff:"Buffs",debuff:"Debuffs",cus:"Special moves"},names=Object.keys(MV).filter(n=>n!="Squirm Recoil"),W={};
SP.forEach((m,i)=>m.ls.forEach(([l,n])=>{(W[n]=W[n]||[]).push(m.n+" (Lv "+l+")")}));let tot=0;
["dmg","buff","debuff","cus"].forEach(c=>{if(MB.c&&MB.c!=c)return;let l=names.filter(n=>mcat(n)==c&&(!q||n.toLowerCase().includes(q))&&(!MB.t||MV[n].t==MB.t)).sort((a,b)=>a.localeCompare(b));if(!l.length)return;tot+=l.length;
h+=`<div><div class=c><b>${CN[c]}</b><br><small>${l.length} moves</small></div>`+l.map(n=>mbMv(n,null,`<br><small>${W[n]?"Learned by: "+W[n].join(", "):"No Morty learns this move."}</small>`)).join("")+"</div>"});
cnt=`${tot} of ${names.length} moves`}
document.getElementById("mbl").innerHTML=h||`<div class=c><small>Nothing found.</small></div>`;document.getElementById("mbc").textContent=cnt}
function mba(){const M=MB.tab=="M",ch=(k,v,l)=>`<button class="mbf${MB[k]===v?" on":""}" onclick="mbF('${k}','${v}')">${l}</button>`;
let h=`<button class=s onclick="view('menu')">Back</button><h1>Mortys &amp; Attacks</h1><div class="mbt"><button class="s${M?" on":""}" onclick="mbTab('M')">Mortys</button><button class="s${M?"":" on"}" onclick="mbTab('A')">Attacks</button></div>`;
h+=`<input class="sq" type="search" placeholder="${M?"Search by Morty or move":"Search by move"}" autocomplete="off" value="${MB.q.replace(/"/g,"&quot;")}" oninput="mbQ(this.value)">`;
if(M)h+=`<div>${ch("r","","All")}${RAR.map(r=>ch("r",r,mbCap(r))).join("")}</div><div>${ch("t","","Any type")}${["rock","paper","scissors","none"].map(t=>ch("t",t,TY[t]||"Typeless")).join("")}<select class="mbs" onchange="mbF('d',this.value)"><option value="">Any dimension</option>${DIM.map((d,k)=>`<option value="${k}"${MB.d===String(k)?" selected":""}>${d[0]}</option>`).join("")}</select></div>`;
else h+=`<div>${ch("c","","All")}${[["dmg","Attack"],["buff","Buff"],["debuff","Debuff"],["cus","Special"]].map(x=>ch("c",x[0],x[1])).join("")}</div><div>${ch("t","","Any type")}${["normal","rock","paper","scissors"].map(t=>ch("t",t,TY[t]||"Normal")).join("")}</div><small class="mleg"><i class="mc-dmg"></i>Attack <i class="mc-buff"></i>Buff <i class="mc-debuff"></i>Debuff <i class="mc-cus"></i>Special. Tap a move to see what it does.</small>`;
h+=`<small id="mbc" style="display:block;margin:8px 0 0;color:var(--mut)"></small><div id="mbl"></div>`;
document.getElementById("a").innerHTML=h;mbL()}
Game.screen("mba",{draw:()=>mba()});



Game.beforeView.push(s=>{if(s=="mba")MB.q=""}); // the screen always opens with an empty search (the device panel button used to clear it itself)
Object.assign(window,{mbF,mbTab,mbQ,mbDim,mbMv,mbMorty,mbL,mba});
})();
