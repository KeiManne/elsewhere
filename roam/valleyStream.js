import {shoal} from './pond.js';
import {floodplainFlat} from './valeWater.js';
import {reflection,riverWake} from './reflections.js';

// The river, reflection, foam and fish read the same flood fill as the player.
export function stream(T,scene,api,get,inside,at,flooded,sources,liquid,level,river,bed,depth){
 const {floor,min,sin,cos,PI,hypot}=Math;
 const time={value:0},dummy=new T.Object3D();
 const rings=Array.from({length:4},()=>new T.Vector3(0,0,5));
 let wake=0;
 function splash(x,z,age=0){
   if(!api.reduced)rings[wake++%rings.length].set(x,z,age)
 }
 const tiles=new T.PlaneGeometry(1,1).rotateX(-PI/2);
 const bank=new T.InstancedBufferAttribute(new Float32Array(flooded.length*4),4);
 tiles.setAttribute('bank',bank);
 const flow=new T.InstancedBufferAttribute(new Float32Array(flooded.length*2),2);
 tiles.setAttribute('streamBed',flow);
 const sheet=new T.MeshLambertMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true,toneMapped:false});
 sheet.onBeforeCompile=s=>{
   s.uniforms.clock=time;s.uniforms.rings={value:rings};
   s.vertexShader=`
     attribute vec4 bank;
     attribute vec2 streamBed;
     varying vec3 world;
     varying vec4 edge;
     varying vec2 bed;
   `+s.vertexShader.replace('#include <begin_vertex>',`
     #include <begin_vertex>
     edge=bank+vec4(position.x,-position.x,position.z,-position.z)+.5;
     world=(modelMatrix*instanceMatrix*vec4(position,1.)).xyz;
     bed=streamBed;`);
   s.fragmentShader=`
     uniform float clock;
     ${riverWake}
     varying vec3 world;
     varying vec4 edge;
     varying vec2 bed;
   `+s.fragmentShader.replace('#include <opaque_fragment>',`
     vec2 q=world.xz;
     vec2 uv=floor(q*32.)/32.;
     float a=sin(uv.x*3.21-clock*1.4+sin(uv.y*3.6+clock*.68));
     float b=cos(uv.y*11.+1.35*clock+uv.x*1.91);
     float wave=a+b+sin(dot(uv,vec2(7.2,19.1))-clock*2.)*.44;
     float bank=min(min(edge.x,edge.y),min(edge.z,edge.w));
     float shallow=1.-smoothstep(.01,.89,bank);
     float froth=1.-smoothstep(.018,.057,bank-wave*.028);
     vec3 splash=wakeAt(q);
     float ripples=splash.z;
     vec3 eye=normalize(cameraPosition-world);
     float fresnel=pow(1.-abs(eye.y),3.);
     float light=clamp(reflectedLight.directDiffuse.r*1.08,0.,1.);
     float depth=smoothstep(.65,3.12,bed.x);
     vec3 colour=mix(vec3(.013,.204,.185),vec3(.006,.069,.098),depth);
     colour=mix(colour,vec3(.086,.34,.212),.39*shallow);
     colour*=vec3(.28,.44,.58)+light*vec3(.86,.69,.58);
     colour+=vec3(.006,.016,.015)*wave;
     colour+=vec3(.025,.074,.052)*(1.-depth)*light*(.58+.42*sin(a*4.21-b*3.9));
     vec3 n=normalize(vec3(.058*a+.23*splash.x,1.,.088*b+.036*wave+.23*splash.y));
     // Reflected pinpricks stretch along the current and split round a
     // moving foot. Keep the calmer, deep centre of the stream legible.
     float comb=sin(uv.x*24.+wave*3.2+uv.y*5.-clock*1.82);
     n=normalize(n+vec3(.022*comb,0.,-.061*comb)*(.53+shallow+ripples));
     float shine=pow(max(0.,dot(reflect(-eye,n),normalize(vec3(-39.,38.,-28.)))),76.);
     float glitter=smoothstep(2.03,2.37,wave);
     vec3 foam=vec3(.5,.77,.77)*(.39+.66*light);
     float surge=1.-smoothstep(.02,.62,clock-bed.y);
     outgoingLight=max(colour,vec3(.001))+foam*(.34*froth+.89*ripples+.26*surge)+
       vec3(1.,.86,.52)*light*(glitter*.22+shine*4.);
     diffuseColor.a=clamp(.31+.27*depth+.17*fresnel+.058*shallow+.32*ripples+.23*froth+.57*shine,.24,.96);
     if(!gl_FrontFacing){
       outgoingLight=mix(vec3(.016,.158,.213),vec3(.236,.63,.719),light*.56+.3+.093*wave)+foam*ripples;
       diffuseColor.a=.58+.34*fresnel;
     }
     #include <opaque_fragment>`)
 };
 const water=new T.InstancedMesh(tiles,sheet,flooded.length);
 water.receiveShadow=true;

 water.frustumCulled=false;scene.add(water);
 const mirrorGeo=new T.BufferGeometry();
 let mirrorCap=1024;
 let mirrorPos=new Float32Array(mirrorCap*18);
 let mirrorAttr=new T.BufferAttribute(mirrorPos,3);
 mirrorAttr.setUsage(T.DynamicDrawUsage);
 mirrorGeo.setAttribute('position',mirrorAttr);
 mirrorGeo.setDrawRange(0,0);
 const mirror=reflection(T,scene,mirrorGeo,'river');
 mirror.position.y=level+.001;mirror.userData.seconds=0;
 mirror.material.uniforms.clock=time;mirror.material.uniforms.rings={value:rings};
 const qx=new Int16Array(flooded.length),qz=new Int16Array(flooded.length);
 const prevFlooded=new Uint8Array(flooded.length),prevBed=new Uint8Array(bed.length);
 let last,started=false;
 function flood(){
   if(started){prevFlooded.set(flooded);prevBed.set(bed)}
   const total=floodplainFlat(get,inside,at,flooded,sources,qx,qz);
   // The same shaft can cross the river twice, with a dry tunnel below it.
   bed.fill(0);
   for(let n=0;n<total;n++){
     const x=qx[n],z=qz[n];
     let y=4;
     while(y>-depth&&!get(x,y,z))y--;
     bed[at(x,0,z)]=depth+y+1
   }
   let changed=!started;
   if(!changed){
     for(let i=0;i<flooded.length;i++){
       if(flooded[i]!==prevFlooded[i]||bed[i]!==prevBed[i]){changed=true;break}
     }
   }
   if(!changed)return false;
   last=undefined;
   let visibleCount=0;
   for(let n=0;n<total;n++){
     const i=at(qx[n],0,qz[n]);
     if(flooded[i]!==2)visibleCount++
   }
   if(visibleCount>mirrorCap){
     mirrorCap=visibleCount+256;
     mirrorPos=new Float32Array(mirrorCap*18);
     mirrorAttr=new T.BufferAttribute(mirrorPos,3);
     mirrorAttr.setUsage(T.DynamicDrawUsage);
     mirror.geometry.setAttribute('position',mirrorAttr)
   }
   water.count=0;
   let mOff=0;
   for(let n=0;n<total;n++){
     const x=qx[n],z=qz[n],i=at(x,0,z);
     if(flooded[i]===2)continue;
     const opened=started&&!prevFlooded[i]&&!api.reduced;
     if(opened)splash(x+.5,z+.5);
     const top=bed[i]-depth-1;
     flow.setXY(water.count,level-top-1,opened?time.value:-10);
     bank.setXYZW(water.count,+liquid(x-1,z),+liquid(x+1,z),+liquid(x,z-1),+liquid(x,z+1));
     water.setMatrixAt(water.count++,dummy.matrix.makeTranslation(x+.5,level,z+.5));
     mirrorPos[mOff]=x;mirrorPos[mOff+1]=-z;mirrorPos[mOff+2]=0;
     mirrorPos[mOff+3]=x;mirrorPos[mOff+4]=-z-1;mirrorPos[mOff+5]=0;
     mirrorPos[mOff+6]=x+1;mirrorPos[mOff+7]=-z;mirrorPos[mOff+8]=0;
     mirrorPos[mOff+9]=x+1;mirrorPos[mOff+10]=-z;mirrorPos[mOff+11]=0;
     mirrorPos[mOff+12]=x;mirrorPos[mOff+13]=-z-1;mirrorPos[mOff+14]=0;
     mirrorPos[mOff+15]=x+1;mirrorPos[mOff+16]=-z-1;mirrorPos[mOff+17]=0;
     mOff+=18
   }
   started=true;
   water.instanceMatrix.clearUpdateRanges();water.instanceMatrix.addUpdateRange(0,water.count*16);
   bank.clearUpdateRanges();bank.addUpdateRange(0,water.count*4);
   flow.clearUpdateRanges();flow.addUpdateRange(0,water.count*2);
   water.instanceMatrix.needsUpdate=bank.needsUpdate=flow.needsUpdate=true;
   mirrorAttr.clearUpdateRanges();mirrorAttr.addUpdateRange(0,mOff);
   mirrorAttr.needsUpdate=true;
   mirror.geometry.setDrawRange(0,water.count*6);
   mirror.visible=water.count>0;
   return true
 }
 flood();
 // The smallest school swims through the shaded arch, below the deck.
 // Keep the eyes, fins and forked tail in the same draw as the bodies.
 const scales=new T.MeshLambertMaterial();
 scales.onBeforeCompile=s=>{
   s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>',`
     outgoingLight+=diffuseColor.rgb*.31;
     #include <opaque_fragment>`)
 };
 const koi=new T.InstancedMesh(new T.BoxGeometry(),scales,18*13);
 koi.castShadow=koi.receiveShadow=true;koi.frustumCulled=false;scene.add(koi);
 const tint=new T.Color();
 const swim=shoal(river,get,liquid,level);
 function school(dt,t,p,revision){
   let count=0;
   for(const fish of swim(dt,t,p,rings,revision)){
     if(!fish.valid)continue;
     const {x,y,z,heading,i,tilt,burst}=fish;
     const l=sin(heading),k=cos(heading);
     const tone=i%3===1?0xffa026:0xfff4d4,patch=i%3===2?0x30242b:0xed4a13;
     const wag=(.44+.24*burst)*sin(fish.tail);
     function part(side,d,up,w,high,len,c,turn=0){
       dummy.position.set(x+l*d+k*side,y+up,z+k*d-l*side);
       dummy.rotation.set(.087*burst,heading+turn,tilt,'YXZ');dummy.scale.set(w,high,len);
       dummy.updateMatrix();koi.setMatrixAt(count,dummy.matrix);koi.setColorAt(count++,tint.set(c))
     }
     part(0,0,0,.182,.184,.421,tone);
     part(0,.174,-.012,.147,.13,.199,tone);
     part(0,.11,.062,.189,.082,.105,patch);
     part(0,-.097,.06,.188,.082,.084,0xec5a23);
     part(0,-.032,.113,.043,.068,.142,tone);
     for(const side of [-1,1]){
       part(side*.079,.222,.011,.034,.04,.046,0x241823);
       part(side*.115,-.015,-.043,.08,.028,.133,tone,side*(-.54+.57*wag));
       part(.155*sin(wag),-.337,side*.061,.052,.087,.128,patch,wag)
     }
     part(.041*sin(wag),-.24,0,.103,.104,.16,tone,wag*.53)
   }
   koi.count=count;koi.instanceMatrix.needsUpdate=true;
   if(count)koi.instanceColor.needsUpdate=true
 }
 // Pan the current towards nearby wet cells. Dams and excavated channels
 // move the audible bank just as they move the foam.
 let noise,wash,volume,band,pan,next=0,bankRipple=0;
 function listen(dt,p,yaw){
   if(!api.audible||!api.output){stopAudio();return}
   if((next-=dt)>0)return;
   next=.126;
   const ctx=api.output.context,now=ctx.currentTime;
   let weight=0,balance=0;
   const rx=cos(yaw),rz=-sin(yaw);
   for(let i=-9;i<=9;i++)for(let j=-9;j<=9;j++){
     const x=floor(p.x)+i,z=floor(p.z)+j;
     if(!liquid(x,z))continue;
     const dx=x+.5-p.x,dz=z+.5-p.z,d=dx*dx+dz*dz+(p.y-level)**2;
     if(d>81)continue;
     const amount=(1-d/81)**2/(3+d);
     balance+=amount*(dx*rx+dz*rz)/Math.sqrt(d+.1);weight+=amount
   }
   const dx=43-p.x,dz=8.3-p.z,d=Math.hypot(dx,dz,p.y-level);
   const falls=Math.max(0,1-d/27)**2;
   balance+=falls*6*(dx*rx+dz*rz)/(d+.01);weight+=6*falls;
   if(weight<.0005){stopAudio();return}
   if(!noise){
     const n=24000*2,buffer=ctx.createBuffer(1,n,24000),samples=buffer.getChannelData(0);
     let seed=742;
     for(let i=0;i<n;i++)samples[i]=((seed=Math.imul(seed,1664525)+1013904223>>>0)/2147483648)-1;
     noise=ctx.createBufferSource();noise.loop=true;noise.buffer=buffer;
     volume=ctx.createGain();volume.gain.value=0;
     band=ctx.createBiquadFilter();band.type='bandpass';band.Q.value=.47;
     pan=ctx.createStereoPanner?.();
     api.samples?.warm('water');
     wash=api.samples?.loop('wash',band,2.37,3120,1.14);
     noise.connect(band);band.connect(volume);volume.connect(pan||api.output);
     pan?.connect(api.output);noise.start()
   }
   pan?.pan.setTargetAtTime(.67*balance/(weight+.01),now,.13);
   volume.gain.setTargetAtTime(min(1,weight*.28)*(api.speaker?.008:.024+.07*falls),now,.16);
   band.frequency.setTargetAtTime(p.y+1.56<level?208:817+87*sin(now*1.71)-368*falls,now,.14)
 }
 function stopAudio(){
   if(!noise)return;
   const now=volume.context.currentTime;
   volume.gain.setTargetAtTime(0,now,.024);noise.stop(now+.14);wash?.stop(now+.14);wash=null;
   const nodes=[noise,band,volume,pan];
   noise.onended=()=>{for(const node of nodes)node?.disconnect()};
   noise=null
 }
 function dispose(){
   stopAudio();
   tiles.dispose();sheet.dispose();water.dispose();
   mirror.geometry.dispose();mirror.dispose();
   koi.geometry.dispose();scales.dispose();koi.dispose()
 }
 function update(dt,t,p,yaw,revision,vx=0,vz=0){
   mirror.userData.seconds+=dt;mirror.userData.revision=revision;
   water.visible=p.y> -4;
   mirror.visible=water.count>0&&p.y>level-.4;
   listen(dt,p,yaw);
   // Subtle pond ripples when walking or sprinting past the water's edge.
   if(!api.reduced&&dt>0){
     bankRipple=Math.max(0,bankRipple-dt);
     const speed=hypot(vx,vz);
     if(speed>1.45&&bankRipple<=0&&p.y>=level-.35&&p.y<=level+1.45&&!liquid(p.x,p.z,p.y+.16)){
       const ix=floor(p.x),iz=floor(p.z);
       for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1],[1,1],[-1,1],[1,-1],[-1,-1]]){
         const wx=ix+dx,wz=iz+dz;
         if(liquid(wx,wz)&&!get(wx,5,wz)){
           const rx=wx+.5+(p.x-(wx+.5))*.3,rz=wz+.5+(p.z-(wz+.5))*.3;
           splash(rx,rz,speed>5.4?.18:.3);
           bankRipple=speed>5.4?.24:.44;
           break
         }
       }
     }
   }
   for(const r of rings)r.z=api.reduced?5:r.z+dt;
   if(last===t)return;
   last=time.value=t;school(api.reduced?0:dt,t,p,revision)
 }
 return {flood,splash,rings,update,dispose}
}
