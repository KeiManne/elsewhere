// node production/film/pole.cjs <directory> [--take]
const fs=require('node:fs'),path=require('node:path');
const {chromium}=require('playwright');
const {buildSync}=require('esbuild');
async function record(folder,take){
 const app=buildSync({entryPoints:[path.join(__dirname,'pole.js')],bundle:true,write:false,loader:{'.png':'dataurl'}});
 const browser=await chromium.launch();
 try{
   const page=await browser.newPage({offline:true});
   const errors=[];
   page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,600))});
   page.on('pageerror',e=>errors.push(String(e)));
   await page.addScriptTag({content:app.outputFiles[0].text});
   await page.evaluate(size=>window.spot(size),+(process.env.WIDTH||(take?1920:800)));
   for(const i of take?Array.from({length:240},(_,i)=>i):[0,23,41,42,58,80,81,114,128,129,149,167,168,195,239]){
     const jpeg=await page.evaluate(t=>window.shot(t),i/30);
     if(errors.length)throw Error(errors.join('\n'));
     fs.writeFileSync(path.join(folder,'car-'+(1000+i)+'.jpg'),Buffer.from(jpeg,'base64'))
   }
 }finally{await browser.close()}
}
const folder=path.resolve(process.argv[2]);
fs.mkdirSync(folder,{recursive:true});
record(folder,process.argv.includes('--take')).catch(e=>{console.error(e);process.exitCode=1});
