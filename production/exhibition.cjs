// Record an empty profile through the actual finder. Use the same folder
// for each run. No HUD, account names or player uploads enter the prints.
// node production/street.cjs folder melbourne --desk --negatives --photos
// Repeat with --square, --tram --stop and --tram --lane in place of --photos.
// node production/exhibition.cjs folder
const fs=require('node:fs'),path=require('node:path'),{chromium}=require('playwright');
const images=['yarra','clocks','cathedral','square','town','gate','avenue']
 .map(name=>'data:image/jpeg;base64,'+fs.readFileSync(path.join(process.argv[2],name+'.jpg'),'base64'));

(async()=>{
 const browser=await chromium.launch();
 try{
   const page=await browser.newPage({offline:true});
   const data=await page.evaluate(async images=>{
     const sheet=document.createElement('canvas'),ctx=sheet.getContext('2d'),w=384,h=216;
     sheet.width=w*4;sheet.height=h*2;
     ctx.imageSmoothingQuality='high';ctx.filter='grayscale(1) sepia(.22) contrast(1.06)';
     for(const [i,src] of images.entries()){
       const img=new Image();img.src=src;await img.decode();
       if(img.width*9!==img.height*16)throw Error('Use the 16:9 desk prints');
       ctx.drawImage(img,w*(i%4),h*(i>>2),w,h)
     }
     return sheet.toDataURL('image/webp',.86).split(',')[1]
   },images);
   fs.writeFileSync(path.join(__dirname,'../roam/surfaces/exhibition.webp'),Buffer.from(data,'base64'))
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
