// Pack the source scans once. Read them as data with no colour transform.
const path=require('node:path'),sharp=require('sharp');
const src=process.argv[2];
if(!src)throw Error('Pass the directory containing the source JPEGs.');
const clamp=x=>Math.max(0,Math.min(255,Math.round(x)));
async function plate(id,file,size,base,gain,bump,bias,rough){
 if(process.argv.length>3&&!process.argv.slice(3).includes(file))return;
 const input=type=>sharp(path.join(src,id+'_'+type+'.jpg')).resize(size,size).removeAlpha().toColourspace('srgb');
 const [albedo,normal,coat]=await Promise.all([
   ...id.endsWith('1K-JPG')?[input('Color'),input('NormalGL'),input('Roughness').blur(.85)]:
     [input(id==='leather_red_03'?'coll1_1k':'diff_2k'),input('nor_gl_1k'),input('rough_1k').blur(.85)]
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
 console.log(file,size,info.size);
 const small={oiled:['oak',384],hide:['grainLeather',224],inox:['brushed',160]}[file];
 if(small){
   const [name,pixels]=small,dir=path.join(__dirname,'../roam/surfaces');
   await sharp(path.join(dir,file+'.webp')).resize(pixels,pixels)
     .webp({quality:89,alphaQuality:92,effort:5}).toFile(path.join(dir,name+'.webp'))
 }
}
(async()=>{
 await plate('dark_wood','oiled',1024,92.9,2.01,12,[127.3,127],160.1);
 await plate('walnut_veneer','marquetry',896,138.2,6,9,[126.9,126.7],147);
 await plate('leather_red_03','hide',512,94.6,6.2,16,[126.1,127.8],134.8);
 if(process.argv.includes('fired'))await plate('floor_tiles_08','fired',768,135,2.15,7,[153,153],130);
 if(process.argv.includes('inox'))await plate('Metal010_1K-JPG','inox',640,132.1,3.6,14,[126.5,128.5],110)
})().catch(e=>{console.error(e);process.exitCode=1});
