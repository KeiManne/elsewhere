// Bake a photograph onto the same triangles and openings as the game.
// Projects the measured three-dimensional landmarks in neutral head space.
// Hair uses its own strip. No source paths or photos go into the game.
const fs=require('node:fs'),path=require('node:path'),sharp=require('sharp');
const {triangles,openings}=require('../roam/namiHeads.json');
const crown=require('./studio-hair.cjs');
const fitted=JSON.parse(fs.readFileSync(0,'utf8'));
const out=process.argv[2];
if(fitted.length!==10||!out)throw Error('Run studio-faces.py with the ten reference frames');
fs.mkdirSync(out,{recursive:true});
const n=288,columns=5,rows=3,width=n*columns,height=n*rows;
const limit=(x,m=1)=>Math.min(m,Math.max(0,x)),rgb=a=>limit(Math.round(a),255);
const pixels=Buffer.alloc(width*height*3);
// Face Landmarker indexes one side first. The opposite cheek starts
// at 248 and follows the same order, skipping the 28 points on the centre line.
const centre=new Set([0,1,2,4,5,6,8,9,10,11,12,13,14,15,16,17,18,19,94,151,152,164,168,175,195,197,199,200]);
const pair=[];
for(let j=0,k=248;j<248;j++){
 if(centre.has(j))pair[j]=j;
 else {pair[j]=k;pair[k++]=j}
}
const faces=Buffer.from(triangles,'base64');
const tris=[];
for(let i=0;i<faces.length;i+=6)tris.push([0,2,4].map(k=>faces.readUInt16LE(i+k)));
// The game supplies the inside of the mouth. Retain the actual eye colours.
for(const [up,lo] of openings){
 for(let j=1;j<up.length;j++)tris.push([up[j-1],up[j],lo[j]],[up[j-1],lo[j-1],lo[j]])
}

function mapPhoto(uv,{data,info},projected,dest,valid){
 const sample=(x,y,c)=>data[c+3*(limit(x,info.width-1)+limit(y,info.height-1)*info.width)];
 for(const tri of tris){
   const [[x1,y1],[x2,y2],[x3,y3]]=tri.map(t=>projected[t]);
   const [[a,b],[c,d],[e,f]]=tri.map(t=>uv[t]);
   const span=(x2-x1)*(y3-y1)-(x3-x1)*(y2-y1);
   if(Math.abs(span)<.001)continue;
   for(let y=Math.ceil(Math.min(y1,y2,y3));y<=Math.max(y1,y2,y3);y++)
   for(let x=Math.ceil(Math.min(x1,x2,x3));x<=Math.max(x1,x2,x3);x++){
      const u=((x-x1)*(y3-y1)-(x3-x1)*(y-y1))/span;
      const v=((x2-x1)*(y-y1)-(x-x1)*(y2-y1))/span;
      if(Math.min(u,v,1-u-v)<-.00001)continue;
      const sx=a+(c-a)*u+(e-a)*v-.5,sy=b+(d-b)*u+(f-b)*v-.5;
      const X=Math.floor(sx),Y=Math.floor(sy),l=sx-X,h=sy-Y;
      for(let k=0;k<3;k++){
        const near=sample(X,Y,k)*(1-l)+sample(X+1,Y,k)*l;
        const far=sample(X,Y+1,k)*(1-l)+sample(X+1,Y+1,k)*l;
        pixels[dest(x,y)+k]=rgb(near*(1-h)+far*h)
      }
      valid[y*n+x]=1
   }
 }
}

// Ryan and Hindie wear modelled frames, so soften the photographed rims.
function softenFrames(i,dest){
 const sample=Buffer.from(pixels);
 const rim=i===2?[[28,78],[54,82],[62,74],[89,72],[119,74],[132,79],[136,82],[125,117]]:
   [[30,67],[54,74],[64,104],[74,132],[89,140],[121,141],[136,124],[138,99],[125,81],[74,73]];
 const other=i===2?[[136,82],[143,82]]:[[135,92],[144,93]];
 function away(x,y,points){
   let near=1e8;
   for(let k=1;k<points.length;k++){
     const [a,b]=points[k-1],[c,d]=points[k];
     const t=limit(((x-a)*(c-a)+(y-b)*(d-b))/((c-a)**2+(d-b)**2));
     near=Math.min(near,Math.hypot(x-a-t*(c-a),y-b-t*(d-b)))
   }
   return near
 }
 for(let y=50;y<155;y++)for(let x=30;x<258;x++){
   const u=x<144?x:287-x;
   const width=i===2?4.2:9;
   const k=dest(x,y),mix=limit((width-Math.min(away(u,y,rim),away(u,y,other)))/(.7*width));
   if(!mix)continue;
   const amount=(i===2?.91:.76)*mix;
   for(let c=0;c<3;c++){
     let total=0;
     for(let j=0;j<16;j++){
       const a=j*Math.PI/8,r=width*1.32;
       total+=sample[dest(Math.round(x+r*Math.sin(a)),Math.round(y+r*Math.cos(a)))+c]/16
     }
     pixels[k+c]=rgb((1-amount)*sample[k+c]+amount*(total*.78+.22*[189,137,105][c]))
   }
 }
}

// Kev's reference is a three-quarter view from beside the window.
function clearLenses(dest){
 // The real rims sit on a separate frame in front of the face.
 // Sample to either side of their trace underneath, in texture space.
 const base=Buffer.from(pixels);
 const line=[[36,94],[53,101],[79,114],[82,119],[83,140],[86,153],[93,158],[111,158],[117,156],[128,133],[134,113],[143,111]];
 const rim=new Uint8Array(n*n);
 for(let k=1;k<line.length;k++){
   const [x1,y1]=line[k-1],[x2,y2]=line[k];
   const r=k<4?5:4;
   for(let y=Math.min(y1,y2)-r;y<=Math.max(y1,y2)+r;y++)for(let x=x1-r;x<=x2+r;x++){
     const t=limit(((x-x1)*(x2-x1)+(y-y1)*(y2-y1))/((x2-x1)**2+(y2-y1)**2));
     if(Math.hypot(x-x1-t*(x2-x1),y-y1-t*(y2-y1))<r)rim[y*n+x]=rim[y*n+n-x-1]=1
   }
 }
 for(let y=80;y<=175;y++)for(let x=29;x<n-29;x++){
   const a=Math.min(x,n-x-1),off=dest(x,y);
   if(y>=95&&y<=116&&a>=71&&a<=131&&base[off]<86)rim[y*n+x]=1;
   if(a>=117&&y>=100&&y<=119&&base[off]<91)rim[y*n+x]=1;
   if(!rim[y*n+x])continue;
   let sum=0,s=[0,0,0];
   for(let j=-10;j<=10;j++)for(let k=-10;k<=10;k++){
     if(rim[(y+j)*n+x+k])continue;
     const l=dest(x+k,y+j);
     if(base[l]<84)continue;
     const w=1/(1+(j*j+k*k)**1.8);
     for(let channel=0;channel<3;channel++)s[channel]+=w*base[l+channel];
     sum+=w
   }
   for(let channel=0;channel<3;channel++)if(sum)pixels[off+channel]=rgb(s[channel]/sum)
 }
 // Reproject the visible iris inside the rim and centre it on the socket.
 for(let x=75;x<=122;x++)for(let y=97;y<115;y++){
   const wx=limit((x-76)/7)*limit((121-x)/7);
   const arch=Math.max(0,1-((x-98)/21)**2);
   const wy=limit((115-y)/6)*limit((y-(103-5*arch))/1.8);
   const sx=103+.855*(x-98),sy=107.6+.768*(y-104.5);
   const xx=Math.floor(sx),yy=Math.floor(sy),u=sx-xx,v=sy-yy;
   if(!wx||!wy)continue;
   for(let c=0;c<3;c++){
     const sample=(x,y)=>base[dest(x,y)+c],a=dest(x,y)+c,b=dest(n-1-x,y)+c;
     const eye=(sample(xx,yy)*(1-u)+sample(xx+1,yy)*u)*(1-v)+(sample(xx,yy+1)*(1-u)+sample(xx+1,yy+1)*u)*v;
     const w=wx*wy;
     pixels[a]=pixels[b]=rgb(pixels[a]*(1-w)+eye*w)
   }
 }
}

function windowLight(dest){
 // Balance the light from the window without losing detail on the lips.
 const fall=(x,y,w,h)=>Math.exp(-(x*x/(w*w)+y*y/(h*h)));
 const before=Buffer.from(pixels);
 for(let y=86;y<265;y++)for(let x=41;x<247;x++){
   const s=Math.abs(x-143.5),k=dest(x,y);
   const reach=limit((y-108)/9);
   const nose=fall(s,y-132,6.5,25)+.91*fall(s,y-164,8,11);
   const tint=fall(s-46,y-137,29,33)*reach;
   const jaw=fall(s,y-247,31,45);
   const lip=fall(s,y-194,48,14);
   const shade=fall(s,y-202,51,44);
   const chin=fall(s,y-215,26,48);
   const bridge=fall(s,y-110,19,11);
   for(let c=0;c<3;c++){
     const white=[203,153,129][c];
     let value=before[k+c];
     const amount=limit(.85*nose+.41*tint+.57*jaw+.074*shade+.29*chin+.56*bridge,.94)*(1-.96*lip);
     const shadow=value*(1-amount)+white*amount;
     // Soften the narrow reflection and its mirrored edge over the nose.
     let sum=0;
     for(let l=-4;l<=4;l++)sum+=before[k+c+l*3]/9;
     value=shadow+(sum-value)*.51*bridge+lip*[8,-4,4][c];
     pixels[k+c]=rgb(value)
   }
 }
}

// Transfer each photographed iris to the centre of its own eye.
// Resampling inside the lid contour leaves the lashes on their rims.
function centreEyes(i,projected,dest){
 const before=Buffer.from(pixels);
 for(const [side,[upper,lower]] of openings.slice(0,2).entries()){
   const drift=[[4.5,6.1],[10.9,8],[-2,3],[0,0],[-5.5,0],[4,2],[0,2],[0,5.3],[0,0],[-1.3,1.1]][i][side];
   if(!drift)continue;
   const points=upper.concat(lower.slice().reverse()).map(k=>projected[k]);
   const [[x1],[x2]]=[projected[upper[0]],projected[upper[8]]];
   const mid=(x1+x2)/2;
   for(let x=Math.ceil(Math.min(x1,x2));x<=Math.floor(Math.max(x1,x2));x++){
     const ys=[];
     for(let e=1;e<points.length;e++){
       const [ax,ay]=points[e-1],[bx,by]=points[e];
       if((ax<=x)===(bx<=x))continue;
       ys.push(ay+(by-ay)*(x-ax)/(bx-ax))
     }
     if(ys.length<2)continue;
     const top=Math.min(...ys),base=Math.max(...ys);
     for(let y=Math.ceil(top);y<=base;y++){
       const f=limit(Math.min(y-top,base-y)/1.96);
       const w=limit((Math.abs(x1-x2)/2-Math.abs(x-mid))/12.5);
       const sx=x+drift*w*f;
       const ptr=dest(x,y),u=Math.floor(sx),l=sx-u;
       for(let c=0;c<3;c++){
         const sample=(x)=>before[dest(x,y)+c];
         pixels[ptr+c]=rgb(sample(u)*(1-l)+sample(u+1)*l);
       }
     }
   }
 }
}

// Pad the perimeter across mip levels. Keep silhouettes isolated from their neighbours.
function pad(dest,valid){
 let edge=[];
 for(let k=0;k<n*n;k++)if(valid[k])edge.push(k);
 for(let s=0;s<12;s++){
   const next=[];
   for(const k of edge){
     const x=k%n,y=Math.floor(k/n),start=dest(x,y);
     for(const v of [k-1,k+1,k-n,k+n]){
       if(v<0||v>=n*n||valid[v]||Math.abs(x-v%n)>1)continue;
       valid[v]=1;next.push(v);pixels.copy(pixels,dest(v%n,Math.floor(v/n)),start,start+3)
     }
   }edge=next
 }
}

function balance(i,projected,dest,valid){
 function skin(side=-1){
   const means=[0,0,0],sites=[50,280,118,347,123,352,205,425,36,266,187,411,101,330,100,329];
   for(const id of (side===-1?sites:sites.filter((_,j)=>j%2===side)))for(let c=0;c<3;c++){
     const [x,y]=projected[id];means[c]+=pixels[dest(Math.round(x),Math.round(y))+c]/sites.length*(side===-1?1:2)
   }
   return means.map(rgb)
 }
 const measured=skin(),l=skin(0),r=skin(1);
 // Match the neck and hands in studioCast.js under neutral light.
 const tone=[[187,130,104],[183,128,95],[190,137,110],[205,149,125],[201,149,119],[187,127,89],[182,122,101],[166,115,86],[181,134,108],[171,109,80]][i]||measured;
 function shade(d,c,h){
     const a=limit(.5+1.68*(h-.5));
     // Remove the broadest left/right lighting gradient. Roll off
     // specular reflections that should move with the room lights.
     const mean=measured[c]*.25+.75*(l[c]*(1-a)+a*r[c]);
     let value=d*tone[c]/Math.max(.80*measured[c],mean);
     const detail=i===7?1.58:i===4?1.25:i===9?1.05:1;
     value=tone[c]+detail*(value-tone[c]);
     const sat=tone[c]*1.15;
     if(value>sat)value=sat+(value-sat)*.39;
     return rgb(value)
 }
 for(let x=0;x<n;x++)for(let y=0;y<n;y++){
   const ptr=dest(x,y);
   for(let c=0;c<3;c++)pixels[ptr+c]=valid[y*n+x]?shade(pixels[ptr+c],c,x/n):tone[c]
 }
 return shade
}

// The renderer reads 12 bits each for x and y, 8 for depth, then
// a separate RGB565 colour per vertex for the texture fallback.
function encode(mesh,dest){
 const bytes=Buffer.alloc(468*6);
 for(let j=0;j<468;j++){
   const [x,y,z]=mesh[j];
   bytes.writeUInt32LE(Math.round(4095*x)+4096*Math.round(4095*y)+16777216*rgb(z*460+87),4*j);
   const p=dest(Math.floor(x*n),Math.floor(y*n));
   const color=(pixels[p]>>3)<<11|(pixels[p+1]>>2)<<5|(pixels[p+2]>>3);
   bytes.writeUInt16LE(color,468*4+2*j)
 }
 return bytes.toString('base64')
}

function front(p,i){
 const a=Math.atan2(p[263][1]-p[33][1],p[263][0]-p[33][0]),co=Math.cos(a),si=Math.sin(a);
 p=p.slice(0,468).map(([x,y,z])=>[co*x+si*y,-si*x+co*y,z]);
 // Correct the measured foreshortening of the far cheek in the three-quarter shot.
 if(i===8)p=p.map(([x,y,z],j)=>{
   const other=p[pair[j]],front=p[x>=other[0]?j:pair[j]];
   return [(x-other[0])*.5+Math.sin(y*.051)*1.15,front[1]*.79+y*.21,front[2]*.73+z*.27]
 })
 const mx=(p[454][0]+p[234][0])*.5,my=(p[10][1]+p[152][1])*.5;
 const scale=.843/(p[152][1]-p[10][1]);
 const zFront=(p[234][2]+p[454][2])*.5;
 return p.map(([x,y,z])=>[(x-mx)*scale+.5,(y-my)*scale+.5,(z-zFront+(p[454][0]-p[234][0])*.463)*scale])
}

async function prepare(i){
 const {source,points,uv:photo}=fitted[i];
 const image=await sharp(source).toColourspace('srgb').removeAlpha().raw().toBuffer({resolveWithObject:true});
 const mesh=front(points,i);
 const uv=photo.map(([x,y],j)=>{
   if(i!==8||pair[j]===j||j>247)return [x,y];
   const [a,b]=photo[pair[j]];
   return [a,b]
 });
 const left=i%columns*n,top=Math.floor(i/columns)*n;
 const dest=(x,y)=>3*(left+x+width*(top+y)),valid=Buffer.alloc(n*n);
 // Never rasterise a bad projection into a neighbouring portrait.
 const projected=mesh.map(([x,y,z],j)=>{
   if(![x,y,z].every(Number.isFinite)||Math.min(x,y)<.001||Math.max(x,y)>.999)
     throw Error('Landmark '+j+' outside portrait '+i);
   return [x*n-.5,y*n-.5]
 });
 mapPhoto(uv,image,projected,dest,valid);
 if(i===2||i===5)softenFrames(i,dest);
 if(i===8){
   clearLenses(dest);
   windowLight(dest)
 }else centreEyes(i,projected,dest);
 pad(dest,valid);
 const shade=balance(i,projected,dest,valid);
 crown(i,image,n,pixels,shade);
 return encode(mesh,dest)
}

async function build(){
 const heads=[];
 for(let i=0;i<fitted.length;i++)heads.push(await prepare(i));
 const texture=sharp(pixels,{raw:{width,height,channels:3}});
 await texture.webp({quality:91,smartSubsample:true,effort:6}).toFile(path.join(out,'pier.webp'));
 fs.writeFileSync(path.join(out,'pierHeads.json'),JSON.stringify({columns,rows,heads})+'\n')
}
build().catch(e=>{console.error(e);process.exitCode=1})
