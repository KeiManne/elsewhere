// Print once at proof size. UVs in boxOffice.js address this sheet in pixels.
// node production/ticket-stock.cjs
const fs=require('node:fs'),path=require('node:path');
const {chromium}=require('playwright');
(async()=>{
 const {letterpress}=await import('../roam/ticketStock.js');
 const browser=await chromium.launch({channel:'chromium'});
 try{
   const page=await browser.newPage({offline:true});
   const canvas=await page.evaluateHandle(letterpress);
   const data=await canvas.evaluate(c=>c.toDataURL('image/webp',.961).split(',')[1]);
   fs.writeFileSync(path.join(__dirname,'../roam/surfaces/tickets.webp'),Buffer.from(data,'base64'))
 }finally{await browser.close()}
})().catch(err=>{console.error(err);process.exitCode=1});
