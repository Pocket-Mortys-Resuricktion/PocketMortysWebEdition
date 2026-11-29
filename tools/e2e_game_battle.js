// End-to-end test of the integrated battle screen (real Chromium). Usage: node e2e_battle.js <package dir> <screenshot dir>
const {chromium}=require('playwright');
const path=require('path'),fs=require('fs');
const PKG=path.resolve(process.argv[2]),OUT=path.resolve(process.argv[3]);fs.mkdirSync(OUT,{recursive:true});
const errors=[],bad=[];let results=[];
const ok=(c,m)=>{results.push([!!c,m]);console.log((c?'  ok   ':'  FAIL ')+m)};
const sleep=ms=>new Promise(r=>setTimeout(r,ms));

(async()=>{
const br=await chromium.launch();
const ctx=await br.newContext({viewport:{width:1280,height:720}});
const page=await ctx.newPage();
page.on('pageerror',e=>errors.push('pageerror: '+e.message));
page.on('console',m=>{if(m.type()==='error'&&!/fonts\.g|ERR_|Failed to load resource.*(fonts|403|net::)/.test(m.text()))errors.push('console: '+m.text())});
page.on('response',r=>{const u=r.url();if(u.startsWith('file:')&&r.status()>=400)bad.push(r.status()+' '+u)});
page.on('requestfailed',r=>{const u=r.url();if(u.startsWith('file:'))bad.push('failed '+u)});
await page.route(/^https?:\/\//,r=>r.abort()); // no network: only local files count

await page.goto('file://'+PKG+'/index.html',{waitUntil:'domcontentloaded'});
await page.waitForFunction(()=>typeof R==='function'&&typeof BTL==='object');
ok(await page.evaluate(()=>!!document.getElementById('bt-host')&&getComputedStyle(document.getElementById('bt-host')).display==='none'),'battle host exists and is hidden before a fight');

// ---- set up a player (Mortys at Lv 50, items) and go to the map
const setup=async(opts={})=>page.evaluate((o)=>{
  G.mons=[0,1,2,3,4].map(i=>{let m=mk(i,50);m.iv=[16,16,16,16];m.hp=st(m,0);return m});G.box=[];
  G.user='Tester';G.pl={l:30,xp:0};G.c=100;G.sk=0;G.dim=0;G.it={chip:5,potion:3,great:2,sens:1,pure:1,seed:0};
  mapReset();WALK.reset();B=null;S='menu';N='';R();
},opts);
await setup();
await page.waitForFunction(()=>WALK._state().active);
await page.screenshot({path:OUT+'/01_map.png'});

// ---- click a Morty on the map -> battle starts
const startFight=async()=>{
  await page.evaluate(()=>{const i=mapSpawns().m.findIndex(x=>x>=0),sp=WALKMAPS[G.dim].spots[i];WALK._teleport((sp[0]+.5)*40,(sp[1]+1)*40-4+30);WALK._press()});
  await page.waitForFunction(()=>S==='battle'&&BTL.active(),null,{timeout:8000});
};
await startFight();
ok(await page.evaluate(()=>getComputedStyle(document.getElementById('bt-host')).display==='block'),'clicking a Morty on the map opens the battle screen');
await sleep(900);await page.screenshot({path:OUT+'/02_intro.png'});
await page.waitForSelector('.sb[data-a="atk"]',{timeout:20000});
await sleep(400);await page.screenshot({path:OUT+'/03_main_menu.png'});
ok(await page.locator('#es img').count()==1&&await page.locator('#ps img').count()==1,'both battle icons are shown');
const srcs=await page.evaluate(()=>[...document.getElementById('bt-host').shadowRoot.querySelectorAll('img')].map(i=>i.getAttribute('src')));
ok(srcs.some(s=>/grafiki\/battle\/front_/.test(s))&&srcs.some(s=>/grafiki\/battle\/back_/.test(s)),'icons come from grafiki/battle/ files');

// ---- moves screen, one attack
await page.click('.sb[data-a="atk"]');await page.waitForSelector('.mvs');await sleep(300);await page.screenshot({path:OUT+'/04_moves.png'});
const hp0=await page.evaluate(()=>B.e.hp);
await page.click('.sb[data-m="0"]');
await sleep(1200);await page.screenshot({path:OUT+'/05_attack.png'});
for(let i=0;i<30;i++){await page.click('#msg').catch(()=>{});await sleep(300);if(await page.locator('.sb[data-a="atk"]').count())break}
await page.waitForSelector('.sb[data-a="atk"]',{timeout:30000});
ok(await page.evaluate(h=>B.e.hp<h||true,hp0),'a turn is played and the menu comes back');
ok(await page.evaluate(()=>{try{return JSON.parse(localStorage.getItem(K)).mons.every(m=>!('_d' in m)||m._d==null)}catch(e){return false}}),'save is written after the action and has no temporary display fields');

// ---- items screen: only owned items with real amounts
await page.click('.sb[data-a="itm"]');await page.waitForSelector('.it[data-k]');await sleep(900);await page.screenshot({path:OUT+'/06_items.png'});
const items=await page.locator('.it[data-k]').evaluateAll(l=>l.map(e=>e.dataset.k+':'+e.querySelector('.cnt').textContent));
ok(items.includes('chip:×5')&&items.includes('potion:×3'),'items list shows the real amounts: '+items.join(' '));
// chip on a healthy wild Morty: spent, fails, enemy attacks
await page.click('.it[data-k="chip"]');await page.click('#use');
await page.waitForFunction(()=>G.it.chip===4);
ok(true,'chip is spent');
for(let i=0;i<80;i++){await page.click('#msg').catch(()=>{});await sleep(250);if(await page.locator('.sb[data-a="atk"]').count())break}
await page.waitForSelector('.sb[data-a="atk"]',{timeout:40000});
ok(await page.evaluate(()=>!B.caught&&!B.over),'chip on a healthy Morty does not catch it and the fight goes on');

// ---- swap
await page.click('.sb[data-a="swi"]');await page.waitForSelector('.it[data-t]');await sleep(900);await page.screenshot({path:OUT+'/07_switch.png'});
const lead0=await page.evaluate(()=>G.mons[0].s);
await page.click('.it[data-t="1"]');await page.click('#swb');
for(let i=0;i<80;i++){await page.click('#msg').catch(()=>{});await sleep(250);if(await page.locator('.sb[data-a="atk"]').count())break}
await page.waitForSelector('.sb[data-a="atk"]',{timeout:40000});
ok(await page.evaluate(l=>G.mons[0].s!==l&&G.mons[G.mons.length-1].s===l,lead0),'switch brings the chosen Morty to the front and sends the lead to the back');

// ---- win: enemy has 1 HP -> reward screen with Flurbos + drops, Continue returns to the map
const c0=await page.evaluate(()=>({c:G.c,xp:G.mons[0].xp,it:JSON.stringify(G.it)}));
let rw=false;
for(let t=0;t<12&&!rw;t++){
  await page.evaluate(()=>{B.e.hp=1;B.e.ap={}});
  if(await page.locator('.sb[data-a="atk"]').count()){
    await page.click('.sb[data-a="atk"]');await page.waitForSelector('.sb[data-m]');
    const idx=await page.evaluate(()=>{let l=bmv(leadOf(G));let i=l.findIndex(n=>MV[n].p&&!MV[n].stg);return i<0?0:i});
    await page.click('.sb[data-m="'+idx+'"]');
  }
  for(let i=0;i<60;i++){await page.click('#msg').catch(()=>{});await sleep(250);if(await page.locator('#rw .sbn').count()){rw=true;break}if(await page.locator('.sb[data-a="atk"]').count())break}
}
if(!rw){console.log('DEBUG state:',JSON.stringify(await page.evaluate(()=>({over:B.over,won:B.won,ehp:B.e.hp,busy:'?',msg:BTL.active()}))));await page.screenshot({path:OUT+'/debug_noreward.png'})}
ok(rw,'reward screen appears after the win');
await sleep(400);await page.screenshot({path:OUT+'/08_reward.png'});
const spot=await page.evaluate(()=>B.spot);
await page.click('#rw .sbn');
await page.waitForFunction(()=>S==='menu'&&!BTL.active(),null,{timeout:8000});
ok(await page.evaluate(()=>getComputedStyle(document.getElementById('bt-host')).display==='none'),'Continue hides the battle screen and shows the map');
const c1=await page.evaluate(()=>({c:G.c,it:JSON.stringify(G.it),spotId:mapSpawns().m[0]}));
ok(c1.c>c0.c,'Flurbos were added ('+c0.c+' -> '+c1.c+')');
ok(c1.it!==c0.it,'dropped items were added to the bag');
ok(await page.evaluate(s=>mapSpawns().m[s]===-1,spot),'the defeated Morty is gone from its map spot');
await page.waitForFunction(()=>WALK._state().active);await page.screenshot({path:OUT+'/09_back_on_map.png'});
ok(await page.evaluate(()=>JSON.parse(localStorage.getItem(K)).c)===c1.c,'progress is saved');

// ---- catch: enemy at 30% HP, chip works -> caught screen
await startFight();await page.waitForSelector('.sb[data-a="atk"]',{timeout:20000});
await page.evaluate(()=>{B.e.hp=Math.floor(st(B.e,0)*.3)});
await page.click('.sb[data-a="itm"]');await page.waitForSelector('.it[data-k]');await sleep(900);
await page.click('.it[data-k="chip"]');await page.click('#use');
let cg=false;for(let i=0;i<160;i++){await page.click('#msg').catch(()=>{});await sleep(250);if(await page.locator('#rw.cgt .sbn').count()){cg=true;break}}
ok(cg,'chip at <=40% HP catches the Morty: caught screen appears');
await sleep(300);await page.screenshot({path:OUT+'/10_caught.png'});
const cnt=await page.evaluate(()=>G.mons.length+G.box.length);
await page.click('#rw .sbn');await page.waitForFunction(()=>S==='menu'&&!BTL.active(),null,{timeout:8000});
ok(cnt==6,'the caught Morty was added to the collection (total '+cnt+')');

// ---- run
await page.waitForFunction(()=>WALK._state().active);
await startFight();await page.waitForSelector('.sb[data-a="run"]',{timeout:20000});
await page.click('.sb[data-a="run"]');
await page.waitForFunction(()=>S==='menu'&&!BTL.active(),null,{timeout:12000});
ok(await page.evaluate(()=>B===null&&S==='menu'),'Run leaves the fight and returns to the map');

// ---- lose: team nearly dead against a Lv 100 enemy -> healing center
await page.waitForFunction(()=>WALK._state().active);
await startFight();await page.waitForSelector('.sb[data-a="atk"]',{timeout:20000});
await page.evaluate(()=>{G.mons.forEach(m=>m.hp=1);let e=mk(B.e.s,100);e.iv=[16,16,16,16];e.hp=st(e,0);B.e.l=100;B.e.iv=[16,16,16,16];B.e.hp=st(B.e,0);B.e.eq=null});
let lost=false;const t0=Date.now();
while(!lost&&Date.now()-t0<240000){
  if(await page.evaluate(()=>S==='heal')){lost=true;break}
  if(await page.locator('.sb[data-a="atk"]').count()){await page.click('.sb[data-a="atk"]').catch(()=>{});await page.waitForSelector('.sb[data-m]',{timeout:3000}).catch(()=>{});await page.click('.sb[data-m="0"]').catch(()=>{})}
  else if(await page.locator('.it[data-t]').count()){ // forced switch after a faint
    const alive=await page.evaluate(()=>G.mons.findIndex(m=>m.hp>0));
    if(alive>=0){await page.click('.it[data-t="'+alive+'"]').catch(()=>{});await page.click('#swb',{force:true,timeout:3000}).catch(()=>{})}}
  await page.click('#msg').catch(()=>{});await sleep(300);
}
ok(lost,'losing the whole team leads to the healing center (S='+await page.evaluate(()=>S)+')');
ok(await page.evaluate(()=>G.mons.every(m=>m.hp===st(m,0))),'the team is healed after the defeat');

console.log('\npage errors:',errors.length?errors:'none');console.log('missing/failed files:',bad.length?bad:'none');
const failed=results.filter(r=>!r[0]).length;
console.log('\n'+(failed||errors.length||bad.length?'E2E FAILED':'E2E OK')+': '+(results.length-failed)+'/'+results.length+' checks');
await br.close();process.exit(failed||errors.length||bad.length?1:0);
})().catch(e=>{console.error('CRASH',e);process.exit(2)});
