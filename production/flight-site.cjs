// Local builds never leave the test tab. Only an explicit live run can read
// the public game and its assets. Never submit analytics or player data.
const path=require('node:path'),fs=require('node:fs');
const host='https://keithjmenezes.com';
module.exports=async function flightSite(page,site,errors,live=false){
 if(live)await page.addInitScript(()=>localStorage.setItem('km.elsewhere.stats.off','1'));
 await page.route('**/*',route=>{
   const req=route.request(),u=new URL(req.url());
   if(u.origin!==host||req.method()!=='GET'||u.pathname.startsWith('/api/'))return route.abort();
   const f=path.resolve(site,u.pathname==='/elsewhere'?'elsewhere.html':u.pathname.slice(1));
   if(!f.startsWith(site+path.sep)||!fs.existsSync(f)||!fs.statSync(f).isFile()){
     if(u.pathname.startsWith('/assets/elsewhere/'))errors.push('Missing '+u.pathname);
     return route.abort()
   }
   if(live)return u.pathname==='/elsewhere'||u.pathname.startsWith('/assets/elsewhere/')?route.continue():route.abort();
   return route.fulfill({path:f})
 });
 return host+'/elsewhere'
}
