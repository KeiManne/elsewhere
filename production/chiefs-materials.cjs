// Pack the source scans once. All three read as data with no colour transform.
const path=require('node:path'),sharp=require('sharp');
const src=process.argv[2];
if(!src)throw Error('Pass the directory containing the Poly Haven JPEGs.');
const clamp=x=>Math.max(0,Math.min(255,Math.round(x)));
async function plate(id,file,size,base,gain,bump,bias,rough){
 const input=type=>sharp(path.join(src,id+'_'+type+'.jpg')).resize(size,size).removeAlpha().toColourspace('srgb');
 const [albedo,normal,coat]=await Promise.all([
   input(id==='leather_red_03'?'coll1_1k':'diff_2k'),input('nor_gl_1k'),input('rough_1k').blur(.85)
 ].map(img=>img.raw().toBuffer()));
 const out=Buffer.alloc(size*size*4);
 for(let i=0;i<size*size;i++){
   const p=3*i;
   out[4*i]=clamp(127.5+(albedo[p]-base)*gain);
   out[4*i+1]=clamp(127.5+(normal[p]-bias[0])*bump);
   out[4*i+2]=clamp(127.5+(normal[p+1]-bias[1])*bump);
   out[4*i+3]=clamp(128+Math.round((coat[p]-rough)*.21)*16)
 }
 const info=await sharp(out,{raw:{width:size,height:size,channels:4}}).webp({quality:87,alphaQuality:100,smartSubsample:true}).toFile(path.join(__dirname,'../roam/surfaces/'+file+'.webp'));
 console.log(file,size,info.size)
}
(async()=>{
 await plate('dark_wood','oiled',1024,92.9,2.01,12,[127.3,127],160.1);
 await plate('walnut_veneer','marquetry',896,138.2,6,9,[126.9,126.7],147);
 await plate('leather_red_03','hide',512,94.6,6.2,16,[126.1,127.8],134.8)
})().catch(e=>{console.error(e);process.exitCode=1});
