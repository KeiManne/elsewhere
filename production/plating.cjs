// node production/plating.cjs
// Tooling for the hulls and service doors. R is the paint and dirt mask,
// GB are tangent slopes. No external images or image libraries.
const {chromium}=require('playwright');
const {writeFileSync}=require('node:fs'),path=require('node:path');
(async()=>{
 const browser=await chromium.launch();
 try{
   const page=await browser.newPage({offline:true});
   const district=await page.evaluate(()=>{
     // One repeat covers dozens of dry docks. R is the cold finish, G
     // is elevation and B carries the sparse, occupied decks.
     const N=1024,canvas=document.createElement('canvas');canvas.width=canvas.height=N;
     const draw=canvas.getContext('2d');
     let seed=9462;
     const rnd=n=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296*n)|0;
     function slab(x,y,w,h,v,e=90,l=0){
       draw.fillStyle='rgb('+v+','+e+','+l+')';draw.fillRect(x,y,w,h)
     }
     function gantry(x,y,w,h,t){
       slab(x,y,w,h,46,42);
       const pitch=3+rnd(5);
       for(let i=1;i<w-3;i+=pitch){
         const d=2+rnd(h-2);
         slab(x+i,y,2,d,t+14,121);
         if(rnd(4)===1)slab(x+i,y+d-2,2,2,216,140,205)
       }
       slab(x,y+h-1,w,1,t+41,167)
     }
     function wharf(x,y,w,h){
       const depth=rnd(34)+110,tint=118+rnd(48);
       slab(x+1,y+1,w-2,h-2,tint,depth);
       const tower=rnd(4);
       let yy=y+2;
       while(yy<y+h-4){
         const d=Math.min(3+rnd(13),y+h-yy-1),py=yy;
         for(let xx=x+1;xx<x+w-2;){
           const l=Math.min(6+rnd(41),x+w-xx-2),u=tint-41+rnd(82);
           slab(xx,py,l,d-1,u,depth-13+rnd(29));
           if(l>11&&rnd(8)<2)slab(xx,py,l,1,u*.65,depth-41);
           if(l>6&&d>3&&rnd(8)<2){
             for(let j=0;j<l-2;j+=3)if(rnd(5))slab(xx+j,py+2,2,1,228,144,231)
           }
           xx+=l+1
         }
         yy+=d
       }
       if(tower===2&&h>19&&w>30){
         const l=rnd(2)?w-6:14+rnd(w-21);
         gantry(x+3,y+3,l,7+rnd(h-11),tint)
       }else if(tower===1&&w>19){
         const xx=x+7+rnd(w-14);
         slab(xx,y,5,h,79,52);
         slab(xx+1,y,1,h,181,185);
         slab(xx+3,y+h*.4,1,h*.6,122,145)
       }
     }
     slab(0,0,N,N,85,69);
     for(let i=0;i<N;i+=128){
       const a=22+rnd(27),b=52+rnd(37);
       for(const [row,end] of [[0,a],[a,b],[b,128]]){
         if(end-row<13){gantry(0,i+row,N,end-row,155);continue}
         for(let x=0;x<N;){
           const w=Math.min(32+8*rnd(12),N-x);
           wharf(x,i+row,w,end-row);x+=w
         }
       }
       for(let x=0;x<N;){
         const w=Math.min(38+rnd(95),N-x);
         slab(x,i,w,4,55,36);
         if(rnd(4)===1)slab(x,i,w,2,177,127);
         else if(rnd(4)===1)for(let j=0;j<w-4;j+=5)slab(x+j,i+1,3,1,166,177,rnd(3)?244:0);
         x+=w
       }
     }
     return canvas.toDataURL('image/webp',.88).split(',')[1]
   });
   writeFileSync(path.join(__dirname,'../roam/surfaces/orbital.webp'),Buffer.from(district,'base64'));
   const map=await page.evaluate(()=>{
     const N=1024,canvas=document.createElement('canvas');canvas.width=canvas.height=N;
     const ctx=canvas.getContext('2d',{willReadFrequently:true}),{floor,min,max,abs,sqrt}=Math;
     let seed=2907;
     const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
     // Draw height and base reflectance into separate channels. Every
     // stamped part has a return, a recessed seam and a rolled edge.
     function colour(r,h,a=1){return 'rgba('+r+','+h+',0,'+a+')'}
     function rect(x,y,w,d,r,h,rad=0){
       ctx.fillStyle=colour(r,h);ctx.beginPath();ctx.roundRect(x,y,w,d,rad);ctx.fill()
     }
     function pin(x,y){
       rect(x-2,y-2,4,4,53,84,2);rect(x-1,y-1,2,2,169,165,1)
     }
     function slot(x,y,w,h,c){
       rect(x,y,w,h,c*.46,54,3);
       rect(x+1.5,y+1.5,w-3,h-3,c*.91,101,2)
     }
     function skin(x,y,w,h,n){
       const shade=floor(118+random()*34-(random()>.84?23:0)),v=3+random()*4;
       rect(x+.35,y+.35,w-.7,h-.7,67,78,v);
       rect(x+1.37,y+1.37,w-2.74,h-2.74,shade+21,157,v);
       rect(x+2.22,y+2.22,w-4.44,h-4.44,shade,131,v-.67);
       if(w>60&&h>42){
         const k=floor(random()*5);
         if(k===1||k===4){
           const a=k===4?x+w-41:x+12,b=y+h*.18,dh=min(51,floor(h*.61));
           slot(a,b,29,dh,shade);
           if(k===4)for(let i=3;i<dh-4;i+=4)rect(a+5,b+i,19,2,57,65);
           else{
             rect(a+4,b+4,21,dh-8,shade+5,144,1);
             rect(a+10,b+9,8,3,76,89,1)
           }
         }
         for(const i of [y+6,y+h-6]){
           const count=floor(w/(n?37:52));
           for(let j=0;j<=count;j++)pin(x+7+(w-14)*j/count,i)
         }
         if(h>88)for(const i of [x+6,x+w-6]){
           const count=floor(h/39);
           for(let j=1;j<count;j++)pin(i,y+7+(h-14)*j/count)
         }
         if(w>109&&h>65&&k!==4){
           // Inspection strip and a seal. The marks disappear in mipmaps.
           rect(x+w-44,y+h-24,33,12,51,119,1);
           for(let j=0;j<3;j++)for(let q=0;q<6;q++){
             rect(x+w-41+q*4.6,y+h-22+j*3,1+random()*3.6,1.23,158,122)
           }
           if(k===2)for(let i=0;i<5;i++)rect(x+w-69+i*4.31,y+h-21,2.3,7,78,121)
         }
       }
       for(let i=0;i<h/16;i++){
         const dy=y+2+random()*(h-4),x0=x+random()*w*.12+1.6;
         const run=min(w*.75,4+random()**3*120);
         const g=ctx.createLinearGradient(x0,dy,x0+run,dy);
         g.addColorStop(0,colour(random()<.6?20:255,114,.09+random()*.36));g.addColorStop(1,colour(72,134,0));
         ctx.fillStyle=g;ctx.fillRect(x0,dy,run,.6+random()**3*7)
       }
     }
     rect(0,0,N,N,45,53);
     let y=0;
     for(const h of [96,128,64,144,80,176,48,96,64,128]){
       let x=0;
       while(x<N){
         const left=N-x,w=left<236?left:96+32*floor(random()*4);
         if(h>=96&&random()<.34){
           const a=floor(.33*h);
           skin(x,y,w,a,1);skin(x,y+a,w,h-a,1)
         }else if(random()<.17&&w>104){
           skin(x,y,32,h,1);skin(x+32,y,w-32,h,0)
         }else skin(x,y,w,h,0);
         x+=w
       }
       y+=h
     }
     if(y!==N)throw Error('Non-periodic hull');
     const ink=ctx.getImageData(0,0,N,N).data,out=ctx.createImageData(N,N);
     const idx=(x,y)=>(x&(N-1))+((y&(N-1))*N);
     const at=(x,y)=>ink[4*idx(x,y)+1];
     const dirt=new Float32Array(N*N);
     for(const k of [8,16,32,128,256]){
       const data=Float32Array.from({length:k*k},()=>random()-.5);
       const s=(x,y)=>data[(x%k)+(y%k)*k];
       for(let j=0;j<N;j++){
         const v=j*k/N,b=floor(v),f=v-b;
         for(let i=0;i<N;i++){
           const u=i*k/N,a=floor(u),g=u-a;
           dirt[idx(i,j)]+=((s(a,b)*(1-g)+s(a+1,b)*g)*(1-f)+(s(a,b+1)*(1-g)+s(a+1,b+1)*g)*f)*(.76+1/sqrt(k))
         }
       }
     }
     for(let j=0;j<N;j++)for(let i=0;i<N;i++){
       const p=idx(i,j),q=4*p,g=dirt[p],rust=max(0,g-.14),chip=random()>.96&&g>.23?1:0;
       const edge=max(0,at(i,j)-138);
       out.data[q]=ink[q]+(random()-.5)*22-13*g-55*rust*rust+edge*abs(g)-chip*71;
       out.data[q+1]=128+.81*(at(i-1,j)-at(i+1,j))+9*(random()-.5)+chip*21;
       out.data[q+2]=128+.81*(at(i,j+1)-at(i,j-1))+9*(random()-.5)-chip*12;
       out.data[q+3]=255
     }
     ctx.putImageData(out,0,0);
     return canvas.toDataURL('image/webp',.92).split(',')[1]
   });
   const image=Buffer.from(map,'base64');
   writeFileSync(path.join(__dirname,'../roam/surfaces/alloy.webp'),image);
   console.log(image.length+' bytes')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
