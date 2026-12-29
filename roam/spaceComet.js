// Rare passing deep-space comet and interplanetary mail-convoy relay beacon.
// Both stay well clear of planetary orbits and never alter autopilot courses.
const {sin,cos,PI,min,max,sqrt,exp,pow}=Math;

// Compute deterministic comet world position (km) along an inclined inner-system arc.
export function cometPosition(t,out){
 const phase=t*.0024+.58;
 const x=23800*cos(phase)-4200*sin(phase);
 const y=3650*sin(phase*1.15+.4)+1400;
 const z=-18400*sin(phase)-6800*cos(phase*.5);
 return out?out.set(x,y,z):{x,y,z}
}

// Compute distant Earth-to-Saturn mail-convoy relay beacon position (km).
export function convoyBeaconPosition(t,out){
 const u=(t*.0032+.28)%1;
 const x=24500-51000*u;
 const y=1850+1450*sin(u*PI);
 const z=-11500-74000*u;
 return out?out.set(x,y,z):{x,y,z}
}

// Check if the pilot is sighting or flying near the comet or mail-convoy beacon.
export function detectDeepSpaceTarget(eye,forward,t,outPos){
 const check=(id,name,log,cue,posFn,closeKm,sightKm)=>{
   const p=posFn(t,outPos);
   const dx=p.x-eye.x,dy=p.y-eye.y,dz=p.z-eye.z;
   const distSq=dx*dx+dy*dy+dz*dz;
   if(distSq<=1e-4)return null;
   const dist=sqrt(distSq);
   const dot=(dx*forward.x+dy*forward.y+dz*forward.z)/dist;
   const close=dist<closeKm;
   const sighted=dist<sightKm&&dot>.9955;
   if(!close&&!sighted)return null;
   return {id,name,log,cue,dist,close,sighted,x:p.x,y:p.y,z:p.z}
 };
 const comet=check(
   'sol-comet',
   'Halley-class comet',
   'Comet logged. One ion tail and one dust tail, both streaming away from the Sun.',
   'survey',
   cometPosition,
   5400,
   44000
 );
 if(comet)return comet;
 return check(
   'sol-convoy',
   'Mail-convoy beacon',
   'Deep-space mail beacon picked up. The postal lane from Earth to Saturn is clear.',
   'postRun',
   convoyBeaconPosition,
   5800,
   48000
 )
}

export function deepSpaceEvents(T,scene){
 const root=new T.Group();
 root.visible=false;
 scene.add(root);

 // --- Halley-style comet: icy nucleus, sunlit coma, ion tail & dust tail ---
 const cometGroup=new T.Group();
 root.add(cometGroup);
 const nucleusMat=new T.MeshBasicMaterial({color:0xf4fbff,toneMapped:false});
 const nucleusGeom=new T.IcosahedronGeometry(34,1);
 const nucleus=new T.Mesh(nucleusGeom,nucleusMat);
 cometGroup.add(nucleus);

 const comaGeom=new T.SphereGeometry(125,14,10);
 const comaMat=new T.ShaderMaterial({
   transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:T.BackSide,
   vertexShader:'varying vec3 n,v;void main(){n=normalize(normalMatrix*normal);vec4 p=modelViewMatrix*vec4(position,1.);v=normalize(-p.xyz);gl_Position=projectionMatrix*p;}',
   fragmentShader:'varying vec3 n,v;void main(){float f=pow(max(0.,dot(-n,v)),2.2);gl_FragColor=vec4(vec3(.55,.88,1.15)*f*1.1,f*.85);}'
 });
 const coma=new T.Mesh(comaGeom,comaMat);
 cometGroup.add(coma);

 function makeTail(length,radius,colourA,colourB){
   const geom=new T.ConeGeometry(radius,length,14,1,true);
   geom.translate(0,length*.5,0);
   const mat=new T.ShaderMaterial({
     transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide,
     uniforms:{colA:{value:new T.Color(colourA)},colB:{value:new T.Color(colourB)},clock:{value:0}},
     vertexShader:'varying vec2 uvCoord;varying vec3 n,v;void main(){uvCoord=uv;n=normalize(normalMatrix*normal);vec4 p=modelViewMatrix*vec4(position,1.);v=normalize(-p.xyz);gl_Position=projectionMatrix*p;}',
     fragmentShader:`
       varying vec2 uvCoord;varying vec3 n,v;
       uniform vec3 colA,colB;uniform float clock;
       void main(){
         float along=1.-uvCoord.y;
         float edge=pow(abs(dot(n,v)),.65);
         float wisp=.78+.22*sin(uvCoord.x*25.13+along*9.-clock*1.4);
         float fade=pow(along,1.65)*smoothstep(0.,.06,uvCoord.y)*edge*wisp;
         gl_FragColor=vec4(mix(colB,colA,along)*fade,fade*.72);
       }`
   });
   const mesh=new T.Mesh(geom,mat);
   mesh.frustumCulled=false;
   return {mesh,geom,mat}
 }
 const ionTail=makeTail(4800,340,0x82e6ff,0x1d68e8);
 const dustTail=makeTail(3300,520,0xfff2cf,0xc99658);
 cometGroup.add(ionTail.mesh,dustTail.mesh);

 // --- Distant deep-space mail-convoy relay beacon ---
 const beaconGroup=new T.Group();
 root.add(beaconGroup);
 const mastGeom=new T.CylinderGeometry(8,14,160,8);
 const mastMat=new T.MeshBasicMaterial({color:0xb8c4d4});
 const mast=new T.Mesh(mastGeom,mastMat);
 beaconGroup.add(mast);
 const pulseGeom=new T.SphereGeometry(48,12,8);
 const amberMat=new T.MeshBasicMaterial({color:0xffb84d,transparent:true,opacity:.92,depthWrite:false,blending:T.AdditiveBlending,toneMapped:false});
 const cyanMat=new T.MeshBasicMaterial({color:0x66e4ff,transparent:true,opacity:.85,depthWrite:false,blending:T.AdditiveBlending,toneMapped:false});
 const amberPulse=new T.Mesh(pulseGeom,amberMat);amberPulse.position.y=78;
 const cyanPulse=new T.Mesh(pulseGeom,cyanMat);cyanPulse.position.y=-78;
 beaconGroup.add(amberPulse,cyanPulse);
 const ringGeom=new T.TorusGeometry(95,6,6,28);
 const ringMat=new T.MeshBasicMaterial({color:0x7fdfff,transparent:true,opacity:.55,depthWrite:false,blending:T.AdditiveBlending,toneMapped:false});
 const beaconRing=new T.Mesh(ringGeom,ringMat);
 beaconGroup.add(beaconRing);

 const up=new T.Vector3(0,1,0);
 const dir=new T.Vector3(),ahead=new T.Vector3(),dustDir=new T.Vector3();

 function update(t,eye,grounded){
   root.visible=!grounded;
   if(grounded)return;
   cometPosition(t,cometGroup.position);
   // Ion tail streams radially away from the Sun at (0, 0, 0).
   dir.copy(cometGroup.position).normalize();
   ionTail.mesh.quaternion.setFromUnitVectors(up,dir);
   ionTail.mat.uniforms.clock.value=t;
   // Dust tail curves backward between the anti-solar vector and orbital trail.
   cometPosition(t+.5,ahead);
   ahead.sub(cometGroup.position).normalize();
   dustDir.copy(dir).multiplyScalar(.82).addScaledVector(ahead,-.57).normalize();
   dustTail.mesh.quaternion.setFromUnitVectors(up,dustDir);
   dustTail.mat.uniforms.clock.value=t;
   // Keep nucleus/coma legible from across the inner system without bloating up close.
   const cometDist=cometGroup.position.distanceTo(eye);
   const comaScale=max(1,min(4.2,cometDist/11000));
   coma.scale.setScalar(comaScale);

   convoyBeaconPosition(t,beaconGroup.position);
   beaconGroup.rotation.y=t*.45;
   beaconRing.rotation.x=t*.65;
   const beaconDist=beaconGroup.position.distanceTo(eye);
   const strobeA=exp(-pow((t*1.35)%1-.15,2)*52);
   const strobeB=exp(-pow((t*1.35+.5)%1-.15,2)*52);
   const farBoost=max(1,min(7.5,beaconDist/6800));
   amberPulse.scale.setScalar(farBoost*(.75+1.45*strobeA));
   cyanPulse.scale.setScalar(farBoost*(.75+1.45*strobeB));
   amberMat.opacity=.28+.72*strobeA;
   cyanMat.opacity=.28+.72*strobeB;
   ringMat.opacity=.22+.48*max(strobeA,strobeB)
 }

 function dispose(){
   root.removeFromParent();
   for(const g of [nucleusGeom,comaGeom,ionTail.geom,dustTail.geom,mastGeom,pulseGeom,ringGeom])g.dispose();
   for(const m of [nucleusMat,comaMat,ionTail.mat,dustTail.mat,mastMat,amberMat,cyanMat,ringMat])m.dispose()
 }

 return {update,dispose}
}
