import {lifeguards,rail} from './lifeguard.js';
import {kerbEdge} from './footpath.js';
import {coastalBlimp} from './placements.js';
import {concessions} from './concessions.js';
import {waterline} from './waterline.js';
// Port Nami's waterfront is built from a handful of instanced primitives.
// All dimensions are metres. The timber pier sits just above the water.
const {PI,sin,cos,hypot,atan2,abs,min,max}=Math;
export function scenery(T,root,finishMaterial){
 const d=new T.Object3D(),tint=new T.Color(),pieces=new Map(),signs=new Map();
 function add(kind,x,y,z,w,h,l,c,rz=0,ry=0,rx=0){
   d.rotation.set(rx,ry,rz,'YXZ');d.position.set(x,y,z);d.scale.set(w,h,l);d.updateMatrix();
   if(!pieces.has(kind))pieces.set(kind,[]);
   pieces.get(kind).push([d.matrix.clone(),c])
 }
 const box=(...a)=>add('block',...a),dot=(x,y,z,r,c)=>add('ball',x,y,z,r,r,r,c);
 function shaft(kind,x,y,z,u,v,w,r,c){
   const a=u-x,b=v-y,e=w-z;
   add(kind,x+a/2,y+b/2,z+e/2,r,r,hypot(a,b,e),c,0,atan2(a,e),-atan2(b,hypot(a,e)))
 }
 const rod=(...a)=>shaft('block',...a),tube=(...a)=>shaft('tube',...a);
 function sign(x,y,z,w,h,label,bg,fg,yaw=0,script=false){
   const key=label+'\0'+bg+'\0'+fg+'\0'+(script?1:0);
   let paint=signs.get(key);
   if(!paint){
     let scene=root;
     while(scene.parent)scene=scene.parent;
     const scale=scene.userData.touchAuto||scene.userData.lowPower?2/3:1;
     const canvas=document.createElement('canvas');canvas.width=768*scale;canvas.height=192*scale;
     const ctx=canvas.getContext('2d');ctx.scale(scale,scale);
     ctx.fillStyle='#000';ctx.fillRect(0,0,768,192);ctx.textAlign='center';ctx.textBaseline='middle';
     ctx.shadowColor=ctx.strokeStyle='#fff';ctx.shadowBlur=14*scale;ctx.lineWidth=4;ctx.strokeRect(11,11,746,170);
     // Paint the wayfinding mark ourselves. Looking up a fallback font for
     // a single arrow stalled the first drive, and changed its weight by OS.
     const arrow=label.match(/[←→↑]/)?.[0],left=arrow==='←';
     ctx.fillStyle='#fff';ctx.font=script?'italic bold 129px Georgia':'bold 116px monospace';
     ctx.fillText(arrow?label.replace(arrow,'').trim():label,arrow?(left?452:316):384,101,arrow?536:695);
     if(arrow){
       ctx.translate(left?119:649,96);ctx.rotate(left?PI:arrow==='↑'?-PI/2:0);
       ctx.beginPath();ctx.moveTo(-54,-11);ctx.lineTo(18,-11);ctx.lineTo(-6,-36);ctx.lineTo(9,-51);
       ctx.lineTo(59,0);ctx.lineTo(9,51);ctx.lineTo(-6,36);ctx.lineTo(18,11);ctx.lineTo(-54,11);ctx.fill()
     }
     // Each board has two inks. One coverage channel keeps the fine
     // lettering without uploading four copies of the same mask.
     const map=new T.CanvasTexture(canvas);map.format=T.RedFormat;map.anisotropy=4;
     paint=new T.MeshBasicMaterial({map,toneMapped:false});
     paint.customProgramCacheKey=()=>'port-boardwalk-sign';
     paint.onBeforeCompile=s=>{
       s.uniforms.paper={value:new T.Color(bg).convertLinearToSRGB()};
       s.uniforms.ink={value:new T.Color(fg).convertLinearToSRGB()};
       s.fragmentShader='uniform vec3 paper,ink;\n'+s.fragmentShader.replace('#include <map_fragment>',
         'diffuseColor=sRGBTransferEOTF(vec4(mix(paper,ink,texture2D(map,vMapUv).r),1.));')
     };
     signs.set(key,paint)
   }
   const panel=new T.Mesh(new T.PlaneGeometry(w,h),paint);
   panel.geometry.computeBoundingSphere();
   panel.position.set(x,y,z);panel.rotation.y=yaw;root.add(panel);
   return panel
 }
 function finish(receive=false){
   const material=finishMaterial||new T.MeshBasicMaterial({toneMapped:false});
   for(const [kind,list] of pieces){
     const geo=kind==='ball'?new T.SphereGeometry(1,7,5):kind==='tube'?new T.CylinderGeometry(.5,.5,1,24).rotateX(PI/2):new T.BoxGeometry();
     geo.computeBoundingSphere();
     const mesh=new T.InstancedMesh(geo,material,list.length);
     for(let i=0;i<list.length;i++){mesh.setMatrixAt(i,list[i][0]);mesh.setColorAt(i,tint.set(list[i][1]))}
     mesh.computeBoundingSphere?.();
     mesh.receiveShadow=receive;root.add(mesh)
   }
 }
 return {box,rod,tube,dot,sign,finish,oval:(...a)=>add('ball',...a)}
}
// Each board has a cut edge and two countersunk fixings at each joist.
// The narrow dark band is splash, rather than a second plane over the pier.
function pierWood(T,shore){
 const wood=new T.MeshStandardMaterial({roughness:.63});
 wood.customProgramCacheKey=()=>'port-pier-wood';
 wood.onBeforeCompile=shader=>{
   shader.fragmentShader=shader.fragmentShader.replace('#include <roughnessmap_fragment>',`
     #include <roughnessmap_fragment>
     if(cutP.y>.012&&cutP.y<.031&&length(cameraPosition-cutP)<34.){
       float lane=cutP.z< -39.?(cutP.z+63.89)/.425:(cutP.z+20.91)/.425;
       float row=floor(lane+.5);
       float depth=abs(fract(lane+.5)-.5)*.425;
       float end=abs(fract((cutP.x+28.-mod(row,3.)*1.52)/7.+.5)-.5)*7.;
       vec2 screw=vec2(abs(fract((cutP.x+32.68)/1.047+.5)-.5)*1.047,depth-.128);
       float aa=max(.0009,fwidth(depth)*.65);
       float countersink=1.-smoothstep(.013-aa,.015+aa,length(screw));
       float iron=1.-smoothstep(.006-aa,.009+aa,length(screw));
       float seam=(1.-smoothstep(.002,.007+aa,end))*(1.-smoothstep(.024,.124,aa));
       float edge=smoothstep(.183-aa,.208+aa,depth);
       float tide=1.-smoothstep(-32.6,-30.02,cutP.x+.24*sin(lane*1.37));
       diffuseColor.rgb*=1.-.18*tide;
       diffuseColor.rgb*=1.-.71*seam;
       diffuseColor.rgb*=1.-.38*edge;
       diffuseColor.rgb*=.891+.156*fract(row*.731);
       diffuseColor.rgb=mix(diffuseColor.rgb*(1.-.78*countersink),vec3(.123,.099,.066),iron);
       roughnessFactor-=.19*tide+.14*iron;
     }`)
 };
 return shore.surface(wood,'oak')
}

export const queue={x:-17,z:-9};
export function promenade(T,scene,blocked,trunk,shore,cutaway,cast){
 const {box,rod,dot,sign,finish,oval}=scenery(T,scene);
 const ink=0x271530,peach=0xff9c59,lemon=0xffdf8d,red=0xff5651,ice=0x73f4eb,brass=0x84464b;
 const palette=[lemon,red,ice,0xff8cc9];
 // The old pier now meets the seafront along a continuous timber deck.
 const north=(x,z)=>x>=-32.3&&x<=-7.6&&abs(z+59)<4.62;
 const deck=(x,z)=>x>=-32.3&&x<=-7.6&&(z>=-21&&z<23.45||north(x,z));
 function collision(x,z,vehicle){
   if(vehicle&&x>4.16&&x<5.62&&x>kerbEdge(z))return true;
   if(trunk?.(x,z))return true;
   if(x< -8&&((z>=24&&z<69)||(z<=-22&&z>=-54))){
     return x<waterline(z)+.76||rail(x,z,vehicle)||obstacles.some(([a,b,w,d])=>abs(x-a)<w&&abs(z-b)<d)
   }
   // Gate posts, the windbreak and both rows of seats are solid.
   if(x< -22&&x> -33)for(const centre of [-59,19]){
     const d=abs(z-centre);
     if(d<4.84&&(x< -31.55&&d>1.37||x> -29.04&&x< -22.75&&d>2.92&&d<4.6))return true
   }
   if(north(x,z))return false;
   if(!deck(x,z))return blocked(x,z);
   return kiosks.blocked(x,z)||(x< -20.9&&z<-12.9)
 }
 const timber=scenery(T,scene,pierWood(T,shore));
 for(let i=0;i<105;i++){
   const z=-20.91+i*.425;
   timber.box(-20.4,.003,z,24.55,.049,.416,[0xaa8170,0x9a7464,0x986f66,0x806051,0x936b5c][i%5]);
 }
 for(let i=0;i<24;i++){
   timber.box(-20.41,.003,-63.89+i*.425,24.92,.049,.416,[0x986e51,0xa7876d,0x986f66,0x9a7863][i%4])
 }
 // Paired timber piles tie the deck to the tide line. Keel rubbers
 // sit on the outer face, below the lights and clear of the gangways.
 for(const [a,b,n] of [[-63.99,-53.95,4],[-21.09,23.56,15]]){
   timber.box(-32.59,-.139,(a+b)*.5,.25,.311,b-a,0x432b20);
   for(let i=0;i<=n;i++){
     const z=a+(b-a)*i/n;
     if(abs(z+59)<1.52||abs(z-19)<1.52)continue;
     const h=i%2?.51:.79;
     timber.box(-32.813,h*.5-.25,z,.311,h+.5,.39,0x6b4c37);
     timber.box(-32.813,h,z,.319,.066,.399,0xbbb39c);
     box(-33.012,.127,z,.157,.78,.318,0x231d1c);
     box(-32.86,h*.73,z,.422,.062,.454,0x493930)
   }
 }
 timber.finish(true);
 for(const z of [-20.86,23.44])for(let i=0;i<12;i++){
   const x=-32.31+2*i;
   box(x,.6,z,.117,1.2,.117,ink);
   box(x,.133,z,.229,.215,.21,brass);
   box(x,1.103,z,.153,.072,.153,brass);dot(x,1.19,z,.089,lemon);
   for(const y of [.33,.93])box(x+1,y,z,2,.075,.06,ink)
 }
 for(const x of [-32.16,-12.55])for(let i=0;i<6;i++){
   const z=-20.84+i*7.35;
   if(x< -30&&i!==5)box(x,.44,z+3.68,.091,.75,7.4,ink);
   box(x,2.44,z,.137,4.86,.137,ink);dot(x,4.94,z,.14,peach);
   for(const h of [.086,.51,4.704,4.831])box(x,h,z,.223,.068,.216,brass);
   box(x,.286,z,.179,.452,.182,ink);
   if(i<5)for(let j=0;j<10;j++){
     const a=j/10,b=(j+1)/10,h=n=>4.72-sin(n*PI)*.85;
     rod(x,h(a),z+a*7.35,x,h(b),z+b*7.35,.035,ink);
     if(j){
       box(x,h(a)-.069,z+a*7.35,.072,.155,.072,ink);
       box(x,h(a)-.137,z+a*7.35,.112,.025,.112,brass);
       dot(x,h(a)-.213,z+a*7.35,.089,j%3?lemon:red)
     }
   }
 }
 // Hard-packed sand connects two sides of the pier. The office lane runs
 // between rows of marked parking bays, with open curb cuts on both ends.
 const obstacles=[];
 function solid(x,z,w,d){obstacles.push([x,z,w*.5,d*.5])}
 for(const x of [-21.6,-8.86]){
   for(let k=0;k<7;k++){
     const z=33.48+k*2.96;
     box(x,.056,z,.21,.116,1.97,0xe9c275)
   }
   for(const z of [32.7,52.4]){
     box(x,.363,z,.52,.71,.52,0x948779);box(x,3.21,z,.116,5.69,.116,0x343537);
     for(const s of [-1,1]){
       box(x+.358*s,6,z,.78,.119,.24,0x494442);
       box(x+.44*s,5.92,z,.51,.036,.22,0xf4d398)
     }
   }
 }
 lifeguards(T,scene,shore,sign,cutaway);
 solid(-32,-30.0,8.05,.12);
 solid(-27,-29,6.72,6.72);
 for(const x of [-36,-28])box(x,1.13,-30,.081,2.26,.081,ink);
 for(let i=0;i<8;i++)box(-32,1.453+i*.111,-30,8,.025,.014,i===7?0xffdb97:ink);
 for(let i=0;i<59;i++)box(-36+i*.138,1.818,-30,.019,.779,.019,ink);
 for(const z of [-52,-23,27,39])box(-7.03,2.168,z,.116,4.34,.116,0x473434);
 // Batch the 8 repeated beach direction signs into 2 instanced draws.
 for(const s of [-1,1]){
   const sample=sign(-7.03,3.516,-52+.066*s,3.592,.938,s>0?'← BEACH':'BEACH →','#17464a','#fff4d5',s>0?0:PI);
   scene.remove(sample);
   const batch=new T.InstancedMesh(sample.geometry,sample.material,4),m=new T.Object3D();
   const zs=[-52,-23,27,39];
   for(let i=0;i<4;i++){
     m.position.set(-7.03,3.516,zs[i]+.066*s);m.rotation.set(0,s>0?0:PI,0);m.scale.set(1,1,1);m.updateMatrix();
     batch.setMatrixAt(i,m.matrix)
   }
   batch.computeBoundingSphere?.();scene.add(batch)
 }
 // The beach turns right at the south end of the pier. The garage is ahead.
 box(-7.03,2.667,27,3.03,.665,.147,0x952b22);
 sign(-7.03,2.667,26.918,2.98,.626,'Lucky’s Garage  ↑','#a02d21','#ffde9a',PI,true);
 const kStart=scene.children.length;
 const kiosks=concessions(T,scene,cast,shore.gloss);
 const vendorRoots=scene.children.slice(kStart).filter(o=>o.isGroup);
 // Build a lit truss and two independent rings around a fixed axle.
 const mount=new T.Group();mount.position.set(-21.46,11.8,-13.92);mount.rotation.y=.69;scene.add(mount);
 const base=scenery(T,mount),rotor=new T.Group();mount.add(rotor);
 const ring=scenery(T,rotor),R=9.65,N=18,step=PI*2/N;
 for(const face of [-1,1]){
   for(const side of [-1,1]){
     base.rod(side*5.2,-11.72,face*2.52,0,.01,face*1.15,.52,ink);
     base.rod(side*5.2,-11.72,face*2.81,0,.02,face*1.47,.078,peach)
   }
   base.rod(-3.21,-7.05,face*2.04,3.21,-7.05,face*2.04,.25,brass);
   base.rod(0,0,0,0,0,face*2.65,1.57,brass);base.dot(0,0,face*2.65,1.04,lemon);
   for(let j=0;j<72;j++){
     const a=j*step/4,b=a+step/4,z=face*1.02;
     for(const radius of [R,R-.67])ring.rod(cos(a)*radius,sin(a)*radius,z,cos(b)*radius,sin(b)*radius,z,.116,radius===R?lemon:0xef5c64);
     ring.rod(cos(a)*R,sin(a)*R,z,cos(b)*(R-.67),sin(b)*(R-.67),z,.091,brass);
     ring.dot(cos(a)*R,sin(a)*R,z,.156,palette[Math.floor(j/6)%4]);
     if(j%4===0){
       for(const offset of [-.09,.09])ring.rod(0,0,z,(R-.68)*cos(a+offset),(R-.68)*sin(a+offset),z,.066,brass);
       for(let n=2;n<=8;n++)ring.dot(cos(a+.09)*n,sin(a+.09)*n,z,.092,palette[Math.floor(j/4+n/4)%4])
     }
   }
 }
 ring.finish();base.finish();
 for(const o of rotor.children)o.userData.noMobileShadow=true;
 for(const o of mount.children)if(o.isInstancedMesh)o.userData.noMobileShadow=true;
 // Pack all 18 Ferris wheel pods into a single InstancedMesh (1 draw call vs 18).
 const podBoxes=[
   [0,-.86,0,1.8,.75,1.82,0],[0,-1.19,0,1.86,.12,1.89,1],
   [0,-.45,0,1.837,.074,1.878,2],[0,.71,0,2.15,.18,2.2,0],
   [-.791,.17,-.838,.076,1.24,.076,1],[-.791,.17,.838,.076,1.24,.076,1],
   [.791,.17,-.838,.076,1.24,.076,1],[.791,.17,.838,.076,1.24,.076,1],
   [0,0,0,.13,.13,2.28,3]
 ];
 const podGeo=new T.BoxGeometry();podGeo.computeBoundingSphere();
 const podMat=new T.MeshBasicMaterial({toneMapped:false});
 const podMesh=new T.InstancedMesh(podGeo,podMat,N*podBoxes.length);
 podMesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
 podMesh.userData.noMobileShadow=true;
 const podCol=new T.Color(),podM=new T.Matrix4(),podArr=podMesh.instanceMatrix.array;
 for(let i=0;i<N;i++){
   const pal=[palette[i%4],ink,lemon,brass],a=i*step,px=cos(a)*R,py=sin(a)*R;
   for(let j=0;j<podBoxes.length;j++){
     const [ox,oy,oz,sx,sy,sz,ci]=podBoxes[j],slot=i*podBoxes.length+j;
     podM.makeScale(sx,sy,sz);podM.setPosition(px+ox,py+oy,oz);
     podMesh.setMatrixAt(slot,podM);podMesh.setColorAt(slot,podCol.set(pal[ci]))
   }
 }
 podMesh.boundingSphere=new T.Sphere(new T.Vector3(0,0,0),R+2.5);
 mount.add(podMesh);
 const qx=queue.x,qz=queue.z,angle=.69;
 for(const s of [-1,1])box(qx+cos(angle)*2.4*s,1.69,qz-sin(angle)*2.4*s,.131,3.39,.131,ink);
 sign(qx,3.51,qz,5.27,1.17,'Pacific Wheel','#5b1939','#ffc168',angle,true);
 for(let j=-12;j<=12;j++)dot(qx+cos(angle)*.211*j,4.2,qz-sin(angle)*.211*j,.083,j%2?red:lemon);
 // The south gate shows the dunes beyond the town boundary. Its east
 // and west pillars stay clear of both traffic lanes and the footpaths.
 for(const s of [-1,1]){
   box(5.04*s,3.45,63.41,.56,6.92,.99,ink);
   box(4.819*s,3.45,62.88,.095,6.69,.087,lemon);
   box(5.04*s,.77,63.41,.84,1.54,1.31,brass);
   box(5.04*s,6.94,63.41,.96,.089,1.61,peach);
   dot(5.04*s,7.218,63.41,.174,red);
   for(let i=0;i<4;i++)box(5.04*s,.38+i*.281,62.738,.714,.109,.045,lemon,.21*s);
 }
 box(0,5.988,63.41,10.298,1.647,1.08,ink);
 box(0,5.109,63.41,10.298,.115,1.12,peach);
 sign(0,5.99,62.841,8.91,1.465,'D U N E S   ↑','#432333','#ffce7b',PI);
 sign(0,5.99,63.987,8.91,1.465,'G T A   5 . 5','#482742','#8af7da');
 finish();
 const blimp=coastalBlimp(T,scene);
 let angleNow=0,seat=0,clock=0,podsPlaced=false,kioskDt=0,vendorsVisible=true;
 function board(){seat=Math.round((-PI/2-angleNow)/step)}
 function update(dt,reduced,riding,player,eyePos=player){
   blimp?.(dt,reduced);
   if(!reduced)angleNow=(angleNow+dt*(riding?PI/10:.183))%(2*PI);
   rotor.rotation.z=angleNow;
   if(!reduced)clock+=dt;
   const compact=!!(scene.userData.touchAuto||scene.userData.lowPower);
   if(compact&&!riding&&eyePos){
     const dx=eyePos.x+24.84,dz=eyePos.z-5.08,d2=dx*dx+dz*dz;
     const showVendors=d2<42*42;
     if(vendorsVisible!==showVendors){
       vendorsVisible=showVendors;
       for(let i=0;i<vendorRoots.length;i++)vendorRoots[i].visible=showVendors
     }
     if(showVendors){
       kioskDt+=dt;
       if(d2<24*24||kioskDt>=.05){kiosks.update(kioskDt,clock,reduced,player);kioskDt=0}
     }else kioskDt=0
   }else{
     if(!vendorsVisible){
       vendorsVisible=true;
       for(let i=0;i<vendorRoots.length;i++)vendorRoots[i].visible=true
     }
     kiosks.update(dt,clock,reduced,player);kioskDt=0
   }
   if(!reduced||!podsPlaced){
     podsPlaced=true;
     for(let i=0;i<N;i++){
       const a=angleNow+i*step,px=cos(a)*R,py=sin(a)*R;
       for(let j=0;j<podBoxes.length;j++){
         const baseIdx=(i*podBoxes.length+j)*16;
         podArr[baseIdx+12]=px+podBoxes[j][0];
         podArr[baseIdx+13]=py+podBoxes[j][1]
       }
     }
     podMesh.instanceMatrix.needsUpdate=true
   }
 }
 function ride(camera,reduced,look,pitch){
   const a=reduced?PI/2:angleNow+seat*step;
   const x=cos(a)*R,z=3.65;
   camera.position.set(mount.position.x+x*cos(angle)+z*sin(angle),11.77+sin(a)*R,mount.position.z-x*sin(angle)+z*cos(angle));
   camera.rotation.set(pitch-.056-.108*(1+sin(a)),look-1.063+.854*sin(a),0,'YXZ')
 }
 return {collision,update,board,ride,deck}
}
