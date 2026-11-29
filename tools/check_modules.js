// Module check (no installs, plain Node):  node tools/check_modules.js [package dir]      or:  node tools/check_modules.js [dir] pack [out.zip]
// 1. every file named in index.html exists, and every js/*.js and css/*.css is used
// 2. each module's header ("Needs", "Global names it provides") agrees with the code: provided names = Object.assign(window,{...}),
//    and everything it needs is defined in some file
// 3. HTML handlers (onclick="...", oninput="..." in js files and index.html) use only global names: they must not touch a private variable of any file
// 4. runs the Node tests (tests/test_engine.js, tests/test_walkmaps.js)
// `pack` builds <dir>.zip (uses the zip program) after the checks pass.
const fs=require('fs'),path=require('path'),cp=require('child_process');
const args=process.argv.slice(2);const dir=path.resolve(args[0]&&args[0]!=='pack'?args[0]:'.');const pack=args.includes('pack');
const out=args.slice(args.indexOf('pack')+1)[0];
let errs=0,warns=0;const bad=(m)=>{errs++;console.log('  ERROR '+m)},warn=(m)=>{warns++;console.log('  warn  '+m)},ok=(m)=>console.log('  ok    '+m);
const rd=f=>fs.readFileSync(path.join(dir,f),'utf8');
const html=rd('index.html');
console.log('== files');
const scripts=[...html.matchAll(/<script src="([^"]+)"/g)].map(m=>m[1]),styles=[...html.matchAll(/<link rel="stylesheet" href="((?:css|modules)\/[^"]+)"/g)].map(m=>m[1]);
let missing=0;for(const f of scripts.concat(styles))if(!fs.existsSync(path.join(dir,f))){bad('index.html names a missing file: '+f);missing++}
const dirs=[['js',scripts],['shared',scripts],['css',styles]];for(const m of fs.readdirSync(path.join(dir,'modules')))dirs.push(['modules/'+m,m==='battle'?scripts:scripts.concat(styles)]);
for(const [d,list] of dirs)for(const f of fs.readdirSync(path.join(dir,d)))if(/\.(js|css)$/.test(f)&&f!=='harness.js'&&!list.includes(d+'/'+f)&&!(f==='battle.css'&&d==='modules/battle')&&!(f==='storage_edit.css'&&d==='modules/storage'))warn(d+'/'+f+' is not loaded by index.html');
if(!missing)ok(scripts.length+' scripts and '+styles.length+' style files exist');
// --- read every script
const info={};          // file -> {isModule, provides[], needs[], assigned[], top[]}
for(const f of scripts){if(!fs.existsSync(path.join(dir,f)))continue;const s=rd(f);const o={src:s,isModule:/^\s*(\/\*[\s\S]*?\*\/\s*)?\(\(\)=>\{/.test(s)&&/\}\)\(\);\s*$/.test(s)};
  const hdr=(s.match(/^\s*\/\*[\s\S]*?\*\//)||[''])[0];
  const list=(re)=>{const m=hdr.match(re);return m?m[1].trim().split(/[\s,]+/).filter(x=>/^[A-Za-z_$][\w$]*$/.test(x)):null};
  o.needs=list(/Needs[^:\n]*:\s*([^\n]*)/i);o.provides=list(/Global (?:names|functions) it provides[^:\n]*:\s*([^\n]*)/i);
  const ma=s.match(/Object\.assign\(window,\{([^}]*)\}\)/);o.assigned=ma?ma[1].split(',').map(x=>x.trim().split(':')[0]).filter(Boolean):[];
  o.top=[];if(!o.isModule){for(const m of s.matchAll(/(?:^|\n)(?:function\*?|let|const|var|class)\s+([A-Za-z_$][\w$]*)/g))o.top.push(m[1]);
    for(const m of s.matchAll(/(?:^|\n)(?:let|const|var)\s+([^;\n]*)/g)){let depth=0,cur='';for(const ch of m[1]){if('([{'.includes(ch))depth++;else if(')]}'.includes(ch))depth--;if(ch===','&&depth===0){const n=cur.match(/^\s*([A-Za-z_$][\w$]*)\s*=/);if(n)o.top.push(n[1]);cur=''}else cur+=ch}const n=cur.match(/^\s*([A-Za-z_$][\w$]*)\s*=/);if(n)o.top.push(n[1])}}
  info[f]=o}
console.log('== modules (header vs code, load order)');
const defined=new Set(['window','document','Game']);const BUILTIN=new Set('this event document window Math parseInt parseFloat String Number Array Object JSON Date setTimeout clearTimeout console location localStorage navigator alert confirm prompt event true false null undefined Infinity NaN isNaN if else return var let const function typeof new requestAnimationFrame'.split(' '));
const defIn={};   // name -> first file defining it
for(const f of scripts){const o=info[f];if(!o)continue;
  if(o.isModule){
    if(o.provides===null)warn(f+': no "Global names it provides" line in the header');
    else{const a=new Set(o.assigned),p=new Set(o.provides);
      for(const n of a)if(!p.has(n))bad(f+': exports '+n+' but the header does not list it');
      for(const n of p)if(!a.has(n))bad(f+': header lists '+n+' but Object.assign(window,{...}) does not export it');}
    if(o.needs===null)warn(f+': no "Needs" line in the header');
    else for(const n of o.needs){if(!defined.has(n)&&!BUILTIN.has(n)){const anywhere=scripts.find(g=>info[g]&&(info[g].top.includes(n)||info[g].assigned.includes(n)));
      if(!anywhere)bad(f+': needs '+n+' but no file defines it');}}   // used while the game runs, so a file loaded later is fine
    for(const n of o.assigned){defined.add(n);defIn[n]=defIn[n]||f}
  }else for(const n of o.top){defined.add(n);defIn[n]=defIn[n]||f}}
if(!errs)ok('headers match the code and every need is defined somewhere');
console.log('== HTML handlers use only global names');
const globals=new Set([...defined,...BUILTIN]);let handlers=0;
const scan=(f,text)=>{text=text.replace(/\$\{[^}]*\}/g,'0');for(const m of text.matchAll(/\bon(?:click|input|change|pointerdown|pointerup|pointermove|touchstart|touchend|keydown|keyup|submit|focus|blur|mousedown|mouseup)=\\?"([^"]*)"/g)){handlers++;
  let h=m[1].replace(/\$\{[^}]*\}/g,'0').replace(/\\'/g,"'").replace(/'\s*\+[^'"]*?\+\s*'/g,'0').replace(/'[^']*'/g,"''").replace(/"[^"]*"/g,'""').replace(/\\/g,'');
  const priv=new Set();for(const n of h.matchAll(/(^|[^.\w$])([A-Za-z_$][\w$]*)/g))if(!globals.has(n[2])&&!/^\d/.test(n[2]))priv.add(n[2]);
  if(priv.size)bad(f+': handler `'+m[1].slice(0,60)+'` uses '+[...priv].join(', ')+' (not global: private to a file or a typo)')}};
for(const f of scripts)if(info[f])scan(f,info[f].src);scan('index.html',html);
if(handlers&&!errs)ok(handlers+' handlers checked');
if(fs.existsSync(path.join(dir,'shared/harness.js'))){const h=rd('shared/harness.js');const o=(h.match(/const ORDER=\[([^\]]*)\]/)||[,''])[1].split(',').map(x=>x.trim().replace(/'/g,'')+'.js'),c=(h.match(/const CSS=\[([^\]]*)\]/)||[,''])[1].split(',').map(x=>x.trim().replace(/'/g,'')+'.css');
  const sj=scripts.join(),sc=styles.join();
  if(o.join()!==sj)bad('shared/harness.js ORDER differs from the scripts in index.html');else if(c.join()!==sc)bad('shared/harness.js CSS differs from the stylesheets in index.html');else ok('shared/harness.js loads the same files in the same order as index.html');
  const pages=fs.readdirSync(path.join(dir,'dev')).filter(f=>f.endsWith('.html')&&f!=='index.html').map(f=>'dev/'+f);for(const d of fs.readdirSync(path.join(dir,'modules')))if(fs.existsSync(path.join(dir,'modules',d,'sandbox.html')))pages.push('modules/'+d+'/sandbox.html');
  for(const f of pages){const h2=rd(f);if(!/shared\/harness\.js/.test(h2))continue;const m=(h2.match(/"module":"([^"]+)"/)||[])[1];if(!m||!scripts.includes(m))bad(f+': module '+m+' is not in index.html')}}
console.log('== Node tests');
for(const t of ['tests/test_engine.js','tests/test_walkmaps.js']){if(!fs.existsSync(path.join(dir,t)))continue;
  const r=cp.spawnSync('node',[t],{cwd:dir,encoding:'utf8'});const last=(r.stdout||'').trim().split('\n').pop();if(r.status===0)ok(t+': '+last);else{bad(t+' failed');console.log((r.stdout||'').split('\n').slice(-8).join('\n'))}}
console.log('\n'+(errs?'CHECK FAILED: ':'CHECK OK: ')+errs+' errors, '+warns+' warnings');
console.log('Browser tests (need Playwright): node tools/screens_snapshot.js . | diff - tests/screens_baseline.txt ; node tools/e2e_storage.js . ; e2e_places.js ; e2e_menus.js ; e2e_walk.js . out');
if(errs)process.exit(1);
if(pack){const name=out||path.basename(dir)+'.zip';const r=cp.spawnSync('zip',['-qr',path.resolve(name),path.basename(dir)],{cwd:path.dirname(dir),encoding:'utf8'});
  if(r.status===0)console.log('packed -> '+path.resolve(name));else{console.log('zip program not found; pack the folder yourself');process.exit(1)}}
