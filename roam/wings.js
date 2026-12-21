import {condensation} from './condensation.js';
import {wingFailure} from './wingFailure.js';

// Telescoping ceramic outriggers. The hinges, jets and lamps all share
// the turbine suspension, including the last few centimetres of touchdown.
export function glider(T,skiff,eye){
 const tips=[];
 const mount=new T.Group(),wings=[],exhaust=[],flaps=[];
 skiff.root.children[0].add(mount);mount.visible=false;
 const paint=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.44,metalness:.24});
 const glow=new T.ShaderMaterial({
   transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending,
   uniforms:{clock:{value:0},force:{value:0}},
   vertexShader:`varying vec2 tc;varying float side;
     void main(){
       vec4 v=modelViewMatrix*vec4(position,1.);
       side=abs(dot(normalize(normalMatrix*normal),normalize(v.xyz)));
       tc=uv;gl_Position=projectionMatrix*v;
     }`,
   fragmentShader:`varying vec2 tc;varying float side;uniform float clock,force;
     void main(){
       float u=clamp(tc.y,0.,1.);
       float flare=pow(1.-u,2.3);
       float ribbon=sin(tc.x*43.982+6.*u+clock*4.);
       float flow=.87+.07*ribbon+.052*cos(42.*u-28.*clock);
       vec3 col=mix(vec3(.11,.36,.95),vec3(.36,.82,1.),flare);
       col=mix(col,vec3(1.,.86,.52),exp(-u*9.));
       gl_FragColor=vec4(col,flare*flow*(.31+.58*force)*smoothstep(.0,.28,side));
       #include <colorspace_fragment>
     }`
 });
 const cone=new T.CylinderGeometry(.075,.21,1,24,1,true);
 cone.translate(0,.5,0);cone.rotateX(Math.PI/2);
 const brass=0xb4804a,carbon=0x29252b,shadow=0x16151b,red=0xbd3015,cream=0xffe8bb;
 const lamp=new T.SphereGeometry(.047,10,7);
 for(const s of [-1,1]){
   const panel=new T.Group();
   panel.position.set(.89*s,.73,.28);mount.add(panel);wings.push(panel);
   const v=[],c=[],colour=new T.Color();
   function tri(a,b,d,ink){
     colour.set(ink);
     for(const point of [a,b,d]){v.push(s*point[0],point[1],point[2]);c.push(colour.r,colour.g,colour.b)}
   }
   const quad=(a,b,d,e,ink)=>{tri(a,b,d,ink);tri(a,d,e,ink)};
   function mesh(){
     const g=new T.BufferGeometry();
     g.setAttribute('position',new T.Float32BufferAttribute(v,3));
     g.setAttribute('color',new T.Float32BufferAttribute(c,3));
     g.computeVertexNormals();v.length=c.length=0;
     const part=new T.Mesh(g,paint);part.castShadow=part.receiveShadow=true;
     panel.add(part);return part
   }
   const rim=(x,k,y)=>[x,.136*x+y,.67*x-.81+(1.68-.53*x)*k];
   function face(x,x2,k,k2,y,y2,ink){
     quad(rim(x,k,y),rim(x2,k,y),rim(x2,k2,y2),rim(x,k2,y2),ink)
   }
   // The leading spar rolls over into two sandwich panels with a dark
   // recessed joint. The outer aileron rotates about its long edge.
   const stripes=[[0,.44,carbon],[.44,.49,brass],[.49,.54,shadow],[.54,1.01,cream],[1.01,1.03,0x81482c],[1.03,1.5,cream],[1.5,1.82,red],[1.82,1.91,cream],[1.91,2,red],[2,2.34,cream]];
   for(const [x,x2,tint] of stripes){
     face(x,x2,0,.07,-.016,.061,brass);
     face(x,x2,.07,.21,.061,.108,tint);
     face(x,x2,.21,.79,.108,.072,tint);
     face(x,x2,.79,.804,.072,.049,0x80432b);
     face(x,x2,.804,.817,.049,.008,carbon);
     face(x,x2,.817,0,.008,-.016,0x7f4d32)
   }
   for(let i=0;i<6;i++){
     const k=.32+i*.069;
     face(.1,.39,k,k+.055,.115,.145,shadow);
     face(.1,.39,k+.055,k+.061,.145,.104,brass)
   }
   for(const x of [.6,1.08,1.42,2.09]){
     face(x,x+.032,.704,.801,.086,.082,brass);
     face(x,x+.032,.801,.848,.082,.051,carbon)
   }
   // Raised ceramic inspection covers. Break the leading edge with
   // access seams and bolts. All fasteners travel with their panel.
   for(const [a,b] of [[.59,.969],[1.077,1.46],[2.023,2.132]]){
     face(a,b,.251,.279,.109,.113,0xdcb58c);
     face(a,b,.279,.575,.113,.095,0xffeac9);
     face(a,b,.575,.589,.095,.086,0xba9771);
     for(const x of [a+.018,b-.038])for(const k of [.298,.52]){
       const y=.116-(k-.279)*.062;
       face(x,x+.023,k,k+.016,y,y-.001,0x864328)
     }
   }
   // Piano hinge leaves. The barrel centre lies exactly on the swept
   // flap axis. Alternating brass and iron collars cover the knuckles.
   const axle=(x,a,r)=>[x,.054+.136*x+r*Math.sin(a),.57432+.23328*x+r*Math.cos(a)];
   for(const u of [.16,.616,1.087,1.446,2.103]){
     for(let j=-1;j<=1;j++){
       const x=u+j*.043,r=j?.022:.026;
       for(let i=0;i<8;i++){
         const a=i*Math.PI/4,b=a+Math.PI/4;
         quad(axle(x-.021,a,r),axle(x+.021,a,r),axle(x+.021,b,r),axle(x-.021,b,r),j?carbon:brass)
       }
     }
   }
   // Closed edges on swept winglets. Their lamps remain visible from ahead.
   function fin(x,h,k){
     return [2.13+x+.21*h+.204*k,.292+h*.717,.703+1.13*k+h*(.65-.47*k)]
   }
   for(const x of [0,.057]){
     for(const [a,b,dye] of [[0,.11,brass],[.11,.71,red],[.71,.765,cream],[.765,1,carbon]])
       quad(fin(x,0,a),fin(x,1,a),fin(x,1,b),fin(x,0,b),dye);
   }
   for(const k of [0,1])quad(fin(0,0,k),fin(.057,0,k),fin(.057,1,k),fin(0,1,k),carbon);
   quad(fin(0,1,0),fin(.057,1,0),fin(.057,1,1),fin(0,1,1),brass);
   mesh();
   for(const [x,x2,tint] of stripes){
     face(x,x2,.824,.961,.054,.026,x<.54?carbon:tint);
     face(x,x2,.961,1,.026,.005,brass);
     face(x,x2,1,.824,.005,-.008,carbon)
   }
   for(const u of [.16,.616,1.087,1.446,2.103]){
     face(u-.018,u+.018,.824,.943,.078,.046,brass);
     face(u-.018,u+.018,.943,.953,.046,.028,carbon)
   }
   const flap=mesh(),hinge=new T.Vector3(0,.054,.57432);
   flap.geometry.translate(-hinge.x,-hinge.y,-hinge.z);
   flap.position.copy(hinge);
   flaps.push({flap,axis:new T.Vector3(1,s*.136,s*.23328).normalize()});
   const marker=new T.Mesh(lamp,new T.MeshBasicMaterial({color:s<0?0xff4217:0x82ffff,toneMapped:false}));
   marker.position.set(2.541*s,1.022,1.742);marker.scale.z=1.78;panel.add(marker);tips.push(marker);
   const jet=new T.Mesh(cone,glow);jet.position.set(s*.684,.716,1.532);mount.add(jet);exhaust.push(jet)
 }
 const wake=eye&&condensation(T,mount,tips);
 function fly(t,fan,power,bank=0,load=0,height=0,ice=false){
   mount.visible=fan>.001;
   if(!mount.visible){wake?.(0);return}
   for(let i=0;i<2;i++){
     const side=i?1:-1,w=wings[i];
     w.scale.set(fan,Math.min(1,fan*2),.51+.49*fan);
     w.rotation.y=-side*.38*(1-fan);
     w.rotation.z=side*(.058*load+.015*power);
     flaps[i].flap.quaternion.setFromAxisAngle(flaps[i].axis,side*.73*bank-.28*load-.49*(1-fan));
     exhaust[i].scale.z=(.38+power*(3.44+.18*Math.sin(31*t)))*fan
   }
   glow.uniforms.clock.value=t;glow.uniforms.force.value=power;
   wake?.(t,eye,height,ice)
 }
 fly.paint=paint;
 return eye?Object.assign(fly,wingFailure(T,skiff,mount,wings,[...tips,...exhaust],paint)):fly
}
