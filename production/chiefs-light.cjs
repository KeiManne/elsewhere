// Offline only. Render exactly the surfaces the player can walk around.
const path=require('node:path'),fs=require('node:fs');
const trace=require('./lightmap.cjs');

async function mesh(steps,volume,checkout=false,theatre=false){
 const room=await import('../roam/clubParts.js');
 const {finish}=room;
 const {stairRoom,stairSize}=await import('../roam/stairRoom.js');
 const till=checkout?await import('../roam/counterRoom.js'):null;
 const booth=theatre?await import('../roam/boxOffice.js'):null;
 const {width,height}=theatre?booth.officeSize:checkout?till.counterSize:steps?stairSize:room;
 const {soundRoom}=await import('../roam/soundRoom.js');
 const T=await import('three');
 const surface=volume?null:new Float32Array(width*height*6);
 function cover(b,i,pixel,w=1,h=1,circle){
   const p=i*3,vert=w*h===1;
   for(let y=0;y<h;y++)for(let x=0;x<w;x++){
     let j=(pixel+y*width+x)*6;
     if(circle){
       surface[j]=b.p[p]+circle.r*((2*x+1)/w-1);
       surface[j+1]=b.p[p+1]+.0018;
       surface[j+2]=b.p[p+2]+circle.r*((2*y+1)/h-1);
       surface[j+4]=1;
       continue
     }
     for(let k=0;k<3;k++){
       const n=b.n[p+k]/32767,a=b.p[p+k];
       surface[j+k]=a+n*.0018+(vert?0:(b.p[p+3+k]-a)*(x+.5)/w+(b.p[p+6+k]-a)*(y+.5)/h);
       surface[j+3+k]=n
     }
   }
 }
 function lounge(){
   let step;const builder=theatre?booth.boxOffice(T,cover):soundRoom(T,volume?undefined:cover);
   do{step=builder.next()}while(!step.done);
   return step.value
 }
 const {lights,pieces,rows,surfaces}=checkout?till.counterRoom(T,cover):steps?stairRoom(T,cover):lounge();
 const bounds=volume?[...volume.origin,...volume.size]:checkout?[-.4733,.3686,1,width,height,0]:[0,1,0,width,height,0];
 const head=new Float32Array([...bounds,0,...lights.flat()]);
 new Int32Array(head.buffer)[6]=lights.length;
 const blocks=[Buffer.from(head.buffer)];
 if(surface)blocks.push(Buffer.from(surface.buffer));
 console.log(rows,'rows,',surfaces,'panels,',lights.length,'lamps');
 const open=new Set([finish.lamp,finish.bulb,finish.print,finish.screen,finish.lens]);
 const tint=new T.Color();
 for(const {g} of pieces){
   const {position,ink}=g.attributes;
   const idx=g.index.array,tris=new Float32Array(idx.length*4);
   let n=0;
   for(let j=0;j<idx.length;j+=3){
     const i=idx[j],mat=ink.array[i*4+3]&127;
     if(open.has(mat))continue;
     for(let v=0;v<3;v++){
       const k=idx[j+v]*3;
       for(let a=0;a<3;a++)tris[n++]=position.array[k+a]
     }
     tint.setRGB(ink.getX(i),ink.getY(i),ink.getZ(i),T.SRGBColorSpace).multiplyScalar(.76);
     tris[n++]=tint.r;tris[n++]=tint.g;tris[n++]=tint.b
   }
   blocks.push(Buffer.from(tris.buffer,0,n*4))
 }
 return {input:Buffer.concat(blocks),width,height}
}

// The volume for moving bodies and the lightmaps for the woodwork
// have to see exactly the same furniture and the same 34 emitters.
module.exports=async volume=>(await mesh(false,volume)).input;

async function bake(){
 const sharp=require('sharp'),steps=process.argv.includes('--stairs');
 const checkout=process.argv.includes('--checkout');
 const theatre=process.argv.includes('--theatre');
 const {input,width,height}=await mesh(steps,null,checkout,theatre);
 const pixels=trace(checkout?14:16,process.env.EW_RAYS||96,input);
 // Extend each chart into its gutter for the filtered reads along its edges.
 for(const offset of [4,4,4*width,4*width]){
   for(let k=0;k<pixels.length;k+=4)if(!pixels[k+3]){
     const i=pixels[k+3-offset]===255?k-offset:k+offset;
     if(pixels[i+3]===255){pixels.set(pixels.subarray(i,i+3),k);pixels[k+3]=1}
   }
   for(let i=3;i<pixels.length;i+=4)if(pixels[i]===1)pixels[i]=255
 }
 await sharp(pixels,{raw:{width,height,channels:4}}).removeAlpha().webp({quality:96,smartSubsample:true}).toFile(process.env.EW_BAKE||path.join(__dirname,'../roam/surfaces',theatre?'theatre.webp':checkout?'checkout.webp':steps?'landing.webp':'last-call.webp'))
}
if(require.main===module)bake().catch(e=>{console.error(e.message);process.exitCode=1});
