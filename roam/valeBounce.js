// At each lit face, deposit the colour of the reflected sun in the cell
// outside it. Spread it along the surface normal, stopping at the next wall.
// x,z,y storage matches the editable blocks and the 3D texture.
export function sunSpill(blocks,w,palette){
 const a=w*w,h=blocks.length/a,field=new Uint8Array(blocks.length*4);
 const ray=[];
 let x=0,y=0,z=0;
 while(x<w&&z<w&&y<h){
   const u=(x+.5)/39,v=(y+.5)/38,q=(z+.5)/28;
   if(u<v&&u<q)x++;
   else if(v<q)y++;
   else z++;
   ray.push([y*a-x-w*z,y,x,z])
 }
 const trace=new Int32Array(ray.flat());
 function transmit(i,x,y,z){
   let sun=1;
   for(let n=0;n<trace.length;n+=4){
     if(y+trace[n+1]>=h||x<trace[n+2]||z<trace[n+3])break;
     const b=blocks[i+trace[n]];
     if(!b)continue;
     if(b!==5&&b!==7)return 0;
     sun*=.43;
     if(sun<.04)return 0
   }
   return sun
 }
 function add(i,b,energy){
   const c=palette[b];
   if(!c)return;
   const j=i*4;
   field[j]=Math.min(255,field[j]+energy*c.r);
   field[j+1]=Math.min(255,field[j+1]+energy*c.g);
   field[j+2]=Math.min(255,field[j+2]+energy*c.b)
 }
 function spill(i,b,stride,limit,energy){
   for(let n=0;n<limit&&!blocks[i];n++,i+=stride,energy*=.51)add(i,b,energy)
 }
 function rebuild(){
   field.fill(0);
   for(let y=0,i=0;y<h;y++){
     for(let z=0;z<w;z++)for(let x=0;x<w;x++,i++){
       if(blocks[i])continue;
       const floor=y&&blocks[i-a],east=x<w-1&&blocks[i+1],back=z<w-1&&blocks[i+w];
       if(!floor&&!east&&!back)continue;
       const power=transmit(i,x,y,z);
       if(!power)continue;
       if(floor)spill(i,floor,a,Math.min(4,h-y),power*158);
       if(east)spill(i,east,-1,Math.min(4,x+1),power*162);
       if(back)spill(i,back,-w,Math.min(4,z+1),power*117)
     }
   }
 }
 // A single edit changes the face at the edit, the line of shadow
 // behind it, and up to four receivers along each affected normal.
 // Gather the nearest face on each axis. A second wall stops the first.
 function gather(i,step,count,power){
   for(let j=i;count--;j+=step,power*=.51){
     const b=blocks[j+step];
     if(!b)continue;
     add(i,b,transmit(j,j%w,Math.floor(j/a),Math.floor(j/w)%w)*power);
     break
   }
 }
 function shade(i,x,y,z){
   const j=4*i,r0=field[j],g0=field[j+1],b0=field[j+2];
   field[j]=field[j+1]=field[j+2]=0;
   if(!blocks[i]){
     gather(i,-a,Math.min(4,y),158);
     gather(i,1,Math.min(4,w-x-1),162);
     gather(i,w,Math.min(4,w-z-1),117)
   }
   return field[j]!==r0||field[j+1]!==g0||field[j+2]!==b0
 }
 function change(index){
   const x=index%w,y=Math.floor(index/a),z=Math.floor(index/w)%w;
   let dirty=false;
   for(let n=-4;n<trace.length;n+=4){
     const u=n<0?x:x+trace[n+2],v=n<0?y:y-trace[n+1],q=n<0?z:z+trace[n+3];
     if(v<0||u>=w||q>=w)break;
     const i=n<0?index:index-trace[n];
     if(n>=0&&(blocks[i]||!(v&&blocks[i-a]||u<w-1&&blocks[i+1]||q<w-1&&blocks[i+w])))continue;
     if(shade(i,u,v,q))dirty=true;
     for(let d=1;d<=(n<0?4:3);d++){
       if(v+d<h&&shade(i+d*a,u,v+d,q))dirty=true;
       if(u>=d&&shade(i-d,u-d,v,q))dirty=true;
       if(q>=d&&shade(i-d*w,u,v,q-d))dirty=true
     }
   }
   return dirty
 }
 rebuild();
 return {field,change}
}
