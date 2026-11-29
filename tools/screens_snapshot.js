// Screen snapshot: renders every screen with a fixed test state and prints one hash per screen. Used to prove a refactor did not change what the player sees.
// Usage: node tools/screens_snapshot.js <package dir>   (needs Playwright + Chromium). Compare: node tools/screens_snapshot.js . | diff - tests/screens_baseline.txt
const {chromium}=require('playwright');const path=require('path'),crypto=require('crypto');
const PKG=path.resolve(process.argv[2]);
(async()=>{
const br=await chromium.launch();const ctx=await br.newContext({viewport:{width:430,height:860},hasTouch:true});const page=await ctx.newPage();
const errors=[];page.on('pageerror',e=>errors.push(e.message));
await page.route(/^https?:\/\//,r=>r.abort());
await page.goto('file://'+PKG+'/index.html',{waitUntil:'domcontentloaded'});
await page.waitForFunction(()=>typeof R==='function'&&typeof WALK==='object');
const shot=async(label)=>{await new Promise(r=>setTimeout(r,150));const r=await page.evaluate(()=>({h:document.getElementById('a').innerHTML,w:getComputedStyle(document.getElementById('walk')).display,bt:document.getElementById('bt-host').style.display}));
 console.log(label.padEnd(34),crypto.createHash('md5').update(r.h).digest('hex').slice(0,10),'len',String(r.h.length).padStart(6),'walk',r.w,'bt',r.bt)};
const setup=(mons)=>page.evaluate((mons)=>{G.mons=mons?[0,1,2,3,4].map(i=>{let m=mk(i,50);m.iv=[16,16,16,16];m.hp=st(m,0)-i*7;return m}):[];G.box=mons?[mk(6,20),mk(7,30)]:[];G.box.forEach(m=>{m.iv=[10,11,12,13];m.hp=st(m,0)});G.user='Tester';G.pl={l:30,xp:40};G.c=777;G.dim=0;G.it={potion:2,chip:3,great:1,sens:0,pure:1,seed:2};mapReset();B=null;N='';SEL=-1;WALK.reset();assignIds(G)},mons);
const go=(s,pre)=>page.evaluate(([s,pre])=>{if(pre)eval(pre);view(s)},[s,pre||'']);
for(const mons of [true,false]){
  await setup(mons);console.log('--- mons:',mons);
  for(const [s,pre] of [['menu'],['items'],['nothing'],['avatars'],['shop'],['myteam'],['storage'],['storage','SEL=0'],['lab'],['lab','1'],['portal'],['heal'],['title'],['signup'],['settings'],['mba'],['shopfront'],['stohub'],['decks'],['nonexistent']]){
    await setup(mons);await go(s,pre&&pre!='1'?pre:(pre=='1'?'LBP=1':''));await shot(s+(pre?'('+pre+')':''));
  }
  // lab states, shop selection, evolution, device panel
  await setup(mons);await page.evaluate(()=>{view('lab');lbsel(0)});await shot('lab LBP=2');
  await setup(mons);await page.evaluate(()=>{view('shop');pick('chip')});await shot('shop pick chip');
  await setup(mons);await page.evaluate(()=>{view('storage');evo(1)});await shot('storage evolve');
  await setup(mons);await page.evaluate(()=>{view('menu');devopen()});await shot('menu + device panel');
  await setup(mons);await page.evaluate(()=>{view('myteam');});await shot('myteam');
  await setup(mons);await page.evaluate(()=>{S='menu';N='hello';R()});await shot('menu with N');
}
console.log('errors:',errors.length?errors:'none');await br.close();
})().catch(e=>{console.error('CRASH',e.message);process.exit(2)});
