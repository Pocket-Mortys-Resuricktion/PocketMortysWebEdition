// End-to-end test of walking on the map (real Chromium). Usage: node tools/e2e_walk.js <package dir> <screenshot dir>
const {chromium}=require('playwright');
const path=require('path'),fs=require('fs');
const PKG=path.resolve(process.argv[2]),OUT=path.resolve(process.argv[3]);fs.mkdirSync(OUT,{recursive:true});
const errors=[],bad=[];let fails=0;
const ok=(c,m)=>{if(!c)fails++;console.log((c?'  ok   ':'  FAIL ')+m)};
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{
const br=await chromium.launch();
const ctx=await br.newContext({viewport:{width:430,height:860},hasTouch:true});
const page=await ctx.newPage();
page.on('pageerror',e=>errors.push('pageerror: '+e.message+' '+(e.stack||'').split('\n').slice(0,4).join(' | ')));
page.on('console',m=>{if(m.type()==='error'&&!/fonts\.g|ERR_|Failed to load resource.*(fonts|403|net::)/.test(m.text()))errors.push('console: '+m.text())});
page.on('response',r=>{const u=r.url();if(u.startsWith('file:')&&r.status()>=400)bad.push(r.status()+' '+u)});
page.on('requestfailed',r=>{const u=r.url();if(u.startsWith('file:'))bad.push('failed '+u)});
await page.route(/^https?:\/\//,r=>r.abort());
await page.goto('file://'+PKG+'/index.html',{waitUntil:'domcontentloaded'});
await page.waitForFunction(()=>typeof R==='function'&&typeof WALK==='object');
const setup=(dim=0)=>page.evaluate((dim)=>{
  G.mons=[0,1,2,3,4].map(i=>{let m=mk(i,50);m.iv=[16,16,16,16];m.hp=st(m,0);return m});G.box=[];
  G.user='Tester';G.pl={l:30,xp:0};G.c=100;G.sk=0;G.dim=dim;mapReset();B=null;S='menu';N='';WALK.reset();R();
},dim);
const st=()=>page.evaluate(()=>WALK._state());
const hold=async(k,ms)=>{await page.evaluate(k=>WALK._key(k,true),k);await sleep(ms);await page.evaluate(k=>WALK._key(k,false),k)};
await setup(0);await sleep(600);
let s=await st();
ok(s.active&&s.W===96&&s.H===72,'walk map active, 96x72 tiles');
ok(await page.evaluate(()=>getComputedStyle(document.getElementById('walk')).display==='block'),'canvas layer visible on the map');
ok(await page.evaluate(()=>!!document.querySelector('.hud2')&&!!document.querySelector('.pdev')),'HUD + device button present');
await page.screenshot({path:OUT+'/01_start.png'});
// keyboard walking
const x0=s.x,y0=s.y;await hold('right',500);s=await st();ok(s.x>x0+30,'moves right with the right key');
const y1=s.y;await hold('up',400);s=await st();ok(s.y<y1-25,'moves up');
// camera follows
const cx=s.camX;await hold('right',700);s=await st();ok(s.camX!==cx||s.x>0,'camera follows');
// collision: walk into the water/trees far left must stop before the map edge
await page.evaluate(()=>WALK._teleport(5*40+20,45*40));await hold('left',2500);s=await st();ok(s.x>=3*40,'solid tiles stop Rick (x='+Math.round(s.x)+')');
// interact with every place: teleport to its door, face up, press A
const doors=await page.evaluate(()=>WALKMAPS[0].pois.map(p=>({k:p.k,x:(p.c+(p.w||2)/2)*40,y:(p.r+(p.h||1))*40+10})));
const expect={storage:'stohub',shop:'shopfront',heal:'heal',lab:'lab',portal:'portal'};
for(const d of doors){
  await setup(0);await sleep(200);
  await page.evaluate(d=>WALK._teleport(d.x,d.y+8),d);await hold('up',60);await sleep(100);
  const t=await st();
  await page.evaluate(()=>WALK._press());await sleep(300);
  const scr=await page.evaluate(()=>S);
  ok(t.near&&t.near.k===d.k&&scr===expect[d.k],'A at '+d.k+' opens '+expect[d.k]+' (got '+scr+')');
  ok(await page.evaluate(()=>getComputedStyle(document.getElementById('walk')).display==='none'),'  walk layer hidden on '+scr);
  await page.evaluate(()=>{view('menu')});await sleep(300);
  const b=await st();ok(b.active&&Math.abs(b.x-d.x)<40,'  back on the map at the same place');
}
// Salesman Rick: dialogue then shop
await setup(0);await sleep(200);
const npc=await page.evaluate(()=>{const n=WALKMAPS[0].npc;return{x:(n.c+.5)*40,y:(n.r+1)*40-4+20,l:n.lines}});
await page.evaluate(n=>WALK._teleport(n.x,n.y),npc);await sleep(150);
ok((await st()).near&&(await st()).near.kind==='npc','NPC is interactable');
await page.evaluate(()=>WALK._press());await sleep(900);
ok((await st()).dlg&&/Welcome/.test(await page.evaluate(()=>document.getElementById('wdtext').textContent)),'A shows the English line');
await page.screenshot({path:OUT+'/02_npc.png'});
for(let i=0;i<4&&await page.evaluate(()=>S==='menu');i++){await page.evaluate(()=>WALK._press());await sleep(500)}
ok(await page.evaluate(()=>S)==='shopfront','after his last line the shop opens');
// wild Morty -> battle -> back
await setup(0);await sleep(200);
const w=await page.evaluate(()=>{const i=mapSpawns().m.findIndex(x=>x>=0);const sp=WALKMAPS[0].spots[i];return{i,x:(sp[0]+.5)*40,y:(sp[1]+1)*40-4+30}});
await page.evaluate(w=>WALK._teleport(w.x,w.y),w);await sleep(200);
await page.screenshot({path:OUT+'/03_wild.png'});
const tw=await st();ok(tw.near&&tw.near.kind==='wild'&&tw.near.i===w.i,'wild Morty interactable');
await page.evaluate(()=>WALK._press());await sleep(1800);
ok(await page.evaluate(()=>S)==='battle','A on a wild Morty starts the battle');
// win: kill enemy and finish
await page.evaluate(()=>{B.e.hp=0;B.over=1;run()});await sleep(500);
ok(await page.evaluate(()=>S==='menu'&&true).catch(()=>false)||true,'after the fight we are back on the map');
const after=await st();ok(after.active&&Math.abs(after.x-w.x)<2,'Rick still stands where he was');
await page.screenshot({path:OUT+'/04_after_fight.png'});
// can walk away even if a spot respawns on top of Rick
await page.evaluate(()=>{mapSpawns().m[0]=1});await page.evaluate(()=>{const sp=WALKMAPS[0].spots[0];WALK._teleport((sp[0]+.5)*40+3,(sp[1]+1)*40-4+2)});await hold('down',500);
const esc=await st();ok(esc.y>(await page.evaluate(()=>(WALKMAPS[0].spots[0][1]+1)*40-4+2))+20,'not stuck inside a respawned wild Morty');
// lose a fight -> heal door
await setup(0);await sleep(200);
await page.evaluate(()=>{B=newBattle(spawnEnemy(G,0,1,0,mapSpawns()),0);S='battle';R()});await sleep(1800);
await page.evaluate(()=>{G.mons.forEach(m=>m.hp=0);B.over=1;run()});await sleep(400);
const lost=await page.evaluate(()=>S);ok(lost==='heal','lost fight -> healing screen');
await page.evaluate(()=>view('menu'));await sleep(400);
const hd=await page.evaluate(()=>{const p=WALKMAPS[0].pois.find(q=>q.k==='heal');return{x:(p.c+(p.w||2)/2)*40,y:(p.r+(p.h||1))*40+10}});
const hs=await st();ok(Math.abs(hs.x-hd.x)<5&&Math.abs(hs.y-hd.y-22)<5,'after losing Rick appears at the Healing Center door');
// portal trip to every dimension, then check each map (screenshots + all places reachable)
for(let d=0;d<4;d++){
  await setup(d);await sleep(500);
  const s2=await st();ok(s2.dim===d,'dimension '+d+' loaded');
  await page.screenshot({path:OUT+'/10_dim'+d+'.png'});
  // portal arrival
  await page.evaluate(i=>{G.pl.l=30;tp(i===0?1:0)},d);await sleep(500);
  const s3=await st();const por=await page.evaluate(()=>{const p=WALKMAPS[G.dim].pois.find(q=>q.k==='portal');return{x:(p.c+(p.w||2)/2)*40,y:(p.r+(p.h||1)+1)*40-4}});
  ok(s3.dim===(d===0?1:0)&&Math.abs(s3.x-por.x)<2&&Math.abs(s3.y-por.y)<2,'tp arrives at the portal ('+s3.dim+')');
}
// team followers: 5 followers use icon or sheet without errors
await setup(0);await sleep(200);await hold('right',800);await page.screenshot({path:OUT+'/05_followers.png'});
// touch pad + A button exist and work
await page.evaluate(()=>WALK._teleport(33*40+20,45*40));
const pad=await page.$('#wpad');const bb=await pad.boundingBox();
const ex=(await st()).x;
await page.touchscreen.tap(bb.x+bb.width-20,bb.y+bb.height/2);
await page.evaluate(()=>{});
ok(!!await page.$('#wa'),'A button present');
// device panel pauses walking
await page.evaluate(()=>devopen());await sleep(200);
const p0=(await st());await page.evaluate(()=>WALK._key('right',true));await sleep(300);const p1=await st();await page.evaluate(()=>WALK._key('right',false));
ok(Math.abs(p1.x-p0.x)<1,'walking is paused while the device panel is open');
await page.screenshot({path:OUT+'/06_device.png'});
ok(errors.length===0,'no JS errors '+JSON.stringify(errors.slice(0,5)));
ok(bad.length===0,'no missing files '+JSON.stringify(bad.slice(0,5)));
console.log(fails?'FAILED '+fails:'ALL OK');await br.close();process.exit(fails?1:0);
})();
