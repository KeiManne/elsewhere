import {anemometer,dial,exhaust,prisms} from './surveyKit.js';
import {sunshade} from './sunshade.js';
import metal from './surfaces/steel.jpg';
import {reliefMap,weather} from './relief.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

const {sin,cos,PI,min,max}=Math;
// Weld by moving assembly. Bolt heads, cells and tread are coloured in
// the geometry, including the undersides.
export function instruments(T,root,x,y,z){
 const gold=0xce8735,white=0xece5cc,black=0x1b202b,alloy=0x9da3a8,blue=0x27365b;
 const rig=new T.Group();root.add(rig);rig.position.set(x,y,z);
 let parts=[];
 const put=(geometry,color,x,y,z,a=0,b=0,c=0)=>{
   const g=geometry.index?geometry.toNonIndexed():geometry;
   if(g!==geometry)geometry.dispose();
   g.deleteAttribute('uv');
   g.rotateX(a);g.rotateY(b);g.rotateZ(c);g.translate(x,y,z);
   const v=g.attributes.position,colors=new Float32Array(v.count*3),rgb=new T.Color(color);
   for(let i=0;i<v.count;i++)rgb.toArray(colors,i*3);
   g.setAttribute('color',new T.BufferAttribute(colors,3));parts.push(g)
 };
 const box=(w,h,d,...args)=>put(new T.BoxGeometry(w,h,d),...args);
 const tube=(r,h,...args)=>put(new T.CylinderGeometry(r,r,h,16),...args);
 const skin=weather(new T.MeshStandardMaterial({vertexColors:true,roughness:.47,metalness:.23}),reliefMap(T,root,metal),1.02,.78,.52);
 function weld(count){
   const shape=mergeGeometries(parts);
   for(const part of parts)part.dispose();parts=[];
   const mesh=count?new T.InstancedMesh(shape,skin,count):new T.Mesh(shape,skin);mesh.castShadow=mesh.receiveShadow=true;rig.add(mesh);
   return mesh
 }
 return {put,box,tube,weld,rig,gold,white,black,alloy,blue}
}

export function surveyStation(T,root,key,z){
 const kit=instruments(T,root,0,0,z);
 const {put,box,tube,weld,rig,gold,white,black,alloy,blue}=kit;
 let shade,gauge,vent,rotor,track=0,spin=0;
 const rover=key==='mars',mirror=key==='luna',valve=key==='venus';
 if(rover){
   box(1.36,.55,1.16,alloy,0,.822,0);
   box(1.39,.31,1.18,gold,0,.84,0);
   for(let side of [-1,1]){
     for(let i=-1;i<=1;i++){
       const z=.88*i,x=side*.966;
       tube(.317,.27,black,x,.32,z,0,0,PI/2);
       tube(.24,.286,alloy,x,.32,z,0,0,PI/2);
       tube(.164,.305,black,x,.32,z,0,0,PI/2);
       tube(.075,.326,gold,x,.32,z,0,0,PI/2);
       for(let j=0;j<16;j++){
         const a=PI*j/8;
         box(.277,.022,.042,0x383943,x,.32+.316*cos(a),z+.316*sin(a),a)
       }
       box(.73,.079,.078,alloy,side*.593,.447,z,0,0,-side*.36);
       tube(.068,.163,black,side*.779,.381,z,0,0,PI/2);
       tube(.036,.189,alloy,side*.76,.381,z,0,0,PI/2);
       box(.09,.096,.261,black,side*.275,.593,z*.896,-i*.36);
       for(let k=0;k<4;k++){
         const a=k*.5*PI+.65;
         tube(.021,.018,alloy,side*1.122,.32+.106*cos(a),z+.106*sin(a),0,0,PI/2)
       }
     }
     box(.075,.098,1.87,black,side*.714,.472,0);
     box(.084,.12,1.88,alloy,side*.276,.571,0);
     box(1.05,.06,1.07,white,side*1.093,1.08,-.16);
     for(let i=0;i<6;i++)for(let j=0;j<4;j++)
       box(.153,.025,.243,blue,side*(.669+i*.17),1.119,j*.26-.55);
     for(let i=0;i<4;i++)tube(.026,.36,alloy,side*(.315+.069*i),.825,.593);
     box(.12,.146,.076,black,.52*side,.926,.604);
     tube(.048,.043,alloy,.52*side,.926,.647,PI/2)
   }
   box(.54,.266,.019,white,0,.823,.603);
   box(.42,.082,.027,black,0,.771,.604);
   for(let i=0;i<6;i++)box(.046,.042,.034,gold,-.177+i*.064,.771,.604);
   for(const side of [-1,1])for(const q of [.633,1.012])tube(.022,.06,alloy,.604*side,q,.581,PI/2);
   tube(.047,1.2,alloy,.23,1.61,.27);
   tube(.075,.45,black,.23,1.63,.27);
   box(.35,.18,.49,white,-.34,1.183,.058);
   tube(.013,1.07,black,-.34,1.75,.058);
   tube(.031,.261,alloy,-.34,1.387,.058);
   tube(.059,.092,black,-.34,1.32,.058);
   for(let i=0;i<4;i++)tube(.036,.018,gold,-.34,1.399+i*.036,.058);
   const lead=new T.CatmullRomCurve3([new T.Vector3(.23,2.046,.27),
     new T.Vector3(.302,1.956,.39),new T.Vector3(.338,1.567,.39),
     new T.Vector3(.41,1.252,.128),new T.Vector3(.417,1.068,.092)]);
   put(new T.TubeGeometry(lead,17,.016,8,false),black,0,0,0);
   for(let i=0;i<5;i++)tube(.057,.018,gold,.23,1.885+i*.034,.27);
   tube(.151,.074,alloy,.23,2.001,.27);
   weld();
   rotor=anemometer(T,kit);
   box(.59,.29,.33,white,0,0,0);
   box(.62,.039,.41,alloy,0,.153,.037);
   box(.57,.063,.28,black,0,-.16,-.01);
   for(let i=0;i<7;i++)box(.607,.015,.206,black,0,-.086+i*.031,-.014);
   for(const x of [-.14,.14]){
     tube(.118,.113,black,x,0,.2,PI/2);tube(.071,.129,0x477aa2,x,0,.2,PI/2);
     tube(.051,.136,blue,x,0,.2,PI/2);tube(.036,.139,black,x,0,.2,PI/2);
     tube(.012,.142,white,x-.017,.018,.2,PI/2);
     tube(.007,.142,alloy,x+.028,-.024,.2,PI/2);
     for(let j=0;j<12;j++){
       const a=j*PI/6;
       box(.012,.019,.089,0x4b4c50,x+.116*sin(a),.116*cos(a),.2,0,0,-a)
     }
   }
 }else{
   const n=valve?3:4;
   for(let i=0;i<n;i++){
     const angle=i*2*PI/n+PI/n;
     const x=sin(angle),k=cos(angle);
     tube(.17,.086,alloy,.96*x,.052,.96*k);
     tube(.043,1.21,white,.638*x,.554,.638*k,-.578,angle);
     tube(.052,.49,black,.819*x,.247,.819*k,-.578,angle)
   }
   tube(.56,.528,gold,0,.843,0);
   for(let i=0;i<24;i++){
     const a=PI*i/12;
     box(.021,.464,.026,alloy,.558*sin(a),.85,.558*cos(a),0,a)
   }
   for(const h of [.61,.78,1.094])tube(.58,.045,alloy,0,h,0);
   tube(.086,mirror?.267:.66,black,0,mirror?1.157:1.34,0);
   box(.63,.455,.226,white,0,.854,.54);
   box(.533,.267,.059,black,0,.88,.67);
   for(const side of [-1,1])for(const h of [.664,1.045])tube(.016,.029,alloy,.267*side,h,.656,PI/2);
   for(let i=0;i<5;i++)box(.036,.095,.033,i===4?gold:alloy,-.194+.061*i,.86,.712);
   if(mirror){
     for(const side of [-1,1])box(.083,.78,.17,alloy,side*.872,1.322,0);
     box(1.83,.086,.24,black,0,1.23,0);
     for(const s of [-1,1]){
       tube(.103,.137,alloy,s*.886,1.734,0,0,0,PI/2);
       tube(.063,.054,gold,s*.953,1.734,0,0,0,PI/2)
     }
     weld();
     box(1.66,1.01,.14,white,0,0,0);
     for(let i=-4;i<=4;i++)for(let j=-2;j<=2;j++){
       const x=.18*i,y=.19*j;
       tube(.086,.074,black,x,y,.085,PI/2);
       tube(.066,.076,0x7996ba,x,y,.087,PI/2);
       tube(.081,.018,blue,x,y,-.079,PI/2);
       tube(.073,.019,alloy,x,y,-.086,PI/2);
       tube(.061,.014,white,x,y,-.091,PI/2);
       for(let k=0;k<3;k++){
         const a=k*2*PI/3;
         box(.053,.003,.002,black,x+.029*cos(a),y+.029*sin(a),-.099,0,0,a)
       }
     }
   }else if(valve){
     tube(.456,.539,white,0,1.424,0);
     for(let i=0;i<7;i++)tube(.5,.026,black,0,1.23+.072*i,0);
     tube(.389,.21,gold,0,1.805,0);
     tube(.052,.28,black,0,2,0);
     tube(.13,.72,alloy,-.79,1.488,0);
     tube(.14,.55,black,-.57,1.221,0,0,0,PI/2);
     for(const h of [1.36,1.734,1.847])tube(.149,.048,gold,-.79,h,0);
     tube(.093,.149,alloy,-.79,1.878,0);
     tube(.074,.017,black,-.79,1.946,0);
     for(let i=0;i<7;i++)tube(.066,.015,alloy,0,1.914+i*.031,0);
     gauge=dial(T,kit,true);vent=exhaust(T,kit);
     tube(.036,.414,alloy,0,-.2,0);
     for(let i=0;i<11;i++)tube(.041,.014,black,0,-.045-.03*i,0);
     tube(.086,.092,0x9d2110,0,0,0);tube(.063,.04,gold,0,.05,0);
     put(new T.TorusGeometry(.355,.047,6,23),0xc63817,0,0,0,PI/2);
     for(let i=0;i<3;i++)box(.66,.041,.041,0xc63817,0,0,0,0,i*PI/3)
   }else{
     for(let i=0;i<12;i++){
       const a=i*PI/6;
       box(.119,1.04,.118,i%3?black:white,.245*sin(a),1.6,.245*cos(a),0,a)
     }
     tube(.089,1.49,white,0,1.95,0);
     tube(.38,.128,gold,0,2.66,0);
     tube(.362,.017,white,0,2.73,0);
     tube(.18,.113,black,0,2.79,0);
     tube(.116,.036,alloy,0,2.85,0);
     for(let i=0;i<8;i++)tube(.022,.054,alloy,.29*sin(PI*i/4),2.73,.29*cos(PI*i/4));
     gauge=dial(T,kit,false);
     shade=sunshade(T,kit);shade(0)
   }
 }
 const moving=shade?null:weld();
 moving?.position.set(rover?.23:0,rover?2.208:mirror?1.734:valve?2.123:2.66,rover?.27:0);
 const flash=mirror&&prisms(T,moving);
 const lamp=new T.Mesh(new T.SphereGeometry(.052,10,6),new T.MeshBasicMaterial({color:0xff3218}));
 lamp.position.set(rover?.06:.152,.913,rover?.62:.727);rig.add(lamp);
 const beam=new T.Mesh(new T.CylinderGeometry(.024,.008,77,6),
   new T.MeshBasicMaterial({color:0xd8edff,transparent:true,depthWrite:false,opacity:.42}));
 beam.visible=false;rig.add(beam);
 return function animate(t,age,done,reduced,direction,x,offset,dt){
   const open=done?reduced?1:min(1,age/1.25):0;
   const u=open*open*(3-2*open);
   if(gauge)gauge(u,age,reduced);
   if(vent)vent(age,done,reduced);
   if(rover){
     const aim=!reduced&&offset>0&&Math.hypot(x,offset)<9?Math.atan2(x-.23,offset-.27):0;
     track+=(aim-track)*(1-Math.exp(-4.3*dt));
     moving.rotation.y=(1-u)*-1.13+(reduced?0:u*track);
     if(!reduced&&done)spin+=dt*u*(6.1+1.28*sin(.87*t)+.69*sin(3*t));
     rotor.rotation.y=spin
   }else if(mirror){
     moving.rotation.x=-.329*(1-u)+u*Math.atan2(direction.y,-direction.z);
     flash(age,done&&!reduced&&age<4.73)
   }
   else if(valve){moving.rotation.y=u*6.2;moving.position.y=2.123+u*.24}
   else shade(u);
   lamp.material.color.setHex(done?0x45ffb4:0xff4312);
   lamp.material.color.multiplyScalar(reduced||done?2.3:2.67+sin(t*4)*2.51);
   beam.visible=mirror&&done&&!reduced&&age>1.14&&age<3.71;
   if(beam.visible){
     beam.position.copy(moving.position).addScaledVector(direction,38.5);
     beam.quaternion.setFromUnitVectors(beam.up,direction);
     beam.material.opacity=min(1,(age-1.14)*5,max(0,3.71-age))*.58
   }
 }
}
