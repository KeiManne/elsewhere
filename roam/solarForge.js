const {sin,cos,min,max,PI}=Math;
const smooth=x=>{x=max(0,min(1,x));return x*x*(3-2*x)};

// Each heliostat turns about the midpoint of its yoke. Its surface normal
// bisects the ray from the Sun and the ray to the pot.
export function solarForge(T,kit,site,base,height,sun){
 const {put,box,tube,weld,rig,white,black,alloy,gold}=kit;
 const blocks=[[0,0,1.55]],mirrors=[];
 const focus=new T.Vector3(0,2.384,0);
 const normal=new T.Vector3(0,0,1),ray=new T.Vector3();
 const blue=0x254854,red=0x9e3519;
 for(const side of [-1,1]){
   for(let i=0;i<6;i++){
     const w=.204*i;
     const x=side*(8.42*cos(w)),z=-8.42*sin(w),y=2.73;
     tube(.659,.22,alloy,x,.11,z);
     tube(.421,.417,blue,x,.407,z);
     tube(.094,y,white,x,y/2,z);
     for(const j of [0,1,2])tube(.116,.061,gold,x,1.28+.17*j,z);

     blocks.push([x,z,.92]);
     mirrors.push({pos:new T.Vector3(x,y,z),phase:i*.126})
   }
   box(.264,2.66,.294,alloy,side*.811,1.342,0);
   for(const y of [.18,.36,.54,1.94,2.13])box(.291,.063,.343,blue,side*.811,y,0);
   tube(.117,.501,gold,.627*side,2.092,0,0,0,PI/2);
   box(.13,1.452,.14,red,.64*side,.745,.77,.19);
   box(.131,.164,.78,alloy,.64*side,1.109,.901)
 }
 tube(1.52,.078,black,0,.046,0);tube(1.397,.116,blue,0,.063,0);
 box(1.422,.203,.984,black,0,.976,1.052);
 for(let i=0;i<9;i++)box(.14,.107,.87,alloy,-.613+.153*i,1.069,1.105);
 box(.997,.14,.574,black,0,1.157,1.043);
 box(.773,.121,.394,0x40231d,0,1.203,1.043);
 for(const s of [-1,1])box(.175,.066,.087,red,.621*s,1.112,1.573);
 tube(.202,.861,black,.62,2.54,0);
 for(let i=0;i<=5;i++)tube(.127,.026,alloy,.62,2.729+i*.052,0);
 weld();
 put(new T.CylinderGeometry(.439,.303,.68,24),black,0,-.064,0);
 for(let i=0;i<4;i++)tube(.331+i*.041,.046,red,0,-.278+i*.134,0);
 tube(.454,.056,alloy,0,.261,0);
 box(.218,.123,.348,black,0,.23,.477);
 const ladle=weld();ladle.position.set(0,2.098,0);
 for(let j=0;j<3;j++)for(let i=0;i<3;i++){
   box(.406,.429,.044,0x8caab9,(i-1)*.432,(j-1)*.46,0);
   box(.326,.016,.057,0xe4ffff,(i-1)*.432,(j-1)*.46-.172,.001)
 }
 box(1.358,1.473,.075,blue,0,0,-.066);
 box(.094,1.476,.109,gold,0,0,-.115);
 tube(.219,.351,gold,0,0,-.294,PI/2);
 const mirror=weld();
 const glass=new T.Mesh(new T.PlaneGeometry(1.246,1.315),new T.MeshBasicMaterial({color:0xfff3ba,transparent:true,opacity:.52,depthWrite:false}));
 glass.position.z=.034;mirror.add(glass);
 const rays=new T.InstancedMesh(new T.CylinderGeometry(.022,.051,1,6),new T.MeshBasicMaterial({color:new T.Color(2.86,1.49,.34),transparent:true,opacity:.45,blending:T.AdditiveBlending,depthWrite:false}),mirrors.length);
 const tmp=new T.Object3D();
 rays.frustumCulled=false;rig.add(rays);
 for(const [i,m] of mirrors.entries()){
   m.mesh=i?mirror.clone():mirror;rig.add(m.mesh);m.mesh.position.copy(m.pos);
   ray.subVectors(focus,m.pos);tmp.position.lerpVectors(focus,m.pos,.5);
   tmp.scale.y=ray.length();tmp.quaternion.setFromUnitVectors(tmp.up,ray.normalize());tmp.updateMatrix();rays.setMatrixAt(i,tmp.matrix);
   m.finish=new T.Quaternion().setFromUnitVectors(normal,ray.add(sun).normalize());
   m.start=new T.Quaternion().setFromEuler(new T.Euler(-1.284,.36*sin(i),-.21));
   m.mesh.quaternion.copy(m.start)
 }
 const hot=new T.MeshBasicMaterial({color:0xff5407});
 const pool=new T.Mesh(new T.CylinderGeometry(.381,.381,.024,24),hot);
 pool.position.y=.285;ladle.add(pool);
 const stream=new T.Mesh(new T.CylinderGeometry(.036,.071,1,9),hot);
 rig.add(stream);
 const bar=new T.Mesh(new T.BoxGeometry(.786,.134,.391),new T.MeshStandardMaterial({color:0xefad49,roughness:.21,metalness:.25}));
 bar.position.set(0,1.313,1.047);rig.add(bar);
 function begin(api,camera,complete,done){
   let timer=0,ready=false,collected=done;
   function act(){
     if(ready){
       complete();ready=false;collected=true;timer=0;
       api.foley('latch',.86);api.note('Still warm. An ingot from Mercury is in your inventory.');return
     }
     if(timer)return;
     api.foley('gear',.72);timer=.001
   }
   function step(dt,t){
     const prev=timer;
     if(timer&&!ready)timer+=dt*(api.reduced?3:1);
     const heat=smooth((timer-1.44)/.84)*(1-smooth((timer-2.74)/.57));
     const tip=smooth((timer-2.71)/.72)*(1-smooth((timer-4.06)/.68));
     for(const m of mirrors){
       const u=smooth((timer-m.phase)/1.15)*(1-smooth((timer-2.83-m.phase)/1.41));
       m.mesh.quaternion.slerpQuaternions(m.start,m.finish,u)
     }
     if(prev<1.62&&timer>=1.62)api.foley('ignition',.51);
     if(prev<3.13&&timer>=3.13)api.foley('pressure',.69);
     if(prev<4.39&&timer>=4.39){api.foley('washer',.77);ready=true}
     mirror.children[0].material.opacity=.21+.71*heat;
     rays.visible=heat>.01;rays.material.opacity=heat*.46;
     hot.color.setRGB(1.41+heat*3,.28+1.46*heat,.018+.67*heat);
     pool.visible=timer>.47&&timer<3.96;
     ladle.rotation.x=1.14*tip;
     stream.position.set(0,1.553,.628);stream.rotation.x=-.743;
     stream.visible=timer>3.14&&timer<4.04;
     bar.visible=timer>3.24;
     const fill=smooth((timer-3.24)/.82),cool=1-smooth((timer-4.061)/2.44);
     bar.scale.y=max(.004,fill);bar.position.y=1.262+fill*.063;
     bar.material.emissive.setRGB(2.66*cool,.423*cool,.008)
   }
   return {act,step,get use(){return ready?'Take the ingot':timer?'':site.field.use},
     get caption(){return ready?'Casting tray':timer?timer>2.89?'Pouring':'Heating the crucible':collected?'Mercury ingot':'Twelve mirrors'}}
 }
 return {begin,blocks}
}
