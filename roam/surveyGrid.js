// A rolling terrain mesh. The 62.5 cm grid at the boots opens out to
// 80 m on the horizon. All rings share their edge vertices. As the centre
// moves only the newly exposed rows and columns need new height samples.
const {floor,round,max,sqrt}=Math;
const unit=.625,inner=20,band=11,levels=7,half=inner+band*levels,side=2*half+1;
function axis(){
 const points=new Float32Array(side),morph=new Float32Array(side);
 const matches=new Int16Array(side);
 let centre;
 function align(c){
   for(let s of [-1,1]){
     let q=s*c;
     for(let i=0;i<=half;i++){
       const level=i<=inner?0:1+floor((i-inner-1)/band);
       const stride=1<<level,k=half+s*i;
       if(i)q=(floor(q/stride)+1)*stride;
       const end=inner+level*band;
       const w=level===levels||!(q&stride)?0:max(0,1-(end-i)/6);
       morph[k]=w*w*(3-2*w);
       points[k]=s*q*unit
     }
   }
   centre=c
 }
 function track(value){
   const c=round(value/unit);
   if(c===centre){
     for(let i=0;i<side;i++)matches[i]=i;
     return false
   }
   const old=points.slice();
   align(c);
   let i=0;
   for(let j=0;j<side;j++){
     while(i<side&&old[i]<points[j])i++;
     matches[j]=old[i]===points[j]?i:-1
   }
   return true
 }
 function cell(v){
   let i=0,j=side-1;
   while(j-i>1){
     const m=(i+j)>>1;if(v<points[m])j=m;else i=m
   }
   return i
 }
 return {align,track,cell,points,morph,matches}
}

export function* surveyGrid(T,height){
 const east=axis(),south=axis(),xs=east.points,zs=south.points;
 east.align(0);south.align(0);
 const cells=side*side,geometry=new T.BufferGeometry();
 const pos=new T.BufferAttribute(new Float32Array(cells*3),3);
 const curvature=new T.BufferAttribute(new Int8Array(cells),1,true);
 geometry.setAttribute('curvature',curvature.setUsage(T.DynamicDrawUsage));
 const normal=new T.BufferAttribute(new Float32Array(cells*3),3);
 geometry.setAttribute('position',pos.setUsage(T.DynamicDrawUsage));
 geometry.setAttribute('normal',normal.setUsage(T.DynamicDrawUsage));
 const index=new Uint16Array((side-1)**2*6);
 let fresh=new Float32Array(cells),old=new Float32Array(cells);
 let c=0;
 for(let j=0;j<side;j++){
   for(let i=0;i<side;i++){
     const a=i+j*side;
     fresh[a]=height(xs[i],zs[j]);
     if(i+1===side||j+1===side)continue;
     index[c++]=a;index[c++]=a+side;index[c++]=a+1;
     index[c++]=a+1;index[c++]=a+side;index[c++]=a+side+1
   }
   if(j%13===12)yield
 }
 geometry.setIndex(new T.BufferAttribute(index,1));
 const p=pos.array,n=normal.array;
 function shape(){
   // Ease odd vertices onto their coarser neighbours before they disappear.
   for(let j=0,k=0;j<side;j++){
     for(let i=0;i<side;i++,k++){
       const w=east.morph[i];
       old[k]=w?fresh[k]*(1-w)+.5*w*(fresh[k-1]+fresh[k+1]):fresh[k]
     }
   }
   for(let j=0,k=0;j<side;j++){
     const w=south.morph[j];
     for(let i=0;i<side;i++,k++){
       const a=k*3;
       p[a]=xs[i];p[a+2]=zs[j];
       p[a+1]=w?old[k]*(1-w)+.5*w*(old[k-side]+old[k+side]):old[k]
     }
   }
   for(let j=0,k=0;j<side;j++){
     const back=j?3*side:0,front=j+1<side?3*side:0;
     for(let i=0;i<side;i++,k+=3){
       const left=i?3:0,right=i+1<side?3:0;
       const dx=(p[k-left+1]-p[k+right+1])/(p[k+right]-p[k-left]);
       const dz=(p[k-back+1]-p[k+front+1])/(p[k+front+2]-p[k-back+2]);
       const v=1/sqrt(1+dx*dx+dz*dz);
       n[k]=dx*v;n[k+1]=v;n[k+2]=dz*v
     }
   }
   // Change in gradient across the cell measures how much of the sky
   // is lost against opposing slopes, independent of the current spacing.
   for(let j=1,i=side+1;j<side-1;j++,i+=2)for(let x=1;x<side-1;x++,i++){
     const k=i*3,r=side*3;
     const slope=n[k-3]-n[k+3]+n[k-r+2]-n[k+r+2];
     curvature.array[i]=Math.max(-127,Math.min(127,126*slope*n[k+1]))
   }
   pos.needsUpdate=normal.needsUpdate=curvature.needsUpdate=true
 }
 shape();
 function move(x,z){
   const dx=east.track(x),dz=south.track(z);
   if(!dx&&!dz)return false;
   const prior=fresh;fresh=old;old=prior;
   for(let j=0,k=0;j<side;j++){
     const b=south.matches[j];
     for(let i=0;i<side;i++,k++){
       const a=east.matches[i];
       fresh[k]=a<0||b<0?height(xs[i],zs[j]):old[a+b*side]
     }
   }
   shape();return true
 }
 function ground(x,z){
   if(x<xs[0]||x>xs[side-1]||z<zs[0]||z>zs[side-1])return height(x,z);
   const i=east.cell(x),j=south.cell(z);
   const u=(x-xs[i])/(xs[i+1]-xs[i]),v=(z-zs[j])/(zs[j+1]-zs[j]);
   const a=3*(i+j*side)+1,b=p[a+3],c=p[a+3*side];
   return u+v<=1?p[a]*(1-u-v)+b*u+c*v:p[a+3*side+3]*(u+v-1)+c*(1-u)+b*(1-v)
 }
 return {geometry,move,ground}
}
