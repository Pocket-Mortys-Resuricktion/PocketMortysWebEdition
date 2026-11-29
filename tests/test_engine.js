/* ===== tests/test_engine.js: guards the game mechanics (shared/data.js + shared/engine.js). =====
   Run from the package folder:  node tests/test_engine.js
   No installs needed (plain Node, no DOM). Exit code 0 = all fine, 1 = something broke.
   Randomness is seeded, so a failure is repeatable. When you change a rule on purpose, update the expected value here. */
const fs=require('fs'),vm=require('vm'),path=require('path');
const dir=path.join(__dirname,'..','shared');
const src=fs.readFileSync(path.join(dir,'AttackInfo.js'),'utf8')+'\n'+fs.readFileSync(path.join(dir,'MortyInfo.js'),'utf8')+'\n'+fs.readFileSync(path.join(dir,'data.js'),'utf8')+'\n'+fs.readFileSync(path.join(dir,'engine.js'),'utf8');
const NAMES='SP MV DIM EVO ROAM CHANCE RAR SHOP HEAL STK SMAX CRB CRM PZC SKB SKN rnd mul crc raw band st ef mk tm dmg aca known mvs apl bmv fxs pw roll leadOf ev win hitS endS actMove actChip actItem actSwap healTeam useSeed evoAll evoHave evoCheck evoApply spawnEnemy endFight assignIds shopBuy teamToBox teamFromBox teamSwap teamLead moveToggle moveReset deckMon deckMons deckCount deckMin deckInit deckApply deckWithdraw deckSlot deckAdd deckClear deckDone BOXMAX collCount collFull deckRelease DKN DKL isDevName devAccount DEVC DEVPL emv enemyHit rollDrop DROPS DROPN DEFMV';
function load(seed){let s=seed>>>0;const c={console,Math:Object.create(Math)};c.Math.random=()=>{s=(Math.imul(s,1664525)+1013904223)>>>0;return s/4294967296};vm.createContext(c);vm.runInContext(src+'\nthis.X={'+NAMES.split(' ').join(',')+'}',c);return c.X}

let pass=0,fail=0,group='';
const T=(n)=>{group=n;console.log('\n'+n)};
function ok(c,msg){if(c){pass++}else{fail++;console.log('  FAIL ['+group+'] '+msg)}}
const eq=(a,b,msg)=>ok(JSON.stringify(a)===JSON.stringify(b),msg+' (got '+JSON.stringify(a)+', expected '+JSON.stringify(b)+')');
const run=g=>{let r,n=0;if(!g||typeof g.next!='function'){if(g)console.log('  note: action returned',g);return}do{r=g.next();if(++n>500)throw new Error('generator does not end')}while(!r.done)};
const team=(X,s,l,hp)=>{let m=X.mk(s,l);m.iv=[16,16,16,16];m.hp=hp==null?X.st(m,0):hp;return m};
const G0=(X,mons,extra)=>Object.assign({mons,box:[],dim:0,c:0,sk:0,it:{potion:3,chip:3,great:0,sens:0,pure:0,seed:0},pl:{l:1,xp:0}},extra||{});
const atk=m=>{m.eq=['Outburst'];return m}; // fights with one damaging move only, so "move 0" is always an attack
const battle=(e,spot)=>{let b={e,log:[],over:0,n:0,spot,events:[]};b.out=x=>b.events.push(x);return b};
const X=load(1);

T('data integrity');
X.SP.forEach((m,i)=>{
 ok(m.n&&m.r&&Array.isArray(m.ls)&&m.ls.length,'species '+i+' has name, rarity and move list');
 ok(X.RAR.includes(m.r),'species '+i+' ('+m.n+') has a known rarity: '+m.r);
 ok(m.a&&m.b&&m.a.length==4&&m.b.length==4,'species '+i+' ('+m.n+') has stat arrays a and b');
 m.ls.forEach(([lv,mv])=>{ok(X.MV[mv],'species '+i+' ('+m.n+') move "'+mv+'" exists in MV');ok(lv>=1,'learn level of "'+mv+'" >= 1')});
 ok(m.ls.some(x=>x[0]<=1),'species '+i+' ('+m.n+') knows a move at level 1');
});
Object.entries(X.MV).forEach(([n,m])=>{
 ok(['normal','rock','paper','scissors'].includes(m.t),'move "'+n+'" has a valid type');
 ok(m.ap>0,'move "'+n+'" has AP');
 (m.stg||[m]).forEach(q=>(q.fx||[]).forEach(f=>{ok(['self','selfdown','enemy','enemyup'].includes(f[0]),'"'+n+'" effect target is valid');ok(f[1].every(i=>i>=1&&i<=6),'"'+n+'" effect stat numbers are 1-6');ok(X.STK[f[2]]!=null,'"'+n+'" effect strength is valid')}));
});
Object.entries(X.EVO).forEach(([k,e])=>{ok(X.SP[k]&&X.SP[e.to],'evolution '+k+' -> '+e.to+' points at real species');ok(e.n>=2,'evolution '+k+' needs at least 2 Mortys')});
X.ROAM.forEach(q=>ok(X.SP[q.id],'roaming Morty id '+q.id+' exists'));
X.DIM.forEach((d,i)=>{ok(d[1].every(id=>X.SP[id]),'dimension '+i+' ('+d[0]+') spawn pool has real species');ok(d[4]&&d[4].mortys&&d[4].mortys.length,'dimension '+i+' has spawn spots')});
X.SHOP.forEach(s=>ok(s.k&&s.p>0,'shop item '+s.k+' has a price'));
eq(Object.values(X.CHANCE).reduce((a,b)=>a+b,0),100,'spawn chances add up to 100');

T('stats, IVs and levels');
{const s=0;
 ok(X.raw(s,0,5,16)==X.SP[s].a[0],'perfect IV at level 5 = table value a');
 ok(X.raw(s,0,100,16)==X.SP[s].b[0],'perfect IV at level 100 = table value b');
 ok(X.raw(s,0,100,1)<X.raw(s,0,100,16),'IV 1 is weaker than IV 16');
 ok(X.raw(s,1,50,16)>X.raw(s,1,10,16),'stats grow with level');
 const m=X.mk(s,20);ok(m.iv.length==4&&m.iv.slice(1).every(v=>v>=1&&v<=16),'mk rolls IVs 1-16');
 eq(m.iv[0],Math.floor((m.iv[1]+m.iv[2]+m.iv[3])/3),'HP IV is the average of the other three');
 eq(m.hp,X.st(m,0),'new Morty starts at full HP');
 const [lo,hi]=X.band(s,1,50,8);ok(lo<=8&&8<=hi&&lo>=1&&hi<=16,'IV band contains the IV');
}
T('buff / debuff multipliers');
{eq(X.mul(1,0),1,'no stacks = x1');eq(X.mul(1,4),2,'+4 Atk stacks = x2');eq(X.mul(1,-4),0.5,'-4 Atk stacks = x0.5');
 ok(Math.abs(X.mul(4,15)-2)<1e-9,'+15 Accuracy stacks = x2 (uses /15)');
 eq(X.crc({sx:[0,0,0,0,0,0,3]}),X.CRB+30,'crit chance = base + 10 per stack');eq(X.crc({}),X.CRB,'crit chance with no stacks = base');
 eq(X.crc({sx:[0,0,0,0,0,0,99]}),100,'crit chance is capped at 100');}
T('type matchup');
{eq(X.tm('rock','scissors'),1.75,'rock beats scissors');eq(X.tm('scissors','paper'),1.75,'scissors beats paper');eq(X.tm('paper','rock'),1.75,'paper beats rock');
 eq(X.tm('scissors','rock'),.75,'scissors loses to rock');eq(X.tm('normal','rock'),1,'normal is neutral');eq(X.tm('rock','none'),1,'untyped defender is neutral');eq(X.tm('rock','rock'),1,'same type is neutral');}
T('damage and accuracy');
{const a=team(X,0,30),d=team(X,0,30);
 for(let i=0;i<200;i++){const r=X.dmg(a,d,'Headbutt');ok(r>=1,'damage is at least 1');}
 const lo=Math.min(...Array.from({length:300},()=>X.dmg(a,d,'Headbutt'))),hi=Math.max(...Array.from({length:300},()=>X.dmg(a,d,'Headbutt')));
 ok(hi>lo&&hi<=Math.ceil(lo*100/85)+3,'damage roll spread is about 85-100%');
 const strong=team(X,0,60),weak=team(X,0,10);ok(X.dmg(strong,weak,'Headbutt')>X.dmg(weak,strong,'Headbutt'),'higher level hits harder');
 eq(X.aca(a,d,95),95,'accuracy with no stacks is the move accuracy');eq(X.aca(a,d,200),100,'accuracy is capped at 100');
 a.sx=[0,0,0,0,-6,0,0];ok(X.aca(a,d,95)<95,'Accuracy debuff lowers hit chance');}
T('moves a Morty knows and fights with');
{const m=team(X,1,1);ok(X.known(m).length>=1,'level 1 Morty knows a move');
 const big=team(X,1,100);eq(X.known(big).length,X.SP[1].ls.length,'level 100 knows every move');
 eq(X.mvs(big).length,4,'fights with 4 moves by default');eq(X.mvs(big),X.known(big).slice(-4),'default = 4 most recently learned');
 big.eq=[X.known(big)[0]];eq(X.mvs(big),[X.known(big)[0]],'equipped moves are used when set');
 big.eq=['Not A Move'];eq(X.mvs(big),X.known(big).slice(-4),'equipped moves it does not know are ignored');
 const p=team(X,0,5);X.mvs(p).forEach(n=>{p.ap=p.ap||{};p.ap[n]=X.MV[n].ap});eq(X.bmv(p),['Squirm'],'with no AP left the only move is Squirm');}
T('wild spawn roll');
{for(let d=0;d<X.DIM.length;d++)for(let i=0;i<300;i++){const id=X.roll(d);ok(id==-1||X.SP[id],'roll in dimension '+d+' gives a real species')}
 const seen=new Set();for(let i=0;i<4000;i++)seen.add(X.roll(0));ok([...seen].every(id=>X.DIM[0][1].includes(id)||X.ROAM.some(q=>q.id==id)),'rolled Mortys belong to the dimension pool or roam');}
T('healing');
{const a=team(X,0,10,1),b=team(X,0,10,1);a.sx=[1,1,1,1,1,1,1];a.ps={poison:1};a.ap={Outburst:5};const G=G0(X,[a,b],{sk:4});X.healTeam(G);
 ok(a.hp==X.st(a,0)&&b.hp==X.st(b,0),'team is at full HP');ok(a.sx==null&&a.ps==null,'buffs and status are cleared');eq(a.ap,{},'AP is restored');eq(G.sk,0,'XP streak is reset');}
T('Level Up Seed');
{const m=team(X,1,10,5),G=G0(X,[m],{it:{seed:1}});const hp0=m.hp,before=[0,1,2,3].map(i=>X.st(m,i));
 const r=X.useSeed(G,m);ok(r,'seed works');eq(m.l,11,'level +1');eq(G.it.seed,0,'seed is used up');eq(r.g,[0,1,2,3].map(i=>X.st(m,i)-before[i]),'gains = stat difference');eq(m.hp,hp0+r.g[0],'HP rises by the HP gain');
 eq(X.useSeed(G,m),null,'no seed left = nothing happens');
 const mx=team(X,1,100),G2=G0(X,[mx],{it:{seed:1}});eq(X.useSeed(G2,mx),null,'Lv 100 cannot eat a seed');eq(G2.it.seed,1,'seed is not spent at Lv 100');
 const f=team(X,1,10,0),G3=G0(X,[f],{it:{seed:1}});X.useSeed(G3,f);eq(f.hp,0,'a fainted Morty stays fainted');
 // new move learned and equipped
 const sp=X.SP[1],lv=sp.ls.find(x=>x[0]>1)[0],nm=sp.ls.find(x=>x[0]==lv)[1],k=team(X,1,lv-1),G4=G0(X,[k],{it:{seed:1}});k.eq=[X.known(k)[0]];
 const r4=X.useSeed(G4,k);ok(r4.learned.includes(nm),'learning a move is reported');ok(k.eq.includes(nm),'new move is added to equipped list when there is room');}
T('evolution');
{const from=+Object.keys(X.EVO)[0],e=X.EVO[from];const mons=Array.from({length:e.n},()=>team(X,from,12));mons[0].xp=77;const m=mons[0];
 let G=G0(X,[mons[0],mons[1]],{box:mons.slice(2)});
 ok(X.evoHave(G,m),'enough copies (team + storage)');ok(!X.evoHave(G0(X,[mons[0]]),m),'not enough copies');
 eq(X.evoCheck(G,m,new Set()),'bad','wrong number of used-up Mortys');eq(X.evoCheck(G,null,new Set()),'bad','no Morty chosen');
 const used=new Set(mons.slice(1));eq(X.evoCheck(G,m,used),null,'valid evolution');
 eq(X.evoCheck(G0(X,[mons[1]],{box:[mons[0],...mons.slice(2)]}),m,used),'keep','cannot empty the team');
 m.eq=['x'];m.hp=1;m.ps={poison:1};const iv=m.iv.slice();X.evoApply(G,m,used);
 eq(m.s,e.to,'species changed');eq(m.l,12,'level kept');eq(m.xp,77,'XP kept');eq(m.iv,iv,'IVs kept');eq(m.hp,X.st(m,0),'healed to the new full HP');eq(m.eq,null,'equipped moves reset');
 eq([G.mons.length,G.box.length],[1,0],'used-up Mortys are gone from team and storage');}
T('starting a fight (enemy level, IV cap)');
{const G=G0(X,[team(X,0,30),team(X,0,12),team(X,0,50)]);G.mons[0].sx=[1,0,0,0,0,0,0];G.mons[1].ps={poison:1};
 const e=X.spawnEnemy(G,0,1,null,null);eq(e.l,12,'enemy level = lowest level in the team');ok(G.mons.every(m=>m.sx==null&&m.ps==null),'team buffs and status cleared');
 const six=G0(X,[team(X,0,30),team(X,0,30),team(X,0,30),team(X,0,30),team(X,0,30),team(X,0,3)]);eq(X.spawnEnemy(six,0,1,null,null).l,30,'only the first 5 slots count for the level');
 const SPN={d:0,iv:{2:{s:1,iv:[2,2,2,2]}}};
 for(let i=0;i<40;i++){SPN.iv[2]={s:1,iv:[2,2,2,2]};const x=X.spawnEnemy(G,0,1,2,SPN);ok(x.iv[1]<=2&&x.iv[2]<=2&&x.iv[3]<=2,'IVs are capped by the previous Morty on the same spot');eq(x.iv[0],Math.floor((x.iv[1]+x.iv[2]+x.iv[3])/3),'HP IV recalculated after the cap');eq(x.hp,X.st(x,0),'full HP after the cap')}
 const S2={d:0,iv:{2:{s:5,iv:[1,1,1,1]}}};const y=X.spawnEnemy(G,0,1,2,S2);eq(S2.iv[2].s,1,'spot remembers the new species');
 const S3={d:1,iv:{2:{s:1,iv:[1,1,1,1]}}};X.spawnEnemy(G,0,1,2,S3);eq(S3.iv[2].iv,[1,1,1,1],'spawn state of another dimension is ignored');}
T('leaving a fight');
{const mk2=()=>{const m=team(X,0,10);return{G:G0(X,[m],{dim:0}),m,SPN:{d:0,pend:1,m:[5,6,7,8],iv:{0:{s:1,iv:[1,1,1,1]},1:{s:2,iv:[1,1,1,1]}}}}};
 let t=mk2();let B=battle({hp:0},0);B.over=1;let r=X.endFight(t.G,B,t.SPN);eq(r.lost,false,'won fight is not a loss');eq([t.SPN.m[0],t.SPN.pend],[-1,0],'defeated spot is empty and becomes the pending spot');ok(t.SPN.m[1]>=0,'previous pending spot respawns');ok(!t.SPN.iv[0]&&!t.SPN.iv[1],'IV memory of both spots is cleared');
 t=mk2();B=battle({hp:50},0);B.over=1;B.caught={};X.endFight(t.G,B,t.SPN);eq(t.SPN.m[0],-1,'caught Morty also empties its spot');
 t=mk2();B=battle({hp:50},0);X.endFight(t.G,B,t.SPN);eq(t.SPN.m[0],5,'running away leaves the spot as it was');
 t=mk2();t.m.hp=0;t.m.ps={poison:1};B=battle({hp:50},null);B.over=1;r=X.endFight(t.G,B,t.SPN);eq(r.lost,true,'whole team fainted = lost');eq(t.m.hp,X.st(t.m,0),'lost: team is healed');
 t=mk2();eq(X.endFight(t.G,null,t.SPN).lost,false,'no fight = nothing happens');}
T('battle: a move');
{const p=atk(team(X,0,50)),e=team(X,0,10),G=G0(X,[p]),B=battle(e);const m0=X.bmv(p)[0];const ap0=X.apl(p,m0);
 run(X.actMove(G,B,0));ok(B.events.some(x=>x.k=='used'||x.k=='hit'||x.k=='miss'),'the move produces events');ok(X.apl(p,m0)==ap0-1||X.MV[m0].ap==Infinity,'AP is spent');
 ok(e.hp<X.st(e,0)||B.events.some(x=>x.k=='miss'||x.k=='stat'),'enemy was hit, missed or affected');
 // win
 const p2=atk(team(X,0,50)),e2=team(X,0,5,1),G2=G0(X,[p2],{c:0}),B2=battle(e2);G2.pl={l:1,xp:0};
 for(let i=0;i<30&&!B2.over;i++)run(X.actMove(G2,B2,0));
 ok(B2.over==1,'fight against a 1 HP enemy ends');ok(B2.events.some(x=>x.k=='defeated'),'defeated event');ok(B2.events.some(x=>x.k=='xp'),'Morty gets XP');eq(G2.c,3+5,'Flurbos reward = 3 + enemy level');ok(G2.sk==1,'XP streak grows');ok(G2.mons.every(m=>m.sx==null&&m.ps==null),'buffs cleared after the fight');
 // lose
 const p3=atk(team(X,0,5,1)),e3=team(X,0,100),G3=G0(X,[p3]),B3=battle(e3);
 for(let i=0;i<30&&!B3.over;i++)run(X.actMove(G3,B3,0));
 ok(B3.over==1&&B3.events.some(x=>x.k=='allfaint'),'losing every Morty ends the fight with allfaint');
 // no AP on the chosen move (another one still has AP, so the list is not replaced by Squirm)
 const p4=team(X,0,50);p4.eq=['Outburst','Flail'];const G4=G0(X,[p4]),B4=battle(team(X,0,5));p4.ap={Outburst:X.MV['Outburst'].ap};eq(X.actMove(G4,B4,0),'redraw','a move with no AP left only redraws');ok(B4.events[0]&&B4.events[0].id=='noap','noap message');}
T('battle: speed order');
{const fast=team(X,0,50),slow=team(X,0,50);fast.hp=1;slow.hp=1;fast.sx=[0,0,0,5,0,0,0];slow.sx=[0,0,0,-5,0,0,0];
 ok(X.ef(fast,3)>X.ef(slow,3),'buff makes Morty faster');}
T('battle: items, chip, swap');
{const p=team(X,0,50,5),G=G0(X,[p],{it:{potion:1,chip:1,great:0,sens:0,pure:1,seed:0}}),B=battle(team(X,0,5));
 run(X.actItem(G,B,'potion'));eq(G.it.potion,0,'serum used up');ok(p.hp>5,'serum heals');
 eq(X.actItem(G,B,'potion'),undefined,'no serum left = nothing');
 const q=team(X,0,50,1),G2=G0(X,[q],{it:{pure:1}}),B2=battle(team(X,0,5,1));run(X.actItem(G2,B2,'pure'));ok(q.hp>1,'Pure Serum heals');
 // chip
 const full=team(X,0,10),Gc=G0(X,[team(X,0,50)],{it:{chip:2}}),Bc=battle(full);run(X.actChip(Gc,Bc));eq(Gc.it.chip,1,'chip is spent even on a healthy Morty');ok(!Bc.caught,'chip does not catch a healthy Morty');ok(Bc.events.some(x=>x.k=='chipfx'&&x.ok===false)&&Bc.events.some(x=>x.k=='msg'&&x.id=='chipfail'),'failed chip: chipfx (ok false) and chipfail message');ok(Bc.events.some(x=>x.k=='used'&&x.m===full),'after a failed chip the wild Morty attacks');
 const low=team(X,0,10);low.hp=Math.floor(X.st(low,0)*.3);const Bl=battle(low);run(X.actChip(Gc,Bl));ok(Bl.caught===low&&Bl.events.some(x=>x.k=='chipfx'&&x.ok===true),'chip catches a Morty at 40% HP or less');
 if(Bl.caught){eq(Gc.mons.length,2,'caught Morty joins a team with room');eq(low.hp,X.st(low,0),'caught Morty is healed');ok(Bl.over==1,'fight is over')}
 const full5=G0(X,[1,2,3,4,5].map(()=>team(X,0,50)),{it:{chip:1}}),lw=team(X,0,10);lw.hp=1;const Bf=battle(lw);run(X.actChip(full5,Bf));eq([full5.mons.length,full5.box.length,Bf.where],[5,1,'storage'],'full team sends the caught Morty to storage');
 const none=G0(X,[team(X,0,50)],{it:{chip:0}}),Bn=battle(team(X,0,5,1));eq(X.actChip(none,Bn),'redraw','no chip left = redraw');ok(Bn.events[0]&&Bn.events[0].id=='nochip','nochip message');
 const solo=G0(X,[team(X,0,50)]),Bs=battle(team(X,0,5));eq(X.actSwap(solo,Bs),'redraw','cannot swap with one healthy Morty');
 const a=team(X,0,50),b=team(X,0,50),duo=G0(X,[a,b]),Bd=battle(team(X,0,5));run(X.actSwap(duo,Bd));ok(duo.mons[0]===b&&duo.mons[1]===a,'swap puts the lead Morty behind the next one');}
T('wild Morty: AP limits and Squirm');
{const w=team(X,0,50);w.eq=['Outburst'];const ap=X.MV['Outburst'].ap;
 for(let i=0;i<ap;i++)eq(X.emv(w),'Outburst','wild Morty uses its move while it has AP ('+(i+1)+'/'+ap+')');
 eq(w.ap.Outburst,ap,'every use costs the wild Morty 1 AP');eq(X.emv(w),'Squirm','out of AP: the wild Morty uses Squirm');
 const e=team(X,0,50);e.eq=['Outburst'];e.ap={Outburst:ap};let hurt=0;
 for(let i=0;i<200;i++){const p=team(X,0,50),b=battle(e);e.hp=X.st(e,0);run(X.enemyHit(b,e,p));if(b.events.some(x=>x.k=='recoil'&&x.m===e))hurt++}
 ok(hurt>0,'Squirm recoil hurts the wild Morty when its Squirm works (seen '+hurt+' of 200)');
 const q=team(X,0,50);q.eq=['Outburst','Flail'];for(let i=0;i<50;i++){q.ap={Outburst:X.MV['Outburst'].ap};ok(X.emv(q)=='Flail','wild Morty never picks a move without AP')}}
T('default moves, drops, swap order');
{const m=team(X,0,100);eq(X.mvs(m).length,X.DEFMV,'a Morty fights with its DEFMV most recent moves');ok(X.DEFMV>=1&&X.DEFMV<=4,'DEFMV is 1-4');
 for(let i=0;i<100;i++){const d=X.rollDrop();ok(d&&X.DROPS.some(x=>x.k==d.k)&&d.q>=1,'rollDrop gives a listed item')}
 const p=team(X,0,50),e=team(X,0,5,1),G=G0(X,[p],{it:{chip:0,potion:0,great:0,sens:0,pure:0,seed:0}}),B=battle(e);p.eq=['Outburst'];
 for(let i=0;i<30&&!B.over;i++)run(X.actMove(G,B,0));
 eq(B.events.filter(x=>x.k=='drop').length,X.DROPN,'a won fight gives DROPN drop events');
 eq(Object.values(G.it).reduce((a,b)=>a+b,0),B.events.filter(x=>x.k=='drop').reduce((a,x)=>a+x.q,0),'dropped items are added to the bag');
 const a=team(X,0,50),b=team(X,0,50),Gs=G0(X,[a,b]),Bs=battle(team(X,0,5));const g=X.actSwap(Gs,Bs);const first=g.next();ok(Bs.events[0]&&Bs.events[0].k=='tagout'&&Bs.events[0].m===a,'swap starts with a tagout of the lead Morty');run(g);}
T('battle: status effects');
{const m=team(X,0,50);const B=battle(team(X,0,5));const hp0=m.hp;m.ps={poison:1};X.endS&&run(X.endS(G0(X,[m]),B,m));eq(hp0-m.hp,Math.max(1,Math.round(X.st(m,0)*.08)),'poison costs 8% max HP per turn');
 const q=team(X,0,50);q.ps={paralyze:1};let blocked=0;for(let i=0;i<2000;i++){const b=battle(team(X,0,5));const g=X.hitS(b,q,team(X,0,5),'Headbutt');let r;do{r=g.next()}while(!r.done);if(b.events.some(x=>x.k=='para'))blocked++}
 ok(blocked/2000>X.PZC-.04&&blocked/2000<X.PZC+.04,'paralysis blocks about '+X.PZC*100+'% of attacks (measured '+(blocked/20).toFixed(1)+'%)');}
T('player XP and Morty level ups');
{const p=team(X,0,5),e=team(X,0,50),G=G0(X,[p]),B=battle(e);const l0=p.l;p.xp=p.l*p.l*2-1;X.win(G,B,p,e);ok(p.l>l0,'Morty levels up when XP crosses the threshold');ok(B.events.some(x=>x.k=='lvl'),'level up event');ok(G.pl.xp>0||G.pl.l>1,'player gets XP');}

T('ids');
{const a=team(X,0,5),b=team(X,0,5),c=team(X,0,5);a.id=1;b.id=1;const G=G0(X,[a,b],{box:[c]});X.assignIds(G);
 ok(a.id&&b.id&&c.id,'every Morty gets an id');eq(new Set([a.id,b.id,c.id]).size,3,'ids are unique (a duplicate is renumbered)');eq(a.id,1,'the first Morty keeps its id');ok(G.nid>Math.max(a.id,b.id,c.id),'nid stays above all ids');
 const keep=[a.id,b.id,c.id];X.assignIds(G);eq([a.id,b.id,c.id],keep,'running it again changes nothing');}
T('shop');
{const G=G0(X,[team(X,0,5)],{c:100});const potion=X.SHOP.find(x=>x.k=='potion'),before=G.it.potion;
 let r=X.shopBuy(G,'potion');ok(r.ok,'buying works');eq(G.c,100-potion.p,'price is paid');eq(G.it.potion,before+1,'item added');eq(r.count,before+1,'result gives the new count');
 G.c=potion.p-1;r=X.shopBuy(G,'potion');eq([r.ok,r.err],[false,'poor'],'not enough Flurbos');eq(G.c,potion.p-1,'nothing is paid when too poor');
 eq(X.shopBuy(G,'nope').err,'none','unknown item');
 G.c=potion.p;X.shopBuy(G,'potion');eq(G.c,0,'exact price is enough');
 X.SHOP.forEach(it=>{const g=G0(X,[team(X,0,5)],{c:it.p});g.it[it.k]=0;ok(X.shopBuy(g,it.k).ok&&g.it[it.k]==1&&g.c==0,'shop item '+it.k+' can be bought once for its price')});}
T('team and storage');
{const m=[0,1,2].map(()=>team(X,0,5)),b=team(X,0,9),G=G0(X,[m[0],m[1],m[2]],{box:[b]});
 ok(X.teamToBox(G,1),'send to storage');eq([G.mons.length,G.box.length],[2,2],'sizes after sending');ok(G.box[1]===m[1],'it is the Morty that was sent');
 ok(!X.teamToBox(G0(X,[m[0]]),0),'the last Morty cannot leave the team');ok(!X.teamToBox(G,7),'a missing slot does nothing');
 ok(X.teamFromBox(G,0),'take from storage');eq(G.mons.length,3,'team grew');
 const full=G0(X,[1,2,3,4,5].map(()=>team(X,0,5)),{box:[b]});ok(!X.teamFromBox(full,0),'a full team (5) does not take another');
 const G2=G0(X,[m[0],m[1]],{box:[b]});ok(X.teamSwap(G2,0,1),'swap storage Morty with team Morty');ok(G2.mons[1]===b&&G2.box[0]===m[1],'both moved to each other\'s place');ok(!X.teamSwap(G2,5,0),'swap with an empty storage slot does nothing');
 const G3=G0(X,[m[0],m[1],m[2]]);ok(X.teamLead(G3,2),'make a Morty the lead');ok(G3.mons[0]===m[2]&&G3.mons[1]===m[0]&&G3.mons[2]===m[1],'order of the others is kept');ok(!X.teamLead(G3,9),'missing slot does nothing');}
T('Move Lab (equip moves)');
{const m=team(X,1,100),k=X.known(m);
 eq(X.mvs(m).length,4,'starts with the 4 latest moves');
 eq(X.moveToggle(m,0),'full','a 5th move cannot be equipped');eq(X.mvs(m).length,4,'still 4 equipped after the refusal');
 const first=X.mvs(m)[0],j=k.indexOf(first);eq(X.moveToggle(m,j),null,'unequip works');eq(X.mvs(m).length,3,'3 equipped');ok(!X.mvs(m).includes(first),'that move is gone');
 eq(X.moveToggle(m,0),null,'now there is room for another move');ok(X.mvs(m).includes(k[0]),'it is equipped');
 const sorted=X.mvs(m).slice().sort((a,b)=>k.indexOf(a)-k.indexOf(b));eq(X.mvs(m),sorted,'equipped moves stay in learn order');
 const one=team(X,1,100);one.eq=[k[3]];eq(X.moveToggle(one,3),'last','the last equipped move cannot be removed');eq(X.mvs(one),[k[3]],'it stays equipped');
 X.moveReset(m);eq(m.eq,null,'reset goes back to the latest 4 moves');eq(X.mvs(m),X.known(m).slice(-4),'default moves again');}
T('decks');
{const mons=[...Array(8)].map((_,i)=>{const m=team(X,0,5+i);return m});
 const G=G0(X,mons.slice(0,3),{box:mons.slice(3)});X.deckInit(G);
 eq(G.dk.length,X.DKN,'DKN decks exist');ok(G.dk.every(d=>d.length==5),'every deck has 5 slots');eq(X.DKL.length,X.DKN,'one letter per deck');
 eq(G.ad,0,'deck A is active at the start');eq(G.dk[0],[mons[0].id,mons[1].id,mons[2].id,null,null],'active deck = current team');
 const E=1;
 // add Mortys to deck B
 let r=X.deckAdd(G,E,-1,mons[3].id);eq([r.r,r.p],['added',-1],'added to the first empty slot');eq(G.dk[E][0],mons[3].id,'slot 1 filled');
 r=X.deckAdd(G,E,3,mons[4].id);eq(G.dk[E][3],mons[4].id,'added to the selected slot');
 r=X.deckAdd(G,E,3,mons[3].id);eq(r.r,'moved','tap a Morty already in the deck with a slot selected = move');eq([G.dk[E][0],G.dk[E][3]],[mons[4].id,mons[3].id],'the two slots swapped');
 r=X.deckAdd(G,E,-1,mons[3].id);eq(r.r,'removed','tap a Morty in the deck with no slot selected = remove');eq(G.dk[E][3],null,'slot emptied');
 [5,6,7].forEach(i=>X.deckAdd(G,E,-1,mons[i].id));X.deckAdd(G,E,-1,mons[3].id);r=X.deckAdd(G,E,-1,mons[2].id);eq(r.r,'full','a full deck refuses another Morty');eq(r.p,-1,'selection unchanged when full');
 r=X.deckSlot(G,E,-1,2);eq([r.r,r.p],['selfull',2],'first tap selects a filled slot');r=X.deckSlot(G,E,2,2);eq([r.r,r.changed],['empty',1],'second tap empties it');eq(G.dk[E][2],null,'slot is empty');
 r=X.deckSlot(G,E,-1,2);eq(r.r,'selempty','tap on an empty slot selects it');
 // Withdraw
 eq(X.deckWithdraw(G,E),true,'withdraw deck B');eq(G.ad,E,'B is active now');eq(G.mons.map(m=>m.id),G.dk[E].filter(Boolean),'team = Mortys of deck B in slot order');eq(G.mons.length+G.box.length,8,'nobody was lost');ok(G.mons.every(m=>!G.box.includes(m)),'team and storage do not overlap');
 eq(X.deckWithdraw(G,E),false,'the active deck cannot be withdrawn again');eq(X.deckWithdraw(G,5),false,'an empty deck cannot be withdrawn');eq(X.deckWithdraw(G,-1),false,'no deck selected');
 // active deck rules
 const act=G.ad;const cnt=X.deckCount(G,act);
 while(X.deckCount(G,act)>1){const id=G.dk[act].find(Boolean);const q=X.deckAdd(G,act,-1,id);eq(q.r,'removed','removing from the active deck while it has 2 or more')}
 const last=G.dk[act].find(Boolean);r=X.deckAdd(G,act,-1,last);eq(r.r,'min','the active deck keeps its last Morty');eq(G.mons.length,1,'team has the last Morty');
 r=X.deckSlot(G,act,G.dk[act].indexOf(last),G.dk[act].indexOf(last));eq(r.r,'min','emptying the last slot of the active deck is refused');
 eq(X.deckClear(G,act).r,'active','the active deck cannot be cleared');
 // editing the active deck changes the team at once
 X.deckAdd(G,act,-1,mons[0].id);ok(G.mons.some(m=>m===mons[0]),'adding to the active deck puts the Morty in the team');ok(!G.box.includes(mons[0]),'and takes it out of storage');
 // clear a non-active deck
 r=X.deckClear(G,0);eq(r.r,'cleared','clear another deck');eq(G.dk[0],[null,null,null,null,null],'all slots empty');
 // Done: gaps are closed
 G.dk[2]=[null,mons[1].id,null,mons[2].id,null];X.deckDone(G,2);eq(G.dk[2],[mons[1].id,mons[2].id,null,null,null],'Done moves empty slots to the end');
 // init repairs old data
 const bad=G0(X,[team(X,0,5)]);bad.dk=[[999,null]];bad.ad=42;X.deckInit(bad);eq(bad.ad,0,'invalid active deck becomes 0');eq(bad.dk[0],[bad.mons[0].id,null,null,null,null],'unknown Morty ids are dropped and the team is written into the active deck');
 const old=G0(X,[team(X,0,5),team(X,0,6)]);X.deckInit(old);ok(old.mons.every(m=>m.id),'init gives ids to old Mortys');
 // a deleted Morty disappears from decks
 const dd=G0(X,[team(X,0,5),team(X,0,6)]);X.deckInit(dd);dd.dk[3]=[dd.mons[1].id,null,null,null,null];dd.mons.pop();X.deckInit(dd);eq(dd.dk[3],[null,null,null,null,null],'a Morty that no longer exists is removed from the decks');}

T('collection limit and Release');
{eq(X.BOXMAX,440,'the collection holds 440 Mortys');
 const G=G0(X,[team(X,0,5),team(X,0,6),team(X,0,7)],{box:[team(X,0,8),team(X,0,9)]});X.deckInit(G);
 eq(X.collCount(G),5,'collection = team + storage');ok(!X.collFull(G),'5 Mortys is not full');
 const m=G.box[0];G.dk[3]=[m.id,null,null,null,null];
 let r=X.deckRelease(G,m.id);eq(r.r,'released','release a stored Morty');eq(X.collCount(G),4,'it is gone from the collection');ok(!G.dk.some(d=>d.includes(m.id)),'and from every deck');
 eq(X.deckRelease(G,99999).r,'none','an unknown id is refused');
 const t=G.mons[1];r=X.deckRelease(G,t.id);eq(r.r,'released','release a team Morty while the active deck keeps others');eq(G.mons.length,2,'the team shrank');ok(!G.dk[G.ad].includes(t.id),'and it left the active deck');
 const only=G0(X,[team(X,0,5)],{box:[team(X,0,6)]});X.deckInit(only);eq(X.deckRelease(only,only.mons[0].id).r,'min','the only Morty of the active deck cannot be released');eq(X.collCount(only),2,'nothing was removed');
 // a full collection
 const F=G0(X,[team(X,0,5)],{box:Array.from({length:X.BOXMAX-1},()=>team(X,0,5))});X.deckInit(F);ok(X.collFull(F),'440 Mortys = full');
 F.it.chip=2;const lw=team(X,0,10);lw.hp=1;const Bq=battle(lw);eq(X.actChip(F,Bq),'redraw','chip is refused when the collection is full');eq(F.it.chip,2,'and it is not spent');ok(Bq.events.some(x=>x.k=='msg'&&x.id=='boxfull')&&!Bq.caught,'boxfull message, nothing caught');eq(X.collCount(F),X.BOXMAX,'the collection did not grow');}

T('test account (firejane)');
{eq([X.isDevName('firejane'),X.isDevName('  FireJane '),X.isDevName('FIREJANE')],[true,true,true],'the name works in any letter case');
 eq([X.isDevName('firejane2'),X.isDevName('jane'),X.isDevName(''),X.isDevName(null)],[false,false,false,false],'other names do not');
 const G=G0(X,[],{c:100});X.devAccount(G);const all=G.mons.concat(G.box);
 const cnt=i=>all.filter(m=>m.s==i).length,want=X.SP.reduce((a,_,i)=>a+(X.EVO[i]?10:1),0);
 eq(all.length,want,'one Morty of every species, 10 of every species that can evolve');eq(new Set(all.map(m=>m.s)).size,X.SP.length,'every species is there');ok(X.SP.every((_,i)=>cnt(i)==(X.EVO[i]?10:1)),'10 copies of an evolvable species, 1 of every other');ok(all.every(m=>m.l==100),'all at Lv 100');
 ok(all.every(m=>m.hp==X.st(m,0)&&m.iv.every(v=>v==16)),'full HP and perfect IVs');eq(G.mons.length,5,'5 in the team');eq(G.box.length,want-5,'the rest in storage');
 eq(G.c,10000,'10000 Flurbos');eq(G.pl.l,30,'player Lv 30');eq(G.pl.xp,0,'player XP starts at 0');ok(G.pl.l>=Math.max(...X.DIM.map(d=>d[2])),'every dimension is unlocked at that level');
 X.deckInit(G);eq(new Set(G.mons.concat(G.box).map(m=>m.id)).size,want,'every Morty gets its own id');}

console.log('\n'+(fail?'FAILED: ':'OK: ')+pass+' checks passed'+(fail?', '+fail+' failed':''));
process.exit(fail?1:0);
