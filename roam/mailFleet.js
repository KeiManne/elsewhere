import {reliefMap} from './relief.js';
import steelPlate from './surfaces/steel.jpg';
import {bodies} from './sky.js';

// The post run crosses the Alba lane once. Both the camera and the pilot can
// go around the whole convoy. Its clock and position are independent of either.
export function mailFleet(T,scene,sun){
 const fleet=new T.Group();
 fleet.visible=false;scene.add(fleet);
 fleet.rotation.set(.086,1.132,-.21,'YXZ');
 const inverse=fleet.quaternion.clone().invert();
 const velocity=new T.Vector3(0,0,-33).applyQuaternion(fleet.quaternion);
 const local=new T.Vector3(),offset=new T.Vector3(),ray=new T.Vector3();
 const clock={value:0};
 const tenders=[[-152,-34,-96],[-185,-14,-171],[138,42,94],[206,17,69]];
 // At cruise speed the house departure cuts beneath the sorting hall.
 // Keep the sun, transponder and exclusion volume on the same moving keel.
 const place=t=>fleet.position.set(-498,674,-1870).addScaledVector(velocity,t-8);
 // Allow room for the chase camera even when the pilot reverses the view.
 function keepOut(x,y,z,r){
   offset.copy(local);offset.x-=x;offset.y-=y;offset.z-=z;
   const d=offset.length();
   if(d<r){
     if(!d)offset.set(0,1,0);
     local.addScaledVector(offset,(r-d)/(d||1))
   }
 }
 function clear(p,t){
   place(t);
   local.copy(p).sub(fleet.position);
   if(local.lengthSq()>370*370)return;
   local.applyQuaternion(inverse);
   keepOut(0,0,T.MathUtils.clamp(local.z,-235,244),96);
   for(const [x,y,z] of tenders)keepOut(x,y,z,36);
   p.copy(local).applyQuaternion(fleet.quaternion).add(fleet.position)
 }
 // Ray to the sun in ship coordinates. The hull tapers into the bow, so
 // entering its penumbra on a different course changes the eclipse time.
 function shade(p,t){
   place(t);
   local.copy(p).sub(fleet.position).applyQuaternion(inverse);
   ray.copy(sun.value).applyQuaternion(inverse);
   const d=-local.y/ray.y;
   if(!(d>0&&d<1300))return 0;
   const x=local.x+d*ray.x,z=local.z+d*ray.z;
   const width=61-49*T.MathUtils.smoothstep(-z,185,284);
   const edge=Math.max(Math.abs(x)-width,z-245,-z-283);
   const soft=3+.014*d;
   return 1-T.MathUtils.smoothstep(edge,-soft,soft)
 }
 function update(t,camera,visible){
   fleet.visible=visible;
   if(!visible)return;
   place(t);
   clock.value=t;
   if(!fleet.children.length)build(T,fleet,tenders,sun,clock)
 }
 return {clear,shade,update,hide(){fleet.visible=false}}
}

// Loft closed sections along the keel. The hull, cargo racks, lamps and four
// tenders share one draw. A second draw adds the light around the drive bells.
function build(T,fleet,tenders,sun,clock){
 const vertices=[],colours=[],lamps=[],indices=[],glow=[],radii=[],size=[];
 const ink=new T.Color();
 const dark=0x20293a,rib=0x515c69,plate=0x87919b,shell=0xc1c0b5,red=0xbd4329,copper=0xaa7854;
 const warm=0xffc77b,ice=0xbce6ff;
 let seed=513;
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 function face(a,b,c,d,paint,lamp=0){
   const i=vertices.length/3;
   ink.set(paint);
   for(const v of [a,b,c,d]){
     vertices.push(...v);colours.push(ink.r,ink.g,ink.b);lamps.push(lamp)
   }
   indices.push(i,i+1,i+2,i,i+2,i+3)
 }
 function join(a,b,paint,lamp){
   for(let i=0;i<a.length;i++){
     const j=(i+1)%a.length;
     face(a[i],a[j],b[j],b[i],paint,lamp)
   }
 }
 function cap(a,paint,lamp){
   for(let i=1;i<a.length-1;i+=2)face(a[0],a[i],a[i+1],a[(i+2)%a.length],paint,lamp)
 }
 function loft(x,y,paint,stations,bevel=.38){
   let last;
   for(const [z,w,h,dy=0,tint=paint] of stations){
     const u=w*(1-bevel),v=h*(1-bevel),k=y+dy;
     const rim=[[w,-v],[w,v],[u,h],[-u,h],[-w,v],[-w,-v],[-u,-h],[u,-h]].map(([a,b])=>[x+a,k+b,z]);
     if(last)join(last,rim,tint);
     else cap([...rim].reverse(),paint);
     last=rim
   }
   cap(last,paint)
 }
 function box(x,y,z,w,h,d,paint,lamp){
   const ring=k=>[[x+w/2,y-h/2,k],[x+w/2,y+h/2,k],[x-w/2,y+h/2,k],[x-w/2,y-h/2,k]];
   const a=ring(z-d/2),b=ring(z+d/2);
   join(a,b,paint,lamp);face(...b,paint,lamp);face(...a.reverse(),paint,lamp)
 }
 function engine(x,y,z,r){
   const segments=r>4?28:10;
   const ring=(k,size)=>Array.from({length:segments},(_,i)=>{
     const theta=2*Math.PI*i/segments;
     return [x+r*size*Math.cos(theta),y+r*size*Math.sin(theta),z+r*k]
   });
   let prev=ring(-3.4,.83);
   for(const [k,size,tint,lum] of [[-2.4,1.15,rib],[-1.65,1.14,plate],[-1.5,1.13,red],[-1.42,1.13,copper],[-1.3,1,dark],[-.33,.94,rib],[-.24,1,plate],[0,1,dark],[.05,.87,rib],[.04,.81,0x4184ff,2],[-.15,.68,0x2953ad,1],[-.19,.59,ice,3]]){
     const next=ring(k,size);
     join(prev,next,tint,lum);prev=next
   }
   cap(prev,0xdeffff,5);
   // A screen-facing disc anchored just beyond the rim. Depth testing keeps
   // the light behind the hull when the pilot looks back from the bow.
   for(const i of [0,1,2,0,2,3]){
     glow.push(x,y,z+.3*r);size.push(r*4);
     radii.push((i===0||i===3?-1:1)*r*4,(i<2?-1:1)*r*4)
   }
 }
 // The tapered sorting hall and upper observation deck enclose a continuous
 // slot. Its little pools of light stay visible from underneath the hull.
 loft(0,0,dark,[[-285,12,7,7],[-221,46,27],[-148,49,28],[130,49,28],[200,63,36],[238,59,31]]);
 loft(0,20,plate,[[-289,9,3,-11],[-238,40,13,-3],[-165,54,16],[101,55,18],[155,62,16],[200,62,14,3],[235,49,11,4]]);
 loft(0,-19,rib,[[-278,8,2,26],[-233,40,10,9],[-198,47,13,1],[-157,55,14],[151,56,13],[230,56,11,-2]]);
 loft(0,36,shell,[[-210,18,2,-8],[-153,28,7],[34,29,9],[61,27,14],[104,26,14],[141,21,6],[169,12,1]]);
 loft(0,-30,dark,[[-223,12,2,12],[-158,27,6],[146,28,8],[200,18,4],[222,13,2]]);
 // The red postal shield is screwed to the keel. Its envelope faces the
 // receiving crew on the pad, directly under the outgoing freight locks.
 box(0,-39,96,35,3,64,red);
 box(0,-39,55,35,3,6,shell);
 for(const x of [-10,10])box(x,-41,96,1.8,.7,35,shell);
 for(const z of [79,113])box(0,-41,z,20,.7,1.8,shell);
 for(const s of [-1,1]){
   const flap=[[-10,-41.4,96+s*17],[1,-41.4,96],[3.5,-41.4,96],[-7.5,-41.4,96+s*17]];
   face(...(s>0?flap:flap.reverse()),shell);
   // Two tapered galleries carry the illuminated locks on the underside.
   loft(s*40,-31,dark,[[-204,3,1,9],[-161,8,7],[141,8,7],[187,5,4,3],[206,2,1,9]]);
   loft(s*40,-38,plate,[[-167,4,1,5],[-150,8,2],[135,8,2],[174,3,1,7]]);
   // Armoured hatches over pairs of removable postal containers.
   for(let i=0;i<8;i++){
     const z=-149+i*38;
     loft(s*46,1,dark,[[z-18,9,13],[z+18,9,13]]);
     loft(s*50,1,plate,[[z-17,7,10],[z-14,10,13],[z+11,10,13],[z+16,7,10]]);
     box(s*60,1,z,1,17,25,i===1||i===6?red:rib);
     for(let j=-2;j<=2;j++)box(s*60.7,2,z+j*4.6,1.3,13,2.3,i===1||i===6?red:plate);
     box(s*52,20,z,10,10,35,i===1||i===6?red:shell);
     box(s*54,-20,z,8,7,35,rib);
     for(const y of [-15,15]){
       box(s*55,y,z,4,4.5,37,dark);
       for(let j=-6;j<=6;j++)if(rand()>.26){
         const x=s*57.3,k=z+j*2.55;
         face([x,y-.55,k+s*.8],[x,y-.55,k-s*.8],[x,y+.55,k-s*.8],[x,y+.55,k+s*.8],rand()<.85?warm:ice,.8+rand()*2)
       }
     }
     if(i<5){
       for(let j=0;j<4;j++){
         const x=rand()*15;
         box(s*x,-38,z-11+rand()*22,2+rand()*4,5,7+19*rand(),rand()<.3?rib:dark)
       }
     }
     for(let j=0;j<8;j++){
       const x=s*48.25,k=z-14+j*4;
       face([x,-36,k+s*1.3],[x,-36,k-s*1.3],[x,-34,k-s*1.3],[x,-34,k+s*1.3],rand()>.12?warm:ice,.42+rand()*1.5)
     }
     box(s*40,-37,z+17,19,9,2.3,i===6||i===1?red:rib);
     // Recessed loading dock, amber rails and a running row of approach
     // lights. The sequence travels from the bow to the freight locks.
     box(s*26,-35,z,1.6,5,34,copper);
     box(s*40,-40.2,z,11.7,.58,27,0x172233);
     for(let j=-2;j<=2;j++){
       box(s*40,-40.61,z+4.7*j,10,.52,3.7,j===-2?copper:rib);
       box(s*45.8,-41,z+4.7*j,1.1,.8,2.2,ice,-1)
     }
     box(s*34,-41,z,1.2,.83,23,warm,.63);
     box(s*28,-37,z+12,3,1.1,1.6,warm,1.8)
   }
   // A raised bridge at the aft end, with two rows of panoramic windows.
   loft(s*28,41,rib,[[20,2,2,-8],[53,9,8],[86,9,8],[110,5,3,-4]]);
   for(let i=0;i<2;i++){
     box(s*36,40+i*4,67,3,3.2,41,dark);
     for(let j=0;j<14;j++)box(s*37.7,40+i*4,49+j*2.8,.6,1.1,2.1,rand()>.24?warm:copper,1.55)
   }
   // Side nacelles and the maintenance ribs which attach them to the keel.
   loft(s*49,0,rib,[[120,5,5],[164,22,26],[215,21,25],[242,18,20]]);
   for(let j=0;j<10;j++)box(s*70,0,169+j*4.7,5,29,2.3,j===2?red:dark);
   for(const y of [-14,14])engine(s*48,y,253,12.8);
   engine(s*23,1,264,17);
   box(s*71,16,174,4,3,3,0xff6142,3);
   for(let i=0;i<4;i++){
     const h=8+rand()*17;
     box(s*13,48+h/2,63+i*11,1.2,h,1.3,plate);
     box(s*13,48+h,63+i*11,1.4,1.5,1.5,0xff4725,2)
   }
 }
 for(const y of [-20,21])engine(0,y,256,11);
 for(const [x,y,z] of tenders){
   loft(x,y,shell,[[z-18,1.7,1],[z-7,5,4],[z+2,6,5],[z+11,5,4]]);
   loft(x,y+2,dark,[[z-13,2,1],[z-5,3,3],[z,3,2]]);
   for(const s of [-1,1]){
     loft(x+s*6,y,red,[[z-7,1,1],[z+3,5,2.2],[z+9,5,2]]);
     engine(x+s*7,y,z+13,2.35);
     box(x+s*10.7,y,z+6,1,1,1.3,warm,2)
   }
 }
 const planets={value:bodies.map(b=>new T.Vector4(b.x,b.y,b.z,b.r))};
 // Sky bodies are analytic and write no depth. Clip each fragment at the
 // true limb, including when the stern and bow straddle opposite sides.
 const limb=`
   uniform vec4 planets[3];
   varying vec3 point;
   void clipLimb(){
     vec3 q=point-cameraPosition;
     for(int i=0;i<3;i++){
       vec3 v=planets[i].xyz-cameraPosition;
       vec3 d=v-q*clamp(dot(v,q)/dot(q,q),0.,1.);
       if(dot(d,d)<planets[i].w*planets[i].w)discard;
     }
   }`;
 const hull=new T.BufferGeometry();
 hull.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
 hull.setAttribute('color',new T.Float32BufferAttribute(colours,3));
 hull.setAttribute('light',new T.Float32BufferAttribute(lamps,1));
 hull.setIndex(indices);hull.computeVertexNormals();
 const metal=reliefMap(T,fleet,steelPlate);
 fleet.add(new T.Mesh(hull,new T.ShaderMaterial({
   uniforms:{planets,sun,clock,plate:{value:metal.plate},ready:metal.loaded},vertexColors:true,
   vertexShader:`
     uniform float clock;
     attribute float light;
     varying float lit;
     varying vec3 point,albedo,n;
     varying vec2 panel;
     void main(){
       point=(modelMatrix*vec4(position,1.)).xyz;
       n=mat3(modelMatrix)*normal;
       panel=abs(normal.z)>.75?position.xy:vec2(position.z,abs(normal.x)>.65?position.y:position.x);
       albedo=color;lit=light;
       if(light<0.)lit=.23+3.6*pow(max(0.,1.-fract(clock*.63-position.z/181.)),8.);
       gl_Position=projectionMatrix*viewMatrix*vec4(point,1.);
     }`,
   fragmentShader:limb+`
     uniform vec3 sun;
     uniform sampler2D plate;
     uniform float ready;
     varying float lit;
     varying vec3 albedo,n;
     varying vec2 panel;
     float cladding(vec2 uv){
       vec2 id=floor(uv),f=abs(fract(uv)-.5);
       float variation=fract(52.982*fract(dot(id,vec2(.06711,.005837))));
       float seam=smoothstep(.42,.495,max(f.x,f.y));
       return mix(.79+.37*variation-.26*seam,1.,smoothstep(.28,.85,length(fwidth(uv))));
     }
     void main(){
       clipLimb();
       vec3 v=normalize(cameraPosition-point);
       vec3 normal=normalize(n);
       vec3 wear=texture2D(plate,panel/vec2(19.55,11.)).rgb-.5;
       float close=ready*(1.-smoothstep(116.,389.,distance(cameraPosition,point)));
       vec3 side=dFdx(point),up=dFdy(point);
       vec2 du=dFdx(panel),dv=dFdy(panel);
       vec3 tx=side*dv.y-up*du.y;
       vec3 ty=up*du.x-side*dv.x;
       float parity=sign(du.x*dv.y-du.y*dv.x);
       normal=normalize(normal+close*.62*parity*(tx*wear.g+ty*wear.b)/max(.0001,length(tx)+length(ty)));
       float lambert=max(0.,dot(sun,normal));
       float gloss=pow(max(0.,dot(normal,normalize(v+sun))),52.);
       float rim=pow(1.-clamp(dot(v,normal),0.,1.),4.);
       float paint=cladding(panel/vec2(12.,5.))*cladding(panel/vec2(3.7,1.4));
       vec3 fill=mix(vec3(.031,.049,.091),vec3(.121,.169,.28),.5+.5*normal.y);
       vec3 planet=normalize(planets[2].xyz-point);
       fill+=vec3(.185,.086,.038)*max(0.,dot(planet,normal));
       vec3 c=albedo*paint*(1.+1.6*close*wear.r)*(fill+lambert*vec3(.96,.89,.76));
       c+=gloss*vec3(.78,.84,.99)+rim*vec3(.04,.069,.12);
       if(lit>0.)c=albedo*lit;
       gl_FragColor=vec4(c,1.);
       #include <tonemapping_fragment>
       #include <colorspace_fragment>
     }`
 })));
 const flare=new T.BufferGeometry();
 flare.setAttribute('position',new T.Float32BufferAttribute(glow,3));
 flare.setAttribute('uv',new T.Float32BufferAttribute(radii,2));
 flare.setAttribute('radius',new T.Float32BufferAttribute(size,1));
 fleet.add(new T.Mesh(flare,new T.ShaderMaterial({
   uniforms:{planets},transparent:true,blending:T.AdditiveBlending,depthWrite:false,
   vertexShader:`
     attribute float radius;
     varying vec2 st;
     varying float beam;
     varying vec3 point;
     void main(){
       st=uv/radius;
       vec3 source=(modelMatrix*vec4(position,1.)).xyz;
       // Flares follow the aperture. A view from ahead of the engine
       // cannot see light leaking around the outside of the cargo racks.
       beam=smoothstep(-.02,.52,dot(normalize(cameraPosition-source),mat3(modelMatrix)[2]));
       point=source+vec3(uv,0.)*mat3(viewMatrix);
       gl_Position=projectionMatrix*viewMatrix*vec4(point,1.);
     }`,
   fragmentShader:limb+`
     varying vec2 st;
     varying float beam;
     void main(){
       clipLimb();
       float r=dot(st,st);
       vec3 light=vec3(.065,.23,.81)*exp(-r*6.)+vec3(.4,.8,1.6)*exp(-r*44.);
       gl_FragColor=vec4(light,beam*exp(-2.2*r)*(1.-smoothstep(.65,1.,r)));
       #include <colorspace_fragment>
     }`
 })))
}
