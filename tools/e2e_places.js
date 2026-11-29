// End-to-end test of the places: Shop, Healing Center, Morty Lab, Portal (real Chromium, real clicks).
// Usage: node tools/e2e_places.js <package dir>      (needs Playwright + Chromium). Works with any version of the package, so a new shop.js / heal.js / lab.js / portal.js can be checked against it.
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
page.on('dialog',d=>d.accept());
page.on('pageerror',e=>errors.push('pageerror: '+e.message));
page.on('console',m=>{if(m.type()==='error'&&!/fonts\.g|ERR_|Failed to load resource/.test(m.text()))errors.push('console: '+m.text())});
await page.route(/^https?:\/\//,r=>r.abort());
await page.goto('file://'+PKG+'/index.html',{waitUntil:'domcontentloaded'});
await page.waitForFunction(()=>typeof R==='function'&&typeof WALK==='object');
// 3 hurt Mortys in the team, one hurt Morty in the storage room, 500 Flurbos
const setup=(extra)=>page.evaluate((extra)=>{G.mons=[0,1,2].map(i=>{let m=mk(i,50);m.iv=[16,16,16,16];m.hp=Math.floor(st(m,0)/3);return m});
  G.box=[mk(6,20)];G.box[0].hp=1;G.dk=null;G.ad=0;G.nid=1;G.user='Tester';G.pl={l:30,xp:0};G.c=500;G.sk=3;G.it=Object.assign({potion:3,chip:3,great:0,sens:0,pure:0,seed:0},extra||{});
  assignIds(G);mapReset();B=null;N='';SEL=-1;WALK.reset();S='menu';R()},extra);
const click=async(sel)=>{await page.click(sel,{timeout:4000});await sleep(260)};     // the page delays every click by 100 ms (button flash)
const scr=()=>page.evaluate(()=>S);
const has=sel=>page.locator(sel).count().then(n=>n>0);
const back=()=>click('button.s:text-is("Back")');
const placed=ids=>page.evaluate(ids=>ids.map(i=>{let s=document.getElementById(i).style;return !!(s.left&&s.top&&s.width&&s.height)}),ids);
const resizeCheck=async(id)=>{await page.setViewportSize({width:860,height:430});await sleep(400);const a=await page.evaluate(id=>document.getElementById(id).style.left,id);
  await page.setViewportSize({width:430,height:860});await sleep(400);const b=await page.evaluate(id=>document.getElementById(id).style.left,id);return a&&b&&a!==b};

// ================= SHOP =================
console.log('SHOP');
await setup();await page.evaluate(()=>view('shopfront'));await sleep(250);
ok((await placed(['sf1','sf2','sf3'])).every(Boolean),'shop front: buttons are placed on the picture');
ok(await resizeCheck('sf1'),'shop front: buttons follow a window resize');
await click('#sf1');ok(await scr()==='shop','Items button opens the item list');
const price=await page.evaluate(()=>SHOP.find(x=>x.k==='potion').p);
await click('button[onclick="pick(\'potion\')"]');ok(await has('.it.sel')&&await has('.buyb'),'tapping an item selects it and shows Buy');
await click('button[onclick="pick(\'potion\')"]');ok(!await has('.it.sel'),'tapping the selected item again deselects it');
await click('button[onclick="pick(\'potion\')"]');await click('.buyb');
let r=await page.evaluate(()=>({c:G.c,p:G.it.potion,n:N,sm:document.querySelector('#a').textContent}));
ok(r.p===4&&r.c===500-price&&/You bought/.test(r.sm),'Buy takes the price and adds the item (potions '+r.p+', Flurbos '+r.c+', price '+price+')');
await page.evaluate(()=>{G.c=0;R()});await click('.buyb');
r=await page.evaluate(()=>({c:G.c,p:G.it.potion,sm:document.querySelector('#a').textContent}));
ok(r.p===4&&r.c===0&&/Not enough Flurbos/.test(r.sm),'Buy without money is refused with a message');
await page.evaluate(()=>{view('menu');view('shop')});await sleep(200);
ok(!await has('.it.sel')&&!/Not enough|You bought/.test(await page.evaluate(()=>document.querySelector('#a').textContent)),'the selection and the message are reset when the shop is opened again');
await back();ok(await scr()==='shopfront','Back from the item list returns to the counter');
await click('#sf2');ok(await scr()==='avatars','Customize opens the customize screen');
await back();ok(await scr()==='shopfront','Back from Customize returns to the counter');
await click('#sf3');ok(await scr()==='menu','red arrow on the counter returns to the map');

// ================= HEALING CENTER =================
console.log('HEALING CENTER');
await setup();await page.evaluate(()=>view('heal'));await sleep(250);
ok((await placed(['hh','hx'])).every(Boolean),'heal: buttons are placed on the picture');
ok(await resizeCheck('hh'),'heal: buttons follow a window resize');
await click('#hx');ok(await scr()==='menu','red arrow returns to the map without healing');
ok(await page.evaluate(()=>G.mons[0].hp<st(G.mons[0],0)),'leaving without Heal healed nobody');
await page.evaluate(()=>view('heal'));await sleep(250);await click('#hh');
await page.waitForSelector('#hd',{timeout:5000});
let hl=await page.evaluate(()=>({team:G.mons.every(m=>m.hp===st(m,0)),box:G.box.every(m=>m.hp===st(m,0)),sk:G.sk}));
ok(hl.team&&hl.box&&hl.sk===0,'Heal restores the team and the storage room and clears the streak ('+JSON.stringify(hl)+')');
await click('#hd');ok(await scr()==='menu','Done returns to the map');
await page.evaluate(()=>{if(typeof healAfterLoss==='function')healAfterLoss();else{S='heal';HPH=2;HB=0;WALK.arrive('heal')}R()});await sleep(300);   // what run() does after a lost fight (before v43 it set the variables itself)
ok(await scr()==='heal'&&await has('#hd'),'after a lost fight you wake up on the Done picture');
await click('#hd');ok(await scr()==='menu','Done returns to the map after a lost fight');
await page.evaluate(()=>{view('heal')});await sleep(250);
ok(await has('#hh'),'opening the healing center normally starts on the question again');

// ================= MORTY LAB =================
console.log('MORTY LAB');
await setup();await page.evaluate(()=>view('lab'));await sleep(250);
ok((await placed(['lb1','lb2'])).every(Boolean),'lab: buttons are placed on the picture');
ok(await resizeCheck('lb1'),'lab: buttons follow a window resize');
await click('#lb1');ok(await has('button[onclick^="lbsel("]'),'Select a Morty lists the team');
await back();ok(await has('#lb1'),'Back from the list returns to the lab picture');
await click('#lb1');await click('button[onclick^="lbsel("]');
const eqn=()=>page.evaluate(()=>mvs(G.mons[0]).length);
ok(await has('button[onclick^="eqm(0,"]')&&await eqn()===4,'choosing a Morty shows its moves (4 equipped)');
await click('button.mvb:not(:has-text("✔"))');
ok(await eqn()===4&&/Only 4 moves/.test(await page.evaluate(()=>document.querySelector('#a').textContent)),'a fifth move is refused with a note');
await click('button.mvb:has-text("✔")');ok(await eqn()===3,'tapping an equipped move unequips it');
await click('button.mvb:not(:has-text("✔"))');ok(await eqn()===4,'tapping a free move equips it');
await click('button.mvb:not(:has-text("✔"))');          // refused again, leaves a note
await click('button.s:text-is("Use latest 4 moves")');
ok(await eqn()===4&&!/Only 4 moves/.test(await page.evaluate(()=>document.querySelector('#a').textContent)),'Use latest 4 moves resets the choice and clears the note');
await click('button.mvb:not(:has-text("✔"))');          // leave a note behind
await back();ok(await has('button[onclick^="lbsel("]'),'Back from the moves returns to the list of Mortys');
await page.evaluate(()=>{view('menu');view('lab')});await sleep(250);
ok(await has('#lb1'),'opening the lab again starts on the picture');
await click('#lb1');await click('button[onclick^="lbsel("]');
ok(!/Only 4 moves/.test(await page.evaluate(()=>document.querySelector('#a').textContent)),'the old note is gone when the lab is opened again');
await page.evaluate(()=>view('lab'));await sleep(250);await click('#lb2');ok(await scr()==='menu','red arrow on the lab picture returns to the map');

// ================= PORTAL =================
console.log('PORTAL');
await setup();await page.evaluate(()=>view('portal'));await sleep(250);
const nd=await page.evaluate(()=>DIM.length);
ok(await page.locator('button[onclick^="tp("]').count()===nd,'portal lists every dimension ('+nd+')');
await click('button[onclick="tp(1)"]');
r=await page.evaluate(()=>({d:G.dim,s:S,n:N}));
ok(r.d===1&&r.s==='menu'&&/portal/.test(r.n),'a dimension you can enter is entered ('+r.n+')');
await page.evaluate(()=>{G.pl.l=1;view('portal')});await sleep(250);
const gate=await page.evaluate(()=>DIM.findIndex((d,i)=>i!==G.dim&&d[2]>G.pl.l));
await click(`button[onclick="tp(${gate})"]`);
r=await page.evaluate(()=>({d:G.dim,s:S,n:N}));
ok(r.d===1&&r.s==='portal'&&/unlocks at player level/.test(r.n),'a locked dimension is refused with a message ('+r.n+')');
await page.evaluate(()=>{G.pl.l=30;R()});await sleep(150);
await click('button[onclick="tp(1)"]');ok(/already here/.test(await page.evaluate(()=>N)),'choosing the current dimension says you are already there');

console.log('\npage errors:',errors.length?errors:'none');
console.log('\n'+(fails||errors.length?'PLACES E2E FAILED':'PLACES E2E OK')+': '+(total-fails)+'/'+total+' checks');
await br.close();process.exit(fails||errors.length?1:0);
})().catch(e=>{console.error('CRASH',e);process.exit(2)});
