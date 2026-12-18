import {neon} from './timesLight.js';
import {shell,lenses,alloyWheel,vehicleParts} from './trafficSkin.js';
import {traffic} from './seventh.js';

const {PI,abs}=Math;
const colours=[0xc1c5ce,0x1f2531,0xf5f2e2,0x783734,0x424343,0x173350,0xa5a19f,0x272733];

// The roof meter and the door stripe give the cabs their silhouette.
// Lamps and glass read the same patch of sky as the street underneath.
function body(T,light){
 return new T.ShaderMaterial({uniforms:light.shared,vertexColors:true,side:T.DoubleSide,
   defines:{LAUNCH_WALLS:light.shared.walls.value.length},
   vertexShader:`
     varying vec3 p,N,base;
     varying float coat;
     void main(){
       coat=step(.999,min(color.r,min(color.g,color.b)));
       p=(instanceMatrix*vec4(position,1.)).xyz;
       N=mat3(instanceMatrix)*normal;
       base=mix(color,instanceColor,coat);
       gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
     }`,
   fragmentShader:neon+`
     varying vec3 p,N,base;
     varying float coat;
     uniform sampler2D launchFilm;
     uniform float filmLive;
     uniform vec4 walls[LAUNCH_WALLS];
     uniform vec3 edges[LAUNCH_WALLS];
     // Project an actual LED cabinet into the curved side glass. No
     // environment capture and no extra texture uploads per car.
     vec3 passing(vec3 r,float wet){
       vec3 light=vec3(0.);
       for(int i=0;i<LAUNCH_WALLS;i++){
         vec3 edge=edges[i];
         vec2 face=vec2(-edge.y,edge.x);
         vec3 d=p-walls[i].xyz;
         float side=dot(d.xz,face),den=-dot(r.xz,face);
         if(den<.085||side<0.||side>den*65.)continue;
         float travel=side/den;
         vec3 hit=d+travel*r;
         vec2 uv=vec2(dot(hit.xz,edge.xy),hit.y)/vec2(edge.z,walls[i].w);
         vec2 border=min(uv,1.-uv);
         if(min(border.x,border.y)<=0.)continue;
         float fade=smoothstep(0.,.024+wet*.042,min(border.x,border.y));
         uv.x*=edge.z*.5625/walls[i].w;
         vec3 image=vec3(.36,.037,.011);
         if(uv.x<1.)image=textureLod(launchFilm,uv,0.).rgb;
         light+=image*image*fade*(1.-smoothstep(32.,65.,travel));
       }
       return light;
     }
     void main(){
       vec3 v=normalize(cameraPosition-p),n=normalize(N);
       n*=dot(n,v)<0.?-1.:1.;
       // Window tint is 0x1c3043 in sRGB, a .0445 blue-red difference
       // after conversion to linear. Keep seals and chrome out of the mask.
       float glass=(1.-coat)*step(.04,base.b-base.r)*(1.-step(.022,base.r));
       vec3 r=reflect(-v,n);
       vec3 c=base*(splash(p,n)+.172)+.003;
       vec3 image=splash(p+r*1.3,r);
       float fresnel=1.-clamp(dot(n,v),0.,1.);
       vec2 q=(r.xz*.885-p.xz*.0137)/(abs(r.y)+.248);
       float signFace=(1.-smoothstep(.343,.39,abs(fract(q.x)-.5)))*(1.-smoothstep(.35,.43,abs(fract(q.y)-.5)));
       c+=image*(.054+.289*glass+.145*coat+.415*fresnel*fresnel)*(.354+.76*signFace);
       float nearBody=1.-smoothstep(21.,35.,distance(cameraPosition,p));
       if(filmLive>.5&&r.y>.04&&glass+coat>.5&&nearBody>0.){
         c+=passing(r,coat)*nearBody*(.13*coat+.465*glass+.41*fresnel);
       }
       c*=.64+.36*smoothstep(-.126,.51,p.y);
       gl_FragColor=vec4(mist(p,c),1.);
       #include <tonemapping_fragment>
       #include <colorspace_fragment>
     }`
 })
}

function marker(T){
 return new T.ShaderMaterial({vertexColors:true,side:T.DoubleSide,
   vertexShader:`
     varying vec3 col;
     void main(){
       vec3 p=(instanceMatrix*vec4(position,1.)).xyz;
       float beam=position.z<0.?7.43:mix(1.42,7.21,instanceColor.r);
       col=color*(position.y>1.?2.67:beam)*exp(-.0029*distance(cameraPosition,p));
       gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
     }`,
   fragmentShader:`
     varying vec3 col;
     void main(){
       gl_FragColor=vec4(col,1.);
       #include <tonemapping_fragment>
       #include <colorspace_fragment>
     }`
 })
}

function meter(part,sign,estate){
 const y=estate?1.472:1.379;
 part.box(0x231f22,0,y,.186,.811,.058,.458);
 part.box(0x181a1c,0,y+.137,.186,.599,.237,.295);
 sign.box(0xffcb76,0,y+.157,.186,.597,.177,.315);
 for(const s of [-1,1]){
   part.box(0x100e14,.302*s,y+.119,.186,.042,.209,.315);
   const a=estate?.822:.769;
   for(const z of [-.531,.478])part.box(0x191b1c,.939*s,.613,z,.009,.032,a);
   part.disc(0x141313,.938*s,.543,-.275,.127,.027);
   for(const j of [-1,0,1])part.box(0xec9b23,.953*s,.547,-.276+.05*j,.008,.11-.026*abs(j),.024);
   for(let j=0;j<3;j++)part.box(0x201820,.119*s+j*.024*s,y+.157,.186-.161*s,.012,.073,.016)
 }
}
function distant(batch,estate){
 const p=batch(),black=0x202027;
 p.loft(0xffffff,[[-1.964,.747,.62],[-1.296,.921,.798],[1.26,.93,.931],[1.956,.824,.95]],.214);
 p.loft(0x1c3043,[[-1.128,.831,.794],[-.41,.721,estate?1.46:1.34],[estate?1.25:.62,.701,estate?1.46:1.34],[1.595,.812,.953]],.704);
 p.box(0xffffff,0,estate?1.443:1.335,estate?.39:.114,1.364,.056,estate?1.53:1.094);
 for(const x of [-.843,.843])for(const z of [-1.22,1.22])p.box(black,x,.271,z,.23,.54,.603);
 return p
}

// Short additive pools follow the emitters. Their long reflections come
// from the moving lamp geometry in the planar pass, including on turns.
function spill(T){
 const g=new T.PlaneGeometry(1,1);
 g.rotateX(-PI*.5);g.scale(5.41,1,13.6);g.translate(0,-.124,-2.62);
 const mat=new T.ShaderMaterial({
   transparent:true,depthWrite:false,blending:T.CustomBlending,
   blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor,
   vertexShader:`
     varying vec2 q;varying float brake;
     void main(){
       q=position.xz;brake=instanceColor.r;
       gl_Position=projectionMatrix*viewMatrix*instanceMatrix*vec4(position.x,.006,position.z,1.);
     }`,
   fragmentShader:`
     varying vec2 q;varying float brake;
     void main(){
       float x=abs(q.x),z=q.y,g=max(0.,-z-1.862);
       float cone=(1.-smoothstep(.09,.64+.221*g,abs(x-.56)))*smoothstep(1.78,2.6,-z)*(1.-smoothstep(.52,7.24,g));
       float red=(1.-smoothstep(.0,.823,abs(x-.586)))*smoothstep(1.864,2.14,z)*(1.-smoothstep(2.19,4.13,z));
       float shade=(1.-smoothstep(.647,1.332,x))*(1.-smoothstep(1.562,2.264,abs(z)));
       gl_FragColor=vec4(vec3(.197,.204,.222)*cone+vec3(.22,.005,.001)*red*(.49+brake),shade*.91);
     }`
 });
 return [g,mat]
}

export function yellowCabs(T,scene,light){
 const engine=traffic(),{fleet}=engine;
 const {batch,dispose}=vehicleParts(T);
 const coat=body(T,light),bulbs=marker(T),all=[],matrix=new T.Object3D(),hub=new T.Object3D(),colour=new T.Color();
 function set(geo,mat,n=fleet.length){
   const m=new T.InstancedMesh(geo,mat,n);m.frustumCulled=false;
   m.instanceMatrix.setUsage(T.DynamicDrawUsage);m.count=0;
   all.push(m);scene.add(m);return m
 }
 const trim=batch();lenses(trim);
 const fronts=set(trim.geometry(),bulbs),shadows=set(...spill(T)),wheels=set(alloyWheel(batch,false),coat,fleet.length*4);
 const models=[false,true].map(estate=>{
   const part=batch(),roof=batch(),sign=batch();shell(part,estate);meter(roof,sign,estate);
   return {near:set(part.geometry(),coat),far:set(distant(batch,estate).geometry(),coat),
     cab:set(roof.geometry(),coat),meter:set(sign.geometry(),bulbs)}
 });
 dispose();
 // The wheel and meter meshes use white for their fixed, unpainted trim.
 for(const m of all){m.setColorAt(0,colour.set(0xffffff));m.instanceColor.setUsage(T.DynamicDrawUsage)}
 function place(mesh,paint,m=matrix.matrix){
   mesh.setMatrixAt(mesh.count,m);mesh.setColorAt(mesh.count++,paint)
 }
 function step(dt,time,p,walkers){
   engine.step(dt,time,p,walkers);
   for(const m of all)m.count=0;
   for(const car of fleet){
     const range=(car.x-p.x)**2+(car.z-p.z)**2;
     if(range>244*244)continue;
     const estate=car.id%7<3,model=models[+estate],near=range<68*68;
     matrix.position.set(car.x,-.129+car.height,car.z);
     matrix.rotation.set(car.pitch,car.yaw,0,'YXZ');matrix.updateMatrix();
     place(near?model.near:model.far,colour.set(car.cab?0xffaf13:colours[car.id%8]));
     colour.setRGB(car.brake,0,0);
     place(fronts,colour);
     if(car.cab){
       colour.setRGB(1,1,1);place(model.cab,colour);place(model.meter,colour)
     }
     // Only the sprung mass pitches. Keep all four contact patches
     // and the lamps' spill fixed to the road as the body compresses.
     if(range>=110*110)continue;
     matrix.position.y=-.129;
     matrix.rotation.x=0;matrix.updateMatrix();
     place(shadows,colour.setRGB(car.brake,0,0));colour.setRGB(1,1,1);
     if(near)for(const x of [-1,1])for(const z of [-1,1]){
       hub.position.set(.826*x,.321,1.22*z);hub.scale.setScalar(.321);
       hub.rotation.set(-car.travel/.321,z<0?car.steer:0,0,'YXZ');
       if(x<0)hub.rotateY(PI);
       hub.updateMatrix();
       place(wheels,colour,hub.matrix.premultiply(matrix.matrix))
     }
   }
   for(const mesh of all)if(mesh.count){
     mesh.instanceMatrix.needsUpdate=true;mesh.instanceColor.needsUpdate=true
   }
 }
 return {...engine,step}
}
