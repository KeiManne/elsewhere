import negatives from './surfaces/exhibition.webp';
import {masonry,sign,lamp} from './civic.js';
import {readPrint} from './prints.js';
import {melbourneStops} from './melbourneStops.js';
import {floor} from './riverWalk.js';

const order=['yarra','clocks','cathedral','square','town','gate','avenue'];
const span=4.455,first=21.1505,glassZ=-182.435;
const steel=0x44392e,linen=0x25000000+0xb6a48f;

function viewpoint(view){
 const {id,yaw,pitch,name}=view;
 if(id==='clocks')return {x:-17.885,z:-196.468,yaw:2.04,pitch,name};
 const stop=melbourneStops.find(s=>s.id===({yarra:'bridge',cathedral:'station'}[id]||id));
 return {...stop,name,yaw:yaw??stop.yaw,pitch}
}

function hang(c,w,h,name,i,img,own){
 c.fillStyle='#f6ead5';c.fillRect(0,0,w,h);
 const width=w-24,height=h-42;
 if(img){
   if(own){
     const k=Math.min(width/img.width,height/img.height);
     c.drawImage(img,(w-img.width*k)/2,12+(height-img.height*k)/2,img.width*k,img.height*k)
   }else c.drawImage(img,i%4*384,(i>>2)*216,384,216,12,12,width,height)
 }
 c.fillStyle='#30291e';c.font='bold 14px Georgia';c.fillText(name,14,h-10);
 c.fillStyle=own?'#993019':'#5b5042';c.textAlign='right';c.font='bold 11px Arial';
 c.fillText(own?'YOUR PRINT':'0'+(i+1)+' / 07',w-14,h-10);
 c.textAlign='left'
}

// Every display has a physical recess. The frosted backing, the shadow
// behind the frame and the street reflected in front move in parallax.
export function exhibition(T,scene,wall,glass,api,prints){
 const panes=masonry(T,scene,glass),{box,at}=wall;
 let closed=false,started=false;
 at(18.149,floor,glassZ);
 box(0,1.927,-.003,1.282,2.904,.108,steel);
 sign(T,scene,18.149,floor+1.927,glassZ+.057,1.247,2.85,0,(c,w,h)=>{
   c.fillStyle='#142b2a';c.fillRect(0,0,w,h);
   c.fillStyle='#fff1da';c.font='bold 18px Arial';c.fillText('FED SQUARE',18,40);
   c.fillRect(19,58,w-38,2);
   c.font='italic 43px Georgia';c.fillText('Melbourne',16,115);
   c.font='bold 43px Georgia';c.fillText('on foot',17,159);
   c.fillStyle='#e8b564';
   for(let j=0;j<3;j++){
     c.beginPath();c.arc(82+46*j,291,59,0,Math.PI*2);c.fill();
     c.fillStyle=j===0?'#c9582f':'#f5edd4'
   }
   c.fillStyle='#142b2a';c.beginPath();c.arc(174,291,28,0,Math.PI*2);c.fill();
   c.fillStyle='#fff1da';c.font='23px Arial';
   for(const [j,line] of ['Pick a print.','Go there.','Take your own.'].entries())c.fillText(line,18,h-135+29*j);
   c.fillRect(19,h-47,w-38,2)
 },256);
 const frames=order.map((id,i)=>{
   const x=first+i*span,view=prints.find(p=>p.id===id);
   at(x,floor,glassZ);
   box(0,1.945,-1.932,span,3.89,.081,linen);
   box(0,.062,-.97,span,.116,1.878,0x856349);
   box(0,.154,-.127,span,.176,.243,steel);
   box(0,3.681,-.86,span,.281,2.122,0x483933);
   box(0,1.671,-1.884,3.763,2.464,.024,0x4c3c2f);
   box(0,1.71,-1.78,3.648,2.388,.164,0x2c231b);
   box(0,1.71,-1.692,3.593,2.333,.038,0xaa8150);
   box(0,3.448,-.87,2.642,.118,.086,steel);
   box(0,3.377,-.891,2.541,.027,.083,lamp+0xffdb9d);
   for(const s of [-1,1]){
     box(1.231*s,3.511,-.87,.026,.246,.026,steel);
     box(2.183*s,1.842,-.972,.075,3.65,1.937,0x735945)
   }
   panes.at(x,floor,glassZ);
   panes.face([-2.2,.195,0],[2.2,.195,0],[2.2,3.618,0],[-2.2,3.618,0],0);
   const print=sign(T,scene,x,floor+1.71,glassZ-1.661,3.536,2.271,0,(c,w,h)=>hang(c,w,h,view.name,i),408);
   return {view,x,i,map:print.material.map,own:false,version:0}
 });
 panes.finish(false);
 function paint(frame,img,own){
   const {map,view,i}=frame,c=map.image;
   if(closed||frame.own&&!own)return;
   hang(c.getContext('2d'),c.width,c.height,view.name,i,img,own);
   frame.own=own;map.needsUpdate=true
 }
 async function develop(frame,source){
   const version=++frame.version;
   const file=await source;
   if(closed||!file||version!==frame.version)return;
   const img=new Image(),url=URL.createObjectURL(file);
   try{
     img.src=url;await img.decode();
     if(version===frame.version)paint(frame,img,true)
   }catch{/* Keep the original print when the local photograph is missing. */}
   finally{URL.revokeObjectURL(url)}
 }
 function load(){
   started=true;
   const sheet=new Image();
   sheet.onload=()=>frames.forEach(f=>paint(f,sheet,false));
   sheet.src=negatives;
   for(const f of frames){
     const ref=api.storage.getItem('km.print.'+f.view.id);
     if(ref)develop(f,readPrint(ref))
   }
 }
 return {
   replace(view,file){
     if(started&&!closed)develop(frames[order.indexOf(view.id)],file)
   },
   nearby(p,heading){
     if(!started&&Math.abs(p.z-glassZ)<128&&p.x> -90)load();
     // Let a phone see the complete print. From across the pavement the
     // sightline has to hit the picture, not the adjoining window.
     const gap=p.z-glassZ;
     if(gap>5.91||gap<.215||Math.cos(heading)<.55)return;
     const x=p.x-Math.tan(heading)*gap;
     const f=frames[Math.round((x-first)/span)];
     return f&&Math.abs(f.x-x)<(gap>2?1.64:2.087)&&Math.abs(f.x-p.x)<3.81?f:null
   },
   use(f,album,visit){
     if(f.own){api.foley('paper',.52);album.show(f.view.id)}
     else{api.route(null);visit(viewpoint(f.view))}
   },
   dispose(){closed=true}
 }
}
