import {reflection} from './reflections.js';

// The river, reflection, foam and fish read the same flood fill as the player.
export function stream(T,scene,api,get,inside,at,flooded,sources,liquid,level,river){
 const {floor,min,sin,cos,PI}=Math;
 const time={value:0},dummy=new T.Object3D();
 const rings=Array.from({length:4},()=>new T.Vector3(0,0,5));
 let wake=0;
 function splash(x,z){
   if(!api.reduced)rings[wake++%rings.length].set(x,z,0)
 }
 const tiles=new T.PlaneGeometry(1,1).rotateX(-PI/2);
 const bank=new T.InstancedBufferAttribute(new Float32Array(flooded.length*4),4);
 tiles.setAttribute('bank',bank);
 const water=new T.InstancedMesh(tiles,new T.ShaderMaterial({
   uniforms:{clock:time,rings:{value:rings}},transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true,
   vertexShader:`attribute vec4 bank;
     varying vec3 world;varying vec4 edge;
     void main(){
       vec4 p=modelMatrix*instanceMatrix*vec4(position,1.);
       edge=bank+vec4(position.x,-position.x,position.z,-position.z)+.5;
       world=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;
     }`,
   fragmentShader:`uniform float clock;uniform vec3 rings[4];
     varying vec3 world;varying vec4 edge;
     void main(){
       vec2 uv=floor(world.xz*20.)/20.;
       float wave=sin(uv.x*2.-clock+sin(uv.y*3.+clock*.6))+cos(uv.y*10.+1.2*clock+uv.x*.7);
       float bank=min(min(edge.x,edge.y),min(edge.z,edge.w));
       float shallow=1.-smoothstep(.01,.91,bank);
       float froth=1.-smoothstep(.024,.071,bank-wave*.029);
       for(int i=0;i<4;i++){
         float age=rings[i].z;
         if(age>=1.4)continue;
         float d=length(uv-rings[i].xy)-sqrt(age)*1.24;
         froth+=max(0.,1.-age*.715)*(1.-smoothstep(.014,.068,min(abs(d),abs(d+.21))));
       }
       vec3 eye=normalize(cameraPosition-world);
       float fresnel=pow(1.-abs(eye.y),3.);
       vec3 col=mix(vec3(.03,.376,.422),vec3(.25,.761,.688),.28+floor(wave*3.)*.044+.42*shallow);
       col=mix(col,vec3(.31,.695,.752),fresnel*.62);
       float sparkle=smoothstep(1.72,1.99,wave);
       col+=vec3(.52,.45,.34)*(froth+sparkle);
       gl_FragColor=sRGBTransferEOTF(vec4(col,.52+.27*fresnel+.13*shallow));
       #include <colorspace_fragment>
     }`
 }),flooded.length);
 water.frustumCulled=false;scene.add(water);
 const mirror=reflection(T,scene,new T.BufferGeometry(),'river');
 mirror.position.y=level+.001;
 mirror.material.uniforms.clock=time;
 let last;
 function flood(){
   last=undefined;
   flooded.fill(0);water.count=0;
   const queue=[];
   function enqueue(x,z){
     if(!inside(x,5,z)||get(x,5,z)||liquid(x,z))return;
     flooded[at(x,0,z)]=1;queue.push([x,z])
   }
   for(const [x,z] of sources)enqueue(x,z);
   for(const [x,z] of queue){
     enqueue(x-1,z);enqueue(x+1,z);enqueue(x,z-1);enqueue(x,z+1)
   }
   const cells=[];
   for(const [x,z] of queue){
     bank.setXYZW(water.count,+liquid(x-1,z),+liquid(x+1,z),+liquid(x,z-1),+liquid(x,z+1));
     water.setMatrixAt(water.count++,dummy.matrix.makeTranslation(x+.5,level,z+.5));
     cells.push(x,-z,0,x,-z-1,0,x+1,-z,0, x+1,-z,0,x,-z-1,0,x+1,-z-1,0);
   }
   water.instanceMatrix.needsUpdate=bank.needsUpdate=true;
   mirror.geometry.dispose();mirror.geometry=new T.BufferGeometry();
   mirror.geometry.setAttribute('position',new T.Float32BufferAttribute(cells,3));
   mirror.visible=cells.length>0
 }
 flood();
 // The shoals turn upstream under the two bridges. Skip any cut-off channel.
 const koi=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshBasicMaterial(),14*5);
 koi.frustumCulled=false;scene.add(koi);
 const tint=new T.Color();
 for(let i=0;i<14;i++){
   const scale=i%3===1?0xff7826:0xffedbc;
   [scale,0xe05424,0x412624,scale,scale].forEach((c,j)=>koi.setColorAt(i*5+j,tint.set(c)))
 }
 // Pan the current towards nearby wet cells. Dams and excavated channels
 // move the audible bank just as they move the foam.
 let noise,volume,band,pan,next=0;
 function listen(dt,p,yaw){
   if(!api.audible||!api.output){dispose();return}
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
   if(weight<.0005){dispose();return}
   if(!noise){
     const n=ctx.sampleRate*3,buffer=ctx.createBuffer(1,n,ctx.sampleRate),samples=buffer.getChannelData(0);
     let seed=742;
     for(let i=0;i<n;i++)samples[i]=((seed=Math.imul(seed,1664525)+1013904223>>>0)/2147483648)-1;
     noise=ctx.createBufferSource();noise.loop=true;noise.buffer=buffer;
     volume=ctx.createGain();volume.gain.value=0;
     band=ctx.createBiquadFilter();band.type='bandpass';band.Q.value=.47;
     pan=ctx.createStereoPanner?.();
     noise.connect(band);band.connect(volume);volume.connect(pan||api.output);
     pan?.connect(api.output);noise.start()
   }
   pan?.pan.setTargetAtTime(.67*balance/(weight+.01),now,.13);
   volume.gain.setTargetAtTime(min(1,weight*.28)*(api.speaker?.008:.024),now,.16);
   band.frequency.setTargetAtTime(p.y+1.56<level?362:817+87*sin(now*1.71),now,.14)
 }
 function dispose(){
   if(!noise)return;
   const now=volume.context.currentTime;
   volume.gain.setTargetAtTime(0,now,.024);noise.stop(now+.14);
   const nodes=[noise,band,volume,pan];
   noise.onended=()=>{for(const node of nodes)node?.disconnect()};
   noise=null
 }
 function update(dt,t,p,yaw){
   listen(dt,p,yaw);
   for(const r of rings)r.z=api.reduced?5:r.z+dt;
   if(last===t)return;
   last=time.value=t;
   let count=0;
   for(let i=0;i<14;i++){
     const a=t*(.37+i%3*.044)+i*3.79,x=[-8,7,-22][i%3]+3.21*cos(a),z=river(x)+.66*sin(a*2+i);
     if(!liquid(x,z)||!liquid(x-.3,z)||!liquid(x+.3,z))continue;
     const yaw=Math.atan2(-3.21*sin(a),1.32*cos(a*2+i)-sin(a)*3.21*.39*(cos(x*.194)+cos(x*.34)));
     const y=level-.23+.052*sin(t*1.7+i),wag=.41*sin(t*7+i);
     function part(d,h,w,l,turn=0){
       dummy.position.set(x+sin(yaw)*d,y+h,z+cos(yaw)*d);
       dummy.rotation.set(0,yaw+turn,0);dummy.scale.set(w,.089,l);
       dummy.updateMatrix();koi.setMatrixAt(count++,dummy.matrix)
     }
     part(0,0,.157,.43);part(.128,.022,.16,.13);part(.08,.025,.169,.041);
     part(-.237,0,.089,.105,wag);part(-.31,0,.16,.098,wag)
   }
   koi.count=count;koi.instanceMatrix.needsUpdate=true
 }
 return {flood,splash,update,dispose}
}
