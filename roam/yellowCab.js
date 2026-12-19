import {neon} from './timesLight.js';
import {flank,shell,lenses,alloyWheel,vehicleParts} from './trafficSkin.js';
import {cabins} from './cabins.js';
import {traffic} from './seventh.js';

const {PI,abs}=Math;
const colours=[0xc1c5ce,0x1f2531,0xf5f2e2,0x783734,0x424343,0x173350,0xa5a19f,0x272733];

// The roof meter and the door stripe give the cabs their silhouette.
// Lamps and glass read the same patch of sky as the street underneath.
function body(T,light,windows=false){
 return new T.ShaderMaterial({uniforms:light.shared,vertexColors:true,side:windows?T.FrontSide:T.DoubleSide,transparent:windows,depthWrite:!windows,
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
       float fade=clamp(dot(n,v),0.,1.),fresnel=1.-fade;
       float edge=fresnel*fresnel*(.32+.68*fresnel);
       float finish=coat+glass;
       float trim=smoothstep(.038,.25,max(max(base.r,base.g),base.b));
       vec3 c=base*(splash(p,n)*(.85+.15*fade)+.113)+.002;
       // The line of shop fronts follows the street's horizon. Dark
       // road, lit windows and sky merge more softly in satin trim.
       vec3 image=splash(p+1.8*r,r);
       float level=r.y+.077*r.x-.018*sin(p.z*.69);
       float skyline=smoothstep(.035,.28,level)*(1.-smoothstep(.37,.83,level));
       float fluorescent=1.-smoothstep(.0,.032+.055*(1.-finish),abs(level-.251));
       float shine=finish+.61*trim*(1.-finish);
       vec3 strip=mix(vec3(.82,.863,1.),vec3(1.,.611,.34),smoothstep(-.28,.73,r.z));
       c+=image*(.051+.43*skyline+fluorescent*.49)*(.338*coat+.51*glass+.092*trim+.71*edge*shine);
       c+=strip*fluorescent*shine*(.044+.31*edge);
       float nearBody=1.-smoothstep(21.,35.,distance(cameraPosition,p));
       if(filmLive>.5&&r.y>.04&&glass+coat>.5&&nearBody>0.){
         c+=passing(r,coat)*nearBody*(.13*coat+.465*glass+.41*fresnel);
       }
       c*=.38+.62*smoothstep(-.1,.54,p.y);
       float pane=mix(.285+.57*edge,1.,smoothstep(19.,32.,distance(p,cameraPosition)));
       gl_FragColor=vec4(mist(p,c),mix(1.,pane,glass));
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
       float beam=position.z<0.?mix(1.24,6.38,step(.73,color.b)):mix(1.31,6.33,instanceColor.r);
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
   // Readable from either approach. The ink sits on the light box.
   const glyph=(x,w,b,h,angle=0)=>part.box(0x171418,s*x,y+.157+b,.186+.163*s,w,h,.009,0,0,angle*s);
   glyph(-.183,.101,.045,.026);glyph(-.183,.028,0,.111);
   glyph(-.089,.024,0,.119,-.304);glyph(-.051,.024,0,.119,.304);glyph(-.07,.065,-.021,.019);
   glyph(.053,.027,0,.133,.609);glyph(.053,.027,0,.133,-.609);
   glyph(.164,.03,0,.108);glyph(.164,.081,.045,.023);glyph(.164,.081,-.045,.023);
   part.patch(0x191b1c,28,1,(u,v)=>{
     const z=-.79+1.584*u,y=.575+.025*v+.027*z;
     return [s*(flank(y,z)+.007),y,z]
   });
   part.disc(0x141313,.932*s,.532,-.297,.126,.023);
   part.box(0xfba912,.949*s,.569,-.297,.01,.036,.142);
   part.box(0xfba912,.949*s,.509,-.297,.01,.101,.041);
   for(let j=0;j<17;j++)part.patch(0x18181b,1,1,(u,v)=>{
     const z=-.75+.087*j+.044*u,y=.343+.028*(v+j%2);
     return [s*(flank(y,z)+.006),y,z]
   })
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
       float cone=exp(-2.61*pow(abs(x-.61)/(.5+.282*g),2.))*smoothstep(.18,1.54,g)*(1.-smoothstep(.8,6.28,g));
       float red=(1.-smoothstep(.0,.823,abs(x-.586)))*smoothstep(1.864,2.14,z)*(1.-smoothstep(2.19,4.13,z));
       float shade=(1.-smoothstep(.647,1.332,x))*(1.-smoothstep(1.562,2.264,abs(z)));
       gl_FragColor=vec4(vec3(.079,.082,.093)*cone+vec3(.146,.005,.001)*red*(.49+brake),shade*.91);
     }`
 });
 return [g,mat]
}

export function yellowCabs(T,scene,light){
 const engine=traffic(),{fleet}=engine;
 const {batch,dispose}=vehicleParts(T);
 const coat=body(T,light),tint=body(T,light,true),bulbs=marker(T),all=[],matrix=new T.Object3D(),hub=new T.Object3D(),colour=new T.Color();
 const inside=cabins(T,batch,fleet.length,-1,true);
 all.push(inside.mesh);scene.add(inside.mesh);
 function set(geo,mat,n=fleet.length){
   const m=new T.InstancedMesh(geo,mat,n);m.frustumCulled=false;
   m.instanceMatrix.setUsage(T.DynamicDrawUsage);m.count=0;
   all.push(m);scene.add(m);return m
 }
 const trim=batch();lenses(trim);
 const fronts=set(trim.geometry(),bulbs),shadows=set(...spill(T)),wheels=set(alloyWheel(batch,false),coat,fleet.length*4);
 const models=[false,true].map(estate=>{
   const part=batch(),glass=batch(),roof=batch(),sign=batch();shell(part,estate,glass);meter(roof,sign,estate);
   return {near:set(part.geometry(),coat),far:set(distant(batch,estate).geometry(),coat),
     glass:set(glass.geometry(),tint),cab:set(roof.geometry(),coat),meter:set(sign.geometry(),bulbs)}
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
     if(near)place(model.glass,colour);
     if(range<36*36)inside.place(inside.mesh.count,matrix.matrix,car.id,car,dt,p);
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
