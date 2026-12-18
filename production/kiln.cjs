// Pack Rob Tuytel's CC0 Red Brick maps. See roam/surfaces/README.md.
const path=require('node:path'),sharp=require('sharp');
const size=640,raw={width:size,height:size,channels:3};
async function pack(folder){
 const [clay,normal,cavity,height]=await Promise.all(['diff','nor_gl','ao','disp'].map(id=>
   sharp(path.join(folder,'red_brick_'+id+'_1k.jpg')).resize(size,size).toColourspace('srgb').raw().toBuffer()
 ));
 const pixels=Buffer.alloc(size*size*3);
 for(let i=0;i<pixels.length;i+=3){
   // The iron-rich clay has a warmer cast than the lime between bricks.
   // Let neutral, recessed pixels pick up the mortar colour in the shader.
   const iron=clay[i]-clay[i+1];
   const light=44+.33*clay[i]+1.19*iron+.27*(height[i]-69)+.22*(cavity[i]-224);
   // Green carries the most JPEG luma. Give it the mortar and retain
   // both slopes at full resolution for low-angle sun.
   pixels[i+1]=Math.min(255,Math.max(0,Math.round(light)));
   pixels[i]=normal[i];pixels[i+2]=normal[i+1]
 }
 await sharp(pixels,{raw}).jpeg({quality:54,chromaSubsampling:'4:4:4',mozjpeg:true})
   .toFile(path.join(__dirname,'../roam/surfaces/kiln.jpg'))
}
pack(process.argv[2]).catch(e=>{console.error(e);process.exitCode=1})
