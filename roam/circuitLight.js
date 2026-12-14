// The road's second texture coordinate measures distance on the spline.
// Use it for light spilling onto the banked surface, even around the tunnel bend.
// Mist reaches the paving near the pit quay, the high promenade and
// the low ferry causeway. The same bands feed the spray and the shader.
const bands=[[.025,.105],[.414,.519],[.555,.653]];
export function brine(u){
 for(const [a,b] of bands)if(u>a&&u<b)return Math.min(1,(u-a)*92,(b-u)*92);
 return 0
}
export function circuitLight(T,material,start,end,length,sunlight,noise,volume){
 const tunnel={value:new T.Vector2(start,end)},kart={value:new T.Vector3()},power={value:new T.Vector3()};
 material.onBeforeCompile=shader=>{
   Object.assign(shader.uniforms,{tunnel,kart,power,bounce:{value:volume},seaMist:{value:noise},sunDirection:{value:sunlight},lapLength:{value:length}});
   shader.fragmentShader=`
     uniform vec2 tunnel;
     uniform vec3 sunDirection;
     uniform sampler2D seaMist,bounce;
     uniform float lapLength;
     float tide(float u,float a,float b){return clamp(92.*min(u-a,b-u),0.,1.);}
     uniform vec3 kart;
     uniform vec3 power;
     float pool(vec2 uv){
       return 1./(1.+dot(uv,uv));
     }
   `+shader.fragmentShader.replace('#include <opaque_fragment>',`
     vec2 road=vec2((vMapUv.x-.5)*14.,vMapUv.y*32.);
     float shoulder=smoothstep(5.85,7.2,abs(road.x));
     float flecks=texture2D(map,vMapUv).r;
     float grazing=pow(1.-saturate(dot(normal,geometryViewDir)),3.);
     float cover=smoothstep(-4.,4.,min(road.y-tunnel.x,tunnel.y-road.y));
     float u=road.y/lapLength;
     float water=${bands.map(([a,b])=>'tide(u,'+a+','+b+')').join('+')};
     outgoingLight*=1.-.29*shoulder;
     float wet=0.;
     if(water>.001){
       vec2 salts=texture2D(seaMist,road*vec2(.018,.007)).rg;
       float rut=abs(abs(road.x)-3.15);
       float track=smoothstep(.26,.58,salts.x+.08*shoulder-.06*flecks+.055*sin(rut*5.7));
       wet=water*track;
       vec3 reflected=inverseTransformDirection(reflect(-geometryViewDir,normal),viewMatrix);
       float glint=max(0.,dot(reflected,sunDirection));
       // Broken reflections, with a narrow sun inside a broad lobe.
       float sparkle=.31+.62*flecks+.21*salts.y;
       vec3 sky=mix(vec3(.089,.19,.31),vec3(1.,.74,.49),pow(glint,8.));
       vec3 sheen=sky*(.18+.76*grazing)*sparkle;
       sheen+=vec3(1.,.69,.29)*(.52*pow(glint,26.)+2.3*pow(glint,128.))*sparkle;
       outgoingLight=mix(outgoingLight,outgoingLight*.63+sheen,wet);
     }
     outgoingLight+=vec3(.053,.081,.107)*grazing*(1.-cover)*flecks;
     vec2 relative=road-kart.xy;
     if(cover>.0){
       // Cool daylight enters on the open side. The warmer ceiling strips
       // recur every three bays and leave a stretched reflection below them.
       float dz=mod(road.y-tunnel.x+5.115,10.23)-5.115;
       float dx=abs(road.x)-4.85;
       float lamps=pool(vec2(.48*dx,.53*dz));
       float halo=pool(vec2(.93*dx,.45*dz));
       float streak=pool(vec2(1.83*dx,.26*dz));
       float side=smoothstep(-2.,8.,road.x);
       vec2 cell=vec2((road.y-tunnel.x)/(tunnel.y-tunnel.x),clamp(.2+road.x*.025,.007,.393));
       vec4 salt=texture2D(bounce,cell);
       vec3 ground=reflectedLight.directDiffuse+reflectedLight.directSpecular;
       vec3 colour=ground+reflectedLight.indirectDiffuse*vec3(.26,.42,.61);
       colour+=(salt.rgb*salt.rgb)*diffuseColor.rgb*.83;
       colour+=vec3(.017,.041,.065)*side;
       wet=max(wet,cover*(.44+.35*salt.a)*smoothstep(.24,.85,flecks));
       colour+=vec3(.27,.23,.16)*salt.a*grazing*flecks;
       colour+=vec3(1.,.78,.445)*(.046*lamps+(.105*halo+.132*streak)*grazing)*flecks;
       float headlights=pool(vec2(.67*relative.x,(relative.y-5.)*.32));
       colour+=vec3(.179,.151,.083)*headlights*flecks;
       outgoingLight=mix(outgoingLight,colour,cover);
     }
     if(abs(relative.y)<12.){
       float x=abs(relative.x);
       float tail=pool(vec2((x-.51)*2.2,(relative.y+2.6)*.94));
       float brake=pool(vec2((x-.42)*2.9,(relative.y+1.59)*1.36));
       float smear=pool(vec2((x-.51)*3.,(relative.y+2.6)*.39));
       outgoingLight+=flecks*(power*(tail+water*.31*smear)+vec3(.61,.017,.006)*brake*kart.z);
     }
     #include <opaque_fragment>
     // The floating-point scene target is opaque. Tag the wet asphalt for
     // the resolve pass. Ordinary canvas rendering keeps its original alpha.
     #ifndef TONE_MAPPING
       gl_FragColor.a=1.+wet*(.13+.8*grazing)*(.58+.44*flecks);
     #endif
   `)
 };
 return (x,s,brake,heat,colour)=>{
   kart.value.set(x,s,brake);
   power.value.set(colour.r,colour.g,colour.b).multiplyScalar(.59*heat)
 }
}

// A single transparent pass for every floating parcel and harbour buoy.
export function markerLight(T,scene,road,prizes,rings){
 const pools=new T.InstancedMesh(new T.PlaneGeometry(),new T.ShaderMaterial({
   transparent:true,depthWrite:false,blending:T.AdditiveBlending,
   vertexShader:`
     varying vec2 q;varying vec3 colour;
     void main(){
       colour=instanceColor;q=position.xy*2.;
       gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);
     }`,
   fragmentShader:`
     varying vec2 q;varying vec3 colour;
     void main(){
       float r=length(q),light=1.-smoothstep(.0,1.,r);
       float ripple=1.-smoothstep(.01,.035,abs(r-.43));
       gl_FragColor=vec4(colour,.32*light*light+.34*ripple);
     }`
 }),prizes.length+rings.length);
 const tile=new T.Object3D(),dim=new T.Color(0);
 const lamps=[...prizes,...rings].map((p,i)=>{
   const ring=!!p.group;
   const {v,rot}=road(p.s,p.x,.054);
   tile.position.copy(v);tile.quaternion.copy(rot);tile.rotateX(-Math.PI/2);
   tile.scale.set(ring?7:3.47,ring?6:3.15,1);
   tile.updateMatrix();pools.setMatrixAt(i,tile.matrix);
   const colour=ring?new T.Color(0x3ffad5):p.box.material.color;
   pools.setColorAt(i,colour);
   return {p,colour,visible:true}
 });
 scene.add(pools);
 return ()=>{
   for(let i=0;i<lamps.length;i++){
     const lamp=lamps[i],v=lamp.p.g?.visible??true;
     if(v===lamp.visible)continue;
     lamp.visible=v;pools.setColorAt(i,v?lamp.colour:dim);pools.instanceColor.needsUpdate=true
   }
 }
}

// Spray stays where the tyres left it, even after the next bend. A single
// draw covers the pack. The GPU integrates each droplet until it falls.
export function saltSpray(T,scene,sunlight){
 const count=1080,g=new T.BufferGeometry(),now={value:0};
 const stream=size=>new T.BufferAttribute(new Float32Array(count*size),size).setUsage(T.DynamicDrawUsage);
 const position=stream(3),velocity=stream(3),drop=stream(3);
 g.setAttribute('position',position);g.setAttribute('velocity',velocity);g.setAttribute('drop',drop);
 const spray=new T.Points(g,new T.ShaderMaterial({
   transparent:true,depthWrite:false,uniforms:{now,sun:{value:sunlight}},
   vertexShader:`
    uniform float now;
    uniform vec3 sun;
    attribute vec3 velocity,drop;
    varying float opacity,halo;
    varying vec3 tint;
    void main(){
      float t=now-drop.x;
      if(t<0.||t>.49||drop.z<=0.){gl_Position=vec4(2.,2.,2.,1.);gl_PointSize=1.;return;}
      vec3 here=position+velocity*t;
      here.y-=6.5*t*t;
      vec4 p=modelViewMatrix*vec4(here,1.);
      float forward=max(0.,dot(normalize(here-cameraPosition),sun));
      float glint=pow(forward,9.);
      tint=mix(vec3(.59,.79,.91),vec3(1.72,1.18,.71),glint);
      halo=step(.74,drop.y);
      float radius=mix(19.+18.*drop.y,115.+640.*t,halo);
      gl_PointSize=clamp(radius/max(1.,-p.z),1.25,68.);
      opacity=drop.z*(1.-smoothstep(.06,.47,t))*smoothstep(-.03,.18,here.y-position.y);
      opacity*=mix(.83,.15,halo)*smoothstep(1.8,5.,-p.z);
      gl_Position=projectionMatrix*p;
    }`,
   fragmentShader:`
    varying float opacity,halo;
    varying vec3 tint;
    void main(){
      vec2 v=gl_PointCoord*2.-1.;
      float light=1.-smoothstep(.0,1.,dot(v,v));
      gl_FragColor=vec4(tint,opacity*light*mix(1.,light,halo));
    }`
 }));
 spray.frustumCulled=false;spray.visible=false;scene.add(spray);
 let index=0,last=-1;
 function wake(r,right,wet,t){
   const strength=wet*Math.min(1,r.speed/34);
   for(let k=0;k<8;k++){
     const i=index,side=k%2,foot=r.tyres[side],a=Math.sin(3.17*i+4*k),b=Math.cos(1.724*i);
     const x=(side?1:-1)*(1.71+1.2*a)*strength+r.vx*.11,z=1.2+.97*b;
     position.setXYZ(i,foot.x,foot.y,foot.z);
     velocity.setXYZ(i,right.x*x+r.direction.x*z,1.15+strength*(1.42+1.29*b),right.z*x+r.direction.z*z);
     drop.setXYZ(i,t,.5+.49*a,strength);
     index=(i+1)%count
   }
   last=t
 }
 function update(t,active){
   now.value=t;spray.visible=active&&t-last<.51;
   if(last===t&&active)position.needsUpdate=velocity.needsUpdate=drop.needsUpdate=true
 }
 function reset(){last=-1;drop.array.fill(0);index=0}
 return {wake,update,reset}
}
