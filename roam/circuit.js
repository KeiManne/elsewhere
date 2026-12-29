import {startingLights} from './startingLights.js';
import {staticGroups} from './staticGroups.js';
import {reliefMap,weather} from './relief.js';
import roadPlate from './surfaces/pavement.jpg';
import {decal} from './placements.js';
import {separateField,railContact,footprints,roadTravel} from './kartContact.js';
import {circuitLight,markerLight,brine,saltSpray} from './circuitLight.js';
import {circuitSound} from './circuitSound.js';
import {mountKeepsake} from './keepsakeProp.js';
import {ferry} from './circuitFerry.js';
import {harbour} from './harbour.js';
import {kart,kartParts,riders} from './kart.js';
import {racingLine} from './circuitLine.js';
import {jumpStep,rampRise,highLine,compression,passingLane,crossingTime,finishCall,trickPose,airTimeCallout,rivalSpacing} from './kartMotion.js';
import {kartDrift,driftArc,hopTime,tier,turboSeconds,turboColour,turboName,sparkSpec,slipstreamState,slipstreamStep,slipstreamVisuals,startBoostGrade,revSweetSpot,backfireDuration} from './kartDrift.js';
import {lapBook,formatSplitDelta} from './circuitGhost.js';
// Race coordinates are distance around a closed spline and metres across the road.
// Keep racing physics separate from the chase camera, even on steep banked turns.
export function* buildCircuit(T,scene,camera,api){
 const {sin,cos,abs,exp,PI,max,min,floor,hypot}=Math;
 const clamp=(v,a,b)=>max(a,min(v,b)),V=(...a)=>new T.Vector3(...a);
 let quiet=api.reduced;
 const sound=circuitSound(api);
 let seed=64242;
 const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 const red=0xee3822,cream=0xfff3d5,black=0x1c1921,brass=0xc68143;
 const curve=new T.CatmullRomCurve3([
   [0,0,5],[0,.2,-53],[24,5,-109],[85,11,-146],[145,6,-116],[157,-4,-38],
   [99,-4,-15],[87,2,30],[153,9,39],[201,6,83],[187,-6,143],[115,-8,158],
   [79,-2,108],[37,7,94],[4,6,118],[-45,-3,123],[-85,-6,69],[-58,-1,45],[-14,.45,49],[0,0,28]
 ].map(p=>V(...p)),true);
 curve.arcLengthDivisions=2500;
 const length=curve.getLength(),wrap=s=>s-length*floor(s/length);
 function road(s,lane=0,lift=0){
   const u=wrap(s)/length,v=curve.getPointAt(u),f=curve.getTangentAt(u);
   const right=V(-f.z,0,f.x).normalize(),up=right.clone().cross(f);
   const bend=curve.getTangentAt(wrap(s+3)/length).sub(curve.getTangentAt(wrap(s-3)/length)).dot(right)/6;
   const bank=clamp(bend*6.3,-.24,.24);
   right.applyAxisAngle(f,bank);up.applyAxisAngle(f,bank);
   const rot=new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(right,up,f.clone().negate()));
   v.addScaledVector(right,lane).addScaledVector(up,lift);
   return {v,f,rot,right,up,bend}
 }
 // Pre-sample the closed spline once into a compact LUT so runtime frames
 // avoid CatmullRom arc-length binary searches and per-frame allocations.
 const roadLutN=2048,roadLut=new Float32Array(roadLutN*13);
 const lutMat=new T.Matrix4(),lutNegF=V();
 const makeFrame=()=>({v:V(),f:V(),rot:new T.Quaternion(),right:V(),up:V(),bend:0});
 for(let i=0;i<roadLutN;i++){
   if(i===roadLutN/2)yield;
   const p=road(i/roadLutN*length),k=i*13;
   roadLut[k]=p.v.x;roadLut[k+1]=p.v.y;roadLut[k+2]=p.v.z;
   roadLut[k+3]=p.f.x;roadLut[k+4]=p.f.y;roadLut[k+5]=p.f.z;
   roadLut[k+6]=p.right.x;roadLut[k+7]=p.right.y;roadLut[k+8]=p.right.z;
   roadLut[k+9]=p.up.x;roadLut[k+10]=p.up.y;roadLut[k+11]=p.up.z;
   roadLut[k+12]=p.bend
 }
 function roadAt(s,lane=0,lift=0,out=makeFrame()){
   const u=wrap(s)/length*roadLutN,i0=floor(u)%roadLutN,i1=(i0+1)%roadLutN,q=u-floor(u);
   const a=i0*13,b=i1*13,m=1-q;
   out.f.set(roadLut[a+3]*m+roadLut[b+3]*q,roadLut[a+4]*m+roadLut[b+4]*q,roadLut[a+5]*m+roadLut[b+5]*q).normalize();
   out.right.set(roadLut[a+6]*m+roadLut[b+6]*q,roadLut[a+7]*m+roadLut[b+7]*q,roadLut[a+8]*m+roadLut[b+8]*q);
   out.right.addScaledVector(out.f,-out.right.dot(out.f)).normalize();
   out.up.crossVectors(out.right,out.f);
   out.bend=roadLut[a+12]*m+roadLut[b+12]*q;
   lutNegF.copy(out.f).negate();
   out.rot.setFromRotationMatrix(lutMat.makeBasis(out.right,out.up,lutNegF));
   out.v.set(
     roadLut[a]*m+roadLut[b]*q+out.right.x*lane+out.up.x*lift,
     roadLut[a+1]*m+roadLut[b+1]*q+out.right.y*lane+out.up.y*lift,
     roadLut[a+2]*m+roadLut[b+2]*q+out.right.z*lane+out.up.z*lift
   );
   return out
 }
 const cube=new T.BoxGeometry(),cylinder=new T.CylinderGeometry(1,1,1,12);
 const daylight=new T.MeshLambertMaterial(),bulbs=new T.MeshBasicMaterial({toneMapped:false});
 // Only the enamel panels get a hard specular response. Tyres, suede,
 // the animals' fur and the sandstone still scatter light diffusely.
 const enamel=new T.MeshPhongMaterial({specular:0xb0a99e,shininess:73});
 enamel.onBeforeCompile=shader=>{
   shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
     vec3 viewRay=normalize(vViewPosition);
     vec3 reflected=inverseTransformDirection(reflect(-viewRay,normal),viewMatrix);
     float edge=pow(1.-clamp(dot(normal,viewRay),0.,1.),3.);
     float band=smoothstep(.08,.13,reflected.y)*(1.-smoothstep(.31,.53,reflected.y));
     outgoingLight+=mix(vec3(.106,.215,.351),vec3(1.,.894,.646),band)*(.119+.414*edge);
     #include <opaque_fragment>
   `)
 };
 function batch(root,colour=null){
   const groups=new Map(),d=new T.Object3D(),col=new T.Color();
   function part(geometry,c,x,y,z,w,h,b,q,glow=false){
     d.position.set(x,y,z);d.scale.set(w,h,b);
     if(q?.isQuaternion)d.quaternion.copy(q);
     else d.rotation.set(...(q||[0,0,0]));
     d.updateMatrix();
     const material=glow?.isMaterial?glow:glow?bulbs:c===colour?enamel:daylight;
     // Keep the detailed waterfront in local batches. The start straight
     // and its grandstand are outside the camera for most of the lap.
     const block=root===scene&&geometry===cube?'/'+floor((x+15)/68)+'/'+floor((z+18)/68):'';
     const key=geometry.uuid+material.id+block;
     if(!groups.has(key))groups.set(key,{geometry,material,items:[]});
     groups.get(key).items.push([d.matrix.clone(),col.set(c).clone()])
   }
   function box(...args){part(cube,...args)}
   function finish(cell=0){
     for(const {geometry,material,items} of groups.values()){
       const district=root===scene&&geometry===cylinder&&items.length>175?113:0;
       staticGroups(T,root,geometry,material,items,cell||district,
         material!==bulbs&&root===scene,material!==bulbs)
     }
   }
   return {box,part,finish}
 }
 const terrain=batch(scene);
 const samples=Array.from({length:360},(_,i)=>road(i/360*length).v);
 function prop(s,x,y,w,h,d,c,glow=false,turn=0){
   const {v,rot}=road(s,x,y);
   if(turn)rot.multiply(new T.Quaternion().setFromAxisAngle(V(0,1,0),turn));
   terrain.box(c,v.x,v.y,v.z,w,h,d,rot,glow)
 }
 const pitExit=length*.026;
 // Leave enough clearance for the faster jump and the camera behind it.
 const cape=.646;
 const setup={T,scene,road,roadAt,prop,batch,random,terrain,length,samples,V,red,cream,black,brass,cylinder,pitExit,cape,parts:kartParts(T)};
 yield;
 const {animate,pennant,tunnelStart,tunnelEnd,volume,daylightAt,sunlight,noise,setAtmosphere}=yield* harbour(setup);
 yield;
 const spray=saltSpray(T,scene,sunlight,noise),offset=V();
 function wetUnder(heel,p,s,lane){
   offset.subVectors(heel,p.v);
   const at=wrap(s+offset.dot(p.f));
   return brine(at/length,noise,lane+offset.dot(p.right),at)
 }
 const ramp=length*.58,packet=ferry(setup,ramp);
 yield;
 const n=544,step=length/n;
 const positions=[],colours=[],uv=[],paint=new T.Color();
 let metres=0;
 function strip(a,b,x1,x2,y1,y2,c,shift=0){
   paint.set(c);
   const corner=(p,x,y)=>p.v.clone().addScaledVector(p.right,x).addScaledVector(p.up,y);
   const A=corner(a,x1,y1),B=corner(a,x2,y2),C=corner(b,x2+shift,y2),D=corner(b,x1+shift,y1);
   const u1=.5+x1/14,u2=.5+x2/14,v1=metres/32,v2=(metres+step)/32;
   uv.push(u1,v1,u2,v1,u2,v2,u1,v1,u2,v2,u1,v2);
   for(const p of [A,B,C,A,C,D]){positions.push(p.x,p.y,p.z);colours.push(paint.r,paint.g,paint.b)}
 }
 for(let i=0;i<n;i++){
   if(i===n/2)yield;
   const s=i*step,a=road(s),b=road(s+step);
   metres=s;
   // Subdivide the cambered surface so its paint stays on top in banked turns.
   for(let lane=-7;lane<7;lane++)strip(a,b,lane,lane+1,0,0,0x696872);
   // Outer-rail arrow boards mark the tightening radius, facing the driver.
   if(abs(a.bend)>.018&&i%5===0&&s>28&&s<length-31){
     const side=-Math.sign(a.bend),marker=road(s,side*7.54,1.72);
     const q=marker.rot.multiply(new T.Quaternion().setFromAxisAngle(V(0,1,0),-side*.66));
     const panel=(x,y,z,w,h,d,c,angle=0)=>{
       const v=V(x,y,z).applyQuaternion(q).add(marker.v);
       terrain.part(cube,c,v.x,v.y,v.z,w,h,d,q.clone().multiply(new T.Quaternion().setFromAxisAngle(V(0,0,1),angle)),true)
     };
     panel(0,0,0,1.57,1.18,.102,0x222b36);
     panel(0,-.07,-.114,.114,1.13,.117,0x3e4b57);
     for(const j of [-1,1])panel(0,.34*j,-.081,1.38,.061,.06,0x8b989b);
     for(const k of [-1,1])for(const j of [-1,1])panel(k*.57/2,j*.196,.066,.58,.17,.045,0xffc229,side*j*.81);
     prop(s,side*7.54,.72,.136,1.36,.106,black)
   }
   for(const side of [-1,1]){
     const x=7*side;
     const curb=i%4<2?cream:red;
     strip(a,b,x,x+side*.16,0,.08,curb);
     strip(a,b,x+side*.16,x+side*.674,.08,.08,curb);
     strip(a,b,x+side*.674,x+side*.72,.08,.05,curb);
     strip(a,b,x*.945,x,.009,.011,0x343441);
     strip(a,b,x+side*.72,x+side*.72,.05,-1,0x382928);
     strip(a,b,x*.905,x*.934,.016,.016,cream);
     if(abs(a.bend)>.008){
       const line=clamp(a.bend*102,-3.33,3.33),stain=side*1.034+line;
       strip(a,b,stain-.124,stain+.124,.013,.013,0x50515c,clamp(b.bend*102,-3.33,3.33)-line)
     }
     if(i%3===0){
       prop(s,side*7.61,.49,.18,1.28,.28,black);
       prop(s,side*7.61,.16,.27,.37,.44,0x263343)
     }
     if(i%6===0)prop(s,side*7.61,1.19,.22,.2,.34,0xffbd42,true);
     // Fold the rolled lip back towards the post to catch a thin line of sky.
     strip(a,b,side*7.54,side*7.471,.48,.535,0x465765);
     strip(a,b,side*7.471,side*7.471,.535,.693,0x304356);
     strip(a,b,side*7.471,side*7.508,.693,.765,0xc2d5d8);
     strip(a,b,side*7.508,side*7.615,.765,.77,0x9aa3aa);
     strip(a,b,side*7.5,side*7.5,.284,.392,0x5a6972);
     if(i%3===0){
       prop(s,side*7.453,.61,.056,.147,.354,0x6e7279);
       prop(s,side*7.419,.61,.039,.077,.094,0xb9bfbc)
     }
     if(i%16===0&&(s<tunnelStart-6||s>tunnelEnd+3)){
       const h=3+random()*5;
       prop(s,side*7.73,h*.5,.09,h,.1,black);
       pennant(road(s,side*7.73,h-.82),(i%32)?cream:red);
     }
   }
   strip(a,b,-7.64,-7.31,-1.09,-1.21,0x663938);
   strip(a,b,-7.34,7.34,-1.21,-1.21,0x472334);
   strip(a,b,7.34,7.64,-1.21,-1.09,0x663938);
   // Edge hatching gives a braking reference before the steepest bends.
   if(abs(a.bend)>.019&&i%3<2){
     const side=Math.sign(a.bend);
     strip(a,b,side*5.79,side*6.37,.021,.021,i%6<2?0xe6b040:cream)
   }
   if(i%6<2)strip(a,b,-.098,.098,.024,.024,0xf9f2d6);
   if(i%8===0)terrain.box(0x938372,a.v.x,a.v.y-22,a.v.z,4.2,42.6,4.2);
 }
 yield;
 const asphalt=new T.BufferGeometry();
 asphalt.setAttribute('position',new T.Float32BufferAttribute(positions,3));
 asphalt.setAttribute('color',new T.Float32BufferAttribute(colours,3));asphalt.computeVertexNormals();
 const compact=!!(scene.userData.touchAuto||scene.userData.lowPower);
 const aw=compact?256:512,ah=compact?512:1024,asc=compact?.5:1;
 const grey=document.createElement('canvas');grey.width=aw;grey.height=ah;
 const ink=grey.getContext('2d'),im=ink.createImageData(aw,ah);
 // Aggregate, the two rubbered-in paths and tar seams run parallel to
 // the spline so the texture follows the bends and banks of the viaduct.
 // On landing beside the track, the preview builds during live steering.
 // Keep the seeded grain in scan order and give the skiff a frame per band.
 const edge=Float64Array.from({length:aw},(_,x)=>22*(abs(x-aw*.5)/(aw*.5))**4);
 const grit=Float64Array.from({length:aw},(_,x)=>3*sin(x/asc*.13));
 for(let y=0,j=0;y<ah;y++){
   if(y%(ah>>2)===0)yield;
   const sy=y/asc,shift=7*sin(sy*PI/256),wave=cos(sy*.061);
   for(let x=0;x<aw;x++,j+=4){
     const sx=x/asc,tyre=(sx-256+shift)%151;
     const groove=max(0,1-abs(abs(tyre)-41)/21);
     const shade=147+floor(random()*97)-edge[x]-23*groove
       +5*sin(sx*.039+sy*.021)*wave+grit[x];
     im.data[j]=im.data[j+1]=im.data[j+2]=shade;im.data[j+3]=255
   }
 }
 ink.putImageData(im,0,0);
 // Saw cuts between paving bays with a pale lip along the sealed edge.
 for(const y of [135*asc,648*asc]){
   ink.fillStyle='#17171c75';ink.fillRect(0,y,aw,1.6*asc);
   ink.fillStyle='#fffbe645';ink.fillRect(0,y+2*asc,aw,.73*asc)
 }
 ink.fillStyle='#332e391f';
 for(let j=0;j<1290;j++)ink.fillRect(random()*aw,random()*ah,random()*1.6*asc,random()*15*asc);
 ink.strokeStyle='#29233635';ink.lineWidth=1.2*asc;
 for(let j=0;j<12;j++){
   let x=(1+508*random())*asc,y=random()*900*asc;ink.beginPath();ink.moveTo(x,y);
   for(let k=0;k<22;k++){x+=(random()*7-3.5)*asc;y+=random()*7*asc;ink.lineTo(x,y)}
   ink.stroke()
 }
 const grain=new T.CanvasTexture(grey);grain.wrapS=grain.wrapT=T.RepeatWrapping;
 grain.anisotropy=8;
 asphalt.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
 const tarmac=new T.Mesh(asphalt,new T.MeshStandardMaterial({map:grain,roughness:.79,metalness:.03,bumpMap:grain,bumpScale:.007,vertexColors:true,side:T.DoubleSide}));
 const roadLight=circuitLight(T,tarmac.material,tunnelStart,tunnelEnd,length,sunlight,noise,volume);
 weather(tarmac.material,reliefMap(T,scene,roadPlate),5.7,.82,.29);
 tarmac.receiveShadow=true;scene.add(tarmac);
 const banner=decal(T,scene,'finish',8.76,1.12,0,0,0);
 if(banner){
   const {v,rot}=road(-.415,0,7.41);
   banner.position.copy(v);banner.quaternion.copy(rot)
 }
 const gates=[0,.35,cape,.803];
 for(const k of gates){
   const s=k*length;
   for(const side of [-1,1]){
     prop(s,7.28*side,3.68,.56,7.62,.83,black);
     prop(s,6.96*side,3.83,.09,6.8,.6,0xffac34,true);
     for(let j=0;j<6;j++)prop(s,side*7.28,1+j*.8,.58,.25,.87,red);
   }
   for(let shade=0;shade<5;shade++)prop(s-shade*.43-1.5,0,.025,14.26,.017,.47,shade===2?0x444959:0x454b5a);
   prop(s,0,7.41,15.45,1.23,.78,black);
   for(let j=0;j<28;j++){
     const x=(j-13.5)*.51;
     for(let z=0;z<2;z++){
       const c=(j+z)%2?cream:black;
       if(!k)prop(s+z*.51,x,.028,.515,.032,.53,c);
       if(j<5||j>22)prop(s-.412,x,7.16+z*.51,.516,.516,.07,c)
     }
   }
   for(let j=-2;j<=2;j++)prop(s-.48,j*.94,6.46,.65,.24,.16,0xffbc28,true)
 }
 // The lamps on both gantry posts share the actual launch window with the countdown.
 const lights=startingLights(setup);
 // A full row at pit exit, on the climb, inside the tunnel, after the
 // landing and above the port. Leave the headland jump clear on both sides.
 const rows=[pitExit,.151*length,.266*length,.657*length,.767*length].map(s=>({s}));
 const pads=[{s:.064*length,x:0},{s:.19*length,x:-3.7},{s:.73*length,x:-3.7},{s:.84*length,x:3.6}];
 // At both marina entrances and on the run home, take the fast line or
 // cross to the other half of the road for a fresh item.
 for(const [u,x] of [[.329,3.6],[.474,-3.6],[.934,-3.6]]){
   const s=u*length;
   pads.push({s,x});rows.push({s,split:x})
 }
 rows.sort((a,b)=>a.s-b.s);
 for(const {s,x} of pads){
   for(let k=-3;k<=3;k++)prop(s+k*.925,x,.044,4.24,.044,.97,0xc13810);
   for(let i=-1;i<=1;i++)for(const d of [-1,1])prop(s+i*1.94,x+d*.87,.09,2,.06,.6,0xffde65,true,d*-.49);
 }
 for(let k=0;k<17;k++){
   const s=ramp-6.4+k*.4,h=rampRise(-6.4+k*.4);
   prop(s,0,h*.5,13.77,h,.49,0x056c8c);
   if(k%5===2)for(const side of [-1,1])for(let j=-2;j<=2;j++)prop(s,2.63*j+side*.58,h+.091,1.33,.051,.51,0x9dfdf4,true,-.395*side);
 }
 yield;
 const course=racingLine(setup,pads);
 terrain.finish();

 const power=[
   {name:'Afterburner',icon:'boost',description:'Save the boost for a straight. It lasts just over two seconds.',action:'Boost'},
   {name:'Bubble',icon:'orbit',description:'For six seconds, you can bump rivals aside and take turns at full speed.',action:'Raise bubble'},
   {name:'Pocket rain',icon:'relay',description:'Shrink every other racer for four seconds.',action:'Shrink rivals'},
   {name:'Clockwork bee',icon:'rocket',description:'The bee chases a rival and spins them out.',action:'Send the bee'},
   {name:'Autopilot',icon:'race',description:'Hand the wheel to the pit crew for four seconds at top speed.',action:'Use autopilot'},
   {name:'Saltwater taffy',icon:'stash',description:'Drop a sweet behind you. The first rival to hit it slows down.',action:'Drop taffy'}
 ];
 const lootColours=[0xffae15,0x0cdac7,0xb282fc,0xff6948,0x3aa6f6];
 // Face the mark along the road. The spinning case never turns it edge on.
 const prizes=[],crate=new T.BoxGeometry(1.43,1.43,1.43,8,8,8);
 const corner=new T.Vector3(),bevel=new T.Vector3(),xyz=crate.attributes.position;
 for(let i=0;i<xyz.count;i++){
   bevel.fromBufferAttribute(xyz,i);
   corner.copy(bevel).clampScalar(-.537,.537);
   bevel.sub(corner).setLength(.178).add(corner);xyz.setXYZ(i,bevel.x,bevel.y,bevel.z)
 }
 crate.computeVertexNormals();
 // An unclaimed parcel can pass between the chase camera and a rider.
 // Fade the glass and the mark together as they pass behind the rear axle.
 const clearLens='diffuseColor.a*=smoothstep(5.8,8.2,1./gl_FragCoord.w);';
 const glass=lootColours.map(color=>{
   const m=new T.MeshBasicMaterial({color,transparent:true,opacity:.43,depthWrite:false,toneMapped:false});
   m.onBeforeCompile=shader=>{
     shader.vertexShader='varying vec3 cutFace;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
       #include <begin_vertex>
       cutFace=normalMatrix*normal;
     `);
     shader.fragmentShader='varying vec3 cutFace;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
       vec2 edge=abs(vUv-.5);
       float facet=max(edge.x,edge.y);
       float rim=smoothstep(.344,.438,facet);
       float ink=smoothstep(.35,.38,facet)*(1.-smoothstep(.376,.413,facet));
       float foil=smoothstep(.41,.45,facet);
       vec3 n=normalize(cutFace);
       float glint=pow(max(dot(n,vec3(.37,.44,.816)),0.),9.);
       float band=smoothstep(.73,.96,abs(n.x));
       outgoingLight=mix(outgoingLight*1.12,outgoingLight.yzx,.29*rim+.48*band);
       outgoingLight*=1.-.62*ink;
       outgoingLight+=vec3(.28,.34,.51)*rim+vec3(.61,.52,.37)*foil+glint;
       diffuseColor.a+=.46*rim+.17*ink+.17*glint;
       ${clearLens}
       #include <opaque_fragment>
     `)
   };
   m.defines={USE_UV:1};return m
 });
 const card=document.createElement('canvas');card.width=card.height=128;
 const sign=card.getContext('2d');sign.lineCap='round';
 for(const [y,w,c] of [[5,34,'#2e1939'],[0,31,'#311e49'],[0,19,'#fffbee']]){
   sign.beginPath();sign.moveTo(36,43+y);
   sign.bezierCurveTo(36,15+y,94,11+y,94,41+y);sign.bezierCurveTo(94,61+y,64,56+y,64,74+y);
   sign.moveTo(64,102+y);sign.lineTo(64,103+y);sign.lineWidth=w;sign.strokeStyle=c;sign.stroke()
 }
 const token=new T.PlaneGeometry(1.18,1.18);
 const spark=new T.MeshBasicMaterial({map:new T.CanvasTexture(card),alphaTest:.21,toneMapped:false,transparent:true,depthWrite:false});
 spark.onBeforeCompile=shader=>{
   shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',clearLens+'\n#include <opaque_fragment>')
 };
 for(const [j,row] of rows.entries()){
   const {s,split}=row;row.boxes=[];
   for(const [i,x] of [-5.2,-1.74,1.74,5.2].entries()){
     if(split&&split*x>0)continue;
     const g=new T.Group(),p=road(s,x,1.26);
     g.position.copy(p.v);g.quaternion.copy(p.rot);scene.add(g);
     const core=new T.Mesh(token,spark),box=new T.Mesh(crate,glass[(j+i)%5]);
     core.rotation.z=-.136;box.rotation.x=.28;g.add(core,box);
     row.boxes.push({g,box,s,x,y:p.v.y,lap:-1,j,i})
   }
   prizes.push(...row.boxes)
 }
 const lightMarkers=markerLight(T,scene,road,prizes,course.rings);
 function closestBox(row,x){
   let best=row.boxes[0];
   for(const box of row.boxes)if(abs(box.x-x)<abs(best.x-x))best=box;
   return best
 }
 const shield=new T.Mesh(new T.SphereGeometry(1,28,16),new T.ShaderMaterial({
   transparent:true,depthWrite:false,vertexShader:`
    varying vec3 eye,face;
    void main(){
      vec4 view=modelViewMatrix*vec4(position,1.);
      face=normalMatrix*normal;eye=-view.xyz;
      gl_Position=projectionMatrix*view;
    }`,
   fragmentShader:`
    varying vec3 eye,face;
    void main(){
      vec3 n=normalize(face),v=normalize(eye);
      float edge=1.-clamp(dot(n,v),0.,1.);
      float shimmer=pow(max(0.,dot(n,normalize(vec3(-.38,.67,.62)))),85.);
      vec3 film=mix(vec3(.14,.79,1.),vec3(1.,.61,.93),.5+.5*sin(10.*edge+n.y*4.));
      gl_FragColor=vec4(film+shimmer,.008+.73*pow(edge,3.4)+.23*shimmer);
    }`}));
 shield.scale.set(2.1,1.78,2.27);scene.add(shield);
 const bee=new T.Group(),wings=[];scene.add(bee);
 {
   const {part,finish}=batch(bee),ball=new T.SphereGeometry(1,10,8);
   part(ball,0xffba19,0,0,0,.342,.342,.542);
   part(ball,black,0,0,.029,.358,.358,.164);
   const wing=new T.SphereGeometry(1,12,7).translate(1,0,0);
   const silk=new T.MeshBasicMaterial({color:0xcefbff,transparent:true,opacity:.84});
   for(const side of [-1,1]){
     part(ball,black,.17*side,.044,-.46,.091,.114,.081);
     part(ball,cream,.15*side,.082,-.53,.033,.039,.026,null,true);
     part(cylinder,black,.153*side,.306,-.278,.021,.334,.021,[-.42,0,-.34*side]);
     part(ball,brass,.213*side,.46,-.34,.064,.064,.064);
     const blade=new T.Mesh(wing,silk);
     blade.position.set(side*.117,.253,.035);blade.scale.set(.373,.064,.222);
     if(side<0)blade.rotation.y=PI;
     blade.rotation.order='YXZ';bee.add(blade);wings.push(blade)
   }
   finish()
 }
 const drops=new T.InstancedMesh(new T.OctahedronGeometry(1),new T.MeshBasicMaterial({color:0x82e7ff}),90);
 drops.frustumCulled=false;scene.add(drops);
 // Drift wheel sparks and exhaust backfire embers in road space.
 const trail=new T.InstancedMesh(new T.OctahedronGeometry(.63),new T.MeshBasicMaterial({toneMapped:false,depthWrite:false,transparent:true,blending:T.AdditiveBlending}),64);
 trail.frustumCulled=false;scene.add(trail);
 // Slipstream aerodynamic wind streaks building behind a rival and snapping into boost.
 const windStreaks=new T.InstancedMesh(new T.PlaneGeometry(.075,1),
   new T.MeshBasicMaterial({toneMapped:false,transparent:true,opacity:.74,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide}),28);
 windStreaks.frustumCulled=false;windStreaks.visible=false;scene.add(windStreaks);
 // Off-track shoulder sand-kick and wet-verge brine splash chunks.
 const shoulderGrit=new T.InstancedMesh(new T.OctahedronGeometry(.092),
   new T.MeshBasicMaterial({toneMapped:false}),56);
 shoulderGrit.frustumCulled=false;shoulderGrit.visible=false;shoulderGrit.count=0;scene.add(shoulderGrit);
 const gritPool=Array.from({length:56},()=>({age:1,v:V(),vel:V(),wet:false,size:1,spin:0}));
 let gritHead=0,activeGrit=0;
 const fleck=new T.Object3D(),tint=new T.Color();
 const shards=new T.InstancedMesh(new T.OctahedronGeometry(1),new T.MeshBasicMaterial({toneMapped:false}),26);
 shards.frustumCulled=false;scene.add(shards);
 const sparks=new T.InstancedMesh(shards.geometry,shards.material,28);
 sparks.frustumCulled=false;scene.add(sparks);
 for(let i=0;i<sparks.count;i++)sparks.setColorAt(i,tint.set(i%3===0?0xffef98:0xff8b25).multiplyScalar(2));
 // The first boost and first collision must use the same instanced
 // colour layout the renderer saw when preparing the starting grid.
 trail.setColorAt(0,tint);shards.setColorAt(0,tint);windStreaks.setColorAt(0,tint);shoulderGrit.setColorAt(0,tint);
 function kickShoulder(r,side,wet,right,up){
   for(let k=0;k<2;k++){
     const j=gritHead++%gritPool.length,g=gritPool[j];
     if(g.age>=1)activeGrit++;
     g.age=0;g.wet=wet>.08;g.size=.68+.52*abs(sin(j*4.73+k));g.spin=sin(j*2.9)*9;
     g.v.copy(r.tyres[side<0?0:1]).addScaledVector(up,.05).addScaledVector(right,side*(.12+.14*k));
     g.vel.copy(right).multiplyScalar(side*(1.8+1.9*abs(cos(j*3.1+k)))+r.vx*.15)
       .addScaledVector(r.direction,1.6+2.2*abs(sin(j*1.7+k)))
       .addScaledVector(up,2.1+1.8*abs(sin(j*5.3+k)));
   }
 }
 function updateGrit(dt){
   if(!activeGrit){shoulderGrit.visible=false;shoulderGrit.count=0;return}
   let count=0,alive=0;
   for(let i=0;i<gritPool.length;i++){
     const g=gritPool[i];
     if(g.age>=1)continue;
     const a=g.age=min(1,g.age+dt*2.45);
     if(a>=1)continue;
     alive++;
     fleck.position.copy(g.v).addScaledVector(g.vel,a);
     fleck.position.y-=4.2*a*a;
     fleck.rotation.set(g.spin*a,i+a*5,g.spin*a*.7);
     const sc=g.size*(1-a*.78);
     fleck.scale.set(sc,sc*(g.wet?1.45:.85),sc*(g.wet?1.9:.95));
     fleck.updateMatrix();
     shoulderGrit.setColorAt(count,tint.set(g.wet?(i%2?0xd6fbff:0x78e8ff):(i%3===0?0xfff1cc:i%3===1?0xe5ba78:0xc68e56)));
     shoulderGrit.setMatrixAt(count++,fleck.matrix)
   }
   activeGrit=alive;
   shoulderGrit.count=count;
   shoulderGrit.visible=count>0;
   if(count)shoulderGrit.instanceMatrix.needsUpdate=shoulderGrit.instanceColor.needsUpdate=true
 }
 const driverAnchor=V(),inverseView=new T.Quaternion();
 // Two fixed rows beyond the stripe. The camera goes through the
 // shower, then looks back through it towards the chasing pack.
 const podium=road(8);
 const ribbons=new T.InstancedMesh(new T.PlaneGeometry(.085,.214),
   new T.MeshBasicMaterial({side:T.DoubleSide,toneMapped:false}),148);
 ribbons.frustumCulled=false;ribbons.visible=false;scene.add(ribbons);
 for(let i=0;i<ribbons.count;i++)ribbons.setColorAt(i,tint.set([0xffba1e,0xff553a,0x59ffdd,cream][i%4]));
 const sweets=Array.from({length:5},()=>{
   const g=new T.Group(),sweet=batch(g),disc=new T.SphereGeometry(1,12,8);
   sweet.part(disc,0xf53c78,0,.19,0,.94,.22,.75);
   sweet.part(disc,cream,0,.247,0,.39,.22,.74);
   for(const d of [-1,1])sweet.part(new T.ConeGeometry(.32,.69,6),0xffb8e7,d*1.04,.22,0,1,1,1,[0,0,d*PI/2]);
   sweet.finish();scene.add(g);return {g,life:0}
 });
 const tyreMarks=new T.InstancedMesh(new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({color:0x191222,opacity:.49,transparent:true,depthWrite:false}),108);
 tyreMarks.count=0;tyreMarks.frustumCulled=false;scene.add(tyreMarks);
 let markIndex=0,inking=false;
 const previous=[V(),V()],forward=V(),across=V();
 function markTyres(r,up){
   for(let j=0;j<(r.bike?1:2);j++){
     const a=previous[j],b=r.tyres[j];
     forward.subVectors(b,a);
     const size=forward.length();
     if(inking&&size>.022&&size<3.6){
       forward.normalize();across.crossVectors(forward,up).normalize();
       fleck.position.lerpVectors(a,b,.5);
       fleck.matrix.makeBasis(across,forward,up).setPosition(fleck.position);
       fleck.matrix.scale(fleck.scale.set(r.bike?.149:.22,size+.033,1));
       tyreMarks.setMatrixAt(markIndex,fleck.matrix);markIndex=(markIndex+1)%108;
       tyreMarks.count=min(108,tyreMarks.count+1)
     }
     a.copy(b)
   }
   inking=true;tyreMarks.instanceMatrix.needsUpdate=true
 }
 // Translucent rubber smoke follows the rear tyres through a turn. All
 // six racers share one pool, including the dust kicked off the verges.
 const smoke=new T.InstancedMesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
   transparent:true,depthWrite:false,toneMapped:false,
   vertexShader:`
     varying vec2 q; varying float alpha; varying vec3 tint;
     void main(){
       q=position.xy; alpha=instanceMatrix[2].z; tint=instanceColor;
       vec4 center=modelViewMatrix*instanceMatrix[3];
       center.xy+=mat2(instanceMatrix[0].xy,instanceMatrix[1].xy)*q;
       gl_Position=projectionMatrix*center;
     }`,
   fragmentShader:`
     varying vec2 q; varying float alpha; varying vec3 tint;
     void main(){
       float d=length(q)+.09*sin(q.x*8.+q.y*5.)*sin(q.y*8.-q.x*4.);
       float haze=1.-smoothstep(.15,.965,d);
       gl_FragColor=vec4(tint,alpha*haze);
     }`
 }),144);
 smoke.setColorAt(0,tint.set(cream));
 smoke.frustumCulled=false;smoke.count=0;scene.add(smoke);
 const puffs=Array.from({length:144},()=>({age:1,v:V(),velocity:V()}));
 let trailHead=0,emit=0,activePuffs=0;
 function rubber(r,side,force,right,dustOverride=false){
   const j=trailHead++%puffs.length,p=puffs[j];
   if(p.age>=1)activePuffs++;
   p.age=0;p.force=force;p.spin=sin(j*3.81)*3.45;
   p.dust=dustOverride||abs(r.x)>5.36;
   p.v.copy(r.tyres[side<0?0:1]).addScaledVector(r.direction,.103);
   p.velocity.copy(right).multiplyScalar(side*(.74+.4*sin(j*2.64))+r.vx*.093)
     .addScaledVector(r.direction,.46+cos(j*.94)*.37);
   p.velocity.y=.63+.48*force+.34*sin(j*9)
 }
 function dissipate(dt){
   if(!activePuffs){smoke.count=0;return}
   let count=0,alive=0;
   for(let i=0;i<puffs.length;i++){
     const p=puffs[i];
     if(p.age>=1)continue;
     const a=p.age=min(1,p.age+dt*1.72);
     if(a>=1)continue;
     alive++;
     const radius=(.157+.652*a+.261*sin(PI*a))*p.force;
     fleck.position.copy(p.v).addScaledVector(p.velocity,a);
     fleck.scale.set(radius*1.27,radius,.76*(1-a)**1.4*min(1,p.force*1.54));
     fleck.rotation.set(0,0,p.spin*(.76+a*.33));fleck.updateMatrix();
     smoke.setColorAt(count,tint.setRGB(1,p.dust?.789:.946,p.dust?.568:.899));
     smoke.setMatrixAt(count++,fleck.matrix)
   }
   activePuffs=alive;smoke.count=count;
   if(count)smoke.instanceMatrix.needsUpdate=smoke.instanceColor.needsUpdate=true
 }
 const selector=document.createElement('section');
 yield;
 const display=raceDisplay(api,samples,power,()=>action('use'),watch,reset),hud=display.hud;
 selector.id='garage';
 selector.innerHTML=`<style>
 #garage{position:absolute;left:50%;bottom:calc(var(--low) + 57px);translate:-50% 0;min-height:58px;padding:6px;background:#171420ed;color:#fff2db;display:flex;align-items:center;gap:5px;border-radius:5px;font:14px var(--mono);box-shadow:0 4px 22px #17112444}
 #garage button{min-width:44px;padding:0 9px;border-radius:3px}
 @media(hover:hover) and (pointer:fine){#garage button:hover{background:#443749}}
 #garage button[aria-pressed=true]{background:#fff3d8;color:#190f1f}
 #garage output{text-align:center;min-width:100px;line-height:1.32}
 #garage b{display:block;font:italic 27px/1 var(--serif)}
 #garage small{font-size:11px}
 #garage .ride{display:flex;border-left:1px solid #f5efdc55;padding-left:6px}
 #garage .rematch{position:absolute;top:calc(100% + 4px);left:0;width:100%;display:flex;gap:4px}
 #garage .rematch button{flex:1;min-height:36px;font-size:12px;background:#191824;color:#fff3d8;border:1px solid #fff3d887;white-space:nowrap}
 #garage .rematch .watch{flex:1.47}
 #garage .rematch .watch,#racehud .watch{background:#ffe08a;color:#231b30;border-color:#302841}
 #garage .rematch .echo{flex:1.08}
 #garage .rematch button[aria-pressed=true]{background:#172739;color:#71ffe7;border-color:#71ffe7}
 #garage .rematch .pro[aria-pressed=true]{background:#ffcf37;color:#191824;border-color:#191824}
 #garage>button:first-of-type .ic{rotate:180deg}
 #stage:has(#garage:not([hidden])) #keys{visibility:hidden}
 #stage:has(#racehud:is(.done,.watching):not([hidden])) #touch{display:none}
 #stage[data-place=circuit]:has(#racehud:is(.done,.watching):not([hidden])) #interact{bottom:var(--low)}
 #stage[data-place=circuit]:has(#racehud.watching) #keys{display:none}
 @media(pointer:fine){
   @container(min-width:841px) and (min-height:580px){
     #stage[data-place=circuit]:has(#garage:not([hidden])) #toast{top:auto;bottom:var(--low);max-width:78%;font-size:16px;padding:8px 14px}
     #stage[data-place=circuit]:has(#garage:not([hidden]) .rematch:not([hidden])) #toast{display:none}
   }
 }
 #stage[data-place=circuit] #interact{bottom:var(--low);left:auto;right:var(--pad);translate:none}
 #stage[data-place=circuit] #interact span{font:14px var(--mono)}
 #stage[data-place=circuit] #interact .ic{display:none}
 @media(pointer:coarse),(max-width:650px){
   #garage{bottom:calc(var(--low) + 106px);gap:0;font-size:12px}
   #garage output{min-width:86px}
   #garage button{padding:0 7px}
   #garage .rematch button{min-height:44px}
   #stage[data-place=circuit] #interact{bottom:calc(var(--low) + 80px);min-height:46px;padding:5px 10px}
 }
 @container(max-height:470px){
   #garage{bottom:var(--low)}
   #garage .rematch{top:auto;bottom:calc(100% + 5px)}
   #stage:has(#garage:not([hidden])) #toast{display:none}
   @media(pointer:coarse){
     #stage[data-place=circuit]:has(#garage:not([hidden])) #toast{display:block;top:calc(var(--top) + 48px);max-width:49%;font-size:14px;padding:5px 9px}
   }
 }
 @container(max-width:640px){
   #garage:has(.rematch:not([hidden])){bottom:calc(var(--low) + 157px)}
   #garage .rematch button{font-size:11px;padding:0 3px;min-width:max-content;min-height:44px}
 }
 @container(max-width:640px) and (min-height:600px){
   #stage[data-place=circuit]:has(#garage:not([hidden])) #toast{top:calc(var(--top) + 49px);left:auto;right:var(--pad);translate:none;max-width:58%;font-size:13px}
 }
 @container(min-width:720px) and (max-height:480px){
   #garage .rematch{position:static;width:max-content;padding-left:6px;border-left:1px solid #f5efdc55}
   #garage .rematch button{min-width:max-content;padding-inline:5px;font-size:11px;min-height:44px}
 }
 @container(max-width:719px) and (max-height:470px){
   #garage:has(.rematch:not([hidden])){bottom:var(--low)}
 }
 </style>
 <button aria-label="Previous driver">${api.icons.arrow}</button><output></output>
 <button aria-label="Next driver">${api.icons.arrow}</button>
 <div class="ride"><button>Kart</button><button>Bike</button></div>
 <div hidden class="rematch"><button class="pro" aria-pressed="false" title="Race faster opponents">Pro rivals</button><button class="echo"></button><button class="watch"></button></div>`;
 api.hud.append(hud,selector);
 const choices=selector.querySelectorAll('button');
 const place=['1st','2nd','3rd','4th','5th','6th'];
 const builds=new Map(),fleet=[];
 const laps=lapBook(setup,api.storage,garage,riders.length);
 const bubbles=Array.from({length:5},()=>{const b=shield.clone();b.visible=false;scene.add(b);return b});
 const echo=selector.querySelector('.echo'),pro=selector.querySelector('.pro');
 let expert=false,watching=null,roaming=false,pan=0,tilt=0,departure=null;
 function refreshGhost(){
   echo.parentElement.hidden=!laps.fastest;echo.setAttribute('aria-pressed',laps.enabled);
   echo.textContent='Ghost '+(laps.enabled?'on':'off');
   pro.setAttribute('aria-pressed',expert);pro.textContent=expert?'Pro rivals ✓':'Pro rivals';
   selector.querySelector('.watch').textContent='Watch '+formatTime(laps.fastest||0)
 }
 const keith=riders.length-1;
 let best=0,driver=keith,bike=false,me;
 try{
   best=Number(api.storage.getItem('km.salt.harbour'))||0;
   expert=api.storage.getItem('km.salt.pro')==='1';
   if(api.storage.getItem('km.salt.ghost')==='0')laps.toggle();
   // IDs 0..11 are saved karts and bikes for the original six drivers.
   const pick=Number(api.storage.getItem('km.salt.driver')??12);
   if(Number.isInteger(pick)&&pick>=0&&pick<12){driver=pick%6;bike=pick>=6}
   else bike=pick===13
 }catch{}
 let trick=0,spin=0,pursuit=0,waypoint=null,item=-1,started=false,finished=false,clock=0,boost=0,grip=0,speed=0,steer=0,horizontal=0,checkpoint=0,rank=6,penalty=0,countdown=0;
 const driftState=kartDrift(),slipState=slipstreamState();
 let turbo=0,turboTime=0,reverse=0;
 let roll=0,small=0,auto=0,beeTarget=null,beeS=0,beeX=0,wasSteering=false;
 let launch=false,launchGrade='',startSignal=false,draftTarget=null,landing=0,cheer=0,burst=0,finishTime=0,camLane=0,bank=0,lean=0,kick=0,bump=0,airTap=0;
 let backfire=0,backfireTier=0,backfireColour=0xffc33d,tierFlash=0,fovPunch=0,fovTargetPunch=0;
 let airElapsed=0,airWasExpress=false,lap1Horn=false,lap2Farewell=false,ferryHornTrigger=false;
 let splitFlash=0,lastSeenSplit=null;
 let hits=0,chain=0,flash=0,warning=0,winTime=false,sparkColour=null;
 let callout='',until=0;
 function report(text,life=1.25){callout=text;until=clock+life}
 let rail=0,railSide=0,railStrength=0,passSound=0,releaseToStart=false,throttling=false;
 const UP=V(0,1,0),X_AXIS=V(1,0,0),scratchQ=new T.Quaternion(),scratchEnd=V(),scratchCamQ=new T.Quaternion(),scratchAim=V();
 const kartFrame=makeFrame(),playerFrame=makeFrame(),sparkFrame=makeFrame(),beeFrame=makeFrame();
 const trailHeadFrame=makeFrame(),trailTailFrame=makeFrame(),camBehindFrame=makeFrame(),camLookFrame=makeFrame(),camEyeFrame=makeFrame();
 const streakFrom=makeFrame(),streakTo=makeFrame(),sweetFrame=makeFrame();
 const sparkData={},slipVisual={},sweetSpot={},trickOut={},spacingOut={},hudPayload={};
 function dropSweet(r){
   let drop=null;
   for(let i=0;i<sweets.length;i++)if(!sweets[i].life){drop=sweets[i];break}
   if(!drop)return;
   Object.assign(drop,{x:r.x,s:r.s-2.8,owner:r,life:9});
   const p=roadAt(drop.s,drop.x,.05,sweetFrame);
   drop.g.position.copy(p.v);drop.g.quaternion.copy(p.rot);
   return true
 }
 function burstAt(pos,colour=null){
   if(quiet)return;
   shards.position.copy(pos);burst=.43;sparkColour=colour
 }
 function push(sec){
   boost=max(boost,sec);speed=max(speed,36);kick=max(kick,1)
 }
 function loseGrip(){
   spin=.714;speed*=.29;boost=turboTime=0;
   slipState.slip=slipState.draft=slipState.snap=0;draftTarget=null;
   backfire=backfireTier=0;driftState.cancel();api.foley('skid',.88)
 }
 function garage(i,cycle){
   const slot=i+Number(cycle)*riders.length;
   if(!builds.has(slot)){
     const car=kart(setup,i,cycle);
     car.root.visible=false;builds.set(slot,car)
   }
   return builds.get(slot)
 }
 let waiting=0;
 function choose(next,ride=bike,save=true){
   waiting=0;
   driver=(next+riders.length)%riders.length;bike=ride;
   for(const r of fleet)r.root.visible=false;
   fleet.length=0;
   for(let k=0;k<6;k++){
     const i=(driver+k)%riders.length,cycle=k?!!(i%2):bike;
     const r=garage(i,cycle);r.root.visible=true;r.detail(0);
     r.s=-21+k*3.66;r.x=[0,-4,3.8,-1.9,2.1,-4][k];
     r.slow=r.burst=r.bubble=r.speed=r.hit=r.vx=r.delay=r.tool=r.lift=r.twist=r.load=r.glance=r.lastSpeed=r.spray=0;
     r.express=false;r.finish=null;r.contacts=footprints();
     r.box=r.slip=r.air=r.vy=r.spring=r.springV=r.passTime=r.carve=r.charge=0;
     r.width=cycle?.668:1.29;r.half=cycle?1.69:1.58;r.limit=cycle?6.12:6.055;
     fleet.push(r)
   }
   me=fleet[0];
   laps.prepare(laps.driver??driver,laps.bike??bike);
   const rider=riders[driver];
   selector.querySelector('output').innerHTML='<b>'+rider.name+'</b><small>'+rider.kind+'</small>';
   choices[2].setAttribute('aria-pressed',!bike);choices[3].setAttribute('aria-pressed',bike);
   if(save)try{api.storage.setItem('km.salt.driver',String(driver===keith?12+Number(bike):driver+Number(bike)*6))}catch{}
 }
 choices.forEach((b,i)=>b.onclick=()=>{
   if(started)return;
   if(b.classList.contains('watch'))watch();
   else if(b===echo||b===pro){
     if(b===echo)laps.toggle();else expert=!expert;
     refreshGhost();
     try{api.storage.setItem(b===echo?'km.salt.ghost':'km.salt.pro',String(Number(b===echo?laps.enabled:expert)))}catch{}
   }
   else choose(driver+(i<2?i*2-1:0),i<2?bike:i===3);
   api.foley('switch',.78);
   api.root.querySelector('#world').focus({preventScroll:true})
 });
 function reset(){
   if(api.speaking)api.stopVoice();
   releaseToStart=(finished||!!watching||roaming)&&throttling;
   roaming=false;pan=tilt=0;departure=null;hud.classList.remove('roaming');
   if(watching){
     driver=watching.driver;bike=watching.bike;watching=null;
     hud.classList.remove('watching')
   }
   choose(driver,bike,false);
   laps.reset();refreshGhost();hits=chain=flash=warning=until=0;winTime=false;
   started=finished=wasSteering=false;
   driftState.cancel();turboTime=reverse=0;api.buttons('circuit');
   slipState.slip=slipState.draft=slipState.snap=0;draftTarget=null;
   clock=boost=grip=speed=steer=horizontal=checkpoint=penalty=roll=small=auto=beeS=beeX=0;
   startSignal=false;trick=spin=pursuit=countdown=0;beeTarget=null;rank=6;item=-1;hud.hidden=true;selector.hidden=false;
   launch=false;launchGrade='';landing=cheer=burst=finishTime=camLane=bank=lean=kick=bump=airTap=0;
   backfire=backfireTier=tierFlash=fovPunch=fovTargetPunch=airElapsed=splitFlash=0;
   airWasExpress=lap1Horn=lap2Farewell=ferryHornTrigger=false;lastSeenSplit=null;
   rail=railSide=railStrength=passSound=0;
   spray.reset();tyreMarks.count=markIndex=emit=trailHead=activePuffs=gritHead=activeGrit=0;inking=false;
   windStreaks.visible=false;shoulderGrit.visible=false;shoulderGrit.count=0;
   for(const p of puffs)p.age=1;
   for(const g of gritPool)g.age=1;
   for(const sweet of sweets)sweet.life=0;
   for(const p of prizes)p.lap=-1;
   for(const gate of course.rings)gate.passed=-1;
   api.prompt('Free ride');api.note('')
 }
 function freeRide(){
   api.buttons('freeride');roaming=started=true;selector.hidden=true;hud.hidden=false;hud.classList.add('roaming');
   for(const r of fleet.splice(1))r.root.visible=false;
   for(const b of bubbles)b.visible=false;
   api.clear();api.prompt('Back to grid');
   api.note('Stop and drag to look around.',2.9)
 }
 // Play only the recorded line. No opponent simulation, pickups,
 // awards or changes to the selected driver during playback.
 function watch(){
   if(!laps.fastest||watching)return;
   reset();
   watching={driver,bike,paused:false};
   choose(laps.driver,laps.bike,false);
   started=true;selector.hidden=true;hud.hidden=false;hud.classList.add('watching');
   api.clear();api.prompt('Pause');api.root.querySelector('#world').focus({preventScroll:true})
 }
 function playback(dt){
   const end=laps.fastest/1000;
   if(!watching.paused){
     clock=min(end,clock+dt);
     if(clock>=end){watching.paused=true;api.prompt('Play again')}
   }
   const v=laps.sample(clock*1000);
   if(laps.finalLap&&me.s<ramp-111&&v.s>=ramp-111){sound.horn();ferryHornTrigger=true}
   me.s=v.s;me.x=v.x;me.lift=v.h;me.vy=v.vy;me.air=v.h>.9;
   speed=me.speed=v.speed;steer=lean=v.turn;
   const [slide,,thrust,shield]=v.move||[0,0,0,0];
   watching.spin=max(0,v.twist);
   spin=max(0,-v.twist)*.714;
   if(watching.spin)me.air=true;
   driftState.side=Math.sign(slide);driftState.charge=max(0,abs(slide)-1)/100;
   boost=thrust;flash=thrust===2;grip=shield
 }
 function recover(){
   if(finished||watching){reset();return}
   if(!started)return;
   if(api.speaking)api.stopVoice();
   startSignal=false;
   me.x=course.line(me.s);steer=horizontal=penalty=spin=pursuit=reverse=turboTime=0;driftState.cancel();
   slipState.slip=slipState.draft=slipState.snap=0;draftTarget=null;
   backfire=backfireTier=tierFlash=fovPunch=fovTargetPunch=airElapsed=0;airWasExpress=false;
   camLane=me.x;lean=me.air=me.lift=me.vy=me.spring=me.springV=trick=airTap=0;
   me.vx=0;me.express=false;inking=false;spray.reset();
   me.hit=me.twist=me.glance=rail=railStrength=bump=landing=0;
   api.note('Back on the racing line.',1.35)
 }
 function action(name){
   if(name==='drive'&&!started){startRace(true);return}
   if(name==='use'&&!started){freeRide();return}
   if(name==='use'&&roaming){reset();return}
   if(watching){
     if(name==='use'){
       if(clock>=laps.fastest/1000){
         clock=camLane=trailHead=markIndex=tyreMarks.count=activePuffs=activeGrit=0;inking=false;spray.reset();
         for(const p of puffs)p.age=1;
         for(const g of gritPool)g.age=1
       }
       watching.paused=!watching.paused;
       api.prompt(watching.paused?'Resume':'Pause')
     }
     return
   }
   if(!started&&name==='switch'){choose(driver,!bike);return}
   if(!started&&(name==='prevDriver'||name==='nextDriver')){choose(driver+(name==='prevDriver'?-1:1));wasSteering=true;return}
   if(name==='jump'&&countdown>0){
     const grade=startBoostGrade(countdown);
     if(grade&&grade.grade==='early'&&!launch){
       report(grade.label,.55);api.foley('switch',.45)
     }else if(grade&&grade.grade!=='early'&&!launch){
       launch=true;launchGrade=grade.grade;
       api.foley('clutch',.76);
       if(grade.grade==='perfect')api.foley('charge',.78);
       report(grade.label,.65)
     }
     return
   }
   if(name==='jump'&&started&&!countdown&&!finished){
     if(me.air>.1&&!trick){
       trick=me.air;api.note('');api.foley('swing',.86);
       burstAt(me.root.position,airWasExpress?0xffe46b:0x5ef6ff)
     }
     else if(!me.air){airTap=.19;driftState.pressed=true}
     return
   }
   if(name!=='use')return;
   if(finished){reset();return}
   if(item<0||roll>0)return;
   if(item===0){push(2.57);speed=max(speed,41)}
   if(item===1)grip=6;
   if(item===2)small=4.2;
   if(item===3){
     const order=fleet.slice(1).sort((a,b)=>a.s-b.s);
     beeTarget=order.find(r=>r.s>me.s)||order[order.length-1];
     beeS=me.s;beeX=me.x;report('Chasing '+riders[beeTarget.i].name,1.84);
   }
   if(item===4)auto=4;
   if(item===5){
     if(!dropSweet(me)){report('Track full. Hold on.');return}
     report('Taffy down')
   }
   cheer=.57;
   api.foley(['turbo','brace','skid','releaseAir','servo','plastic'][item],.83);
   item=-1;api.prompt('')
 }
 // Each rival has a preferred side of the course and a different sequence
 // of tactics. The opposing crews have to reach a crate before using it.
 function rival(r,i,dt){
   r.slow=max(0,r.slow-dt);r.burst=max(0,r.burst-dt);r.bubble=max(0,r.bubble-dt);
   const previous=r.s,s=wrap(r.s),bend=course.bend(s),ahead=s+clamp(r.speed*.26,3,12);
   const bias=[-1.54,1.31,.28,-.75,1.75,-1.14,.84][r.i];
   const target=course.line(ahead);
   const closeBattle=abs(r.s-me.s)<26,lateLap=previous>=length;
   const wander=(expert?.44:lateLap||closeBattle?.62:.92);
   const apexHug=(r.bike?.46:.16)*clamp(course.bend(ahead)*28,-1,1);
   let lane=clamp(target+apexHug+(bias+sin(clock*.81+r.i*3.1)*.88)*wander,-5.45,5.45);
   // Hunt nearby boost pads cleanly when within reach on the approach.
   for(let k=0;k<pads.length;k++){
     const p=pads[k],d=wrap(p.s-s);
     if(d>2&&d<24&&abs(p.x-lane)<3.2){lane+=(p.x-lane)*min(1,(24-d)*.045);break}
   }
   const row=rows[r.box%rows.length],lap=floor(r.box/rows.length),distance=row.s+lap*length-r.s;
   // Let the field split. Alternate who goes for supplies on the second lap.
   const approach=row.split?44:23;
   if(distance>0&&distance<approach&&(!row.split||(r.i+r.box+lap)%2===0)){
     lane+=(closestBox(row,lane).x-lane)*min(1,(approach-distance)*.067)
   }
   // The outside ramp only opens once the packet boat has cleared it.
   if(previous>length&&r.i%2&&s>ramp-49&&s<ramp)lane=-4.24;
   if(r.express)lane=3;
   // Keep clean wheel-to-wheel spacing and tuck into slipstream duels
   // before committing cleanly to an overtake lane.
   let braking=1,leader=null,range=13;
   r.passTime=max(0,r.passTime-dt);
   for(let j=0;j<fleet.length;j++){
     const other=fleet[j];
     if(other===r||abs(r.lift-other.lift)>1.44)continue;
     const gap=wrap(other.s-r.s);
     if(gap<.05||gap>=range||abs(other.x-r.x)>r.width+other.width+.36)continue;
     leader=other;range=gap
   }
   rivalSpacing(r,lane,fleet,length,spacingOut);
   lane=spacingOut.lane;
   if(spacingOut.drafting)r.slip+=dt*1.08;
   if(leader){
     if(range>4&&r.speed>22)r.slip+=dt;
     if(!r.passTime&&((range<11.5&&leader.speed<r.speed+2.1)||r.slip>.74)){
       const open=passingLane(r,leader,fleet,length);
       if(open===null)braking=clamp((leader.speed+(range-5)*1.7)/max(1,r.speed),.36,1);
       else {
         r.passLane=open;r.passTime=.52+.04*(r.i%4);
         if(r.slip>.72){r.slip=0;r.burst=max(.78,r.burst)}
       }
     }
     if(range<4.7)braking=min(braking,.84)
   }
   if(r.passTime){
     rivalSpacing(r,r.passLane,fleet,length,spacingOut);
     lane=spacingOut.lane
   }
   if(r.slip>.95){r.slip=0;r.burst=max(.68,r.burst)}
   r.slip=max(0,r.slip-.31*dt);
   for(let j=0;j<sweets.length;j++){
     const a=sweets[j],gap=a.s-r.s;
     if(!r.bubble&&a.owner!==r&&a.life&&gap>0&&gap<12&&abs(a.x-lane)<1.9)
       lane=clamp(a.x+(a.x>0?-2.31:2.31),-5.6,5.6)
   }
   r.vx+=(clamp((lane-r.x)*3.64,-10.4,10.4)-r.vx)*(1-exp(-dt*9.3));
   r.x=clamp(r.x+dt*r.vx,-5.95,5.95);
   const sharp=max(abs(course.bend(ahead)),abs(course.bend(ahead+10))*.81);
   const carve=r.speed>22&&sharp>.022&&!r.passTime&&!r.air&&!r.slow?Math.sign(course.bend(ahead)):0;
   r.carve+=(carve-r.carve)*(1-exp(-dt*6.8));
   if(expert||i>=3){
     // Lead pack and Pro riders carry a slide through bends and spend it on exit.
     // Braking to avoid a rival or being spun out breaks the charge.
     if(braking<1||r.slow||r.air)r.charge=0;
     else if(carve)r.charge=min(1.2,r.charge+dt);
     else if(r.charge){
       if(r.charge>.44)r.burst=max(r.burst,.37+.42*r.charge);
       r.charge=0
     }
   }
   const cornerCost=clamp(sharp*119-1.9,0,6.65)*(r.bike?.8:1);
   const pace=expert?34.4+i*.91:27.1+i*1.32;
   const cruise=pace+1.54*sin(.66*clock+i)+clamp((me.s-r.s)*(expert?.041:.073),expert?-1.7:-4,4.5);
   const goal=(r.slow?6:small?cruise*.57:r.burst?(expert?48.3:i>=4?45.3:42.7):cruise-cornerCost)*braking;
   r.speed+=(goal-r.speed)*(1-exp(-dt*(r.slow?9:3.13)));
   r.s+=dt*r.speed/clamp(1-bend*r.x,.85,1.15);
   const phase=jumpStep(r,previous,ramp+max(0,floor(previous/length))*length,dt,previous>=length);
   if(phase==='launch'&&r.express){r.speed=max(48,r.speed);r.burst=max(r.burst,1.32)}
   if(phase==='land'){
     r.springV-=3.75;
     if(abs(r.s-me.s)<11)api.foley('bodywork',.23,(r.x-me.x)*.068)
   }
   for(let k=0;k<pads.length;k++){
     const p=pads[k];
     if(abs(p.s-s)<2.5&&abs(p.x-r.x)<2.51){r.burst=max(r.burst,.84);break}
   }
   for(let k=0;k<course.rings.length;k++){
     const gate=course.rings[k];
     if(s<gate.s&&s+r.s-previous>=gate.s&&abs(gate.x-r.x)<1.96)r.burst=max(expert?1.16:.54,r.burst)
   }
   if(distance<=r.s-previous){
     const p=closestBox(row,r.x);
     if(!r.delay&&!small&&!r.slow&&abs(r.x-p.x)<1.86){
       r.tool=(r.i+r.box*3+p.i)%4;
       r.delay=.69+.115*r.i
     }
     r.box++
   }
   if(!r.delay)return;
   r.delay=max(0,r.delay-dt);
   if(r.delay||small||r.slow)return;
   if(r.tool===0)r.burst=1.14;
   if(r.tool===1)r.bubble=3.81;
   if(r.tool===2){
     let nearbySweet=false;
     for(let j=0;j<sweets.length;j++)if(sweets[j].life&&abs(sweets[j].s-r.s)<37){nearbySweet=true;break}
     if(r.s>me.s+10&&r.s-me.s<56&&!nearbySweet)dropSweet(r);
     else r.burst=.64
   }
   if(r.tool===3){
     const gap=me.s-r.s;
     if(gap>2&&gap<52&&!warning&&!pursuit&&clock>6&&rank<=3){
       pursuit=2.65;warning=12;
       api.note(riders[r.i].name+' sent a bee. Turn and hold '+(api.mobile()?'Drift':'Space')+' to dodge it.',2.48);api.foley('warning',.85)
     }else r.bubble=2.86
   }
 }
 function startRace(touch){
   api.buttons(touch?'racing':'freeride');
   started=true;countdown=1.62;hud.hidden=false;selector.hidden=true;api.prompt('');api.note('');api.foley('countdown')
 }
 function race(dt,input){
   throttling=input.z>.05;
   if(!started){
     if(releaseToStart&&throttling)return;
     releaseToStart=false;
     if(abs(input.x)>.66&&!wasSteering)choose(driver+Math.sign(input.x));
     wasSteering=abs(input.x)>.66;
     if(input.z<=.05)return;
     startRace(false)
   }
   if(finished){finishTime+=dt;return}
   if(countdown>0){
     const old=Math.ceil(countdown/.54);countdown=max(0,countdown-dt);
     if(Math.ceil(countdown/.54)!==old)api.foley(countdown?'countdown':'startGate');
     if(!countdown){
       startSignal=true;
       api.speak('Race control','Go!',null,null,true);
       api.foley('flyby',launch?.38:.23,-.28)
     }
     if(!countdown&&launch&&input.z>.05){
       const perfect=launchGrade==='perfect';
       speed=perfect?25:21;boost=perfect?1.24:.84;kick=perfect?1.22:1;
       backfire=backfireDuration;backfireTier=perfect?3:2;backfireColour=perfect?0x5effcb:0xffdd42;
       fovTargetPunch=max(fovTargetPunch,perfect?4.4:2.8);
       api.foley('turbo',perfect?.92:.72);
       if(perfect){api.foley('rattle',.32);report('Perfect launch!',1.35)}
       else report('Good launch!',1.1)
     }
     return
   }
   clock+=dt;
   // The starting lights already say Go. Don't let a late radio
   // download give a second start halfway down the first straight.
   if(startSignal&&clock>=.8){
     startSignal=false;
     if(api.spokenLine==='Go!')api.stopVoice()
   }
   boost=max(0,boost-dt);grip=max(0,grip-dt);penalty=max(0,penalty-dt);
   flash=max(0,flash-dt);warning=max(0,warning-dt);
   small=max(0,small-dt);auto=max(0,auto-dt);turboTime=max(0,turboTime-dt);
   landing=max(0,landing-dt);bump=max(0,bump-dt);
   rail=max(0,rail-dt);passSound=max(0,passSound-dt);
   backfire=max(0,backfire-dt);tierFlash=max(0,tierFlash-dt);splitFlash=max(0,splitFlash-dt);
   fovTargetPunch*=exp(-dt*5.4);
   fovPunch+=(fovTargetPunch-fovPunch)*(1-exp(-dt*22));
   cheer=max(0,cheer-dt);airTap=max(0,airTap-dt);kick=max(0,kick-2.8*dt);
   if(roll>0){
     roll=max(0,roll-dt);
     if(!roll){api.prompt(power[item].action);api.foley('latch',.93)}
   }
   if(beeTarget){
     const delta=beeTarget.s-beeS;
     beeS+=Math.sign(delta)*dt*min(100,56+abs(delta)*.5);
     beeX+=(beeTarget.x-beeX)*(1-exp(-dt*6));
     if(abs(delta)<3.48){
       const who=riders[beeTarget.i].name;
       if(beeTarget.bubble){beeTarget.bubble=0;report(who+' lost a bubble')}
       else {beeTarget.slow=1.57;report(who+' spun out')}
       burstAt(beeTarget.root.position);beeTarget=null;api.foley('plating',.82)
     }
   }
   const bend=course.bend(me.s),flight=me.air;
   spin=max(0,spin-dt);
   if(pursuit){
     pursuit=max(0,pursuit-dt);
     if(!pursuit){
       if(grip||auto||tier(driftState.charge)){api.foley('swish',.78);api.note('You dodged it.',1)}
       else loseGrip()
     }
   }
   const oldTier=tier(driftState.charge),side=driftState.side;
   const reward=driftState.step(dt,input,bend,speed<=8||auto||flight||spin||launch&&clock<=.31);
   const charge=tier(driftState.charge),held=!!driftState.side;
   if(charge>oldTier){
     tierFlash=.24;
     burstAt(me.tyres[side>0?0:1],turboColour[charge]);
     api.foley('charge',.48+.18*charge,side*.36)
   }
   if(reward){
     turbo=reward;turboTime=turboSeconds[reward];push(turboTime);
     kick=max(kick,reward===3?1.24:reward===2?1.08:.95);
     backfire=backfireDuration;backfireTier=reward;backfireColour=turboColour[reward];
     fovTargetPunch=max(fovTargetPunch,[0,2.4,3.8,5.4][reward]);
     speed=max(speed,38+reward*2);horizontal*=.48;
     api.foley('turbo',.6+.17*reward,side*.4);
     if(reward>=2)api.foley('rattle',.22+.12*reward,side*.25)
   }
   const throttle=turboTime?1:clamp(input.z*1.45,0,1);
   const target=spin?7.5:input.z<-.05?0:auto?48:throttle*(boost?49:slipState.draft?44:bike?33.7:33);
   const engine=flight?.35:!throttle&&!auto?1.21:boost||auto||slipState.draft?5.71:bike?2.83:2.27;
   speed+=(target-speed)*(1-exp(-dt*(input.z<0?6.8:engine)));
   // Keep forward speed non-negative for contacts and timed splits.
   reverse=input.brake&&speed<.55&&!flight&&!spin&&!auto?min(6,reverse+dt*13):0;
   if(reverse)speed=0;
   steer+=((auto||spin?0:input.x)-steer)*(1-exp(-dt*(bike?14:10.9)));
   // Bound outward travel even at turbo speed. A neutral drift can
   // follow a tight bend, while opposite lock lets the kart run wide.
   const pull=grip||flight?0:held?clamp(-bend*speed*speed*.15,-3.3,3.3):clamp(-bend*speed*speed*.255,-8.1,8.1);
   // The rear steps out on entry. Countersteer trims the line without
   // instantly reversing the slide. Bikes carve a tighter inside arc.
   const aim=held?driftArc(driftState.side,steer,bike):steer;
   // The gold ramp points across the bend. Steer against it to stay left.
   const lateral=(me.express?6.7:0)+aim*min((speed-reverse)*.58,(held?13.6:12.2)*(bike?1.17:1))+pull;
   // Let an unsteered car roll off the kerb. The inside line still
   // needs a steering input, and a sustained push into a rail costs time.
   const edge=clamp((abs(me.x)-4.38)*.7,0,1)*(1-abs(steer))*(roaming?min(speed,1):1);
   const assist=auto?clamp((course.line(me.s+9)-me.x)*5,-18,18):0;
   horizontal+=((auto?assist:lateral*(1-edge)-Math.sign(me.x)*edge*2)-horizontal)*(1-exp(-dt*(flight?2.44:held?5.12:9.61)));
   me.x+=horizontal*dt;
   me.speed=speed;me.vx=horizontal;
   if(railSide!==Math.sign(me.x))penalty=0;
   const contact=railContact(me,grip||auto||flight,!penalty);
   if(contact){
     horizontal=me.vx;speed=me.speed;
     if(!flight&&!grip&&!auto){
       const {severity,side}=contact;
       if(!penalty&&severity>.11){
         if(driftState.rail(severity)){boost=turboTime=0;slipState.draft=slipState.slip=0}
         bump=.43*severity;me.twist=side*severity;
         api.collision(contact)
       }
       if(severity>.11||penalty)penalty=.57;
       if(speed>7){
         rail=.21;railSide=side;railStrength=max(.21,severity,railStrength*.86)
       }
     }
   }
   if(!rail)railStrength=0;
   const before=me.s;
   me.previous=before;
   if(reverse)me.s=max(before<0?-21:floor(before/length)*length,before-reverse*dt);
   else me.s+=speed*dt/clamp(1-bend*me.x,.85,1.15);
   const start=ramp+max(0,floor(me.s/length))*length;
   me.speed=speed;
   const phase=jumpStep(me,before,start,dt,roaming||before>=length);
   if(phase==='launch'){
     driftState.cancel();
     airElapsed=0;airWasExpress=!!me.express;
     if(me.express){
       push(1.38);speed=max(48,speed);horizontal=6.7;
       fovTargetPunch=max(fovTargetPunch,3.6);
       api.foley('flyby',.53,-.78)
     }
     if(airTap>0){
       trick=me.air;api.foley('swing',.86);
       burstAt(me.root.position,me.express?0xffe46b:0x5ef6ff)
     }
     api.foley('jump',.9)
   }else if(phase==='land'){
     me.springV-=4.08;landing=.33;
     api.foley('bodywork',bike?.49:.72);
     const airMsg=airTimeCallout(airElapsed,!!trick,airWasExpress);
     if(trick){
       push(1.87);cheer=.72;
       backfire=backfireDuration;backfireTier=airWasExpress?3:2;
       backfireColour=airWasExpress?0xffdf59:0x5ef6ff;
       fovTargetPunch=max(fovTargetPunch,airWasExpress?4.2:3.2);
       burstAt(me.root.position,backfireColour);
       api.foley('turbo',.76)
     }
     if(airMsg)report(airMsg,1.55);
     trick=0;airElapsed=0;airWasExpress=false
   }else if(me.air>0){
     airElapsed+=dt
   }
   me.speed=speed;me.vx=horizontal;
   let bestDraft=null,bestDraftGap=16.2;
   for(let i=1;i<fleet.length;i++){
     const r=fleet[i];
     r.previous=r.s;
     const oldGap=r.s-before;
     rival(r,i,dt);
     if(!passSound&&oldGap*(r.s-me.s)<0&&abs(r.x-me.x)<5.8&&abs(r.speed-speed)>5){
       api.foley('flyby',min(.55,abs(r.speed-speed)*.022),Math.sign(r.x-me.x)*.73);passSound=.73
     }
     const gap=r.s-me.s;
     if(gap>2.4&&gap<bestDraftGap&&abs(r.x-me.x)<1.78&&abs(r.lift-me.lift)<1.5){
       bestDraftGap=gap;bestDraft=r
     }
   }
   draftTarget=bestDraft;
   for(let i=0;i<fleet.length;i++){
     const r=fleet[i];
     const scale=r===me||!small?1:1-.49*min(1,small*4,(4.2-small)*6);
     compression(r,0,dt);
     r.width=(r.bike?.668:1.29)*scale;
     r.half=(r.bike?1.69:1.58)*scale;
     r.inverse=(r.bike?1.29:1)/scale;
     r.limit=r.bike?6.12:6.055;
     r.hit*=exp(-dt*8);r.twist*=exp(-dt*9)
   }
   const knock=separateField(fleet,length,grip||auto);
   speed=me.speed;horizontal=me.vx;
   if(knock>.18&&!bump){
     bump=min(.38,.14+.24*knock);api.foley('bodywork',knock,.72*me.twist)
   }
   for(let j=0;j<sweets.length;j++){
     const a=sweets[j];
     if(!a.life)continue;
     a.life=max(0,a.life-dt);
     for(let i=0;i<fleet.length;i++){
       const r=fleet[i];
       if(r===a.owner||abs(r.s-a.s)>1.24||abs(r.x-a.x)>1.43)continue;
       if(r.lift>.46||r===me&&(driftState.hop>.07||spin))continue;
       if(r===me){if(!grip&&!auto)loseGrip();else api.foley('brace',.8)}
       else if(r.bubble)r.bubble=0;
       else {
         r.slow=1.06;
         if(a.owner===me){report(riders[r.i].name+' hit your taffy');api.foley('plastic',.47)}
       }
       burstAt(a.g.position);a.life=0;break
     }
   }
   const slipEvt=slipstreamStep(slipState,dt,!!draftTarget,!!spin||!!flight,boost>0);
   if(slipEvt==='snap'){
     kick=max(kick,.95);
     backfire=backfireDuration*.9;backfireTier=2;backfireColour=0x5ef6ff;
     fovTargetPunch=max(fovTargetPunch,3.3);
     burstAt(me.root.position,0x5ef6ff);
     report('Slipstream boost!',1.25);
     api.foley('draft',.85)
   }
   rank=1;
   for(let i=0;i<fleet.length;i++){
     const r=fleet[i];
     crossingTime(r,2*length,clock,dt);
     if(r!==me&&(r.finish!=null||r.s>me.s))rank++
   }
   const lap=max(0,floor(me.s/length)),s=wrap(me.s);
   // Keep the replay compact. Save only the visible motion at each
   // timing point. A playback never executes an item or a collision.
   const turn=trick?Math.round(100*me.air/trick):spin?-Math.round(100*spin/.714):0;
   const slide=driftState.side*(1+Math.round(100*driftState.charge));
   const thrust=flash?2:boost||auto||slipState.draft?1:0;
   const prevLaps=laps.times.length;
   if(!roaming)laps.cross(me,before,clock,dt,lean,slide||turn||thrust||grip?[slide,turn,thrust,Number(!!grip)]:null);
   if(!roaming&&laps.times.length>prevLaps){
     api.passport?.submit('salt_lap',laps.times[laps.times.length-1]/1000)
   }
   if(laps.latestSplit&&laps.latestSplit!==lastSeenSplit){
     lastSeenSplit=laps.latestSplit;splitFlash=2.4
   }
   if(before<course.rings[0].s-50&&me.s>=course.rings[0].s-50)api.note('Drive through the green hoops for a boost.',2.21);
   for(let k=0;k<course.rings.length;k++){
     const r=course.rings[k],at=r.s+lap*length;
     if(before>=at||me.s<at||r.passed===lap)continue;
     r.passed=lap;
     if(abs(r.x-me.x)>2.18||spin){chain=0;continue}
     chain++;hits++;flash=1.12;
     push(min(1.62,.63+chain*.18));fovTargetPunch=max(fovTargetPunch,2.2);
     burstAt(r.group.position,0x39ffd7);
     api.foley('charge',.6+.079*min(6,chain))
   }
   // Harbour ferry horn timing: boarding call on lap 1, departure blast and farewell on lap 2.
   if(!roaming&&lap===0&&!lap1Horn&&before<ramp-70&&me.s>=ramp-70){
     lap1Horn=true;sound.ferryHorn(.34,-.38);ferryHornTrigger=true
   }
   if((roaming||lap===1)&&before<start-111&&me.s>=start-111){
     sound.horn();ferryHornTrigger=true;
     if(roaming)departure=clock;
     else api.note('The ferry is leaving. Take the gold ramp on the left.',1.85)
   }
   if(!roaming&&lap===1&&!lap2Farewell&&before<start-28&&me.s>=start-28){
     lap2Farewell=true;sound.ferryHorn(.48,-.26);ferryHornTrigger=true
   }
   if(before<start-45&&me.s>=start-45)api.note(api.mobile()?'Tap Drift midair for a landing boost.':'Press Space midair for a landing boost.',2.1);
   for(let k=0;k<pads.length;k++){
     const p=pads[k];
     if(!input.brake&&abs(p.s-s)<3.4&&abs(p.x-me.x)<2.73){
       if(!boost){api.foley('turbo',.85);push(1.09);fovTargetPunch=max(fovTargetPunch,2.2)}
     }
   }
   if(roaming)return;
   for(let k=0;k<prizes.length;k++){
     const p=prizes[k];
     if(item===-1&&p.lap!==lap&&abs(p.s-s)<1.77&&abs(p.x-me.x)<1.97){
       item=(p.j+lap*3+(p.j&&p.i===0?2:p.j&&p.i===3?1:0))%power.length;
       if(item===5&&rank>=5)item=4;
       if(item===4&&rank===1)item=5;
       if(!api.has('circuit-box'))api.discover('circuit-box','The pit crew saved the wrapping paper.');
       p.lap=lap;roll=.54;burstAt(p.g.position);api.foley('roulette',.93)
     }
   }
   if(me.s>=length*(checkpoint+1)/4){
     checkpoint++;api.foley('checkpoint',.79);
     if(checkpoint===4){
       api.speak('Race control','Final lap.',null,null,true);
       if(laps.enabled)api.note('Beat your blue ghost.',2.2)
     }
     if(checkpoint===8){
       const result=finishCall(fleet,2*length,clock,dt,best);
       rank=result.rank;clock=me.finish;finished=true;
       api.speak('Race control',result.line,null,null,true);api.prompt('Race again');
       if(!best||clock<best){winTime=!!best;best=clock;try{api.storage.setItem('km.salt.harbour',String(best))}catch{}}
       api.passport?.submit('salt_race',clock);
       api.discover('podium','');
       api.foley('finish',.92);
       if(rank<=3)api.foley('encore',rank===1?.45:.28)
     }
   }
 }

 // Hoisted outside update() to avoid per-frame function and vector allocations.
 function lineup(frame,narrow){
   const low=camera.aspect>1.93;
   camera.position.copy(frame.v).addScaledVector(frame.f,narrow?-7.08:low?-8.2:-6.73).addScaledVector(frame.up,2.13);
   camera.up.set(0,1,0);
   scratchAim.copy(frame.v).addScaledVector(frame.up,low?1.029:narrow?1.06:1.014);
   camera.lookAt(scratchAim)
 }

 function update(dt,t,input,lastStep=true){
   quiet=api.reduced;
   if(dt)sound.warm();
   waiting=!started||finished&&finishTime>4||watching?.paused?waiting+dt:0;
   if(watching){
     if(watching.paused)dt=0;
     playback(dt);t=clock
   }
   else if(dt>0)race(dt,input);
   const finalLap=watching?laps.finalLap:!roaming&&checkpoint>=4;
   animate(quiet?0:t,me.s,started,me,finalLap,finished);
   const second=watching?laps.finalLap:roaming||me.s>=length;
   const toPier=wrap(me.s)-ramp;
   // Races and ghosts share the same ferry position at each split. On a
   // free ride, the mail flight keeps moving even if you park by the ramp.
   if(toPier< -140)departure=null;
   const passage=roaming?(departure===null?-111:(clock-departure)*33-111):toPier;
   packet(dt,quiet?0:clock,passage,second,quiet,ferryHornTrigger);
   ferryHornTrigger=false;
   const {amount,impacts,speed:speedFX}=api.motion;
   const air=me.lift,flight=me.air,coast=finished?amount*(1-exp(-finishTime*1.04)):0;
   const preview=!started?1:quiet?0:clamp((countdown-.87)/.75,0,1);
   const rev=countdown&&!quiet?sin(t*35)*.63:0;
   const light=!started?0:countdown?4-Math.ceil(countdown/.54):4;
   revSweetSpot(countdown,launch,launchGrade,sweetSpot);
   const lightPulse=!quiet&&light===3?(launch?1:.45+.55*abs(sin(t*22))):0;
   const signal=lights(light,lightPulse);
   const squat=quiet||!countdown?0:clamp((.54-countdown)*5,0,1);
   const launchPhase=!quiet&&!roaming&&!watching&&started&&!countdown&&clock<.33&&!finished;
   emit+=dt;
   const fire=!quiet&&emit>=.04;
   if(fire)emit%=.04;
   const impact=sin(PI*landing/.33)+bump*sin(t*35),shock=quiet?0:impact;
   const {side:slide,charge:drift,hop}=driftState,held=!!slide;
   const ready=tier(drift),colour=turboColour[ready||(turboTime?turbo:0)];
   sparkSpec(drift,slide,backfireTier,backfireDuration-backfire,sparkData);
   slipstreamVisuals(slipState,slipVisual);
   const stunt=watching?watching.spin:trick?flight/trick:0;
   if(stunt)trickPose(1-stunt,bike,airWasExpress,trickOut);
   const ghost=laps.show(me,clock);
   lean+=((steer*.64+slide*.36)-lean)*(1-exp(-dt*10.4));
   let closest=null,near=4.9;
   if(!watching&&!quiet&&clock>1&&!finished&&!spin&&!flight){
     for(let i=0;i<fleet.length;i++){
       const r=fleet[i],gap=hypot(1.4*(r.s-me.s),r.x-me.x);
       if(r!==me&&gap<near){closest=r;near=gap}
     }
   }
   for(let i=0;i<fleet.length;i++){
     const r=fleet[i];
     if(watching&&i){r.root.visible=false;bubbles[i-1].visible=false;continue}
     // Leave the player's lane clear for the camera after a close finish.
     const s=r.s+coast*(i?r.s>me.s?34:11:21),lane=r.x;
     const gap=wrap(s)-ramp;
     const gold=highLine(i?s>=length:second,lane),rise=rampRise(gap,gold);
     const p=roadAt(s,lane,.008+rise,i?kartFrame:playerFrame);
     if(rise){
       scratchQ.setFromAxisAngle(X_AXIS,min(gold?.193:.117,rise*.68));
       p.rot.multiply(scratchQ)
     }
     r.root.position.copy(p.v);r.root.quaternion.copy(p.rot);
     if(!i&&preview)r.root.rotateY((PI-(r.bike?.94:.68)+(quiet?0:sin(t*.6)*.09))*preview*preview*(3-2*preview));
     r.root.visible=!i||!started||me.s-r.s<3.16||abs(me.x-r.x)>2.52||me.s-r.s>11;
     const distSq=i&&started&&!finished?camera.position.distanceToSquared(p.v):0;
     r.detail(distSq);
     r.body.scale.setScalar(i&&small?1-.49*min(1,small*4,(4.2-small)*6):1);
     const lift=max(0,r.lift-rise)+(i||quiet?0:.38*sin(hop*PI/hopTime));
     if(i){
       const bubble=bubbles[i-1];
       bubble.visible=!!r.bubble&&r.root.visible&&!finished&&!small;
       if(bubble.visible)bubble.position.copy(p.v).addScaledVector(p.up,1.43+lift)
     }
     const turn=i?started?clamp(p.bend*17+r.vx*.11,-1,1):0:lean;
     const rapid=quiet?0:min(1,(i?r.speed:speed)/38)*(1-coast);
     const hit=i?min(1,r.slow*3):min(1,spin*3);
     const rivalWon=finished&&i&&r.finish!=null&&me.finish!=null&&r.finish<me.finish;
     const win=quiet?0:finished?(rivalWon?sin(PI*clamp(finishTime/2.4,0,1))*.88:0):
       i?r.air&&r.i%2?sin(PI*min(r.air,1)):0:stunt?trickOut.cheer:held?0:sin(PI*clamp(cheer/.68,0,1));
     const steerAngle=!started&&!i&&!r.bike?-.217:-turn*(r.bike?.15:.237)+(i?r.carve:slide)*.49;
     r.pose(quiet?0:t,turn,rapid,rev,lift,i?(quiet?0:r.hit):shock,win,quiet?0:max(hit,r.hit),squat,r.load,steerAngle);
     // Two drivers glance towards one another on a close pass. Keep their
     // hands on the wheel and return their gaze to the road before the turn.
     const glance=closest&&(r===closest||r===me)?(me.x-closest.x)*(i?-1:1)*.18*min(1,4.9-near):0;
     r.glance+=(glance-r.glance)*(1-exp(-dt*9));
     r.head.rotation.y+=r.glance;
     if(finished&&!quiet&&!i){
       const nod=sin(PI*clamp((finishTime-.35)/.84,0,1));
       r.head.rotation.x-=(rank>3?.32:.16)*nod;
       if(rank>3)r.head.rotation.y+=.36*sin(PI*clamp((finishTime-.72)/1.35,0,1));
       else if(rank===1)r.head.rotation.z+=.09*sin(finishTime*8.2)*clamp(2.8-finishTime,0,1)
     }
     const acceleration=dt?(r.speed-r.lastSpeed)/dt:0;
     r.lastSpeed=r.speed;
     const braking=started&&!finished&&!watching&&(i?acceleration<-7.2:input.z<-.05);
     const load=quiet||lift||finished?0:clamp(acceleration*.00125,-.069,.047);
     r.load+=(load-r.load)*(1-exp(-dt*14));
     r.body.position.y=lift+(quiet?0:r.spring);
     r.body.rotation.y=-turn*(i?.22:.21)-(i?.256*r.carve:slide*(bike?.185:.337)*min(1,(hopTime-hop)*6))+(quiet?0:r.twist*.182);
     r.body.rotation.z=turn*(r.bike?-.45:.058)+(quiet?0:r.twist*.122);
     r.body.rotation.x=r.air?r.vy*.013:lift>.01?.117*sin(lift):0;
     r.body.rotation.x+=r.load;
     r.body.position.y+=max(0,r.load)*(r.bike?1.13:.93);
     if(i&&r.slow&&!quiet)r.body.rotation.y+=min(1,r.slow/.74)*PI*2;
     if(finished&&!quiet){
       if(!i&&rank===1&&finishTime<2.6){
         // Victory wheelie hop and celebration bounce for 1st place.
         const hopWave=max(0,sin(finishTime*6.4))*clamp((2.6-finishTime)/.8,0,1);
         r.body.rotation.x+=hopWave*(bike?.27:.11);
         r.body.position.y+=hopWave*(bike?.28:.12)
       }else if((!i&&rank<=3||rivalWon)&&finishTime<2.4){
         const joy=max(0,sin(finishTime*5.2+i))*clamp((2.4-finishTime)/.7,0,1);
         r.body.position.y+=joy*.07
       }
     }
     if(!i&&!quiet){
       r.body.rotation.x+=kick*(bike?.218:.068)-.055*shock+.02*rev;
       r.body.position.y+=kick*(bike?.25:.069);
       if(spin)r.body.rotation.y+=2*PI*spin/.714;
       if(stunt){
         r.body.rotation.y+=trickOut.spin;
         r.body.rotation.x+=trickOut.pitch;
         r.body.rotation.z+=trickOut.roll;
         r.body.position.y+=trickOut.lift
       }
     }
     for(let a=0;a<r.axles.length;a++){
       const {hub,r:radius,wheels}=r.axles[a];
       hub.rotation.x=-s/radius;
       for(let w=0;w<wheels.length;w++)wheels[w].rotation.x=hub.rotation.x
     }
     if(squat||launchPhase){
       const force=squat||max(0,1-clock/.33);
       r.axles[1].hub.rotation.x-=6*PI*(.54-countdown+clock)/.87;
       if(i){r.body.rotation.x+=force*(squat?-.058:r.bike?.176:.05);r.body.position.y+=force*(squat?0:r.bike?.18:.05)}
     }
     const day=clamp(max(tunnelStart-wrap(s),wrap(s)-tunnelEnd)*.23,0,1);
     if(!i)scene.userData.seaAir=1-day;
     const travel=r.contacts;
     roadTravel(travel,r.bike,s,lane,r.body.rotation.y,r.body.scale.x,lift,dt,length,pads);
     r.body.position.y+=travel.rise;
     if(!quiet){
       r.body.rotation.x+=travel.pitch;r.body.rotation.z+=travel.roll;
       r.head.rotation.x-=travel.vx*.038;
       r.head.rotation.z-=travel.vz*.051
     }
     r.ground(lift,sunlight,daylightAt(wrap(s),lane),braking,wrap(s)/length,lane,travel,quiet,dt,rapid,i?r.hit:shock);
     const left=wetUnder(r.tyres[0],p,s,lane),right=r.bike?left:wetUnder(r.tyres[1],p,s,lane);
     const wet=lift?0:(left+right)*.5;
     r.tread(started?r.speed:0,wet,started?dt:Infinity);
     if(wet&&dt&&!quiet&&!finished&&r.root.visible&&r.speed>11&&!lift&&abs(s-me.s)<52){
       spray.wake(r,p,left,right,t)
     }
     r.spray=wet;
     const onShoulder=!quiet&&started&&!finished&&!lift&&r.speed>9&&abs(r.x)>5.45&&abs(r.s-me.s)<42;
     const skid=!quiet&&started&&!finished&&!lift&&r.speed>11&&abs(r.s-me.s)<37&&
       (i?abs(r.vx)>4&&abs(p.bend)>.02:held||spin||input.z<-.25||
         abs(horizontal)>7.1&&abs(lean)>.42||abs(p.bend)*speed*speed>29);
     if(!i){
       if(skid&&dt)markTyres(r,p.up);
       else inking=false;
       const crowd=clamp(1-abs(s-length*Math.round(s/length)-9)/55,0,1);
       if(started&&!watching?.paused&&finishTime<3.1){
         const slipAudio=!finished&&lift===0?clamp((held?.32+.087*ready:0)+abs(horizontal)*.047+rail*1.34+(spin?.44:0),0,1):0;
         const shoulderAudio=!finished&&lift===0&&abs(r.x)>5.5?clamp((abs(r.x)-5.5)/.6,0,1):0;
         sound.drive({v:finished?speed*exp(-finishTime*1.71):speed,skid:slipAudio,tunnel:1-day,
           stand:crowd*(finished?min(1,3.1-finishTime):.57),
           air:min(1,lift*.53),rev:countdown?.36+.58*launch+.17*sin(t*19):0,boost:finished?0:kick,
           wet,bike,me,field:watching||finished?null:fleet,
           draftCharge:slipVisual.charge,shoulder:shoulderAudio,finalLap})
       }else sound.stop()
     }
     if(fire&&r.root.visible&&!finished){
       if(squat||launchPhase||skid){
         const strength=squat?.51+.32*squat:launchPhase?!i&&launch?1.23:.88:i?.48:spin?.98:held?.81:.51;
         rubber(r,-1,strength*(1-.44*wet),p.right);rubber(r,1,strength*(1-.44*wet),p.right)
       }
       if(onShoulder){
         const sideOut=Math.sign(r.x);
         kickShoulder(r,sideOut,wet,p.right,p.up);
         if(!skid)rubber(r,sideOut,.52*(1-.3*wet),p.right,true)
       }
     }
     if(r.bike)r.axles[0].hub.rotation.y=steerAngle;
     else for(let w=0;w<r.axles[0].wheels.length;w++){
       const wheel=r.axles[0].wheels[w];
       wheel.rotation.y=steerAngle*(1-.13*Math.sign(wheel.position.x*steerAngle))
     }
     if(!started&&!i){r.head.rotation.y=.39+(quiet?0:sin(t*2)*.113);r.head.rotation.z=quiet?0:sin(t*1.5)*.06}
     // Hide idle exhaust plumes on distant rivals to cut mobile fragment load during 6-kart packs.
     const victoryJets=!i&&finished&&rank===1&&finishTime<2.4&&!quiet;
     const showJets=victoryJets||(started&&!finished&&(!i||r.burst>0||r.charge>.44||distSq<1764));
     for(let side=0;side<r.jets.length;side++){
       const {jet,pulse,hot,z}=r.jets[side];
       jet.visible=showJets;
       if(!showJets)continue;
       pulse.value=quiet?0:t+side*.91+i*1.283;
       const bf=i?0:sparkData.backfire;
       const sweet=!i&&countdown>0?sweetSpot.glow:0;
       hot.value=victoryJets?.75:max(bf,sweet*(sweetSpot.inWindow||sweetSpot.primed?1.05:.25),!i&&tierFlash>0?tierFlash*3:0);
       jet.scale.y=victoryJets?.65+.45*abs(sin(t*18+side)):
         countdown?(!i&&sweetSpot.primed?.88+.25*abs(rev):!i&&sweetSpot.inWindow?.45+.42*abs(rev):.15+.51*abs(rev)):
         i?r.burst?1.39:r.charge>.44?.72:.24:
         boost||auto||slipState.draft?1.86+.2*sin(t*24)+bf*.85:
         drift>.3?.7+.28*ready:.02+speed*.006;
       if(!quiet)jet.scale.y*=1+.065*sin(t*42+side*3.32+i);
       jet.material.opacity=clamp(jet.scale.y*.41+hot.value*.22,.11,.88);
       jet.position.z=z+jet.scale.y*.5;
       const jetHex=victoryJets?(side%2?0x5effcb:0xffdd42):
         !i&&countdown>0?sweetSpot.colour:
         !i&&backfire>0?backfireColour:
         !i&&slipState.draft>0?0x5ef6ff:
         i&&r.charge>.44?(r.charge>.85?0xff9828:0x49caff):
         !i&&colour?colour:!i&&flash?0x39ffd7:0xffc33d;
       jet.material.color.set(jetHex)
     }
   }
   const frame=playerFrame;
   spray.update(t,!quiet&&!finished&&started);
   smoke.visible=!quiet;
   if(!quiet){dissipate(dt);updateGrit(dt)}
   else shoulderGrit.visible=false;
   sparks.visible=rail>0&&!quiet&&!finished&&!flight;
   if(sparks.visible){
     // The spray starts at the wall instead of rotating with the driver.
     const side=railSide,contact=roadAt(me.s-.29,7.36*side,.49,sparkFrame);
     for(let j=0;j<sparks.count;j++){
       const age=(clock*5.4+j*.382)%1;
       const travel=age*(.74+.12*speed)*(.77+.23*sin(j*9));
       fleck.position.copy(contact.v).addScaledVector(contact.f,-travel)
         .addScaledVector(contact.right,-side*age*(.25+.94*abs(cos(j*3.4))))
         .addScaledVector(contact.up,age*(.48+sin(j*1.5))-.56*age*age);
       fleck.quaternion.copy(contact.rot);
       fleck.rotateY(-side*.24);fleck.rotateX(.15*age-.21*sin(j*1.5));
       fleck.scale.set(.033,.027,.251).multiplyScalar((1-age)*(.73+railStrength)*min(1,rail*10));
       fleck.updateMatrix();sparks.setMatrixAt(j,fleck.matrix)
     }
     sparks.instanceMatrix.needsUpdate=true
   }
   ribbons.visible=finished&&!quiet&&rank<=3&&finishTime<3.7;
   if(ribbons.visible){
     for(let j=0;j<ribbons.count;j++){
       const side=j%2?1:-1,k=finishTime-.65*(j%17)/17;
       const x=side*(6.58-k*(1.4+2.7*abs(sin(j*1.62))))+sin(k*7+j)*.28;
       const y=k<0?-10:1+k*(7+sin(j*7.8)*2.1)-k*k*2.79;
       fleck.position.copy(podium.v).addScaledVector(podium.right,x).addScaledVector(podium.up,y).addScaledVector(podium.f,sin(j*2.11)*6.8+2*k);
       fleck.rotation.set(j+k*4,k*7,j-k*3);
       fleck.scale.setScalar(clamp(y,0,1)*min(1,camera.position.distanceTo(fleck.position)*.35));fleck.updateMatrix();
       ribbons.setMatrixAt(j,fleck.matrix)
     }
     ribbons.instanceMatrix.needsUpdate=true
   }
   for(let i=0;i<sweets.length;i++){
     const a=sweets[i];
     a.g.visible=a.life>0&&!finished;
     if(a.g.visible&&!quiet)a.g.scale.set(1,1+.26*sin(t*8),1).multiplyScalar(min(1,a.life*3))
   }
   burst=max(0,burst-dt);shards.visible=burst>0&&!quiet;
   if(shards.visible){
     const age=1-burst/.43;
     for(let i=0;i<shards.count;i++){
       const a=i*2.4,b=age*(2.1+sin(i*7.92));
       fleck.position.set(sin(a)*b,age*(4+cos(i)*2)-4*age*age,cos(a)*b);
       fleck.rotation.set(a,age*7,i);fleck.scale.set(.162,.32,.077).multiplyScalar(1-age);fleck.updateMatrix();
       shards.setMatrixAt(i,fleck.matrix);shards.setColorAt(i,tint.set(sparkColour?(i%3?sparkColour:cream):lootColours[i%5]));
     }
     shards.instanceMatrix.needsUpdate=shards.instanceColor.needsUpdate=true
   }
   const lap=max(0,floor(me.s/length));
   for(let i=0;i<prizes.length;i++){
     const p=prizes[i],gap=wrap(p.s-me.s+10)-10;
     p.g.visible=!watching&&!roaming&&p.lap!==lap&&gap<180;
     if(p.g.visible&&!quiet){p.box.rotation.y=t*1.93;p.g.position.y=p.y+.19*sin(t*2+p.x)}
   }
   lightMarkers();
   const exhaustHeat=finished||air>.4?0:
     countdown>0?sweetSpot.glow*(sweetSpot.inWindow||sweetSpot.primed?1.05:.3):
     boost||auto||slipState.draft||backfire>0?1+sparkData.backfire*.5:
     ready?.46+.2*ready:.0;
   roadLight(me.x,wrap(me.s),started&&!finished&&input.z<-.05?1:0,exhaustHeat,me.jets[0].jet.material.color,signal);
   shield.visible=!!grip&&!finished;
   if(shield.visible)shield.position.copy(frame.v).addScaledVector(frame.up,1.44+air);
   bee.visible=!!(beeTarget||pursuit)&&!finished;
   if(bee.visible){
     const wingBeat=quiet?0:sin(53*t);
     for(let i=0;i<wings.length;i++)wings[i].rotation.z=.55+.58*wingBeat;
     const offset=quiet?0:sin(t*5.6),high=quiet?0:sin(t*11);
     const p=pursuit?roadAt(me.s-1.2-pursuit,me.x+(me.x>0?-1:1)*(1.32+.39*offset),1.71+.17*high,beeFrame):roadAt(beeS,beeX,2.45+.34*high,beeFrame);
     bee.position.copy(p.v);bee.quaternion.copy(p.rot);bee.rotateZ(offset*.26)
   }
   drops.visible=small>3.05&&!quiet&&!finished;
   if(drops.visible){
     drops.count=0;
     for(let i=1;i<fleet.length;i++){
       const r=fleet[i];
       if(!r.root.visible||abs(r.s-me.s)>48)continue;
       for(let j=0;j<18;j++){
         const phase=(clock*2.4+j*.623+i*.14)%1;
         fleck.position.set(sin(j*5.19)*1.14,3.6-3.51*phase,cos(j*4.13)+phase*1.72)
           .applyQuaternion(r.root.quaternion).add(r.root.position);
         fleck.quaternion.copy(r.root.quaternion);fleck.rotateX(-.4);
         fleck.scale.set(.057,.29,.057).multiplyScalar(min(1,(small-3.05)*4,(4.2-small)*7));
         fleck.updateMatrix();drops.setMatrixAt(drops.count++,fleck.matrix)
       }
     }
     drops.instanceMatrix.needsUpdate=true
   }
   // Visible slipstream wind streaks: peel off a rival's wake, tighten on charge, burst cyan on snap.
   windStreaks.visible=!quiet&&!!speedFX&&!finished&&!watching&&slipVisual.visible;
   if(windStreaks.visible){
     const building=draftTarget&&slipVisual.charge>.1&&slipVisual.active<=0;
     const count=min(windStreaks.count,10+floor(18*slipVisual.intensity));
     if(building){
       roadAt(draftTarget.s-1.2,draftTarget.x,draftTarget.lift+.72,streakFrom);
       roadAt(me.s+.4,me.x,air+.66,streakTo)
     }else{
       roadAt(me.s+5.2,me.x,air+.88,streakFrom);
       roadAt(me.s-3.6,me.x,air+.58,streakTo)
     }
     for(let i=0;i<count;i++){
       const rate=building?2.6+2.2*slipVisual.charge:4.8+2.4*slipVisual.snap;
       const q=(clock*rate+i*.371)%1;
       const side=i%2?1:-1,angle=i*2.399+clock*5.5;
       const spread=building?(1.15-.65*q*slipVisual.tight):(.85+.85*q+.55*slipVisual.snap);
       const liftOff=building?(.28*sin(angle)*(1-.4*q)):(.34*sin(angle)+.24);
       fleck.position.lerpVectors(streakFrom.v,streakTo.v,q)
         .addScaledVector(streakTo.right,side*spread*(.45+.55*abs(cos(angle))))
         .addScaledVector(streakTo.up,liftOff);
       fleck.quaternion.slerpQuaternions(streakFrom.rot,streakTo.rot,q);
       fleck.rotateX(PI*.5);
       const fade=sin(PI*q)*slipVisual.intensity;
       const len=(building?.95+1.35*slipVisual.charge:1.6+1.1*slipVisual.snap)*(.65+.35*abs(sin(i*7.1)));
       fleck.scale.set(.55+slipVisual.intensity*.55,len*fade,1);
       fleck.updateMatrix();
       windStreaks.setMatrixAt(i,fleck.matrix);
       windStreaks.setColorAt(i,tint.set(i%3===0?0xffffff:slipVisual.colour).multiplyScalar((1.15+1.1*slipVisual.intensity)*fade))
     }
     windStreaks.count=count;
     windStreaks.instanceMatrix.needsUpdate=windStreaks.instanceColor.needsUpdate=true
   }
   const sliding=drift>.08;
   const boosting=boost>0||auto>0||slipState.draft>0||backfire>0;
   trail.visible=!quiet&&!!speedFX&&!finished&&(sliding||boosting);
   if(trail.visible){
     // Crisp wheel-spark escalation (Blue MT -> Orange SMT -> Magenta UMT)
     // plus twin-pipe exhaust backfire embers on boost release.
     const sparkN=sliding?min(48,sparkData.count):0;
     const exhaustN=boosting?min(trail.count-sparkN,backfire>0?28:32):0;
     const reach=sliding?2.4+.75*sparkData.level:4.4+sparkData.backfire*1.6;
     const head=roadAt(me.s-1,me.x,air+.1,trailHeadFrame);
     const tail=roadAt(me.s-1-reach,me.x,air+.1,trailTailFrame);
     const flashBoost=1+tierFlash*2.4;
     let idx=0;
     for(let i=0;i<sparkN;i++){
       const q=(clock*(4.6+.8*sparkData.level+.69*cos(2.12*i))+i*.378)%1;
       const side=i%2?1:-1,outer=slide&&side===-slide?1.25:.85;
       const wheel=me.tyres[i%2],variation=sin(17.35*i);
       fleck.position.copy(wheel).addScaledVector(head.up,.055+air)
         .addScaledVector(head.right,side*(bike?.13:.26)).addScaledVector(me.direction,.24);
       fleck.position.addScaledVector(head.f,-reach*q)
         .addScaledVector(head.right,q*(side*(sparkData.spread*outer+.28*variation)-horizontal*.07))
         .addScaledVector(head.up,q*((.52+.24*sparkData.level)+.46*sin(i*14.1)-.58*q));
       fleck.quaternion.slerpQuaternions(head.rot,tail.rot,q);
       fleck.rotateY(side*(.12+.09*variation)-horizontal*.018);
       fleck.rotateX(-.16+.21*q-.11*sin(i*14.1));
       const r=sparkData.size*flashBoost*(1-.42*q);
       fleck.scale.set(r,r,sparkData.length*flashBoost*(1-q));fleck.updateMatrix();
       const hue=i%3===0?sparkData.coreColour:sparkData.colour;
       trail.setMatrixAt(idx,fleck.matrix);
       trail.setColorAt(idx++,tint.set(hue).multiplyScalar((1.65+sparkData.intensity*1.25+variation*.35)*flashBoost*(1-q)))
     }
     for(let i=0;i<exhaustN;i++){
       const isBackfire=backfire>0&&i<16;
       const q=(clock*(isBackfire?6.8:4.4+.69*cos(2.12*i))+i*.319)%1,side=i%2?1:-1;
       const wheel=me.tyres[i%2],variation=sin(17.35*i);
       fleck.position.copy(wheel).addScaledVector(head.up,.064+air)
         .addScaledVector(me.direction,bike?.39:.674)
         .addScaledVector(head.right,side*(bike?.283:-.53))
         .addScaledVector(head.up,bike?.69:.388);
       fleck.position.addScaledVector(head.f,-(isBackfire?3.1:4.2)*q)
         .addScaledVector(head.right,q*(side*((isBackfire?.26:.36)+.26*variation)-horizontal*.065))
         .addScaledVector(head.up,q*(.18+.36*sin(i*14.1)-.42*q));
       fleck.quaternion.slerpQuaternions(head.rot,tail.rot,q);
       fleck.rotateY(side*(.08+.07*variation)-horizontal*.016);
       fleck.rotateX(.18*q-.1*sin(i*14.1));
       const r=(isBackfire?.048+.015*backfireTier:.028)*(1-.44*q);
       fleck.scale.set(r,r,(isBackfire?.72+.16*backfireTier:.58)*(1-q));fleck.updateMatrix();
       const paint=isBackfire?(i%3===0?0xffffff:backfireColour):
         slipState.draft>0?0x5ef6ff:
         colour||(flash?0x39ffd7:i%4?0xff8022:0xffda96);
       trail.setMatrixAt(idx,fleck.matrix);
       trail.setColorAt(idx++,tint.set(paint).multiplyScalar((isBackfire?3.4:2.2+variation)*(1-q)))
     }
     trail.count=idx;
     trail.instanceMatrix.needsUpdate=trail.instanceColor.needsUpdate=true
   }
   const narrow=camera.aspect<.81;
   const fast=speedFX*min(1,speed/46)*(1-coast);
   const showcase=preview*preview*(3-2*preview);
   const fov=(narrow?71:55)-(narrow?4:8)*showcase+fast*11+speedFX*(kick*3.9+fovPunch)-coast*6;
   if(camera.fov!==fov||camera.far!==800){camera.fov=fov;camera.near=.075;camera.far=800;camera.updateProjectionMatrix()}
   if(!started){lineup(frame,narrow);return}
   // Let the kart move across the frame before its chase rig catches up.
   camLane+=(me.x-camLane)*(1-exp(-dt*(held?6.6:10.6)));
   bank+=(clamp(-frame.bend*1.21-lean*.036,-.067,.067)-bank)*(1-exp(-dt*6));
   const offset=(camLane*.956-me.x)*amount;
   const punchBack=speedFX*fovPunch*.065;
   const behind=roadAt(me.s-(narrow?(bike?7.94:8.42):6.48)-fast*.32-punchBack,
     clamp(me.x+offset,-6.1,6.1),3.42-fast*.59+air*.62-impact*.18*impacts,camBehindFrame);
   const look=roadAt(me.s+8.6+fast*3.7,me.x*.86+lean*.74*amount,1.25+air*.67,camLookFrame);
   camera.position.copy(behind.v);
   camera.up.copy(frame.up).lerp(UP,1-.46*amount).normalize();
   if(coast){
     const a=(me.x<0?1:-1)*coast*2.73;
     camera.position.copy(frame.v).addScaledVector(frame.right,7.7*sin(a)).addScaledVector(frame.f,-8.4*cos(a)).addScaledVector(frame.up,3.93-1.57*coast);
     // The small portrait results sit below the driver. The taller
     // portrait has its split times above the driver's shoulders.
     const room=narrow?(api.root.clientHeight<686?-.68:1.62):0;
     scratchAim.copy(frame.v).addScaledVector(frame.up,1.38+coast*room);
     camera.lookAt(scratchAim);
   }else{
     camera.lookAt(look.v);camera.rotateZ(bank*amount);
     // The road can drop away under the camera just as the front wheels
     // crest a rise. Keep the seat in frame without snapping to the horizon.
     driverAnchor.copy(frame.v).addScaledVector(frame.up,air+1.12).sub(camera.position)
       .applyQuaternion(inverseView.copy(camera.quaternion).invert());
     const span=-driverAnchor.z*Math.tan(fov*PI/360);
     const y=driverAnchor.y/span,x=driverAnchor.x/(span*camera.aspect);
     camera.rotateX(Math.atan2((y-clamp(y,-.34,-.09))*span,-driverAnchor.z));
     const limit=narrow?.22:.19;
     camera.rotateY(-Math.atan2((x-clamp(x,-limit,limit))*span*camera.aspect,-driverAnchor.z))
   }
   if(roaming){
     if(speed<4&&input.z<=0){
       pan=clamp(pan+input.lookX*.006,-PI,PI);
       tilt=clamp(tilt+input.lookY*.01,-1.4,3.7)
     }else{
       // Return at a bounded rate from a reverse view.
       pan=quiet||!amount?0:pan-clamp(pan*(1-exp(-dt*8)),-dt*5.9,dt*5.9);
       tilt=quiet||!amount?0:tilt*exp(-dt*6)
     }
     // Rise above the rail if the driver parked alongside it.
     const mix=clamp(abs(pan)*1.21+abs(tilt)*.64,0,1);
     if(mix>.0001){
       const arm=narrow?7.94:6.48,s=me.s-arm*cos(pan),d=wrap(s);
       const vault=clamp(min(d-tunnelStart+10,tunnelEnd+10-d)/8,0,1);
       const limit=7.02+(1-vault)*max(0,abs(me.x)+3.36-7.02);
       const side=clamp(me.x+sin(pan)*arm,-limit,limit);
       // Trade lost horizontal distance for height, keeping both wheels in
       // the portrait frame. Leave room under the curved tunnel ceiling.
       const rise=Math.sqrt((1.75+tilt)**2+max(0,(sin(pan)*arm)**2-(side-me.x)**2)*.77);
       const roof=10-vault*(7.21-4.85*Math.sqrt(max(0,1-(side/7.84)**2)));
       const eye=roadAt(s,side,min(roof,1.33+rise),camEyeFrame);
       camera.position.lerp(eye.v,mix);
       camera.up.lerp(UP,mix);
       scratchAim.copy(frame.v).addScaledVector(frame.up,1.33);
       camera.lookAt(look.v.lerp(scratchAim,mix));
       // The wall and ceiling can limit camera travel on the same side.
       if(narrow&&vault){
         const range=camera.position.distanceTo(scratchAim);
         const halfAngle=Math.atan2(2.25,range*camera.aspect)*360/PI;
         camera.fov+=mix*vault*clamp(halfAngle-fov,0,32);
         camera.updateProjectionMatrix()
       }
     }
   }
   if(finished&&!quiet&&rank<=3){
     const lift=sin(PI*.5*clamp((finishTime-.48)/.49,0,1))*clamp((2.8-finishTime)/.66,0,1);
     const lookMix=amount*clamp((finishTime-.68)/.54,0,1)*clamp((3.65-finishTime)/.77,0,1);
     me.salute(camera.position,lookMix,lift*(rank===1?1:.63),finishTime*(rank===1?.32:.23))
   }
   if(showcase>0){
     scratchEnd.copy(camera.position);scratchCamQ.copy(camera.quaternion);
     lineup(frame,narrow);camera.position.lerp(scratchEnd,1-showcase);camera.quaternion.slerp(scratchCamQ,1-showcase)
   }
   // Give the driver instructions while there's still time to act. A
   // result from an item behind the camera has lower priority.
   let status='';
   if(!finished&&!watching){
     if(countdown)status=launch?(launchGrade==='perfect'?'Perfect launch!':'Ready!'):sweetSpot.inWindow?(api.mobile()?'Tap Drift now!':'Hit Space now!'):(api.mobile()?'Drift on 1':'Space on 1');
     else if(spin)status='Spun out';
     else if(trick)status=airWasExpress?'Gold ramp trick':bike?'Wheelie 360':'360 trick';
     else if(flight)status=api.mobile()?'Tap Drift':'Tap Space';
     else if(input.brake)status=reverse?'Reverse':'Braking';
     else if(ready)status='Release '+turboName[ready];
     else if(turboTime)status=turboName[turbo];
     else if(auto)status='Autopilot '+Math.ceil(auto)+' s';
     else if(flash)status='Hoop boost'+(chain>1?' x'+chain:'');
     else if(clock<until)status=callout;
     else if(small)status='Tiny rivals '+Math.ceil(small)+' s';
     else if(grip)status='Bubble '+Math.ceil(grip)+' s';
     else if(boost)status='Turbo';
     else if(slipState.draft)status='Slipstream boost';
     else if(slipState.slip>.26)status='Drafting'
   }
   const slot=finished?-1:item;
   if(lastStep){
     hudPayload.dt=dt;
     hudPayload.rank=place[rank-1];hudPayload.time=clock;hudPayload.lapNumber=checkpoint>=4?2:1;
     hudPayload.speed=finished?0:speed||reverse;hudPayload.drift=drift;
     hudPayload.colour=countdown>0?sweetSpot.colour:slipState.draft>0?0x5ef6ff:colour;
     hudPayload.effectText=status;hudPayload.slot=slot;hudPayload.rolling=roll;
     hudPayload.count=countdown;hudPayload.startSignal=startSignal;hudPayload.sweetSpot=sweetSpot;
     hudPayload.fleet=fleet;hudPayload.waypoint=waypoint;hudPayload.finished=finished;
     hudPayload.ghost=ghost;hudPayload.laps=laps;hudPayload.splitFlash=splitFlash;
     hudPayload.hits=hits;hudPayload.best=best;hudPayload.winTime=winTime;hudPayload.watching=watching;
     display.update(hudPayload)
   }
   if(waypoint&&hypot(frame.v.x-waypoint.x,frame.v.z-waypoint.z)<8)waypoint=null;
   tape.update(dt,t,frame.v.x,frame.v.y,frame.v.z,Math.atan2(-frame.f.x,-frame.f.z));
   if(!watching&&(started||roaming))tape.driveCheck(me.s,me.x)
 }
 function chart(){
   const p=road(me.s,me.x),points=[['Starting grid',0],['The tunnel',.218],['Marina jump',.58],['The hairpin',.84]].map(([name,k])=>{
     const v=road(length*k).v;return {name,x:v.x,z:v.z,icon:'race'}
   });
   return {x:p.v.x,y:p.v.y,z:p.v.z,yaw:Math.atan2(-p.f.x,-p.f.z),speed:Math.round(speed*3.6),points,route:samples}
 }
 function items(){
   if(roaming)return [{model:me.root,id:'grid',icon:'race',name:riders[driver].name+'’s '+(bike?'bike':'kart'),action:'Back to grid',description:'Take the harbour road on your own. Stop and drag to look around. Start a race to earn a stamp.'}];
   if(watching)return [{model:me.root,id:'grid',icon:'race',name:'Best lap',action:'Back to grid',description:'You’re watching '+riders[me.i].name+'’s '+(bike?'bike':'kart')+' on your fastest lap.'}];
   if(finished)return [{model:me.root,id:'replay',icon:'race',name:'Race again',action:'Choose a driver',description:'Return to the starting grid. Your best time stays saved.'}];
   const current={model:me.root,id:'ride',icon:'race',name:riders[driver].name+'’s '+(bike?'bike':'kart'),description:bike?'The bike accelerates faster and takes tighter turns.':'The kart loses less speed when you clip the rail.',active:item<0};
   if(!started)return [{...current,active:false,action:bike?'Switch to kart':'Switch to bike'},
     ...riders.map((_,j)=>{
       const i=(j+keith)%riders.length,r=riders[i];
       return {id:'driver'+i,name:r.name,icon:'race',paint:'#'+r.paint.toString(16).padStart(6,'0'),
         model:garage(i,bike).root,description:r.kind+' · '+(i===driver?'On the grid.':'Switch drivers and keep your current ride.'),active:i===driver,action:'Select driver'}
     })];
   const box=item<0||roll?{name:roll?'Shuffling':'Power-up box',icon:'stash',locked:true,description:roll?'The box is picking your power-up.':'Drive through a floating cube to get a power-up.'}:power[item];
   return [current,...power.map((v,i)=>i===item&&!roll?{...box,id:'item',art:display.art[i],active:true}:
     {...v,id:'power'+i,art:display.art[i],locked:true})]
 }
 function equip(id){
   if(id.startsWith('driver')&&!started)choose(+id.slice(6));
   if(id==='grid'&&(watching||roaming))reset();
   if(id==='ride')action('switch');
   if(id==='item'||id==='replay')action('use')
 }
 const tape=mountKeepsake(T,scene,api,'circuit',{position:road(length*.260,5.20,.90).v,driveLength:length,isPaused:()=>!!watching});
 reset();
 return {update,action,chart,items,equip,recover,atmosphere:setAtmosphere,get resultsReady(){return finished&&!watching&&finishTime>4},
   get resting(){return waiting>4},salute:(...args)=>me.salute(...args),preview(on){me.root.visible=!on},get portrait(){return me.root},get portraitName(){return riders[driver].name},get timing(){return {started,finished,roaming,watching:!!watching,lap:checkpoint>=4?2:1,rank:place[rank-1],clock,best}},waypoint:target=>waypoint=target,get motorSpeed(){return started&&!finished&&!watching?.paused?speed:null},get speed(){return speed},dispose(){tape.dispose();sound.stop();hud.remove();selector.remove();camera.up.set(0,1,0)}}
}

function formatTime(ms){
 const pad=n=>String(Math.floor(n)).padStart(2,'0'),cs=Math.round(ms/10);
 return pad(cs/6000)+':'+pad(cs/100%60)+'.'+pad(cs%100)
}

// Race overlay is separate from the site controls and the paper field guide.
function raceDisplay(api,route,power,use,watch,reset){
 const hud=document.createElement('section');hud.id='racehud';hud.hidden=true;
 hud.innerHTML=`<style>
 #racehud{position:absolute;inset:0;--edge:#171928;--gold:#ffcf37;--ice:#30d9f6;--hi:calc(var(--top) + 66px);--lo:calc(var(--low) + 58px);--s:clamp(54px,min(8.6cqw,13cqh),108px);color:#fffdeb;font:italic 1000 16px/1 "Arial Black","Avenir Next",Arial,sans-serif;font-variant-numeric:tabular-nums;text-transform:uppercase}
 #racehud .podium,#racehud .timing,#racehud .gearbox,#racehud canvas,#racehud .drop{position:absolute;filter:drop-shadow(1px 3px 2px #04082072)}
 #racehud .podium{left:var(--pad);bottom:var(--lo);transform:rotate(-4deg)}
 #racehud .place,#racehud .drop{font-size:var(--s);display:block;color:var(--gold);letter-spacing:-.08em;-webkit-text-stroke:.106em var(--edge);paint-order:stroke fill;text-shadow:0 .046em 0 #ef7317,.034em .084em 0 var(--edge)}
 #racehud .place{font-size:calc(var(--s)*1.11);padding-right:.1em}
 #racehud .place sup{vertical-align:top;display:inline-block;margin-top:.32em;padding-right:.1em;font-size:.45em;letter-spacing:-.06em;-webkit-text-stroke:.183em var(--edge);text-shadow:0 .063em 0 #ef7317}
 #racehud .velocity,#racehud .chron,#racehud .lap,#racehud .effect,#racehud .itemname{background:var(--edge);border:2px solid #fff6df;box-shadow:0 3px 0 #171928;transform:skewX(-10deg);border-radius:5px}
 #racehud .velocity{display:flex;align-items:center;justify-content:center;padding:3px 9px 4px;font-size:clamp(18px,2.5cqw,31px);gap:6px;margin-top:3px}
 #racehud .velocity small{font-size:.54em;color:#ffdf69}
 #racehud .drift{display:flex;margin:6px 0 0;gap:3px;transform:skewX(-12deg)}
 #racehud .drift i{flex:1;height:7px;background:#121322c4;box-shadow:0 0 0 1px var(--edge);border-radius:1px}
 #racehud .drift .lit{background:var(--charge);box-shadow:0 0 0 1px #1c1826,0 0 8px var(--charge)}
 #racehud .effect{position:absolute;left:0;bottom:100%;padding:4px 9px;background:var(--charge);color:#161625;white-space:nowrap;border-color:#151620;font-size:clamp(11px,1.36cqw,17px)}
 #racehud .timing{right:var(--pad);top:var(--hi);display:flex;flex-direction:column;align-items:flex-end;gap:7px}
 #racehud .chron,#racehud .lap{display:flex;align-items:center;gap:7px;padding:4px 9px}
 #racehud .chron{font-size:clamp(15px,2.19cqw,28px)}
 #racehud .chron svg{width:1em;height:1em;overflow:visible}
 #racehud .lap{font-size:clamp(14px,1.91cqw,25px);color:#ffe05c}
 #racehud .lap b{font-size:1.16em;color:white}
 #racehud .lap i{display:inline-block;width:1.39em;height:1em;border:1px solid #fff8e4;background:repeating-conic-gradient(#171827 0 25%,#fff8e4 0 50%) 0 0/ .6em .6em}
 #racehud .gap{display:flex;align-items:center;gap:4px;font-size:clamp(11px,1.44cqw,16px);padding:5px 8px;background:var(--edge);border-bottom:2px solid;transform:skew(-8deg);color:#ffd16b}
 #racehud .gap[data-ahead=true]{color:#70ffcf}
 #racehud .gap[data-split=true]{border:2px solid currentColor;box-shadow:0 0 12px #00000066,0 3px 0 #171928}
 #racehud .gap .tag{font-style:normal;font-size:.78em;opacity:.86;letter-spacing:.03em}
 #racehud .gap svg{width:1em;height:1em;flex:none}
 #racehud .revbar{pointer-events:none;position:absolute;top:calc(29% + clamp(42px,8cqh,86px));left:50%;translate:-50% 0;width:clamp(124px,24cqw,208px);height:10px;background:#151624eb;border:2px solid #fff6df;border-radius:99px;transform:skewX(-12deg);overflow:hidden;box-shadow:0 3px 0 #171928}
 #racehud .revbar .zone{position:absolute;right:0;top:0;bottom:0;width:33.4%;background:#ffbc2855;border-left:2px solid #ffdd64}
 #racehud .revbar[data-sweet=true] .zone{background:#ffbc28b8;box-shadow:0 0 12px #ffbc28}
 #racehud .revbar[data-primed=true]{border-color:#64ffc8;box-shadow:0 0 14px #64ffc888,0 3px 0 #171928}
 #racehud .revbar[data-primed=true] .zone{background:#64ffc8cc;border-left-color:#fff}
 #racehud .revbar .needle{position:absolute;inset:0;transform-origin:0 50%;transform:scaleX(0);background:linear-gradient(90deg,#ff6a2b,#ffcf37)}
 #racehud .revbar[data-primed=true] .needle{background:linear-gradient(90deg,#ffcf37,#64ffc8)}
 #racehud .drop.sweet{color:#ffcf37;filter:drop-shadow(0 0 14px #ffbc28aa)}
 #racehud .drop.primed{color:#64ffc8;filter:drop-shadow(0 0 16px #64ffc8aa)}
 #racehud .summary{position:absolute;right:var(--pad);top:var(--hi);padding:9px 13px;background:var(--edge);border-top:5px solid var(--gold);box-shadow:0 4px 0 #17192888;font-size:clamp(12px,1.5cqw,21px);border-radius:4px;transform:rotate(2deg)}
 #racehud .summary b{display:block;font-size:1.34em;color:var(--gold)}
 #racehud .summary span{display:flex;align-items:center;justify-content:space-between;gap:.9em;margin-top:6px}
 #racehud .summary strong{color:#8affeb}
 #racehud .summary .watch,#racehud .backgrid{width:100%;margin-top:10px;min-height:41px;border-radius:3px;font-size:clamp(13px,1.2cqw,16px)}
 #racehud .backgrid{display:none;position:absolute;width:auto;left:50%;bottom:var(--low);translate:-50% 0;padding:0 14px;background:#171928;color:#fff7e3}
 #racehud.watching .backgrid{display:inline-flex}
 #racehud.roaming :is(.place,.gearbox,.timing){display:none}
 #stage[data-place=circuit]:has(#garage:not([hidden]),#racehud.roaming) #interact{top:calc(var(--top) + 49px);bottom:auto;background:#191824ec;color:#fff3d8;transform:none;box-shadow:none;border-radius:4px;min-height:44px}
 #stage[data-place=circuit]:has(#racehud.roaming) #interact span{font:13px var(--mono);text-transform:none}
 @container(max-width:650px) and (min-height:471px){
   #stage[data-place=circuit]:has(#garage:not([hidden])) #interact{left:calc(50% + 20px);right:auto;top:auto;bottom:var(--low);translate:-50% 0}
 }
 #racehud.watching :is(.place,.drift,.gearbox,.effect,.lap,.drop,.gap,.revbar){display:none}
 #racehud .replaylabel{display:none}
 #racehud.watching .replaylabel{display:block;font-size:clamp(12px,1.6cqw,18px);background:#142137;color:#86ffee;padding:6px 9px}
 #racehud.watching .chron{border-color:#86ffee}
 #racehud.watching .velocity,#racehud.watching canvas{bottom:calc(var(--low) + 60px)}
 @container(max-width:680px){
   #racehud .backgrid{left:var(--pad);translate:0 0}
   #racehud.watching .podium,#racehud.watching canvas{bottom:calc(var(--low) + 52px)}
 }
 #racehud .summary .total{border-top:1px solid #fff7dc88;padding-top:6px;color:#ffda62}
 #racehud.done :is(.effect,.velocity,.drift,.gearbox,canvas,.timing,.revbar),#stage:has(#racehud.done:not([hidden])) #keys{display:none}
 @container(max-width:660px){
   #stage[data-place=circuit]:has(#racehud:not([hidden])) #toast{top:calc(var(--top) + 189px);left:50%;max-width:77%}
   #stage[data-place=circuit]:has(#racehud.done) #toast{display:none}
   #racehud .summary{font-size:11px;top:calc(var(--top) + 60px);padding:7px 9px}
 }
 #racehud canvas{width:clamp(105px,min(18cqw,28cqh),220px);height:auto;right:var(--pad);bottom:var(--lo)}
 #racehud .gearbox{left:var(--pad);top:var(--hi);display:grid;justify-items:center;gap:0;background:none;text-align:center;transform:rotate(-6deg);color:#fff}
 #racehud .gearbox:disabled{pointer-events:none}
 #racehud .medal{display:grid;place-items:center;width:var(--s);height:var(--s);border-radius:20%;border:4px solid #18152a;box-shadow:inset 0 0 0 3px #fff5d4,0 4px 0 #18152a;background:repeating-linear-gradient(-48deg,#192139 0 6px,#23314d 6px 12px)}
 #racehud .medal svg{display:block;width:90%;height:90%;filter:drop-shadow(1px 2px 0 #111327)}
 #racehud .gearbox[data-live=true] .medal{background:radial-gradient(circle at 44% 35%,#ffc43d,#f95722);box-shadow:inset 0 0 0 3px #fff397,0 4px 0 #18152a}
 #racehud .itemname{font:italic 1000 clamp(10px,1.31cqw,16px)/1 Arial,sans-serif;text-transform:uppercase;padding:4px 8px 5px;margin-top:-2px;border-width:1px;color:var(--gold)}
 #racehud .drop{position:absolute;top:29%;left:50%;translate:-50% -50%;font-size:clamp(69px,min(16cqw,23cqh),190px);transform:rotate(-6deg);letter-spacing:-.046em}
 #stage[data-place=circuit] #subtitles{font:italic 800 clamp(13px,1.8cqw,20px)/1.25 Arial,sans-serif;max-width:100%;padding:6px 12px;border-radius:3px;background:#171928ef;text-shadow:none}
 #stage[data-place=circuit] #subtitles b{position:absolute;clip-path:inset(100%)}
 #stage:has(#racehud .drop.go) #subtitles{opacity:0}
 #stage[data-place=circuit] #playing #conversation{top:auto;bottom:calc(var(--low) + 14px)!important}
 @container(max-width:640px){
   #stage:has(#racehud.done) #playing #conversation{bottom:calc(var(--low) + 68px)!important}
   #stage:has(#racehud:not(.done,[hidden])) #playing #conversation{top:calc(var(--top) + 94px);bottom:auto!important;left:calc(50% - 24px);width:calc(100% - 216px)}
   #stage:has(#racehud:not(.done,[hidden])) #subtitles{padding:5px 7px;text-wrap:balance}
 }
 @container(max-width:640px) and (max-height:460px){
   #stage:has(#racehud.done:not([hidden])) #playing #conversation{bottom:calc(var(--low) + 6px)!important}
 }
 #racehud .drop.go{color:#64ffc8;text-shadow:0 .046em 0 #08a7a5,.034em .084em 0 #171928}
 #stage:has(#racehud:not([hidden])) #toast{max-width:43%;font:italic 800 clamp(12px,1.6cqw,19px)/1.22 Arial,sans-serif;background:#1b1d2df2;border-bottom:3px solid #ffd844}
 @container(max-width:640px) and (max-height:685px) and (min-height:461px){
   #stage:has(#racehud.done:not([hidden])) #playing #conversation{top:calc(var(--top) + 87px);bottom:auto!important}
   #racehud.done .podium{bottom:var(--low)}
   #racehud .summary{top:auto;bottom:calc(var(--low) + 57px);left:var(--pad);display:grid;grid-template-columns:1fr 1fr;gap:4px 12px;transform:none}
   #racehud .summary b,#racehud .summary .watch{grid-column:1/-1}
   #racehud .summary span{gap:4px;margin:0}
   #racehud .summary .total{padding:0;border:0}
   #racehud .summary .watch{margin:1px 0 0;min-height:37px}
 }
 #stage:has(#racehud:not([hidden])) #interact{border:2px solid #1b1930;box-shadow:0 4px 0 #1b1930;background:#ffdc4d;transform:skewX(-8deg)}
 #stage:has(#racehud:not([hidden])) #interact span{font:italic 900 15px/1 Arial,sans-serif;text-transform:uppercase}
 @media(pointer:coarse),(max-width:650px){
   #racehud{--hi:calc(var(--top) + 99px);--lo:calc(var(--low) + 86px);--s:clamp(51px,14cqw,71px)}
   #racehud .chron,#racehud .lap{padding:3px 6px;gap:4px;font-size:14px}
   #racehud canvas{width:clamp(83px,24cqw,137px);bottom:calc(var(--low) + 139px)}
   #racehud.roaming .podium{bottom:calc(var(--low) + 117px)}
   #racehud .summary .watch,#racehud .backgrid{min-height:44px}
   #stage:has(#racehud:not([hidden])) #toast{top:calc(var(--top) + 51px);width:max-content;max-width:61%;left:59%;padding:5px 8px;border-bottom-width:2px}
   #stage:has(#racehud:not([hidden])) #interact span{font-size:12px}
 }
 @container(max-height:460px){
   #racehud{--s:49px}
   #racehud .chron,#racehud .lap{padding:2px 5px;font-size:12px}
   #racehud .lap{gap:3px}
   #racehud canvas{width:77px}
   #racehud .gearbox{left:calc(var(--pad) + 116px);top:calc(var(--top) + 51px)}
   #racehud .timing{top:calc(var(--top) + 52px)}
   #racehud:not(.watching) canvas{bottom:calc(var(--low) + 10px);right:calc(var(--pad) + 194px)}
   #racehud .drift{margin-top:2px}
   #racehud .velocity{font-size:15px;padding:1px 6px 3px}
   #racehud .drop{top:34%}
   #racehud .revbar{top:calc(34% + 36px);width:118px;height:8px}
   #racehud .itemname{display:none}
   #racehud .effect{left:calc(100% + 9px);bottom:auto;top:10%}
   #racehud .gearbox[data-live=false]{display:none}
   #racehud .summary{top:calc(var(--top) + 49px);font-size:11px;padding:6px 9px}
   #racehud .summary span{margin-top:3px}
   #racehud .summary .watch{margin-top:6px;min-height:44px}
 }
 </style>
 <div class="podium"><div class="effect" hidden></div><output class="place"></output>
 <div class="velocity"><span>0</span><small>km/h</small></div><div class="drift">${'<i></i>'.repeat(6)}</div></div>
 <div class="timing"><div class="replaylabel"></div><div class="chron"><svg viewBox="0 0 24 24" stroke="#ffd248" fill="none" stroke-width="3"><circle cx="12" cy="14" r="9"/><path d="M12 2v3m-4-4h8m3 6 3-3m-10 5v5l3 2"/></svg><span></span></div>
 <div class="lap"><i></i> Lap <b></b></div>
 <div class="gap" hidden title="Gap to your fastest lap"><svg viewBox="0 0 20 20" fill="#a6f3ff" aria-label="Ghost"><path fill-rule="evenodd" d="M2 18V9a8 8 0 0 1 16 0v9l-4-3-4 3-4-3ZM6 7v4h2V7Zm6 0v4h2V7Z"/></svg><em class="tag" hidden></em><span></span></div></div>
 <div class="summary" hidden></div><button class="backgrid">Back to grid</button>
 <button class="gearbox" disabled><span class="medal"></span><span class="itemname" hidden></span></button>
 <canvas width="400" height="400" aria-label="Course map"></canvas><output class="drop" hidden></output><div class="revbar" hidden><span class="zone"></span><i class="needle"></i></div>`;
 const $=q=>hud.querySelector(q),map=$('canvas'),ctx=map.getContext('2d'),line=new Path2D();
 const mx=x=>200+(x-56)*1.148,mz=z=>200+(z-6)*1.148;
 for(const p of route)line.lineTo(mx(p.x),mz(p.z));line.closePath();
 const base=document.createElement('canvas');base.width=base.height=400;
 const paint=base.getContext('2d');paint.lineJoin='round';
 for(const [width,c] of [[23,'#151528'],[14,'#fff4d9'],[5,'#eda738']]){
   paint.lineWidth=width;paint.strokeStyle=c;paint.stroke(line)
 }
 // Keep the same text nodes for the duration of a race. A clock changing
 // on every tick needn't replace a whole DOM subtree.
 function label(el,value){
   if(el.textContent===value)return;
   if(el.firstChild)el.firstChild.data=value;
   else el.textContent=value
 }
 const stamp=content=>'<svg viewBox="0 0 80 80" fill="none" stroke="#17182b" stroke-linecap="round" stroke-linejoin="round" stroke-width="3.5">'+content+'</svg>';
 const art=[
   stamp('<g transform="rotate(34 40 40)"><path d="M31 53 40 75 49 53" fill="#ff7326"/><path d="M36 54 40 67 44 54" fill="#ffef6d" stroke="none"/><path d="M30 33Q16 45 21 56L33 51M51 33Q64 45 59 56L47 51" fill="#c73322"/><path d="M29 48Q22 20 40 6Q58 20 51 48Z" fill="#fff7d3"/><path d="M29 21Q34 9 40 6Q46 9 51 21Z" fill="#ff493b"/><path d="M30 48H50V55H30Z" fill="#4781a7"/><circle cx="40" cy="34" r="7" fill="#67e1ff"/></g>'),
   stamp('<circle cx="40" cy="40" r="29" fill="#35abef"/><circle cx="39" cy="38" r="24" fill="#7df5fa" stroke="none"/><path d="M20 32Q23 23 31 21M55 53L49 58" stroke="white" stroke-width="6"/><path d="M40 24L44 36L56 40L44 44L40 56L36 44L24 40L36 36Z" fill="#fff"/>'),
   stamp('<path d="M12 40Q7 28 21 24Q21 8 37 12Q52 1 60 23Q78 26 69 41Q66 48 55 47H20Q14 47 12 40Z" fill="#d8e5ff"/><path d="M19 35Q24 38 31 33Q38 39 44 35Q55 40 63 35" stroke="#91a0dc" stroke-width="5"/><path d="M27 50Q9 62 21 66Q32 66 27 50ZM47 55Q29 67 41 71Q52 71 47 55ZM65 48Q47 60 59 64Q70 64 65 48Z" fill="#70e7ff"/>'),
   stamp('<path d="M30 39Q2 15 24 9Q37 9 39 36Q39 7 57 12Q74 18 48 39Z" fill="#acf4ff"/><path d="M19 43L7 51L20 55M52 33Q54 21 66 21" stroke-width="4" fill="#fff"/><ellipse cx="41" cy="46" rx="26" ry="18" fill="#ffdb33"/><path d="M29 33Q24 46 30 59M42 31Q36 45 43 61" stroke-width="7"/><circle cx="57" cy="44" r="2" fill="#17182b"/>'),
   stamp('<circle cx="40" cy="40" r="29" fill="#173a62"/><circle cx="40" cy="40" r="24" fill="#79cbed"/><path d="M15 29Q40 39 65 29V39L46 47L44 64H36L34 47L15 39Z" fill="#fff6dc"/><circle cx="40" cy="40" r="9" fill="#ff3f27"/><path d="M32 11H48V18H32Z" fill="#ffef88"/>'),
   stamp('<g transform="rotate(-32 40 40)"><path fill="#ffbad9" d="M22 40 5 25 2 45 7 54ZM58 40 75 25 78 45 73 54Z"/><ellipse cx="40" cy="40" rx="23" ry="17" fill="#f14186"/><path d="M35 25Q43 40 35 55M47 26Q55 40 47 54" stroke="#fff3d6" stroke-width="7"/></g>')
 ];
 const empty=stamp('<path d="M20 40H60M40 20V60" stroke="#7693a8" stroke-width="6"/>');
 const box=$('.gearbox'),medal=$('.medal'),effect=$('.effect'),name=$('.itemname'),drop=$('.drop'),place=$('.place'),clock=$('.chron span'),lap=$('.lap b'),velocity=$('.velocity span'),ticks=hud.querySelectorAll('.drift i');
 const revbar=$('.revbar'),revNeedle=$('.revbar .needle');
 box.onclick=()=>{use();api.root.querySelector('#world').focus({preventScroll:true})};
 const summary=$('.summary'),gap=$('.gap'),gapTag=$('.gap .tag'),split=$('.gap span'),replayLabel=$('.replaylabel');
 $('.backgrid').onclick=()=>{reset();api.root.querySelector('#world').focus({preventScroll:true})};
 const riderHex=riders.map(r=>'#'+r.paint.toString(16).padStart(6,'0'));
 function disc(x,z,r,c){
   ctx.beginPath();ctx.arc(mx(x),mz(z),r,0,Math.PI*2);ctx.fillStyle=c;ctx.fill();ctx.lineWidth=5;ctx.strokeStyle='#141426';ctx.stroke()
 }
 let oldRank='',oldSlot=-2,oldMsg='',oldCharge=-1,done=false;
 let oldColour=null,oldSplitRef=null,oldSweet=false,oldPrimed=false,oldRevHidden=true,oldRevPct=-1,mapAge=1;
 function update({dt=1/60,rank,time,lapNumber,speed,drift,colour,effectText,slot,rolling,count,startSignal,sweetSpot,fleet,waypoint,finished,ghost,laps,splitFlash=0,hits,best,winTime,watching}){
   const quiet=api.reduced;
   if(hud.hidden&&!done){mapAge=1;return}
   if(oldRank!==rank){place.innerHTML=rank.charAt(0)+'<sup>'+rank.slice(1)+'</sup>';oldRank=rank}
   if(done!==finished){
     done=finished;summary.hidden=!done;hud.classList.toggle('done',done);
     if(done){
       const title=winTime?'New race record':laps.newLap?'New fastest lap':'Race results';
       const row=(k,value,style='')=>'<span class="'+style+'">'+k+'<strong>'+value+'</strong></span>';
       summary.innerHTML='<b>'+title+'</b>'+row('To the line',formatTime(laps.runUp))+laps.times.map((ms,i)=>row('Lap '+(i+1),formatTime(ms))).join('')
          +row('Hoops',hits+' / 12')+row('Race',formatTime(time*1000),'total')+row('Best',formatTime(best*1000))+'<button class="watch">Watch best lap</button>';
       summary.querySelector('.watch').onclick=watch;
       if(!quiet)summary.animate([{translate:'0 -16px',opacity:0},{translate:'0 0',opacity:1}],{duration:280,easing:'cubic-bezier(.23,1,.32,1)'})
     }
   }
   if(done)return;
   if(watching){
     const replayText=(time>=laps.fastest/1000?'Finished':watching.paused?'Paused':'Best lap')+': '+riders[laps.driver].name;
     label(replayLabel,replayText)
   }
   const activeSplit=splitFlash>0&&laps.latestSplit?laps.latestSplit:null;
   const showGap=!!activeSplit||laps.delta!==null;
   if(gap.hidden!==!showGap)gap.hidden=!showGap;
   if(showGap){
     const ms=activeSplit?activeSplit.delta:laps.delta;
     const isSplit=!!activeSplit;
     const tagText=isSplit?(activeSplit.sector===4?'LAP':'S'+activeSplit.sector):'';
     if(gapTag.hidden!==!tagText)gapTag.hidden=!tagText;
     if(tagText)label(gapTag,tagText);
     label(split,formatSplitDelta(ms));
     const ahead=String(Math.round(ms/10)*10<=0);
     if(gap.dataset.ahead!==ahead)gap.dataset.ahead=ahead;
     const splitFlag=String(isSplit);
     if(gap.dataset.split!==splitFlag)gap.dataset.split=splitFlag;
     if(isSplit&&oldSplitRef!==activeSplit){
       oldSplitRef=activeSplit;
       if(!quiet)gap.animate([{scale:'1.14'},{scale:'1'}],{duration:210,easing:'cubic-bezier(.23,1,.32,1)'})
     }
   }
   label(clock,formatTime(time*1000));
   label(lap,lapNumber+' / 2');label(velocity,String(Math.round(speed*3.6)));
   const charge=drift>=1.27?6:drift>=1.02?5:drift>=.77?4:drift>=.55?3:drift>=.32?2:drift>0?1:0;
   if(oldCharge!==charge){
     oldCharge=charge;
     for(let i=0;i<ticks.length;i++)ticks[i].classList.toggle('lit',i<charge)
   }
   if(oldColour!==colour){
     oldColour=colour;hud.style.setProperty('--charge',colour?'#'+colour.toString(16).padStart(6,'0'):'#9aefff')
   }
   if(effect.hidden!==!effectText)effect.hidden=!effectText;
   label(effect,effectText);
   const pick=rolling&&!quiet?Math.floor(rolling*15)%art.length:slot;
   if(pick!==oldSlot){
     medal.innerHTML=art[pick]||empty;name.hidden=pick<0;
     name.textContent=power[pick]?.name||'';box.dataset.live=pick>=0;
     box.setAttribute('aria-label',power[pick]?.action||'No power-up');oldSlot=pick
   }
   const disabled=pick<0||!!rolling||finished;
   if(box.disabled!==disabled)box.disabled=disabled;
   const msg=count>0?Math.ceil(count/.54):startSignal?'Go!':'';
   const inSweet=!!(count>0&&sweetSpot?.inWindow),isPrimed=!!(count>0&&sweetSpot?.primed);
   if(msg!==oldMsg){
     oldMsg=msg;drop.hidden=!msg;drop.textContent=msg;drop.classList.toggle('go',msg==='Go!');
     if(msg&&!quiet)drop.animate([{scale:'1.2',opacity:.8},{scale:'1',opacity:1}],{duration:174,easing:'cubic-bezier(.23,1,.32,1)'})
   }
   if(oldSweet!==inSweet){oldSweet=inSweet;drop.classList.toggle('sweet',inSweet);revbar.dataset.sweet=String(inSweet)}
   if(oldPrimed!==isPrimed){oldPrimed=isPrimed;drop.classList.toggle('primed',isPrimed);revbar.dataset.primed=String(isPrimed)}
   const revHidden=!(count>0);
   if(oldRevHidden!==revHidden){oldRevHidden=revHidden;revbar.hidden=revHidden}
   if(!revHidden&&sweetSpot){
     const pct=Math.round(sweetSpot.progress*100);
     if(oldRevPct!==pct){oldRevPct=pct;revNeedle.style.transform='scaleX('+(pct/100)+')'}
   }
   // Throttle 400x400 minimap blits to ~30 Hz to keep mobile frame times under 16.6 ms.
   mapAge+=dt;
   if(mapAge>=.033||count>0){
     mapAge=0;
     ctx.clearRect(0,0,400,400);ctx.drawImage(base,0,0);
     if(waypoint)disc(waypoint.x,waypoint.z,16,'#ffed02');
     if(ghost)disc(ghost.x,ghost.z,15,'#82f7ff');
     for(let i=watching?0:fleet.length-1;i>=0;i--){
       const r=fleet[i],p=r.root.position;
       if(!i)disc(p.x,p.z,22,'#fffbdc');
       disc(p.x,p.z,i?10:14,riderHex[r.i])
     }
   }
 }
 return {hud,update,art}
}
