// Build the surface sheet from Solar System Scope's 2k JPGs.
// FFMPEG=... node production/planet-maps.cjs /path/to/maps
// Source https://www.solarsystemscope.com/textures/ by INOVE, CC BY 4.0.
// Resampled, recropped to a shared atlas and channel-packed for Elsewhere.
const {execFileSync}=require('node:child_process'),path=require('node:path');
const tool=process.env.FFMPEG||'ffmpeg',dir=process.argv[2];
const width=2048,height=1536,atlas=Buffer.alloc(width*height*3);
function read(file,w){
 return execFileSync(tool,['-v','error','-i',path.join(dir,'2k_'+file+'.jpg'),'-vf','scale='+w+':'+w/2+':flags=lanczos',
   '-pix_fmt','rgb24','-f','rawvideo','-'],{maxBuffer:4*1024**2})
}
function place(name,x,y,w){
 const data=read(name,w);
 if(name==='earth_clouds'){
   const city=read('earth_nightmap',w);
   for(let i=0;i<data.length;i+=3){
     const l=city[i]*.78+city[i+1]*.22;
     data[i+1]=Math.round(l);data[i+2]=Math.round(Math.sqrt(l*255))
   }
 }
 for(let j=0;j<w/2;j++)data.copy(atlas,3*(width*(y+j)+x),j*w*3,(j+1)*w*3)
}
['earth_daymap','earth_clouds','jupiter','mars'].forEach((name,i)=>place(name,i%2*1024,512*(i>>1),1024));
['mercury','venus_atmosphere','saturn','uranus','neptune','sun'].forEach((name,i)=>place(name,i%4*512,1024+256*(i>>2),512));
// Reduce the height of the Milky Way strip. Bright stars are drawn separately.
const stars=read('stars_milky_way',1024);
for(let i=0;i<256;i++)stars.copy(atlas,3*(width*(1280+i)+1024),i*6144,i*6144+3072);
execFileSync(tool,['-v','error','-f','rawvideo','-s',width+'x'+height,'-pix_fmt','rgb24','-i','-','-frames:v','1',
 '-c:v','libwebp','-quality','90','-compression_level','6','-y',path.join(__dirname,'../roam/surfaces/sol.webp')],{input:atlas});
