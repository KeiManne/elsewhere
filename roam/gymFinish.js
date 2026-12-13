import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {gymMark} from './gymMark.js';

const {sin,cos,PI,max,min}=Math,tau=2*PI;
const clamp=x=>max(0,min(1,x)),mix=(a,b,t)=>a+(b-a)*t;
function ease(a,b,t){const u=clamp((t-a)/(b-a));return u*u*(3-2*u)}

function shield(T){
 const root=new T.Group();
 const vinyl=c=>new T.MeshStandardMaterial({color:c,roughness:.36});
 const red=vinyl(0xe52329),seam=vinyl(0x971b2b),blue=vinyl(0x175899),white=vinyl(0xeeeede);
 function roll(mat,x,y,z,w,h,d,r){
   const o=new T.Mesh(new RoundedBoxGeometry(w,h,d,2,r),mat);
   o.castShadow=true;o.position.set(x,y,z);root.add(o)
 }
 // Rolled vinyl perimeter, a recessed face and the two blue handles.
 roll(red,0,0,0,.996,1.391,.32,.115);
 roll(seam,0,0,-.082,.976,1.366,.181,.088);
 roll(red,0,0,-.104,.951,1.335,.159,.079);
 for(const s of [-1,1]){
   roll(red,s*.456,0,.011,.133,1.35,.333,.065);
   roll(red,0,s*.648,.012,.976,.127,.33,.062);
   roll(blue,s*.21,-.084,.278,.079,.389,.054,.026);
   for(const y of [-.248,.08])roll(blue,s*.21,y,.213,.088,.071,.159,.028);
   for(const y of [-.472,.472]){
     roll(blue,s*.492,y,0,.09,.103,.318,.041);
     roll(white,s*.538,y,0,.011,.023,.13,.004)
   }
 }
 const sheet=document.createElement('canvas');sheet.width=1024;sheet.height=192;
 gymMark(sheet.getContext('2d'),12,20,1000,'#fff9e7');
 const map=new T.CanvasTexture(sheet);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
 const ink=new T.MeshStandardMaterial({map,alphaTest:.42,roughness:.68});
 function mark(x,y,z,w,yaw,roll=0){
   const label=new T.Mesh(new T.PlaneGeometry(w,w*.1875),ink);
   label.position.set(x,y,z);label.rotation.set(0,yaw,roll,'YXZ');root.add(label)
 }
 mark(0,.055,-.185,.77,PI);
 mark(0,.382,.162,.633,0);
 for(const s of [-1,1])mark(.524*s,0,.011,.698,s*PI/2,s*PI/2);
 return root
}

// The timing is absolute. Missing a frame at the impact or seeking straight
// to the last shot must still leave exactly one visible toy head.
export function gymFinish(T,scene,phil,keith,reduced=false,side=1){
 side=side<0?-1:1;
 const V=(...args)=>new T.Vector3(...args);
 const rig=new T.Group(),pad=shield(T),head=new T.Group(),socket=new T.Group();
 scene.add(rig);rig.add(pad,head);
 const disc=new T.CircleGeometry(1,28),alpha=new T.Float32BufferAttribute(new Float32Array(disc.attributes.position.count*4),4);
 for(let i=0;i<alpha.count;i++)alpha.setXYZW(i,.006,.009,.021,i===0?1:0);
 disc.setAttribute('color',alpha);
 const shadow=new T.Mesh(disc,new T.MeshBasicMaterial({vertexColors:true,transparent:true,depthWrite:false}));
 shadow.rotation.x=-PI/2;rig.add(shadow);
 const original=keith.head,copy=original.clone(),parent=original.parent;
 copy.position.set(0,-.135*copy.scale.y,0);copy.quaternion.identity();copy.visible=true;
 head.add(copy);parent.add(socket);
 const pin=new T.MeshStandardMaterial({color:0xffbf43,metalness:.24,roughness:.41});
 function stud(radius,y,h,material){
   const m=new T.Mesh(new T.CylinderGeometry(radius,radius,h,20),material);
   m.position.y=y;socket.add(m)
 }
 // A plastic connector snaps into view in place of the neck.
 stud(.096,.663,.102,new T.MeshStandardMaterial({color:0x19599e}));
 stud(.088,.719,.046,pin);stud(.051,.753,.04,pin);
 const headPoint=V(),origin=V(),launch=new T.Quaternion(),spin=new T.Quaternion();
 const facing=phil.root.quaternion.clone();
 const smile=new T.Quaternion().setFromEuler(new T.Euler(reduced?-.26:-.77,-side*2.044,.087,'YXZ'));
 const grips=[V(),V()],lowered=[V(-.275,1.111,-.149),V(.277,1.126,-.146)],lens=V(),dummy=new T.Object3D(),colour=new T.Color();
 const star=(points,inside)=>{
   const outline=new T.Shape();
   for(let j=0;j<points*2;j++){
     const a=PI*j/points,r=j%2?inside:1,x=r*sin(a),y=r*cos(a);
     if(j)outline.lineTo(x,y);else outline.moveTo(x,y)
   }
   outline.closePath();return new T.ShapeGeometry(outline)
 };
 const flat=new T.MeshBasicMaterial({side:T.DoubleSide,toneMapped:false});
 function particles(geometry,n){
   const o=new T.InstancedMesh(geometry,flat,n);o.frustumCulled=false;rig.add(o);return o
 }
 const pixels=particles(new T.BoxGeometry(),96),stars=particles(star(5,.49),40);
 const flash=particles(star(13,.49),3),gleam=particles(star(4,.18),3);
 function piece(batch,c,x,y,z,w,h,d,rx,ry,rz){
   dummy.position.set(x,y,z);dummy.scale.set(w,h,d);dummy.rotation.set(rx,ry,rz,'YXZ');dummy.updateMatrix();
   batch.setMatrixAt(batch.count,dummy.matrix);batch.setColorAt(batch.count++,colour.set(c))
 }
 const batches=[pixels,stars,flash,gleam];
 let seed=90210;
 const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
 const red=[0xf21129,0xff3249,0xff5535,0xce0623],gold=[0xffc128,0xffe764,0xfff5d0];
 const chips=Array.from({length:reduced?26:120},(_,i)=>{
   const sparkle=i%4===0,trail=i>=(reduced?17:66),a=rand()*tau;
   const pace=trail?.58+rand()*1.93:2.5+rand()*3.69;
   return {sparkle,c:sparkle?gold[i%3]:red[Math.floor(rand()*4)],a,
     x:(rand()-.5)*pace,y:sin(a)*pace+(trail?-.89:1.9),z:cos(a)*pace,
     start:trail?.043+rand()*.94:rand()*.135-.127,life:trail?.24+rand()*.24:.37+rand()*.44,
     w:(sparkle?.116:.063)*(.61+rand()*.94),turn:(rand()-.5)*24}
 });
 // Time, lateral offset, height, forward distance, pitch, yaw, roll, scale.
 // The centre row is adjusted to the two figures' spacing after a car exit.
 const poses=[
   [0,-.16,1.31,.39,0,.41,0,0],
   [.16,-.18,1.15,.415,.06,.54,.182,.015],
   [.44,-.453,.995,.335,.074,1.118,.183,.95],
   [.55,-.514,.964,.289,.12,1.214,.23,1.058],
   [.789,-.6,.879,.203,.187,1.437,.354,.972],
   [1.05,-.04,.89,.657,-.172,-.107,.021,1],
   [1.098,-.043,.902,.671,-.142,-.117,.021,1],
   [1.307,-.251,1.596,.553,.318,.64,-.28,.974],
   [1.58,-.823,1.872,.446,.646,1.43,-.55,.911],
   [2.058,-.983,.216,.448,PI/2,2.086,-.803,.708],
   [2.182,-1.024,.339,.451,1.394,2.13,-.803,.72],
   [2.334,-1.054,.22,.456,PI/2,2.17,-.803,.72]
 ];
 function placePad(e,gap){
   let i=0;
   while(i<poses.length-2&&e>poses[i+1][0])i++;
   const p=poses[i],q=poses[i+1],u=clamp((e-p[0])/(q[0]-p[0]));
   const v=i===4||i===8?u*u:i===6?u*(2-u):u*u*(3-2*u);
   const value=k=>mix(p[k],q[k],v);
   const range=(gap-1.144)*ease(.8,1.05,e)*(1-ease(1.098,1.315,e));
   pad.visible=e>.16;pad.position.set(side*value(1),value(2),-value(3)-range);
   pad.rotation.set(value(4),side*value(5),side*value(6),'YXZ');
   const k=value(7),squash=.22*ease(1.035,1.059,e)*(1-ease(1.069,1.193,e));
   pad.scale.set(k*(1+.44*squash),k*(1+.14*squash),k*(1-squash));pad.updateMatrix();
   shadow.position.set(pad.position.x,.019,pad.position.z);
   shadow.scale.set(k*1.16,k*1.124,1);shadow.visible=pad.visible;
   shadow.material.opacity=.68*(1-ease(.208,1.677,pad.position.y));
   const hold=ease(.025,.341,e)*(1-ease(1.23,1.445,e));
   if(hold){
     for(let j=0;j<2;j++)grips[j].set(j?.21:-.21,-.084,.278).applyMatrix4(pad.matrix);
     const wind=ease(.137,.777,e)*(1-ease(.808,1.128,e));
     const twist=(side*.947-.277)*wind-(side*.132+.218)*ease(.819,1.066,e);
     phil.hold(grips,hold,twist,.117*wind)
   }
 }
 const air=x=>(reduced?.171:1)*(10.84*x-6.058*x*x);
 function effects(d,u){
   for(const batch of batches)batch.count=0;
   if(!reduced&&d>-.864&&d<-.44){
     const appear=(d+.864)/.424,w=.096*sin(PI*appear),r=.26+.688*appear;
     for(let j=0;j<7;j++){
       const a=j*tau/7+.48;
       piece(stars,gold[j%3],pad.position.x+side*.154,pad.position.y+r*cos(a),pad.position.z+r*sin(a),w,w,1,0,side*PI/2,a+appear*1.38)
     }
   }
   if(d>=0&&d<1.56){
     const flare=(1-ease(.043,.197,d))*(reduced?.56:1);
     if(flare>0){
       for(let j=0;j<3;j++){
         const s=flare*(.537-j*.094);
         piece(flash,[0xeb2c24,0xffb817,0xfffce9][j],origin.x+side*(.143+j*.006),origin.y,origin.z,s,s,1,0,side*PI/2,.27+d*2)
       }
     }
     for(const p of chips){
       const age=d-p.start;
       if(age<0||age>=p.life)continue;
       const b=max(0,p.start-.046);
       const factor=age*(reduced?.49:1),x=origin.x+p.x*factor;
       const y=origin.y+air(b)+p.y*factor-4.72*age*age;
       if(y<.064)continue;
       const z=origin.z-b*1.05+p.z*factor;
       const clearance=u<.315?1:ease(.138,.522,head.position.y-y);
       if(!clearance)continue;
       const w=p.w*(1-(age/p.life)**2)*clearance;
       const a=p.a+p.turn*age*(reduced?.28:1);
       if(p.sparkle)piece(stars,p.c,x,y,z,w,w,1,0,PI/2+.48*sin(a),a);
       else piece(pixels,p.c,x,y,z,w,w,w,a,a*.49,a*.64)
     }
     // The tumble resolves into a face-to-camera beat before the last twinkle.
     const halo=ease(.353,.62,u)*(1-ease(.851,1.21,u));
     if(halo>0&&!reduced){
       for(let n=0;n<6;n++){
         const a=tau*(n/6+.32*u),r=.732+.212*(1-halo);
         const w=halo*(.092+.025*sin(n*3+u*18));
         piece(stars,gold[n%3],head.position.x+side*.28*cos(a),head.position.y+r*sin(a),head.position.z-r*cos(a),w,w,1,.688,side*1.095,a*2)
       }
       const shine=ease(.55,.685,u)*(1-ease(.691,.861,u));
       if(shine){
         copy.localToWorld(lens.set(-.064,.129,-.139));rig.worldToLocal(lens);
         piece(gleam,0xfffee4,lens.x,lens.y,lens.z,.146*shine,.174*shine,1,.68,side*1.095,.15)
       }
     }
     const blink=ease(.933,1.108,u)*(1-ease(1.121,1.341,u));
     if(blink>0)for(let j=0;j<2;j++){
       const k=blink*(j?.335:.568);
       piece(gleam,j?0xfffeee:0xffd128,origin.x+side*j*.016,origin.y+air(1.033),origin.z-1.084,k,k*1.27,1,.672,side*1.095,.14+j*PI/4)
     }
   }
   for(const batch of batches){
     batch.visible=batch.count>0;
     if(!batch.visible)continue;
     batch.instanceMatrix.needsUpdate=true;batch.instanceColor.needsUpdate=true
   }
 }
 let launched=false;
 function update(elapsed,t=elapsed){
   const e=Math.abs(elapsed-1.05)<1e-6?1.05:max(0,elapsed),d=e-1.05,u=max(0,d-.047);
   rig.position.copy(phil.root.position);rig.quaternion.copy(facing);rig.updateMatrixWorld();
   phil.root.quaternion.copy(facing);phil.root.rotateY(-side*1.252*ease(1.49,2.31,e));
   phil.pose(e>1.446?'win':'idle',clamp((e-1.446)/.934),t);
   placePad(e,phil.root.position.distanceTo(keith.root.position));
   original.visible=d<0;socket.visible=d>=0;head.visible=d>=0&&u<1.112;
   if(d<0||!launched){
     keith.pose('idle',0,t-e+min(.946,e));
     original.localToWorld(headPoint.set(0,.135,0));
     if(d>=0){
       launched=true;
       origin.copy(headPoint);rig.worldToLocal(origin);
       original.getWorldQuaternion(launch);
       launch.premultiply(rig.quaternion.clone().invert())
     }else launched=false
   }
   if(d>=0){
     const a=reduced?0:tau*ease(0,.625,u);
     spin.setFromEuler(dummy.rotation.set(a,.21*sin(a),.115*sin(a)));
     head.quaternion.copy(launch).slerp(smile,ease(.124,.644,u)).multiply(spin);
     const scale=(1+(reduced?.486:2.447)*ease(0,.415,u))*(1-ease(.856,1.112,u));
     head.scale.setScalar(scale);
     head.position.copy(origin);head.position.y+=air(min(1.033,u));head.position.z-=min(1.033,u)*1.05;
     headPoint.copy(head.position);rig.localToWorld(headPoint);
     keith.pose('down',clamp((d+.017)/1.031),t)
   }
   const surprise=ease(.431,.899,e)*(1-ease(1.11,1.557,e));
   if(surprise)keith.hold(lowered,surprise,0,0);
   effects(d,u);
   return headPoint
 }
 function dispose(){
   phil.root.quaternion.copy(facing);original.visible=true;
   copy.removeFromParent();rig.removeFromParent();socket.removeFromParent();
   const materials=new Set();
   for(const o of [rig,socket])o.traverse(n=>{
     n.geometry?.dispose();if(n.material)materials.add(n.material);
     if(n.isInstancedMesh)n.dispose()
   });
   for(const m of materials){m.map?.dispose();m.dispose()}
 }
 update(0);
 return {update,dispose,pad,head,headPoint}
}
