// The road's second texture coordinate measures distance on the spline.
// Use it for light spilling onto the banked surface, even around the tunnel bend.
export function circuitLight(T,material,start,end){
 const tunnel={value:new T.Vector2(start,end)},kart={value:new T.Vector3()},power={value:new T.Vector3()};
 material.onBeforeCompile=shader=>{
   Object.assign(shader.uniforms,{tunnel,kart,power});
   shader.fragmentShader=`
     uniform vec2 tunnel;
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
     outgoingLight*=1.-.29*shoulder;
     outgoingLight+=vec3(.053,.081,.107)*grazing*(1.-cover)*flecks;
     vec2 relative=road-kart.xy;
     if(cover>.0){
       // Cool daylight enters on the open side. The warmer ceiling strips
       // recur every three bays and leave a stretched reflection below them.
       float dz=mod(road.y-tunnel.x+5.115,10.23)-5.115;
       float dx=abs(road.x)-4.85;
       float lamps=pool(vec2(.48*dx,.53*dz));
       float halo=pool(vec2(.93*dx,.45*dz));
       float side=smoothstep(-2.,8.,road.x);
       vec3 colour=outgoingLight*vec3(.36,.55,.77);
       colour+=vec3(.021,.087,.116)*side;
       colour+=vec3(1.,.78,.445)*(.12*lamps+.19*halo*grazing)*flecks;
       float headlights=pool(vec2(.67*relative.x,(relative.y-5.)*.32));
       colour+=vec3(.179,.151,.083)*headlights*flecks;
       outgoingLight=mix(outgoingLight,colour,cover);
     }
     if(abs(relative.y)<12.){
       float x=abs(relative.x);
       float tail=pool(vec2((x-.51)*2.2,(relative.y+2.6)*.94));
       float brake=pool(vec2((x-.42)*2.9,(relative.y+1.59)*1.36));
       outgoingLight+=flecks*(power*tail+vec3(.46,.017,.006)*brake*kart.z);
     }
     #include <opaque_fragment>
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
