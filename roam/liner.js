import {officers,consoles} from './linerBridge.js';
import {mountKeepsake} from './keepsakeProp.js';
import {contactShadows} from './contactGround.js';
import {deckContacts,shavings} from './deckMotion.js';
import {nursery,seedLibrary} from './linerNursery.js';
import {outgoing} from './linerPress.js';
import {sceneLight} from './cityLight.js';
import {deckWindow} from './linerWindows.js';
import {cargo,freightFrames} from './linerCargo.js';
import {roomMaps} from './roomLight.js';
import {reliefMap,weather} from './relief.js';
import steelPlate from './surfaces/steel.jpg';
import {orbitalLimb} from './sky.js';
import {floorAtBar} from './linerVault.js';
import {reflection} from './reflections.js';
import {fleet,dockSun} from './linerFleet.js';
import {knockout} from './knockout.js';
import {sparring} from './linerSpar.js';
import {combatFX,createHitStop} from './linerCombat.js';
// Death Star. The cargo hold is aft of the ramp. Both decks share a glass lift.
import {deckPaint,prism} from './linerLight.js';
import {knight,follow} from './linerCourier.js';
import {shipHUD} from './linerHUD.js';
import {fasteners} from './linerFasteners.js';
import {recreation} from './linerRec.js';
import {cantina} from './linerCantina.js';
import {postal} from './linerPostal.js';
import {weatherWatch} from './linerStorm.js';
import {noiseMap} from '../src/sand.js';
const {sin,cos,PI,min,max,abs,hypot,exp}=Math;
const clamp=(n,a,b)=>min(b,max(a,n));
function horizon(T,scene,random,lowPower){
 const skyGrain=noiseMap(T,random);
 const sky=new T.Mesh(new T.SphereGeometry(510,lowPower?32:48,lowPower?20:32),new T.ShaderMaterial({
   uniforms:{grain:{value:skyGrain},angle:{value:0}},
   side:T.BackSide,depthWrite:false,
   vertexShader:`varying vec3 ray;
    void main(){
      ray=position;
      gl_Position=(projectionMatrix*viewMatrix*vec4(position+cameraPosition,1.)).xyww;
    }`,
   fragmentShader:`varying vec3 ray;
    uniform sampler2D grain;
    uniform float angle;
    float n(vec2 p){return texture2D(grain,p).r-.5;}
    ${orbitalLimb}
    float hash(vec2 p){return fract(52.982*fract(dot(p,vec2(.06711,.005837))));}
    void main(){
      vec3 p=normalize(ray);
      vec3 L=normalize(vec3(${dockSun.map(n=>n+'.').join(',')}));
      float sun=distance(p,L);
      vec3 c=vec3(.013,.018,.033);
      c+=vec3(1.,.68,.41)*(.019/(sun+.009))*smoothstep(.82,1.,dot(L,p));
      c=mix(vec3(1.,1.,.906),c,smoothstep(.014,.016,sun));
      // The bay windows face down towards the same cloud band as the shuttle.
      if(p.z<.21){
        // Curve the limb below the side windows. A clipped tangent
        // plane here used to end in a vertical line through the glass.
        float dip=1.32*pow(max(0.,1.+p.z),3.);
        c=orbitalLimb(p+vec3(0.,dip-.346,0.),c,angle);
      }
      if(p.z>.6){
        // Project onto a tangent plane. The limb stays circular from
        // either end of the observation deck, even while crossing a pane.
        vec2 moon=vec2(dot(p,vec3(.956,0.,.293)),p.y+.048)/.185;
        float radius=length(moon);
        c+=vec3(.5,.187,.06)*exp(-radius*1.6);
        if(radius<1.){
          float elev=sqrt(1.-radius*radius);
          float shade=dot(vec3(moon,elev),normalize(vec3(.82,.45,-.106)));
          vec2 drift=moon*vec2(.52,1.84)+vec2(elev*.17,.24*moon.x);
          float ridge=n(drift)+.41*n(drift*4.6)+.18*n(drift*14.);
          float dust=smoothstep(.08,.38,ridge+.09*n(drift*26.));
          vec3 sand=mix(vec3(.92,.385,.113),vec3(.98,.84,.68),dust);
          float day=smoothstep(-.12,.5,shade);
          c=mix(vec3(.033,.038,.072),sand*(.87+ridge*.55),day);
          c+=mix(vec3(.11,.16,.22),vec3(1.,.51,.23),day)*pow(1.-elev,2.3);
        }
      }
      gl_FragColor=sRGBTransferEOTF(vec4(max(c+(hash(gl_FragCoord.xy)-.5)*.023,vec3(0.)),1.));
      #include <colorspace_fragment>
    }`
 }));
 // Opaque walls reject the expensive sky shader before it samples the cloud map.
 sky.frustumCulled=false;sky.renderOrder=9;scene.add(sky);
 const stars=[];
 const starCount=lowPower?5600:11500;
 for(let i=0;i<starCount;i++){
   const ang=random()*2*PI,v=random()*2-1,r=Math.sqrt(1-v*v),x=cos(ang)*r,z=sin(ang)*r;
   if(z<.21&&v-.057-.198*x+.284*x*x+1.32*(z+1)**3<0||z>.6&&hypot(.956*x+.293*z,v+.048)<.185)continue;
   stars.push(x*360,v*360,z*360)
 }
 const geometry=new T.BufferGeometry();
 geometry.setAttribute('position',new T.Float32BufferAttribute(stars,3));
 const starMat=new T.PointsMaterial({size:1.34,color:0xfff2db,opacity:.65,sizeAttenuation:false,transparent:true,depthWrite:false,fog:false,toneMapped:false});
 const field=new T.Points(geometry,starMat);scene.add(field);
 const update=(t,camera)=>{sky.material.uniforms.angle.value=t*.0008;field.position.copy(camera.position);field.scale.setScalar(camera.far>660?camera.far/405:1)};
 update.dispose=()=>{sky.removeFromParent();sky.geometry.dispose();sky.material.dispose();skyGrain.dispose();field.removeFromParent();geometry.dispose();starMat.dispose()};
 return update
}

export function* buildLiner(T,scene,camera,api){
 let seed=8284;
 const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
 const mobileShadow=scene.userData.touchAuto||scene.userData.lowPower;
 const space=horizon(T,scene,random,mobileShadow);
 yield;
 scene.fog=new T.FogExp2(0x536479,.0076);
 camera.near=.05;camera.far=660;
 const copper=0xa54725,orange=0xee6729,steel=0x556478,hull=0xa8a4a0,ink=0x1d2636,dark=0x0e1523,cream=0xf4e2be,red=0xc3361f,gold=0xffbc67,ice=0x8edfff,white=0xfff4dc;
 const ambient=new T.HemisphereLight(0xb2d9ff,0xe19475,.86);
 const light=new T.DirectionalLight(0xffe1bf,4.79);light.position.set(-16,22,-68);
 light.target.position.set(0,0,-6);scene.add(light.target);
 light.castShadow=true;light.shadow.mapSize.set(mobileShadow?896:1280,mobileShadow?768:1152);
 let shadowClock=-1;
 if(mobileShadow){light.shadow.autoUpdate=false;light.shadow.needsUpdate=true}
 Object.assign(light.shadow.camera,{left:-43,right:43,top:41,bottom:-41,near:1,far:138});
 light.shadow.normalBias=.032;light.shadow.bias=-.00029;
 const sheen=reflection(T,scene,new T.PlaneGeometry(51.94,71.94),'deck');
 sheen.position.set(0,.004,-6);
 const rim=new T.DirectionalLight(0x78b8ff,.94);rim.position.set(14,18,23);
 scene.add(ambient,light,rim);
 function lamp(x,y,z,c,p,r){
   const s=new T.PointLight(c,p,r,1.74);s.position.set(x,y,z);scene.add(s);return s
 }
 const consoleLamp=lamp(0,2,-32,0x69d9ff,28,11);
 lamp(-14.32,10.84,46.31,0xffcca1,31,12.4);
 const chartLight=lamp(0,30,-18,0xff8e35,40,18);
 const fleck=noiseMap(T,random);
 const apronLight=roomMaps(T,'hangar');
 function metal(id){
   const mat=new T.MeshStandardMaterial({metalness:.31,roughness:.56});
   deckPaint(mat,fleck,id==='hangar'?apronLight:roomMaps(T,id),!!scene.userData.lowPower);
   return weather(mat,reliefMap(T,scene,steelPlate),3.8,1.67,1.16)
 }
 const bayMetal=metal('hangar'),aftMetal=metal('hold'),officerMetal=metal('bridge');
 const lum=new T.MeshBasicMaterial({toneMapped:false});
 const dummy=new T.Object3D(),col=new T.Color(),batches=new Map();
 const cube=new T.BoxGeometry(),cyl=new T.CylinderGeometry(1,1,1,16),lens=new T.SphereGeometry(1,16,9),oct=new T.CylinderGeometry(.8,1,1,8),ring=new T.TorusGeometry(1,.029,6,48);
 const solids=[],actions=[];
 const block=(x,z,w,d,deck=0,top=12.42)=>solids.push([x,z,w*.5+.29,d*.5+.29,deck,top]);
 function use(x,z,label,run,deck=0,r=3.2,speaker){const a={x,z,label,run,deck,r,speaker};actions.push(a);return a}
 const talking=a=>a?.speaker&&a.speaker===api.speaker;
 // Keep batches local to a deck. One station-wide instance cloud defeats frustum culling.
 function section(){const g=new T.Group();scene.add(g);return g}
 const hangar=section(),hold=section(),garden=section(),bridge=section();
 hangar.name='hangar';hold.name='hold';bridge.name='bridge';garden.name='nursery';
 let group=hangar;
 function part(geometry,x,y,z,w,h,d,colour,ry=0,rx=0,rz=0,lit=false){
   dummy.position.set(x,y,z);dummy.rotation.set(rx,ry,rz,'YXZ');dummy.scale.set(w,h,d);dummy.updateMatrix();
   if(!batches.has(geometry))batches.set(geometry,[[],[]]);
   batches.get(geometry)[+lit].push([dummy.matrix.clone(),col.set(colour).clone()])
 }
 const box=(...args)=>part(cube,...args);
 const neon=(x,y,z,w,h,d,c=white,ry=0,rx=0,rz=0)=>box(x,y,z,w,h,d,c,ry,rx,rz,true);
 function flush(){
   for(const [geometry,lists] of batches)lists.forEach((arr,i)=>{
     if(!arr.length)return;
     const paint=group===bridge?officerMetal:group===hangar||group.parent===hangar||group===scene?bayMetal:aftMetal;
     const batch=new T.InstancedMesh(geometry,i?lum:paint,arr.length);
     arr.forEach(([m,c],j)=>{batch.setMatrixAt(j,m);batch.setColorAt(j,c)});
     batch.receiveShadow=!i;batch.castShadow=!i&&group===garden;group.add(batch)
   });
   batches.clear()
 }
 const baySigns=[],ownedTex=[],ownedMats=[];
 // Broad bands of reflected light sit under the runners on the flight deck.
 const halo=document.createElement('canvas');halo.width=halo.height=128;
 const ctx=halo.getContext('2d'),g=ctx.createRadialGradient(64,64,0,64,64,64);
 g.addColorStop(0,'#fff');g.addColorStop(.29,'#ffffff75');g.addColorStop(.68,'#ffffff15');g.addColorStop(1,'#ffffff00');ctx.fillStyle=g;ctx.fillRect(0,0,128,128);
 const tex=new T.CanvasTexture(halo),plane=new T.PlaneGeometry(1,1);
 const spotCache=new Map();
 function sign(text,x,y,z,w,h,colour='#ffe5b1',ry=0){
   const mobileSign=mobileShadow;
   const board=document.createElement('canvas');board.width=mobileSign?512:1024;board.height=mobileSign?128:256;
   const c=board.getContext('2d');
   if(mobileSign)c.scale(.5,.5);
   const cutout=/^0[1-6]$|^NIGHT SHIFT$|^ASTER 04$/.test(text);
   c.fillStyle='#000';c.fillRect(0,0,1024,256);
   c.fillStyle='#fff';c.textAlign='center';c.textBaseline='middle';
   c.font='bold 163px monospace';c.fillText(text,512,136,943);
   // Only upload the letter coverage. The bay numbers use a clear
   // backing and the other panels use the same navy as the bulkhead.
   const map=new T.CanvasTexture(board);map.format=T.RedFormat;
   if(mobileSign){map.generateMipmaps=false;map.minFilter=T.LinearFilter;map.anisotropy=1}
   else map.anisotropy=4;
   ownedTex.push(map);
   const mat=new T.MeshBasicMaterial({map,toneMapped:false,alphaTest:.37});
   mat.customProgramCacheKey=()=>'liner-sign';
   mat.onBeforeCompile=s=>{
     s.uniforms.ink={value:new T.Color(colour)};
     s.uniforms.panel={value:new T.Vector4(...new T.Color(0x0b121e).toArray(),cutout?0:1)};
     s.fragmentShader='uniform vec3 ink;uniform vec4 panel;\n'+s.fragmentShader.replace('#include <map_fragment>',`
       float coverage=texture2D(map,vMapUv).r;
       diffuseColor=mix(panel,vec4(ink,1.),coverage);
       if(panel.a==0.)diffuseColor.rgb=ink;
     `)
   };
   ownedMats.push(mat);
   const mesh=new T.Mesh(plane,mat);
   mesh.scale.set(w,h,1);mesh.position.set(x,y,z);mesh.rotation.y=ry;group.add(mesh);
   if(text==='NIGHT SHIFT'||text==='02')baySigns.push(mesh);
   return mesh
 }
 function spot(x,y,z,w,d,c,a,vertical=false,shared=false){
   let mat;
   if(shared){
     const key=c+':'+a;
     mat=spotCache.get(key);
     if(!mat){
       mat=new T.MeshBasicMaterial({map:tex,color:c,opacity:a,transparent:true,toneMapped:false,depthWrite:false,blending:c===0?T.NormalBlending:T.AdditiveBlending});
       spotCache.set(key,mat);ownedMats.push(mat)
     }
   }else{
     mat=new T.MeshBasicMaterial({map:tex,color:c,opacity:a,transparent:true,toneMapped:false,depthWrite:false,blending:c===0?T.NormalBlending:T.AdditiveBlending});
     ownedMats.push(mat)
   }
   const m=new T.Mesh(plane,mat);
   m.rotation.x=vertical?0:-PI/2;m.scale.set(w,d,1);m.position.set(x,y,z);group.add(m);return m
 }
 function consoleAt(x,y,z,colour=ice,face=1,readout=true){
   box(x,y+.54,z,1.8,1.08,.79,ink);
   box(x,y+.13,z,1.91,.26,.86,steel);
   for(const a of [-1,1]){
     box(x,y+.66,z+a*.403,1.51,.55,.073,dark);
     for(let j=0;j<9;j++){
       box(x-.61+j*.153,y+.63,z+a*.447,.08,.32,.066,steel);
       neon(x-.61+j*.153,y+.89,z+a*.448,.081,.034,.053,j%3?gold:ice)
     }
   }
   box(x,y+1.09,z,1.93,.16,.96,hull,0,.22*face);
   neon(x,y+1.2,z-.08*face,1.26,.03,.54,colour,0,.22*face);
   for(let i=0;i<4;i++)box(x-.4+i*.2,y+1.245,z-.15*face,.12,.03,.15,ink,0,.22*face);
   neon(x+.77,y+1.15,z+.21*face,.11,.05,.12,gold);
   box(x,y+1.54,z-.46*face,1.37,.73,.095,ink,0,-.16*face);
   if(readout)for(let j=0;j<4;j++){
     const w=.39+.29*sin(j*19+z);
     const row=z-(.381+j*.016)*face;
     neon(x-.55+w*.5,y+1.37+j*.103,row,w,.035,.03,colour);
     for(const a of [0,1])neon(x+.31+a*.17,y+1.37+j*.103,row,.097,.048,.032,(j+a)%3?colour:gold)
   }
   spot(x,y+1.3,z,3,1,colour,.19,true).rotation.y=face<0?PI:0
 }
 // Pressurised hangar, with a full-height force screen across the bow.
 box(0,-.55,-6,52,1,74,dark);
 for(let i=-6;i<7;i++)for(let j=-7;j<5;j++){
   const x=i*4,z=j*6+3;
   box(x,-.11,z,3.952,.22,5.95,random()<.5?0x364152:0x333d50);
   for(const s of [-1,1])box(x+s*1.72,.006,z-2.64,.22,.018,.11,dark)
 }
 for(const s of [-1,1]){
   box(25.5*s,13,-6,1.2,28,74,ink);
   box(16*s,2.5,-42,20,5,1,ink);
   box(s*24,14,-42,4,25,1.7,hull);
   box(s*21.8,21,-42,10,2,2,copper,0,0,s*.72);
   box(s*17.6,24.35,-42,9,.52,1.78,steel);
   neon(s*21.8,12,-41.65,.18,21,.27,ice);
   neon(s*9.75,4.92,-41.34,12,.12,.14,white);
   for(let k=0;k<7;k++){
     const z=-36+k*10;
     box(24*s,11,z,2,22,1.7,steel);
     box(20.2*s,19.6,z,1.96,11.4,1.71,ink,0,0,s*.77);
     box(s*23.0,7,z,.84,14,2.55,ink);
     box(s*21.94,3.2,z,2.06,6.4,2.88,copper);
     neon(21.88*s,9.45,z+.2,.29,6,.52,white);
     neon(18.94*s,19.39,z+.28,.19,8,.46,k%2?ice:gold,0,0,s*.77);
     box(23.64*s,10.5,z+4.8,1,4.3,7.83,dark);
     for(let j=0;j<8;j++)neon(23.1*s,9.35+j%2*1.33,z+1.6+(j>>1)*1.72,.22,.79,1.47,j%4===2?gold:0x667393);
     for(let j=0;j<15;j++)box(24.5*s,16,z+1.3+j*.55,.34,3.47,.24,hull);
     box(22*s,7.84,z+4.7,4,.41,8,ink);neon(20*s,7.8,z+4.7,.11,.09,7.57,orange);
     box(s*11.98,24.5,z,18.1,1,1.35,steel);
     block(23.1*s,z,4.54,2.88);
     box(5.8*s,.021,z,.16,.04,9.8,orange);
     for(let j=0;j<6;j++)neon(6.35*s,.022,z+1.51*j,.14,.05,.61,j%3===2?ice:gold);
   }
   for(let j=0;j<5;j++){
     const z=17-j*12;
     neon(s*8.9,23.58,z,1.2,.39,10.2,white);
     spot(s*8.9,23.26,z,6,8,white,.12,false,true);
     spot(s*6.4,.055,z,2.1,15,orange,.28,false,true);
     spot(s*21.9,.042,z,6,16,ice,.24,false,true);
   }
   box(s*12.43,25.45,-5,19.06,.84,76,steel);
   for(let j=0;j<3;j++)part(cyl,s*(13+j*.84),24.3,-6,.36,73,.36,j===1?red:ink,0,PI/2)
 }
 neon(0,24,-41.31,34,.11,.18,ice);
 box(0,25.45,-.5,5.84,.84,70.24,steel);
 box(0,.35,-42,13,.7,1,ink);
 for(let i=0;i<22;i++)neon(-21+i*2,5.14,-41,.9,.11,.18,ice);
 // Two levels of switched power buses and numbered maintenance bays.
 for(const side of [-1,1]){
   for(let i=0;i<7;i++){
     const z=-36+i*10;
     box(20.88*side,3.26,z,.19,5.68,2.38,ink);
     for(let j=0;j<5;j++){
       const x=20.76*side,y=1.19+j*.97;
       box(x,y,z,.13,.79,2,steel);
       for(let k=0;k<4;k++)box(x-.08*side,y-.232+k*.135,z,.095,.064,1.53,dark);
       neon(x-side*.11,y+.21,z+.81,.05,.067,.16,j%2?orange:ice)
     }
     for(const a of [-1,1]){
       part(cyl,side*20.72,3.08,z+1.23*a,.08,6.11,.08,hull);
       neon(20.72*side,5,z+1.23*a,.21,.35,.21,gold)
     }
     for(let j=0;j<5;j++){
       box(side*20.23,8.34,z+1.4+j*1.61,.13,.89,.09,hull);
       box(side*21.1,6.9,z+1.4+j*1.61,2.31,.17,.25,steel,0,0,-side*.67)
     }
     box(side*20.19,8.8,z+4.7,.1,.09,8.6,hull);
     for(let j=0;j<5;j++){
       const u=15.5+j*.62;
       box(side*u,23.47,z,.53,.24,7.88,j%2?steel:dark);
       box(side*20.28,u-2,z,.123,.52,8.79,j%3?ink:steel)
     }
     for(let j=0;j<3;j++)part(cyl,side*(22.19+j*.35),6.82,z+4.43,.113,10,.113,j===1?copper:steel,0,PI/2);
   }
   for(let i=0;i<34;i++){
     const z=7+i*.5,y=(i+1)*.19;
     for(const u of [1.78,3.82])box(u*side,y+.007,z,.068,.019,.38,dark);
     if(i%3===0)neon(4.21*side,y+.021,z,.26,.016,.19,ice)
   }
   for(let i=0;i<3;i++){
     const z=14-17*i,x=13.6*side;
     for(let j=0;j<44;j++){
       const a=j*PI/22;
       box(x+6.2*sin(a),.014,z+6.3*cos(a),.78,.023,.135,j%11<2?orange:hull,a)
     }
     for(let j=0;j<19;j++)box(side*6.71,.026,z-5.4+j*.59,.52,.026,.22,j%2?dark:hull,.75);
     for(let j=0;j<8;j++)box(x-2.94+j*.83,.025,z+7.11,.63,.029,.12,j%2?orange:steel);
     // Park the folded umbilical beside the jamb, clear of the number.
     for(let j=0;j<7;j++){
       const a=j/6;
       part(cyl,side*(22.24-1.12*a),4.25-a*3.74,15.15-i*20,.124,.81,.124,i%2?copper:steel,0,0,-side*.49)
     }
   }
 }
 flush();group=hold;
 for(const side of [-1,1]){
   for(let j=0;j<9;j++){
     const z=30.6+j*3.28;
     if(side<0&&z>35.6&&z<55)continue;
     box(side*4.88,11.61,z,.12,1.66,.12,steel,0,0,-side*.41);
     box(side*5.1,13,z,.36,1.97,.36,steel);
     box(side*4.26,10.86,z,1.13,.21,.25,dark);
     neon(side*4.26,10.78,z,.82,.09,.27,ice);
     part(cyl,side*4.91,12.44,z,.14,3.32,.14,ink,0,PI/2)
   }
 }
 flush();group=hangar;
 // Recessed longitudinal rails, fastening strips and lamp wells.
 for(const s of [-1,1]){
   for(let i=0;i<15;i++){
     const z=4.68-i*3;
     box(4.33*s,.012,z,.478,.018,2.88,dark);
     for(let j=0;j<8;j++)box(4.33*s,.024,z-1.18+j*.34,.392,.013,.064,steel);
     neon(5.2*s,.02,z,.087,.02,.83,i%3===0?white:steel)
   }
   box(s*10,12.4,28.8,13.5,3.62,1.68,ink);
   for(let i=0;i<7;i++)box(s*(4.88+i*2.04),12.47,27.91,1.67,2.34,.38,steel);
   box(14*s,17.86,29.4,20,7,1.66,dark);
   for(let i=0;i<18;i++)neon(s*(4.99+i*1.05),17.16,28.33,.76,1.56,.33,i%3===0?gold:ice);
 }
 flush();group=bridge;
 for(const s of [-1,1]){
   for(let j=0;j<4;j++){
     const z=-34.91+j*8.16;
     box(s*18.87,30.74,z,1.85,8.99,1.3,dark);
     box(s*17.3,33.54,z,1.47,5.39,1.13,steel,0,0,s*.74);
     neon(s*16.74,33.09,z,.163,4.73,1.2,ice,0,0,s*.74);
     for(let k=0;k<10;k++){
       const x=s*(1.56+k*1.31);
       box(x,35.12,z,1.23,.41,1.19,k%3===0?steel:ink);
       neon(x,34.86,z,.92,.067,.14,k%3===0?ice:white)
     }
   }
   for(let j=0;j<6;j++){
     const x=s*(11.91+1.49*j);
     box(x,31.1,-5.06,.2,8.67,.38,ink);
     neon(x,30.2,-5.29,.091,4.34,.053,j%2?ice:gold)
   }
   for(let j=0;j<10;j++){
     const z=-7.91-j*2.91;
     box(s*5.17,26.13,z,.53,.047,2.81,steel);
     for(let i=0;i<6;i++)box(s*5.17,26.159,z-1.06+i*.41,.44,.017,.229,dark);
     box(s*17.88,26.65,z,1.55,1.07,2.32,steel);
     neon(s*17.11,26.97,z,.091,.087,1.93,j%2?white:ice)
   }
 }
 flush();group=hangar;
 // A recessed exhaust trunk behind each stair stringer. Opening the upper
 // shadow line keeps the flight deck visible from the bottom of the ramp.
 for(const s of [-1,1]){
   for(let i=0;i<4;i++){
     const z=12.8+i*3.08,h=(z-7)*.38;
     box(s*4.53,h*.45,z,.056,h*.83,2.98,dark);
     for(let j=0;j<4;j++)box(s*4.578,h*(.14+j*.163),z,.066,.106,2.73,steel,0,0,-s*.53);
     box(s*4.582,h*.44,z+1.45,.115,h*.843,.103,ink);
     neon(s*4.61,.25,z-1.21,.03,.137,.39,gold)
   }
 }
 // Ramp to the postal hold and upper landing.
 for(let j=0;j<34;j++){
   const y=(j+1)*.19,z=7+j*.5;
   box(0,y*.5,z,9,y,.51,j%3?0x4e5c73:steel);
   box(0,y-.084,z-.26,8.86,.14,.026,ink);
   neon(0,y+.002,z-.21,8.9,.015,.052,j%3?0x888d94:gold);
   for(const s of [-1,1]){
     box(s*4.52,y+.18,z,.14,.86,.51,ink);
     box(s*4.41,y+.31,z,.08,.34,.45,j%3?steel:copper);
     box(s*2.8,y+.008,z,.98,.017,.31,ink);
     for(let k=0;k<5;k++)box(s*(2.42+k*.19),y+.019,z,.054,.012,.24,steel,-.4*s);
     if(j%3===0){
       box(s*4.49,y+.72,z,.17,.84,.14,hull);
       neon(s*4.34,y+.35,z,.086,.103,.31,ice)
     }
   }
 }
 for(const s of [-1,1]){
   box(s*4.53,4.5,15.2,.13,.15,18.66,orange,0,-Math.atan(.38));
   box(s*4.5,4.09,15.2,.095,.1,18.52,hull,0,-Math.atan(.38));
   neon(s*4.43,4.47,15.2,.033,.039,18.52,gold,0,-Math.atan(.38));
   block(s*4.52,15.2,.19,17.15);
   block(s*14.92,27,20.95,6.46);
   if(s<0){
     // Bay 01's approach tunnel continues through the wall. Nothing
     // behind the interlock is walkable, even while the leaf is moving.
     box(-22.96,4.09,26.91,4.19,8.18,6.54,steel);
     box(-5.42,4.09,26.91,2.09,8.18,6.54,steel);
     box(-13.6,8.97,26.91,16.03,2.75,6.6,ink);
     box(-13.6,3.84,30.12,14.87,7.83,.38,0x070d19);
     for(let j=0;j<3;j++){
       const z=24.41+j*2.24;
       for(const side of [-1,1]){
         const x=-13.6+7*side;
         box(x,3.92,z,.44,7.96,.46,dark);
         neon(x-side*.23,3.11,z-.12,.08,4.09,.16,ice);
         box(x-side*.74,6.69,z,.54,2.67,.54,steel,0,0,side*.69);
         neon(x-side*.88,6.53,z-.27,.067,1.87,.048,white,0,0,side*.69);
         for(let k=0;k<3;k++)neon(x-side*(1.94+.5*k),.053,z,.17,.051,.62,k===2?ice:orange)
       }
       box(-13.6,7.58,z,12.48,.36,.45,steel);
       neon(-13.6,7.37,z,6.71,.07,.24,white)
     }
     for(let j=0;j<5;j++){
       const x=-13.6+(j-2)*2.57;
       box(x,8.82,23.67,2.42,2.25,.7,steel);
       for(let k=0;k<7;k++)box(x,8.58+.12*k,23.27,2.07,.066,.12,dark);
       neon(x,8.07,23.27,1.84,.133,.12,j%2?orange:gold)
     }
   }else box(s*14.92,4,26.92,20.95,8,6.5,steel);
   for(let i=0;i<6;i++){
     const x=s*(5.99+i*3.36);
     if(s<0&&i<5)continue;
     box(x,4.14,23.61,3.04,6.99,.19,ink);
     box(x,4.14,23.48,2.82,6.65,.08,steel);
     for(let n=0;n<6;n++)box(x,6.56-n*.24,23.41,2.16,.105,.09,dark);
     neon(x,7.17,23.39,1.61,.076,.12,i%2?gold:ice)
   }
 }
 // The hold starts at 29 m. Butt the ramp against it, or the
 // coincident steel faces flicker through one another on the last step.
 box(0,3.2,26.375,9,6.5,5.25,ink);
 for(let j=0;j<4;j++){
   box(0,6.46,24.6+j*1.44,8.34,.028,1.399,steel);
   for(const s of [-1,1])neon(s*3.84,6.49,24.6+j*1.44,.094,.027,1.19,gold)
 }
 sign('POSTAL HOLD',0,12.66,29.71,5.97,1.17,'#ffb476',PI);
 yield;
 flush();
 // Sunlight through the comb above the aperture falls across the ramp.
 // Only these ribs need to project the moving volumetric shadow.
 const brow=new T.Group();hangar.add(brow);group=brow;
 for(const s of [-1,1]){
   for(let j=0;j<5;j++){
     const x=s*(4.93+3.67*j),y=14.15+1.14*sin(j*7)+j*.47;
     box(x,(25.14+y)*.5,-41,.46,25.14-y,1.45,0x2d3947);
     box(x,(25.14+y)*.5,-40.21,.19,25-y,.23,0x75818a);
     box(x,y,-41,.56,.82,1.67,0x171e27);
     neon(x,y-.44,-40.29,.27,.094,.31,j%2?gold:ice)
   }
   for(const y of [17.8,20.04,21.17]){
     box(s*11.16,y,-41,17.3,.31,1.15,0x242b3a);
     box(s*11.16,y+.18,-40.3,17.3,.09,.15,steel)
   }
 }
 flush();for(const m of brow.children)m.castShadow=m.material===bayMetal;
 const screen=new T.Group();hangar.add(screen);group=screen;
 box(-13.6,3.84,24.02,14.77,7.67,.4,0x19212e);
 for(let j=0;j<6;j++){
   const y=.69+j*1.24;
   box(-13.6,y,23.79,13.97,1.093,.15,j%2?0x373e49:0x2e3541);
   for(const side of [-1,1]){
     box(-13.6+4.25*side,y,23.69,4.21,.86,.106,0x182333);
     for(let k=0;k<4;k++)box(-13.6+4.25*side,y+.139*(k-1.5),23.62,3.38,.086,.09,0x394051);
     box(-13.6+1.27*side,y,23.59,.82,1.12,.314,0x586270);
     neon(-13.6+6.75*side,y,23.63,.117,.71,.089,j%3?gold:orange)
   }
 }
 box(-13.6,.31,23.55,13.89,.48,.42,ink);
 for(let j=-14;j<15;j++)box(-13.6+j*.45,.31,23.329,.219,.39,.066,0xc57628,0,0,-.47);
 flush();group=hangar;
 const flotilla=fleet(T,scene,camera,api,fleck,tex,reduced,screen,light);
 flotilla.lock.enter(api.arrival);
 yield;
 const freight=cargo(T,hangar,api,camera,tex,fleck);
 yield;
 for(let s of [-1,1])for(let j=0;j<3;j++){
   const x=13.6*s,z=14-17*j,i=(s<0?1:4)+j;
   const panelZ=19-20*j;
   box(s*22.92,3.98,panelZ,.25,6.57,6.59,0x1c232d);
   for(let k=0;k<6;k++)box(s*22.75,.92+k*1.04,panelZ,.112,1,6.46,0x282e36);
   for(const a of [-1,1])box(s*22.63,3.94,panelZ+a*3.11,.287,6.61,.091,0x667080);
   neon(s*22.64,7.17,panelZ,.12,.091,4.81,i===2?0xa787ca:0xffcf99);
   sign('0'+i,s*22.67,5.2,panelZ,4.89,3.03,'#fbb766',-s*PI/2);
   if(i===2)sign('NIGHT SHIFT',s*22.67,2.25,panelZ,4.81,1.38,'#d2afff',-s*PI/2);
   if(i===4)sign('ASTER 04',s*22.67,2.25,panelZ,4.81,1.61,'#a3f8ff',-s*PI/2);
   spot(x,.065,z,17,16,0,.94,false,true);
   if(i===1){
     // Keep the centre aisle clear. Follow the nacelles, then the narrower
     // tail, so the player can round the corner to the boarding ramp.
     block(x,z,11.43,5.74);block(x,z-.47,5.06,8.85);
     use(x+.29,z+6.11,'Ride back to Sunport',api.exit,0,3.19)
   }else if(i!==2){
     block(x,z+1.7,9.7,4.9);block(x,z-2.2,3.8,5.7)
   }
   const caseAt=freight.at(i);
   if(caseAt)block(caseAt.x,caseAt.z,1.09,1.53);
   const inspect=use(caseAt?.x??x,caseAt?.z??clamp(z+6,-36,21),i===2?'Read the flight log':i===4?'Fly Aster 04':'Inspect shuttle 0'+i,()=>{
     if(i===4){flotilla.toggle();return}
     if(i===2)api.discover('liner-log','Shuttle 02 is overdue. Its last transmission was a request for a table at Chiefs.');
     else freight.inspect(i)
   },0,4.1);
   if(caseAt)inspect.stop=true
 }
 flush();group=hold;
 // The aft postal hold.
 const freightDeck=freightFrames(T,hold,aftMetal,box,neon);
 box(0,.06,45,43,.12,36,ink);
 // Leave an opening for the cellar floor and its inclined entrance.
 box(8.5,6.22,44,26,.46,30,steel);
 box(-13,6.22,32.25,17,.46,6.5,steel);
 box(-13,6.22,56.75,17,.46,4.5,steel);
 box(0,14.41,44,43,.69,30,ink);
 for(const side of [-1,1])box(side*11.91,10.1,58,19.12,8,1,ink);
 box(0,12.16,58,4.72,3.98,1,ink);
 sign('ORBITAL NURSERY',0,11.99,57.43,9.12,1.64,'#ffe5b1',PI);
 for(let i=0;i<15;i++){
   if(abs(i-7)<2)continue;
   for(let j=0;j<4;j++){
     const x=(i-7)*1.61,y=7+j*.56;
     box(x,y,57.4,1.51,.49,.48,j===2?copper:steel);
     box(x,y,57.12,.79,.15,.095,ink);neon(x+.6,y,57.12,.079,.067,.09,i%3?gold:ice)
   }
 }
 sign('FLIGHT DECK',0,12.66,30.28,7.94,1.67);
 box(0,13.05,30,43,2.67,.38,ink);
 // Three deep pressure frames shelter the sorting aisle. They run over
 // the freight stacks, leaving both the player and the chase camera room.
 for(const z of [32.8,38.4,49.6,55.2]){
   box(0,13.59,z,8.42,.87,.86,dark);
   box(0,13.106,z,8.22,.135,.81,steel);
   for(const s of [-1,1]){
     box(s*3.71,12.57,z,.513,1.31,.89,ink,0,0,s*.785);
     box(s*3.55,12.5,z,.092,1.32,.935,steel,0,0,s*.785);
     box(s*3.1,12.96,z,1.95,.266,.56,dark);
     neon(s*3.1,12.812,z,1.72,.041,.24,gold);
     box(s*1.3,13.026,z,1.46,.157,.87,copper);
     for(let i=0;i<3;i++)box(s*(1+i*.36),13.54,z,.13,.58,.929,steel);
   }
 }
 for(const s of [-1,1]){
   for(const x of [2.44,2.68,3.05])part(cyl,s*x,13.61,43.83,.082,28,.082,x<3?steel:copper,0,PI/2);
   for(const z of [31.17,36.88,53.88]){
     box(s*3.87,6.559,z,.157,.17,2.88,dark);
     for(let j=0;j<6;j++)box(s*3.85,6.65,z-1.12+j*.428,.19,.031,.19,hull,s*.32)
   }
 }
 // The recessed shoes take a sliding hatch. A scuffed running plate
 // spans both floor finishes, with the fixings outside the line of feet.
 function sill(x,z,angle){
   const c=cos(angle),s=sin(angle);
   function fit(u,v,h,w,d,material,turned=0,lit=false){
     box(x+u*c+v*s,6.45+h,z-u*s+v*c,w,.012,d,material,angle+turned,0,0,lit)
   }
   fit(0,0,.006,1.59,4.42,ink);
   for(const side of [-1,1]){
     fit(.416*side,0,.017,.686,4.26,0x67717b);
     fit(.698*side,0,.026,.048,4.26,hull);
     fit(.096*side,0,.024,.041,4.26,copper);
     for(const end of [-1,1]){
       fit(.41*side,1.89*end,.028,.488,.378,ink);
       for(let j=0;j<3;j++)fit((.269+.138*j)*side,1.89*end,.04,.059,.247,0xe2a856,-.36*side);
       fit(.408*side,1.614*end,.024,.36,.043,side<0?ice:gold,0,true);
     }
     for(let j=-4;j<=4;j++){
       fit(.418*side,j*.343,.026,.396,.031,j%2?dark:ink);
       fit(.624*side,j*.343,.036,.049,.049,steel)
     }
   }
 }
 sill(21.17,42,0);
 sill(0,57.84,PI/2);
 // The blue branch off the brass runner goes through the gaps in the freight.
 for(const side of [-1,1]){
   const x=1.83*side;
   sign(side>0?'CREW QUARTERS':'CANTINA',x,6.483,39.24,3.21,.81,side>0?'#9fe8fa':'#ffc342').rotation.set(-PI/2,0,PI);

 }
 for(let j=0;j<10;j++){
   const z=31.58+j*2.68;
   box(0,6.454,z,8.02,.018,2.638,0x506079);
   for(const s of [-1,1]){
     box(s*3.68,6.469,z,.21,.021,2.5,ink);
     box(s*3.68,6.484,z,.073,.012,1.34,hull)
   }
 }
 for(let j=0;j<7;j++){
   const x=4.2+j*2.34;
   for(const s of [-1,1]){
     neon(x,6.491,42+s*1.64,2.12,.018,.056,ice);
     box(x,6.476,42+s*.19,.096,.017,.51,hull,-s*.72)
   }
 }
 for(const s of [-1,1]){
   if(s<0)box(s*21,10.3,44,.84,8,30,ink);
   else{
     box(21,10.3,34.3,.84,8,10.6,ink);
     box(21,10.3,51.7,.84,8,14.6,ink);
     box(21,13,42,.84,2.8,4.8,ink)
   }
   box(s*12.86,9.25,30,17.22,5,.45,copper);
   for(let j=0;j<6;j++){
     const z=33+j*4.5;
     if(s>0||z<35||z>54)neon(s*5,13.67,z,8.3,.09,.25,white);
     box(s*10.4,13.88,z-.43,20,.36,.54,hull);
     if(s>0||z<41||z>50)neon(s*4.16,6.48,z,.055,.03,4,gold);
     for(let k=0;k<4;k++){
       const x=s*(6.2+k*3.87);
       if(j===2||j===4&&k<3||s===-1&&j>0)continue;
       const n=1+Math.floor(random()*3);
       if(s>0&&j===3){for(let i=0;i<n;i++)random();continue} // same seed on both sides of the mail press
       for(let i=0;i<n;i++){
         freightDeck.stack(x,7.37+1.85*i,z,s,k,i,j,random()<.57?copper:steel)
       }
       block(x,z,3.54,2.71)
     }
   }
 }
 freightDeck.finish();
 const press=outgoing(T,hold,camera,api,tex,block,use);
 consoleAt(3.25,6.45,51.75,gold,-1);block(3.25,51.75,1.82,.74);
 // A returned envelope sits in the slot until the courier reads it.
 const letter=new T.Group();hold.add(letter);flush();group=letter;
 box(3.25,7.89,51.48,.79,.45,.049,cream,0,.24);
 for(const s of [-1,1])box(3.25+s*.19,7.98,51.465,.44,.024,.03,copper,0,.24,s*.44);
 box(2.95,7.99,51.462,.14,.143,.047,red);
 flush();group=hold;
 letter.visible=!api.has('liner-post');
 use(3.25,51.75,'Open the returned letter',()=>{
   letter.visible=false;api.foley('paper');
   api.discover('liner-post','An envelope with a butterfly in place of a postcode.');
   api.read?.({title:'To Keith, at home',kicker:'Death Star  /  Undelivered mail',body:'“We tried the address you drew us. We found the garden. Lovely tomatoes, by the way. Would you mind putting a number on the house?”',link:'letters',linkText:'Read Keith’s letters'})
 },0,4);
 // The aft seal opens on to an orbital nursery.
 flush();group=hangar;
 const has=id=>api.has?.('liner-'+id)??false;
 const ringside=!!api.camp?.cantina;
 if(ringside)api.camp.cantina=false;
 let blade=ringside||has('blade'),equipped=blade,open=has('garden'),door=open?1:0,radio=has('radio');
 const dockX=1.93,dockZ=17.32;
 yield;
 const prismRig=prism(T,scene,camera,tex,dockX,dockZ,api);
 const actor=knight(T,scene,tex,reduced,ringside?PI/2:0),chase=follow(T,camera,reduced);
 const nuts=fasteners(T,scene,api,tex,use,has,camera);
 block(2.42,0,2.65,2.26);
 let first=false,jumps=0;
 part(oct,dockX,4.3,dockZ,.44,1.4,.44,dark);
 part(cyl,dockX,5,dockZ,.41,.083,.41,ice,0,0,0,true);
 part(oct,dockX,5.064,dockZ,.334,.069,.334,ink);
 spot(dockX,5,dockZ,2.2,.94,ice,.45,true);
 block(dockX,dockZ,.66,.56);
 const take=()=>{
   if(blade)return;
   blade=equipped=true;selected='blade';api.discover('liner-blade','Turn around and head up the ramp to the cantina.');
   api.foley('cartridge',.78)
 };
 const blades=use(dockX,dockZ,'Take the blue saber',take,0,3.95);
 flush();
 const seal=new T.Group();group=seal;hold.add(seal);
 box(0,8.39,57.86,4.67,4,.62,steel);
 for(const s of [-1,1]){
   box(1.05*s,8.39,57.5,1.86,3.57,.16,ink);
   for(let i=0;i<5;i++)box(.96*s,7.1+.65*i,57.37,1.67,.072,.15,steel);
   neon(s*1.91,8.36,57.32,.049,3.01,.13,ice)
 }
 neon(0,8.4,57.22,.081,3.91,.18,ice);
 part(ring,0,8.31,57.1,.754,.754,1.5,ice,0,0,0,true);
 spot(0,8.31,57.02,4.9,4.9,ice,.48,true).rotation.y=PI;
 flush();group=hold;
 const spill=spot(0,6.524,56.48,8.8,8.7,0xffb852,.52);
 for(const s of [-1,1]){
   box(s*2.49,8.42,57.05,.28,4.03,.6,hull);
   for(let j=0;j<8;j++)box(s*2.49,6.72+j*.5,56.71,.23,.26,.071,j%2?ink:copper,0,0,s*.21)
 }
 flush();group=garden;
 seal.position.y=door*4.18;
 const unseal=()=>{
   if(open)return;
   if(!blade&&!amber){api.note('The blue saber is on the flight deck ramp.');return}
   if(!equipped){equip(selected);return}
   open=true;prismRig.pulse();api.foley('seal',.87);
   api.discover('liner-garden','')
 };
 const iris=use(0,57.2,'Open the seal',unseal,0,4.58);
 const grow=nursery({T,api,garden,box,neon,part,cyl,block,sign,fleck,open:api.has('sunflower')});
 const growLight=lamp(0,10,73,0xffc580,28,19);
 const library=seedLibrary({T,api,garden,box,neon,block,sign,use,saved:has('seeds')});
 const pollen=[];
 for(let i=0;i<508;i++)pollen.push((random()-.5)*20,random()*8+6,random()*18+62);
 const seedsGeom=new T.BufferGeometry();
 seedsGeom.setAttribute('position',new T.Float32BufferAttribute(pollen,3));
 let lastMotes=508;
 const motes=new T.Points(seedsGeom,new T.PointsMaterial({color:0xffde85,size:.021,opacity:.52,transparent:true,depthWrite:false,toneMapped:false}));garden.add(motes);
 flush();group=scene;


 let amber=has('amber'),selected=amber?'amber':'blade';
 equipped=amber||blade;
 const {aimDeck,apply:lightDeck}=deckWindow(T,scene,light);
 const renderer=yield;
 // A direct trip has no shuttle sequence in which to hide shader work.
 // The lights and fog are final here, even though the rooms are not.
 const lighting=renderer&&!api.arrival?sceneLight(T,scene,null,'liner'):null;
 if(lighting){
   yield {lighting};
   lightDeck();yield* lighting.section(renderer,camera)
 }
 const bar=yield* cantina({T,scene,fleck,camera,box,neon,part,sign,spot,block,use,flush,group:g=>group=g,cyl,lens,oct,api,
   leaveStool(y,p,turned){if(turned||first){yaw=y;pitch=clamp(p,first?-1.41:-1.12,first?1.41:.39)}},
   takeAmber(){
     if(amber)return;
     amber=equipped=true;selected='amber';prismRig.pulse();
     api.discover('liner-amber','You found the amber saber. The blue seal in the postal hold takes either colour.')
   }
 });
 yield;
 const rec=yield* recreation(T,scene,camera,api,tex,use,flotilla.model,fleck);
 yield;
 if(lighting){lightDeck();yield* lighting.section(renderer,camera)}
 const sorter=postal(T,scene,camera,api,tex,use,block,actor,!ringside&&!has('cantina')?dockZ:null);
 const controls=document.createElement('style');
 controls.textContent='.mailrun .linerCrew,.mailrun #radar,.mailrun #reticle,.mailrun #thumbs [data-control=tool],.mailrun #thumbs [data-control=swing],.mailrun #thumbs [data-control=jump]{display:none!important}';
 controls.textContent+='.at-bar :is(.linerCrew,#radar,#reticle,#thumbs,#markers){display:none!important}';
 controls.textContent+='.parcels .linerCrew,.parcels #radar,.parcels #reticle,.parcels #touch,.parcels #markers{display:none!important}.parcels.catching #interact{background:#65ffcd;color:#0a241f}.parcels #interact{bottom:calc(var(--low) + 52px)}';
 api.hud.append(controls);
 yield;
 const crewHUD=shipHUD(api,bar,nuts,()=>action('switch'));
 // Upper observation deck with accessible radio, orrery and navigation table.
 flush();group=bridge;
 const up=26.1;
 box(0,25.95,-20,44,.3,32,ink);
 box(0,25.97,-38,5.14,.26,4,dark);
 // The lift faces the windows. Three depths of steel separate the
 // pressure seal, the ribs and the service gantries outside the glass.
 box(0,26.75,-4,44,1.31,.54,steel);
 box(0,35,-4,44,2,.54,ink);
 for(const s of [-1,1]){
   box(s*16.8,30.5,-4,10.4,7.3,.5,steel);
   for(let k=0;k<3;k++){
     const x=s*(3.42+3.89*k);
     box(x,30.7,-3.81,.37,7.48,.97,ink,0,0,s*.156);
     box(x,30.7,-4.296,.196,7.48,.128,steel,0,0,s*.156);
     box(x+.131*s,30.7,-4.311,.069,7.48,.115,dark,0,0,s*.156);
     for(const y of [27.78,33.48]){
       const u=x-(y-30.7)*s*.157;
       box(u,y,-3.9,.53,.31,1.09,hull,0,0,s*.156);
       box(u,y,-4.46,.372,.13,.072,ink);
       neon(u,y,-4.502,.129,.058,.025,k%2?gold:ice)
     }
   }
   box(s*10.86,30.6,-3.08,2.013,11.65,1.36,ink,0,0,s*.42);
   for(let i=0;i<6;i++){
     const x=s*(14.3-i*1.38);
     box(x,27.39,-1.82,1.33,1.33,3.67,steel);
     box(x,28.18,-2.4,1.095,.29,1.22,dark);
     neon(x,28.06,-3.088,.534,.041,.051,i%3?ice:gold)
   }
   // A pair of illuminated docking arms clears the observation glass.
   for(const level of [25.89,26.87])box(s*15.94,level,7.3,16.18,.205,.73,steel);
   for(let k=0;k<13;k++){
     const x=s*(8.34+k*1.2);
     box(x,26.39,7.3,.146,1.47,.44,ink,0,0,k%2?.86:-.86);
     if(k%3===0)neon(x,27.13,7.3,.161,.21,.18,orange)
   }
   const x=9.08*s;
   part(cyl,x,28.43,7.3,.12,4.62,.12,steel);
   part(cyl,x,30.89,7.3,.154,.253,.154,orange,0,0,0,true);
   box(x,28.27,7.3,.76,1.47,.67,ink);
   for(let k=0;k<3;k++)neon(x,28.02+.23*k,6.95,.42,.061,.073,k?ice:gold)
 }
 for(const y of [27.42,33.98]){
   box(0,y,-4.21,23.1,.279,.42,ink);
   box(0,y,-4.443,23.1,.115,.091,steel);
   for(let j=-6;j<=6;j++){
     box(1.727*j,y,-4.475,1.637,.135,.049,dark);
     if(y<30)neon(1.727*j,y,-4.501,1.326,.045,.036,j%4?gold:ice)
   }
 }
 spot(-6.17,26.17,-6.4,11.1,8.4,orange,.22);
 box(0,36,-20,44,.65,32,ink);
 for(let j=0;j<10;j++){
   const z=-5.66-j*3.1;
   for(let s of [-1,1]){
     box(s*7.46,26.1,z,.19,.04,2.85,steel);
     neon(s*4.69,26.13,z,.084,.04,2.68,orange);
     box(s*8.91,35.41,z,17.8,.59,.41,steel);
     neon(s*5.83,35.09,z,1.94,.045,.21,white);
     if(j===0)box(s*15.77,30.14,-4.35,8.25,7.91,.46,ink);
     for(let k=0;k<7;k++){
       if(j===0&&k>=4)box(s*(4.74+1.72*k),29.61,-4.44,1.53,4.48,.06,steel);
       const light=random()<.28?0xff9a47:0x31587f;
       if(k>=4)neon(s*(4.74+1.72*k),27.43+j*.45,-4.85,1.2,.115,.12,light)
     }
     for(let k=0;k<5;k++){
       const x=s*(17.4+k*.77);
       if(j===0)box(x,28.82,-4.84,.59,6.97,.69,k===3?copper:ink);
       neon(x,27.23+j*.48,-5.22,.33,.26,.09,random()<.28?0xff8544:0x434b68)
     }
   }
 }
 const consoleDesk=consoles(T,{box,part,cube,cyl,lens,ring});
 for(const s of [-1,1]){
   box(s*21.8,30.3,-20,.6,12,32,ink);
   box(s*11.8,27,-35.66,18.9,2,.38,steel);
   neon(s*11.8,28,-35.66,18.9,.09,.43,ice);
   for(let i=0;i<5;i++){
     const z=-8-i*5.8;
     box(s*20.3,31,z,.72,10,.81,steel,0,0,s*.19);
     neon(s*17,35.37,z,8,.11,.33,white);
     box(s*9,26.16,z,.09,.04,5.25,copper);
     consoleDesk(s*11,z,i%2?gold:ice);block(s*11,z,1.9,.94,1);
     // Communications sockets and a flush cable duct behind each chair.
     box(s*11,26.113,z+.68,3.6,.024,4.1,0x384357);
     for(const a of [-1,1]){
       box(s*11+a*1.56,26.136,z+.68,.07,.024,3.91,dark);
       box(s*11+a*.47,27.02,z-.48,.16,.82,.11,copper);
       neon(s*11+a*.47,27.58,z-.531,.075,.36,.052,i%2?gold:ice)
     }
     if(i!==(s===1?3:1)){
       box(s*11,26.45,z+1.41,.26,.685,.26,steel);
       box(s*11,26.168,z+1.41,.942,.082,.878,ink);
       box(s*11,26.789,z+1.39,1.071,.175,.772,dark);
       box(s*11,27.237,z+1.76,1.073,1.129,.221,copper,0,.095)
     }
     block(s*11,z+1.46,1.2,1.13,1)
   }
   box(s*5.7,30.87,-35.57,.35,10,.4,hull,0,0,s*.23)
 }
 // Recess the bridge clockwork inside a split ring. The open centre
 // keeps the projection legible from the lift.
 for(let i=0;i<32;i++){
   const a=i*PI/16,s=sin(a),c=cos(a);
   box(s*3.148,26.69,-15+c*3.148,.544,.935,.309,i%4?ink:steel,a);
   box(s*3.24,26.99,-15+c*3.24,.43,.21,.276,dark,a);
   if(i%4)neon(s*3.38,26.99,-15+c*3.38,.326,.067,.018,i%3?ice:gold,a);
   box(s*3.23,35.24,-15+c*3.23,.64,1.07,.609,ink,a);
   neon(s*3.23,34.67,-15+c*3.23,.513,.034,.283,ice,a)
 }
 for(const s of [-1,1])for(let j=2;j<5;j++){
   const x=s*(4.74+j*3.44);
   box(x,30.06,-5,.137,7.68,.52,steel);
   box(x+.12*s,30.16,-5.15,.113,6.77,.394,dark);
   for(const y of [27.11,30.6,32.5])box(x, y,-5.2,.348,.129,.304,hull)
 }
 part(oct,0,26.7,-15,3.3,1.2,3.3,steel);
 part(cyl,0,27.31,-15,2.58,.09,2.58,ink);
 // Relief map suspended above the bridge, with latitude lines and live orbital fixes.
 const globe=new T.Group();bridge.add(globe);globe.position.set(0,29.2,-15);
 const holo=new T.Mesh(new T.SphereGeometry(1.43,48,32),new T.ShaderMaterial({
   uniforms:{fleck:{value:fleck}},
   vertexShader:`varying vec3 axis,v;
     void main(){axis=position;v=normalize(normalMatrix*normal);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
   fragmentShader:`varying vec3 axis,v;uniform sampler2D fleck;
     void main(){
       vec3 p=normalize(axis);
       vec2 q=p.xy*.58+p.z*.23;
       float n=texture2D(fleck,q*.49).r+.24*texture2D(fleck,q*2.).r;
       float f=smoothstep(.564,.579,n);
       vec2 a=vec2(atan(p.x,p.z),asin(p.y))*vec2(5.093,3.82);
       vec2 b=abs(fract(a+.5)-.5);
       float grid=1.-smoothstep(0.,.036,min(b.x,b.y));
       vec3 c=mix(vec3(.02,.098,.18),vec3(.09,.66,.811)*n*1.59,f);
       c+=vec3(.053,.28,.37)*grid+vec3(.4,.73,1.)*pow(1.-abs(v.z),2.);
       c*=.91+.09*sin(gl_FragCoord.y*1.9);
       gl_FragColor=sRGBTransferEOTF(vec4(c,1.));
       #include <colorspace_fragment>
     }`
 }));
 globe.add(holo);
 const tracks=[];
 for(let j=0;j<3;j++){
   const track=new T.Group();globe.add(track);track.rotation.x=1.09+j*.43;
   const line=new T.Mesh(new T.TorusGeometry(1.82+.49*j,.013,5,90),new T.MeshBasicMaterial({color:j===1?gold:ice,toneMapped:false}));track.add(line);
   const fix=new T.Mesh(lens,new T.MeshBasicMaterial({color:j===1?orange:white,toneMapped:false}));
   fix.position.x=1.82+.49*j;fix.scale.setScalar(.087+.03*j);line.add(fix);tracks.push(line)
 }
 for(let j=0;j<40;j++){
   const a=2*PI*j/40;
   box(2.37*cos(a),27.377,-15+2.37*sin(a),.31,.09,.064,steel,-a);
   neon(2.16*cos(a),27.37,-15+2.16*sin(a),.093,.076,.081,j%4?ice:gold)
   box(3.6*cos(a),26.126,-15+3.6*sin(a),.48,.032,.067,j%5?steel:copper,-a);
   if(j%5===0)neon(3.85*cos(a),26.146,-15+3.85*sin(a),.32,.041,.11,ice,-a)
 }
 part(ring,0,27.32,-15,2.42,2.42,1.7,ice,0,PI/2,0,true);
 part(ring,0,26.55,-15,3.21,3.21,1.84,copper,0,PI/2);
 // The circled fix remains on the projection after the chart has been read.
 const fixMarker=new T.Mesh(new T.TorusGeometry(.226,.021,5,32),new T.MeshBasicMaterial({color:gold,toneMapped:false}));
 fixMarker.position.set(0,.37,-1.418);fixMarker.visible=has('sky');globe.add(fixMarker);
 spot(0,29.2,-15,8,8,ice,.16,true);spot(0,26.16,-15,14,14,ice,.17);

 const crew=officers(T,bridge,api,use,camera,{box,neon,part,cyl});
 const chartKey=use(0,-15,'Read the star chart',()=>{
   crew.inspect();
   fixMarker.visible=true;
   const bearing=Math.atan2(x,z+15);
   fixMarker.position.set(1.418*sin(bearing),.37,1.418*cos(bearing));fixMarker.rotation.y=bearing;
   if(!has('sky'))api.discover('liner-sky','')
 },1,5.9);
 consoleDesk(-2.26,-26,gold,-1,true);block(-2.26,-26,1.82,.8,1);
 for(const s of [-1,1]){
   box(-2.26+s*.84,27.88,-25.551,.078,1.77,.073,steel);
   sign('RADIO',-2.26,28.463,-25.57+s*.053,1.86,.398,'#9fe8fa',s<0?PI:0)
 }
 const dial=new T.InstancedMesh(cube,lum,15);bridge.add(dial);
 for(let i=0;i<15;i++)dial.setColorAt(i,col.set(i>11?gold:ice));
 const receiver=spot(-2.26,26.16,-26,5.6,5.6,ice,.22);
 let tune=false;
 const radioKey=use(-2.26,-26,'Tune the radio',tuneRadio,1,4.4);
 function tuneRadio(){
   if(!radio){radio=true;api.discover('liner-radio','You can now listen to the band from your pack.')}
   tune=!tune;api.foley('switch');
   if(tune&&!api.audible)api.note('Turn on sound to hear the band.',2.4)
 }
 // The platform is an uninterrupted vertical path through the open span between decks.
 flush();group=scene;
 const liftZ=-37.95;
 for(const s of [-1,1]){
   box(s*2.48,17,liftZ,.26,34,.34,steel);neon(s*2.48,17,liftZ+.19,.085,34,.08,ice);
   part(cyl,s*2.64,15,liftZ-.31,.087,30,.087,copper);
   for(let i=0;i<=29;i++){
     box(s*2.51,.4+i*.9,liftZ,.35,.18,.44,ink);
     neon(s*2.53,.4+i*.9,liftZ+.23,i%5?.091:.23,.062,.062,i%5?ice:gold)
   }
   for(let i=0;i<8;i++){
     const x=s*(3.02+i*.44);
     box(x,.024,liftZ+.84,.183,.024,1.44,i%2?copper:hull,.39*s);
     box(x,26.12,-34.9,.183,.027,.79,i%2?copper:hull,-.39*s)
   }
   for(let j=0;j<3;j++){
     const x=s*(8.74+j*5.5);
     box(x,2.54,-41.41,5.33,4.24,.24,steel);
     box(x,2.53,-41.26,4.81,3.81,.12,dark);
     for(let k=0;k<8;k++)box(x,1.17+k*.379,-41.13,4.59,.184,.223,ink,0,.36);
     neon(x,.58,-41.07,3.44,.063,.17,gold)
   }
   block(s*2.48,liftZ,.33,.46);
 }
 sign('LIFT  /  BRIDGE',0,4.48,liftZ+.47,4.73,.98,'#dcefff');
 sign('LIFT  /  HANGAR',0,30.55,liftZ+.47,4.73,.98,'#dcefff');
 flush();
 const lift=new T.Group();scene.add(lift);group=lift;
 box(0,-.2,liftZ,4.74,.4,4.04,steel);neon(0,.022,liftZ+2,4.74,.041,.075,ice);
 for(let i=0;i<9;i++)box(0,.011,liftZ-1.48+i*.39,4.26,.018,.047,ink);
 part(ring,0,.023,liftZ,1.35,1.35,.89,hull,0,PI/2);
 const liftLight=spot(0,.067,liftZ,7.9,7.4,ice,.46);
 box(0,.54,liftZ-1.87,4.74,1.08,.26,ink);
 neon(0,1.1,liftZ-1.87,4.74,.085,.28,gold);
 for(let s of [-1,1]){
   for(let i=0;i<4;i++){
     const z=liftZ-1.34+i*.89;
     box(s*2.21,.63,z,.148,1.23,.161,ink);
     neon(s*2.12,.79,z,.041,.48,.071,ice)
   }
   box(s*2.21,1.43,liftZ,.23,.61,.86,copper);
   neon(s*2.19,1.46,liftZ+.44,.21,.19,.04,white);
   box(s*2.3,.6,liftZ,.098,1.29,3.91,steel);
   neon(s*2.3,1.25,liftZ,.112,.079,3.91,white)
 }
 flush();
 group=scene;
 actor.model.traverse(o=>{if(o.isMesh&&!o.material.transparent)o.castShadow=true});
 let deck=0,x=0,z=20,yaw=0,pitch=-.105,alt=0,vy=0,vx=0,vz=0,travel=0,current=null,elapsed=0,lastFov=0;
 if(ringside){x=-7.18;z=45.68;yaw=PI/2}
 let lastLabel="",won=has('pin'),pinOn=won,chain=0,windowLeft=0,recovery=0,queued=false,drop=false;
 let loss=null;
 const fx=combatFX(T,scene,tex,reduced);
 const tape=mountKeepsake(T,scene,api,'liner',{isPaused:()=>!!(deck!==0||watch.active||flotilla.active||sorter.active||bar.inside)});
 const groundShadow=contactShadows(T,scene,16,{tint:0x0c1018,softness:3.1,lift:.022});
 const hitStop=createHitStop();
 function onCombatImpact(info){
   fx.emit({...info,colour:selected==='amber'?0xff9b2e:0x45e8ff});
   prismRig.clash(info.deflect?1.25:info.heavy?1:.72);
   hitStop.trigger(info.deflect?.058:info.heavy?.048:.036,reduced,api.motion.impacts)
 }
 function defeated(caption){hitStop.reset();loss=knockout(api,caption)}
 const spar=sparring(T,scene,api,tex,()=>{
   bar.verdict(won?'The twins want a rematch.':'The twins give you a gold pin. You can take it off in your pack.');
   if(!won){won=pinOn=true;api.discover('liner-pin','')}
 },(dx,dz)=>{
   vx=dx*16;vz=dz*16;vy=4;alt=.01;api.foley('bagThud',.91)
 },defeated,onCombatImpact);
 // Bay 02 stays open to the rest of the hangar until a visitor volunteers.
 // Backing up to the nursery used to trap the camera against the shutter.
 // Swing beside the courier, then follow through the opening under its lintel.
 let beforeWatch;
 yield;
 const watch=yield* weatherWatch(T,scene,camera,api,tex,use,(a,b)=>{
   x=a;z=b;deck=0;first=false;yaw=watch.active?watch.bearing:PI/2;pitch=-.105;
   vx=vz=alt=vy=jumps=travel=chain=windowLeft=recovery=0;hitStop.reset();
   current=null;lastLabel='';queued=drop=false;api.prompt('');
   if(watch.active){
     if(bar.playing)bar.equip('pip');
     // The night shift lends a practice saber, even if the player skipped the ramp.
     beforeWatch=equipped;equipped=true
   }else if(beforeWatch!==undefined){equipped=beforeWatch;beforeWatch=undefined}
 },defeated,chartLight,growLight,apronLight,onCombatImpact);
 // Give the shader warm-up the same crew and lights as the opening shot.
 watch.update(0,0,x,z,0,deck,0);
 use(-16.7,41.45,'Ask the drummer about Gale',()=>{bar.focus('Drummer');watch.brief()},0,2.83,'Drummer');
 use(-16.41,45.62,'Talk to the pianist',()=>{bar.focus('Pianist');api.speak('Pianist',watch.cleared?'“We’re doing requests again. Quietly.”':'“Ask the drummer at the end of the stage about the storm.”')},0,2.68,'Pianist');
 use(-16.7,49.67,'Talk to the horn player',()=>{bar.focus('Horn player');api.speak('Horn player','I’ve been counting in the next song since Tuesday.');api.foley('keys',.26,.17)},0,2.86,'Horn player');
 use(-9.09,43.72,'Talk to the red twin',()=>{bar.focus('Red twin');api.speak('Red twin','Three swings in a row gets the crowd going.')},0,1.97,'Red twin');
 use(-10.25,47.62,'Talk to the blue twin',()=>{bar.focus('Blue twin');api.speak('Blue twin','My brother reckons he’s the pretty one. We came out of the same mould.')},0,1.97,'Blue twin');
 let look=null,subject=null,focusAmount=0;
 const portraitEye=new T.PerspectiveCamera();
 // Frame an answer from the foot of the ramp or across the sorting
 // rail. Only pressing Talk starts a shot. Steering gives control back.
 function exchange(dt,move){
   if(first||watch.active||reduced){subject=null;focusAmount=0;return false}
   if(move||recovery||!talking(subject))subject=null;
   if(!subject&&!focusAmount)return false;
   const narrow=camera.aspect<.82;
   const guard=watch.greeting;
   if(subject&&guard){
     const p=guard.rig.full.position;
     const angle=p.y>0?-.38*Math.sign(p.x):guard.rig.full.rotation.y+.32;
     const distance=narrow?1.81:1.46;
     portraitEye.position.set(p.x+sin(angle)*distance,p.y+2.284,p.z+cos(angle)*distance);
     portraitEye.lookAt(p.x,p.y+(narrow?1.906:1.982),p.z)
   }else if(subject){
     const p=sorter.pilot.position,angle=sorter.pilot.rotation.y-.27,distance=narrow?4.52:3.17;
     portraitEye.position.set(p.x+sin(angle)*distance,p.y+1.842,p.z+cos(angle)*distance);
     portraitEye.lookAt(p.x,p.y+(narrow?1.23:1.42),p.z)
   }
   focusAmount=clamp(focusAmount+dt*(subject?2.11:-3.7),0,1);
   const k=focusAmount*focusAmount*(3-2*focusAmount);
   camera.position.lerp(portraitEye.position,k);camera.quaternion.slerp(portraitEye.quaternion,k);
   return k>0
 }
 const contact=(combo,slam)=>watch.active?watch.attack(x,z,combo,slam):spar.hit(x,z,combo,slam,deck);
 function strike(){
   if(!equipped&&(blade||amber))equip(selected);
   if(equipped&&!api.has('liner-swing'))api.discover('liner-swing',bar.inside?'Someone in the bar claps.':'');
   if(recovery>0){queued=true;return}
   chain=windowLeft>0?chain%3+1:1;
   drop=alt>.18&&!bar.playing;
   if(drop){chain=3;vy=-16}
   recovery=chain===3?.43:.255;windowLeft=.85;
   prismRig.pulse(chain);nuts.pull();
   if(!drop)look=contact(chain,false)??null
 }
 const ascend=()=>{
   lastLabel="";current=null;hitStop.reset();
   drop=queued=false;travel=.001;vx=vz=alt=vy=jumps=0;api.prompt('');api.foley('liftRide',.8)
 };
 use(0,liftZ,'Ride up to the bridge',ascend,0,5.1);
 use(0,liftZ,'Ride down to the hangar',ascend,1,5.1);
 function blocked(x,z){
   if(watch.active)return watch.blocked(x,z);
   if(!deck&&watch.blocked(x,z))return true;
   if(!deck&&x>20&&z>30)return rec.blocked(x,z);
   if(deck===1){
     if(hypot(x,z+15)<3.69||z<-39.37||z>-4.58||abs(x)>21.14||(z<-35.29&&abs(x)>2.01))return true;
   }else if(spar.blocked(x,z)||abs(x)>24.33||z<-40.83||z>82.45||(z>56.62&&z<62.48&&(abs(x)>1.97||door<.79))||(z>=62.48&&abs(x)>10.75)||(z>23.2&&z<30.69&&abs(x)>4.03)||(z>=30.69&&abs(x)>20.12)||(z<-35.43&&z>-40.28&&abs(x)>2.01&&abs(x)<2.76)||(z<-39.36&&abs(x)<2.76))return true;
   return solids.some(([a,b,w,d,k])=>k===deck&&abs(x-a)<w&&abs(z-b)<d)
 }
 // Trace against tall obstacles only. Rails and waist-high consoles should stay in frame.
 function wall(a,b,h){
   if(!deck&&a>20&&b>30)return rec.wall(a,b,h);
   if(deck)return abs(a)>21.2||b> -4.51;
   if(b>56.68&&b<62.66&&(abs(a)>1.82||door<.79))return true;
   if(b>=62.66&&(abs(a)>6.22||b>=82.6))return true;
   if(b>30.16&&b<57.7&&abs(a)>20.34||b>23.68&&b<30.33&&abs(a)>4.07)return true;
   if(b<30&&abs(a)>24.31)return true;
   if(b>30&&b<57.68&&a< -4.05&&a> -5.55){
     const dz=abs(b-45.68);
     if(dz>2.34)return true;
     if(h>8.81&&hypot(dz,h-8.81)>2.38)return true
   }
   if(a< -17.3&&b>35.4&&b<54.6)return true;
   // The press has room for a boot around the belt. Only the two
   // uprights can catch the lens. Keep the cargo stacks continuous.
   if(b>30&&b<57.68&&h<12.42)return solids.some(([x,z,w,d,k,top])=>
     !k&&h<top&&z>31&&z<57&&abs(a-x)<w&&
     (z===47.74?abs(b-z)<d-.22:abs(b-z)<d&&(w>1.71||d>2.3)));
   return false
 }
 lightDeck();
 function showRooms(){
   const onDeck=!deck&&!travel&&!flotilla.active&&!sorter.active;
   const hiddenHangar=onDeck&&!watch.active&&(z>63||(z>37&&(x<-12||x>26)));
   bridge.visible=!!(deck||travel||flotilla.active||(!watch.active&&z< -22));
   hangar.visible=flotilla.active||(!hiddenHangar&&(!deck||travel||z< -30)&&Math.abs(x)<30);
   hold.visible=flotilla.active||(onDeck&&!watch.active&&(z>5||cos(yaw)<0));
   garden.visible=onDeck&&open&&!watch.active&&z>28&&x>-12&&x<16;
   const distance=T.MathUtils.smoothstep(z,29,42);
   sheen.visible=onDeck&&hangar.visible&&distance<1;
   sheen.userData.opacity=1-distance;
   globe.visible=!!deck||!!travel
 }
 showRooms();
 let waitingForRelease=false;
 const contacts=deckContacts(sheen.material.uniforms);
 const sparks=shavings(T,hangar,sheen.material.uniforms.scar.value);
 const actorState={pinOn:false,dance:null,twirl:0,chain:0,lock:null,look:null,hurt:0};
 function update(dt,t,input){
   contacts.tick(dt);fx.update(dt);
   sheen.userData.seconds=t;
   // A held stick can still be down when the other thumb taps the stool.
   // Let go once before treating the next step as a request to leave.
   if(waitingForRelease){
     if(!(input.x||input.z)||!bar.seated&&!freight.active)waitingForRelease=false;
     else input={...input,x:0,z:0}
   }
   if(loss){
     if(!loss.update(dt))return;
     loss=null;api.clear();
     if(watch.active)watch.finish()
   }
   const time=reduced?0:t;
   showRooms();
   if(flotilla.active||travel||sorter.active)aimDeck(camera,false);
   if(globe.visible){
     chartKey.label=crew.chart?'Step back':'Read the star chart';
     radioKey.label=tune?'Switch off the radio':'Tune the radio';
     holo.rotation.y=time*.25;
     const levels=tune&&!reduced?bar.levels():null;
     receiver.material.opacity=tune?.58:radio?.34:.14;
     for(let i=0;i<15;i++){
       const h=levels?.071+.432*levels[i]/255:radio?.145+.085*sin(i*2.13):.058;
       dummy.position.set(-2.26+(i-7)*.076,27.42+h*.5,-26.041);
       dummy.scale.set(.048,h,.056);dummy.rotation.set(0,0,0);dummy.updateMatrix();dial.setMatrixAt(i,dummy.matrix)
     }
     dial.instanceMatrix.needsUpdate=true;
     for(let i=0;i<tracks.length;i++)tracks[i].rotation.z=time*.69/(i+1)+i+1
   }
   if(flotilla.update(dt,time,input,watch.active,hangar.visible&&(!deck||travel)&&!(z>32&&abs(x)>6))){
     bar.silence();actor.hide();
     space(time,camera);
     if(light.shadow.autoUpdate===false&&(shadowClock<0||time-shadowClock>=(scene.userData.lowPower?1/12:1/20)||time<shadowClock)){
       light.shadow.needsUpdate=true;shadowClock=time
     }
     lastLabel='';lastFov=0;
     prismRig.update(dt,time,blade,false,0,elapsed,0,reduced,false,actor.socket,false);
     return
   }
   if(sorter.active){
     sorter.update(dt,time,x,z);space(time,camera);
     actor.hide();bar.model.visible=false;lastFov=0;lastLabel='';
     prismRig.update(dt,time,blade,false,0,elapsed,0,reduced,false,actor.socket,false);
     return
   }
   const fov=watch.active?(camera.aspect<.86?74:62):first?(camera.aspect<.86?84:72):(camera.aspect<.86?69:56);
   if(fov!==lastFov||camera.fov!==fov){camera.fov=lastFov=fov;camera.updateProjectionMatrix()}
   windowLeft=max(0,windowLeft-dt);recovery=max(0,recovery-dt);
   if(!recovery&&queued){queued=false;if(!travel)strike()}

   if(bar.inside||watch.active)tune=false;
   let base=0,gliding=false;
   liftLight.material.opacity=travel?.64:current?.z===liftZ?.53:.19;
   if(travel){
     travel=clamp(travel+dt*(reduced?9:.39),0,1);
     const phase=clamp((travel-.08)/.92,0,1);
     const s=phase*phase*(3-2*phase),k=reduced?1:1-exp(-dt*11);
     x*=1-k;z+=(liftZ-z)*k;
     const turn=clamp((travel-.39)/.49,0,1);
     const face=PI*turn*turn*(3-2*turn);
     yaw+=Math.atan2(sin(face-yaw),cos(face-yaw))*k;pitch+=(-.06-pitch)*k;
     base=up*(deck?1-s:s);
     lift.position.y=base;consoleLamp.position.y=base+2;
     if(travel>=1){
       travel=0;deck=1-deck;x=0;z=liftZ;yaw=PI;pitch=-.1;
       api.foley('liftSlide',.72);api.note(deck?'You’re on the bridge. Try the radio or the star chart.':'The hangar. The postal hold is up the ramp.',3.5)
     }
   }else{
     if(bar.seated)bar.lookAround(input.lookX,input.lookY);
     else if(!watch.active){
       yaw=sorter.guide(yaw,x,z,input.lookX,dt)-input.lookX*.0028;
       pitch=clamp(pitch-input.lookY*.0028,first?-1.41:-1.12,first?1.41:.39)
     }
     if(watch.lock){vx=vz=vy=alt=0;queued=drop=false}
     const sp=watch.lock?0:(input.crouch?2.7:input.boost?12.7:6.85)/max(1,hypot(input.x,input.z));
     const ease=1-exp(-dt*17);
     vx+=(sp*(input.x*cos(yaw)-input.z*sin(yaw))-vx)*ease;
     vz+=(sp*(-input.z*cos(yaw)-input.x*sin(yaw))-vz)*ease;
     const steps=1+Math.floor(hypot(vx,vz)*dt/.22);
     const fromX=x,fromZ=z;
     for(let i=0;i<steps;i++){
       const a=x+vx*dt/steps,b=z+vz*dt/steps;
       if(!blocked(a,z))x=a;if(!blocked(x,b))z=b
     }
     const beat=Math.floor(elapsed*2.63/PI);
     elapsed+=hypot(x-fromX,z-fromZ);
     const threshold=!deck&&(abs(z-57.84)<.8||abs(x-21.17)<.8&&abs(z-42)<2.2);
     const surface=threshold?'grate':z>=63.9?'wood':bar.inside?'stone':'metal';
     if(!alt&&!bar.playing&&Math.floor(elapsed*2.63/PI)!==beat){
       api.foley?.(surface,input.crouch?.26:input.boost?.86:.61);
       if(!reduced&&!deck&&input.boost&&dt>0)contacts.sprint(x,z,(x-fromX)/dt,(z-fromZ)/dt,beat%2?1:-1)
     }
     gliding=!drop&&!bar.playing&&jumps===2&&!!input.jump&&vy<=0;
     vy-=(bar.playing&&vy<0?8:23.4)*dt;
     if(gliding){vy=max(-2.12,vy);nuts.pull()}
     if(bar.playing)vy=max(-3.7,vy);
     alt+=vy*dt;
     if(alt<=0){
       if(vy< -6&&!deck&&!bar.playing&&!reduced){
         const plate=equipped&&z<29.7&&(z<6.55||abs(x)>4.44);
         contacts.land(x,z,vy,drop,yaw,plate)
       }
       if(vy< -5&&!bar.playing&&!drop)api.foley?.(surface,min(1.3,-vy*.1));
       alt=vy=jumps=0;
       if(drop){look=contact(3,true)??null;drop=false;api.foley(surface==='metal'?'deckHit':surface,1.34)}
     }
     if((z>56&&z<63||z>28&&z<31)&&alt>1.48){alt=1.48;vy=min(0,vy)}
     base=deck?up:z>=30?floorAtBar(x,z):abs(x)<4.44?clamp((z-6.55)*.38,0,6.45):0;
     let near=null,dist=Infinity;
     if(!watch.active)for(const a of actions){
       if(a.deck!==deck||a===blades&&blade||a===iris&&open||bar.hidden(a,amber))continue;
       // You pass the outgoing tray twice, often walking backwards.
       if(a===press.post&&(x-a.x)*sin(yaw)+(z-47.74)*cos(yaw)<.48)continue;
       const r=hypot(x-a.x,z-a.z);
       if(r<a.r&&r<dist){near=a;dist=r}
     }
     if(!near&&!deck&&!first&&!watch.active&&!spar.active&&!recovery&&!alt&&spar.bots.every(b=>b.hp))near=bar.invitation(x,z)??null;
     current=near;
     tape.update(dt,time,x,base,z,yaw);
     const text=bar.reply||talking(near)?'':freight.active?'Close the case':near===iris?(!blade&&!amber?'Check the blue seal':!equipped?'Equip the saber':'Open the seal'):near?.label||(!deck?tape.prompt:'');
     if(text!==lastLabel){lastLabel=text;api.prompt(text)}
   }
   groundShadow.begin();
   if(scene.userData.lowPower||scene.userData.touchAuto){
     if(!first&&!travel)groundShadow.add(x,base,z,.55,.55,yaw,.42*Math.exp(-alt*.65));
     if(!deck){
       for(const b of spar.bots)if(b.hp)groundShadow.add(b.x,floorAtBar(b.x,b.z),b.z,.52,.52,0,.4)
     }
   }
   groundShadow.end();
   const combat=hitStop.step(dt,reduced,api.motion.impacts);
   spar.update(combat.dt,time,x,z,alt,base,bar.rhythm(t,x,z,yaw,deck,tune));
   watch.update(combat.dt,time,x,z,alt,deck,base);
   const guard=watch.greeting;
   const facing=guard&&current&&!first&&hypot(vx,vz)<.3?Math.atan2(x-guard.x,z-guard.z):null;
   for(const sign of baySigns)sign.visible=!watch.lock;
   const bob=!travel&&alt===0?api.motion.amount*.042*sin(elapsed*2.63)*min(1,hypot(vx,vz)*.24):0;
   let boomReach=1;
   if(watch.active)watch.frame(dt,x,z);
   else if(first){
     camera.position.set(x,base+(bar.playing?1.09:input.crouch?1.19:1.89)+alt+bob,z);
     camera.rotation.set(pitch,yaw,0,'YXZ')
   }else{
     const ringsideView=x< -4.5&&z>35.75&&z<54.38;
     boomReach=chase(dt,x,base,z,yaw,pitch,alt,deck,travel,wall,bar.playing,spar.active?8:hypot(vx,vz),ringsideView&&!deck&&!travel);
   }
   space(time,camera);
   if(light.shadow.autoUpdate===false&&(shadowClock<0||(hangar.visible&&(time-shadowClock>=(scene.userData.lowPower?1/12:1/20)||time<shadowClock)))){
     light.shadow.needsUpdate=true;shadowClock=time
   }
   if(open&&door<1){
     door=reduced?1:min(1,door+dt*.85);seal.position.y=4.18*door*door*(3-2*door);
     if(door===1)api.foley?.('metal',.92)
   }
   spill.material.opacity=.54*door;
   const impact=contacts.impact;
   sparks(!reduced&&!scene.userData.lowPower&&hangar.visible&&!deck&&!travel);
   if(garden.visible){
     grow(time,dt,z,x,vx,vz,impact);library.update(dt,x,z);motes.position.y=.31*sin(time*.65);
     const mc=Math.max(0,Math.min(508,Math.round(508*(scene.userData.perf?.particleScale??1))));
     if(mc!==lastMotes){seedsGeom.setDrawRange(0,mc);lastMotes=mc}
   }
   const still=(bar.seated||!input.lookX&&!input.lookY)&&!input.x&&!input.z&&!input.jump&&!recovery;
   bar.update(dt,time,x,z,base,yaw,amber,first,alt,vx,vz,blocked,spar.bots,still&&!spar.active,impact);
   rec.update(dt,time,x,z,deck,still,first,alt);
   // Keep the glowing prop out of the sightline between the two dancers.
   const watching=bar.inside&&!first&&!spar.active&&!recovery&&!watch.active&&hypot(x+9.67,z-45.68)<3.4;
   const armed=equipped&&!deck&&z<59&&!rec.resting&&!bar.framing&&!watching;
   const mate=bar.playing,ax=mate?bar.partner.x:x,az=mate?bar.partner.z:z;
   const ramp=!deck&&abs(ax)<4.44&&az>6.55&&az<23.72;
   const ay=ramp?clamp((az-6.55)*.38,0,6.45):az>=30?floorAtBar(ax,az):base;
   actorState.pinOn=pinOn;actorState.dance=bar.steps;actorState.twirl=prismRig.twirl;
   actorState.chain=recovery?chain:0;actorState.lock=watch.lock;
   actorState.look=watch.lock?.a??(recovery?look:facing??bar.look??rec.look);
   actorState.hurt=mate?0:watch.active?watch.hurt:spar.hurt;
   const tightBoom=!first&&!mate&&!watch.active&&!travel&&boomReach<.18;
   actor.update(combat.dt,time,ax,ay,az,mate?0:alt,vx,vz,elapsed,armed&&!mate,mate?0:prismRig.arc*(reduced?.42:1),(first||tightBoom)&&!mate,mate,ramp?Math.atan(.38):0,gliding&&alt>0,actorState);
   const moving=deck||travel||input.x||input.z||input.lookX||input.lookY||input.jump||watch.active;
   const printing=press.step(dt,!moving&&current===press.post);
   const atDesk=deck&&crew.frame(dt,time,x,z,travel||input.x||input.z||input.lookX||input.lookY||input.jump,first,tune?bar:null);
   sorter.update(dt,time,x,z,deck);
   const looking=atDesk||freight.frame(dt,moving,impact)||printing||exchange(dt,moving);
   if(rec.screen||looking||bar.close||tightBoom){actor.hide();if(!bar.waking&&!tightBoom)bar.model.visible=false}
   prismRig.update(dt,time,blade,armed&&!looking&&!tightBoom,min(1,hypot(vx,vz)*.22),elapsed,input.lookX,reduced,selected==='amber',mate?bar.socket:actor.socket,first,watch.lock?watch.align:null);
   nuts.update(dt,time,x,base,z,deck,mate,sorter.magnetic,bar.floorShot,impact);
   aimDeck(camera,!deck&&!travel&&!flotilla.active&&!sorter.active);
   crewHUD?.update(first,equipped,selected==='amber',blade||amber)
 }
 function action(name){
   if(freight.active&&(name==='use'||name==='primary'||name==='swing')){freight.close();return}
   if(bar.seated){
     if(name==='use'||name==='primary'||name==='swing'){bar.stand();return}
     if(name==='view'||name==='switch'||name==='jump'||name==='tool')bar.stand()
   }
   if(watch.active){
     if(name==='switch'){watch.finish();return}
     if(watch.lock){if(['swing','primary','use'].includes(name))watch.pushBack();return}
     if(name==='use'||name==='primary'||name==='swing'){strike();return}
     if(name!=='jump')return
   }
   if(sorter.active){sorter.action(name);return}
   if(flotilla.active){if(name==='use')flotilla.stop();return}
   if(travel)return;
   if(name==='tool'){equip(selected);return}
   if(name==='switch'){equip('pip');return}
   if(name==='view'){equip('view');return}
   if(bar.reply&&(name==='primary'||name==='use'))return;
   if(name==='swing'||name==='primary'&&(!current||spar.active)){strike();return}
   if(name==='jump'&&jumps<2&&!drop){
     actor.spring(jumps===1);vy=jumps?8.5:9.4;alt=max(.001,alt);jumps++;
     api.foley(jumps===1?'jump':'swing',.64)
   }
   if((name==='use'||name==='primary')&&!current&&!deck&&tape.use())return;
   if((name==='use'||name==='primary')&&current){
     if(talking(current))return;
     if(current.stop)vx=vz=0;
     current.run();
     waitingForRelease=bar.seated||freight.active;
     if(sorter.active){vx=vz=0;subject=null;focusAmount=0}
     else if(talking(current)&&(watch.greeting||current.speaker==='Zip'))subject=current
   }
 }
 function equip(id){
   bar.stand();
   if(watch.active){api.note('Withdraw from the night shift to change your gear.',2);return}
   if(id==='storm'){if(watch.cleared)watch.toggle();else if(deck)api.route('Lift');else api.route('Bay 02');return}
   if(sorter.active)sorter.leave();
   if(id==='magnet'||id==='sorter'){sorter.equip(id);return}
   if(id==='shuttle'){if(!travel)flotilla.toggle();return}
   if(flotilla.active)return;
   if(id==='pin'){pinOn=!pinOn;return}
   if(id==='view'){
     first=!first;pitch=-.105;api.note(first?'First person':'Follow camera',1.4);return
   }
   if(id==='nuts'){nuts.launch();return}
   if(id==='blade'||id==='amber'){
     if(id==='blade'?!blade:!amber){api.note(id==='blade'?'Find the blue saber on the flight deck ramp.':'Check the cantina.');return}
     equipped=selected===id?!equipped:true;selected=id;api.foley(equipped?'latch':'stow',.73)
   }else if(id==='radio'&&radio){
     if(bar.inside){api.note('Step outside to hear the radio.');return}
     tuneRadio()
   }
   else if(id==='seeds'&&library.saved)library.read();
   else bar.equip(id)
 }
 function items(){
   const blueOn=equipped&&selected==='blade',amberOn=equipped&&selected==='amber';
   return [
     {id:'blade',name:'Blue saber',icon:'blade',description:blade?'Use it on the blue seal. Swing near loose nuts to draw them in.':'Find the blue saber on the flight deck ramp.',action:blueOn?'Stow':'Equip',active:blueOn,locked:!blade},
     {id:'amber',name:'Amber saber',icon:'blade',description:amber?'Sweep up loose nuts and unlock the blue seal.':'Check the stage in the cantina.',action:amberOn?'Stow':'Equip',active:amberOn,locked:!amber},
     bar.item(),nuts.item(),sorter.item(),
     {id:'shuttle',model:flotilla.model,name:'Aster 04',icon:'rocket',description:'Pilot Aster 04 remotely. Fly through the rings and back to the hangar.',action:flotilla.active?'End flight':'Test flight',active:flotilla.active,locked:!!travel},
     ...(watch.unlocked?[watch.cleared?{id:'storm',name:'Gale’s cloud',icon:'relay',model:watch.cloud,description:'A tiny storm follows you around the ship.',action:watch.worn?'Stow':'Wear',active:watch.worn}:{id:'storm',name:'Night shift',icon:'relay',description:'Gale wants a word with the band. Find the sentries in Bay 02.',action:deck?'Find the lift':'Find Bay 02'}]:[]),
     ...(won?[{id:'pin',name:'Champion’s pin',icon:'ticket',description:'A gift from the sparring twins at the cantina.',action:pinOn?'Remove':'Wear',active:pinOn}]:[]),
     {id:'view',name:'Camera',icon:'scope',description:'Switch between the follow camera and first person.',action:first?'Follow':'First person'},
     {id:'radio',name:'Night radio',icon:'radio',description:radio?'Listen to the ship’s jazz broadcast.':'Tune the receiver on the bridge.',action:tune?'Switch off':'Listen',locked:!radio,active:tune},
     {id:'seeds',name:'Sunflower seeds',icon:'seeds',description:library.saved?'A packet with a handwritten note.':'Search the garden behind the postal hold.',action:'Read note',locked:!library.saved}
   ]
 }
 function chart(){
   const liftPoint={x:0,z:liftZ,name:'Lift',icon:'jump'};
   const points=deck?[liftPoint,{x:-2.26,z:-26,name:'Radio',icon:'radio'},{x:0,z:-15,name:'Star chart',icon:'orbit'}]:[
     liftPoint,rec.point,sorter.point,sorter.guidePoint,{x:-13.6,z:3,name:'Flight log',icon:'rocket'},{x:2.42,z:0,name:'Mail plane',icon:'stash'},{x:3.25,z:51.75,name:'Mail',icon:'mail'},
     {x:-13,z:46,name:'Cantina',icon:'vinyl'},open?{x:0,z:79,name:'Nursery',icon:'seeds'}:{x:0,z:57.2,name:'Seal',icon:'key'}
   ];
   if(!deck&&watch.unlocked)points.push(watch.point,{x:-16.7,z:41.45,name:'Drummer',icon:'vinyl'});
   if(!deck&&!blade)points.push({x:dockX,z:dockZ,name:'Blue saber',icon:'blade'});
   if(!deck)points.push({x:13.6,z:20,name:'Aster 04',icon:'rocket'},{x:-13.31,z:20.11,name:'Sunport',icon:'rocket'});
   return {x,z,yaw,deck,points,hide:flotilla.active||sorter.active||watch.active}
 }
 function listener(name){
   const source=bar.source(name)??rec.source(name)??sorter.source(name)??watch.source(name)??crew.source(name);
   if(!source)return {x,z,deck};
   // Measure distance from the player, but pan from the current shot.
   const m=camera.matrixWorld.elements,dx=source[0]-camera.position.x,dz=source[1]-camera.position.z;
   return {x,z,deck,range:hypot(source[0]-x,source[1]-z),pan:clamp((dx*m[0]+dz*m[2])/max(2,hypot(dx,dz)),-.83,.83)}
 }
 return {portrait:actor.model,arrive:flotilla.lock.enter,lighting,render:lighting?.draw,get berthing(){return flotilla.lock.active},update,action,chart,listener,items,equip,get caught(){return !!loss},get motorSpeed(){return flotilla.speed},get soundArea(){return flotilla.active?'orbit':bar.inside?'cantina':tune?'radio':'liner'},dispose(){tape.dispose();groundShadow.dispose();loss?.dispose();rec.dispose();watch.dispose();sorter.dispose();flotilla.stop();spar.dispose();fx.dispose();space.dispose();fleck.dispose();tex.dispose();bar.dispose();prismRig.dispose();crewHUD?.dispose();controls.remove();for(const g of [cube,cyl,lens,oct,ring,plane])g.dispose();for(const t of ownedTex)t.dispose();for(const m of ownedMats)m.dispose()}}
}
