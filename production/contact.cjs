// Visibility around a moving prop. Store the fraction of open sky on a
// millimetre grid in its own coordinates, so even pieces with no UVs can
// shadow each other. No ray tests or screen-space dependencies in the game.
const trace=require('./lightmap.cjs');
const sharp=require('sharp'),path=require('node:path');

function occlusion(mesh,[width,rows,steps],pitch,rays){
 // Enlarge millimetre features for the room tracer's self-intersection bias.
 const mm=.043;
 const header=new Float32Array([0,1,0,width,rows*steps,0,0]);
 const chart=new Float32Array(width*rows*steps*6);
 let n=0;
 for(let h=0;h<steps;h++)for(let z=0;z<rows;z++)for(let x=0;x<width;x++){
   chart[n++]=(x+.5-width/2)*mm*pitch;
   chart[n++]=(h+.5)*mm*pitch;
   chart[n++]=(z+.5-rows/2)*mm*pitch;
   chart[n++]=-.118;chart[n++]=.967;chart[n++]=-.225
 }
 const {index,attributes:{position}}=mesh.geometry;
 const triangles=new Float32Array(index.count*4);
 let j=0;
 for(let i=0;i<index.count;i+=3){
   for(let k=i;k<i+3;k++){
     const p=index.getX(k)*3;
     for(let d=0;d<3;d++)triangles[j++]=position.array[p+d]*mm*1000
   }
   // Zero albedo counts unblocked rays only.
   j+=3
 }
 const input=Buffer.concat([header,chart,triangles].map(a=>Buffer.from(a.buffer)));
 const bytes=trace(15,rays,input);
 const light=Buffer.alloc(width*rows*steps);
 // The open sky in job 15 is linear RGB (.036,.083,.162), encoded
 // as sqrt(radiance/5). Invert the blue channel, which has most range.
 for(let i=0;i<light.length;i++)light[i]=Math.min(255,Math.round(bytes[i*4+2]**2*5/(.162*255)));
 return light
}

async function cook(){
 const T=await import('three');
 const {filling}=await import('../roam/masa.js');
 const [w,h,d]=[128,80,34];
 const values=[true,false].map(pork=>{
   const {mesh}=filling(T,new T.Group(),new T.MeshBasicMaterial(),pork);
   return occlusion(mesh,[w,h,d],1.5,process.env.EW_RAYS||96)
 });
 // Put the dishes side by side. A grayscale texture survives chroma
 // subsampling and keeps the atlas under 4096 pixels on either axis.
 const data=Buffer.alloc(2*w*h*d);
 for(const [i,source] of values.entries())for(let j=0;j<h*d;j++){
   source.copy(data,(2*j+i)*w,j*w,(j+1)*w)
 }
 const file=process.env.EW_BAKE||path.join(__dirname,'../roam/surfaces/filling.webp');
 const out=await sharp(data,{raw:{width:2*w,height:h*d,channels:1}}).webp({quality:81,effort:5}).toFile(file);
 console.log('Moving contact volume',out.size,'bytes')
}
if(require.main===module)cook().catch(e=>{console.error(e);process.exitCode=1});
module.exports=occlusion;
