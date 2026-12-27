import {rattle} from './deckMotion.js';
import {floorAtBar} from './linerVault.js';
// Loose hex nuts lead down the ramp. The same five parts can rebuild the little delivery flyer.
export function fasteners(T,scene,api,tex,use,has,camera){
 const {sin,cos,PI,hypot,min,max}=Math;
 const route=[];
 for(let j=0;j<19;j++){
   const z=15-2.75*j;
   route.push([sin(j*.58)*.55,max(0,(z-6.55)*.38),z,0])
 }
 for(let j=0;j<9;j++)route.push([sin(j*.87)*.67,6.45,25+3.12*j,0]);
 for(let j=1;j<4;j++)route.push([-3*j,floorAtBar(-3*j,45.7),45.7,0]);
 for(let j=0;j<6;j++)route.push([sin(j*.71)*1.1,26.1,-34+2.68*j,1]);
 const ring=new T.TorusGeometry(.17,.065,6,6),rim=new T.TorusGeometry(.196,.02,5,6);
 const batch=new T.InstancedMesh(ring,new T.MeshPhongMaterial({shininess:87,specular:0xffebc0,emissive:0x512008}),route.length);
 const shine=new T.InstancedMesh(rim,new T.MeshBasicMaterial({toneMapped:false,color:0xffeda8}),route.length);
 scene.add(batch,shine);batch.frustumCulled=shine.frustumCulled=false;
 const d=new T.Object3D(),color=new T.Color(),collected=route.map(()=>0);
 const cross=new T.InstancedMesh(new T.PlaneGeometry(),new T.MeshBasicMaterial({transparent:true,opacity:.27,map:tex,blending:T.AdditiveBlending,depthWrite:false,color:0xffbc31}),route.length);
 cross.frustumCulled=false;scene.add(cross);
 let padHint=false,count=0,building=has('rebuilt')?1:0,launch=0,magnetic=0;
 const key='km.peregrine.nuts';
 try{
   const saved=JSON.parse(api.storage.getItem(key));
   if(Array.isArray(saved))for(const i of saved){
     if(Number.isInteger(i)&&collected[i]===0){collected[i]=1;count++}
   }
 }catch{}
 const drone=new T.Group(),cube=new T.BoxGeometry(),poses=[];
 const piece=(x,y,z,w,h,depth,c,lit=false)=>{
   const m=new T.Mesh(cube,lit?new T.MeshBasicMaterial({color:c,toneMapped:false}):new T.MeshPhongMaterial({color:c,shininess:60}));
   m.scale.set(w,h,depth);drone.add(m);poses.push([m,x,y,z])
 };
 const rust=0xe65323,shell=0xffdfaa,mint=0x36ffff,ink=0x1e2440;
 piece(0,.39,0,.56,.45,1.16,shell);piece(0,.66,-.16,.43,.23,.47,ink);
 piece(0,.65,-.409,.32,.12,.042,mint,true);
 for(const s of [-1,1]){
   piece(s*.59,.38,.03,.75,.133,.62,rust);
   piece(s*.88,.46,.19,.11,.31,.53,shell);
   piece(s*.58,.39,.35,.284,.254,.34,ink);
   piece(s*.58,.39,.54,.22,.154,.052,mint,true);
   piece(s*.229,.66,.415,.103,.574,.277,rust)
 }
 scene.add(drone);
 const pad=new T.Mesh(cube,new T.MeshPhongMaterial({color:0x50435c}));
 pad.position.set(2.42,.218,0);pad.scale.set(2.69,.41,2.3);scene.add(pad);
 const landing=new T.Mesh(new T.TorusGeometry(1.023,.043,6,32),new T.MeshBasicMaterial({color:0xffc948,toneMapped:false}));
 landing.position.set(2.42,.451,0);landing.rotation.x=PI/2;scene.add(landing);
 function build(){
   if(building>=1){launch=.001;api.foley('windup',.61);return}
   if(building>0)return;
   if(count<5){api.note('Pick up five gold nuts on the ramp to fix the mail plane.');return}
   building=.001;api.foley('latch',.62)
 }
 const spot=use(2.42,0,'Rebuild the mail plane',build,0,4.45);
 return {
   total:route.length,get count(){return count},
   pull(){magnetic=.37},
   item(){return {id:'nuts',icon:'stash',name:'Fasteners',count:String(count)+' / '+route.length,description:building===1?'The mail plane is ready to fly.':count>=5?'Fix the mail plane on the round pad at the foot of the ramp.':'Find five nuts to fix the mail plane at the foot of the ramp.',action:building===1?'Launch':'',locked:false}},
   launch:()=>{if(building===1)build()},
   update(dt,t,x,y,z,deck,pip,magnet,floorShot=0,impact){
     magnetic=max(0,magnetic-dt);
     if(!padHint&&!building&&count>=5&&deck===0&&z>5.7&&z<15&&Math.abs(x)<3.1&&!api.speaker){
       padHint=true;api.note('You can fix the mail plane on the round pad.',2.8)
     }
     const radius=magnetic?6.25:magnet?5.24:pip?4.22:1.19;
     let n=0;const before=count;
     for(let i=0;i<route.length;i++){
       if(collected[i]>=1)continue;
       const [a,b,c,k]=route[i];
       if(dt>0&&!collected[i]&&k===deck&&hypot(x-a,z-c)<radius){
         collected[i]=.001;count++;
         if(count===route.length)api.discover('liner-nuts','Every last nut. The maintenance crew are going to be furious.');
         api.foley('washer',.54+.045*(count%5),max(-.7,min(.7,(a-x)*.32)));
       }
       const u=collected[i]?collected[i]=min(1,collected[i]+dt*4):0;
       d.position.set(a+(x-a)*u,b+.69+.091*sin(t*2.8+i)+u*(y-b+.55)+sin(u*PI)*.64,c+(z-c)*u);
       // Leave collection in world space while the chase lens passes it.
       let scale=min(1,max(0,(camera.position.distanceTo(d.position)-1.67)*.529));
       if(floorShot&&a>x&&c>39)scale*=1-floorShot;
       if(!scale)continue;
       const kick=k||!impact?0:rattle(impact,a,c)*(1-u);
       d.position.y+=.27*kick;
       d.rotation.set(.13-.68*kick,2.57*t+i*.43,.17*u+.48*kick);d.scale.setScalar((1-u*u)*scale);d.updateMatrix();
       batch.setMatrixAt(n,d.matrix);shine.setMatrixAt(n,d.matrix);
       batch.setColorAt(n,color.set(i%5===4?0xffecbf:0xf2a01b));
       d.scale.setScalar((1-u)*1.17*scale);d.updateMatrix();cross.setMatrixAt(n,d.matrix);n++
     }
     if(count!==before)api.storage.setItem(key,JSON.stringify(collected.flatMap((v,i)=>v?[i]:[])));
     for(const m of [batch,shine,cross]){m.count=n;m.instanceMatrix.needsUpdate=true}
     if(n)batch.instanceColor.needsUpdate=true;
     if(building>0&&building<1){
       const prev=building;building=api.reduced?1:min(1,building+dt*.76);
       if(Math.floor(prev*8)!==Math.floor(building*8))api.foley('ratchet',.43+.29*building);
       if(building===1){
         api.discover('liner-rebuilt','The mail plane flies again. You can launch it from your pack.');
         launch=.001
       }
     }
     spot.label=building>=1?'Launch the mail plane':building?'Rebuilding the mail plane…':'Rebuild the mail plane';
     if(launch>0){launch+=dt*.12;if(launch>=1)launch=0}
     const a=2*PI*launch;
     drone.position.set(2.42-sin(a)*4.94,.45+sin(a/2)*5.9,(cos(a)-1)*9.2);
     drone.rotation.set(-sin(a)*.28,launch?PI/2-a:0,sin(a)*.32);
     poses.forEach(([part,x,y,z],i)=>{
       const u=min(1,max(0,building*2-i/poses.length));
       const start=1-u,angle=i*2.4;
       part.position.set(x*u+start*cos(angle)*.79,y*u+start*(.17+i%3*.087)+sin(u*PI)*1.17,z*u+start*sin(angle)*.68);
       part.rotation.set(start*.62,start*angle*.37,start*1.18)
     })
   }
 }
}
