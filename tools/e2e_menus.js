// End-to-end test of the menus: title and account screen, device panel, Items, Settings (reset), Mortys & Attacks (real Chromium, real clicks).
// Usage: node tools/e2e_menus.js <package dir>      (needs Playwright + Chromium). Works with any version of the package, so a new title.js / device.js / settings.js / mba.js can be checked against it.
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
const boot=async()=>{await page.goto('file://'+PKG+'/index.html',{waitUntil:'domcontentloaded'});await page.waitForFunction(()=>typeof R==='function'&&typeof WALK==='object');await sleep(200)};
const click=async(sel)=>{await page.click(sel,{timeout:4000});await sleep(300)};       // the page delays every click by 100 ms (button flash)
const scr=()=>page.evaluate(()=>S);
const devOpen=()=>page.evaluate(()=>typeof devIsOpen==='function'?devIsOpen():DEV===1);   // the panel state is private to device.js in v45, a global before
const has=sel=>page.locator(sel).count().then(n=>n>0);
const text=sel=>page.evaluate(sel=>document.querySelector(sel)?document.querySelector(sel).innerText:'',sel);
const placed=ids=>page.evaluate(ids=>ids.map(i=>{let s=document.getElementById(i).style;return !!(s.left&&s.top&&s.width&&s.height)}),ids);
const resizeCheck=async(id)=>{await page.setViewportSize({width:860,height:430});await sleep(400);const a=await page.evaluate(id=>document.getElementById(id).style.left,id);
  await page.setViewportSize({width:430,height:860});await sleep(400);const b=await page.evaluate(id=>document.getElementById(id).style.left,id);return a&&b&&a!==b};
const team=()=>page.evaluate(()=>{G.mons=[0,1,2].map(i=>{let m=mk(i,50);m.iv=[16,16,16,16];m.hp=st(m,0);return m});G.box=[];G.user='Tester';G.pl={l:30,xp:0};G.c=100;G.dim=0;
  G.it={potion:3,chip:0,great:0,sens:0,pure:0,seed:1};assignIds(G);if(typeof mapReset==='function')mapReset();B=null;N='';SEL=-1;WALK.reset();S='menu';R()});

// ================= TITLE + ACCOUNT (a brand new player) =================
console.log('TITLE AND ACCOUNT');
await boot();await page.evaluate(()=>localStorage.clear());await boot();
ok(await scr()==='title','a new player starts on the title screen');
ok((await placed(['tpl'])).every(Boolean),'title: the Play button is placed on the picture');
ok(await resizeCheck('tpl'),'title: the Play button follows a window resize');
await click('#tpl');ok(await scr()==='signup','Play opens the account screen for a new player');
ok((await placed(['suin','suplay','subk'])).every(Boolean),'account: field and buttons are placed on the picture');
ok(await resizeCheck('suin'),'account: they follow a window resize');
await page.fill('#suin','a b!c');await page.dispatchEvent('#suin','input');
ok(await page.inputValue('#suin')==='abc','typing strips characters that are not allowed ("a b!c" -> "abc")');
await page.fill('#suin','');await page.dispatchEvent('#suin','input');await click('#suplay');
ok(await scr()==='signup'&&(await text('#suerr')).trim().length>0,'Play without a name is refused with a message ('+(await text('#suerr')).trim()+')');
await click('#subk');ok(await scr()==='title','the back arrow returns to the title');
await click('#tpl');await page.fill('#suin','Rick_C137');await page.dispatchEvent('#suin','input');await click('#suplay');
await page.waitForFunction(()=>S==='menu',null,{timeout:5000}).catch(()=>0);
ok(await scr()==='menu'&&await page.evaluate(()=>G.user==='Rick_C137'&&G.mons.length===1&&G.mons[0].hp===st(G.mons[0],0)),'a valid name creates the account, gives the first Morty and opens the map');
await page.evaluate(()=>{G.mons=[];S='menu';R()});await sleep(250);
ok(/Start game/i.test(await text('#a')),'a player with no Morty sees the welcome text with Start game');
await page.click('button[onclick="begin()"]');await sleep(300);
ok(await page.evaluate(()=>G.mons.length===1&&G.mons[0].hp===st(G.mons[0],0))&&!/Start game/i.test(await text('#a')),'Start game gives the first Morty');
await boot();ok(await page.evaluate(()=>G.user==='Rick_C137'&&G.mons.length===1),'the account and the Morty are still there after a reload');
await click('#tpl');ok(await scr()==='menu','Play on the title goes straight to the map for an existing player');

// ================= DEVICE PANEL + ITEMS =================
console.log('DEVICE PANEL AND ITEMS');
await boot();await team();
await click('.pdev');ok(await devOpen()&&await has('.dvp'),'the device button opens the panel');
await page.mouse.click(4,4);await sleep(300);ok(!await has('.dvp')&&!await devOpen(),'tapping outside the panel closes it');
await click('.pdev');await click('.dvh');ok(!await has('.dvp'),'the red trapezoid closes the panel');
await click('.pdev');await click('button.dvb[onclick="dvgo(\'items\')"]');ok(await scr()==='items','Items opens the item list');
const names=await page.evaluate(()=>({have:SHOP.filter(x=>G.it[x.k]>0).map(x=>x.n),none:SHOP.filter(x=>!(G.it[x.k]>0)).map(x=>x.n)}));
const it=await text('#a');
ok(names.have.length>0&&names.have.every(n=>it.includes(n))&&names.none.every(n=>!it.includes(n)),'the list shows only the items you carry ('+names.have.join(', ')+')');
await click('button.s:text-is("Back")');ok(await scr()==='menu'&&await has('.dvp'),'Back from Items returns to the device panel');
await click('button.dvb[onclick="dvgo(\'myteam\')"]');ok(await scr()==='myteam','Your Mortys opens My Team');
await click('button.s:text-is("Back")');ok(await scr()==='menu'&&await has('.dvp'),'Back from My Team returns to the device panel');
await click('button.dvb[onclick="dvmsg()"]');ok(/nothing added yet/i.test(await text('.dvp')),'a not-yet-available button shows "nothing added yet"');
await click('.dvh');ok(await has('.dvp')&&!/nothing added yet/i.test(await text('.dvp')),'the first close only dismisses the message');
await click('.dvh');ok(!await has('.dvp'),'the second close closes the panel');

// ================= SETTINGS =================
console.log('SETTINGS');
await click('.pdev');await click('button.dvb[onclick="dvset()"]');ok(await scr()==='settings'&&/Tester/.test(await text('#a')),'the gear opens Settings with the account name');
await click('button.s:text-is("Back")');ok(await scr()==='menu'&&await has('.dvp'),'Back from Settings returns to the device panel');
await click('.dvh');
await click('.pdev');await click('button.dvb[onclick="dvset()"]');
await click('button.danger');ok(/Reset progress\?/.test(await text('#a')),'Reset progress asks for confirmation');
await click('button:text-is("Cancel")');ok(!/Reset progress\?/.test(await text('#a'))&&await page.evaluate(()=>G.mons.length===3),'Cancel keeps everything');
await click('button.danger');await click('button.danger');
ok(/deleted successfully/.test(await text('#a'))&&await page.evaluate(()=>G.mons.length===0&&!G.user),'Yes, delete everything wipes the account and says so');
await click('button.s:text-is("Back")');ok(await scr()==='signup','after a reset Back leads to the account screen');
await boot();ok(await page.evaluate(()=>!G.user&&G.mons.length===0),'the wipe is saved (still empty after a reload)');

// ================= MORTYS & ATTACKS =================
console.log('MORTYS AND ATTACKS');
await team();await click('.pdev');await click('button.dvb[onclick*="dvgo(\'mba\')"]');
ok(await scr()==='mba'&&/of \d+ Mortys/.test(await text('#mbc')),'the device panel opens Mortys & Attacks (Mortys tab: '+(await text('#mbc')).trim()+')');
const all=+(await text('#mbc')).match(/of (\d+)/)[1];
const first=await page.evaluate(()=>SP[SP.length-1].n);          // a full, distinctive name (many names start with "Morty")
await page.fill('input.sq',first);await page.dispatchEvent('input.sq','input');await sleep(300);
const found=+(await text('#mbc')).match(/^(\d+)/)[1];
ok(found>=1&&found<all,'searching narrows the list ('+found+' of '+all+')');
await page.fill('input.sq','');await page.dispatchEvent('input.sq','input');await sleep(200);
await click('button.mbf:text-is("Rare")');const rare=+(await text('#mbc')).match(/^(\d+)/)[1];
ok(rare>0&&rare<all&&await has('button.mbf.on:text-is("Rare")'),'the Rare filter shows only rare Mortys ('+rare+')');
await click('button.mbf:text-is("All")');
await page.locator('.row').first().click();await sleep(200);
ok(await page.evaluate(()=>document.querySelector('.row').nextElementSibling.style.display==='block'),'tapping a Morty opens its move list');
ok(await page.evaluate(()=>!document.querySelector('input[oninput^="mbLv"]')),'the level slider is gone');
ok(await page.evaluate(()=>{const r=document.querySelector('.row');const b=[...r.querySelectorAll('small')].pop().textContent.match(/(\d+)\s*·|Spd (\d+)/g);const v=[...r.querySelectorAll('small')].pop().textContent.match(/\d+/g).map(Number);return +r.querySelector('.mbsum').textContent===v.reduce((a,c)=>a+c,0)}),'the sum on the right equals the four base stats');
await click('button.s:text-is("Attacks")');ok(/of \d+ moves/.test(await text('#mbc')),'the Attacks tab lists moves ('+(await text('#mbc')).trim()+')');
await click('button.s:text-is("Attacks")');ok(/of \d+ moves/.test(await text('#mbc')),'the Attacks tab lists moves ('+(await text('#mbc')).trim()+')');
await click('button.mbf:text-is("Buff")');const buffs=+(await text('#mbc')).match(/^(\d+)/)[1];
ok(buffs>0&&await page.evaluate(()=>[...document.querySelectorAll('#mbl .mvx')].every(e=>e.classList.contains('mc-buff'))),'the Buff filter shows only buff moves ('+buffs+')');
await page.fill('input.sq','zzzzqqq');await page.dispatchEvent('input.sq','input');await sleep(250);
ok(/Nothing found/.test(await text('#mbl')),'a search with no match says "Nothing found"');
await click('button.s:text-is("Back")');ok(await scr()==='menu'&&await has('.dvp'),'Back from Mortys & Attacks returns to the device panel');
await click('button.dvb[onclick*="dvgo(\'mba\')"]');
ok(await page.inputValue('input.sq')==='','opening Mortys & Attacks again starts with an empty search');

console.log('\npage errors:',errors.length?errors:'none');
console.log('\n'+(fails||errors.length?'MENUS E2E FAILED':'MENUS E2E OK')+': '+(total-fails)+'/'+total+' checks');
await br.close();process.exit(fails||errors.length?1:0);
})().catch(e=>{console.error('CRASH',e);process.exit(2)});
