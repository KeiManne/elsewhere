import {B} from './seams.js';
import {EXTRA,tileSlot} from './valleyCraft.js';

const FACES=[
 [1,0,0,0,0,-1,0,1,0,.82],[-1,0,0,0,0,1,0,1,0,.98],
 [0,0,1,1,0,0,0,1,0,1.02],[0,0,-1,-1,0,0,0,1,0,.93],
 [0,1,0,1,0,0,0,0,-1,1],[0,-1,0,1,0,0,0,0,1,.62]
];
const FLIP_MASK=new Uint8Array(32);
for(const t of [1,5,7,9,10,11,12,13,B.iron,B.coal,B.glass,B.core,B.copper,B.cap])FLIP_MASK[t]=1;

// Reusable scratch buffers + in-place BufferGeometry updates eliminate
// per-edit JS array churn and WebGL VAO/buffer reallocations on mobile.
export function chunkMesher(T,scene,surface,blocks,colTop,R,H,depth){
 const W=2*R,A=W*W,base=A*depth,minY=-depth;
 const chunks=new Map();
 const stats={builds:0,reuses:0,reallocs:0};

 // Shared scratch buffers that grow only on demand (zero per-edit allocations).
 let capScratchV=8192,capScratchI=12288;
 let sPos=new Float32Array(capScratchV*3);
 let sUv=new Float32Array(capScratchV*2);
 let sCol=new Float32Array(capScratchV*3);
 let sNorm=new Int8Array(capScratchV*3);
 let sIdx=new Uint32Array(capScratchI);

 function ensureScratch(needV,needI){
   if(needV>capScratchV){
     while(capScratchV<needV)capScratchV*=2;
     const nPos=new Float32Array(capScratchV*3);nPos.set(sPos);sPos=nPos;
     const nUv=new Float32Array(capScratchV*2);nUv.set(sUv);sUv=nUv;
     const nCol=new Float32Array(capScratchV*3);nCol.set(sCol);sCol=nCol;
     const nNorm=new Int8Array(capScratchV*3);nNorm.set(sNorm);sNorm=nNorm
   }
   if(needI>capScratchI){
     while(capScratchI<needI)capScratchI*=2;
     const nIdx=new Uint32Array(capScratchI);nIdx.set(sIdx);sIdx=nIdx
   }
 }

 function getCell(x,y,z){
   if(x<-R||x>=R||z<-R||z>=R||y<minY||y>=H)return 0;
   return blocks[base+x+R+(z+R)*W+y*A]
 }

 function chunk(cx,cz,cy=0){
   stats.builds++;
   const id=cx+':'+cz+':'+cy;
   const yMaxDefault=cy?cy+16:H;
   let vCount=0,iCount=0;

   for(let z=cz,zEnd=cz+16;z<zEnd;z++){
     const zOff=(z+R)*W;
     const zInside=z>-R&&z<R-1;
     for(let x=cx,xEnd=cx+16;x<xEnd;x++){
       const xz=x+R+zOff;
       // Surface chunks skip empty sky above the column's highest solid voxel.
       const top=cy?yMaxDefault:Math.min(H,colTop[xz]+1);
       if(top<=cy)continue;
       const xInside=x>-R&&x<R-1;
       const insideXZ=xInside&&zInside;
       for(let y=cy;y<top;y++){
         const cell=base+xz+y*A,b=blocks[cell];
         if(!b)continue;
         // Interior cells have no faces. Edges of the field still need their outside walls.
         if(insideXZ&&blocks[cell+A]&&(y===minY||blocks[cell-A])&&
           blocks[cell-1]&&blocks[cell+1]&&blocks[cell-W]&&blocks[cell+W])continue;

         const bright=b===6||b===EXTRA.lantern;
         const tex=tileSlot(b);
         const hue=((x*139+z*61+y*19)&31)/31-.5;
         const foliage=b===5||b===7;
         const blossom=b===5;

         for(let side=0;side<6;side++){
           const face=FACES[side],i=face[0],j=face[1],k=face[2];
           const xx=x+i,yy=y+j,zz=z+k;
           if(xx>=-R&&xx<R&&zz>=-R&&zz<R&&yy>=minY&&yy<H){
             if(blocks[cell+i+k*W+j*A])continue
           }else if(yy<0)continue;

           if(vCount+4>capScratchV||iCount+6>capScratchI)ensureScratch(vCount+256,iCount+384);

           const slot=b===1?(j===0?13:j<0?10:1):tex;
           const flip=hue>0&&FLIP_MASK[slot];
           const uvSpan=flip?-.451:.451;
           const f3=face[3],f4=face[4],f5=face[5],f6=face[6],f7=face[7],f8=face[8],f9=face[9];
           const index=vCount;
           let pOff=vCount*3,uOff=vCount*2;

           for(let corner=0;corner<4;corner++){
             const du=corner===0||corner===3?-1:1,dv=corner<2?-1:1;
             const a=f3*du,d=f4*du,c=f5*du,e=f6*dv,f=f7*dv,g=f8*dv;
             sPos[pOff]=x+.5+.5*(i+a+e);
             sPos[pOff+1]=y+.5+.5*(j+d+f);
             sPos[pOff+2]=z+.5+.5*(k+c+g);
             sNorm[pOff]=i;sNorm[pOff+1]=j;sNorm[pOff+2]=k;
             sUv[uOff]=(slot+.5+uvSpan*du)/32;
             sUv[uOff+1]=.5+.451*dv;

             const ao=(getCell(xx+a,yy+d,zz+c)?1:0)+(getCell(xx+e,yy+f,zz+g)?1:0)+(getCell(xx+a+e,yy+d+f,zz+c+g)?1:0);
             const sh=bright?1:f9*(1-.17*ao)*(1+hue*(foliage?.36:.13));
             sCol[pOff]=sh;
             sCol[pOff+1]=blossom?sh*(1+hue*.46):sh;
             sCol[pOff+2]=blossom?sh*(1+hue*.28):sh;
             pOff+=3;uOff+=2
           }
           sIdx[iCount]=index;sIdx[iCount+1]=index+1;sIdx[iCount+2]=index+2;
           sIdx[iCount+3]=index;sIdx[iCount+4]=index+2;sIdx[iCount+5]=index+3;
           vCount+=4;iCount+=6
         }
       }
     }
   }

   let m=chunks.get(id);
   const v3=vCount*3,v2=vCount*2;

   // Reuse the existing BufferGeometry and GPU buffers in-place whenever capacity fits.
   if(m&&vCount<=m.userData.capV&&iCount<=m.userData.capI){
     stats.reuses++;
     const geo=m.geometry;
     if(iCount>0){
       const posAttr=geo.attributes.position;
       const uvAttr=geo.attributes.uv;
       const colAttr=geo.attributes.color;
       const normAttr=geo.attributes.normal;
       const idxAttr=geo.index;
       posAttr.array.set(sPos.subarray(0,v3));
       uvAttr.array.set(sUv.subarray(0,v2));
       colAttr.array.set(sCol.subarray(0,v3));
       normAttr.array.set(sNorm.subarray(0,v3));
       idxAttr.array.set(sIdx.subarray(0,iCount));
       posAttr.clearUpdateRanges();posAttr.addUpdateRange(0,v3);posAttr.needsUpdate=true;
       uvAttr.clearUpdateRanges();uvAttr.addUpdateRange(0,v2);uvAttr.needsUpdate=true;
       colAttr.clearUpdateRanges();colAttr.addUpdateRange(0,v3);colAttr.needsUpdate=true;
       normAttr.clearUpdateRanges();normAttr.addUpdateRange(0,v3);normAttr.needsUpdate=true;
       idxAttr.clearUpdateRanges();idxAttr.addUpdateRange(0,iCount);idxAttr.needsUpdate=true
     }
     geo.setDrawRange(0,iCount);
     m.visible=iCount>0;
     return m
   }

   // Allocate with headroom (+256 verts / +384 indices) so subsequent edits reuse in-place.
   stats.reallocs++;
   const capV=vCount?Math.max(vCount+256,Math.ceil(vCount*1.2)):0;
   const capI=iCount?Math.max(iCount+384,Math.ceil(iCount*1.2)):0;
   const geo=new T.BufferGeometry();
   if(capV){
     const posArr=new Float32Array(capV*3);posArr.set(sPos.subarray(0,v3));
     const uvArr=new Float32Array(capV*2);uvArr.set(sUv.subarray(0,v2));
     const colArr=new Float32Array(capV*3);colArr.set(sCol.subarray(0,v3));
     const normArr=new Int8Array(capV*3);normArr.set(sNorm.subarray(0,v3));
     const idxArr=capV<=65535?new Uint16Array(capI):new Uint32Array(capI);
     idxArr.set(sIdx.subarray(0,iCount));
     const posAttr=new T.BufferAttribute(posArr,3);
     const uvAttr=new T.BufferAttribute(uvArr,2);
     const colAttr=new T.BufferAttribute(colArr,3);
     const normAttr=new T.BufferAttribute(normArr,3);
     const idxAttr=new T.BufferAttribute(idxArr,1);
     if(m){
       posAttr.setUsage(T.DynamicDrawUsage);uvAttr.setUsage(T.DynamicDrawUsage);
       colAttr.setUsage(T.DynamicDrawUsage);normAttr.setUsage(T.DynamicDrawUsage);
       idxAttr.setUsage(T.DynamicDrawUsage)
     }
     geo.setAttribute('position',posAttr);
     geo.setAttribute('uv',uvAttr);
     geo.setAttribute('color',colAttr);
     geo.setAttribute('normal',normAttr);
     geo.setIndex(idxAttr);
     geo.setDrawRange(0,iCount);
     const spanY=cy?8:H*.5;
     geo.boundingSphere=new T.Sphere(new T.Vector3(cx+8,cy+spanY,cz+8),Math.hypot(8,spanY,8)+1)
   }else{
     geo.setAttribute('position',new T.Float32BufferAttribute([],3));
     geo.setDrawRange(0,0)
   }
   if(m){m.geometry.dispose();m.geometry=geo}
   else{m=new T.Mesh(geo,surface);m.castShadow=cy===0;m.receiveShadow=true;chunks.set(id,m);scene.add(m)}
   m.userData.capV=capV;m.userData.capI=capI;
   m.visible=iCount>0;
   return m
 }

 function dispose(){
   for(const m of chunks.values()){m.geometry.dispose();scene.remove(m)}
   chunks.clear()
 }

 return {chunks,chunk,dispose,stats}
}
