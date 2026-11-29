const {chromium}=require('playwright');const path=require('path');const PKG=path.resolve(process.argv[2]);
(async()=>{const br=await chromium.launch();let bad=0;
const fsx=require('fs'),pages=fsx.readdirSync(PKG+'/dev').filter(f=>f.endsWith('.html')&&f!=='index.html').map(f=>'dev/'+f);for(const m of fsx.readdirSync(PKG+'/modules'))if(fsx.existsSync(PKG+'/modules/'+m+'/sandbox.html')&&/harness\.js/.test(fsx.readFileSync(PKG+'/modules/'+m+'/sandbox.html','utf8')))pages.push('modules/'+m+'/sandbox.html');
for(const k of pages){
 const ctx=await br.newContext({viewport:{width:430,height:860}});const p=await ctx.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
 await p.route(/^https?:\/\//,r=>r.abort());p.on('dialog',d=>d.accept());
 await p.goto('file://'+PKG+'/'+k);await p.waitForFunction(()=>window.__dev&&document.getElementById('devbar'),null,{timeout:8000}).catch(()=>errs.push('no devbar'));
 await p.evaluate(()=>__dev.smoke());const r=await p.evaluate(()=>({s:window.__smoke,e:__dev.errors.slice()}));
 const ok=!errs.length&&r.s===0;if(!ok)bad++;console.log((ok?'ok   ':'FAIL ')+k,r.s,errs.concat(r.e).join('; '));await ctx.close()}
await br.close();process.exit(bad?1:0)})();
