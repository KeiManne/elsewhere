// Keep the seed local while sampling a whole sheet of paper or floor mat.
// Advance the room's sequence by exactly one step per pixel so other objects
// (bottles, plants, towels) don't move between a bake and a visit.
export function grainPixels(context,width,height,amount,seed){
 const image=context.getImageData(0,0,width,height),pixels=image.data;
 const scale=amount/4294967296;
 for(let i=0;i<pixels.length;i+=4){
   seed=Math.imul(1664525,seed)+1013904223|0;
   const delta=(seed>>>0)*scale-.5*amount;
   pixels[i]+=delta;pixels[i+1]+=delta;pixels[i+2]+=delta
 }
 context.putImageData(image,0,0);
 return seed>>>0
}
