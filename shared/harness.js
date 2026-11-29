/* ===== shared/harness.js: test page for ONE module. Loaded by modules/<name>/sandbox.html (or dev/<name>.html for modules not moved yet), which sets window.DEVPAGE first. =====
   What the page does: loads the whole game (shared/, modules/, js/, css/) (same order as index.html), but lets you swap the file of the module
   under test:  modules/storage/sandbox.html?src=../../my_tests/storage_new.js   (any path relative to the page; sandboxes have <base href="../../">, so relative to the game's root folder). Nothing is ever saved: save() is switched off here.
   Bottom bar: a state preset, one button per screen of the module, "Smoke test" (opens every screen, reports errors), "State" (shows G).
   DEVPAGE = {module:'modules/storage/storage.js', title:'Storage', base:'' (sandbox with <base href="../../">; omit for dev/ pages), screens:[['label','js code that opens it'],...]}
   The script order below must equal index.html (tools/check_modules.js compares them). */
(()=>{
const ORDER=['shared/AttackInfo','shared/MortyInfo','shared/data','shared/engine','modules/map/walkmaps','modules/map/walk','modules/battle/battle','js/core','modules/storage/storage','modules/shop/shop','modules/heal/heal','modules/lab/lab','modules/portal/portal','modules/map/map','modules/mba/movelabels','modules/settings/settings','modules/device/device','modules/title/title','modules/mba/mba'];
const CSS=['css/base','modules/device/device','modules/title/title','modules/shop/shop','modules/map/map','modules/storage/storage','modules/mba/mba','css/gamelook'];
const D=window.DEVPAGE,q=new URLSearchParams(location.search),src=q.get('src');
const swap=D.module,P=D.base!=null?D.base:'../';
for(const c of CSS)document.write('<link rel="stylesheet" href="'+P+c+'.css">');
document.write('<div id="a"></div>');
for(const n of ORDER){const f=n+'.js';document.write('<script src="'+(f===swap&&src?src:P+f)+'"><\/script>')}
document.write('<script>window.__devReady=1<\/script>');
const errors=[];addEventListener('error',e=>errors.push(e.message));
const mk2=(n,l,hp,iv)=>{const m=mk(n,l);m.iv=iv||[16,16,16,16];m.hp=hp==null?st(m,0):hp(m);return m};
const PRESETS={
 'Mid game (5 Mortys, hurt)':()=>{G.mons=[0,1,2,3,4].map(i=>mk2(i,50,m=>Math.max(1,st(m,0)-i*9)));G.box=[mk2(6,20),mk2(7,30)];G.user='Tester';G.c=500;G.pl={l:30,xp:0};G.dim=0;G.it={potion:3,chip:3,great:1,sens:1,pure:1,seed:2};G.sk=3},
 'New player (1 Morty)':()=>{G.mons=[mk2(0,5)];G.box=[];G.user='Tester';G.c=100;G.pl={l:1,xp:0};G.dim=0;G.it={potion:3,chip:3,great:0,sens:0,pure:0,seed:0};G.sk=0},
 'No Mortys (welcome text)':()=>{G.mons=[];G.box=[];G.user='Tester';G.c=100;G.pl={l:1,xp:0};G.dim=0;G.it={potion:3,chip:3,great:0,sens:0,pure:0,seed:0}},
 'Rich, high level':()=>{G.mons=[0,1,2,3].map(i=>mk2(i,90));G.box=[0,1,2,3,24,24,24,24].map((s,i)=>mk2(s,30));G.user='Tester';G.c=99999;G.pl={l:99,xp:0};G.it={potion:30,chip:30,great:30,sens:30,pure:30,seed:30}}};
function apply(name){PRESETS[name]();assignIds(G);G.dk=null;G.ad=0;if(window.mapReset)mapReset();B=null;N='';SEL=-1;WALK.reset();S='menu';R()}
function open(code){try{(0,eval)(code)}catch(e){errors.push(String(e));bar()}}
function bar(){let b=document.getElementById('devbar');if(!b){b=document.createElement('div');b.id='devbar';b.style.cssText='position:fixed;left:0;right:0;bottom:0;z-index:99999;background:#111d;color:#fff;font:12px system-ui;padding:6px 8px;display:flex;flex-wrap:wrap;gap:6px;align-items:center;max-height:45vh;overflow:auto';document.body.appendChild(b)}
 b.innerHTML='';const add=(t,f,tag)=>{const e=document.createElement(tag||'button');e.textContent=t;e.style.cssText='font:12px system-ui;padding:4px 8px;min-height:0;border:1px solid #888;border-radius:6px;background:#333;color:#fff;box-shadow:none;text-shadow:none';if(f)e.onclick=f;b.appendChild(e);return e};
 const t=add('DEV '+D.title+(src?' (src='+src+')':''),null,'b');t.style.cssText='font-weight:700';
 const sel=document.createElement('select');sel.style.cssText='font:12px system-ui;max-width:170px';for(const n in PRESETS)sel.add(new Option(n,n));sel.onchange=()=>apply(sel.value);b.appendChild(sel);if(window.__sel)sel.value=window.__sel;sel.addEventListener('change',()=>window.__sel=sel.value);
 for(const [l,c] of D.screens)add(l,()=>{apply(sel.value);open(c)});
 add('Smoke test',smoke);add('State',()=>{const p=document.getElementById('devstate');if(p){p.remove();return}const e=document.createElement('pre');e.id='devstate';e.style.cssText='flex-basis:100%;margin:0;max-height:25vh;overflow:auto;font-size:11px';e.textContent=JSON.stringify({S,N,SEL,G:Object.assign({},G,{mons:G.mons.length+' mortys',box:G.box.length+' in storage'})},null,1);b.appendChild(e)});
 if(errors.length){const e=add('errors: '+errors.length,()=>alert(errors.join('\n')));e.style.background='#a22'}}
function smoke(){const before=errors.length,rep=[];
 for(const [l,c] of D.screens){for(const p of Object.keys(PRESETS)){errors.length=before;apply(p);open(c);const a=document.getElementById('a');const bad=errors.length>before||!a||(!a.innerHTML.length&&!document.querySelector('canvas,#bt-host'));if(bad)rep.push(l+' / '+p+': '+(errors.slice(before).join('; ')||'screen is empty'))}}
 apply(Object.keys(PRESETS)[0]);alert(rep.length?'SMOKE TEST: '+rep.length+' problem(s)\n'+rep.join('\n'):'SMOKE TEST OK: '+D.screens.length+' screens x '+Object.keys(PRESETS).length+' presets, no errors');window.__smoke=rep.length}
addEventListener('load',()=>{window.save=()=>{};setTimeout(()=>{apply(Object.keys(PRESETS)[0]);bar();if(D.screens[0])open(D.screens[0][1]);bar()},50)});
window.__dev={apply,open,PRESETS,smoke,errors};
})();
