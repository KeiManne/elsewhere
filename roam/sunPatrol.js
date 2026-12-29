// Sunport's two generations of sentries share the same walking rig. Each
// rigid assembly is instanced across every formation, including its lights.
import {wash} from './skiffWake.js';
const {sin,cos,PI,abs,min,max,hypot,atan2,sqrt,exp,floor}=Math;
const sides=[-1,1],turn=2*PI,half=PI/2;
const tar=0x19191e,band=0x292a2b,silver=0x515960,steel=0x394149,brass=0xb4804f,
      sand=0xe3c79e,bone=0xffe5c3,oxide=0xa67356,gunmetal=0x2b3439,
      bright=0xfde4b2,relay=0xff5525,cell=0x89f0ff;

export function foundry(T,root,sunward,louvre=''){
 const twins=!!louvre;
 const panel=new T.MeshStandardMaterial({vertexColors:true,roughness:.378,metalness:.44});
 const clock={value:0};
 if(twins)panel.defines={CANTINA:1};
 panel.onBeforeCompile=s=>{
   s.uniforms.clock=clock;s.uniforms.sunward={value:sunward};
   const pre='varying vec3 plate; varying float polish;\n';
   s.vertexShader=pre+'attribute float surface;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nplate=position;polish=surface;');
   s.fragmentShader=pre+louvre+'uniform float clock;uniform vec3 sunward;\n'+s.fragmentShader.replace('#include <color_fragment>',`
     #include <color_fragment>
     vec3 q=fract(floor(plate*211.)*.1031);
     q+=dot(q,q.zyx+31.32);
     float chip=fract((q.x+q.y)*q.z);
     float closeUp=1.-smoothstep(3.5,11.,vViewPosition.z);
     float scuff=smoothstep(.942,1.,chip)*closeUp;
     diffuseColor.rgb*=1.+closeUp*(.19*chip-.11)-.43*scuff;
     diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.17,.1,.063),.046+.028*sin(34.*plate.y+plate.z*8.));
   `).replace('#include <roughnessmap_fragment>',`
     #include <roughnessmap_fragment>
     roughnessFactor=.692-.197*min(1.,polish)+.071*chip*closeUp;
   `).replace('#include <metalnessmap_fragment>',`
     #include <metalnessmap_fragment>
     metalnessFactor=.07+.58*min(1.,polish);
   `).replace('#include <opaque_fragment>',`
     vec3 e=normalize(vViewPosition);
     vec3 r=inverseTransformDirection(reflect(-e,normal),viewMatrix);
     float edge=pow(1.-clamp(dot(e,normal),0.,1.),3.2);
     float alloy=step(.6,polish);
     vec3 horizon=mix(vec3(.32,.176,.092),vec3(.241,.294,.368),smoothstep(-.37,.21,r.y));
     float streak=pow(max(0.,1.-abs(r.y-.14)),12.);
     float sun=pow(max(0.,dot(r,sunward)),27.);
     outgoingLight+=diffuseColor.rgb*horizon*(.6+polish);
     outgoingLight+=mix(vec3(.14,.093,.048),vec3(.116,.142,.16),alloy)*edge;
     outgoingLight+=vec3(.059,.065,.076)*streak*polish+sun*vec3(.32,.232,.147)*polish;
     outgoingLight+=vec3(.042,.056,.074)*alloy*diffuseColor.rgb.b;
     #ifdef CANTINA
       // Use the same window projection as the stone. A moving shoulder
       // catches the sun only as it crosses a gap in the louvres.
       vec3 p=cameraPosition-(vec4(vViewPosition,0.)*viewMatrix).xyz;
       vec3 N=inverseTransformDirection(normal,viewMatrix);
       float slot=pane(p);
       float warm=pow(max(0.,dot(r,normalize(vec3(-1.,.26,.17)))),8.);
       float bay=pow(max(0.,dot(r,normalize(vec3(1.,.34,-.24)))),11.);
       outgoingLight*=vec3(.59,.496,.45)+.31*slot;
       outgoingLight+=vec3(1.,.643,.318)*slot*(.42*max(0.,dot(N,sunward))+.83*sun);
       outgoingLight+=vec3(.73,.308,.091)*warm+vec3(.23,.424,.54)*bay;
     #endif
     if(polish>1.5)outgoingLight=vColor.rgb*(1.55+.39*cos(clock*4.));
     #include <opaque_fragment>
   `)
 };
 const cube=new T.BoxGeometry(),bar=new T.CylinderGeometry(.5,.5,1,9),orb=new T.SphereGeometry(.5,12,8);
 const tool=new T.Object3D(),p=new T.Vector3(),tint=new T.Color();
 let pos=[],idx=[],colors=[],surface=[];
 const pieces=[];
 function vertex(x,y,z,c){
   tint.setHex(c);pos.push(x,y,z);colors.push(tint.r,tint.g,tint.b);
   surface.push(c===cell||c===relay||c===bright?2:c===silver||c===steel||c===gunmetal?.867:c===band||c===tar?.633:.273)
 }
 function add(g,c,x,y,z,w,h,d,rx=0,ry=0,rz=0){
   tool.position.set(x,y,z);tool.rotation.set(rx,ry,rz,'YXZ');tool.scale.set(w,h,d);tool.updateMatrix();
   const start=pos.length/3;
   for(let i=0;i<g.attributes.position.count;i++){
     p.fromBufferAttribute(g.attributes.position,i).applyMatrix4(tool.matrix);
     vertex(p.x,p.y,p.z,c)
   }
   for(const i of g.index.array)idx.push(i+start)
 }
 const box=(...args)=>add(cube,...args),oval=(...args)=>add(orb,...args);
 const peg=(c,x,y,z,w,h)=>add(bar,c,x,y,z,w,h,w);
 const pivot=(c,x,y,z,r,h)=>add(bar,c,x,y,z,r,h,r,0,0,half);
 const boss=(c,x,y,z,r,h)=>add(bar,c,x,y,z,r,h,r,half);
 // Cross sections describe a rounded casting from heel to crown. Each ring
 // carries its own centre, letting the armour arch forward over the neck.
 function shell(c,rows,round=.76,n=12){
   const pow=v=>Math.sign(v)*Math.pow(abs(v),round);
   let offset=pos.length/3;
   for(const [y,w,d,z=0,x=0] of rows){
     const k=pos.length/3;
     for(let i=0;i<n;i++){
       const a=turn*i/n;
       vertex(x+w*pow(sin(a)),y,z+d*pow(cos(a)),c)
     }
     if(k>offset)for(let i=0;i<n;i++){
       const a=k+i,b=k+(i+1)%n;
       idx.push(a-n,b-n,b,a-n,b,a)
     }
   }
   const top=pos.length/3-n;
   for(let i=1;i<n-1;i++)idx.push(offset,offset+i+1,offset+i,top,top+i,top+i+1)
 }
 function bake(castShadow=true){
   const g=new T.BufferGeometry();
   g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('color',new T.Float32BufferAttribute(colors,3));
   g.setAttribute('surface',new T.Float32BufferAttribute(surface,1));g.setIndex(idx);g.computeVertexNormals();g.computeBoundingSphere();
   const mesh=new T.InstancedMesh(g,panel,twins?4:56);
   mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);mesh.frustumCulled=false;
   mesh.castShadow=castShadow;mesh.receiveShadow=true;mesh.count=0;root.add(mesh);pieces.push(mesh);
   pos=[];idx=[];colors=[];surface=[];return mesh
 }
 const mobileShadow=!!(root.parent?.userData?.touchAuto||root.parent?.userData?.lowPower);
 function build(heavy){
   if(heavy){
     // A high, swept shoulder mantle with a plated breast and a deep
     // concertina waist. A dark gap separates the two chest castings.
     shell(band,[[-.103,.16,.142],[.041,.233,.16],[.228,.2,.125],[.53,.284,.15]]);
     for(let i=0;i<7;i++)box(i===0?steel:gunmetal,0,.09+i*.045,.126,.273+i*.017,.029,.064);
     shell(steel,[[.276,.194,.18,.024],[.335,.354,.224],[.612,.408,.222,-.012],[.774,.374,.204,-.061],[.882,.218,.143,-.117],[.925,.085,.054,-.161]],.963,16);
     for(const s of sides){
       shell(silver,[[.277,.037,.052,.144,.251*s],[.408,.144,.079,.171,.207*s],[.618,.182,.088,.188,.196*s],[.744,.143,.064,.166,.194*s],[.843,.032,.038,.115,.157*s]],.82);
       oval(gunmetal,s*.393,.646,.018,.271,.389,.378);
       pivot(tar,s*.424,.639,.003,.253,.253);pivot(silver,s*.531,.639,.003,.173,.059);
       pivot(band,s*.562,.639,.003,.083,.037);
       pivot(tar,s*.166,-.018,-.018,.227,.137);
       box(steel,s*.152,.136,.072,.043,.331,.049,-.127,0,-s*.156)
     }
     box(tar,0,.586,.267,.028,.282,.027);
     boss(relay,-.19,.619,.276,.034,.02);
     boss(tar,.229,.561,.273,.071,.018);
     boss(brass,.229,.561,.289,.046,.023);
     box(band,0,.641,-.249,.251,.239,.143)
   }else{
     // Compact abdomen inside the open racks and the high radio pack.
     oval(tar,0,0,0,.29,.158,.203);
     for(const s of sides){
       pivot(oxide,s*.132,0,0,.123,.088);
       peg(steel,s*.051,.173,0,.027,.259);
       box(sand,s*.149,.141,-.019,.034,.272,.057,0,0,-s*.121)
     }
     peg(tar,0,.153,0,.041,.292);peg(brass,0,.212,0,.113,.057);
     shell(sand,[[.214,.108,.069,.018],[.257,.131,.098,.024],[.411,.191,.127,.026],[.514,.171,.099],[.581,.066,.057,-.033]],.569);
     box(oxide,0,.371,.148,.076,.154,.026);box(bone,0,.454,.158,.128,.066,.019);
     for(let j=0;j<3;j++)box(tar,.093,.37+j*.03,.142,.064,.012,.013);
     boss(relay,-.084,.427,.149,.022,.014);
     box(oxide,0,.377,-.146,.198,.382,.148);box(sand,0,.403,-.231,.186,.343,.067);
     for(const x of [-.074,.074]){peg(tar,x,.616,-.218,.018,.256);peg(sand,x,.752,-.218,.026,.102)}
     peg(steel,0,.611,-.039,.053,.218);peg(bone,0,.595,-.039,.085,.085);
     for(const s of sides){
       pivot(steel,s*.195,.481,0,.114,.122);
       pivot(sand,s*.247,.481,0,.092,.037)
     }
     // A luminous cargo tool carried crossways in both hands.
     box(tar,.046,.297,.269,.643,.078,.077,0,.021,-.097);
     box(band,.153,.289,.269,.233,.118,.103,0,0,-.097);
     box(steel,-.247,.324,.269,.152,.108,.103,0,0,-.097);
     box(cell,-.244,.326,.326,.088,.019,.01);
     pivot(steel,.427,.263,.269,.061,.234);pivot(tar,.55,.263,.269,.091,.069);
     pivot(cell,.586,.263,.269,.049,.011)
   }
   const chest=bake();
   if(heavy){
     shell(gunmetal,[[0,.069,.096,.111],[.037,.101,.1,.087],[.208,.102,.134,.049],[.297,.065,.101,.023],[.322,.037,.044,.014]],.834);
     shell(silver,[[.166,.052,.038,.166],[.219,.077,.052,.134],[.287,.041,.052,.082]],.68);
     box(tar,0,.147,.187,.122,.054,.047);box(relay,0,.152,.214,.073,.013,.014);
     for(const s of sides)box(brass,s*.071,.103,.165,.016,.096,.041,-.161)
   }else{
     shell(sand,[[-.111,.034,.051,.226],[-.097,.051,.062,.217],[.012,.051,.07,.188],[.039,.067,.148,.103],[.081,.083,.177,.057],[.158,.089,.147,.037],[.212,.071,.101,.014],[.235,.033,.051,.018]],.679);
     box(oxide,0,-.047,.279,.046,.081,.012,.127);
     for(const s of sides){
       oval(tar,s*.064,.094,.157,.038,.081,.065,-.416);
       oval(band,s*.071,.104,.173,.019,.043,.022);
       pivot(steel,s*.072,.081,-.027,.057,.044);
       box(tar,s*.032,-.087,.266,.017,.034,.02)
     }
     peg(oxide,0,-.014,.002,.059,.087)
   }
   const head=bake();
   const arms=sides.map(s=>{
     if(heavy){
       pivot(steel,0,0,0,.285,.237);
       shell(gunmetal,[[-.403,.074,.071,.013],[-.281,.087,.104,.028],[-.086,.11,.126],[.047,.121,.158,-.024],[.133,.077,.085,-.016]],.851);
       pivot(band,s*.088,-.334,.008,.133,.083);
       shell(silver,[[-.306,.037,.029,.112],[-.101,.074,.04,.118],[.011,.065,.033,.134]],.89)
     }else{
       box(sand,0,-.127,.005,.074,.276,.069,-.11,0,.029*s);
       box(oxide,0,-.139,-.028,.034,.177,.023,-.11);
       pivot(steel,0,-.247,.032,.104,.087);
       pivot(bone,s*.044,-.247,.032,.061,.018)
     }
     const upper=bake();
     if(heavy){
       shell(steel,[[-.419,.09,.069,.016],[-.363,.126,.137,.022],[-.163,.112,.123],[0,.09,.089]],.826);
       pivot(band,0,-.39,.023,.132,.183);
       for(let i=0;i<3;i++)box(silver,(i-1)*.052,-.476,.061,.045,.146,.063,-.26);
       box(gunmetal,-s*.087,-.466,.109,.039,.089,.054,.28,0,s*.28);
       for(let i=0;i<2;i++){
         box(gunmetal,s*.114,-.199,(i-.5)*.109,.087,.389,.082);
         box(tar,s*.114,-.409,(i-.5)*.109,.071,.041,.076);
         box(cell,s*.114,-.43,(i-.5)*.109,.042,.011,.041)
       }
     }else{
       box(oxide,0,-.104,.093,.055,.271,.063,-.91);
       box(bone,s*.028,-.108,.11,.026,.243,.031,-.91);
       box(sand,-s*.038,-.183,.21,.145,.069,.064);
       for(let i=0;i<3;i++)box(sand,-s*.035+(i-1)*.034,-.153,.236,.021,.089,.024,-.17)
     }
     return {upper,lower:bake(!mobileShadow)}
   });
   const l=heavy?.562:.492;
   const size=heavy?.114:.066;
   shell(heavy?gunmetal:sand,[[-l,size*.64,size*.68],[.11-l,size*.74,size*.91],[-.119,size,size+.009],[-.036,size*.86,size]],.759,9);
   pivot(band,0,-l,0,size*1.896,size*1.844);
   pivot(heavy?silver:bone,0,-l,0,size*1.24,size*2.049);
   box(heavy?silver:oxide,0,-l*.5,size,.057,l*.621,.035,.103);
   const thigh=bake();
   box(heavy?steel:sand,0,-l*.47,.029,size*1.11,l*.873,size*.817,.052);
   peg(band,0,-l*.5,-size*.565,size*.741,l*.925);
   pivot(steel,0,-l,0,size*1.16,size*1.73);
   box(heavy?silver:bone,0,-l*.227,.078,size*1.25,.172,.046,-.14);
   const shin=bake(!mobileShadow);
   shell(heavy?steel:sand,[[-.1,size*.897,.179,.099],[-.063,size,.188,.099],[.02,size*.71,.101,.021],[.051,size*.58,.048]],.55,9);
   box(tar,0,-.102,.102,size*1.816,.026,.331);
   return {chest,head,arms,thigh,shin,foot:bake(!mobileShadow),l}
 }
 const frames=[twins?null:build(false),build(true)];
 return {frames,pieces,clock}
}

// The two front patrols circle either side of the runway.
// Each file follows its own offset from the same measured length spline.
// Lift across a whole file. A narrow peak over each helmet makes
// the lens bounce on a sideways walk. Keep extra room at the eye.
export function patrolHeight(d2,heavy,ray){
 if(ray)return (heavy?2.26:2.065)-.066*d2;
 return (heavy?2.54:2.23)-.31*d2
}

export function sunPatrol(T,scene,h,api,sx,sz){
 const root=new T.Group();scene.add(root);root.position.set(sx,0,sz);
 const ground=(x,z)=>h(sx+x,sz+z);
 const sun=scene.children.find(o=>o.isDirectionalLight&&o.castShadow);
 const sunward=new T.Vector3(-38,12,-65).normalize();
 const {frames,pieces,clock}=foundry(T,root,sunward);
 const crews=[],tmp=new T.Vector3(),forward=new T.Vector3();
 let near=null,px=0,pz=0;
 function route(points,offset,rows,speed){
   const track=new T.CatmullRomCurve3(points.map(([x,z])=>new T.Vector3(x,0,z)),true);
   const distance=track.getLength(),units=[];
   for(let i=0;i<rows;i++)for(const lane of [-1,0,1]){
     units.push({lane,back:i*1.951,heavy:i===0&&(lane!==0||rows>2),x:0,z:0,range:Infinity,look:0,brace:0,feet:[{},{}]})
   }
   crews.push({units,track,distance,speed,value:offset,march:0,pace:1})
 }
 route([[6.67,30.9],[6.95,39.87],[13.1,44.16],[26.7,42.6],[30.84,36.82],[27.27,27.27],[17.118,26.55],[10.638,26.728]],3.39,3,1.27);
 route([[-6.74,39.3],[-7.18,29.85],[-14.12,26.85],[-24.71,27.45],[-29.68,35.58],[-21.65,41.87],[-12.05,42.39]],7.1,3,1.36);
 route([[36.1,2.6],[36.44,13.3],[39.8,18.34],[45.47,18.3],[49.03,13.5],[49.67,1.6],[49.31,-11.72],[46.4,-18.21],[40.21,-18.53],[36.14,-13.2]],12,2,1.22);

 // Two batches for all heel contacts and dust. The soft grit puffs face
 // the camera so the heel strike reads even along the line of march.
 const plane=new T.PlaneGeometry();
 function scatter(puff){
   const material=new T.ShaderMaterial({
     transparent:true,depthWrite:false,side:T.DoubleSide,
     vertexShader:`
       varying vec2 coord;
       varying float opacity;
       void main(){
         coord=uv*2.-1.;
         opacity=length(instanceMatrix[2].xyz);
         ${puff?`
           vec4 p=modelViewMatrix*instanceMatrix[3];
           p.xy+=position.xy*vec2(instanceMatrix[0].x,instanceMatrix[1].y);
           gl_Position=projectionMatrix*p;`:`
           gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);`}
       }`,
     fragmentShader:`
       varying vec2 coord;
       varying float opacity;
       void main(){
         vec2 p=coord;
         ${puff?`
           float w=sin(p.x*7.+p.y*4.)*.092+sin(p.x*13.-p.y*7.)*.047;
           p.y+=w+.18*sin(p.x*4.);
           float a=1.-smoothstep(.03,1.,dot(p,p));
           gl_FragColor=vec4(.994,.742,.478,a*a*opacity*(.96+w));`:`
           gl_FragColor=vec4(.064,.037,.054,opacity*(1.-smoothstep(.018,.95,dot(p,p))));`}
       }`
   });
   material.forceSinglePass=true;
   const m=new T.InstancedMesh(plane,material,48);
   m.frustumCulled=false;m.count=0;root.add(m);pieces.push(m);return m
 }
 const dust=scatter(true),shade=scatter(false);dust.renderOrder=1;
 // A soft penumbra anchors each figure even on the shaded side of the
 // ridge. Sample the actual terrain at each row so it folds over the lip.
 const bands=[[-.34,.28,0],[0,.42,.47],[.43,.39,.42],[.8,.38,.426],[1.17,.37,.43],[1.6,.46,.426],[2.03,.56,.415],[2.43,.61,.384],[2.83,.65,.342],[3.18,.63,.297],[3.52,.55,.207],[3.86,.46,.103],[4.19,.33,0]];
 const count=crews.reduce((n,g)=>n+g.units.length,0),columns=5,perDroid=columns*bands.length,verts=count*perDroid;
 const cast=new T.BufferGeometry(),positions=new T.BufferAttribute(new Float32Array(verts*3),3),opacity=new T.BufferAttribute(new Float32Array(verts*2),2),indices=[];
 for(let i=0;i<verts;i+=columns){
   if((i+columns)%perDroid===0)continue;
   for(let j=i;j<i+columns-1;j++)indices.push(j,j+1,j+columns,j+1,j+columns+1,j+columns)
 }
 cast.setAttribute('position',positions.setUsage(T.DynamicDrawUsage));cast.setAttribute('opacity',opacity.setUsage(T.DynamicDrawUsage));cast.setIndex(indices);
 const trail=new T.Mesh(cast,new T.ShaderMaterial({
   depthWrite:false,transparent:true,side:T.DoubleSide,forceSinglePass:true,
   vertexShader:'attribute vec2 opacity; varying vec2 fade; void main(){ fade=opacity; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
   fragmentShader:'varying vec2 fade; void main(){gl_FragColor=vec4(.109,.063,.094,fade.y*(1.-smoothstep(.014,1.,abs(fade.x))));}'
 }));
 trail.frustumCulled=false;root.add(trail);
 let drawn=0,ax=0,az=0;
 function shadow(r){
   const width=r.heavy?1.18:.841,strength=min(1.,(35-r.range)/6)*(r.heavy?1:.79);
   for(const [offset,radius,density] of bands){
     for(let j=0;j<columns;j++){
       const offsetSide=2*j/(columns-1)-1,side=radius*offsetSide*width,wx=r.x+ax*offset-az*side,wz=r.z+az*offset+ax*side;
       positions.setXYZ(drawn,wx,ground(wx,wz)+.027,wz);
       opacity.setXY(drawn++,offsetSide,strength*density)
     }
   }
 }
 const basis=new T.Object3D(),helper=new T.Object3D(),world=new T.Matrix4(),arm=new T.Matrix4(),pivot=new T.Matrix4();
 function put(m,parent,x,y,z,rx=0,ry=0,rz=0,w=1,d=1,a=1){
   helper.position.set(x,y,z);helper.rotation.set(rx,ry,rz,'YXZ');if(m===shade)helper.rotateX(-half);
   helper.scale.set(w,d,a);helper.updateMatrix();
   if(parent)world.multiplyMatrices(parent,helper.matrix);else world.copy(helper.matrix);
   m.setMatrixAt(m.count++,world)
 }
 let skiffVx=0,skiffVz=0,skiffSpeed=0;
 function pose(r,group,dt,t){
   const {heavy,x,z,yaw,feet}=r;
   const {chest,head,arms,thigh,shin,foot,l}=frames[+heavy];
   const phase=group.march/1.44+r.lane*(heavy?.021:.073)-r.back*.05;
   const swing=sin(phase*turn),stride=group.pace,breath=sin(t*1.71+x);
   const gust=skiffSpeed>5?wash(x-px,z-pz,skiffVx,skiffVz,true):0;
   r.brace+=(gust-r.brace)*(api.reduced?1:1-exp(-dt*(gust>r.brace?11:3.6)));
   const brace=r.brace;
   // Solve both ankle contacts before placing the pelvis. On steep
   // dune faces the downhill leg sets the maximum reachable hip height.
   const c=cos(yaw),s=sin(yaw),grade=ground(x+s*.5,z+c*.5)-ground(x-s*.5,z-c*.5);
   const span=stride/sqrt(1+grade*grade*1.87);
   let hip=ground(x,z)+2*l+.037+.032*cos(phase*turn*2)*stride-.055*brace;
   for(let i=0;i<2;i++){
     const a=feet[i],u=a.u=phase+.5*i-floor(phase+.5*i);
     const k=a.step=max(0,(u-.5)*2);
     a.side=sides[i]*(heavy?.177:.119);
     a.reach=(u<.5?.36-u*1.44:-.36+.72*k*k*(3-2*k))*span;
     const wx=x+c*a.side+s*a.reach,wz=z-s*a.side+c*a.reach;
     a.y=ground(wx,wz);
     a.angle=-atan2(ground(wx+.24*s,wz+.24*c)-a.y,.24);
     const cross=(ground(wx+.16*c,wz-.16*s)-a.y)/.16;
     a.roll=atan2(cross*cos(a.angle),1);
     a.rise=.146*sin(PI*k)*stride;
     a.toe=a.y+.109*sqrt(1+grade*grade+cross*cross)+a.rise;
     hip=min(hip,a.toe+sqrt(4*l*l-a.reach*a.reach)-.004)
   }
   if(r.range<35)shadow(r);
   basis.position.set(x,hip,z);basis.rotation.set(0,yaw,0);basis.updateMatrix();
   const aim=atan2(px-x,pz-z)-yaw;
   const trackDist=skiffSpeed>7?13.5:6.67;
   const glance=min(1,max(0,(trackDist-r.range)/(skiffSpeed>7?5.8:3.51)))*max(-1.13,min(1.13,atan2(sin(aim),cos(aim))));
   r.look+=(glance-r.look)*(api.reduced?1:1-exp(-dt*(skiffSpeed>7?9.2:6.4)));
   const leanSide=brace*(r.look>=0?-.14:.14);
   put(chest,basis.matrix,0,0,0,.043+.038*stride+.17*brace,r.look*.21+swing*.094*stride,.021*swing+leanSide);
   pivot.copy(world);
   put(head,pivot,0,heavy?.652:.704,heavy?.035:-.024,.051+.064*breath+.065*abs(r.look)+.19*brace,r.look*(heavy?.42:.92),.025*swing-leanSide*.6);
   for(let i=0;i<2;i++){
     const side=sides[i],shoulder=heavy?.436:.216;
     const wave=heavy?side*.524*swing*stride:0;
     const shieldLift=brace*(heavy?.36:.28)*(i===0?1:.45);
     put(arms[i].upper,pivot,side*shoulder,heavy?.619:.481,0,wave-.066-shieldLift,0,side*(heavy?.112:.047)+side*.12*brace);
     arm.copy(world);
     put(arms[i].lower,arm,0,heavy?-.347:-.247,.027,heavy?-.348-.25*stride-.15*side*swing-.42*brace:-.786-.24*brace,heavy?0:-side*.062,0);
     const {u,step:a,reach:forwardReach,side:sideReach,y:sandY,angle,roll,rise,toe}=feet[i];
     const down=hip-toe;
     const bend=Math.acos(min(1,hypot(down,forwardReach)/(2*l)));
     const tilt=-atan2(forwardReach,down)-bend;
     put(thigh,basis.matrix,sideReach,0,0,tilt);
     put(shin,basis.matrix,sideReach,-l*cos(tilt),-l*sin(tilt),tilt+2*bend);
     put(foot,basis.matrix,sideReach,-down,forwardReach,angle+.277*sin(a*turn)*stride,side*.034,roll);
     if(r.range<35){
       const fade=min(1,(35-r.range)*.167);
       put(shade,basis.matrix,sideReach,sandY+.019-hip,forwardReach+.082,angle,0,roll,.59+rise,.825+rise,.79*fade*(1-4.1*rise));
       const age=(u+.49)%1;
       if(stride>.03&&age<.739&&r.range<27&&dust.count<48){
         const k=age/.739,drift=sideReach+side*(.06+.147*k),back=-.27-.83*k;
         const wx=x+c*drift+s*back+.34*k*k,wz=z-s*drift+c*back-.148*k;
         const size=(heavy?1.31:.96)*(.34+1.09*k);
         const haze=.47*min(1,(27-r.range)*.24)*stride*(1-k*k)*min(1,k*14);
         put(dust,null,wx,ground(wx,wz)+.083+.185*k,wz,0,0,0,size,size*.598,haze)
       }
     }
   }
   // Downdraft sand kick-up around braced sentries when the skiff whips past.
   if(brace>.16&&r.range<26&&dust.count<48){
     const k=(t*2.4+r.lane*.37+r.back*.21)%1;
     const dir=skiffSpeed>.1?1/skiffSpeed:0;
     const wx=x+skiffVx*dir*(.4+1.35*k)+sin(t*7+r.back)*.35,wz=z+skiffVz*dir*(.4+1.35*k)+cos(t*6+r.lane)*.35;
     const size=(heavy?1.45:1.15)*(.45+.95*k);
     const haze=.56*brace*(1-k*k)*min(1,k*10);
     put(dust,null,wx,ground(wx,wz)+.14+.42*k,wz,0,0,0,size,size*.64,haze)
   }
 }
 function update(dt,t,player,ride,vx=0,vz=0){
   px=player.x-sx;pz=player.z-sz;near=null;
   skiffVx=vx;skiffVz=vz;skiffSpeed=hypot(vx,vz);
   root.visible=hypot(px,pz)<123;
   if(!root.visible)return;
   if(sun&&sun.target.position.distanceToSquared(sun.position)>1)sunward.copy(sun.position).sub(sun.target.position).normalize();
   const length=max(.01,hypot(sunward.x,sunward.z));
   ax=-sunward.x/length;az=-sunward.z/length;drawn=0;
   let limit=ride?4.05:2.93;
   clock.value=api.reduced?0:t;
   for(const m of pieces)m.count=0;
   for(let g=0;g<crews.length;g++){
     const group=crews[g],units=group.units;
     // The whole patrol halts together instead of pushing the visitor along.
     let wait=false;
     for(let i=0;i<units.length;i++){
       const u0=units[i];
       if(hypot(u0.x-px,u0.z-pz)<2.55){wait=true;break}
     }
     group.pace=api.reduced?0:group.pace+((+!wait)-group.pace)*(1-exp(-dt*(wait?12:4.7)));
     const advance=dt*group.pace*group.speed;
     group.value=(group.value+advance)%group.distance;group.march+=advance;
     for(let i=0;i<units.length;i++){
       const r=units[i];
       const u=(group.value-r.back+group.distance)%group.distance/group.distance;
       group.track.getPointAt(u,tmp);group.track.getTangentAt(u,forward);
       r.x=tmp.x+forward.z*r.lane*1.446;r.z=tmp.z-forward.x*r.lane*1.446;
       r.yaw=atan2(forward.x,forward.z);
       r.range=hypot(px-r.x,pz-r.z);
       if(r.range<limit){near=r;limit=r.range}
       if(r.range<67)pose(r,group,dt,clock.value)
     }
   }
   trail.visible=drawn>0;
   if(drawn){
     positions.needsUpdate=opacity.needsUpdate=true;
     cast.setDrawRange(0,drawn/perDroid*(bands.length-1)*(columns-1)*6)
   }
   for(const m of pieces){
     m.visible=!!m.count;
     if(m.visible){m.instanceMatrix.clearUpdateRanges();m.instanceMatrix.addUpdateRange(0,m.count*16);m.instanceMatrix.needsUpdate=true}
   }
 }
 function shoulder(x,z,ray){
   let level=-Infinity;
   if(root.visible)for(const {units} of crews)for(const r of units){
     const d=(x-sx-r.x)**2+(z-sz-r.z)**2;
     if(d<(ray?10:5))level=max(level,ground(r.x,r.z)+patrolHeight(d,r.heavy,ray))
   }
   return level
 }
 function blocked(x,z){
   if(!root.visible||abs(x-sx)<3.5)return false;
   for(const {units} of crews)for(const r of units){
     const d=(x-sx-r.x)**2+(z-sz-r.z)**2;
     if(d<(r.heavy?.46:.262)&&d<r.range*r.range)return true
   }
   return false
 }
 function use(){
   if(!near)return false;
   api.speak('Lookout','You didn’t see us. We’re supposed to be guarding the other gate.');
   return true
 }
 return {update,blocked,shoulder,use,figure:root,get prompt(){return near?'Talk to the lookout':''}}
}
