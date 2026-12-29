import {finish} from './stock.js';
import {droidKit} from './linerDroids.js';
import {postalEnamel} from './linerPatina.js';
import {seedTray} from './seedTray.js';
import {bend} from './deckMotion.js';
const {sin,cos,PI,sqrt}=Math;
const angle=2.39996323;

// Longitudinal veins cup the leaf. Stiffer, narrower rays curl back on
// themselves at the tips. Keep both sides for the view from the doorway.
function blade(T,petal){
 const geom=new T.PlaneGeometry(1,1,4,petal?6:9),p=geom.attributes.position;
 for(let i=0;i<p.count;i++){
   const u=p.getX(i)*2,v=p.getY(i)+.5;
   const envelope=Math.max(0,sin(PI*v))**(petal?.66:.71);
   const flank=(petal?.09+.86*v:.41+.47*(1-v))*envelope;
   const fold=petal?.122*u*u-.051*cos(5.8*u):-.21*Math.abs(u)+.08*u*u*cos(19*v);
   p.setXYZ(i,u*flank+.027*sin(v*5)*v,petal?.29+.72*v:v,
     .098*sin(PI*v)+fold*flank-(petal?.112:.52)*v*v*v)
 }
 geom.computeVertexNormals();
 return geom
}

function pigment(T,fleck,t,mist){
 const skin=new T.MeshLambertMaterial({side:T.DoubleSide});
 skin.onBeforeCompile=shader=>{
   shader.uniforms.speck={value:fleck};shader.uniforms.clock=t;shader.uniforms.shower=mist;
   shader.vertexShader='varying vec2 vein; varying vec3 bed; uniform float clock;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
     #include <begin_vertex>
     bed=(instanceMatrix * vec4(position,1.)).xyz;
     vein=uv;
     // The fans at the end of each bed barely disturb the flowers.
     transformed.x+=uv.y*uv.y*.043*sin(clock*1.51+bed.z*1.5+bed.x);
   `);
   shader.fragmentShader='varying vec2 vein; varying vec3 bed; uniform sampler2D speck; uniform float shower;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
     vec3 eye=normalize(cameraPosition-bed);
     vec3 sun=normalize(vec3(24.,28.,20.));
     vec3 face=inverseTransformDirection(normal,viewMatrix);
     float side=abs(vein.x-.5);
     float mid=1.-smoothstep(.004,.02,side);
     float line=abs(fract((vein.y-side*.38-side*side*.13)*8.5)-.5);
     vec3 grain=texture2D(speck,vein*vec2(.83,1.5)).rgb;
     float rib=mid+(1.-smoothstep(.01,.065,line))*.42;
     vec3 tint=diffuseColor.rgb;
     float orange=smoothstep(.25,.67,tint.r);
     float back=pow(max(0.,-dot(eye,sun)),3.);
     float rim=pow(1.-abs(dot(eye,face)),4.);
     float lower=smoothstep(6.96,8.7,bed.y);
     float path=smoothstep(.07,.21,abs(fract((bed.z+(16.-bed.y)*.714)/3.24)-.5));
     float glow=(.28+.72*path)*(.24+.76*lower)*(.21+.79*max(-dot(sun,face),0.));
     outgoingLight=outgoingLight*(.5+lower*.51)*(.57+grain.r*.57+grain.g*.19);
     outgoingLight+=tint*(vec3(1.24,1.19,.55)*glow*(1.11+2.4*back)+vec3(.36,.94,1.1)*rim*.31);
     outgoingLight+=mix(vec3(.144,.126,.033),vec3(.29,.061,.007),orange)*rib*(.21+.63*lower);
     // A nozzle opens over one bed, then the other. Wet the blades from
     // the tip down, keeping each bead attached to its leaf as it bends.
     if(abs(bed.x)<5.61&&distance(cameraPosition,bed)<11.){
       float jet=clamp(floor((bed.z-64.62)/3.24),0.,4.);
       vec2 delta=vec2(abs(bed.x)-3.99,bed.z-66.24-3.24*jet);
       float age=shower-.68*step(0.,bed.x)-.072*jet;
       age-=.12*max(0.,10.34-bed.y)+.21*length(delta);
       float dew=smoothstep(.0,.75,age)*(1.-smoothstep(4.,26.,age))*(1.-smoothstep(.7,1.71,length(delta)));
       float bead=smoothstep(.67,.89,texture2D(speck,vein*vec2(1.46,2.43)).r);
       vec3 h=normalize(eye+sun);
       float glint=pow(max(dot(face,h),0.),38.);
       float wet=dew*(.24+.76*bead);
       outgoingLight*=1.-dew*.106;
       outgoingLight+=vec3(.69,.86,1.)*wet*(1.53*glint+.32*rim+.24*bead);
     }
     // Violet light directed onto the crop inside the rack.
     outgoingLight+=vec3(.082,.029,.097)*smoothstep(5.2,8.2,abs(bed.x))*lower;
     outgoingLight*=mix(1.,.61+.294*grain.g,orange);
     outgoingLight*=mix(1.,.62+.28*lower,smoothstep(5.2,7.6,abs(bed.x)));
     #include <opaque_fragment>
   `)
 };
 return skin
}

function disk(T,count,garden){
 const cap=new T.SphereGeometry(1,16,10);
 const {position,uv}=cap.attributes;
 for(let i=0;i<position.count;i++)uv.setXY(i,.5+.5*position.getX(i),.5+.5*position.getY(i));
 const plate=document.createElement('canvas');plate.width=plate.height=192;
 const ctx=plate.getContext('2d');
 ctx.fillStyle='#3d1b0b';ctx.fillRect(0,0,192,192);
 for(let i=0;i<739;i++){
   const a=i*angle,r=sqrt(i/739),x=96+92*r*cos(a),y=96+92*r*sin(a);
   ctx.fillStyle=r>.88?(i%5?'#dea322':'#773004'):['#8a491e','#b97734','#643113','#763c0f'][i%4];
   ctx.beginPath();ctx.ellipse(x,y,2.94,2.49,a,0,2*PI);ctx.fill();
   ctx.fillStyle=r>.88?'#ffdc54':'#e8b775';ctx.fillRect(x-1,y-1.9,1.44,1.09)
 }
 const seeds=new T.CanvasTexture(plate);seeds.colorSpace=T.SRGBColorSpace;
 const grain=new T.MeshStandardMaterial({map:seeds,bumpMap:seeds,bumpScale:.087,roughness:.77,emissive:0x1a0800});
 return field(T,garden,cap,grain,count)
}

// The rosettes and sunflowers share a leaf batch. Only the flowers
// along the aisle need to move when the player brushes past.
function field(T,garden,geo,paint,count){
 const mesh=new T.InstancedMesh(geo,paint,count);
 mesh.count=0;mesh.castShadow=mesh.receiveShadow=true;garden.add(mesh);
 const dummy=new T.Object3D(),col=new T.Color();
 function place(x,y,z,w,h,d,tint,yaw,pitch,roll){
   dummy.position.set(x,y,z);dummy.scale.set(w,h,d);
   dummy.rotation.set(pitch,yaw,roll,'YXZ');dummy.updateMatrix();
   mesh.setMatrixAt(mesh.count,dummy.matrix);mesh.setColorAt(mesh.count++,col.set(tint))
 }
 place.mesh=mesh;return place
}

function crops(T,garden,fleck,open,t,mist){
 let seed=155;
 const rng=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 const paint=pigment(T,fleck,t,mist);
 const leaf=field(T,garden,blade(T,false),paint,3232);
 const petal=field(T,garden,blade(T,true),paint,64*29);
 const stalk=field(T,garden,new T.CylinderGeometry(.687,1,1,7),new T.MeshLambertMaterial(),68);
 const bud=field(T,garden,new T.SphereGeometry(1,13,8),new T.MeshLambertMaterial(),64);
 const head=disk(T,64,garden);
 const rows=[],batches=[stalk,leaf,petal,bud,head].map(place=>place.mesh);
 const colours=[0x678530,0x47721c,0x2e682e,0x668b2a,0x376334,0x638843,0x89a928];
 for(const s of [-1,1]){
   for(let i=0;i<32;i++){
     const x=s*(3.29+i%2*1.22+rng()*.33),z=64.63+i*.49;
     const h=1.06+rng()*.92+i%2*.82,y=6.89+h,face=-s*(.73+rng()*1.65),tilt=-.08-.44*rng();
     const first=batches.map(m=>m.count);
     const spans=open||!(i%2)?[1,6,29,0,1]:[1,6,0,1,0];
     rows.push({x,z,first,spans,across:{},along:{}});
     stalk(x,6.89+h/2,z,.033,h,.033,0x6f881e,0,0,0);
     for(let j=0;j<6;j++){
       const k=.62+.26*rng()-.031*j;
       leaf(x,y-h*(.77-.123*j),z,k*.49,k,k,colours[j],.51*i+j*angle,1.02+rng()*.83,.09)
     }
     if(!open&&i%2){bud(x,y,z,.123,.168,.123,0x72892a,face,tilt,0);continue}
     const r=.339+.089*rng();
     for(let j=0;j<29;j++)petal(x,y,z,r*(.293+.069*rng()),r*(.83+.31*rng()),r,[0xf7870c,0xffca1a,0xde6a04,0xfaa202][j%4],face,tilt,j*angle+.46*i);
     head(x,y,z,r*.415,r*.412,r*.22,0xf9dcbe,face,tilt,0)
   }
   // Small rosettes line the drip trays. The three rows are harvested
   // in succession, so plants are different sizes on adjacent shelves.
   for(let k=0;k<4;k++)for(let j=0;j<2;j++)for(let i=0;i<21;i++){
     const x=s*((k?7.2:5.4)+j*.83+rng()*.22),z=64.6+.772*i;
     const y=k?6.02+k*1.52:6.87;
     for(let n=0;n<8;n++){
       const r=.64+.28*rng()-.036*n-.067*(k%3);
       leaf(x,y,z,.45*r,r,r,colours[Math.floor(7*rng())],n*angle+i,.39+1.28*(1-n/9),.02)
     }
   }
 }
 const base=batches.map((m,i)=>{
   const last=rows.at(-1),end=last.first[i]+last.spans[i];
   m.instanceMatrix.setUsage(T.DynamicDrawUsage);
   return m.instanceMatrix.array.slice(0,16*end)
 });
 const local=new T.Matrix4(),lean=new T.Matrix4(),e=new T.Euler(),root=new T.Vector3();
 return (dt,x,z,vx,vz,impact)=>{
   if(!dt)return;
   for(const row of rows){
     if(!bend(row,dt,x,z,vx,vz,impact))continue;
     // Keep the disk, petals, foliage and their shadows on one stem.
     lean.makeRotationFromEuler(e.set(row.along.lift,0,-row.across.lift));
     root.set(row.x,6.89,row.z);
     lean.setPosition(root).multiply(local.makeTranslation(-row.x,-6.89,-row.z));
     for(let i=0;i<batches.length;i++){
       const start=row.first[i],n=row.spans[i];
       if(!n)continue;
       const m=batches[i],buffer=m.instanceMatrix;
       for(let j=start;j<start+n;j++)m.setMatrixAt(j,local.fromArray(base[i],j*16).premultiply(lean));
       if(buffer.updateRanges.length===64){
         buffer.clearUpdateRanges();buffer.addUpdateRange(0,buffer.array.length)
       }else if(buffer.updateRanges[0]?.count!==buffer.array.length)buffer.addUpdateRange(start*16,n*16);
       buffer.needsUpdate=true
     }
   }
 }
}

// Condensation clings to the edge of the shield. The far rim catches the
// reflected rails, leaving an uninterrupted view of the orange moon.
function shield(T,room,fleck){
 const pane=new T.ShaderMaterial({
   side:T.DoubleSide,transparent:true,depthWrite:false,uniforms:{grain:{value:fleck}},
   vertexShader:`varying vec3 hull;
     void main(){
       hull=(modelMatrix*vec4(position,1.)).xyz;
       gl_Position=projectionMatrix*viewMatrix*vec4(hull,1.);
     }`,
   fragmentShader:`varying vec3 hull;
     uniform sampler2D grain;
     void main(){
       vec3 eye=normalize(hull-cameraPosition);
       float over=step(hull.z,82.99);
       vec2 local=mix(hull.xy,vec2(hull.x,hull.z),over);
       float dew=texture2D(grain,local*.091).g;
       float breath=texture2D(grain,local*vec2(1.61,.069)).r;
       float edge=1.-smoothstep(7.6,10.2,hull.y);
       float band=1.-smoothstep(.017,.12,abs(fract(hull.x/4.)-.5));
       float haze=(.09+.33*edge+.153*band)*(.41+.33*dew+breath*.41);
       vec3 light=vec3(.31,.41,.52);
       float glow=pow(max(0.,dot(eye,normalize(vec3(24.,28.,20.)))),27.);
       light+=vec3(2.9,1.99,.78)*glow;
       float seam=abs(fract(local.y*.49)-.5);
       light+=.09*vec3(1.,.67,.28)*smoothstep(.48,.492,seam);
       gl_FragColor=vec4(light,haze+.43*glow);
       #include <tonemapping_fragment>
       #include <colorspace_fragment>
     }`
 });
 const end=new T.Mesh(new T.PlaneGeometry(22.88,11.8),pane);
 end.position.set(0,12.4,83.03);room.add(end);
 const roof=new T.Mesh(new T.PlaneGeometry(22.73,20.91),pane);roof.rotation.x=PI/2;
 roof.position.set(0,16.54,72.5);room.add(roof)
}

// A short irrigation cycle runs down one bed, then the other. A drop
// inherits the initial spray velocity and falls until it meets the leaves.
function irrigation({T,api,garden,box,neon,part,cyl,age}){
 for(const s of [-1,1]){
   const x=s*3.99;
   part(cyl,x,10.63,72.36,.045,16.43,.045,0xb47341,0,PI/2);
   for(let j=0;j<5;j++){
     const z=66.24+3.24*j;
     box(x,13.036,z,.044,4.91,.056,0x303640);
     part(cyl,x,10.56,z,.082,.236,.082,0x282525);
     part(cyl,x,10.41,z,.123,.079,.123,0xe1af61);
     neon(x,10.354,z,.07,.016,.068,0xffdfbc)
   }
 }
 const totalRain=1520;
 const geom=new T.BufferGeometry();
 geom.setAttribute('position',new T.BufferAttribute(new Float32Array(3*totalRain),3));
 const rain=new T.Points(geom,new T.ShaderMaterial({
   uniforms:{age},transparent:true,depthWrite:false,blending:T.AdditiveBlending,
   vertexShader:`uniform float age;varying float mist;
     void main(){
       float i=float(gl_VertexID);
       float s=mod(i,2.),jet=mod(floor(i*.5),5.);
       float life=age-s*.68-jet*.072-fract(i*.569840291);
       float u=clamp(life,0.,1.),a=i*2.399963;
       float d=(.55+fract(i*.754878))*u*(1.43-.38*u);
       vec3 p=vec3((s-.5)*7.98+d*cos(a),10.34-u*(1.48+3.66*u),66.24+3.24*jet+d*sin(a));
       vec4 v=modelViewMatrix*vec4(p,1.);
       gl_Position=projectionMatrix*v;
       gl_PointSize=clamp(14./max(.06,-v.z),1.,3.);
       mist=smoothstep(.003,.19,life)*(1.-smoothstep(.49,.805,life))*(.21+.31*fract(i*.217));
     }`,
   fragmentShader:`varying float mist;
     void main(){
       gl_FragColor=vec4(1.,.92,.74,mist*(1.-smoothstep(.08,.52,length(gl_PointCoord-.5))));
     }`
 }));
 rain.visible=false;rain.frustumCulled=false;garden.add(rain);
 let inside=false,phase=30,lastCount=totalRain;
 return (dt,z)=>{
   if(z>61.75&&!inside){
     inside=true;
     if(phase>7){phase=0;api.foley('mist',.92,-.43)}
   }else if(z<57)inside=false;
   if(phase<.68&&phase+dt>=.68)api.foley('mist',.75,.51);
   phase+=dt;
   const scale=garden.parent?.userData?.perf?.particleScale??1;
   const count=Math.max(0,Math.min(totalRain,Math.round(totalRain*scale)));
   if(count!==lastCount){geom.setDrawRange(0,count);lastCount=count}
   rain.visible=count>0&&phase<2.87&&!api.reduced;
   age.value=api.reduced?30:phase
 }
}

function timber(T,garden,count){
 const wood=finish(T,garden,new T.MeshStandardMaterial({roughness:.474,emissive:0x130701}),'oak');
 const place=field(T,garden,new T.BoxGeometry(),wood,count);
 return (x,y,z,w,h,d,tint)=>place(x,y,z,w,h,d,tint,0,0,0)
}

export function nursery({T,api,garden,box,neon,part,cyl,block,sign,fleck,open}){
 const board=timber(T,garden,34);
 const mist={value:30};
 const spray=irrigation({T,api,garden,box,neon,part,cyl,age:mist});
 const steel=0x52616b,ink=0x14222a,copper=0xb6683d,hull=0xc1bbb1,warm=0xffe3a0;
 const clock={value:0};
 const disturb=crops(T,garden,fleck,open,clock,mist);
 shield(T,garden,fleck);
 box(0,6.22,71.25,23,.46,24.5,ink);
 for(const s of [-1,1]){
   box(3*s,9.8,60.2,1.44,6.75,3.67,ink);
   neon(2.26*s,6.58,60.2,.04,.11,4.14,0xa0ebff);
   box(7*s,10.88,62,9.6,9.2,.45,steel);
   box(11.45*s,6.9,72.5,.38,.92,21.5,steel);
   box(s*6.93,6.61,72.35,8.16,.52,16.51,0x35251c);
   block(s*7.17,72.35,7.85,16.36);
   box(s*2.82,6.7,72.35,.16,.51,16.53,copper);
   box(s*2.82,6.98,72.35,.27,.075,16.53,hull);
   neon(s*2.73,6.77,72.35,.06,.063,16.44,warm);
   for(let j=0;j<2;j++){
     const x=s*(3.45+j*1.22);
     part(cyl,x+.21*s,6.944,72.36,.043,16.42,.043,ink,0,PI/2);
     for(let i=0;i<16;i++){
       const z=64.63+j*.49+i*.98;
       part(cyl,x,6.898,z,.238,.052,.234,ink);
       part(cyl,x,6.931,z,.18,.053,.18,0x673b22);
       part(cyl,x+.156*s,6.976,z-.016,.027,.168,.027,i%4?steel:copper);
       if((i+j)%5===1){
         box(x-.24*s,7.043,z,.03,.32,.039,copper);
         box(x-.24*s,7.268,z,.033,.172,.267,0xe9e4be,0,0,s*.24);
         for(let k=0;k<3;k++)box(x-.263*s,7.304-.023*k,z,.012,.012,.16-.04*k,ink)
       }
     }
   }
   for(let j=0;j<7;j++){
     const z=63+3.24*j;
     box(s*10.79,10.41,z,.21,8.56,.3,ink,0,0,s*.153);
     box(s*5.34,15.4,z,.26,10.65,.31,ink,0,0,s*1.36);
     neon(s*10.27,13.18,z,.11,1.19,.14,warm,0,0,s*.153);
     box(s*2.73,6.69,z+1,.2,.46,.14,ink);
     for(const u of [6.63,8.9])box(s*u,9.43,z+1,.114,5.69,.114,steel);
     // Wick hoses and four individual under-shelf fittings.
     part(cyl,s*6.62,9.44,z+1.135,.044,5.16,.044,copper);
     for(let k=0;k<4;k++){
       box(s*6.6,7.24+1.52*k,z+1.135,.2,.162,.26,ink);
       neon(s*6.47,7.24+1.52*k,z+1.135,.062,.053,.12,warm)
     }
   }
   for(let k=0;k<4;k++){
     const y=7.42+k*1.52;
     box(s*7.78,y,72.39,2.51,.196,16.82,steel);
     box(s*7.78,y+.101,72.39,2.32,.047,16.8,0x392526);
     neon(s*7.19,y-.112,72.39,.25,.042,16.71,k%2?0xffdcdc:0xf8939a);
     neon(s*8.29,y-.123,72.39,.25,.054,16.72,0xb4bcff);
     for(let j=0;j<10;j++)box(s*6.51,y,64.93+j*1.61,.067,.13,1.26,copper)
   }
   for(let i=0;i<17;i++){
     const z=64.38+i*1.08;
     board(1.38*s,6.45,z,2.72,.043,1.052,i%4?0x925132:0x6e422a);
     for(const a of [.21,2.42])box(s*a,6.474,z,.061,.022,.061,ink)
   }
   for(let j=0;j<3;j++){
     const x=s*(2+j*4);
     box(x,11.57,83,.186,10.23,.38,ink);
     box(x,7.88,82.91,.34,2.75,.46,steel);
     for(let k=0;k<4;k++)box(x,7.58+k*.146,82.65,.2,.079,.061,copper);
     box(x,16.53,72.4,.131,.12,20.95,ink)
   }
   box(1.98*s,9.21,62.32,.31,5.53,.52,copper);
   neon(1.78*s,9.2,62.59,.046,5.1,.057,warm);
   for(let k=0;k<5;k++)box(1.32*s,10.33+k*.263,62.67,2.59,.114,.12,ink);
   for(let j=0;j<3;j++)box(s*6.97,8.15+j*1.5,62.41,8,.29,.45,ink)
 }
 box(0,10.58,60.2,5.1,.19,3.8,ink);
 box(0,13.48,62,23,6,.47,ink);box(0,11.62,62.4,4.36,.34,.31,ink);
 box(0,6.91,83,23,.92,.34,steel);
 neon(0,7.47,83,23,.047,.33,warm);
 box(0,16.53,72.65,.58,.36,21.27,steel);
 box(0,16.64,83,23,.41,.49,ink);
 sign('POSTAL HOLD',0,10.929,62.751,3.02,.558,'#ffe2a9');
 return (t,dt,z,x,vx,vz,impact)=>{
   clock.value=api.reduced?0:t;spray(dt,z);
   if(!api.reduced)disturb(dt,x,z,vx,vz,impact)
 }
}

function envelope(T){
 const page=document.createElement('canvas');page.width=360;page.height=466;
 const c=page.getContext('2d');
 c.fillStyle='#f4e4bd';c.fillRect(0,0,360,466);
 c.fillStyle='#452617';c.textAlign='center';
 c.font='italic 55px Georgia';c.fillText('Sunflowers',180,99,304);
 c.font='18px monospace';c.fillText('ARRAKIS    /    04',180,399);
 c.fillRect(20,123,320,2);
 c.strokeStyle='#a88356';c.lineWidth=3;c.strokeRect(8,9,344,447);
 c.fillStyle='#a53b15';c.fillRect(0,6,360,24);
 c.translate(180,260);
 for(let i=0;i<34;i++){
   c.rotate(angle);c.beginPath();c.moveTo(-7,0);
   c.quadraticCurveTo(-32,65,1,100+18*sin(i*3.18));
   c.quadraticCurveTo(36,47,7,0);
   c.fillStyle=i%3?'#ec900d':'#dc5b16';c.fill()
 }
 for(let i=0;i<291;i++){
   const r=sqrt(i/291)*46;
   c.fillStyle=i%5?'#5b3015':'#7e4614';
   c.fillRect(r*cos(i*angle)-3,r*sin(i*angle)-3,6,6)
 }
 const map=new T.CanvasTexture(page);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
 return map
}

// A single file drawer offers the packet. The note remains readable from
// the pack on later trips, and the empty slot tells the same story.
export function seedLibrary({T,api,garden,box,neon,block,sign,use,saved}){
 const walnut=0x80442c,honey=0xb66b3b,ink=0x251c17,cream=0xfce6b0;
 const gold=0xf3ab45,bronze=0xad6836;
 const wood=timber(T,garden,63);
 const kit=droidKit(T,null,postalEnamel(T));
 const {disc,round,side,mount}=kit;
 // A real opening under the worktop, with two wide telescopic slides.
 block(0,78.615,2.32,1.81);
 wood(0,7.072,79,2.29,1.177,.94,walnut);
 wood(0,7.936,79,2.47,.094,1.094,honey);
 wood(0,8.33,79.24,2.34,.785,.496,ink);
 wood(0,7.772,79.445,2.34,.231,.071,ink);
 for(const s of [-1,1]){
   wood(.825*s,7.766,78.965,.628,.237,.901,walnut);
   wood(1.11*s,7.19,78.49,.128,1.48,.21,ink);
   wood(1.084*s,8.399,79.45,.093,.95,.175,honey);
   wood(1.143*s,8.356,78.949,.067,.739,.418,honey);
   round(bronze,1.11*s,6.581,78.49,.151,.165,.24);
   round(gold,1.11*s,6.666,78.49,.151,.023,.24);
   round(ink,.484*s,7.732,78.924,.052,.086,.98);
   for(let j=0;j<4;j++){
     wood(.757*s,6.72+j*.281,78.51,.51,.262,.094,honey);
     round(ink,.757*s,6.744+j*.281,78.438,.21,.086,.077);
     side(gold,.757*s,6.722+j*.281,78.392,.024,.238)
   }
 }
 wood(0,8.798,79.039,2.48,.143,.83,walnut);
 wood(0,9.048,78.804,2.296,.482,.053,ink);
 for(const y of [8.728,9.296])round(bronze,0,y,78.769,2.33,.042,.093);
 for(const y of [7.916,8.732])round(gold,0,y,y<8?78.45:78.62,2.398,.013,.027);
 neon(0,8.721,78.678,2.21,.029,.062,0xffda8e);
 // Fifteen handwritten tabs, one texture and one draw.
 const index=document.createElement('canvas');index.width=1000;index.height=216;
 const pen=index.getContext('2d');
 pen.font='italic 42px Georgia';pen.textAlign='center';
 const names=['Thyme','Cress','Rocket','Basil','Rosemary','Dill','Marigold','Chilli','Poppy','Tomato','Peas','Clover','Sage','Mint','Lemon'];
 const tabs=new T.PlaneGeometry(2.26,.75,5,3);
 // The drawers are viewed looking along +Z, so tab zero is on the right.
 for(let j=0;j<5;j++)for(let k=0;k<3;k++){
   const x=(j-2)*.452,y=8.07+k*.25;
   wood(x,y,79,.43,.236,.351,(j+k)%3?walnut:honey);
   round(bronze,x,y+.021,78.81,.294,.115,.047);
   for(const s of [-1,1])disc(gold,x+.127*s,y+.022,78.783,.02,.012);
   round(ink,x,y-.057,78.788,.19,.056,.058);
   side(gold,x,y-.07,78.75,.033,.176);
   const u=900-j*200,v=172-k*72;
   pen.fillStyle='#ffdf9a';pen.fillRect(u-53,v-13,106,26);
   pen.save();pen.translate(u,v);pen.scale(.584,.52);
   pen.fillStyle='#412009';pen.fillText(names[k*5+j],0,13,159);pen.restore()
 }
 const labels=new T.CanvasTexture(index);labels.colorSpace=T.SRGBColorSpace;labels.anisotropy=4;
 const fronts=new T.Mesh(tabs,new T.MeshBasicMaterial({map:labels,alphaTest:.45}));
 fronts.position.set(0,8.32,78.779);fronts.rotation.y=PI;garden.add(fronts);
 box(0,7.098,78.51,.978,1.053,.14,ink);
 for(let i=0;i<13;i++){
   const x=-.428+i*.071,h=.692+.31*(.5+.5*sin(i*3.871));
   box(x,6.598+h*.5,78.399,.066,h,.267,[honey,walnut,cream,0x213733][i%4]);
   for(const y of [6.682,6.598+h-.094])kit.box(gold,x,y,78.261,.052,.014,.011);
   box(x,6.777,78.251,.057,.065,.027,cream)
 }
 mount(garden);
 sign('SEED LIBRARY',0,9.043,78.766,2.23,.411,'#ffd888',PI);
 const tray=new T.Group();garden.add(tray);tray.position.set(0,7.773,78.955);
 const draw=timber(T,tray,3);
 draw(0,-.057,.01,.876,.054,.889,walnut);
 draw(0,.003,-.431,.958,.182,.063,honey);
 draw(0,-.027,.027,.824,.012,.814,0x1a4938);
 for(const s of [-1,1]){
   round(bronze,.434*s,-.037,.129,.047,.055,1.056);
   round(gold,.434*s,-.014,.137,.049,.012,1.034);
   disc(bronze,s*.138,.012,-.469,.082,.043);
   disc(gold,s*.138,.012,-.494,.056,.013);
   side(ink,.29*s,.002,-.336,.078,.083)
 }
 side(gold,0,.012,-.495,.034,.31);
 mount(tray);
 const joint=new T.Group();joint.position.set(0,.004,-.336);tray.add(joint);
 // A bronze easel pivots on the axle. Its two bent tabs grip the pack
 // just below the printed flower and stay behind when it is taken.
 round(bronze,0,.287,-.012,.48,.539,.018);
 round(ink,0,.286,-.002,.449,.488,.01);
 for(const s of [-1,1]){
   round(gold,s*.151,.017,.026,.072,.043,.015);
   round(bronze,s*.151,.003,.009,.074,.027,.061)
 }
 side(gold,0,0,0,.046,.543);
 mount(joint);
 const jacket=new T.PlaneGeometry(.529,.685,12,18);
 const vertices=jacket.attributes.position;
 for(let j=0;j<vertices.count;j++){
   const u=vertices.getX(j),v=vertices.getY(j);
   vertices.setZ(j,.022*(1-14.25*u*u)*Math.max(0,1-9*v*v)+.018*Math.max(0,v-.257)*sin(u*60))
 }
 jacket.computeVertexNormals();
 const packet=new T.Mesh(jacket,new T.MeshStandardMaterial({
   map:envelope(T),side:T.DoubleSide,roughness:.87,emissive:0x371f08
 }));
 packet.position.set(0,.345,.01);
 packet.visible=!saved;packet.castShadow=packet.receiveShadow=true;joint.add(packet);
 const label=()=>saved?'Read the seed packet':'Check the seed library';
 const tag=use(0,79,label(),read,0,4.4);
 let extended=false,slide=0;
 function read(){
   if(!saved){
     saved=true;tag.label=label();packet.visible=false;
     api.discover('liner-seeds','')
   }
   api.foley('paper',.75);
   api.read?.({title:'Sunflowers',kicker:'Seed library  /  Arrakis',body:'“I planted the first one upside down. It found the sun anyway. There’s a spare pot at my place, behind the ridge.”',link:'letters',linkText:'Read Keith’s letters'})
 }
 return {
   read,get saved(){return saved},
   update(dt,x,z){
     const near=!saved&&z<78.4&&Math.hypot(x,z-79)<(extended?4.82:4.35);
     if(near!==extended){extended=near;api.foley('tray',near?.91:.43)}
     slide=api.reduced?+near:Math.max(0,Math.min(1,slide+(near?1:-1)*dt*2.13));
     const pose=seedTray(slide);
     tray.position.z=pose.z;
     joint.rotation.set(pose.pitch-PI/2,PI,0,'YXZ')
   }
 }
}
