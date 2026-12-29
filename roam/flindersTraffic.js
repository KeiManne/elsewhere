import {crossing} from './rightOfWay.js';
import {streetGloss} from './streetGloss.js';
import {streetFleet,vehicleParts} from './trafficSkin.js';
import {masonry,lamp} from './civic.js';
import {sunlight} from './yarraLight.js';
import {plate,road} from './swanston.js';
const {sin,cos,min,max,PI,abs,sqrt}=Math;
const seam=-188,radius=16.93,inlet=7.835,joint=inlet+radius,arc=PI*.5*radius;
const asphalt=road+.027;

// Cars turn left off the bridge or into St Kilda Road. Distance follows
// the arc so the tyres keep their speed and the tail clears the crossing.
export function path(b,s){
 const p=b.lane===0?-1:1;
 if(b.lane===2){b.x=s;b.z=-219.141;b.yaw=-PI/2;return}
 const t=min(PI*.5,max(0,s/radius));
 const x=joint-radius*cos(t)+max(0,s-arc);
 const z=seam-radius*sin(t)-min(0,s);
 if(p<0){b.x=-x;b.z=z;b.yaw=t}
 else{b.x=joint-radius*sin(t)-min(0,s);b.z=seam-radius*cos(t)+max(0,s-arc);b.yaw=PI*.5+t}
}

const poles=[[-10.317,-200.747,0,0],[10.483,-200.711,-PI/2,1],[-15.721,-221.321,PI/2,2],[13.727,-221.462,PI/2,2]];
function intersection(T,scene,mat){
 const rig=masonry(T,scene,mat),{at,box,turn,bar}=rig;
 const masks=[];
 // Share one lens geometry per signal colour across all four poles.
 const lensGeos=[0xff220c,0xffa20c,0x34fa81].map(ink=>{
   const m=masonry(T,new T.Group(),mat);
   m.bar(0,0,.25,0,0,.273,.131,lamp+ink,10);
   return m.finish(false).geometry
 });
 for(let i=0;i<poles.length;i++){
   const [x,z,a,lane]=poles[i];
   at(x,10.45,z,a);
   turn(0,0,0,[[0,.192],[.226,.171],[.249,.086],[4.69,.071],[4.771,.008]],0x303632,8);
   box(0,3.035,.06,.569,1.482,.139,0x484d49);
   box(0,3.051,.104,.487,1.393,.179,0x171817);
   box(.147,1.176,.1,.174,.35,.173,0xdeb42a);
   bar(.144,1.158,.191,.144,1.158,.242,.072,0xadb6b5,8);
   box(0,2.107,-.181,.374,.582,.187,0x191919);
   for(let j=0;j<3;j++){
     const v=3.489-j*.439;
     bar(0,v,.143,0,v,.257,.166,0x302d28,10);
     box(0,v+.152,.356,.307,.047,.342,0x201f1c);
     const lens=new T.Mesh(lensGeos[j],mat);
     lens.position.set(x,10.45+v,z);lens.rotation.y=a;
     lens.castShadow=false;lens.receiveShadow=true;scene.add(lens);
     masks.push({lens,lane,j})
   }
   box(1.381,4.309,0,2.735,.501,.102,0x364134);
   for(const s of [-1,1]){
     plate(T,scene,lane===2?'Swanston St':'Flinders St',x+cos(a)*1.381+sin(a)*s*.078,14.757,
       z-sin(a)*1.381+cos(a)*s*.078,s===1?a:a+PI,2.619,.471)
   }
 }
 rig.finish();
 return phases=>{
   for(const {lens,j,lane} of masks)lens.visible=phases[lane]===j
 }
}

function lacquer(T,shared){
 const mat=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
 mat.onBeforeCompile=shader=>{
   Object.assign(shader.uniforms,shared);
   shader.vertexShader=shader.vertexShader.replace('#include <color_vertex>',
     T.ShaderChunk.color_vertex.replace('vColor.xyz *= instanceColor.xyz;', 'vColor.xyz *= mix(vec3(1.),instanceColor.xyz,step(.999,min(vColor.r,min(vColor.g,vColor.b))));'));
   shader.fragmentShader=sunlight+streetGloss+shader.fragmentShader.replace('#include <opaque_fragment>',`
     vec3 n=inverseTransformDirection(normal,viewMatrix);
     vec3 v=-(vec4(vViewPosition,0.)*viewMatrix).xyz;
     vec3 r=reflect(normalize(v),n);
     float sun=clears(v+cameraPosition);
     float glaze=smoothstep(.023,.118,diffuseColor.r+diffuseColor.b);
     float f=pow(1.-abs(dot(normalize(v),n)),3.);
     outgoingLight=reflectedLight.indirectDiffuse+reflectedLight.directDiffuse*sun;
     vec3 street=mix(vec3(.066,.059,.061),min(vec3(2.),atmosphere(r)),smoothstep(.09,.274,r.y+.054*sin(r.x*12.)));
     float nearCar=streetReady*(1.-smoothstep(20.,41.,length(v)));
     if(nearCar>0.){
       vec3 reflected=streetView(v+cameraPosition,r,.82+1.19*glaze);
       street=mix(street,reflected,nearCar);
     }
     float pane=step(.04,diffuseColor.b-diffuseColor.r)*step(diffuseColor.r,.019);
     outgoingLight*=.69+.31*smoothstep(10.61,11.11,cameraPosition.y+v.y);
     outgoingLight+=street*(.21+.68*f)*(glaze+.93*pane);
     outgoingLight+=vec3(1.75,.93,.44)*sun*glaze*pow(max(.0,dot(normalize(west),r)),162.);
     outgoingLight=mist(outgoingLight,v);
     #include <opaque_fragment>`)
 };
 return mat
}

const routes=[[-366,-303,-226,-157,-98,-52],[211,142,97,29,-33],[-254,-172,-86,-4,76]];
export function avenue(T,scene,mat,shared){
 const {batch,dispose}=vehicleParts(T);
 const bulbs=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide});
 const {convoy,beacons,pose}=streetFleet(T,batch,lacquer(T,shared),bulbs,16,1);
 dispose();scene.add(convoy,beacons);
 const phases=[2,2,0],signals=intersection(T,scene,mat);
 const cars=[],lanes=[],model=new T.Object3D();
 for(const list of routes){
   const group=[],lane=lanes.length;
   for(let distance of list){
     const id=cars.length,cruise=9.7+(id%5)*.329;
     const b={direction:1,travel:0,lane,cruise,speed:cruise,distance:lane===1?-distance:distance,brake:false,id};
     b.width=.985;b.length=2.023;
     path(b,b.distance);group.push(b);cars.push(b)
   }
   lanes.push(group)
 }
 const stopLines=[-9.512,6.97,-18.53],run=[732,691,688],end=[314,466,344];
 function step(dt,time,p,trams,feet){
   const clock=time%34;
   const turn=clock<14?2:clock<16?1:0;
   let hold=false;
   for(const t of trams)if(abs(t.z+219)<10.1+t.speed*2.167)hold=true;
   phases[0]=phases[1]=turn;
   phases[2]=clock<18||hold?0:clock<25?2:clock<27?1:0;
   signals(phases);
   for(const line of lanes)for(const b of line){
     const {lane,distance,cruise}=b;
     let space=999;
     if(phases[lane]!==2&&distance<=stopLines[lane])space=stopLines[lane]-distance;
     for(const other of line)if(other!==b){
       const ahead=other.distance-distance;
       if(ahead>0)space=min(space,ahead-5.917)
     }
     const x=p.x-b.x,z=p.z-b.z,c=cos(b.yaw),s=sin(b.yaw);
     space=min(space,crossing(b,p,feet,-s,-c,3.941,1.51));
     const gap=-s*x-c*z;
     if(gap>0&&abs(c*x-s*z)<1.51)space=min(space,gap-3.941);
     const rate=min(cruise,sqrt(5.436*max(0,space)));
     b.brake=rate+.192<b.speed||rate<.274;
     b.speed+=min(1.842*dt,max(-4.623*dt,rate-b.speed));
     const step=min(b.speed*dt,max(0,space));
     if(step>=space)b.speed=0;
     b.distance+=step;b.travel+=step;
     if(b.distance>end[lane])b.distance-=run[lane];
     path(b,b.distance)
   }
   for(const b of cars){
     model.position.set(b.x,asphalt,b.z);model.rotation.y=b.yaw;model.updateMatrix();
     pose(b.id,model.matrix,b,b.brake,dt,p)
   }
 }
 function shadows(batch,p){
   for(const b of cars){
     if(abs(b.x-p.x)>95||abs(b.z-p.z)>95)continue;
     batch.add(b.x,asphalt,b.z,1.05,2.4,b.yaw,.52)
   }
 }
 return {cars,step,shadows}
}
