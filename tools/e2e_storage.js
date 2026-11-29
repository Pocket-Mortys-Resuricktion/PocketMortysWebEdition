// End-to-end test of the Storage module (real Chromium): hub buttons, team / storage room actions, Level Up Seed, Evolve Mortys, decks, My Team, resize.
// Usage: node tools/e2e_storage.js <package dir>      (needs Playwright + Chromium). Works with any version of the package, so a new storage.js can be checked against it.
const {chromium}=require('playwright');
const path=require('path');
const PKG=path.resolve(process.argv[2]||'.');
const errors=[];let fails=0,total=0;
const ok=(c,m)=>{total++;if(!c)fails++;console.log((c?'  ok   ':'  FAIL ')+m)};
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{
const br=await chromium.launch();
const ctx=await br.newContext({viewport:{width:430,height:860},hasTouch:true});
const page=await ctx.newPage();
page.on('dialog',d=>d.accept());               // Evolve asks for a confirmation
page.on('pageerror',e=>errors.push('pageerror: '+e.message));
page.on('console',m=>{if(m.type()==='error'&&!/fonts\.g|ERR_|Failed to load resource/.test(m.text()))errors.push('console: '+m.text())});
await page.route(/^https?:\/\//,r=>r.abort());
await page.goto('file://'+PKG+'/index.html',{waitUntil:'domcontentloaded'});
await page.waitForFunction(()=>typeof R==='function'&&typeof WALK==='object');
// 4 team Mortys + 4 Rabbit Mortys (they evolve in a group of 4) + 1 other in the storage room, 2 Level Up Seeds
const setup=()=>page.evaluate(()=>{G.mons=[0,1,2,3].map(i=>{let m=mk(i,50);m.iv=[16,16,16,16];m.hp=st(m,0);return m});
  G.box=[mk(24,10),mk(24,10),mk(24,10),mk(24,10),mk(6,20)];G.dk=null;G.ad=0;G.nid=1;G.user='Tester';G.pl={l:30,xp:0};G.c=100;G.it.seed=2;
  assignIds(G);mapReset();B=null;N='';SEL=-1;WALK.reset();S='menu';R()});
const click=async(sel)=>{await page.click(sel,{timeout:4000});await sleep(260)};          // the page delays every click by 100 ms (button flash)
const scr=()=>page.evaluate(()=>S);
const species=()=>page.evaluate(()=>({team:G.mons.map(m=>m.s),box:G.box.map(m=>m.s)}));
const has=sel=>page.locator(sel).count().then(n=>n>0);

// ---- hub
await setup();await page.evaluate(()=>view('stohub'));await sleep(200);
ok(await scr()==='stohub','hub screen opens');
const pos=await page.evaluate(()=>['st1','st2','st3'].map(i=>{let s=document.getElementById(i).style;return s.left&&s.top&&s.width&&s.height}));
ok(pos.every(Boolean),'hub buttons are placed on the picture');
await page.setViewportSize({width:860,height:430});await sleep(400);
const pos2=await page.evaluate(()=>document.getElementById('st1').style.left);
await page.setViewportSize({width:430,height:860});await sleep(400);
const pos3=await page.evaluate(()=>document.getElementById('st1').style.left);
ok(pos2&&pos3&&pos2!==pos3,'hub buttons follow a window resize ('+pos2+' -> '+pos3+')');
await click('#st1');ok(await scr()==='decks','Storage button opens the decks screen');
await click('#dkfb [data-a="bk"]');ok(await scr()==='stohub','red arrow on decks goes back to the hub');
await click('#st2');ok(await scr()==='storage'&&await has('button[onclick^="evpick("]'),'Combine opens the evolve list');
await click('button[onclick="evb()"]');ok(await scr()==='stohub','Back from the evolve list returns to the hub');
await click('#st3');ok(await scr()==='menu','red arrow on the hub returns to the map');

// ---- team / storage room
await setup();await page.evaluate(()=>view('storage'));await sleep(150);
let s0=await species();
await click('button[onclick="toBox(0)"]');let s1=await species();
ok(s1.team.length===3&&s1.box.length===6&&s1.box.includes(0),'Send to storage moves the Morty to the storage room');
await click('button[onclick="toTeam(5)"]');let s2=await species();
ok(s2.team.length===4&&s2.box.length===5,'Add to team moves a Morty back');
await click('button[onclick="up(2)"]');let s3=await species();
ok(s3.team[0]===s2.team[2],'Make lead puts the chosen Morty first');
await page.evaluate(()=>{G.mons.push(mk(30,20));G.mons[4].iv=[5,5,5,5];assignIds(G);R()});
await click('button[onclick="SEL=4;R()"]');ok(await has('button[onclick^="swp("]'),'Replace a team Morty offers the swap buttons');
const before=await species();await click('button[onclick="swp(1)"]');let s4=await species();
ok(s4.team[1]===before.box[4]&&s4.box.includes(before.team[1]),'swap exchanges the team Morty and the stored one');
// level up seed
await setup();await page.evaluate(()=>view('storage'));await sleep(150);
await click('button[onclick="seed(\'m\',0)"]');
const sd=await page.evaluate(()=>({l:G.mons[0].l,seeds:G.it.seed,n:N}));
ok(sd.l===51&&sd.seeds===1&&/Level Up Seed/.test(sd.n),'Level Up Seed raises the Morty and is used up (Lv '+sd.l+', seeds '+sd.seeds+')');

// ---- evolution
await setup();await page.evaluate(()=>{view('storage');evo(1)});await sleep(150);
await click('button[onclick^="evpick("]');
ok(await has('button[onclick^="evtog("]'),'choosing the Morty to evolve shows the Mortys to use up');
for(let i=0;i<3;i++){const b=page.locator('button[onclick^="evtog("]').nth(i);await b.click();await sleep(260)}
await click('button[onclick="evgo()"]');
const ev=await page.evaluate(()=>{const a=G.mons.concat(G.box);return{rabbits:a.filter(m=>m.s===24).length,evil:a.filter(m=>m.s===25).length,total:a.length}});
ok(ev.rabbits===0&&ev.evil===1&&ev.total===6,'4 Rabbit Mortys became 1 Evil Rabbit Morty ('+JSON.stringify(ev)+')');
// the evolve screen is left on every view()
await setup();await page.evaluate(()=>{view('storage');evo(1)});await sleep(100);await page.evaluate(()=>{view('menu');view('storage')});await sleep(100);
ok(await has('button[onclick="toBox(0)"]'),'leaving the evolve list resets it (storage opens normally again)');

// ---- decks
const BOXMAX=await page.evaluate(()=>BOXMAX);
await setup();await page.evaluate(()=>view('decks'));await sleep(250);
ok(await page.evaluate(()=>document.querySelectorAll('.dr').length)===9,'decks screen shows 9 decks');
ok(await page.evaluate(()=>document.querySelector('.dr.sel .dtab b').textContent)==='A','the active deck A is selected when the screen opens');
await click('.dr:nth-child(2)');ok(await page.evaluate(()=>document.querySelector('.dr.sel .dtab b').textContent)==='B','tapping a deck selects it');
await page.evaluate(()=>view('stohub'));await page.evaluate(()=>view('decks'));await sleep(250);
ok(await page.evaluate(()=>document.querySelector('.dr.sel .dtab b').textContent)==='A','coming back to the decks starts on the active deck again');
await click('.dr:nth-child(2)');await click('#dkfb [data-a="ed"]');await sleep(1100);
ok(await has('.lst .it[data-id]'),'Edit opens the Edit deck screen (rows of Mortys)');
ok(await page.locator('.lst .it[data-id]').count()===9,'Owned lists the whole collection (9 Mortys) while deck B is empty');
ok((await page.locator('#sl').textContent())==='9/'+BOXMAX,'the Slots counter shows 9/'+BOXMAX);
await page.fill('#tq','Rabbit');await sleep(200);
const nRab=await page.locator('.lst .it[data-id]').count();ok(nRab>0&&nRab<9,'search narrows the list ('+nRab+' match "Rabbit")');
await click('[data-a="clr"]');ok(await page.locator('.lst .it[data-id]').count()===9,'Clear resets search and filters');
await click('[data-a="filt"]');await click('.chp[data-v="common"]');const nCom=await page.locator('.lst .it[data-id]').count();ok(nCom>0,'rarity filter keeps only Common ('+nCom+')');
await click('[data-a="clr"]');
await page.locator('.lst .it[data-id]').first().click();await sleep(200);
ok(await page.locator('#fb [data-a="add"]:not(.dis)').count()===1,'selecting a Morty enables Add');
await click('#fb [data-a="add"]');
const dk=await page.evaluate(()=>G.dk[1].filter(x=>x!=null).length);ok(dk===1,'a Morty was added to deck B');
// Release: a Morty that is in no deck, with a confirmation
const relId=await page.evaluate(()=>G.box[0].id);
await page.locator('.lst .it[data-id="'+relId+'"]').click();await sleep(200);
ok((await page.locator('#fb [data-a="rem"]').textContent()).includes('Release'),'a Morty outside the deck offers Release');
await click('#fb [data-a="rem"]');ok(await has('[data-a="relyes"]'),'Release asks for confirmation');
await click('[data-a="relno"]');ok(await page.evaluate(id=>!!deckMon(G,id),relId),'No keeps the Morty');
await click('#fb [data-a="rem"]');await click('[data-a="relyes"]');
ok(await page.evaluate(id=>!deckMon(G,id)&&collCount(G)===8,relId),'Release removes the Morty from the collection');
ok((await page.locator('#sl').textContent())==='8/'+BOXMAX,'the counter follows (8/'+BOXMAX+')');
await click('#fb [data-a="back"]');await sleep(1100);
ok(await has('#dkfb [data-a="wd"]'),'the red arrow returns to the deck list');
await click('.dr:nth-child(2)');
await click('#dkfb [data-a="wd"]');
const wd=await page.evaluate(()=>({ad:G.ad,team:G.mons.length}));
ok(wd.ad===1&&wd.team===1,'Withdraw makes deck B the party (active deck '+wd.ad+', team '+wd.team+')');
// the collection limit
await setup();await page.evaluate(()=>{G.box=Array.from({length:BOXMAX-G.mons.length},()=>mk(0,5));assignIds(G);view('decks')});await sleep(250);
await click('.dr:nth-child(2)');await click('#dkfb [data-a="ed"]');await sleep(1100);
ok((await page.locator('#sl').textContent())===BOXMAX+'/'+BOXMAX,'a full collection shows '+BOXMAX+'/'+BOXMAX);
ok(await page.locator('.lst .it[data-id]').count()===BOXMAX,'all '+BOXMAX+' Mortys are listed');

// ---- My Team
await setup();await page.evaluate(()=>view('myteam'));await sleep(250);
ok(await page.locator('.tm').count()===4,'My Team lists the 4 Mortys');
await page.locator('.tm').first().click();await sleep(300);
ok(await page.locator('.tm.open').count()===1,'tapping a card shows its IVs');
await page.evaluate(()=>{view('myteam')});await sleep(250);
const order0=await species();
const bb=await page.locator('.tm').nth(0).boundingBox(),b2=await page.locator('.tm').nth(2).boundingBox();
await page.mouse.move(bb.x+bb.width/2,bb.y+20);await page.mouse.down();
for(let i=1;i<=14;i++){await page.mouse.move(bb.x+bb.width/2,bb.y+20+(b2.y-bb.y+b2.height/2)*i/14);await sleep(40)}
await sleep(200);await page.mouse.up();await sleep(500);
const order1=await species();
ok(order1.team[0]!==order0.team[0]&&order1.team.length===4,'dragging a card changes the team order ('+order0.team+' -> '+order1.team+')');

// ---- the device panel opens My Team and its Back returns to the panel
await setup();await page.evaluate(()=>{S='menu';R();devopen()});await sleep(300);
await page.evaluate(()=>dvgo('myteam'));await sleep(250);ok(await scr()==='myteam','device panel > Your Mortys opens My Team');
await click('button[onclick="view(\'menu\')"]');ok(await scr()==='menu'&&await page.evaluate(()=>devIsOpen()),'Back from My Team returns to the device panel');

console.log('\npage errors:',errors.length?errors:'none');
console.log('\n'+(fails||errors.length?'STORAGE E2E FAILED':'STORAGE E2E OK')+': '+(total-fails)+'/'+total+' checks');
await br.close();process.exit(fails||errors.length?1:0);
})().catch(e=>{console.error('CRASH',e);process.exit(2)});
