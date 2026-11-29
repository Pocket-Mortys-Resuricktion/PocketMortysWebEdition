// Checks of the walking maps (modules/map/walkmaps.js) against the game data. Run from the package folder: node tests/test_walkmaps.js
const fs=require('fs'),path=require('path'),vm=require('vm');
const root=path.resolve(__dirname,'..');
const ctx={};vm.createContext(ctx);
for(const f of ['AttackInfo','MortyInfo','data','walkmaps'])vm.runInContext(fs.readFileSync(path.join(root,f==='walkmaps'?'modules/map':'shared',f+'.js'),'utf8').replace(/^const /gm,'var '),ctx);
const {DIM,WALKMAPS,WALKSHEETS,WALKSPECIES,SP}=ctx;
let fails=0;const ok=(c,m)=>{if(!c){fails++;console.log('  FAIL '+m)}};
const SOLID=new Set('#tuwBSxf');
ok(WALKMAPS.length===DIM.length,'one walking map per dimension');
WALKMAPS.forEach((m,i)=>{
  const n='map '+i+' ('+DIM[i][0]+'): ';
  ok(m.name===DIM[i][0],n+'name matches the dimension');
  ok(m.rows.every(r=>r.length===m.rows[0].length),n+'all rows have the same length');
  ok(m.rows.every(r=>/^[rgdopbshkt uwxBSf#]*$/.test(r.replace(/ /g,''))),n+'only known tile letters');
  const W=m.rows[0].length,H=m.rows.length;
  for(const k of ['storage','shop','heal','lab','portal'])ok(m.pois.filter(p=>p.k===k).length===1,n+'exactly one '+k);
  ok(m.pois.every(p=>['storage','shop','heal','lab','portal'].includes(p.k)),n+'no places without a function');
  ok(m.spots.length===DIM[i][4].mortys.length,n+'wild spots count = DIM mortys count');
  const por=m.pois.find(p=>p.k==='portal');
  const sx=m.start.home?m.start.c:Math.floor(por.c+(por.w||2)/2),sy=m.start.home?m.start.r:por.r+(por.h||1)+1;
  ok(!SOLID.has(m.rows[sy][sx]),n+'start tile is walkable');
  const seen=new Set([sy*W+sx]),st=[[sx,sy]];
  while(st.length){const [c,r]=st.pop();for(const [a,b] of [[1,0],[-1,0],[0,1],[0,-1]]){const x=c+a,y=r+b;if(x<0||y<0||x>=W||y>=H||seen.has(y*W+x)||SOLID.has(m.rows[y][x]))continue;seen.add(y*W+x);st.push([x,y])}}
  m.spots.forEach((s,j)=>ok(seen.has(s[1]*W+s[0]),n+'spot '+j+' is reachable'));
  for(const p of m.pois){const dx=p.plate?p.c:Math.floor(p.c+(p.w||2)/2),dy=p.plate?p.r:p.r+(p.h||1);ok(seen.has(dy*W+dx),n+p.k+' door/plate is reachable')}
  ok(seen.has(Math.floor(m.npc.r+1)*W+m.npc.c)||seen.has(m.npc.r*W+m.npc.c),n+'NPC is reachable');
  ok(m.npc.lines.length>0&&m.npc.lines.every(l=>!/[ąćęłńóśźż]/i.test(l)),n+'NPC lines are in English');
  ok(m.pal&&m.pal.void,n+'has palette');
});
for(const k in WALKSHEETS)ok(fs.existsSync(path.join(root,WALKSHEETS[k].src)),'sheet file exists: '+k);
for(const id in WALKSPECIES){ok(SP[id]&&WALKSHEETS[WALKSPECIES[id]],'species '+id+' maps to a real sheet');}
console.log(fails?'FAILED '+fails:'walkmaps: all checks passed');process.exit(fails?1:0);
