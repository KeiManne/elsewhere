// Keep the painted 16-pixel silhouettes. Each texel carries four smaller
// samples across it for the cut edges, fibres, stone pits and leaves.
// This generator never advances the random stream that laid out the valley.
export function cutFaces(pixels){
 const size=64,count=pixels.length/1024,width=size*count,field=new Float32Array(size*size);
 const bytes=new Uint8ClampedArray(width*size*4);
 let seed=448;
 function grit(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296-.5}
 for(let tile=0;tile<count;tile++){
   const cedar=tile===2||tile===4||tile===11||tile===29,log=tile===11;
   const leaf=tile===5||tile===7||tile===25,brick=tile===8||tile===2||tile===4;
   const stone=tile===3||tile===8||tile===12||tile>15&&tile<=24||tile===26;
   for(let y=0;y<size;y++)for(let x=0;x<size;x++){
     const i=4*((15-(y>>2))*count*16+tile*16+(x>>2));
     const luma=(pixels[i]+2*pixels[i+1]+pixels[i+2])/1020;
     let h=luma*(leaf?.61:.29),tone=0;
     if(cedar){
       const u=log?y:x,v=log?x:y;
       const ring=Math.sin(v*1.43+.57*Math.sin(.19*u+v*.14)+.74*Math.cos(.26*v+.06*u));
       const grain=ring*.74+grit()*.59;
       h+=.062*grain;tone+=.088*grain
     }else{
       const pit=grit();
       h+=pit*(stone?.132:.084);
       tone+=pit*(stone?.26:.18)
     }
     if(brick){
       const row=3-(y>>4),gap=(y&15)===15||x===13+32*(row&1);
       if(gap){h-=.34;tone-=.34}
     }
     if(tile===16||tile===17||tile===20||tile===22){
       // Raised veins have a light-facing facet and a chipped lower lip.
       // Keep the edges on the pixel grid of the actual ore.
       const exposed=tile===22?pixels[i+2]>135:pixels[i]>145;
       if(exposed){
         const cut=(x&3)+(y&3);
         h=.48+.037*(cut<4?cut:6-cut)+.04*luma;
         tone+=cut===3?.124:cut>4?-.22:.006
       }else h*=.69
     }
     if(tile===19){
       // Two families of thin fractures under the polished surface.
       const cracks=Math.sin(x*.36+y*.11+Math.cos(y*.43))+.69*Math.sin(y*.22-x*.094);
       h=luma*.045+.017*cracks;tone=cracks>1.53?.19:.06*cracks;
     }
     if(tile===6||tile===14||tile===15||tile===28){h=0;tone=0}
     field[x+y*size]=h;
     const j=4*(x+tile*size+y*width);
     bytes[j+2]=128*(1+tone);
     bytes[j+3]=255*(tile===19?.1:tile===22?.23:tile===4?.24:cedar?.43:stone?.69:leaf?.52:.81)
   }
   for(let y=0;y<size;y++)for(let x=0;x<size;x++){
     const i=x+y*size,j=4*(x+tile*size+y*width);
     bytes[j]=128+196*(field[i-(x?1:0)]-field[i+(x<63?1:0)]);
     bytes[j+1]=128+196*(field[i-(y?size:0)]-field[i+(y<63?size:0)])
   }
 }
 return new Uint8Array(bytes.buffer)
}
